// Offline only, run LAST (after build-playable-models.mjs and its --mobile pass, which parse uncompressed GLBs).
// Lossless geometry: EXT_meshopt_compression on the original float attributes (no quantization),
// so legRig/SeatedKerem read bit-identical vertex data. Textures are re-encoded as WebP (quality 85).
// Master GLBs directly in public/models/ are never touched.
// Usage (deps are not project dependencies):
//   mkdir tmp && cd tmp && npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp
//   cp ../scripts/compress-runtime-models.mjs . && node compress-runtime-models.mjs <srcModelsDir> <outModelsDir>
// Props listed in `budgets` are additionally simplified (error-bounded meshoptimizer), after visual A/B checks.
// Lossless geometry (EXT_meshopt_compression, float attributes kept, no quantization) + WebP textures.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { textureCompress, simplify, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
// Triangle budgets for props (scanned, normal-mapped). Simplification is error-bounded: it stops early
// rather than exceed `error` (fraction of the mesh extent), so silhouettes are kept. Characters are untouched.
const budgets = {
  // Each budget was checked by rendering original vs simplified side by side. Map, bowl, hearth, pines
  // and market stalls visibly degraded, so they are intentionally absent (compressed losslessly only).
  'props/bag.glb': 20000, 'props/dress.glb': 10000, 'props/flowers.glb': 10000,
  'props/sapling.glb': 8000, 'props/saz.glb': 8000, 'props/lantern-pole.glb': 3000, 'props/feed-sack.glb': 5000,
};
const trisOf = doc => doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [src, dst] = process.argv.slice(2);
const files = [];
const walk = d => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : n.endsWith('.glb') && files.push(p.slice(src.length + 1)); } };
walk(src);
let before = 0, after = 0;
for (const f of files) {
  const doc = await io.read(join(src, f));
  const key = f.split(String.fromCharCode(92)).join('/'); const budget = budgets[key] ?? budgets['props/' + key]; const t0 = trisOf(doc);
  if (budget && t0 > budget) await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: budget / t0, error: key.includes('pine-distant') ? 0.03 : 0.008, lockBorder: false }));
  const t1 = trisOf(doc);
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 85 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  mkdirSync(dirname(join(dst, f)), { recursive: true });
  await io.write(join(dst, f), doc);
  const a = statSync(join(src, f)).size, b = statSync(join(dst, f)).size; before += a; after += b;
  console.log(f.padEnd(34), (a / 1e6).toFixed(2), '->', (b / 1e6).toFixed(2), 'MB', t0 === t1 ? '' : `tris ${t0} -> ${t1}`);
}
console.log('TOTAL', (before / 1e6).toFixed(1), '->', (after / 1e6).toFixed(1), 'MB');
