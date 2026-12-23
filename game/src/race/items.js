// Crates and what comes out of them: rolling coconuts, the tide wave that hunts the leaders, oil
// splashes, the coral shield and starfish boosts. The further back you are, the bigger the comeback.
import { BOOST, ITEM_INFO } from '../config.js';
import { clamp, weightedPick, wrapAngle } from '../random.js';
import { giveBoost, spinOnce } from './kart.js';

const CRATE_RESPAWN = 4.5;
const ROULETTE = 0.9;
const COCONUT_SPEED = 45;
const WAVE_SPEED = 43;
const WAVE_LIFE = 3.4;

/** What each running place tends to find in a crate. */
const LUCK_BY_PLACE = [
  { oil: 46, shield: 36, coconut: 18 },
  { coconut: 36, shield: 24, oil: 26, starfish: 14 },
  { coconut: 40, starfish: 26, shield: 20, oil: 14 },
  { coconut: 34, starfish: 38, wave: 16, shield: 12 },
  { starfish: 44, wave: 32, coconut: 24 },
  { wave: 48, starfish: 44, coconut: 8 },
];

export function createItems(course, random, emit) {
  const crates = course.crates.map((spot, index) => ({ ...spot, index, active: true, wait: 0 }));
  /** Things loose on the track: { kind, x, y, z, owner, age, ... }. */
  const loose = [];

  const gapAhead = (from, to) => {
    const gap = (((to - from) % course.length) + course.length) % course.length;
    return gap > course.length / 2 ? gap - course.length : gap;
  };

  function openCrates(karts, dt) {
    for (const crate of crates) {
      if (!crate.active) {
        crate.wait -= dt;
        if (crate.wait <= 0) crate.active = true;
        continue;
      }
      for (const kart of karts) {
        if ((kart.x - crate.x) ** 2 + (kart.y - crate.y) ** 2 > 3.4 || Math.abs(kart.z - crate.z) > 2 || kart.rescueTime > 0) continue;
        crate.active = false;
        crate.wait = CRATE_RESPAWN;
        emit('crate', kart, crate);
        if (kart.item === '' && kart.rouletteTime === 0 && !kart.finished) kart.rouletteTime = ROULETTE;
        break;
      }
    }
  }

  function spinRoulette(kart, dt) {
    if (kart.rouletteTime === 0) return;
    kart.rouletteTime = Math.max(0, kart.rouletteTime - dt);
    if (kart.rouletteTime > 0) return;
    kart.item = weightedPick(random, LUCK_BY_PLACE[clamp(kart.rank, 1, 6) - 1]);
    kart.charges = ITEM_INFO[kart.item].charges;
    emit('gotItem', kart, kart.item);
  }

  /** Use what the kart holds, one charge at a time. */
  function useItem(kart) {
    if (kart.item === '' || kart.spinTime > 0 || kart.rescueTime > 0) return;
    const { item } = kart;
    kart.charges -= 1;
    if (kart.charges <= 0) kart.item = '';
    const nose = { x: kart.x + Math.cos(kart.course) * 2.6, y: kart.y + Math.sin(kart.course) * 2.6 };
    if (item === 'coconut') {
      loose.push({ kind: 'coconut', ...nose, z: kart.z, heading: kart.course, index: kart.place.index, owner: kart, age: 0, life: 4.5, bounce: 0 });
    } else if (item === 'wave') {
      loose.push({ kind: 'wave', x: kart.x, y: kart.y, z: 0, s: kart.place.s, owner: kart, age: 0, life: WAVE_LIFE, washed: new Set() });
      giveBoost(kart, BOOST.surf);
    } else if (item === 'oil') {
      loose.push({ kind: 'oil', x: kart.x - Math.cos(kart.course) * 3, y: kart.y - Math.sin(kart.course) * 3, z: kart.z, owner: kart, age: 0, life: 22 });
    } else if (item === 'shield') kart.shieldTime = 9;
    else if (item === 'starfish') giveBoost(kart, BOOST.starfish);
    emit('useItem', kart, item);
  }

  /** A coconut follows the road, leaning toward the nearest kart in front of it. */
  function rollCoconut(nut, karts, dt) {
    const place = course.project(nut.x, nut.y, nut.index, {});
    nut.index = place.index;
    let aim = course.pointAt(place.s + 9, clamp(place.lateral, -4.5, 4.5));
    let nearest = 34;
    for (const kart of karts) {
      if (kart === nut.owner || kart.rescueTime > 0) continue;
      const gap = gapAhead(place.s, kart.place.s);
      if (gap > 0 && gap < nearest) {
        nearest = gap;
        if (gap < 16) aim = kart;
        else aim = course.pointAt(place.s + 9, clamp(kart.place.lateral, -5, 5));
      }
    }
    const turn = wrapAngle(Math.atan2(aim.y - nut.y, aim.x - nut.x) - nut.heading);
    nut.heading += clamp(turn, -4.6 * dt, 4.6 * dt);
    nut.x += Math.cos(nut.heading) * COCONUT_SPEED * dt;
    nut.y += Math.sin(nut.heading) * COCONUT_SPEED * dt;
    nut.bounce = Math.abs(Math.sin(nut.age * 11)) * 0.55;
    nut.z = place.z;
    if (Math.abs(place.lateral) > place.half + 5) nut.life = 0;
  }

  /** The wave runs up the road and washes every kart it overtakes, each one once. */
  function rollWave(wave, karts, dt) {
    wave.s += WAVE_SPEED * dt;
    const crest = course.pointAt(wave.s, 0);
    Object.assign(wave, { x: crest.x, y: crest.y, z: crest.z, heading: crest.heading, index: crest.index });
    for (const kart of karts) {
      if (kart === wave.owner || wave.washed.has(kart)) continue;
      if (Math.abs(gapAhead(wave.s, kart.place.s)) > 2.2) continue;
      wave.washed.add(kart);
      if (spinOnce(kart, emit)) kart.soakTime = 1.8;
    }
  }

  function strike(thing, karts) {
    const reach = thing.kind === 'oil' ? 2.1 : 1.75;
    for (const kart of karts) {
      if (kart === thing.owner && thing.age < 1) continue;
      if (kart.rescueTime > 0 || Math.abs(kart.z - thing.z) > 1.8) continue;
      if ((kart.x - thing.x) ** 2 + (kart.y - thing.y) ** 2 > reach * reach) continue;
      if (kart.safeTime > 0 && kart.shieldTime === 0) continue;
      spinOnce(kart, emit);
      thing.life = 0;
      emit('strike', kart, thing);
      return;
    }
  }

  function step(karts, dt) {
    openCrates(karts, dt);
    for (const kart of karts) spinRoulette(kart, dt);
    for (let i = loose.length - 1; i >= 0; i -= 1) {
      const thing = loose[i];
      thing.age += dt;
      if (thing.kind === 'coconut') rollCoconut(thing, karts, dt);
      if (thing.kind === 'wave') rollWave(thing, karts, dt);
      else strike(thing, karts);
      if (thing.age >= thing.life) loose.splice(i, 1);
    }
  }

  return { crates, loose, step, useItem, gapAhead };
}
