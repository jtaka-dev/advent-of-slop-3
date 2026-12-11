import * as THREE from 'three';

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const UP = new THREE.Vector3(0, 1, 0);

function strut(a: THREE.Vector3, b: THREE.Vector3, rBottom: number, rTop: number, mat: THREE.Material): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, len, 10), mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  dir.normalize();
  mesh.quaternion.setFromUnitVectors(UP, dir);
  return mesh;
}

function tokyoTower(): THREE.Group {
  const g = new THREE.Group();
  const orange = new THREE.MeshStandardMaterial({ color: 0xff5a30, roughness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0xd8431f, roughness: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.5 });

  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    const foot = new THREE.Vector3(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3);
    const top = new THREE.Vector3(Math.cos(a) * 0.075, 0.6, Math.sin(a) * 0.075);
    g.add(strut(foot, top, 0.048, 0.026, orange));
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 8, 24), dark);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.28;
  g.add(ring);

  g.add(strut(new THREE.Vector3(0, 0.55, 0), new THREE.Vector3(0, 1.16, 0), 0.082, 0.038, orange));

  const deck1 = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.11, 0.06, 16), dark);
  deck1.position.y = 0.62;
  g.add(deck1);
  const deck2 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.05, 16), dark);
  deck2.position.y = 1.16;
  g.add(deck2);

  g.add(strut(new THREE.Vector3(0, 1.16, 0), new THREE.Vector3(0, 1.36, 0), 0.03, 0.014, orange));
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.009, 0.24, 8), white);
  antenna.position.y = 1.47;
  g.add(antenna);
  return g;
}

function skytree(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xd9e0ee, roughness: 0.45, metalness: 0.15 });
  const deck = new THREE.MeshStandardMaterial({ color: 0x93a5c4, roughness: 0.4, metalness: 0.3 });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.055, 1.42, 12), body);
  shaft.position.y = 0.71;
  g.add(shaft);
  const d1 = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.035, 14), deck);
  d1.position.y = 0.92;
  g.add(d1);
  const d2 = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 14), deck);
  d2.position.y = 1.26;
  g.add(d2);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.007, 0.3, 8), body);
  ant.position.y = 1.56;
  g.add(ant);
  return g;
}

function windowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#10141f';
  ctx.fillRect(0, 0, 64, 128);
  const lit = ['#ffd98a', '#ffe9b8', '#9fd4ff', '#ffb3c7', '#fff3d1'];
  for (let y = 4; y < 124; y += 8) {
    for (let x = 4; x < 60; x += 8) {
      if (Math.random() < 0.5) {
        ctx.globalAlpha = 0.45 + Math.random() * 0.55;
        ctx.fillStyle = lit[Math.floor(Math.random() * lit.length)]!;
        ctx.fillRect(x, y, 5, 5);
      }
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Places to keep clear when scattering buildings: tower, Skytree, torii, sakura trees.
const CLEAR_SPOTS: [number, number, number][] = [
  [0.28, 0.28, 0.45],
  [0, 0, 0.45],
  [-0.42, -0.18, 0.48],
  [0.32, -0.12, 0.42],
  [0.55, 0.35, 0.24],
  [0.08, 0.62, 0.2],
  [0.72, 0.42, 0.16],
  [-0.82, 0.05, 0.16],
  [0.1, 0.8, 0.16],
  [-0.25, -0.75, 0.16],
  [0.68, -0.4, 0.16],
  [-0.12, 0.5, 0.14],
];

function buildings(): THREE.Group {
  const g = new THREE.Group();
  const tex = windowTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    color: 0xbfc6d8,
    roughness: 0.9,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.55,
  });
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);

  let placed = 0;
  let guard = 0;
  while (placed < 34 && guard++ < 500) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.2 + Math.random() * 0.58;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (CLEAR_SPOTS.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr)) continue;
    const h = 0.12 + Math.pow(Math.random(), 2.2) * 0.72;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, 0, z);
    m.scale.set(rand(0.06, 0.15), h, rand(0.06, 0.15));
    m.rotation.y = Math.random() * Math.PI;
    g.add(m);
    placed++;
  }
  return g;
}

function sakuraTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.017, 0.11, 7),
    new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.95 }),
  );
  trunk.position.y = 0.055;
  g.add(trunk);
  const bloom = new THREE.MeshStandardMaterial({
    color: 0xf6b3c5,
    roughness: 0.9,
    flatShading: true,
    emissive: 0xff8fb0,
    emissiveIntensity: 0.08,
  });
  const blobs: [number, number, number, number][] = [
    [0, 0.14, 0, 0.062],
    [0.04, 0.11, 0.03, 0.045],
    [-0.045, 0.115, -0.02, 0.042],
    [0.01, 0.1, -0.045, 0.038],
  ];
  for (const [x, y, z, r] of blobs) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), bloom);
    b.position.set(x, y, z);
    g.add(b);
  }
  g.scale.setScalar(scale);
  return g;
}

function torii(): THREE.Group {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xc8342b, roughness: 0.55 });
  const post = new THREE.CylinderGeometry(0.008, 0.01, 0.13, 8);
  const p1 = new THREE.Mesh(post, red);
  p1.position.set(-0.05, 0.065, 0);
  const p2 = new THREE.Mesh(post, red);
  p2.position.set(0.05, 0.065, 0);
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 0.02), red);
  kasagi.position.y = 0.135;
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.011, 0.016), red);
  nuki.position.y = 0.105;
  g.add(p1, p2, kasagi, nuki);
  return g;
}

// The miniature city, built so that y = 0 is the ground inside the globe.
export function buildTokyo(): THREE.Group {
  const city = new THREE.Group();

  const tower = tokyoTower();
  tower.scale.setScalar(0.8);
  tower.position.set(0.32, 0, -0.12);
  city.add(tower);

  const tree = skytree();
  tree.position.set(0.55, 0, 0.35);
  city.add(tree);

  city.add(buildings());

  const spots: [number, number, number][] = [
    [0.72, 0.42, 1],
    [-0.82, 0.05, 1.1],
    [0.1, 0.8, 0.9],
    [-0.25, -0.75, 1],
    [0.68, -0.4, 0.85],
    [-0.12, 0.5, 0.8],
  ];
  for (const [x, z, s] of spots) {
    const t = sakuraTree(s);
    t.position.set(x, 0, z);
    city.add(t);
  }

  const gate = torii();
  gate.position.set(0.08, 0, 0.62);
  gate.rotation.y = -0.4;
  city.add(gate);

  return city;
}