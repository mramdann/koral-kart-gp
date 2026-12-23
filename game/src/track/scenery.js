// Dresses the island: palms, reef rocks, parasols, the crowd, huts, boats and signs, each with a place,
// a size and (when a kart could hit it) a solid footprint. Planned once from a fixed seed.
import { seededRandom } from '../random.js';
import { insideRing } from './course.js';

const BOATS = [
  [196, -70, 0], [214, 20, 1], [190, 96, 2], [120, 150, 0], [30, 140, 1], [-62, 128, 2], [-60, 104, 0], [-150, 130, 1],
  [-206, 40, 2], [-200, -50, 0], [-140, -146, 1], [-40, -156, 2], [70, -160, 0], [150, -140, 1], [-66, 50, 1],
];

const BOARD_WORDS = ['KORAL COLA', 'TIDE TYRES', 'REEF RADIO', 'PALMA FUEL', 'KORAL KART GP', 'SUNNY SAILS'];

export function planScenery(course) {
  const { plan } = course;
  const random = seededRandom(20261222);
  const props = [];
  const boards = [];
  course.solids.length = 0;

  const roadGap = (x, y) => {
    const place = course.project(x, y, -1, {});
    const sample = course.samples[place.index];
    return Math.hypot(x - sample.x, y - sample.y) - sample.half;
  };
  const clear = (x, y, gap, spacing) => roadGap(x, y) > gap && course.shortcutProgress(x, y) < 0
    && props.every((prop) => (prop.x - x) ** 2 + (prop.y - y) ** 2 > spacing * spacing);
  /** Dry land clear of every other piece of road and of the short cut. */
  const open = ({ x, y }) => roadGap(x, y) > 1.6 && course.shortcutProgress(x, y) < 0 && insideRing(course.coast, x, y);
  const add = (prop) => {
    props.push({ variant: 0, flip: random() < 0.5, phase: random() * 6.28, ...prop });
    if (prop.solid) course.solids.push({ x: prop.x, y: prop.y, radius: prop.solid });
  };

  for (const landmark of plan.landmarks) add(landmark);
  for (const [x, y, variant] of BOATS) add({ kind: 'boat', x, y, variant, size: 9 + random() * 4 });

  /** Walk one side of a stretch of road and plant something every few metres. */
  function lineRoad(from, to, step, gap, plant) {
    for (let s = from * course.length; s < to * course.length; s += step) {
      const sample = course.pointAt(s);
      const lateral = Math.sign(gap) * (sample.half + Math.abs(gap));
      plant(course.pointAt(s, lateral), s);
    }
  }

  // The promenade: parasols and fans on the beach side, facing the grandstand.
  lineRoad(0.925, 1.1, 3.1, 4.2, (spot) => add({ kind: 'fans', ...bare(spot), size: 2.3, variant: Math.floor(random() * 4) }));
  lineRoad(0.93, 1.1, 10.5, 8.6, (spot) => add({ kind: 'parasol', ...bare(spot), size: 3.4, variant: Math.floor(random() * 4) }));
  // Fans where the action is, and beach life along the open coast.
  for (const [from, to, step, gap] of plan.crowds) {
    lineRoad(from, to, step, gap, (spot) => open(spot) && add({ kind: 'fans', ...bare(spot), size: 2.3, variant: Math.floor(random() * 4) }));
  }
  for (const [from, to] of plan.beaches) {
    lineRoad(from, to, 13, 8.8, (spot) => open(spot) && add({ kind: 'parasol', ...bare(spot), size: 3.4, variant: Math.floor(random() * 4) }));
    lineRoad(from + 0.008, to, 23, 6.4, (spot) => open(spot) && add({ kind: 'surfboards', ...bare(spot), size: 2.8, variant: Math.floor(random() * 2) }));
  }
  // Torches or lanterns, both sides of the road all the way round, off the bridge.
  if (plan.lamps) {
    let turn = 0;
    for (const gap of [3.3, -3.3]) {
      lineRoad(0.004, 0.996, plan.lamps.step, gap, (spot, s) => {
        if (overBridge(course, s) || !open(spot)) return;
        turn += 1;
        add({ kind: 'lamp', ...bare(spot), size: 4.4, variant: plan.lamps.variants[turn % plan.lamps.variants.length], solid: 0.3 });
      });
    }
  }
  const mouth = course.pointAt(course.shortcut.from - 13);
  const [cutX, cutY] = course.shortcut.points[4];
  const side = Math.sign((cutX - mouth.x) * Math.sin(mouth.heading) - (cutY - mouth.y) * Math.cos(mouth.heading));
  add({ kind: 'sign', ...bare(course.pointAt(course.shortcut.from - 13, side * (mouth.half + 3.4))), size: 4.8, flip: false, variant: side > 0 ? 1 : 0, solid: 0.5 });
  // Palms: an avenue on the grass side, looser clumps on the sand.
  lineRoad(0.075, 0.93, 12.5, -5.2, (spot, s) => {
    if (overBridge(course, s) || roadGap(spot.x, spot.y) < 4) return;
    add({ kind: 'palm', ...bare(spot), size: 9 + random() * 3.4, variant: Math.floor(random() * 3), solid: 0.45 });
  });
  lineRoad(0.1, 0.93, 21, 11.5, (spot, s) => {
    if (overBridge(course, s) || roadGap(spot.x, spot.y) < 7 || !insideRing(course.coast, spot.x, spot.y)) return;
    add({ kind: 'palm', ...bare(spot), size: 9.5 + random() * 3.5, variant: Math.floor(random() * 3), solid: 0.45 });
  });

  // Fill the interior: jungle palms, bushes and flowers; shells and tufts by the road.
  scatter(150, 5.5, 5.2, (x, y, grassy) => grassy && { kind: 'palm', size: 8.5 + random() * 5, variant: Math.floor(random() * 3), solid: 0.45 });
  scatter(230, 2.6, 3, (x, y, grassy) => grassy && { kind: 'bush', size: 1.7 + random() * 1.5, variant: Math.floor(random() * 3) });
  scatter(420, 1.5, 1.6, (x, y, grassy) => (grassy ? { kind: 'tuft', size: 0.8 + random() * 0.6, variant: Math.floor(random() * 2) } : { kind: 'shell', size: 0.55 + random() * 0.4, variant: Math.floor(random() * 3) }));
  scatter(46, 6, 9, (x, y, grassy) => !grassy && { kind: 'coral', size: 2 + random() * 1.6, variant: Math.floor(random() * 3), solid: 1 });

  function scatter(tries, gap, spacing, choose) {
    for (let i = 0; i < tries; i += 1) {
      const x = random.range(-165, 165);
      const y = random.range(-116, 104);
      if (!insideRing(course.coast, x, y) || !clear(x, y, gap, spacing)) continue;
      const prop = choose(x, y, insideRing(course.meadow, x, y));
      if (prop) add({ ...prop, x, y });
    }
  }

  /** Long advertising boards and corner chevrons, stood along the road's edge. */
  function addBoards(from, to, gap, kind, height = 1.05, step = 8, length = 7.4) {
    let word = 0;
    for (let s = from * course.length; s < to * course.length; s += step) {
      const a = course.pointAt(s);
      const b = course.pointAt(s + length);
      const side = Math.sign(gap);
      const start = course.pointAt(s, side * (a.half + Math.abs(gap)));
      const end = course.pointAt(s + length, side * (b.half + Math.abs(gap)));
      boards.push({ kind, side, ax: start.x, ay: start.y, bx: end.x, by: end.y, x: (start.x + end.x) / 2, y: (start.y + end.y) / 2, height, word: word % BOARD_WORDS.length });
      word += 1;
    }
  }
  addBoards(0.945, 1.06, -7, 'stand', 6, 8.8, 8.7);
  addBoards(0.945, 1.075, -2.6, 'advert');
  addBoards(1.0, 1.075, 2.4, 'advert');
  for (const [from, to, gap] of plan.chevrons) addBoards(from, to, gap, 'chevron');
  for (const [from, to, gap] of plan.adverts) addBoards(from, to, gap, 'advert');

  return { props, boards, boardWords: BOARD_WORDS };
}

const bare = ({ x, y }) => ({ x, y });

function overBridge(course, s) {
  const index = Math.floor(s / course.gap) % course.count;
  return index > course.bridge.from - 4 && index < course.bridge.to + 4;
}
