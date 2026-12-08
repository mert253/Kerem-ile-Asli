// Local to the palace garden. Rendering and collision use the same bench seats.
export const palaceCourts = [[-46, -38], [47, -43]] as const;
export const palaceBenches = palaceCourts.flatMap(([x, z]) =>
  [-1, 1].map(side => ({ x: x + side * 5, z: z - 4.3, w: 3.15, d: 0.78 })));

export const palaceGate = { halfWidth: 3, base: 6.4, top: 12, front: 6, depth: 2.4, archScale: 2.3 };
// Underside of the front iwan. This is the inner quadratic in ArchModel,
// evaluated at the lateral position so the portal keeps its pointed opening.
export function portalSoffit(x: number) {
  const scale = palaceGate.archScale;
  const t = Math.sqrt(Math.max(0, 1 - Math.abs(x) / (0.87 * scale)));
  return Math.max(palaceGate.base, scale * (2.1 + 1.6 * t - 0.4 * t * t));
}
