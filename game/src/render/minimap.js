// The corner map: the real island outline with its road, bridge, reef cut and crates, painted once,
// the cut repainted every frame for the tide (flooded, wet sandbar, or glowing open trail), and a
// coloured marker for every kart.
import { INK, SUNNY } from '../config.js';
import { TIDE } from '../track/course.js';
import { makeCanvas } from '../art/textures.js';
import { card, label } from './lettering.js';

const DETAIL = 3;

export function createMinimap(course, palette) {
  const width = 268;
  const height = 196;
  const zoom = Math.min((width - 22) / 340, (height - 20) / 226);
  const toMap = (x, y) => [width / 2 + x * zoom, height / 2 - (y + 6) * zoom];
  const base = makeCanvas(width * DETAIL, height * DETAIL);
  paintIsland(base.getContext('2d'));

  function trace(context, points, closed) {
    context.beginPath();
    for (const [x, y] of points) context.lineTo(...toMap(x, y));
    if (closed) context.closePath();
  }

  function paintIsland(context) {
    context.scale(DETAIL, DETAIL);
    context.beginPath();
    context.roundRect(0, 0, width, height, 18);
    context.clip();
    context.fillStyle = palette.map.sea;
    context.fillRect(0, 0, width, height);
    context.lineJoin = 'round';
    trace(context, course.coast, true);
    context.strokeStyle = palette.map.shore;
    context.lineWidth = 7;
    context.stroke();
    context.fillStyle = palette.map.sand;
    context.fill();
    trace(context, course.meadow, true);
    context.fillStyle = palette.map.meadow;
    context.fill();
    // A faint submerged groove where the reef cut runs, so the shortcut is findable before it opens.
    trace(context, course.shortcut.points, false);
    context.strokeStyle = 'rgba(8,26,52,0.28)';
    context.lineWidth = 10;
    context.stroke();
    const road = course.samples.map(({ x, y }) => [x, y]);
    for (const [color, line] of [[INK, 13], ['#ffffff', 9], ['#59607a', 6]]) {
      trace(context, road, true);
      context.strokeStyle = color;
      context.lineWidth = line;
      context.stroke();
    }
    trace(context, road.slice(course.bridge.from, course.bridge.to + 1), false);
    context.strokeStyle = '#e0a050';
    context.lineWidth = 6;
    context.stroke();
    const start = course.samples[0];
    for (let i = 0; i < 6; i += 1) {
      const [x, y] = toMap(start.x, start.y + (i - 2.5) * 5);
      context.fillStyle = i % 2 === 0 ? '#ffffff' : INK;
      context.fillRect(x - 2.4, y - 1.9, 2.4, 3.8);
      context.fillStyle = i % 2 === 0 ? INK : '#ffffff';
      context.fillRect(x, y - 1.9, 2.4, 3.8);
    }
  }

  /** The reef cut on the map, drawn for the tide now running. */
  function drawCut(context, left, top, tide, time) {
    context.save();
    context.translate(left, top);
    context.lineJoin = 'round';
    context.lineCap = 'round';
    if (tide === TIDE.HIGH) {
      // Flooded: only a dim submerged trace under the waves.
      trace(context, course.shortcut.points, false);
      context.strokeStyle = 'rgba(150,220,245,0.5)';
      context.lineWidth = 3;
      context.setLineDash([3, 5]);
      context.stroke();
      context.setLineDash([]);
    } else if (tide === TIDE.MID) {
      trace(context, course.shortcut.points, false);
      context.strokeStyle = '#6f5a38';
      context.lineWidth = 8;
      context.stroke();
      trace(context, course.shortcut.points, false);
      context.strokeStyle = '#e6d29a';
      context.lineWidth = 4.4;
      context.setLineDash([5, 3]);
      context.stroke();
      context.setLineDash([]);
    } else {
      const glow = 0.7 + 0.3 * Math.sin(time * 5);
      trace(context, course.shortcut.points, false);
      context.strokeStyle = `rgba(56,245,230,${0.35 * glow})`;
      context.lineWidth = 16;
      context.stroke();
      context.strokeStyle = '#072c44';
      context.lineWidth = 9;
      context.stroke();
      trace(context, course.shortcut.points, false);
      context.strokeStyle = '#38f5e6';
      context.lineWidth = 5.4;
      context.stroke();
      trace(context, course.shortcut.points, false);
      context.strokeStyle = `rgba(232,255,250,${0.65 + 0.35 * glow})`;
      context.lineWidth = 2.2;
      context.setLineDash([6, 4]);
      context.lineDashOffset = -time * 22;
      context.stroke();
      context.setLineDash([]);
      // A bright pulse ring at the shortcut's mouth.
      const [ex, ey] = toMap(course.shortcut.points[0][0], course.shortcut.points[0][1]);
      context.strokeStyle = '#d8fff8';
      context.lineWidth = 2.2;
      context.beginPath();
      context.arc(ex, ey, 7 + 3 * glow, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }

  function draw(context, race, left, top, time) {
    const { tide } = race.course;
    context.drawImage(base, left, top, width, height);
    drawCut(context, left, top, tide, time);
    context.strokeStyle = '#ffffff';
    context.lineWidth = 3;
    context.beginPath();
    context.roundRect(left, top, width, height, 18);
    context.stroke();
    // Tide caption above the map: the state of the reef cut at a glance.
    const caption = tide === TIDE.LOW ? 'LOW TIDE · SHORTCUT OPEN!' : tide === TIDE.MID ? 'MID TIDE · SANDBAR EXPOSED' : 'HIGH TIDE · CUT FLOODED';
    const fill = tide === TIDE.LOW ? 'rgba(8,84,96,0.94)' : tide === TIDE.MID ? 'rgba(58,42,20,0.9)' : 'rgba(10,26,56,0.88)';
    const ink = tide === TIDE.LOW ? '#8ffff0' : tide === TIDE.MID ? '#ffe1a0' : '#bfe9f8';
    card(context, left + 6, top - 36, width - 12, 28, { radius: 14, fill, edge: tide === TIDE.LOW ? '#8ffff0' : 'rgba(255,255,255,0.25)', line: tide === TIDE.LOW ? 2.2 : 1.4 });
    label(context, caption, left + width / 2, top - 17, 15, { align: 'center', weight: 900, fill: ink });
    for (const crate of race.items.crates) {
      if (!crate.active) continue;
      if (crate.tide !== undefined && tide !== TIDE.LOW) continue;
      const [x, y] = toMap(crate.x, crate.y);
      context.fillStyle = crate.tide !== undefined ? '#8ffff0' : SUNNY;
      context.fillRect(left + x - 1.8, top + y - 1.8, 3.6, 3.6);
    }
    for (let i = race.ranking.length - 1; i >= 0; i -= 1) if (!race.ranking[i].isPlayer) marker(race.ranking[i], 5.6);
    const pulse = 9.5 + Math.sin(time * 6) * 1.1;
    const [px, py] = toMap(race.player.x, race.player.y);
    context.fillStyle = 'rgba(255,255,255,0.45)';
    context.beginPath();
    context.arc(left + px, top + py, pulse + 4, 0, 7);
    context.fill();
    marker(race.player, pulse);

    function marker(kart, radius) {
      const [x, y] = toMap(kart.x, kart.y);
      context.save();
      context.translate(left + x, top + y);
      context.rotate(-kart.course);
      context.beginPath();
      context.moveTo(radius * 1.5, 0);
      context.arc(0, 0, radius, 0.62, Math.PI * 2 - 0.62);
      context.closePath();
      context.fillStyle = kart.racer.body;
      context.strokeStyle = kart.rivalTime > 0 ? '#ff3f3f' : INK;
      context.lineWidth = kart.rivalTime > 0 ? 3.8 : 3;
      context.stroke();
      context.fill();
      context.restore();
    }
  }

  return { draw, width, height, base };
}
