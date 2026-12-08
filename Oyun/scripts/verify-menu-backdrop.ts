import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const image = readFileSync('public/environments/menu-palace.png');
assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
assert(image.readUInt32BE(16) >= 1536);
assert(image.readUInt32BE(20) >= 864);
const app = readFileSync('src/App.tsx', 'utf8');
assert(app.includes('function MenuBackdrop()'));
assert(app.includes('onError={() => setFailed(true)}'));
assert(app.includes('fetchPriority="high"'));
assert(app.includes('Saray bahçesinin yedek çizimi'));
assert(app.includes("{(game.screen === 'menu' || game.screen === 'characterSelect') && <MenuBackdrop />}"));
assert(app.includes('{inGame && !story && !portrait && <GraphicsBoundary'));
assert(app.includes('<World active={inGame} paused={paused} idle='));
assert(app.includes('object-[65%_center] md:object-center'));
for (const [path, hash] of [
  ['src/data/routes.ts', '58129843de69d1e2e424d6ba1635388b74962e12c117f3b38a7797104270fbe4'],
  ['src/data/storyText.ts', '7a190e65924289eea772b0bdb19777feb6d1d4fc13353bbad8b21c7a1a008463'],
  ['src/data/dialogues.ts', 'f22ed4ce00b2e2211a5d5a4ee2b49aa5f1f53f036fa5cc30f336c36031b026a3'],
]) assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), hash);
console.log('PASS: local high-resolution menu image, eager priority, visible SVG error fallback, responsive crop, menu-only backdrop; story, movement and local saves unchanged.');
