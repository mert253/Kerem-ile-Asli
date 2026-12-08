import { strict as assert } from 'node:assert';
import { roomParts, rooms } from '../src/world/roomLayout';
import { cameraFraction, resolveCollisions, surfaceAt } from '../src/world/terrain';
import { roomWorld } from '../src/world/roomLayout';
import { palaceCentralRoof, palaceCrownPlinth, palaceDrumSolids, pavilionStructure, tallEntryHalfWidth, tallEntrySoffit } from '../src/world/architectureLayout';

const room = rooms.find(room => room.id === 'isf-divan')!;
const head = roomParts(room).filter(part => part.z === room.d / 2 && part.kind !== 'floor');
const covered = (x: number, y: number) => head.some(part => Math.abs(x-part.x) <= part.w/2+1e-6 && Math.abs(y-part.y) <= part.h/2+1e-6);
assert(covered(0,6), 'Side-room arch crown must connect to masonry above it, not leave an open upper void');
assert(tallEntryHalfWidth*2 >= 3.4, 'The visible arched opening must retain at least 3.4m width');
assert(tallEntrySoffit(tallEntryHalfWidth) >= 2.5, 'The arch must retain headroom at the doorway sides');
let samples = 0;
for (const room of rooms.filter(room => room.tall)) {
  const base = roomWorld(room);
  for (const lateral of [-1.35,0,1.35]) for (const side of [-1,1]) {
    for (let i=0; i<=160; i++) {
      const x = base.x+lateral, z = base.z+side*(room.d/2+2-i*.05);
      const y = surfaceAt(x,z,0);
      const [nx,nz] = resolveCollisions(x,z,.35,y);
      assert(Math.hypot(nx-x,nz-z)<1e-6, 'Arch infill must not close the walkable entrance or its reverse exit');
      samples++;
    }
  }
}
assert(cameraFraction([-788,10,-497],[-788,10,-490]) < .8, 'A rear camera ray must meet the solid dome drum, not pass through a floating cupola gap');
for (const wall of palaceDrumSolids) {
  assert(Math.abs(wall.y-(palaceCentralRoof.y+palaceCentralRoof.h/2))<1e-9, 'Drum must bear on the lower roof');
  assert(Math.abs(wall.y+wall.h-(palaceCrownPlinth.y-palaceCrownPlinth.h/2))<1e-9, 'Drum must reach the dome plinth');
}
assert(Math.abs(pavilionStructure.columnHeight-(pavilionStructure.soffitY-pavilionStructure.soffitHeight/2))<1e-9, 'Pavilion columns must contact ceiling soffit');
assert(Math.abs(pavilionStructure.soffitY+pavilionStructure.soffitHeight/2-(pavilionStructure.roofY-pavilionStructure.roofHeight/2))<1e-9,'Pavilion soffit must contact roof');
console.log(`PASS: pointed-arch infill; ${samples} doorway/exit capsule samples; supported cupola and camera occlusion; closed column-to-roof joints.`);
