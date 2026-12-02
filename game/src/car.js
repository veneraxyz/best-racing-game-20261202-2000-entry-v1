// car.js — car state and the three silhouettes that tell the cars apart
// at a glance: sleek (long nose, rear wing), dart (narrow, fin), wide
// (boxy hauler with a roof rack). All drawing is plain canvas paths.

export function createCar(def, x, y, angle) {
  return {
    def,
    name: def.name,
    x, y, angle,
    speed: 0,
    // Visual slip angle shown while drifting; the car model itself is
    // arcade (velocity follows the nose) so handling stays predictable.
    slip: 0,
    drifting: false,
    scraping: false,
    offTrack: false,
    lap: 1,
    along: 0,
    progress: 0,
    lastAlong: 0,
    // Set when the car passes halfway round; a lap only counts after this,
    // so crossing the line from the grid at the green light is not a lap.
    halfPassed: false,
    lapStart: 0,
    lapTimes: [],
    bestLap: null,
    totalTime: 0,
    finished: false,
    finishTime: null,
    topSpeed: 0,
    // AI only: how far ahead of its own nose it aims.
    lookAhead: 260,
    // Rubber-band trim, recomputed each frame by ai.js.
    trim: 1,
  };
}

// Car body is ~44 long, ~22 wide in world units. Drawn nose-up (+x).
export function drawCar(ctx, car) {
  const d = car.def;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle + car.slip);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;

  // Wheels.
  ctx.fillStyle = '#111';
  const wheelW = 10, wheelH = 5;
  const wy = 11;
  for (const [wx, wyy] of [[-13, -wy], [13, -wy], [-13, wy], [13, wy]]) {
    ctx.fillRect(wx - wheelW / 2, wyy - wheelH / 2, wheelW, wheelH);
  }

  // Body silhouette per shape.
  ctx.fillStyle = d.color;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (d.shape === 'dart') {
    ctx.moveTo(24, 0);
    ctx.lineTo(12, -8); ctx.lineTo(-14, -9); ctx.lineTo(-20, -5);
    ctx.lineTo(-20, 5); ctx.lineTo(-14, 9); ctx.lineTo(12, 8);
  } else if (d.shape === 'wide') {
    ctx.moveTo(20, -10); ctx.lineTo(22, -6); ctx.lineTo(22, 6); ctx.lineTo(20, 10);
    ctx.lineTo(-20, 11); ctx.lineTo(-22, 7); ctx.lineTo(-22, -7); ctx.lineTo(-20, -11);
  } else {
    ctx.moveTo(23, 0);
    ctx.lineTo(14, -9); ctx.lineTo(-10, -10); ctx.lineTo(-20, -7);
    ctx.lineTo(-22, 0); ctx.lineTo(-20, 7); ctx.lineTo(-10, 10); ctx.lineTo(14, 9);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cockpit / windshield.
  ctx.fillStyle = 'rgba(20,28,34,0.92)';
  ctx.beginPath();
  if (d.shape === 'dart') {
    ctx.moveTo(10, 0); ctx.lineTo(2, -5); ctx.lineTo(-8, -5); ctx.lineTo(-8, 5); ctx.lineTo(2, 5);
  } else {
    ctx.moveTo(8, 0); ctx.lineTo(0, -6); ctx.lineTo(-10, -6); ctx.lineTo(-10, 6); ctx.lineTo(0, 6);
  }
  ctx.closePath();
  ctx.fill();

  // Accent stripe + nose detail.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-2, -1.5, 18, 3);
  if (d.shape === 'sleek') {
    // Rear wing.
    ctx.fillStyle = d.color;
    ctx.fillRect(-24, -11, 4, 22);
    ctx.fillStyle = d.accent;
    ctx.fillRect(-24, -11, 4, 2);
    ctx.fillRect(-24, 9, 4, 2);
  } else if (d.shape === 'dart') {
    // Roof fin.
    ctx.beginPath();
    ctx.moveTo(-6, 0); ctx.lineTo(-18, -3); ctx.lineTo(-18, 3);
    ctx.closePath();
    ctx.fillStyle = d.accent;
    ctx.fill();
  } else {
    // Roof rack bars.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-12, -8, 3, 16);
    ctx.fillRect(-6, -8, 3, 16);
  }

  // Headlights.
  ctx.fillStyle = '#fff8c9';
  ctx.fillRect(20, -7, 2.5, 3);
  ctx.fillRect(20, 4, 2.5, 3);
  ctx.restore();
}

// Small coloured dot + name tag used on the minimap and above rivals.
export function drawCarDot(ctx, car, scale) {
  ctx.fillStyle = car.def.color;
  ctx.beginPath();
  ctx.arc(car.x * scale, car.y * scale, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.stroke();
}
