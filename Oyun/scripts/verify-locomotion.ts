import { strict as assert } from 'node:assert';
import { strideFoot, sampleLegPose, solveLeg, crossedFootstep, runBlend } from '../src/player/locomotionPose';
const TAU = Math.PI * 2;
for (const run of [0,0.35,1]) {
  const support = 0.62 + (0.44 - 0.62) * run;
  for (let i=0;i<100;i++) {
    const a=strideFoot((i/100)*support*0.95,run), b=strideFoot(((i+1)/100)*support*0.95,run);
    assert.equal(a.lift,0,'A planted stance foot cannot bob');
    if(i<99) assert(b.z<a.z,'Stance must move backward under the advancing hips');
  }
  const start=strideFoot(0,run), end=strideFoot(1-1e-8,run);
  assert(Math.abs(start.z-end.z)<1e-5,'Cycle must join without a leg snap');
  assert(strideFoot(support+(1-support)*0.5,run).lift>0.04,'Swing must clear the floor');
}
for(let i=0;i<360;i++) for(const run of [0,1]) {
 const pose=sampleLegPose(i*TAU/360,1,run,0,0,0);
 const down=0.225*Math.cos(pose.hip)+0.208*Math.cos(pose.hip+pose.knee);
 const z=-0.225*Math.sin(pose.hip)-0.208*Math.sin(pose.hip+pose.knee);
 assert(Math.abs(down-pose.down)<1e-6 && Math.abs(z-pose.z)<1e-6,'IK must reach its foot target');
 assert(Number.isFinite(pose.ankle) && pose.knee>=0 && pose.knee<2,'Knees must bend only naturally');
}
assert(runBlend(5.8)>runBlend(2.8));
assert(sampleLegPose(TAU*0.75,1,1,0,0,0).knee>sampleLegPose(TAU*0.75,1,0,0,0,0).knee,'Running needs more swing flexion');
assert(sampleLegPose(0,1,0,1,0,0).down<sampleLegPose(0,1,0,0,0,0).down,'Jump must tuck feet');
assert(sampleLegPose(0,0,0,0,1,0).hipDrop>0,'Landing must absorb through hips and knees');
assert(crossedFootstep(3,3.3)); assert(crossedFootstep(6.2,0.1)); assert(!crossedFootstep(1,1));
assert.throws(()=>solveLeg(NaN,0));
console.log('PASS: planted stance, continuous swing, toe clearance, two-bone target reach, walk/run flexion, jump tuck and landing absorption.');
