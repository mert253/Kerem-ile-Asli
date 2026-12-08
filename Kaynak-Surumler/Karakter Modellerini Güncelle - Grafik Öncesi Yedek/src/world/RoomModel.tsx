import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Html } from './WorldLabel';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { rooms, roomParts, stairFor, floorHeight, type Room } from './roomLayout';
import { SurfaceMaterial, surfaceBaseMaterial, surfaceFor, surfaceMaterial } from './SurfaceMaterial';
import { BatchedMesh, unitBox } from './batching';
import { input } from '../core/input';
import { nightAmount } from './dayCycle';
import { useGame } from '../core/store';
import { DriveProp } from './DriveProp';

function NearbySign({ at, range, children }: { at: [number, number, number]; range: number; children: ReactNode }) {
  const root = useRef<THREE.Group>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const point = new THREE.Vector3();
    const check = () => {
      root.current?.getWorldPosition(point);
      const [x, y, z] = input.position;
      setNear(Math.hypot(point.x - x, point.y - y, point.z - z) < range);
    };
    check();
    const timer = setInterval(check, 300);
    return () => clearInterval(timer);
  }, [range]);
  return <group ref={root} position={at}>{near && <Html center distanceFactor={16} zIndexRange={[4, 0]}>{children}</Html>}</group>;
}

function Box({ at, size, color }: { at: [number, number, number]; size: [number, number, number]; color: string }) {
  const kind = useMemo(() => surfaceFor(color), [color]);
  return <BatchedMesh geometry={unitBox} material={surfaceBaseMaterial(kind)} color={color} fallbackMaterial={surfaceMaterial(color, kind)} position={at} scale={size} castShadow receiveShadow />;
}
function Doorway({ z }: { z: number }) {
  const side = Math.sign(z);
  return <group position-z={z} rotation-y={side < 0 ? Math.PI : 0}>
    {[-1, 1].map(x => <Box key={x} at={[x * 1.85, 1.56, 0]} size={[0.24, 3.12, 0.63]} color="#806b51" />)}
    <Box at={[0, 3.15, 0]} size={[3.94, 0.25, 0.65]} color="#8a7357" />
    <Box at={[0, 0.035, 0]} size={[3.65, 0.07, 0.65]} color="#a5957d" />
    {/* Park the two doors against the façade, leaving the original doorway clear. */}
    {[-1, 1].map(x => <group key={x} position={[x * 2.60, 1.48, 0.31]}>
      <mesh castShadow receiveShadow><boxGeometry args={[1.51, 2.91, 0.18]} /><SurfaceMaterial color="#795639" surface="wood" /></mesh>
      {[-0.72, 0.78].map(y => <Box key={y} at={[0, y, 0.107]} size={[1.4, 0.1, 0.044]} color="#493b30" />)}
      <mesh position={[-x * 0.50, 0, 0.12]}><torusGeometry args={[0.115, 0.021, 6, 14]} /><meshStandardMaterial color="#9b7f4c" metalness={0.63} roughness={0.58} /></mesh>
    </group>)}
  </group>;
}
// Cushions repeat the same few sizes and colours across every room: share geometry and materials.
const cushionGeometries = new Map<string, RoundedBoxGeometry>();
const cushionMaterials = new Map<string, THREE.MeshStandardMaterial>();
function Upholstery({ at, size, color }: { at: [number, number, number]; size: [number, number, number]; color: string }) {
  const key = size.join(',');
  let geometry = cushionGeometries.get(key);
  if (!geometry) cushionGeometries.set(key, geometry = new RoundedBoxGeometry(size[0], size[1], size[2], 2, 0.08));
  let material = cushionMaterials.get(color);
  if (!material) cushionMaterials.set(color, material = new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  return <mesh geometry={geometry} material={material} position={at} castShadow receiveShadow dispose={null} />;
}

// Match the layout's original furniture footprints; keep the aisle clear.
function SleepingResident() {
  const root = useRef<THREE.Group>(null);
  const blanket = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const night = nightAmount(clock.elapsedTime);
    if (root.current) root.current.visible = night > 0.62;
    if (blanket.current && night > 0.62) {
      blanket.current.scale.y = useGame.getState().settings.reducedMotion ? 0.34 : 0.34 + Math.sin(clock.elapsedTime * 2) * 0.025;
    }
  });
  return <group ref={root} visible={false}>
    <mesh position={[-0.48, 1.23, -1.32]} scale={[0.28, 0.21, 0.33]}>
      <sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#be8968" />
    </mesh>
    <mesh position={[-0.48, 1.34, -1.44]} scale={[0.29, 0.15, 0.23]}>
      <sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#4a3226" />
    </mesh>
    <mesh ref={blanket} position={[-0.48, 1.03, 0.06]} scale={[0.54, 0.34, 1.13]}>
      <sphereGeometry args={[1, 14, 8]} />
      <meshStandardMaterial color="#a75850" />
    </mesh>
  </group>;
}

function Furniture({ room }: { room: Room }) {
  const bed = room.use === 'bed';
  const timber = '#71533e';
  return <>
    <group position={[-room.w / 2 + 2.1, 0, -room.d / 2 + 3.2]}>
      {[-1.16, 1.16].flatMap(x => [-1.83, 1.83].map(z =>
        <Box key={`${x}:${z}`} at={[x, 0.32, z]} size={[0.23, 0.64, 0.23]} color={timber} />))}
      <Box at={[0, 0.51, 0]} size={[2.76, 0.33, 4.13]} color={timber} />
      <Box at={[0, 0.83, -1.96]} size={[2.76, 0.97, 0.22]} color="#654631" />
      {[-1.23, 1.23].map(x => <group key={x} position={[x, 0, -1.96]}>
        <Box at={[0, 0.81, 0]} size={[0.21, 1.62, 0.25]} color="#563a29" />
        <mesh position-y={1.67}><sphereGeometry args={[0.14, 10, 8]} /><SurfaceMaterial color="#815938" surface="wood" /></mesh>
      </group>)}
      <Upholstery at={[0, 0.79, 0]} size={[2.63, 0.28, 3.77]} color={bed ? '#d3bea2' : '#69766a'} />
      {bed ? <>
        <SleepingResident />
        {[-0.63, 0.63].map(x => <Upholstery key={x} at={[x, 0.985, -1.29]} size={[1.01, 0.23, 0.65]} color="#e6d7bd" />)}
        <Upholstery at={[0, 0.961, 0.46]} size={[2.52, 0.12, 2.49]} color="#864d48" />
        {[-0.65, -0.47, 1.41, 1.56].map(z => <Box key={z} at={[0, 1.023, z]} size={[2.28, 0.013, 0.04]} color="#c79e65" />)}
        {[-0.72, 0, 0.72].map(x => <mesh key={x} position={[x, 1.033, 0.61]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
          <ringGeometry args={[0.15, 0.2, 4]} /><meshStandardMaterial color="#c9a46d" roughness={0.86} />
        </mesh>)}
      </> : [-1.18, 0, 1.18].map(z => <Upholstery key={z} at={[-0.91, 1.19, z]} size={[0.47, 0.53, 0.92]} color={z ? '#99624e' : '#ac8758'} />)}
    </group>
    <group position={[room.w / 2 - 1.6, 0, -room.d / 2 + 2]}>
      <Box at={[0, 0.52, 0]} size={[1.91, 1.03, 2.19]} color="#7d5b3c" />
      <Upholstery at={[0, 1.08, 0]} size={[2, 0.23, 2.29]} color="#8b6444" />
      {[-0.65, 0.65].map(z => <Box key={z} at={[-0.962, 0.58, z]} size={[0.034, 0.92, 0.09]} color="#493d32" />)}
      <Box at={[-0.984, 0.78, 0]} size={[0.046, 0.23, 0.23]} color="#a38756" />
      {[-0.91, 0.91].flatMap(z => [0.22, 0.42, 0.84].map(y => <mesh key={`${z}:${y}`} position={[-0.986, y, z]}>
        <sphereGeometry args={[0.039, 8, 6]} /><meshStandardMaterial color="#b99a61" metalness={0.55} roughness={0.51} />
      </mesh>))}
      {[-0.92, 0.92].map(z => <Box key={z} at={[0, 1.202, z]} size={[1.9, 0.037, 0.11]} color="#856746" />)}
      <mesh position={[-1.02, 0.69, 0]} rotation-y={Math.PI / 2}>
        <torusGeometry args={[0.12, 0.022, 6, 14]} /><meshStandardMaterial color="#b59254" metalness={0.5} roughness={0.56} />
      </mesh>
    </group>
  </>;
}
const loomFibers = new Float32Array(Array.from({ length: 36 }, (_, i) => {
  const x = -1.54 + i * 3.08 / 35;
  return [x, 0.7, 0.04, x, 2.82, -0.04];
}).flat());
function Loom() {
  const fibers = loomFibers;
  return <group rotation-y={0.24}>
    {[-1.8, 1.8].map(x => <group key={x}>
      <Box at={[x, 1.53, 0]} size={[0.24, 3.06, 0.28]} color="#735039" />
      <Box at={[x, 0.12, 0]} size={[0.42, 0.24, 1.38]} color="#5c4432" />
    </group>)}
    {[0.7, 2.82].map(y => <mesh key={y} position-y={y} rotation-z={Math.PI / 2} castShadow>
      <cylinderGeometry args={[0.14, 0.14, 3.53, 12]} /><SurfaceMaterial color="#986841" surface="wood" />
    </mesh>)}
    <lineSegments>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[fibers, 3]} /></bufferGeometry>
      <lineBasicMaterial color="#e4cfaa" />
    </lineSegments>
    {['#973e46', '#d6ae69', '#496e65', '#d6ae69', '#973e46'].map((color, i) =>
      <mesh key={i} position={[0, 0.85 + i * 0.16, 0.085]}>
        <boxGeometry args={[3.13, 0.16, 0.04]} /><SurfaceMaterial color={color} surface="cloth" />
      </mesh>)}
    <Box at={[0.35, 1.63, 0.21]} size={[0.86, 0.075, 0.14]} color="#b0875b" />
  </group>;
}
// Room lamps share a FIXED pool of point lights. Every light in the scene is evaluated for every lit
// fragment (even at intensity 0), and changing the light count recompiles every material, so rooms
// only register an anchor and the pool moves its lights to the rooms nearest the player.
const lampAnchors = new Set<THREE.Object3D>();
const POOL_SIZE = 2;
const anchorPosition = new THREE.Vector3();
const nearest: { anchor: THREE.Object3D | null; distance: number }[] = Array.from({ length: POOL_SIZE }, () => ({ anchor: null, distance: Infinity }));

function RoomLight() {
  const anchor = useRef<THREE.Object3D>(null);
  useEffect(() => {
    const node = anchor.current;
    if (!node) return;
    lampAnchors.add(node);
    return () => { lampAnchors.delete(node); };
  }, []);
  return <object3D ref={anchor} position={[0, 2.8, 0]} />;
}

export function RoomLightPool() {
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const clock = useRef(0);
  useFrame((_, delta) => {
    clock.current -= delta;
    if (clock.current > 0) return;
    clock.current = 0.25;
    const [x, y, z] = input.position;
    for (const slot of nearest) { slot.anchor = null; slot.distance = Infinity; }
    for (const node of lampAnchors) {
      node.getWorldPosition(anchorPosition);
      const distance = Math.hypot(anchorPosition.x - x, anchorPosition.y - y, anchorPosition.z - z);
      if (distance >= 40) continue; // beyond twice the 15-unit reach: no visible contribution
      for (let i = 0; i < POOL_SIZE; i++) {
        if (distance < nearest[i].distance) {
          for (let k = POOL_SIZE - 1; k > i; k--) { nearest[k].anchor = nearest[k - 1].anchor; nearest[k].distance = nearest[k - 1].distance; }
          nearest[i].anchor = node; nearest[i].distance = distance;
          break;
        }
      }
    }
    for (let i = 0; i < POOL_SIZE; i++) {
      const lamp = lights.current[i];
      if (!lamp) continue;
      const anchor = nearest[i].anchor;
      if (anchor) { anchor.getWorldPosition(lamp.position); lamp.intensity = 5; } else lamp.intensity = 0;
    }
  });
  return <>{Array.from({ length: POOL_SIZE }, (_, i) =>
    <pointLight key={i} ref={light => { lights.current[i] = light; }} color="#ffddb1" intensity={0} distance={15} decay={2} />)}</>;
}
function RoomFurnishings({ room }: { room: Room }) {
  return <group>
    {Array.from({ length: room.levels || 1 }, (_, level) => <group key={level} position={[0, level * floorHeight, 0]}>
      <Furniture room={room} />
      {room.id === 'hal-wedding' && <group position={[-3.9, 0, -room.d / 2 + 4.8]}><Loom /></group>}
      <Box at={[0, 0.015, 0]} size={[room.w * 0.52, 0.03, room.d * 0.6]} color="#854d49" />
      {[-1, 1].map(side => <Box key={side} at={[side * room.w * 0.24, 0.035, 0]} size={[0.15, 0.01, room.d * 0.57]} color="#d7b570" />)}
      <group position={[room.w / 2 - 1.05, 0, 0]} rotation-y={-Math.PI / 2}>
        <DriveProp name="lantern-pole" size={2.55} fallback={<mesh position-y={2.4}><octahedronGeometry args={[0.22]} /><meshStandardMaterial color="#e4bd6d" emissive="#b37732" emissiveIntensity={0.8} /></mesh>} />
      </group>
      <RoomLight />
      {room.use === 'map' && <group position={[-room.w / 2 + 2.1, 1.05, -room.d / 2 + 3.2]}>
        <Box at={[0, 0, 0]} size={[2.4, 0.07, 3.3]} color="#e2d2a2" />
        {[-0.7, 0, 0.7].map(x => <Box key={x} at={[x, 0.05, 0]} size={[0.045, 0.015, 3]} color="#87754f" />)}
      </group>}
      {room.use === 'music' && <group position={[-room.w / 2 + 2, 1.1, -room.d / 2 + 3]}>
        <mesh rotation={[0, 0, -0.3]}><sphereGeometry args={[0.5, 8, 6]} /><meshStandardMaterial color="#b17a47" /></mesh>
        <Box at={[0.25, 0.85, 0]} size={[0.13, 1.6, 0.13]} color="#705037" />
      </group>}
      {(room.use === 'store' || room.use === 'stable') && [0, 1, 2].map(i =>
        <Box key={i} at={[room.w / 2 - 2, 0.45, i * 2.1 - 1]} size={[2.2, 0.9, 1.7]} color={room.use === 'stable' ? '#b59b5b' : '#947248'} />)}
      {room.use === 'shop' && <group position={[room.w / 2 - 2, 1.4, 0]}>
        <Box at={[0, 0, 0]} size={[1.7, 0.1, 4]} color="#8c7053" />
        {[0, 1, 2, 3].map(i => <mesh key={i} position={[0, 0.25, i - 1.5]}><cylinderGeometry args={[0.18, 0.22, 0.4, 8]} /><meshStandardMaterial color={i % 2 ? '#739990' : '#e0caa6'} /></mesh>)}
      </group>}
    </group>)}
  </group>;
}
export function RoomModel({ variant }: { variant?: string }) {
  const room = rooms.find(item => item.id === variant);
  if (!room) return null;
  const stair = stairFor(room);
  const count = 28;
  const length = stair.start - stair.end;
  return <group name={`room:${room.id}`}>
    {roomParts(room).map((part, i) => part.kind !== 'furniture' && <Box key={i} at={[part.x, part.y, part.z]} size={[part.w, part.h, part.d]} color={part.color} />)}
    {[-1, 1].map(side => <group key={side} position={[side * (room.w / 2 - 0.46), 0, room.d / 2 + 0.27]}>
      <Box at={[0, 0.34, 0]} size={[0.84, 0.68, 0.15]} color="#9d8b73" />
      <Box at={[0, 2.02, 0]} size={[0.48, 3.08, 0.13]} color="#b49c7f" />
    </group>)}
    <RoomFurnishings room={room} />
    {!room.embedded && <><Doorway z={room.d / 2} /><Doorway z={-room.d / 2} /></>}
    {room.id === 'road-inn' && <group position={[0, 0, room.d / 2 + 0.55]}>
      {[-1, 1].map(side => <group key={side}>
        <Box at={[side * 2.35, 2.1, 0]} size={[0.62, 4.2, 0.55]} color="#aa8b64" />
        <Box at={[side * 2.35, 0.24, 0]} size={[0.92, 0.48, 0.82]} color="#876a4e" />
        <Box at={[side * 3.45, 2.6, -0.14]} size={[1.05, 1.28, 0.2]} color="#537b76" />
      </group>)}
      <mesh position={[0, 3.7, 0]} castShadow receiveShadow>
        <torusGeometry args={[2.3, 0.31, 8, 28, Math.PI]} /><SurfaceMaterial color="#cfb48c" />
      </mesh>
      <Box at={[0, 6.3, 0]} size={[5.8, 0.28, 0.62]} color="#946e4d" />
      <Box at={[0, 6.15, 0.3]} size={[4.5, 0.12, 0.08]} color="#527f77" />
    </group>}
    <Box at={[0, 3.1, room.d / 2 + 0.29]} size={[4.8, 0.16, 0.18]} color="#4e7c76" />
    {!room.embedded && [-1, 1].map(side => <group key={`trim:${side}`}>
      <Box at={[side * (room.w / 2 - 0.85), 0.39, room.d / 2 + 0.25]} size={[0.9, 0.78, 0.15]} color="#aa9277" />
      {[-0.27, 0.27].map(dx => <Box key={dx} at={[side * room.w * 0.28 + dx, 2.32, room.d / 2 + 0.26]} size={[0.07, 0.8, 0.09]} color="#9b7555" />)}
      <Box at={[side * room.w * 0.28, 2.32, room.d / 2 + 0.25]} size={[0.62, 0.85, 0.08]} color="#4c5143" />
      <Box at={[side * room.w * 0.28, 1.85, room.d / 2 + 0.31]} size={[0.83, 0.12, 0.24]} color="#d4be9d" />
    </group>)}
    <NearbySign at={[0, 3.7, room.d / 2 + 0.35]} range={24}>
      <span className="pointer-events-none whitespace-nowrap rounded border border-[#c4a66c] bg-[#2b3028] px-3 py-1.5 text-sm text-[#f8e7c8]">{room.name}</span>
    </NearbySign>
    {(room.levels || 1) > 1 && <>
      {Array.from({ length: count }, (_, i) => {
        const rise = floorHeight * (i + 1) / count;
        const z = stair.start - (i + 0.5) * length / count;
        return <group key={i}>
          <Box at={[stair.x, rise / 2, z]} size={[stair.w, rise, length / count + 0.015]} color={i % 2 ? '#a89175' : '#b59f80'} />
          <Box at={[stair.x, rise - 0.023, z]} size={[stair.w + 0.035, 0.046, length / count + 0.052]} color="#c8b598" />
        </group>;
      })}
      <group position={[stair.x + stair.w / 2 + 0.18, floorHeight / 2 + 1.05, (stair.start + stair.end) / 2]} rotation-x={Math.atan2(floorHeight, length)}>
        <Box at={[0, 0, 0]} size={[0.21, 0.19, Math.hypot(length, floorHeight)]} color="#795c43" />
      </group>
      <NearbySign at={[stair.x, 1.8, stair.start + 1]} range={13}>
        <span className="pointer-events-none whitespace-nowrap rounded bg-[#2b3028] px-2 py-1 text-sm text-[#f8e7c8]">Üst kat ↑ · {room.upper}</span>
      </NearbySign>
      {[-1, 1].map(side => <Box key={side} at={[side * 2.1, floorHeight + 2.2, room.d / 2 + 0.3]} size={[0.17, 2.5, 0.22]} color="#795f43" />)}
      <Box at={[0, floorHeight + 1.24, room.d / 2 + 0.09]} size={[3.88, 0.13, 0.66]} color="#c4ad8a" />
    </>}
  </group>;
}
