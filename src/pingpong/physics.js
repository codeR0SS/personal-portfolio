import * as THREE from 'three';

// Real table proportions, in metres.
export const TABLE_L = 2.74;
export const TABLE_W = 1.525;
export const TABLE_H = 0.76;
export const NET_H = 0.1525;
export const HALF_L = TABLE_L / 2;
export const HALF_W = TABLE_W / 2;
export const TOP = TABLE_H;

export const R = 0.03; // ball radius (a little larger than real, for visibility)
export const G = 9.81;
export const RESTITUTION = 0.82;

// Player stands at +z, the champ at -z.
export const PLAYER_Z = { min: 1.45, max: 1.95 };
export const AI_Z = -1.65;
export const REACH = 0.21; // how far from the paddle centre a ball can still be hit
export const REACH_AI = 0.19;

/**
 * Advance the ball one step. Pushes {type:'bounce'|'net'|'ground'} into events.
 * Returns the z position before the step (used for plane-crossing checks).
 */
export function stepBall(b, dt, wind, events) {
  const prevZ = b.p.z;
  b.v.x += wind * dt;
  b.v.y -= G * dt;
  b.p.x += b.v.x * dt;
  b.p.y += b.v.y * dt;
  b.p.z += b.v.z * dt;

  // Net
  if (!b.netDone && prevZ > 0 !== b.p.z > 0) {
    const low = b.p.y - R < TOP + NET_H && b.p.y > TOP - 0.05 && Math.abs(b.p.x) < HALF_W + 0.15;
    if (b.forceNet || low) {
      b.p.z = prevZ > 0 ? 0.035 : -0.035;
      b.v.z *= -0.12;
      b.v.x *= 0.5;
      b.v.y = Math.min(b.v.y, 0) * 0.3;
      b.forceNet = false;
      b.netDone = true;
      if (events) events.push({ type: 'net' });
    }
  }

  // Table
  if (
    b.v.y < 0 &&
    b.p.y - R <= TOP &&
    b.p.y - R > TOP - 0.08 &&
    Math.abs(b.p.x) <= HALF_W &&
    Math.abs(b.p.z) <= HALF_L
  ) {
    b.p.y = TOP + R;
    b.v.y = -b.v.y * RESTITUTION;
    b.v.x *= 0.97;
    b.v.z *= 0.97;
    if (events) events.push({ type: 'bounce', side: b.p.z > 0 ? 'player' : 'ai' });
  }

  // Sand
  if (b.p.y - R <= 0 && b.v.y < 0) {
    b.p.y = R;
    const hit = Math.abs(b.v.y);
    b.v.y = hit > 0.5 ? hit * 0.28 : 0;
    b.v.x *= 0.45;
    b.v.z *= 0.45;
    if (!b.grounded) {
      b.grounded = true;
      if (events) events.push({ type: 'ground', strong: hit > 2 });
    }
  }

  // Way off the play area counts as landing in the sand
  if (!b.grounded && (Math.abs(b.p.z) > 6 || Math.abs(b.p.x) > 6)) {
    b.grounded = true;
    if (events) events.push({ type: 'ground', strong: false });
  }
  return prevZ;
}

/** Simulate forward until the ball crosses planeZ moving in `dir` (+1 or -1). */
export function predictCross(b, planeZ, wind, dir) {
  const s = {
    p: b.p.clone(), v: b.v.clone(),
    forceNet: false, netDone: b.netDone, grounded: false,
  };
  const dt = 1 / 240;
  for (let i = 0; i < 1600; i++) {
    const prev = stepBall(s, dt, wind, null);
    const crossed = dir < 0 ? prev > planeZ && s.p.z <= planeZ : prev < planeZ && s.p.z >= planeZ;
    if (crossed) return { x: s.p.x, y: s.p.y, t: i * dt };
    if (s.grounded) break;
  }
  return { x: s.p.x, y: s.p.y, t: 99 };
}

/**
 * Velocity that sends the ball from `from` to land at (tx, TOP, tz) in about T seconds,
 * lengthening the flight until it clears the net.
 */
export function solveShot(from, tx, tz, T, wind, clearNet = true) {
  const ty = TOP + R;
  let t = T;
  let v = new THREE.Vector3();
  for (let i = 0; i < 30; i++) {
    const vx = (tx - from.x - 0.5 * wind * t * t) / t;
    const vz = (tz - from.z) / t;
    const vy = (ty - from.y + 0.5 * G * t * t) / t;
    v.set(vx, vy, vz);
    if (!clearNet) return v;
    const tn = (0 - from.z) / vz;
    if (tn <= 0 || tn >= t) return v;
    const yNet = from.y + vy * tn - 0.5 * G * tn * tn;
    if (yNet >= TOP + NET_H + R + 0.05) return v;
    t += 0.03;
  }
  return v;
}
