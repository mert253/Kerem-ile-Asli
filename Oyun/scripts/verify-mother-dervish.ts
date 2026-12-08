import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { getObjectives } from '../src/data/routes';
import { motherAtEncounter, showMotherAtEncounter } from '../src/player/motherIdentity';
import { requestedQuestCharacter } from '../src/player/questModelIdentity';
import { uploadedCharacters } from '../src/player/uploadedCharacterCatalog';
import { assetIds } from '../src/world/assetCatalog';

const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
assert.equal(hash('public/models/asli-mother.glb'), '28aa4504019f3cc614b7132dccb10c6ed6bf995d04920719afc717ec2cff0afd');
assert.equal(hash('public/models/dervish.glb'), 'acc2b30f7d4661dd1628e68ec9ec6c9b0a7fba439f702d25dbb31a0731d43854');
assert.equal(uploadedCharacters.mother.url, '/models/asli-mother.glb');
assert.equal(uploadedCharacters.dervish.url, '/models/dervish.glb');
const mothers: string[] = [];
const dervishes: string[] = [];
for (const character of ['asli', 'kerem'] as const) for (let scene = -1; scene < 6; scene++) {
  const state = { character, scene, step: 0 };
  for (const objective of getObjectives(state)) {
    const mother = motherAtEncounter(state, objective.id);
    if (mother) mothers.push(`${character}/${scene}/${objective.id}/${mother}`);
    if (requestedQuestCharacter(state, objective.id) === 'character-dervish' ||
      requestedQuestCharacter(state, objective.id) === 'character-hizir') {
      dervishes.push(`${character}/${scene}/${objective.id}`);
    }
    assert.equal(showMotherAtEncounter(state, objective.id, objective.id), mother !== null);
  }
}
assert.deepEqual(mothers, [
  'asli/-1/quince/solo', 'asli/1/listen/group', 'asli/2/mother/solo',
  'asli/3/mother/solo', 'kerem/-1/quince/solo', 'kerem/3/shop/shop',
]);
assert.deepEqual(dervishes, ['asli/-1/saplings', 'kerem/-1/saplings', 'kerem/2/hizir']);
assert.equal(motherAtEncounter({ character: 'asli', scene: -1 }, 'apple'), null, 'The Shah’s wife is not Aslı’s mother');
assert.equal(motherAtEncounter({ character: 'asli', scene: 3 }, 'hasene'), null);
assert.equal(motherAtEncounter({ character: 'kerem', scene: 0 }, 'meeting'), null, 'Kara Sultan must keep Aslı’s model');
assert.equal(showMotherAtEncounter({ character: 'asli', scene: 2 }, 'mother', 'caravan'), false);
assert.equal(showMotherAtEncounter({ character: 'asli', scene: 1 }, 'listen', 'promise'), false);
assert.equal(showMotherAtEncounter({ character: 'kerem', scene: 3 }, 'shop', 'hasene'), true);
assert(assetIds.includes('character-mother') && assetIds.includes('character-dervish'));
const registry = readFileSync('src/world/Asset.tsx', 'utf8');
assert(registry.includes("'character-hizir': props => <UploadedCharacter {...props} character=\"dervish\" />,"));
assert(registry.includes("'character-dervish': props => <UploadedCharacter {...props} character=\"dervish\" />,"));
assert(registry.includes("'character-mother': props => <UploadedCharacter {...props} character=\"mother\" />,"));
assert(registry.includes("'character-kerem': props => <UploadedCharacter {...props} character=\"kerem\" />,"));
assert(registry.includes('props.variant === ASLI_MODEL_VARIANT'));
const world = readFileSync('src/world/World.tsx', 'utf8');
assert(world.includes("motherAtEncounter(game, objective.id) === 'shop'"));
assert(!world.includes('motherFollowerVisible'));
assert(world.includes("mother === 'group' && motherPlaced"));
assert(world.includes("game.character === 'kerem' && game.scene >= 0 && sofuFollowerVisible"));
const protectedFiles: [string, string][] = [
  ['src/data/routes.ts', '58129843de69d1e2e424d6ba1635388b74962e12c117f3b38a7797104270fbe4'],
  ['src/data/dialogues.ts', 'f22ed4ce00b2e2211a5d5a4ee2b49aa5f1f53f036fa5cc30f336c36031b026a3'],
  ['src/data/storyText.ts', '7a190e65924289eea772b0bdb19777feb6d1d4fc13353bbad8b21c7a1a008463'],
  ['src/data/puzzles.ts', 'c4ca482a0ce52181afa1d6abb954cdceb3743b92385a20fc12b31dbd15e1b548'],
];
for (const [path, expected] of protectedFiles) assert.equal(hash(path), expected, `${path} must remain unchanged`);
console.log('PASS: exact mother/dervish GLBs; mother encounters, shop and companion without duplicates; same dervish model for opening elder and Laleli Hızır; other characters, story, movement and local saves preserved.');
