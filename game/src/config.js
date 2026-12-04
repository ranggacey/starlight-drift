// config.js — every tuning number and named place in STARLIGHT DRIFT.
// One job: constants. Nothing here runs, moves or draws.

export const VIEW = { w: 1280, h: 720 };

export const WORLD = { w: 4200, h: 2800 };

export const SHIP = {
  radius: 14,
  accel: 260, // px/s^2 at full thrust
  boostMul: 1.9,
  drag: 0.8, // 1/s exponential damping
  maxSpeed: 340,
  turnRate: 5.2, // rad/s toward thrust / velocity heading
  scanRange: 210, // px from a planet's edge
  mineRange: 150, // px from a rock's centre
  dockRange: 170, // px from the station's centre
  dockSpeed: 60, // must be slower than this to dock
};

export const FUEL = {
  max: 100,
  thrustDrain: 1.4, // per second at full thrust
  boostDrain: 4.0, // per second extra while boosting
  idleDrain: 0.05,
};

export const HULL = { max: 100 };

export const GOAL = { ore: 100, planets: 6 };

// Credits / data paid out per discovery.
export const PAYOUT = { scanCredits: 40, scanData: 12, oreCredits: 3 };

// Six named planets. Positions are laid out by sector.js from the seed;
// the look and the survey blurb live here so the render never invents them.
export const PLANET_DEFS = [
  { name: 'THALASSA', kind: 'ocean world', r: 96, c1: '#2b6fd6', c2: '#0d2f66', glow: '#5aa2ff', ring: false, blurb: 'Endless blue seas under a thin white sky. Tidal charts worth a fortune.' },
  { name: 'KORVAN', kind: 'volcanic world', r: 74, c1: '#e05a2b', c2: '#5c1a08', glow: '#ff8a4d', ring: false, blurb: 'Lava rivers cut the basalt plains. The crust is still cooling.' },
  { name: 'MERIDIAN', kind: 'desert world', r: 82, c1: '#d9a45b', c2: '#7a4d1d', glow: '#ffcf8a', ring: true, blurb: 'Dune seas and a thin bright ring. Old riverbeds, no water left.' },
  { name: 'PYRALIS', kind: 'storm world', r: 110, c1: '#c94f7c', c2: '#571b36', glow: '#ff7ba8', ring: false, blurb: 'A bruised giant. Storms the size of moons roll around its equator.' },
  { name: 'NEREID', kind: 'ice world', r: 68, c1: '#9fd8e8', c2: '#2e6b8a', glow: '#c8f0ff', ring: false, blurb: 'Frozen methane lakes and geysers that never sleep.' },
  { name: 'SOLENNE', kind: 'ringed giant', r: 128, c1: '#e8c86a', c2: '#8a6a2e', glow: '#ffe9a8', ring: true, blurb: 'Bands of gold and a ring system wide enough to hide a fleet.' },
];

export const STATION = { name: 'VELA GATE', r: 46 };

export const COLORS = {
  spaceTop: '#050914',
  spaceBottom: '#0a1030',
  hudBg: 'rgba(6, 12, 26, 0.72)',
  hudLine: 'rgba(120, 180, 255, 0.35)',
  text: '#dfe9ff',
  dim: '#8fa3c8',
  accent: '#ffd166',
  good: '#5be3a1',
  warn: '#ffb347',
  bad: '#ff6b6b',
  ore: '#e8b64c',
  data: '#6fd3ff',
  ship: '#e8eefc',
  shipTrim: '#ffb347',
};
