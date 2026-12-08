import * as THREE from 'three';
import { pbrMap, type PbrSurface } from './PbrMaps';

export type Surface = 'stone' | 'wood' | 'cloth' | 'tile' | 'rug' | 'lattice' | 'dome' | 'paving' | 'plaster' | 'arch-stone';

export function surfaceFor(color: string): Surface {
  const rgb = new THREE.Color(color).getHex();
  const r = rgb >> 16, g = (rgb >> 8) & 255, b = rgb & 255;
  if (r > g * 1.28 && b > g * 0.86) return 'cloth';
  if (r < 165 && r > g * 1.13 && g > b * 1.17) return 'wood';
  if (g > r * 1.06) return 'plaster';
  return 'stone';
}

const maps = new Map<string, THREE.Texture>();
const materials = new Map<string, THREE.MeshStandardMaterial>();
function surfaceMap(file: string) {
  const cached = maps.get(file);
  if (cached) return cached;
  const map = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}materials/architecture/${file}.webp`);
  map.colorSpace = file.endsWith('-relief') ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  maps.set(file, map);
  return map;
}

// Batched blocks of different sizes share one geometry and material. Projecting each
// planar face in metres keeps masonry courses aligned across adjoining wall sections.
function projectBoxFaces(material: THREE.MeshStandardMaterial, metres: number) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      mat4 surfaceFrame = modelMatrix;
      #ifdef USE_INSTANCING
        surfaceFrame = modelMatrix * instanceMatrix;
      #endif
      vec3 p = (surfaceFrame * vec4(position, 1.)).xyz;
      vec3 local = vec3(dot(p, normalize(surfaceFrame[0].xyz)),
                        dot(p, normalize(surfaceFrame[1].xyz)),
                        dot(p, normalize(surfaceFrame[2].xyz)));
      vec3 face = abs(normal);
      vec2 metresUV = face.y > 0.5 ? local.xz : (face.x > 0.5 ? local.zy : local.xy);
      #ifdef USE_MAP
        vMapUv = metresUV / ${metres.toFixed(2)};
      #endif
      #ifdef USE_BUMPMAP
        vBumpMapUv = vMapUv;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = vMapUv;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = vMapUv;
      #endif
      #ifdef USE_AOMAP
        vAoMapUv = vMapUv;
      #endif
    `);
  };
  material.customProgramCacheKey = () => `metric-box-${metres}`;
}

export function surfaceMaterial(color: string, kind: Surface, projection?: 'box') {
  const key = `${kind}|${color}|${projection || 'uv'}`;
  const cached = materials.get(key);
  if (cached) return cached;
  const photographic = kind === 'stone' || kind === 'paving' || kind === 'wood';
  const map = photographic ? pbrMap(kind as PbrSurface, 'color') : surfaceMap(kind);
  const glazed = kind === 'dome' || kind === 'tile';
  const material = new THREE.MeshStandardMaterial({
    color, map,
    normalMap: photographic ? pbrMap(kind as PbrSurface, 'normal') : null,
    normalScale: new THREE.Vector2(kind === 'stone' ? 0.72 : 0.5, kind === 'stone' ? 0.72 : 0.5),
    roughnessMap: photographic ? pbrMap(kind as PbrSurface, 'arm') : null,
    aoMap: photographic ? pbrMap(kind as PbrSurface, 'arm') : null,
    aoMapIntensity: 0.58,
    roughness: glazed ? 0.26 : kind === 'wood' ? 0.82 : 0.94,
    metalness: glazed ? 0.07 : 0,
  });
  if (projection === 'box') {
    const metres = kind === 'stone' ? 2.8 : kind === 'paving' ? 4.8 : kind === 'wood' ? 2.8 : 2.4;
    projectBoxFaces(material, metres);
  }
  materials.set(key, material);
  return material;
}

export function SurfaceMaterial({ color = '#d4bd97', surface }: { color?: string; surface?: Surface }) {
  return <primitive object={surfaceMaterial(color, surface || surfaceFor(color))} attach="material" dispose={null} />;
}

export function blockMaterial(color: string, surface = surfaceFor(color)) {
  const fitted = surface === 'rug' || surface === 'lattice';
  return surfaceMaterial(color, surface, fitted ? undefined : 'box');
}
