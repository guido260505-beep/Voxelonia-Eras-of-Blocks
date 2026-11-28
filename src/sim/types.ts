/*
 * Shared simulation types: the contract every module builds on.
 * Pure data, JSON-serializable. No three.js, no DOM.
 */

/** Sub-tile units per tile: positions are integers in these units. */
export const SUB = 256;
/** Simulation ticks per second at speed 1×. */
export const TICK_HZ = 10;

export type EntityId = number;
export type FactionId = number;

export type ResourceKind = 'wood' | 'stone' | 'food';
export type Stock = Record<ResourceKind, number>;

/** Tile coordinates (integers, 0..size-1). */
export interface Tile {
  x: number;
  z: number;
}
/** Position in sub-tile units (integers). Tile (x, z) has its center at (x*SUB + SUB/2, z*SUB + SUB/2). */
export interface Vec2i {
  x: number;
  z: number;
}

export type NodeKind = 'tree' | 'rock' | 'bush';
export type BuildingType = 'chief_hut' | 'hut' | 'stockpile' | 'gatherers_camp';
export type Rotation = 0 | 1 | 2 | 3;
export type Speed = 0 | 1 | 2 | 3;

export type Task =
  | { kind: 'idle' }
  | { kind: 'move'; goal: Tile }
  | { kind: 'gather'; node: EntityId; resource: ResourceKind }
  | { kind: 'build'; site: EntityId }
  | { kind: 'assigned'; building: EntityId };

/** What the villager is doing right now (drives the animation). */
export type Activity = 'idle' | 'walking' | 'working' | 'carrying';

export interface Villager {
  id: EntityId;
  faction: FactionId;
  pos: Vec2i;
  /** Remaining tiles to walk through, next one first. */
  path: Tile[];
  task: Task;
  activity: Activity;
  carry: { kind: ResourceKind; amount: number } | null;
  /** Generic countdown in ticks (work, waiting). */
  timer: number;
}

export interface ResourceNode {
  id: EntityId;
  kind: NodeKind;
  tile: Tile;
  amount: number;
}

export interface Building {
  id: EntityId;
  faction: FactionId;
  type: BuildingType;
  /** Top-left tile of the footprint (smallest x and z). */
  tile: Tile;
  rotation: Rotation;
  /** Construction progress in ticks of work; equals buildTicks when built. */
  progress: number;
  built: boolean;
  workers: EntityId[];
}

export interface Faction {
  id: FactionId;
  isPlayer: boolean;
  stock: Stock;
  /** Ticks until the next birth check. */
  birthTimer: number;
}

export type Command =
  | { type: 'move'; units: EntityId[]; tile: Tile }
  | { type: 'gather'; units: EntityId[]; node: EntityId }
  | { type: 'build'; units: EntityId[]; site: EntityId }
  | { type: 'placeBuilding'; faction: FactionId; building: BuildingType; tile: Tile; rotation: Rotation }
  | { type: 'assign'; units: EntityId[]; building: EntityId }
  | { type: 'unassign'; units: EntityId[] }
  | { type: 'setSpeed'; speed: Speed };

export interface QueuedCommand {
  tick: number;
  cmd: Command;
}

export interface GameState {
  version: 1;
  seed: number;
  tick: number;
  /** Seeded RNG state (mulberry32). */
  rng: number;
  nextId: number;
  speed: Speed;
  /** All entity arrays are kept sorted by id. */
  factions: Faction[];
  villagers: Villager[];
  nodes: ResourceNode[];
  buildings: Building[];
  queue: QueuedCommand[];
}
