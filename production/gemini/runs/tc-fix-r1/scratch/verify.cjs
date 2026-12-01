const fs=require('fs'), assert=require('assert/strict');
const p='design/gdd/time-controls.md'; let s=fs.readFileSync(p,'utf8');
s=s.replace(/\|\r?\n\r?\n(?=\| \d)/g,'|\n');
s=s.replace('The game is **running** only when no pause reason is active.', 'An existing game is **running** only when no pause reason is active; No game never ticks or accumulates elapsed time.');
s=s.replace('A tick is atomic: a request to pause or to change speed is handled in step 1 of the next frame, the ticks of the frame already in progress (at most `MAX_TICKS_PER_FRAME`) complete, and no scheduled tick runs in later frames until resumed (development steps excepted).', 'A tick is atomic: a request to pause or to change speed is handled in step 1 of the next frame. A pause takes effect at the next frame boundary: the ticks of the frame already in progress (at most `MAX_TICKS_PER_FRAME`) complete, and no scheduled tick runs in later frames until resumed (development steps excepted).');
s=s.replace('is dropped; There is', 'is dropped. There is');
s=s.replace('**Ticks of the frame:**', '**Scheduled ticks of a running frame (paused development steps follow Rule 9):**');
s=s.replace('A load creates the Paused state with `player` and resets the accumulator;', 'A successful load creates the Paused state with `player` and resets the accumulator; a refused load follows the retained-game policy in States and Transitions;');
s=s.replace('A load pauses the game and resets the accumulator.', 'A successful load pauses the game and resets the accumulator; a refused load retains the accumulator and adds `player` if a previous game exists.');
fs.writeFileSync(p,s);
function frame(acc,dt,speed){let total=acc+Math.max(0,dt)*10*speed;return [Math.min(Math.floor(total/1e6),8),total%1e6];}
for(const speed of [1,2,3]){let acc=0,ticks=0;for(let i=0;i<60;i++){let [n,a]=frame(acc,16667,speed);ticks+=n;acc=a;}assert.deepEqual([ticks,acc],[speed*10,speed*200]);}
let acc=0;for(let i=1;i<=6;i++){let [n,a]=frame(acc,16667,1);assert.equal(n,i===6?1:0);acc=a;}assert.equal(acc,20);
assert.deepEqual(frame(0,1000500,3),[8,15000]); assert.deepEqual(frame(15000,16667,3),[0,515010]);
assert.deepEqual(frame(0,3000000,1),[8,0]); for(const dt of [0,-1])assert.deepEqual(frame(0,dt,1),[0,0]);
const ids=[...s.matchAll(/^\| (\d+[ab]?) \|/gm)].map(x=>x[1]);assert.equal(ids.length,20);assert.equal(new Set(ids).size,20);
assert(!/\|\r?\n\r?\n\| \d/.test(s));
console.log('Numeric fixtures for AC 1, 2, 5, 6 passed; 20 unique acceptance rows and table continuity checked. No game implementation tests executed.');
