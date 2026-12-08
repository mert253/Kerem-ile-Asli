import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { DriveProp, type DrivePropName } from '../world/DriveProp';
import { FinishedBox as Block, Archivolt, galleryMaterial, Hill } from './GalleryFinishes';
import { GroundPlants, TreeCrown } from './Botanicals';
import { GallerySky, LanternString } from './GalleryLight';
import { Bolster, PalaceFurnishings, ShopFront } from './InteriorDressings';
import { CamelBody, CamelLeg } from './CaravanCamel';

export const scenes = [
  { name: 'Karavan Yolu', region: 'GURBET YOLLARI', description: 'Kızıl tepelerin arasındaki ticaret yolunda ilerleyen kervanı izle.', sky: '#d9ac80', land: '#a47d4e', ink: '#50372c', icon: '山' },
  { name: 'Dağ Köyü', region: 'LALELİ DAĞI', description: 'Dağ eteğine dizilmiş taş evleri ve köyün dar yollarını keşfet.', sky: '#aebfc5', land: '#7b8870', ink: '#364a46', icon: '⌂' },
  { name: 'Çini Kâse Bahçesi', region: 'İSFAHAN', description: 'Bahçenin ortasında çini kâseyi ve onu çevreleyen su kanallarını gör.', sky: '#d6d7b4', land: '#78834b', ink: '#315148', icon: '◒' },
  { name: 'Nar Bahçesi', region: 'ZENGİ', description: 'Nar ağaçlarının düzenli sıralarını ve aralarından geçen bahçe yolunu izle.', sky: '#e3c49c', land: '#8b8b52', ink: '#573b35', icon: '✿' },
  { name: 'Gece Avlusu', region: 'İSFAHAN', description: 'Fenerlerin aydınlattığı taş avluyu gece ışığında keşfet.', sky: '#272940', land: '#4d4651', ink: '#303247', icon: '☾' },
  { name: 'Çini Kapılı Meydan', region: 'KAYSERİ', description: 'Çinili taçkapıyı, revakları ve açık meydandaki çeşmeyi incele.', sky: '#e3b790', land: '#b49c7c', ink: '#345255', icon: '◇' },
  { name: 'Saray Odası', region: 'İSFAHAN', description: 'Halı, sedir ve perdelerin oluşturduğu iç mekânı farklı açılardan gör.', sky: '#b3856b', land: '#a8855f', ink: '#634036', icon: '▣' },
  { name: 'Açık Çarşı', region: 'HALEP', description: 'Kumaş ve seramik tezgâhları evlerin içinde değil, açık sokakta sıralanır.', sky: '#d5b396', land: '#b29a77', ink: '#68483d', icon: '▥' },
  { name: 'Taş Avlu', region: 'KAYSERİ', description: 'Revakların çevrelediği avluda taş işçiliğini ve su teknesini gör.', sky: '#c9c8bc', land: '#a29883', ink: '#4c514b', icon: '▤' },
  { name: 'Pers Bahçesi', region: 'İSFAHAN', description: 'Dört parçalı bahçe düzenini, su yollarını ve servi ağaçlarını keşfet.', sky: '#d5c7a4', land: '#778750', ink: '#365146', icon: '✦' },
] as const;

type P = [number, number, number];
const paint = ['#8c3e38', '#bf8e4b', '#387b76', '#6b587a'];
const road = new T.CatmullRomCurve3([[12, 21], [5, 12], [-6, 8], [-8, 0], [4, -10], [1, -20], [-9, -30]].map(([x, z]) => new T.Vector3(x, 0.037, z)));
const bowlProfile = [[.02, 0], [.42, 0], [.65, .14], [.82, .48], [.79, .48], [.62, .16], [.02, .04]].map(([x, y]) => new T.Vector2(x, y));
const jetPedestal = [[.4,.6],[.41,.68],[.34,.73],[.26,.77],[.2,.88],[.18,1.04],[.22,1.13],[.49,1.28],[.54,1.33],[.51,1.38],[.22,1.36],[.13,1.43],[.09,1.56]].map(([r,y]) => new T.Vector2(r,y));
const levels = (x: number, z: number) => Math.sin(x * .19 + z * .16) * .46 + Math.cos(z * .17) * .32;
const villageHomes = [-1,1].flatMap(side=>[0,1,2,3].map(i=>({x:side*(8+i%2*7),z:-12+i*6,i})));
const villageTrees = [-1,1].flatMap(side=>[-17,-7,7].map((z,i)=>({x:side*(19+i),z})));
const trailClearings = road.getSpacedPoints(32).map(p=>({x:p.x,z:p.z,halfWidth:1.6,halfDepth:1.6}));
const villageClearings = [...trailClearings,...villageHomes.map(h=>({...h,halfWidth:2.5,halfDepth:2.45})),...villageTrees.map(t=>({...t,halfWidth:.65,halfDepth:.65}))];

function Round({ at, size, color }: { at: P; size: P; color: string }) {
  return <mesh position={at} scale={size} castShadow receiveShadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color={color} roughness={.76} /></mesh>;
}
function Tree({ x, z, cypress = false, fruit = false, blossom = false }: { x: number; z: number; cypress?: boolean; fruit?: boolean; blossom?: boolean }) {
  return <group position={[x, 0, z]}>
    <TreeCrown x={x} z={z} cypress={cypress} blossom={blossom}/>
    {fruit && Array.from({ length: 7 }, (_, i) => <Round key={i} at={[Math.sin(i * 2.4) * 1.4, 2.45 + Math.sin(i) * .56, Math.cos(i * 2.4) * 1.16]} size={[.17, .2, .17]} color="#a23935" />)}
  </group>;
}
function Arch({ at, tiled = false, turn = 0 }: { at: P; tiled?: boolean; turn?: number }) {
  const color = tiled ? '#efead8' : '#c8b393';
  return <group position={at} rotation-y={turn}>
    {[-1, 1].map(side => <group key={side}>
      <Block at={[side * 1.8, 1.6, 0]} size={[.78, 3.2, .8]} color={color} finish={tiled ? 'tile' : 'stone'} />
      <Block at={[side * 1.8, .22, 0]} size={[1.05, .44, 1.04]} color="#ab9173" />
      <Block at={[side * 1.8, 3.06, 0]} size={[.99, .19, .99]} color="#cfb994" />
    </group>)}
    <Archivolt tiled={tiled} />
  </group>;
}
function House({ x, z, i }: { x: number; z: number; i: number }) {
  return <group position={[x, 0, z]}>
    <Block at={[0, 1.6, 0]} size={[4.4, 3.2, 3.8]} color={['#b4a187', '#cbb598', '#9e8e78'][i % 3]} />
    <mesh position-y={3.35} rotation-y={Math.PI / 4} castShadow material={galleryMaterial('stone','#94735b')} dispose={null}><coneGeometry args={[3.35, 1.25, 4]} /></mesh>
    <Block at={[0, 3.09, 0]} size={[4.57,.18,3.98]} color="#826448" finish="wood" />
    <Block at={[0, .94, 1.92]} size={[.85, 1.88, .06]} color="#685440" finish="wood" />
    <Block at={[0, 1.94, 1.96]} size={[1.18, .15, .14]} color="#ac9774" />
    {[-1, 1].map(n => <Block key={n} at={[n * 1.38, 2.1, 1.93]} size={[.56, .58, .06]} color="#c7ae85" finish="lattice" />)}
  </group>;
}
function Fountain({ at, running, onTap, bowl = false }: { at: P; running: boolean; onTap: () => void; bowl?: boolean }) {
  const stream = useRef<T.Mesh>(null);
  useFrame(({ clock }) => { if (stream.current) stream.current.scale.x = 1 + Math.sin(clock.elapsedTime * 9) * .12; });
  return <group position={at} onClick={e => { e.stopPropagation(); onTap(); }}>
    <mesh position-y={.29} castShadow receiveShadow material={galleryMaterial('stone','#d9c6a2')} dispose={null}><cylinderGeometry args={[2.16, 2.26, .58, 12]} /></mesh>
    <mesh position-y={.55} rotation-x={Math.PI/2} castShadow receiveShadow material={galleryMaterial('stone','#decfb1')} dispose={null}><torusGeometry args={[2.03,.12,6,24]} /></mesh>
    <mesh position-y={.59} receiveShadow material={galleryMaterial('water','#74aba5')}><cylinderGeometry args={[1.92, 1.92, .036, 36]} /></mesh>
    <mesh castShadow receiveShadow material={galleryMaterial('stone','#dacba9')}><latheGeometry args={[jetPedestal,36]} /></mesh>
    {running && [.57,.84,1.18].map((r,i) => <mesh key={r} position-y={.614+i*.001} rotation-x={Math.PI/2}>
      <torusGeometry args={[r,.012,4,48]} /><meshStandardMaterial color="#aacac1" transparent opacity={.57-i*.1} depthWrite={false} />
    </mesh>)}
    {running && !bowl && <mesh ref={stream} position-y={1.91}><cylinderGeometry args={[.042, .095, .79, 9]} /><meshStandardMaterial color="#a5e1e4" transparent opacity={.84} /></mesh>}
  </group>;
}

function Channel({ length, cross = false }: { length: number; cross?: boolean }) {
  return <group rotation-y={cross ? Math.PI/2 : 0}>
    <Block at={[0,.04,0]} size={[.65,.07,length]} color="#a69370" />
    <Block at={[0,cross ? .081 : .079,0]} size={[.51,.003,length-.16]} color="#6e9e97" finish="water" />
    {[-1,1].map(side=><Block key={side} at={[side*.315,.079,0]} size={[.12,.085,length]} color="#d4c0a1" />)}
  </group>;
}
function Caravan({ moving, reduced, onTap }: { moving: boolean; reduced: boolean; onTap: () => void }) {
  const herd = useRef<T.Group>(null);
  const phase = useRef(0);
  const point = useMemo(() => new T.Vector3(), []);
  const dir = useMemo(() => new T.Vector3(), []);
  useFrame((_, delta) => {
    const walking = moving && !reduced;
    // The phase only advances while walking, so stopping freezes the herd in place instead of snapping back.
    if (walking) phase.current += Math.min(delta, 0.1);
    const camels = herd.current?.children;
    if (!camels) return;
    for (let i = 0; i < camels.length; i++) {
      const camel = camels[i];
      const u = .15 + i * .103 + Math.sin(phase.current * .13) * .066;
      camel.position.copy(road.getPointAt(u, point));
      road.getTangentAt(u, dir);
      camel.rotation.y = Math.atan2(dir.x, dir.z);
      const legs = camel.children;
      for (let j = 0; j < 4; j++) {
        const leg = legs[legs.length - 4 + j];
        if (leg && walking) leg.rotation.x = Math.sin(phase.current * 4 + i + j * Math.PI / 2) * .25;
        if (leg && reduced) leg.rotation.x = 0;
      }
    }
  });
  return <group ref={herd}>{Array.from({ length: 7 }, (_, i) => <group key={i} position={road.getPointAt(.15 + i * .103)} onClick={e => { e.stopPropagation(); onTap(); }}>
    <CamelBody color={paint[i%4]}/>
    {[-1, 1].flatMap(x => [-1, 1].map(z => <group key={`${x}:${z}`} position={[x * .26, 1.06, z * .56]}><CamelLeg/></group>))}
  </group>)}</group>;
}

function Trail() {
  const geometry = useMemo(() => {
    const verts: number[] = [], uvs: number[] = [];
    for (let i = 0; i < 90; i++) {
      const edge = (u: number, side: number) => {
        const p = road.getPointAt(u), d = road.getTangentAt(u);
        return [p.x + side * d.z * 1.55, p.y, p.z - side * d.x * 1.55];
      };
      const a = edge(i / 90, -1), b = edge(i / 90, 1), c = edge((i + 1) / 90, -1), d = edge((i + 1) / 90, 1);
      verts.push(...a, ...b, ...c, ...b, ...d, ...c);
      const v0 = i / 90 * road.getLength() / 3.1, v1 = (i+1) / 90 * road.getLength() / 3.1;
      uvs.push(0, v0, 1, v0, 0, v1, 1, v0, 1, v1, 0, v1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={galleryMaterial('trail', '#fff1d7')} receiveShadow dispose={null} />;
}

export function SceneContents({ index, enabled, reduced, toggle }: { index: number; enabled: boolean; reduced: boolean; toggle: () => void }) {
  const s = scenes[index], night = index === 4, gardens = [2, 3, 9].includes(index);
  return <>
    <color attach="background" args={[s.sky]} /><fog attach="fog" args={[s.sky, 30, 82]} />
    <GallerySky night={night} horizon={s.sky} steppe={index === 0} />
    <hemisphereLight args={[night ? '#adc1ec' : '#e2edee', night ? '#514654' : '#a69880', night ? .93 : 1.04]} />
    <directionalLight castShadow position={[-24, 19, 12]} color={night ? '#c7d6ec' : '#ffe1ae'} intensity={night ? .97 : 2.72}
      shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30}
      shadow-camera-near={.4} shadow-camera-far={89} shadow-normalBias={.034} shadow-bias={-.00016} shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    <Block at={[0, -.13, 0]} size={[125, .25, 125]} color={gardens ? '#e0e8ba' : index < 2 ? '#dfd2aa' : '#ded0b8'}
      finish={gardens ? 'orchard' : index < 2 ? 'steppe' : 'paving'} />
    <Block at={[0, -.29, 0]} size={[310, .05, 310]} color={gardens ? '#e0e8ba' : index < 2 ? '#dfd2aa' : '#ded0b8'}
      finish={gardens ? 'orchard' : index < 2 ? 'steppe' : 'paving'} />
    {(gardens || index <= 1) && <GroundPlants index={index} road={road} />}
    {index <= 1 && <>
      {Array.from({ length: 17 }, (_, i) => {
        const x = (i % 2 ? -1 : 1) * (23 + i % 5 * 5), z = -43 + i * 3.4;
        return <Hill key={i} seed={i * 1.3} at={[x, levels(x, z) - 3, z]} size={[11 + i % 4, 7 + (i * 7 % 13), 11]} clearings={index===0 ? trailClearings : villageClearings} color={(index === 0 ? ['#a37856', '#986f5a', '#80695a'] : ['#75877b', '#8c9084', '#687d7b'])[i % 3]} />;
      })}
      <Trail />
      {index === 0 ? <>
        <Caravan moving={enabled} reduced={reduced} onTap={toggle} />
        {[0, 1, 2].map(i => <group key={i} position={[12 + i * 1.05, 0, 10 + i % 2]}><DriveProp name="feed-sack" size={1} rotation={[0, i * .42, 0]} /></group>)}
      </> : <>
        {villageHomes.map(h=><House key={`${h.x}:${h.z}`} {...h}/>)}
        {villageTrees.map(t=><Tree key={`${t.x}:${t.z}`} {...t} cypress/>)}
        <Fountain at={[0, 0, -3]} running={enabled} onTap={toggle} />
      </>}
    </>}
    {gardens && <>
      <Block at={[0, .018, 0]} size={[3.1, .04, 34]} color="#f6e4c8" finish="paving" />
      <Block at={[0, .02, 0]} size={[35, .043, 2.8]} color="#f6e4c8" finish="paving" />
      {[-1, 1].flatMap(side => [-13, -7, 6, 12].map((z, i) => <Tree key={`${side}:${z}`} x={side * (index === 9 ? 8 : 6 + i % 2 * 3)} z={z} cypress={index === 9} fruit={index === 3} blossom={index === 2} />))}
      {index !== 3 && <>
        <Channel length={28}/><Channel length={27} cross/>
        <Fountain at={[0, 0, 0]} running={enabled} onTap={toggle} bowl={index === 2} />
      </>}
      {index === 2 && <group position={[0, 1.37, 0]} onClick={e=>{ e.stopPropagation(); toggle(); }}>
        <mesh material={galleryMaterial('tile','#fff7de')} castShadow><latheGeometry args={[bowlProfile, 48]} /></mesh>
        <mesh rotation-x={Math.PI / 2} position-y={.48}><torusGeometry args={[.804, .035, 8, 48]} /><meshStandardMaterial color="#eac87a" metalness={.55} roughness={.25} /></mesh>
        {enabled && <mesh rotation-x={-Math.PI/2} position-y={.445}><circleGeometry args={[.755,48]}/><meshStandardMaterial color="#b8e0cd" emissive="#629191" emissiveIntensity={.25} roughness={.23}/></mesh>}
      </group>}
      {index === 9 && [-5, 0, 5].map(x => <Arch key={x} at={[x, 0, -15]} tiled />)}
    </>}
    {[4, 5, 8].includes(index) && <>
      <Block at={[0, .02, 0]} size={[34, .055, 33]} color={night ? '#acacb8' : '#f7e7c6'} finish="paving" />
      {[-12, -6, 0, 6, 12].map(x => <Arch key={x} at={[x, 0, -12]} tiled={index === 5} />)}
      {[-1, 1].flatMap(side => [-6, 0, 6].map(z => <Arch key={`${side}:${z}`} at={[side * 15, 0, z]} turn={Math.PI / 2} />))}
      <Block at={[0,5.67,-12.78]} size={[30.47,.22,2.34]} color="#ccb995" />
      {[-1,1].map(side=><Block key={side} at={[side*15.77,5.67,-1.545]} size={[2.36,.22,20.13]} color="#ccb995"/>)}
      {index === 5 && <group position={[0, 0, -7.5]} scale={1.48}><Arch at={[0, 0, 0]} tiled /></group>}
      <Fountain at={[-5.5, 0, 0]} running={enabled} onTap={toggle} /><Tree x={7} z={-4} />
      {night && <LanternString lit={enabled} />}
      {night && [-11, -6, 0, 6, 11].map(x => <group key={x} position={[x, 0, -10]}>
        <DriveProp name="lantern-pole" size={3.05} fallback={<Round at={[0, 2.5, 0]} size={[.2, .35, .2]} color="#b78651" />} />
        <pointLight position={[.4, 2.5, .36]} color="#ffb65e" intensity={enabled ? 23 : 0} distance={9} />
      </group>)}
    </>}
    {index === 6 && <>
      <Block at={[0, 3.4, -9]} size={[23, 6.8, .55]} color="#bd9b77" />
      {[-10, 10].map(x => <Block key={x} at={[x, 3.4, -2]} size={[.55, 6.8, 15]} color="#ab8569" />)}
      {[-5, 0, 5].map(x => <Arch key={x} at={[x, 0, -8.5]} tiled />)}
      <PalaceFurnishings />
      <Block at={[0, .028, 0]} size={[10, .06, 12]} color="#713639" finish="cloth" />
      <Block at={[0, .064, 0]} size={[8.75, .012, 10.65]} color="#a88459" finish="cloth" />
      <Block at={[0, .078, 0]} size={[7.9, .01, 9.9]} color="#fff2da" finish="rug" />
      {[-7.5, 7.5].map(x => <group key={x}><Block at={[x, .4, -4]} size={[2.15, .8, 6.2]} color="#6f4b3d" finish="wood" /><Block at={[x, .87, -4]} size={[2.1, .24, 6]} color="#914955" finish="cloth" />
        {[-6,-4.4,-2.8].map((z,i) => <group key={z} position={[x + Math.sign(x)*.43,1.27,z]} rotation-y={Math.PI/2}><Bolster color={paint[i]} /></group>)}
      </group>)}
    </>}
    {index === 7 && [-1, 1].flatMap(side => [-12, -5, 2, 9].map((z, i) => <group key={`${side}:${z}`} position={[side * 5.6, 0, z]} rotation-y={side * -Math.PI / 2}>
      <ShopFront index={i+Number(side>0)}/>
      <Block at={[0, .019, 1.82]} size={[3.25,.035,1.6]} color={['#edd9b5','#d4bfac','#ded4be'][i%3]} finish="rug" />
      <DriveProp name={(['fish-stall', 'clay-stall', 'carpet-stall'] satisfies DrivePropName[])[(i + Number(side > 0)) % 3]} size={4.7} fallback={<>
      <Block at={[0, .65, 0]} size={[4.4, 1.3, 1.3]} color="#835e3f" />
      {[-1, 1].flatMap(x => [-1, 1].map(y => <Block key={`${x}:${y}`} at={[x * 2, 1.45, y * .88]} size={[.13, 2.9, .13]} color="#6d523b" />))}
      {Array.from({ length: 7 }, (_, j) => <Block key={j} at={[(j - 3) * .61, 2.94, 0]} size={[.61, .14, 2.25]} color={j % 2 ? '#e2c69a' : paint[(i + Number(side > 0)) % 4]} />)}
      {[-1, 0, 1].map((x, j) => <Block key={x} at={[x * 1.35, 1.39, .03]} size={[.85, .16, .85]} color={paint[(i + j) % 4]} />)}
      </>} />
    </group>))}
  </>;
}
