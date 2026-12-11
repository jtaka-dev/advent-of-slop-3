import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildGlobe, GLOBE_CENTER, GLOBE_R, GROUND_Y, GROUND_R } from './globe';
import { buildTokyo } from './tokyo';
import { Godzilla } from './godzilla';
import { playRoarNow } from './roar';
import { Fuji } from './fuji';
import { buildTrack, Shinkansen } from './train';
import { PetalField } from './petals';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const style = document.createElement('style');
style.textContent = `
  html, body { margin: 0; height: 100%; overflow: hidden; background: #0d1329; }
  #app, #app canvas { position: fixed; inset: 0; }
  .hud {
    position: fixed; left: 50%; bottom: 1.1rem; transform: translateX(-50%);
    display: flex; gap: 0.7rem; align-items: center; z-index: 2147483000;
    font: 500 0.85rem/1.2 system-ui, sans-serif; color: #d8dcef; white-space: nowrap;
  }
  .hud button {
    border: 1px solid #ffffff2e; border-radius: 999px; padding: 0.5rem 1rem;
    background: #141a30cc; color: #ffd7e2; font: inherit; font-weight: 700;
    cursor: pointer; backdrop-filter: blur(6px);
  }
  .hud button:hover { background: #232b4acc; }
  .hud span { opacity: 0.65; }
  @media (max-width: 560px) { .hud span { display: none; } }
`;
document.head.appendChild(style);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1329);
scene.fog = new THREE.Fog(0x0d1329, 9, 18);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.22;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 50);
camera.position.set(0, 2.1, 5.4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.6, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 3;
controls.maxDistance = 9;
controls.minPolarAngle = 0.35;
controls.maxPolarAngle = 1.6;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.6;

let resumeTimer: number | undefined;
controls.addEventListener('start', () => {
  controls.autoRotate = false;
  window.clearTimeout(resumeTimer);
});
controls.addEventListener('end', () => {
  resumeTimer = window.setTimeout(() => {
    controls.autoRotate = true;
  }, 5000);
});

// Everything that belongs to the globe, so a shake can wobble it as one piece.
const world = new THREE.Group();
scene.add(world);
world.add(buildGlobe());

const tokyo = buildTokyo();
tokyo.position.y = GROUND_Y;
world.add(tokyo);

const fuji = new Fuji();
fuji.group.position.set(-0.42, GROUND_Y, -0.18);
world.add(fuji.group);

const godzilla = new Godzilla();
world.add(godzilla.group);
const track = buildTrack();
track.position.y = GROUND_Y;
world.add(track);

const shinkansen = new Shinkansen();
shinkansen.group.position.y = GROUND_Y;
world.add(shinkansen.group);

const petals = new PetalField({
  count: 700,
  center: GLOBE_CENTER.clone(),
  radius: GLOBE_R - 0.06,
  groundY: GROUND_Y,
  groundR: GROUND_R,
});
world.add(petals.mesh);

scene.add(new THREE.HemisphereLight(0x7f8fc9, 0x2a1e2e, 0.6));
const key = new THREE.DirectionalLight(0xcfdcff, 2.0);
key.position.set(4, 6, 3);
scene.add(key);
// Decay 1 so the pink fill stays gentle near the ground instead of blowing
// out anything standing close to it.
const glow = new THREE.PointLight(0xffa8c4, 1.2, 6, 1);
glow.position.set(0, 2.4, 0.4);
scene.add(glow);

// Stars behind the globe.
const starCount = 400;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const v = new THREE.Vector3().randomDirection().multiplyScalar(9 + Math.random() * 7);
  starPos.set([v.x, v.y, v.z], i * 3);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
scene.add(
  new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbfc9ff, size: 0.05, transparent: true, opacity: 0.85, fog: false })),
);

// A moon, painted on a canvas and hung as a sprite.
const moonCanvas = document.createElement('canvas');
moonCanvas.width = moonCanvas.height = 128;
const mctx = moonCanvas.getContext('2d')!;
const grad = mctx.createRadialGradient(64, 64, 10, 64, 64, 64);
grad.addColorStop(0, 'rgba(250,244,220,1)');
grad.addColorStop(0.5, 'rgba(250,244,220,1)');
grad.addColorStop(0.6, 'rgba(240,230,200,0.35)');
grad.addColorStop(1, 'rgba(240,230,200,0)');
mctx.fillStyle = grad;
mctx.fillRect(0, 0, 128, 128);
const moon = new THREE.Sprite(
  new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(moonCanvas), fog: false, transparent: true, depthWrite: false }),
);
moon.position.set(-3.2, 3.5, -6.5);
moon.scale.setScalar(1.3);
scene.add(moon);

let wobble = 0;
function shakeGlobe(): void {
  petals.shake();
  if (godzilla.shake()) playRoarNow();
  wobble = 1;
}

const hud = document.createElement('div');
hud.className = 'hud';
const shakeButton = document.createElement('button');
shakeButton.type = 'button';
shakeButton.textContent = 'Shake the globe';
shakeButton.addEventListener('click', shakeGlobe);
const hint = document.createElement('span');
hint.textContent = 'drag to spin · double-click to shake';
hud.append(shakeButton, hint);
document.body.appendChild(hud);
renderer.domElement.addEventListener('dblclick', shakeGlobe);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const clock = new THREE.Clock();
let elapsed = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  petals.update(dt, elapsed);
  shinkansen.update(dt);
  fuji.update(dt, elapsed);
  godzilla.update(dt, elapsed);
  controls.update();

  if (wobble > 0) {
    wobble = Math.max(0, wobble - dt * 1.6);
    const k = wobble * wobble;
    world.rotation.z = Math.sin(elapsed * 26) * 0.045 * k;
    world.rotation.x = Math.cos(elapsed * 22) * 0.035 * k;
  } else {
    world.rotation.set(0, 0, 0);
  }

  renderer.render(scene, camera);
});