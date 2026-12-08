// Length of one full gait cycle (two steps) in metres. Strides lengthen with speed like a real
// walk-to-run transition: a fixed 1.87 m cycle meant ~4.8 steps/s at walk speed and a frantic
// ~8.7 steps/s when running. Now: 3.5 m/s -> 1.87 m, walk 4.5 m/s -> ~2.2 m, run 8.1 m/s -> ~3.3 m.
export function gaitCycleLength(speed: number) {
  return Math.min(3.4, Math.max(1.6, 1.87 + (speed - 3.5) * 0.32));
}

export function advanceGait(phase: number, distance: number, speed = 3.5) {
  // Distance-driven: walking and running never depend on the display frame rate.
  return (phase + Math.max(0, Math.min(distance, 1)) * Math.PI * 2 / gaitCycleLength(speed)) % (Math.PI * 2);
}

// Leg swing amplitude for a speed: grows from walk into run (was capped at 1.35 for both).
export function gaitAmountFor(speed: number) {
  return speed > 0.15 ? Math.min(speed / 3.5, 1.55) : 0;
}

export function gaitSpeed(distance: number, delta: number) {
  return delta > 0 && distance < 2 ? Math.min(distance / delta, 7) : 0;
}

export const gaitShader = `
uniform float gaitPhase;
uniform float gaitAmount;
uniform float gaitClock;
uniform float gaitAlive;
uniform float gaitDress;
uniform float gaitRig;
uniform vec2 gaitCarry;
uniform float gaitAir;   // 0 grounded .. 1 airborne (jump/fall tuck)
uniform float gaitLand;  // landing absorb impulse, decays after touchdown
uniform vec3 gaitMin;
uniform vec3 gaitSize;

float gaitSide(vec3 p) {
  return smoothstep(-0.065, 0.065, (p.x - gaitMin.x) / gaitSize.x - 0.5) * 2.0 - 1.0;
}
float gaitLegTime(vec3 p) {
  return fract(gaitPhase * 0.15915494 + (gaitSide(p) < 0.0 ? 0.5 : 0.0));
}
float gaitSwing(vec3 p) {
  float t = gaitLegTime(p);
  return smoothstep(0.53, 0.73, t) * (1.0 - smoothstep(0.76, 1.0, t)) * abs(gaitSide(p));
}
float gaitAngle(vec3 p) {
  float h = (p.y - gaitMin.y) / gaitSize.y;
  float t = gaitLegTime(p);
  float stride = mix(-1.0, 0.85, smoothstep(0.0, 0.59, t)) - 1.85 * smoothstep(0.59, 1.0, t);
  float leg = 1.0 - smoothstep(0.32, 0.52, h);
  float air = gaitAir * (gaitSide(p) < 0.0 ? -0.7 : 0.25) - gaitLand * 0.5;
  return (stride * gaitAmount * (1.0 - gaitAir) + air) * abs(gaitSide(p)) * leg * mix(0.43, 0.18, gaitDress) * (1.0 - gaitRig);
}
float gaitKnee(vec3 p) {
  float h = (p.y - gaitMin.y) / gaitSize.y;
  float load = smoothstep(0.0, 0.09, gaitLegTime(p)) * (1.0 - smoothstep(0.12, 0.28, gaitLegTime(p))) * 0.13;
  float tuck = (gaitAir * 0.62 + gaitLand * 0.5) * abs(gaitSide(p));
  return ((gaitSwing(p) + load * abs(gaitSide(p))) * gaitAmount * (1.0 - gaitAir) + tuck) * (1.0 - smoothstep(0.21, 0.30, h)) * mix(0.79, 0.21, gaitDress) * (1.0 - gaitRig);
}
vec3 gaitRotate(vec3 p, float angle) {
  float s = sin(angle), c = cos(angle);
  return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
}
vec3 gaitArm(vec3 v, vec3 p) {
  float h = (p.y - gaitMin.y) / gaitSize.y;
  float x = (p.x - gaitMin.x - 0.5 * gaitSize.x) / gaitSize.y;
  float side = sign(x);
  float width = gaitSize.x / gaitSize.y;
  // These meshes start in an A-pose: hands extend below the waist band.
  // Use each silhouette's width rather than a fixed threshold for the hands.
  float reach = smoothstep(0.105, max(0.168, width * 0.43), abs(x));
  float heightMask = smoothstep(0.34, 0.45, h) * (1.0 - smoothstep(0.76, 0.84, h));
  // The bard's large forward silhouette includes his instrument.
  float freeArms = 1.0 - smoothstep(0.40, 0.54, gaitSize.z / gaitSize.y);
  float weight = reach * heightMask * freeArms;
  float rest = mix(0.16, 0.36, smoothstep(0.35, 0.66, width));
  float idle = gaitAlive * (1.0 - min(gaitAmount, 1.0));
  float lower = -side * weight * (rest - gaitAir * 0.22 + idle * 0.093 * sin(gaitClock * 1.3 + side));
  float s = sin(lower), c = cos(lower);
  vec3 relaxed = vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z);
  float carry = side < 0.0 ? gaitCarry.x : gaitCarry.y;
  float gesture = smoothstep(0.46, 0.99, sin(gaitClock * 0.68 + side * 1.4));
  float swing = mix(weight * (0.09 + idle * (0.12 * sin(gaitClock * 1.5 + side * 1.6) - 0.28 * gesture)
    + side * sin(gaitPhase + 0.76) * gaitAmount * 0.48), -weight * 1.39, carry);
  return gaitRotate(relaxed, swing);
}
vec3 gaitHead(vec3 v, vec3 p) {
  float h = (p.y - gaitMin.y) / gaitSize.y;
  float idle = gaitAlive * (1.0 - min(gaitAmount, 1.0));
  float mask = smoothstep(0.75, 0.91, h) * idle;
  float yaw = (sin(gaitClock * 0.61) * 0.29 + sin(gaitClock * 0.31) * 0.11) * mask;
  vec3 nod = gaitRotate(v, sin(gaitClock * 0.97) * 0.12 * mask);
  return vec3(nod.x * cos(yaw) + nod.z * sin(yaw), nod.y, nod.z * cos(yaw) - nod.x * sin(yaw));
}
vec3 gaitNormal(vec3 n, vec3 p) {
  return gaitHead(gaitArm(gaitRotate(n, gaitAngle(p) + gaitKnee(p)), p), p);
}
vec3 gaitPosition(vec3 p) {
  float h = (p.y - gaitMin.y) / gaitSize.y;
  float angle = gaitAngle(p);
  float pivotY = gaitMin.y + gaitSize.y * (h < 0.50 ? 0.49 : 0.77);
  float centerZ = gaitMin.z + gaitSize.z * 0.5;
  vec3 pivot = vec3(p.x, pivotY, centerZ);
  // Bend the shin around the knee before rotating the whole leg at the hip.
  vec3 knee = vec3(p.x, gaitMin.y + gaitSize.y * 0.265, centerZ);
  vec3 folded = knee + gaitRotate(p - knee, gaitKnee(p));
  vec3 posed = pivot + gaitRotate(folded - pivot, angle);
  vec3 shoulder = vec3(
    gaitMin.x + 0.5 * gaitSize.x + sign(p.x - gaitMin.x - 0.5 * gaitSize.x) * gaitSize.y * 0.105,
    gaitMin.y + gaitSize.y * 0.76, centerZ
  );
  posed = shoulder + gaitArm(posed - shoulder, p);
  vec3 neck = vec3(gaitMin.x + 0.5 * gaitSize.x, gaitMin.y + 0.81 * gaitSize.y, centerZ);
  posed = neck + gaitHead(posed - neck, p);
  // Keep the stance foot down; release the sole as the knee folds for swing.
  float stance = 1.0 - smoothstep(0.38, 0.66, gaitLegTime(p));
  posed.y -= gaitSize.y * 0.47 * (1.0 - cos(angle)) * stance * (1.0 - smoothstep(0.055, 0.23, h));
  posed.y = max(posed.y, gaitMin.y);
  float upper = smoothstep(0.13, 0.80, h);
  float chest = smoothstep(0.48, 0.68, h) * (1.0 - smoothstep(0.82, 0.92, h));
  float idle = gaitAlive * (1.0 - min(gaitAmount, 1.0));
  float lift = gaitSwing(p);
  posed.y += gaitSize.y * gaitAmount * (
    lift * lift * (1.0 - smoothstep(0.06, 0.41, h)) * mix(0.024, 0.012, gaitDress) * (1.0 - gaitRig)
    + abs(cos(gaitPhase)) * 0.014 * upper);
  posed.y -= gaitSize.y * gaitLand * 0.035 * upper;
  float sway = sin(gaitClock * 0.82) * 0.041 * idle + sin(gaitPhase) * gaitAmount * 0.015;
  posed.x += gaitSize.y * upper * sway;
  posed.y += gaitSize.y * upper * sin(gaitClock * 1.48) * 0.014 * idle;
  posed.z += gaitSize.y * (sin(gaitClock * 2.2) * gaitAlive * 0.008 * chest + upper * gaitAmount * 0.023);
  return posed;
}
`;
