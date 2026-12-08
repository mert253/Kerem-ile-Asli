import { strict as assert } from 'node:assert';
import { advanceGait, gaitSpeed } from '../src/player/gait';
const speed=5.8;
let slow=0, fast=0;
for(let frame=0;frame<8;frame++) slow=advanceGait(slow,speed*0.25,speed);
for(let frame=0;frame<120;frame++) fast=advanceGait(fast,speed/60,speed);
assert(Math.abs(Math.atan2(Math.sin(slow-fast),Math.cos(slow-fast)))<1e-8,'Quarter-second simulation catch-up must preserve footstep phase');
assert.equal(gaitSpeed(speed*0.25,0.25),speed,'Valid slow frames must retain running cadence');
console.log('PASS: 4fps/60fps running phase and valid slow-frame speed.');
