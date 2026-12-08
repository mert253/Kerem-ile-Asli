import * as T from 'three';
import { FinishedBox as Block, galleryMaterial } from './GalleryFinishes';

function windowFrame() {
  const arch = new T.Shape();
  arch.moveTo(-1.33, 0); arch.lineTo(1.33, 0); arch.lineTo(1.33, 2.9);
  arch.quadraticCurveTo(1.14, 3.65, 0, 4.29);
  arch.quadraticCurveTo(-1.14, 3.65, -1.33, 2.9); arch.closePath();
  const geometry = new T.ShapeGeometry(arch,24);
  const pos = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  for(let i=0;i<pos.count;i++) uv.setXY(i,pos.getX(i)/2.66+.5,pos.getY(i)/4.29);
  return geometry;
}
const windowGeometry = windowFrame();
let windowGlass: T.MeshBasicMaterial | undefined;
function glass() {
  if(windowGlass) return windowGlass;
  const canvas=document.createElement('canvas'); canvas.width=384; canvas.height=640;
  const ctx=canvas.getContext('2d')!;
  const sunlight=ctx.createLinearGradient(0,0,0,640);
  sunlight.addColorStop(0,'#edf4eb'); sunlight.addColorStop(.62,'#92bcc0'); sunlight.addColorStop(1,'#567e80');
  ctx.fillStyle=sunlight; ctx.fillRect(0,0,384,640);
  ctx.strokeStyle='#374e48'; ctx.lineWidth=4;
  // Eight-pointed stars are joined at their tips to form a continuous wooden screen.
  for(let y=-18;y<670;y+=40) for(let x=-18;x<420;x+=40) {
    ctx.beginPath();
    for(let i=0;i<16;i++) {
      const a=i*Math.PI/8, r=i%2?11:20;
      const px=x+r*Math.cos(a), py=y+r*Math.sin(a);
      if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);
    }
    ctx.closePath();ctx.stroke();
  }
  ctx.fillStyle='#575947';
  for(const x of [0,122,252,377]) ctx.fillRect(x,0,7,640);
  ctx.fillRect(0,393,384,8);
  const tex=new T.CanvasTexture(canvas); tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=4;
  return windowGlass=new T.MeshBasicMaterial({map:tex});
}
function curtainGeometry(side: number) {
  const sheet=new T.PlaneGeometry(1,1,24,35);
  const p=sheet.getAttribute('position');
  for(let i=0;i<p.count;i++) {
    const u=p.getX(i)+.5, h=p.getY(i)+.5;
    const gather=Math.exp(-((h-.4)**2)/.024);
    const width=1.01+.64*(1-h)-.72*gather;
    const fold=Math.cos(u*6*Math.PI+.32*Math.sin(h*4));
    p.setXYZ(i,side*(2.06-u*width-.12*gather),.11+h*5.72+.05*fold*(1-h),.18+.16*fold+.08*gather);
  }
  sheet.computeVertexNormals();
  return sheet;
}
const curtains=[curtainGeometry(-1),curtainGeometry(1)];
let drape: T.MeshStandardMaterial | undefined;
function Casement() {
  if (!drape) {
    drape = galleryMaterial('cloth','#265959').clone();
    drape.side = T.DoubleSide;
  }
  return <group>
    <mesh position={[0,.74,.012]} geometry={windowGeometry} material={glass()} dispose={null}/>
    <Block at={[0,.68,.08]} size={[3.05,.14,.28]} color="#decdb3" />
    <Block at={[0,5.96,.28]} size={[4.51,.13,.14]} color="#8e7653" finish="wood" />
    {curtains.map((geometry,i)=><mesh key={i} position-z={.16} geometry={geometry} material={drape} castShadow receiveShadow dispose={null} />)}
  </group>;
}
const hearthProfile = new T.Shape();
hearthProfile.moveTo(-1.24,0);hearthProfile.lineTo(-1.24,1.88);hearthProfile.lineTo(-.97,2.06);hearthProfile.lineTo(.97,2.06);hearthProfile.lineTo(1.24,1.88);hearthProfile.lineTo(1.24,0);
hearthProfile.lineTo(.86,0);hearthProfile.lineTo(.86,.89);hearthProfile.quadraticCurveTo(.79,1.38,0,1.63);
hearthProfile.quadraticCurveTo(-.79,1.38,-.86,.89);hearthProfile.lineTo(-.86,0);hearthProfile.closePath();
const fireArch = new T.ExtrudeGeometry(hearthProfile,{depth:.24,bevelEnabled:true,bevelSegments:2,bevelSize:.045,bevelThickness:.04});
const ceiling = new T.PlaneGeometry(20.03,14.65);
const ceilingUV = ceiling.getAttribute('uv');
for(let i=0;i<ceilingUV.count;i++) ceilingUV.setXY(i,ceilingUV.getX(i)*9,ceilingUV.getY(i)*5);
function Hearth() {
  return <group position={[0,0,-6.4]}>
    <Block at={[0, .09, 0]} size={[2.76,.18,1.33]} color="#c2ae8a"/>
    <Block at={[0,1.06,-.43]} size={[2.35,1.94,.23]} color="#524338"/>
    {[-1,1].map(sign=><Block key={sign} at={[sign*1.08,1.06,-.05]} size={[.26,1.94,.86]} color="#bda484" />)}
    <mesh position={[0,.16,.28]} geometry={fireArch} material={galleryMaterial('stone','#d7c19e')} castShadow receiveShadow dispose={null} />
    <Block at={[0,2.29,0]} size={[2.7,.22,1.35]} color="#dbc4a0" />
    {[-1,0,1].map(i=><mesh key={i} position={[i*.35,.22,.04]} rotation={[.18*i,.09*i,Math.PI*.49]} castShadow>
      <cylinderGeometry args={[.1,.14,.65,7]} /><meshStandardMaterial color="#5a4334"/>
    </mesh>)}
    <mesh position={[0,.27,.05]} rotation-x={-Math.PI/2}><circleGeometry args={[.39,14]}/><meshStandardMaterial color="#af593b" emissive="#a44824" emissiveIntensity={.52}/></mesh>
  </group>;
}
export function PalaceFurnishings() {
  return <group>
    {/* The inward-facing ceiling is visible from the room and allows the overhead cutaway. */}
    <mesh position={[0,6.77,-1.9]} rotation-x={Math.PI/2} geometry={ceiling} material={galleryMaterial('wood','#b2906f')} receiveShadow dispose={null}/>
    <pointLight position={[0,3.95,-5.3]} color="#ffdba7" intensity={16} distance={13} decay={2}/>
    {[-5,5].map(x=><group key={x} position={[x,0,-8.66]}><Casement/></group>)}
    <Block at={[0,6.51,-8.65]} size={[20.1,.26,.32]} color="#d5c098"/>
    <Block at={[0,6.15,-8.65]} size={[20,.28,.16]} color="#dacca8" finish="tile"/>
    {[-1,1].map(sign=><group key={sign} position={[sign*9.66,0,-2]} rotation-y={-sign*Math.PI/2}>
      <Block at={[0,6.51,.02]} size={[14.8,.26,.32]} color="#d5c098"/>
      <Block at={[0,6.15,.02]} size={[14.75,.28,.16]} color="#dacca8" finish="tile"/>
      <Block at={[0,.7,.02]} size={[14.7,1.35,.12]} color="#ceb992" finish="tile"/>
      <Block at={[0,1.44,.04]} size={[14.78,.13,.17]} color="#d5c098"/>
    </group>)}
    <Hearth/>
  </group>;
}
export function Bolster({color}: {color:string}) {
  return <group rotation-z={Math.PI/2}>
    <mesh castShadow receiveShadow material={galleryMaterial('cloth',color)}><cylinderGeometry args={[.28,.28,.88,20,1]}/></mesh>
    {[-.37,.37].map(y=><mesh key={y} position-y={y}><cylinderGeometry args={[.287,.287,.055,20]} /><meshStandardMaterial color="#c5aa6e" /></mesh>)}
  </group>;
}

export function ShopFront({ index }: { index:number }) {
  const stone = ['#c4ae8b','#cdb997','#bca78a','#ccb394'][index%4];
  return <group position={[0,0,-2.31]}>
    <Block at={[0,2.63,-.31]} size={[5.92,5.26,.52]} color={stone}/>
    <Block at={[0,5.24,-.27]} size={[6.11,.26,.74]} color="#b9a180"/>
    <Block at={[0,3.43,.06]} size={[5.84,.21,.38]} color="#8f7152" finish="wood"/>
    <Block at={[0,4.23,-.014]} size={[1.18,1.25,.16]} color="#c8b18b" finish="lattice"/>
    <Block at={[0,3.55,.08]} size={[1.39,.13,.34]} color="#ac9371" />
    {[-1,1].map(side=><Block key={side} at={[side*2.67,1.52,.025]} size={[.27,3.01,.2]} color="#896b4f" finish="wood"/>)}
  </group>;
}
