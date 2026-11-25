import * as THREE from 'three';
import { buildVoxelGeometry, surfaceCells, type VoxelCell } from './mesher';

/** Formato prodotto da tools/png_to_voxels.py. */
export interface VoxelModelData {
  name: string;
  grid: { cols: number; rows: number; depth: number };
  palette: string[];
  parts: Record<string, { pivot: [number, number, number]; voxels: [number, number, number, number][] }>;
  equipment: Record<string, { voxels: [number, number, number, number][] }>;
}

export type CharacterAction = 'idle' | 'walk' | 'attack' | 'block' | 'hit' | 'dead';

/** Un colore della palette è "di tribù" se è un rosso deciso (fascia, scudo). */
function isTribeRed(c: THREE.Color): boolean {
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const hueDeg = hsl.h * 360;
  return (hueDeg < 18 || hueDeg > 345) && hsl.s > 0.35 && hsl.l > 0.15 && hsl.l < 0.6;
}

function recolor(c: THREE.Color, tribe: THREE.Color | null): THREE.Color {
  if (!tribe || !isTribeRed(c)) return c;
  const src = { h: 0, s: 0, l: 0 };
  const dst = { h: 0, s: 0, l: 0 };
  c.getHSL(src);
  tribe.getHSL(dst);
  // Mantiene le sfumature (luce/ombra dipinte) e cambia solo la tinta.
  return new THREE.Color().setHSL(dst.h, Math.min(1, dst.s * (src.s / 0.6)), src.l * (dst.l / 0.4));
}

interface PartTemplate {
  geometry: THREE.BufferGeometry;
  pivot: THREE.Vector3; // in celle
  cells: VoxelCell[]; // celle di superficie, coordinate relative al pivot
}

interface CharacterTemplate {
  parts: Record<string, PartTemplate>;
  equipment: Record<string, PartTemplate>;
  hand: THREE.Vector3; // mano destra, relativa al pivot del braccio destro
  handL: THREE.Vector3;
  armSplay: number; // angolo delle braccia rispetto alla verticale nella posa a "A"
  material: THREE.Material;
}

const templateCache = new Map<string, CharacterTemplate>();

function buildTemplate(model: VoxelModelData, tribeHex: string | null, cellSize: number): CharacterTemplate {
  const cacheKey = `${model.name}|${tribeHex}|${cellSize}`;
  const cached = templateCache.get(cacheKey);
  if (cached) return cached;

  const tribe = tribeHex ? new THREE.Color(tribeHex) : null;
  const palette = model.palette.map((hex) => recolor(new THREE.Color(hex), tribe));
  const toCells = (voxels: [number, number, number, number][]): VoxelCell[] =>
    voxels.map(([x, y, z, ci]) => ({ x, y, z, color: palette[ci] }));

  const parts: Record<string, PartTemplate> = {};
  for (const [name, part] of Object.entries(model.parts)) {
    const pivot = new THREE.Vector3(...part.pivot);
    const cells = toCells(part.voxels);
    parts[name] = {
      geometry: buildVoxelGeometry(cells, { cellSize, origin: pivot }),
      pivot,
      cells: surfaceCells(cells).map((c) => ({ ...c, x: c.x - pivot.x, y: c.y - pivot.y, z: c.z - pivot.z })),
    };
  }
  const equipment: Record<string, PartTemplate> = {};
  for (const [name, eq] of Object.entries(model.equipment)) {
    const cells = toCells(eq.voxels);
    equipment[name] = {
      geometry: buildVoxelGeometry(cells, { cellSize }),
      pivot: new THREE.Vector3(),
      cells: surfaceCells(cells),
    };
  }

  // La mano è la parte più bassa del braccio.
  const lowest = (name: string) => {
    const p = model.parts[name];
    const minY = Math.min(...p.voxels.map((v) => v[1]));
    const hand = p.voxels.filter((v) => v[1] <= minY + 2);
    const avg = new THREE.Vector3();
    for (const v of hand) avg.add(new THREE.Vector3(v[0], v[1], v[2]));
    return avg.divideScalar(hand.length).sub(new THREE.Vector3(...p.pivot));
  };
  const hand = lowest('armR');
  const handL = lowest('armL');
  const armSplay = Math.atan2(Math.abs(hand.x), Math.abs(hand.y));

  const template: CharacterTemplate = {
    parts,
    equipment,
    hand,
    handL,
    armSplay,
    material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02 }),
  };
  templateCache.set(cacheKey, template);
  return template;
}

export interface CharacterOptions {
  /** Colore della tribù; null = colori originali della scheda. */
  tribeColor?: string | null;
  /** Altezza del personaggio in unità di mondo. */
  height?: number;
}

/**
 * Personaggio voxel a parti, animato in modo procedurale.
 * Il modello guarda verso +Z; la radice sta ai piedi.
 */
export class VoxelCharacter {
  readonly root = new THREE.Group();
  readonly cellSize: number;
  action: CharacterAction = 'idle';
  private actionTime = 0;
  private time = Math.random() * 10;
  private readonly template: CharacterTemplate;
  private readonly nodes: Record<string, THREE.Group> = {};
  private readonly meshes: THREE.Mesh[] = [];
  private spear?: THREE.Group;
  private shield?: THREE.Group;
  private onActionEnd?: () => void;

  constructor(model: VoxelModelData, opts: CharacterOptions = {}) {
    const height = opts.height ?? 0.9;
    this.cellSize = height / model.grid.rows;
    this.template = buildTemplate(model, opts.tribeColor ?? null, this.cellSize);
    const s = this.cellSize;
    const t = this.template;

    const makeNode = (name: string, parent: THREE.Object3D, parentPivot: THREE.Vector3 | null) => {
      const part = t.parts[name];
      const node = new THREE.Group();
      node.name = name;
      const rel = parentPivot ? part.pivot.clone().sub(parentPivot) : part.pivot.clone();
      node.position.copy(rel.multiplyScalar(s));
      const mesh = new THREE.Mesh(part.geometry, t.material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      node.add(mesh);
      this.meshes.push(mesh);
      parent.add(node);
      this.nodes[name] = node;
      return node;
    };

    const torso = makeNode('torso', this.root, null);
    const torsoPivot = t.parts.torso.pivot;
    makeNode('head', torso, torsoPivot);
    makeNode('armR', torso, torsoPivot);
    makeNode('armL', torso, torsoPivot);
    makeNode('legR', this.root, null);
    makeNode('legL', this.root, null);

    if (t.equipment.spear) {
      const spear = new THREE.Group();
      const mesh = new THREE.Mesh(t.equipment.spear.geometry, t.material);
      mesh.castShadow = true;
      // Impugnatura a un terzo dal fondo dell'asta.
      const ys = t.equipment.spear.cells.map((c) => c.y);
      const len = Math.max(...ys) - Math.min(...ys);
      mesh.position.y = -(Math.min(...ys) + len * 0.33) * s;
      spear.add(mesh);
      // Figlia della radice: la posizione segue la mano, l'orientamento lo decide pose().
      this.root.add(spear);
      this.meshes.push(mesh);
      this.spear = spear;
    }
    if (t.equipment.shield) {
      const shield = new THREE.Group();
      const mesh = new THREE.Mesh(t.equipment.shield.geometry, t.material);
      mesh.castShadow = true;
      shield.add(mesh);
      this.root.add(shield);
      this.meshes.push(mesh);
      this.shield = shield;
    }
    this.root.traverse((o) => (o.userData.character = this));
  }

  play(action: CharacterAction, onEnd?: () => void) {
    if (this.action === 'dead') return;
    this.action = action;
    this.actionTime = 0;
    this.onActionEnd = onEnd;
  }

  /** Durata delle azioni a tempo (le altre sono cicliche). */
  private static readonly DURATION: Partial<Record<CharacterAction, number>> = {
    attack: 0.55,
    block: 0.6,
    hit: 0.35,
  };

  update(dt: number) {
    this.time += dt;
    this.actionTime += dt;
    const dur = VoxelCharacter.DURATION[this.action];
    if (dur && this.actionTime >= dur) {
      const cb = this.onActionEnd;
      this.action = 'idle';
      this.actionTime = 0;
      this.onActionEnd = undefined;
      cb?.();
    }
    this.pose();
  }

  private pose() {
    const n = this.nodes;
    const t = this.time;
    const a = this.actionTime;
    const splay = this.template.armSplay;
    const s = this.cellSize;

    // Posa base da combattimento: braccia giù, lancia in avanti, scudo davanti al petto.
    let torsoLean = 0;
    let torsoY = Math.sin(t * 2) * 0.4 * s; // respiro
    let headX = 0;
    let armRx = -0.55;
    let armLx = -1.05;
    let armLz = 0.25;
    let legR = 0;
    let legL = 0;
    let spearPush = 0;
    let spearTilt = -0.18;
    let shieldLift = 0;
    let shieldPush = 0;
    let rootShift = 0;

    switch (this.action) {
      case 'walk': {
        const w = t * 9;
        legR = Math.sin(w) * 0.55;
        legL = -Math.sin(w) * 0.55;
        torsoY = Math.abs(Math.cos(w)) * 1.2 * s;
        armRx += Math.sin(w) * 0.12;
        torsoLean = 0.08;
        break;
      }
      case 'attack': {
        // Carica (0–0.2s), affondo (0.2–0.3s), ritorno.
        const p = a / 0.55;
        const windUp = p < 0.35 ? p / 0.35 : 0;
        const strike = p >= 0.35 && p < 0.55 ? (p - 0.35) / 0.2 : p >= 0.55 ? 1 - (p - 0.55) / 0.45 : 0;
        armRx = -0.55 + windUp * 0.35 - strike * 0.75;
        spearPush = strike * 9 * s - windUp * 4 * s;
        spearTilt = -0.18 - windUp * 0.1 + strike * 0.22;
        torsoLean = -windUp * 0.1 + strike * 0.28;
        legR = strike * 0.35;
        legL = -strike * 0.2;
        rootShift = strike * 4 * s;
        break;
      }
      case 'block': {
        const p = Math.sin(Math.min(1, a / 0.6) * Math.PI);
        armLx = -1.05 - p * 0.5;
        armLz = 0.25 + p * 0.25;
        shieldLift = p * 6 * s;
        shieldPush = p * 3 * s;
        torsoY -= p * 2 * s;
        torsoLean = -p * 0.12;
        headX = p * 0.15;
        break;
      }
      case 'hit': {
        const p = Math.sin(Math.min(1, a / 0.35) * Math.PI);
        torsoLean = -p * 0.35;
        headX = -p * 0.3;
        rootShift = -p * 5 * s;
        break;
      }
      default:
        break;
    }

    n.torso.position.y = this.template.parts.torso.pivot.y * s + torsoY;
    n.torso.rotation.x = torsoLean;
    n.head.rotation.x = headX + Math.sin(t * 0.7) * 0.03;
    n.head.rotation.y = Math.sin(t * 0.37) * 0.08;
    n.armR.rotation.set(armRx, 0, splay * 0.85);
    n.armL.rotation.set(armLx, 0, -splay * 0.85 + armLz);
    n.legR.rotation.x = legR;
    n.legL.rotation.x = legL;
    for (const node of [n.torso, n.legR, n.legL]) {
      node.position.z = this.template.parts[node.name].pivot.z * s + rootShift;
    }

    // Lancia e scudo seguono le mani, ma con un orientamento deciso qui.
    this.root.updateMatrixWorld(true);
    this.invRoot.copy(this.root.matrixWorld).invert();
    if (this.spear) {
      const hand = this.tmpV.copy(this.template.hand).multiplyScalar(s)
        .applyMatrix4(n.armR.matrixWorld).applyMatrix4(this.invRoot);
      this.spear.position.copy(hand);
      this.spear.position.z += spearPush;
      // π/2 = asta orizzontale in avanti; valori negativi alzano la punta.
      this.spear.rotation.set(Math.PI / 2 + spearTilt, 0, 0);
    }
    if (this.shield) {
      const hand = this.tmpV.copy(this.template.handL).multiplyScalar(s)
        .applyMatrix4(n.armL.matrixWorld).applyMatrix4(this.invRoot);
      this.shield.position.set(hand.x - 1.5 * s, hand.y + 3 * s + shieldLift, hand.z + 3 * s + shieldPush);
      this.shield.rotation.set(-0.08 - torsoLean * 0.5, -0.12, 0);
    }
  }

  private readonly tmpV = new THREE.Vector3();
  private readonly invRoot = new THREE.Matrix4();

  /** Celle di superficie con posizione e colore nel mondo, per l'effetto di frantumazione. */
  collectWorldVoxels(step = 1): Array<{ pos: THREE.Vector3; color: THREE.Color }> {
    this.root.updateWorldMatrix(true, true);
    const out: Array<{ pos: THREE.Vector3; color: THREE.Color }> = [];
    const s = this.cellSize;
    const add = (node: THREE.Object3D, cells: VoxelCell[]) => {
      const m = node.matrixWorld;
      for (let i = 0; i < cells.length; i += step) {
        const c = cells[i];
        out.push({ pos: new THREE.Vector3(c.x * s, c.y * s, c.z * s).applyMatrix4(m), color: c.color });
      }
    };
    for (const [name, node] of Object.entries(this.nodes)) {
      add(node.children[0], this.template.parts[name].cells);
    }
    if (this.spear) add(this.spear.children[0], this.template.equipment.spear.cells);
    if (this.shield) add(this.shield.children[0], this.template.equipment.shield.cells);
    return out;
  }

  kill() {
    this.action = 'dead';
    this.root.visible = false;
  }
}
