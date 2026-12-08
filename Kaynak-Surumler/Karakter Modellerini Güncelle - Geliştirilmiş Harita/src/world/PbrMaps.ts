import * as THREE from 'three';
import { compactGraphics } from '../player/modelProfile';

export type PbrSurface = 'stone' | 'paving' | 'wood' | 'bark';
type MapKind = 'color' | 'normal' | 'arm';
const maps = new Map<string, THREE.Texture>();

// Photographic CC0 material maps are bundled locally. Small devices use the
// matching reduced-resolution set so the art direction stays consistent.
export function pbrMap(surface: PbrSurface, kind: MapKind) {
  const file = surface + '-' + kind;
  const cached = maps.get(file);
  if (cached) return cached;
  const folder = compactGraphics() ? 'pbr/mobile' : 'pbr';
  const map = new THREE.TextureLoader().load(
    import.meta.env.BASE_URL + 'materials/' + folder + '/' + file + '.webp',
  );
  map.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = compactGraphics() ? 4 : 8;
  maps.set(file, map);
  return map;
}
