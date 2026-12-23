// Crates and what comes out of them: ten named items whose odds tilt to the back of the pack. Turbo
// Coconut, Volcano Shell, Tide Wave, Manta Glider, Barnacle Mine, Drift Magnet, Storm Squid, Pearl
// Star, Reef Warp and Coral Shield all have real physics and visuals. The low-tide shortcut crate and
// pad only wake up when the reef tide has dropped.
import { BOOST, ITEM_INFO } from '../config.js';
import { clamp, weightedPick, wrapAngle } from '../random.js';
import { TIDE } from '../track/course.js';
import { giveBoost, spinOnce } from './kart.js';

const CRATE_RESPAWN = 4.5;
const ROULETTE = 0.9;
const COCONUT_SPEED = 45;
const SHELL_SPEED = 52;
const WAVE_SPEED = 43;
const WAVE_LIFE = 3.4;

/** What each running place tends to find in a crate: leaders get defence, the back gets comeback. */
const LUCK_BY_PLACE = [
  { oil: 32, shield: 32, magnet: 18, glider: 18 },
  { oil: 28, shield: 26, magnet: 18, coconut: 12, glider: 16 },
  { oil: 24, shield: 22, magnet: 16, coconut: 16, shell: 8, glider: 14 },
  { oil: 18, shield: 18, magnet: 14, coconut: 18, shell: 12, glider: 12, squid: 8 },
  { oil: 14, shield: 14, magnet: 14, coconut: 18, shell: 14, glider: 10, starfish: 8, squid: 8 },
  { oil: 10, shield: 12, magnet: 12, coconut: 18, shell: 14, wave: 10, starfish: 12, glider: 6, squid: 6 },
  { oil: 8, shield: 10, magnet: 10, coconut: 16, shell: 14, wave: 14, starfish: 14, warp: 6, squid: 8 },
  { oil: 6, shield: 8, magnet: 8, coconut: 14, shell: 12, wave: 16, starfish: 16, warp: 12, squid: 8 },
  { oil: 4, shield: 6, magnet: 6, coconut: 12, shell: 12, wave: 18, starfish: 18, warp: 16, squid: 8 },
  { oil: 4, shield: 4, magnet: 6, coconut: 10, shell: 12, wave: 18, starfish: 18, warp: 20, squid: 8 },
  { coconut: 8, shell: 10, wave: 20, starfish: 20, warp: 26, squid: 10, magnet: 6 },
  { coconut: 6, shell: 10, wave: 20, starfish: 20, warp: 32, squid: 12 },
];

export function createItems(course, random, emit) {
  const crates = course.crates.map((spot, index) => ({ ...spot, index, active: true, wait: 0 }));
  /** Things loose on the track: { kind, x, y, z, owner, age, ... }. */
  const loose = [];

  const gapAhead = (from, to) => {
    const gap = (((to - from) % course.length) + course.length) % course.length;
    return gap > course.length / 2 ? gap - course.length : gap;
  };

  /** Shortcut-only crates stay asleep while the tide is high or mid. */
  const awake = (crate) => crate.tide === undefined || course.tide === TIDE.LOW;

  function openCrates(karts, dt) {
    for (const crate of crates) {
      if (!crate.active) {
        crate.wait -= dt;
        if (crate.wait <= 0) crate.active = true;
        continue;
      }
      if (!awake(crate)) continue;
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
    kart.item = weightedPick(random, LUCK_BY_PLACE[clamp(kart.rank, 1, 12) - 1]);
    kart.charges = ITEM_INFO[kart.item].charges;
    emit('gotItem', kart, kart.item);
  }

  /** Use what the kart holds, one charge at a time. */
  function useItem(kart) {
    if (kart.item === '' || kart.spinTime > 0 || kart.rescueTime > 0) return;
    const { item } = kart;
    kart.charges -= 1;
    if (kart.charges <= 0) kart.item = '';
    const cos = Math.cos(kart.course);
    const sin = Math.sin(kart.course);
    const nose = { x: kart.x + cos * 2.6, y: kart.y + sin * 2.6 };
    if (item === 'coconut') {
      loose.push({ kind: 'coconut', ...nose, z: kart.z, heading: kart.course, index: kart.place.index, owner: kart, age: 0, life: 4.5, bounce: 0, speed: COCONUT_SPEED });
    } else if (item === 'shell') {
      loose.push({ kind: 'shell', ...nose, z: kart.z, heading: kart.course, index: kart.place.index, owner: kart, age: 0, life: 5, bounce: 0, speed: SHELL_SPEED });
    } else if (item === 'wave') {
      loose.push({ kind: 'wave', x: kart.x, y: kart.y, z: 0, s: kart.place.s, owner: kart, age: 0, life: WAVE_LIFE, washed: new Set(), playerWashed: 0 });
      giveBoost(kart, BOOST.surf);
    } else if (item === 'oil') {
      loose.push({ kind: 'oil', x: kart.x - cos * 3, y: kart.y - sin * 3, z: kart.z, owner: kart, age: 0, life: 22, armed: 0.45 });
    } else if (item === 'shield') {
      kart.shieldTime = 9;
    } else if (item === 'glider') {
      kart.gliderTime = 6.5;
      giveBoost(kart, 1.5, BOOST.glider);
    } else if (item === 'magnet') {
      kart.magnetTime = 8.5;
      giveBoost(kart, 1.0, BOOST.magnet);
    } else if (item === 'squid') {
      for (const other of allKarts) {
        if (other === kart || other.finished || other.rescueTime > 0) continue;
        if (other.rank < kart.rank) {
          other.inkTime = 5;
          emit('inked', other, kart);
        }
      }
    } else if (item === 'starfish') {
      giveBoost(kart, 1.5, BOOST.pearl);
    } else if (item === 'warp') {
      const ahead = 44;
      const at = course.pointAt(kart.place.s + ahead);
      const lateral = clamp(kart.place.lateral * 0.4, -Math.max(0, at.half - 2.4), Math.max(0, at.half - 2.4));
      const spot = course.pointAt(kart.place.s + ahead, lateral);
      const beforeS = kart.place.s;
      kart.x = spot.x;
      kart.y = spot.y;
      kart.z = 0;
      kart.course = spot.heading;
      kart.yaw = spot.heading;
      kart.drift = 0;
      kart.driftCharge = 0;
      kart.driftAngle = 0;
      kart.pushX = 0;
      kart.pushY = 0;
      course.project(kart.x, kart.y, spot.index, kart.place);
      let moved = kart.place.s - beforeS;
      if (moved > course.length / 2) moved -= course.length;
      if (moved < -course.length / 2) moved += course.length;
      kart.distance += moved;
      kart.speed = Math.max(kart.speed, 24);
      giveBoost(kart, 1.0, BOOST.ring);
      emit('warp', kart);
    }
    emit('useItem', kart, item);
  }

  /** A coconut or volcano shell follows the road, leaning toward the nearest kart in front of it. */
  function rollProjectile(nut, karts, dt) {
    const place = course.project(nut.x, nut.y, nut.index, {});
    nut.index = place.index;
    let aim = course.pointAt(place.s + 9, clamp(place.lateral, -4.5, 4.5));
    let nearest = 36;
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
    nut.heading += clamp(turn, -4.8 * dt, 4.8 * dt);
    nut.x += Math.cos(nut.heading) * nut.speed * dt;
    nut.y += Math.sin(nut.heading) * nut.speed * dt;
    nut.bounce = Math.abs(Math.sin(nut.age * 11)) * (nut.kind === 'shell' ? 0.75 : 0.55);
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
      emit('waveHit', kart, wave);
    }
  }

  function strike(thing, karts) {
    const reach = thing.kind === 'oil' ? 2.1 : thing.kind === 'shell' ? 2.4 : 1.75;
    for (const kart of karts) {
      if (kart === thing.owner && thing.age < (thing.kind === 'oil' ? thing.armed : 0.35)) continue;
      if (kart.rescueTime > 0 || Math.abs(kart.z - thing.z) > 1.8) continue;
      if ((kart.x - thing.x) ** 2 + (kart.y - thing.y) ** 2 > reach * reach) continue;
      if (kart.safeTime > 0 && kart.shieldTime === 0) continue;
      spinOnce(kart, emit);
      thing.life = 0;
      emit('strike', kart, thing);
      if (thing.kind === 'shell') {
        for (const other of karts) {
          if (other === kart || other === thing.owner || other.rescueTime > 0) continue;
          if ((other.x - thing.x) ** 2 + (other.y - thing.y) ** 2 > 4.6 * 4.6) continue;
          if (other.safeTime > 0 && other.shieldTime === 0) continue;
          spinOnce(other, emit);
          emit('strike', other, thing);
        }
        emit('explode', thing, thing.kind);
      }
      return;
    }
  }

  let allKarts = [];
  function step(karts, dt) {
    allKarts = karts;
    openCrates(karts, dt);
    for (const kart of karts) spinRoulette(kart, dt);
    for (let i = loose.length - 1; i >= 0; i -= 1) {
      const thing = loose[i];
      thing.age += dt;
      if (thing.kind === 'coconut' || thing.kind === 'shell') {
        rollProjectile(thing, karts, dt);
        strike(thing, karts);
      } else if (thing.kind === 'wave') rollWave(thing, karts, dt);
      else strike(thing, karts);
      if (thing.age >= thing.life) loose.splice(i, 1);
    }
  }

  return { crates, loose, step, useItem, gapAhead, awake };
}
