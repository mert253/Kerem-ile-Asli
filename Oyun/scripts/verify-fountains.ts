import { strict as assert } from 'node:assert';
import { resolveCollisions, cameraFraction } from '../src/world/terrain';
// The visible palace basin is circular (radius 4 * 1.42). Its bounding square must not block its empty corners.
const cx = -800, cz = -445, r = 4 * 1.42;
const corner: [number, number] = [cx + r * 0.86, cz + r * 0.86];
const resolved = resolveCollisions(...corner, 0.35, 0);
assert(Math.hypot(resolved[0] - corner[0], resolved[1] - corner[1]) < 1e-6, 'Invisible square corner catches the character beside the fountain');
let samples = 0;
for (let i = 0; i < 720; i++) {
  const angle = i * Math.PI / 360;
  const x = cx + Math.cos(angle) * (r + 0.36), z = cz + Math.sin(angle) * (r + 0.36);
  const [nx,nz] = resolveCollisions(x,z,0.35,0);
  assert(Math.hypot(nx-x,nz-z)<1e-6, 'Walking around the visible rim must be unobstructed');
  const [bx,bz] = resolveCollisions(cx+Math.cos(angle)*(r+0.15),cz+Math.sin(angle)*(r+0.15),0.35,0);
  assert(Math.hypot(bx-cx,bz-cz)>=r+0.35-1e-6,'Basin must still stop the character');
  samples++;
}
assert.equal(cameraFraction([corner[0],0.7,corner[1]],[corner[0]+0.4,0.7,corner[1]+0.4]),1,'Camera must not hit an invisible fountain corner');
console.log(`PASS: fountain perimeter ${samples} directions; no invisible corner collisions; solid basin and camera clearance.`);
