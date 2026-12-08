import { createContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../core/store';
import { exchangeDone, inventory, itemOffset, itemSide, transferProgress, useTransfer, type Item } from '../quest/carry';
import { characterScale } from '../player/characterScale';
import { DriveProp } from './DriveProp';

export const CarryPose = createContext({ left: 0, right: 0 });
const hands = new Map<string, THREE.Vector3>();
const sideFor = (actor: string, item: Item) => (actor === 'player' ? 1 : -1) * itemSide(item);
const key = (actor: string, item: Item) => `${actor}:${sideFor(actor, item)}`;
const smooth = (t: number) => THREE.MathUtils.smoothstep(t, 0, 1);

function HandProp({ item }: { item: Item }) {
  const fallback = <BuiltHandProp item={item} />;
  if (item === 'bag') return <group position-y={-0.18}><DriveProp name="bag" size={0.46} grounded={false} fallback={<group position-y={0.18}>{fallback}</group>} /></group>;
  if (item === 'map') return <DriveProp name="map" size={0.38} grounded={false} rotation={[0, 0, -0.42]} fallback={fallback} />;
  if (item === 'apple' || item === 'quince') return <group position-y={-0.18}><DriveProp name="sapling" size={0.58} fallback={<group position-y={0.18}>{fallback}</group>} /></group>;
  if (item.startsWith('flower')) return <DriveProp name="flowers" size={0.28} fallback={fallback} />;
  return fallback;
}

function BuiltHandProp({ item }: { item: Item }) {
  if (item === 'apple' || item === 'quince') return <group>
    <mesh position-y={-0.095} castShadow><cylinderGeometry args={[0.095, 0.065, 0.19, 12]} /><meshStandardMaterial color={item === 'apple' ? '#a75c42' : '#8e6749'} roughness={0.94} /></mesh>
    <mesh position-y={0.19}><cylinderGeometry args={[0.009, 0.016, 0.42, 8]} /><meshStandardMaterial color="#775438" /></mesh>
    <mesh position-y={-0.009} rotation-x={-Math.PI / 2}><circleGeometry args={[0.087, 14]} /><meshStandardMaterial color="#443225" roughness={1} /></mesh>
    <mesh position-y={-0.003} rotation-x={Math.PI / 2}><torusGeometry args={[0.09, 0.009, 6, 18]} /><meshStandardMaterial color="#ae7456" roughness={0.95} /></mesh>
    {[0, 1, 2, 3].map(i => <mesh key={i} position={[(i % 2 ? -1 : 1) * 0.065, 0.12 + i * 0.085, 0]} rotation-z={(i % 2 ? -1 : 1) * 0.46} scale={[0.083, 0.019, 0.038]}><sphereGeometry args={[1, 10, 6]} /><meshStandardMaterial color={item === 'apple' ? '#51733d' : '#758249'} /></mesh>)}
  </group>;
  if (item === 'bag') return <group>
    <mesh rotation-y={Math.PI / 2}><torusGeometry args={[0.11, 0.021, 8, 16]} /><meshStandardMaterial color="#8f7352" /></mesh>
    <mesh position-y={-0.24} scale={[0.22, 0.17, 0.145]} castShadow><sphereGeometry args={[1, 18, 12]} /><meshStandardMaterial color="#775537" roughness={1} /></mesh>
    <mesh position={[0, -0.17, 0.07]} rotation-x={-0.27} scale={[0.202, 0.081, 0.096]} castShadow><sphereGeometry args={[1, 18, 12]} /><meshStandardMaterial color="#936d4a" roughness={0.88} /></mesh>
    <mesh position={[0, -0.19, 0.153]}><boxGeometry args={[0.03, 0.105, 0.016]} /><meshStandardMaterial color="#57402d" /></mesh>
    <mesh position={[0, -0.224, 0.167]}><torusGeometry args={[0.027, 0.006, 6, 8]} /><meshStandardMaterial color="#a78b50" roughness={0.48} metalness={0.58} /></mesh>
    {[-1, 1].flatMap(side => [0, 1, 2, 3].map(i => <mesh key={`${side}:${i}`} position={[side * (0.112 + i * 0.017), -0.224 - i * 0.023, 0.126 - i * 0.011]} rotation-z={side * 0.64}><boxGeometry args={[0.008, 0.013, 0.004]} /><meshStandardMaterial color="#c1a881" /></mesh>))}
  </group>;
  if (item === 'map') return <group rotation-z={-0.42}>
    <mesh castShadow><cylinderGeometry args={[0.047, 0.05, 0.34, 16]} /><meshStandardMaterial color="#d6b888" roughness={0.95} /></mesh>
    {[-0.017, 0.017].map(y => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}><torusGeometry args={[0.047, 0.004, 5, 16]} /><meshStandardMaterial color="#935741" /></mesh>)}
    <mesh position={[0, 0.171, 0]} rotation-x={-Math.PI / 2}><torusGeometry args={[0.031, 0.003, 5, 14]} /><meshStandardMaterial color="#ad8c5e" /></mesh>
  </group>;
  return <group>
    <mesh position-y={0.075}><cylinderGeometry args={[0.009, 0.012, 0.32, 7]} /><meshStandardMaterial color="#547040" /></mesh>
    {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[Math.cos(i * 1.257) * 0.033, 0.245, Math.sin(i * 1.257) * 0.033]} scale={[0.033, 0.014, 0.032]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={item === 'flower1' ? '#ac5368' : item === 'flower2' ? '#d1a34e' : '#9680b3'} /></mesh>)}
  </group>;
}

export function CarryActor({ actor, children }: { actor: string; children: ReactNode }) {
  const root = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const pose = useMemo(() => ({ left: 0, right: 0 }), []);
  const anchors = useMemo(() => [new THREE.Vector3(), new THREE.Vector3()], []);
  const held = useGame(state => actor === 'player' ? inventory(state).join(',') :
    state.scene < 0 && (actor === 'apple' || actor === 'quince') && exchangeDone(state, actor) ? actor : '');
  const transfer = useTransfer(state => state.current);
  const items = (held ? held.split(',') as Item[] : []).filter(item => transfer?.id !== actor && !(actor === 'player' && transfer?.mode === 'give' && transfer.items.includes(item)));
  const handKeys = useMemo(() => [`${actor}:-1`, `${actor}:1`], [actor]);
  useEffect(() => () => { for (const handKey of handKeys) hands.delete(handKey); }, [handKeys]);
  useFrame(() => {
    if (!root.current) return;
    const t = useTransfer.getState().current;
    const p = t ? transferProgress(t) : 0;
    for (let index = 0; index < 2; index++) {
      const side = index === 0 ? -1 : 1;
      const prop = (index === 0 ? left : right).current;
      if (!prop) continue;
      let has = false, offered = false;
      for (let i = 0; i < items.length; i++) if (sideFor(actor, items[i]) === side) { has = true; break; }
      if (t && (actor === 'player' || (actor === t.id && t.mode === 'give'))) {
        for (let i = 0; i < t.items.length; i++) if (sideFor(actor, t.items[i]) === side) { offered = true; break; }
      }
      const reach = offered ? Math.sin(Math.PI * p) * 0.7 + 0.3 * smooth(p * 3) : has ? 0.42 : 0;
      if (side < 0) pose.left = reach; else pose.right = reach;
      prop.position.set(side * (0.34 - reach * 0.073), 0.66 + reach * 0.22, 0.025 + reach * 0.48);
      prop.getWorldPosition(anchors[index]);
      hands.set(handKeys[index], anchors[index]);
    }
  }, -1);
  return <group ref={root} scale={characterScale}><CarryPose.Provider value={pose}>{children}</CarryPose.Provider>
    {[-1, 1].map(side => <group key={side} ref={side < 0 ? left : right}>
      {items.filter(item => sideFor(actor, item) === side).map(item => <group key={item} position-x={itemOffset(item)}><HandProp item={item} /></group>)}
    </group>)}
  </group>;
}

function MovingProp({ item }: { item: Item }) {
  const root = useRef<THREE.Group>(null);
  const ground = useMemo(() => new THREE.Vector3(), []);
  const fallback = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = useTransfer.getState().current;
    if (!root.current || !t) return;
    const p = transferProgress(t);
    const isPlant = t.id === 'saplings';
    ground.set(t.target[0] + (isPlant ? -0.65 - itemSide(item) * 0.26 : itemOffset(item)),
      t.target[1] + (isPlant ? 0.24 : item.startsWith('flower') ? 0.32 : 0.55), t.target[2] + (isPlant ? 0.35 : 0));
    fallback.set(t.target[0] + 1, t.target[1] + 0.9, t.target[2]);
    const player = hands.get(key('player', item)) ?? ground;
    const recipient = hands.get(key(t.id, item)) ?? fallback;
    root.current.position.lerpVectors(t.mode === 'take' ? ground : player, t.mode === 'take' ? player : recipient,
      t.mode === 'give' ? smooth((p - 0.24) / 0.53) : smooth((p - 0.09) / 0.76));
    root.current.position.y += Math.sin(p * Math.PI) * 0.12;
  });
  return <group ref={root} scale={characterScale}><HandProp item={item} /></group>;
}

export function TransferProps() {
  const transfer = useTransfer(state => state.current);
  return transfer ? <group key={transfer.id}>{transfer.items.map(item => <MovingProp key={item} item={item} />)}</group> : null;
}
