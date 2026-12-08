import { strict as assert } from 'node:assert';
import { rooms, floorHeight, roomWorld, stairFor, roomParts } from '../src/world/roomLayout';
import { heightAt, mountainTrail } from '../src/world/landform';
import { cameraFraction, ceilingAt, resolveCollisions, safePosition, surfaceAt } from '../src/world/terrain';
import { getObjectives, getTarget, routes } from '../src/data/routes';
import { useGame } from '../src/core/store';
import { input } from '../src/core/input';
import { interact } from '../src/quest/questEngine';
import { regionRadii, worldBounds } from '../src/world/assetCatalog';
import { regions } from '../src/data/dialogues';

let samples = 0;
function walkPath(points: [number, number][], initialY: number, label: string) {
  let y = initialY;
  for (let segment = 1; segment < points.length; segment++) {
    const from = points[segment - 1]; const to = points[segment];
    const count = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.075);
    for (let i = 1; i <= count; i++) {
      const x = from[0] + (to[0] - from[0]) * i / count;
      const z = from[1] + (to[1] - from[1]) * i / count;
      const [rx, rz] = resolveCollisions(x, z, 0.35, y);
      assert(Math.hypot(rx - x, rz - z) < 0.001, `${label}: blocked at ${x}, ${y}, ${z}`);
      const ground = surfaceAt(x, z, y);
      assert(Math.abs(ground - y) <= 0.26, `${label}: inaccessible step ${ground - y}`);
      assert(ceilingAt(x, z, y) >= ground + 1.72, `${label}: head hits ceiling`);
      y = ground; samples++;
    }
  }
  return y;
}
for (const room of rooms) {
  const center = roomWorld(room);
  // Exact entrance-to-centre traversal, with a player-sized collision radius.
  const entrance: [number, number][] = [[center.x, center.z + room.d / 2 + 2], [center.x, center.z]];
  const inside = walkPath(entrance, 0, `${room.id}/front door`);
  assert.equal(walkPath([...entrance].reverse(), inside, `${room.id}/exit`), 0);
  if ((room.levels || 1) > 1) {
    const stair = stairFor(room);
    const upperPath: [number, number][] = [
      [center.x + stair.x, center.z + stair.start + 1],
      [center.x + stair.x, center.z + stair.end],
      [center.x, center.z + stair.end],
      [center.x, center.z],
      [center.x, center.z + room.d / 2 - 1],
    ];
    const height = walkPath(upperPath, 0, `${room.id}/upper route`);
    assert(Math.abs(height - floorHeight) < 0.001);
    assert.equal(walkPath([...upperPath].reverse(), height, `${room.id}/stairs down`), 0);
    const saved = safePosition([center.x, height, center.z]);
    assert.equal(saved[1], floorHeight, 'Saving/recovery must retain upstairs height');
    const below: [number, number, number] = [center.x, 1.5, center.z];
    assert(cameraFraction(below, [center.x, 5.9, center.z]) < 0.7, 'Camera crossed an elevated floor');
    assert.equal(cameraFraction(below, [center.x + 0.5, 1.5, center.z + 0.5]), 1, 'Camera incorrectly treats room interior as a solid box');
    assert(roomParts(room).some(part => part.kind === 'floor' && part.y > 4));
  }
  const start: [number, number, number] = [center.x, 1.5, center.z];
  assert(cameraFraction(start, [center.x + room.w, 1.5, center.z]) < 0.6, `${room.id}: camera crosses side wall`);
}
assert.equal(heightAt(250, -450), 120);
assert.equal(heightAt(250, -200), 0);
assert.equal(heightAt(0, -450), 0);
assert.equal(heightAt(185, -400), heightAt(190, -400), 'Shelter terrace must be level');
// Full marked trail ascent: this also checks slope increments at walking resolution.
const trailHeight = walkPath(mountainTrail, heightAt(...mountainTrail[0]), 'Laleli trail');
assert.equal(trailHeight, 120);
assert(safePosition([250, 0, -450])[1] === 120, 'Old flat saves must recover onto the mountain');
for (const region of regions.filter(r => r.name !== 'Gurbet Yolları')) {
  const radius = regionRadii[region.name];
  assert(region.x - radius >= worldBounds.minX && region.x + radius <= worldBounds.maxX);
  assert(region.z - radius >= worldBounds.minZ && region.z + radius <= worldBounds.maxZ);
}
for (const character of ['asli', 'kerem'] as const) for (let scene = 0; scene < 6; scene++) {
  const original = routes[character][scene].tasks;
  const spatial = getObjectives({ character, scene, step: 0 });
  assert.deepEqual(spatial.map(({ position, ...story }) => story), original.map(({ position, ...story }) => story), 'Only physical objective coordinates may change');
}
const initial = { ...useGame.getState() };
useGame.setState({ character: 'asli', scene: 3, step: 0, phase: 'explore', screen: 'game' });
const upstairs = getTarget(useGame.getState()).position;
input.position = [upstairs[0], 0, upstairs[2]];
assert.equal(interact(), false, 'Upper-floor objective must not complete from below');
input.position = [...upstairs];
assert.equal(interact(), true, 'Window objective must work on its actual floor');
assert.equal(useGame.getState().safePosition[1], floorHeight);
useGame.setState(initial);
console.log(`PASS: ${rooms.length} enterable rooms; ${rooms.filter(r => (r.levels || 1) > 1).length} upper-floor routes; ${samples} continuous movement samples; 120m ascent; camera wall/floor occlusion; height-aware interaction and saves; objective semantics unchanged.`);
