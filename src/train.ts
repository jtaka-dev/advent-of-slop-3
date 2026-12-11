import * as THREE from 'three';

// The track ring sits just inside the ground plate; cars circle it at ground level.
const TRACK_R = 0.9;
const CAR_LEN = 0.328;
const CAR_GAP = 0.03;
const SPEED = 0.5; // radians per second

function carTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f2f5f8';
  g.fillRect(0, 0, 64, 64);
  // Window band with mullions.
  g.fillStyle = '#20304a';
  g.fillRect(0, 18, 64, 10);
  g.fillStyle = '#f2f5f8';
  for (let x = 0; x < 64; x += 8) g.fillRect(x, 18, 2, 10);
  // The Tokaido blue stripe below the windows.
  g.fillStyle = '#2e6db4';
  g.fillRect(0, 34, 64, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildTrack(): THREE.Group {
  const g = new THREE.Group();
  const ballast = new THREE.Mesh(
    new THREE.RingGeometry(0.855, 0.945, 72),
    new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: 1, side: THREE.DoubleSide }),
  );
  ballast.rotation.x = -Math.PI / 2;
  ballast.position.y = 0.0015;
  g.add(ballast);

  const railMat = new THREE.MeshStandardMaterial({ color: 0x8d97a3, roughness: 0.35, metalness: 0.8 });
  for (const r of [0.878, 0.922]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(r, 0.005, 8, 96), railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 0.006;
    g.add(rail);
  }
  return g;
}

// A three-car set: capsule bodies share one texture, the head and tail cars
// carry an elongated nose. The whole group sits on the ground inside the globe.
export class Shinkansen {
  readonly group = new THREE.Group();

  private readonly cars: THREE.Group[] = [];
  private angle = 0;

  constructor() {
    const bodyMat = new THREE.MeshStandardMaterial({ map: carTexture(), roughness: 0.35, metalness: 0.1 });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, roughness: 0.35, metalness: 0.1 });
    const bodyGeo = new THREE.CapsuleGeometry(0.034, 0.26, 4, 12);
    bodyGeo.rotateX(Math.PI / 2);
    const noseGeo = new THREE.SphereGeometry(0.034, 12, 10);

    for (let i = 0; i < 3; i++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.scale.set(1, 0.85, 1);
      car.add(body);
      if (i === 0 || i === 2) {
        const nose = new THREE.Mesh(noseGeo, noseMat);
        nose.position.z = i === 0 ? 0.164 : -0.164;
        nose.scale.set(1, 0.85, 2.4);
        car.add(nose);
      }
      this.cars.push(car);
      this.group.add(car);
    }
  }

  update(dt: number): void {
    this.angle += SPEED * dt;
    const dTheta = (CAR_LEN + CAR_GAP) / TRACK_R;
    for (let i = 0; i < this.cars.length; i++) {
      const a = this.angle - i * dTheta;
      const car = this.cars[i]!;
      car.position.set(Math.cos(a) * TRACK_R, 0.042, Math.sin(a) * TRACK_R);
      car.rotation.y = -a;
    }
  }
}