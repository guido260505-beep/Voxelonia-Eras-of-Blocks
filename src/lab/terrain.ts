import * as THREE from 'three';
import { buildVoxelGeometry, type VoxelCell } from '../game/voxel/mesher';

/** Lato di un voxel di terreno: i gradoni del frame di stile sono alti un voxel. */
export const TERRAIN_VOXEL = 0.25;

// Rumore a valori, liscio, deterministico.
function hash2(x: number, z: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function smoothNoise(x: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const fx = x - xi;
  const fz = z - zi;
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const a = hash2(xi, zi, seed);
  const b = hash2(xi + 1, zi, seed);
  const c = hash2(xi, zi + 1, seed);
  const d = hash2(xi + 1, zi + 1, seed);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}
function fbm(x: number, z: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let o = 0; o < 4; o++) {
    sum += smoothNoise(x * freq, z * freq, seed + o * 17) * amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum;
}

export interface LabTerrain {
  group: THREE.Group;
  /** Altezza della superficie calpestabile nel punto (x, z) del mondo. */
  heightAt(x: number, z: number): number;
  waterLevel: number;
  riverZ(x: number): number;
}

/** Piazzola da spianare (es. sotto una casa), in coordinate del mondo. */
export interface FlatZone {
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
}

export function createLabTerrain(size = 40, seed = 7, flats: FlatZone[] = []): LabTerrain {
  const n = Math.round(size / TERRAIN_VOXEL);
  const half = size / 2;
  const riverZ = (x: number) => 8 + Math.sin(x * 0.12) * 3;

  // Altezza continua del paesaggio: collina a monte, fiume, sponda opposta.
  const rawHeight = (x: number, z: number) => {
    const d = z - riverZ(x);
    const noise = fbm(x * 0.08, z * 0.08, seed);
    if (d < -1.6) {
      const up = -d - 1.6;
      return 0.35 + Math.min(up * 0.2, 3.2) + noise * 1.2 + Math.max(0, up - 14) * 0.25;
    }
    if (d > 1.6) return 0.3 + (d - 1.6) * 0.22 + noise * 0.8;
    return -0.55 + noise * 0.2; // letto del fiume
  };

  // Ogni piazzola prende il livello del terreno al suo centro.
  const flatLevels = flats.map((f) => Math.floor(rawHeight(f.x, f.z) / TERRAIN_VOXEL));
  const flatAt = (x: number, z: number) =>
    flats.findIndex((f) => Math.abs(x - f.x) <= f.halfX && Math.abs(z - f.z) <= f.halfZ);

  const heights = new Int16Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = -half + (i + 0.5) * TERRAIN_VOXEL;
      const z = -half + (j + 0.5) * TERRAIN_VOXEL;
      const k = flatAt(x, z);
      heights[j * n + i] = k >= 0 ? flatLevels[k] : Math.floor(rawHeight(x, z) / TERRAIN_VOXEL);
    }
  }
  const h = (i: number, j: number) => heights[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))];

  const cells: VoxelCell[] = [];
  const grassA = new THREE.Color('#6B7F3A');
  const grassB = new THREE.Color('#8A9A4B');
  const grassSide = new THREE.Color('#5A6A30');
  const dirt = new THREE.Color('#7A5C3E');
  const dirtDark = new THREE.Color('#5E4630');
  const sand = new THREE.Color('#A08E66');
  const riverBed = new THREE.Color('#5B5A48');
  const rock = new THREE.Color('#8C8A82');
  const floorLevel = -6;

  // Campo arato vicino al villaggio (rettangolo in coordinate del mondo).
  const inField = (x: number, z: number) => x > 4 && x < 11 && z > -6 && z < -1;
  // Sentiero di terra battuta che scende verso il fiume.
  const onPath = (x: number, z: number) => Math.abs(x - (-2 + Math.sin(z * 0.25) * 1.5)) < 0.45 && z < 6;

  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const top = h(i, j);
      const border = i === 0 || j === 0 || i === n - 1 || j === n - 1;
      const lowest = border
        ? floorLevel
        : Math.min(top, h(i - 1, j), h(i + 1, j), h(i, j - 1), h(i, j + 1)) - 1;
      const x = -half + (i + 0.5) * TERRAIN_VOXEL;
      const z = -half + (j + 0.5) * TERRAIN_VOXEL;
      const d = z - riverZ(x);
      const variation = fbm(x * 0.9, z * 0.9, seed + 99);
      for (let y = lowest; y <= top; y++) {
        let color: THREE.Color;
        const depth = top - y;
        if (Math.abs(d) < 1.6) {
          color = riverBed.clone().lerp(sand, Math.max(0, Math.abs(d) - 1.1) * 2);
        } else if (Math.abs(d) < 2.1 && depth === 0) {
          color = sand;
        } else if (depth === 0) {
          if (onPath(x, z) || flatAt(x, z) >= 0) color = dirt.clone().lerp(sand, variation * 0.5);
          else if (inField(x, z)) color = (j % 4 < 2 ? dirtDark : grassA.clone().lerp(dirt, 0.35));
          else color = grassA.clone().lerp(grassB, variation);
        } else if (depth === 1) {
          color = grassSide.clone().lerp(dirt, 0.25);
        } else {
          color = (y % 3 === 0 ? dirtDark : dirt).clone().lerp(rock, depth > 5 ? 0.5 : 0);
        }
        cells.push({ x: i, y, z: j, color });
      }
    }
  }

  // Abeti a blocchi, fitti sulla collina alta e radi altrove.
  const pineDark = new THREE.Color('#2F4A2A');
  const pineLight = new THREE.Color('#3E5C33');
  const trunk = new THREE.Color('#5A3E28');
  const occupied = new Set<number>();
  for (let j = 4; j < n - 4; j += 3) {
    for (let i = 4; i < n - 4; i += 3) {
      const x = -half + i * TERRAIN_VOXEL;
      const z = -half + j * TERRAIN_VOXEL;
      const d = z - riverZ(x);
      const hill = -d - 9;
      const density = hill > 0 ? Math.min(0.75, hill * 0.12) : d > 4 ? 0.06 : 0.015;
      if (Math.abs(x) < 8 && z > -9 && z < 5) continue; // campo di battaglia libero
      if (inField(x, z) || onPath(x, z) || flatAt(x, z) >= 0) continue;
      if (hash2(i, j, seed + 5) > density * (0.6 + fbm(x * 0.2, z * 0.2, seed + 3))) continue;
      if (occupied.has(j * n + i)) continue;
      occupied.add(j * n + i);
      const ti = i + Math.floor(hash2(i, j, 11) * 2);
      const tj = j + Math.floor(hash2(i, j, 12) * 2);
      const base = h(ti, tj) + 1;
      const tall = 7 + Math.floor(hash2(i, j, 13) * 5);
      for (let y = 0; y < 3; y++) cells.push({ x: ti, y: base + y, z: tj, color: trunk });
      for (let y = 2; y < tall; y++) {
        const r = Math.max(0, Math.round(((tall - y) / (tall - 2)) * 2.2));
        for (let dz = -r; dz <= r; dz++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.abs(dx) + Math.abs(dz) > r + (r > 1 ? 1 : 0)) continue;
            const c = pineDark.clone().lerp(pineLight, hash2(ti + dx, tj + dz, y));
            cells.push({ x: ti + dx, y: base + y, z: tj + dz, color: c });
          }
        }
      }
    }
  }

  const group = new THREE.Group();
  const geo = buildVoxelGeometry(cells, { cellSize: TERRAIN_VOXEL, jitter: 0.05 });
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  // Il mesher centra la cella i in i * lato: allineo il centro con -half + (i + 0.5) * lato.
  mesh.position.set(-half + TERRAIN_VOXEL / 2, 0, -half + TERRAIN_VOXEL / 2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  const waterLevel = -0.12;
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({
      color: '#4F7F86',
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.86,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = waterLevel;
  water.receiveShadow = true;
  group.add(water);

  return {
    group,
    waterLevel,
    riverZ,
    heightAt(x: number, z: number) {
      const i = Math.floor((x + half) / TERRAIN_VOXEL);
      const j = Math.floor((z + half) / TERRAIN_VOXEL);
      return (h(i, j) + 0.5) * TERRAIN_VOXEL;
    },
  };
}
