import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { updateWardrobe, wardrobeUniforms, instrumentMask } from '../src/player/wardrobe';
const file=readFileSync('public/models/kerem.glb'), length=file.readUInt32LE(12);
const doc=JSON.parse(file.toString('utf8',20,20+length));
const accessor=doc.accessors[doc.meshes[0].primitives[0].attributes.POSITION], view=doc.bufferViews[accessor.bufferView];
const offset=28+length+(view.byteOffset||0)+(accessor.byteOffset||0);
let affected=0, faces=0;
for(let i=0;i<accessor.count;i++) {
 const raw=[0,1,2].map(axis=>file.readFloatLE(offset+i*12+axis*4));
 const p=raw.map((v,axis)=>(v-accessor.min[axis])/(accessor.max[axis]-accessor.min[axis]));
 const mask=instrumentMask(p[0],p[1],p[2]);
 if(mask>0.2) affected++;
 if(p[1]>.80 && p[0]>.42 && p[0]<.58 && p[2]>.55) { faces++;assert.equal(mask,0,'Face vertices must never be painted as wood'); }
 if(p[1]<.2 || p[0]<.08 || p[0]>.92) assert.equal(mask,0,'Feet and hands remain untouched');
}
assert(affected>10000 && affected<accessor.count*.12,'Instrument region must select actual scan vertices without selecting the body');
assert(faces>1000);
updateWardrobe(['saz'],'kerem',{wood:'kiraz',color:'turkuaz',ornament:'yildiz',strap:'dokuma'});
assert.equal(wardrobeUniforms.wardrobeSaz.value,1);
assert.equal(wardrobeUniforms.wardrobeOrnament.value,1);assert.equal(wardrobeUniforms.wardrobeWoven.value,1);
const cherry=wardrobeUniforms.wardrobeWood.value.getHex();
updateWardrobe(['saz'],'kerem',{wood:'ceviz',color:'bordo',ornament:'sade',strap:'deri'});
assert.notEqual(wardrobeUniforms.wardrobeWood.value.getHex(),cherry);
assert.equal(wardrobeUniforms.wardrobeOrnament.value,0);assert.equal(wardrobeUniforms.wardrobeWoven.value,0);
updateWardrobe(['saz'],'asli');assert.equal(wardrobeUniforms.wardrobeSaz.value,0,'Kerem instrument customization must not paint Asli');
console.log(`PASS: original scan instrument mask ${affected} vertices; face/hands/feet excluded; wood/color/ornament/strap options affect only Kerem's existing saz.`);
