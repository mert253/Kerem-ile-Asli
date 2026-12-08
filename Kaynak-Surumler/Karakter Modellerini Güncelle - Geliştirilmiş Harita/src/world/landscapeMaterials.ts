import * as THREE from 'three';
import steppe from '../assets/landscape/steppe.webp';
import track from '../assets/landscape/track.webp';
import strata from '../assets/landscape/strata.webp';
import orchard from '../assets/landscape/orchard.webp';
import roses from '../assets/landscape/roses.webp';
import cypress from '../assets/landscape/cypress.webp';

const sources = { steppe, track, strata, orchard, roses, cypress };
const cache = new Map<keyof typeof sources, THREE.Texture>();

// Owned by the world renderer and reused as regions stream in and out.
export function landscapeMap(key: keyof typeof sources) {
  const existing = cache.get(key);
  if (existing) return existing;
  const texture = new THREE.TextureLoader().load(sources[key]);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (key === 'steppe' || key === 'track' || key === 'strata' || key === 'orchard') texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  cache.set(key, texture);
  return texture;
}
