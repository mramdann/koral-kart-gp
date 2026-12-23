// One kart's driving: throttle, steering, the drift and its mini-turbo, boosts, the single spin a hit
// costs, small jumps, and the tide bubble that brings it back from the sea. Same rules for everyone.
import { BOOST, DRAFT, DRIFT, DRIVE, SPIN, SURFACE } from '../config.js';
import { clamp, lerp, wrapAngle } from '../random.js';
import { TIDE } from '../track/course.js';

const RESCUE_TIME = 1.5;

export function createKart(racer, index, isPlayer) {
  return {
    racer, index, isPlayer,
    x: 0, y: 0, z: 0, rise: 0, airborne: false,
    /** `course` is the way it travels, `yaw` the way it points; a drift is the angle between them. */
    course: 0, yaw: 0, speed: 0, steer: 0, pushX: 0, pushY: 0,
    drift: 0, driftCharge: 0, driftAngle: 0, hop: 0, driftHeld: false,
    boostTime: 0, boostScale: 1, spinTime: 0, safeTime: 0, shieldTime: 0, soakTime: 0, rescueTime: 0, strayTime: 0,
    gliderTime: 0, magnetTime: 0, inkTime: 0, rivalTime: 0, rival: null, drafting: false, draftTime: 0,
    item: '', charges: 0, rouletteTime: 0,
    place: { index: 0, s: 0, lateral: 0, half: 7, deck: false, z: 0 }, surface: 'road', onTrail: false,
    lap: 0, distance: 0, rank: index + 1, finished: false, finishTime: 0, lapStart: 0, lapTimes: [],
    lean: 0, dive: 0, squash: 0, wheelTurn: 0, cheer: 0, padIndex: -1,
    pilot: { lane: 0, itemDelay: 2, drifting: false, trail: false, mistake: 0 },
  };
}

export function placeOnGrid(kart, spot, course) {
  kart.x = spot.x;
  kart.y = spot.y;
  kart.course = spot.heading;
  kart.yaw = spot.heading;
  course.project(kart.x, kart.y, spot.index, kart.place);
  kart.distance = spot.s - course.length;
}

/** 0 with no sparks, then 1, 2, 3 for yellow, blue and purple. */
export function driftLevel(kart) {
  let level = 0;
  for (const seconds of DRIFT.levels) if (kart.driftCharge >= seconds) level += 1;
  return level;
}

export function giveBoost(kart, seconds, scale = BOOST.scale) {
  kart.boostTime = Math.max(kart.boostTime, seconds);
  kart.boostScale = scale;
  kart.speed = Math.max(kart.speed, DRIVE.topSpeed * 0.8);
}

/** Hit a kart: a shield soaks it up, otherwise it turns round exactly once. True when it spun. */
export function spinOnce(kart, emit) {
  if (kart.spinTime > 0 || kart.safeTime > 0 || kart.rescueTime > 0) return false;
  if (kart.shieldTime > 0) {
    kart.shieldTime = 0;
    kart.safeTime = 0.8;
    emit('shieldBreak', kart);
    return false;
  }
  kart.spinTime = SPIN.time;
  kart.safeTime = SPIN.time + SPIN.safeAfter;
  kart.boostTime = 0;
  kart.gliderTime = 0;
  endDrift(kart);
  emit('spin', kart);
  return true;
}

function endDrift(kart) {
  kart.drift = 0;
  kart.driftCharge = 0;
}

/** Start, hold or release the drift; letting go of a charged one fires its mini-turbo. */
function updateDrift(kart, input, dt, emit) {
  const pressed = input.drift && !kart.driftHeld;
  kart.driftHeld = input.drift;
  if (kart.drift === 0) {
    if (pressed && !kart.airborne) {
      kart.hop = 1;
      emit('hop', kart);
    }
    const wantsSlide = input.drift && Math.abs(input.steer) > 0.25 && kart.speed > DRIFT.minSpeed && !kart.airborne;
    if (wantsSlide) kart.drift = Math.sign(input.steer);
    return;
  }
  if (input.drift && kart.speed > DRIFT.minSpeed * 0.75) {
    const before = driftLevel(kart);
    const into = input.steer * kart.drift;
    kart.driftCharge += dt * (1 + 0.45 * Math.max(0, into)) * (kart.magnetTime > 0 ? 1.7 : 1);
    if (driftLevel(kart) > before) emit('driftLevel', kart, driftLevel(kart));
    return;
  }
  const level = driftLevel(kart);
  if (level > 0 && !input.drift) {
    giveBoost(kart, DRIFT.boosts[level - 1]);
    emit('miniTurbo', kart, level);
  }
  endDrift(kart);
}

function updateSpeed(kart, input, dt) {
  const ground = SURFACE[kart.surface];
  const boosting = kart.boostTime > 0;
  // A boost carries a kart over sand and grass: that is what makes the short cuts pay. The Manta
  // Glider skims over anything, and a slipstream tucks in for a little extra top speed.
  const grip = kart.gliderTime > 0 ? 1 : boosting ? Math.max(ground.factor, 0.94) : ground.factor;
  let top = DRIVE.topSpeed * kart.racer.speed * grip * (boosting ? kart.boostScale : 1) * (kart.pace ?? 1);
  if (kart.drafting && !boosting && kart.speed > DRIVE.topSpeed * 0.75) top *= DRAFT.bonus;
  if (kart.magnetTime > 0) top *= BOOST.magnet;
  if (kart.inkTime > 0) top *= 0.7;
  if (kart.drift !== 0 && !boosting) top *= 0.965;
  if (kart.soakTime > 0) top *= 0.62;
  if (kart.airborne) return;
  if (kart.spinTime > 0) {
    kart.speed = Math.max(DRIVE.topSpeed * SPIN.keepSpeed, kart.speed - 30 * dt);
    return;
  }
  if (kart.speed > top) {
    kart.speed = Math.max(top, kart.speed - (boosting ? 6 : ground.drag) * dt);
  } else if (input.throttle > 0 || boosting) {
    const push = boosting ? BOOST.acceleration : DRIVE.acceleration * kart.racer.pickup;
    kart.speed = Math.min(top, kart.speed + push * (1.12 - kart.speed / (top + 0.01)) * dt);
  } else if (kart.speed > 0) {
    kart.speed = Math.max(0, kart.speed - DRIVE.coast * dt);
  }
  if (input.brake > 0) kart.speed = Math.max(-DRIVE.reverse, kart.speed - (kart.speed > 0 ? DRIVE.brake : 12) * dt);
  else if (kart.speed < 0) kart.speed = Math.min(0, kart.speed + 14 * dt);
}

/** The turn a kart can make right now, in radians a second, for a steer of -1 to 1. */
export function turnRateFor(kart, steer) {
  if (kart.drift !== 0) return kart.drift * (DRIFT.baseTurn + DRIFT.steerTurn * steer * kart.drift) * kart.racer.grip;
  const bite = clamp(Math.abs(kart.speed) / 8, 0, 1) * Math.sign(kart.speed || 1);
  return steer * DRIVE.turnRate * bite * (1 - 0.2 * clamp(kart.speed / DRIVE.topSpeed, 0, 1.3)) * kart.racer.grip;
}

function updateHeading(kart, input, dt) {
  kart.steer += clamp(input.steer - kart.steer, -9 * dt, 9 * dt);
  const control = kart.spinTime > 0 ? 0 : kart.airborne ? 0.35 : 1;
  kart.course = wrapAngle(kart.course - turnRateFor(kart, kart.steer) * control * dt);
  const slide = kart.drift === 0 ? kart.steer * 0.1 * clamp(kart.speed / 20, 0, 1) : kart.drift * (DRIFT.slide + 0.14 * kart.steer * kart.drift);
  kart.driftAngle += (slide - kart.driftAngle) * Math.min(1, 9 * dt);
  const turned = kart.spinTime > 0 ? 1 - kart.spinTime / SPIN.time : 0;
  kart.yaw = kart.course - kart.driftAngle - Math.PI * 2 * turned * (2 - turned);
}

/** Follow the ground, or fly when it drops away faster than a kart can fall. */
function updateHeight(kart, dt, emit) {
  const ground = kart.place.z;
  if (kart.airborne) {
    kart.rise -= DRIVE.gravity * dt;
    kart.z += kart.rise * dt;
    if (kart.z <= ground) {
      if (kart.rise < -3) emit('land', kart);
      kart.squash = clamp(-kart.rise / 9, 0.1, 1);
      kart.z = ground;
      kart.rise = 0;
      kart.airborne = false;
    }
    return;
  }
  const climb = (ground - kart.z) / dt;
  const ballistic = kart.rise - DRIVE.gravity * dt;
  if (kart.rise > 1.2 && climb < ballistic - 0.2) {
    kart.airborne = true;
    kart.rise = ballistic;
    kart.z += kart.rise * dt;
    return;
  }
  kart.rise = clamp(climb, -14, 14);
  kart.z = ground;
}

function updateBody(kart, input, dt) {
  const pace = clamp(kart.speed / DRIVE.topSpeed, -0.3, 1.4);
  const leanTo = kart.drift === 0 ? kart.steer * 0.1 * pace : kart.drift * 0.17;
  const diveTo = (input.brake > 0 && kart.speed > 3 ? 0.07 : 0) - (kart.boostTime > 0 ? 0.085 : input.throttle > 0 ? 0.025 : 0);
  kart.lean += (leanTo - kart.lean) * Math.min(1, 8 * dt);
  kart.dive += (diveTo - kart.dive) * Math.min(1, 7 * dt);
  kart.squash = Math.max(0, kart.squash - 3.4 * dt);
  kart.hop = Math.max(0, kart.hop - 4.2 * dt);
  kart.wheelTurn += (kart.speed / 0.45) * dt;
  kart.cheer = clamp(kart.cheer + (kart.finished ? 2.4 : -4) * dt, 0, 1);
}

function runClocks(kart, dt) {
  for (const clock of ['boostTime', 'spinTime', 'safeTime', 'shieldTime', 'soakTime', 'gliderTime', 'magnetTime', 'inkTime', 'rivalTime']) {
    if (kart[clock] > 0) kart[clock] = Math.max(0, kart[clock] - dt);
  }
}

/** The tide bubble: lift the kart, carry it to the centre line, set it down rolling. */
function updateRescue(kart, course, dt, emit) {
  kart.rescueTime = Math.max(0, kart.rescueTime - dt);
  const back = course.pointAt(kart.distance, 0);
  const share = 1 - kart.rescueTime / RESCUE_TIME;
  kart.x = lerp(kart.x, back.x, share * 0.2);
  kart.y = lerp(kart.y, back.y, share * 0.2);
  kart.z = back.z + 2.6 * Math.sin(Math.PI * Math.min(1, share * 1.02));
  kart.course = back.heading;
  kart.yaw = back.heading;
  if (kart.rescueTime > 0) return;
  course.project(kart.x, kart.y, back.index, kart.place);
  kart.z = kart.place.z;
  kart.speed = 9;
  kart.rise = 0;
  kart.airborne = false;
  kart.safeTime = 1.5;
  emit('rescued', kart);
}

function callRescue(kart, emit, why) {
  kart.rescueTime = RESCUE_TIME;
  kart.speed = 0;
  kart.boostTime = 0;
  kart.spinTime = 0;
  kart.pushX = 0;
  kart.pushY = 0;
  kart.strayTime = 0;
  endDrift(kart);
  emit(why, kart);
}

/** The bridge rails: slide along them, never through. */
function hitRails(kart, course, emit) {
  const { place } = kart;
  if (!place.deck) return;
  const room = place.half - 0.85;
  const over = Math.abs(place.lateral) - room;
  if (over <= 0) return;
  const side = Math.sign(place.lateral);
  const sample = course.samples[place.index];
  kart.x -= sample.rx * over * side;
  kart.y -= sample.ry * over * side;
  place.lateral = side * room;
  const into = wrapAngle(kart.course - sample.heading);
  if (into * side < 0) {
    kart.course = sample.heading + into * 0.35;
    if (Math.abs(into) > 0.12) {
      kart.speed *= 1 - Math.min(0.3, Math.abs(into) * 0.4);
      emit('bump', kart, Math.abs(into));
    }
  }
}

/** Track the kart round the lap; the short cut counts as the stretch of lap it replaces. */
function updatePlace(kart, course) {
  const before = kart.place.s;
  const cut = course.shortcutProgress(kart.x, kart.y);
  const { shortcut } = course;
  course.project(kart.x, kart.y, kart.place.index, kart.place);
  const offRoad = Math.abs(kart.place.lateral) > kart.place.half;
  kart.onTrail = cut >= 0 && offRoad;
  if (kart.onTrail) {
    kart.place.s = lerp(shortcut.from, shortcut.to, cut);
    kart.place.index = Math.floor(kart.place.s / course.gap) % course.count;
    kart.place.z = 0;
    kart.place.deck = false;
  }
  let moved = kart.place.s - before;
  if (moved > course.length / 2) moved -= course.length;
  if (moved < -course.length / 2) moved += course.length;
  kart.distance += moved;
}

/** Advance one kart by `dt` under `input` ({ throttle, brake, steer, drift }). */
export function driveKart(kart, input, course, dt, emit) {
  runClocks(kart, dt);
  if (kart.rescueTime > 0) {
    updateRescue(kart, course, dt, emit);
    return;
  }
  if (kart.spinTime === 0) updateDrift(kart, input, dt, emit);
  updateSpeed(kart, input, dt);
  updateHeading(kart, input, dt);
  kart.x += (Math.cos(kart.course) * kart.speed + kart.pushX) * dt;
  kart.y += (Math.sin(kart.course) * kart.speed + kart.pushY) * dt;
  const fade = Math.exp(-5 * dt);
  kart.pushX *= fade;
  kart.pushY *= fade;

  updatePlace(kart, course);
  hitRails(kart, course, emit);
  kart.surface = kart.onTrail ? (course.tide === TIDE.MID ? 'sandbar' : 'trail') : course.surfaceAt(kart.x, kart.y, kart.place);
  updateHeight(kart, dt, emit);
  updateBody(kart, input, dt);

  if (kart.airborne) return;
  if (kart.surface === 'water') callRescue(kart, emit, 'splash');
  else if (course.outOfBounds(kart.x, kart.y, kart.place)) {
    kart.strayTime += dt;
    if (kart.strayTime > 0.7) callRescue(kart, emit, 'stray');
  } else kart.strayTime = 0;
}
