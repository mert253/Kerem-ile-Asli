import { Suspense, useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeModel } from './Trees';
import { DriveProp, PropBoundary } from './DriveProp';
import { SeatedKerem } from '../player/SeatedKerem';

export type SazHit = { string: number; id: number } | null;
type Point = [number, number, number];
const cloth = '#415670';
const skin = '#bd8967';
const up = new THREE.Vector3(0, 1, 0);
const scratch = new THREE.Vector3();

function span(mesh: THREE.Mesh, a: Point, b: Point) {
  scratch.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  mesh.scale.y = scratch.length();
  mesh.quaternion.setFromUnitVectors(up, scratch.normalize());
}

function Oval({ at, size, color }: { at: Point; size: Point; color: string }) {
  return <mesh position={at} scale={size}><sphereGeometry args={[1, 20, 12]} /><meshStandardMaterial color={color} roughness={0.84} /></mesh>;
}

export function SazScene({ hit, reduced, performing }: { hit: SazHit; reduced: boolean; performing: boolean }) {
  const hand = useRef<THREE.Mesh>(null);
  const sleeve = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const strings = useRef<(THREE.Mesh | null)[]>([]);
  const clock = useRef(2);
  const motion = useRef(0);
  const elbow: Point = [-0.47, 0.63, 0.18];
  useLayoutEffect(() => { if (hit) clock.current = 0; }, [hit]);
  useFrame(({ camera, size }, dt) => {
    camera.position.set(0.3, 1.35, size.height < 540 ? 4.6 : 4);
    camera.lookAt(0.12, 0.28, 0);
    camera.updateMatrixWorld();
    const t = clock.current += Math.min(dt, 0.06);
    const pulse = hit && t < 0.32 ? (reduced ? 0.55 : Math.sin(t / 0.32 * Math.PI)) : 0;
    const strum = performing && !reduced ? Math.sin(t * 12) : 0;
    motion.current = pulse + strum * 0.65;
    const wrist: Point = [-0.21, 0.67 + strum * 0.047 + pulse * (0.02 - (hit?.string ?? 0) * 0.052), 0.51 - pulse * 0.07];
    if (mouth.current) mouth.current.scale.y = 0.012 + (performing && !reduced ? (1 + Math.sin(t * 16)) * 0.009 : 0);
    hand.current?.position.set(...wrist);
    if (sleeve.current) span(sleeve.current, elbow, wrist);
    strings.current.forEach((item, i) => {
      if (!item) return;
      item.position.z = 0.116 + (hit?.string === i ? pulse * (reduced ? 0.013 : Math.sin(t * 125) * 0.025) : 0);
      (item.material as THREE.MeshStandardMaterial).emissiveIntensity = hit?.string === i ? pulse * 1.8 : 0;
    });
  }, -1);
  const fallback = <group>
    <Oval at={[0, 0.15, 0.11]} size={[0.54, 0.15, 0.32]} color="#824d42" />
    {[-1, 1].map(side => <group key={side} position={[0.24 * side, 0.22, 0.24]} rotation-y={side * 0.58}>
      <Oval at={[0, 0, 0]} size={[0.34, 0.14, 0.19]} color="#33394b" />
      <Oval at={[-side * 0.08, -0.07, 0.23]} size={[0.23, 0.08, 0.12]} color="#49362c" />
    </group>)}
    <Oval at={[0, 0.71, 0]} size={[0.32, 0.43, 0.19]} color={cloth} />
    <Oval at={[0, 1.13, 0.03]} size={[0.09, 0.12, 0.087]} color={skin} />
    <Oval at={[0, 1.32, 0.045]} size={[0.162, 0.205, 0.153]} color={skin} />
    <Oval at={[0, 1.45, 0.015]} size={[0.169, 0.113, 0.155]} color="#342b28" />
    <Oval at={[0.012, 1.29, 0.194]} size={[0.024, 0.037, 0.03]} color="#aa7250" />
    {[-1, 1].map(side => <Oval key={side} at={[side * 0.06, 1.338, 0.186]} size={[0.023, 0.009, 0.008]} color="#332727" />)}
    <mesh ref={mouth} position={[0, 1.231, 0.17]} scale={[0.045, 0.012, 0.012]}>
      <sphereGeometry args={[1, 16, 10]} /><meshStandardMaterial color="#754038" />
    </mesh>
    <mesh ref={node => { if (node) span(node, [-0.25, 0.96, 0.02], elbow); }}><cylinderGeometry args={[0.084, 0.095, 1, 12]} /><meshStandardMaterial color={cloth} /></mesh>
    <mesh ref={sleeve}><cylinderGeometry args={[0.057, 0.084, 1, 12]} /><meshStandardMaterial color={cloth} /></mesh>
    <mesh ref={hand} scale={[0.073, 0.046, 0.042]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color={skin} /></mesh>
    <mesh ref={node => { if (node) span(node, [0.23, 0.93, 0.02], [0.51, 0.75, 0.32]); }}><cylinderGeometry args={[0.062, 0.084, 1, 12]} /><meshStandardMaterial color={cloth} /></mesh>
    <Oval at={[0.51, 0.75, 0.32]} size={[0.079, 0.054, 0.048]} color={skin} />
  </group>;
  return <group>
    <hemisphereLight args={['#ffecd0', '#5f6e4e', 2]} />
    <directionalLight position={[3, 6, 4]} color="#fff0cf" intensity={2} />
    <mesh rotation-x={-Math.PI / 2} position-y={-0.015}><planeGeometry args={[130, 130]} /><meshStandardMaterial color="#859065" roughness={1} /></mesh>
    <group position={[-1.28, 0, -0.9]} scale={0.63}><TreeModel tall={false} /></group>
    <group position={[3.8, 0, -7]} scale={0.5}><TreeModel tall={false} /></group>
    <Oval at={[0, 0.013, 0.15]} size={[0.97, 0.018, 0.58]} color="#546346" />
    <PropBoundary fallback={fallback}><Suspense fallback={fallback}><SeatedKerem motion={motion} /></Suspense></PropBoundary>
    <group position={[-0.34, 0.43, 0.42]} rotation-z={0.31}>
      <group position={[0.43, 0, 0]}>
        <DriveProp name="saz" size={1.48} grounded={false} rotation={[0, 0, -Math.PI / 2]} fallback={<group position-x={-0.43}>
      <Oval at={[0, 0, -0.012]} size={[0.31, 0.20, 0.125]} color="#8c542c" />
      <Oval at={[0, 0, 0.084]} size={[0.286, 0.178, 0.025]} color="#dba85e" />
      <mesh position={[0.66, 0, 0.071]}><boxGeometry args={[0.99, 0.078, 0.072]} /><meshStandardMaterial color="#785037" /></mesh>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[0.31 + i * 0.104, 0, 0.11]}><boxGeometry args={[0.01, 0.08, 0.008]} /><meshStandardMaterial color="#dbc096" /></mesh>)}
        </group>} />
      </group>
      {[0, 1, 2].map(i => <mesh key={i} ref={node => { strings.current[i] = node; }} position={[0.46, (1 - i) * 0.021, 0.116]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.003, 0.003, 1.3, 6]} /><meshStandardMaterial color="#ffdfa0" emissive="#ffbc58" emissiveIntensity={0} />
      </mesh>)}
    </group>
  </group>;
}
