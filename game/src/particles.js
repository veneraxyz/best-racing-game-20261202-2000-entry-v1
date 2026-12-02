// particles.js — the visible feedback: tyre smoke while drifting, sparks
// while scraping the edge, dust on the gravel, and the skid marks the
// drift leaves on the asphalt. All of it is drawn, none of it needs sound.

export function createParticles() {
  return { puffs: [], sparks: [], marks: [] };
}

// Called by physics when a car drifts: smoke at the rear wheels + a mark.
export function driftFx(p, car) {
  const rearX = car.x - Math.cos(car.angle) * 16;
  const rearY = car.y - Math.sin(car.angle) * 16;
  for (const s of [-1, 1]) {
    const wx = rearX + Math.cos(car.angle + Math.PI / 2) * 11 * s;
    const wy = rearY + Math.sin(car.angle + Math.PI / 2) * 11 * s;
    if (Math.random() < 0.7) {
      p.puffs.push({ x: wx, y: wy, r: 5 + Math.random() * 4, life: 0.55, max: 0.55 });
    }
  }
  p.marks.push({ x: rearX, y: rearY, angle: car.angle, life: 5 });
  if (p.marks.length > 420) p.marks.splice(0, p.marks.length - 420);
}

export function scrapeFx(p, car, nx, ny) {
  if (Math.random() < 0.6) {
    p.sparks.push({
      x: car.x + nx * 16, y: car.y + ny * 16,
      vx: nx * 160 + (Math.random() - 0.5) * 120,
      vy: ny * 160 + (Math.random() - 0.5) * 120,
      life: 0.35, max: 0.35,
    });
  }
}

export function gravelFx(p, car) {
  if (Math.random() < 0.4) {
    p.puffs.push({
      x: car.x + (Math.random() - 0.5) * 24,
      y: car.y + (Math.random() - 0.5) * 24,
      r: 4 + Math.random() * 5, life: 0.5, max: 0.5, dust: true,
    });
  }
}

export function updateParticles(p, dt) {
  for (const puff of p.puffs) {
    puff.life -= dt;
    puff.r += dt * 26;
  }
  p.puffs = p.puffs.filter((q) => q.life > 0);
  for (const s of p.sparks) {
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.92;
    s.vy *= 0.92;
  }
  p.sparks = p.sparks.filter((s) => s.life > 0);
  for (const m of p.marks) m.life -= dt;
  p.marks = p.marks.filter((m) => m.life > 0);
}

export function drawParticles(ctx, p) {
  // Skid marks (oldest, faintest first).
  ctx.save();
  ctx.strokeStyle = 'rgba(20,20,20,0.5)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const m of p.marks) {
    ctx.globalAlpha = Math.min(0.55, m.life / 5);
    ctx.beginPath();
    ctx.moveTo(m.x - Math.cos(m.angle) * 8, m.y - Math.sin(m.angle) * 8);
    ctx.lineTo(m.x + Math.cos(m.angle) * 8, m.y + Math.sin(m.angle) * 8);
    ctx.stroke();
  }
  ctx.restore();

  // Smoke / dust puffs.
  for (const puff of p.puffs) {
    const a = (puff.life / puff.max) * (puff.dust ? 0.4 : 0.32);
    ctx.fillStyle = puff.dust ? `rgba(190,170,130,${a})` : `rgba(235,235,235,${a})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sparks.
  for (const s of p.sparks) {
    ctx.fillStyle = `rgba(255,200,60,${s.life / s.max})`;
    ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
  }
}
