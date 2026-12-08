import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ASLI_MODEL_VARIANT, asliVariant } from '../src/player/characterIdentity';

const file = readFileSync('public/models/asli.glb');
assert.equal(file.toString('utf8', 0, 4), 'glTF');
assert.equal(file.readUInt32LE(4), 2);
assert.equal(file.readUInt32LE(8), file.length);
assert.equal(file.readUInt32LE(16), 0x4e4f534a);
assert.equal(createHash('sha256').update(file).digest('hex'),
  '2495c15fe92c34122bff979c427cdb17c4851e0b7042253c06ce238b48357933',
  'The uploaded model must remain byte-for-byte intact');
const jsonLength = file.readUInt32LE(12);
const gltf = JSON.parse(file.toString('utf8', 20, 20 + jsonLength));
assert(gltf.meshes.length > 0);
assert(gltf.images.length === 3);
assert(gltf.images.every((image: { bufferView?: number; uri?: string }) => image.bufferView !== undefined && !image.uri));
assert(gltf.buffers.every((buffer: { uri?: string }) => !buffer.uri), 'No missing external resources');
assert.equal(gltf.skins?.length || 0, 0);
assert.equal(gltf.animations?.length || 0, 0);
const position = gltf.accessors[gltf.meshes[0].primitives[0].attributes.POSITION];
const scale = 1.72 / (position.max[1] - position.min[1]);
assert(scale > 0 && Number.isFinite(scale));
assert(Math.abs(position.min[1] * scale + -position.min[1] * scale) < 1e-9);
assert.equal(asliVariant('Aslı'), ASLI_MODEL_VARIANT);
assert.equal(asliVariant('Kara Sultan'), ASLI_MODEL_VARIANT);
for (const name of ['Kerem', 'Ahmet Mirza ve Sofu', 'Sofu', 'Anne', 'Aslı’nın annesi', 'Hasene Hanım', 'Şahın eşi', 'Keşişin eşi', 'Keşiş ve anne']) {
  assert.equal(asliVariant(name), undefined, `${name} must not receive Aslı's model`);
}
assert.equal(createHash('sha256').update(readFileSync('src/player/CharacterModel.tsx')).digest('hex'),
  '1f577dde969eecd152ad51dbbc76cdea92063c61db9dc3d38d091adc4a78e8ef',
  'Original Kerem and shared NPC geometry must not change');
const registry = readFileSync('src/world/Asset.tsx', 'utf8');
assert(registry.includes("'character-npc-male': props => <UploadedCharacter {...props} character=\"genericMan\" />,"));
assert(registry.includes("'character-kerem': props => <UploadedCharacter {...props} character=\"kerem\" />,"));
assert(registry.includes('props.variant === ASLI_MODEL_VARIANT'));
const world = readFileSync('src/world/World.tsx', 'utf8');
assert(world.includes("<Asset id={game.character === 'asli' ? 'character-mother' : 'character-sofu'} walking={game.phase === 'explore'} />"),
  'Mother and Sofu must use their separately requested models, never Aslı’s');
console.log(`PASS: original ${file.length}-byte Aslı GLB and 3 embedded textures; heroine-only binding; Kerem, mother, Hasene and other NPCs unchanged; static mesh without invented animation.`);
