import * as THREE from 'three';

// Fuji stands off to one side of the city; buildings keep clear of it via CLEAR_SPOTS in tokyo.ts.
// The group is placed at this spot by main.ts.

interface Cloud {
  group: THREE.Group;
  radius: number;
  height: number;
  speed: number;
  angle: number;
  phase: number;
}

function mountainGeometry(): THREE.LatheGeometry {
  const pts: [number, number][] = [
    [0.38, 0],
    [0.28, 0.16],
    [0.19, 0.38],
    [0.1, 0.62],
    [0.055, 0.84],
    [0.04, 0.95],
    [0.027, 0.92],
    [0, 0.89],
  ];
  return new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    40,
  );
}

// The snow cap hugs the body slightly outside it so nothing z-fights.
function snowGeometry(): THREE.LatheGeometry {
  const pts: [number, number][] = [
    [0.157, 0.47],
    [0.11, 0.62],
    [0.061, 0.84],
    [0.046, 0.95],
    [0.032, 0.92],
    [0.005, 0.89],
  ];
  return new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    40,
  );
}

function cloudMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xdfe6f2,
    roughness: 1,
    emissive: 0x8899bb,
    emissiveIntensity: 0.18,
  });
}

// A mountain with a few puffball clouds drifting around it.
export class Fuji {
  readonly group = new THREE.Group();

  private readonly clouds: Cloud[] = [];

  constructor() {
    const body = new THREE.Mesh(
      mountainGeometry(),
      new THREE.MeshStandardMaterial({ color: 0x5f6f9a, roughness: 0.95 }),
    );
    this.group.add(body);

    const snow = new THREE.Mesh(
      snowGeometry(),
      new THREE.MeshStandardMaterial({ color: 0xf2f5fa, roughness: 0.8, side: THREE.DoubleSide }),
    );
    this.group.add(snow);

    const puff = new THREE.SphereGeometry(1, 10, 8);
    const mat = cloudMaterial();
    const puffs: [number, number, number, number][] = [
      [0, 0, 0, 0.09],
      [0.09, -0.01, 0.02, 0.07],
      [-0.08, -0.015, -0.01, 0.06],
      [0.02, 0.03, -0.05, 0.05],
    ];
    const orbit: [number, number, number][] = [
      [0.34, 0.62, 0.12],
      [0.45, 0.8, -0.09],
      [0.4, 1.0, 0.07],
      [0.52, 0.5, -0.13],
    ];
    for (let i = 0; i < orbit.length; i++) {
      const cloud = new THREE.Group();
      for (const [x, y, z, s] of puffs) {
        const m = new THREE.Mesh(puff, mat);
        m.position.set(x, y, z);
        m.scale.set(s, s * 0.62, s * 0.8);
        cloud.add(m);
      }
      this.clouds.push({
        group: cloud,
        radius: orbit[i]![0],
        height: orbit[i]![1],
        speed: orbit[i]![2],
        angle: (i / orbit.length) * Math.PI * 2,
        phase: i * 1.7,
      });
      this.group.add(cloud);
    }
  }

  update(dt: number, t: number): void {
    for (const c of this.clouds) {
      c.angle += c.speed * dt;
      c.group.position.set(
        Math.cos(c.angle) * c.radius,
        c.height + Math.sin(t * 0.5 + c.phase) * 0.03,
        Math.sin(c.angle) * c.radius,
      );
    }
  }
}