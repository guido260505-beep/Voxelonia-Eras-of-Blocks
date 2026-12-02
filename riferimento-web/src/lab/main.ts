import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import archerModel from '../assets/units/archer-red/model.json';
import houseModel from '../assets/buildings/house/model.json';
import heavyModel from '../assets/units/heavy-red/model.json';
import horseModel from '../assets/units/horse/model.json';
import riderModel from '../assets/units/rider-red/model.json';
import spearmanModel from '../assets/units/spearman-red/model.json';
import { DebrisSystem } from '../game/voxel/debris';
import { ArrowSystem } from '../game/voxel/projectiles';
import { VoxelBuilding } from '../game/voxel/VoxelBuilding';
import { VoxelCavalry } from '../game/voxel/VoxelCavalry';
import { VoxelCharacter, type CharacterAction, type VoxelModelData } from '../game/voxel/VoxelCharacter';
import { BOUNCE_COLOR, FILL_INTENSITY, HEMI_INTENSITY, SKY_COLOR } from '../render/scene';
import { createLabTerrain } from './terrain';

/*
 * Lab: test bench for terrain, lighting and animated combat.
 * Opens at /lab.html and does not touch the main game.
 */

const MODELS = {
  spearman: spearmanModel as unknown as VoxelModelData,
  archer: archerModel as unknown as VoxelModelData,
  heavy: heavyModel as unknown as VoxelModelData,
  rider: riderModel as unknown as VoxelModelData,
  horse: horseModel as unknown as VoxelModelData,
};
type UnitType = 'spearman' | 'archer' | 'heavy' | 'cavalry';
/** Hit points and speed per type: heavy infantry is slow but very sturdy. */
const STATS: Record<UnitType, { hp: number; speed: number; radius: number }> = {
  spearman: { hp: 100, speed: 1.05, radius: 0.28 },
  archer: { hp: 80, speed: 1.05, radius: 0.28 },
  heavy: { hp: 190, speed: 0.75, radius: 0.32 },
  cavalry: { hp: 150, speed: 3.0, radius: 0.6 },
};
const TRIBES = { red: null, blue: '#3E5C9A' } as const;
type Team = keyof typeof TRIBES;
/** Same voxel size for all units: the proportions come from the model sheets. */
const CELL = 0.9 / 56;
type Body = VoxelCharacter | VoxelCavalry;

function createBody(type: UnitType, team: Team): Body {
  const tribeColor = TRIBES[team];
  if (type === 'cavalry') return new VoxelCavalry(MODELS.horse, MODELS.rider, { tribeColor, cellSize: CELL });
  return new VoxelCharacter(MODELS[type], { tribeColor, cellSize: CELL });
}

// ---------- Renderer, scene, lighting ----------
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

const WIDE_CAMERA = new THREE.Vector3(6.5, 7.2, 10.5);
const WIDE_TARGET = new THREE.Vector3(0.6, 1.6, 0.4);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
camera.position.copy(WIDE_CAMERA);
const controls = new OrbitControls(camera, canvas);
controls.target.copy(WIDE_TARGET);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.45;
controls.minDistance = 1.5;
controls.maxDistance = 45;

// Pale sky and warm ground bounce: soft ambient light (same levels as the game, see render/scene.ts).
scene.add(new THREE.HemisphereLight(SKY_COLOR, BOUNCE_COLOR, HEMI_INTENSITY));
// Low, warm sun from behind-left: the backlight of the style frame.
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
// Cool fill light from the camera side, to avoid black faces.
const fill = new THREE.DirectionalLight('#b8c8e0', FILL_INTENSITY);
fill.position.set(10, 6, 14);
scene.add(fill);

// ---------- Terrain, debris, arrows ----------
// Village houses: x, z, rotation. Behind the red line, doors facing the battlefield.
const HOUSES: Array<[number, number, number]> = [
  [-5.6, -7.4, Math.PI / 2 + 0.12],
  [-1.2, -7.9, Math.PI / 2 - 0.06],
  [3.4, -7.3, Math.PI / 2 + 0.04],
];
// With the 90° rotation the long side of the house (~4 units) runs along x.
const terrain = createLabTerrain(40, 7, HOUSES.map(([x, z]) => ({ x, z, halfX: 2.4, halfZ: 1.9 })));
scene.add(terrain.group);
const debris = new DebrisSystem(40000, (x, z) => terrain.heightAt(x, z));
scene.add(debris.mesh);
const arrows = new ArrowSystem(scene);

// ---------- Village ----------
// The door is about 16 voxels tall in the model sheet: with this cell size it is slightly taller than a man.
const HOUSE_CELL = 0.068;
for (const [x, z, rot] of HOUSES) {
  const house = new VoxelBuilding(houseModel as unknown as VoxelModelData, { cellSize: HOUSE_CELL });
  house.placeOn((px, pz) => terrain.heightAt(px, pz), x, z, rot);
  scene.add(house.root);
}

// ---------- Units ----------
interface Unit {
  char: Body;
  type: UnitType;
  radius: number;
  charging: boolean;
  team: Team;
  pos: THREE.Vector2;
  facing: number;
  hp: number;
  cooldown: number;
  alive: boolean;
  target: Unit | null;
}

const units: Unit[] = [];
const showcase: Body[] = [];
const showcaseSpot = new THREE.Vector2(-6.5, -3);

const REACH = 0.85; // spear reach
const CAV_REACH = 1.05;
const GALLOP = 3.0;
const BOW_RANGE = 7.5;
const SPEED = 1.05;
const ARROW_SPEED = 9;

function spawn(type: UnitType, team: Team, x: number, z: number, facing: number): Unit {
  const char = createBody(type, team);
  scene.add(char.root);
  char.root.rotation.y = facing;
  const u: Unit = {
    char,
    type,
    radius: STATS[type].radius,
    charging: type === 'cavalry',
    team,
    pos: new THREE.Vector2(x, z),
    facing,
    hp: STATS[type].hp,
    cooldown: Math.random() * 1.2,
    alive: true,
    target: null,
  };
  if (char instanceof VoxelCharacter) char.onRelease = (from) => shootArrow(u, from);
  units.push(u);
  return u;
}

function setupBattle() {
  for (const u of units) scene.remove(u.char.root);
  units.length = 0;
  pendingHits.length = 0;
  // Red tribe on the high step, facing the river (+Z): spearmen in front, archers behind.
  for (let i = 0; i < 7; i++) spawn('spearman', 'red', -2.4 + i * 0.8, -2.4, 0);
  for (let i = 0; i < 6; i++) spawn('archer', 'red', -2.0 + i * 0.85, -4.0, 0);
  // Blue tribe lower down, facing uphill (-Z): charging with spearmen, archers at the rear.
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 6; i++) {
      spawn('spearman', 'blue', -2.4 + i * 0.9 + Math.random() * 0.2, 3.2 + row * 0.9 + Math.random() * 0.3, Math.PI);
    }
  }
  for (let i = 0; i < 4; i++) spawn('archer', 'blue', -1.6 + i * 1.0, 5.4, Math.PI);
  // Heavy infantry: four blue at the head of the charge, three red defending the center.
  for (let i = 0; i < 4; i++) spawn('heavy', 'blue', -1.2 + i * 0.8, 2.3, Math.PI);
  for (let i = 0; i < 3; i++) spawn('heavy', 'red', -0.8 + i * 0.8, -1.5, 0);
  // Cavalry: the blue charge the red's right flank, the red wait and counterattack.
  for (let i = 0; i < 3; i++) spawn('cavalry', 'blue', 4.2 + i * 1.3, 6.2, Math.PI);
  for (let i = 0; i < 3; i++) spawn('cavalry', 'red', 4.4 + i * 1.3, -3.6, 0);
  battleRunning = false;
  updateStatus();
}

function setupShowcase() {
  for (const c of showcase) scene.remove(c.root);
  showcase.length = 0;
  const lineup: Array<[UnitType, Team]> = [
    ['cavalry', 'blue'],
    ['spearman', 'blue'],
    ['spearman', 'red'],
    ['heavy', 'red'],
    ['archer', 'red'],
    ['archer', 'blue'],
  ];
  lineup.forEach(([type, team], i) => {
    const c = createBody(type, team);
    const x = showcaseSpot.x - 2.2 + i * 0.95 - (i === 0 ? 0.5 : 0);
    c.root.position.set(x, terrain.heightAt(x, showcaseSpot.y), showcaseSpot.y);
    c.root.rotation.y = 0.5;
    scene.add(c.root);
    showcase.push(c);
  });
}

// ---------- Combat simulation ----------
let battleRunning = false;
let timeScale = 1;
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

function damage(target: Unit, from: THREE.Vector2, amount: number) {
  target.hp -= amount;
  if (target.hp <= 0) {
    shatter(target, from);
  } else {
    target.char.play('hit');
    // Recoil: the unit that was hit steps back a little.
    target.pos.add(target.pos.clone().sub(from).normalize().multiplyScalar(0.15));
  }
}

function resolveMelee(attacker: Unit, target: Unit) {
  if (!target.alive || !attacker.alive) return;
  if (target.pos.distanceTo(attacker.pos) > (attacker.type === 'cavalry' ? CAV_REACH : REACH) + target.radius) return;
  const shielded = target.type === 'spearman' || target.type === 'heavy';
  const canBlock = shielded && (target.char.action === 'idle' || target.char.action === 'block');
  if (canBlock && Math.random() < (target.type === 'heavy' ? 0.55 : 0.45)) {
    target.char.play('block');
    return;
  }
  const base = attacker.type === 'heavy' ? 26 : 16;
  damage(target, attacker.pos, base + Math.random() * 12);
}

function shootArrow(shooter: Unit, from: THREE.Vector3) {
  const target = shooter.target;
  if (!target || !target.alive) return;
  // Imprecise aim: the farther the target, the more the arrow scatters.
  const dist = shooter.pos.distanceTo(target.pos);
  const spread = 0.15 + dist * 0.06;
  const aim = new THREE.Vector2(
    target.pos.x + (Math.random() - 0.5) * spread * 2,
    target.pos.y + (Math.random() - 0.5) * spread * 2,
  );
  const to = new THREE.Vector3(aim.x, terrain.heightAt(aim.x, aim.y) + 0.02, aim.y);
  const mesh = (shooter.char as VoxelCharacter).createEquipmentMesh('arrow');
  arrows.fire(mesh, from, to, ARROW_SPEED, () => {
    // Hits whoever is near the landing point (even a different enemy).
    let victim: Unit | null = null;
    let best = Infinity;
    for (const o of units) {
      if (!o.alive || o.team === shooter.team) continue;
      const d = o.pos.distanceTo(aim) - o.radius - 0.08;
      if (d > 0) continue;
      if (d < best) {
        best = d;
        victim = o;
      }
    }
    if (!victim) return false;
    const blockChance = victim.type === 'heavy' ? 0.65 : victim.type === 'spearman' ? 0.3 : 0;
    if (victim.char.action === 'idle' && Math.random() < blockChance) {
      victim.char.play('block');
      return true; // stopped by the shield
    }
    damage(victim, shooter.pos, 12 + Math.random() * 10);
    return true;
  });
}

function stepBattle(dt: number) {
  simTime += dt;
  for (let i = pendingHits.length - 1; i >= 0; i--) {
    if (pendingHits[i].at <= simTime) {
      resolveMelee(pendingHits[i].attacker, pendingHits[i].target);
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

    if (u.type === 'archer') {
      // Archers stand still and shoot as soon as the enemy is in range.
      if (dist <= BOW_RANGE) u.facing = Math.atan2(to.x, to.y);
      if (busy) continue;
      if (dist > BOW_RANGE) {
        if (u.team === 'blue') {
          u.pos.addScaledVector(to.normalize(), SPEED * 0.8 * dt);
          if (u.char.action !== 'walk') u.char.play('walk');
        }
      } else if (u.cooldown <= 0) {
        u.target = enemy;
        u.char.play('attack');
        u.cooldown = 2.2 + Math.random() * 1.4;
      } else if (u.char.action === 'walk') {
        u.char.play('idle');
      }
      continue;
    }

    if (u.type === 'cavalry') {
      stepCavalry(u, enemy, to, dist, busy, dt);
      continue;
    }

    // Spearmen: the red hold the line until the enemy is close; the blue charge.
    const engage = u.team === 'blue' || dist < 2.2;
    if (engage) u.facing = Math.atan2(to.x, to.y);
    if (busy) continue;
    if (dist > REACH && engage) {
      u.pos.addScaledVector(to.normalize(), STATS[u.type].speed * dt * (u.team === 'red' ? 0.6 : 1));
      if (u.char.action !== 'walk') u.char.play('walk');
    } else if (dist <= REACH && u.cooldown <= 0) {
      u.char.play('attack');
      pendingHits.push({ at: simTime + u.char.releaseDelay, attacker: u, target: enemy });
      u.cooldown = 1.4 + Math.random() * 1.2;
    } else if (u.char.action === 'walk') {
      u.char.play('idle');
    }
  }
  // Separation: units do not overlap.
  for (let i = 0; i < units.length; i++) {
    const a = units[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < units.length; j++) {
      const b = units[j];
      if (!b.alive) continue;
      const d = a.pos.distanceTo(b.pos);
      const min = a.radius + b.radius;
      if (d > 0 && d < min) {
        const push = a.pos.clone().sub(b.pos).multiplyScalar(((min - d) / d) * 0.5);
        a.pos.add(push);
        b.pos.sub(push);
      }
    }
  }
}

/**
 * Cavalry: charges at a gallop; the first impact does heavy damage and knocks the target back,
 * then the rider fights with the spear at a walk. If it moves away it can charge again.
 */
function stepCavalry(u: Unit, enemy: Unit, to: THREE.Vector2, dist: number, busy: boolean, dt: number) {
  const cav = u.char as VoxelCavalry;
  const engage = u.team === 'blue' || dist < 6;
  if (!engage) {
    if (cav.action !== 'idle') cav.play('idle');
    return;
  }
  u.facing = Math.atan2(to.x, to.y);
  if (dist > 3) u.charging = true;
  if (u.charging) {
    if (dist > CAV_REACH + enemy.radius) {
      u.pos.addScaledVector(to.clone().normalize(), GALLOP * dt);
      cav.play('walk');
    } else {
      // Charge impact.
      u.charging = false;
      cav.walkSlow();
      cav.play('attack');
      const push = enemy.pos.clone().sub(u.pos).normalize();
      enemy.pos.addScaledVector(push, enemy.type === 'cavalry' || enemy.type === 'heavy' ? 0.2 : 0.6);
      const braced = (enemy.type === 'spearman' || enemy.type === 'heavy') && enemy.char.action === 'idle';
      damage(enemy, u.pos, enemy.type === 'heavy' ? 25 : braced ? 30 : 55);
      u.cooldown = 1.2;
    }
    return;
  }
  if (busy) return;
  if (dist > CAV_REACH + enemy.radius) {
    u.pos.addScaledVector(to.clone().normalize(), SPEED * 0.9 * dt);
    cav.walkSlow();
  } else if (u.cooldown <= 0) {
    cav.play('attack');
    pendingHits.push({ at: simTime + cav.releaseDelay, attacker: u, target: enemy });
    u.cooldown = 1.3 + Math.random() * 1.0;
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
  root.rotation.y += delta * Math.min(1, dt * (u.type === 'cavalry' ? 4 : 8));
}

// ---------- Interface ----------
const statusEl = document.getElementById('status')!;
function updateStatus() {
  const count = (team: Team) => units.filter((u) => u.alive && u.team === team).length;
  statusEl.textContent = `Red tribe ${count('red')} · Blue tribe ${count('blue')}`;
}

document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action as CharacterAction | 'shatter';
    if (action === 'shatter') {
      for (const c of showcase) {
        debris.burst(c.collectWorldVoxels(2), new THREE.Vector3(0.8, 0.3, 1.2), c.cellSize * 1.9);
        c.kill();
      }
      setTimeout(setupShowcase, 2500);
      return;
    }
    for (const c of showcase) {
      if (!(c instanceof VoxelCharacter)) {
        c.play(action);
        continue;
      }
      c.onRelease = (from, forward) => {
        // In the showcase the arrow flies straight ahead for a few meters.
        const to = from.clone().addScaledVector(forward, 6);
        to.y = terrain.heightAt(to.x, to.z) + 0.02;
        arrows.fire(c.createEquipmentMesh('arrow'), from, to, ARROW_SPEED, () => false);
      };
      c.play(action);
    }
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
  controls.target.set(showcaseSpot.x + 0.3, ground + 0.5, showcaseSpot.y);
  camera.position.set(showcaseSpot.x + 1.6, ground + 1.2, showcaseSpot.y + 3.0);
});
document.getElementById('wide')!.addEventListener('click', () => {
  controls.target.copy(WIDE_TARGET);
  camera.position.copy(WIDE_CAMERA);
});

// ---------- Main loop ----------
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
  for (const c of showcase) c.update(dt);
  arrows.update(dt);
  debris.update(dt);
  controls.update();
  renderer.render(scene, camera);
});

// Console access for debugging.
Object.assign(window, { lab: { scene, camera, controls, units, showcase, terrain, renderer } });
