// The circuit as the rules see it: an evenly sampled centre line with height, curvature and a racing
// line, what surface lies under any point, and where on the lap a kart is. No drawing in here.
import { clamp, lerp, smoothstep } from '../random.js';

const SPACING = 2;
const BRIDGE_HEIGHT = 3.6;
const GRID_ROWS = 6;
/** Land further than this from the tarmac's edge is out of bounds: the tide bubble brings a kart back. */
const BOUNDS = 15;

/** The falling reef tide: 0 high (shortcut flooded), 1 mid (wet sandbar), 2 low (bioluminescent reef trail). */
export const TIDE = { HIGH: 0, MID: 1, LOW: 2 };
export const tideForLap = (lap) => (lap <= 1 ? TIDE.HIGH : lap === 2 ? TIDE.MID : TIDE.LOW);

/** The same plan raced the other way round: reflect east to west and flip every sided offset. */
export function mirrorPlan(plan) {
  const flip = (points) => points.map(([x, y]) => [-x, y]);
  return {
    ...plan,
    mirrored: true,
    circuit: flip(plan.circuit),
    coast: flip(plan.coast),
    meadow: flip(plan.meadow),
    shortcut: { ...plan.shortcut, points: flip(plan.shortcut.points) },
    pads: plan.pads.map((pad) => ({ ...pad, side: -(pad.side ?? 0) })),
    crates: plan.crates.map((row) => ({ ...row, sides: row.sides.map((side) => -side) })),
    landmarks: plan.landmarks.map((mark) => ({ ...mark, x: -mark.x })),
  };
}

/** Points along a closed or open Catmull-Rom curve through `points`. */
export function sampleCurve(points, closed, perSpan) {
  const count = points.length;
  const at = (index) => (closed ? points[(index + count) % count] : points[clamp(index, 0, count - 1)]);
  const curve = [];
  const spans = closed ? count : count - 1;
  for (let span = 0; span < spans; span += 1) {
    const [a, b, c, d] = [at(span - 1), at(span), at(span + 1), at(span + 2)];
    for (let step = 0; step < perSpan; step += 1) {
      const t = step / perSpan;
      const spline = (axis) => 0.5 * (2 * b[axis] + (c[axis] - a[axis]) * t
        + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t
        + (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t * t * t);
      curve.push([spline(0), spline(1)]);
    }
  }
  if (!closed) curve.push(points[count - 1].slice());
  return curve;
}

/** The curve again, its points an equal distance apart. */
function evenlySpaced(curve, spacing, closed) {
  const source = closed ? [...curve, curve[0]] : curve;
  let total = 0;
  for (let i = 1; i < source.length; i += 1) total += Math.hypot(source[i][0] - source[i - 1][0], source[i][1] - source[i - 1][1]);
  const count = Math.round(total / spacing);
  const gap = total / count;
  const even = [];
  let travelled = 0;
  let wanted = 0;
  for (let i = 1; i < source.length && even.length < count + (closed ? 0 : 1); i += 1) {
    const length = Math.hypot(source[i][0] - source[i - 1][0], source[i][1] - source[i - 1][1]);
    while (wanted <= travelled + length + 1e-9 && even.length < count + (closed ? 0 : 1)) {
      const t = length === 0 ? 0 : (wanted - travelled) / length;
      even.push([lerp(source[i - 1][0], source[i][0], t), lerp(source[i - 1][1], source[i][1], t)]);
      wanted += gap;
    }
    travelled += length;
  }
  return { points: even, gap, total };
}

export function insideRing(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Bend a line across the road until its corners are as open as the width allows: out, in, out. */
function solveRacingLine(samples) {
  const count = samples.length;
  let line = new Float64Array(count);
  for (const reach of [12, 8, 5, 3]) {
    for (let pass = 0; pass < 260; pass += 1) {
      const next = new Float64Array(count);
      const x = (i) => samples[(i + count) % count].x + samples[(i + count) % count].rx * line[(i + count) % count];
      const y = (i) => samples[(i + count) % count].y + samples[(i + count) % count].ry * line[(i + count) % count];
      for (let i = 0; i < count; i += 1) {
        const here = samples[i];
        const smoothX = (4 * (x(i - reach) + x(i + reach)) - x(i - 2 * reach) - x(i + 2 * reach)) / 6;
        const smoothY = (4 * (y(i - reach) + y(i + reach)) - y(i - 2 * reach) - y(i + 2 * reach)) / 6;
        const wanted = (smoothX - here.x) * here.rx + (smoothY - here.y) * here.ry;
        const room = here.half - 2.1;
        next[i] = clamp(lerp(line[i], wanted, 0.6), -room, room);
      }
      line = next;
    }
  }
  return line;
}

/** The rules' view of one island, from its plan in track/pulau-*.js. */
export function createCourse(plan) {
  const { points, gap, total } = evenlySpaced(sampleCurve(plan.circuit, true, 24), SPACING, true);
  const count = points.length;
  const coast = sampleCurve(plan.coast, true, 12);
  const meadow = sampleCurve(plan.meadow, true, 10);

  const samples = points.map(([x, y], i) => {
    const [px, py] = points[(i - 1 + count) % count];
    const [nx, ny] = points[(i + 1) % count];
    const length = Math.hypot(nx - px, ny - py);
    const tx = (nx - px) / length;
    const ty = (ny - py) / length;
    return { index: i, s: i * gap, x, y, z: 0, tx, ty, rx: ty, ry: -tx, heading: Math.atan2(ty, tx), curve: 0, half: 7, deck: false, line: 0 };
  });

  // Curvature, smoothed over a kart's length: positive bends left.
  for (let i = 0; i < count; i += 1) {
    const a = samples[(i - 3 + count) % count];
    const b = samples[(i + 3) % count];
    let turn = b.heading - a.heading;
    turn -= Math.PI * 2 * Math.round(turn / (Math.PI * 2));
    samples[i].curve = turn / (6 * gap);
  }

  // Driftwood Bridge: every sample over the lagoon, plus the ramps that reach the land.
  let bridgeFrom = -1;
  let bridgeTo = -1;
  for (let i = 0; i < count; i += 1) {
    if (insideRing(coast, samples[i].x, samples[i].y)) continue;
    if (bridgeFrom < 0) bridgeFrom = i;
    bridgeTo = i;
  }
  bridgeFrom -= 5;
  bridgeTo += 5;
  for (let i = bridgeFrom; i <= bridgeTo; i += 1) {
    const along = (i - bridgeFrom) / (bridgeTo - bridgeFrom);
    samples[i].deck = true;
    samples[i].z = BRIDGE_HEIGHT * Math.sin(Math.PI * along) ** 1.6;
  }
  for (let i = 0; i < count; i += 1) {
    const away = Math.min(Math.abs(i - bridgeFrom), Math.abs(i - bridgeTo));
    const over = i >= bridgeFrom && i <= bridgeTo;
    const narrow = over ? 1 : 1 - smoothstep(0, 9, away);
    const onStraight = i < count * 0.1 || i > count * 0.95;
    samples[i].half = lerp(onStraight ? 7.6 : 7, 5.9, narrow);
  }
  const line = solveRacingLine(samples);
  for (let i = 0; i < count; i += 1) samples[i].line = line[i];

  /** The nearest sample to a point: near `hint` when one is given, else anywhere on the lap. */
  function nearestIndex(x, y, hint = -1) {
    let best = -1;
    let bestDistance = Infinity;
    const from = hint < 0 ? 0 : hint - 14;
    const to = hint < 0 ? count - 1 : hint + 14;
    for (let i = from; i <= to; i += 1) {
      const sample = samples[(i + count) % count];
      const distance = (sample.x - x) ** 2 + (sample.y - y) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = sample.index;
      }
    }
    return best;
  }

  /** Where a point is on the lap: distance from the line, metres right of centre, and the height there. */
  function project(x, y, hint, out) {
    const index = nearestIndex(x, y, hint);
    const sample = samples[index];
    const ahead = (x - sample.x) * sample.tx + (y - sample.y) * sample.ty;
    const other = samples[(index + (ahead >= 0 ? 1 : -1) + count) % count];
    const share = clamp(Math.abs(ahead) / gap, 0, 1);
    out.index = index;
    out.s = (sample.s + ahead + total) % total;
    out.lateral = (x - sample.x) * sample.rx + (y - sample.y) * sample.ry;
    out.half = sample.half;
    out.deck = sample.deck && Math.abs(out.lateral) < sample.half + 0.4;
    out.z = out.deck ? lerp(sample.z, other.z, share) : 0;
    return out;
  }

  /** The point `lateral` metres right of the centre line at distance `s` round the lap. */
  function pointAt(s, lateral = 0) {
    const place = (((s % total) + total) % total) / gap;
    const a = samples[Math.floor(place) % count];
    const b = samples[(a.index + 1) % count];
    const t = place - Math.floor(place);
    const rx = lerp(a.rx, b.rx, t);
    const ry = lerp(a.ry, b.ry, t);
    return {
      x: lerp(a.x, b.x, t) + rx * lateral,
      y: lerp(a.y, b.y, t) + ry * lateral,
      z: lerp(a.z, b.z, t),
      heading: Math.atan2(rx, -ry),
      index: a.index,
      half: a.half,
      line: lerp(a.line, b.line, t),
      curve: a.curve,
    };
  }

  // The short cut, and the stretch of lap it stands in for.
  const cut = evenlySpaced(sampleCurve(plan.shortcut.points, false, 12), 1.5, false);
  const cutEntry = project(...plan.shortcut.points[0], -1, {});
  const cutExit = project(...plan.shortcut.points.at(-1), -1, {});
  const shortcut = { name: plan.shortcut.name, points: cut.points, length: cut.total, half: 3.1, from: cutEntry.s, to: cutExit.s };

  const cutX = cut.points.map(([x]) => x);
  const cutY = cut.points.map(([, y]) => y);
  const cutBox = [Math.min(...cutX) - 5, Math.max(...cutX) + 5, Math.min(...cutY) - 5, Math.max(...cutY) + 5];

  /** How far through the short cut a point is (0 to 1) on the seabed, whatever the tide is doing. */
  function onShortcut(x, y) {
    if (x < cutBox[0] || x > cutBox[1] || y < cutBox[2] || y > cutBox[3]) return -1;
    let best = -1;
    let bestDistance = (shortcut.half + 0.8) ** 2;
    for (let i = 0; i < cut.points.length; i += 1) {
      const distance = (cut.points[i][0] - x) ** 2 + (cut.points[i][1] - y) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    }
    return best < 0 ? -1 : best / (cut.points.length - 1);
  }

  /** How far through the short cut a point is (0 to 1), or -1 when the tide keeps it shut. */
  function shortcutProgress(x, y) {
    return course.tide === TIDE.HIGH ? -1 : onShortcut(x, y);
  }

  function shortcutPoint(share) {
    const place = clamp(share, 0, 1) * (cut.points.length - 1);
    const a = cut.points[Math.floor(place)];
    const b = cut.points[Math.min(cut.points.length - 1, Math.floor(place) + 1)];
    const t = place - Math.floor(place);
    return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), z: 0 };
  }

  /** The ground under a point already projected onto the lap. */
  function surfaceAt(x, y, place) {
    const off = Math.abs(place.lateral) - place.half;
    if (place.deck) return 'deck';
    if (off <= 0.9) return 'road';
    const seabed = onShortcut(x, y);
    if (seabed >= 0) {
      if (course.tide === TIDE.HIGH) return 'water';
      return course.tide === TIDE.LOW ? 'trail' : 'sandbar';
    }
    if (!insideRing(coast, x, y)) return 'water';
    return insideRing(meadow, x, y) ? 'grass' : 'sand';
  }

  /** True where the island is off limits: too deep in the interior to be racing. */
  function outOfBounds(x, y, place) {
    return Math.abs(place.lateral) - place.half > BOUNDS && onShortcut(x, y) < 0;
  }

  const zoneAt = (s) => {
    let name = plan.zones[0].name;
    for (const zone of plan.zones) if (s / total >= zone.from) name = zone.name;
    return name;
  };

  /** Twelve staggered grid boxes behind the line, two abreast; place 0 is pole. */
  const grid = [];
  for (let place = 0; place < GRID_ROWS * 2; place += 1) {
    const s = total - 5.5 - Math.floor(place / 2) * 6.4 - (place % 2) * 2.6;
    const spot = pointAt(s, place % 2 === 0 ? -3.1 : 3.1);
    grid.push({ ...spot, s, lateral: place % 2 === 0 ? -3.1 : 3.1 });
  }

  const pads = plan.pads.map(({ at, side }) => ({ ...pointAt(at * total, side), s: at * total, lateral: side, half: 1.7, length: 5.6 }));
  const beyondPad = shortcutPoint(0.6);
  const shortcutPad = { ...shortcutPoint(0.52), half: 1.5, length: 4.6, tide: TIDE.LOW };
  shortcutPad.heading = Math.atan2(beyondPad.y - shortcutPad.y, beyondPad.x - shortcutPad.x);
  pads.push(shortcutPad);
  const crates = plan.crates.flatMap(({ at, sides }, row) => sides.map((side) => ({ row, ...pointAt(at * total, side) })));
  crates.push({ row: plan.crates.length, ...shortcutPoint(0.3), heading: shortcutPad.heading, tide: TIDE.LOW });

  /** Solid scenery karts bounce off: { x, y, radius }. The scenery planner adds to it. */
  const solids = [];

  const course = {
    plan, samples, count, gap, length: total, coast, meadow, shortcut, grid, pads, crates, solids,
    bridge: { from: bridgeFrom, to: bridgeTo },
    /** Current tide for this course: 0 high, 1 mid, 2 low. The race sets it each step. */
    tide: TIDE.HIGH,
    nearestIndex, project, pointAt, onShortcut, shortcutProgress, shortcutPoint, surfaceAt, outOfBounds, zoneAt,
  };
  return course;
}
