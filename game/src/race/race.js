// The race itself: six karts on the grid, the lights, three laps, running order and the flag. step()
// advances everything by one fixed step and hands back what happened, for the sound and the sparks.
import { BOOST, DIFFICULTY, LAPS, STEP } from '../config.js';
import { seededRandom } from '../random.js';
import { resolveContacts } from './collisions.js';
import { createItems } from './items.js';
import { createKart, driveKart, giveBoost, placeOnGrid } from './kart.js';
import { rivalPace, steerPilot } from './rivals.js';
import { RACERS } from './roster.js';

/** Seconds from the grid appearing to GO: the fly-in, then three lights a second apart. */
export const INTRO_TIME = 2.6;
export const COUNTDOWN_TIME = 3;
const START_WINDOW = [0.18, 0.75];

export function createRace(course, { seed = 1, racer = 0, difficulty = 1, playerGrid = 4, cup = null } = {}) {
  const random = seededRandom(seed);
  const events = [];
  const emit = (type, kart, detail, other) => events.push({ type, kart, detail, other });
  const items = createItems(course, random, emit);

  const others = RACERS.map((_, index) => index).filter((index) => index !== racer);
  for (let i = others.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const order = [...others];
  order.splice(playerGrid, 0, racer);
  const karts = order.map((who, place) => {
    const kart = createKart(RACERS[who], place, who === racer);
    placeOnGrid(kart, course.grid[place], course);
    kart.pilot.lane = (random() - 0.5) * 3.6;
    return kart;
  });
  const player = karts[playerGrid];

  const race = {
    course, random, items, karts, player, events, cup,
    phase: 'grid',
    /** Seconds since GO; negative while the lights count down. */
    clock: -(INTRO_TIME + COUNTDOWN_TIME),
    finishers: [], ranking: [...karts], bestLap: Infinity, sinceFinish: 0, autopilot: false,
    skill: DIFFICULTY[difficulty].skill, difficulty, throttleHeld: 0,
    step, lights,
  };

  /** How many of the three start lights are lit, or 4 for green. */
  function lights() {
    if (race.clock >= 0) return 4;
    return Math.max(0, Math.min(3, Math.floor(race.clock + COUNTDOWN_TIME) + 1));
  }

  const idle = { throttle: 0, brake: 0, steer: 0, drift: false, useItem: false };
  const orders = karts.map(() => ({ ...idle }));

  /** Revving as the last light burns, not before, launches a kart off the line. */
  function launch(playerInput) {
    for (const kart of karts) {
      const lucky = kart.isPlayer && !race.autopilot
        ? playerInput.throttle > 0 && race.throttleHeld > START_WINDOW[0] && race.throttleHeld < START_WINDOW[1]
        : random() < 0.35;
      if (!lucky) continue;
      giveBoost(kart, BOOST.start, 1.15);
      emit('rocketStart', kart);
    }
    race.phase = 'racing';
    emit('go', player);
  }

  /** Boost pads fire once each time a kart rolls onto one. */
  function rollOverPads(kart) {
    let over = -1;
    if (!kart.airborne && kart.rescueTime === 0) {
      for (let i = 0; i < course.pads.length; i += 1) {
        const pad = course.pads[i];
        const dx = kart.x - pad.x;
        const dy = kart.y - pad.y;
        const along = dx * Math.cos(pad.heading) + dy * Math.sin(pad.heading);
        const beside = dx * Math.sin(pad.heading) - dy * Math.cos(pad.heading);
        if (Math.abs(along) < pad.length / 2 + 0.8 && Math.abs(beside) < pad.half + 0.7) over = i;
      }
    }
    if (over >= 0 && over !== kart.padIndex && kart.spinTime === 0) {
      giveBoost(kart, BOOST.pad);
      emit('pad', kart, over);
    }
    kart.padIndex = over;
  }

  function countLaps(kart) {
    const done = Math.floor(kart.distance / course.length) + 1;
    if (kart.finished || done <= kart.lap) return;
    const first = kart.lap === 0;
    kart.lap = done;
    if (!first) {
      const time = race.clock - kart.lapStart;
      kart.lapTimes.push(time);
      if (kart.isPlayer) race.bestLap = Math.min(race.bestLap, time);
    }
    if (!first) kart.lapStart = race.clock;
    if (kart.lap > LAPS) {
      kart.finished = true;
      kart.finishTime = race.clock;
      // Nothing can hit it now, so the winner is not filmed through a bubble.
      kart.shieldTime = 0;
      race.finishers.push(kart);
      emit('finish', kart, race.finishers.length);
      if (kart.isPlayer) race.phase = 'finished';
    } else if (!first) emit('lap', kart, kart.lap);
  }

  function rankKarts() {
    race.ranking.sort((a, b) => {
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      if (a.finished) return a.finishTime - b.finishTime;
      return b.distance - a.distance;
    });
    race.ranking.forEach((kart, index) => {
      const rank = index + 1;
      if (kart.isPlayer && rank !== kart.rank && race.clock > 2) emit(rank < kart.rank ? 'overtake' : 'overtaken', kart, rank);
      kart.rank = rank;
    });
  }

  /** One fixed step. Returns this step's events; the array is reused, so read it before the next. */
  function step(playerInput) {
    events.length = 0;
    const litBefore = lights();
    race.clock += STEP;
    if (race.clock < 0) {
      race.phase = race.clock < -COUNTDOWN_TIME ? 'grid' : 'countdown';
      race.throttleHeld = playerInput.throttle > 0 ? race.throttleHeld + STEP : 0;
      if (lights() > litBefore) emit('light', player, lights());
      for (const kart of karts) kart.wheelTurn += STEP * 2;
      return events;
    }
    if (race.phase === 'grid' || race.phase === 'countdown') launch(playerInput);
    if (race.phase === 'finished') race.sinceFinish += STEP;

    for (let i = 0; i < karts.length; i += 1) {
      const kart = karts[i];
      const own = kart.isPlayer && !race.autopilot && !kart.finished;
      const input = own ? playerInput : steerPilot(kart, race, STEP, orders[i]);
      if (!kart.isPlayer) kart.pace = rivalPace(kart, player, race.skill);
      if (kart.finished) kart.pace = 0.72;
      if (input.useItem && !kart.finished) items.useItem(kart);
      driveKart(kart, input, course, STEP, emit);
    }
    resolveContacts(karts, course.solids, emit);
    items.step(karts, STEP);
    for (const kart of karts) {
      rollOverPads(kart);
      countLaps(kart);
    }
    rankKarts();
    return events;
  }

  return race;
}
