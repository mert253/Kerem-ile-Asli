import { strict as assert } from 'node:assert';
import { opening } from '../src/data/dialogues';
import { closing } from '../src/data/storyText';
import { memoryBeats, activeWord, branchEcho, retryExplanation, eliminateWrongAnswers } from '../src/data/narrative';

const beats = memoryBeats(opening[0].text, 'opening', 0);
for (const label of ['İsfahan', 'Şah', 'Keşiş', 'Bahçe', 'İhtiyar', 'Elma', 'Ayva', 'Rüya']) {
  assert(beats.some(beat => beat.label === label), `Opening must remember ${label}`);
}
assert(beats.every(beat => beat.index >= 0));
assert.deepEqual([...beats].sort((a,b) => a.index-b.index), beats, 'Memories follow words, not arbitrary icon order');
assert.equal(activeWord(beats, beats[0].index), 0);
assert.equal(activeWord(beats, beats[1].index), 1);
const final = memoryBeats(closing.text, 'closing', 0);
for (const label of ['Elma', 'Zengi', 'Laleli Dağı', 'Hızır', 'Kayseri', 'Hasene Hanım', 'Halep']) assert(final.some(beat => beat.label === label));
assert.equal(branchEcho({ character: 'asli', scene: 1, flags: { asli1: 'A' } })?.kind, 'dialogue');
assert.equal(branchEcho({ character: 'asli', scene: 1, flags: { asli1: 'B' } })?.kind, 'clue');
assert.equal(branchEcho({ character: 'kerem', scene: 1, flags: { asli1: 'A' } }), null);
assert.equal(branchEcho({ character: 'asli', scene: 2, flags: { asli1: 'A' } }), null);
assert(retryExplanation('quiz', 'Açıklayıcı bilgi').includes('Açıklayıcı bilgi'));
assert(retryExplanation('order', 'Önce verilen söz, sonra ayrılış.').includes('Önce verilen söz'));
assert.deepEqual(eliminateWrongAnswers(['x','right','y','z'], 'right'), ['x','y']);
assert.deepEqual(eliminateWrongAnswers(['right'], 'right'), []);
assert.deepEqual(eliminateWrongAnswers(['wrong','right'], 'right'), ['wrong']);
console.log('PASS: source-ordered opening memories, complete ending memory cycle, actual second-scene branch effects, explanatory retry feedback.');
