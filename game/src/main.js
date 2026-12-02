// main.js — the game itself: menu → countdown → race → finish, the
// frame loop, lap counting, positions, the camera, and the demo scenes
// the screenshots are taken from (?demo=countdown|race|finish).

import { LAPS_TO_WIN, PLAYER_CARS, RIVAL_DEFS, TRACKS } from './config.js';
import { buildTrack, pointAt, nearestOnTrack } from './track.js';
import { createCar } from './car.js';
import { stepCar, crossedLine } from './physics.js';
import { aiInput, seedRival } from './ai.js';
import { createParticles, driftFx, scrapeFx, gravelFx, updateParticles } from './particles.js';
import { drawWorld, drawMinimap } from './render.js';
import { initInput, readDrive, takeMuteToggle, takeRestart, takeMenu } from './input.js';
import { updateHud, showCountdown, showToast, showFinish, showHud, formatTime } from './hud.js';
import { unlockAudio, updateEngine, setMuted, isMuted, beep } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const statusEl = document.getElementById('status');

const state = {
  phase: 'menu', // menu | countdown | racing | finished
  track: null,
  trackDef: TRACKS[0],
  carDef: PLAYER_CARS[0],
  cars: [],
  particles: createParticles(),
  raceTime: 0,
  countdownT: 0,
  countdownShown: '',
  position: 4,
  lapsToWin: LAPS_TO_WIN,
  camX: 0,
  camY: 0,
  demo: null,
  raceEnding: false,
  endTimer: 0,
};

// The menu drifts over a live track, so a circuit exists from the first frame.
state.track = buildTrack(state.trackDef);

initInput();
buildMenu();
fitCanvas();
window.addEventListener('resize', fitCanvas);

function fitCanvas() {
  const r = canvas.getBoundingClientRect();
  canvas.width = Math.max(640, Math.round(r.width));
  canvas.height = Math.max(360, Math.round(r.height));
}

// ---- Menu (mouse clicks) ----

function buildMenu() {
  const carBox = document.getElementById('car-select');
  carBox.innerHTML = '';
  for (const def of PLAYER_CARS) {
    const el = document.createElement('div');
    el.className = 'card' + (def.id === state.carDef.id ? ' selected' : '');
    el.innerHTML = `<div class="swatch" style="background:${def.color}"></div><h3>${def.name}</h3><p>${def.blurb}</p><div class="stat">${def.stat}</div>`;
    el.addEventListener('click', () => {
      state.carDef = def;
      unlockAudio();
      buildMenu();
    });
    carBox.appendChild(el);
  }
  const trackBox = document.getElementById('track-select');
  trackBox.innerHTML = '';
  for (const def of TRACKS) {
    const el = document.createElement('div');
    el.className = 'card' + (def.id === state.trackDef.id ? ' selected' : '');
    el.innerHTML = `<div class="swatch" style="background:linear-gradient(135deg,#3d3d46 55%,#e63946 55%,#e63946 70%,#f1faee 70%)"></div><h3>${def.name}</h3><p>${def.blurb}</p><div class="stat">${def.stat}</div>`;
    el.addEventListener('click', () => {
      state.trackDef = def;
      unlockAudio();
      buildMenu();
    });
    trackBox.appendChild(el);
  }
}

document.getElementById('start-btn').addEventListener('click', () => {
  unlockAudio();
  startRace();
});
document.getElementById('again-btn').addEventListener('click', () => {
  unlockAudio();
  document.getElementById('finish').classList.add('hidden');
  startRace();
});
document.getElementById('menu-btn').addEventListener('click', () => {
  document.getElementById('finish').classList.add('hidden');
  toMenu();
});

// ---- Race setup ----

function startRace() {
  state.track = buildTrack(state.trackDef);
  state.particles = createParticles();
  state.raceTime = 0;
  state.position = 4;
  state.raceEnding = false;
  state.endTimer = 0;
  state.cars = [];

  // Grid: 2 columns, player at the back so the fight comes to you.
  // Rows sit just behind the line (negative distance wraps to the end
  // of the loop, which is exactly the straight before the line).
  const grid = [
    { def: RIVAL_DEFS[0], row: 0, col: -1 },
    { def: RIVAL_DEFS[1], row: 0, col: 1 },
    { def: RIVAL_DEFS[2], row: 1, col: -1 },
    { def: state.carDef, row: 1, col: 1 },
  ];
  grid.forEach((slot, i) => {
    const dist = -70 - slot.row * 70;
    const p = pointAt(state.track, dist);
    const side = slot.col * 34;
    const nx = Math.cos(p.angle + Math.PI / 2);
    const ny = Math.sin(p.angle + Math.PI / 2);
    const car = createCar(slot.def, p.x + nx * side, p.y + ny * side, p.angle);
    car.isPlayer = slot.def.id === state.carDef.id;
    car.along = ((dist % state.track.total) + state.track.total) % state.track.total;
    car.progress = car.along - state.track.total; // behind the line: negative
    car.lastAlong = car.along;
    seedRival(car, 1234 + i * 777);
    state.cars.push(car);
  });

  document.getElementById('menu').classList.add('hidden');
  document.getElementById('finish').classList.add('hidden');
  showHud(true);
  state.phase = 'countdown';
  state.countdownT = 3.2;
  state.countdownShown = '';
  statusEl.textContent = 'Race starting. Three laps.';
}

function toMenu() {
  state.phase = 'menu';
  state.cars = [];
  showHud(false);
  showCountdown(null);
  document.getElementById('menu').classList.remove('hidden');
  // A slow camera drift over the track behind the menu.
  if (!state.track) state.track = buildTrack(state.trackDef);
}

// ---- Lap + position bookkeeping ----

function updateRace(dt) {
  const track = state.track;
  state.raceTime += dt;
  const player = state.cars.find((c) => c.isPlayer);

  for (const car of state.cars) {
    const prevAlong = car.along;
    car.prevAlong = prevAlong;
  }
  for (const car of state.cars) {
    const input = (car.isPlayer && !state.raceEnding) ? readDrive() : aiInput(car, track, player.progress, dt);
    stepCar(car, input, track, dt, {
      drift: (c) => driftFx(state.particles, c),
      scrape: (c, nx, ny) => scrapeFx(state.particles, c, nx, ny),
      gravel: (c) => gravelFx(state.particles, c),
    });
    // Halfway marker: a lap only counts once the car has been round it.
    if (!car.halfPassed && car.prevAlong < track.total * 0.5 && car.along >= track.total * 0.5) {
      car.halfPassed = true;
    }
    // Lap counting: crossing the line after the halfway point.
    if (!car.finished && car.halfPassed && crossedLine(car, track, car.prevAlong)) {
      const lapTime = state.raceTime - car.lapStart;
      car.lapTimes.push(lapTime);
      if (car.bestLap == null || lapTime < car.bestLap) car.bestLap = lapTime;
      car.lap += 1;
      car.lapStart = state.raceTime;
      car.halfPassed = false;
      if (car.isPlayer) {
        if (car.lap > state.lapsToWin) {
          finishRace(car);
        } else {
          showToast(car.lap === state.lapsToWin ? 'FINAL LAP!' : `LAP ${car.lap}/${state.lapsToWin} — ${formatTime(lapTime)}`);
        }
      }
      if (car.lap > state.lapsToWin && !car.finished) {
        car.finished = true;
        car.finishTime = state.raceTime;
      }
    }
  }

  // Positions by progress; finished cars keep their finish order.
  const ranked = [...state.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  state.position = ranked.indexOf(player) + 1;

  // Rivals keep racing after the player finishes; the results screen
  // waits until they cross too (or 15 s pass) so nobody shows DNF.
  if (player.finished && !state.raceEnding) {
    state.raceEnding = true;
    state.endTimer = 0;
    showToast('FINISH!');
  }
}

function finishRace(car) {
  car.finished = true;
  car.finishTime = state.raceTime;
}

// ---- Camera ----

function updateCamera(dt) {
  const player = state.cars.find((c) => c.isPlayer);
  const W = canvas.width;
  const H = canvas.height;
  let tx;
  let ty;
  if (player) {
    tx = player.x + Math.cos(player.angle) * 90 - W / 2;
    ty = player.y + Math.sin(player.angle) * 90 - H / 2;
  } else {
    // Menu drift: slow pan around the circuit.
    const t = performance.now() / 1000;
    const p = pointAt(state.track, (t * 60) % state.track.total);
    tx = p.x - W / 2;
    ty = p.y - H / 2;
  }
  const k = Math.min(1, dt * 5);
  state.camX += (tx - state.camX) * k;
  state.camY += (ty - state.camY) * k;
}

// ---- Demo scenes for screenshots (?demo=countdown|race|finish) ----

function applyDemo() {
  const q = new URLSearchParams(window.location.search);
  state.demo = q.get('demo');
  if (!state.demo) return;
  if (state.demo === 'countdown') {
    startRace();
    state.countdownT = 2.0; // frozen on "2" by the loop below
    state.demoFreeze = true;
  } else if (state.demo === 'race' || state.demo === 'corner') {
    startRace();
    state.phase = 'racing';
    state.countdownT = 0;
    showCountdown(null);
    // Drop the field onto the start straight (race) or onto the signature
    // hairpin (corner) on lap 2, mid-pack, at speed, so the shot shows the
    // finish line / the named corner, the lap counter and the speedo.
    const track = state.track;
    const baseDist = state.demo === 'corner' ? Math.round(track.total * 0.30) : 40;
    state.cars.forEach((car, i) => {
      const dist = baseDist + i * 45;
      const p = pointAt(track, dist);
      const side = (i % 2 === 0 ? -1 : 1) * 30;
      const nx = Math.cos(p.angle + Math.PI / 2);
      const ny = Math.sin(p.angle + Math.PI / 2);
      car.x = p.x + nx * side;
      car.y = p.y + ny * side;
      car.angle = p.angle;
      car.speed = 380 - i * 20;
      car.lap = 2;
      car.lapStart = 0;
      car.along = dist;
      car.halfPassed = true;
      car.progress = track.total + dist;
    });
    state.raceTime = 74.3;
    state.cars.find((c) => c.isPlayer).lapTimes = [72.41];
    state.cars.find((c) => c.isPlayer).bestLap = 72.41;
    state.camX = state.cars.find((c) => c.isPlayer).x - canvas.width / 2;
    state.camY = state.cars.find((c) => c.isPlayer).y - canvas.height / 2;
  } else if (state.demo === 'finish') {
    startRace();
    state.phase = 'finished';
    showCountdown(null);
    const player = state.cars.find((c) => c.isPlayer);
    state.cars.forEach((car, i) => {
      car.finished = true;
      // The player wins this demo finish: lowest time, best lap, top speed.
      const slot = car.isPlayer ? 0 : i + 1;
      car.finishTime = 214.62 + slot * 3.41;
      car.bestLap = 68.12 + slot * 1.9;
      car.topSpeed = 620 - slot * 18;
    });
    player.finishTime = 214.62;
    player.bestLap = 68.12;
    player.topSpeed = 620;
    state.raceTime = 214.62;
    state.position = 1;
    showFinish(state);
  }
}

// ---- Frame loop ----

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (takeMuteToggle()) setMuted(!isMuted());
  if (takeRestart() && (state.phase === 'racing' || state.phase === 'finished' || state.phase === 'countdown')) {
    document.getElementById('finish').classList.add('hidden');
    startRace();
  }
  if (takeMenu() && state.phase !== 'menu') {
    document.getElementById('finish').classList.add('hidden');
    toMenu();
  }

  if (state.phase === 'countdown') {
    if (!state.demoFreeze) state.countdownT -= dt;
    const n = Math.ceil(state.countdownT);
    const label = state.countdownT > 0.2 ? String(Math.min(3, Math.max(1, n))) : 'GO!';
    if (label !== state.countdownShown) {
      state.countdownShown = label;
      showCountdown(label);
      beep(label === 'GO!' ? 880 : 440, label === 'GO!' ? 0.4 : 0.14);
    }
    if (state.countdownT <= 0 && !state.demoFreeze) {
      state.phase = 'racing';
      showCountdown(null);
      showToast('GO!');
    }
    // Hold the cars on the grid during the countdown.
    for (const car of state.cars) car.speed = 0;
  }

  if (state.phase === 'racing') {
    updateRace(dt);
    if (state.raceEnding) {
      state.endTimer += dt;
      const allDone = state.cars.every((c) => c.finished);
      if (allDone || state.endTimer > 15) {
        state.phase = 'finished';
        state.raceEnding = false;
        showFinish(state);
        beep(880, 0.5);
      }
    }
  }

  updateParticles(state.particles, dt);
  updateCamera(dt);

  const player = state.cars.find((c) => c.isPlayer);
  if (state.phase === 'racing' || state.phase === 'countdown') {
    updateHud(state);
    drawMinimap(minimap, state.track, state.cars);
    updateEngine(player ? player.speed : 0, player ? player.drifting : false, state.phase === 'racing');
  } else {
    updateEngine(0, false, false);
  }

  if (state.track) {
    drawWorld(ctx, state, { camX: state.camX, camY: state.camY, w: canvas.width, h: canvas.height });
  }
  requestAnimationFrame(frame);
}

applyDemo();
// Read-only handle for automated checks (screenshots, lap tests).
window.__ember = state;
requestAnimationFrame(frame);
