// Screenshot scenes for Sky Courier: each shot is a fixed, deterministic
// setup — the same query always renders the same frame, because the game
// runs a fixed number of steps and then stops.
import { WORLD } from './config.js';
import { clamp } from './random.js';

function parkOnRunway(game, runwayIndex) {
  const runway = game.world.runways[runwayIndex];
  game.plane.x = runway.x0 + 90;
  game.plane.y = runway.y - 14;
  game.plane.vx = 0;
  game.plane.vy = 0;
  game.plane.pitch = 0;
  game.plane.throttle = 0;
  game.plane.fuel = 100;
  game.plane.hull = 100;
  game.plane._groundY = runway.y;
  game.camera.x = clamp(runway.x0 - 200, 0, WORLD.length - 1280);
}

export function setupShot(game, name) {
  game.shotMode = true;
  game.time = 8.0; // fixed dawn light for every shot
  if (name === 'start') {
    game.state = 'title';
    parkOnRunway(game, 0);
    // The first ring of hop 1 sits at the right edge of the title frame
    // and is drawn half cut off; the title screen needs no ring, so hide
    // it here. startGame resets every ring when play begins, so this has
    // no effect on gameplay.
    let firstRing = null;
    for (const ring of game.world.rings) {
      if (ring.stage === 0 && (!firstRing || ring.x < firstRing.x)) firstRing = ring;
    }
    if (firstRing) firstRing.taken = true;
    return 0; // no steps: the title frame is the shot
  }
  if (name === 'play') {
    // Mid-flight through the first hop, low over the sea: two rings already
    // banked, the third ahead, the storm cell well above the flight path.
    game.state = 'flying';
    game.autopilot = 'cruise';
    game.stageIndex = 0;
    game.objective = 'Thread the rings, then land at PALM POINT';
    for (const ring of game.world.rings) {
      if (ring.stage === 0 && ring.x < 2000) ring.taken = true;
    }
    game.ringsTaken = 2;
    game.plane.x = 1440;
    game.plane.y = 430;
    game.plane.vx = 330;
    game.plane.vy = 0;
    game.plane.pitch = 0.05;
    game.plane.throttle = 0.72;
    game.plane.fuel = 76;
    game.plane.hull = 100;
    game.plane._groundY = WORLD.seaLevel;
    game.score = 340;
    game.camera.x = clamp(1440 - 380, 0, WORLD.length - 1280);
    game.maxX = 1440;
    return 120; // 2 s of autopilot flight, toward the third ring
  }
  if (name === 'approach') {
    // Final approach to Palm Point: flaps down, slow and level, strip ahead.
    game.state = 'flying';
    game.autopilot = 'approach';
    game.stageIndex = 0;
    game.objective = 'Thread the rings, then land at PALM POINT';
    game.plane.x = 2560;
    game.plane.y = 400;
    game.plane.vx = 250;
    game.plane.vy = 26;
    game.plane.pitch = -0.08;
    game.plane.throttle = 0.38;
    game.plane.flaps = true;
    game.plane.fuel = 54;
    game.plane.hull = 100;
    game.plane._groundY = WORLD.seaLevel;
    game.score = 860;
    game.ringsTaken = 3;
    for (const ring of game.world.rings) {
      if (ring.stage === 0) ring.taken = true;
    }
    game.camera.x = clamp(2560 - 380, 0, WORLD.length - 1280);
    game.maxX = 2560;
    return 120; // 2 s of autopilot approach
  }
  // 'end': every delivery done, parked on Lighthouse Isle at dusk.
  game.state = 'complete';
  game.stageIndex = 2;
  game.objective = 'Route complete — all islands served';
  game.score = 2840;
  game.best = 2840;
  game.ringsTaken = 9;
  for (const ring of game.world.rings) ring.taken = true;
  parkOnRunway(game, 3);
  return 0;
}

export function shotFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function seedFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 1;
}
