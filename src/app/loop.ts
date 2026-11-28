import { step } from '../sim/step';
import { TICK_HZ } from '../sim/types';
import type { AppStore } from './store';

/**
 * Fixed-step game loop: real time accumulates, and the sim advances in whole ticks.
 * `alpha` (0..1) says how far we are between the last tick and the next one,
 * so the renderer can draw smooth motion between two sim positions.
 */
export interface Loop {
  alpha: number;
  start(): void;
  stop(): void;
  /** Called right BEFORE each tick (e.g. to remember previous positions). */
  onBeforeTick(fn: () => void): void;
}

const MAX_TICKS_PER_FRAME = 10;

export function createLoop(store: AppStore): Loop {
  let acc = 0;
  let last = 0;
  let raf = 0;
  const before: Array<() => void> = [];

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    const state = store.getState();
    acc += dt * TICK_HZ * state.speed;
    let ticks = 0;
    while (acc >= 1 && ticks < MAX_TICKS_PER_FRAME) {
      for (const fn of before) fn();
      step(store.getState(), store.world);
      acc -= 1;
      ticks++;
    }
    // Paused: a setSpeed command still needs one tick to apply (other orders wait for the unpause).
    if (state.speed === 0 && state.queue.some((q) => q.cmd.type === 'setSpeed')) {
      for (const fn of before) fn();
      step(state, store.world);
      ticks++;
    }
    if (ticks >= MAX_TICKS_PER_FRAME) acc = 0;
    loop.alpha = Math.min(1, acc);
    if (ticks > 0) store.notify();
    raf = requestAnimationFrame(frame);
  };

  const loop: Loop = {
    alpha: 0,
    start() {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
    },
    onBeforeTick(fn) {
      before.push(fn);
    },
  };
  return loop;
}
