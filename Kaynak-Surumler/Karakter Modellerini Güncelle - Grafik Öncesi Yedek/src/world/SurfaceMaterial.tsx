import * as THREE from 'three';

export type Surface = 'stone' | 'wood' | 'cloth';
export function surfaceFor(color: string): Surface {
  const c = new THREE.Color(color);
  if (c.r > c.g * 1.45 && c.r > c.b * 1.3) return 'cloth';
  return c.r < 0.35 && c.r > c.b * 1.3 ? 'wood' : 'stone';
}
function makeTexture(kind: Surface) {
  const size = 128, data = new Uint8Array(size * size * 4);
  let seed = 781;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = (seed >>> 24) / 255;
    const rowY = y + Math.sin(x * Math.PI / 32) * 1.4;
    const row = Math.floor(rowY / 24);
    const colX = x + (row % 2) * 19 + Math.sin(y * Math.PI / 32) * 1.8;
    const block = Math.floor(colX / 38);
    const edge = Math.min(((rowY % 24) + 24) % 24, ((colX % 38) + 38) % 38);
    const shade = Math.sin(row * 16.2 + block * 34.7) * 16;
    const value = kind === 'stone' ? (edge < 1.4 ? 183 + noise * 18 : (edge < 3 ? 213 : 234) + shade * 0.64 + noise * 17) :
      kind === 'wood' ? 201 + Math.sin(x * 0.48 + Math.sin(y * 0.06) * 2) * 18 + noise * 25 :
      208 + ((x + y) % 2) * 17 + noise * 25;
    const i = (y * size + x) * 4;
    const gray = Math.round(Math.max(0, Math.min(255, value)));
    data[i] = gray; data[i + 1] = gray; data[i + 2] = gray; data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
// Shared maps and materials, owned at module level (never disposed): they are tiny and are
// reused across streamed regions, so no texture or material is created per block.
const textures = new Map<Surface, THREE.DataTexture>();
const materials = new Map<string, THREE.MeshStandardMaterial>();
function surfaceTexture(kind: Surface) {
  let result = textures.get(kind);
  if (!result) { result = makeTexture(kind); textures.set(kind, result); }
  return result;
}
export function surfaceMaterial(color: string, kind: Surface) {
  const key = `${kind}|${color}`;
  let result = materials.get(key);
  if (!result) {
    const texture = surfaceTexture(kind);
    result = new THREE.MeshStandardMaterial({
      color, map: texture, bumpMap: texture,
      bumpScale: kind === 'stone' ? 0.025 : 0.012, roughness: kind === 'cloth' ? 0.98 : 0.83,
    });
    materials.set(key, result);
  }
  return result;
}
// White base material per surface kind, tinted per instance by the batcher (see batching.tsx).
export function surfaceBaseMaterial(kind: Surface) {
  return surfaceMaterial('#ffffff', kind);
}
export function SurfaceMaterial({ color = '#d4bd97', surface }: { color?: string; surface?: Surface }) {
  const material = surfaceMaterial(color, surface || surfaceFor(color));
  return <primitive object={material} attach="material" dispose={null} />;
}
