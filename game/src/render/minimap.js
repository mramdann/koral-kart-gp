// The corner map: the real island outline with its road, bridge, short cut and crates, painted once,
// and a coloured marker for every kart, moved each frame.
import { INK } from '../config.js';
import { makeCanvas } from '../art/textures.js';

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
    trace(context, course.shortcut.points, false);
    context.strokeStyle = '#ffe14a';
    context.lineWidth = 3.4;
    context.setLineDash([4, 3]);
    context.stroke();
    context.setLineDash([]);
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

  function draw(context, race, left, top, time) {
    context.drawImage(base, left, top, width, height);
    context.strokeStyle = '#ffffff';
    context.lineWidth = 3;
    context.beginPath();
    context.roundRect(left, top, width, height, 18);
    context.stroke();
    for (const crate of race.items.crates) {
      if (!crate.active) continue;
      const [x, y] = toMap(crate.x, crate.y);
      context.fillStyle = '#ffd23c';
      context.fillRect(left + x - 1.8, top + y - 1.8, 3.6, 3.6);
    }
    for (let i = race.ranking.length - 1; i >= 0; i -= 1) if (!race.ranking[i].isPlayer) marker(race.ranking[i], 6.2);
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
      context.strokeStyle = INK;
      context.lineWidth = 3.4;
      context.stroke();
      context.fill();
      context.restore();
    }
  }

  return { draw, width, height, base };
}
