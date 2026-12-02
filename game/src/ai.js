// ai.js — the rival drivers. Each aims at a point up the road, brakes
// for corners it can see coming, and carries a rubber-band trim so the
// field stays close for a whole race: a rival far ahead is reined in, a
// rival left behind gets a little extra punch. Skill varies per driver,
// so the pack shuffles instead of running in formation.

import { pointAt, cornerAhead } from './track.js';

export function aiInput(car, track, playerProgress, dt) {
  const def = car.def;
  const skill = def.skill ?? 0.95;

  // Rubber band, kept subtle: a clean lap should earn a lasting gap, so
  // the trim only bites when the field has really spread out.
  const gap = playerProgress - car.progress;
  let trim = 1;
  if (gap > 1200) trim = 1.07; // rival far behind: a little catch-up
  else if (gap > 600) trim = 1.03;
  else if (gap < -1200) trim = 0.93; // rival far ahead: ease off
  else if (gap < -600) trim = 0.97;

  // Mistakes: every so often a rival brakes late, turns in weakly and
  // runs wide, losing a second or two. That is where overtakes come from
  // — not from the rubber band, but from a driver getting it wrong.
  if (dt) {
    if (car.mistakeTimer == null) car.mistakeTimer = 9 + Math.random() * 14;
    if ((car.mistakeLeft || 0) > 0) {
      car.mistakeLeft -= dt;
      if (car.mistakeLeft <= 0) car.mistakeTimer = 16 + Math.random() * 18;
    } else {
      car.mistakeTimer -= dt;
      if (car.mistakeTimer <= 0) car.mistakeLeft = 1.4 + Math.random() * 0.8;
    }
  }
  const mistaking = (car.mistakeLeft || 0) > 0;
  if (mistaking) trim *= 0.85;
  car.trim = trim;

  // Aim point: further ahead the faster we go, closer in the twisty bits.
  const speed = Math.abs(car.speed);
  const look = Math.max(180, Math.min(520, 160 + speed * 0.55));
  const target = pointAt(track, car.along + look);

  // Steer toward the aim point. A mistaking rival turns in weakly.
  const desired = Math.atan2(target.y - car.y, target.x - car.x);
  let diff = desired - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4)) * (mistaking ? 0.55 : 1);

  // Brake for the corner ahead: earlier when the corner is sharper, and
  // earlier for the less skilled drivers (they lift where the best don't).
  // A mistaking rival brakes late, so it arrives too fast and runs wide.
  const sharp = cornerAhead(track, car.along, 420);
  const cornerSpeed = 640 - sharp * 420;
  const brakeAt = cornerSpeed * (1.04 - skill * 0.08) * (mistaking ? 1.35 : 1);
  const throttle = speed < brakeAt * (car.trim || 1) * (mistaking ? 0.7 : 1);
  const brake = speed > brakeAt && sharp > 0.25;

  // Small human wobble so rivals don't drive the identical perfect line.
  const wobble = Math.sin((car.along + car.seed) * 0.004) * 0.12;

  return { steer: Math.max(-1, Math.min(1, steer + wobble)), throttle, brake };
}

// Each rival gets a fixed seed at race start (stable per race).
export function seedRival(car, seed) {
  car.seed = seed;
}
