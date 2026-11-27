// Pos Udara — the numbers the whole game shares: field, plane, route, scoring.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const SEA_Y = 620; // world y of the sea surface (y grows downwards)
export const SKY_TOP = 40; // highest the plane may climb
export const ROUTE_END = 9600; // world x of the final runway's far end

export const PLANE = {
  startX: 120,
  startY: 380,
  maxSpeed: 340, // px/s at full throttle
  minSpeed: 90, // below this the wing stops lifting and the plane sinks
  climbRate: 210, // px/s of vertical speed at full climb input and full speed
  accel: 0.9, // how fast speed chases the throttle target (per second)
  drag: 0.35, // speed lost per second when the throttle is cut
  fuelMax: 100,
  fuelDrain: 2.1, // fuel per second at full throttle
  fuelRing: 35, // fuel a golden fuel ring gives back
  lives: 3,
};

export const RINGS = [
  // x, y (centre altitude), radius — 12 mail rings along the route
  { x: 900, y: 330, r: 46 },
  { x: 1500, y: 250, r: 46 },
  { x: 2050, y: 380, r: 46 },
  { x: 2900, y: 300, r: 46 },
  { x: 3500, y: 210, r: 46 },
  { x: 4100, y: 360, r: 46 },
  { x: 4750, y: 270, r: 46 },
  { x: 6000, y: 330, r: 46 },
  { x: 6650, y: 230, r: 46 },
  { x: 7300, y: 390, r: 46 },
  { x: 8000, y: 290, r: 46 },
  { x: 8650, y: 350, r: 46 },
];

export const FUEL_RINGS = [
  { x: 1750, y: 300, r: 40 },
  { x: 5200, y: 320, r: 40 },
  { x: 7650, y: 260, r: 40 },
];

export const RUNWAYS = [
  // x0, x1 (world), y (strip height above sea), name — a leg ends on each
  { x0: 2280, x1: 2620, y: SEA_Y - 26, name: 'Pulau Bunga' },
  { x0: 5480, x1: 5820, y: SEA_Y - 26, name: 'Pulau Api' },
  { x0: 9080, x1: 9520, y: SEA_Y - 26, name: 'Pulau Mercusuar' },
];

export const ISLANDS = [
  // x centre, half-width, peak height above sea, kind
  { x: 700, w: 320, h: 120, kind: 'palms' },
  { x: 1600, w: 280, h: 90, kind: 'palms' },
  { x: 2450, w: 340, h: 70, kind: 'strip' },
  { x: 3400, w: 300, h: 150, kind: 'volcano' },
  { x: 4300, w: 260, h: 100, kind: 'palms' },
  { x: 5650, w: 340, h: 70, kind: 'strip' },
  { x: 6600, w: 300, h: 130, kind: 'palms' },
  { x: 7600, w: 280, h: 95, kind: 'palms' },
  { x: 8450, w: 320, h: 140, kind: 'palms' },
  { x: 9300, w: 360, h: 70, kind: 'lighthouse' },
];

export const SCORE = {
  ring: 50,
  fuelRing: 25,
  legBase: 100,
  legSoftMax: 150, // soft-landing bonus on top of the leg base
  legTimePar: 75, // seconds a leg should take; faster earns a time bonus
  legTimeBonus: 120,
};

export const WIND = {
  period: 9, // seconds between gust peaks
  strength: 55, // px/s of vertical push at a gust peak
};
