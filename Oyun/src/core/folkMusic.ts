import { regions } from '../data/dialogues';

export const folkTracks = [{
  region: 'Tüm bölgeler',
  title: 'Toprağa Yazılı',
  url: `${import.meta.env.BASE_URL}audio/topraga-yazili.mp3`,
  loop: true,
}];

export function trackForRegion(region: string) {
  const index = folkTracks.findIndex(track => track.region === region);
  return index < 0 ? 0 : index;
}

export function musicRegionAt(position: readonly number[], current: string) {
  const distance = (region: { x: number; z: number }) =>
    Math.hypot(position[0] - region.x, position[2] - region.z);
  const nearest = [...regions].sort((a, b) => distance(a) - distance(b))[0];
  const previous = regions.find(region => region.name === current);
  // Prevent oscillation when the player walks along a region boundary.
  return previous && distance(previous) < distance(nearest) + 35 ? current : nearest.name;
}
