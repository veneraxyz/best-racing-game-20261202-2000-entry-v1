// config.js — every tunable number of Ember Ridge Grand Prix lives here:
// the cars you can pick, the rival field, and the two circuits.

export const LAPS_TO_WIN = 3;
export const WORLD = { width: 2800, height: 1900 };
// World units per second shown as km/h on the speedometer (display only).
export const KPH = 0.45;

// Player-pickable cars. Each plays differently: top speed, punch off the
// line, and grip through the hairpins are deliberately traded against each other.
export const PLAYER_CARS = [
  {
    id: 'falcon', name: 'Falcon GT', color: '#e63946', accent: '#ffd166',
    shape: 'sleek', topSpeed: 640, accel: 430, grip: 3.6, brake: 700,
    blurb: 'Balanced all-rounder. Quick everywhere, wild nowhere.',
    stat: 'SPD ●●●●○  ACC ●●●●○  GRP ●●●●○',
  },
  {
    id: 'comet', name: 'Comet Dart', color: '#2a9d8f', accent: '#e9f5ec',
    shape: 'dart', topSpeed: 700, accel: 360, grip: 3.0, brake: 620,
    blurb: 'Top speed king. Slow off the line, slippery in the twisty bits.',
    stat: 'SPD ●●●●●  ACC ●●●○○  GRP ●●●○○',
  },
  {
    id: 'bull', name: 'Bull Hauler', color: '#f4a261', accent: '#264653',
    shape: 'wide', topSpeed: 580, accel: 520, grip: 4.4, brake: 800,
    blurb: 'Muscle off the line, glued to the road. Brakes like a wall.',
    stat: 'SPD ●●●○○  ACC ●●●●●  GRP ●●●●●',
  },
];

// The rival field. Skill and top speed vary so the pack stays close for a
// whole race instead of spreading out on lap one.
export const RIVAL_DEFS = [
  { id: 'viper', name: 'Viper', color: '#7b2cbf', accent: '#e0aaff', shape: 'sleek', topSpeed: 628, accel: 425, grip: 3.5, brake: 690, skill: 0.97 },
  { id: 'moss', name: 'Moss', color: '#588157', accent: '#dad7cd', shape: 'wide', topSpeed: 612, accel: 440, grip: 3.7, brake: 710, skill: 0.94 },
  { id: 'ember', name: 'Ember', color: '#f77f00', accent: '#ffe8d6', shape: 'dart', topSpeed: 645, accel: 400, grip: 3.3, brake: 660, skill: 0.99 },
];

// Two circuits with genuinely different shapes. Control points are smoothed
// into a closed loop by track.js (Catmull-Rom). The start/finish straight
// is the bottom edge of each loop.
export const TRACKS = [
  {
    id: 'ember-ridge',
    name: 'Ember Ridge Loop',
    width: 150,
    blurb: 'Fast sweepers, one nasty hairpin. Learn to brake early.',
    stat: 'LENGTH 0.8 KM · 12 TURNS',
    // Corner names painted on the asphalt, as fractions of a lap.
    labels: [
      { at: 0.30, text: 'EMBER HAIRPIN' },
      { at: 0.72, text: 'RIDGE SWEEP' },
    ],
    points: [
      [420, 1520], [760, 1560], [1120, 1500], [1480, 1560], [1860, 1500],
      [2220, 1560], [2480, 1380], [2520, 1080], [2380, 820], [2460, 520],
      [2220, 300], [1880, 340], [1620, 560], [1340, 380], [980, 300],
      [640, 380], [380, 620], [300, 940], [340, 1240],
    ],
  },
  {
    id: 'cinder-bay',
    name: 'Cinder Bay Circuit',
    width: 140,
    blurb: 'Tight S-curves and a double hairpin. Grip cars shine here.',
    stat: 'LENGTH 0.8 KM · 16 TURNS',
    labels: [
      { at: 0.34, text: 'CINDER S' },
      { at: 0.76, text: 'BAY HAIRPIN' },
    ],
    points: [
      [500, 1500], [900, 1560], [1300, 1480], [1700, 1560], [2100, 1480],
      [2440, 1280], [2500, 980], [2260, 760], [2440, 480], [2160, 300],
      [1800, 420], [1560, 660], [1200, 520], [900, 700], [620, 520],
      [360, 700], [300, 1020], [380, 1280],
    ],
  },
];
