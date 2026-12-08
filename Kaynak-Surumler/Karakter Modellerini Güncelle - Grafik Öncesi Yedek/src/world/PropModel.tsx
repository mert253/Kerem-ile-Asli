import * as THREE from 'three';
import { Block } from './Architecture';
import type { AssetOptions } from './Asset';
import { FountainWater } from './FountainWater';
import { SurfaceMaterial } from './SurfaceMaterial';
import { TreeModel } from './Trees';
import { WeddingDress } from './WeddingDress';
import { DriveProp } from './DriveProp';
const vesselProfile = [
  [0, 0.025], [0.23, 0.025], [0.29, 0.06], [0.30, 0.14], [0.40, 0.26],
  [0.44, 0.43], [0.41, 0.58], [0.34, 0.68], [0.25, 0.74], [0.24, 0.84],
  [0.28, 0.87], [0.28, 0.91], [0.217, 0.91], [0.207, 0.83], [0.20, 0.73],
  [0.29, 0.64], [0.35, 0.58], [0.382, 0.43], [0.34, 0.27], [0.20, 0.12], [0, 0.12],
].map(([x, y]) => new THREE.Vector2(x, y));

export function PropModel({ kind, color, variant }: AssetOptions & { kind: string }) {
  if (kind === 'tree') return <TreeModel tall={variant !== 'leafy'} />;
  if (kind === 'rock') return <mesh castShadow receiveShadow><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={color || '#a6a18d'} flatShading roughness={1} /></mesh>;
  if (kind === 'lantern') return <group>
    <Block at={[0, 0.12, 0]} size={[0.5, 0.12, 0.5]} color="#57452b" />
    <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.2, 0.28, 0.8, 6]} /><meshStandardMaterial color="#ffd68b" emissive="#f6af49" emissiveIntensity={1.2} /></mesh>
    <mesh position={[0, 1.05, 0]}><coneGeometry args={[0.35, 0.3, 6]} /><meshStandardMaterial color="#665034" /></mesh>
  </group>;
  if (kind === 'pot') return <group>
    <mesh castShadow receiveShadow><latheGeometry args={[vesselProfile, 28]} /><meshStandardMaterial color={color || '#ad7150'} roughness={0.78} /></mesh>
    {[0.4, 0.46].map(y => <mesh key={y} position-y={y} rotation-x={Math.PI / 2}><torusGeometry args={[0.435, 0.007, 4, 28]} /><meshStandardMaterial color="#795841" roughness={0.92} /></mesh>)}
  </group>;
  if (kind === 'fountain') return <group>
    <mesh receiveShadow><cylinderGeometry args={[3.78, 4, 0.4, 40]} /><SurfaceMaterial color="#c6b090" surface="stone" /></mesh>
    {[0.08, 0.26].map((y, i) => <mesh key={y} position-y={y} rotation-x={Math.PI / 2} castShadow receiveShadow>
      <torusGeometry args={[i ? 3.54 : 3.8, i ? 0.16 : 0.095, 7, 56]} /><meshStandardMaterial color={i ? '#d9c3a1' : '#a59478'} roughness={0.85} />
    </mesh>)}
    <FountainWater />
    <mesh position-y={0.79} castShadow><cylinderGeometry args={[0.31, 0.55, 1.55, 20]} /><SurfaceMaterial color="#c9b696" surface="stone" /></mesh>
    <mesh position-y={1.55} castShadow receiveShadow><cylinderGeometry args={[1.14, 0.33, 0.34, 36]} /><meshStandardMaterial color="#d9c5a2" roughness={0.67} /></mesh>
    <mesh position-y={1.72} rotation-x={Math.PI / 2}><torusGeometry args={[1.12, 0.067, 7, 44]} /><meshStandardMaterial color="#e0c9a8" roughness={0.74} /></mesh>
    <mesh position-y={1.724} rotation-x={-Math.PI / 2}><circleGeometry args={[1.07, 36]} /><meshStandardMaterial color="#62918a" roughness={0.23} /></mesh>
    <mesh position-y={1.79}><cylinderGeometry args={[0.092, 0.19, 0.19, 14]} /><meshStandardMaterial color="#9b754b" metalness={0.46} roughness={0.47} /></mesh>
  </group>;
  if (kind === 'stall') return <group>
    <Block at={[0, 0.65, 0]} size={[5.4, 1.3, 2.6]} color="#886442" />
    <Block at={[0, 1.29, 0]} size={[5.57, 0.16, 2.76]} color="#a47c53" />
    {[-1.72, 0, 1.72].map(x => <group key={x}>
      <Block at={[x, 0.64, 1.315]} size={[1.54, 0.87, 0.055]} color="#6e5039" />
      <Block at={[x, 0.64, 1.357]} size={[1.35, 0.67, 0.055]} color="#9b734d" />
      <Block at={[x, 1.37, 0.73]} size={[1.13, 0.046, 0.74]} color="#8f4a48" />
    </group>)}
    <group position={[0, 3.5, 0.1]} rotation-x={0.16}>
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} position-x={(i - 3) * 0.93} castShadow>
        <boxGeometry args={[0.93, 0.07, 4.5]} /><SurfaceMaterial surface="cloth" color={i % 2 ? '#ceb08a' : color || '#8c4941'} />
      </mesh>)}
      <Block at={[0, -0.14, 2.23]} size={[6.5, 0.23, 0.05]} color={color || '#8c4941'} />
    </group>
    {[-1.8, 1.8].map(z => {
      const top = z > 0 ? 3.21 : 3.79;
      return <group key={z}>
        {[-2.8, 2.8].map(x => <Block key={x} at={[x, top / 2, z]} size={[0.15, top, 0.15]} color="#695035" />)}
        <Block at={[0, top - 0.06, z]} size={[5.78, 0.13, 0.15]} color="#79563a" />
      </group>;
    })}
    {variant === 'textile' ? <>
      {['#98484a', '#d6ab61', '#507877', '#604e76', '#bb755a'].map((dye, i) => <group key={dye} position={[-1.88 + i * 0.94, 1.61, -0.13]}>
        <mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.23, 0.23, 1.38, 14]} /><SurfaceMaterial color={dye} surface="cloth" /></mesh>
        <mesh position-z={0.698}><torusGeometry args={[0.138, 0.026, 6, 16]} /><meshStandardMaterial color="#ddbc8a" /></mesh>
      </group>)}
      {[-1.54, 1.54].map((x, i) => <group key={x} position={[x, 1.07, 1.4]}>
        <mesh><boxGeometry args={[1.01, 0.65, 0.044]} /><SurfaceMaterial color={i ? '#476e65' : '#923d40'} surface="cloth" /></mesh>
        {[-0.24, 0.24].map(y => <Block key={y} at={[0, y, 0.027]} size={[0.98, 0.055, 0.012]} color="#d7ae73" />)}
        <mesh position-z={0.029} rotation-z={Math.PI / 4}><ringGeometry args={[0.106, 0.15, 4]} /><meshStandardMaterial color="#e3c08b" /></mesh>
      </group>)}
    </> : <>
    {[0, 1, 2].map(i => <group key={i} position={[-1.7 + i * 1.6, 1.3, 0]} scale={0.6}><PropModel kind="pot" color={['#bc985c', '#477f78', '#a35b45'][i]} /></group>)}
    {[-1.5, 1.5].map((x, j) => <group key={x} position={[x, 1.46, 0.76]}>
      <mesh><cylinderGeometry args={[0.36, 0.24, 0.13, 12]} /><SurfaceMaterial color="#9d774b" surface="wood" /></mesh>
      {[0, 1, 2, 3].map(i => <mesh key={i} position={[Math.cos(i * 2.4) * 0.14, 0.105 + i % 2 * 0.04, Math.sin(i * 2.4) * 0.14]}>
        <sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color={j ? '#ab563e' : '#c7a45c'} roughness={0.78} />
      </mesh>)}
    </group>)}
    </>}
  </group>;
  if (kind === 'caravan') return <group>
    {[0, 1, 2, 3].map(i => <group key={i} position={[i * 6, 0, i % 2 * 2]} rotation={[0, -0.7, 0]}>
      <mesh position={[0, 1.7, 0]} scale={[0.8, 0.8, 1.5]} castShadow><capsuleGeometry args={[0.8, 0.8, 4, 8]} /><meshStandardMaterial color="#ad8d60" /></mesh>
      <mesh position={[0, 2.7, -1.2]} rotation={[-0.3, 0, 0]}><capsuleGeometry args={[0.22, 1.5, 3, 6]} /><meshStandardMaterial color="#b99b6b" /></mesh>
      <Block at={[0, 3.4, -1.6]} size={[0.45, 0.35, 0.8]} color="#a2865d" />
      {[-1, 1].flatMap(x => [-1, 1].map(z => <Block key={`${x}-${z}`} at={[x * 0.46, 0.7, z * 0.8]} size={[0.18, 1.4, 0.2]} color="#a58a61" />))}
      <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.23, 1.8]} /><SurfaceMaterial color={i % 2 ? '#81423d' : '#546357'} surface="cloth" />
      </mesh>
      {[-1, 1].map(side => <group key={side} position={[side * 0.8, 1.75, 0.18]} rotation-z={side * 0.24}>
        <DriveProp name="feed-sack" size={0.79} fallback={<Block at={[0, 0.32, 0]} size={[0.46, 0.65, 0.61]} color="#957054" />} />
        <Block at={[0, 0.35, 0.28]} size={[0.54, 0.055, 0.04]} color="#614833" />
      </group>)}
    </group>)}
  </group>;
  if (kind === 'bowl') return <group>
    <Block at={[0, 0.5, 0]} size={[2.8, 1, 1.5]} color="#6c665e" />
    <mesh position={[0, 1.35, 0]} rotation={[Math.PI, 0, 0]}><sphereGeometry args={[0.65, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#4e9f99" side={THREE.DoubleSide} metalness={0.3} roughness={0.3} /></mesh>
    <mesh position={[0, 1.35, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.59, 16]} /><meshStandardMaterial color="#f7df9e" emissive="#e8b759" emissiveIntensity={1.5} /></mesh>
  </group>;
  if (kind === 'dress') return <WeddingDress />;
  return <group>
    <Block at={[0, 0.45, 0]} size={[1.3, 0.9, 1.3]} color={color || '#896d4c'} />
    <mesh position={[0, 1.15, 0]} rotation={[0, Math.PI / 4, 0]}><octahedronGeometry args={[0.35]} /><meshStandardMaterial color="#d8b86b" /></mesh>
  </group>;
}
