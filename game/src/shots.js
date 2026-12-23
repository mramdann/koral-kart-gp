// The screenshot scenes behind ?shot=1..4. Each one runs a real race from the lights with the game's
// own rules and an autopilot in the player's seat, and stops at a chosen moment of that race. A seed
// always races the same way, so each scene is one exact frame of play and nothing in it is posed.
import { STEP } from './config.js';

/** `moment` is the race clock to stop at: negative while the lights burn, zero at GO. */
export const SCENES = {
  /** The whole grid under the coral arch, two lights burning. */
  1: { seed: 5, racer: 0, playerGrid: 4, moment: -1.5 },
  /** Lighthouse Hairpin by the beach: sliding on blue sparks through a crate, three rivals just ahead. */
  2: { seed: 29, racer: 0, playerGrid: 4, moment: 13.13 },
  /** Driftwood Bridge: boosting beside a rival, two starfish left, while a tide wave washes the leaders. */
  3: { seed: 24, racer: 0, playerGrid: 4, moment: 54.38 },
  /** A second and a half over the line in first, with the pack right behind. */
  4: { seed: 38, racer: 0, playerGrid: 4, moment: 96.45 },
};

/** Run scene `name` to its moment. `advance` steps the whole game once. */
export function runScene(name, race, advance, moment = (SCENES[name] ?? SCENES[1]).moment) {
  race.autopilot = true;
  while (race.clock < moment - STEP / 2) advance();
}
