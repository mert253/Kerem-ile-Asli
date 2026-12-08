import { strict as assert } from 'node:assert';
import { createMovement, queueJump, stepMovement } from '../src/player/motionPhysics';
const start = () => createMovement({x:1100,y:0,z:-650});
const move = (s: ReturnType<typeof start>, seconds: number, x:number,z:number,held=false) => {
 for(let i=0;i<Math.round(seconds*60);i++) stepMovement(s,{x,z,jumpHeld:held});
};
const a=start();move(a,1,0,-2.8);assert(a.position.z < -652.3 && a.position.z>-652.9);
move(a,0.4,0,0);assert(Math.hypot(a.velocity.x,a.velocity.z)<0.001,'Release must stop without long ice sliding');
const b=start();move(b,1,0,-5.8);assert(b.position.z<a.previous.z-1,'Running must be noticeably faster than walking');
const full=start();queueJump(full);let peak=0;for(let i=0;i<90;i++){stepMovement(full,{x:0,z:0,jumpHeld:true});peak=Math.max(peak,full.position.y)}
assert(peak>0.9&&peak<1.35,'Jump should have readable takeoff and bounded height');assert(full.grounded);assert.equal(full.position.y,0);
const tap=start();queueJump(tap);let shortPeak=0;for(let i=0;i<90;i++){stepMovement(tap,{x:0,z:0,jumpHeld:false});shortPeak=Math.max(shortPeak,tap.position.y)}
assert(shortPeak<peak-0.1,'A tap must produce a lower hop than holding jump');
const airborne=start();queueJump(airborne);move(airborne,0.15,0,0,true);const vy=airborne.velocity.y;queueJump(airborne);stepMovement(airborne,{x:0,z:0,jumpHeld:true});assert(airborne.velocity.y<vy,'No accidental mid-air second jump');
const buffered=start();buffered.position.y=0.12;buffered.velocity.y=-2;queueJump(buffered);move(buffered,0.1,0,0,true);assert(buffered.velocity.y>0,'Jump queued just before landing must trigger');
const ledge=start();ledge.position.y=0.08;ledge.grounded=false;ledge.coyote=0.07;queueJump(ledge);stepMovement(ledge,{x:0,z:0,jumpHeld:true});assert(ledge.velocity.y>0,'Coyote jump must work after leaving a ledge');
console.log('PASS: walk/run speed, braking, full/tap jumps, landing, no double jump, buffered and coyote jumps.');
