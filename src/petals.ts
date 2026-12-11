import * as THREE from 'three';

export interface PetalFieldOptions {
  count: number;
  center: THREE.Vector3;
  radius: number;
  groundY: number;
  groundR: number;
}

const PALETTE = [0xffc2d1, 0xffaec2, 0xff9ab5, 0xffd8e2, 0xf48fb1, 0xffe7ee];

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function petalGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(0.44, -0.2, 0.36, 0.32, 0, 0.5);
  s.bezierCurveTo(-0.36, 0.32, -0.44, -0.2, 0, -0.5);
  const g = new THREE.ShapeGeometry(s, 6);
  g.center();
  return g;
}

// Cherry blossom petals falling inside the globe: gravity, drag, flutter, a swirl
// around the globe's axis, containment by the glass, and settling on the ground.
export class PetalField {
  readonly mesh: THREE.InstancedMesh;

  private readonly o: PetalFieldOptions;
  private readonly pos: THREE.Vector3[] = [];
  private readonly vel: THREE.Vector3[] = [];
  private readonly axis: THREE.Vector3[] = [];
  private readonly spin: number[] = [];
  private readonly phase: number[] = [];
  private readonly size: number[] = [];
  private readonly settled: boolean[] = [];
  private readonly rest: THREE.Quaternion[] = [];

  private sinceStir = 0;
  private readonly m4 = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  private readonly v2 = new THREE.Vector3();

  constructor(o: PetalFieldOptions) {
    this.o = o;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0,
      side: THREE.DoubleSide,
      emissive: 0xff9db8,
      emissiveIntensity: 0.14,
    });
    this.mesh = new THREE.InstancedMesh(petalGeometry(), mat, o.count);
    this.mesh.frustumCulled = false;

    const color = new THREE.Color();
    for (let i = 0; i < o.count; i++) {
      // Spawn somewhere inside the dome.
      const p = new THREE.Vector3();
      do {
        p.set(rand(-1, 1), rand(-1, 1), rand(-1, 1));
      } while (p.lengthSq() > 1 || p.lengthSq() < 0.01);
      p.multiplyScalar(o.radius * Math.cbrt(Math.random()) * 0.96).add(o.center);
      if (p.y < o.groundY + 0.05) p.y = o.groundY + 0.05 + Math.random() * 0.5;

      this.pos.push(p);
      this.vel.push(new THREE.Vector3(rand(-0.1, 0.1), rand(-0.25, -0.05), rand(-0.1, 0.1)));
      this.axis.push(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize());
      this.spin.push(rand(1.5, 4.5));
      this.phase.push(Math.random() * Math.PI * 2);
      this.size.push(rand(0.038, 0.075));
      this.settled.push(false);
      this.rest.push(new THREE.Quaternion());

      color.setHex(PALETTE[i % PALETTE.length]!);
      color.offsetHSL(rand(-0.02, 0.02), rand(-0.05, 0.05), rand(-0.04, 0.04));
      this.mesh.setColorAt(i, color);
    }
    this.mesh.instanceColor!.needsUpdate = true;
    this.writeMatrices(0);
  }

  // Blow the petals up into a vortex; also wakes settled ones.
  shake(strength = 1): void {
    this.sinceStir = 0;
    const c = this.o.center;
    for (let i = 0; i < this.o.count; i++) {
      const p = this.pos[i]!;
      const v = this.vel[i]!;
      this.settled[i] = false;
      this.v2.subVectors(p, c);
      const horiz = Math.hypot(this.v2.x, this.v2.z);
      const nx = horiz > 0.01 ? this.v2.x / horiz : 1;
      const nz = horiz > 0.01 ? this.v2.z / horiz : 0;
      const out = rand(0.1, 0.7) * strength;
      const swirl = rand(0.6, 1.6) * strength;
      v.set(nx * out - nz * swirl, rand(0.7, 2.1) * strength, nz * out + nx * swirl);
      this.axis[i]!.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
      this.spin[i] = rand(2, 6);
    }
  }

  update(dt: number, t: number): void {
    const { center, radius, groundY, groundR } = this.o;
    this.sinceStir += dt;
    let settledCount = 0;

    for (let i = 0; i < this.o.count; i++) {
      if (this.settled[i]) {
        settledCount++;
        continue;
      }
      const p = this.pos[i]!;
      const v = this.vel[i]!;

      v.y -= 0.5 * dt;
      v.multiplyScalar(Math.max(0, 1 - 1.4 * dt));

      // Flutter and a slow swirl around the globe's axis.
      const ph = this.phase[i]!;
      v.x += Math.sin(t * 1.7 + ph) * 0.25 * dt;
      v.z += Math.cos(t * 1.3 + ph * 1.9) * 0.25 * dt;
      this.v2.set(p.x - center.x, 0, p.z - center.z);
      const hl = this.v2.length();
      if (hl > 0.05) {
        v.x += (-this.v2.z / hl) * 0.12 * dt;
        v.z += (this.v2.x / hl) * 0.12 * dt;
      }

      p.addScaledVector(v, dt);

      // Keep inside the glass.
      this.v.subVectors(p, center);
      const d = this.v.length();
      if (d > radius) {
        this.v.multiplyScalar(1 / d);
        p.copy(center).addScaledVector(this.v, radius);
        const vn = v.dot(this.v);
        if (vn > 0) v.addScaledVector(this.v, -vn * 1.4);
      }

      // Settle on the ground plate.
      if (p.y <= groundY + 0.004) {
        const dx = p.x - center.x;
        const dz = p.z - center.z;
        if (dx * dx + dz * dz <= groundR * groundR) {
          p.y = groundY + 0.003;
          this.settled[i] = true;
          v.set(0, 0, 0);
          this.rest[i]!.setFromEuler(new THREE.Euler(-Math.PI / 2 + rand(-0.35, 0.35), rand(0, Math.PI * 2), 0));
        } else {
          p.y = groundY + 0.004;
          v.y = Math.abs(v.y) * 0.3;
        }
      }
    }

    // Gentle auto-stir so the snow never fully dies out.
    if (this.sinceStir > 12 && settledCount > this.o.count * 0.5) {
      this.sinceStir = 0;
      for (let i = 0; i < this.o.count; i++) {
        if (this.settled[i] && Math.random() < 0.4) {
          this.settled[i] = false;
          this.vel[i]!.set(rand(-0.3, 0.3), rand(0.5, 1.2), rand(-0.3, 0.3));
        }
      }
    }

    this.writeMatrices(t);
  }

  private writeMatrices(t: number): void {
    for (let i = 0; i < this.o.count; i++) {
      const p = this.pos[i]!;
      const q = this.settled[i]
        ? this.rest[i]!
        : this.q.setFromAxisAngle(this.axis[i]!, this.spin[i]! * t + this.phase[i]!);
      this.m4.compose(p, q, this.v2.setScalar(this.size[i]!));
      this.mesh.setMatrixAt(i, this.m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}