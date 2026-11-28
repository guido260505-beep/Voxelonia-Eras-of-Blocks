import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { AppStore } from '../app/store';
import type { Loop } from '../app/loop';
import { NodeViews } from './nodes';
import { createTerrainMesh } from './terrain';

/**
 * Starts drawing the game.
 * TEMPORARY STUB (Task 0): lab lighting, terrain, nodes, orbit camera.
 * Task 3 replaces it with scene.ts, units, buildings, RTS camera and input.
 */
export function startRender(canvas: HTMLCanvasElement, store: AppStore, _loop: Loop): void {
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

  // Same lights as the lab: pale sky, low warm sun from behind, cool fill.
  scene.add(new THREE.HemisphereLight('#dfe6ec', '#5b5a3a', 1.1));
  const sun = new THREE.DirectionalLight('#ffe3b8', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#b8c8e0', 0.55);
  scene.add(fill);

  const world = store.world;
  scene.add(createTerrainMesh(world));
  const nodes = new NodeViews(world, scene);

  const focus = new THREE.Vector3(world.spawn.x + 0.5, world.heightAt(world.spawn.x, world.spawn.z), world.spawn.z + 0.5);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400);
  camera.position.copy(focus).add(new THREE.Vector3(14, 16, 22));
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(focus);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.42;

  // The sun follows the camera target so shadows stay sharp around the view.
  const sunOffset = new THREE.Vector3(-14, 11, -16);
  const fillOffset = new THREE.Vector3(10, 6, 14);

  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();

  renderer.setAnimationLoop(() => {
    nodes.sync(store.getState());
    controls.update();
    sun.position.copy(controls.target).add(sunOffset);
    sun.target.position.copy(controls.target);
    fill.position.copy(controls.target).add(fillOffset);
    renderer.render(scene, camera);
  });
}
