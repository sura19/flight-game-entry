// Sky Courier — Island Run: the game itself. State machine, fixed-step
// flight loop, landings and crashes, rings, fuel, scoring and the camera.
import { VIEW, WORLD, PLANE, FUEL, SCORING, LIVES, STAGES, HAZARDS } from './config.js';
import { clamp } from './random.js';
import { keys, mouse, attachInput, consume } from './input.js';
import { buildWorld, groundHeightAt, runwayAt } from './world.js';
import { makePlane, stepPlane, planeSpeed, planeAltitudeFt } from './physics.js';
import { draw } from './render.js';

const BEST_KEY = 'skycourier.best';

export function createGame(canvas, seed = 1) {
  const ctx = canvas.getContext('2d');
  const world = buildWorld(seed);
  const game = {
    canvas,
    ctx,
    world,
    seed,
    plane: null,
    camera: { x: 0 },
    state: 'title',
    stageIndex: 0,
    stages: STAGES,
    score: 0,
    lives: LIVES,
    best: 0,
    ringsTaken: 0,
    ringsTotal: world.rings.length,
    objective: 'Thread the rings, then land at PALM POINT',
    popups: [],
    time: 0,
    wind: 0,
    gustTimer: 2,
    stalled: false,
    inStorm: false,
    crashReason: '',
    lastLanding: 0,
    maxX: 0,
    autopilot: null, // 'cruise' | 'approach' | null
    shotMode: false,
    demo: false, // attract mode: autopilot flies, advances and retries alone
    demoTimer: 0,
  };
  try {
    game.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch (err) {
    game.best = 0;
  }
  game.plane = makePlane(world.runways[0]);
  game.plane._groundY = world.runways[0].y;
  attachInput(canvas);
  return game;
}

function saveBest(game) {
  if (game.score > game.best) {
    game.best = game.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(game.best));
    } catch (err) {
      /* best score is a nice-to-have */
    }
  }
}

function popup(game, text, x, y, color) {
  game.popups.push({ text, x, y, color, life: 1.6, maxLife: 1.6 });
}

function startStage(game, stageIndex) {
  const stage = STAGES[stageIndex];
  const runway = game.world.runways[stage.from];
  game.stageIndex = stageIndex;
  game.plane = makePlane(runway);
  game.plane._groundY = runway.y;
  game.objective = 'Thread the rings, then land at ' + game.world.runways[stage.to].name;
  game.camera.x = clamp(runway.x0 - 200, 0, WORLD.length - VIEW.width);
  game.maxX = game.plane.x;
  game.autopilot = game.demo ? 'cruise' : game.autopilot;
  game.state = 'flying';
}

function startGame(game) {
  game.score = 0;
  game.lives = LIVES;
  game.ringsTaken = 0;
  for (const ring of game.world.rings) ring.taken = false;
  startStage(game, 0);
}

function retryStage(game) {
  // Rings of the current stage come back; earlier stages stay done.
  for (const ring of game.world.rings) {
    if (ring.stage === game.stageIndex) ring.taken = false;
  }
  game.ringsTaken = game.world.rings.filter((r) => r.taken).length;
  game.plane.fuel = FUEL.capacity;
  game.plane.hull = 100;
  startStage(game, game.stageIndex);
}

function crash(game, reason) {
  game.lives -= 1;
  game.crashReason = reason;
  saveBest(game);
  if (game.lives <= 0) {
    game.state = 'over';
  } else {
    game.state = 'crashed';
  }
}

function land(game, runway) {
  const plane = game.plane;
  const speed = planeSpeed(plane);
  const perfect = speed < 190 && Math.abs(plane.pitch) < 0.16;
  const gained = SCORING.landing + (perfect ? SCORING.perfectLanding : 0);
  game.lastLanding = gained;
  game.score += gained;
  popup(game, (perfect ? 'PERFECT LANDING +' : 'LANDED +') + gained, plane.x - game.camera.x, plane.y - 60, '#8dff9a');
  plane.fuel = FUEL.refillOnLand;
  plane.hull = 100;
  plane.vx = 0;
  plane.vy = 0;
  plane.throttle = 0;
  saveBest(game);
  if (game.stageIndex >= STAGES.length - 1) {
    game.score += SCORING.stageBonus;
    game.state = 'complete';
  } else {
    game.state = 'landed';
  }
}

function autopilotInput(game) {
  // Steers the plane at its next ring, or down the glide slope to the strip.
  const plane = game.plane;
  const runway = game.world.runways[game.stageIndex + 1];
  // Glide slope: a steady 0.22 descent onto the touchdown point (200 past
  // the threshold), never more than 170 above the strip. It starts where
  // the plane already is after the last ring, so the approach is a gentle
  // settle, not a dive to catch a path far below.
  const touchdownX = runway.x0 + 200;
  const dist = Math.max(0, touchdownX - plane.x);
  const glideY = runway.y - clamp(14 + dist * 0.22, 14, 170);
  let targetY;
  let approach = false;
  if (game.autopilot === 'approach') {
    approach = true;
    targetY = glideY;
  } else {
    // Chase the next ring that is still ahead of the plane: a ring left
    // behind is gone, and chasing it would fly the plane off the chart.
    const ring = game.world.rings.find(
      (r) => r.stage === game.stageIndex && !r.taken && r.x > plane.x - 60,
    );
    targetY = ring ? ring.y : 350; // no ring ahead: hold a safe altitude
  }
  const dy = targetY - plane.y;
  // The target is above when dy is negative (screen y grows downward),
  // so the desired pitch is the opposite sign of dy. The approach dives
  // gently: a hard dive builds a sink rate the plane cannot arrest before
  // the strip.
  const pitchGain = approach ? 80 : 260;
  const pitchCap = approach ? { lo: -0.3, hi: 0.45 } : { lo: -0.6, hi: 0.6 };
  const desiredPitch = clamp(-dy / pitchGain, pitchCap.lo, pitchCap.hi);
  // Approach comes in slow, flaps out from the start of the approach.
  const throttleTarget = approach ? 0.35 : 0.75;
  return {
    throttleUp: plane.throttle < throttleTarget - 0.03,
    throttleDown: plane.throttle > throttleTarget + 0.03,
    pitchUp: plane.pitch < desiredPitch - 0.03,
    pitchDown: plane.pitch > desiredPitch + 0.03,
    flaps: approach,
    boost: false,
    mouseSteer: null,
  };
}

function liveInput() {
  return {
    throttleUp: keys.up,
    throttleDown: keys.down,
    pitchUp: keys.left,
    pitchDown: keys.right,
    flaps: keys.flaps,
    boost: mouse.boost,
    mouseSteer: mouse.inside ? (mouse.y - VIEW.height / 2) / (VIEW.height / 2) : null,
  };
}

function updateFlying(game, dt) {
  const plane = game.plane;
  // Wind: a slow swell plus a gust every few seconds.
  game.gustTimer -= dt;
  if (game.gustTimer <= 0) {
    game.gustTimer = HAZARDS.gustInterval;
    game.wind = (Math.random() - 0.5) * 2 * HAZARDS.gustStrength;
  }
  game.wind += (Math.sin(game.time * 0.4) * 8 - game.wind) * dt * 0.5;

  const input = game.autopilot ? autopilotInput(game) : liveInput();
  game.inStorm = stepPlane(plane, input, game.world, dt, game.wind, game.time);

  // Stall warning: no lift below stall speed while airborne.
  const speed = planeSpeed(plane);
  game.stalled = !plane.onGround && speed < 110 && plane.y < WORLD.seaLevel - 30;

  // Score for distance flown forward.
  if (plane.x > game.maxX) {
    game.score += Math.floor((plane.x - game.maxX) / SCORING.distancePerPoint);
    game.maxX = plane.x;
  }

  // Rings: fly through one and it pays fuel and points.
  for (const ring of game.world.rings) {
    if (ring.taken || ring.stage !== game.stageIndex) continue;
    const dx = plane.x - ring.x;
    const dy = plane.y - ring.y;
    if (dx * dx + dy * dy < ring.radius * ring.radius) {
      ring.taken = true;
      game.ringsTaken += 1;
      game.score += SCORING.ring;
      plane.fuel = Math.min(FUEL.capacity, plane.fuel + FUEL.ringBonus);
      popup(game, 'RING +100', ring.x - game.camera.x, ring.y - 70, '#ffc357');
    }
  }

  // Stay inside the chart.
  if (plane.x < 20) {
    plane.x = 20;
    plane.vx = Math.max(0, plane.vx);
  }
  if (plane.x > WORLD.length - 20) {
    plane.x = WORLD.length - 20;
    plane.vx = Math.min(0, plane.vx);
    popup(game, 'END OF THE CHART — TURN BACK', plane.x - game.camera.x, plane.y - 60, '#ffc357');
  }
  if (plane.y < 40) {
    plane.y = 40;
    plane.vy = Math.max(0, plane.vy);
  }

  // Ground and sea contact: landing or crash.
  const groundY = groundHeightAt(game.world, plane.x);
  plane._groundY = groundY;
  plane.onGround = plane.y + 14 >= groundY;
  if (plane.onGround) {
    plane.y = groundY - 14;
    const runway = runwayAt(game.world, plane.x);
    const targetRunway = game.world.runways[game.stageIndex + 1];
    const gentle = Math.abs(plane.vy) < 95 && speed < 320 && Math.abs(plane.pitch) < 0.38;
    if (runway === targetRunway && gentle) {
      land(game, runway);
      return;
    }
    if (runway && runway.index === game.stageIndex) {
      // Rolling on the departure strip: rotate and the wing takes over,
      // or roll to a stop if the pilot is slowing down.
      if (planeSpeed(plane) > PLANE.rotationSpeed && plane.pitch > 0.15) {
        plane.onGround = false;
        plane.vy = Math.min(plane.vy, -40);
      } else {
        plane.vy = 0;
        if (plane.throttle < 0.3) plane.vx *= 0.97;
      }
      return;
    }
    if (plane.y + 14 >= WORLD.seaLevel && !runway) {
      crash(game, 'Ditched in the sea');
      return;
    }
    crash(game, speed > 320 ? 'Came in too hot' : 'Hit the hillside');
    return;
  }

  // Hull torn apart by a storm.
  if (plane.hull <= 0) {
    crash(game, 'Torn apart by the storm');
    return;
  }

  // Camera chases the plane, keeping it left of centre.
  game.camera.x = clamp(plane.x - 380, 0, WORLD.length - VIEW.width);

  // Popups rise and fade.
  for (const pop of game.popups) {
    pop.y -= 26 * dt;
    pop.life -= dt;
  }
  game.popups = game.popups.filter((pop) => pop.life > 0);
}

function update(game, dt) {
  game.time += dt;
  if (game.state === 'title') {
    if (game.demo || consume('start')) startGame(game);
    return;
  }
  if (game.state === 'flying') {
    if (consume('pause')) {
      game.state = 'paused';
      return;
    }
    // Demo autopilot: once no ring is left ahead, line up for the strip.
    // A ring left behind counts as gone — waiting for it would fly the
    // plane off the chart.
    if (game.demo && game.autopilot === 'cruise') {
      const left = game.world.rings.some(
        (r) => r.stage === game.stageIndex && !r.taken && r.x > game.plane.x - 60,
      );
      if (!left) game.autopilot = 'approach';
    }
    updateFlying(game, dt);
    return;
  }
  if (game.state === 'paused') {
    if (consume('pause')) game.state = 'flying';
    return;
  }
  if (game.state === 'landed') {
    game.demoTimer += dt;
    if (game.demo ? game.demoTimer > 1.2 : consume('start')) {
      game.demoTimer = 0;
      if (game.stageIndex + 1 < STAGES.length) startStage(game, game.stageIndex + 1);
    }
    return;
  }
  if (game.state === 'crashed') {
    game.demoTimer += dt;
    if (game.demo ? game.demoTimer > 1.2 : consume('restart')) {
      game.demoTimer = 0;
      retryStage(game);
    }
    return;
  }
  if (game.state === 'over' || game.state === 'complete') {
    game.demoTimer += dt;
    if (game.demo ? game.demoTimer > 2.5 : consume('restart')) {
      game.demoTimer = 0;
      game.world = buildWorld(game.seed);
      game.ringsTotal = game.world.rings.length;
      startGame(game);
    }
  }
}

export function startLoop(game) {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 120;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      update(game, STEP);
      acc -= STEP;
    }
    draw(game.ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Fixed-step capture for screenshots: run N steps, draw once, stop. The
// frame is the same every time the page loads with the same shot.
export function runShotSteps(game, steps) {
  const STEP = 1 / 60;
  for (let i = 0; i < steps; i++) {
    update(game, STEP);
  }
  draw(game.ctx, game);
}
