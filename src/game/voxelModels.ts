import * as THREE from 'three';
import {
  ArchitectureBlueprint,
  BuildingType,
  EraId,
  ResourceKey,
  UnitType,
} from './types';

const boxGeoCache = new Map<string, THREE.BoxGeometry>();
const cylGeoCache = new Map<string, THREE.CylinderGeometry>();

function getBox(w: number, h: number, d: number): THREE.BoxGeometry {
  const key = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  let geo = boxGeoCache.get(key);
  if (!geo) {
    geo = new THREE.BoxGeometry(w, h, d);
    boxGeoCache.set(key, geo);
  }
  return geo;
}

function getCyl(rt: number, rb: number, h: number, seg = 8): THREE.CylinderGeometry {
  const key = `${rt.toFixed(3)}_${rb.toFixed(3)}_${h.toFixed(3)}_${seg}`;
  let geo = cylGeoCache.get(key);
  if (!geo) {
    geo = new THREE.CylinderGeometry(rt, rb, h, seg);
    cylGeoCache.set(key, geo);
  }
  return geo;
}

type TexturePattern = 'stone' | 'wood' | 'turf' | 'water' | 'brick';
const texCache = new Map<string, THREE.CanvasTexture>();

export function getProceduralTexture(
  pattern: TexturePattern,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const existing = texCache.get(pattern);
  if (existing) return existing;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (pattern === 'turf') {
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 420; i++) {
      const x = (i * 53) % size;
      const y = (i * 97) % size;
      const shade = 205 + ((i * 29) % 45);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 4, 4);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, size - 10, size - 10);
  } else if (pattern === 'stone') {
    ctx.fillStyle = '#cfd4dc';
    ctx.fillRect(0, 0, size, size);
    const rows = 4;
    const rowH = size / rows;
    ctx.strokeStyle = 'rgba(20,25,35,0.28)';
    ctx.lineWidth = 3;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      const offset = (r % 2) * 32;
      for (let x = offset; x < size; x += 64) {
        const shade = 195 + (((r * 7 + x) * 13) % 38);
        ctx.fillStyle = `rgb(${shade},${shade},${shade + 4})`;
        ctx.fillRect(x + 2, y + 2, 60, rowH - 4);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
    }
  } else if (pattern === 'wood') {
    ctx.fillStyle = '#d8d0c5';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 16) {
      const shade = 200 + ((y * 7) % 34);
      ctx.fillStyle = `rgb(${shade},${shade - 6},${shade - 12})`;
      ctx.fillRect(0, y, size, 15);
      ctx.fillStyle = 'rgba(35,20,10,0.24)';
      ctx.fillRect(0, y + 15, size, 1);
    }
    for (let i = 0; i < 90; i++) {
      const x = (i * 37) % size;
      const y = (i * 19) % size;
      ctx.fillStyle = 'rgba(0,0,0,0.07)';
      ctx.fillRect(x, y, 22, 2);
    }
  } else if (pattern === 'water') {
    ctx.fillStyle = '#1e7fb0';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 60; i++) {
      const x = (i * 41) % size;
      const y = (i * 23) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(186,230,253,0.16)' : 'rgba(12,74,110,0.18)';
      ctx.fillRect(x, y, 26, 4);
    }
  } else {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, size - 4, size - 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  texCache.set(pattern, tex);
  return tex;
}

const matCache = new Map<string, THREE.MeshStandardMaterial>();

export function getVoxelMaterial(
  color: string | number,
  roughness = 0.72,
  metalness = 0.08,
  emissive?: string,
  emissiveIntensity = 0,
  texturePattern?: TexturePattern
): THREE.MeshStandardMaterial {
  const cHex = typeof color === 'number' ? color.toString(16) : color;
  const key = `${cHex}_${roughness.toFixed(2)}_${metalness.toFixed(2)}_${emissive ?? ''}_${emissiveIntensity.toFixed(2)}_${texturePattern ?? ''}`;
  let mat = matCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0x000000),
      emissiveIntensity,
      map: texturePattern ? getProceduralTexture(texturePattern) : null,
    });
    matCache.set(key, mat);
  }
  return mat;
}

function addPart(
  group: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.MeshStandardMaterial,
  rotY = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(getBox(w, h, d), mat);
  mesh.position.set(x, y + h / 2, z);
  if (rotY !== 0) mesh.rotation.y = rotY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addStud(
  group: THREE.Group,
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.MeshStandardMaterial
) {
  const mesh = new THREE.Mesh(getCyl(r, r, h, 8), mat);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

export interface WallNeighbors {
  n: boolean;
  s: boolean;
  e: boolean;
  w: boolean;
}

function getEraPalette(
  era: EraId,
  factionColor: string,
  architecture?: ArchitectureBlueprint
) {
  const masonryHex =
    architecture?.masonryTint === 'limestone'
      ? '#E5D3B3'
      : architecture?.masonryTint === 'slate'
        ? '#7D8B99'
        : architecture?.masonryTint === 'ivory'
          ? '#F1ECE1'
          : null;

  if (era === 1) {
    return {
      wall: getVoxelMaterial(masonryHex ?? '#BC8E5C', 0.84, 0.02, undefined, 0, masonryHex ? 'stone' : 'wood'),
      trim: getVoxelMaterial('#6A4426', 0.88, 0.02, undefined, 0, 'wood'),
      roof: getVoxelMaterial('#C88A46', 0.88, 0.0, undefined, 0, 'wood'),
      accent: getVoxelMaterial(factionColor, 0.55, 0.08),
      windowGlow: getVoxelMaterial('#FDE68A', 0.3, 0.0, '#F59E0B', 0.85),
      glow: getVoxelMaterial('#FB923C', 0.4, 0.0, '#F97316', 0.85),
    };
  }
  if (era === 2) {
    return {
      wall: getVoxelMaterial(masonryHex ?? '#DFC39D', 0.78, 0.04, undefined, 0, 'stone'),
      trim: getVoxelMaterial('#A95F26', 0.34, 0.68),
      roof: getVoxelMaterial('#B84F2D', 0.75, 0.06, undefined, 0, 'brick'),
      accent: getVoxelMaterial(factionColor, 0.5, 0.12),
      windowGlow: getVoxelMaterial('#FDE68A', 0.3, 0.0, '#F59E0B', 0.8),
      glow: getVoxelMaterial('#FBBF24', 0.35, 0.3, '#F59E0B', 0.6),
    };
  }
  if (era === 3) {
    return {
      wall: getVoxelMaterial(masonryHex ?? '#94A3B8', 0.8, 0.08, undefined, 0, 'stone'),
      trim: getVoxelMaterial('#475569', 0.65, 0.22, undefined, 0, 'stone'),
      roof: getVoxelMaterial(factionColor, 0.52, 0.12, undefined, 0, 'brick'),
      accent: getVoxelMaterial('#E2E8F0', 0.4, 0.55),
      windowGlow: getVoxelMaterial('#FEF08A', 0.25, 0.0, '#F59E0B', 0.9),
      glow: getVoxelMaterial('#FDE047', 0.3, 0.1, '#F59E0B', 0.7),
    };
  }
  return {
    wall: getVoxelMaterial(masonryHex ?? '#F1F5F9', 0.32, 0.28, undefined, 0, 'brick'),
    trim: getVoxelMaterial('#334155', 0.3, 0.68),
    roof: getVoxelMaterial(factionColor, 0.36, 0.35),
    accent: getVoxelMaterial('#38BDF8', 0.22, 0.2, '#0EA5E9', 0.95),
    windowGlow: getVoxelMaterial('#7DD3FC', 0.2, 0.1, '#38BDF8', 1.0),
    glow: getVoxelMaterial('#38BDF8', 0.2, 0.1, '#38BDF8', 1.25),
  };
}

function addArchitecturalRoof(
  group: THREE.Group,
  baseY: number,
  w: number,
  d: number,
  roofMat: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshStandardMaterial,
  style: ArchitectureBlueprint['roofStyle'] = 'pitched'
) {
  if (style === 'domed') {
    addPart(group, w * 0.92, 0.12, d * 0.92, 0, baseY, 0, roofMat);
    addStud(group, Math.min(w, d) * 0.36, 0.24, 0, baseY + 0.12, 0, roofMat);
    addStud(group, Math.min(w, d) * 0.18, 0.12, 0, baseY + 0.36, 0, accentMat);
  } else if (style === 'stepped') {
    addPart(group, w, 0.11, d, 0, baseY, 0, roofMat);
    addPart(group, w * 0.76, 0.11, d * 0.76, 0, baseY + 0.11, 0, roofMat);
    addPart(group, w * 0.5, 0.11, d * 0.5, 0, baseY + 0.22, 0, accentMat);
  } else {
    // Classic gabled / pitched silhouette
    addPart(group, w * 1.04, 0.12, d * 1.04, 0, baseY, 0, roofMat);
    addPart(group, w * 0.74, 0.13, d * 0.96, 0, baseY + 0.12, 0, roofMat);
    addPart(group, w * 0.38, 0.11, d * 0.92, 0, baseY + 0.25, 0, roofMat);
  }
}

function addCrestOrnament(
  group: THREE.Group,
  topY: number,
  motif: ArchitectureBlueprint['crestMotif'] = 'banner',
  darkWood: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshStandardMaterial,
  glowMat: THREE.MeshStandardMaterial,
  brassMat: THREE.MeshStandardMaterial
) {
  if (motif === 'spire') {
    addPart(group, 0.12, 0.24, 0.12, 0, topY, 0, brassMat);
    addPart(group, 0.06, 0.28, 0.06, 0, topY + 0.24, 0, brassMat);
  } else if (motif === 'lantern') {
    addPart(group, 0.08, 0.16, 0.08, 0, topY, 0, darkWood);
    addPart(group, 0.16, 0.18, 0.16, 0, topY + 0.16, 0, glowMat);
    addPart(group, 0.2, 0.05, 0.2, 0, topY + 0.34, 0, brassMat);
  } else {
    addPart(group, 0.05, 0.44, 0.05, 0, topY, 0, darkWood);
    addPart(group, 0.26, 0.15, 0.04, 0.13, topY + 0.26, 0, accentMat);
  }
}

export function createScaffoldingGroup(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = getVoxelMaterial('#8F6337', 0.9, 0.02, undefined, 0, 'wood');
  const plankMat = getVoxelMaterial('#C89B62', 0.88, 0.02, undefined, 0, 'wood');

  const corners = [
    [-0.43, -0.43],
    [0.43, -0.43],
    [-0.43, 0.43],
    [0.43, 0.43],
  ];
  corners.forEach(([cx, cz]) => {
    addPart(g, 0.06, 0.95, 0.06, cx, 0, cz, poleMat);
  });
  // Horizontal timber braces & planks
  addPart(g, 0.92, 0.05, 0.05, 0, 0.42, 0.43, plankMat);
  addPart(g, 0.92, 0.05, 0.05, 0, 0.42, -0.43, plankMat);
  addPart(g, 0.05, 0.05, 0.92, 0.43, 0.68, 0, plankMat);
  addPart(g, 0.05, 0.05, 0.92, -0.43, 0.68, 0, plankMat);
  return g;
}

export function createBuildingMesh(
  type: BuildingType,
  era: EraId,
  factionColor: string,
  isPlayerCapital = false,
  architecture?: ArchitectureBlueprint,
  level: 1 | 2 | 3 = 1,
  wallNeighbors?: WallNeighbors
): THREE.Group {
  const group = new THREE.Group();
  const pal = getEraPalette(era, factionColor, architecture);
  const darkWood = getVoxelMaterial('#53331B', 0.88, 0.02, undefined, 0, 'wood');
  const stoneMat = getVoxelMaterial('#7B8794', 0.84, 0.06, undefined, 0, 'stone');
  const brassMat = getVoxelMaterial('#D49B3B', 0.3, 0.72);
  const copperMat = getVoxelMaterial('#3E8E7E', 0.38, 0.45);
  const cropMat = getVoxelMaterial('#EAB308', 0.82, 0.02);
  const soilMat = getVoxelMaterial('#613D1E', 0.92, 0.0);
  const arcaneMat = getVoxelMaterial('#C084FC', 0.22, 0.25, '#A855F7', 1.15);

  const roofStyle = architecture?.roofStyle ?? 'pitched';
  const crestMotif = architecture?.crestMotif ?? 'banner';
  const wallStyle = architecture?.wallStyle ?? 'battlement';

  // Special connected Defensive Wall rendering
  if (type === 'wall') {
    const isTimber = era === 1 && wallStyle === 'palisade';
    const mainMat = isTimber
      ? getVoxelMaterial('#7E522B', 0.88, 0.02, undefined, 0, 'wood')
      : pal.wall;
    const capMat = era === 4 ? pal.glow : wallStyle === 'reinforced' ? brassMat : pal.trim;
    const h = 0.56 + (era - 1) * 0.08 + (level - 1) * 0.09;

    // Ground stone footing
    addPart(group, 0.56, 0.1, 0.56, 0, 0, 0, pal.trim);
    // Central post / pillar
    addPart(group, 0.42, h, 0.42, 0, 0.1, 0, mainMat);
    if (isTimber) {
      addPart(group, 0.14, 0.18, 0.14, -0.1, h + 0.1, 0, darkWood);
      addPart(group, 0.14, 0.22, 0.14, 0.1, h + 0.1, 0, darkWood);
    } else {
      addPart(group, 0.46, 0.1, 0.46, 0, h + 0.1, 0, capMat);
      addPart(group, 0.14, 0.11, 0.14, -0.15, h + 0.2, -0.15, pal.trim);
      addPart(group, 0.14, 0.11, 0.14, 0.15, h + 0.2, 0.15, pal.trim);
    }

    // Seamless neighbor connections (N = -Z, S = +Z, E = +X, W = -X)
    const connH = h * 0.86;
    if (wallNeighbors?.n) {
      addPart(group, 0.3, connH, 0.52, 0, 0.1, -0.26, mainMat);
      addPart(group, 0.34, 0.08, 0.52, 0, connH + 0.1, -0.26, capMat);
    }
    if (wallNeighbors?.s) {
      addPart(group, 0.3, connH, 0.52, 0, 0.1, 0.26, mainMat);
      addPart(group, 0.34, 0.08, 0.52, 0, connH + 0.1, 0.26, capMat);
    }
    if (wallNeighbors?.e) {
      addPart(group, 0.52, connH, 0.3, 0.26, 0.1, 0, mainMat);
      addPart(group, 0.52, 0.08, 0.34, 0.26, connH + 0.1, 0, capMat);
    }
    if (wallNeighbors?.w) {
      addPart(group, 0.52, connH, 0.3, -0.26, 0.1, 0, mainMat);
      addPart(group, 0.52, 0.08, 0.34, -0.26, connH + 0.1, 0, capMat);
    }

    if (level >= 2) {
      addPart(group, 0.1, 0.12, 0.1, 0, h + 0.22, 0, pal.windowGlow);
    }
    return group;
  }

  // Grounded carved stone/wood plinth
  addPart(group, 0.94, 0.12, 0.94, 0, 0, 0, pal.trim);

  switch (type) {
    case 'town_hall': {
      const bodyH = 0.54 + (level - 1) * 0.08;
      addPart(group, 0.82, bodyH, 0.82, 0, 0.12, 0, pal.wall);
      addPart(group, 0.24, 0.32, 0.06, 0, 0.12, 0.41, darkWood);
      addPart(group, 0.13, 0.15, 0.04, -0.23, 0.36, 0.41, pal.windowGlow);
      addPart(group, 0.13, 0.15, 0.04, 0.23, 0.36, 0.41, pal.windowGlow);
      const corners = [
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ];
      const towerH = (era >= 3 ? 0.86 : 0.68) + (level - 1) * 0.1;
      corners.forEach(([cx, cz]) => {
        addPart(group, 0.18, towerH, 0.18, cx, 0.12, cz, pal.trim);
        if (level >= 2) {
          addPart(group, 0.2, 0.08, 0.2, cx, 0.12 + towerH, cz, brassMat);
        }
      });
      addArchitecturalRoof(group, 0.12 + bodyH, 0.7, 0.7, pal.roof, pal.accent, roofStyle);
      const crestY = 0.12 + bodyH + 0.36;
      if (era === 4) {
        addPart(group, 0.24, 0.28, 0.24, 0, crestY, 0, pal.glow);
      } else {
        addCrestOrnament(group, crestY, crestMotif, darkWood, pal.accent, pal.windowGlow, brassMat);
      }

      if (isPlayerCapital) {
        const crown = addPart(group, 0.22, 0.22, 0.22, 0, crestY + 0.65, 0, brassMat, Math.PI / 4);
        crown.name = 'capital_crown';
      }
      break;
    }

    case 'academy': {
      // Handcrafted Research Academy & Observatory (inspired by the parchment blueprint!)
      const h = 0.48 + (level - 1) * 0.07;
      addPart(group, 0.82, h, 0.72, 0, 0.12, -0.04, pal.wall);
      // Grand stepped entrance porch
      addPart(group, 0.34, 0.26, 0.16, 0, 0.12, 0.34, pal.trim);
      addPart(group, 0.18, 0.24, 0.06, 0, 0.12, 0.41, darkWood);
      // Warm arched library windows
      addPart(group, 0.12, 0.2, 0.04, -0.25, 0.28, 0.33, pal.windowGlow);
      addPart(group, 0.12, 0.2, 0.04, 0.25, 0.28, 0.33, pal.windowGlow);
      addPart(group, 0.04, 0.18, 0.16, 0.41, 0.3, -0.06, pal.windowGlow);
      // Side observatory tower with brass/copper astrolabe dome
      addPart(group, 0.32, h + 0.34, 0.32, -0.24, 0.12, -0.18, pal.trim);
      addStud(group, 0.17, 0.2, -0.24, 0.12 + h + 0.34, -0.18, copperMat);
      const astrolabe = addPart(
        group,
        0.14,
        0.14,
        0.14,
        -0.24,
        0.12 + h + 0.56,
        -0.18,
        brassMat,
        Math.PI / 4
      );
      astrolabe.name = 'academy_astrolabe';
      // Main library roof following player's custom roof style
      addArchitecturalRoof(group, 0.12 + h, 0.62, 0.62, pal.roof, pal.accent, roofStyle);
      if (level >= 2) {
        addPart(group, 0.18, 0.12, 0.06, 0.26, 0.12 + h + 0.22, 0.14, brassMat);
      }
      break;
    }

    case 'house': {
      const h = 0.38 + (level - 1) * 0.07;
      addPart(group, 0.7, h, 0.64, 0, 0.12, 0, pal.wall);
      addPart(group, 0.15, 0.22, 0.05, 0, 0.12, 0.32, darkWood);
      addPart(group, 0.12, 0.12, 0.04, 0.2, 0.28, 0.32, pal.windowGlow);
      addPart(group, 0.12, 0.12, 0.04, -0.2, 0.28, 0.32, pal.windowGlow);
      addArchitecturalRoof(group, 0.12 + h, 0.76, 0.72, pal.roof, pal.accent, roofStyle);
      if (era >= 2 || level >= 2) {
        addPart(group, 0.12, 0.28, 0.12, -0.22, 0.12 + h + 0.12, -0.16, stoneMat);
      }
      break;
    }

    case 'lumber_camp': {
      addPart(group, 0.66, 0.34, 0.5, -0.08, 0.12, -0.1, pal.wall);
      addArchitecturalRoof(group, 0.46, 0.72, 0.56, pal.roof, pal.accent, roofStyle);
      addPart(group, 0.52, 0.12, 0.12, 0.06, 0.12, 0.28, darkWood);
      addPart(group, 0.52, 0.12, 0.12, 0.06, 0.12, 0.14, getVoxelMaterial('#8B5A2B', 0.85, 0.02));
      addPart(group, 0.46, 0.12, 0.12, 0.06, 0.24, 0.21, darkWood);
      addPart(group, 0.1, 0.22, 0.1, 0.32, 0.12, -0.25, pal.accent);
      if (level >= 2) addPart(group, 0.14, 0.14, 0.14, 0.32, 0.34, -0.25, brassMat);
      break;
    }

    case 'farm': {
      addPart(group, 0.84, 0.08, 0.84, 0, 0.12, 0, soilMat);
      for (let row = -1; row <= 1; row++) {
        addPart(group, 0.72, 0.15 + (level - 1) * 0.03, 0.14, 0, 0.2, row * 0.24, cropMat);
      }
      addPart(group, 0.28, 0.44 + (level - 1) * 0.08, 0.28, -0.25, 0.2, -0.25, pal.wall);
      addPart(group, 0.32, 0.12, 0.32, -0.25, 0.64 + (level - 1) * 0.08, -0.25, pal.roof);
      break;
    }

    case 'shrine': {
      addPart(group, 0.78, 0.18, 0.78, 0, 0.12, 0, stoneMat);
      const obelisks = [
        [-0.3, -0.3],
        [0.3, -0.3],
        [-0.3, 0.3],
        [0.3, 0.3],
      ];
      obelisks.forEach(([ox, oz]) => {
        addPart(group, 0.14, 0.56 + (level - 1) * 0.1, 0.14, ox, 0.3, oz, pal.wall);
        addPart(group, 0.1, 0.1, 0.1, ox, 0.86 + (level - 1) * 0.1, oz, arcaneMat);
      });
      addPart(group, 0.4, 0.14, 0.4, 0, 0.3, 0, pal.accent);
      const crystal = addPart(group, 0.26, 0.44, 0.26, 0, 0.66, 0, arcaneMat, Math.PI / 4);
      crystal.name = 'shrine_crystal';
      break;
    }

    case 'mine': {
      addPart(group, 0.76, 0.44, 0.56, 0, 0.12, -0.12, stoneMat);
      addPart(group, 0.58, 0.22 + (level - 1) * 0.07, 0.42, 0, 0.56, -0.14, pal.trim);
      addPart(group, 0.3, 0.3, 0.14, 0, 0.12, 0.16, getVoxelMaterial('#1E293B', 0.9, 0.05));
      addPart(group, 0.22, 0.16, 0.2, 0.22, 0.12, 0.26, brassMat);
      addPart(group, 0.16, 0.14, 0.16, -0.24, 0.12, 0.26, brassMat);
      addPart(group, 0.12, 0.24, 0.06, 0, 0.44, 0.18, pal.accent);
      break;
    }

    case 'barracks': {
      addPart(group, 0.82, 0.46 + (level - 1) * 0.06, 0.74, 0, 0.12, 0, pal.wall);
      addPart(group, 0.86, 0.14, 0.78, 0, 0.58 + (level - 1) * 0.06, 0, pal.trim);
      addArchitecturalRoof(group, 0.72 + (level - 1) * 0.06, 0.56, 0.56, pal.roof, pal.accent, roofStyle);
      addPart(group, 0.26, 0.3, 0.1, 0, 0.12, 0.37, darkWood);
      addPart(group, 0.12, 0.32, 0.06, -0.29, 0.22, 0.38, pal.accent);
      addPart(group, 0.12, 0.32, 0.06, 0.29, 0.22, 0.38, pal.accent);
      break;
    }

    case 'tower': {
      const h = 0.92 + (level - 1) * 0.16;
      addPart(group, 0.48, h, 0.48, 0, 0.12, 0, pal.wall);
      addPart(group, 0.66, 0.18, 0.66, 0, 0.12 + h, 0, pal.trim);
      const batt = [
        [-0.25, -0.25],
        [0.25, -0.25],
        [-0.25, 0.25],
        [0.25, 0.25],
      ];
      batt.forEach(([bx, bz]) => {
        addPart(group, 0.14, 0.14, 0.14, bx, 0.3 + h, bz, pal.accent);
      });
      if (era === 4) {
        addPart(group, 0.22, 0.26, 0.22, 0, 0.3 + h, 0, pal.glow);
      } else {
        addCrestOrnament(group, 0.3 + h, crestMotif, darkWood, pal.accent, pal.windowGlow, brassMat);
      }
      break;
    }

    case 'market': {
      addPart(group, 0.74, 0.34, 0.62, 0, 0.12, -0.06, pal.wall);
      addPart(group, 0.36, 0.1, 0.36, -0.2, 0.46, 0.14, pal.accent);
      addPart(group, 0.36, 0.1, 0.36, 0.2, 0.46, 0.14, getVoxelMaterial('#F8FAFC', 0.6, 0.05));
      addArchitecturalRoof(group, 0.46, 0.68, 0.48, pal.roof, pal.accent, roofStyle);
      addPart(group, 0.18, 0.16, 0.18, -0.22, 0.12, 0.28, brassMat);
      addPart(group, 0.16, 0.14, 0.16, 0.22, 0.12, 0.28, darkWood);
      break;
    }

    case 'nexus': {
      addPart(group, 0.9, 0.22, 0.9, 0, 0.12, 0, pal.trim);
      const pylons = [
        [-0.33, -0.33],
        [0.33, -0.33],
        [-0.33, 0.33],
        [0.33, 0.33],
      ];
      pylons.forEach(([px, pz]) => {
        addPart(group, 0.16, 0.96, 0.16, px, 0.34, pz, pal.wall);
        addPart(group, 0.12, 0.18, 0.12, px, 1.3, pz, pal.glow);
      });
      const core = addPart(group, 0.36, 0.56, 0.36, 0, 0.78, 0, pal.glow, Math.PI / 4);
      core.name = 'nexus_core';
      addPart(group, 0.48, 0.12, 0.48, 0, 0.34, 0, arcaneMat);
      break;
    }
  }

  return group;
}

export function createUnitMesh(type: UnitType, factionColor: string): THREE.Group {
  const group = new THREE.Group();
  const skinMat = getVoxelMaterial('#F6C9A2', 0.74, 0.02);
  const tunicMat = getVoxelMaterial(factionColor, 0.52, 0.12);
  const darkMat = getVoxelMaterial('#334155', 0.62, 0.25);
  const woodMat = getVoxelMaterial('#8B5A2B', 0.85, 0.02, undefined, 0, 'wood');
  const steelMat = getVoxelMaterial('#CBD5E1', 0.3, 0.78);
  const bronzeMat = getVoxelMaterial('#D97706', 0.34, 0.7);
  const whiteMechMat = getVoxelMaterial('#F1F5F9', 0.3, 0.32);
  const glowMat = getVoxelMaterial('#38BDF8', 0.2, 0.1, '#38BDF8', 1.15);
  const arcaneMat = getVoxelMaterial('#C084FC', 0.2, 0.2, '#A855F7', 1.2);

  if (type === 'catapult') {
    addPart(group, 0.5, 0.14, 0.62, 0, 0.12, 0, woodMat);
    addPart(group, 0.1, 0.2, 0.2, -0.28, 0.0, 0.18, darkMat);
    addPart(group, 0.1, 0.2, 0.2, 0.28, 0.0, 0.18, darkMat);
    addPart(group, 0.1, 0.2, 0.2, -0.28, 0.0, -0.18, darkMat);
    addPart(group, 0.1, 0.2, 0.2, 0.28, 0.0, -0.18, darkMat);
    addPart(group, 0.08, 0.32, 0.1, -0.2, 0.26, 0.05, woodMat);
    addPart(group, 0.08, 0.32, 0.1, 0.2, 0.26, 0.05, woodMat);
    addPart(group, 0.1, 0.1, 0.56, 0, 0.42, -0.05, tunicMat);
    addPart(group, 0.18, 0.18, 0.18, 0, 0.5, -0.24, steelMat);
    return group;
  }

  if (type === 'drone') {
    addPart(group, 0.44, 0.16, 0.44, 0, 0.56, 0, whiteMechMat);
    addPart(group, 0.24, 0.14, 0.24, 0, 0.72, 0, tunicMat);
    addPart(group, 0.16, 0.1, 0.1, 0, 0.6, 0.22, glowMat);
    addPart(group, 0.16, 0.08, 0.32, -0.3, 0.6, 0, darkMat);
    addPart(group, 0.16, 0.08, 0.32, 0.3, 0.6, 0, darkMat);
    addPart(group, 0.08, 0.06, 0.24, -0.3, 0.52, 0.08, glowMat);
    addPart(group, 0.08, 0.06, 0.24, 0.3, 0.52, 0.08, glowMat);
    return group;
  }

  if (type === 'mech') {
    addPart(group, 0.18, 0.32, 0.2, -0.16, 0, 0, darkMat);
    addPart(group, 0.18, 0.32, 0.2, 0.16, 0, 0, darkMat);
    addPart(group, 0.52, 0.44, 0.42, 0, 0.32, 0, whiteMechMat);
    addPart(group, 0.34, 0.16, 0.1, 0, 0.52, 0.2, glowMat);
    addPart(group, 0.4, 0.14, 0.34, 0, 0.76, 0, tunicMat);
    addPart(group, 0.14, 0.14, 0.4, -0.34, 0.46, 0.12, darkMat);
    addPart(group, 0.14, 0.14, 0.4, 0.34, 0.46, 0.12, darkMat);
    addPart(group, 0.08, 0.08, 0.12, -0.34, 0.49, 0.34, glowMat);
    addPart(group, 0.08, 0.08, 0.12, 0.34, 0.49, 0.34, glowMat);
    return group;
  }

  if (type === 'knight') {
    addPart(group, 0.3, 0.24, 0.56, 0, 0.22, 0, woodMat);
    addPart(group, 0.08, 0.22, 0.08, -0.1, 0, 0.2, darkMat);
    addPart(group, 0.08, 0.22, 0.08, 0.1, 0, 0.2, darkMat);
    addPart(group, 0.08, 0.22, 0.08, -0.1, 0, -0.2, darkMat);
    addPart(group, 0.08, 0.22, 0.08, 0.1, 0, -0.2, darkMat);
    addPart(group, 0.18, 0.22, 0.18, 0, 0.4, 0.24, woodMat);
    addPart(group, 0.24, 0.26, 0.22, 0, 0.46, -0.02, tunicMat);
    addPart(group, 0.2, 0.2, 0.2, 0, 0.72, -0.02, steelMat);
    addPart(group, 0.06, 0.14, 0.12, 0, 0.9, -0.04, tunicMat);
    addPart(group, 0.06, 0.06, 0.56, 0.18, 0.56, 0.22, steelMat);
    return group;
  }

  addPart(group, 0.11, 0.2, 0.12, -0.08, 0, 0, darkMat);
  addPart(group, 0.11, 0.2, 0.12, 0.08, 0, 0, darkMat);
  addPart(group, 0.3, 0.28, 0.22, 0, 0.2, 0, tunicMat);
  addPart(group, 0.24, 0.24, 0.24, 0, 0.48, 0, skinMat);

  if (type === 'villager') {
    const hat = addPart(group, 0.34, 0.08, 0.34, 0, 0.7, 0, getVoxelMaterial('#EAB308', 0.85, 0.02));
    hat.name = 'profession_hat';
    addPart(group, 0.06, 0.32, 0.06, 0.2, 0.26, 0.1, woodMat);
    const crate = addPart(group, 0.2, 0.16, 0.18, 0, 0.28, 0.2, woodMat);
    crate.name = 'carry_crate';
    crate.visible = false;
  } else if (type === 'scout') {
    addPart(group, 0.28, 0.14, 0.28, 0, 0.64, -0.02, getVoxelMaterial('#15803D', 0.75, 0.05));
    addPart(group, 0.24, 0.22, 0.12, 0, 0.26, -0.16, woodMat);
    addPart(group, 0.06, 0.34, 0.06, 0.2, 0.28, 0.12, woodMat);
    addPart(group, 0.1, 0.1, 0.1, 0.2, 0.62, 0.12, getVoxelMaterial('#FDE047', 0.2, 0, '#F59E0B', 1.1));
  } else if (type === 'mage') {
    addPart(group, 0.36, 0.07, 0.36, 0, 0.7, 0, getVoxelMaterial('#4C1D95', 0.65, 0.1));
    addPart(group, 0.2, 0.24, 0.2, 0, 0.77, 0, getVoxelMaterial('#5B21B6', 0.6, 0.12));
    addPart(group, 0.05, 0.74, 0.05, 0.22, 0.08, 0.12, woodMat);
    addPart(group, 0.13, 0.15, 0.13, 0.22, 0.8, 0.12, arcaneMat);
  } else if (type === 'clubman') {
    addPart(group, 0.26, 0.07, 0.26, 0, 0.66, 0, tunicMat);
    addPart(group, 0.11, 0.36, 0.11, 0.21, 0.28, 0.12, woodMat);
  } else if (type === 'spearman') {
    addPart(group, 0.26, 0.1, 0.26, 0, 0.68, 0, bronzeMat);
    addPart(group, 0.08, 0.28, 0.24, -0.2, 0.24, 0.08, bronzeMat);
    addPart(group, 0.05, 0.62, 0.05, 0.2, 0.2, 0.1, woodMat);
    addPart(group, 0.07, 0.14, 0.07, 0.2, 0.8, 0.1, steelMat);
  } else if (type === 'archer') {
    addPart(group, 0.26, 0.12, 0.26, 0, 0.66, 0, tunicMat);
    addPart(group, 0.06, 0.38, 0.12, 0.2, 0.26, 0.14, woodMat);
  }

  return group;
}

export const CARRY_COLORS: Record<ResourceKey, number> = {
  wood: 0x8b5a2b,
  food: 0xeab308,
  stone: 0x94a3b8,
  gold: 0xf59e0b,
  mana: 0xc084fc,
};

export function createSelectionRingMesh(color = '#38BDF8', radius = 0.44): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius * 0.72, radius, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return mesh;
}

export function createHealthBarGroup(): THREE.Group {
  const group = new THREE.Group();
  const bgGeo = new THREE.PlaneGeometry(0.72, 0.11);
  const bgMat = new THREE.MeshBasicMaterial({ color: 0x171412, side: THREE.DoubleSide });
  const bg = new THREE.Mesh(bgGeo, bgMat);
  bg.name = 'hp_bg';
  group.add(bg);

  const fgGeo = new THREE.PlaneGeometry(0.66, 0.07);
  const fgMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide });
  const fg = new THREE.Mesh(fgGeo, fgMat);
  fg.position.z = 0.005;
  fg.name = 'hp_fg';
  group.add(fg);

  group.visible = false;
  return group;
}
