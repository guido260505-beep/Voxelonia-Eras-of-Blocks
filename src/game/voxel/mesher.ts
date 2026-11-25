import * as THREE from 'three';

/** Un voxel: posizione in celle (può essere mezza cella per gli oggetti piatti) e colore. */
export interface VoxelCell {
  x: number;
  y: number;
  z: number;
  color: THREE.Color; // spazio lineare (THREE.Color gestisce la conversione da sRGB)
}

export interface MeshOptions {
  /** Lato di un voxel in unità di mondo. */
  cellSize: number;
  /** Sottratto alle coordinate prima della scala (es. il pivot della parte). */
  origin?: THREE.Vector3Like;
  /** Variazione casuale di luminosità per voxel (0.04 = ±4%). */
  jitter?: number;
  /** Altezza del voxel se diversa dal lato (per il terreno a gradoni). */
  cellHeight?: number;
}

const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

// Per ogni direzione: normale, assi u e v del quadrato (u × v = normale).
const FACES: Array<{ n: [number, number, number]; u: [number, number, number]; v: [number, number, number] }> = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];

// Quanto scurire un vertice in base ai vicini che lo coprono (0 = molto coperto).
const AO_LEVELS = [0.5, 0.68, 0.84, 1];

function hash3(x: number, y: number, z: number): number {
  let h = Math.imul(Math.floor(x * 2) | 0, 374761393) ^ Math.imul(Math.floor(y * 2) | 0, 668265263) ^ Math.imul(Math.floor(z * 2) | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Costruisce una geometria con solo le facce esposte, colori per vertice e
 * occlusione ambientale negli angoli (il look "diorama" del frame di stile).
 */
export function buildVoxelGeometry(cells: VoxelCell[], opts: MeshOptions): THREE.BufferGeometry {
  const solid = new Set<string>();
  for (const c of cells) solid.add(key(c.x, c.y, c.z));
  const has = (x: number, y: number, z: number) => solid.has(key(x, y, z));

  const size = opts.cellSize;
  const height = opts.cellHeight ?? size;
  const ox = opts.origin?.x ?? 0;
  const oy = opts.origin?.y ?? 0;
  const oz = opts.origin?.z ?? 0;
  const jitter = opts.jitter ?? 0.04;

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Color();

  for (const c of cells) {
    const shade = 1 + (hash3(c.x, c.y, c.z) * 2 - 1) * jitter;
    for (const f of FACES) {
      const [nx, ny, nz] = f.n;
      if (has(c.x + nx, c.y + ny, c.z + nz)) continue;
      const [ux, uy, uz] = f.u;
      const [vx, vy, vz] = f.v;
      const base = positions.length / 3;
      const ao: number[] = [];
      // Vertici del quadrato nell'ordine (-u,-v) (+u,-v) (+u,+v) (-u,+v).
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const px = c.x + 0.5 * nx + 0.5 * su * ux + 0.5 * sv * vx;
        const py = c.y + 0.5 * ny + 0.5 * su * uy + 0.5 * sv * vy;
        const pz = c.z + 0.5 * nz + 0.5 * su * uz + 0.5 * sv * vz;
        positions.push((px - ox) * size, (py - oy) * height, (pz - oz) * size);
        normals.push(nx, ny, nz);
        const s1 = has(c.x + nx + su * ux, c.y + ny + su * uy, c.z + nz + su * uz) ? 1 : 0;
        const s2 = has(c.x + nx + sv * vx, c.y + ny + sv * vy, c.z + nz + sv * vz) ? 1 : 0;
        const corner = has(
          c.x + nx + su * ux + sv * vx,
          c.y + ny + su * uy + sv * vy,
          c.z + nz + su * uz + sv * vz,
        ) ? 1 : 0;
        const level = s1 && s2 ? 0 : 3 - (s1 + s2 + corner);
        ao.push(level);
        const k = AO_LEVELS[level] * shade;
        tmp.copy(c.color).multiplyScalar(k);
        colors.push(tmp.r, tmp.g, tmp.b);
      }
      // Gira la diagonale del quadrato per evitare l'artefatto dell'occlusione "a strisce".
      if (ao[0] + ao[2] > ao[1] + ao[3]) {
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      } else {
        indices.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/** Restituisce solo i voxel con almeno una faccia scoperta (utile per le schegge). */
export function surfaceCells(cells: VoxelCell[]): VoxelCell[] {
  const solid = new Set(cells.map((c) => key(c.x, c.y, c.z)));
  return cells.filter((c) =>
    FACES.some((f) => !solid.has(key(c.x + f.n[0], c.y + f.n[1], c.z + f.n[2]))),
  );
}
