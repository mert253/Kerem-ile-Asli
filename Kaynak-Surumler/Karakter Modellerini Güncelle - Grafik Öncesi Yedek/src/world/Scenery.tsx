import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from './WorldLabel';
import * as THREE from 'three';
import { useShallow } from 'zustand/react/shallow';
import { useGame } from '../core/store';
import { getTarget, nearestRegion } from '../data/routes';
import { input } from '../core/input';
import { buildingLayout, designFor, outdoorMarketLayout, peripheralLayout, regionStyle, scenery } from './sceneDesign';
import { regions } from '../data/dialogues';
import { Asset, AssetInstances, type InstancePlacement } from './Asset';
import { DriveProp } from './DriveProp';
import { Block } from './Architecture';
import { rooms } from './roomLayout';
import { heightAt } from './landform';
import { MountainTerrain } from './TerrainView';
import { shelterSolids } from './terrain';
import { regionRadii } from './assetCatalog';
import { qualityProfiles } from './renderProfiles';
import { nightAmount } from './dayCycle';

type Point = [number, number, number];
function useGroundGrain() {
  const texture = useMemo(() => {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    let seed = 4931;
    for (let i = 0; i < size * size; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const grain = 222 + (seed >>> 27);
      data.set([grain, grain, grain, 255], i * 4);
    }
    const result = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    result.wrapS = result.wrapT = THREE.RepeatWrapping;
    result.repeat.set(80, 80);
    result.magFilter = THREE.LinearFilter;
    result.minFilter = THREE.LinearMipmapLinearFilter;
    result.generateMipmaps = true;
    result.needsUpdate = true;
    return result;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

export function WorldGround({ menu = false }: { menu?: boolean }) {
  const grain = useGroundGrain();
  const ground = useMemo(() => {
    const shape = new THREE.PlaneGeometry(menu ? 1600 : 2900, menu ? 1600 : 2300, 110, 88);
    const positions = shape.attributes.position;
    const shades = new Float32Array(positions.count * 3);
    const greener = new THREE.Color('#9aa866');
    const dry = new THREE.Color('#c4b287');
    const swatch = new THREE.Color();
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), z = positions.getY(i);
      const blend = 0.51 + 0.23 * Math.sin(x * 0.015 + z * 0.024)
        + 0.16 * Math.cos(x * 0.038 - z * 0.031) + 0.1 * Math.sin((x + z) * 0.077);
      swatch.copy(greener).lerp(dry, THREE.MathUtils.clamp(blend, 0, 1)).toArray(shades, i * 3);
    }
    shape.setAttribute('color', new THREE.BufferAttribute(shades, 3));
    return shape;
  }, [menu]);
  useEffect(() => () => ground.dispose(), [ground]);
  return <group>
    <mesh geometry={ground} rotation={[-Math.PI / 2, 0, 0]} position={menu ? [0, -0.16, 0] : [50, -0.16, 50]} receiveShadow>
      <meshStandardMaterial vertexColors map={grain} bumpMap={grain} bumpScale={0.06} roughness={0.96} />
    </mesh>
    {!menu && <MountainTerrain />}
    {(menu ? [{ name: 'İsfahan', x: 0, z: 0 }] : regions).map(region => <mesh key={region.name}
      rotation={[-Math.PI / 2, 0, 0]} position={[region.x, -0.12, region.z]} receiveShadow>
      <circleGeometry args={[menu ? 260 : regionRadii[region.name] || 182, 64]} />
      <meshStandardMaterial color={scenery[regionStyle(region.name)].ground} map={grain} bumpMap={grain} bumpScale={0.07} roughness={0.95}
        transparent onBeforeCompile={shader => {
          shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 groundLocal;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\ngroundLocal = uv * 2.0 - 1.0;');
          shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 groundLocal;')
            .replace('#include <color_fragment>', `#include <color_fragment>
              float meadow = sin(groundLocal.x * 37.0 + groundLocal.y * 21.0)
                * cos(groundLocal.y * 29.0 - groundLocal.x * 13.0);
              diffuseColor.rgb *= mix(vec3(0.88, 0.92, 0.78), vec3(1.12, 1.05, 0.98), meadow * 0.5 + 0.5);
              diffuseColor.a *= 1.0 - smoothstep(0.76, 1.0, length(groundLocal));`);
        }} depthWrite={false} />
    </mesh>)}
  </group>;
}

export const PeripheralScenery = memo(function PeripheralScenery({ region }: { region: string }) {
  const placements = useMemo(() => {
    const layout = peripheralLayout(region);
    const base = regions.find(item => item.name === region)!;
    const result: Record<'tree' | 'rock' | 'house', InstancePlacement[]> = { tree: [], rock: [], house: [] };
    for (const item of layout) {
      const kind = item.kind as keyof typeof result;
      result[kind].push({
        position: [item.x, heightAt(base.x + item.x, base.z + item.z) + (kind === 'rock' ? -2 : 0), item.z],
        scale: kind === 'tree' ? [item.w / 1.8, item.h / 8, item.w / 1.8] :
          kind === 'house' ? [item.w / 14, item.h / 8, item.d / 11] : [item.w * 0.8, item.h, item.w * 0.8],
      });
    }
    return result;
  }, [region]);
  return <group>
    <AssetInstances id="tree" items={placements.tree} />
    <AssetInstances id="rock" items={placements.rock} color={region === 'Laleli Dağı' ? '#acb6b2' : '#96917a'} />
    <AssetInstances id="house" items={placements.house} color={region === 'Halep' ? '#bda184' : '#bdaf92'} />
  </group>;
});

function Arcade({ at, count = 7 }: { at: Point; count?: number }) {
  return <group position={at}>
    <Block at={[0, 6.3, 0]} size={[count * 5, 0.6, 4.5]} />
    {Array.from({ length: count }, (_, i) =>
      <Asset key={i} id="arch" position={[(i - (count - 1) / 2) * 5, 0, 0]} scale={[2.1, 1.7, 1.6]} />,
    )}
  </group>;
}

function GardenDetails({ palace = false }: { palace?: boolean }) {
  return <group>
    {!palace && <>
      <Block at={[0, -0.04, 0]} size={[130, 0.12, 135]} color="#a8a57c" />
      <Block at={[0, 0.01, 0]} size={[12, 0.12, 125]} color="#d4c19c" />
      <Block at={[0, 0.02, 0]} size={[120, 0.13, 9]} color="#d8c7a7" />
      <Asset id="fountain" position={[0, 0.1, -18]} /><Arcade at={[0, 0, -83]} count={15} />
      {[-1, 1].map(side => <group key={side}>
        {[-60, -35, 0, 32, 58].map(z => <Asset key={z} id="tree" position={[side * 62, 0, z]} />)}
        {[-37, 34].map(z => <group key={z}>
          <Block at={[side * 24, 0.08, z]} size={[22, 0.15, 22]} color="#526c43" />
          {[-8, 0, 8].map(x => <Asset key={x} id="tree" variant="leafy" position={[side * 24 + x, 0, z]} />)}
        </group>)}
      </group>)}
    </>}
    {[-1, 1].map(side => <group key={side}>
      <Block at={[side * 3.7, 0.08, 32]} size={[0.3, 0.15, 40]} color="#e1cfaa" />
      <Block at={[side * 3.1, 0.045, 32]} size={[0.8, 0.04, 40]} color="#55918a" />
      {[-10, 13, 38, 60].map(z => <group key={z}>
        <Asset id="pot" position={[side * 5.2, 0.15, z]} color="#397c78" scale={0.9} />
        <Asset id="lantern" position={[side * 6.4, 0.1, z]} />
      </group>)}
    </group>)}
    {Array.from({ length: 16 }, (_, i) => <Block key={i} at={[0, 0.075, 12 + i * 3.2]} size={[5.4, 0.02, 0.09]} color="#a58f6a" />)}
  </group>;
}

function FountainPlanting() {
  return <group>
    {[-1, 1].map(side => <group key={side} position={[side * 8, 0, 0]}>
      <mesh position-y={0.13} receiveShadow><cylinderGeometry args={[2.05, 2.16, 0.26, 16]} /><meshStandardMaterial color="#b9a180" roughness={0.95} /></mesh>
      <mesh position-y={0.267} rotation-x={-Math.PI / 2}><circleGeometry args={[1.88, 24]} /><meshStandardMaterial color="#514733" roughness={1} /></mesh>
      {Array.from({ length: 19 }, (_, i) => {
        const angle = i * 2.39996;
        const r = Math.sqrt((i + 1) / 19) * 1.65;
        return <group key={i} position={[Math.cos(angle) * r, 0.27, Math.sin(angle) * r]} rotation-y={angle}>
          <mesh position-y={0.19}><coneGeometry args={[0.11, 0.4, 3]} /><meshStandardMaterial color={i % 2 ? '#57744b' : '#71804a'} /></mesh>
          {i % 2 === 0 && <mesh position-y={0.41} scale={[1, 0.42, 1]}><icosahedronGeometry args={[0.13, 1]} /><meshStandardMaterial color={['#bd635c', '#e0b15f', '#d2bbd0'][i % 3]} /></mesh>}
        </group>;
      })}
    </group>)}
  </group>;
}

function Town({ region }: { region: string }) {
  const halep = region === 'Halep';
  return <group>
    <Block at={[0, -0.01, 0]} size={[126, 0.12, 145]} color={halep ? '#bca483' : '#b5aa92'} />
    {buildingLayout(region).map((b, i) => <Asset key={i} id="house" position={[b.x, 0, b.z]}
      scale={[b.w / 14, b.h / 8, b.d / 11]} color={halep ? '#c2a581' : '#bfb49c'} />)}
    <Block at={[0, 0.049, -2]} size={[9.5, 0.06, 85]} color={halep ? '#beaa88' : '#a69d8d'} />
    {[-1, 1].map(side => <Block key={side} at={[side * 4.8, 0.061, -2]} size={[0.2, 0.07, 85]} color="#98856d" />)}
    {outdoorMarketLayout(region).map(({ x, z, rotation, textile, color }) => <group key={`${x}:${z}`} position={[x, 0.055, z]}>
      <Block at={[0, 0, 0]} size={[5.7, 0.045, 8.2]} color={halep ? '#a99274' : '#a49a8a'} />
      <Asset id="stall" variant={Math.abs(x) === 13 && z === -11 ? 'fish' : textile || (z === 34 && x > 0) ? 'textile' : undefined}
        position={[0, 0.025, 0]} rotation-y={rotation} color={color} />
    </group>)}
    <Arcade at={[0, 0, -84]} count={17} />
    {halep && <>
      <Block at={[0, -0.01, 48]} size={[44, 0.1, 32]} color="#d3b78c" />
      <Block at={[0, 0.05, 48]} size={[18, 0.04, 14]} color="#9e5950" />
      <Asset id="pavilion" position={[0, 0, -65]} />
      {[-15, 15].map(x => <group key={x}>
        <Asset id="lantern" position={[x, 0.1, 39]} />
        <Asset id="pot" position={[x, 0, 58]} color="#719081" />
      </group>)}
    </>}
    <Asset id="pavilion" position={[20, 0, 88]} />
    <Asset id="fountain" position={[20, 0.1, 74]} />
    <group position={[20, 0, 74]}><FountainPlanting /></group>
    {[-10, 50].map(x => <Asset key={x} id="tree" variant="leafy" position={[x, 0, 77]} />)}
  </group>;
}

function Roadside({ region }: { region: string }) {
  const mountain = region === 'Laleli Dağı';
  return <group>
    {!mountain && <Block at={[0, -0.01, 0]} size={[12, 0.12, 170]} color="#c6b08a" />}
    {Array.from({ length: mountain ? 16 : 10 }, (_, i) => <Asset key={i} id="rock"
      position={[(i % 2 ? 1 : -1) * (mountain ? 220 : 95 + i % 3 * 12), mountain ? heightAt(250 + (i % 2 ? 220 : -220), -550 + i * 17) + 2 : -1, -100 + i * 17]}
      rotation={[0, i * 1.7, 0]} scale={[24 + i % 3 * 8, mountain ? 40 + i % 3 * 15 : 11, 24 + i % 3 * 8]}
      color={mountain ? (i % 3 ? '#87918e' : '#d8dcd4') : '#9b9778'} />,
    )}
    {!mountain && <>
      {region === 'Erzurum' && <Block at={[0, -0.02, -5]} size={[96, 0.12, 80]} color="#c2b49b" />}
      {region === 'Gurbet Yolları' && <>
        <Block at={[40, -0.02, -5]} size={[35, 0.12, 40]} color="#bcaa8a" />
        {[-1, 1].map(side => <group key={side}>
          <Block at={[40 + side * 18, 5.1, -5]} size={[4, 0.4, 42]} color="#cfba96" />
          {[-20, -10, 0, 10].map(z => <Asset key={z} id="arch" position={[40 + side * 18, 0, z]} rotation={[0, Math.PI / 2, 0]} scale={[2.5, 1.4, 1.3]} />)}
        </group>)}
      </>}
      <Asset id="arch" position={[-20, 0, -82]} scale={[5, 3.2, 4]} />
      <Asset id="caravan" position={[-22, 0, 50]} />
      {region === 'Gurbet Yolları' && <group position={[-19, 0, 52]}><DriveProp name="feed-sack" size={0.85} /></group>}
      <Asset id="stall" position={[52, 0, 48]} color="#b18b49" />
      <Asset id="fountain" position={[-50, 0.1, -44]} />
      {[-72, 57].map(x => <Asset key={x} id="tree" variant="leafy" position={[x, 0, -38]} />)}
      {[-30, -10, 10, 30].map(x => <Asset key={x} id="pot" position={[x, 0, -70]} scale={1.5} />)}
    </>}
    {mountain && <>
      {shelterSolids.map((box, i) => <Asset id="rock" key={i} position={[box.x - 250, box.y + box.h / 2, box.z + 450]} scale={[box.w / 2, box.h / 2, box.d / 2]} color={i === 3 ? '#b9c3bd' : '#87928b'} />)}
      <Asset id="lantern" position={[-65, heightAt(185, -400), 47]} />
      <mesh position={[0, 121.2, 0]}><cylinderGeometry args={[0.09, 0.09, 2.4, 6]} /><meshStandardMaterial color="#6e6355" /></mesh>
      <Block at={[0.7, 122, 0]} size={[1.4, 0.7, 0.04]} color="#98544c" />
    </>}
  </group>;
}

export const RegionalSet = memo(function RegionalSet({ region }: { region: string }) {
  return <group>
    {region === 'Zengi' ? <>
      <GardenDetails />
      <Asset id="pavilion" position={[44, 0, -42]} />
      {[-1, 1].map(side => <Block key={side} at={[side * 63, 0.02, 24]} size={[7, 0.08, 95]} color="#c7b18d" />)}
      {Array.from({ length: 64 }, (_, i) => <mesh key={i} position={[(i % 2 ? -1 : 1) * (15 + i % 7 * 2.6), 0.4, -43 + Math.floor(i / 7) * 1.6]}>
        <icosahedronGeometry args={[0.32, 0]} /><meshStandardMaterial color={['#c56383', '#d6b561', '#b4a0c2'][i % 3]} />
      </mesh>)}
    </> : region === 'Kayseri' || region === 'Halep' ? <Town region={region} /> : <Roadside region={region} />}
    <InteriorDistrict region={region} />
  </group>;
});
export function InteriorDistrict({ region }: { region: string }) {
  return <group>{rooms.filter(room => room.region === region && !room.embedded).map(room =>
    <Asset key={room.id} id="interior" variant={room.id} position={[room.x, 0, room.z]} />,
  )}</group>;
}
export function PalaceDetails() { return <GardenDetails palace />; }

function DreamSetting({ at }: { at: Point }) {
  return <group position={at}>
    <DriveProp name="bowl" size={1.15}
      errorFallback={<Html center position={[0, 0.65, 0]}><span role="status" className="block w-40 rounded bg-[#292338] p-2 text-center text-sm text-[#fff1da]">Kâse modeli yüklenemedi.</span></Html>} />
    <Asset id="arch" position={[0, 0, -3.5]} scale={[2.8, 2, 1]} color="#9c91b1" />
    <pointLight position={[0, 2, 0]} color="#ffd38a" intensity={7} distance={10} />
    {[-3.9, 3.9].map(x => <Asset key={x} id="lantern" position={[x, 0, -2]} />)}
    {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[Math.sin(i * 2.4) * 3, 2.5 + i % 4 * 0.5, -1 + Math.cos(i * 2.4) * 2]}>
      <octahedronGeometry args={[0.07]} /><meshStandardMaterial color="#edda9f" emissive="#d8af60" emissiveIntensity={1.4} />
    </mesh>)}
  </group>;
}

export function SceneAtmosphere({ active }: { active: boolean }) {
  const game = useGame(useShallow(state => ({
    character: state.character, scene: state.scene, step: state.step, phase: state.phase,
    reducedMotion: state.settings.reducedMotion, quality: state.settings.quality,
  })));
  const [region, setRegion] = useState(() => nearestRegion(input.position).name);
  useEffect(() => {
    const timer = setInterval(() => setRegion(nearestRegion(input.position).name), 500);
    return () => clearInterval(timer);
  }, []);
  const storyProfile = designFor(game, active);
  const profile = active && game.phase === 'explore' &&
    Math.hypot(input.position[0] - storyProfile.center[0], input.position[2] - storyProfile.center[2]) > 175 ?
    { ...scenery[regionStyle(region)], key: regionStyle(region) } : storyProfile;
  const { scene } = useThree();
  const light = useRef<THREE.DirectionalLight>(null);
  const aim = useRef<THREE.Object3D>(null);
  const colors = useMemo(() => ({
    sky: new THREE.Color(), fog: new THREE.Color(), sun: new THREE.Color(),
    evening: new THREE.Color('#5978a5'), eveningFog: new THREE.Color('#91a6be'),
    dusk: new THREE.Color('#ffc692'), moon: new THREE.Color('#c6dbff'),
  }), []);
  useFrame(({ clock }, delta) => {
    const rate = game.reducedMotion ? 1 : 1 - Math.exp(-delta * 2);
    const night = active && profile.key !== 'dream' ? nightAmount(clock.elapsedTime) : 0;
    const twilight = Math.sin(night * Math.PI);
    if (scene.background instanceof THREE.Color) scene.background.lerp(colors.sky.set(profile.sky).lerp(colors.dusk, twilight * 0.6).lerp(colors.evening, night), rate);
    if (scene.fog instanceof THREE.Fog) scene.fog.color.lerp(colors.fog.set(profile.fog).lerp(colors.eveningFog, night), rate);
    if (light.current && aim.current) {
      const [x, y, z] = active ? input.position : [0, 0, 0];
      light.current.position.set(x - 35, y + 65 - twilight * 32, z + 15);
      light.current.intensity = THREE.MathUtils.lerp(Math.max(1.65, profile.sun * 1.55), 1.05, night);
      light.current.color.copy(colors.sun.set(profile.light).lerp(colors.dusk, twilight).lerp(colors.moon, night));
      aim.current.position.set(x, y, z - 20);
      light.current.target = aim.current;
    }
  });
  const target = getTarget(game);
  return <>
    <ambientLight intensity={0.65} color="#fff1df" />
    <hemisphereLight args={['#e2efff', '#b2a183', 1.25]} />
    <directionalLight key={game.quality} ref={light} intensity={profile.sun * 1.55} color={profile.light}
      castShadow shadow-mapSize={[qualityProfiles[game.quality].shadow, qualityProfiles[game.quality].shadow]}
      shadow-camera-near={1} shadow-camera-far={160}
      shadow-camera-left={-42} shadow-camera-right={42} shadow-camera-top={42} shadow-camera-bottom={-42}
      shadow-bias={-0.00015} shadow-normalBias={0.025} shadow-radius={3} />
    <object3D ref={aim} />
    {active && profile.key === 'dream' && target && <DreamSetting at={target.position} />}
  </>;
}
