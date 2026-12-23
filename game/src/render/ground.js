// The island's flat layers, back to front: turquoise sea with moving light and surf, beach, meadow,
// the short cut, then the road with its kerbs, lines, start grid, boost pads and tyre marks.
import { clamp } from '../random.js';
import { TIDE } from '../track/course.js';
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

  /** One band following the cut line between the seabed and the shortcut, `half` metres each side. */
  function cutBand(context, camera, half, color, lift = 0) {
    context.beginPath();
    for (let i = 0; i < cut.length - 1; i += 1) {
      const [ax, ay] = cut[i];
      const [bx, by] = cut[i + 1];
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const rx = ((by - ay) / length) * half;
      const ry = (-(bx - ax) / length) * half;
      camera.addQuad(context, ax - rx, ay - ry, lift, ax + rx, ay + ry, lift, bx + rx, by + ry, lift, bx - rx, by - ry, lift);
    }
    context.fillStyle = color;
    context.fill();
  }

  /** A soft disc at a world point, used for foam, rings and drifting reef light. */
  function glowDot(context, camera, x, y, z, radius, color) {
    if (!camera.project(x, y, z)) return;
    const size = camera.scaleAt(camera.spot.depth) * radius;
    if (size < 0.4) return;
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(camera.spot.x, camera.spot.y, size, size * Math.max(0.32, camera.z / Math.max(6, camera.spot.depth + camera.z)), 0, 0, Math.PI * 2);
    context.fill();
  }

  /** A hull or a buoy sitting on the water, drawn as a little pointed post. */
  function marker(context, camera, x, y, color) {
    if (!camera.project(x, y, 0.2)) return;
    const { x: sx, y: sy, depth } = camera.spot;
    const tall = camera.scaleAt(depth) * 1.5;
    if (tall < 1.5) return;
    context.fillStyle = 'rgba(10,24,48,0.35)';
    context.beginPath();
    context.ellipse(sx, sy, tall * 0.9, tall * 0.3, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.moveTo(sx - tall * 0.42, sy - tall * 0.1);
    context.lineTo(sx, sy - tall * 0.95);
    context.lineTo(sx + tall * 0.42, sy - tall * 0.1);
    context.closePath();
    context.fill();
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(sx - tall * 0.42, sy - tall * 0.1);
    context.lineTo(sx, sy - tall * 0.55);
    context.lineTo(sx + tall * 0.42, sy - tall * 0.1);
    context.closePath();
    context.fill();
  }

  /**
   * The reef cut changes with the tide: flooded with rolling foam at high tide, a wet sandbar at mid
   * tide, and a glowing bioluminescent trail with boost rings and manta light at low tide.
   */
  function drawShortcut(context, camera, time) {
    const tide = course.tide;
    if (tide === TIDE.HIGH) {
      cutBand(context, camera, 4.3, palette.sea[3]);
      cutBand(context, camera, 4.0 + 0.22 * Math.sin(time * 1.3), palette.sea[1]);
      cutBand(context, camera, 3.2 + 0.38 * Math.sin(time * 1.9 + 1.1), palette.surf[1]);
      cutBand(context, camera, 2.1 + 0.5 * Math.sin(time * 2.3 + 2.2), palette.surf[0]);
      for (let i = 2; i < cut.length - 2; i += 2) {
        const [x, y] = cut[i];
        glowDot(context, camera, x + Math.sin(i * 1.7 + time * 1.6) * 1.3, y + Math.cos(i * 1.1 + time * 1.2) * 1.0, 0.08, 0.42 + 0.22 * Math.sin(i * 2.1 + time * 3), 'rgba(255,255,255,0.72)');
      }
      marker(context, camera, cut[3][0], cut[3][1], '#ff5a45');
      marker(context, camera, cut[cut.length - 4][0], cut[cut.length - 4][1], '#ff5a45');
      return;
    }
    if (tide === TIDE.MID) {
      cutBand(context, camera, 4.1, palette.wetSand);
      cutBand(context, camera, 3.4, palette.sand[2]);
      cutBand(context, camera, 2.5, palette.sand[1]);
      for (let i = 1; i < cut.length - 2; i += 2) {
        const [ax, ay] = cut[i];
        const [bx, by] = cut[i + 1];
        const length = Math.hypot(bx - ax, by - ay) || 1;
        const nx = (-(by - ay) / length) * 0.16;
        const ny = ((bx - ax) / length) * 0.16;
        camera.addQuad(context, ax - nx - (by - ay) / length * 0.9, ay - ny + (bx - ax) / length * 0.9, 0.02,
          ax + nx - (by - ay) / length * 0.9, ay + ny + (bx - ax) / length * 0.9, 0.02,
          bx + nx + (by - ay) / length * 0.9, by + ny - (bx - ax) / length * 0.9, 0.02,
          bx - nx + (by - ay) / length * 0.9, by - ny - (bx - ax) / length * 0.9, 0.02);
      }
      context.fillStyle = fade(context, camera, 'rgba(255,255,255,0.34)', ['rgba(120,96,60,0.3)', 'rgba(90,70,40,0.22)']);
      context.fill();
      for (let i = 2; i < cut.length - 2; i += 3) {
        const [x, y] = cut[i];
        glowDot(context, camera, x + Math.sin(i * 1.3) * 1.1, y + Math.cos(i * 0.9) * 0.9, 0.05, 0.3, 'rgba(255,255,255,0.5)');
      }
      marker(context, camera, cut[3][0], cut[3][1], '#ffd23c');
      return;
    }
    // Low tide: the reef wakes up in cyan light.
    cutBand(context, camera, 4.5, 'rgba(0,190,210,0.22)');
    cutBand(context, camera, 3.95, '#083e5c');
    cutBand(context, camera, 3.35, '#0a7fa0');
    cutBand(context, camera, 2.45, '#10b8c4');
    cutBand(context, camera, 1.55 + 0.16 * Math.sin(time * 2.4), '#3cf0d8');
    cutBand(context, camera, 0.72 + 0.1 * Math.sin(time * 3.1 + 0.8), '#d8fff4');
    // Boost rings arching over the trail, pulsing in sequence.
    const length = cut.length;
    for (const [share, hue, tilt] of [[0.2, '#4cf6e6', 0.18], [0.4, '#7ef8ff', -0.14], [0.6, '#4cf6e6', 0.16], [0.8, '#7ef8ff', -0.12]]) {
      const i = Math.round(share * (length - 1));
      const a = cut[Math.max(0, i - 1)];
      const b = cut[Math.min(length - 1, i + 1)];
      const fx = b[0] - a[0];
      const fy = b[1] - a[1];
      const fl = Math.hypot(fx, fy) || 1;
      const px = -fy / fl;
      const py = fx / fl;
      const pulse = 0.85 + 0.15 * Math.sin(time * 5 - share * 9);
      const ring = [];
      let visible = true;
      for (let k = 0; k < 18; k += 1) {
        const angle = (k / 18) * Math.PI * 2;
        const across = Math.cos(angle) * 2.7 * pulse;
        const up = 1.55 * pulse + Math.sin(angle) * 1.55 * pulse + 0.5;
        const wx = cut[i][0] + (px * Math.cos(tilt) - fx / fl * Math.sin(tilt)) * across;
        const wy = cut[i][1] + (py * Math.cos(tilt) - fy / fl * Math.sin(tilt)) * across;
        if (!camera.project(wx, wy, up)) visible = false;
        else ring.push([camera.spot.x, camera.spot.y]);
      }
      if (!visible) continue;
      context.beginPath();
      ring.forEach(([rx, ry], k) => (k === 0 ? context.moveTo(rx, ry) : context.lineTo(rx, ry)));
      context.closePath();
      context.strokeStyle = hue;
      context.lineJoin = 'round';
      context.globalAlpha = 0.3;
      context.lineWidth = 8;
      context.stroke();
      context.globalAlpha = 0.92;
      context.lineWidth = 3.2;
      context.stroke();
      context.globalAlpha = 1;
    }
    // Manta shapes gliding under the surface and drifting points of reef light.
    for (let m = 0; m < 2; m += 1) {
      const along = ((time * 0.11 + m * 0.5) % 1) * (length - 6) + 2;
      const i = Math.floor(along);
      const [ax, ay] = cut[i];
      const [bx, by] = cut[i + 1];
      const fx = bx - ax;
      const fy = by - ay;
      const fl = Math.hypot(fx, fy) || 1;
      const side = m === 0 ? 1.6 : -1.7;
      const cx = ax + (-fy / fl) * side;
      const cy = ay + (fx / fl) * side;
      const span = 1.7 + 0.2 * Math.sin(time * 3 + m * 2);
      for (const wing of [-1, 1]) {
        camera.addQuad(context, cx + (fx / fl) * 0.9, cy + (fy / fl) * 0.9, 0.12,
          cx - (fx / fl) * 0.9, cy - (fy / fl) * 0.9, 0.12,
          cx - (fx / fl) * 0.2 + (-fy / fl) * wing * span, cy - (fy / fl) * 0.2 + (fx / fl) * wing * span, 0.12,
          cx + (fx / fl) * 0.35 + (-fy / fl) * wing * span * 0.8, cy + (fy / fl) * 0.35 + (fx / fl) * wing * span * 0.8, 0.12);
      }
      context.fillStyle = 'rgba(150,255,246,0.72)';
      context.fill();
    }
    for (let i = 1; i < length - 1; i += 1) {
      const shimmer = Math.sin(time * 4 + i * 1.9);
      if (shimmer < 0.1) continue;
      const [x, y] = cut[i];
      const across = Math.sin(i * 2.3) * 2.4;
      const a = cut[Math.max(0, i - 1)];
      const b = cut[Math.min(length - 1, i + 1)];
      const fl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      glowDot(context, camera, x + (-(b[1] - a[1]) / fl) * across, y + ((b[0] - a[0]) / fl) * across, 0.2 + 0.5 * shimmer, 0.18 + 0.2 * shimmer, `rgba(190,255,246,${0.35 + 0.55 * shimmer})`);
    }
    marker(context, camera, cut[2][0], cut[2][1], '#38f5d2');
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

  /** The chequered line and twelve numbered boxes behind it. */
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
    // The reef shortcut pad is a glowing cyan pad that only powers up once the low tide opens the cut.
    const reefPad = pad.tide !== undefined;
    if (reefPad) {
      if (course.tide !== TIDE.LOW) return;
      plate(pad.half + 0.85, pad.length / 2 + 0.8, `rgba(80,255,225,${0.2 + pulse * 0.16})`);
      plate(pad.half + 0.4, pad.length / 2 + 0.35, `rgba(150,255,240,${0.42 + pulse * 0.22})`);
      plate(pad.half, pad.length / 2, '#0a8fa8');
      plate(pad.half - 0.22, pad.length / 2 - 0.22, '#16d6d0');
    } else {
      plate(pad.half + 0.75, pad.length / 2 + 0.7, `rgba(255,214,60,${0.2 + pulse * 0.14})`);
      plate(pad.half + 0.35, pad.length / 2 + 0.3, `rgba(255,236,130,${0.42 + pulse * 0.2})`);
      plate(pad.half, pad.length / 2, '#ff5a1f');
      plate(pad.half - 0.22, pad.length / 2 - 0.22, '#ff8c1a');
    }
    const run = (time * 2.4) % 1;
    for (let i = -1; i < 4; i += 1) {
      const start = -pad.length / 2 + 0.3 + (i + run) * 1.4;
      if (start < -pad.length / 2 + 0.2 || start + 1.35 > pad.length / 2) continue;
      context.beginPath();
      for (const side of [-1, 1]) {
        camera.addQuad(context, ...corner(start, side * (pad.half - 0.4)), ...corner(start + 0.62, side * (pad.half - 0.4)), ...corner(start + 1.35, 0), ...corner(start + 0.73, 0));
      }
      context.fillStyle = reefPad ? (i % 2 === 0 ? '#e8fffb' : '#8ff8ea') : (i % 2 === 0 ? '#fff7c9' : '#ffe14a');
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
    drawShortcut(context, camera, time);
    drawRoad(context, camera);
    drawStartGrid(context, camera);
    for (const pad of course.pads) if (!pad.z) drawPad(context, camera, pad, time);
    drawTyreMarks(context, camera, time);
  }

  return { draw, drawPad, addTyreMark, clearMarks: () => { marks.length = 0; } };
}
