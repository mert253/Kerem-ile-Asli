import { getObjectives, getTarget, nearestRegion } from '../data/routes';
import { regions } from '../data/dialogues';
import { roadLinks, worldBounds, type InstancePlacement } from './assetCatalog';
import { heightAt } from './landform';

export type SceneryKey = 'palace' | 'garden' | 'caravan' | 'inn' | 'mountain' | 'bazaar' | 'courtyard' | 'dream';
export const scenery = {
  palace: { image: 'palace', sky: '#e3cba5', fog: '#cfbd9c', ground: '#7d8659', light: '#ffe2b0', sun: 2.2 },
  garden: { image: 'fountain', sky: '#dce4cb', fog: '#bdc9ab', ground: '#73805a', light: '#fff0cb', sun: 1.9 },
  caravan: { image: 'caravan', sky: '#e5c99f', fog: '#c6b18e', ground: '#a39870', light: '#ffe1a8', sun: 2.2 },
  inn: { image: 'caravanserai', sky: '#d9c3a3', fog: '#c4b092', ground: '#a39870', light: '#ffdda4', sun: 1.8 },
  mountain: { image: 'highland', sky: '#bfcdd4', fog: '#bbc9cc', ground: '#bec7bf', light: '#e2edff', sun: 1.3 },
  bazaar: { image: 'bazaar', sky: '#e1c29e', fog: '#c8ac8a', ground: '#af9a77', light: '#ffdaa0', sun: 1.8 },
  courtyard: { image: 'courtyard', sky: '#d7bfab', fog: '#bfad99', ground: '#a79c7b', light: '#ffcf9b', sun: 1.5 },
  dream: { image: 'bowl', sky: '#929bb8', fog: '#9399ae', ground: '#797b71', light: '#e5d4ff', sun: 0.8 },
} as const;

export function regionStyle(region: string): SceneryKey {
  if (region === 'Zengi') return 'garden';
  if (region === 'Laleli Dağı') return 'mountain';
  if (region === 'Gurbet Yolları') return 'caravan';
  if (region === 'Erzurum') return 'inn';
  if (region === 'Kayseri') return 'bazaar';
  if (region === 'Halep') return 'courtyard';
  return 'palace';
}

export function peripheralLayout(region: string) {
  const style = regionStyle(region);
  return Array.from({ length: 32 }, (_, i) => {
    const angle = i * Math.PI * 2 / 32;
    const radius = 116 + i % 3 * 18;
    const kind = style === 'mountain' ? 'rock' :
      style === 'caravan' || style === 'inn' ? (i % 4 ? 'rock' : 'tree') :
      i % 4 === 0 ? 'house' : 'tree';
    return {
      x: Math.sin(angle) * radius, z: Math.cos(angle) * radius,
      kind, h: kind === 'rock' ? 15 + i % 5 * 7 : kind === 'house' ? 7 + i % 3 * 2 : 7 + i % 4,
      w: kind === 'rock' ? 18 + i % 4 * 4 : kind === 'house' ? 14 : 3,
      d: kind === 'house' ? 11 : 3,
    };
  });
}

export function designFor(state: { character: 'asli' | 'kerem'; scene: number; step: number }, active = true) {
  if (!active) return { key: 'palace' as SceneryKey, center: [0, 0, 0] as [number, number, number], ...scenery.palace };
  const targets = getObjectives(state);
  const target = getTarget(state) || targets[targets.length - 1];
  const region = nearestRegion(target.position);
  let key: SceneryKey = 'palace';
  if (region.name === 'Zengi') key = 'garden';
  if (region.name === 'Gurbet Yolları') key = target.id === 'inn' ? 'inn' : 'caravan';
  if (region.name === 'Laleli Dağı') key = 'mountain';
  if (region.name === 'Erzurum') key = 'inn';
  if (region.name === 'Kayseri') key = ['window', 'mother', 'hasene', 'questions', 'syllables'].includes(target.id) ? 'courtyard' : 'bazaar';
  if (region.name === 'Halep') key = state.scene === 5 || ['officer', 'pasha'].includes(target.id) ? 'courtyard' : 'bazaar';
  if (state.character === 'kerem' && state.scene === 0 && region.name === 'İsfahan' && ['bowl', 'dream'].includes(target.id)) key = 'dream';
  return { key, center: [region.x, 0, region.z] as [number, number, number], ...scenery[key] };
}

// Background street facades. Named destinations use shared, enterable room shells.
export function buildingLayout(region: string) {
  if (region === 'Kayseri' || region === 'Halep') return [-1, 1].flatMap(side =>
    [-58, -26, 6, 38].map((z, i) => ({ x: side * 72, z, w: 16, d: 24, h: 8 + i % 2 * 2 })),
  );
  return [];
}

// Two rows on the open square, clear of rooms, exterior stairs and the center aisle.
export function outdoorMarketLayout(region: string) {
  if (region !== 'Kayseri' && region !== 'Halep') return [];
  const stalls = [-1, 1].flatMap(side => [-36, -11, 14, 34].map((z, i) => ({
    x: side * 13,
    z,
    rotation: -side * Math.PI / 2,
    textile: (i + Number(side > 0)) % 2 === 0,
    color: ['#893f39', '#8c713f', '#3b7470', '#756080'][i],
  })));
  if (region === 'Kayseri') stalls.push({ x: -23, z: 24, rotation: Math.PI / 2, textile: false, color: '#6d7770' });
  return stalls;
}

export function landscapeLayout() {
  const layout: { tree: InstancePlacement[]; rock: InstancePlacement[] } = { tree: [], rock: [] };
  let i = 0;
  for (let x = worldBounds.minX + 30; x < worldBounds.maxX; x += 72) {
    for (let z = worldBounds.minZ + 30; z < worldBounds.maxZ; z += 72) {
      i++;
      const px = x + Math.sin(i * 13.7) * 18;
      const pz = z + Math.cos(i * 8.3) * 18;
      if (regions.some(r => Math.hypot(px - r.x, pz - r.z) < 178)) continue;
      if (roadLinks.some(([from, to]) => {
        const a = regions.find(r => r.name === from)!; const b = regions.find(r => r.name === to)!;
        const dx = b.x - a.x; const dz = b.z - a.z;
        const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / (dx * dx + dz * dz)));
        return Math.hypot(px - a.x - dx * t, pz - a.z - dz * t) < 14;
      })) continue;
      const tree = i % 3 !== 0;
      const size = 0.7 + i % 5 * 0.17;
      layout[tree ? 'tree' : 'rock'].push({
        position: [px, heightAt(px, pz) + (tree ? 0 : 0.5), pz],
        scale: tree ? [size, size, size] : [2 + size, 1.5 + size, 2 + size],
        rotation: i * 2.399,
      });
    }
  }
  return layout;
}
