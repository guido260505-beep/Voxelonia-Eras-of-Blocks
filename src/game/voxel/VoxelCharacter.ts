import * as THREE from 'three';
import { buildVoxelGeometry, surfaceCells, type VoxelCell } from './mesher';

/** Formato prodotto da tools/png_to_voxels.py. */
export interface VoxelModelData {
  name: string;
  grid: { cols: number; rows: number; depth: number };
  palette: string[];
  parts: Record<string, { pivot: [number, number, number]; voxels: [number, number, number, number][] }>;
  equipment: Record<string, { voxels: [number, number, number, number][] }>;
  /** Indici della palette con il colore della tribù (marcati dal convertitore). */
  tribe?: number[];
  /** Punti di aggancio in celle (es. "saddle" sul cavallo). */
  anchors?: Record<string, [number, number, number]>;
}

export type CharacterAction = 'idle' | 'walk' | 'attack' | 'block' | 'hit' | 'dead';

/** Un colore della palette è "di tribù" se è un rosso deciso (fascia, scudo). */
function isTribeRed(c: THREE.Color): boolean {
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const hueDeg = hsl.h * 360;
  return (hueDeg < 18 || hueDeg > 345) && hsl.s > 0.35 && hsl.l > 0.15 && hsl.l < 0.6;
}

function recolor(c: THREE.Color, tribe: THREE.Color | null, isTribe: boolean): THREE.Color {
  if (!tribe || !isTribe) return c;
  const src = { h: 0, s: 0, l: 0 };
  const dst = { h: 0, s: 0, l: 0 };
  c.getHSL(src);
  tribe.getHSL(dst);
  // Mantiene le sfumature (luce/ombra dipinte) e cambia solo la tinta.
  return new THREE.Color().setHSL(dst.h, Math.min(1, dst.s * (src.s / 0.6)), src.l * (dst.l / 0.4));
}

export interface PartTemplate {
  geometry: THREE.BufferGeometry;
  pivot: THREE.Vector3; // in celle
  cells: VoxelCell[]; // celle di superficie, coordinate relative al pivot
}

export interface CharacterTemplate {
  parts: Record<string, PartTemplate>;
  equipment: Record<string, PartTemplate>;
  hand: THREE.Vector3; // mano destra, relativa al pivot del braccio destro
  handL: THREE.Vector3;
  armSplay: number; // angolo delle braccia rispetto alla verticale nella posa a "A"
  material: THREE.Material;
}

const templateCache = new Map<string, CharacterTemplate>();

export function buildTemplate(model: VoxelModelData, tribeHex: string | null, cellSize: number): CharacterTemplate {
  const cacheKey = `${model.name}|${tribeHex}|${cellSize}`;
  const cached = templateCache.get(cacheKey);
  if (cached) return cached;

  const tribe = tribeHex ? new THREE.Color(tribeHex) : null;
  const tribeIdx = model.tribe ? new Set(model.tribe) : null;
  const palette = model.palette.map((hex, i) => {
    const c = new THREE.Color(hex);
    return recolor(c, tribe, tribeIdx ? tribeIdx.has(i) : isTribeRed(c));
  });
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

  // La mano è la parte più bassa del braccio (i quadrupedi non hanno braccia).
  const lowest = (name: string) => {
    const p = model.parts[name];
    if (!p) return new THREE.Vector3(0, -1, 0);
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
  /** Altezza del personaggio in unità di mondo (in alternativa a cellSize). */
  height?: number;
  /** Lato di un voxel in unità di mondo: con lo stesso valore tutte le unità hanno la stessa scala. */
  cellSize?: number;
  /** In sella: gambe a cavalcioni, niente passi. */
  mounted?: boolean;
}

export type UnitKind = 'melee' | 'ranged';

const Y_AXIS = new THREE.Vector3(0, 1, 0);

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Durata delle azioni a tempo (le altre sono cicliche), per tipo di unità. */
const DURATION: Record<UnitKind, Partial<Record<CharacterAction, number>>> = {
  melee: { attack: 0.55, block: 0.6, hit: 0.35 },
  ranged: { attack: 1.1, block: 0.6, hit: 0.35 },
};
/** Frazione dell'attacco in cui parte il colpo (affondo) o la freccia (tiro). */
const RELEASE_AT: Record<UnitKind, number> = { melee: 0.55, ranged: 0.68 };

/**
 * Personaggio voxel a parti, animato in modo procedurale.
 * Il modello guarda verso +Z; la radice sta ai piedi.
 * Equipaggiamento riconosciuto per nome: spear, shield, bow, quiver, arrow.
 */
export class VoxelCharacter {
  readonly root = new THREE.Group();
  readonly cellSize: number;
  readonly kind: UnitKind;
  readonly mounted: boolean;
  action: CharacterAction = 'idle';
  /** Chiamata quando l'arciere scocca: posizione della mano dell'arco e direzione nel mondo. */
  onRelease?: (from: THREE.Vector3, forward: THREE.Vector3) => void;

  private actionTime = 0;
  private time = Math.random() * 10;
  private released = false;
  private readonly template: CharacterTemplate;
  private readonly nodes: Record<string, THREE.Group> = {};
  private readonly equip: Record<string, THREE.Group> = {};
  private onActionEnd?: () => void;
  private readonly invRoot = new THREE.Matrix4();

  constructor(model: VoxelModelData, opts: CharacterOptions = {}) {
    this.cellSize = opts.cellSize ?? (opts.height ?? 0.9) / model.grid.rows;
    this.mounted = opts.mounted ?? false;
    this.template = buildTemplate(model, opts.tribeColor ?? null, this.cellSize);
    this.kind = this.template.equipment.bow ? 'ranged' : 'melee';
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

    for (const name of Object.keys(t.equipment)) {
      const group = this.createEquipmentMesh(name);
      if (name === 'quiver') {
        // Appesa in diagonale dietro la schiena: segue il busto.
        const zs = t.parts.torso.cells.map((c) => c.z);
        group.position.set(2.5 * s, 17 * s, (Math.min(...zs) - 2.5) * s);
        group.rotation.set(-0.12, 0, -0.45);
        torso.add(group);
      } else {
        // Le altre armi seguono le mani; l'orientamento lo decide pose().
        this.root.add(group);
      }
      this.equip[name] = group;
    }
    this.root.traverse((o) => (o.userData.character = this));
  }

  /** Nuova mesh di un oggetto dell'equipaggiamento, con l'origine nel punto di presa. */
  createEquipmentMesh(name: string): THREE.Group {
    const s = this.cellSize;
    const eq = this.template.equipment[name];
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(eq.geometry, this.template.material);
    mesh.castShadow = true;
    const ys = eq.cells.map((c) => c.y);
    const minY = Math.min(...ys);
    const len = Math.max(...ys) - minY;
    if (name === 'spear') mesh.position.y = -(minY + len * 0.33) * s; // impugnatura a 1/3
    if (name === 'arrow') mesh.position.y = -minY * s; // origine sulla cocca
    if (name === 'sword') mesh.position.y = -(minY + len * 0.1) * s; // impugnatura in basso
    group.add(mesh);
    return group;
  }

  /** Altezza del bacino sopra i piedi, in unità di mondo (per metterlo in sella). */
  get hipHeight(): number {
    return this.template.parts.torso.pivot.y * this.cellSize;
  }

  /** Arma da mischia principale. */
  get weapon(): 'spear' | 'sword' | 'bow' | null {
    const e = this.template.equipment;
    return e.bow ? 'bow' : e.sword ? 'sword' : e.spear ? 'spear' : null;
  }

  get attackDuration(): number {
    if (this.weapon === 'sword') return 0.8;
    return DURATION[this.kind].attack ?? 0.5;
  }

  /** Secondi dall'inizio dell'attacco al momento del colpo o del tiro. */
  get releaseDelay(): number {
    return this.attackDuration * RELEASE_AT[this.kind];
  }

  play(action: CharacterAction, onEnd?: () => void) {
    if (this.action === 'dead') return;
    this.action = action;
    this.actionTime = 0;
    this.released = false;
    this.onActionEnd = onEnd;
  }

  update(dt: number) {
    this.time += dt;
    this.actionTime += dt;
    const dur = this.action === 'attack' ? this.attackDuration : DURATION[this.kind][this.action];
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
    const s = this.cellSize;
    const splay = this.template.armSplay * 0.85;
    const ranged = this.kind === 'ranged';

    let torsoLean = 0;
    let torsoY = Math.sin(t * 2) * 0.4 * s; // respiro
    let torsoTurn = 0;
    let headX = 0;
    let armRx = ranged ? -0.15 : -0.55;
    let armLx = ranged ? -0.25 : -1.05;
    let armRz = splay;
    let armLz = -splay + (ranged ? 0 : 0.25);
    let legR = 0;
    let legL = 0;
    let rootShift = 0;
    // Lancia e scudo
    let spearPush = 0;
    let spearTilt = -0.18;
    let shieldLift = 0;
    let shieldPush = 0;
    const sword = this.weapon === 'sword';
    let swordSwing = 0; // 0 = guardia, >0 alzata, <0 abbassata dopo il fendente
    // Arco
    let raise = 0;
    let draw = 0;

    switch (this.action) {
      case 'walk': {
        if (this.mounted) break; // in sella il movimento lo fa il cavallo
        const w = t * 9;
        legR = Math.sin(w) * 0.55;
        legL = -Math.sin(w) * 0.55;
        torsoY = Math.abs(Math.cos(w)) * 1.2 * s;
        armRx += Math.sin(w) * (ranged ? 0.3 : 0.12);
        armLx -= Math.sin(w) * (ranged ? 0.25 : 0);
        torsoLean = 0.08;
        break;
      }
      case 'attack': {
        const p = a / this.attackDuration;
        if (ranged) {
          // Alza l'arco, tende la corda, scocca, abbassa.
          const rel = RELEASE_AT.ranged;
          raise = smooth(0, 0.25, p) * (1 - smooth(0.85, 1, p));
          draw = p < rel ? smooth(0.25, rel - 0.05, p) : 0;
          armLx = -0.25 - raise * 1.3;
          armLz = -splay + raise * splay * 0.7;
          armRx = -0.15 - raise * 1.25 + draw * 0.35;
          armRz = splay - raise * splay * 0.9;
          torsoTurn = -raise * 0.25;
          const recoil = p >= rel ? Math.max(0, 1 - (p - rel) / 0.15) : 0;
          torsoLean = -draw * 0.06 - recoil * 0.06;
          headX = raise * 0.08;
        } else if (sword) {
          // Alza la spada sopra la testa dietro lo scudo, cala il fendente, torna in guardia.
          const lift = smooth(0, 0.45, p) * (1 - smooth(0.45, 0.6, p));
          const chop = smooth(0.45, 0.6, p) * (1 - smooth(0.7, 1, p));
          armRx = -0.55 - lift * 1.9 + chop * 0.35;
          swordSwing = lift * 0.9 - chop * 0.9;
          torsoLean = -lift * 0.1 + chop * 0.25;
          torsoTurn = lift * 0.2 - chop * 0.15;
          legR = chop * 0.3;
          rootShift = chop * 3 * s;
        } else {
          // Carica, affondo, ritorno.
          const windUp = p < 0.35 ? p / 0.35 : 0;
          const strike = p >= 0.35 && p < 0.55 ? (p - 0.35) / 0.2 : p >= 0.55 ? 1 - (p - 0.55) / 0.45 : 0;
          armRx = -0.55 + windUp * 0.35 - strike * 0.75;
          spearPush = strike * 9 * s - windUp * 4 * s;
          spearTilt = -0.18 - windUp * 0.1 + strike * 0.22;
          torsoLean = -windUp * 0.1 + strike * 0.28;
          legR = strike * 0.35;
          legL = -strike * 0.2;
          rootShift = strike * 4 * s;
        }
        break;
      }
      case 'block': {
        const p = Math.sin(Math.min(1, a / 0.6) * Math.PI);
        armLx -= p * 0.5;
        armLz += p * 0.25;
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
    n.torso.rotation.set(torsoLean, torsoTurn, 0);
    n.head.rotation.x = headX + Math.sin(t * 0.7) * 0.03;
    n.head.rotation.y = Math.sin(t * 0.37) * 0.08 - torsoTurn * 0.8;
    n.armR.rotation.set(armRx, 0, armRz);
    n.armL.rotation.set(armLx, 0, armLz);
    if (ranged && raise > 0) this.aimBowArms(raise, draw);
    if (this.mounted) {
      // A cavalcioni: gambe in avanti e aperte lungo i fianchi del cavallo.
      n.legR.rotation.set(-0.75, 0, -0.55);
      n.legL.rotation.set(-0.75, 0, 0.55);
    } else {
      n.legR.rotation.set(legR, 0, 0);
      n.legL.rotation.set(legL, 0, 0);
    }
    for (const node of [n.torso, n.legR, n.legL]) {
      node.position.z = this.template.parts[node.name].pivot.z * s + rootShift;
    }

    // Le armi seguono le mani, ma con un orientamento deciso qui.
    this.root.updateMatrixWorld(true);
    this.invRoot.copy(this.root.matrixWorld).invert();
    const handR = this.handInRoot('R', new THREE.Vector3());
    const handL = this.handInRoot('L', new THREE.Vector3());
    const e = this.equip;
    if (e.spear) {
      e.spear.position.copy(handR);
      e.spear.position.z += spearPush;
      // π/2 = asta orizzontale in avanti; valori negativi alzano la punta.
      e.spear.rotation.set(Math.PI / 2 + spearTilt, 0, 0);
    }
    if (e.sword) {
      // La lama prolunga l'avambraccio in avanti; nel fendente segue l'arco del colpo.
      e.sword.position.copy(handR);
      e.sword.rotation.set(armRx + Math.PI * 0.42 + torsoLean - swordSwing * 0.4, 0, 0);
    }
    if (e.shield && sword) {
      // Scudo a torre: piantato davanti al corpo, dal ginocchio al mento.
      e.shield.position.set(handL.x - 4 * s, handL.y + 7 * s + shieldLift, handL.z + 6 * s + shieldPush);
      e.shield.rotation.set(-0.04 - torsoLean * 0.4, -0.18, 0);
    } else if (e.shield) {
      e.shield.position.set(handL.x - 1.5 * s, handL.y + 3 * s + shieldLift, handL.z + 3 * s + shieldPush);
      e.shield.rotation.set(-0.08 - torsoLean * 0.5, -0.12, 0);
    }
    if (e.bow) {
      // A riposo l'arco pende lungo il fianco; nel tiro è verticale davanti, pancia in avanti.
      e.bow.position.copy(handL);
      e.bow.rotation.set(-0.35 * (1 - raise), Math.PI / 2, -0.12 * raise);
    }
    if (e.arrow) {
      const nocked = this.action === 'attack' && raise > 0.6 && !this.released;
      e.arrow.visible = nocked;
      if (nocked) {
        // Cocca sulla mano destra (la corda), punta che passa per l'arco.
        e.arrow.position.copy(handR);
        e.arrow.quaternion.setFromUnitVectors(Y_AXIS, this.tmpDir.subVectors(handL, handR).normalize());
      }
    }

    if (ranged && this.action === 'attack' && !this.released && a >= this.releaseDelay) {
      this.released = true;
      const forward = new THREE.Vector3(0, 0, 1).transformDirection(this.root.matrixWorld);
      const from = handL.clone().applyMatrix4(this.root.matrixWorld);
      this.onRelease?.(from, forward);
    }
  }

  private readonly tmpDir = new THREE.Vector3();
  private readonly qAim = new THREE.Quaternion();
  private readonly invTorso = new THREE.Matrix4();

  /**
   * Nel tiro le braccia vengono "puntate" verso un bersaglio invece che ruotate di
   * angoli fissi: la sinistra dritta in avanti con l'arco, la destra sulla corda,
   * che arretra mentre l'arciere tende.
   */
  private aimBowArms(raise: number, draw: number) {
    const n = this.nodes;
    const s = this.cellSize;
    const armLen = this.template.hand.length() * s;
    n.torso.updateMatrix();
    const shoulderL = n.armL.position.clone().applyMatrix4(n.torso.matrix);
    const dirL = new THREE.Vector3(-4 * s, 1.5 * s, armLen).normalize();
    const bowHand = shoulderL.addScaledVector(dirL, armLen);
    const pull = armLen * (0.35 + 0.6 * draw);
    const stringPoint = bowHand.clone().add(new THREE.Vector3(-1.5 * s, 1 * s, -pull));
    this.aimArm(n.armL, this.template.handL, bowHand, raise);
    this.aimArm(n.armR, this.template.hand, stringPoint, raise);
  }

  /** Ruota il braccio perché la mano punti verso `targetInRoot` (peso 0..1 = quanto). */
  private aimArm(arm: THREE.Group, handLocal: THREE.Vector3, targetInRoot: THREE.Vector3, weight: number) {
    this.invTorso.copy(this.nodes.torso.matrix).invert();
    const desired = targetInRoot.clone().applyMatrix4(this.invTorso).sub(arm.position).normalize();
    this.qAim.setFromUnitVectors(this.tmpDir.copy(handLocal).normalize(), desired);
    arm.quaternion.slerp(this.qAim, weight);
  }

  /** Posizione della mano (R = destra, L = sinistra) nelle coordinate della radice. */
  private handInRoot(side: 'R' | 'L', out: THREE.Vector3): THREE.Vector3 {
    const local = side === 'R' ? this.template.hand : this.template.handL;
    const arm = side === 'R' ? this.nodes.armR : this.nodes.armL;
    return out.copy(local).multiplyScalar(this.cellSize).applyMatrix4(arm.matrixWorld).applyMatrix4(this.invRoot);
  }

  /** Celle di superficie con posizione e colore nel mondo, per l'effetto di frantumazione. */
  collectWorldVoxels(step = 1): Array<{ pos: THREE.Vector3; color: THREE.Color }> {
    this.root.updateWorldMatrix(true, true);
    const out: Array<{ pos: THREE.Vector3; color: THREE.Color }> = [];
    const s = this.cellSize;
    const add = (mesh: THREE.Object3D, cells: VoxelCell[]) => {
      const m = mesh.matrixWorld;
      for (let i = 0; i < cells.length; i += step) {
        const c = cells[i];
        out.push({ pos: new THREE.Vector3(c.x * s, c.y * s, c.z * s).applyMatrix4(m), color: c.color });
      }
    };
    for (const [name, node] of Object.entries(this.nodes)) add(node.children[0], this.template.parts[name].cells);
    for (const [name, group] of Object.entries(this.equip)) {
      if (group.visible) add(group.children[0], this.template.equipment[name].cells);
    }
    return out;
  }

  kill() {
    this.action = 'dead';
    this.root.visible = false;
  }
}
