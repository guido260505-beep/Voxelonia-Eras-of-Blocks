import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import spearmanModel from '../assets/units/spearman-red/model.json';
import { DebrisSystem } from '../game/voxel/debris';
import { VoxelCharacter, type CharacterAction, type VoxelModelData } from '../game/voxel/VoxelCharacter';
import { createLabTerrain } from './terrain';

/*
 * Laboratorio: banco di prova per terreno, luce e combattimento animato.
 * Si apre su /lab.html e non tocca il gioco principale.
 */

const model = spearmanModel as unknown as VoxelModelData;
const TRIBES = { red: null, blue: '#3E5C9A' } as const;
type Team = keyof typeof TRIBES;

// ---------- Renderer, scena, luce ----------
const canvas = document.getElementById('scene') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const haze = new THREE.Color('#d9cfb8');
scene.background = haze;
scene.fog = new THREE.Fog(haze, 26, 62);

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
camera.position.set(6.5, 7.2, 10.5);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0.6, 1.6, 0.4);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.45;
controls.minDistance = 2;
controls.maxDistance = 45;

// Cielo pallido e terra oliva: luce ambiente morbida.
scene.add(new THREE.HemisphereLight('#dfe6ec', '#5b5a3a', 1.1));
// Sole basso e caldo da dietro-sinistra: il controluce del frame di stile.
const sun = new THREE.DirectionalLight('#ffe3b8', 2.6);
sun.position.set(-14, 11, -16);
sun.target.position.set(0, 0, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
const sc = sun.shadow.camera;
sc.left = -22;
sc.right = 22;
sc.top = 22;
sc.bottom = -22;
sc.near = 1;
sc.far = 70;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
// Luce di riempimento fredda dal lato della camera, per non avere facce nere.
const fill = new THREE.DirectionalLight('#b8c8e0', 0.55);
fill.position.set(10, 6, 14);
scene.add(fill);

// ---------- Terreno e schegge ----------
const terrain = createLabTerrain();
scene.add(terrain.group);
const debris = new DebrisSystem(40000, (x, z) => terrain.heightAt(x, z));
scene.add(debris.mesh);

// ---------- Unità ----------
interface Unit {
  char: VoxelCharacter;
  team: Team;
  pos: THREE.Vector2;
  home: THREE.Vector2;
  facing: number;
  hp: number;
  cooldown: number;
  alive: boolean;
}

const units: Unit[] = [];
let showcase: VoxelCharacter;
const showcaseSpot = new THREE.Vector2(-6.5, -3);

function spawn(team: Team, x: number, z: number, facing: number): Unit {
  const char = new VoxelCharacter(model, { tribeColor: TRIBES[team], height: 0.9 });
  scene.add(char.root);
  const u: Unit = {
    char,
    team,
    pos: new THREE.Vector2(x, z),
    home: new THREE.Vector2(x, z),
    facing,
    hp: 100,
    cooldown: Math.random() * 0.6,
    alive: true,
  };
  units.push(u);
  return u;
}

function setupBattle() {
  for (const u of units) scene.remove(u.char.root);
  units.length = 0;
  // Linea rossa sul gradone alto, rivolta verso il fiume (+Z).
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 7; i++) {
      spawn('red', -2.4 + i * 0.8 + (row % 2) * 0.4, -2.4 - row * 0.85, 0);
    }
  }
  // Tribù blu più in basso, verso il fiume, rivolta in salita (-Z).
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 7; i++) {
      spawn('blue', -2.6 + i * 0.85 + Math.random() * 0.2, 3.2 + row * 0.9 + Math.random() * 0.3, Math.PI);
    }
  }
  battleRunning = false;
  updateStatus();
}

function setupShowcase() {
  showcase = new VoxelCharacter(model, { tribeColor: null, height: 0.9 });
  showcase.root.position.set(showcaseSpot.x, terrain.heightAt(showcaseSpot.x, showcaseSpot.y), showcaseSpot.y);
  showcase.root.rotation.y = 0.5;
  scene.add(showcase.root);
  const blue = new VoxelCharacter(model, { tribeColor: TRIBES.blue, height: 0.9 });
  blue.root.position.set(showcaseSpot.x - 1.1, terrain.heightAt(showcaseSpot.x - 1.1, showcaseSpot.y), showcaseSpot.y);
  blue.root.rotation.y = 0.5;
  scene.add(blue.root);
  showcasePartner = blue;
}
let showcasePartner: VoxelCharacter;

// ---------- Simulazione del combattimento ----------
let battleRunning = false;
let timeScale = 1;
const REACH = 0.85;
const SPEED = 1.05;
const pendingHits: Array<{ at: number; attacker: Unit; target: Unit }> = [];
let simTime = 0;

function nearestEnemy(u: Unit): Unit | null {
  let best: Unit | null = null;
  let bestD = Infinity;
  for (const o of units) {
    if (!o.alive || o.team === u.team) continue;
    const d = o.pos.distanceToSquared(u.pos);
    if (d < bestD) {
      bestD = d;
      best = o;
    }
  }
  return best;
}

function shatter(target: Unit, from: THREE.Vector2) {
  const dir = target.pos.clone().sub(from).normalize();
  const voxels = target.char.collectWorldVoxels(3);
  debris.burst(voxels, new THREE.Vector3(dir.x * 1.2, 0.2, dir.y * 1.2), target.char.cellSize * 1.7);
  target.char.kill();
  target.alive = false;
  updateStatus();
}

function resolveHit(attacker: Unit, target: Unit) {
  if (!target.alive || !attacker.alive) return;
  if (target.pos.distanceTo(attacker.pos) > REACH + 0.35) return;
  const canBlock = target.char.action === 'idle' || target.char.action === 'block';
  if (canBlock && Math.random() < 0.45) {
    target.char.play('block');
    return;
  }
  target.hp -= 16 + Math.random() * 12;
  if (target.hp <= 0) {
    shatter(target, attacker.pos);
  } else {
    target.char.play('hit');
    // Rinculo: il colpito arretra un poco.
    const push = target.pos.clone().sub(attacker.pos).normalize().multiplyScalar(0.18);
    target.pos.add(push);
  }
}

function stepBattle(dt: number) {
  simTime += dt;
  for (let i = pendingHits.length - 1; i >= 0; i--) {
    if (pendingHits[i].at <= simTime) {
      resolveHit(pendingHits[i].attacker, pendingHits[i].target);
      pendingHits.splice(i, 1);
    }
  }
  for (const u of units) {
    if (!u.alive) continue;
    u.cooldown -= dt;
    const enemy = nearestEnemy(u);
    if (!enemy) {
      if (u.char.action === 'walk') u.char.play('idle');
      continue;
    }
    const to = enemy.pos.clone().sub(u.pos);
    const dist = to.length();
    const busy = u.char.action === 'attack' || u.char.action === 'hit' || u.char.action === 'block';
    // I rossi tengono la linea finché il nemico non è vicino; i blu caricano.
    const engage = u.team === 'blue' || dist < 2.2;
    if (engage) u.facing = Math.atan2(to.x, to.y);
    if (busy) continue;
    if (dist > REACH && engage) {
      u.pos.addScaledVector(to.normalize(), SPEED * dt * (u.team === 'red' ? 0.6 : 1));
      if (u.char.action !== 'walk') u.char.play('walk');
    } else if (dist <= REACH && u.cooldown <= 0) {
      u.char.play('attack');
      pendingHits.push({ at: simTime + 0.3, attacker: u, target: enemy });
      u.cooldown = 1.4 + Math.random() * 1.2;
    } else if (u.char.action === 'walk') {
      u.char.play('idle');
    }
  }
  // Separazione: le unità non si compenetrano.
  for (let i = 0; i < units.length; i++) {
    const a = units[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < units.length; j++) {
      const b = units[j];
      if (!b.alive) continue;
      const d = a.pos.distanceTo(b.pos);
      const min = 0.55;
      if (d > 0 && d < min) {
        const push = a.pos.clone().sub(b.pos).multiplyScalar(((min - d) / d) * 0.5);
        a.pos.add(push);
        b.pos.sub(push);
      }
    }
  }
}

function syncUnit(u: Unit, dt: number) {
  const root = u.char.root;
  const ground = terrain.heightAt(u.pos.x, u.pos.y);
  root.position.x = u.pos.x;
  root.position.z = u.pos.y;
  root.position.y += (ground - root.position.y) * Math.min(1, dt * 14);
  let delta = u.facing - root.rotation.y;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  root.rotation.y += delta * Math.min(1, dt * 8);
}

// ---------- Interfaccia ----------
const statusEl = document.getElementById('status')!;
function updateStatus() {
  const red = units.filter((u) => u.alive && u.team === 'red').length;
  const blue = units.filter((u) => u.alive && u.team === 'blue').length;
  statusEl.textContent = `Tribù rossa ${red} · Tribù blu ${blue}`;
}

document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action as CharacterAction | 'shatter';
    if (action === 'shatter') {
      const voxels = showcase.collectWorldVoxels(2);
      debris.burst(voxels, new THREE.Vector3(0.8, 0.5, 1.5), showcase.cellSize * 1.9);
      showcase.kill();
      setTimeout(() => {
        scene.remove(showcase.root);
        const partner = showcasePartner;
        scene.remove(partner.root);
        setupShowcase();
      }, 2500);
      return;
    }
    showcase.play(action);
    showcasePartner.play(action);
  });
});
document.getElementById('charge')!.addEventListener('click', () => {
  battleRunning = true;
});
document.getElementById('reset')!.addEventListener('click', () => setupBattle());
const slowBtn = document.getElementById('slow')!;
slowBtn.addEventListener('click', () => {
  timeScale = timeScale === 1 ? 0.3 : 1;
  slowBtn.classList.toggle('active', timeScale !== 1);
});
document.getElementById('close')!.addEventListener('click', () => {
  const ground = terrain.heightAt(showcaseSpot.x, showcaseSpot.y);
  controls.target.set(showcaseSpot.x - 0.55, ground + 0.5, showcaseSpot.y);
  camera.position.set(showcaseSpot.x + 0.9, ground + 1.1, showcaseSpot.y + 2.4);
});
document.getElementById('wide')!.addEventListener('click', () => {
  controls.target.set(0.6, 1.6, 0.4);
  camera.position.set(6.5, 7.2, 10.5);
});

// ---------- Ciclo principale ----------
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

setupShowcase();
setupBattle();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05) * timeScale;
  if (battleRunning) stepBattle(dt);
  for (const u of units) {
    syncUnit(u, dt);
    u.char.update(dt);
  }
  showcase.update(dt);
  showcasePartner.update(dt);
  debris.update(dt);
  controls.update();
  renderer.render(scene, camera);
});

// Accesso da console per il debug.
Object.assign(window, { lab: { scene, camera, controls, units, terrain, renderer } });
