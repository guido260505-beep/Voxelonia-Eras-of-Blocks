import { createRoot } from 'react-dom/client';
import { createLoop } from './app/loop';
import { createStore } from './app/store';
import './index.css';
import { startRender } from './render';
import { Hud } from './ui/Hud';

/*
 * Game entry: world + state (store), fixed-step loop, 3D view, React HUD on top.
 */
const SEED = 20261128;

const store = createStore(SEED);
const loop = createLoop(store);
startRender(document.getElementById('scene') as HTMLCanvasElement, store, loop);
createRoot(document.getElementById('root')!).render(<Hud store={store} />);
loop.start();

// Console access for debugging and playtests.
Object.assign(window, { voxelonia: { store, loop } });
