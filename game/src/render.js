// render.js — everything the eye sees: the grass and gravel around the
// road, the asphalt with its edge lines and red-white kerbs, the checkered
// start/finish line, the cars, the speed lines, and the minimap. The
// camera follows the player; the HUD lives in the DOM (hud.js).

import { drawCar } from './car.js';
import { drawParticles } from './particles.js';
import { pointAt } from './track.js';

export function drawWorld(ctx, state, view) {
  const { track, cars, particles } = state;
  const camX = view.camX;
  const camY = view.camY;
  const W = view.w;
  const H = view.h;

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Grass: deep green with a subtle mow pattern.
  ctx.fillStyle = '#2c6e33';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  const stripe = 120;
  const offX = -camX % stripe;
  const offY = -camY % stripe;
  for (let x = offX; x < W; x += stripe) ctx.fillRect(x, 0, stripe / 2, H);
  for (let y = offY; y < H; y += stripe) ctx.fillRect(0, y, W, stripe / 2);

  // Soft vignette of trees around the circuit edge (decorative dots).
  drawTrees(ctx, track, camX, camY, W, H);

  ctx.translate(-camX, -camY);

  // Gravel run-off halo, then asphalt.
  strokeCentreline(ctx, track, track.halfWidth + 26, '#8a7a5c');
  strokeCentreline(ctx, track, track.halfWidth, '#3d3d46');
  strokeCentreline(ctx, track, track.halfWidth - 10, '#43434e');

  // Kerbs: red/white dashes on the two edges.
  drawKerbs(ctx, track);

  // Centre dashes.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 34]);
  strokeCentreline(ctx, track, 1, null);
  ctx.setLineDash([]);

  // Start/finish: checkered band across the road at distance 0.
  drawStartLine(ctx, track);

  // Corner names painted on the asphalt — the track's signature spots.
  drawCornerNames(ctx, track);

  // Skid marks + smoke + sparks, then the cars (player last, on top).
  drawParticles(ctx, particles);
  const ordered = [...cars].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
  for (const car of ordered) drawCar(ctx, car);

  // Speed lines when the player is flat out.
  const player = cars.find((c) => c.isPlayer);
  if (player && Math.abs(player.speed) > 480) drawSpeedLines(ctx, player, camX, camY, W, H);

  ctx.restore();
}

function strokeCentreline(ctx, track, width, colour) {
  ctx.beginPath();
  const pts = track.points;
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if (colour) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    ctx.stroke();
  }
}

function drawKerbs(ctx, track) {
  const pts = track.points;
  const n = pts.length;
  for (let s = -1; s <= 1; s += 2) {
    for (let i = 0; i < n; i += 2) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const nx = Math.cos(ang + Math.PI / 2) * s;
      const ny = Math.sin(ang + Math.PI / 2) * s;
      const w = track.halfWidth - 4;
      ctx.strokeStyle = (i / 2) % 2 === 0 ? '#e63946' : '#f1faee';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * w, a.y + ny * w);
      ctx.lineTo(b.x + nx * w, b.y + ny * w);
      ctx.stroke();
    }
  }
}

function drawStartLine(ctx, track) {
  const p = pointAt(track, 0);
  const nx = Math.cos(p.angle + Math.PI / 2);
  const ny = Math.sin(p.angle + Math.PI / 2);
  const half = track.halfWidth - 6;
  const rows = 2;
  const cols = 10;
  const cellW = (half * 2) / cols;
  const cellH = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const along = -cellH * rows + r * cellH;
      const across = -half + c * cellW;
      const cx = p.x + Math.cos(p.angle) * along + nx * across;
      const cy = p.y + Math.sin(p.angle) * along + ny * across;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p.angle);
      ctx.fillRect(0, 0, cellH, cellW);
      ctx.restore();
    }
  }
  // "FINISH" painted on the road just past the line.
  ctx.save();
  ctx.translate(p.x + Math.cos(p.angle) * 34, p.y + Math.sin(p.angle) * 34);
  ctx.rotate(p.angle);
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FINISH', 0, 9);
  ctx.restore();
}

function drawCornerNames(ctx, track) {
  const labels = track.def.labels || [];
  ctx.save();
  ctx.fillStyle = 'rgba(255, 209, 102, 0.85)';
  ctx.font = '900 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (const label of labels) {
    const p = pointAt(track, label.at * track.total);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillText(label.text, 0, 10);
    ctx.restore();
  }
  ctx.restore();
}

function drawTrees(ctx, track, camX, camY, W, H) {
  // Deterministic pseudo-random trees from the track's own points: a ring
  // of dots outside the circuit, so the infield stays readable.
  ctx.save();
  ctx.translate(-camX, -camY);
  const pts = track.points;
  for (let i = 0; i < pts.length; i += 3) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const seed = (i * 2654435761) % 1000 / 1000;
    const side = seed > 0.5 ? 1 : -1;
    const dist = track.halfWidth + 60 + seed * 130;
    const tx = a.x + Math.cos(ang + Math.PI / 2) * side * dist;
    const ty = a.y + Math.sin(ang + Math.PI / 2) * side * dist;
    if (tx < camX - 60 || tx > camX + W + 60 || ty < camY - 60 || ty > camY + H + 60) continue;
    ctx.fillStyle = seed > 0.82 ? '#1d4d24' : '#256b2e';
    ctx.beginPath();
    ctx.arc(tx, ty, 16 + seed * 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(tx + 5, ty + 6, 12 + seed * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSpeedLines(ctx, player, camX, camY, W, H) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  const px = player.x - camX;
  const py = player.y - camY;
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 160 + Math.random() * 260;
    const x = px + Math.cos(a) * r;
    const y = py + Math.sin(a) * r;
    if (x < 0 || x > W || y < 0 || y > H) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(player.angle) * 34, y - Math.sin(player.angle) * 34);
    ctx.stroke();
  }
  ctx.restore();
}

// The minimap: the whole circuit in the corner, with every car as a dot.
export function drawMinimap(canvas, track, cars) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const scale = Math.min((W - 24) / 2800, (H - 24) / 1900);
  const ox = (W - 2800 * scale) / 2;
  const oy = (H - 1900 * scale) / 2;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  const pts = track.points;
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.strokeStyle = '#e9ecef';
  ctx.lineWidth = 90;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#3d3d46';
  ctx.lineWidth = 70;
  ctx.stroke();
  // Start line tick.
  const p = pointAt(track, 0);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 60;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 40);
  ctx.lineTo(p.x, p.y + 40);
  ctx.stroke();
  for (const car of cars) {
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(car.x, car.y, car.isPlayer ? 34 : 26, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 12;
      ctx.stroke();
    }
  }
  ctx.restore();
}
