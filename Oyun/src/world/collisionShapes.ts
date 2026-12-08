type Point = readonly [number, number, number];
/** First intersection with an inflated vertical cylinder, including its caps. */
export function cylinderFraction(from: Point, to: Point, box: { x: number; z: number; y: number; h: number; radius: number }, padding = 0.22) {
  const x = from[0] - box.x, z = from[2] - box.z;
  const dx = to[0] - from[0], dz = to[2] - from[2], dy = to[1] - from[1];
  const radius = box.radius + padding;
  const a = dx * dx + dz * dz, b = x * dx + z * dz, c = x * x + z * z - radius * radius;
  let near = 0, far = 1;
  if (a < 1e-10) { if (c > 0) return 1; }
  else {
    const discriminant = b * b - a * c;
    if (discriminant < 0) return 1;
    const root = Math.sqrt(discriminant);
    near = Math.max(near, (-b - root) / a); far = Math.min(far, (-b + root) / a);
  }
  const low = box.y - padding, high = box.y + box.h + padding;
  if (Math.abs(dy) < 1e-10) { if (from[1] < low || from[1] > high) return 1; }
  else {
    const t1 = (low - from[1]) / dy, t2 = (high - from[1]) / dy;
    near = Math.max(near, Math.min(t1, t2)); far = Math.min(far, Math.max(t1, t2));
  }
  return near <= far && far >= 0 ? Math.max(0, near - 0.015) : 1;
}
