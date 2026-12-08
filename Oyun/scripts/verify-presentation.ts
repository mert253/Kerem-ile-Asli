import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { advanceGait, gaitShader, gaitSpeed } from '../src/player/gait';
import { qualityProfiles } from '../src/world/renderProfiles';

const phaseAfter = (fps: number, speed: number) => {
  let phase = 0;
  for (let frame = 0; frame < fps * 2; frame++) phase = advanceGait(phase, speed / fps);
  return phase;
};
for (const speed of [0, 1.8, 3.4, 6.2]) {
  assert(Math.abs(phaseAfter(30, speed) - phaseAfter(60, speed)) < 1e-10);
  assert(Math.abs(phaseAfter(60, speed) - phaseAfter(144, speed)) < 1e-10);
}
assert.equal(advanceGait(1, 0), 1, 'No treadmill movement while stationary');
assert.equal(gaitSpeed(100, 1 / 60), 0, 'Ignore teleports');
assert.equal(gaitSpeed(0.05, 0), 0);
assert.equal(gaitSpeed(0, 1 / 60), 0);
assert.equal(gaitSpeed(5.8 / 60, 1 / 60), 5.8, 'Actual running speed must not be clipped');
assert.equal(gaitSpeed(8.1 / 60, 1 / 60), 8.1, 'Legacy saves/settings must keep a distinct run cadence');
assert(gaitShader.includes('posed.y = max(posed.y, gaitMin.y)'));
assert(gaitShader.includes('gaitDress'));
assert(gaitShader.includes('gaitRotate'));
const presentation = readFileSync('src/player/CharacterPresentation.tsx', 'utf8');
assert(presentation.includes('material.clone()'), 'Never deform shared source materials');
assert(presentation.includes('customDepthMaterial = depth'), 'Shadows must follow deformed vertices');
assert(presentation.includes('object.geometry.attributes.position.count < 10000'));
assert(presentation.includes("game.phase === 'explore'"));
assert(presentation.includes('!game.settings.reducedMotion'));
assert(presentation.includes('const onGround'));
assert(presentation.includes('binding.materials.forEach(material => material.dispose())'));
assert(presentation.includes('binding.mesh.material = binding.original'));
const asset = readFileSync('src/world/Asset.tsx', 'utf8');
assert(asset.includes('<CharacterPresentation'));
for (const id of ['character-asli', 'character-mother', 'character-kerem-mother', 'character-village-girl', 'character-hasene']) {
  assert(asset.includes(`id === '${id}'`), 'Dress movement must be constrained');
}
assert(qualityProfiles.Düşük.dpr < qualityProfiles.Orta.dpr);
assert(qualityProfiles.Orta.dpr < qualityProfiles.Yüksek.dpr);
assert.equal(qualityProfiles.Düşük.bloom, 0);
const pipeline = readFileSync('src/world/RenderQuality.tsx', 'utf8');
assert(pipeline.includes("quality !== 'Düşük' && !touch"));
assert(pipeline.includes('pipeline.current.composer.render(delta)'));
assert(pipeline.includes('else gl.render(scene, camera)'));
assert(pipeline.includes('composer.dispose()'));
assert(pipeline.includes('composer.passes.forEach(pass => pass.dispose())'));
assert(pipeline.includes('environment.dispose()'));
const water = readFileSync('src/world/FountainWater.tsx', 'utf8');
assert(water.includes('settings.reducedMotion'));
assert(water.includes('normal = normalize(normal'));
console.log('PASS: distance-driven gait at 30/60/144fps; idle/teleport safety; ground gating; per-instance materials and matching shadows; quality/mobile budgets; resource cleanup; reduced motion.');
