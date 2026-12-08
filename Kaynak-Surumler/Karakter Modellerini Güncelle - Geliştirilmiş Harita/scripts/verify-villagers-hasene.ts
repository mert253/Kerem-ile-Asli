import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { getObjectives } from '../src/data/routes';
import { requestedSupportingCharacter } from '../src/player/supportingCharacterIdentity';
import { uploadedCharacters } from '../src/player/uploadedCharacterCatalog';
import { assetIds } from '../src/world/assetCatalog';

const originals = {
  genericMan: '1c228dc0f7dbe64f3f372a0166c697b90bbc64c0e59fc63fb1b2e4efee4ef42c',
  villageGirl: '48084161b4f90377516ad72e33f3cf8bafa9c8ff7ba6aacd7acc4483e635c6dc',
  hasene: '33b33ff6f0b64f8e730b915a90d78e15645e665b360cb321b848cc6d95a97630',
};
for (const key of ['genericMan', 'villageGirl', 'hasene'] as const) {
  const definition = uploadedCharacters[key];
  const bytes = readFileSync(`public${definition.url}`);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), originals[key]);
  assert.equal(definition.sha256, originals[key]);
  assert.equal(bytes.length, definition.bytes);
  assert.equal(bytes.toString('utf8', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + length));
  assert.equal(gltf.skins?.length || 0, 0);
  assert.equal(gltf.animations?.length || 0, 0);
  assert.equal(gltf.images.length, 3);
  assert(gltf.images.every((image: { uri?: string; bufferView?: number }) =>
    !image.uri && image.bufferView !== undefined));
  assert(gltf.buffers.every((buffer: { uri?: string }) => !buffer.uri));
  const triangles = gltf.meshes.reduce((sum: number, mesh: {
    primitives: { indices: number }[];
  }) => sum + mesh.primitives.reduce((total, primitive) =>
    total + gltf.accessors[primitive.indices].count / 3, 0), 0);
  assert.equal(triangles, definition.triangles);
}
const encounters: string[] = [];
for (const character of ['asli', 'kerem'] as const) for (let scene = -1; scene < 6; scene++) {
  const state = { character, scene, step: 0 };
  for (const objective of getObjectives(state)) {
    const model = requestedSupportingCharacter(state, objective.id);
    if (model) {
      assert.equal(objective.kind, 'talk');
      encounters.push(`${character}/${scene}/${objective.id}/${model}`);
    }
  }
}
assert.deepEqual(encounters, [
  'asli/3/hasene/character-hasene',
  'kerem/2/cloth/character-village-girl',
  'kerem/3/hasene/character-hasene',
]);
for (const character of ['asli', 'kerem'] as const) {
  for (let scene = -1; scene < 6; scene++) {
    for (const id of ['apple', 'quince', 'saplings', 'mother', 'meeting', 'sofu',
      'listen', 'divan', 'pasha', 'officer', 'hizir', 'questions']) {
      assert.equal(requestedSupportingCharacter({ character, scene }, id), null);
    }
  }
}
const registry = readFileSync('src/world/Asset.tsx', 'utf8');
for (const [asset, model] of [
  ['npc-male', 'genericMan'], ['village-girl', 'villageGirl'], ['hasene', 'hasene'],
  ['kerem', 'kerem'], ['priest', 'priest'], ['mother', 'mother'],
  ['kerem-mother', 'keremMother'], ['bard', 'bard'], ['pasha', 'pasha'],
]) assert(registry.includes(`'character-${asset}': props => <UploadedCharacter {...props} character="${model}" />,`));
assert(registry.includes("'character-shah': ShahModel,"));
assert(registry.includes("'character-sofu': SofuModel,"));
assert(registry.includes('props.variant === ASLI_MODEL_VARIANT'));
assert(assetIds.includes('character-village-girl') && assetIds.includes('character-hasene'));
const world = readFileSync('src/world/World.tsx', 'utf8');
assert(world.includes('requestedSupportingCharacter(game, objective.id) ??'));
assert(world.indexOf('requestedQuestCharacter(game, objective.id) ??') <
  world.indexOf('requestedSupportingCharacter(game, objective.id) ??'));
const loader = readFileSync('src/player/UploadedCharacter.tsx', 'utf8');
assert(loader.includes("character === 'villageGirl' || character === 'hasene'"));
assert(loader.includes('scene = gltf.scene.clone(true)'));
assert(loader.includes('-bounds.min.y * scale'));
console.log('PASS: three original static GLBs with embedded textures; generic men separated from heroes; village girl at cloth encounter; Hasene on both routes; other identities preserved.');
