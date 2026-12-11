import * as THREE from 'three';

// Shared dimensions of the snow globe, in scene units.
export const GLOBE_R = 1.5;
export const GLOBE_CENTER = new THREE.Vector3(0, 1.85, 0);
export const GROUND_Y = 0.72;
// The sphere's cross-section radius at GROUND_Y, slightly inset so petals never clip the glass.
export const GROUND_R = 0.975;

// Engraved plate on the front of the base. The segment's radii follow the cone's
// slope, nudged outward, so the plate hugs the wood instead of cutting through it.
function nameplate(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#c8a24c');
  grad.addColorStop(0.5, '#a9853c');
  grad.addColorStop(1, '#8f6f2e');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#6f5622';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 496, 112);
  g.fillStyle = '#3d2e10';
  g.font = 'bold 56px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('TOKYO', 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const yBottom = 0.32;
  const yTop = 0.48;
  const coneR = (y: number) => 1.5 - 0.5161 * y;
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(
      coneR(yTop) + 0.008,
      coneR(yBottom) + 0.008,
      yTop - yBottom,
      24,
      1,
      true,
      -0.45,
      0.9,
    ),
    new THREE.MeshStandardMaterial({ map: tex, metalness: 0.35, roughness: 0.45 }),
  );
  plate.position.y = (yTop + yBottom) / 2;
  return plate;
}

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

  g.add(nameplate());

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