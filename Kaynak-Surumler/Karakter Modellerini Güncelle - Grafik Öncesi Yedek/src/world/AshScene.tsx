import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { rooms, roomWorld } from './roomLayout';
import { RoomModel } from './RoomModel';
import { Asset } from './Asset';
import { ASLI_MODEL_VARIANT } from '../player/characterIdentity';
import { characterScale } from '../player/characterScale';

const room = rooms.find(item => item.id === 'hal-wedding')!;
const origin = roomWorld(room);
const grains = Array.from({ length: 180 }, (_, i) => [Math.sin(i * 13.7), Math.cos(i * 7.9), (i * 31 % 179) / 179]);

function Actor({ asli, step, reduced }: { asli: boolean; step: number; reduced: boolean }) {
  const beat = asli ? 4 : 3;
  const dissolving = step === beat && !reduced;
  const gone = step > beat || (step === beat && reduced);
  const model = useRef<THREE.Group>(null);
  const dust = useRef<THREE.Points>(null);
  const pile = useRef<THREE.Mesh>(null);
  const elapsed = useRef(0);
  const coords = useMemo(() => new Float32Array(grains.length * 3), []);
  useFrame((_, dt) => {
    if (!dissolving) return;
    elapsed.current += Math.min(dt, 0.075);
    const t = Math.min(1, elapsed.current / 2);
    if (model.current) {
      model.current.scale.set(1 - t * 0.55, 1 - t * t, 1 - t * 0.55);
      model.current.visible = t < 1;
    }
    if (pile.current) pile.current.scale.set(0.58 * t, 0.055 * t, 0.37 * t);
    if (!dust.current) return;
    grains.forEach(([a, b, h], i) => {
      coords[i * 3] = a * (0.34 + t * 0.34) + t * t * 0.25;
      coords[i * 3 + 1] = 0.045 + h * 1.8 * (1 - t) + Math.sin(Math.PI * t) * (0.2 + h * 0.4);
      coords[i * 3 + 2] = b * (0.24 + t * 0.46);
    });
    dust.current.geometry.attributes.position.needsUpdate = true;
    (dust.current.material as THREE.PointsMaterial).opacity = (1 - t) * 0.85;
  });
  return <group position={[asli ? 1.05 : -1.05, 0, -1.8]}>
    {!gone && <group ref={model}><Asset id={asli ? 'character-asli' : 'character-kerem'} variant={asli ? ASLI_MODEL_VARIANT : undefined} rotation-y={asli ? -0.65 : 0.65} scale={characterScale} /></group>}
    {(gone || dissolving) && <mesh ref={pile} receiveShadow position={[0.19, 0.052, 0]} scale={gone ? [0.58, 0.055, 0.37] : 0.01}>
      <sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#77716c" roughness={1} />
    </mesh>}
    {dissolving && <points ref={dust} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[coords, 3]} /></bufferGeometry>
      <pointsMaterial color="#c2b5a6" size={0.046} transparent depthWrite={false} opacity={0} />
    </points>}
  </group>;
}

export function AshScene({ step, reduced }: { step: number; reduced: boolean }) {
  useFrame(({ camera, size }) => {
    const close = step === 1;
    const compact = size.height < 520;
    camera.position.set(origin.x + (close ? 0.75 : 0), compact ? 1.62 : 1.52, origin.z + (close ? 1.5 : 3.5));
    camera.lookAt(origin.x + (close ? 0.75 : 0), compact ? 0.35 : 0.55, origin.z - 1.8);
  });
  return <group position={[origin.x, 0, origin.z]}>
    <RoomModel variant={room.id} />
    <hemisphereLight args={['#f2d9bd', '#5d4850', 1.15]} />
    <pointLight position={[0, 2.4, 0.4]} color="#ffd39b" intensity={22} distance={10} />
    <Actor key={`kerem:${step}`} asli={false} step={step} reduced={reduced} />
    <Actor key={`asli:${step}`} asli step={step} reduced={reduced} />
  </group>;
}
