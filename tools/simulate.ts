// Races without a browser: runs the game's own rules at full speed in Node and reports lap times,
// finishing gaps and what happened, so tuning changes can be checked in seconds.
//   node tools/simulate.ts [races] [--island 0|1|2] [--map] [--trace]
// Without --island every island is raced.
import { ISLANDS } from '../game/src/track/islands.js';
import { createCourse } from '../game/src/track/course.js';
import { planScenery } from '../game/src/track/scenery.js';
import { createRace } from '../game/src/race/race.js';
import { LAPS } from '../game/src/config.js';

const races = Number(process.argv[2]) || 6;
const picked = process.argv.indexOf('--island');
let failed = 0;
for (const plan of picked < 0 ? ISLANDS : [ISLANDS[Number(process.argv[picked + 1])]!]) {
console.log(`== ${plan.name}`);
const course = createCourse(plan);
planScenery(course);

if (process.argv.includes('--map')) {
  console.log(`lap ${course.length.toFixed(0)} m, ${course.count} samples, bridge ${(course.bridge.from / course.count).toFixed(3)}..${(course.bridge.to / course.count).toFixed(3)}, cut ${(course.shortcut.from / course.length).toFixed(3)}..${(course.shortcut.to / course.length).toFixed(3)} (${course.shortcut.length.toFixed(0)} m of trail for ${(course.shortcut.to - course.shortcut.from).toFixed(0)} m of road)`);
  for (let i = 0; i < course.count; i += 12) {
    const p = course.samples[i];
    console.log(`${(i / course.count).toFixed(3)}  (${p.x.toFixed(0)}, ${p.y.toFixed(0)})  radius ${(1 / (Math.abs(p.curve) + 1e-6)).toFixed(0).padStart(6)} ${p.curve > 0 ? 'left ' : 'right'}  line ${p.line.toFixed(1)}  z ${p.z.toFixed(1)}`);
  }
}

const idle = { throttle: 0, brake: 0, steer: 0, drift: false, useItem: false };
for (let seed = 1; seed <= races; seed += 1) {
  const race = createRace(course, { seed, racer: seed % 6, difficulty: 1 });
  race.autopilot = true;
  const counts: Record<string, number> = {};
  let ticks = 0;
  const started = performance.now();
  while (race.finishers.length < 6 && ticks < 60 * 240) {
    for (const event of race.step(idle)) {
      counts[event.type] = (counts[event.type] ?? 0) + 1;
      if (process.argv.includes('--trace') && ['stray', 'splash'].includes(event.type)) {
        const { kart } = event;
        console.log(`   ${event.type}: ${kart.racer.name} at ${(kart.place.s / course.length).toFixed(3)} lateral ${kart.place.lateral.toFixed(1)} trail ${kart.pilot.trail} clock ${race.clock.toFixed(1)}`);
      }
    }
    ticks += 1;
    for (const kart of race.karts) if (!Number.isFinite(kart.x + kart.y + kart.z + kart.speed + kart.distance)) throw new Error(`kart ${kart.racer.name} left the numbers behind at tick ${ticks}`);
  }
  const done = race.finishers.length === 6;
  if (!done) failed += 1;
  const times = race.ranking.map((kart) => `${kart.racer.name}${kart.isPlayer ? '*' : ''} ${kart.finished ? kart.finishTime.toFixed(1) : `lap ${kart.lap}/${LAPS}`}`);
  console.log(`seed ${seed}: ${times.join(', ')} | best lap ${race.bestLap.toFixed(1)} | ${((performance.now() - started) / ticks * 1000).toFixed(0)} us/tick`);
  console.log(`   ${Object.entries(counts).map(([type, count]) => `${type} ${count}`).join(', ')}`);
}
}
console.log(failed === 0 ? `ok: ${races} races an island finished` : `FAILED: ${failed} races never finished`);
process.exitCode = failed === 0 ? 0 : 1;
