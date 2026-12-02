// physics.js — one arcade step for any car: throttle, brake/reverse,
// steering that bites harder at low speed and washes out at high speed,
// drift when you steer hard at speed, gravel drag off the road, and a
// scrape that scrubs speed when you grind the edge. No car ever leaves
// the track surface entirely: the edge pushes back.

import { nearestOnTrack } from './track.js';

export function stepCar(car, input, track, dt, fx) {
  const def = car.def;
  const speed = car.speed;

  // Steering: full lock at low speed, less at high speed so the car stays
  // controllable on the straights. Grip scales the turn rate.
  const steerAuthority = 2.6 / (1 + Math.abs(speed) / 260);
  const turnRate = input.steer * steerAuthority * def.grip * 0.9;
  const moving = Math.abs(speed) > 4;
  if (moving) {
    car.angle += turnRate * dt * Math.sign(speed);
  }

  // Throttle / brake / reverse.
  if (input.throttle) {
    car.speed += def.accel * dt;
  }
  if (input.brake) {
    if (speed > 12) car.speed -= def.brake * dt;
    else car.speed -= def.accel * 0.45 * dt; // reverse, capped below
  }
  if (!input.throttle && !input.brake) {
    // Engine braking + rolling drag.
    car.speed -= car.speed * 0.35 * dt;
  }
  car.speed -= car.speed * Math.abs(car.speed) * 0.00012 * dt; // aero drag
  const top = def.topSpeed * (car.trim || 1);
  if (car.speed > top) car.speed = top;
  if (car.speed < -140) car.speed = -140;

  // Drift: hard steering at speed. The nose slides, smoke puffs, and a
  // little speed bleeds off — but you keep the racing line.
  const hardSteer = Math.abs(input.steer) > 0.72;
  car.drifting = hardSteer && Math.abs(speed) > 300 && moving;
  const targetSlip = car.drifting ? -input.steer * 0.34 : 0;
  car.slip += (targetSlip - car.slip) * Math.min(1, dt * 7);
  if (car.drifting) {
    car.speed -= Math.abs(speed) * 0.10 * dt;
    if (fx) fx.drift(car);
  }

  // Move along the nose.
  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  // Where are we relative to the road?
  const near = nearestOnTrack(track, car.x, car.y);
  const limit = track.halfWidth - 14;
  car.offTrack = near.dist > track.halfWidth - 6;
  if (car.offTrack) {
    // Gravel: heavy drag + rumble feedback flag.
    car.speed -= car.speed * 1.4 * dt;
    if (fx) fx.gravel(car);
  }
  // The edge pushes back: slide the car to just inside the wall and scrub
  // speed, with sparks. The car can never get stuck outside the road.
  if (near.dist > limit) {
    const over = near.dist - limit;
    const nx = (car.x - nearX(track, near)) / (near.dist || 1);
    const ny = (car.y - nearY(track, near)) / (near.dist || 1);
    car.x -= nx * over;
    car.y -= ny * over;
    car.speed *= Math.max(0.55, 1 - 2.2 * dt);
    car.scraping = true;
    if (fx) fx.scrape(car, nx, ny);
  } else {
    car.scraping = false;
  }

  // Progress along the lap, for lap counting and positions.
  const along = nearestOnTrack(track, car.x, car.y).along;
  car.along = along;
  car.progress = (car.lap - 1) * track.total + along;
  car.lastAlong = along;
  if (Math.abs(speed) > Math.abs(car.topSpeed)) car.topSpeed = Math.abs(speed);
}

// The nearest point helpers re-derive the centreline point from the
// segment index nearestOnTrack already found.
function nearX(track, near) {
  const pts = track.points;
  const a = pts[near.index];
  const b = pts[(near.index + 1) % pts.length];
  const segLen = Math.hypot(b.x - a.x, b.y - a.y);
  const t = segLen === 0 ? 0 : (near.along - track.cum[near.index]) / segLen;
  return a.x + (b.x - a.x) * Math.max(0, Math.min(1, t));
}
function nearY(track, near) {
  const pts = track.points;
  const a = pts[near.index];
  const b = pts[(near.index + 1) % pts.length];
  const segLen = Math.hypot(b.x - a.x, b.y - a.y);
  const t = segLen === 0 ? 0 : (near.along - track.cum[near.index]) / segLen;
  return a.y + (b.y - a.y) * Math.max(0, Math.min(1, t));
}

// Crossed the start/finish line? Only counts after passing halfway round,
// so cutting across the infield can never fake a lap.
export function crossedLine(car, track, prevAlong) {
  const crossed = prevAlong > track.total * 0.5 && car.along < track.total * 0.2;
  return crossed;
}
