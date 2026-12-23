// The island's flat layers, back to front: turquoise sea with moving light and surf, beach, meadow,
// the short cut, then the road with its kerbs, lines, start grid, boost pads and tyre marks.
import { clamp } from '../random.js';
import { layGroundTexture } from '../art/textures.js';

const MARK_LIMIT = 360;

/** A ring moved outward by `distance` metres (inward when negative), with an optional wobble. */
function offsetRing(ring, normals, distance, wobble = 0, time = 0) {
  return ring.map(([x, y], i) => {
    const reach = distance + (wobble === 0 ? 0 : wobble * (Math.sin(i * 0.83 + time * 1.3) + 0.6 * Math.sin(i * 0.31 - time * 0.9)));
    return [x + normals[i][0] * reach, y + normals[i][1] * reach];
  });
}

function outwardNormals(ring) {
  let area = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const [x, y] = ring[i];
    const [nx, ny] = ring[(i + 1) % ring.length];
    area += x * ny - nx * y;
  }
  const side = Math.sign(area);
  return ring.map((_, i) => {
    const [ax, ay] = ring[(i - 3 + ring.length) % ring.length];
    const [bx, by] = ring[(i + 3) % ring.length];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    return [((by - ay) / length) * side, (-(bx - ax) / length) * side];
  });
}

export function createGround(course, textures, palette) {
  const { samples, count, coast, meadow } = course;
  const coastNormals = outwardNormals(coast);
  const meadowNormals = outwardNormals(meadow);
  const shelves = [
    { ring: offsetRing(coast, coastNormals, 30, 2), color: palette.shelves[0] },
    { ring: offsetRing(coast, coastNormals, 18, 1.4), color: palette.shelves[1] },
    { ring: offsetRing(coast, coastNormals, 9, 0.8), color: palette.shelves[2] },
  ];
  const wetSand = offsetRing(coast, coastNormals, 1.2, 0.35);
  const drySand = offsetRing(coast, coastNormals, -2.4, 0.5);
  const meadowRim = offsetRing(meadow, meadowNormals, 1.1, 0.35);
  const inMeadow = offsetRing(meadow, meadowNormals, 0, 0.3);
  const onLand = (i) => !(samples[i].deck && samples[(i + 1) % count].deck);
  const cut = course.shortcut.points;
  const marks = [];

  const fade = (context, camera, far, near) => {
    const gradient = context.createLinearGradient(0, camera.horizon, 0, camera.height);
    gradient.addColorStop(0, far);
    gradient.addColorStop(0.16, near[0]);
    gradient.addColorStop(1, near[1]);
    return gradient;
  };

  /** One strip of road between two offsets from the centre line, over samples that pass `when`. */
  function traceStrip(context, camera, offsets, when = null) {
    context.beginPath();
    for (let i = 0; i < count; i += 1) {
      if (!onLand(i) || (when !== null && !when(i))) continue;
      const a = samples[i];
      const b = samples[(i + 1) % count];
      const [la, ra] = offsets(a);
      const [lb, rb] = offsets(b);
      camera.addQuad(context, a.x + a.rx * la, a.y + a.ry * la, 0, a.x + a.rx * ra, a.y + a.ry * ra, 0,
        b.x + b.rx * rb, b.y + b.ry * rb, 0, b.x + b.rx * lb, b.y + b.ry * lb, 0);
    }
  }

  function strip(context, camera, color, offsets, when) {
    traceStrip(context, camera, offsets, when);
    context.fillStyle = color;
    context.fill();
  }

  function ring(context, camera, points, color) {
    context.beginPath();
    camera.addRing(context, points);
    context.fillStyle = color;
    context.fill();
  }

  function drawSea(context, camera, time) {
    const { width, height, horizon } = camera;
    const sea = context.createLinearGradient(0, horizon, 0, height);
    sea.addColorStop(0, palette.sea[0]);
    sea.addColorStop(0.035, palette.sea[1]);
    sea.addColorStop(0.16, palette.sea[2]);
    sea.addColorStop(0.5, palette.sea[3]);
    sea.addColorStop(1, palette.sea[4]);
    context.fillStyle = sea;
    context.fillRect(0, Math.floor(horizon), width, height - Math.floor(horizon));
    for (const shelf of shelves) ring(context, camera, shelf.ring, shelf.color);
    layGroundTexture(context, camera, textures.caustic, { alpha: 0.42 * palette.caustic, reach: 130, shiftX: time * 0.55, shiftY: Math.sin(time * 0.4) * 1.2, stretch: 1 });
    if (!camera.sparing) layGroundTexture(context, camera, textures.caustic, { alpha: 0.26 * palette.caustic, reach: 170, shiftX: -time * 0.8, shiftY: time * 0.35, stretch: 2.3 });
    drawGlints(context, camera, time);
  }

  /** Sparkles on open water that wink on and off with the swell. */
  function drawGlints(context, camera, time) {
    context.fillStyle = palette.glint;
    const cell = 7;
    const baseX = Math.round((camera.x + camera.cosYaw * 60) / cell);
    const baseY = Math.round((camera.y + camera.sinYaw * 60) / cell);
    for (let i = -14; i <= 14; i += 1) {
      for (let j = -14; j <= 14; j += 1) {
        const seed = Math.sin((baseX + i) * 127.1 + (baseY + j) * 311.7) * 43758.5453;
        const chance = seed - Math.floor(seed);
        const wink = Math.sin(time * (1.4 + chance * 2) + chance * 40);
        if (wink < 0.55) continue;
        if (!camera.project((baseX + i + chance) * cell, (baseY + j + ((chance * 7) % 1)) * cell, 0)) continue;
        const size = Math.min(3.2, camera.scaleAt(camera.spot.depth) * 0.13) * wink;
        context.globalAlpha = (wink - 0.55) * 1.5;
        context.fillRect(camera.spot.x - size * 2.2, camera.spot.y - size / 2, size * 4.4, size);
      }
    }
    context.globalAlpha = 1;
  }

  /** Two lines of surf that breathe in and out along the whole coast. */
  function drawSurf(context, camera, time) {
    const swell = Math.sin(time * 0.75);
    const outer = 5.6 + swell * 1.1;
    ring(context, camera, offsetRing(coast, coastNormals, outer, 0.5, time), palette.surf[0]);
    ring(context, camera, offsetRing(coast, coastNormals, outer - 0.75, 0.5, time + 0.35), palette.surf[1]);
    const inner = 2.5 + swell * 0.9;
    ring(context, camera, offsetRing(coast, coastNormals, inner, 0.55, time * 1.2 + 2), palette.surf[2]);
    ring(context, camera, offsetRing(coast, coastNormals, inner - 1.05, 0.6, time * 1.2 + 2.5), palette.surf[3]);
  }

  function drawLand(context, camera) {
    ring(context, camera, wetSand, palette.wetSand);
    ring(context, camera, drySand, fade(context, camera, palette.sand[0], palette.sand.slice(1)));
    context.save();
    context.clip();
    layGroundTexture(context, camera, textures.sand, { alpha: 0.85 * palette.grain, reach: 95 });
    context.restore();
    ring(context, camera, meadowRim, palette.rim);
    ring(context, camera, inMeadow, fade(context, camera, palette.meadow[0], palette.meadow.slice(1)));
    context.save();
    context.clip();
    layGroundTexture(context, camera, textures.grass, { alpha: 0.95 * palette.grain, reach: 85 });
    if (!camera.sparing) layGroundTexture(context, camera, textures.grass, { alpha: 0.3 * palette.grain, reach: 200, stretch: 6 });
    context.restore();
  }

  function drawShortcut(context, camera) {
    for (const [half, color] of [[3.9, palette.trail[0]], [3.1, palette.trail[1]]]) {
      context.beginPath();
      for (let i = 0; i < cut.length - 1; i += 1) {
        const [ax, ay] = cut[i];
        const [bx, by] = cut[i + 1];
        const length = Math.hypot(bx - ax, by - ay);
        const rx = ((by - ay) / length) * half;
        const ry = (-(bx - ax) / length) * half;
        camera.addQuad(context, ax - rx, ay - ry, 0, ax + rx, ay + ry, 0, bx + rx, by + ry, 0, bx - rx, by - ry, 0);
      }
      context.fillStyle = color;
      context.fill();
    }
  }

  const bends = samples.map((_, i) => {
    let most = 0;
    for (let k = -5; k <= 5; k += 1) most = Math.max(most, Math.abs(samples[(i + k + count) % count].curve));
    return most > 0.0135;
  });

  function drawRoad(context, camera) {
    strip(context, camera, palette.verge, (p) => [-p.half - 2.6, p.half + 2.6]);
    const kerb = (p) => [-p.half - 1.15, p.half + 1.15];
    const odd = (i) => Math.floor(i / 2) % 2 === 0;
    strip(context, camera, palette.kerb[0], kerb);
    strip(context, camera, palette.kerb[1], kerb, (i) => bends[i] && odd(i));
    strip(context, camera, palette.kerb[2], kerb, (i) => !bends[i] && odd(i));
    strip(context, camera, 'rgba(20,24,52,0.4)', (p) => [-p.half - 0.16, p.half + 0.16]);
    traceStrip(context, camera, (p) => [-p.half, p.half]);
    context.fillStyle = fade(context, camera, palette.road[0], palette.road.slice(1));
    context.fill();
    context.save();
    context.clip();
    layGroundTexture(context, camera, textures.asphalt, { alpha: 0.9, reach: 75 });
    context.restore();
    // Rubber laid down on the racing line: follow it and learn the lap.
    strip(context, camera, 'rgba(22,22,44,0.13)', (p) => [p.line - 1.9, p.line + 1.9]);
    strip(context, camera, 'rgba(18,18,40,0.15)', (p) => [p.line - 1.25, p.line - 0.45]);
    strip(context, camera, 'rgba(18,18,40,0.15)', (p) => [p.line + 0.45, p.line + 1.25]);
    strip(context, camera, 'rgba(255,255,255,0.92)', (p) => [-p.half + 0.32, -p.half + 0.62]);
    strip(context, camera, 'rgba(255,255,255,0.92)', (p) => [p.half - 0.62, p.half - 0.32]);
    strip(context, camera, palette.centre, () => [-0.14, 0.14], (i) => i % 5 < 2 && i > 3);
  }

  /** The chequered line and six numbered boxes behind it. */
  function drawStartGrid(context, camera) {
    const line = samples[0];
    const cell = (line.half * 2) / 16;
    for (const dark of [0, 1]) {
      context.beginPath();
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < 16; column += 1) {
          if ((row + column) % 2 !== dark) continue;
          const lateral = -line.half + column * cell;
          const along = row * cell - 0.4;
          const corner = (a, l) => [line.x + line.tx * a + line.rx * l, line.y + line.ty * a + line.ry * l, 0];
          camera.addQuad(context, ...corner(along, lateral), ...corner(along, lateral + cell), ...corner(along + cell, lateral + cell), ...corner(along + cell, lateral));
        }
      }
      context.fillStyle = dark ? '#1a1d2e' : '#ffffff';
      context.fill();
    }
    context.beginPath();
    for (const box of course.grid) {
      const tx = Math.cos(box.heading);
      const ty = Math.sin(box.heading);
      const corner = (a, l) => [box.x + tx * a + ty * l, box.y + ty * a - tx * l, 0];
      const bar = (a0, a1, l0, l1) => camera.addQuad(context, ...corner(a0, l0), ...corner(a0, l1), ...corner(a1, l1), ...corner(a1, l0));
      bar(1.75, 1.95, -1.45, 1.45);
      bar(-1.2, 1.95, -1.6, -1.42);
      bar(-1.2, 1.95, 1.42, 1.6);
    }
    context.fillStyle = 'rgba(255,255,255,0.92)';
    context.fill();
  }

  /** A glowing pad with chevrons that run forward. `lift` raises it onto the bridge deck. */
  function drawPad(context, camera, pad, time) {
    if (!camera.project(pad.x, pad.y, pad.z) || camera.spot.depth > 130) return;
    const tx = Math.cos(pad.heading);
    const ty = Math.sin(pad.heading);
    const lift = pad.z + (pad.z > 0 ? 0.07 : 0);
    const corner = (a, l) => [pad.x + tx * a + ty * l, pad.y + ty * a - tx * l, lift];
    const plate = (half, reach, color) => {
      context.beginPath();
      camera.addQuad(context, ...corner(-reach, -half), ...corner(-reach, half), ...corner(reach, half), ...corner(reach, -half));
      context.fillStyle = color;
      context.fill();
    };
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    plate(pad.half + 0.75, pad.length / 2 + 0.7, `rgba(255,214,60,${0.2 + pulse * 0.14})`);
    plate(pad.half + 0.35, pad.length / 2 + 0.3, `rgba(255,236,130,${0.42 + pulse * 0.2})`);
    plate(pad.half, pad.length / 2, '#ff5a1f');
    plate(pad.half - 0.22, pad.length / 2 - 0.22, '#ff8c1a');
    const run = (time * 2.4) % 1;
    for (let i = -1; i < 4; i += 1) {
      const start = -pad.length / 2 + 0.3 + (i + run) * 1.4;
      if (start < -pad.length / 2 + 0.2 || start + 1.35 > pad.length / 2) continue;
      context.beginPath();
      for (const side of [-1, 1]) {
        camera.addQuad(context, ...corner(start, side * (pad.half - 0.4)), ...corner(start + 0.62, side * (pad.half - 0.4)), ...corner(start + 1.35, 0), ...corner(start + 0.73, 0));
      }
      context.fillStyle = i % 2 === 0 ? '#fff7c9' : '#ffe14a';
      context.fill();
    }
  }

  /** Remember where tyres slid: { ax, ay, bx, by } from one step to the next. */
  function addTyreMark(ax, ay, bx, by, age) {
    marks.push({ ax, ay, bx, by, born: age });
    if (marks.length > MARK_LIMIT) marks.shift();
  }

  function drawTyreMarks(context, camera, now) {
    for (const tone of [0, 1, 2]) {
      context.beginPath();
      for (const mark of marks) {
        const age = clamp((now - mark.born) / 9, 0, 1);
        if (Math.floor(age * 2.99) !== tone) continue;
        const dx = mark.bx - mark.ax;
        const dy = mark.by - mark.ay;
        const length = Math.hypot(dx, dy) || 1;
        const rx = (dy / length) * 0.17;
        const ry = (-dx / length) * 0.17;
        camera.addQuad(context, mark.ax - rx, mark.ay - ry, 0, mark.ax + rx, mark.ay + ry, 0, mark.bx + rx, mark.by + ry, 0, mark.bx - rx, mark.by - ry, 0);
      }
      context.fillStyle = `rgba(16,16,34,${[0.46, 0.3, 0.15][tone]})`;
      context.fill();
    }
  }

  function draw(context, camera, time) {
    drawSea(context, camera, time);
    drawSurf(context, camera, time);
    drawLand(context, camera);
    drawShortcut(context, camera);
    drawRoad(context, camera);
    drawStartGrid(context, camera);
    for (const pad of course.pads) if (!pad.z) drawPad(context, camera, pad, time);
    drawTyreMarks(context, camera, time);
  }

  return { draw, drawPad, addTyreMark, clearMarks: () => { marks.length = 0; } };
}
