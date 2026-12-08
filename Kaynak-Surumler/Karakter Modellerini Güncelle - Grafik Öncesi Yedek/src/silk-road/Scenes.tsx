import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { DriveProp, type DrivePropName } from '../world/DriveProp';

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
const levels = (x: number, z: number) => Math.sin(x * .19 + z * .16) * .46 + Math.cos(z * .17) * .32;

function Block({ at, size, color, turn = 0 }: { at: P; size: P; color: string; turn?: number }) {
  return <mesh position={at} rotation-y={turn}><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={.86} /></mesh>;
}
function Round({ at, size, color }: { at: P; size: P; color: string }) {
  return <mesh position={at} scale={size}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={color} /></mesh>;
}
function Tree({ x, z, cypress = false, fruit = false }: { x: number; z: number; cypress?: boolean; fruit?: boolean }) {
  return <group position={[x, 0, z]}>
    <DriveProp name="pine" size={cypress ? 5.6 : 4.25} fallback={<>
    <mesh position-y={1.2}><cylinderGeometry args={[.13, .23, 2.4, 8]} /><meshStandardMaterial color="#64503a" /></mesh>
    <Round at={[0, cypress ? 3.1 : 2.4, 0]} size={cypress ? [.62, 2.55, .62] : [1.65, 1.25, 1.35]} color={cypress ? '#364b37' : '#536a39'} />
    {!cypress && [-1, 1].map(n => <Round key={n} at={[n * .85, 2.8, -.15]} size={[.94, .9, .92]} color="#687944" />)}
    </>} />
    {fruit && Array.from({ length: 7 }, (_, i) => <Round key={i} at={[Math.sin(i * 2.4) * 1.4, 2.45 + Math.sin(i) * .56, Math.cos(i * 2.4) * 1.16]} size={[.17, .2, .17]} color="#a23935" />)}
  </group>;
}
function Arch({ at, tiled = false, turn = 0 }: { at: P; tiled?: boolean; turn?: number }) {
  const color = tiled ? '#2d7776' : '#b8a080';
  return <group position={at} rotation-y={turn}>
    {[-1, 1].map(side => <group key={side}>
      <Block at={[side * 1.8, 1.6, 0]} size={[.78, 3.2, .8]} color={color} />
      <Block at={[side * 1.8, .22, 0]} size={[1.05, .44, 1.04]} color="#ab9173" />
    </group>)}
    <mesh position={[0, 3.16, 0]}><torusGeometry args={[1.8, .39, 8, 24, Math.PI]} /><meshStandardMaterial color={color} /></mesh>
    {tiled && Array.from({ length: 11 }, (_, i) => <Block key={i} at={[Math.cos(i * Math.PI / 10) * 1.8, 3.16 + Math.sin(i * Math.PI / 10) * 1.8, .4]} size={[.23, .23, .08]} color={i % 2 ? '#d6ae59' : '#b8dad0'} />)}
  </group>;
}
function House({ x, z, i }: { x: number; z: number; i: number }) {
  return <group position={[x, 0, z]}>
    <Block at={[0, 1.6, 0]} size={[4.4, 3.2, 3.8]} color={['#b4a187', '#cbb598', '#9e8e78'][i % 3]} />
    <mesh position-y={3.35} rotation-y={Math.PI / 4}><coneGeometry args={[3.35, 1.25, 4]} /><meshStandardMaterial color="#7d5d4c" /></mesh>
    <Block at={[0, .94, 1.92]} size={[.85, 1.88, .06]} color="#59483c" />
    {[-1, 1].map(n => <Block key={n} at={[n * 1.38, 2.1, 1.93]} size={[.56, .58, .06]} color="#4f4c40" />)}
  </group>;
}
function Fountain({ at, running, onTap }: { at: P; running: boolean; onTap: () => void }) {
  const stream = useRef<T.Mesh>(null);
  useFrame(({ clock }) => { if (stream.current) stream.current.scale.x = 1 + Math.sin(clock.elapsedTime * 9) * .12; });
  return <group position={at} onClick={e => { e.stopPropagation(); onTap(); }}>
    <mesh position-y={.29}><cylinderGeometry args={[2.16, 2.26, .58, 12]} /><meshStandardMaterial color="#bba889" /></mesh>
    <mesh position-y={.59}><cylinderGeometry args={[1.92, 1.92, .036, 24]} /><meshStandardMaterial color="#41848a" metalness={.25} roughness={.24} /></mesh>
    <Block at={[0, 1, 0]} size={[.47, 1.15, .47]} color="#c4af8c" />
    {running && <mesh ref={stream} position-y={1.91}><cylinderGeometry args={[.042, .095, .79, 9]} /><meshStandardMaterial color="#a5e1e4" transparent opacity={.84} /></mesh>}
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
        if (leg) leg.rotation.x = walking ? Math.sin(phase.current * 4 + i + j * Math.PI / 2) * .25 : 0;
      }
    }
  });
  return <group ref={herd}>{Array.from({ length: 7 }, (_, i) => <group key={i} position={road.getPointAt(.15 + i * .103)} onClick={e => { e.stopPropagation(); onTap(); }}>
    <Round at={[0, 1.29, 0]} size={[.43, .49, .91]} color="#795236" />
    <Round at={[0, 1.66, -.28]} size={[.34, .48, .38]} color="#795236" />
    <Round at={[0, 1.66, .27]} size={[.33, .43, .34]} color="#795236" />
    <Block at={[0, 1.38, -.14]} size={[.91, .39, .57]} color={paint[i % 4]} />
    <mesh position={[0, 1.81, .73]} rotation-x={.37}><cylinderGeometry args={[.13, .21, 1.05, 8]} /><meshStandardMaterial color="#795236" /></mesh>
    <Round at={[0, 2.29, 1.02]} size={[.19, .2, .32]} color="#795236" />
    {[-1, 1].flatMap(x => [-1, 1].map(z => <group key={`${x}:${z}`} position={[x * .26, 1.06, z * .56]}><Block at={[0, -.43, 0]} size={[.13, .97, .14]} color="#65432e" /></group>))}
  </group>)}</group>;
}

function Trail() {
  const geometry = useMemo(() => {
    const verts: number[] = [];
    for (let i = 0; i < 90; i++) {
      const edge = (u: number, side: number) => {
        const p = road.getPointAt(u), d = road.getTangentAt(u);
        return [p.x + side * d.z * 1.55, p.y, p.z - side * d.x * 1.55];
      };
      const a = edge(i / 90, -1), b = edge(i / 90, 1), c = edge((i + 1) / 90, -1), d = edge((i + 1) / 90, 1);
      verts.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry}><meshStandardMaterial color="#c8a877" side={T.DoubleSide} /></mesh>;
}

export function SceneContents({ index, enabled, reduced, toggle }: { index: number; enabled: boolean; reduced: boolean; toggle: () => void }) {
  const s = scenes[index], night = index === 4, gardens = [2, 3, 9].includes(index);
  return <>
    <color attach="background" args={[s.sky]} /><fog attach="fog" args={[s.sky, 36, 105]} />
    <hemisphereLight args={[night ? '#a6b5f4' : '#ffebc7', '#70614d', night ? 1.15 : 2.2]} />
    <directionalLight position={[-12, 20, 9]} color={night ? '#b6c6ff' : '#ffdcad'} intensity={night ? .8 : 2.1} />
    <Block at={[0, -.13, 0]} size={[125, .25, 125]} color={s.land} />
    {index <= 1 && <>
      {Array.from({ length: 17 }, (_, i) => {
        const x = (i % 2 ? -1 : 1) * (23 + i % 5 * 5), z = -43 + i * 3.4;
        return <Round key={i} at={[x, levels(x, z) - 3, z]} size={[11 + i % 4, 7 + (i * 7 % 13), 11]} color={(index === 0 ? ['#a0684c', '#9b5e4f', '#785954'] : ['#79847a', '#89908b', '#677a78'])[i % 3]} />;
      })}
      <Trail />
      {index === 0 ? <>
        <Caravan moving={enabled} reduced={reduced} onTap={toggle} />
        {[0, 1, 2].map(i => <group key={i} position={[12 + i * 1.05, 0, 10 + i % 2]}><DriveProp name="feed-sack" size={1} rotation={[0, i * .42, 0]} /></group>)}
      </> : <>
        {[-1, 1].flatMap(side => [0, 1, 2, 3].map(i => <House key={`${side}:${i}`} x={side * (8 + i % 2 * 7)} z={-12 + i * 6} i={i} />))}
        {[-1, 1].flatMap(side => [-17, -7, 7].map((z, i) => <Tree key={`${side}:${z}`} x={side * (19 + i)} z={z} cypress />))}
        <Fountain at={[0, 0, -3]} running={enabled} onTap={toggle} />
      </>}
    </>}
    {gardens && <>
      <Block at={[0, .018, 0]} size={[3.1, .04, 34]} color="#baaa80" />
      <Block at={[0, .02, 0]} size={[35, .043, 2.8]} color="#baaa80" />
      {[-1, 1].flatMap(side => [-13, -7, 6, 12].map((z, i) => <Tree key={`${side}:${z}`} x={side * (index === 9 ? 8 : 6 + i % 2 * 3)} z={z} cypress={index === 9} fruit={index === 3} />))}
      {index !== 3 && <>
        <Block at={[0, .05, 0]} size={[.65, .1, 28]} color="#4e9293" /><Block at={[0, .056, 0]} size={[27, .1, .6]} color="#4e9293" />
        <Fountain at={[0, 0, 0]} running={enabled} onTap={toggle} />
      </>}
      {index === 2 && <group position={[0, 1.37, 0]}><mesh><latheGeometry args={[bowlProfile, 36]} /><meshStandardMaterial color="#2b7e9a" side={T.DoubleSide} /></mesh><mesh rotation-x={Math.PI / 2} position-y={.48}><torusGeometry args={[.804, .035, 8, 36]} /><meshStandardMaterial color="#eac87a" /></mesh></group>}
      {index === 9 && [-5, 0, 5].map(x => <Arch key={x} at={[x, 0, -15]} tiled />)}
    </>}
    {[4, 5, 8].includes(index) && <>
      <Block at={[0, .02, 0]} size={[34, .055, 33]} color={night ? '#777078' : '#c5af8f'} />
      {[-12, -6, 0, 6, 12].map(x => <Arch key={x} at={[x, 0, -12]} tiled={index === 5} />)}
      {[-1, 1].flatMap(side => [-6, 0, 6].map(z => <Arch key={`${side}:${z}`} at={[side * 15, 0, z]} turn={Math.PI / 2} />))}
      {index === 5 && <group position={[0, 0, -7.5]} scale={1.48}><Arch at={[0, 0, 0]} tiled /></group>}
      <Fountain at={[-5.5, 0, 0]} running={enabled} onTap={toggle} /><Tree x={7} z={-4} />
      {night && [-11, -6, 0, 6, 11].map(x => <group key={x} position={[x, 0, -10]}>
        <DriveProp name="lantern-pole" size={3.05} fallback={<Round at={[0, 2.5, 0]} size={[.2, .35, .2]} color="#b78651" />} />
        <pointLight position={[.4, 2.5, .36]} color="#ffb65e" intensity={enabled ? 23 : 0} distance={9} />
      </group>)}
    </>}
    {index === 6 && <>
      <Block at={[0, 3.4, -9]} size={[23, 6.8, .55]} color="#bd9b77" />
      {[-10, 10].map(x => <Block key={x} at={[x, 3.4, -2]} size={[.55, 6.8, 15]} color="#ab8569" />)}
      {[-5, 0, 5].map(x => <Arch key={x} at={[x, 0, -8.5]} tiled />)}
      <group position={[0, 0, -6.4]}><DriveProp name="hearth" size={2.7} /></group>
      <Block at={[0, .028, 0]} size={[10, .06, 12]} color="#943f3a" />
      <Block at={[0, .064, 0]} size={[8.75, .012, 10.65]} color="#b4864c" />
      <Block at={[0, .078, 0]} size={[7.9, .01, 9.9]} color="#893c42" />
      {[4.2, 2.9, 1.5].map((n, i) => <Block key={n} at={[0, .1 + i * .01, 0]} size={[n, .01, n]} turn={Math.PI / 4} color={paint[(i + 1) % 4]} />)}
      {[-7.5, 7.5].map(x => <group key={x}><Block at={[x, .4, -4]} size={[2.15, .8, 6.2]} color="#6f4b3d" /><Block at={[x, .87, -4]} size={[2.1, .24, 6]} color="#914955" /></group>)}
    </>}
    {index === 7 && [-1, 1].flatMap(side => [-12, -5, 2, 9].map((z, i) => <group key={`${side}:${z}`} position={[side * 5.6, 0, z]} rotation-y={side * -Math.PI / 2}>
      <DriveProp name={(['fish-stall', 'clay-stall', 'carpet-stall'] satisfies DrivePropName[])[(i + Number(side > 0)) % 3]} size={4.7} fallback={<>
      <Block at={[0, .65, 0]} size={[4.4, 1.3, 1.3]} color="#835e3f" />
      {[-1, 1].flatMap(x => [-1, 1].map(y => <Block key={`${x}:${y}`} at={[x * 2, 1.45, y * .88]} size={[.13, 2.9, .13]} color="#6d523b" />))}
      {Array.from({ length: 7 }, (_, j) => <Block key={j} at={[(j - 3) * .61, 2.94, 0]} size={[.61, .14, 2.25]} color={j % 2 ? '#e2c69a' : paint[(i + Number(side > 0)) % 4]} />)}
      {[-1, 0, 1].map((x, j) => <Block key={x} at={[x * 1.35, 1.39, .03]} size={[.85, .16, .85]} color={paint[(i + j) % 4]} />)}
      </>} />
    </group>))}
  </>;
}
