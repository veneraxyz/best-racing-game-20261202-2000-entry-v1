// track.js — turns a list of control points into a drivable closed-loop
// circuit: a dense smoothed centreline, its length, and the helpers the
// physics, AI and renderer all share (nearest point, point at distance,
// corner sharpness ahead).

export function buildTrack(def) {
  const pts = smoothLoop(def.points, 28);
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[pts.length];
  return { def, points: pts, cum, total, width: def.width, halfWidth: def.width / 2 };
}

// Catmull-Rom spline through the control points, closed loop.
function smoothLoop(control, samplesPerSeg) {
  const pts = [];
  const n = control.length;
  for (let i = 0; i < n; i++) {
    const p0 = control[(i - 1 + n) % n];
    const p1 = control[i];
    const p2 = control[(i + 1) % n];
    const p3 = control[(i + 2) % n];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      pts.push({
        x: 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        y: 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      });
    }
  }
  return pts;
}

// Nearest centreline segment to (x, y). Returns the distance along the
// track, the sideways distance from the centreline, and the segment index.
export function nearestOnTrack(track, x, y) {
  const pts = track.points;
  let best = { dist: Infinity, along: 0, side: 0, index: 0 };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    let t = len2 === 0 ? 0 : ((x - a.x) * dx + (y - a.y) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < best.dist) {
      const segLen = Math.hypot(dx, dy);
      const along = track.cum[i] + segLen * t;
      // Side: signed distance, positive to the left of travel direction.
      const side = ((x - px) * (-dy) + (y - py) * dx) / (segLen || 1);
      best = { dist: d, along, side, index: i };
    }
  }
  return best;
}

// Centreline point + heading at a given distance along the loop.
export function pointAt(track, distance) {
  const total = track.total;
  let d = ((distance % total) + total) % total;
  const pts = track.points;
  const cum = track.cum;
  let lo = 0;
  let hi = pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (cum[mid] <= d) lo = mid; else hi = mid - 1;
  }
  const i = lo;
  const a = pts[i];
  const b = pts[(i + 1) % pts.length];
  const segLen = cum[i + 1] - cum[i];
  const t = segLen === 0 ? 0 : (d - cum[i]) / segLen;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

// How sharply the road turns in the next `ahead` units: 0 = straight,
// up to ~1 = hairpin. The AI brakes on this; the player learns to feel it.
export function cornerAhead(track, distance, ahead) {
  const a1 = pointAt(track, distance + ahead * 0.25).angle;
  const a2 = pointAt(track, distance + ahead).angle;
  let diff = a2 - a1;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.min(1, Math.abs(diff) / 1.1);
}

// Angle of the road at a distance, for placing cars on the grid.
export function angleAt(track, distance) {
  return pointAt(track, distance).angle;
}
