// The race itself: twelve karts on the grid (or one in a time trial), the lights, three laps, the
// falling reef tide that changes every lap, running order, rival grudges, slipstream, and the flag.
// step() advances everything by one fixed step and hands back what happened.
import { BOOST, DIFFICULTY, DRAFT, LAPS, STEP } from '../config.js';
import { seededRandom } from '../random.js';
import { TIDE, tideForLap } from '../track/course.js';
import { resolveContacts } from './collisions.js';
import { createFeatTracker } from './feats.js';
import { createItems } from './items.js';
import { createKart, driveKart, giveBoost, placeOnGrid } from './kart.js';
import { rivalPace, steerPilot } from './rivals.js';
import { RACERS } from './roster.js';

/** Seconds from the grid appearing to GO: the fly-in, then three lights a second apart. */
export const INTRO_TIME = 2.6;
export const COUNTDOWN_TIME = 3;
/** Revving inside this window before GO fires a rocket start. */
export const START_WINDOW = [0.18, 0.75];
const GHOST_STEP = 1 / 14;

function loadGhost(planId) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const saved = JSON.parse(window.localStorage.getItem(`koral-kart-gp.ghost.${planId}`) ?? 'null');
    if (saved && Number.isFinite(saved.lap) && Array.isArray(saved.frames) && saved.frames.length > 4) return saved;
  } catch {
    // No storage available: simply race without a ghost.
  }
  return null;
}

function saveGhost(planId, ghost) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(`koral-kart-gp.ghost.${planId}`, JSON.stringify(ghost));
  } catch {
    // Ignore storage failures.
  }
}

export function createRace(course, {
  seed = 1, racer = 0, difficulty = 1, playerGrid = 8, cup = null,
  mode = 'cup', mirrored = false, featBook = null,
} = {}) {
  const random = seededRandom(seed);
  const events = [];
  const trial = mode === 'trial';
  let player = null;

  function markRival(ai, byPlayer) {
    if (!byPlayer || !ai || ai.isPlayer) return;
    if (ai.rivalTime <= 0) emit('rival', ai, player);
    ai.rivalTime = 12;
    ai.rival = player;
  }

  function emit(type, kart, detail, other) {
    events.push({ type, kart, detail, other });
    if (type === 'bump') {
      if (kart.isPlayer && other && !other.isPlayer) markRival(other, true);
      else if (other && other.isPlayer && !kart.isPlayer) markRival(kart, true);
    } else if (type === 'strike' && detail && detail.owner && detail.owner.isPlayer && !kart.isPlayer) {
      markRival(kart, true);
    }
  }

  const items = createItems(course, random, emit);

  const karts = [];
  if (trial) {
    const kart = createKart(RACERS[racer], 0, true);
    placeOnGrid(kart, course.grid[0], course);
    karts.push(kart);
  } else {
    const others = RACERS.map((_, index) => index).filter((index) => index !== racer);
    for (let i = others.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
    const order = [...others];
    const slot = Math.max(0, Math.min(karts.length + 1, playerGrid));
    order.splice(slot, 0, racer);
    order.forEach((who, place) => {
      const kart = createKart(RACERS[who], place, who === racer);
      placeOnGrid(kart, course.grid[place], course);
      kart.pilot.lane = (random() - 0.5) * 3.6;
      karts.push(kart);
    });
  }
  player = karts.find((kart) => kart.isPlayer);
  course.tide = TIDE.HIGH;

  const race = {
    course, random, items, karts, player, events, cup, mode, mirrored, trial,
    phase: 'grid',
    /** Seconds since GO; negative while the lights count down. */
    clock: -(INTRO_TIME + COUNTDOWN_TIME),
    finishers: [], ranking: [...karts], bestLap: Infinity, trialBest: Infinity, ghost: trial ? loadGhost(course.plan.id) : null,
    ghostFrames: [], lapFrames: [], frameClock: 0,
    sinceFinish: 0, autopilot: false, playerGrid: trial ? 0 : playerGrid,
    skill: DIFFICULTY[difficulty].skill, difficulty, throttleHeld: 0, lights,
    step, ghostAt, tide: TIDE.HIGH,
  };
  race.feats = createFeatTracker(featBook);
  race.newFeats = race.feats.fresh;
  if (race.ghost) race.ghostFrames = race.ghost.frames;

  /** The ghost's pose at `t` seconds into the lap, or null when it has no frame there. */
  function ghostAt(t) {
    const frames = race.ghostFrames;
    if (!frames || frames.length < 2 || t < 0) return null;
    if (t > frames[frames.length - 1][0]) return null;
    let low = 0;
    let high = frames.length - 1;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (frames[mid][0] <= t) low = mid;
      else high = mid;
    }
    const a = frames[low];
    const b = frames[high];
    const share = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]);
    const mix = (i) => a[i] + (b[i] - a[i]) * share;
    return { x: mix(1), y: mix(2), z: mix(3), course: mix(4), yaw: mix(5), racer: player.racer };
  }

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
    emit('tide', player, TIDE.HIGH);
  }

  /** Boost pads fire once each time a kart rolls onto one; the shortcut pad needs low tide. */
  function rollOverPads(kart) {
    let over = -1;
    if (!kart.airborne && kart.rescueTime === 0) {
      for (let i = 0; i < course.pads.length; i += 1) {
        const pad = course.pads[i];
        if (pad.tide !== undefined && course.tide !== TIDE.LOW) continue;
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
      if (kart.isPlayer) {
        race.bestLap = Math.min(race.bestLap, time);
        if (trial) {
          race.trialBest = Math.min(race.trialBest, time);
          if (race.lapFrames.length > 4 && (!race.ghost || time < race.ghost.lap)) {
            race.ghost = { lap: time, frames: race.lapFrames.map((frame) => [...frame]) };
            race.ghostFrames = race.ghost.frames;
            saveGhost(course.plan.id, race.ghost);
            emit('ghost', kart, time);
          }
          race.lapFrames = [];
          race.frameClock = 0;
        }
      }
    }
    if (!first) kart.lapStart = race.clock;
    if (kart.lap > LAPS) {
      kart.finished = true;
      kart.finishTime = race.clock;
      // Nothing can hit it now, so the winner is not filmed through a bubble.
      kart.shieldTime = 0;
      race.finishers.push(kart);
      emit('finish', kart, race.finishers.length);
      if (kart.isPlayer) {
        race.phase = 'finished';
        race.feats.finish(race);
      }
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

  /** Tuck in behind a rival for a slipstream burst. */
  function updateDraft() {
    for (const kart of karts) {
      let drafting = false;
      if (kart.speed > 15 && !kart.airborne && kart.rescueTime === 0 && kart.spinTime === 0) {
        for (const other of karts) {
          if (other === kart || other.rescueTime > 0) continue;
          const gap = items.gapAhead(kart.place.s, other.place.s);
          if (gap > 1.5 && gap < DRAFT.reach && Math.abs(other.place.lateral - kart.place.lateral) < DRAFT.beside && other.speed > kart.speed - 1) {
            drafting = true;
            break;
          }
        }
      }
      kart.drafting = drafting;
      kart.draftTime = drafting ? kart.draftTime + STEP : 0;
    }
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
    updateDraft();
    for (const kart of karts) {
      rollOverPads(kart);
      countLaps(kart);
    }
    rankKarts();

    // The tide falls with every lap the player starts.
    const wantedTide = tideForLap(Math.max(1, Math.min(LAPS, player.lap)));
    if (wantedTide !== course.tide) {
      course.tide = wantedTide;
      race.tide = wantedTide;
      emit('tide', player, wantedTide);
    }
    if (player.onTrail && course.tide === TIDE.LOW && !race.playerOnTrail) emit('trail', player, course.tide);
    race.playerOnTrail = player.onTrail;

    // Time trial: record this lap's line at a steady rate for the next ghost.
    if (trial && !player.finished) {
      race.frameClock += STEP;
      if (race.frameClock >= GHOST_STEP) {
        race.frameClock -= GHOST_STEP;
        race.lapFrames.push([Math.max(0, race.clock - player.lapStart), player.x, player.y, player.z, player.course, player.yaw]);
      }
    }
    race.feats.watch(race, events);
    return events;
  }

  return race;
}
