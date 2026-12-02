import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { VoxelBuilding } from '../game/voxel/VoxelBuilding';
import { VoxelCharacter, type VoxelModelData } from '../game/voxel/VoxelCharacter';
import { createGameLights, SUN_OFFSET, FILL_OFFSET } from '../render/scene';

/*
 * Model viewer: /lab.html?view=models
 * Shows each voxel model next to the views cut out of its Flow sheet, to check that the
 * converter (tools/png_to_voxels.py) keeps the look of the sheet.
 *
 * Light modes:
 * - neutral: even white light (ambient + a soft headlight), no tone mapping;
 * - albedo: unlit, so the screen shows the vertex colors (palette x ambient occlusion x jitter);
 * - game: the game's lights and tone mapping (low warm sun from behind).
 * URL parameters: model=buildings/hut-stone, light=neutral|albedo|game, cam=front|side|back|iso|top|game,
 * pose=sheet|idle|walk. `window.viewer` exposes set(), capture() and stats() for scripted checks.
 */

type Light = 'neutral' | 'albedo' | 'game';
type View = 'front' | 'side' | 'back' | 'iso' | 'top' | 'game';
type Pose = 'sheet' | 'idle' | 'walk';

const modelLoaders = import.meta.glob<VoxelModelData>('../assets/**/model.json', { import: 'default' });
const sheetUrls = import.meta.glob<string>('../assets/**/{front,side,back,iso}.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** "buildings/hut-stone" -> loader */
const MODELS = new Map<string, () => Promise<VoxelModelData>>();
for (const [path, load] of Object.entries(modelLoaders)) {
  MODELS.set(path.replace('../assets/', '').replace('/model.json', ''), load);
}
const sheetFor = (key: string, view: string): string | undefined => sheetUrls[`../assets/${key}/${view}.png`];

const params = new URLSearchParams(location.search);
const state = {
  model: params.get('model') ?? 'buildings/hut-stone',
  light: (params.get('light') as Light) ?? 'neutral',
  view: (params.get('cam') ?? 'front') as View,
  pose: (params.get('pose') as Pose) ?? 'sheet',
};
if (!MODELS.has(state.model)) state.model = [...MODELS.keys()][0];

// ---------- Page ----------
document.querySelector('.panel')?.remove();
document.title = 'Voxelonia · Model viewer';
const style = document.createElement('style');
style.textContent = `
  body { display: flex; background: #b4b4b4; }
  #scene { flex: 1 1 auto; width: auto !important; height: 100vh; min-width: 0; }
  @media (max-width: 760px) {
    body { flex-direction: column; }
    #scene { width: 100vw !important; height: 60vh; flex: 0 0 60vh; }
    .mv { width: 100% !important; flex: 1 1 auto !important; height: 40vh !important; }
  }
  .mv { width: min(420px, 40vw); flex: 0 0 auto; height: 100vh; overflow-y: auto; padding: 12px 14px;
        background: #2a241e; color: #f1e9d8; font: 12px/1.4 Inter, system-ui, sans-serif; box-sizing: border-box; }
  .mv h1 { margin: 0 0 8px; font: 700 20px/1.1 'Cormorant Garamond', Georgia, serif; }
  .mv h2 { margin: 12px 0 5px; font: 600 10px/1 Inter, sans-serif; letter-spacing: .12em; text-transform: uppercase; color: #c9a45c; }
  .mv .row { display: flex; flex-wrap: wrap; gap: 4px; }
  .mv button { flex: 0 0 auto; padding: 4px 8px; font-size: 11px; }
  .mv button.active { background: linear-gradient(#8a3428, #6e2a20); border-color: #c46a52; }
  .mv .sheet { background: #b4b4b4; border-radius: 4px; padding: 8px; text-align: center; }
  .mv .sheet img { max-width: 100%; max-height: 46vh; image-rendering: auto; }
  .mv .thumbs { display: flex; gap: 6px; margin-top: 6px; }
  .mv .thumbs img { height: 70px; background: #b4b4b4; border-radius: 3px; padding: 3px; cursor: pointer; }
  .mv .thumbs img.active { outline: 2px solid #c9a45c; }
  .mv #mv-info { color: #b9ad94; font-variant-numeric: tabular-nums; white-space: pre-wrap; margin-top: 8px; }
`;
document.head.append(style);
const panel = document.createElement('div');
panel.className = 'mv';
panel.innerHTML = `
  <h1>Model viewer</h1>
  <a href="/lab.html" style="color:#c9a45c">← back to the lab</a>
  <h2>Model</h2><div class="row" id="mv-models"></div>
  <h2>Light</h2><div class="row" id="mv-light"></div>
  <h2>Camera</h2><div class="row" id="mv-view"></div>
  <h2>Pose (characters)</h2><div class="row" id="mv-pose"></div>
  <h2>Sheet</h2><div class="sheet"><img id="mv-sheet" alt="" /></div>
  <div class="thumbs" id="mv-thumbs"></div>
  <div id="mv-info"></div>
`;
document.body.append(panel);

function buttons(id: string, values: string[], current: () => string, pick: (v: string) => void) {
  const row = document.getElementById(id)!;
  row.innerHTML = '';
  for (const v of values) {
    const b = document.createElement('button');
    b.textContent = v.split('/').pop()!;
    b.classList.toggle('active', v === current());
    b.onclick = () => pick(v);
    row.append(b);
  }
}

// ---------- Renderer ----------
const canvas = document.getElementById('scene') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const GREY = new THREE.Color('#b4b4b4');
const HAZE = new THREE.Color('#d9cfb8');
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

// Neutral: white ambient plus a soft headlight that follows the camera (shape stays readable).
const neutral = new THREE.Group();
neutral.add(new THREE.AmbientLight('#ffffff', 1.9));
const headlight = new THREE.DirectionalLight('#ffffff', 1.1);
camera.add(headlight);
headlight.position.set(-0.4, 0.6, 1);
headlight.target.position.set(0, 0, -1);
camera.add(headlight.target);
scene.add(camera, neutral);

const game = createGameLights();
const gameLights = new THREE.Group();
gameLights.add(game.hemi, game.sun, game.sun.target, game.fill);
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(6, 48).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: '#7d7a5a', roughness: 1 }),
);
ground.receiveShadow = true;
gameLights.add(ground);
scene.add(gameLights);

const albedoMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });

// ---------- Model ----------
let current: { root: THREE.Object3D; character?: VoxelCharacter; size: THREE.Vector3 } | null = null;
let loadToken = 0;

async function loadModel() {
  const token = ++loadToken;
  const data = await MODELS.get(state.model)!();
  if (token !== loadToken) return;
  if (current) scene.remove(current.root);
  const { cols, rows, depth } = data.grid;
  // Same on-screen size for every model: the largest side is 2 units.
  const cellSize = 2 / Math.max(cols, rows, depth);
  const isCharacter = !!data.parts.torso && !!data.parts.armR;
  let root: THREE.Object3D;
  let character: VoxelCharacter | undefined;
  if (isCharacter && state.pose !== 'sheet') {
    character = new VoxelCharacter(data, { tribeColor: null, cellSize });
    character.play(state.pose === 'walk' ? 'walk' : 'idle');
    root = character.root;
  } else {
    // Rest pose: every part at its pivot, exactly as cut from the sheet (no foundation).
    const b = new VoxelBuilding(data, { cellSize, foundation: 'none' });
    root = b.root;
  }
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.userData.litMaterial = m.material;
  });
  scene.add(root);
  current = { root, character, size: new THREE.Vector3(cols, rows, depth).multiplyScalar(cellSize) };
  applyLight();
  setView(state.view);
  updatePanel();
}

function applyLight() {
  const albedo = state.light === 'albedo';
  neutral.visible = state.light === 'neutral';
  headlight.visible = state.light === 'neutral';
  gameLights.visible = state.light === 'game';
  renderer.toneMapping = state.light === 'game' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = state.light === 'game' ? 1.05 : 1;
  scene.background = state.light === 'game' ? HAZE : GREY;
  current?.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.material = albedo ? albedoMaterial : m.userData.litMaterial;
  });
  // In game mode the lights keep the game's offsets around the model.
  const t = controls.target;
  game.sun.position.copy(t).add(SUN_OFFSET);
  game.sun.target.position.copy(t);
  game.fill.position.copy(t).add(FILL_OFFSET);
}

const VIEW_DIRS: Record<View, THREE.Vector3> = {
  front: new THREE.Vector3(0, 0, 1),
  back: new THREE.Vector3(0, 0, -1),
  // The sheets show the model's left side (+x), facing the left of the image.
  side: new THREE.Vector3(1, 0, 0),
  iso: new THREE.Vector3(1, 0.85, 1).normalize(),
  top: new THREE.Vector3(0, 1, 0.001).normalize(),
  // Default RTS camera: yaw 0.55, pitch 50 degrees.
  game: new THREE.Vector3(Math.sin(0.55) * Math.cos(0.87), Math.sin(0.87), Math.cos(0.55) * Math.cos(0.87)).normalize(),
};

function setView(view: View) {
  state.view = view;
  if (!current) return;
  const h = current.size.y;
  controls.target.set(0, h / 2, 0);
  camera.position.copy(controls.target).addScaledVector(VIEW_DIRS[view], 10);
  camera.up.set(0, 1, 0);
  camera.lookAt(controls.target);
  frame();
  applyLight();
  updatePanel();
}

function frame() {
  if (!current) return;
  const w = canvas.clientWidth || 1;
  const hgt = canvas.clientHeight || 1;
  const aspect = w / hgt;
  const half = Math.max(current.size.x, current.size.y, current.size.z) * 0.62;
  camera.left = -half * aspect;
  camera.right = half * aspect;
  camera.top = half;
  camera.bottom = -half;
  camera.updateProjectionMatrix();
}

// ---------- Panel ----------
function updatePanel() {
  buttons('mv-models', [...MODELS.keys()].sort(), () => state.model, (v) => {
    state.model = v;
    void loadModel();
  });
  buttons('mv-light', ['neutral', 'albedo', 'game'], () => state.light, (v) => {
    state.light = v as Light;
    applyLight();
    updatePanel();
  });
  buttons('mv-view', Object.keys(VIEW_DIRS), () => state.view, (v) => setView(v as View));
  buttons('mv-pose', ['sheet', 'idle', 'walk'], () => state.pose, (v) => {
    state.pose = v as Pose;
    void loadModel();
  });
  const img = document.getElementById('mv-sheet') as HTMLImageElement;
  const want = state.view === 'game' || state.view === 'top' ? 'iso' : state.view;
  const url = sheetFor(state.model, want) ?? sheetFor(state.model, 'front');
  if (url) img.src = url;
  img.style.display = url ? '' : 'none';
  const thumbs = document.getElementById('mv-thumbs')!;
  thumbs.innerHTML = '';
  for (const v of ['front', 'side', 'back', 'iso'] as const) {
    const u = sheetFor(state.model, v);
    if (!u) continue;
    const t = document.createElement('img');
    t.src = u;
    t.title = v;
    t.classList.toggle('active', v === want);
    t.onclick = () => setView(v);
    thumbs.append(t);
  }
  const p = new URLSearchParams({ view: 'models', model: state.model, light: state.light, cam: state.view, pose: state.pose });
  history.replaceState(null, '', `?${p}`);
}

// ---------- Measuring ----------
/** Mean sRGB color and luminance of the pixels that are not background. */
function meanColor(data: Uint8ClampedArray, isBackground: (r: number, g: number, b: number, a: number) => boolean) {
  let n = 0;
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (isBackground(data[i], data[i + 1], data[i + 2], data[i + 3])) continue;
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    n++;
  }
  if (!n) return null;
  const m = [r / n, g / n, b / n].map(Math.round);
  return { rgb: m, lum: Math.round(0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]), pixels: n };
}

async function stats() {
  renderer.render(scene, camera);
  const c2 = document.createElement('canvas');
  c2.width = canvas.width;
  c2.height = canvas.height;
  const ctx = c2.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0);
  const bg = (scene.background as THREE.Color).clone().convertLinearToSRGB();
  const [br, bgG, bb] = [bg.r * 255, bg.g * 255, bg.b * 255];
  const model = meanColor(
    ctx.getImageData(0, 0, c2.width, c2.height).data,
    (r, g, b) => Math.abs(r - br) + Math.abs(g - bgG) + Math.abs(b - bb) < 12,
  );
  let sheet = null;
  const url = sheetFor(state.model, state.view);
  if (url) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = document.createElement('canvas');
    s.width = img.width;
    s.height = img.height;
    const sctx = s.getContext('2d')!;
    sctx.drawImage(img, 0, 0);
    sheet = meanColor(sctx.getImageData(0, 0, s.width, s.height).data, (_r, _g, _b, a) => a < 128);
  }
  return { model: state.model, light: state.light, view: state.view, render: model, sheet };
}

async function set(opts: Partial<typeof state>) {
  const reload = (opts.model && opts.model !== state.model) || (opts.pose && opts.pose !== state.pose);
  Object.assign(state, opts);
  if (reload || !current) await loadModel();
  applyLight();
  setView(state.view);
  // Let a character settle into its pose before a capture.
  if (current?.character) current.character.update(0.016);
  renderer.render(scene, camera);
}

/** PNG of the canvas (data URL), for saving side-by-side comparisons. */
function capture(): string {
  renderer.render(scene, camera);
  return canvas.toDataURL('image/png');
}

// ---------- Loop ----------
function resize() {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  frame();
}
window.addEventListener('resize', resize);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  current?.character?.update(dt);
  controls.update();
  renderer.render(scene, camera);
});

void loadModel().then(resize);
Object.assign(window, { viewer: { set, capture, stats, state, scene, camera, renderer } });
