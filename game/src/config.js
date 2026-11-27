// Sky Courier — Island Run: tuning constants. One place for every number the
// game balances on, so a change here retunes the whole flight model.
export const VIEW = { width: 1280, height: 720 };

export const WORLD = {
  length: 9600, // world width in pixels; three island hops across it
  seaLevel: 620, // y of the sea surface in world coordinates
  gravity: 150, // px/s^2 pulling the plane down
  airDensity: 1.0,
};

// The courier plane: a small single-prop island hopper.
export const PLANE = {
  maxThrottle: 1.0,
  minThrottle: 0.0,
  throttleStep: 0.55, // per second held
  thrust: 260, // px/s^2 at full throttle
  liftFactor: 0.0056, // lift per (speed^2 * angle of attack)
  dragFactor: 0.0011, // drag per speed^2
  maxSpeed: 520, // px/s (~ 260 kts on the HUD)
  stallSpeed: 110, // below this the wing stops flying
  rotationSpeed: 230, // rolling speed at which the plane can lift off
  pitchRate: 2.4, // rad/s at full stick
  maxPitch: 1.1, // rad up/down
  flapLift: 1.45, // lift multiplier with flaps out
  flapDrag: 2.1, // drag multiplier with flaps out
  boostThrust: 420, // mouse-hold boost thrust
  boostFuel: 2.2, // extra fuel burn while boosting
  hull: 100, // damage points
};

export const FUEL = {
  capacity: 100,
  burnIdle: 0.55, // per second at idle throttle
  burnFull: 2.4, // per second at full throttle
  ringBonus: 12, // fuel back for each ring flown through
  refillOnLand: 100, // fuel after a successful delivery
};

export const SCORING = {
  ring: 100,
  landing: 250,
  stageBonus: 500,
  perfectLanding: 150, // landing slow and level
  distancePerPoint: 10, // 1 point per 10 px flown forward
};

export const LIVES = 3;

// The three hops: each stage starts on one island runway and ends on the next.
export const STAGES = [
  { name: 'Hop 1 — Coral Bay to Palm Point', from: 0, to: 1 },
  { name: 'Hop 2 — Palm Point to Gull Rock', from: 1, to: 2 },
  { name: 'Hop 3 — Gull Rock to Lighthouse Isle', from: 2, to: 3 },
];

export const HAZARDS = {
  stormDamage: 22, // hull points per second inside a storm cloud
  stormPush: 90, // px/s^2 random shove inside a storm cloud
  gustStrength: 26, // ambient wind gusts
  gustInterval: 4.5, // seconds between gusts
};

export const SHOTS = {
  seed: 1,
  names: ['1-start.jpg', '2-play.jpg', '3-approach.jpg', '4-end.jpg'],
};
