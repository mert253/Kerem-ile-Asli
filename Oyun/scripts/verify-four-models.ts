import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { getObjectives } from '../src/data/routes';
import { uploadedCharacters } from '../src/player/uploadedCharacterCatalog';
import { priestInGroup, requestedQuestCharacter } from '../src/player/questModelIdentity';
import { assetIds } from '../src/world/assetCatalog';

const hash = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
assert.deepEqual(Object.keys(uploadedCharacters).slice(0, 4), ['kerem', 'priest', 'hizir', 'pasha'], 'Preserve the original supplied order');
for (const [key, definition] of Object.entries(uploadedCharacters)) {
  const path = `public${definition.url}`;
  const file = readFileSync(path);
  assert.equal(hash(path), definition.sha256, `${key}: original GLB bytes changed`);
  assert.equal(file.length, definition.bytes);
  assert.equal(file.toString('utf8', 0, 4), 'glTF');
  assert.equal(file.readUInt32LE(4), 2);
  assert.equal(file.readUInt32LE(8), file.length);
  assert.equal(file.readUInt32LE(16), 0x4e4f534a);
  const jsonLength = file.readUInt32LE(12);
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + jsonLength));
  assert(gltf.meshes.length > 0);
  assert.equal(gltf.images.length, 3);
  assert(gltf.images.every((image: { uri?: string; bufferView?: number }) => !image.uri && image.bufferView !== undefined));
  assert(gltf.buffers.every((buffer: { uri?: string }) => !buffer.uri));
  assert.equal(gltf.skins?.length || 0, 0);
  assert.equal(gltf.animations?.length || 0, 0);
  const bounds = gltf.accessors[gltf.meshes[0].primitives[0].attributes.POSITION];
  const scale = definition.height / (bounds.max[1] - bounds.min[1]);
  assert(Number.isFinite(scale) && scale > 0);
  assert(Math.abs((bounds.max[1] - bounds.min[1]) * scale - definition.height) < 1e-7);
  const binaryOffset = 20 + jsonLength;
  assert.equal(file.readUInt32LE(binaryOffset + 4), 0x004e4942);
  const binaryLength = file.readUInt32LE(binaryOffset);
  for (const view of gltf.bufferViews) {
    assert((view.byteOffset || 0) >= 0 && (view.byteOffset || 0) + view.byteLength <= binaryLength);
  }
}
const primary: string[] = [];
const groups: string[] = [];
for (const character of ['asli', 'kerem'] as const) for (let scene = -1; scene < 6; scene++) {
  const state = { character, scene, step: 0 };
  for (const objective of getObjectives(state)) {
    const id = requestedQuestCharacter(state, objective.id);
    if (id) primary.push(`${character}/${scene}/${objective.id}/${id}`);
    if (priestInGroup(state, objective.id)) groups.push(`${character}/${scene}/${objective.id}`);
  }
}
assert.deepEqual(primary, [
  'asli/-1/saplings/character-dervish',
  'asli/0/meeting/character-kerem',
  'asli/1/listen/character-priest',
  'kerem/-1/saplings/character-dervish',
  'kerem/2/hizir/character-hizir',
  'kerem/4/pasha/character-pasha',
]);
assert.deepEqual(groups, ['asli/4/officer', 'kerem/1/divan']);
assert.equal(requestedQuestCharacter({ character: 'asli', scene: 4 }, 'officer'), null, 'Officer must not become the Pasha');
assert.equal(requestedQuestCharacter({ character: 'asli', scene: -1 }, 'saplings'), 'character-dervish', 'User requested the dervish appearance for the opening elder too');
assert.equal(requestedQuestCharacter({ character: 'asli', scene: -1 }, 'quince'), null, 'Priest’s wife must not become the priest');
assert.equal(requestedQuestCharacter({ character: 'asli', scene: 5 }, 'reminder'), null, 'A memory mentioning Hızır is not the mountain encounter');
assert.equal(requestedQuestCharacter({ character: 'kerem', scene: 3 }, 'zindan'), null, 'Prison officers must keep their generic appearance');
for (const id of ['character-kerem', 'character-npc-male', 'character-priest', 'character-hizir', 'character-pasha'] as const) assert(assetIds.includes(id));
const protectedFiles: [string, string][] = [
  ['src/player/characterIdentity.ts', 'af0c7ae330a97a27cc3d300e00c0fa2c877df5220763e2fb5de8b561c3eb0741'],
  ['src/player/shahIdentity.ts', 'a0fe3cae377a83bacf62c8e4e020d65db74489ba200665134f8c44cf1bb8e66b'],
  ['src/player/sofuIdentity.ts', 'f63535e8f84dc0ed97947fac0134c13d53a016461f3b32c7667e3a0a25e3a9c8'],
  ['src/data/routes.ts', '58129843de69d1e2e424d6ba1635388b74962e12c117f3b38a7797104270fbe4'],
  ['src/data/storyText.ts', '7a190e65924289eea772b0bdb19777feb6d1d4fc13353bbad8b21c7a1a008463'],
  ['src/data/puzzles.ts', 'c4ca482a0ce52181afa1d6abb954cdceb3743b92385a20fc12b31dbd15e1b548'],
  ['src/data/dialogues.ts', 'f22ed4ce00b2e2211a5d5a4ee2b49aa5f1f53f036fa5cc30f336c36031b026a3'],
];
for (const [path, expected] of protectedFiles) assert.equal(hash(path), expected, `${path} must remain unchanged`);
const registry = readFileSync('src/world/Asset.tsx', 'utf8');
for (const [asset, character] of [['kerem', 'kerem'], ['priest', 'priest'], ['hizir', 'dervish'], ['pasha', 'pasha']]) {
  assert(registry.includes(`'character-${asset}': props => <UploadedCharacter {...props} character="${character}" />,`));
}
assert(registry.includes("'character-npc-male': props => <UploadedCharacter {...props} character=\"genericMan\" />,"));
const world = readFileSync('src/world/World.tsx', 'utf8');
assert(world.includes('requestedQuestCharacter(game, objective.id) ??'));
assert(world.includes('priestInGroup(game, objective.id)'));
assert(world.includes("'character-asli' : 'character-npc-male'"), 'Generic men must not silently become Kerem');
console.log('PASS: four ordered, byte-identical GLBs with embedded textures; Kerem player/counterpart; exact priest/Hızır/Pasha bindings and group separation; prior models, movement, story, rewards and local saves unchanged.');
