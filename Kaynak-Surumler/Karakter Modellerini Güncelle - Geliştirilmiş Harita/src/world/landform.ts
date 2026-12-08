// Metres, Y-up. One source for the terrain mesh, movement and objective heights.
export const mountain = { x: 250, z: -450, radius: 250, summit: 120 };
const smooth = (t: number) => {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
};
function slope(x: number, z: number) {
  return 120 * smooth((245 - Math.hypot(x - mountain.x, z - mountain.z)) / 215);
}
export function heightAt(x: number, z: number) {
  const base = slope(x, z);
  // A level rock-shelter terrace, blended into the hillside without a seam.
  const distance = Math.hypot(x - 185, z + 400);
  return base + (slope(185, -400) - base) * (1 - smooth((distance - 10) / 16));
}
export const mountainTrail: [number, number][] = Array.from({ length: 241 }, (_, i) => {
  const t = i / 240;
  const radius = 241 * (1 - t);
  const angle = t * Math.PI * 2.5;
  let x = 250 + Math.sin(angle) * radius;
  let z = -450 + Math.cos(angle) * radius;
  const distance = Math.hypot(x - 185, z + 400);
  // Keep the marked ascent outside the rock shelter, not through its back wall.
  if (distance < 22) {
    x = 185 + (x - 185) / distance * 22;
    z = -400 + (z + 400) / distance * 22;
  }
  return [x, z];
});
