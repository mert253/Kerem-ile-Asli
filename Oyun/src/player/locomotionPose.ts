const TAU = Math.PI * 2;
const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function runBlend(speed: number) {
  const t = clamp((speed - 3.5) / 2.1);
  return t * t * (3 - 2 * t);
}

/** Metres per complete left/right cycle. Distance, not frame time, advances this cycle. */
export function cycleLength(speed: number) {
  const pace = Math.max(0, speed);
  return mix(clamp(1.05 + pace * 0.26, 1.05, 2.25), clamp(1.7 + pace * 0.25, 2.4, 4.1), runBlend(pace));
}

export function crossedFootstep(before: number, after: number) {
  return after !== before && (after < before || Math.floor(after / Math.PI) !== Math.floor(before / Math.PI));
}

/** Foot target in body-height units; the stance is linear so the sole stays planted. */
export function strideFoot(time: number, run: number) {
  const t = ((time % 1) + 1) % 1;
  const blend = clamp(run), support = mix(0.62, 0.44, blend), reach = mix(0.12, 0.18, blend);
  if (t < support) {
    const stance = t / support;
    return { z: reach * (1 - 2 * stance), lift: 0, toe: mix(-0.09, 0, clamp(stance * 4)) + mix(0.22, 0.38, blend) * clamp((stance - 0.72) / 0.28) };
  }
  const u = (t - support) / (1 - support), u2 = u * u, u3 = u2 * u;
  // Hermite endpoints preserve stance velocity through toe-off and heel strike.
  const tangent = -2 * reach * (1 - support) / support;
  const z = (2*u3-3*u2+1)*-reach + (u3-2*u2+u)*tangent + (-2*u3+3*u2)*reach + (u3-u2)*tangent;
  return { z, lift: Math.sin(Math.PI * u) ** 2 * mix(0.046, 0.105, blend), toe: -0.1 * Math.sin(Math.PI * u) };
}

/** Knee flexion is always positive; ankle compensation keeps the sole parallel to ground. */
export function solveLeg(down: number, z: number) {
  if (!Number.isFinite(down) || !Number.isFinite(z)) throw new Error('Leg target must be finite');
  const thigh = 0.225, shin = 0.208;
  const requested = Math.hypot(down, z);
  const distance = clamp(requested, Math.abs(thigh-shin)+0.001, thigh+shin);
  const scale = requested > 1e-8 ? distance / requested : 0;
  const safeDown = requested > 1e-8 ? down * scale : distance;
  const safeZ = z * scale;
  const knee = Math.acos(clamp((distance*distance-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1));
  const hip = Math.atan2(-safeZ,safeDown) - Math.atan2(shin*Math.sin(knee),thigh+shin*Math.cos(knee));
  return { hip, knee, down: safeDown, z: safeZ };
}

export function sampleLegPose(phase: number, amount: number, run: number, air = 0, land = 0, side = 0) {
  const strength = clamp(amount), flying = clamp(air), landing = clamp(land), blend = clamp(run);
  if (strength === 0 && flying === 0 && landing === 0) return { hip: 0, knee: 0, ankle: 0, down: 0.433, z: 0, hipDrop: 0 };
  const foot = strideFoot(phase / TAU + side * 0.5, blend);
  const hipDrop = mix(0.018,0.036,blend) * strength * (1-flying) + landing*0.035;
  const down = mix(0.433 - hipDrop - foot.lift*strength, side ? 0.325 : 0.29, flying);
  const z = mix(foot.z*strength, side ? -0.035 : 0.07, flying);
  const pose = solveLeg(down,z);
  return { ...pose, hipDrop, ankle: -pose.hip-pose.knee + foot.toe*strength*(1-flying) };
}
