// Every tuning number and shared colour of Koral Kart GP. Distances are metres, speeds metres per
// second, times seconds; the simulation runs in fixed steps so a seed always gives the same race.

export const TITLE = 'KORAL KART GP';
export const STEP = 1 / 60;
export const LAPS = 3;
export const KART_COUNT = 12;

export const DRIVE = {
  topSpeed: 28,
  acceleration: 15,
  brake: 34,
  coast: 7,
  reverse: 7,
  gravity: 24,
  /** How fast the travel direction can turn, in radians a second, at full lock. */
  turnRate: 1.62,
  /** The speed on the dashboard: metres per second times this. */
  dashboard: 5,
};

/** What each ground does to top speed, and how hard it slows a kart that is over it. */
export const SURFACE = {
  road: { factor: 1, drag: 9 },
  deck: { factor: 1, drag: 9 },
  /** Low-tide bioluminescent reef trail: fast, but a boost still helps. */
  trail: { factor: 0.8, drag: 13 },
  /** Mid-tide wet sandbar: passable, slow without a boost. */
  sandbar: { factor: 0.62, drag: 24 },
  sand: { factor: 0.52, drag: 26 },
  grass: { factor: 0.46, drag: 28 },
  water: { factor: 0.2, drag: 50 },
};

export const DRIFT = {
  minSpeed: 13,
  baseTurn: 1.12,
  steerTurn: 0.82,
  slide: 0.4,
  /** Seconds of sliding for yellow, cyan and purple sparks, and the boost each one pays. */
  levels: [0.6, 1.2, 2.1],
  boosts: [0.6, 1.1, 1.8],
  colors: ['#ffd23c', '#35b8ff', '#c04dff'],
};

/** Slipstream: tuck in behind a rival for a burst of top speed. */
export const DRAFT = { reach: 11, beside: 1.85, bonus: 1.09 };

export const BOOST = { scale: 1.34, acceleration: 46, pad: 1.05, ring: 1.22, starfish: 1.15, start: 1.2, surf: 1.1, glider: 1.24, magnet: 1.08, pearl: 1.3, draft: 1.09 };

/** A hit turns a kart round exactly once, then leaves it untouchable for a moment. */
export const SPIN = { time: 1.05, keepSpeed: 0.32, safeAfter: 2.2 };

export const KART = { radius: 1.12, length: 2.9, width: 1.9 };

/** The ten named crate items. `oil` is kept as the internal key for the Barnacle Mine slick. */
export const ITEM_INFO = {
  coconut: { name: 'Turbo Coconut', charges: 1, color: '#c98245' },
  shield: { name: 'Coral Shield', charges: 1, color: '#ff6f91' },
  wave: { name: 'Tide Wave', charges: 1, color: '#27d3e6' },
  glider: { name: 'Manta Glider', charges: 1, color: '#3f8cff' },
  oil: { name: 'Barnacle Mine', charges: 1, color: '#6a4bd6' },
  shell: { name: 'Volcano Shell', charges: 1, color: '#ff5a1f' },
  magnet: { name: 'Drift Magnet', charges: 1, color: '#ff3f8e' },
  squid: { name: 'Storm Squid', charges: 1, color: '#7a5cff' },
  starfish: { name: 'Pearl Star', charges: 3, color: '#ffb52e' },
  warp: { name: 'Reef Warp', charges: 1, color: '#38f5d2' },
};

export const ITEM_KEYS = Object.keys(ITEM_INFO);

export const DIFFICULTY = [
  { name: 'Calm', skill: 0.9 },
  { name: 'Breezy', skill: 0.965 },
  { name: 'Storm', skill: 1.02 },
];

export const MODES = [
  { id: 'cup', name: 'GRAND PRIX CUP', short: 'CUP' },
  { id: 'single', name: 'SINGLE RACE', short: 'SINGLE' },
  { id: 'trial', name: 'TIME TRIAL', short: 'TRIAL' },
  { id: 'mirror', name: 'MIRROR MODE', short: 'MIRROR' },
];

/** Names of the signature falling tide on each lap. */
export const TIDE_NAMES = ['HIGH TIDE', 'MID TIDE', 'LOW TIDE'];
export const TIDE_NOTICES = ['HIGH TIDE · SHORTCUT FLOODED', 'MID TIDE · SANDBAR EXPOSED', 'LOW TIDE SHORTCUT OPEN!'];

export const FONT_DISPLAY = '"Arial Black", "Segoe UI Black", "Archivo Black", Impact, sans-serif';
export const FONT_TEXT = '"Segoe UI", "Trebuchet MS", "Helvetica Neue", Arial, sans-serif';

export const INK = '#0b2038';
export const CORAL = '#ff5a45';
export const SUNNY = '#ffd23c';
export const LAGOON = '#19d3d0';
