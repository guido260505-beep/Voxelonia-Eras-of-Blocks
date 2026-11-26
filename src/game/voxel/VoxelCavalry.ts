import * as THREE from 'three';
import { buildTemplate, VoxelCharacter, type CharacterAction, type CharacterTemplate, type VoxelModelData } from './VoxelCharacter';
import type { VoxelCell } from './mesher';

const LEGS = ['legFR', 'legFL', 'legBR', 'legBL'] as const;

// Sfasamento delle zampe nel ciclo (0..1). Passo: quattro battute; galoppo: anteriori e
// posteriori quasi insieme.
const WALK_PHASE: Record<(typeof LEGS)[number], number> = { legFR: 0, legBL: 0.25, legFL: 0.5, legBR: 0.75 };
const GALLOP_PHASE: Record<(typeof LEGS)[number], number> = { legFL: 0, legFR: 0.1, legBL: 0.5, legBR: 0.6 };

/**
 * Cavallo voxel: corpo, testa e collo, coda, quattro zampe.
 * `gait` va da 0 (fermo) a 1 (passo) a 2 (galoppo) e si raggiunge gradualmente.
 */
export class VoxelHorse {
  readonly root = new THREE.Group();
  readonly cellSize: number;
  /** Punto della sella su cui montare il cavaliere (figlio del corpo: segue il galoppo). */
  readonly saddle = new THREE.Group();
  targetGait = 0;
  private gait = 0;
  private phase = 0;
  private time = Math.random() * 10;
  private readonly template: CharacterTemplate;
  private readonly nodes: Record<string, THREE.Group> = {};

  constructor(model: VoxelModelData, opts: { tribeColor?: string | null; cellSize: number }) {
    this.cellSize = opts.cellSize;
    this.template = buildTemplate(model, opts.tribeColor ?? null, this.cellSize);
    const s = this.cellSize;
    const t = this.template;

    const makeNode = (name: string, parent: THREE.Object3D, parentPivot: THREE.Vector3 | null) => {
      const part = t.parts[name];
      const node = new THREE.Group();
      node.name = name;
      node.position.copy((parentPivot ? part.pivot.clone().sub(parentPivot) : part.pivot.clone()).multiplyScalar(s));
      const mesh = new THREE.Mesh(part.geometry, t.material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      node.add(mesh);
      parent.add(node);
      this.nodes[name] = node;
      return node;
    };

    const body = makeNode('body', this.root, null);
    const bodyPivot = t.parts.body.pivot;
    makeNode('head', body, bodyPivot);
    makeNode('tail', body, bodyPivot);
    for (const leg of LEGS) makeNode(leg, this.root, null);

    const anchor = model.anchors?.saddle ?? [0, bodyPivot.y + 10, 0];
    this.saddle.position.copy(new THREE.Vector3(...anchor).sub(bodyPivot).multiplyScalar(s));
    body.add(this.saddle);
  }

  update(dt: number) {
    this.time += dt;
    this.gait += (this.targetGait - this.gait) * Math.min(1, dt * 2.5);
    const g = this.gait;
    const gallop = Math.max(0, Math.min(1, g - 1));
    // Frequenza del passo e ampiezza delle zampe crescono con l'andatura.
    this.phase += dt * (g < 1 ? 1.6 * g : 1.6 + gallop * 1.1);
    const amp = g < 1 ? 0.38 * g : 0.38 + gallop * 0.32;
    const n = this.nodes;
    const s = this.cellSize;
    const base = this.template.parts;

    for (const leg of LEGS) {
      const off = WALK_PHASE[leg] * (1 - gallop) + GALLOP_PHASE[leg] * gallop;
      n[leg].rotation.x = Math.sin((this.phase + off) * Math.PI * 2) * amp;
    }
    const cycle = this.phase * Math.PI * 2;
    const bob = Math.abs(Math.sin(cycle)) * (1 + gallop * 3) * s * Math.min(1, g);
    n.body.position.y = base.body.pivot.y * s + bob + Math.sin(this.time * 1.7) * 0.25 * s;
    n.body.rotation.x = Math.sin(cycle) * 0.05 * gallop;
    // Testa: annuisce col passo; da fermo ogni tanto si abbassa e si guarda intorno.
    const idle = 1 - Math.min(1, g);
    n.head.rotation.x = Math.sin(cycle + 0.6) * (0.06 + 0.1 * gallop) + idle * Math.max(0, Math.sin(this.time * 0.4)) * 0.25;
    n.head.rotation.y = idle * Math.sin(this.time * 0.27) * 0.15;
    n.tail.rotation.x = -(0.1 + gallop * 0.45) + Math.sin(this.time * 2.1) * 0.05;
    n.tail.rotation.z = Math.sin(this.time * 1.3) * (0.08 + idle * 0.1);
  }

  collectWorldVoxels(step: number, out: Array<{ pos: THREE.Vector3; color: THREE.Color }>) {
    const s = this.cellSize;
    for (const [name, node] of Object.entries(this.nodes)) {
      const cells: VoxelCell[] = this.template.parts[name].cells;
      const m = node.children[0].matrixWorld;
      for (let i = 0; i < cells.length; i += step) {
        const c = cells[i];
        out.push({ pos: new THREE.Vector3(c.x * s, c.y * s, c.z * s).applyMatrix4(m), color: c.color });
      }
    }
  }
}

/**
 * Cavaliere in sella: stessa interfaccia di VoxelCharacter per la simulazione
 * (play, update, kill, collectWorldVoxels...). Camminare = galoppare.
 */
export class VoxelCavalry {
  readonly root = new THREE.Group();
  readonly horse: VoxelHorse;
  readonly rider: VoxelCharacter;
  readonly kind = 'melee' as const;

  constructor(horseModel: VoxelModelData, riderModel: VoxelModelData, opts: { tribeColor?: string | null; cellSize: number }) {
    this.horse = new VoxelHorse(horseModel, opts);
    this.rider = new VoxelCharacter(riderModel, { ...opts, mounted: true });
    // Il bacino del cavaliere poggia sulla sella.
    this.rider.root.position.y = -this.rider.hipHeight + 1.5 * opts.cellSize;
    this.horse.saddle.add(this.rider.root);
    this.root.add(this.horse.root);
  }

  get cellSize() {
    return this.rider.cellSize;
  }
  get action(): CharacterAction {
    return this.rider.action;
  }
  get releaseDelay() {
    return this.rider.releaseDelay;
  }

  /** 'walk' = galoppo, 'idle' = fermo; le altre azioni le fa il cavaliere. */
  play(action: CharacterAction, onEnd?: () => void) {
    if (action === 'walk') {
      this.horse.targetGait = 2;
      if (this.rider.action !== 'attack') this.rider.play('walk');
      return;
    }
    if (action === 'idle') this.horse.targetGait = 0;
    this.rider.play(action, onEnd);
  }

  /** Rallenta al passo (es. dopo l'impatto della carica). */
  walkSlow() {
    this.horse.targetGait = 1;
  }

  update(dt: number) {
    this.horse.update(dt);
    this.rider.update(dt);
  }

  collectWorldVoxels(step = 1) {
    this.root.updateWorldMatrix(true, true);
    const out = this.rider.collectWorldVoxels(step);
    this.horse.collectWorldVoxels(step, out);
    return out;
  }

  kill() {
    this.rider.kill();
    this.root.visible = false;
  }
}
