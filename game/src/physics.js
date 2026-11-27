// The flight model of Sky Courier: throttle, lift, drag, gravity, wind and
// storms, stepped in small fixed slices so the feel is the same at any
// frame rate.
//
// Lift is honest aerodynamics: it acts perpendicular to the velocity, and
// its strength is the angle of attack — the nose minus the flight path.
// Climb and the angle of attack shrinks, so the lift fades and the climb
// stops by itself; dive and the lift grows, so the plane pulls out. That
// is what makes level flight something the pilot holds, not a balloon ride.
import { PLANE, FUEL, WORLD, HAZARDS } from './config.js';
import { clamp } from './random.js';

export function makePlane(runway) {
  return {
    x: runway.x0 + 60,
    y: runway.y - 14,
    vx: 0,
    vy: 0,
    pitch: 0, // radians, positive = nose up
    throttle: 0,
    fuel: FUEL.capacity,
    hull: PLANE.hull,
    flaps: false,
    onGround: true,
    stormTime: 0,
  };
}

export function planeSpeed(plane) {
  return Math.hypot(plane.vx, plane.vy);
}

export function planeAltitudeFt(plane) {
  return Math.max(0, Math.round((WORLD.seaLevel - plane.y) * 2));
}

export function planeSpeedKts(plane) {
  return Math.round(planeSpeed(plane) * 0.5);
}

export function planeHeadingDeg(plane) {
  // East is 090; climbing turns the nose toward 000, diving toward 180.
  const deg = 90 - (plane.pitch * 180) / Math.PI;
  return Math.round(((deg % 360) + 360) % 360);
}

function inStorm(world, x, y) {
  for (const storm of world.storms) {
    const dx = x - storm.x;
    const dy = y - storm.y;
    if (dx * dx + dy * dy < storm.radius * storm.radius) return storm;
  }
  return null;
}

export function stepPlane(plane, input, world, dt, wind, now) {
  // Throttle: keys first, mouse boost overrides to full + extra burn.
  if (input.throttleUp) plane.throttle = clamp(plane.throttle + PLANE.throttleStep * dt, 0, 1);
  if (input.throttleDown) plane.throttle = clamp(plane.throttle - PLANE.throttleStep * dt, 0, 1);
  const boosting = input.boost && plane.fuel > 0;
  const throttle = boosting ? 1 : plane.throttle;
  plane.flaps = input.flaps;

  // Pitch: keys rotate the nose; the mouse steers toward where it points.
  if (input.pitchUp) plane.pitch += PLANE.pitchRate * dt;
  if (input.pitchDown) plane.pitch -= PLANE.pitchRate * dt;
  if (input.mouseSteer !== null) {
    const target = clamp(-input.mouseSteer * 0.9, -PLANE.maxPitch, PLANE.maxPitch);
    const diff = target - plane.pitch;
    plane.pitch += clamp(diff, -PLANE.pitchRate * dt, PLANE.pitchRate * dt);
  }
  plane.pitch = clamp(plane.pitch, -PLANE.maxPitch, PLANE.maxPitch);

  const speed = planeSpeed(plane);
  const forwardX = Math.cos(plane.pitch);
  const forwardY = -Math.sin(plane.pitch);

  let ax = 0;
  let ay = WORLD.gravity;

  // Thrust along the nose.
  const thrust = (boosting ? PLANE.boostThrust : PLANE.thrust) * throttle;
  ax += forwardX * thrust;
  ay += forwardY * thrust;

  // Lift, perpendicular to the velocity, from the angle of attack.
  if (speed > 1) {
    const pathAngle = Math.atan2(-plane.vy, plane.vx);
    const alpha = clamp(plane.pitch - pathAngle, -0.5, 1.0);
    const liftScale = clamp(speed / PLANE.stallSpeed, 0, 1);
    const liftMag =
      PLANE.liftFactor * speed * speed * Math.max(0, alpha) * liftScale * (plane.flaps ? PLANE.flapLift : 1);
    // Perpendicular to the velocity, on the upper side: (vy, -vx) / speed.
    ax += (plane.vy / speed) * liftMag;
    ay += (-plane.vx / speed) * liftMag;
    // Below stall speed the nose drops on its own.
    if (speed < PLANE.stallSpeed) {
      plane.pitch -= 0.9 * dt * (1 - speed / PLANE.stallSpeed);
    }
  }

  // Drag opposes the velocity.
  const drag = PLANE.dragFactor * speed * speed * (plane.flaps ? PLANE.flapDrag : 1);
  if (speed > 0.01) {
    ax -= (plane.vx / speed) * drag;
    ay -= (plane.vy / speed) * drag;
  }

  // Wind gusts push the plane sideways.
  ax += wind;

  // Storm cells batter the hull and shove the plane around.
  const storm = inStorm(world, plane.x, plane.y);
  if (storm) {
    plane.stormTime += dt;
    plane.hull -= HAZARDS.stormDamage * dt;
    ax += Math.sin(now * 7.3) * HAZARDS.stormPush;
    ay += Math.cos(now * 5.1) * HAZARDS.stormPush * 0.6;
  } else {
    plane.stormTime = 0;
  }

  plane.vx += ax * dt;
  plane.vy += ay * dt;

  // Cap the speed so the plane never outruns its own drag.
  const newSpeed = planeSpeed(plane);
  if (newSpeed > PLANE.maxSpeed) {
    plane.vx = (plane.vx / newSpeed) * PLANE.maxSpeed;
    plane.vy = (plane.vy / newSpeed) * PLANE.maxSpeed;
  }

  plane.x += plane.vx * dt;
  plane.y += plane.vy * dt;

  // Fuel: throttle burns it, boost burns more, empty tanks mean gliding.
  const burn = FUEL.burnIdle + (FUEL.burnFull - FUEL.burnIdle) * throttle;
  plane.fuel = Math.max(0, plane.fuel - burn * dt - (boosting ? PLANE.boostFuel * dt : 0));
  if (plane.fuel <= 0) plane.throttle = 0;

  return storm !== null;
}
