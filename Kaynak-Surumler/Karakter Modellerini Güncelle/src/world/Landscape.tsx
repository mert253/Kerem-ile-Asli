import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Asset, AssetInstances } from './Asset';
import { regions } from '../data/dialogues';
import { roadLinks } from './assetCatalog';
import { landscapeLayout } from './sceneDesign';
import { heightAt } from './landform';
import { RoadRibbon } from './TerrainView';
import { TreeInstances } from './Trees';
import type { InstancePlacement } from './assetCatalog';
import { useGame } from '../core/store';

function VergeGrasses({ patches }: { patches: InstancePlacement[] }) {
  const grass = useRef<THREE.InstancedMesh>(null);
  const quality = useGame(state => state.settings.quality);
  const perPatch = quality === 'Düşük' ? 2 : 5;
  const blades = useMemo(() => {
    const position: number[] = [], colors: number[] = [];
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.40;
      const x = Math.cos(angle), z = Math.sin(angle);
      const height = 0.49 + (i % 4) * 0.14;
      const lean = 0.17 + (i % 3) * 0.09;
      const blade = [[x * 0.07 + z * 0.028,0,z * 0.07 - x * 0.028],
        [x * 0.07 - z * 0.028,0,z * 0.07 + x * 0.028],
        [x * lean + z * 0.019,height * 0.62,z * lean - x * 0.019],
        [x * lean - z * 0.019,height * 0.62,z * lean + x * 0.019],
        [x * lean * 2.2,height,z * lean * 2.2]];
      for (const j of [0,1,2, 2,1,3, 2,3,4]) {
        position.push(...blade[j]);
        colors.push(...(j < 2 ? [0.38,0.41,0.30] : j === 4 ? [1.10,1.02,0.81] : [0.84,0.85,0.68]));
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);
  useEffect(() => () => blades.dispose(), [blades]);
  useLayoutEffect(() => {
    const batch = grass.current;
    if (!batch) return;
    const dummy = new THREE.Object3D(), hue = new THREE.Color();
    const ochres = ['#9c975b', '#c2a56b', '#aaa168', '#b8ab77'];
    patches.forEach(({ position: [cx,,cz] }, i) => {
      for (let j = 0; j < perPatch; j++) {
        const a = i * 0.83 + j * 2.4, r = 0.45 + j * 0.31;
        const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        dummy.position.set(x, heightAt(x, z) - 0.04, z);
        dummy.rotation.y = a;
        dummy.scale.set(0.85 + 0.19 * (i % 3), 0.31 + 0.07 * ((i + j) % 5), 1);
        dummy.updateMatrix();
        const index = i * perPatch + j;
        batch.setMatrixAt(index, dummy.matrix);
        batch.setColorAt(index, hue.set(ochres[(i+j) % ochres.length]));
      }
    });
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    batch.computeBoundingSphere();
  }, [patches, perPatch]);
  if (!patches.length) return null;
  return <instancedMesh ref={grass} args={[blades, undefined, patches.length * perPatch]} receiveShadow>
    <meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} />
  </instancedMesh>;
}

export function Wilderness({ menu = false }: { menu?: boolean }) {
  const layout = useMemo(landscapeLayout, []);
  const ridges = useMemo(() => Array.from({ length: 48 }, (_, i) => {
    const angle = i * Math.PI * 2 / 48;
    return {
      position: [50 + Math.sin(angle) * (menu ? 430 : 1260), 20, 40 + Math.cos(angle) * (menu ? 430 : 1030)] as [number, number, number],
      scale: [70 + i % 4 * 19, 65 + i % 5 * 21, 65 + i % 3 * 23] as [number, number, number],
      rotation: i * 1.35,
    };
  }), [menu]);
  return <group>
    {!menu && <><TreeInstances items={layout.tree} shadows={false} /><AssetInstances id="rock" items={layout.rock} /></>}
    <AssetInstances id="rock" items={ridges} color="#959789" distant />
  </group>;
}

export function WorldRoads() {
  const paths = useMemo(() => [
    ...roadLinks.map(([from, to]) => {
      const a = regions.find(r => r.name === from)!; const b = regions.find(r => r.name === to)!;
      return Array.from({ length: 161 }, (_, i) => [a.x + (b.x - a.x) * i / 160, a.z + (b.z - a.z) * i / 160] as [number, number]);
    }),
    // The requested caravan corridor is independent of the scene's saved origin.
    Array.from({ length: 81 }, (_, i) => [-100 + 450 * i / 80, -50 + 130 * i / 80] as [number, number]),
  ], []);
  const verge = useMemo(() => {
    const shrubs: InstancePlacement[] = [];
    const stones: InstancePlacement[] = [];
    paths.forEach((path, route) => {
      for (let i = 5; i < path.length - 5; i += 3) {
        const [x, z] = path[i];
        if (regions.some(region => Math.hypot(x - region.x, z - region.z) < 112)) continue;
        const dx = path[i + 1][0] - x, dz = path[i + 1][1] - z;
        const length = Math.hypot(dx, dz);
        if (length < 0.001) continue;
        const seed = i * 8.7 + route * 3.94;
        for (const side of [-1, 1]) {
          const width = side * (6.2 + (1 + Math.sin(seed + side)) * 5.6);
          const px = x - dz / length * width, pz = z + dx / length * width;
          const size = 0.15 + (1 + Math.cos(seed - side)) * 0.073;
          const y = heightAt(px, pz);
          if (Math.abs(heightAt(px + 0.45, pz) - y) > 0.32) continue;
          if (y < 23 && (i + route + side) % 4 !== 0) shrubs.push({
            position: [px, y - size * 3.1, pz], scale: [size * 1.7, size, size * 1.49], rotation: seed,
          });
          else stones.push({
            position: [px, y + size * 0.12, pz], scale: [size * 3.3, size * 1.3, size * 2.2], rotation: seed,
          });
        }
      }
    });
    return { shrubs, stones };
  }, [paths]);
  return <group>
    {paths.map((path, i) => <RoadRibbon key={i} points={path} width={8} />)}
    <TreeInstances items={verge.shrubs} style="shrubs" />
    <VergeGrasses patches={verge.shrubs} />
    <AssetInstances id="rock" items={verge.stones} color="#a3997e" />
    {roadLinks.map(([from, to]) => {
      const a = regions.find(r => r.name === from)!; const b = regions.find(r => r.name === to)!;
      const rotation = Math.atan2(b.x - a.x, b.z - a.z);
      return <group key={`${from}-${to}`} position={[(a.x + b.x) / 2, heightAt((a.x + b.x) / 2, (a.z + b.z) / 2), (a.z + b.z) / 2]} rotation={[0, rotation, 0]}>
        {[-1, 1].map(side => <group key={side} position={[side * 6, 0, 0]}>
          <mesh position={[0, 1, 0]} castShadow><boxGeometry args={[0.18, 2, 0.18]} /><meshStandardMaterial color="#776044" /></mesh>
          <mesh position={[0, 1.8, 0]}><boxGeometry args={[1.5, 0.35, 0.12]} /><meshStandardMaterial color="#a38554" /></mesh>
          <Asset id="rock" position={[side * 3, 0.3, 7]} scale={[0.8, 0.6, 1.2]} />
        </group>)}
      </group>;
    })}
  </group>;
}
