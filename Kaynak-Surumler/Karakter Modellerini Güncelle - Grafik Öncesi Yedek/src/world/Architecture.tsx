import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoomModel } from './RoomModel';
import { SurfaceMaterial, surfaceBaseMaterial, surfaceFor, surfaceMaterial } from './SurfaceMaterial';
import { BatchedMesh, unitBox } from './batching';

export function Block({ at, size, color = '#d4bd97' }: {
  at: [number, number, number]; size: [number, number, number]; color?: string;
}) {
  const kind = useMemo(() => surfaceFor(color), [color]);
  return <BatchedMesh geometry={unitBox} material={surfaceBaseMaterial(kind)} color={color} fallbackMaterial={surfaceMaterial(color, kind)} position={at} scale={size} castShadow receiveShadow />;
}

let archGeometry: THREE.ExtrudeGeometry | null = null;
function sharedArchGeometry() {
  if (archGeometry) return archGeometry;
  const shape = new THREE.Shape();
  shape.moveTo(-1.2, 0); shape.lineTo(-1.2, 2.1);
  shape.quadraticCurveTo(-1.2, 3.2, 0, 3.7);
  shape.quadraticCurveTo(1.2, 3.2, 1.2, 2.1);
  shape.lineTo(1.2, 0); shape.lineTo(0.87, 0); shape.lineTo(0.87, 2.1);
  shape.quadraticCurveTo(0.87, 2.9, 0, 3.3);
  shape.quadraticCurveTo(-0.87, 2.9, -0.87, 2.1);
  shape.lineTo(-0.87, 0); shape.closePath();
  archGeometry = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true,
    bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2, curveSegments: 14 });
  return archGeometry;
}

export function ArchModel({ color = '#e6d2ac' }: { color?: string }) {
  const kind = useMemo(() => surfaceFor(color), [color]);
  return <BatchedMesh geometry={sharedArchGeometry()} material={surfaceBaseMaterial(kind)} color={color} fallbackMaterial={surfaceMaterial(color, kind)} castShadow receiveShadow />;
}

export function DomeModel() {
  return <group>
    <mesh><cylinderGeometry args={[1, 1, 0.35, 16]} /><meshStandardMaterial color="#2d7777" /></mesh>
    <mesh position={[0, 0.15, 0]} scale={[1, 1.2, 1]} castShadow>
      <sphereGeometry args={[1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshPhysicalMaterial color="#428f88" roughness={0.28} metalness={0.22} clearcoat={0.6} />
    </mesh>
    <mesh position={[0, 1.5, 0]}><coneGeometry args={[0.035, 0.5, 6]} /><meshStandardMaterial color="#c9a75c" metalness={0.5} roughness={0.4} /></mesh>
    {[-0.1, 0, 0.1].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[1.01, 0.012, 3, 24]} /><meshStandardMaterial color="#d9bc75" />
    </mesh>)}
  </group>;
}

function Lattice({ x, z, y = 3 }: { x: number; z: number; y?: number }) {
  return <group position={[x, y, z]}>
    <Block at={[0, 0, 0]} size={[2.3, 3.7, 0.12]} color="#314e4a" />
    {[-0.7, 0, 0.7].map(dx => <Block key={dx} at={[dx, 0, 0.1]} size={[0.055, 3.6, 0.07]} color="#c7b185" />)}
    {[-1.2, -0.4, 0.4, 1.2].map(dy => <Block key={dy} at={[0, dy, 0.1]} size={[2.3, 0.055, 0.07]} color="#c7b185" />)}
  </group>;
}

function palaceTiles() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#285e61';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#c9aa68';
  for (const y of [4, 58]) ctx.fillRect(0, y, 256, 2);
  for (let x = 16; x < 256; x += 32) {
    ctx.fillStyle = '#a5cdc2';
    ctx.beginPath();
    ctx.moveTo(x, 9); ctx.lineTo(x + 14, 32); ctx.lineTo(x, 55); ctx.lineTo(x - 14, 32);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#356b70';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, r = i % 2 ? 4 : 10;
      ctx.lineTo(x + Math.cos(a) * r, 32 + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#efcc82';
    ctx.fillRect(x - 2, 30, 4, 4);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 2;
  return texture;
}

function TilePanel({ at, size, tiles }: {
  at: [number, number, number]; size: [number, number]; tiles: THREE.CanvasTexture | null;
}) {
  const [width, height] = size;
  const geometry = useMemo(() => {
    const panel = new THREE.PlaneGeometry(width, height);
    const uv = panel.attributes.uv;
    const repeats = Math.max(1, Math.round(width / (height * 4)));
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * repeats);
    return panel;
  }, [width, height]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh position={at} geometry={geometry} receiveShadow>
    <meshStandardMaterial map={tiles} color={tiles ? '#fff7e7' : '#427a78'} roughness={0.68} />
  </mesh>;
}

export function PalaceModel() {
  const tiles = useMemo(palaceTiles, []);
  useEffect(() => () => tiles?.dispose(), [tiles]);
  return <group>
    {[-1, 1].map(side => <group key={side}>
      <group position={[side * 10, 0, 0]}><RoomModel variant={side < 0 ? 'isf-divan' : 'isf-music'} /></group>
      <Block at={[side * 10, 8.5, 0]} size={[14.5, 0.55, 13]} />
      {[-6.15, 6.15].map(z => <group key={z} rotation={[0, z < 0 ? Math.PI : 0, 0]}>
        {[6, 10, 14].map(x => <group key={x}>
          {x !== 10 && <Lattice x={side * x} z={6.15} />}
          <group position={[side * x, 0.12, 6.3]} scale={1.35}><ArchModel /></group>
        </group>)}
        <Block at={[side * 10, 7.65, 6.18]} size={[14, 0.4, 0.18]} color="#3b817b" />
        <TilePanel at={[side * 10, 7.65, 6.28]} size={[13.85, 0.35]} tiles={tiles} />
        {Array.from({ length: 9 }, (_, i) => <Block key={i} at={[side * 10 - 6 + i * 1.5, 8.9, 6.1]} size={[0.65, 0.5, 0.7]} />)}
      </group>)}
      <group position={[side * 22, 0, 1]}>
        <mesh position={[0, 7.5, 0]} castShadow><cylinderGeometry args={[1.2, 1.5, 15, 10]} /><meshStandardMaterial color="#d7bd94" /></mesh>
        {[4, 10.5, 12.5].map(y => <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[1.6, 1.6, 0.45, 10]} /><meshStandardMaterial color={y === 10.5 ? '#397b78' : '#dfcba6'} />
        </mesh>)}
        <group position={[0, 15, 0]} scale={1.4}><DomeModel /></group>
      </group>
    </group>)}
    <Block at={[0, 9.2, 4.8]} size={[6, 5.6, 2.4]} color="#d9bd96" />
    <TilePanel at={[0, 10.15, 6.015]} size={[5.25, 1.31]} tiles={tiles} />
    {[-1, 1].map(side => <Block key={side} at={[side * 2.75, 10.15, 6.04]} size={[0.13, 1.6, 0.12]} color="#e4c389" />)}
    <Block at={[0, 8.5, -0.5]} size={[6, 0.55, 11]} color="#d8c4a0" />
    <Block at={[0, 6.7, -5.2]} size={[6, 3, 1.6]} color="#d9bd96" />
    <group position={[0, 0, 6.25]} scale={2.3}><ArchModel color="#477f7a" /></group>
    <group position={[0, 0, -6.2]} scale={2.1}><ArchModel /></group>
    <Block at={[0, 12.1, 2]} size={[7.6, 0.5, 9]} />
    <group position={[0, 12.8, 0]} scale={5.1}><DomeModel /></group>
    <Block at={[0, 0.025, 0]} size={[4.4, 0.04, 11.5]} color="#783b36" />
    {[-1.95, 1.95].map(x => <Block key={x} at={[x, 0.05, 0]} size={[0.1, 0.02, 11.5]} color="#c8a76c" />)}
    <mesh position={[0, 5.3, 0]}><octahedronGeometry args={[0.5]} /><meshStandardMaterial color="#e4bd70" emissive="#b0792b" emissiveIntensity={0.7} /></mesh>
    <Block at={[0, 6.6, 0]} size={[0.05, 2, 0.05]} color="#6d5639" />
  </group>;
}

export function PavilionModel() {
  return <group>
    <Block at={[0, 6.2, 0]} size={[22, 0.6, 13]} />
    <Block at={[0, 5.8, 0]} size={[21.5, 0.2, 12.5]} color="#3c7e76" />
    <group position={[0, 7, 0]} scale={3}><DomeModel /></group>
    {[-5.5, 5.5].map(z => <group key={z}>
      {[-9, -4.5, 0, 4.5, 9].map(x => <group key={x}>
        <Block at={[x, 2.8, z]} size={[0.6, 5.6, 0.6]} />
        <Block at={[x, 0.2, z]} size={[0.9, 0.4, 0.9]} color="#eadabb" />
      </group>)}
      {[-6.75, -2.25, 2.25, 6.75].map(x => <group key={x} position={[x, 0, z]} scale={[1.75, 1.55, 1]}>
        <ArchModel />
      </group>)}
    </group>)}
    <Block at={[0, 0.025, 0]} size={[15, 0.04, 7]} color="#9b5d46" />
    {[-3, 3].map(z => <Block key={z} at={[0, 0.05, z]} size={[14, 0.02, 0.15]} color="#c9ac70" />)}
  </group>;
}

export function HouseModel({ color = '#c3b08e' }: { color?: string }) {
  return <group>
    <Block at={[0, 4, 0]} size={[14, 8, 11]} color={color} />
    <Block at={[0, 8, 0]} size={[14.8, 0.5, 11.8]} color="#e0ccaa" />
    <mesh position={[0, 1.7, 5.56]} castShadow><boxGeometry args={[1.8, 3.4, 0.12]} /><SurfaceMaterial color="#705037" surface="wood" /></mesh>
    {[-1, 1].map(side => <Block key={side} at={[side * 1.03, 1.74, 5.65]} size={[0.28, 3.48, 0.27]} color="#a28a6d" />)}
    <Block at={[0, 3.55, 5.66]} size={[2.38, 0.29, 0.31]} color="#d4b997" />
    <Block at={[0, 0.17, 5.72]} size={[2.65, 0.34, 0.52]} color="#a9977d" />
    <mesh position={[0.56, 1.57, 5.66]}><torusGeometry args={[0.11, 0.023, 6, 12]} /><meshStandardMaterial color="#a18450" metalness={0.6} roughness={0.56} /></mesh>
    {[-3.7, 3.7].map(x => <group key={x}>
      <Block at={[x, 6.28, 5.56]} size={[1.52, 1.13, 0.09]} color="#514337" />
      {[-0.44, 0, 0.44].map(dx => <Block key={dx} at={[x + dx, 6.28, 5.65]} size={[0.11, 1.14, 0.12]} color="#a88e6d" />)}
      <Block at={[x, 5.68, 5.69]} size={[1.86, 0.18, 0.42]} color="#d5bea0" />
    </group>)}
    {[-4.5, 4.5].map(x => <Lattice key={x} x={x} z={5.57} y={4} />)}
    {[-1, 1].map(side => <group key={side}>
      <Block at={[side * 6.85, 8.5, 0]} size={[0.42, 0.56, 11.42]} color="#d3bc98" />
      <Block at={[0, 8.5, side * 5.5]} size={[13.28, 0.56, 0.42]} color="#d3bc98" />
    </group>)}
  </group>;
}
