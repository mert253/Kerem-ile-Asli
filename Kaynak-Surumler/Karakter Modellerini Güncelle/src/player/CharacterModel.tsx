import { useContext, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../core/store';
import { CarryPose } from '../world/CarryVisual';
import { advanceGait, gaitAmountFor } from './gait';

// Placeholder meshes are identical across instances: share geometry and materials.
const G = {
  torso: new THREE.CylinderGeometry(0.22, 0.29, 0.9, 10), torsoAsli: new THREE.CylinderGeometry(0.22, 0.41, 0.9, 10),
  head: new THREE.SphereGeometry(0.2, 10, 8), hair: new THREE.SphereGeometry(0.23, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65),
  thigh: new THREE.BoxGeometry(0.15, 0.25, 0.17), shin: new THREE.BoxGeometry(0.13, 0.24, 0.14), foot: new THREE.BoxGeometry(0.14, 0.083, 0.23),
  arm: new THREE.CapsuleGeometry(0.085, 0.35, 3, 6), hand: new THREE.SphereGeometry(0.075, 6, 6),
  belt: new THREE.CylinderGeometry(0.29, 0.31, 0.1, 10), veil: new THREE.BoxGeometry(0.42, 0.65, 0.13),
  earring: new THREE.SphereGeometry(0.035, 6, 6), plate: new THREE.BoxGeometry(0.07, 0.1, 0.02),
  saz: new THREE.SphereGeometry(0.2, 8, 8), neck: new THREE.BoxGeometry(0.055, 0.7, 0.055), scroll: new THREE.BoxGeometry(0.24, 0.38, 0.035),
};
const materials = new Map<string, THREE.MeshStandardMaterial>();
function mat(color: string) {
  let m = materials.get(color);
  if (!m) { m = new THREE.MeshStandardMaterial({ color }); materials.set(color, m); }
  return m;
}
const GOLD = new THREE.MeshStandardMaterial({ color: '#c5a451', metalness: 0.45, roughness: 0.35 });
const worldPoint = new THREE.Vector3();

export type Motion = { walking?: boolean; movement?: { current: boolean } };
export function CharacterModel({ asli = false, walking = false, movement }: Motion & { asli?: boolean }) {
  const limbs = useRef<(THREE.Group | null)[]>([]);
  const knees = useRef<(THREE.Group | null)[]>([]);
  const head = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  // Same distance-driven gait as the real models, so the placeholder's feet do not slide.
  const gait = useRef({ phase: 0, amount: 0, speed: 0, last: null as THREE.Vector3 | null });
  const carry = useContext(CarryPose);
  const equipped = useGame(s => s.equipped);
  const reduced = useGame(s => s.settings.reducedMotion);
  const cloth = asli ? (equipped.includes('entari') ? '#9c3f56' : '#7a2534') :
    equipped.includes('kaftan') ? '#385d86' : '#455c50';
  useFrame(({ clock }, delta) => {
    const moving = (walking || movement?.current) && !reduced;
    const time = clock.elapsedTime;
    const g = gait.current;
    let distance = 0;
    if (root.current) {
      root.current.getWorldPosition(worldPoint);
      if (g.last) distance = Math.hypot(worldPoint.x - g.last.x, worldPoint.z - g.last.z);
      else g.last = new THREE.Vector3();
      g.last.copy(worldPoint);
    }
    if (distance > 2) distance = 0; // teleport / respawn
    g.speed = THREE.MathUtils.damp(g.speed, moving && delta > 0 ? distance / delta : 0, 8, delta);
    g.amount = THREE.MathUtils.damp(g.amount, moving ? Math.min(gaitAmountFor(g.speed), 1.2) : 0, 12, delta);
    if (moving) g.phase = advanceGait(g.phase, distance, g.speed);
    const swing = -Math.sin(g.phase) * 0.42 * g.amount;
    knees.current.forEach((knee, i) => {
      if (knee) knee.rotation.x = THREE.MathUtils.damp(knee.rotation.x, Math.max(0, Math.cos(g.phase) * (i ? -1 : 1)) * 0.72 * g.amount, 18, delta);
    });
    if (head.current) head.current.rotation.set(reduced || moving ? 0 : Math.sin(time * 1.13) * 0.065, reduced || moving ? 0 : Math.sin(time * 0.73 + head.current.id) * 0.17, 0);
    limbs.current.forEach((limb, i) => {
      if (!limb) return;
      const reach = i < 2 ? 0 : i === 2 ? carry.left : carry.right;
      const idle = !reduced && !moving && i > 1 ? Math.sin(time * 1.6 + i) * 0.09 : 0;
      limb.rotation.x = THREE.MathUtils.damp(limb.rotation.x, THREE.MathUtils.lerp(swing * (i % 2 ? -1 : 1) * (i > 1 ? -0.7 : 1) + idle, -1.36, reach), 22, delta);
    });
  });
  return <group ref={root}>
    <mesh position={[0, 0.86, 0]} castShadow geometry={asli ? G.torsoAsli : G.torso} material={mat(cloth)} dispose={null} />
    <group ref={head} position-y={1.29}>
      <mesh position-y={0.18} castShadow geometry={G.head} material={mat("#c6926e")} dispose={null} />
      <mesh position-y={0.31} geometry={G.hair} material={mat(asli ? '#dbc7a2' : '#e5d8bb')} dispose={null} />
    </group>
    {[-1, 1].map((side, i) => <group key={`leg${side}`} ref={el => { limbs.current[i] = el; }} position={[side * 0.12, 0.48, 0]}>
      <mesh position-y={-0.102} castShadow geometry={G.thigh} material={mat("#534537")} dispose={null} />
      <group ref={el => { knees.current[i] = el; }} position-y={-0.229}>
        <mesh position-y={-0.09} castShadow geometry={G.shin} material={mat("#49382e")} dispose={null} />
        <mesh position={[0, -0.207, 0.043]} castShadow geometry={G.foot} material={mat("#372b23")} dispose={null} />
      </group>
    </group>)}
    {[-1, 1].map((side, i) => <group key={`arm${side}`} ref={el => { limbs.current[i + 2] = el; }} position={[side * 0.27, 1.16, 0]}>
      <mesh position={[0, -0.22, 0]} castShadow geometry={G.arm} material={mat(cloth)} dispose={null} />
      <mesh position={[0, -0.46, 0]} geometry={G.hand} material={mat("#c6926e")} dispose={null} />
    </group>)}
    <mesh position={[0, 0.96, 0]} geometry={G.belt} material={mat("#b89a5b")} dispose={null} />
    {asli && <>
      <mesh position={[0, 1.32, -0.11]} rotation={[-0.12, 0, 0]} geometry={G.veil} material={mat("#dbc7a2")} dispose={null} />
      {[-1, 1].map(side => <mesh key={side} position={[side * 0.17, 1.44, 0.12]} geometry={G.earring} material={GOLD} dispose={null} />)}
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.sin(i * Math.PI * 2 / 7) * 0.35, 0.48, Math.cos(i * Math.PI * 2 / 7) * 0.35]} rotation={[0, i * Math.PI * 2 / 7, 0]} geometry={G.plate} material={mat("#c8a76c")} dispose={null} />)}
    </>}
    {!asli && <group position={[0.16, 0.95, 0.25]} rotation={[0, 0, -0.4]}>
      <mesh geometry={G.saz} material={mat(equipped.includes('saz') ? '#67412b' : '#ad6d32')} dispose={null} />
      <mesh position={[0, 0.4, 0]} geometry={G.neck} material={mat("#79502e")} dispose={null} />
    </group>}
    {equipped.includes('cevre') && <mesh position={[0.24, 1.15, -0.14]} rotation={[0, 0, -0.3]} geometry={G.scroll} material={mat("#e7d5af")} dispose={null} />}
  </group>;
}
