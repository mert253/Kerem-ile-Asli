import { useMemo } from 'react';
import { Asset, AssetInstances } from './Asset';
import { regions } from '../data/dialogues';
import { roadLinks } from './assetCatalog';
import { landscapeLayout } from './sceneDesign';
import { heightAt } from './landform';
import { RoadRibbon } from './TerrainView';
import { TreeInstances } from './Trees';
import type { InstancePlacement } from './assetCatalog';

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
    <AssetInstances id="rock" items={ridges} color="#a2a592" />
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
