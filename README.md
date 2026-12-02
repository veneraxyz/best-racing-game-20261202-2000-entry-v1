# Ember Ridge Grand Prix

![Competition](https://make.fun/badge/best-racing-game-20261202-2000.svg)
![Rank](https://make.fun/badge/veneraxyz/best-racing-game-20261202-2000-entry-v1/rank.svg)
![Reward](https://make.fun/badge/veneraxyz/best-racing-game-20261202-2000-entry-v1/reward.svg)

A top-down 2D canvas racing game. Three laps, four cars, one ridge road
that bites back — brake early for the hairpins or eat the gravel.

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080). No network request, no build step.

- **Drive:** W A S D or arrow keys (Up = throttle, Down = brake/reverse,
  Left/Right = steer)
- **Drift:** steer hard at speed — you will see tyre smoke and skid marks,
  and bleed a little speed for holding the line
- **Mouse:** pick your car and track on the menu, click START RACE,
  RACE AGAIN, or CHANGE CAR / TRACK
- **M** mute · **R** restart race · **Esc** back to menu

## The race

- **3 laps** around a closed-loop circuit, with a checkered start/finish
  line, lap counter, live position, lap/best/total timers and a speedometer
- **Countdown start:** 3 – 2 – 1 – GO, cars gridded behind the line
- **3 rival drivers** (Viper, Moss, Ember) with different skill and pace,
  plus subtle rubber-banding that keeps the field close for the whole race
- **Rivals make mistakes:** every so often one brakes late, turns in weak
  and runs wide — that is where your overtakes come from, not a catch-up
  boost. A clean lap earns a lasting gap.
- **Named corners** painted on the asphalt — Ember Hairpin, Ridge Sweep —
  so the track is memorable, not just a loop
- **3 cars to choose from**, each driving differently:
  - Falcon GT — balanced all-rounder
  - Comet Dart — fastest on the straights, slippery in the corners
  - Bull Hauler — muscle off the line, glued to the road, strongest brakes
- **2 tracks:** Ember Ridge Loop (fast sweepers, one nasty hairpin) and
  Cinder Bay Circuit (tight S-curves and a double hairpin)
- **Feel:** drift smoke and skid marks, sparks and speed loss when you
  scrape the edge, gravel drag and an OFF TRACK warning, speed lines at
  full throttle, a live minimap, and a synthesized engine hum (WebAudio,
  no audio files)
- **Finish screen:** full results table, best lap, total time and top speed

## Files

- `game/index.html` + `game/style.css` — page and HUD layout
- `game/src/config.js` — cars, rivals, tracks, tuning
- `game/src/track.js` — circuit smoothing, lengths, nearest-point math
- `game/src/car.js` — car state and the three body silhouettes
- `game/src/physics.js` — throttle, braking, drift, gravel, edge scrape
- `game/src/ai.js` — rival drivers and rubber-banding
- `game/src/particles.js` — smoke, sparks, dust, skid marks
- `game/src/render.js` — track, kerbs, start line, cars, minimap
- `game/src/input.js` — keyboard state
- `game/src/hud.js` — lap counter, speedometer, timers, results
- `game/src/audio.js` — synthesized engine, skid and countdown beeps
- `game/src/main.js` — menu → countdown → race → finish, frame loop

Everything is original: our own track shapes, car names, art and sounds.
No libraries, no external assets.

## License

MIT — see `LICENSE`.
