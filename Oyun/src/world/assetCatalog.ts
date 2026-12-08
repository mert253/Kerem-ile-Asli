import { pavilionStructure } from './architectureLayout';

export const assetIds = [
  'palace', 'pavilion', 'arch', 'dome', 'house', 'tree', 'rock',
  'fountain', 'lantern', 'pot', 'stall', 'caravan', 'bowl',
  'dress', 'relic', 'character-asli', 'character-kerem', 'interior', 'character-shah', 'character-sofu',
  'character-npc-male', 'character-priest', 'character-hizir', 'character-pasha',
  'character-mother', 'character-dervish',
  'character-kerem-mother', 'character-bard',
  'character-village-girl', 'character-hasene',
] as const;
export type AssetId = typeof assetIds[number];
export type Solid = { x: number; z: number; w: number; d: number; h: number; y?: number };
export type InstancePlacement = {
  position: [number, number, number]; scale: [number, number, number]; rotation?: number;
};

// Ground-level solids only: roofs/lintels must not seal walkable openings.
// Local metres, Y-up, forward +Z; replacements must respect this footprint.
export const palaceSolids: Solid[] = [
  { x: -22, z: 1, w: 3, d: 3, h: 19 },
  { x: 22, z: 1, w: 3, d: 3, h: 19 },
];
export const pavilionSolids: Solid[] = [-5.5, 5.5].flatMap(z =>
  [-9, -4.5, 0, 4.5, 9].map(x => ({ x, z, w: 0.6, d: 0.6, h: pavilionStructure.columnHeight })),
);

export const worldBounds = { minX: -1080, maxX: 1220, minZ: -720, maxZ: 820 };
export const regionRadii: Record<string, number> = {
  'İsfahan': 260, Zengi: 220, 'Laleli Dağı': 250,
  'Gurbet Yolları': 100, Erzurum: 150, Kayseri: 280, Halep: 300,
};
export const roadLinks = [
  ['İsfahan', 'Zengi'], ['Zengi', 'Gurbet Yolları'],
  ['Gurbet Yolları', 'Laleli Dağı'], ['Laleli Dağı', 'Erzurum'],
  ['Gurbet Yolları', 'Kayseri'], ['Erzurum', 'Kayseri'], ['Kayseri', 'Halep'],
] as const;
