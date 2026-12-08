import { tuning } from '../data/tuning';
import { ceilingAt, resolveCollisions, surfaceAt } from '../world/terrain';
import { characterClearance } from './characterScale';
import { worldBounds } from '../world/assetCatalog';

type Vector = { x: number; y: number; z: number };
export function createMovement(position: Vector, previous: Vector = { ...position }, velocity: Vector = { x: 0, y: 0, z: 0 }) {
  return { position, previous, velocity, grounded: true, coyote: 0, jumpBuffer: 0, jumpTime: 0, landing: 0, travelled: 0 };
}
export type Movement = ReturnType<typeof createMovement>;
export function queueJump(state: Movement) { state.jumpBuffer = tuning.jumpBuffer; }

/** One fixed simulation step, shared by gameplay and movement regression tests. */
export function stepMovement(s: Movement, command: { x: number; z: number; jumpHeld: boolean }, dt = tuning.step) {
  const p = s.position, v = s.velocity, before = s.previous;
  before.x = p.x; before.y = p.y; before.z = p.z;
  const ground = surfaceAt(p.x, p.z, p.y);
  const grounded = p.y <= ground + 0.025 && v.y <= 0;
  s.coyote = grounded ? tuning.coyote : Math.max(0, s.coyote - dt);
  const moving = Math.hypot(command.x, command.z) > 0.01;
  const response = grounded ? moving ? tuning.acceleration : tuning.braking : tuning.airAcceleration;
  const dx = command.x - v.x, dz = command.z - v.z, change = Math.hypot(dx, dz);
  const factor = change > 0 ? Math.min(1, response * dt / change) : 0;
  v.x += dx * factor; v.z += dz * factor;
  let tookOff = false;
  if (s.jumpBuffer > 0 && s.coyote > 0) {
    v.y = tuning.jump; s.coyote = 0; s.jumpBuffer = 0; s.jumpTime = 0; tookOff = true;
  }
  s.jumpBuffer = Math.max(0, s.jumpBuffer - dt);
  s.jumpTime += dt;
  const cut = v.y > 0 && !command.jumpHeld && s.jumpTime > 0.1;
  v.y -= tuning.gravity * (cut ? 1.9 : v.y < 0 ? 1.22 : 1) * dt;
  const proposedX = p.x + v.x * dt, proposedZ = p.z + v.z * dt;
  const resolved = resolveCollisions(proposedX, proposedZ, tuning.radius, p.y);
  const nx = Math.max(worldBounds.minX, Math.min(worldBounds.maxX, resolved[0]));
  const nz = Math.max(worldBounds.minZ, Math.min(worldBounds.maxZ, resolved[1]));
  const floor = surfaceAt(nx, nz, p.y), ceiling = ceilingAt(nx, nz, p.y);
  let y = p.y + v.y * dt;
  if (grounded && !tookOff && floor >= p.y - 0.3 && floor <= p.y + 0.26) y = floor;
  s.landing *= Math.exp(-7 * dt);
  s.grounded = false;
  if (y <= floor && v.y <= 0) {
    if (!grounded) s.landing = Math.min(1, Math.abs(v.y) / 8);
    y = floor; v.y = 0; s.grounded = true;
  }
  if (v.y > 0 && y + characterClearance > ceiling) { y = Math.max(floor, ceiling - characterClearance); v.y = 0; }
  // Cancel the blocked velocity component so releasing a wall does not produce a sideways burst.
  if (Math.abs(nx - proposedX) > 1e-5) v.x = (nx - p.x) / dt;
  if (Math.abs(nz - proposedZ) > 1e-5) v.z = (nz - p.z) / dt;
  p.x = nx; p.y = y; p.z = nz;
  s.travelled = s.grounded ? Math.hypot(p.x - before.x, p.z - before.z) : 0;
}
