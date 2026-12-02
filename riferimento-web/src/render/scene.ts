import * as THREE from 'three';

/** Everything that exists once per game view: renderer, scene, camera, lights. */
export interface SceneKit {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Moves the sun and fill lights so they stay centered on the camera target. */
  followTarget(target: THREE.Vector3): void;
}

// The sun and fill sit at a fixed offset from the camera target, so shadows stay sharp around the view.
export const SUN_OFFSET = new THREE.Vector3(-14, 11, -16);
export const FILL_OFFSET = new THREE.Vector3(10, 6, 14);

/*
 * Light levels. The sun stays low and behind the default camera (the backlight of the style
 * frame), so the faces turned to the player are lit only by sky, bounce and fill. Measured in
 * the lab model viewer (/lab.html?view=models, light "game"): with the old sky 1.1, olive bounce
 * #5b5a3a and fill 0.55, those faces came out at ~28% of their color (a hut's straw read as dark
 * olive-brown). The stronger, warmer bounce and fill lift them to ~45% while the sunlit tops
 * still carry the light direction and the long shadows.
 */
export const SKY_COLOR = '#dfe6ec';
export const BOUNCE_COLOR = '#74664e';
export const HEMI_INTENSITY = 1.6;
export const FILL_INTENSITY = 1.0;

/**
 * The game's lights (pale sky, low warm sun from behind, cool fill), not yet added to a scene.
 * Shared with the lab's model viewer so it can show models exactly as lit in game.
 */
export function createGameLights() {
  const hemi = new THREE.HemisphereLight(SKY_COLOR, BOUNCE_COLOR, HEMI_INTENSITY);
  const sun = new THREE.DirectionalLight('#ffe3b8', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  const fill = new THREE.DirectionalLight('#b8c8e0', FILL_INTENSITY);
  return { hemi, sun, fill };
}

/** Creates the renderer and lights with the same settings as the lab. */
export function createScene(canvas: HTMLCanvasElement): SceneKit {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const haze = new THREE.Color('#d9cfb8');
  scene.background = haze;
  scene.fog = new THREE.Fog(haze, 40, 110);

  const { hemi, sun, fill } = createGameLights();
  scene.add(hemi, sun, sun.target, fill);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400);

  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();

  return {
    renderer,
    scene,
    camera,
    followTarget(target) {
      sun.position.copy(target).add(SUN_OFFSET);
      sun.target.position.copy(target);
      fill.position.copy(target).add(FILL_OFFSET);
    },
  };
}
