# Ember Coast GP

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/xeraaGH/ember-coast-gp/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/xeraaGH/ember-coast-gp/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A sunset sprint round the coast — a 2D top-down racing game for the
[make.fun "Make the best racing game" bounty](https://make.fun/bounty/best-racing-game-20261202-2000).
Three laps, six cars, one coastal loop with a hairpin, an S-curve and a long start
straight. No libraries, no network — plain canvas and vanilla JavaScript.

## Play

Serve `game/` with any static server and open it in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
```

Drive with Arrow keys or WASD, Space brakes, P pauses, R restarts, Enter starts.
First across the line after 3 laps wins. Brake early for the hairpin, drift the
S-curves, and mind the kerbs — running wide onto the grass scrubs your speed and
throws sparks.

## What is in the game

- A coastal loop you can read in one screenshot: hairpin, S-curves, long straight,
  chequered start/finish, red-and-white kerbs on the corners.
- Six cars with their own colours and silhouettes — Ember (you), Coral, Teal, Lime,
  Violet and Ivory — each holding its own racing line.
- A field that stays close: rivals brake for corners, find a tow when they fall
  behind, and lift when they run away with it.
- Lap counter, speed in km/h, live position, race time, best lap, running order,
  a 3-2-1-GO countdown and a results table at the end.
- Drift feel: hard steering at speed breaks the rear loose, with tyre smoke and
  sparks; off the asphalt the car drags and scrapes.

## Layout

```
game/
  index.html        the page
  src/
    config.js       tuning numbers, drivers, palette
    track.js        the coastal loop (Catmull-Rom centreline) and lap math
    car.js          one car's physics, drift, sparks and lap counting
    ai.js           the five rivals and the live race order
    input.js        keyboard and mouse
    render.js       the coast, the road, the cars
    hud.js          lap/speed/position, countdown, title, results
    main.js         boot, the fixed-step loop, screenshot staging
main.ts             hands game/ + screenshots/ in with a dossier
vendor/             the kit's make.fun library, unchanged
screenshots/        real renders of the game (cover first)
```

## License

MIT — see [LICENSE](LICENSE).
