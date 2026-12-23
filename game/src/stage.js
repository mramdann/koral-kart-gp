// Everything one island needs to be raced and seen, built the first time it is visited and then kept:
// the course, its scenery, the particles over it, the painter and the dashboard with its map.
import { PALETTES } from './art/palettes.js';
import { createEffects } from './render/effects.js';
import { createHud } from './render/hud.js';
import { createScene } from './render/scene.js';
import { createCourse } from './track/course.js';
import { ISLANDS } from './track/islands.js';
import { planScenery } from './track/scenery.js';

const built = new Map();

export function openStage(island) {
  if (!built.has(island)) {
    const course = createCourse(ISLANDS[island]);
    const palette = PALETTES[ISLANDS[island].id];
    const scenery = planScenery(course);
    const effects = createEffects(course);
    built.set(island, { island, course, effects, scene: createScene(course, scenery, effects, palette), hud: createHud(course, palette) });
  }
  return built.get(island);
}
