// Offline only. Requires Pillow and meshoptimizer 1.1.1 (already used by @types/three).
// NOTE: runtime GLBs are later compressed by compress-runtime-models.mjs; run this on uncompressed sources only.
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const typeRequire = createRequire(require.resolve('@types/three/package.json'));
const { MeshoptSimplifier: meshopt } = await import(typeRequire.resolve('meshoptimizer'));
await meshopt.ready;

const mobile = process.argv.includes('--mobile');
const source = mobile ? 'public/models/playable' : 'public/models';
const out = mobile ? 'public/models/mobile' : 'public/models/playable';
mkdirSync(out, { recursive: true });
const resize = `from PIL import Image
import io,sys
im=Image.open(sys.stdin.buffer).convert('RGB')
im.thumbnail((int(sys.argv[1]),int(sys.argv[1])),Image.Resampling.LANCZOS)
b=io.BytesIO()
im.save(b,format='JPEG',quality=90,subsampling=0,optimize=True)
sys.stdout.buffer.write(b.getvalue())`;
const aligned = data => Buffer.concat([data, Buffer.alloc((4 - data.length % 4) % 4)]);

for (const name of readdirSync(source).filter(name => name.endsWith('.glb'))) {
  const file = readFileSync(`${source}/${name}`);
  const jsonLength = file.readUInt32LE(12);
  const doc = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
  const binary = file.subarray(28 + jsonLength);
  const oldViews = doc.bufferViews;
  const oldAccessors = doc.accessors;
  const dataFor = index => {
    const view = oldViews[index];
    const start = view.byteOffset ?? 0;
    return binary.subarray(start, start + view.byteLength);
  };
  const chunks = [];
  let offset = 0;
  doc.accessors = [];
  doc.bufferViews = [];
  const push = (data, target) => {
    const index = doc.bufferViews.length;
    doc.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: data.length, ...(target ? { target } : {}) });
    const chunk = aligned(data);
    chunks.push(chunk); offset += chunk.length;
    return index;
  };
  const arrayFor = (index, Type) => {
    const accessor = oldAccessors[index];
    const view = oldViews[accessor.bufferView];
    if (view.byteStride || accessor.byteOffset) throw new Error(`Unexpected accessor layout in ${name}`);
    const data = dataFor(accessor.bufferView);
    return new Type(data.buffer, data.byteOffset, data.byteLength / Type.BYTES_PER_ELEMENT);
  };
  let total = 0;
  for (const mesh of doc.meshes) for (const primitive of mesh.primitives) {
    const p = arrayFor(primitive.attributes.POSITION, Float32Array);
    const uv = arrayFor(primitive.attributes.TEXCOORD_0, Float32Array);
    const idx = oldAccessors[primitive.indices].componentType === 5125
      ? arrayFor(primitive.indices, Uint32Array) : Uint32Array.from(arrayFor(primitive.indices, Uint16Array));
    const [indices] = meshopt.simplifyWithAttributes(idx, p, 3, uv, 2, [0.13, 0.13], null,
      Math.min(idx.length, mobile ? 162000 : 240000), 0.012, ['Permissive']);
    const [remap, count] = meshopt.compactMesh(indices);
    for (const [attribute, index] of Object.entries(primitive.attributes)) {
      const old = oldAccessors[index];
      const dimensions = Number(old.type.at(-1));
      const original = arrayFor(index, Float32Array);
      const next = new Float32Array(count * dimensions);
      for (let i = 0; i < remap.length; i++) if (remap[i] < count) {
        for (let j = 0; j < dimensions; j++) next[remap[i] * dimensions + j] = original[i * dimensions + j];
      }
      primitive.attributes[attribute] = doc.accessors.length;
      doc.accessors.push({ ...old, count, bufferView: push(Buffer.from(next.buffer), 34962) });
    }
    primitive.indices = doc.accessors.length;
    const compact = count < 65536 ? Uint16Array.from(indices) : indices;
    doc.accessors.push({ bufferView: push(Buffer.from(compact.buffer), 34963), type: 'SCALAR', componentType: compact instanceof Uint16Array ? 5123 : 5125, count: compact.length });
    total += compact.length / 3;
  }
  for (const [i, image] of doc.images.entries()) {
    const resized = execFileSync('python', ['-c', resize, i === 0 ? (mobile ? '1120' : '1536') : (mobile ? '512' : '1024')], { input: dataFor(image.bufferView), maxBuffer: 8 * 1024 * 1024 });
    image.bufferView = push(resized); image.mimeType = 'image/jpeg';
  }
  for (const material of doc.materials) if (material.alphaMode === 'OPAQUE') material.doubleSided = false;
  doc.buffers = [{ byteLength: offset }];
  const json = Buffer.from(JSON.stringify(doc));
  const jsonChunk = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
  const header = Buffer.alloc(20);
  header.write('glTF'); header.writeUInt32LE(2, 4);
  header.writeUInt32LE(header.length + jsonChunk.length + 8 + offset, 8);
  header.writeUInt32LE(jsonChunk.length, 12); header.write('JSON', 16);
  const binHeader = Buffer.alloc(8); binHeader.writeUInt32LE(offset); binHeader.write('BIN\0', 4);
  writeFileSync(`${out}/${name}`, Buffer.concat([header, jsonChunk, binHeader, ...chunks]));
  console.log(`${name}: ${total.toLocaleString()} triangles, ${(offset / 1e6).toFixed(2)} MB`);
}
