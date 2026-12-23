// The screenshot scenes behind ?shot=1..4. Each one runs a real race from the lights with the game's
// own rules and an autopilot in the player's seat, and stops at a chosen moment of that race. A seed
// always races the same way, so each scene is one exact frame of play and nothing in it is posed.
import { STEP } from './config.js';
import { createCup } from './race/cup.js';
import { createRace } from './race/race.js';
import { createCourse } from './track/course.js';
import { ISLANDS } from './track/islands.js';
import { planScenery } from './track/scenery.js';

/** `round` is the island; `moment` the race clock to stop at: negative while the lights burn, zero at GO. */
export const SCENES = {
  /** Crater Chicane on Pulau Bara: sliding on blue sparks toward the crates, the short cut and the volcano. */
  1: { round: 1, seed: 66, racer: 0, playerGrid: 4, moment: 45.83, cupSeeds: [13] },
  /** The whole grid under the coral arch on Pulau Karang, two lights burning. */
  2: { round: 0, seed: 5, racer: 0, playerGrid: 4, moment: -1.5 },
  /** Moonlight Bridge on Pulau Lampion: four karts on boost, two starfish left, crates across the planks. */
  3: { round: 2, seed: 61, racer: 0, playerGrid: 4, moment: 67.02, cupSeeds: [13, 66] },
  /** The last race of the cup, won by seven hundredths, and the cup with it. */
  4: { round: 2, seed: 3, racer: 0, playerGrid: 4, moment: 123.2, cupSeeds: [13, 66] },
};

const IDLE = { throttle: 0, brake: 0, steer: 0, drift: false, useItem: false };

/** Race the cup's earlier rounds for real, unseen, so the points on the board were won on the road. */
export function reachRound({ round, seed, racer, playerGrid, cupSeeds = [] }, params) {
  const cup = createCup();
  while (cup.round < round) {
    const course = createCourse(ISLANDS[cup.round]);
    planScenery(course);
    const race = createRace(course, { seed: cupSeeds[cup.round], racer, playerGrid, cup });
    race.autopilot = true;
    while (!race.player.finished) race.step(IDLE);
    cup.score(race.ranking);
    cup.nextRound();
  }
  return { cup, options: { seed: Number(params.get('seed') ?? seed), racer, playerGrid } };
}

/** Run scene `name` to its moment. `advance` steps the whole game once. */
export function runScene(name, race, advance, moment = (SCENES[name] ?? SCENES[1]).moment) {
  race.autopilot = true;
  while (race.clock < moment - STEP / 2) advance();
}
