# Sky Courier — Island Run

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/sura19/flight-game-entry/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/sura19/flight-game-entry/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

A 2D flight game for the make.fun bounty
[best-flight-game-20261126-0057](https://make.fun/bounty/best-flight-game-20261126-0057):
fly a little mail plane across an island archipelago at dawn, thread the
target rings, mind your fuel, and land her gentle on every island strip.

## The game

You are the courier pilot of the dawn mail run. Three hops, four islands:

1. **Coral Bay → Palm Point** — learn the plane over open water.
2. **Palm Point → Gull Rock** — rings higher, storm cell on the route.
3. **Gull Rock → Lighthouse Isle** — the last strip, under the lighthouse beam.

Flying rewards throttle and turn discipline: too slow and the wing stalls,
too fast and the landing runs long, too steep and the hillside wins. Fuel
burns with the throttle and comes back at every ring (+12) and every
delivery (full tank). Storm cells batter the hull and shove the plane
around — fly around them or through them at a price. Land slow and level
for a perfect-landing bonus.

## Controls

- **↑ / W** throttle up, **↓ / S** throttle down
- **← / →** pitch (left climbs, right descends)
- **Space** flaps — more lift and more drag, for landing
- **Mouse** steers with the pointer; **hold click** for boost (burns extra fuel)
- **P** pause, **R** restart, **Enter** start / next hop

The HUD shows altitude (ft), speed (kt) and heading on lit instruments,
plus fuel, hull, score, lives, wind and a route progress bar. Best score is
kept in localStorage.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No network, no build
step — the game is plain static files under `game/`.

## Files

- `game/index.html` — the page and its canvas
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded randomness (same seed, same islands)
- `game/src/input.js` — keyboard and mouse
- `game/src/world.js` — the archipelago: islands, runways, rings, storms
- `game/src/physics.js` — throttle, lift, drag, gravity, wind, storms
- `game/src/render.js` — sky, sea, islands, plane, rings, HUD, screens
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — state machine, loop, landings, crashes, scoring
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `shots.json` — the four screenshots and the query that takes each one
