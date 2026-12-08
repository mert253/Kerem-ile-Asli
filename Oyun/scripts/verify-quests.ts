import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { useGame, type State } from '../src/core/store';
import { getObjectives, getScene, getTarget, routes } from '../src/data/routes';
import { storyText, closing } from '../src/data/storyText';
import { puzzles } from '../src/data/puzzles';

const initial = { ...useGame.getState() };
const read = () => useGame.getState();
let verifiedTargets = 0;
let verifiedLines = 0;

if (process.env.SCENARIO_TEXT) {
  const source = readFileSync(process.env.SCENARIO_TEXT, 'utf8');
  for (const entry of Object.values(storyText)) {
    assert(source.includes(entry.inner), `Inner voice differs from attachment: ${entry.inner}`);
    for (const line of entry.dialogue) {
      assert(source.includes(line.text), `Dialogue differs from attachment: ${line.text}`);
      verifiedLines++;
    }
  }
  assert(source.includes(closing.text), 'Closing differs from attachment');
}

function assertSaveRoundTrip() {
  const current = read();
  const partial = useGame.persist.getOptions().partialize!(current);
  const serialized = JSON.parse(JSON.stringify(partial));
  const restored = useGame.persist.getOptions().merge!(serialized, initial) as State;
  assert.equal(restored.phase, current.phase);
  assert.equal(restored.scene, current.scene);
  assert.equal(restored.step, current.step);
  assert.equal(restored.totalHikmet, current.totalHikmet);
  assert.deepEqual(restored.claimedRewards, current.claimedRewards);
}

function play(character: 'asli' | 'kerem', branch: 'A' | 'B', final: 'traditional' | 'alternative') {
  useGame.setState({ ...initial });
  read().choose(character); read().finishIntro();
  assert.equal(read().character, character);
  for (let i = 0; i < 3; i++) assert(read().complete(getTarget(read()).id));
  assert.equal(read().phase, 'openingSummary');
  assert.equal(read().hikmet, 5);
  assert.equal(read().complete('quince'), false);
  assert.equal(read().hikmet, 5);
  read().beginRoute();
  const visitedScenes = new Set<number>();
  const spoken: string[] = [];
  for (let guard = 0; read().phase !== 'finished'; guard++) {
    assert(guard < 600, `${character} ${branch}: state machine stuck in ${read().phase}`);
    assertSaveRoundTrip();
    const state = read(); const scene = getScene(state)!; visitedScenes.add(state.scene);
    switch (state.phase) {
      case 'travel': state.arrive(); break;
      case 'explore': {
        const target = getTarget(state); assert(target);
        assert(target.position[0] >= -1000 && target.position[0] <= 1100);
        assert(target.position[2] >= -700 && target.position[2] <= 800);
        assert(state.complete(target.id));
        assert.equal(read().character, character);
        verifiedTargets++;
        break;
      }
      case 'dialogue': {
        const target = getTarget(state);
        const line = target.lines![state.dialogueIndex]; assert(line);
        spoken.push(line.text); state.advanceDialogue(); break;
      }
      case 'inner': case 'card': state.advancePresentation(); break;
      case 'puzzle': {
        const target = getTarget(state); const puzzle = puzzles[target.puzzle!]; assert(puzzle);
        if (puzzle.kind === 'match') {
          assert.equal(new Set(puzzle.pairs.map(pair => pair[0])).size, puzzle.pairs.length);
          assert.equal(new Set(puzzle.pairs.map(pair => pair[1])).size, puzzle.pairs.length);
        }
        if (puzzle.kind === 'order') assert.equal(new Set(puzzle.items).size, puzzle.items.length);
        if (puzzle.kind === 'quiz') for (const question of puzzle.questions) assert(question.options.includes(question.answer));
        state.solvePuzzle(); break;
      }
      case 'choice': {
        const beforeH = state.totalHikmet; state.chooseBranch(branch);
        if (read().phase === 'summary') {
          const after = read().totalHikmet;
          read().chooseBranch(branch); assert.equal(read().totalHikmet, after);
          assert(after >= beforeH);
        }
        break;
      }
      case 'bonus': assert.equal(state.pendingChoice, 'B'); state.chooseBranch('B', true); break;
      case 'summary': assert(state.flags[scene.id]); state.nextScene(); break;
      case 'final': {
        assert.equal(state.scene, 5);
        assert.equal(state.step, getObjectives(state).length);
        useGame.setState({ totalHikmet: 29 }); read().chooseFinal('alternative');
        assert.equal(read().phase, 'final', 'Alternative must remain locked below 30 total Hikmet');
        useGame.setState({ totalHikmet: state.totalHikmet });
        read().chooseFinal(final); break;
      }
      case 'ending': assert.equal(state.finalType, final); state.showClosing(); break;
      case 'closing': state.finishRoute(); break;
      default: assert.fail(`Unexpected phase: ${state.phase}`);
    }
  }
  assert.equal(visitedScenes.size, 6);
  assert.equal(read().screen, 'results');
  for (const scene of routes[character].filter(scene => scene.choices)) {
    assert.equal(read().flags[scene.id], branch, 'Every scene choice must survive item-transfer flags');
  }
  assert(read().completedRoutes.includes(character));
  const points = [read().totalHikmet, read().totalSevda];
  read().finishRoute(); assert.deepEqual([read().totalHikmet, read().totalSevda], points);
  for (const scene of routes[character]) {
    for (const line of storyText[scene.id].dialogue) assert(spoken.includes(line.text), `Unreachable dialogue: ${line.text}`);
  }
  const beforePurchase = read().totalHikmet;
  assert(read().purchase('entari'));
  assert.equal(read().totalHikmet, beforePurchase, 'Spending must not decrease total earnings');
  assert.equal(read().purchase('entari'), false);
  read().equip('entari'); assert.equal(read().equipped.includes('entari'), character === 'asli', 'Permanent collection items can only be worn by the matching avatar');
  const other = character === 'asli' ? 'kerem' : 'asli';
  read().choose(other);
  assert.equal(read().hikmet, 10, 'Second route starts with destiny bonus, not all prior points');
  assert.equal(read().sevda, 10);
  assert(read().owned.includes('entari'));
}
for (const character of ['asli', 'kerem'] as const) {
  for (const branch of ['A', 'B'] as const) {
    for (const final of ['traditional', 'alternative'] as const) play(character, branch, final);
  }
}
const legacy = useGame.persist.getOptions().merge!({
  started: true, introSeen: true, step: 3, hikmet: 5, cards: ['elma-motifi'],
  safePosition: [0, 0, 34], claimedRewards: ['opening-reward'],
}, initial) as State;
assert.equal(legacy.phase, 'openingSummary');
assert.equal(legacy.scene, -1);
assert.deepEqual(legacy.safePosition, [-800, 0, -416]);
assert.equal(legacy.totalHikmet, 5);
console.log(`PASS: 8 full route/branch/final paths; ${verifiedTargets} target visits; ${verifiedLines} source dialogue lines; saves, legacy migration, reward guards, final locks, shop and destiny bonus.`);
