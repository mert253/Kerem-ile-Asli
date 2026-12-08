import { strict as assert } from 'node:assert';
import * as THREE from 'three';
import { createLegRig } from '../src/player/legRig';
const geometry=new THREE.BoxGeometry(0.6,1.8,0.35,2,12,2);
geometry.translate(0,0.9,0);
const original=Float32Array.from(geometry.attributes.position.array);
const material=new THREE.MeshStandardMaterial();
const parent=new THREE.Group(), source=new THREE.Mesh(geometry,material);
parent.add(source);
const rig=createLegRig(source);
assert.equal(source.visible,false);
const weights=rig.mesh.geometry.attributes.skinWeight;
for(let i=0;i<weights.count;i++) {
 const sum=weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i);
 assert(Math.abs(sum-1)<1e-6,'Each vertex must retain complete skinning weight');
}
for(const air of [0,1]) for(const run of [0,1]) for(let i=0;i<100;i++) {
 rig.pose(i*Math.PI/50,1,air,0.2,run);
 rig.mesh.updateWorldMatrix(true,true);
 for(const bone of rig.mesh.skeleton.bones) assert(bone.matrixWorld.elements.every(Number.isFinite),'No invalid joint transform across motion');
}
rig.pose(0,0);
assert.equal(rig.mesh.skeleton.bones[1].rotation.x,0,'Idle thigh must return to bind pose');
assert.equal(rig.mesh.skeleton.bones[2].rotation.x,0,'Idle knee must return to bind pose');
assert.deepEqual(Float32Array.from(geometry.attributes.position.array),original,'Rigging must never alter the original scan vertices');
assert.equal(source.material,material,'Source materials remain shared and untouched');
rig.dispose(); rig.dispose();
assert.equal(source.visible,true); assert.equal(parent.children.length,1);
assert.equal(parent.children[0],source);
geometry.dispose();material.dispose();
console.log('PASS: normalized skinning weights; finite walk/run/jump joints; neutral pose; original vertices/materials; idempotent resource restoration.');
