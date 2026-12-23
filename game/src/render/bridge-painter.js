// The island's bridge: a humped plank deck on piles over the lagoon, with painted edges so the drop is
// easy to read, rope rails, pennants and lanterns. Drawn piece by piece so karts sort against it.
import { washColor } from '../art/palettes.js';

const PLANKS = ['#d59a58', '#c4874a', '#e0a866', '#bd7f42', '#cf9250', '#b47539'];
const PENNANTS = ['#ff4a3a', '#ffd23c', '#12b8c0', '#ffffff', '#9a4bf5'];
const PLANKS_PER_PIECE = 3;
const EDGE = 0.55;

export function createBridgePainter(course, textures, palette) {
  const { samples, count } = course;
  const planks = PLANKS.map((color) => washColor(color, palette.wash));
  const tint = (color) => washColor(color, palette.wash);
  const pieces = [];
  for (let i = course.bridge.from; i < course.bridge.to; i += 1) {
    const a = samples[i];
    const b = samples[(i + 1) % count];
    pieces.push({ index: i - course.bridge.from, a, b, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
  }

  const spot = (sample, lateral, up) => [sample.x + sample.rx * lateral, sample.y + sample.ry * lateral, sample.z + up];
  const between = (a, b, t, lateral, up) => {
    const p = spot(a, lateral, up);
    const q = spot(b, lateral, up);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  };

  function quad(context, camera, color, p, q, r, s) {
    context.beginPath();
    camera.addQuad(context, ...p, ...q, ...r, ...s);
    context.fillStyle = color;
    context.fill();
  }

  /** The bridge's shade on the water, laid down with the ground. */
  function drawShade(context, camera) {
    context.beginPath();
    for (const { a, b } of pieces) {
      const drop = (sample, lateral) => [sample.x + sample.rx * lateral + sample.z * 0.55, sample.y + sample.ry * lateral + sample.z * 0.7, 0.01];
      camera.addQuad(context, ...drop(a, -a.half - EDGE), ...drop(a, a.half + EDGE), ...drop(b, b.half + EDGE), ...drop(b, -b.half - EDGE));
    }
    context.fillStyle = 'rgba(4,42,92,0.38)';
    context.fill();
  }

  /** Stretch the grain picture along one half of a plank. */
  function layGrain(context, camera, a, b, from, to, l0, l1) {
    const place = (t, lateral) => (camera.project(...between(a, b, t, lateral, 0)) ? [camera.spot.x, camera.spot.y] : null);
    const p = place(from, l0);
    const q = place(from, l1);
    const r = place(to, l0);
    const s = place(to, l1);
    if (!p || !q || !r || !s) return;
    const { wood } = textures;
    context.save();
    context.transform((q[0] - p[0] + s[0] - r[0]) / 2 / wood.width, (q[1] - p[1] + s[1] - r[1]) / 2 / wood.width,
      (r[0] - p[0] + s[0] - q[0]) / 2 / wood.height, (r[1] - p[1] + s[1] - q[1]) / 2 / wood.height, p[0], p[1]);
    context.drawImage(wood, 0, 0);
    context.restore();
  }

  function drawPiles(context, camera, piece, time) {
    const { a } = piece;
    for (const side of [-1, 1]) {
      const [x, y] = spot(a, side * (a.half + 0.1), 0);
      const w = 0.24;
      const across = [camera.sinYaw * w, -camera.cosYaw * w];
      quad(context, camera, '#5d3a22', [x - across[0], y - across[1], 0], [x + across[0], y + across[1], 0], [x + across[0], y + across[1], a.z - 0.2], [x - across[0], y - across[1], a.z - 0.2]);
      quad(context, camera, '#9a6a3f', [x - across[0], y - across[1], 0], [x - across[0] * 0.2, y - across[1] * 0.2, 0], [x - across[0] * 0.2, y - across[1] * 0.2, a.z - 0.2], [x - across[0], y - across[1], a.z - 0.2]);
      context.beginPath();
      const ring = Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * 0.5236) * (0.62 + 0.1 * Math.sin(time * 2 + i)), y + Math.sin(i * 0.5236) * (0.62 + 0.1 * Math.sin(time * 2 + i))]);
      camera.addRing(context, ring, 0.02);
      context.strokeStyle = 'rgba(255,255,255,0.75)';
      context.lineWidth = 1.6;
      context.stroke();
    }
  }

  function drawDeck(context, camera, piece, depth, time) {
    const { a, b, index } = piece;
    if (index % 3 === 1 && a.z > 0.5) drawPiles(context, camera, piece, time);
    for (const side of [-1, 1]) {
      const l0 = side * (a.half + EDGE);
      const l1 = side * (b.half + EDGE);
      quad(context, camera, tint(side < 0 ? '#6e4224' : '#8c5830'), spot(a, l0, 0), spot(b, l1, 0), spot(b, l1, -0.6), spot(a, l0, -0.6));
      quad(context, camera, 'rgba(255,220,160,0.35)', spot(a, l0, 0), spot(b, l1, 0), spot(b, l1, -0.12), spot(a, l0, -0.12));
    }
    quad(context, camera, tint('#4a2c18'), spot(a, -a.half - EDGE, 0), spot(a, a.half + EDGE, 0), spot(b, b.half + EDGE, 0), spot(b, -b.half - EDGE, 0));
    for (let i = 0; i < PLANKS_PER_PIECE; i += 1) {
      const from = i / PLANKS_PER_PIECE + 0.02;
      const to = (i + 1) / PLANKS_PER_PIECE - 0.03;
      const tone = planks[(index * 7 + i * 5) % planks.length];
      const h = a.half;
      quad(context, camera, tone, between(a, b, from, -h, 0), between(a, b, from, h, 0), between(a, b, to, h, 0), between(a, b, to, -h, 0));
      if (depth < 34) {
        context.globalAlpha = Math.min(1, (34 - depth) / 12);
        layGrain(context, camera, a, b, from, to, -h, 0);
        layGrain(context, camera, a, b, from, to, 0, h);
        context.globalAlpha = 1;
      }
    }
    // Worn wheel tracks on the racing line, and painted edges: coral and white, block by block.
    quad(context, camera, 'rgba(70,34,14,0.2)', spot(a, a.line - 1.3, 0.005), spot(a, a.line + 1.3, 0.005), spot(b, b.line + 1.3, 0.005), spot(b, b.line - 1.3, 0.005));
    const paint = index % 2 === 0 ? '#ff4b3e' : '#fff9ee';
    for (const side of [-1, 1]) quad(context, camera, paint, spot(a, side * a.half, 0.01), spot(a, side * (a.half + EDGE), 0.01), spot(b, side * (b.half + EDGE), 0.01), spot(b, side * b.half, 0.01));
  }

  /** One side's post, rails, and now and then a pennant or a lantern. */
  function drawRail(context, camera, piece, side, time) {
    const { a, b, index } = piece;
    const l0 = side * (a.half + EDGE * 0.75);
    const l1 = side * (b.half + EDGE * 0.75);
    const [x, y, z] = spot(a, l0, 0);
    if (!camera.project(x, y, z)) return;
    const { depth } = camera.spot;
    const metre = camera.scaleAt(depth);
    const sag = 0.05 * Math.sin(index * 1.7);
    quad(context, camera, tint('#c98a3c'), spot(a, l0, 0.5), spot(b, l1, 0.5 + sag), spot(b, l1, 0.6 + sag), spot(a, l0, 0.6));
    quad(context, camera, '#fff3d8', spot(a, l0, 0.94), spot(b, l1, 0.94), spot(b, l1, 1.1), spot(a, l0, 1.1));
    quad(context, camera, '#d9a55c', spot(a, l0, 0.94), spot(b, l1, 0.94), spot(b, l1, 0.99), spot(a, l0, 0.99));
    const [px, py] = [camera.spot.x, camera.spot.y];
    const tall = index % 6 === 0 ? 3.1 : 1.24;
    const w = metre * (index % 6 === 0 ? 0.085 : 0.1);
    if (!camera.project(x, y, z + tall)) return;
    const [tx, ty] = [camera.spot.x, camera.spot.y];
    context.fillStyle = '#8c5830';
    context.fillRect(Math.min(px, tx) - w, ty, w * 2, py - ty);
    context.fillStyle = '#f3cf94';
    context.fillRect(Math.min(px, tx) - w, ty, w * 0.8, py - ty);
    if (index % 6 === 0) {
      const wave = Math.sin(time * 5 + index) * metre * 0.12;
      context.fillStyle = PENNANTS[(index / 6 + (side > 0 ? 2 : 0)) % PENNANTS.length];
      context.beginPath();
      context.moveTo(tx, ty);
      context.quadraticCurveTo(tx + metre * 0.7, ty + metre * 0.05 + wave, tx + metre * 1.5, ty + metre * 0.42 - wave);
      context.quadraticCurveTo(tx + metre * 0.6, ty + metre * 0.62 + wave, tx, ty + metre * 0.86);
      context.fill();
    } else if (index % 3 === 0) {
      const glow = context.createRadialGradient(tx, ty, 0, tx, ty, metre * 0.7);
      glow.addColorStop(0, 'rgba(255,244,180,1)');
      glow.addColorStop(0.28, 'rgba(255,200,70,0.8)');
      glow.addColorStop(1, 'rgba(255,170,40,0)');
      context.fillStyle = glow;
      context.fillRect(tx - metre * 0.7, ty - metre * 0.7, metre * 1.4, metre * 1.4);
    }
  }

  return { pieces, drawShade, drawDeck, drawRail };
}
