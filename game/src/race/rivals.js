// The rivals' heads: follow the racing line in their own lane, slide through the tight corners, brake
// only when they must, take the short cut when a boost makes it pay, and spend items at the right moment.
import { DRIFT, DRIVE } from '../config.js';
import { clamp, wrapAngle } from '../random.js';
import { driftLevel, turnRateFor } from './kart.js';

/** The sharpest bend between here and `reach` metres ahead, signed: positive bends left. */
function bendAhead(course, index, reach) {
  let sharpest = 0;
  const steps = Math.round(reach / course.gap);
  for (let i = 0; i < steps; i += 1) {
    const { curve } = course.samples[(index + i) % course.count];
    if (Math.abs(curve) > Math.abs(sharpest)) sharpest = curve;
  }
  return sharpest;
}

/** Stay out of the kart in front: the sideways shift that finds clear road. */
function overtakeShift(kart, karts, items) {
  let shift = 0;
  for (const other of karts) {
    if (other === kart) continue;
    const gap = items.gapAhead(kart.place.s, other.place.s);
    if (gap < 0.5 || gap > 11 || other.speed > kart.speed + 1.5) continue;
    const beside = kart.place.lateral - other.place.lateral;
    if (Math.abs(beside) < 2.6) shift += (beside >= 0 ? 1 : -1) * (2.8 - Math.abs(beside));
  }
  for (const thing of items.loose) {
    if (thing.kind !== 'oil') continue;
    const dx = thing.x - kart.x;
    const dy = thing.y - kart.y;
    const ahead = dx * Math.cos(kart.course) + dy * Math.sin(kart.course);
    const beside = dx * Math.sin(kart.course) - dy * Math.cos(kart.course);
    if (ahead > 0 && ahead < 18 && Math.abs(beside) < 2.4) shift += beside > 0 ? -2.6 : 2.6;
  }
  return shift;
}

/** The nearest unopened crate worth steering to, as a lateral offset, or null. */
function crateLane(kart, items, course) {
  if (kart.item !== '' || kart.rouletteTime > 0) return null;
  let lane = null;
  let closest = 5;
  for (const crate of items.crates) {
    if (!crate.active) continue;
    const place = crate.place ?? (crate.place = course.project(crate.x, crate.y, -1, {}));
    const gap = items.gapAhead(kart.place.s, place.s);
    if (gap < 3 || gap > 34 || Math.abs(place.lateral) > place.half) continue;
    const reach = Math.abs(place.lateral - kart.place.lateral);
    if (reach < closest) {
      closest = reach;
      lane = place.lateral;
    }
  }
  return lane;
}

function decideItem(kart, race, dt) {
  const { pilot } = kart;
  if (kart.item === '') {
    pilot.itemDelay = 0.7 + race.random() * 2.4;
    return false;
  }
  pilot.itemDelay -= dt;
  if (pilot.itemDelay > 0) return false;
  const ahead = race.karts.some((other) => other !== kart && !other.finished && inRange(race.items.gapAhead(kart.place.s, other.place.s), 4, 32));
  const behind = race.karts.some((other) => other !== kart && inRange(race.items.gapAhead(other.place.s, kart.place.s), 3, 16));
  const straight = Math.abs(bendAhead(race.course, kart.place.index, 26)) < 0.022;
  const ready = { coconut: ahead && straight, wave: ahead, oil: behind, shield: true, starfish: straight || kart.surface === 'trail' }[kart.item];
  if (ready) pilot.itemDelay = 0.9 + race.random();
  // Holding an item for ever helps nobody: after a while, use it anyway.
  if (pilot.itemDelay < -7) return true;
  return ready;
}

const inRange = (value, low, high) => value > low && value < high;

/** Fill `input` with what this rival (or the autopilot in the player's seat) does now. */
export function steerPilot(kart, race, dt, input) {
  const { course, items, karts } = race;
  const { pilot, place } = kart;
  const ahead = 5.5 + Math.abs(kart.speed) * 0.42;

  // The short cut: only with a starfish in hand, and only for the bold.
  const toCut = course.shortcut.from - place.s;
  if (toCut > 4 && toCut < 8) pilot.trail = kart.item === 'starfish' && kart.charges > 1 && kart.racer.boldness > 0.5;
  if (pilot.trail && place.s > course.shortcut.to - 4) pilot.trail = false;

  let target;
  if (pilot.trail) {
    const share = (place.s + (kart.onTrail ? 0 : 3) - course.shortcut.from) / (course.shortcut.to - course.shortcut.from);
    target = course.shortcutPoint(Math.max(0, share) + 0.17);
  } else {
    const look = course.pointAt(place.s + ahead);
    const crate = crateLane(kart, items, course);
    const lane = crate === null ? look.line + pilot.lane : crate;
    const room = look.half - 1.7;
    target = course.pointAt(place.s + ahead, clamp(lane + overtakeShift(kart, karts, items), -room, room));
  }
  const error = wrapAngle(Math.atan2(target.y - kart.y, target.x - kart.x) - kart.course);
  const wanted = clamp(-error * 3.6, -2.2, 2.2);

  const bend = bendAhead(course, place.index, 12 + kart.speed * 0.35);
  const needed = Math.abs(bend) * kart.speed;
  if (!pilot.drifting) pilot.drifting = needed > 0.92 && kart.speed > DRIFT.minSpeed + 2 && Math.abs(wanted) > 0.55 && !pilot.trail && place.half > 6.5;
  else {
    const settled = needed < 0.5 && driftLevel(kart) > 0;
    if (settled || needed < 0.3 || (kart.drift !== 0 && wanted * kart.drift < -0.25)) pilot.drifting = false;
  }

  if (kart.drift !== 0) input.steer = clamp((wanted * kart.drift - DRIFT.baseTurn) / DRIFT.steerTurn, -1, 1) * kart.drift;
  else input.steer = clamp(wanted / Math.max(0.4, Math.abs(turnRateFor(kart, 1))), -1, 1);
  input.drift = pilot.drifting;

  const holds = kart.drift !== 0 || pilot.drifting ? 1.9 : 1.28;
  const tooFast = needed > holds * kart.racer.grip;
  const lost = Math.abs(error) > 1.1;
  input.throttle = tooFast && !lost ? 0 : 1;
  input.brake = needed > holds * 1.18 || (lost && kart.speed > DRIVE.topSpeed * 0.5) ? 1 : 0;
  input.useItem = decideItem(kart, race, dt);
  return input;
}

/** Keep the pack together: rivals ease off in front of the player and push on behind. */
export function rivalPace(kart, player, skill) {
  const gap = player.distance - kart.distance;
  const catchUp = clamp(gap / 260, -0.075, 0.07);
  return skill * (1 + catchUp) * (0.985 + 0.03 * kart.racer.boldness);
}
