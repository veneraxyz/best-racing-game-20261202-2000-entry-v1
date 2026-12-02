// hud.js — the DOM overlay: lap counter, position, speedometer, lap
// times, countdown, warnings and toasts. Kept in the corners so the road
// stays clear. All numbers are formatted once here, never in main.js.

import { KPH } from './config.js';

const $ = (id) => document.getElementById(id);

export function formatTime(seconds) {
  if (seconds == null || !isFinite(seconds)) return '--:--.--';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function ordinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

export function updateHud(state) {
  const player = state.cars.find((c) => c.isPlayer);
  if (!player) return;
  $('lap-value').textContent = `${Math.min(player.lap, state.lapsToWin)}/${state.lapsToWin}`;
  $('pos-value').textContent = ordinal(state.position);
  $('speed-value').textContent = String(Math.round(Math.abs(player.speed) * KPH));
  $('lap-time').textContent = formatTime(state.raceTime - player.lapStart);
  $('best-time').textContent = formatTime(player.bestLap);
  $('total-time').textContent = formatTime(state.raceTime);
  $('warn-box').classList.toggle('hidden', !player.offTrack || state.phase !== 'racing');
  $('gear-box').textContent = player.drifting ? 'DRIFT!' : (player.speed < -4 ? 'REVERSE' : 'DRIVE');
  $('gear-box').style.color = player.drifting ? '#ff8fa3' : '#ffd166';
}

export function showCountdown(text) {
  const el = $('countdown');
  if (text == null) {
    el.classList.add('hidden');
    return;
  }
  el.textContent = text;
  el.classList.remove('hidden');
}

let toastTimer = null;
export function showToast(text, ms = 1800) {
  const el = $('toast');
  el.textContent = text;
  el.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

export function showFinish(state) {
  const player = state.cars.find((c) => c.isPlayer);
  const rows = [...state.cars]
    .sort((a, b) => (a.finishTime ?? Infinity) - (b.finishTime ?? Infinity) || b.progress - a.progress)
    .map((car, i) => {
      const time = car.finishTime != null ? formatTime(car.finishTime) : 'DNF';
      return `<tr class="${car.isPlayer ? 'me' : ''}"><td>${i + 1}. ${car.name}</td><td>${time}</td></tr>`;
    })
    .join('');
  $('results-table').innerHTML = rows;
  $('finish-title').textContent = state.position === 1 ? 'YOU WIN!' : `FINISHED ${ordinal(state.position).toUpperCase()}`;
  $('finish-sub').textContent = state.position === 1
    ? 'Champion of Ember Ridge. The ridge is yours.'
    : 'The ridge bites back. Run it again and take the win.';
  $('finish-best').textContent = formatTime(player.bestLap);
  $('finish-total').textContent = formatTime(player.finishTime);
  $('finish-top').textContent = `${Math.round(player.topSpeed * KPH)} km/h`;
  $('finish').classList.remove('hidden');
  $('hud').classList.add('hidden');
}

export function showHud(show) {
  $('hud').classList.toggle('hidden', !show);
}
