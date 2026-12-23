// Puts the island's props on screen: billboards with ground shadows, boards and grandstands in true
// perspective, and the coral start arch with its lights.
import { TITLE } from '../config.js';
import { seededRandom } from '../random.js';
import { washPicture } from '../art/palettes.js';
import { makeCanvas } from '../art/textures.js';
import { drawSprite, paintAdvert, paintChevrons, paintGrandstand } from '../art/sprites.js';
import { SUN_BEARING } from './sky.js';

const REACH = {
  palm: 300, lamp: 190, sign: 160, lighthouse: 400, hut: 260, boat: 420, coral: 200, fans: 170, parasol: 200,
  surfboards: 170, bush: 130, tuft: 46, shell: 34,
  dock: 360, stall: 280, waterfall: 560, cliff: 460, crater: 560, pine: 320,
};
const SHADOW_X = -Math.cos(SUN_BEARING) * 0.72;
const SHADOW_Y = -Math.sin(SUN_BEARING) * 0.72;

/** Paint a picture on an upright wall from a to b, slice by slice so it recedes properly. */
export function drawWall(context, camera, picture, ax, ay, bx, by, low, high, fewest = 2) {
  if (!camera.project(ax, ay, low)) return;
  const depthA = camera.spot.depth;
  if (!camera.project(bx, by, low)) return;
  const depthB = camera.spot.depth;
  const slices = Math.min(40, Math.max(fewest, Math.ceil((Math.max(depthA, depthB) / Math.min(depthA, depthB) - 1) * 9) + 1));
  const corner = (t, z) => {
    camera.project(ax + (bx - ax) * t, ay + (by - ay) * t, z);
    return [camera.spot.x, camera.spot.y];
  };
  const { width, height } = picture;
  for (let i = 0; i < slices; i += 1) {
    const [lx, ly] = corner(i / slices, low);
    const [rx, ry] = corner((i + 1) / slices, low);
    const [tlx, tly] = corner(i / slices, high);
    const [trx, tr] = corner((i + 1) / slices, high);
    if (Math.max(lx, rx) < 0 || Math.min(lx, rx) > camera.width) continue;
    const slice = width / slices;
    const xx = (rx - lx + trx - tlx) / 2 / slice;
    const xy = (ry - ly + tr - tly) / 2 / slice;
    const yx = (lx - tlx + rx - trx) / 2 / height;
    const yy = (ly - tly + ry - tr) / 2 / height;
    const mx = (lx + rx + tlx + trx) / 4;
    const my = (ly + ry + tly + tr) / 4;
    context.save();
    context.transform(xx, xy, yx, yy, mx - (xx * slice) / 2 - (yx * height) / 2, my - (xy * slice) / 2 - (yy * height) / 2);
    const over = Math.min(2, 0.7 / Math.max(0.05, Math.abs(xx)));
    context.drawImage(picture, i * slice, 0, slice, height, -over / 2, 0, slice + over, height);
    context.restore();
  }
}

/** The start arch, painted flat: coral columns, a chequered bow and the name of the race. */
function paintArch(message, seed) {
  const canvas = makeCanvas(1400, 700);
  const context = canvas.getContext('2d');
  const random = seededRandom(seed);
  const bow = (radiusX, radiusY) => {
    context.beginPath();
    context.moveTo(700 - radiusX, 700);
    context.lineTo(700 - radiusX, 330);
    context.bezierCurveTo(700 - radiusX, 330 - radiusY * 1.12, 700 + radiusX, 330 - radiusY * 1.12, 700 + radiusX, 330);
    context.lineTo(700 + radiusX, 700);
  };
  context.lineJoin = 'round';
  for (const [color, width] of [['#7c1f3f', 124], ['#ff5f6e', 108], ['#ff8d86', 78], ['#ffc2b0', 30]]) {
    context.strokeStyle = color;
    context.lineWidth = width;
    bow(610, 300);
    context.stroke();
  }
  // The chequered ribbon, laid along the middle of the bow.
  context.lineWidth = 46;
  context.strokeStyle = '#ffffff';
  bow(610, 300);
  context.stroke();
  context.strokeStyle = '#171a2e';
  context.lineWidth = 23;
  for (const [inset, offset] of [[11.5, 0], [-11.5, 23]]) {
    context.setLineDash([23, 23]);
    context.lineDashOffset = offset;
    bow(610 - inset, 300 - inset);
    context.stroke();
  }
  context.setLineDash([]);
  // Coral growing out of the columns and along the top.
  const knob = (x, y, r, tones) => {
    for (const [scale, tone, shift] of [[1.16, tones[0], 0], [1, tones[1], 0], [0.46, tones[2], -0.3]]) {
      context.fillStyle = tone;
      context.beginPath();
      context.arc(x + r * shift, y + r * shift, r * scale, 0, 7);
      context.fill();
    }
  };
  const reefs = [['#7c1f3f', '#ff4f78', '#ffc4d2'], ['#8f3a0c', '#ff9334', '#ffe0ae'], ['#4a1b86', '#a25cf5', '#e6cdff'], ['#0b5f66', '#1fc9c0', '#c4fff2'], ['#8a6200', '#ffd23c', '#fff4c0']];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 42; i += 1) knob(700 + side * (610 + (random() - 0.5) * 150), 694 - random() ** 1.5 * 350, 13 + random() * 22, random.pick(reefs));
    for (let i = 0; i < 9; i += 1) knob(700 + side * (560 - i * 34 + random() * 20), 214 - i * 17 - random() * 26, 11 + random() * 14, random.pick(reefs));
  }
  // The name board hung in the bow.
  context.fillStyle = '#141a3a';
  context.beginPath();
  context.roundRect(262, 92, 876, 186, 34);
  context.fill();
  const board = context.createLinearGradient(0, 100, 0, 270);
  board.addColorStop(0, '#fff6df');
  board.addColorStop(1, '#ffd97a');
  context.fillStyle = board;
  context.beginPath();
  context.roundRect(276, 106, 848, 158, 26);
  context.fill();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = 'italic 900 104px "Arial Black", Impact, sans-serif';
  context.lineWidth = 16;
  context.strokeStyle = '#141a3a';
  context.strokeText(message, 700, 190, 800);
  const letters = context.createLinearGradient(0, 140, 0, 236);
  letters.addColorStop(0, '#ff8a5c');
  letters.addColorStop(1, '#f0304a');
  context.fillStyle = letters;
  context.fillText(message, 700, 190, 800);
  return canvas;
}

function darkened(picture) {
  const canvas = makeCanvas(picture.width, picture.height);
  const context = canvas.getContext('2d');
  context.drawImage(picture, 0, 0);
  context.globalCompositeOperation = 'source-atop';
  context.fillStyle = 'rgba(70,20,60,0.62)';
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/** A palm's picture as one flat tone, for its shadow on the sand. */
function silhouette(picture) {
  const source = picture.levels[2];
  const canvas = makeCanvas(source.width, source.height);
  const context = canvas.getContext('2d');
  context.drawImage(source, 0, 0);
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = '#120c34';
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

export function createSceneryPainter(course, scenery, sprites, palette) {
  const lit = (picture) => washPicture(picture, palette.wash);
  const adverts = scenery.boardWords.map((word, index) => lit(paintAdvert(word, index)));
  const chevrons = paintChevrons(1);
  const stands = [1, 2, 3].map((seed) => lit(paintGrandstand(seed)));
  const startFace = paintArch(TITLE, 5);
  const finishFace = paintArch('FINISH', 6);
  const archBack = darkened(startFace);
  const palmShadows = sprites.palm.map(silhouette);
  const line = course.samples[0];
  const reach = line.half + 2.7;

  /** Shadows go down first, flat on the ground, so nothing upright is ever stained by them. */
  function drawShadows(context, camera) {
    context.globalAlpha = palette.shadow;
    for (const prop of scenery.props) {
      if (prop.kind !== 'palm') continue;
      if (!camera.project(prop.x, prop.y, 0) || camera.spot.depth > 120 || camera.spot.depth < 3) continue;
      if (camera.spot.x < -camera.width * 0.6 || camera.spot.x > camera.width * 1.6) continue;
      const wide = prop.size * 0.42;
      const tipX = prop.x + SHADOW_X * prop.size;
      const tipY = prop.y + SHADOW_Y * prop.size;
      if (!camera.project(tipX, tipY, 0)) continue;
      const [tx, ty] = [camera.spot.x, camera.spot.y];
      if (!camera.project(prop.x + SHADOW_Y * wide * 1.4, prop.y - SHADOW_X * wide * 1.4, 0)) continue;
      const [rx, ry] = [camera.spot.x, camera.spot.y];
      if (!camera.project(prop.x - SHADOW_Y * wide * 1.4, prop.y + SHADOW_X * wide * 1.4, 0)) continue;
      const [lx, ly] = [camera.spot.x, camera.spot.y];
      const picture = palmShadows[prop.variant];
      const [bx, by] = [(lx + rx) / 2, (ly + ry) / 2];
      context.save();
      context.transform((rx - lx) / picture.width, (ry - ly) / picture.width, (bx - tx) / picture.height, (by - ty) / picture.height, tx - (rx - lx) / 2, ty - (ry - ly) / 2);
      context.drawImage(picture, 0, 0);
      context.restore();
    }
    context.globalAlpha = 1;
  }

  function drawProp(context, camera, prop, time) {
    let lift = 0;
    if (prop.kind === 'fans') lift = Math.max(0, Math.sin(time * 7 + prop.phase)) * 0.16;
    if (prop.kind === 'boat') lift = Math.sin(time * 0.9 + prop.phase) * 0.25;
    if (!camera.project(prop.x, prop.y, lift)) return;
    const sway = prop.kind === 'palm' ? Math.sin(time * 0.9 + prop.phase) * 0.018
      : prop.kind === 'boat' ? Math.sin(time * 0.7 + prop.phase) * 0.04
        : prop.kind === 'pine' ? Math.sin(time * 0.6 + prop.phase) * 0.012 : 0;
    const picture = sprites[prop.kind][prop.variant];
    drawSprite(context, camera, picture, prop.size, prop.flip && prop.kind !== 'hut', sway);
  }

  /** Boards read left to right from whichever side they are seen. */
  function drawBoard(context, camera, board) {
    const picture = board.kind === 'chevron' ? chevrons : board.kind === 'stand' ? stands[board.word % 3] : adverts[board.word];
    const low = board.kind === 'stand' ? 0 : 0.12;
    camera.project(board.ax, board.ay, 0);
    const start = camera.spot.x;
    if (!camera.project(board.bx, board.by, 0)) return;
    const reversed = camera.spot.x < start && board.kind !== 'chevron';
    if (board.kind !== 'stand') {
      context.beginPath();
      camera.addQuad(context, board.ax, board.ay, 0.01, board.bx, board.by, 0.01, board.bx + SHADOW_X * 1.3, board.by + SHADOW_Y * 1.3, 0.01, board.ax + SHADOW_X * 1.3, board.ay + SHADOW_Y * 1.3, 0.01);
      context.fillStyle = 'rgba(18,12,52,0.3)';
      context.fill();
    }
    if (reversed) drawWall(context, camera, picture, board.bx, board.by, board.ax, board.ay, low, low + board.height);
    else drawWall(context, camera, picture, board.ax, board.ay, board.bx, board.by, low, low + board.height);
  }

  /** Three red lamps that light one by one, then all turn green. */
  function drawStartLights(context, camera, x, y, lit) {
    if (!camera.project(x, y, 5.15)) return;
    const { spot } = camera;
    const metre = camera.scaleAt(spot.depth) * 1.3;
    const [cx, cy] = [spot.x, spot.y];
    context.fillStyle = '#141a3a';
    context.beginPath();
    context.roundRect(cx - metre * 2.35, cy - metre * 0.82, metre * 4.7, metre * 1.64, metre * 0.5);
    context.fill();
    for (let i = 0; i < 3; i += 1) {
      const on = lit === 4 || i < lit;
      const lampX = cx + (i - 1) * metre * 1.45;
      const [core, rim, glow] = lit === 4 ? ['#d8ffd0', '#22e05a', 'rgba(60,255,120,0.75)'] : ['#ffe0d0', '#ff2d2d', 'rgba(255,60,40,0.8)'];
      if (on) {
        const halo = context.createRadialGradient(lampX, cy, 0, lampX, cy, metre * 1.7);
        halo.addColorStop(0, glow);
        halo.addColorStop(1, 'rgba(255,60,40,0)');
        context.fillStyle = halo;
        context.fillRect(lampX - metre * 1.7, cy - metre * 1.7, metre * 3.4, metre * 3.4);
      }
      const lens = context.createRadialGradient(lampX - metre * 0.15, cy - metre * 0.18, metre * 0.04, lampX, cy, metre * 0.58);
      lens.addColorStop(0, on ? core : '#5b6078');
      lens.addColorStop(1, on ? rim : '#23283f');
      context.fillStyle = lens;
      context.beginPath();
      context.arc(lampX, cy, metre * 0.56, 0, 7);
      context.fill();
    }
  }

  function drawArch(context, camera, lit) {
    const left = [line.x - line.rx * reach, line.y - line.ry * reach];
    const right = [line.x + line.rx * reach, line.y + line.ry * reach];
    const behind = (camera.x - line.x) * line.tx + (camera.y - line.y) * line.ty < 0;
    const [from, to] = behind ? [left, right] : [right, left];
    const away = behind ? 1 : -1;
    const high = (reach * 2 * 700) / 1400;
    for (const step of [1.1, 0.75, 0.4]) {
      drawWall(context, camera, archBack, from[0] + line.tx * step * away, from[1] + line.ty * step * away, to[0] + line.tx * step * away, to[1] + line.ty * step * away, 0, high, 28);
    }
    drawWall(context, camera, behind ? startFace : finishFace, from[0], from[1], to[0], to[1], 0, high, 36);
    drawStartLights(context, camera, line.x - line.tx * 0.3 * away, line.y - line.ty * 0.3 * away, lit);
  }

  return { reach: REACH, archSpot: { x: line.x, y: line.y }, drawShadows, drawProp, drawBoard, drawArch };
}
