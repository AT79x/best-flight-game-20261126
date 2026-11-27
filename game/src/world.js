// Pos Udara — the rules: one mail plane, three island legs, rings, fuel, wind.
import { PLANE, RINGS, FUEL_RINGS, RUNWAYS, ISLANDS, ROUTE_END, SCORE, SEA_Y, SKY_TOP, STEP, WIND } from './config.js';

export const EVENT_RING = 1;
export const EVENT_FUEL = 2;
export const EVENT_LAND = 4;
export const EVENT_CRASH = 8;
export const EVENT_OVER = 16;
export const EVENT_WIN = 32;
export const EVENT_LEG = 64;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_LEG = 'leg';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** Ground height (world y) at x: island bumps, flat strips on the runways, sea elsewhere. */
export function terrainHeight(x) {
  for (const strip of RUNWAYS) {
    if (x >= strip.x0 - 60 && x <= strip.x1 + 60) return strip.y;
  }
  let ground = SEA_Y;
  for (const island of ISLANDS) {
    const d = Math.abs(x - island.x) / island.w;
    if (d < 1) {
      const bump = island.h * Math.cos(d * Math.PI * 0.5) ** 2;
      ground = Math.min(ground, SEA_Y - bump);
    }
  }
  return ground;
}

export function runwayAt(x) {
  for (const strip of RUNWAYS) {
    if (x >= strip.x0 && x <= strip.x1) return strip;
  }
  return null;
}

export function altitudeM(state) {
  return Math.max(0, Math.round((SEA_Y - state.plane.y) * 0.5));
}

export function speedKmh(state) {
  return Math.round(state.plane.speed * 1.2);
}

export function headingDeg(state) {
  const deg = 90 + (Math.atan2(state.plane.vy, Math.max(1, state.plane.speed)) * 180) / Math.PI;
  return Math.round(((deg % 360) + 360) % 360);
}

export function windNow(state) {
  const gust = Math.sin((state.time * Math.PI * 2) / WIND.period);
  const slow = 0.5 + 0.5 * Math.sin(state.time * 0.37);
  return gust * WIND.strength * slow;
}

export function createWorld(seed) {
  const state = {
    seed,
    screen: SCREEN_TITLE,
    time: 0,
    legTime: 0,
    leg: 0,
    score: 0,
    best: 0,
    combo: 0,
    ringsHit: 0,
    lives: PLANE.lives,
    fuel: PLANE.fuelMax,
    plane: { x: PLANE.startX, y: PLANE.startY, speed: 180, vy: 0, throttle: 0.55 },
    rings: RINGS.map((ring) => ({ ...ring, hit: false })),
    fuelRings: FUEL_RINGS.map((ring) => ({ ...ring, hit: false })),
    banner: 0, // seconds left on the leg-complete banner
    message: '',
    crashY: 0,
    cameraY: 0, // the view never scrolls vertically: world y is screen y
  };
  return state;
}

export function resetWorld(state) {
  const fresh = createWorld(state.seed);
  fresh.best = state.best;
  Object.assign(state, fresh);
}

function legStartX(state) {
  if (state.leg === 0) return PLANE.startX;
  return RUNWAYS[state.leg - 1].x0 - 260;
}

function respawn(state) {
  state.plane.x = legStartX(state);
  state.plane.y = 300;
  state.plane.speed = 200;
  state.plane.vy = 0;
  state.plane.throttle = 0.5;
  state.fuel = Math.max(state.fuel, 60);
  state.combo = 0;
}

function landPlane(state, strip) {
  const soft = Math.max(0, 1 - Math.abs(state.plane.vy) / 140);
  const timeBonus = state.legTime <= SCORE.legTimePar
    ? Math.round(SCORE.legTimeBonus * (1 - state.legTime / SCORE.legTimePar))
    : 0;
  const gained = SCORE.legBase + Math.round(SCORE.legSoftMax * soft) + timeBonus;
  state.score += gained;
  state.fuel = PLANE.fuelMax;
  state.combo = 0;
  state.leg += 1;
  state.legTime = 0;
  state.message = `Mendarat di ${strip.name}! +${gained} poin`;
  if (state.leg >= RUNWAYS.length) {
    state.screen = SCREEN_WIN;
    state.best = Math.max(state.best, state.score);
    return EVENT_LAND | EVENT_WIN;
  }
  state.screen = SCREEN_LEG;
  state.banner = 2.4;
  return EVENT_LAND | EVENT_LEG;
}

function crashPlane(state) {
  state.lives -= 1;
  state.crashY = state.plane.y;
  state.combo = 0;
  state.message = state.lives > 0 ? 'Jatuh! Pesawat cadangan disiapkan.' : 'Pesawat jatuh — misi selesai.';
  if (state.lives <= 0) {
    state.screen = SCREEN_OVER;
    state.best = Math.max(state.best, state.score);
    return EVENT_CRASH | EVENT_OVER;
  }
  respawn(state);
  return EVENT_CRASH;
}

/**
 * Advance the world one step. `input` is { climb (-1..1), throttleUp, throttleDown,
 * brake, steerY (canvas y or null) }. Returns an event bitmask for sounds.
 */
export function stepWorld(state, input, dt) {
  if (state.screen !== SCREEN_PLAY) return 0;
  state.time += dt;
  state.legTime += dt;
  const plane = state.plane;
  let events = 0;

  // Throttle: keys nudge it; the engine dies when the tank is dry.
  if (input.throttleUp) plane.throttle = Math.min(1, plane.throttle + 1.1 * dt);
  if (input.throttleDown) plane.throttle = Math.max(0, plane.throttle - 1.4 * dt);
  if (state.fuel <= 0) plane.throttle = 0;
  const targetSpeed = plane.throttle * PLANE.maxSpeed * (input.brake ? 0.45 : 1);
  const rate = targetSpeed > plane.speed ? PLANE.accel : PLANE.accel + PLANE.drag;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, rate * dt);
  if (plane.speed < 0) plane.speed = 0;

  // Climb: keys or the mouse. The wing only lifts while the airspeed holds.
  // Keys win over the mouse; a mouse steer fades 1.5 s after the pointer stops.
  if (input.steerY !== null && input.steerAt !== undefined && performance.now() - input.steerAt > 1500) input.steerY = null;
  let climb = input.climb;
  if (climb === 0 && input.steerY !== null && input.steerY !== undefined) {
    const screenY = state.plane.y - state.cameraY;
    // Steer toward the pointer: below it means descend (climb positive), above it climb.
    climb = Math.max(-1, Math.min(1, (input.steerY - screenY) / 160));
  }
  const lift = Math.min(1, plane.speed / PLANE.maxSpeed);
  let vyTarget = climb * PLANE.climbRate * (0.35 + 0.65 * lift);
  if (plane.speed < PLANE.minSpeed) vyTarget -= (PLANE.minSpeed - plane.speed) * 1.1;
  plane.vy += (vyTarget - plane.vy) * Math.min(1, 3.2 * dt);
  plane.vy += windNow(state) * dt * 0.55;

  plane.x += plane.speed * dt;
  plane.y += plane.vy * dt;
  if (plane.y < SKY_TOP) {
    plane.y = SKY_TOP;
    if (plane.vy < 0) plane.vy = 0;
  }
  state.fuel = Math.max(0, state.fuel - plane.throttle * PLANE.fuelDrain * dt);

  // Mail rings: fly through the gold ring, the combo grows.
  for (const ring of state.rings) {
    if (ring.hit) continue;
    if (Math.abs(plane.x - ring.x) < 34 && Math.abs(plane.y - ring.y) < ring.r) {
      ring.hit = true;
      state.ringsHit += 1;
      state.combo = Math.min(4, state.combo + 1);
      const mult = 1 + 0.25 * (state.combo - 1);
      state.score += Math.round(SCORE.ring * mult);
      events |= EVENT_RING;
    }
  }
  for (const ring of state.fuelRings) {
    if (ring.hit) continue;
    if (Math.abs(plane.x - ring.x) < 34 && Math.abs(plane.y - ring.y) < ring.r) {
      ring.hit = true;
      state.fuel = Math.min(PLANE.fuelMax, state.fuel + PLANE.fuelRing);
      state.score += SCORE.fuelRing;
      events |= EVENT_FUEL;
    }
  }

  // Ground: a runway landing, or a crash into hill or sea.
  const ground = terrainHeight(plane.x);
  if (plane.y + 12 >= ground) {
    const strip = runwayAt(plane.x);
    const softEnough = Math.abs(plane.vy) < 140 && plane.speed < 300;
    if (strip && softEnough) {
      plane.y = strip.y - 12;
      plane.vy = 0;
      return events | landPlane(state, strip);
    }
    return events | crashPlane(state);
  }
  if (plane.x > ROUTE_END + 120) {
    // Flew past the last strip without landing: the sea takes the plane.
    return events | crashPlane(state);
  }
  return events;
}
