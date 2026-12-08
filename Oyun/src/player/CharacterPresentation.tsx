import { useContext, useEffect, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../core/store';
import { advanceGait, gaitAmountFor, gaitShader, gaitSpeed, motionDiscontinuity } from './gait';
import { surfaceAt } from '../world/terrain';
import { CarryPose } from '../world/CarryVisual';
import { compactGraphics } from './modelProfile';
import { createLegRig } from './legRig';
import { input } from '../core/input';
import { runBlend } from './locomotionPose';
import { injectWardrobe } from './wardrobe';

type Binding = {
  mesh: THREE.Mesh;
  original: THREE.Material | THREE.Material[];
  depth: THREE.Material | undefined;
  materials: THREE.Material[];
};

type Rig = ReturnType<typeof createLegRig>;
type Uniforms = {
  gaitPhase: { value: number }; gaitAmount: { value: number }; gaitClock: { value: number }; gaitAlive: { value: number };
  gaitRun: { value: number }; gaitLean: { value: number };
  gaitDress: { value: number }; gaitCarry: { value: THREE.Vector2 }; gaitAir: { value: number }; gaitLand: { value: number };
};

const worldQuaternion = new THREE.Quaternion();
const worldEuler = new THREE.Euler();

function isUnder(object: THREE.Object3D, ancestor: THREE.Object3D) {
  for (let o: THREE.Object3D | null = object; o; o = o.parent) if (o === ancestor) return true;
  return false;
}

function releaseBinding(binding: Binding) {
  binding.mesh.material = binding.original;
  binding.mesh.customDepthMaterial = binding.depth;
  binding.materials.forEach(material => material.dispose());
}

function rescan(group: THREE.Group, list: Binding[], rig: { current: Rig | null }, u: Uniforms, rigLegs: boolean, player: boolean) {
  if (rigLegs && !rig.current && !compactGraphics()) {
    let candidate: THREE.Mesh | undefined;
    group.traverse(object => {
      if (object instanceof THREE.Mesh && !(object instanceof THREE.SkinnedMesh) &&
        object.geometry.attributes.position.count >= 10000) candidate = object;
    });
    if (candidate?.parent) rig.current = createLegRig(candidate);
  }
  group.traverse(object => {
    if (!(object instanceof THREE.Mesh) || !object.visible || (object instanceof THREE.SkinnedMesh && object !== rig.current?.mesh) ||
      (object.geometry.attributes.position.count < 10000 && !object.userData.motionMesh) ||
      list.some(binding => binding.mesh === object)) return;
    const geometry = object.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const bounds = geometry.boundingBox!;
    const size = bounds.getSize(new THREE.Vector3());
    if (size.y <= 0) return;
    const shared = {
      ...u,
      gaitMin: { value: bounds.min.clone() }, gaitSize: { value: size },
      gaitRig: { value: object === rig.current?.mesh ? 1 : 0 },
    };
    const inject = (material: THREE.Material) => {
      const before = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        before.call(material, shader, renderer);
        Object.assign(shader.uniforms, shared);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>\n${gaitShader}`)
          .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
            objectNormal = gaitNormal(objectNormal, position);`)
          .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = gaitPosition(position);');
        if (player && !(material instanceof THREE.MeshDepthMaterial)) injectWardrobe(shader, bounds.min, size);
      };
      material.customProgramCacheKey = () => `character-motion-v10-${player ? 'player' : 'npc'}`;
      material.needsUpdate = true;
      return material;
    };
    const original = object.material;
    const materials = (Array.isArray(original) ? original : [original]).map(material => inject(material.clone()));
    const first = materials[0] as THREE.MeshStandardMaterial;
    const depth = inject(new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: first.map, alphaMap: first.alphaMap, alphaTest: first.alphaTest,
      side: first.side,
    }));
    const priorDepth = object.customDepthMaterial;
    object.material = Array.isArray(original) ? materials : materials[0];
    object.customDepthMaterial = depth;
    list.push({ mesh: object, original, depth: priorDepth, materials: [...materials, depth] });
  });
}

// Runtime, per-instance material deformation; the uploaded GLB and shared
// geometry/textures remain unchanged. Eligible avatars use a temporary leg rig; other scans use vertex deformation.
export function CharacterPresentation({ children, dress = false, rigLegs = false, player = false }: { children: ReactNode; dress?: boolean; rigLegs?: boolean; player?: boolean }) {
  const root = useRef<THREE.Group>(null);
  const carry = useContext(CarryPose);
  const bindings = useRef<Binding[]>([]);
  const rig = useRef<Rig | null>(null);
  const previous = useRef(new THREE.Vector3());
  const position = useRef(new THREE.Vector3());
  const initialized = useRef(false);
  const scan = useRef<number | null>(null);
  const uniforms = useRef({
    gaitPhase: { value: 0 }, gaitAmount: { value: 0 }, gaitClock: { value: 0 }, gaitAlive: { value: 0 },
    gaitRun: { value: 0 }, gaitLean: { value: 0 },
    gaitDress: { value: dress ? 1 : 0 }, gaitCarry: { value: new THREE.Vector2() },
    gaitAir: { value: 0 }, gaitLand: { value: 0 },
  });
  useEffect(() => () => {
    bindings.current.forEach(releaseBinding);
    bindings.current = [];
    rig.current?.dispose();
    rig.current = null;
  }, []);
  const shadowing = useRef(true);
  const smoothSpeed = useRef(0);
  // Airborne / landing / turn-in-place state.
  const motion = useRef({ airborne: false, lastY: 0, fall: 0, lastYaw: null as number | null });
  useFrame((state, rawDelta) => {
    const group = root.current;
    if (!group) return;
    const delta = Math.min(rawDelta, 0.1);
    // Suspense can replace a temporary procedural model long after mounting.
    // Random first offset spreads traversal cost across many instances.
    scan.current = (scan.current ?? Math.random() * 0.5) - delta;
    if (scan.current <= 0) {
      // Drop bindings (and the rig) whose meshes were swapped out of this group.
      let pruned = false;
      if (bindings.current.some(binding => !isUnder(binding.mesh, group))) {
        bindings.current = bindings.current.filter(binding => {
          if (isUnder(binding.mesh, group)) return true;
          releaseBinding(binding); pruned = true; return false;
        });
      }
      if (rig.current && !isUnder(rig.current.source, group)) {
        rig.current.dispose(); rig.current = null; pruned = true;
      }
      // Once everything is bound, only re-verify slowly; a prune or a missing
      // binding/rig brings the fast rescan back.
      const settled = !pruned && bindings.current.length > 0 && (!rigLegs || !!rig.current || compactGraphics());
      scan.current = settled ? 2 : 0.5;
      if (!settled) rescan(group, bindings.current, rig, uniforms.current, rigLegs, player);
    }
    if (!initialized.current) uniforms.current.gaitClock.value = group.id * 0.93;
    group.getWorldPosition(position.current);
    let distance = initialized.current ? Math.hypot(
      position.current.x - previous.current.x, position.current.z - previous.current.z,
    ) : 0;
    const resetMotion = input.locomotion.active && motionDiscontinuity(distance, position.current.y - previous.current.y, rawDelta, initialized.current);
    if (resetMotion) {
      distance = 0;
      smoothSpeed.current = 0;
      motion.current = { airborne: false, lastY: position.current.y, fall: 0, lastYaw: null };
      uniforms.current.gaitPhase.value = 0;
      uniforms.current.gaitRun.value = 0; uniforms.current.gaitLean.value = 0;
      uniforms.current.gaitAmount.value = 0;
      uniforms.current.gaitAir.value = 0;
      uniforms.current.gaitLand.value = 0;
    }
    previous.current.copy(position.current);
    initialized.current = true;
    // Distant characters stop casting shadows: at that range the shadow is a few pixels, but the
    // 80k-triangle mesh would still be re-drawn into the shadow map every frame. Hysteresis avoids flicker.
    const [px, , pz] = input.position;
    const far = Math.hypot(position.current.x - px, position.current.z - pz);
    const cast = shadowing.current ? far < 34 : far < 30;
    shadowing.current = cast;
    // Applied every frame: models (and the rig) can bind after the distance was first evaluated.
    for (const binding of bindings.current) binding.mesh.castShadow = cast;
    if (rig.current) rig.current.mesh.castShadow = cast;
    const game = useGame.getState();
    const animate = !game.settings.reducedMotion && game.screen === 'game';
    const walking = animate && game.phase === 'explore';
    const physics = input.locomotion;
    const u = uniforms.current;
    u.gaitCarry.value.set(carry.left, carry.right);
    u.gaitDress.value = dress ? 1 : 0;
    if (game.settings.reducedMotion) {
      u.gaitAmount.value = 0; u.gaitAir.value = 0; u.gaitLand.value = 0;
      u.gaitRun.value = 0; u.gaitLean.value = 0; u.gaitAlive.value = 0;
      rig.current?.pose(0,0); group.rotation.y = 0;
      return;
    }
    // Freeze the local clock and pose while a menu/cinematic covers the world.
    // Absolute scene time made paused NPCs jump to a different pose when resumed.
    if (!animate || !physics.active) return;
    const above = position.current.y - surfaceAt(position.current.x, position.current.z, position.current.y);
    const m = motion.current;
    const verticalSpeed = player ? physics.verticalSpeed : rawDelta > 0 ? (position.current.y-m.lastY)/rawDelta : 0;
    m.lastY = position.current.y;
    const airborne = walking && (player ? !physics.grounded : above>0.22 && (m.airborne || Math.abs(verticalSpeed)>0.5));
    const onGround = walking && !airborne;
    if (airborne) m.fall = Math.max(m.fall,-verticalSpeed);
    if (player) u.gaitLand.value = Math.max(u.gaitLand.value,physics.landing);
    else if (m.airborne && !airborne) { u.gaitLand.value=THREE.MathUtils.clamp(m.fall/8,0.15,1); m.fall=0; }
    m.airborne = airborne;
    let turnStep=0;
    if (group.parent) {
      group.parent.getWorldQuaternion(worldQuaternion);
      const yaw=worldEuler.setFromQuaternion(worldQuaternion,'YXZ').y;
      if (m.lastYaw!==null && walking && !airborne) {
        const turn=Math.abs(Math.atan2(Math.sin(yaw-m.lastYaw),Math.cos(yaw-m.lastYaw)));
        if(turn/Math.max(rawDelta,1e-3)>1.2 && turn<1) turnStep=turn*0.10;
      }
      m.lastYaw=yaw;
    }
    const speed = onGround ? player ? physics.speed : gaitSpeed(distance,rawDelta) : 0;
    smoothSpeed.current=THREE.MathUtils.damp(smoothSpeed.current,speed,12,delta);
    const target=Math.max(gaitAmountFor(smoothSpeed.current),turnStep>0 && speed<0.2 ? 0.18 : 0);
    u.gaitAmount.value=THREE.MathUtils.damp(u.gaitAmount.value,target,target>u.gaitAmount.value ? 15 : 20,delta);
    u.gaitRun.value=THREE.MathUtils.damp(u.gaitRun.value,runBlend(smoothSpeed.current),10,delta);
    // Use current measured speed, not damped speed, for the same touchdown phase as physics footsteps.
    if(onGround && distance>0 && distance<2) u.gaitPhase.value=advanceGait(u.gaitPhase.value,distance,speed);
    else if(turnStep>0) u.gaitPhase.value=advanceGait(u.gaitPhase.value,turnStep,1.2);
    u.gaitAir.value=THREE.MathUtils.damp(u.gaitAir.value,airborne ? 1 : 0,airborne ? 16 : 22,delta);
    u.gaitLand.value=THREE.MathUtils.damp(u.gaitLand.value,0,9,delta);
    const lean=onGround ? u.gaitRun.value*u.gaitAmount.value*0.10 : airborne ? 0.035 : 0;
    u.gaitLean.value=THREE.MathUtils.damp(u.gaitLean.value,lean,9,delta);
    u.gaitClock.value+=delta;
    u.gaitAlive.value=1;
    rig.current?.pose(u.gaitPhase.value,u.gaitAmount.value,u.gaitAir.value,u.gaitLand.value,u.gaitRun.value);
    // Whole-body yaw sway displaced planted feet and fed back into measured movement.
    group.rotation.y=0;
  });
  return <group ref={root}>{children}</group>;
}
