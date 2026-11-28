import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { canPlaceBuilding, getFogAt, getPlayerFaction, getTile } from './simulation';
import {
  Building,
  BuildingType,
  GameState,
  PROFESSION_SPECS,
  SPELL_SPECS,
  SpellType,
  Tile,
  Unit,
} from './types';
import {
  CARRY_COLORS,
  WallNeighbors,
  createBuildingMesh,
  createHealthBarGroup,
  createScaffoldingGroup,
  createSelectionRingMesh,
  createUnitMesh,
  getProceduralTexture,
  getVoxelMaterial,
} from './voxelModels';

export interface SceneCallbacks {
  onSelectUnits: (ids: string[]) => void;
  onSelectBuilding: (id: string | null) => void;
  onBuildTile: (x: number, z: number) => void;
  onCastSpellTile: (x: number, z: number) => void;
  onOrderTile: (
    x: number,
    z: number,
    targetUnitId: string | null,
    targetBuildingId: string | null
  ) => void;
  onCameraPanned: () => void;
}

interface BuildingVisual {
  group: THREE.Group;
  model: THREE.Group;
  scaffold: THREE.Group;
  hpBar: THREE.Group;
  type: BuildingType;
  eraVisual: number;
  level: number;
  archVersion: number;
  wallMask: number;
  factionId: string;
  builtAt: number;
}

interface UnitVisual {
  group: THREE.Group;
  model: THREE.Group;
  ring: THREE.Mesh;
  hpBar: THREE.Group;
  type: Unit['type'];
  factionId: string;
}

interface ParticleVisual {
  group: THREE.Group;
  vels: THREE.Vector3[];
}

interface SpellVisual {
  group: THREE.Group;
  type: SpellType;
  createdAt: number;
  duration: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.52);
const _hitPoint = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function tileTopY(tile: Tile | null): number {
  if (!tile) return 0.5;
  if (tile.biome === 'water') return 0.14;
  if (tile.elevation === 3) return 1.38;
  if (tile.elevation === 2) return 0.9;
  return 0.5;
}

export class VoxelSceneController {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private worldGroup: THREE.Group;
  private terrainGroup: THREE.Group;
  private fogGroup: THREE.Group;
  private entitiesGroup: THREE.Group;
  private fxGroup: THREE.Group;

  private oceanMesh!: THREE.Mesh;
  private oceanTex!: THREE.CanvasTexture;
  private hoverOutline!: THREE.Mesh;
  private buildGhost: THREE.Group | null = null;
  private buildGhostType: BuildingType | null = null;
  private spellReticle!: THREE.Mesh;
  private spellMode: SpellType | null = null;
  private orderPulseMesh!: THREE.Mesh;
  private orderPulseTimer = 0;

  private fogCloudInst: THREE.InstancedMesh | null = null;
  private fogShroudInst: THREE.InstancedMesh | null = null;
  private lastFogCheckTime = -1;

  private buildingVisuals = new Map<string, BuildingVisual>();
  private unitVisuals = new Map<string, UnitVisual>();
  private projectileVisuals = new Map<string, THREE.Mesh>();
  private particleVisuals = new Map<string, ParticleVisual>();
  private spellVisuals = new Map<string, SpellVisual>();
  private resourceProps = new Map<number, THREE.Group>();

  private stateRef: GameState;
  private selectedUnitIds = new Set<string>();
  private selectedBuildingId: string | null = null;
  private buildMode: BuildingType | null = null;
  private touchOrderMode = false;

  // Smooth isometric camera rig
  private camTarget = new THREE.Vector3(32, 0, 32);
  private camTargetGoal = new THREE.Vector3(32, 0, 32);
  private camYaw = Math.PI / 4;
  private camYawGoal = Math.PI / 4;
  private frustumSize = 21;
  private frustumGoal = 21;
  private keysPressed = new Set<string>();
  private totalPanDistance = 0;
  private panNotified = false;

  // Pointer drag & wall-painting state
  private isDragging = false;
  private dragMoved = false;
  private isPaintingWalls = false;
  private lastWallTileKey = '';
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private activeTouchDist = 0;
  private hoveredTile: { x: number; z: number } | null = null;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private onTickSimulation: (dt: number) => void;
  private terrainSignature = '';

  constructor(
    container: HTMLElement,
    initialState: GameState,
    callbacks: SceneCallbacks,
    onTickSimulation: (dt: number) => void
  ) {
    this.container = container;
    this.stateRef = initialState;
    this.callbacks = callbacks;
    this.onTickSimulation = onTickSimulation;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color('#86C6E8');
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2('#86C6E8', 0.0052);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.1,
      320
    );

    this.worldGroup = new THREE.Group();
    this.terrainGroup = new THREE.Group();
    this.entitiesGroup = new THREE.Group();
    this.fogGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.worldGroup.add(this.terrainGroup, this.entitiesGroup, this.fogGroup, this.fxGroup);
    this.scene.add(this.worldGroup);

    this.setupLighting();
    this.setupOceanAndHelpers();
    this.rebuildTerrain(initialState);
    this.focusOn(initialState.factions[0].homeX, initialState.factions[0].homeZ, true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight('#E3F4FF', '#4C643C', 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#FFECC8', 1.72);
    sun.position.set(55, 72, 42);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    const d = 52;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 210;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#A5D8FF', 0.42);
    rim.position.set(-45, 28, -38);
    this.scene.add(rim);
  }

  private setupOceanAndHelpers() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.oceanTex = getProceduralTexture('water', maxAniso);
    this.oceanTex.repeat.set(36, 36);

    const oceanGeo = new THREE.PlaneGeometry(420, 420);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: '#2587B8',
      map: this.oceanTex,
      roughness: 0.22,
      metalness: 0.16,
    });
    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.set(32, 0.08, 32);
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);

    const outlineGeo = new THREE.RingGeometry(0.42, 0.5, 4);
    outlineGeo.rotateX(-Math.PI / 2);
    outlineGeo.rotateY(Math.PI / 4);
    const outlineMat = new THREE.MeshBasicMaterial({
      color: '#FDE68A',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.hoverOutline = new THREE.Mesh(outlineGeo, outlineMat);
    this.hoverOutline.visible = false;
    this.hoverOutline.renderOrder = 6;
    this.fxGroup.add(this.hoverOutline);

    const spellGeo = new THREE.RingGeometry(0.85, 1.0, 36);
    spellGeo.rotateX(-Math.PI / 2);
    const spellMat = new THREE.MeshBasicMaterial({
      color: '#C084FC',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.spellReticle = new THREE.Mesh(spellGeo, spellMat);
    this.spellReticle.visible = false;
    this.spellReticle.renderOrder = 7;
    this.fxGroup.add(this.spellReticle);

    const pulseGeo = new THREE.RingGeometry(0.18, 0.36, 20);
    pulseGeo.rotateX(-Math.PI / 2);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.orderPulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
    this.orderPulseMesh.visible = false;
    this.orderPulseMesh.renderOrder = 6;
    this.fxGroup.add(this.orderPulseMesh);
  }

  public setState(newState: GameState, snapCamera = false) {
    this.stateRef = newState;
    this.panNotified = false;
    this.totalPanDistance = 0;
    const sig = `${newState.config.seed}_${newState.width}_${newState.height}`;
    if (sig !== this.terrainSignature) {
      this.clearEntityVisuals();
      this.rebuildTerrain(newState);
      if (snapCamera) {
        const player = getPlayerFaction(newState);
        this.focusOn(player.homeX, player.homeZ, true);
      }
    }
    this.updateFogInstances(true);
  }

  public setSelection(unitIds: string[], buildingId: string | null) {
    this.selectedUnitIds = new Set(unitIds);
    this.selectedBuildingId = buildingId;
  }

  public setBuildMode(type: BuildingType | null) {
    this.buildMode = type;
    if (type) this.spellMode = null;
    if (this.buildGhost) {
      this.fxGroup.remove(this.buildGhost);
      this.buildGhost = null;
      this.buildGhostType = null;
    }
    if (type) {
      const player = getPlayerFaction(this.stateRef);
      const ghost = createBuildingMesh(
        type,
        player.era,
        '#22C55E',
        false,
        this.stateRef.architecture,
        1
      );
      ghost.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          const cloneMat = (m.material as THREE.MeshStandardMaterial).clone();
          cloneMat.transparent = true;
          cloneMat.opacity = 0.65;
          m.material = cloneMat;
          m.castShadow = false;
        }
      });
      ghost.visible = false;
      this.buildGhost = ghost;
      this.buildGhostType = type;
      this.fxGroup.add(ghost);
    }
  }

  public setSpellMode(spell: SpellType | null) {
    this.spellMode = spell;
    if (spell) {
      this.setBuildMode(null);
      const spec = SPELL_SPECS[spell];
      (this.spellReticle.material as THREE.MeshBasicMaterial).color.set(spec.accent);
      this.spellReticle.scale.setScalar(spec.radius);
    } else {
      this.spellReticle.visible = false;
    }
  }

  public setTouchOrderMode(enabled: boolean) {
    this.touchOrderMode = enabled;
  }

  public rotateCamera(step: -1 | 1) {
    this.camYawGoal += step * (Math.PI / 2);
  }

  public zoomCamera(delta: number) {
    this.frustumGoal = THREE.MathUtils.clamp(this.frustumGoal + delta, 11, 44);
  }

  public focusOn(x: number, z: number, instant = false) {
    this.camTargetGoal.set(x, 0, z);
    if (instant) {
      this.camTarget.set(x, 0, z);
      this.updateCameraTransform();
    }
  }

  private clearEntityVisuals() {
    this.buildingVisuals.forEach((v) => this.entitiesGroup.remove(v.group));
    this.buildingVisuals.clear();
    this.unitVisuals.forEach((v) => this.entitiesGroup.remove(v.group));
    this.unitVisuals.clear();
    this.projectileVisuals.forEach((m) => this.fxGroup.remove(m));
    this.projectileVisuals.clear();
    this.particleVisuals.forEach((p) => this.fxGroup.remove(p.group));
    this.particleVisuals.clear();
    this.spellVisuals.forEach((s) => this.fxGroup.remove(s.group));
    this.spellVisuals.clear();
  }

  private rebuildTerrain(state: GameState) {
    this.terrainSignature = `${state.config.seed}_${state.width}_${state.height}`;
    while (this.terrainGroup.children.length > 0) {
      this.terrainGroup.remove(this.terrainGroup.children[0]);
    }
    while (this.fogGroup.children.length > 0) {
      this.fogGroup.remove(this.fogGroup.children[0]);
    }
    this.resourceProps.clear();

    this.oceanMesh.position.set(state.width / 2, 0.08, state.height / 2);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const turfTex = getProceduralTexture('turf', maxAniso);

    const landTiles = state.tiles.filter((t) => t.biome !== 'water');
    const blockGeo = new THREE.BoxGeometry(0.99, 1, 0.99);
    const blockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: turfTex,
      roughness: 0.84,
      metalness: 0.03,
    });
    const inst = new THREE.InstancedMesh(blockGeo, blockMat, landTiles.length);
    inst.receiveShadow = true;
    inst.castShadow = true;

    const palette: Record<Tile['biome'], string> = {
      water: '#2587B8',
      sand: '#DFC58A',
      grass: '#5BA954',
      forest: '#458F44',
      rock: '#7E8A98',
      gold: '#8E98A4',
      fertile: '#78B84E',
      crystal: '#6A6E9E',
    };

    landTiles.forEach((tile, idx) => {
      const h = tileTopY(tile);
      _dummy.position.set(tile.x, h / 2, tile.z);
      _dummy.scale.set(1, h, 1);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      inst.setMatrixAt(idx, _dummy.matrix);

      _color.set(palette[tile.biome]);
      const checker = (tile.x + tile.z) % 2 === 0 ? 0.02 : -0.02;
      const elevTint = tile.elevation === 3 ? 0.05 : 0;
      _color.offsetHSL(0, 0, checker + elevTint);
      inst.setColorAt(idx, _color);
    });

    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    this.terrainGroup.add(inst);

    const trunkMat = getVoxelMaterial('#6E4424', 0.88, 0.02, undefined, 0, 'wood');
    const leafDark = getVoxelMaterial('#2B7236', 0.84, 0.02);
    const leafMid = getVoxelMaterial('#3E9949', 0.8, 0.02);
    const leafLight = getVoxelMaterial('#64C268', 0.78, 0.02);
    const boulderMat = getVoxelMaterial('#64748B', 0.85, 0.08, undefined, 0, 'stone');
    const goldCrystalMat = getVoxelMaterial('#FBBF24', 0.26, 0.8, '#D97706', 0.25);
    const arcaneCrystalMat = getVoxelMaterial('#C084FC', 0.2, 0.25, '#9333EA', 1.05);
    const wheatMat = getVoxelMaterial('#EAB308', 0.82, 0.02);

    const trunkGeo = new THREE.BoxGeometry(0.18, 0.4, 0.18);
    const crown1Geo = new THREE.BoxGeometry(0.62, 0.34, 0.62);
    const crown2Geo = new THREE.BoxGeometry(0.42, 0.28, 0.42);
    const crown3Geo = new THREE.BoxGeometry(0.24, 0.2, 0.24);
    const rock1Geo = new THREE.BoxGeometry(0.48, 0.32, 0.46);
    const rock2Geo = new THREE.BoxGeometry(0.28, 0.24, 0.28);
    const crystalGeo = new THREE.BoxGeometry(0.2, 0.56, 0.2);
    const crystalSmallGeo = new THREE.BoxGeometry(0.14, 0.34, 0.14);
    const wheatGeo = new THREE.BoxGeometry(0.14, 0.22, 0.14);

    for (let i = 0; i < state.tiles.length; i++) {
      const tile = state.tiles[i];
      if (tile.resourceAmount <= 0 || tile.buildingId) continue;
      const topY = tileTopY(tile);

      if (tile.biome === 'forest') {
        const g = new THREE.Group();
        const scale = 0.86 + ((tile.x * 37 + tile.z * 17) % 10) * 0.03;
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 0.2;
        trunk.castShadow = true;
        const c1 = new THREE.Mesh(crown1Geo, leafDark);
        c1.position.y = 0.52;
        c1.castShadow = true;
        const c2 = new THREE.Mesh(crown2Geo, leafMid);
        c2.position.y = 0.8;
        c2.castShadow = true;
        const c3 = new THREE.Mesh(crown3Geo, leafLight);
        c3.position.y = 1.02;
        c3.castShadow = true;
        g.add(trunk, c1, c2, c3);
        g.scale.setScalar(scale);
        g.position.set(tile.x, topY, tile.z);
        this.terrainGroup.add(g);
        this.resourceProps.set(i, g);
      } else if (tile.biome === 'rock') {
        const g = new THREE.Group();
        const r1 = new THREE.Mesh(rock1Geo, boulderMat);
        r1.position.set(-0.08, 0.16, 0.05);
        r1.castShadow = true;
        const r2 = new THREE.Mesh(rock2Geo, getVoxelMaterial('#94A3B8', 0.8, 0.1, undefined, 0, 'stone'));
        r2.position.set(0.16, 0.12, -0.1);
        r2.castShadow = true;
        g.add(r1, r2);
        g.position.set(tile.x, topY, tile.z);
        this.terrainGroup.add(g);
        this.resourceProps.set(i, g);
      } else if (tile.biome === 'gold') {
        const g = new THREE.Group();
        const r1 = new THREE.Mesh(rock1Geo, boulderMat);
        r1.position.set(0, 0.15, 0);
        r1.castShadow = true;
        const g1 = new THREE.Mesh(rock2Geo, goldCrystalMat);
        g1.position.set(0.12, 0.28, 0.08);
        g1.rotation.y = 0.5;
        g1.castShadow = true;
        const g2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.18), goldCrystalMat);
        g2.position.set(-0.14, 0.26, -0.06);
        g2.castShadow = true;
        g.add(r1, g1, g2);
        g.position.set(tile.x, topY, tile.z);
        this.terrainGroup.add(g);
        this.resourceProps.set(i, g);
      } else if (tile.biome === 'crystal') {
        const g = new THREE.Group();
        const base = new THREE.Mesh(rock1Geo, boulderMat);
        base.position.set(0, 0.14, 0);
        base.castShadow = true;
        const mainC = new THREE.Mesh(crystalGeo, arcaneCrystalMat);
        mainC.position.set(0, 0.44, 0);
        mainC.rotation.set(0.12, 0.6, 0.08);
        mainC.castShadow = true;
        const sideC = new THREE.Mesh(crystalSmallGeo, arcaneCrystalMat);
        sideC.position.set(0.18, 0.3, -0.12);
        sideC.rotation.set(-0.2, 0.3, -0.22);
        const sideC2 = new THREE.Mesh(crystalSmallGeo, arcaneCrystalMat);
        sideC2.position.set(-0.16, 0.26, 0.14);
        sideC2.rotation.set(0.18, -0.4, 0.2);
        g.add(base, mainC, sideC, sideC2);
        g.position.set(tile.x, topY, tile.z);
        this.terrainGroup.add(g);
        this.resourceProps.set(i, g);
      } else if (tile.biome === 'fertile') {
        const g = new THREE.Group();
        const offsets = [
          [-0.2, -0.18],
          [0.18, -0.15],
          [-0.14, 0.18],
          [0.2, 0.18],
        ];
        offsets.forEach(([ox, oz]) => {
          const w = new THREE.Mesh(wheatGeo, wheatMat);
          w.position.set(ox, 0.11, oz);
          w.castShadow = true;
          g.add(w);
        });
        g.position.set(tile.x, topY, tile.z);
        this.terrainGroup.add(g);
        this.resourceProps.set(i, g);
      }
    }

    const totalTiles = state.width * state.height;

    const cloudGeo = new THREE.BoxGeometry(1.04, 1.95, 1.04);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#1C2636',
      roughness: 0.95,
      metalness: 0.0,
    });
    this.fogCloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, totalTiles);
    this.fogCloudInst.frustumCulled = false;
    this.fogCloudInst.receiveShadow = false;
    this.fogCloudInst.castShadow = false;
    this.fogGroup.add(this.fogCloudInst);

    const shroudGeo = new THREE.PlaneGeometry(1.02, 1.02);
    shroudGeo.rotateX(-Math.PI / 2);
    const shroudMat = new THREE.MeshBasicMaterial({
      color: '#0D1420',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.fogShroudInst = new THREE.InstancedMesh(shroudGeo, shroudMat, totalTiles);
    this.fogShroudInst.frustumCulled = false;
    this.fogShroudInst.renderOrder = 4;
    this.fogGroup.add(this.fogShroudInst);

    this.updateFogInstances(true);
  }

  private updateFogInstances(force = false) {
    if (!this.fogCloudInst || !this.fogShroudInst) return;
    const state = this.stateRef;
    if (!force && Math.abs(state.time - this.lastFogCheckTime) < 0.18) return;
    this.lastFogCheckTime = state.time;

    const total = state.tiles.length;
    for (let i = 0; i < total; i++) {
      const f = state.fog[i] ?? 0;
      const t = state.tiles[i];

      if (f === 0) {
        const puffH = 1.0 + ((t.x * 13 + t.z * 29) % 7) * 0.05;
        _dummy.position.set(t.x, 1.05 * puffH, t.z);
        _dummy.scale.set(1, puffH, 1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        this.fogCloudInst.setMatrixAt(i, _dummy.matrix);

        _color.set('#1E2A3C');
        _color.offsetHSL(0, 0, ((t.x * 7 + t.z * 11) % 5 - 2) * 0.015);
        this.fogCloudInst.setColorAt(i, _color);

        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.fogShroudInst.setMatrixAt(i, _dummy.matrix);
      } else if (f === 1) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.fogCloudInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(t.x, tileTopY(t) + 0.04, t.z);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        this.fogShroudInst.setMatrixAt(i, _dummy.matrix);
      } else {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.fogCloudInst.setMatrixAt(i, _dummy.matrix);
        this.fogShroudInst.setMatrixAt(i, _dummy.matrix);
      }
    }

    this.fogCloudInst.instanceMatrix.needsUpdate = true;
    if (this.fogCloudInst.instanceColor) this.fogCloudInst.instanceColor.needsUpdate = true;
    this.fogShroudInst.instanceMatrix.needsUpdate = true;
  }

  private computeWallNeighbors(state: GameState, b: Building): { mask: number; neighbors: WallNeighbors } {
    if (b.type !== 'wall') {
      return { mask: 0, neighbors: { n: false, s: false, e: false, w: false } };
    }
    const hasWallAt = (tx: number, tz: number) => {
      const t = getTile(state, tx, tz);
      if (!t || !t.buildingId) return false;
      const nb = state.buildings.find((x) => x.id === t.buildingId);
      return Boolean(nb && nb.factionId === b.factionId && (nb.type === 'wall' || nb.type === 'tower'));
    };
    const n = hasWallAt(b.x, b.z - 1);
    const s = hasWallAt(b.x, b.z + 1);
    const e = hasWallAt(b.x + 1, b.z);
    const w = hasWallAt(b.x - 1, b.z);
    const mask = (n ? 1 : 0) | (s ? 2 : 0) | (e ? 4 : 0) | (w ? 8 : 0);
    return { mask, neighbors: { n, s, e, w } };
  }

  private syncEntitiesWithState(elapsedSec: number) {
    const state = this.stateRef;

    this.resourceProps.forEach((prop, tileIdx) => {
      const t = state.tiles[tileIdx];
      const f = state.fog[tileIdx] ?? 0;
      prop.visible = Boolean(t && !t.buildingId && t.resourceAmount > 0 && f > 0);
    });

    // 1. Buildings sync (supports live architecture customization, levels, wall links, and construction-site scaffolding!)
    const activeBldIds = new Set<string>();
    for (const b of state.buildings) {
      activeBldIds.add(b.id);
      const { mask: wallMask, neighbors } = this.computeWallNeighbors(state, b);
      const archVer = b.factionId === 'player' ? state.architectureVersion : 0;

      let vis = this.buildingVisuals.get(b.id);
      if (
        !vis ||
        vis.eraVisual !== b.eraVisual ||
        vis.level !== b.level ||
        vis.archVersion !== archVer ||
        vis.wallMask !== wallMask
      ) {
        if (vis) this.entitiesGroup.remove(vis.group);
        const faction = state.factions.find((f) => f.id === b.factionId);
        const wrapper = new THREE.Group();
        const isPlayerCap = b.factionId === 'player' && b.type === 'town_hall';
        const model = createBuildingMesh(
          b.type,
          b.eraVisual,
          faction?.color ?? '#2B5B9E',
          isPlayerCap,
          b.factionId === 'player' ? state.architecture : undefined,
          b.level,
          neighbors
        );
        wrapper.add(model);

        const scaffold = createScaffoldingGroup();
        scaffold.visible = false;
        wrapper.add(scaffold);

        const hpBar = createHealthBarGroup();
        hpBar.position.y = b.type === 'town_hall' || b.type === 'nexus' ? 2.25 : 1.5;
        wrapper.add(hpBar);

        const tile = getTile(state, b.x, b.z);
        wrapper.position.set(b.x, tileTopY(tile), b.z);
        this.entitiesGroup.add(wrapper);

        vis = {
          group: wrapper,
          model,
          scaffold,
          hpBar,
          type: b.type,
          eraVisual: b.eraVisual,
          level: b.level,
          archVersion: archVer,
          wallMask,
          factionId: b.factionId,
          builtAt: b.builtAt,
        };
        this.buildingVisuals.set(b.id, vis);
      }

      const fogVal = getFogAt(state, b.x, b.z);
      vis.group.visible = b.factionId === 'player' || fogVal > 0;
      if (!vis.group.visible) continue;

      // Diegetic rising construction site & scaffolding!
      if (b.constructionProgress < 100) {
        vis.scaffold.visible = true;
        const progressNorm = Math.max(0.08, b.constructionProgress / 100);
        vis.model.scale.set(1, 0.22 + 0.78 * progressNorm, 1);
      } else {
        vis.scaffold.visible = b.upgrading;
        const age = state.time - b.builtAt;
        if (age < 0.3 && age >= 0 && b.factionId !== 'player') {
          const t = age / 0.3;
          vis.model.scale.set(1, 0.5 + 0.5 * t, 1);
        } else {
          vis.model.scale.set(1, 1, 1);
        }
      }

      // Animated landmarks
      if (b.type === 'nexus') {
        const core = vis.model.getObjectByName('nexus_core');
        if (core) {
          core.rotation.y = elapsedSec * 1.4;
          core.position.y = 1.05 + Math.sin(elapsedSec * 2.5) * 0.08;
        }
      } else if (b.type === 'shrine') {
        const crys = vis.model.getObjectByName('shrine_crystal');
        if (crys) {
          crys.rotation.y = elapsedSec * 1.8;
          crys.position.y = 0.88 + Math.sin(elapsedSec * 3.0) * 0.07;
        }
      } else if (b.type === 'academy') {
        const astro = vis.model.getObjectByName('academy_astrolabe');
        if (astro) {
          astro.rotation.y = elapsedSec * (b.workerIds.length > 0 ? 1.7 : 0.3);
        }
      } else if (b.type === 'town_hall' && b.factionId === 'player') {
        const crown = vis.model.getObjectByName('capital_crown');
        if (crown) {
          crown.rotation.y = elapsedSec * 1.4;
        }
      }

      const showBar =
        b.constructionProgress < 100 ||
        b.upgrading ||
        b.hp < b.maxHp ||
        this.selectedBuildingId === b.id;
      const barRatio =
        b.constructionProgress < 100
          ? b.constructionProgress / 100
          : b.upgrading
            ? b.upgradeProgress / 100
            : b.hp / b.maxHp;
      this.updateHealthBar(
        vis.hpBar,
        barRatio,
        showBar,
        b.constructionProgress < 100 || b.upgrading ? 0xd9a54a : undefined
      );
    }

    for (const [id, vis] of this.buildingVisuals) {
      if (!activeBldIds.has(id)) {
        this.entitiesGroup.remove(vis.group);
        this.buildingVisuals.delete(id);
      }
    }

    // 2. Units sync
    const activeUnitIds = new Set<string>();
    for (const u of state.units) {
      activeUnitIds.add(u.id);
      let vis = this.unitVisuals.get(u.id);
      if (!vis) {
        const faction = state.factions.find((f) => f.id === u.factionId);
        const wrapper = new THREE.Group();
        const model = createUnitMesh(u.type, faction?.color ?? '#2B5B9E');
        const ring = createSelectionRingMesh(faction?.isPlayer ? '#E5B869' : '#F87171', 0.44);
        ring.position.y = 0.04;
        ring.visible = false;
        const hpBar = createHealthBarGroup();
        hpBar.position.y = u.type === 'mech' || u.type === 'knight' ? 1.28 : 1.05;

        wrapper.add(model, ring, hpBar);
        this.entitiesGroup.add(wrapper);

        vis = {
          group: wrapper,
          model,
          ring,
          hpBar,
          type: u.type,
          factionId: u.factionId,
        };
        this.unitVisuals.set(u.id, vis);
      }

      const fogVal = getFogAt(state, u.x, u.z);
      vis.group.visible = u.factionId === 'player' || fogVal === 2;
      if (!vis.group.visible) continue;

      const tile = getTile(state, Math.round(u.x), Math.round(u.z));
      const baseY = tileTopY(tile);
      vis.group.position.set(u.x, baseY, u.z);

      const bounce =
        u.type === 'drone'
          ? Math.sin(elapsedSec * 4.5 + u.walkPhase) * 0.08
          : u.state !== 'idle'
            ? Math.abs(Math.sin(u.walkPhase)) * 0.12
            : 0;
      vis.model.position.y = bounce;
      vis.model.rotation.y = u.facing;

      // Update villager profession hat tint & carried resource crate
      if (u.type === 'villager') {
        const hat = vis.model.getObjectByName('profession_hat') as THREE.Mesh | undefined;
        if (hat) {
          const profAccent = PROFESSION_SPECS[u.profession].accent;
          (hat.material as THREE.MeshStandardMaterial).color.set(profAccent);
        }
        const crate = vis.model.getObjectByName('carry_crate') as THREE.Mesh | undefined;
        if (crate) {
          crate.visible = Boolean(u.carryResource && u.carryAmount > 0);
          if (crate.visible && u.carryResource) {
            (crate.material as THREE.MeshStandardMaterial).color.setHex(
              CARRY_COLORS[u.carryResource]
            );
          }
        }
      }

      const isSelected = this.selectedUnitIds.has(u.id);
      vis.ring.visible = isSelected;
      this.updateHealthBar(vis.hpBar, u.hp / u.maxHp, u.hp < u.maxHp || isSelected);
    }

    for (const [id, vis] of this.unitVisuals) {
      if (!activeUnitIds.has(id)) {
        this.entitiesGroup.remove(vis.group);
        this.unitVisuals.delete(id);
      }
    }

    // 3. Projectiles
    const activeProjIds = new Set<string>();
    for (const p of state.projectiles) {
      activeProjIds.add(p.id);
      let mesh = this.projectileVisuals.get(p.id);
      if (!mesh) {
        const geo =
          p.style === 'boulder'
            ? new THREE.BoxGeometry(0.22, 0.22, 0.22)
            : p.style === 'arcane'
              ? new THREE.BoxGeometry(0.16, 0.16, 0.16)
              : p.style === 'laser'
                ? new THREE.BoxGeometry(0.08, 0.08, 0.42)
                : new THREE.BoxGeometry(0.07, 0.07, 0.28);
        const mat = new THREE.MeshBasicMaterial({ color: p.color });
        mesh = new THREE.Mesh(geo, mat);
        this.fxGroup.add(mesh);
        this.projectileVisuals.set(p.id, mesh);
      }
      const t = Math.min(1, p.progress);
      const arc =
        p.style === 'laser' || p.style === 'arcane'
          ? Math.sin(t * Math.PI) * 0.25
          : Math.sin(t * Math.PI) * (p.style === 'boulder' ? 1.8 : 0.75);
      const px = THREE.MathUtils.lerp(p.fromX, p.toX, t);
      const py = THREE.MathUtils.lerp(p.fromY, p.toY, t) + arc;
      const pz = THREE.MathUtils.lerp(p.fromZ, p.toZ, t);
      mesh.position.set(px, py, pz);
      mesh.lookAt(p.toX, p.toY, p.toZ);
      mesh.visible = getFogAt(state, px, pz) === 2 || p.factionId === 'player';
    }
    for (const [id, mesh] of this.projectileVisuals) {
      if (!activeProjIds.has(id)) {
        this.fxGroup.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        this.projectileVisuals.delete(id);
      }
    }

    // 4. Spells
    const activeSpellIds = new Set<string>();
    for (const sp of state.spellEffects) {
      activeSpellIds.add(sp.id);
      let vis = this.spellVisuals.get(sp.id);
      if (!vis) {
        const g = new THREE.Group();
        const tile = getTile(state, Math.round(sp.x), Math.round(sp.z));
        const baseY = tileTopY(tile) + 0.08;

        const ringGeo = new THREE.RingGeometry(sp.radius * 0.88, sp.radius, 36);
        ringGeo.rotateX(-Math.PI / 2);
        const spec = SPELL_SPECS[sp.type];
        const ringMat = new THREE.MeshBasicMaterial({
          color: spec.accent,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        g.add(new THREE.Mesh(ringGeo, ringMat));

        if (sp.type === 'lightning_storm') {
          const boltGeo = new THREE.BoxGeometry(0.32, 11, 0.32);
          const boltMat = new THREE.MeshBasicMaterial({
            color: '#F5D0FE',
            transparent: true,
            opacity: 0.95,
          });
          const bolt = new THREE.Mesh(boltGeo, boltMat);
          bolt.position.y = 5.5;
          bolt.name = 'spell_pillar';
          g.add(bolt);
        } else if (sp.type === 'healing_rain') {
          const auraGeo = new THREE.CylinderGeometry(sp.radius * 0.7, sp.radius * 0.85, 3.2, 20, 1, true);
          const auraMat = new THREE.MeshBasicMaterial({
            color: '#34D399',
            transparent: true,
            opacity: 0.25,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const aura = new THREE.Mesh(auraGeo, auraMat);
          aura.position.y = 1.6;
          aura.name = 'spell_pillar';
          g.add(aura);
        } else {
          const eyeGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
          const eyeMat = new THREE.MeshBasicMaterial({ color: '#38BDF8' });
          const eye = new THREE.Mesh(eyeGeo, eyeMat);
          eye.position.y = 2.8;
          eye.rotation.set(Math.PI / 4, Math.PI / 4, 0);
          eye.name = 'spell_pillar';
          g.add(eye);
        }

        g.position.set(sp.x, baseY, sp.z);
        this.fxGroup.add(g);
        vis = { group: g, type: sp.type, createdAt: sp.createdAt, duration: sp.duration };
        this.spellVisuals.set(sp.id, vis);
      }

      const age = Math.max(0, state.time - sp.createdAt);
      const norm = Math.min(1, age / sp.duration);
      vis.group.rotation.y = elapsedSec * 0.8;
      const pillar = vis.group.getObjectByName('spell_pillar') as THREE.Mesh | undefined;
      if (pillar) {
        if (sp.type === 'lightning_storm') {
          const fade = Math.max(0, 1 - norm * 2.4);
          pillar.scale.set(1 + norm * 0.5, 1, 1 + norm * 0.5);
          (pillar.material as THREE.MeshBasicMaterial).opacity = fade;
        } else if (sp.type === 'healing_rain') {
          pillar.position.y = 1.4 + norm * 1.4;
          (pillar.material as THREE.MeshBasicMaterial).opacity = 0.28 * (1 - norm);
        } else {
          pillar.position.y = 2.7 + Math.sin(elapsedSec * 3.5) * 0.2;
          pillar.rotation.y = elapsedSec * 2.2;
        }
      }
    }
    for (const [id, vis] of this.spellVisuals) {
      if (!activeSpellIds.has(id)) {
        this.fxGroup.remove(vis.group);
        this.spellVisuals.delete(id);
      }
    }

    // 5. Particles
    const activePtIds = new Set<string>();
    for (const pt of state.particles) {
      activePtIds.add(pt.id);
      let vis = this.particleVisuals.get(pt.id);
      if (!vis) {
        const g = new THREE.Group();
        const vels: THREE.Vector3[] = [];
        const count = pt.kind === 'era' || pt.kind === 'magic' ? 12 : 6;
        const size = pt.kind === 'era' || pt.kind === 'magic' ? 0.16 : 0.11;
        const geo = new THREE.BoxGeometry(size, size, size);
        const mat = new THREE.MeshStandardMaterial({ color: pt.color, roughness: 0.45 });
        for (let k = 0; k < count; k++) {
          const cube = new THREE.Mesh(geo, mat);
          const angle = (k / count) * Math.PI * 2 + Math.random() * 0.4;
          const spd = 0.8 + Math.random() * 1.5;
          vels.push(
            new THREE.Vector3(Math.cos(angle) * spd, 1.5 + Math.random() * 1.7, Math.sin(angle) * spd)
          );
          g.add(cube);
        }
        g.position.set(pt.x, pt.y, pt.z);
        this.fxGroup.add(g);
        vis = { group: g, vels };
        this.particleVisuals.set(pt.id, vis);
      }
      const age = Math.max(0, state.time - pt.createdAt);
      const norm = Math.min(1, age / pt.duration);
      vis.group.children.forEach((child, idx) => {
        const v = vis!.vels[idx];
        child.position.set(v.x * age, Math.max(0, v.y * age - 2.6 * age * age), v.z * age);
        child.scale.setScalar(Math.max(0.01, 1 - norm));
        child.rotation.x = age * 5;
        child.rotation.y = age * 4;
      });
    }
    for (const [id, vis] of this.particleVisuals) {
      if (!activePtIds.has(id)) {
        this.fxGroup.remove(vis.group);
        this.particleVisuals.delete(id);
      }
    }
  }

  private updateHealthBar(
    hpBar: THREE.Group,
    ratio: number,
    visible: boolean,
    overrideHex?: number
  ) {
    hpBar.visible = visible;
    if (!visible) return;
    hpBar.quaternion.copy(this.camera.quaternion);
    const clamped = Math.max(0.02, Math.min(1, ratio));
    const fg = hpBar.getObjectByName('hp_fg') as THREE.Mesh | undefined;
    if (fg) {
      fg.scale.x = clamped;
      fg.position.x = -(1 - clamped) * 0.33;
      const mat = fg.material as THREE.MeshBasicMaterial;
      if (overrideHex !== undefined) {
        mat.color.setHex(overrideHex);
      } else if (clamped > 0.55) {
        mat.color.setHex(0x22c55e);
      } else if (clamped > 0.25) {
        mat.color.setHex(0xf59e0b);
      } else {
        mat.color.setHex(0xef4444);
      }
    }
  }

  private updateBuildAndSpellPreview() {
    if (this.spellMode && this.hoveredTile) {
      const tile = getTile(this.stateRef, this.hoveredTile.x, this.hoveredTile.z);
      this.spellReticle.visible = true;
      this.spellReticle.position.set(
        this.hoveredTile.x,
        getFogAt(this.stateRef, this.hoveredTile.x, this.hoveredTile.z) === 0 ? 2.1 : tileTopY(tile) + 0.08,
        this.hoveredTile.z
      );
    } else {
      this.spellReticle.visible = false;
    }

    if (!this.buildGhost || !this.buildGhostType || !this.hoveredTile) {
      if (this.buildGhost) this.buildGhost.visible = false;
      return;
    }
    const { x, z } = this.hoveredTile;
    const tile = getTile(this.stateRef, x, z);
    if (!tile) {
      this.buildGhost.visible = false;
      return;
    }
    const check = canPlaceBuilding(this.stateRef, 'player', this.buildGhostType, x, z);
    this.buildGhost.visible = true;
    this.buildGhost.position.set(x, tileTopY(tile) + 0.02, z);
    const tint = check.ok ? 0x22c55e : 0xef4444;
    this.buildGhost.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        mat.color.setHex(tint);
      }
    });
  }

  private updateCameraTransform() {
    const dist = 56;
    const pitch = 0.615;
    const horiz = Math.cos(pitch) * dist;
    const vert = Math.sin(pitch) * dist;

    this.camera.position.set(
      this.camTarget.x + Math.cos(this.camYaw) * horiz,
      this.camTarget.y + vert,
      this.camTarget.z + Math.sin(this.camYaw) * horiz
    );
    this.camera.lookAt(this.camTarget);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);
    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
  }

  private raycastTile(clientX: number, clientY: number): { x: number; z: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_pointer, this.camera);
    if (_raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
      const gx = Math.round(_hitPoint.x);
      const gz = Math.round(_hitPoint.z);
      if (gx >= 0 && gz >= 0 && gx < this.stateRef.width && gz < this.stateRef.height) {
        return { x: gx, z: gz };
      }
    }
    return null;
  }

  private findClosestUnitAt(x: number, z: number, radius = 0.9): Unit | null {
    let best: Unit | null = null;
    let bestD = radius;
    for (const u of this.stateRef.units) {
      if (u.factionId !== 'player' && getFogAt(this.stateRef, u.x, u.z) !== 2) continue;
      const d = Math.hypot(u.x - x, u.z - z);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  private findBuildingAt(x: number, z: number): Building | null {
    const t = getTile(this.stateRef, x, z);
    if (!t || !t.buildingId) return null;
    const b = this.stateRef.buildings.find((xB) => xB.id === t.buildingId) ?? null;
    if (!b) return null;
    if (b.factionId !== 'player' && getFogAt(this.stateRef, b.x, b.z) === 0) return null;
    return b;
  }

  private triggerOrderPulse(x: number, z: number, isAttack: boolean) {
    const t = getTile(this.stateRef, Math.round(x), Math.round(z));
    const y = getFogAt(this.stateRef, x, z) === 0 ? 2.15 : tileTopY(t) + 0.08;
    this.orderPulseMesh.position.set(x, y, z);
    (this.orderPulseMesh.material as THREE.MeshBasicMaterial).color.setHex(
      isAttack ? 0xef4444 : 0xe5b869
    );
    this.orderPulseMesh.visible = true;
    this.orderPulseTimer = 0.55;
  }

  private handlePrimaryClick(clientX: number, clientY: number) {
    const hit = this.raycastTile(clientX, clientY);
    if (!hit) return;

    if (this.spellMode) {
      this.callbacks.onCastSpellTile(hit.x, hit.z);
      return;
    }

    if (this.buildMode) {
      this.callbacks.onBuildTile(hit.x, hit.z);
      return;
    }

    const clickedUnit = this.findClosestUnitAt(hit.x, hit.z, 0.92);
    const clickedBld = this.findBuildingAt(hit.x, hit.z);

    if (this.touchOrderMode && this.selectedUnitIds.size > 0) {
      if (clickedUnit && clickedUnit.factionId !== 'player') {
        this.triggerOrderPulse(clickedUnit.x, clickedUnit.z, true);
        this.callbacks.onOrderTile(hit.x, hit.z, clickedUnit.id, null);
        return;
      }
      if (clickedBld) {
        this.triggerOrderPulse(clickedBld.x, clickedBld.z, clickedBld.factionId !== 'player');
        this.callbacks.onOrderTile(hit.x, hit.z, null, clickedBld.id);
        return;
      }
      this.triggerOrderPulse(hit.x, hit.z, false);
      this.callbacks.onOrderTile(hit.x, hit.z, null, null);
      return;
    }

    if (clickedUnit && clickedUnit.factionId === 'player') {
      this.callbacks.onSelectBuilding(null);
      this.callbacks.onSelectUnits([clickedUnit.id]);
      return;
    }

    if (clickedBld) {
      if (clickedBld.factionId !== 'player' && this.selectedUnitIds.size > 0) {
        this.triggerOrderPulse(clickedBld.x, clickedBld.z, true);
        this.callbacks.onOrderTile(hit.x, hit.z, null, clickedBld.id);
        return;
      }
      this.callbacks.onSelectUnits([]);
      this.callbacks.onSelectBuilding(clickedBld.id);
      return;
    }

    if (clickedUnit && clickedUnit.factionId !== 'player' && this.selectedUnitIds.size > 0) {
      this.triggerOrderPulse(clickedUnit.x, clickedUnit.z, true);
      this.callbacks.onOrderTile(hit.x, hit.z, clickedUnit.id, null);
      return;
    }

    this.callbacks.onSelectUnits([]);
    this.callbacks.onSelectBuilding(null);
  }

  private handleSecondaryClick(clientX: number, clientY: number) {
    if (this.buildMode) {
      this.setBuildMode(null);
      return;
    }
    if (this.spellMode) {
      this.setSpellMode(null);
      return;
    }
    if (this.selectedUnitIds.size === 0) return;
    const hit = this.raycastTile(clientX, clientY);
    if (!hit) return;

    const clickedUnit = this.findClosestUnitAt(hit.x, hit.z, 0.95);
    if (clickedUnit && clickedUnit.factionId !== 'player') {
      this.triggerOrderPulse(clickedUnit.x, clickedUnit.z, true);
      this.callbacks.onOrderTile(hit.x, hit.z, clickedUnit.id, null);
      return;
    }

    const clickedBld = this.findBuildingAt(hit.x, hit.z);
    if (clickedBld) {
      this.triggerOrderPulse(clickedBld.x, clickedBld.z, clickedBld.factionId !== 'player');
      this.callbacks.onOrderTile(hit.x, hit.z, null, clickedBld.id);
      return;
    }

    this.triggerOrderPulse(hit.x, hit.z, false);
    this.callbacks.onOrderTile(hit.x, hit.z, null, null);
  }

  private registerPanDistance(dist: number) {
    if (this.panNotified) return;
    this.totalPanDistance += dist;
    if (this.totalPanDistance >= 2.6) {
      this.panNotified = true;
      this.callbacks.onCameraPanned();
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    if (e.button === 2) {
      this.handleSecondaryClick(e.clientX, e.clientY);
      return;
    }
    if (e.button !== 0) return;

    // Continuous Wall Painting Mode: left-press and drag draws connected walls!
    if (this.buildMode === 'wall') {
      this.isPaintingWalls = true;
      this.lastWallTileKey = '';
      const hit = this.raycastTile(e.clientX, e.clientY);
      if (hit) {
        this.lastWallTileKey = `${hit.x}_${hit.z}`;
        this.callbacks.onBuildTile(hit.x, hit.z);
      }
      return;
    }

    this.isDragging = true;
    this.dragMoved = false;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastPointerPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.isPaintingWalls && this.buildMode === 'wall') {
      const hit = this.raycastTile(e.clientX, e.clientY);
      if (hit) {
        this.hoveredTile = hit;
        const key = `${hit.x}_${hit.z}`;
        if (key !== this.lastWallTileKey) {
          this.lastWallTileKey = key;
          this.callbacks.onBuildTile(hit.x, hit.z);
        }
      }
      return;
    }

    if (this.isDragging) {
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 7) {
        this.dragMoved = true;
      }
      if (this.dragMoved) {
        const panScale = (this.frustumSize / (this.container.clientHeight || 800)) * 1.15;
        const rightX = Math.sin(this.camYaw);
        const rightZ = -Math.cos(this.camYaw);
        const fwdX = -Math.cos(this.camYaw);
        const fwdZ = -Math.sin(this.camYaw);

        const moveX = (-rightX * dx + fwdX * dy * 1.35) * panScale;
        const moveZ = (-rightZ * dx + fwdZ * dy * 1.35) * panScale;

        this.camTargetGoal.x = THREE.MathUtils.clamp(
          this.camTargetGoal.x + moveX,
          2,
          this.stateRef.width - 3
        );
        this.camTargetGoal.z = THREE.MathUtils.clamp(
          this.camTargetGoal.z + moveZ,
          2,
          this.stateRef.height - 3
        );
        this.registerPanDistance(Math.hypot(moveX, moveZ));
      }
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      return;
    }

    const hit = this.raycastTile(e.clientX, e.clientY);
    if (hit?.x !== this.hoveredTile?.x || hit?.z !== this.hoveredTile?.z) {
      this.hoveredTile = hit;
      if (hit) {
        const tile = getTile(this.stateRef, hit.x, hit.z);
        const fogVal = getFogAt(this.stateRef, hit.x, hit.z);
        const y = fogVal === 0 ? 2.1 : tileTopY(tile) + 0.04;
        this.hoverOutline.position.set(hit.x, y, hit.z);
        this.hoverOutline.visible = fogVal === 0 || tile?.biome !== 'water';
      } else {
        this.hoverOutline.visible = false;
      }
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.button !== 0) return;
    if (this.isPaintingWalls) {
      this.isPaintingWalls = false;
      this.lastWallTileKey = '';
      return;
    }
    const wasClick = this.isDragging && !this.dragMoved;
    this.isDragging = false;
    if (wasClick) {
      this.handlePrimaryClick(e.clientX, e.clientY);
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.zoomCamera(e.deltaY > 0 ? 2.4 : -2.4);
  };

  private onTouchMove = (e: TouchEvent) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (this.activeTouchDist > 0) {
        this.zoomCamera((this.activeTouchDist - d) * 0.055);
      }
      this.activeTouchDist = d;
    }
  };

  private onTouchEnd = () => {
    this.activeTouchDist = 0;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keysPressed.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.updateCameraTransform();
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    dom.addEventListener('touchmove', this.onTouchMove, { passive: false });
    dom.addEventListener('touchend', this.onTouchEnd);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const dt = Math.min(0.1, (now - this.lastTime) / 1000);
      this.lastTime = now;
      const elapsedSec = now / 1000;

      // Verified screen-aligned WASD/Arrows pan math
      const panSpeed = this.frustumSize * 0.85 * dt;
      const rightX = Math.sin(this.camYaw);
      const rightZ = -Math.cos(this.camYaw);
      const fwdX = -Math.cos(this.camYaw);
      const fwdZ = -Math.sin(this.camYaw);

      let moveX = 0;
      let moveZ = 0;
      if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) {
        moveX += fwdX;
        moveZ += fwdZ;
      }
      if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) {
        moveX -= fwdX;
        moveZ -= fwdZ;
      }
      if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) {
        moveX += rightX;
        moveZ += rightZ;
      }
      if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) {
        moveX -= rightX;
        moveZ -= rightZ;
      }
      if (moveX !== 0 || moveZ !== 0) {
        const len = Math.hypot(moveX, moveZ);
        const stepX = (moveX / len) * panSpeed;
        const stepZ = (moveZ / len) * panSpeed;
        this.camTargetGoal.x = THREE.MathUtils.clamp(
          this.camTargetGoal.x + stepX,
          2,
          this.stateRef.width - 3
        );
        this.camTargetGoal.z = THREE.MathUtils.clamp(
          this.camTargetGoal.z + stepZ,
          2,
          this.stateRef.height - 3
        );
        this.registerPanDistance(Math.hypot(stepX, stepZ));
      }

      this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, this.camTargetGoal.x, 9, dt);
      this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, this.camTargetGoal.z, 9, dt);
      this.camYaw = THREE.MathUtils.damp(this.camYaw, this.camYawGoal, 8, dt);
      this.frustumSize = THREE.MathUtils.damp(this.frustumSize, this.frustumGoal, 9, dt);
      this.updateCameraTransform();

      this.onTickSimulation(dt);
      this.updateFogInstances(false);
      this.syncEntitiesWithState(elapsedSec);
      this.updateBuildAndSpellPreview();

      if (this.orderPulseTimer > 0) {
        this.orderPulseTimer = Math.max(0, this.orderPulseTimer - dt);
        const s = 0.6 + (1 - this.orderPulseTimer / 0.55) * 1.15;
        this.orderPulseMesh.scale.setScalar(s);
        (this.orderPulseMesh.material as THREE.MeshBasicMaterial).opacity =
          (this.orderPulseTimer / 0.55) * 0.9;
        if (this.orderPulseTimer <= 0) this.orderPulseMesh.visible = false;
      }

      this.oceanMesh.position.y = 0.07 + Math.sin(elapsedSec * 1.3) * 0.025;
      this.oceanTex.offset.set(elapsedSec * 0.012, elapsedSec * 0.008);

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('touchmove', this.onTouchMove);
    dom.removeEventListener('touchend', this.onTouchEnd);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);

    this.renderer.dispose();
  }
}
