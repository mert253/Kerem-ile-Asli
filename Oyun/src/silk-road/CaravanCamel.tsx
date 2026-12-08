import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { galleryMaterial } from './GalleryFinishes';

type Point = [number, number, number];
const bodyParts: T.BufferGeometry[] = [], legParts: T.BufferGeometry[] = [];
const skin = new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
function piece(parts:T.BufferGeometry[], geometry:T.BufferGeometry, tint:string) {
  const colors = new Float32Array(geometry.attributes.position.count*3);
  const c = new T.Color(tint);
  for(let i=0;i<colors.length;i+=3){ colors[i]=c.r; colors[i+1]=c.g; colors[i+2]=c.b; }
  geometry.setAttribute('color', new T.BufferAttribute(colors,3));
  parts.push(geometry);
}
function oval(parts:T.BufferGeometry[], at:Point, size:Point, color:string, tilt=0) {
  const geometry=new T.SphereGeometry(1,14,10);
  geometry.scale(...size);geometry.rotateX(tilt);geometry.translate(...at);piece(parts,geometry,color);
}
function limb(parts:T.BufferGeometry[], start:Point,end:Point,r0:number,r1:number,color:string) {
  const a=new T.Vector3(...start), b=new T.Vector3(...end);
  const axis=b.clone().sub(a), center=a.clone().lerp(b,.5);
  const geometry=new T.CylinderGeometry(r1,r0,axis.length(),10);
  geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
  geometry.translate(center.x,center.y,center.z); piece(parts,geometry,color);
}
const coat='#a37650', mane='#946744';
oval(bodyParts,[0,1.28,0],[.41,.43,.94],coat);
oval(bodyParts,[0,1.43,-.41],[.34,.36,.49],coat);
oval(bodyParts,[0,1.61,-.28],[.31,.44,.35],mane,-.17);
oval(bodyParts,[0,1.62,.25],[.29,.4,.32],mane,-.13);
oval(bodyParts,[0,1.28,.63],[.31,.4,.36],coat);
limb(bodyParts,[0,1.36,.62],[0,1.67,1.02],.26,.17,coat);
limb(bodyParts,[0,1.67,1.02],[0,2.19,1.15],.172,.12,coat);
oval(bodyParts,[0,1.67,1.02],[.169,.18,.164],coat);
oval(bodyParts,[0,2.23,1.19],[.159,.18,.235],coat,-.15);
oval(bodyParts,[0,2.19,1.41],[.117,.092,.155],'#a17d5c',.04);
for (const side of [-1,1]) {
  oval(bodyParts,[side*.118,2.41,1.087],[.058,.106,.047],mane,-.38);
  oval(bodyParts,[side*.139,2.263,1.267],[.031,.029,.035],'#392e26');
}
limb(bodyParts,[0,1.35,-.85],[0,.87,-1.03],.057,.027,mane);
oval(bodyParts,[0,.82,-1.033],[.056,.126,.05],'#604834');
limb(legParts,[0,.04,0],[0,-.45,.038],.118,.067,coat);
oval(legParts,[0,-.446,.039],[.081,.091,.077],mane);
limb(legParts,[0,-.45,.039],[0,-.925,-.019],.065,.044,'#996f50');
limb(legParts,[0,-.925,-.019],[0,-1.01,.064],.047,.062,'#75543b');
oval(legParts,[0,-1.034,.075],[.083,.06,.135],'#67503c');
const body=mergeGeometries(bodyParts), leg=mergeGeometries(legParts);
for (const geometry of [...bodyParts,...legParts]) geometry.dispose();

export function CamelBody({color}: {color:string}) {
  return <group>
    <mesh geometry={body} material={skin} castShadow receiveShadow dispose={null}/>
    {[-1,1].map(side=><group key={side} position={[side*.372,1.39,-.13]} rotation-z={side*.2}>
      <mesh castShadow material={galleryMaterial('rug', '#ddc2a3')}><boxGeometry args={[.08,.43,.68]}/></mesh>
      <mesh position={[side*.085,.035,-.018]} scale={[.12,.16,.21]} castShadow material={galleryMaterial('cloth',color)}><sphereGeometry args={[1,12,8]}/></mesh>
    </group>)}
  </group>;
}
export function CamelLeg() { return <mesh geometry={leg} material={skin} castShadow receiveShadow dispose={null}/>; }
