import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { getObjectives, getTarget, routes } from '../src/data/routes';
import { scenery, designFor, buildingLayout, peripheralLayout, landscapeLayout } from '../src/world/sceneDesign';
import { colliders, resolveCollisions } from '../src/world/terrain';
import { regions } from '../src/data/dialogues';
import { assetIds, palaceSolids, roadLinks, worldBounds } from '../src/world/assetCatalog';
import { rooms, roomWorld } from '../src/world/roomLayout';

const seen = new Set<string>();
const missionPoints: [number, number][] = [];
let targets = 0;
for (const character of ['asli', 'kerem'] as const) {
  for (let scene = -1; scene < routes[character].length; scene++) {
    const objectives = getObjectives({ character, scene, step: 0 });
    assert(objectives.length >= 3, 'A scene must require multiple destinations');
    assert(new Set(objectives.map(item => item.position.join(','))).size >= 3);
    for (let step = 0; step < objectives.length; step++) {
      const state = { character, scene, step };
      const target = getTarget(state);
      const profile = designFor(state);
      seen.add(profile.key);
      assert(profile.center.every(Number.isFinite));
      const [x, y, z] = target.position;
      assert.deepEqual(resolveCollisions(x, z, 0.35, y), [x, z], `${character}/${scene}/${target.id} obstructed`);
      missionPoints.push([x, z]);
      targets++;
    }
    assert(designFor({ character, scene, step: objectives.length }).key);
  }
}
for (const key of Object.keys(scenery)) assert(seen.has(key), `${key} never used`);
for (const region of regions) {
  const layout = peripheralLayout(region.name);
  assert.equal(layout.length, 32);
  for (const item of layout) {
    assert(Number.isFinite(item.x + item.z + item.h + item.w));
    assert(Math.hypot(item.x, item.z) - Math.max(item.w, item.d) > 85);
    if (item.kind === 'house') assert(colliders.some(box => box.x === item.x + region.x && box.z === item.z + region.z));
  }
}
assert.equal(assetIds.length, new Set(assetIds).size);
assert(assetIds.includes('palace') && assetIds.includes('character-asli'));
assert.equal(designFor({ character: 'kerem', scene: 0, step: 1 }).key, 'dream');
assert.equal(designFor({ character: 'kerem', scene: 2, step: 3 }).key, 'mountain');
assert.equal(designFor({ character: 'kerem', scene: 2, step: 6 }).key, 'inn');
assert.equal(buildingLayout('Laleli Dağı').length, 0);
// Palace has a continuous six-metre-wide central passage, not a solid box.
for (let z = -7; z <= 7; z += 0.5) {
  for (const x of [-1, 0, 1]) {
    assert(!palaceSolids.some(b => Math.abs(x - b.x) < b.w / 2 + 0.35 && Math.abs(z - b.z) < b.d / 2 + 0.35));
    const wx = -800 + 12 + x; const wz = -450 - 40 + z;
    assert.deepEqual(resolveCollisions(wx, wz, 0.35), [wx, wz]);
  }
}
for (const file of ['World.tsx', 'Scenery.tsx', 'Asset.tsx', 'Architecture.tsx', 'PropModel.tsx', 'Landscape.tsx', 'RoomModel.tsx', 'TerrainView.tsx']) {
  const source = readFileSync(`src/world/${file}`, 'utf8');
  assert(!/TextureLoader|useGLTF|GLTFLoader|\/environments\//.test(source), `${file} requires external imagery/model`);
}
const wilderness = landscapeLayout();
assert(wilderness.tree.length > 50 && wilderness.rock.length > 20);
assert.deepEqual(landscapeLayout(), wilderness, 'World placement must remain deterministic');

// Check connectivity using the actual collision resolver, not just region labels.
// This is a coarse ground-navigation test, not a browser/animation acceptance test.
const spacing = 4;
const width = Math.floor((worldBounds.maxX - worldBounds.minX) / spacing) + 1;
const depth = Math.floor((worldBounds.maxZ - worldBounds.minZ) / spacing) + 1;
const blocked = new Uint8Array(width * depth);
const visited = new Uint8Array(width * depth);
const queue = new Int32Array(width * depth);
const point = (index: number) => [
  worldBounds.minX + index % width * spacing,
  worldBounds.minZ + Math.floor(index / width) * spacing,
];
for (let index = 0; index < blocked.length; index++) {
  const [x, z] = point(index); const [rx, rz] = resolveCollisions(x, z, 0.35);
  blocked[index] = Math.abs(rx - x) + Math.abs(rz - z) > 0.001 ? 1 : 0;
}
const indexAt = (x: number, z: number) =>
  Math.round((z - worldBounds.minZ) / spacing) * width + Math.round((x - worldBounds.minX) / spacing);
let head = 0; let tail = 0;
const start = indexAt(-800, -416);
assert(!blocked[start]);
queue[tail++] = start; visited[start] = 1;
while (head < tail) {
  const index = queue[head++];
  const col = index % width;
  const next = [
    col > 0 ? index - 1 : -1, col < width - 1 ? index + 1 : -1,
    index >= width ? index - width : -1, index + width < blocked.length ? index + width : -1,
  ];
  for (const candidate of next) if (candidate >= 0 && !blocked[candidate] && !visited[candidate]) {
    visited[candidate] = 1; queue[tail++] = candidate;
  }
}
// A four-metre grid can miss a usable 3.8m doorway. Test the outdoor approach
// here; verify-elevation continuously traverses the door and upstairs route.
const approach = ([x, z]: number[]) => {
  const room = rooms.find(room => {
    const center = roomWorld(room);
    return Math.abs(x - center.x) < room.w / 2 && Math.abs(z - center.z) < room.d / 2;
  });
  if (!room) return [x, z];
  const center = roomWorld(room);
  return [center.x, center.z + room.d / 2 + 3];
};
const entrances = rooms.map(room => {
  const center = roomWorld(room);
  return [center.x, center.z + room.d / 2 + 3];
});
for (const [x, z] of [...missionPoints.map(approach), ...entrances, ...regions.map(r => [r.x, r.z])]) {
  let approachable = false;
  const nearest = indexAt(x, z);
  for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
    const candidate = nearest + dx + dz * width;
    if (candidate < 0 || candidate >= visited.length || !visited[candidate]) continue;
    const [px, pz] = point(candidate);
    if (Math.hypot(px - x, pz - z) <= 4.5) approachable = true;
  }
  assert(approachable, `Unreachable interaction range at ${x}, ${z}`);
}
const connected = new Set<string>(['İsfahan']);
for (let pass = 0; pass < regions.length; pass++) for (const [from, to] of roadLinks) {
  if (connected.has(from)) connected.add(to);
  if (connected.has(to)) connected.add(from);
}
assert.equal(connected.size, regions.length);
console.log(`PASS: ${assetIds.length} procedural asset IDs; no photo/model loaders; ${targets} clear 3D mission points; coarse ground connectivity across 7 regions; palace passage; 224 peripheral objects; ${wilderness.tree.length + wilderness.rock.length} wilderness instances.`);
