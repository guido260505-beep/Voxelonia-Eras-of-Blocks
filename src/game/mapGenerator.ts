import { BiomeType, MapSizeId, Tile } from './types';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iz: number, seed: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise2D(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x: number, z: number, seed: number): number {
  let val = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    val += valueNoise2D(x * freq, z * freq, seed + i * 101) * amp;
    freq *= 2.02;
    amp *= 0.46;
  }
  return val;
}

export interface GeneratedWorld {
  width: number;
  height: number;
  tiles: Tile[];
  spawns: Array<{ x: number; z: number }>;
}

export function generateProceduralMap(
  seed: number,
  mapSize: MapSizeId,
  factionCount: number
): GeneratedWorld {
  // Much larger, exploration-worthy continent maps!
  const width = mapSize === 'epic' ? 80 : 64;
  const height = mapSize === 'epic' ? 80 : 64;
  const rng = mulberry32(seed);

  const cx = (width - 1) / 2;
  const cz = (height - 1) / 2;
  const maxR = Math.min(width, height) * 0.46;

  const tiles: Tile[] = new Array(width * height);

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      const dx = (x - cx) / maxR;
      const dz = (z - cz) / maxR;
      const dist = Math.sqrt(dx * dx + dz * dz);

      const continentNoise = fbm2D(x * 0.065, z * 0.065, seed);
      const ridgeNoise = fbm2D(x * 0.13 + 31, z * 0.13 + 17, seed + 404);
      const landValue = 1.05 - dist * 0.94 + (continentNoise - 0.5) * 0.62;

      const moisture = fbm2D(x * 0.1 + 20, z * 0.1 + 20, seed + 777);
      const mineral = fbm2D(x * 0.15 + 50, z * 0.15 + 50, seed + 1555);
      const arcane = fbm2D(x * 0.18 + 90, z * 0.18 + 90, seed + 2999);

      let biome: BiomeType = 'water';
      let elevation = 0;
      let resourceAmount = 0;

      if (landValue < 0.16) {
        biome = 'water';
        elevation = 0;
      } else if (landValue < 0.25) {
        biome = 'sand';
        elevation = 1;
      } else {
        elevation = landValue > 0.78 && ridgeNoise > 0.58 ? 3 : landValue > 0.56 ? 2 : 1;

        if (arcane > 0.8 && landValue > 0.34) {
          biome = 'crystal';
          elevation = Math.max(2, elevation);
          resourceAmount = 420;
        } else if (mineral > 0.79 && landValue > 0.36) {
          biome = 'gold';
          elevation = Math.max(2, elevation);
          resourceAmount = 520;
        } else if (mineral > 0.66 && landValue > 0.34) {
          biome = 'rock';
          elevation = Math.max(2, elevation);
          resourceAmount = 480;
        } else if (moisture > 0.56 && rng() > 0.16) {
          biome = 'forest';
          resourceAmount = 360;
        } else if (moisture < 0.42 && rng() > 0.48) {
          biome = 'fertile';
          resourceAmount = 400;
        } else {
          biome = 'grass';
        }
      }

      tiles[z * width + x] = {
        x,
        z,
        biome,
        elevation,
        resourceAmount,
        buildingId: null,
      };
    }
  }

  // Ensure central highland land bridges so all factions are connected across the continent
  const bridgeRadius = Math.floor(Math.min(width, height) * 0.34);
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(x - cx, z - cz);
      if (d < bridgeRadius && tiles[z * width + x].biome === 'water') {
        tiles[z * width + x].biome = 'grass';
        tiles[z * width + x].elevation = 1;
      }
    }
  }

  // Place a dramatic Arcane Crystal Sanctuary ring near the center of the continent as a contested landmark!
  const centerX = Math.round(cx);
  const centerZ = Math.round(cz);
  for (let dz = -2; dz <= 2; dz++) {
    for (let dx = -2; dx <= 2; dx++) {
      const t = tiles[(centerZ + dz) * width + (centerX + dx)];
      if (!t) continue;
      if (Math.abs(dx) + Math.abs(dz) <= 2) {
        t.biome = dx === 0 && dz === 0 ? 'crystal' : (Math.abs(dx) === 1 && Math.abs(dz) === 1 ? 'gold' : 'grass');
        t.elevation = 2;
        t.resourceAmount = t.biome === 'crystal' || t.biome === 'gold' ? 750 : 0;
      }
    }
  }

  // Compute well-spaced spawns around the outer continent ring (far apart for real fog exploration!)
  const spawns: Array<{ x: number; z: number }> = [];
  const spawnRing = Math.min(width, height) * 0.31;
  const baseAngle = Math.PI * 0.75;
  for (let i = 0; i < factionCount; i++) {
    const angle = baseAngle + (i * Math.PI * 2) / factionCount + (rng() - 0.5) * 0.12;
    const sx = Math.max(7, Math.min(width - 8, Math.round(cx + Math.cos(angle) * spawnRing)));
    const sz = Math.max(7, Math.min(height - 8, Math.round(cz + Math.sin(angle) * spawnRing)));
    spawns.push({ x: sx, z: sz });

    // Carve fertile valley clearing around each spawn
    for (let dz = -4; dz <= 4; dz++) {
      for (let dx = -4; dx <= 4; dx++) {
        const tx = sx + dx;
        const tz = sz + dz;
        if (tx < 3 || tx >= width - 3 || tz < 3 || tz >= height - 3) continue;
        const dist = Math.hypot(dx, dz);
        const tile = tiles[tz * width + tx];
        if (dist <= 2.6) {
          tile.biome = 'grass';
          tile.elevation = 1;
          tile.resourceAmount = 0;
        } else if (dist <= 4.2 && tile.biome === 'water') {
          tile.biome = 'grass';
          tile.elevation = 1;
        }
      }
    }

    // Guarantee rich starter resources right outside each village clearing
    const placeResource = (
      ox: number,
      oz: number,
      biome: BiomeType,
      amount: number,
      elev: number
    ) => {
      const tx = Math.max(3, Math.min(width - 4, sx + ox));
      const tz = Math.max(3, Math.min(height - 4, sz + oz));
      const t = tiles[tz * width + tx];
      t.biome = biome;
      t.elevation = elev;
      t.resourceAmount = amount;
    };

    placeResource(3, -1, 'forest', 380, 1);
    placeResource(3, 0, 'forest', 380, 1);
    placeResource(4, 0, 'forest', 380, 1);
    placeResource(0, 3, 'fertile', 420, 1);
    placeResource(1, 3, 'fertile', 420, 1);
    placeResource(-3, 0, 'rock', 480, 2);
    placeResource(-3, -1, 'gold', 520, 2);
    placeResource(-2, 3, 'crystal', 420, 2);
  }

  return { width, height, tiles, spawns };
}
