import { strict as assert } from 'node:assert';
import { motionDiscontinuity } from '../src/player/gait';
assert(motionDiscontinuity(0, 95, 1/60, false), 'Spawning at height must reset vertical motion');
assert(motionDiscontinuity(800, 0, 1/60, true), 'Scene travel must reset the previous walk cycle');
assert(motionDiscontinuity(0, 5, 1/60, true), 'Recovery upstairs must not trigger a landing impulse');
assert(motionDiscontinuity(0.1, 0, 1, true), 'Returning from a suspended tab must not animate a huge step');
assert(!motionDiscontinuity(0.135, 0.09, 1/60, true), 'Normal running and jumping must keep their continuity');
console.log('PASS: spawn, travel, recovery, suspended frames and normal motion transitions.');
