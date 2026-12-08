import { regions } from '../data/dialogues';
import { buildingLayout, outdoorMarketLayout, peripheralLayout } from './sceneDesign';
import { palaceSolids, pavilionSolids, worldBounds, type Solid } from './assetCatalog';
import { floorHeight, groundFloorHeight, landingFor, rooms, roomParts, roomWorld, stairCount, stairFor } from './roomLayout';
import { heightAt } from './landform';
import { palaceBenches, palaceGate, portalSoffit } from './courtyardLayout';
import { fountainBasins } from './fountainLayout';
import { cylinderFraction } from './collisionShapes';
import { characterClearance } from '../player/characterScale';
import { palaceDrumSolids } from './architectureLayout';
export { heightAt } from './landform';

export type Collider = Solid & { y: number; floor?: boolean; radius?: number };
export const shelterBase = heightAt(185, -400);
export const shelterSolids: Collider[] = [
  { x: 178, z: -400, w: 2, d: 13, h: 6, y: shelterBase },
  { x: 192, z: -400, w: 2, d: 13, h: 6, y: shelterBase },
  { x: 185, z: -406, w: 14, d: 2, h: 6, y: shelterBase },
  { x: 185, z: -400, w: 16, d: 14, h: 1.4, y: shelterBase + 5.3 },
];
const roomBoxes: Collider[] = rooms.flatMap(room => {
  const center = roomWorld(room);
  return roomParts(room)
    .map(part => ({ x: center.x + part.x, z: center.z + part.z, w: part.w, d: part.d, h: part.h, y: part.y - part.h / 2, floor: part.kind === 'floor' }));
});
export const stairSolids: Collider[] = rooms.filter(room => (room.levels || 1) > 1).flatMap(room => {
  const center = roomWorld(room); const stair = stairFor(room);
  return Array.from({ length: stairCount }, (_, i) => ({
    x: center.x + stair.x, z: center.z + stair.start - (i + 0.5) * stair.tread,
    w: stair.w, d: stair.tread, h: floorHeight * (i + 1) / stairCount, y: 0, floor: true,
  }));
});
export const colliders: Collider[] = [
  ...palaceBenches.map(bench => ({ ...bench, x: bench.x + regions[0].x, z: bench.z + regions[0].z, y: 0, h: 1.28 })),
  ...palaceSolids.map(box => ({ ...box, x: box.x - 788, z: box.z - 490, y: 0 })),
  ...palaceDrumSolids.map(box => ({...box,x:box.x-788,z:box.z-490})),
  // Palace lintels, roof and central iwan are above the walking passage.
  ...Array.from({ length: 16 }, (_, i) => {
    const w = 2 * palaceGate.halfWidth / 16;
    const localX = -palaceGate.halfWidth + (i + 0.5) * w;
    const y = portalSoffit(localX);
    return { x: -788 + localX, z: -490 + palaceGate.front - palaceGate.depth / 2, w, d: palaceGate.depth, h: palaceGate.top - y, y };
  }),
  { x: -788, z: -490.5, w: 34, d: 13, h: 0.55, y: 8.225 },
  ...[[-843, -469], [-752, -475], [-306, -342], [620, 338], [920, 588], [900, 435]].flatMap(([x, z]) => [
    ...pavilionSolids.map(box => ({ ...box, x: box.x + x, z: box.z + z, y: 0 })),
    { x, z, w: 22, d: 13, h: 0.6, y: 5.9 },
  ]),
  ...regions.flatMap(region => buildingLayout(region.name).map(box => ({ ...box, x: box.x + region.x, z: box.z + region.z, y: 0 }))),
  ...regions.flatMap(region => peripheralLayout(region.name).filter(item => item.kind === 'house')
    .map(({ x, z, w, d, h }) => ({ x: x + region.x, z: z + region.z, w, d, h, y: heightAt(x + region.x, z + region.z) }))),
  ...roomBoxes, ...stairSolids, ...shelterSolids,
  ...[-1, 1].flatMap(side => [
    ...[-20, -10, 0, 10].flatMap(z => [-1, 1].map(end =>
      ({ x: 140 + side * 18, z: 20 + z + end * 2.59, w: 0.5, d: 0.82, h: 3, y: 0 }))),
    { x: 140 + side * 18, z: 15, w: 4, d: 42, h: 0.4, y: 4.9 },
  ]),
  ...regions.flatMap(region => outdoorMarketLayout(region.name).map(({ x, z }) =>
    ({ x: region.x + x, z: region.z + z, w: 2.76, d: 5.57, h: 1.45, y: 0 }))),
  ...fountainBasins,
];
// Static spatial hash shared by character and spring-arm camera.
const cellSize = 32;
// Cells hold collider indices under a numeric key; queries reuse a scratch list with a per-query stamp for de-duplication.
const cellKey = (cx: number, cz: number) => (cx + 4096) * 8192 + (cz + 4096);
const hash = new Map<number, number[]>();
colliders.forEach((box, index) => {
  for (let x = Math.floor((box.x - box.w / 2) / cellSize); x <= Math.floor((box.x + box.w / 2) / cellSize); x++) {
    for (let z = Math.floor((box.z - box.d / 2) / cellSize); z <= Math.floor((box.z + box.d / 2) / cellSize); z++) {
      const key = cellKey(x, z);
      const cell = hash.get(key);
      if (cell) cell.push(index); else hash.set(key, [index]);
    }
  }
});
const stamps = new Uint32Array(colliders.length);
let stamp = 0;
const nearby: Collider[] = [];
/** Returns a shared scratch list: valid until the next nearbyColliders call, do not retain or mutate it. */
export function nearbyColliders(x: number, z: number, radius = 5): readonly Collider[] {
  nearby.length = 0;
  if (++stamp === 0xffffffff) { stamps.fill(0); stamp = 1; }
  const x1 = Math.floor((x + radius) / cellSize), z1 = Math.floor((z + radius) / cellSize);
  for (let cx = Math.floor((x - radius) / cellSize); cx <= x1; cx++) {
    for (let cz = Math.floor((z - radius) / cellSize); cz <= z1; cz++) {
      const cell = hash.get(cellKey(cx, cz));
      if (!cell) continue;
      for (let i = 0; i < cell.length; i++) {
        const index = cell[i];
        if (stamps[index] === stamp) continue;
        stamps[index] = stamp;
        nearby.push(colliders[index]);
      }
    }
  }
  return nearby;
}
const floorAreas = rooms.map(room => {
  const upper = room.levels && room.levels > 1 ? { stair: stairFor(room), landing: landingFor(room) } : null;
  return { room, center: roomWorld(room), upper };
});
export function surfaceAt(x: number, z: number, feetY = 0) {
  let ground = heightAt(x, z);
  for (const { room, center, upper } of floorAreas) {
    const lx = x - center.x; const lz = z - center.z;
    const onFloor = Math.abs(lx) <= room.w / 2 && Math.abs(lz) <= room.d / 2;
    if (onFloor) ground = Math.max(ground, groundFloorHeight);
    if (!upper) continue;
    const { stair, landing } = upper;
    const onLanding = landing.sections.some(part => lx >= part.left && lx <= part.right && lz >= part.back && lz <= part.front);
    if ((onFloor || onLanding) && floorHeight <= feetY + 0.26) ground = Math.max(ground, floorHeight);
    if (Math.abs(lx - stair.x) <= stair.w / 2 && lz >= stair.end && lz <= stair.start) {
      const step = Math.min(stairCount, Math.floor((stair.start - lz) / stair.tread) + 1) * floorHeight / stairCount;
      if (step <= feetY + 0.26) ground = Math.max(ground, step);
    }
  }
  return ground;
}
export function resolveCollisions(x: number, z: number, radius: number, feetY = heightAt(x, z)): [number, number] {
  const candidates = nearbyColliders(x, z, 4);
  // A capsule's leading edge reaches the next tread before its centre does.
  // Include the locally reachable support when resolving the final landing lip.
  const supportedFeetY = Math.max(feetY, surfaceAt(x, z, feetY));
  for (let pass = 0; pass < 3; pass++) for (let c = 0; c < candidates.length; c++) {
    const box = candidates[c];
    if (box.floor && box.y + box.h <= supportedFeetY + 0.26) continue;
    if (feetY + characterClearance <= box.y + 0.01 || feetY >= box.y + box.h - 0.02) continue;
    if (box.radius !== undefined) {
      const dx = x - box.x, dz = z - box.z;
      const distance = Math.hypot(dx, dz), separation = box.radius + radius;
      if (distance < separation) {
        x = box.x + (distance > 1e-6 ? dx / distance : 1) * separation;
        z = box.z + (distance > 1e-6 ? dz / distance : 0) * separation;
      }
      continue;
    }
    const minX = box.x - box.w / 2; const maxX = box.x + box.w / 2;
    const minZ = box.z - box.d / 2; const maxZ = box.z + box.d / 2;
    const px = Math.max(minX, Math.min(maxX, x)); const pz = Math.max(minZ, Math.min(maxZ, z));
    const dx = x - px; const dz = z - pz;
    const distance = Math.hypot(dx, dz);
    if (distance >= radius) continue;
    if (distance > 0.00001) {
      x += dx / distance * (radius - distance); z += dz / distance * (radius - distance);
    } else {
      const acrossX = box.w / 2 + radius - Math.abs(x - box.x);
      const acrossZ = box.d / 2 + radius - Math.abs(z - box.z);
      if (acrossX < acrossZ) x += Math.sign(x - box.x || 1) * acrossX;
      else z += Math.sign(z - box.z || 1) * acrossZ;
    }
  }
  return [x, z];
}
export function ceilingAt(x: number, z: number, feetY: number) {
  let ceiling = Infinity;
  for (const box of nearbyColliders(x, z, 1)) {
    if (Math.abs(x - box.x) < box.w / 2 + 0.3 && Math.abs(z - box.z) < box.d / 2 + 0.3 && box.y >= feetY + 0.26) ceiling = Math.min(ceiling, box.y);
  }
  return ceiling;
}
export function safePosition(point: [number, number, number]): [number, number, number] {
  const x = Math.max(worldBounds.minX + 1, Math.min(worldBounds.maxX - 1, point[0]));
  const z = Math.max(worldBounds.minZ + 1, Math.min(worldBounds.maxZ - 1, point[2]));
  const y = surfaceAt(x, z, Math.max(point[1], heightAt(x, z)));
  const [nx, nz] = resolveCollisions(x, z, 0.36, y);
  return [nx, surfaceAt(nx, nz, y), nz];
}
// Inflated segment/AABB intersection; handles wall corners and elevated floors.
const low = new Float64Array(3), high = new Float64Array(3);
export function cameraFraction(from: [number, number, number], to: [number, number, number], padding = 0.22) {
  let fraction = 1;
  const reach = Math.hypot(to[0] - from[0], to[2] - from[2]) / 2 + 1;
  const boxes = nearbyColliders((from[0] + to[0]) / 2, (from[2] + to[2]) / 2, reach);
  for (let n = 0; n < boxes.length; n++) {
    const box = boxes[n];
    if (box.radius !== undefined) {
      fraction = Math.min(fraction, cylinderFraction(from, to, { ...box, radius: box.radius }, padding));
      continue;
    }
    low[0] = box.x - box.w / 2 - padding; low[1] = box.y - padding; low[2] = box.z - box.d / 2 - padding;
    high[0] = box.x + box.w / 2 + padding; high[1] = box.y + box.h + padding; high[2] = box.z + box.d / 2 + padding;
    let near = 0; let far = fraction;
    for (let axis = 0; axis < 3; axis++) {
      const direction = to[axis] - from[axis];
      if (Math.abs(direction) < 0.00001) {
        if (from[axis] < low[axis] || from[axis] > high[axis]) { far = -1; break; }
      } else {
        const a = (low[axis] - from[axis]) / direction; const b = (high[axis] - from[axis]) / direction;
        near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
      }
    }
    if (near <= far && far >= 0) fraction = Math.min(fraction, Math.max(0, near - 0.015));
  }
  for (let i = 1; i <= 24; i++) {
    const t = fraction * i / 24;
    const x = from[0] + (to[0] - from[0]) * t; const z = from[2] + (to[2] - from[2]) * t;
    if (from[1] + (to[1] - from[1]) * t < heightAt(x, z) + padding) return fraction * (i - 1) / 24;
  }
  return fraction;
}
