// Repeatable chance: a seeded generator, and the small helpers the game draws from it.

/** A stream of numbers in [0, 1) that depends only on `seed`. */
export function seededRandom(seed) {
  let state = (seed ^ 0x9e3779b9) >>> 0;
  const next = () => {
    state = (state + 0x9e3779b9) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 16), 0x21f0aaad);
    mixed = Math.imul(mixed ^ (mixed >>> 15), 0x735a2d97);
    return ((mixed ^ (mixed >>> 15)) >>> 0) / 0x100000000;
  };
  next.range = (low, high) => low + (high - low) * next();
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

/** Pick a key of `weights` with a chance in proportion to its number. */
export function weightedPick(random, weights) {
  let total = 0;
  for (const key in weights) total += weights[key];
  let roll = random() * total;
  let last = '';
  for (const key in weights) {
    last = key;
    roll -= weights[key];
    if (roll < 0) return key;
  }
  return last;
}

export const clamp = (value, low, high) => (value < low ? low : value > high ? high : value);
export const lerp = (from, to, amount) => from + (to - from) * amount;
export const smoothstep = (low, high, value) => {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};
/** The same angle between -PI and PI. */
export const wrapAngle = (angle) => angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));
