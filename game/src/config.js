// Every tuning number and shared colour of Koral Kart GP. Distances are metres, speeds metres per
// second, times seconds; the simulation runs in fixed steps so a seed always gives the same race.

export const TITLE = 'KORAL KART GP';
export const CIRCUIT = 'Pulau Karang Circuit';
export const STEP = 1 / 60;
export const LAPS = 3;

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
  trail: { factor: 0.7, drag: 12 },
  sand: { factor: 0.52, drag: 26 },
  grass: { factor: 0.46, drag: 28 },
  water: { factor: 0.2, drag: 50 },
};

export const DRIFT = {
  minSpeed: 13,
  baseTurn: 1.12,
  steerTurn: 0.82,
  slide: 0.4,
  /** Seconds of sliding for yellow, blue and purple sparks, and the boost each one pays. */
  levels: [0.6, 1.2, 2.1],
  boosts: [0.6, 1.1, 1.8],
  colors: ['#ffd23c', '#35b8ff', '#c04dff'],
};

export const BOOST = { scale: 1.34, acceleration: 46, pad: 1.05, starfish: 1.15, start: 1.2, surf: 1.1 };

/** A hit turns a kart round exactly once, then leaves it untouchable for a moment. */
export const SPIN = { time: 1.05, keepSpeed: 0.32, safeAfter: 2.2 };

export const KART = { radius: 1.12, length: 2.9, width: 1.9 };

export const ITEM_INFO = {
  coconut: { name: 'Turbo Coconut', charges: 1, color: '#c98245' },
  wave: { name: 'Tide Wave', charges: 1, color: '#27d3e6' },
  oil: { name: 'Oil Splash', charges: 1, color: '#6a4bd6' },
  shield: { name: 'Coral Shield', charges: 1, color: '#ff6f91' },
  starfish: { name: 'Starfish Boost', charges: 3, color: '#ffb52e' },
};

export const DIFFICULTY = [
  { name: 'Calm', skill: 0.9 },
  { name: 'Breezy', skill: 0.965 },
  { name: 'Storm', skill: 1.02 },
];

export const FONT_DISPLAY = '"Arial Black", "Segoe UI Black", "Archivo Black", Impact, sans-serif';
export const FONT_TEXT = '"Segoe UI", "Trebuchet MS", "Helvetica Neue", Arial, sans-serif';

export const INK = '#0b2038';
export const CORAL = '#ff5a45';
export const SUNNY = '#ffd23c';
export const LAGOON = '#19d3d0';
