import { Suspense, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from './WorldLabel';
import * as THREE from 'three';
import { CharacterController } from '../player/CharacterController';
import { AshScene } from './AshScene';
import { SazScene, type SazHit } from './SazScene';
import { useShallow } from 'zustand/react/shallow';
import { useGame, type State } from '../core/store';
import { regions } from '../data/dialogues';
import { getObjectives, getTarget, nearestRegion, type Objective, type QuestState } from '../data/routes';
import { clearInput, input } from '../core/input';
import { EarthPatch, InteriorDistrict, PalaceDetails, PeripheralScenery, RegionalSet, SceneAtmosphere, WorldGround } from './Scenery';
import { rooms, roomWorld } from './roomLayout';
import { designFor } from './sceneDesign';
import { Asset, AssetInstances, type InstancePlacement } from './Asset';
import { Block } from './Architecture';
import { BatchRoot } from './batching';
import { RoomLightPool } from './RoomModel';
import { Wilderness, WorldRoads } from './Landscape';
import { heightAt, nearbyColliders, resolveCollisions, surfaceAt } from './terrain';
import { ASLI_MODEL_VARIANT, asliVariant } from '../player/characterIdentity';
import { isIsfahanShah } from '../player/shahIdentity';
import { showSofuAtEncounter, sofuEncounter, sofuFollowerVisible } from '../player/sofuIdentity';
import { priestInGroup, requestedQuestCharacter } from '../player/questModelIdentity';
import { motherAtEncounter, showMotherAtEncounter } from '../player/motherIdentity';
import { bardPlacements, isKeremsMother, requestedSupportingCharacter, showRegionalBard } from '../player/supportingCharacterIdentity';
import { RenderQuality } from './RenderQuality';
import { qualityProfiles } from './renderProfiles';
import { QuestObject } from './QuestObject';
import { DriveProp } from './DriveProp';
import { sharedEncounter } from '../player/sharedEncounter';
import { CarryActor, TransferProps } from './CarryVisual';
import { exchangeDone, exchanges, useTransfer } from '../quest/carry';
import { characterScale } from '../player/characterScale';
import { PalaceCourtyard } from './PalaceCourtyard';
import { CourtyardPaving } from './CourtyardPaving';
import { RoadRibbon } from './TerrainView';
import { compactGraphics } from '../player/modelProfile';
import { ShaderWarmup } from './ShaderWarmup';

const palacePaths: [number, number][][] = [
  [[-21, -29], [-21, -41], [-21, -55], [-16, -66], [0, -66], [16, -66]],
  [[16, -66], [17, -73], [25, -80], [42, -81]],
];

const gardenPalettes: Record<string, { grass: string[]; flowers: string[]; density: number }> = {
  'İsfahan': { grass: ['#567246', '#769258', '#84944d'], flowers: ['#bb546b', '#e3b85a', '#efe0b5'], density: 1 },
  Zengi: { grass: ['#536e3f', '#68824c', '#8d9c5c'], flowers: ['#956ab0', '#d5ad57', '#e2d3ba'], density: 1 },
  'Gurbet Yolları': { grass: ['#727b4a', '#92905a', '#af9d69'], flowers: ['#d2ac51', '#a86768', '#ded3a7'], density: 0.8 },
  'Laleli Dağı': { grass: ['#596b58', '#79876c', '#93997c'], flowers: ['#d0daec', '#b2abc9', '#e6e2bd'], density: 0.48 },
  Erzurum: { grass: ['#58714d', '#778963', '#939665'], flowers: ['#a37fba', '#ddc870', '#d6dbbb'], density: 0.88 },
  Kayseri: { grass: ['#687548', '#89925d', '#aaa06a'], flowers: ['#ad6379', '#d7a95a', '#e1d7b3'], density: 0.76 },
  Halep: { grass: ['#68764e', '#8f9861', '#ab9e61'], flowers: ['#c2596d', '#e0aa52', '#f1d9ad'], density: 0.8 },
};
const grassLimit = 960, flowerLimit = 240;

// Only the story-progress fields the world actually reads; dialogue/score/card churn no longer re-renders the scene.
const questSlice = (s: State) => ({
  character: s.character, scene: s.scene, step: s.step, phase: s.phase,
  finalType: s.finalType, flags: s.flags, runId: s.runId,
});

const Vegetation = memo(function Vegetation({ region }: { region: typeof regions[number] }) {
  const trees = useMemo(() => {
    const result: InstancePlacement[] = [];
    for (let i = 0; i < 15; i++) for (const side of [-1, 1]) {
      if (i > 10 && side > 0) continue;
      result.push({
      position: [side * (20 + i % 3 * 3.8), 0, 48 - i * 7],
      scale: [1, 0.85 + i % 4 * 0.1, 1],
      });
    }
    return result;
  }, []);
  const palace = region.name === 'İsfahan';
  const flowers = useRef<THREE.InstancedMesh>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!flowers.current || !leaves.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const palette = gardenPalettes[region.name] ?? gardenPalettes.Zengi;
    const mountain = region.name === 'Laleli Dağı';
    let seed = Math.abs(region.x * 17 + region.z * 29);
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const patches = Array.from({ length: 40 }, (_, i) => [
      (i % 2 ? 1 : -1) * (palace && i < 18 ? 7.5 + random() * 8.8 : 21 + random() * 73),
      palace && i < 18 ? -13 + random() * 52 : -90 + random() * 180,
    ]);
    const roomFloors = rooms.filter(room => room.region === region.name).map(room => ({ ...roomWorld(room), w: room.w, d: room.d }));
    const blocked = (px: number, pz: number) => {
      if (roomFloors.some(floor => Math.abs(px-floor.x) < floor.w/2+.3 && Math.abs(pz-floor.z) < floor.d/2+.3)) return true;
      for (const box of nearbyColliders(px, pz, 2)) {
        if (Math.abs(px - box.x) < box.w * 0.5 + 0.45 && Math.abs(pz - box.z) < box.d * 0.5 + 0.45) return true;
      }
      return false;
    };
    let bladeIndex = 0, bloomIndex = 0;
    for (let i = 0; i < grassLimit; i++) {
      const [cx, cz] = patches[i % patches.length];
      const angle = random() * Math.PI * 2, spread = Math.sqrt(random());
      const x = cx + Math.cos(angle) * spread * 5.2;
      const z = cz + Math.sin(angle) * spread * 7.3;
      const px = x + region.x, pz = z + region.z;
      if (random() > palette.density || Math.abs(x) < 7 || (Math.abs(z + (palace ? 5 : 0)) < 6) ||
        (palace && Math.abs(x) < 23 && Math.abs(z + 27) < 9) ||
        blocked(px, pz)) continue;
      const ground = heightAt(px, pz);
      if (mountain && (ground > 60 || Math.abs(heightAt(px + 1, pz) - ground) > 0.8)) continue;
      const base = palace && Math.abs(Math.abs(x) - 12) < 5 && z > -15 && z < 39 ? 0.1 : ground + 0.025;
      const h = (0.13 + random() * 0.28) * (mountain ? 0.68 : 1);
      dummy.position.set(x, base, z);
      dummy.rotation.set(0, i * 1.83, 0);
      dummy.scale.set(0.75 + (i % 5) * 0.12, h, 1);
      dummy.updateMatrix();
      leaves.current.setMatrixAt(bladeIndex, dummy.matrix);
      leaves.current.setColorAt(bladeIndex++, color.set(palette.grass[i % 3]));
      if (bloomIndex >= flowerLimit || random() > (mountain ? 0.17 : 0.29)) continue;
      dummy.position.set(x, base + h * 0.91, z);
      dummy.rotation.set(0, i * 0.73, i % 3 * 0.1);
      dummy.scale.set(0.80 + i % 3 * 0.17, 1, 0.83 + i % 4 * 0.09); dummy.updateMatrix();
      flowers.current.setMatrixAt(bloomIndex, dummy.matrix);
      flowers.current.setColorAt(bloomIndex++, color.set(palette.flowers[Math.floor(i / 4) % 3]));
    }
    flowers.current.count = bloomIndex;
    leaves.current.count = bladeIndex;
    flowers.current.instanceMatrix.needsUpdate = true;
    flowers.current.computeBoundingSphere();
    leaves.current.instanceMatrix.needsUpdate = true;
    leaves.current.computeBoundingSphere();
  }, [palace, region]);
  const { grass, petals } = useMemo(() => {
    const grass = new THREE.BufferGeometry();
    const blades: number[] = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4, x = Math.cos(a), z = Math.sin(a);
      const lean = i ? 0.19 : 0.02, height = 1 - i * 0.12;
      const points = [[-z * 0.032, 0, x * 0.032], [z * 0.032, 0, -x * 0.032],
        [x * lean * 0.34 - z * 0.018, height * 0.58, z * lean * 0.34 + x * 0.018],
        [x * lean * 0.34 + z * 0.018, height * 0.58, z * lean * 0.34 - x * 0.018],
        [x * lean, height, z * lean]];
      for (const index of [0, 1, 2, 2, 1, 3, 2, 3, 4]) blades.push(...points[index]);
    }
    grass.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3)); grass.computeVertexNormals();
    const shades = new Float32Array(blades.length);
    for (let i = 0; i < blades.length; i += 3) {
      const tip = Math.min(1, blades[i + 1] * 1.22);
      shades.set([0.60 + tip * 0.40, 0.70 + tip * 0.30, 0.59 + tip * 0.35], i);
    }
    grass.setAttribute('color', new THREE.BufferAttribute(shades, 3));
    const petals = new THREE.BufferGeometry();
    const positions: number[] = [];
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7;
      const c = Math.cos(a), s = Math.sin(a);
      const vertices = [[0, 0, 0], [c * 0.082 - s * 0.041, 0.027, s * 0.082 + c * 0.041],
        [c * 0.126, 0.025, s * 0.126], [c * 0.082 + s * 0.041, 0.026, s * 0.082 - c * 0.041]];
      for (const index of [0, 1, 2, 0, 2, 3]) positions.push(...vertices[index]);
    }
    petals.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); petals.computeVertexNormals();
    return { grass, petals };
  }, []);
  useEffect(() => () => { grass.dispose(); petals.dispose(); }, [grass, petals]);
  return <group>
    {palace && <AssetInstances id="tree" items={trees} />}
    <instancedMesh ref={leaves} args={[grass, undefined, grassLimit]} receiveShadow>
      <meshStandardMaterial side={THREE.DoubleSide} vertexColors roughness={1} />
    </instancedMesh>
    <instancedMesh ref={flowers} args={[petals, undefined, flowerLimit]} receiveShadow>
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.85} />
    </instancedMesh>
  </group>;
});

const Garden = memo(function Garden({ ground = true }: { ground?: boolean }) {
  return <group>
    {ground && <><WorldGround menu /><PeripheralScenery region="İsfahan" /><Wilderness menu /></>}
    <Block at={[0, -0.05, 5]} size={[12, 0.12, 132]} color="#c9b28c" />
    <Block at={[0, -0.02, -5]} size={[112, 0.13, 9]} color="#c4ae89" />
    <Block at={[0, 0, -27]} size={[44, 0.1, 16]} color="#c5af8c" />
    <CourtyardPaving />
    {[-1, 1].map(side => <group key={side}>
      <EarthPatch at={[side * 12, 0, 12]} size={[10, 0.2, 54]} ground="steppe" color="#929d70" />
      {[-5, 5].map(dx => <Block key={dx} at={[side * 12 + dx, 0.3, 12]} size={[0.5, 0.5, 54]} color="#b8ad8c" surface="stone" />)}
    </group>)}
    <Asset id="palace" position={[12, 0, -40]} />
    <Asset id="pavilion" position={[-43, 0, -19]} />
    <Asset id="pavilion" position={[48, 0, -25]} />
    <Asset id="fountain" position={[0, 0.05, 5]} scale={1.42} />
    <PalaceCourtyard />
    {palacePaths.map((path, i) => <RoadRibbon key={i} points={path} width={3.1} color="#b6a487" offset={0.07} />)}
    <PalaceDetails /><InteriorDistrict region="İsfahan" />
    {[-1, 1].map(side => <group key={side}>
      {Array.from({ length: 6 }, (_, i) => <Asset key={i} id="arch" position={[side * (20 + i * 10), 0, -80]} scale={1.8} />)}
    </group>)}
    <Asset id="tree" variant="leafy" position={[0, 0, -68]} />
  </group>;
});

function EncounterActor({ position, children }: { position: [number, number, number]; children: React.ReactNode }) {
  const root = useRef<THREE.Group>(null);
  const world = useMemo(() => new THREE.Vector3(), []);
  const attentive = useRef(false);
  useFrame((_, delta) => {
    const actor = root.current;
    if (!actor) return;
    actor.getWorldPosition(world);
    const [x, y, z] = input.position;
    const dx = x - world.x, dz = z - world.z;
    const distance = Math.hypot(dx, dz);
    attentive.current = Math.abs(y - world.y) < 2 && distance < (attentive.current ? 9 : 7);
    const angle = attentive.current && distance > 0.25 ? Math.atan2(dx, dz) : Math.PI / 2;
    const turn = angle - actor.rotation.y;
    actor.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) *
      (useGame.getState().settings.reducedMotion ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 4));
  });
  return <group ref={root} position={position} rotation-y={Math.PI / 2}>{children}</group>;
}

function QuestNPC({ game, objective }: { game: QuestState; objective: Objective }) {
  const role = sofuEncounter(game, objective.id);
  const placed = showSofuAtEncounter(game, objective.id, getTarget(game)?.id || '');
  const mother = motherAtEncounter(game, objective.id);
  const motherPlaced = showMotherAtEncounter(game, objective.id, getTarget(game)?.id || '');
  if (role === 'solo' && !placed) return null;
  if (mother === 'solo' && !motherPlaced) return null;
  return <group>
    <EncounterActor position={[1, 0, 0]}><CarryActor actor={objective.id}><Asset
      id={isKeremsMother(game, objective.id) ? 'character-kerem-mother' :
        mother === 'solo' || mother === 'shop' ? 'character-mother' :
        isIsfahanShah(game, objective.id) ? 'character-shah' :
        role === 'solo' ? 'character-sofu' :
        requestedQuestCharacter(game, objective.id) ??
        requestedSupportingCharacter(game, objective.id) ??
        (/Anne|Aslı|Kara Sultan|Hanım|eşi/.test(objective.name) ? 'character-asli' : 'character-npc-male')}
      variant={asliVariant(objective.name)}
    /></CarryActor></EncounterActor>
    {placed && role !== 'solo' &&
      <EncounterActor position={[-1.4, 0, 0]}><Asset id="character-sofu" scale={characterScale} /></EncounterActor>}
    {priestInGroup(game, objective.id) &&
      <EncounterActor position={isIsfahanShah(game, objective.id) ? [-3.4, 0, 1.4] : [-1.4, 0, 0]}><Asset id="character-priest" scale={characterScale} /></EncounterActor>}
    {mother === 'group' && motherPlaced &&
      <EncounterActor position={[-1.4, 0, 0]}><Asset id="character-mother" scale={characterScale} /></EncounterActor>}
  </group>;
}

function groundedPosition([x, y, z]: [number, number, number]): [number, number, number] {
  return [x, Math.max(y, surfaceAt(x, z, y)), z];
}

function QuestMarkers({ highlight }: { highlight: boolean }) {
  const game = useGame(useShallow(questSlice));
  const transfer = useTransfer(state => state.current);
  const [near, setNear] = useState(() => [...useGame.getState().safePosition]);
  useEffect(() => {
    const timer = setInterval(() => {
      const [x, y, z] = input.position;
      setNear(before => Math.hypot(x - before[0], z - before[2]) > 10 ? [x, y, z] : before);
    }, 400);
    return () => clearInterval(timer);
  }, []);
  const objectives = getObjectives(game);
  const dreaming = designFor(game).key === 'dream';
  const pair = sharedEncounter(game);
  return <group>
    {pair && <group position={groundedPosition(pair.position)}>
      <Asset id="character-kerem" position={[-1.05, 0, 0.3]} rotation-y={0.6} scale={characterScale} />
      <Asset id="character-asli" variant={ASLI_MODEL_VARIANT} position={[1.05, 0, 0.3]} rotation-y={-0.6} scale={characterScale} />
      {pair.id === 'meeting' && <Asset id="character-sofu" position={[-2.45, 0, -0.5]} rotation-y={0.75} scale={characterScale} />}
    </group>}
    {objectives.map((objective, i) => <group key={objective.id} position={groundedPosition(objective.position)}>
      {(() => {
        const hidden = exchanges[objective.id]?.mode === 'take' && (exchangeDone(game, objective.id) || transfer?.id === objective.id);
        const loadActor = Math.hypot(objective.position[0] - near[0], objective.position[2] - near[2]) < 85 ||
          (game.step === i && game.phase !== 'explore' && game.phase !== 'travel');
        return dreaming && ['bowl', 'dream'].includes(objective.id) ? null :
        objective.id === 'dress' ? <DriveProp name="dress" size={1.85} fallback={<Asset id="dress" />} /> :
        pair?.id === objective.id ? null :
        objective.kind === 'talk' || game.scene < 0 || motherAtEncounter(game, objective.id) === 'shop' ?
          <>{loadActor && <QuestNPC game={game} objective={objective} />}{objective.id === 'saplings' && !hidden && <QuestObject objective={objective} />}</> :
          !hidden && <QuestObject objective={objective} />;
      })()}
      {game.step === i && <group>
        {highlight && <mesh position={[0, 3, 0]}><cylinderGeometry args={[0.08, 0.38, 6, 8, 1, true]} /><meshBasicMaterial color="#f0c366" transparent opacity={0.35} depthWrite={false} side={THREE.DoubleSide} /></mesh>}
        {/* Only while exploring: in dialogue the cinematic camera sits next to the target and the
            distance-scaled marker would fill the screen. maxScale caps it when walking up close. */}
        {game.phase === 'explore' && <Html center position={[0, 3.3, 0]} distanceFactor={32} maxScale={1.15} zIndexRange={[10, 0]}>
          <div className="flex flex-col items-center gap-1 whitespace-nowrap font-serif">
            <span className="flex h-8 w-8 rotate-45 items-center justify-center border border-[#f4d68a] bg-[#4a301ee6] text-[#ffe2a0]"><span className="-rotate-45 text-sm">{i + 1}</span></span>
            <span className="rounded-sm bg-[#211c13e6] px-2 py-1 text-sm text-[#f8e7c8]">{objective.name}</span>
          </div>
        </Html>}
      </group>}
    </group>)}
  </group>;
}

function RegionalWorld() {
  const [center, setCenter] = useState<[number, number]>(() => {
    const [x, , z] = useGame.getState().safePosition;
    return [x, z];
  });
  const game = useGame(useShallow(questSlice));
  const reducedMotion = useGame(state => state.settings.reducedMotion);
  const follower = useRef<THREE.Group>(null);
  const followerWalking = useRef(false);
  const snow = useRef<THREE.Points>(null);
  const particles = useMemo(() => Float32Array.from({ length: 540 }, (_, i) => Math.sin(i * 15.37) * 35), []);
  useEffect(() => {
    const update = () => {
      const [x, , z] = input.position;
      setCenter(previous => Math.hypot(previous[0] - x, previous[1] - z) >= 24 ? [x, z] : previous);
    };
    update(); const timer = setInterval(update, 500);
    return () => clearInterval(timer);
  }, [game.scene, game.step]);
  useFrame((_, delta) => {
    followerWalking.current = false;
    if (follower.current?.visible && game.scene >= 0 && game.phase === 'explore') {
      const [x, y, z] = input.position;
      const actor = follower.current;
      const pos = actor.position;
      const dx = x - pos.x, dz = z - pos.z;
      const distance = Math.hypot(dx, dz);
      // Same 0.1 s clamp as the player: a tighter clamp made the follower fall behind at low frame rates.
      const dt = Math.min(delta, 0.1);
      if (distance > 25 || Math.abs(y - pos.y) > 5) {
        const [fx, fz] = resolveCollisions(x + Math.sin(input.yaw) * 2.5, z + Math.cos(input.yaw) * 2.5, 0.35, y);
        pos.set(fx, surfaceAt(fx, fz, y), fz);
      } else if (distance > 2.4) {
        // Top speed above the player's run (8.1 m/s), so the follower keeps up instead of teleporting.
        const step = Math.min(distance - 2.4, Math.min(9.5, (distance - 2.4) * 2) * dt);
        const [fx, fz] = resolveCollisions(pos.x + dx / distance * step, pos.z + dz / distance * step, 0.35, pos.y);
        const vx = fx - pos.x, vz = fz - pos.z;
        followerWalking.current = Math.hypot(vx, vz) > dt * 0.2;
        if (followerWalking.current) {
          const turn = Math.atan2(vx, vz) - actor.rotation.y;
          actor.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 9));
          pos.set(fx, surfaceAt(fx, fz, pos.y), fz);
        }
      }
    }
    if (snow.current && !reducedMotion) {
      snow.current.position.set(input.position[0], input.position[1] + 12, input.position[2]);
      const positions = snow.current.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) positions.setY(i, positions.getY(i) < -12 ? 25 : positions.getY(i) - delta * 4);
      positions.needsUpdate = true;
    }
  });
  const profile = designFor(game);
  const following = game.character === 'kerem' && game.scene >= 0 && sofuFollowerVisible(game, getTarget(game)?.id || '');
  const snowy = nearestRegion([center[0], 0, center[1]]).name === 'Laleli Dağı';
  return <group>
    <WorldGround /><WorldRoads /><Wilderness />
    {regions.map((region, index) => {
      const nearPlayer = Math.hypot(region.x - center[0], region.z - center[1]) <= 235;
      const nearScene = game.phase !== 'explore' && Math.hypot(region.x - profile.center[0], region.z - profile.center[2]) < 1;
      if (!nearPlayer && !nearScene) return null;
      return <group key={region.name} position={[region.x, 0, region.z]}>
        {index === 0 ? <Garden ground={false} /> : <RegionalSet region={region.name} />}
        <Vegetation region={region} />
        <PeripheralScenery region={region.name} />
        {showRegionalBard(game, region.name) && bardPlacements
          .filter(placement => placement.region === region.name)
          .map(placement => {
            const [x, y, z] = placement.position;
            const floor = surfaceAt(region.x + x, region.z + z, y);
            return <Asset key={placement.region} id="character-bard"
              position={[x, Math.max(y, floor), z]} scale={characterScale} />;
          })}
      </group>;
    })}
    {following && <group ref={follower}>
      <Asset id="character-sofu" movement={followerWalking} scale={characterScale} />
    </group>}
    {snowy && <points ref={snow}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[particles, 3]} /></bufferGeometry>
      <pointsMaterial size={0.13} color="#f1f7ff" transparent opacity={0.8} depthWrite={false}
        onBeforeCompile={shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            float flake = length(gl_PointCoord - vec2(0.5));
            diffuseColor.a *= 1.0 - smoothstep(0.18, 0.5, flake);
            if (diffuseColor.a < 0.01) discard;`);
        }} />
    </points>}
  </group>;
}

function GraphicsMonitor({ onLost }: { onLost: (lost: boolean) => void }) {
  const canvas = useThree(state => state.gl.domElement);
  useEffect(() => {
    const lost = (event: Event) => {
      event.preventDefault();
      const [x, y, z] = input.position;
      const game = useGame.getState();
      if (game.screen === 'game' && [x, y, z].every(Number.isFinite)) game.savePosition([x, surfaceAt(x, z, y), z]);
      clearInput();
      document.exitPointerLock?.();
      onLost(true);
    };
    const restored = () => onLost(false);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
    };
  }, [canvas, onLost]);
  return null;
}

// Keep geometry and textures intact; reduce only pixel fill when the GPU falls behind.
// The ratio is reported to World, which feeds it to <Canvas dpr>: R3F re-applies the dpr prop on
// every Canvas render, so calling setDpr here directly was undone at the next World re-render.
// "Slow" means a missed 60 Hz frame: with vsync a GPU-bound frame lands on 33 ms, never on the
// old 42 ms threshold, so the budget never engaged on the machines that needed it.
const MIN_DPR = 0.72;
function FrameBudget({ limit, active, onRatio }: { limit: number; active: boolean; onRatio: (ratio: number) => void }) {
  const ratio = useRef(limit);
  const sample = useRef({ time: 0, frames: 0, slow: 0, warmup: 2 });
  useEffect(() => {
    ratio.current = limit;
    sample.current = { time: 0, frames: 0, slow: 0, warmup: 2 };
  }, [limit]);
  useFrame((_, delta) => {
    if (!active || document.hidden || delta > 0.5) return;
    const data = sample.current;
    if (data.warmup > 0) { data.warmup -= delta; return; }
    data.time += delta;
    data.frames++;
    if (delta > 0.025) data.slow++;
    if (data.time < 1.5) return;
    if (data.slow > data.frames * 0.5 && ratio.current > MIN_DPR) {
      ratio.current = Math.max(MIN_DPR, ratio.current * 0.86);
      onRatio(ratio.current);
      data.warmup = 1;
    }
    data.time = 0; data.frames = 0; data.slow = 0;
  });
  return null;
}

export default function World({ active, paused, idle = false, highlight, ashStep, sazScene, sazHit, recitalPlaying }: {
  active: boolean; paused: boolean; idle?: boolean; highlight: boolean; ashStep: number | null; sazScene: boolean; sazHit: SazHit; recitalPlaying: boolean;
}) {
  const game = useGame(useShallow(questSlice));
  const quality = useGame(state => state.settings.quality);
  const reducedMotion = useGame(state => state.settings.reducedMotion);
  const profile = designFor(game, active);
  const touch = compactGraphics();
  const dpr = Math.min(window.devicePixelRatio || 1, touch ? 1 : qualityProfiles[quality].dpr);
  // FrameBudget may lower the pixel ratio below the quality limit; a new limit starts it afresh.
  const [budget, setBudget] = useState({ limit: dpr, ratio: dpr });
  if (budget.limit !== dpr) setBudget({ limit: dpr, ratio: dpr });
  const onBudget = useCallback((ratio: number) => setBudget(previous => ({ ...previous, ratio })), []);
  const canvasDpr = Math.min(dpr, budget.ratio);
  const [lost, setLost] = useState(false);
  const [revision, setRevision] = useState(0);
  const [warm, setWarm] = useState(false);
  useEffect(() => { setWarm(false); }, [revision]);
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const update = () => {
      setHidden(document.hidden);
      if (document.hidden) {
        clearInput();
        const game = useGame.getState();
        if (game.screen === 'game' && game.phase === 'explore' && !input.reset) {
          const [x, y, z] = input.position;
          game.savePosition([x, surfaceAt(x, z, y), z]);
        }
      }
    };
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return <><Canvas key={revision} shadows={!sazScene && quality !== 'Düşük' && !touch ? 'percentage' : false}
    frameloop={hidden || lost ? 'never' : idle ? 'demand' : 'always'}
    dpr={sazScene ? 1 : canvasDpr}
    onCreated={state => {
      state.gl.debug.checkShaderErrors = import.meta.env.DEV;
      if (import.meta.env.DEV) (window as unknown as { __r3f?: unknown }).__r3f = state;
    }}
    // No canvas MSAA: whenever it was on, the EffectComposer drew the scene into its own
    // (non-MSAA) targets and FXAA does the anti-aliasing, so MSAA only cost fill and memory.
    gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
    camera={{ position: [44, 16.5, 40], fov: 48, near: 0.1, far: 2600 }}
    fallback={<div className="flex h-full items-center justify-center bg-[#4a4635] p-8 text-center text-[#f4e9d3]">3D dünyayı açmak için WebGL destekleyen bir tarayıcı kullanın.</div>}>
    <color attach="background" args={[sazScene ? '#e5c99f' : '#dfc49d']} />
    {!sazScene && <>
      <fog attach="fog" args={[profile.fog, 180, 1500]} />
      <SceneAtmosphere active={active} />
      <RenderQuality />
      <ShaderWarmup onReadyChange={setWarm} />
    </>}
    <GraphicsMonitor onLost={setLost} />
    <FrameBudget limit={dpr} active={active && !paused && !lost && !sazScene} onRatio={onBudget} />
    {sazScene ? <SazScene hit={sazHit} reduced={reducedMotion} performing={recitalPlaying} /> : ashStep === null ? <>
      <RoomLightPool />
      <BatchRoot><Suspense fallback={null}>{active ? <RegionalWorld /> : <Garden />}{active && <QuestMarkers highlight={highlight} />}</Suspense></BatchRoot>
      <CharacterController active={active} paused={paused || lost} />
      {active && <TransferProps />}
    </> : <AshScene step={ashStep} reduced={reducedMotion} />}
  </Canvas>{!warm && !lost && !sazScene && <div role="status" className="pointer-events-none absolute bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-sm bg-[#19231bd9] px-4 py-2 font-serif text-sm text-[#f4e9d3]">Dünya hazırlanıyor…</div>}{lost && <div role="alert" className="absolute inset-0 z-40 grid place-content-center gap-4 bg-[#1c241f] p-6 text-center text-[#f6ebd7]">
    <p>Grafik bağlantısı kesildi. İlerlemen kaydedildi.</p>
    <button className="min-h-11 rounded bg-[#e7bd70] px-4 font-semibold text-[#20180e] focus-visible:outline-2 focus-visible:outline-offset-4" onClick={() => {
      useGame.getState().configure({ quality: 'Düşük' });
      input.reset = true;
      setRevision(previous => previous + 1);
      setLost(false);
    }}>Düşük grafikle devam et</button>
  </div>}</>;
}
