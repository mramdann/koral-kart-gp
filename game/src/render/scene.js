// Composes one frame of the 3D view: sky, island, shadows, then everything upright sorted from far to
// near, and finally the lens: warm light, vignette and speed lines.
import { clamp } from '../random.js';
import { createTextures, makeCanvas } from '../art/textures.js';
import { createSprites } from '../art/sprites.js';
import { createSky } from './sky.js';
import { createGround } from './ground.js';
import { createBridgePainter } from './bridge-painter.js';
import { createSceneryPainter } from './scenery-painter.js';
import { createLighting } from './lighting.js';
import { createKartPainter } from './kart-painter.js';

const HAZE_DEPTHS = [170, 95];

export function createScene(course, scenery, effects, palette) {
  const textures = createTextures();
  const sprites = createSprites(palette.wash, course.plan.shortcut.name);
  const sky = createSky(sprites, palette);
  const ground = createGround(course, textures, palette);
  const bridge = createBridgePainter(course, textures, palette);
  const dresser = createSceneryPainter(course, scenery, sprites, palette);
  const lighting = createLighting(scenery, palette);
  const karts = createKartPainter();
  const upright = [];
  /** Flat things on the bridge deck this frame: where each sorts, and how far back it reaches. */
  const decals = [];
  let vignette = null;

  /** Queue something upright: `paint` is called when its turn comes, farthest first. */
  const stand = (depth, paint) => upright.push({ depth, paint });

  function depthOf(camera, x, y, z = 0) {
    const forward = (x - camera.x) * camera.cosYaw + (y - camera.y) * camera.sinYaw;
    return forward * camera.cosPitch - (z - camera.z) * camera.sinPitch;
  }

  function inView(camera, x, y, depth, margin) {
    const right = (x - camera.x) * camera.sinYaw - (y - camera.y) * camera.cosYaw;
    return Math.abs(right) < depth * camera.spread + margin;
  }

  function queueScenery(context, camera, time) {
    for (const prop of scenery.props) {
      const depth = depthOf(camera, prop.x, prop.y);
      if (depth < 1.4 || depth > dresser.reach[prop.kind] || !inView(camera, prop.x, prop.y, depth, prop.size)) continue;
      stand(depth, () => dresser.drawProp(context, camera, prop, time));
    }
    for (const board of scenery.boards) {
      const depth = depthOf(camera, board.x, board.y);
      if (depth < -6 || depth > 210 || !inView(camera, board.x, board.y, Math.max(4, depth), 9)) continue;
      stand(depth, () => dresser.drawBoard(context, camera, board));
    }
  }

  function queueBridge(context, camera, time) {
    for (const piece of bridge.pieces) {
      const a = depthOf(camera, piece.a.x, piece.a.y, piece.a.z);
      const b = depthOf(camera, piece.b.x, piece.b.y, piece.b.z);
      const far = Math.max(a, b);
      if (far < -8 || !inView(camera, piece.x, piece.y, Math.max(3, far), 10)) continue;
      stand(far + 0.2, () => bridge.drawDeck(context, camera, piece, far, time));
      for (const side of [-1, 1]) {
        const reach = side * piece.a.half;
        const depth = depthOf(camera, piece.x + piece.a.rx * reach, piece.y + piece.a.ry * reach, piece.z);
        if (depth > 0.8) stand(depth - 0.4, () => bridge.drawRail(context, camera, piece, side, time));
      }
    }
    for (const pad of course.pads) if (pad.z > 0) layOnDeck(depthOf(camera, pad.x, pad.y, pad.z), pad.length / 2, () => ground.drawPad(context, camera, pad, time));
  }

  /** Queue a flat thing on the bridge after the planks it covers, and remember the depths it spans. */
  function layOnDeck(depth, reach, paint) {
    const order = depth - 2.6;
    decals.push({ order, far: depth + reach + 1 });
    stand(order, paint);
  }

  /** Queue something standing on the bridge: after any decal under it, still in order with its peers. */
  function standOnDeck(depth, paint) {
    let order = depth;
    for (const decal of decals) if (order > decal.order && order < decal.far) order = decal.order - 0.05 + (order - decal.order) * 0.002;
    stand(order, paint);
  }

  function queueRace(context, camera, race, time) {
    for (const thing of race.items.loose) {
      const depth = depthOf(camera, thing.x, thing.y, thing.z);
      if (thing.kind !== 'oil') continue;
      if (thing.z > 0) layOnDeck(depth, 2.2, () => effects.drawOil(context, camera, thing, time));
      else stand(depth + 2.4, () => effects.drawOil(context, camera, thing, time));
    }
    for (const thing of race.items.loose) {
      const depth = depthOf(camera, thing.x, thing.y, thing.z);
      if (thing.kind === 'coconut') standOnDeck(depth - 1.2, () => karts.drawCoconut(context, camera, thing, time));
      else if (thing.kind === 'shell') standOnDeck(depth - 1.2, () => karts.drawShell(context, camera, thing, time));
      else if (thing.kind === 'wave' && thing.heading !== undefined) standOnDeck(depth - 1.4, () => effects.drawWave(context, camera, thing, time));
    }
    for (const crate of race.items.crates) {
      if (!crate.active) continue;
      if (crate.tide !== undefined && course.tide !== 2) continue;
      standOnDeck(depthOf(camera, crate.x, crate.y, crate.z) - (crate.z > 0 ? 1.6 : 0), () => karts.drawCrate(context, camera, crate, time));
    }
    for (const kart of race.karts) standOnDeck(depthOf(camera, kart.x, kart.y, kart.z) - (kart.place.deck ? 2.4 : 0.2), () => karts.drawKart(context, camera, kart, time));
    for (const particle of effects.particles) standOnDeck(depthOf(camera, particle.x, particle.y, particle.z) - (particle.z > 1 ? 2.5 : 0.9), () => effects.drawParticle(context, camera, particle));
  }

  /** Sea air between the far shore and the near one. */
  function drawHaze(context, camera) {
    const reach = camera.height * 0.075;
    const haze = context.createLinearGradient(0, camera.horizon - reach * 1.7, 0, camera.horizon + reach);
    haze.addColorStop(0, `rgba(${palette.haze},0)`);
    haze.addColorStop(0.6, `rgba(${palette.haze},0.26)`);
    haze.addColorStop(1, `rgba(${palette.haze},0)`);
    context.fillStyle = haze;
    context.fillRect(0, camera.horizon - reach * 1.7, camera.width, reach * 2.7);
  }

  function drawLens(context, camera) {
    if (vignette === null || vignette.width !== Math.ceil(camera.width / 4) || vignette.height !== Math.ceil(camera.height / 4)) {
      vignette = makeCanvas(Math.ceil(camera.width / 4), Math.ceil(camera.height / 4));
      const paint = vignette.getContext('2d');
      const { width, height } = vignette;
      const shade = paint.createRadialGradient(width / 2, height * 0.48, height * 0.45, width / 2, height * 0.5, width * 0.68);
      shade.addColorStop(0, `rgba(${palette.edge},0)`);
      shade.addColorStop(1, `rgba(${palette.edge},0.4)`);
      paint.fillStyle = shade;
      paint.fillRect(0, 0, width, height);
      const warm = paint.createLinearGradient(0, 0, width * 0.7, height);
      warm.addColorStop(0, `rgba(${palette.warm},0.16)`);
      warm.addColorStop(0.5, 'rgba(255,200,130,0.03)');
      warm.addColorStop(1, 'rgba(255,190,120,0)');
      paint.fillStyle = warm;
      paint.fillRect(0, 0, width, height);
    }
    context.drawImage(vignette, 0, 0, camera.width, camera.height);
  }

  /** White streaks from the edges toward the vanishing point: the faster, the longer. */
  function drawSpeedLines(context, camera, kart, time) {
    const rush = clamp(kart.boostTime * 2.2, 0, 1);
    if (rush <= 0) return;
    const cx = camera.centreX;
    const cy = camera.horizon + camera.height * 0.1;
    const frame = Math.floor(time * 24);
    context.save();
    context.beginPath();
    for (let i = 0; i < 64; i += 1) {
      const jitter = Math.abs(Math.sin(i * 91.7 + frame * 3.1));
      const angle = (i / 64) * Math.PI * 2 + jitter * 0.09;
      const reach = camera.width * (0.29 + 0.21 * jitter);
      const end = camera.width * 0.8;
      const half = 0.0034 + 0.0062 * jitter;
      context.moveTo(cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach * 0.78);
      context.lineTo(cx + Math.cos(angle - half) * end, cy + Math.sin(angle - half) * end * 0.78);
      context.lineTo(cx + Math.cos(angle + half) * end, cy + Math.sin(angle + half) * end * 0.78);
      context.closePath();
    }
    context.fillStyle = `rgba(255,255,255,${0.72 * rush})`;
    context.fill();
    context.restore();
  }

  function draw(context, camera, race, time) {
    sky.draw(context, camera, time);
    ground.draw(context, camera, time);
    bridge.drawShade(context, camera);
    dresser.drawShadows(context, camera);
    lighting.drawOnGround(context, camera, race, time);
    upright.length = 0;
    decals.length = 0;
    queueScenery(context, camera, time);
    queueBridge(context, camera, time);
    queueRace(context, camera, race, time);
    const arch = depthOf(camera, dresser.archSpot.x, dresser.archSpot.y);
    if (arch > 1.5 && arch < 320) stand(arch, () => dresser.drawArch(context, camera, race.lights()));
    for (const depth of HAZE_DEPTHS) stand(depth, () => drawHaze(context, camera));
    upright.sort((a, b) => b.depth - a.depth);
    for (const { paint } of upright) paint();
    lighting.drawMotes(context, camera, time);
    drawLens(context, camera);
    if (!race.player.finished) drawSpeedLines(context, camera, race.player, time);
  }

  return { draw, addTyreMark: ground.addTyreMark, clearMarks: ground.clearMarks };
}
