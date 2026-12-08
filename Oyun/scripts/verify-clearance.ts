import { strict as assert } from 'node:assert';
import { resolveCollisions, ceilingAt, shelterBase } from '../src/world/terrain';
const [x,z] = resolveCollisions(185,-392.8,0.35,shelterBase+3.45);
assert(Math.hypot(x-185,z+392.8)>0.1, 'Full character height must block an overhead rock before the visible head clips');
assert.equal(ceilingAt(185,-393.2,shelterBase+3.45),shelterBase+5.3, 'A roof already within head height must still limit the upward movement');
console.log('PASS: full-height head clearance and ceiling recovery under shelter roof.');
