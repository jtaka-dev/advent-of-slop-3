import * as THREE from 'three';

// Shared dimensions of the snow globe, in scene units.
export const GLOBE_R = 1.5;
export const GLOBE_CENTER = new THREE.Vector3(0, 1.85, 0);
export const GROUND_Y = 0.72;
// The sphere's cross-section radius at GROUND_Y, slightly inset so petals never clip the glass.
export const GROUND_R = 0.975;

export function buildGlobe(): THREE.Group {
  const g = new THREE.Group();

  const wood = new THREE.MeshStandardMaterial({ color: 0x6f4a2e, roughness: 0.72, metalness: 0.05 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.5, 0.62, 56), wood);
  base.position.y = 0.31;
  g.add(base);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.045, 14, 72),
    new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.3, metalness: 0.8 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.62;
  g.add(ring);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(GROUND_R, 56),
    new THREE.MeshStandardMaterial({ color: 0x26332b, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = GROUND_Y;
  g.add(ground);

  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_R, 64, 48),
    new THREE.MeshPhysicalMaterial({
      transmission: 1,
      thickness: 0.05,
      roughness: 0.03,
      ior: 1.15,
      transparent: true,
      envMapIntensity: 1.2,
    }),
  );
  glass.position.copy(GLOBE_CENTER);
  g.add(glass);

  return g;
}