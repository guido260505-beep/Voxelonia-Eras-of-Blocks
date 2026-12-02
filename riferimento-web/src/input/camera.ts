import * as THREE from 'three';
import type { WorldMap } from '../world/types';

const MIN_DIST = 6;
const MAX_DIST = 60;
const MIN_PITCH = THREE.MathUtils.degToRad(35);
const MAX_PITCH = THREE.MathUtils.degToRad(65);
const EDGE_PX = 10;
const KEY_ROTATE_SPEED = 1.6; // rad/s
const DRAG_ROTATE_SPEED = 0.005; // rad/px
const KEY_ZOOM_SPEED = 1.8; // zoom factor per second while +/- is held
/** A right-button press that moves farther than this is a map drag, not an order. */
const RIGHT_DRAG_PX = 6;
/** Half the vertical field of view (32°) as tan: turns screen pixels into ground distance. */
const TAN_HALF_FOV = Math.tan(THREE.MathUtils.degToRad(16));

/** True when the key event comes from a text field (so game hotkeys must not react). */
export function isTyping(e: Event): boolean {
  const el = e.target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
}

/**
 * RTS camera: a target point on the ground plus yaw, pitch and distance.
 * - Pan: right-drag (grab the map), WASD / arrows, screen edges.
 * - Rotate and tilt: middle-drag or Alt + left-drag; Q/E rotate.
 * - Zoom: wheel or +/-.  H: back to the village.
 */
export class RtsCamera {
  readonly target = new THREE.Vector3();
  yaw = 0.55;
  pitch = THREE.MathUtils.degToRad(50);
  /** Set to false to stop screen-edge panning (e.g. while drawing a selection box). */
  edgePan = true;
  private dist = 28;
  private wantedDist = 28;
  private readonly keys = new Set<string>();
  private mouse: { x: number; y: number } | null = null;
  /** Rotating with middle-drag or Alt + left-drag. */
  private dragging = false;
  /** Right button held: where it started and whether it has become a map drag. */
  private right: { x: number; y: number; panning: boolean } | null = null;
  /** Set when a right-button drag ends, so the right-click order is skipped once. */
  private rightDragged = false;
  private home = { x: 0, z: 0 };
  private readonly disposers: Array<() => void> = [];

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    canvas: HTMLCanvasElement,
    private readonly world: WorldMap,
  ) {
    const on = (t: Window | HTMLElement, type: string, fn: (e: never) => void, opts?: AddEventListenerOptions) => {
      t.addEventListener(type, fn as unknown as EventListener, opts);
      this.disposers.push(() => t.removeEventListener(type, fn as unknown as EventListener, opts));
    };

    on(window, 'keydown', (e: KeyboardEvent) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'h') this.focus(this.home.x, this.home.z, false);
      this.keys.add(key);
    });
    on(window, 'keyup', (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase()));
    on(window, 'blur', () => this.keys.clear());

    on(
      canvas,
      'wheel',
      (e: WheelEvent) => {
        e.preventDefault();
        this.wantedDist = THREE.MathUtils.clamp(this.wantedDist * Math.exp(e.deltaY * 0.0012), MIN_DIST, MAX_DIST);
      },
      { passive: false },
    );
    on(canvas, 'mousedown', (e: MouseEvent) => {
      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        e.preventDefault(); // no browser autoscroll
        this.dragging = true;
      } else if (e.button === 2) {
        this.right = { x: e.clientX, y: e.clientY, panning: false };
        this.rightDragged = false;
      }
    });
    on(window, 'mouseup', (e: MouseEvent) => {
      if (e.button === 1 || e.button === 0) this.dragging = false;
      if (e.button === 2 && this.right) {
        this.rightDragged = this.right.panning;
        this.right = null;
      }
    });
    on(window, 'mousemove', (e: MouseEvent) => {
      if (this.dragging) {
        this.yaw -= e.movementX * DRAG_ROTATE_SPEED;
        this.pitch = THREE.MathUtils.clamp(this.pitch + e.movementY * DRAG_ROTATE_SPEED, MIN_PITCH, MAX_PITCH);
        return;
      }
      if (!this.right) return;
      if (!this.right.panning && Math.hypot(e.clientX - this.right.x, e.clientY - this.right.y) > RIGHT_DRAG_PX) {
        this.right.panning = true;
      }
      if (this.right.panning) this.grabPan(e.movementX, e.movementY);
    });
    on(canvas, 'mousemove', (e: MouseEvent) => {
      this.mouse = { x: e.clientX, y: e.clientY };
    });
    on(canvas, 'mouseleave', () => {
      this.mouse = null;
    });
  }

  /** Looks at a world point. The first call also sets "home" (the H key). */
  focus(x: number, z: number, setHome = true): void {
    if (setHome) this.home = { x, z };
    this.target.set(x, this.world.heightAt(x, z), z);
    this.apply(1);
  }

  /**
   * True once after a right-button drag: the input code calls it on "contextmenu"
   * to skip the order, because the player was moving the map, not clicking.
   */
  consumeRightDrag(): boolean {
    const was = this.rightDragged;
    this.rightDragged = false;
    return was;
  }

  /** Moves the map with the mouse: the ground point under the cursor follows it. */
  private grabPan(dx: number, dy: number): void {
    // World units per screen pixel at the target distance (vertical fov 32°).
    const perPx = (2 * this.dist * TAN_HALF_FOV) / window.innerHeight;
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    // Screen-vertical motion covers more ground the flatter the camera looks.
    const along = (dy * perPx) / Math.sin(this.pitch);
    const across = dx * perPx;
    this.target.x += -rightX * across + fwdX * along;
    this.target.z += -rightZ * across + fwdZ * along;
  }

  /** Per-frame update: panning, zoom smoothing, camera placement. */
  update(dt: number): void {
    // Pan directions on the ground, relative to yaw (the camera looks toward -offset).
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    let mx = 0; // right
    let mz = 0; // forward
    const k = this.keys;
    if (k.has('w') || k.has('arrowup')) mz += 1;
    if (k.has('s') || k.has('arrowdown')) mz -= 1;
    if (k.has('d') || k.has('arrowright')) mx += 1;
    if (k.has('a') || k.has('arrowleft')) mx -= 1;
    if (this.edgePan && this.mouse && !this.dragging && !this.right?.panning) {
      if (this.mouse.x <= EDGE_PX) mx -= 1;
      if (this.mouse.x >= window.innerWidth - EDGE_PX) mx += 1;
      if (this.mouse.y <= EDGE_PX) mz += 1;
      if (this.mouse.y >= window.innerHeight - EDGE_PX) mz -= 1;
    }
    if (mx !== 0 || mz !== 0) {
      const len = Math.hypot(mx, mz);
      const speed = this.dist * 0.9; // farther away = faster
      this.target.x += ((rightX * mx + fwdX * mz) / len) * speed * dt;
      this.target.z += ((rightZ * mx + fwdZ * mz) / len) * speed * dt;
    }

    if (k.has('q')) this.yaw += KEY_ROTATE_SPEED * dt;
    if (k.has('e')) this.yaw -= KEY_ROTATE_SPEED * dt;
    if (k.has('+') || k.has('=')) this.wantedDist = Math.max(MIN_DIST, this.wantedDist / Math.exp(KEY_ZOOM_SPEED * dt));
    if (k.has('-')) this.wantedDist = Math.min(MAX_DIST, this.wantedDist * Math.exp(KEY_ZOOM_SPEED * dt));

    this.dist += (this.wantedDist - this.dist) * (1 - Math.exp(-10 * dt));
    this.apply(dt);
  }

  private apply(dt: number): void {
    const size = this.world.size;
    this.target.x = THREE.MathUtils.clamp(this.target.x, 0, size);
    this.target.z = THREE.MathUtils.clamp(this.target.z, 0, size);
    // Follow the terrain height smoothly so the view does not jump on steps.
    const groundY = this.world.heightAt(this.target.x, this.target.z);
    this.target.y += (groundY - this.target.y) * Math.min(1, 1 - Math.exp(-8 * dt));

    const cp = Math.cos(this.pitch);
    this.camera.position.set(
      this.target.x + this.dist * cp * Math.sin(this.yaw),
      this.target.y + this.dist * Math.sin(this.pitch),
      this.target.z + this.dist * cp * Math.cos(this.yaw),
    );
    this.camera.lookAt(this.target);
  }

  dispose(): void {
    for (const d of this.disposers) d();
  }
}
