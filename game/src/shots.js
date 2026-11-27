// The screenshot scenes behind ?shot=flight|rings|landing|title. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (aim at the next ring, then at the runway; ease off the gas on
// final), so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { STEP, RUNWAYS } from './config.js';
import { stepWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN } from './world.js';

const SAMPLE = STEP;

/** Steer toward the next ring, or the next runway once the rings are done. */
function autopilot(state) {
  const plane = state.plane;
  let target = null;
  for (const ring of state.rings) {
    if (!ring.hit && ring.x > plane.x - 20) {
      target = { x: ring.x, y: ring.y };
      break;
    }
  }
  if (!target) {
    const strip = RUNWAYS[state.leg] || RUNWAYS[RUNWAYS.length - 1];
    target = { x: (strip.x0 + strip.x1) / 2, y: strip.y - 90 };
  }
  const climb = Math.max(-1, Math.min(1, (target.y - plane.y) / 160));
  const nearRunway = target.x - plane.x < 500 && state.rings.every((r) => r.hit || r.x < plane.x);
  return {
    climb,
    throttleUp: plane.throttle < 0.72,
    throttleDown: plane.throttle > 0.78,
    brake: nearRunway && plane.y > target.y - 140,
    steerY: null,
  };
}

function flyFor(state, seconds, stopAtX) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (stopAtX !== undefined && state.plane.x >= stopAtX) break;
    if (state.screen !== SCREEN_PLAY) break;
    stepWorld(state, autopilot(state), SAMPLE);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Scenes: flight (mid-route, rings ahead), rings (low over the sea, ring ahead),
 * landing (final approach to the last strip), title (the title card over live sky).
 */
export function stageShot(name, world) {
  world.screen = SCREEN_PLAY;
  if (name === 'rings') {
    flyFor(world, 6);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'landing') {
    world.leg = 2;
    world.plane.x = 8560;
    world.plane.y = 300;
    world.plane.speed = 230;
    world.plane.throttle = 0.62;
    world.fuel = 72;
    for (let i = 0; i < 11; i += 1) world.rings[i].hit = true;
    world.ringsHit = 11;
    flyFor(world, 8, 8980);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'title') {
    flyFor(world, 5);
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  // flight: the cover — mid-route, over the volcano island, rings ahead.
  flyFor(world, 12);
  if (world.screen === SCREEN_OVER || world.screen === SCREEN_WIN) world.screen = SCREEN_PLAY;
  return { screen: SCREEN_PLAY };
}
