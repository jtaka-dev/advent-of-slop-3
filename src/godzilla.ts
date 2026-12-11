import * as THREE from 'three';
import { GROUND_Y } from './globe';

const HIDE = 1.5; // how far below the ground he waits
const RISE_T = 1.0;
const BEAM_T = 2.0;
const SINK_T = 1.2;

const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);

type State = 'hidden' | 'rising' | 'firing' | 'sinking';

const UP = new THREE.Vector3(0, 1, 0);

// Low-poly procedural Godzilla: stands in the plaza at the globe's center,
// rises out of the ground on a shake, opens his jaw and fires a beam.
export class Godzilla {
  readonly group = new THREE.Group();

  private state: State = 'hidden';
  private timer = 0;
  private lift = -HIDE;
  // Faces south-east, between the torii, Skytree and Tokyo Tower, so the tail
  // sweeps into the open plaza instead of the tower feet or the track ring.
  private readonly baseYaw = 0.99;

  private readonly jaw: THREE.Group;
  private readonly mouth: THREE.Mesh;
  private readonly beam: THREE.Group;
  private readonly beamCore: THREE.Mesh;
  private readonly light: THREE.PointLight;

  constructor() {
    const skin = new THREE.MeshStandardMaterial({ color: 0x46583c, roughness: 0.9 });
    const plate = new THREE.MeshStandardMaterial({
      color: 0xd98f8f,
      roughness: 0.8,
      emissive: 0xff6a7a,
      emissiveIntensity: 0.12,
    });

    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      this.group.add(m);
      return m;
    };

    // Legs and body.
    add(new THREE.CapsuleGeometry(0.055, 0.12, 4, 8), skin, -0.09, 0.14, 0);
    add(new THREE.CapsuleGeometry(0.055, 0.12, 4, 8), skin, 0.09, 0.14, 0);
    const body = add(new THREE.CapsuleGeometry(0.17, 0.28, 4, 10), skin, 0, 0.42, 0);
    body.scale.set(1, 1, 0.85);

    // Tail: curling up and back so it never reaches the building ring.
    const tailDir = new THREE.Vector3(0, 0.5, -0.87).normalize();
    const tail = add(new THREE.ConeGeometry(0.09, 0.45, 8), skin, 0, 0.46, -0.29);
    tail.quaternion.setFromUnitVectors(UP, tailDir);

    // Arms.
    const arm = new THREE.CapsuleGeometry(0.035, 0.1, 4, 8);
    add(arm, skin, -0.17, 0.45, 0.1).rotation.x = 0.7;
    add(arm, skin, 0.17, 0.45, 0.1).rotation.x = 0.7;

    // Head: elongated skull, glowing eyes, hinged lower jaw.
    const head = add(new THREE.SphereGeometry(0.11, 12, 10), skin, 0, 0.78, 0.08);
    head.scale.set(0.9, 0.8, 1.3);
    const eye = new THREE.SphereGeometry(0.018, 8, 6);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffd24a, emissive: 0xffd24a, emissiveIntensity: 2 });
    add(eye, eyeMat, -0.06, 0.82, 0.14);
    add(eye, eyeMat, 0.06, 0.82, 0.14);

    this.mouth = add(new THREE.BoxGeometry(0.1, 0.04, 0.16), new THREE.MeshStandardMaterial({ color: 0x7a1f2b }), 0, 0.75, 0.1);
    this.mouth.visible = false;

    this.jaw = new THREE.Group();
    this.jaw.position.set(0, 0.74, 0.02);
    const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.22), skin);
    jawMesh.position.set(0, -0.02, 0.11);
    this.jaw.add(jawMesh);
    this.group.add(this.jaw);

    // Dorsal plates along the spine.
    const plateDir = new THREE.Vector3(0, 0.75, -0.66).normalize();
    const spine: [number, number, number, number][] = [
      [0, 0.7, 0.0, 0.05],
      [0, 0.62, -0.1, 0.07],
      [0, 0.5, -0.18, 0.07],
      [0, 0.38, -0.24, 0.06],
      [0, 0.28, -0.3, 0.045],
    ];
    for (const [x, y, z, r] of spine) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(r, r * 2.2, 4), plate);
      p.position.set(x, y, z);
      p.quaternion.setFromUnitVectors(UP, plateDir);
      p.scale.set(1, 1, 0.4);
      this.group.add(p);
    }

    // Atomic beam: hot core, soft glow, impact flare and a light that lights the city.
    this.beam = new THREE.Group();
    this.beam.visible = false;
    // Emerge at the mouth, aimed almost straight up: a column that reads from any
    // camera angle while the globe spins, and stops inside the glass.
    this.beam.position.set(0, 0.76, 0.16);
    this.beam.rotation.x = -1.2;
    const core = new THREE.CylinderGeometry(0.035, 0.035, 1.45, 10);
    core.rotateX(Math.PI / 2);
    // Opaque, not transparent: the glass draws itself from a transmission buffer
    // that leaves transparent materials out, so a translucent beam vanishes.
    this.beamCore = new THREE.Mesh(core, new THREE.MeshBasicMaterial({ color: 0xff2d55 }));
    this.beamCore.position.z = 1.45 / 2;
    const flare = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff8899 }),
    );
    flare.position.z = 1.45;
    this.beam.add(this.beamCore, flare);
    this.group.add(this.beam);

    this.light = new THREE.PointLight(0xff3355, 0, 2, 2);
    this.light.position.set(0, 0.9, 0.6);
    this.group.add(this.light);

    this.group.position.set(0.28, GROUND_Y, 0.28);
    this.group.position.y = GROUND_Y + this.lift;
  }

  // Called on every shake: rise if buried, otherwise refresh the beam.
  // Returns true when this shake made him emerge, which is when he roars.
  shake(): boolean {
    this.timer = 0;
    if (this.state === 'hidden' || this.state === 'sinking') {
      this.state = 'rising';
      return true;
    }
    this.state = 'firing';
    return false;
  }

  update(dt: number, t: number): void {
    this.timer += dt;

    if (this.state === 'rising') {
      const p = Math.min(1, this.timer / RISE_T);
      this.lift = -HIDE * (1 - easeOutCubic(p));
      if (p >= 1) {
        this.state = 'firing';
        this.timer = 0;
      }
    } else if (this.state === 'firing') {
      this.lift = 0;
      if (this.timer > BEAM_T) {
        this.state = 'sinking';
        this.timer = 0;
      }
    } else if (this.state === 'sinking') {
      const p = Math.min(1, this.timer / SINK_T);
      this.lift = -HIDE * p * p;
      if (p >= 1) this.state = 'hidden';
    } else {
      this.lift = -HIDE;
    }

    const open = this.state === 'firing' || (this.state === 'rising' && this.timer > RISE_T * 0.6);
    this.jaw.rotation.x += ((open ? 0.55 : 0) - this.jaw.rotation.x) * Math.min(1, dt * 8);

    this.beam.visible = this.state === 'firing';
    this.mouth.visible = this.jaw.rotation.x > 0.15;
    this.light.intensity = 0;
    if (this.beam.visible) {
      const flicker = 1 + Math.sin(t * 47) * 0.18;
      this.beamCore.scale.set(flicker, flicker, 1);
      this.light.intensity = 0.7 + 0.3 * Math.sin(t * 53);
      this.group.rotation.y = this.baseYaw + Math.sin(t * 2) * 0.06;
    } else {
      this.group.rotation.y = this.baseYaw;
    }

    this.group.position.y = GROUND_Y + this.lift;
  }
}