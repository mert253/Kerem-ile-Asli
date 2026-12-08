import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { getObjectives } from '../src/data/routes';
import { assetIds } from '../src/world/assetCatalog';
import { showSofuAtEncounter, sofuEncounter, sofuFollowerVisible } from '../src/player/sofuIdentity';

const hash = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
const file = readFileSync('public/models/sofu.glb');
assert.equal(file.toString('utf8', 0, 4), 'glTF');
assert.equal(file.readUInt32LE(4), 2);
assert.equal(file.readUInt32LE(8), file.length);
assert.equal(file.readUInt32LE(16), 0x4e4f534a);
assert.equal(hash('public/models/sofu.glb'),
  '0859a2f46ae56befb22c426f133f15c3fd15cbece7b1a6881db86f657c109e81');
const length = file.readUInt32LE(12);
const gltf = JSON.parse(file.toString('utf8', 20, 20 + length));
assert(gltf.meshes.length > 0);
assert.equal(gltf.images.length, 3);
assert(gltf.images.every((image: { bufferView?: number; uri?: string }) => image.bufferView !== undefined && !image.uri));
assert(gltf.buffers.every((buffer: { uri?: string }) => !buffer.uri));
assert.equal(gltf.skins?.length || 0, 0);
assert.equal(gltf.animations?.length || 0, 0);
assert(assetIds.includes('character-sofu'));
const encounters: string[] = [];
for (const character of ['asli', 'kerem'] as const) for (let scene = -1; scene < 6; scene++) {
  const state = { character, scene, step: 0 };
  for (const objective of getObjectives(state)) {
    const role = sofuEncounter(state, objective.id);
    if (role) encounters.push(`${character}/${scene}/${objective.id}/${role}`);
    const fixed = showSofuAtEncounter(state, objective.id, objective.id);
    const following = sofuFollowerVisible(state, objective.id);
    if (character === 'kerem' && fixed) assert.equal(following, false, 'Do not duplicate Sofu next to his own encounter');
    if (character === 'asli') assert.equal(following, false, 'Aslı’s mother must not become Sofu');
    if (character === 'kerem' && !role) assert.equal(following, true, 'Sofu must use the existing travel companion movement');
  }
}
assert.deepEqual(encounters, ['asli/0/meeting/meeting', 'kerem/0/sofu/solo', 'kerem/1/divan/divan']);
assert.equal(showSofuAtEncounter({ character: 'kerem', scene: 0 }, 'sofu', 'bowl'), false);
assert.equal(showSofuAtEncounter({ character: 'kerem', scene: 1 }, 'divan', 'saz'), false);
assert.equal(showSofuAtEncounter({ character: 'asli', scene: 0 }, 'meeting', 'flower1'), true);
for (const id of ['mother', 'pasha', 'hasene', 'apple', 'quince', 'erzurum']) {
  assert.equal(sofuEncounter({ character: 'kerem', scene: 0 }, id), null);
}
const protectedFiles: [string, string][] = [
  ['src/player/AsliModel.tsx', 'd0ae1ec7361a2e66fd46879c95d92c458c3ce2daf6ea924bcacde3efb78e481d'],
  ['src/player/ShahModel.tsx', '0ded0e97f2b74be6ee9ce686d73d0a6b1936e6e61e922792287b58893be90240'],
  ['src/player/CharacterModel.tsx', '1f577dde969eecd152ad51dbbc76cdea92063c61db9dc3d38d091adc4a78e8ef'],
  ['src/player/CharacterController.tsx', 'd15b8289486a2df9f74f836e3ef84ef01247cebdf67f1d8bbce7f42c04c4cb5e'],
  ['src/player/characterIdentity.ts', 'af0c7ae330a97a27cc3d300e00c0fa2c877df5220763e2fb5de8b561c3eb0741'],
  ['src/player/shahIdentity.ts', 'a0fe3cae377a83bacf62c8e4e020d65db74489ba200665134f8c44cf1bb8e66b'],
  ['src/data/routes.ts', '58129843de69d1e2e424d6ba1635388b74962e12c117f3b38a7797104270fbe4'],
  ['src/data/storyText.ts', '7a190e65924289eea772b0bdb19777feb6d1d4fc13353bbad8b21c7a1a008463'],
  ['src/data/puzzles.ts', 'c4ca482a0ce52181afa1d6abb954cdceb3743b92385a20fc12b31dbd15e1b548'],
  ['src/data/dialogues.ts', 'f22ed4ce00b2e2211a5d5a4ee2b49aa5f1f53f036fa5cc30f336c36031b026a3'],
  ['src/core/store.ts', '239446278e6a541d2765b2c9e4929c3b69f26b37c64edd134c1cc0dac454d6b9'],
];
for (const [path, expected] of protectedFiles) assert.equal(hash(path), expected, `${path} must remain unchanged`);
const registry = readFileSync('src/world/Asset.tsx', 'utf8');
assert(registry.includes("'character-sofu': SofuModel,"));
assert(registry.includes("'character-npc-male': props => <UploadedCharacter {...props} character=\"genericMan\" />,"));
assert(registry.includes("'character-kerem': props => <UploadedCharacter {...props} character=\"kerem\" />,"));
assert(registry.includes("'character-shah': ShahModel,"));
const world = readFileSync('src/world/World.tsx', 'utf8');
assert(world.includes("game.character === 'asli' ? 'character-mother' : 'character-sofu'"));
assert(world.includes("sofuFollowerVisible(game, getTarget(game)?.id || '')"));
assert(world.includes("role === 'solo' && !placed"));
console.log(`PASS: original ${file.length}-byte Sofu GLB with 3 embedded textures; 3 existing encounter bindings and Kerem-route companion; no duplicate Sofu; Aslı, Kerem, Shah, other models and story/save files unchanged.`);
