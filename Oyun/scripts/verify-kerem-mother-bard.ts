import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { getObjectives } from '../src/data/routes';
import { isKeremsMother, bardPlacements, showRegionalBard } from '../src/player/supportingCharacterIdentity';
import { motherAtEncounter } from '../src/player/motherIdentity';
import { uploadedCharacters } from '../src/player/uploadedCharacterCatalog';
import { regions } from '../src/data/dialogues';
import { resolveCollisions, surfaceAt } from '../src/world/terrain';

for (const key of ['keremMother', 'bard'] as const) {
  const definition = uploadedCharacters[key];
  const bytes = readFileSync(`public${definition.url}`);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), definition.sha256);
  assert.equal(bytes.length, definition.bytes);
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + length));
  assert.equal(gltf.animations?.length || 0, 0);
  assert.equal(gltf.skins?.length || 0, 0);
  assert.equal(gltf.images.length, 3);
  assert(gltf.images.every((image: { uri?: string; bufferView?: number }) =>
    !image.uri && image.bufferView !== undefined));
  const triangles = gltf.meshes.reduce((total: number, mesh: {
    primitives: { indices: number }[];
  }) => total + mesh.primitives.reduce((sum, primitive) =>
    sum + gltf.accessors[primitive.indices].count / 3, 0), 0);
  assert.equal(triangles, definition.triangles);
}
const bindings: string[] = [];
for (const character of ['asli', 'kerem'] as const) for (let scene = -1; scene < 6; scene++) {
  const state = { character, scene, step: 0 };
  for (const objective of getObjectives(state)) {
    if (isKeremsMother(state, objective.id)) {
      bindings.push(`${character}/${scene}/${objective.id}`);
      assert.equal(motherAtEncounter(state, objective.id), null);
      assert.equal(objective.name, 'Şahın eşi');
    }
  }
}
assert.deepEqual(bindings, ['asli/-1/apple', 'kerem/-1/apple']);
assert.equal(isKeremsMother({ character: 'asli', scene: -1 }, 'quince'), false);
assert.equal(isKeremsMother({ character: 'kerem', scene: 3 }, 'shop'), false);
assert.deepEqual(bardPlacements.map(item => item.region), ['İsfahan', 'Halep']);
for (const placement of bardPlacements) {
  const region = regions.find(item => item.name === placement.region)!;
  const [dx, y, dz] = placement.position;
  const x = region.x + dx, z = region.z + dz;
  const floor = Math.max(y, surfaceAt(x, z, y));
  assert(Math.abs(surfaceAt(x, z, floor) - floor) < 0.05, 'Performer must stand on the floor');
  const [clearX, clearZ] = resolveCollisions(x, z, 0.8, floor);
  assert(Math.hypot(clearX - x, clearZ - z) < 0.05, 'Performer must not intersect room walls or furniture');
}
for (const character of ['asli', 'kerem'] as const) {
  assert.equal(showRegionalBard({ character, scene: -1 }, 'İsfahan'), false);
  assert.equal(showRegionalBard({ character, scene: 1 }, 'İsfahan'), true);
  assert.equal(showRegionalBard({ character, scene: 3 }, 'Halep'), false);
  assert.equal(showRegionalBard({ character, scene: 4 }, 'Halep'), true);
  assert.equal(showRegionalBard({ character, scene: 5 }, 'Halep'), true);
  assert.equal(showRegionalBard({ character, scene: 4 }, 'Kayseri'), false);
}
const registry = readFileSync('src/world/Asset.tsx', 'utf8');
assert(registry.includes("'character-bard': props => <UploadedCharacter {...props} character=\"bard\" />"));
assert(registry.includes("'character-kerem-mother': props => <UploadedCharacter {...props} character=\"keremMother\" />"));
assert(registry.includes("'character-npc-male': props => <UploadedCharacter {...props} character=\"genericMan\" />"));
const app = readFileSync('src/App.tsx', 'utf8');
assert(app.includes('<OpeningMemory'));
assert(app.includes('text={opening[storyPage].text}')); 

const world = readFileSync('src/world/World.tsx', 'utf8');
assert(world.includes("isKeremsMother(game, objective.id) ? 'character-kerem-mother'"));
assert(world.includes('showRegionalBard(game, region.name)'));
assert(world.includes('id="character-bard"'));
console.log('PASS: original mother/bard GLBs and textures; Shah’s wife only; opening narrator, palace and wedding performers; grounded, unobstructed placements; separate generic-NPC identity.');
