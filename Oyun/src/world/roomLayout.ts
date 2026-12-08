import { regions } from '../data/dialogues';
import { heightAt } from './landform';
import { tallEntryArch, tallEntryCollision } from './architectureLayout';

export type Room = {
  id: string; region: string; name: string; upper?: string;
  x: number; z: number; w: number; d: number;
  levels?: number; tall?: boolean; embedded?: boolean;
  use?: 'bed' | 'music' | 'map' | 'store' | 'stable' | 'shop' | 'hall';
};
export type Part = {
  x: number; z: number; w: number; d: number; h: number; y: number;
  color: string; kind?: 'floor' | 'roof' | 'furniture' | 'wall' | 'arch-infill';
};
export const floorHeight = 4.4;
export const groundFloorHeight = 0.14;
export const stairCount = 28;
export const rooms: Room[] = [
  { id: 'isf-divan', region: 'İsfahan', name: 'Divan salonu', x: 2, z: -40, w: 14, d: 12, tall: true, embedded: true, use: 'hall' },
  { id: 'isf-music', region: 'İsfahan', name: 'Müzik ve ozan odası', x: 22, z: -40, w: 14, d: 12, tall: true, embedded: true, use: 'music' },
  { id: 'isf-bed', region: 'İsfahan', name: 'Saray odaları', upper: 'Kerem’in odası', x: 52, z: -66, w: 20, d: 18, levels: 2, use: 'bed' },
  { id: 'isf-map', region: 'İsfahan', name: 'Harita odası', x: -35, z: -65, w: 20, d: 16, use: 'map' },
  { id: 'isf-store', region: 'İsfahan', name: 'Yolculuk deposu', x: 75, z: 18, w: 18, d: 16, use: 'store' },
  { id: 'isf-stable', region: 'İsfahan', name: 'Ahır', x: 75, z: 49, w: 20, d: 20, use: 'stable' },
  { id: 'zengi-priest', region: 'Zengi', name: 'Keşişin evi', upper: 'Aile odası', x: -48, z: -8, w: 22, d: 18, levels: 2, use: 'bed' },
  { id: 'zengi-west', region: 'Zengi', name: 'Köy evi', x: -68, z: 48, w: 17, d: 15, use: 'store' },
  { id: 'zengi-east', region: 'Zengi', name: 'Köy sokağı', x: 68, z: 38, w: 17, d: 15, use: 'bed' },
  { id: 'road-inn', region: 'Gurbet Yolları', name: 'Han · avluya giriş', upper: 'Yolcu odaları', x: 40, z: -40, w: 28, d: 22, levels: 2, use: 'bed' },
  { id: 'road-village', region: 'Gurbet Yolları', name: 'Köylü kızların köyü', x: -30, z: -48, w: 22, d: 18, use: 'store' },
  { id: 'road-lodging', region: 'Gurbet Yolları', name: 'Yolcu konağı', x: -48, z: 15, w: 22, d: 18, use: 'bed' },
  { id: 'erz-mansion', region: 'Erzurum', name: 'Erzurum konağı', upper: 'Konak odaları', x: 0, z: -40, w: 28, d: 22, levels: 2, use: 'hall' },
  { id: 'erz-music', region: 'Erzurum', name: 'Saz odası', x: -43, z: 15, w: 20, d: 18, use: 'music' },
  { id: 'kay-priest', region: 'Kayseri', name: 'Keşişin kiraladığı ev', upper: 'Üst oda · çarşı penceresi', x: -30, z: -32, w: 22, d: 20, levels: 2, use: 'bed' },
  { id: 'kay-bey', region: 'Kayseri', name: 'Bey konağı · divan salonu', upper: 'Hasene Hanım’ın odası', x: 36, z: -42, w: 26, d: 22, levels: 2, use: 'hall' },
  { id: 'kay-prison', region: 'Kayseri', name: 'Zindan girişi', x: 40, z: 28, w: 18, d: 16, use: 'store' },
  { id: 'hal-pasha', region: 'Halep', name: 'Paşa konağı · divan', upper: 'Konak odaları', x: 38, z: -40, w: 28, d: 24, levels: 2, use: 'hall' },
  { id: 'hal-wedding', region: 'Halep', name: 'Düğün hazırlık odası', upper: 'Kumaş ve motif odası', x: -40, z: 18, w: 24, d: 20, levels: 2, use: 'bed' },
];
export function roomWorld(room: Room) {
  const region = regions.find(item => item.name === room.region)!;
  return { x: region.x + room.x, z: region.z + room.z };
}
export function stairFor(room: Room) {
  const start = room.d / 2 + 6, end = -room.d / 2 - 1.5;
  return { x: room.w / 2 + 2.2, start, end, w: 3.4, tread: (start - end) / stairCount };
}
export function landingFor(room: Room) {
  const stair = stairFor(room);
  const left = -2.15, right = stair.x + stair.w / 2 + 0.5;
  const back = stair.end - 2.5, front = -room.d / 2;
  // The portion leading back to the door stops beside the stair flight.
  // Only the transverse strip at the very top spans its width.
  const sections = [
    { left, right, back, front: stair.end },
    { left, right: stair.x - stair.w / 2, back: stair.end, front },
  ];
  return { left, right, back, front, sections };
}
export function roomParts(room: Room): Part[] {
  const parts: Part[] = [];
  const storyHeight = room.tall ? 8.4 : floorHeight;
  const levels = room.levels || 1;
  const stone = room.region === 'İsfahan' ? '#d4bc96' : room.region === 'Halep' ? '#c7ad89' : '#c5b697';
  const add = (x: number, y: number, z: number, w: number, h: number, d: number, color = stone, kind: Part['kind'] = 'wall') =>
    parts.push({ x, y, z, w, h, d, color, kind });
  for (let level = 0; level < levels; level++) {
    const y = level * storyHeight;
    const finishedFloor = level ? y : groundFloorHeight;
    add(0, finishedFloor - 0.12, 0, room.w, 0.24, room.d, level ? '#9c7955' : '#f5e9cf', 'floor');
    for (const side of [-1, 1]) {
      add(side * room.w / 2, y + storyHeight / 2, 0, 0.5, storyHeight, room.d);
      // Front: an open doorway below, a real observation window above.
      add(side * (room.w / 4 + 0.95), y + storyHeight / 2, room.d / 2, room.w / 2 - 1.9, storyHeight, 0.5);
      // Back door on each floor connects the upper landing and staircase.
      add(side * (room.w / 4 + 0.95), y + storyHeight / 2, -room.d / 2, room.w / 2 - 1.9, storyHeight, 0.5);
    }
    add(0, y + storyHeight - 0.5, room.d / 2, 3.8, 1, 0.5);
    add(0, y + storyHeight - 0.5, -room.d / 2, 3.8, 1, 0.5);
    if (room.tall) for (const z of [-room.d/2,room.d/2]) {
      for (const part of tallEntryCollision()) add(part.x,y+part.y,z,part.w,part.h,tallEntryArch.depth,stone,'arch-infill');
    }
    if (level) {
      add(0, y + 0.62, room.d / 2, 3.8, 1.24, 0.5);
      for (const side of [-1, 1]) {
        add(side * 1.63, y + 2.32, room.d / 2, 0.54, 2.16, 0.5);
      }
    }
    // Low divans, chests and bed frames stay out of the central route.
    add(-room.w / 2 + 2.1, finishedFloor + 0.36, -room.d / 2 + 3.2, 2.8, 0.72, 4.2, '#75543e', 'furniture');
    add(-room.w / 2 + 2.1, finishedFloor + 0.79, -room.d / 2 + 3.2, 2.7, 0.14, 4, room.use === 'bed' ? '#86636b' : '#63736b', 'furniture');
    add(room.w / 2 - 1.6, finishedFloor + 0.6, -room.d / 2 + 2, 2, 1.2, 2.3, '#795d40', 'furniture');
  }
  if (!room.embedded) {
    const top = levels * storyHeight;
    add(0, top + 0.1, 0, room.w + 1, 0.5, room.d + 1, '#d8c5a5', 'roof');
    for (const side of [-1, 1]) {
      add(side * room.w / 2, top + 0.64, 0, 0.38, 0.62, room.d + 0.38, '#ac956f');
      add(0, top + 0.64, side * room.d / 2, room.w - 0.38, 0.62, 0.38, '#ac956f');
    }
  }
  if (levels > 1) {
    const stair = stairFor(room);
    // Back gallery reaches the open upper door; the stair rises alongside the house.
    const deck = landingFor(room);
    for (const { left, right, back, front } of deck.sections) {
      add((left + right) / 2, floorHeight - 0.14, (back + front) / 2, right - left, 0.28, front - back, '#ad9878', 'floor');
    }
    add((deck.left + deck.right) / 2, floorHeight + 0.55, deck.back + 0.12, deck.right - deck.left, 1.1, 0.24, '#80684e');
    for (const x of [deck.left + 0.12, deck.right - 0.12]) {
      const end = x < 0 ? deck.front : stair.end;
      add(x, floorHeight + 0.55, (end + deck.back) / 2, 0.24, 1.1, end - deck.back, '#80684e');
    }
    // Bed the external rail in a low stringer that rises with the treads.
    for (let i = 0; i < stairCount; i++) {
      const height = floorHeight * (i + 1) / stairCount + 0.18;
      add(stair.x + stair.w / 2 + 0.15, height / 2, stair.start - (i + 0.5) * stair.tread,
        0.25, height, stair.tread, '#b6a181');
    }
  }
  return parts;
}
// Only spatial bindings; no story strings, ordering, rewards or choices live here.
const bindings: Record<string, Record<string, [string, number, number?, number?]>> = {
  'İsfahan': { sofu: ['isf-divan', 0], bowl: ['isf-bed', 1], dream: ['isf-bed', 1, 0, -4], divan: ['isf-divan', 0], saz: ['isf-music', 0], map: ['isf-map', 0], bag: ['isf-store', 0] },
  Zengi: { listen: ['zengi-priest', 0], engagement: ['zengi-priest', 1] },
  'Gurbet Yolları': { inn: ['road-inn', 0], mother: ['road-lodging', 0], cloth: ['road-village', 0] },
  Erzurum: { erzurum: ['erz-mansion', 0] },
  Kayseri: { window: ['kay-priest', 1, 0, 7], zindan: ['kay-prison', 0], hasene: ['kay-bey', 1], questions: ['kay-bey', 0], syllables: ['kay-bey', 0] },
  Halep: { pasha: ['hal-pasha', 0], officer: ['hal-pasha', 0], dress: ['hal-wedding', 0], symbols: ['hal-wedding', 1], motifs: ['hal-wedding', 1], knots: ['hal-wedding', 1, 0, -5] },
};
export function objectivePosition(region: string, id: string, fallback: [number, number, number]): [number, number, number] {
  if (region === 'Gurbet Yolları' && id === 'fountain') return [50, 0, -18.8];
  const outdoor: [number, number] | undefined =
    region === 'Kayseri' && (id === 'mother' || id === 'shop') ? [-19, 24] :
    region === 'Halep' && id === 'market' ? [-7, 14] :
    region === 'Halep' && id === 'fabric' ? [7, 34] : undefined;
  if (outdoor) {
    const center = regions.find(item => item.name === region)!;
    return [center.x + outdoor[0], 0, center.z + outdoor[1]];
  }
  const binding = bindings[region]?.[id];
  if (binding) {
    const room = rooms.find(item => item.id === binding[0])!;
    const center = roomWorld(room);
    return [center.x + (binding[2] || 0), binding[1] * floorHeight, center.z + (binding[3] || 0)];
  }
  if (region === 'Laleli Dağı') {
    const [x, z] = id === 'snow' ? [185, -400] : id === 'poem' ? [280, -450] : [250, -485];
    return [x, heightAt(x, z), z];
  }
  return fallback;
}
