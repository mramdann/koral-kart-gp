// Procedural ground textures, painted once at boot: seamless tiles of asphalt grain, grass blades,
// rippled sand, sunlit water and wood grain. Each comes with half-size copies for the distance.
import { seededRandom } from '../random.js';

export function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** A tile with its smaller copies, and a pattern of each: { size, metres, levels }. */
function withLevels(tile, metres) {
  const levels = [];
  let current = tile;
  while (current.width >= 32) {
    const context = current.getContext('2d');
    levels.push({ canvas: current, pattern: context.createPattern(current, 'repeat'), perPixel: metres / current.width });
    const half = makeCanvas(current.width / 2, current.height / 2);
    const halfContext = half.getContext('2d');
    halfContext.imageSmoothingQuality = 'high';
    halfContext.drawImage(current, 0, 0, half.width, half.height);
    current = half;
  }
  return { metres, levels };
}

/** Run `paint` for a mark and for its copies over the tile's edges, so the tile repeats cleanly. */
function wrapped(context, size, x, y, reach, paint) {
  for (const ox of [0, -size, size]) {
    for (const oy of [0, -size, size]) {
      if (x + ox < -reach || x + ox > size + reach || y + oy < -reach || y + oy > size + reach) continue;
      context.save();
      context.translate(x + ox, y + oy);
      paint();
      context.restore();
    }
  }
}

function asphaltTile(random) {
  const size = 512;
  const tile = makeCanvas(size, size);
  const context = tile.getContext('2d');
  const image = context.createImageData(size, size);
  for (let i = 0; i < size * size; i += 1) {
    const grain = random();
    const bright = grain > 0.5;
    image.data[i * 4] = bright ? 255 : 14;
    image.data[i * 4 + 1] = bright ? 250 : 16;
    image.data[i * 4 + 2] = bright ? 240 : 34;
    image.data[i * 4 + 3] = Math.abs(grain - 0.5) ** 2 * (bright ? 190 : 250);
  }
  context.putImageData(image, 0, 0);
  for (let i = 0; i < 1500; i += 1) {
    context.fillStyle = random() < 0.5 ? `rgba(255,246,230,${0.12 + random() * 0.3})` : `rgba(12,16,34,${0.14 + random() * 0.3})`;
    context.beginPath();
    context.ellipse(random() * size, random() * size, 0.8 + random() * 1.7, 0.7 + random() * 1.2, random() * 3, 0, 7);
    context.fill();
  }
  for (let i = 0; i < 26; i += 1) {
    const shade = random() < 0.5 ? '255,244,224' : '18,22,44';
    const reach = 40 + random() * 60;
    wrapped(context, size, random() * size, random() * size, reach, () => {
      const glow = context.createRadialGradient(0, 0, 0, 0, 0, reach);
      glow.addColorStop(0, `rgba(${shade},0.10)`);
      glow.addColorStop(1, `rgba(${shade},0)`);
      context.fillStyle = glow;
      context.fillRect(-reach, -reach, reach * 2, reach * 2);
    });
  }
  return withLevels(tile, 7);
}

function grassTile(random) {
  const size = 512;
  const tile = makeCanvas(size, size);
  const context = tile.getContext('2d');
  for (let i = 0; i < 34; i += 1) {
    const reach = 50 + random() * 70;
    const shade = random() < 0.5 ? '190,232,64' : '10,92,48';
    wrapped(context, size, random() * size, random() * size, reach, () => {
      const glow = context.createRadialGradient(0, 0, 0, 0, 0, reach);
      glow.addColorStop(0, `rgba(${shade},0.24)`);
      glow.addColorStop(1, `rgba(${shade},0)`);
      context.fillStyle = glow;
      context.fillRect(-reach, -reach, reach * 2, reach * 2);
    });
  }
  context.lineCap = 'round';
  for (let i = 0; i < 5200; i += 1) {
    const length = 6 + random() * 15;
    const angle = random() * Math.PI * 2;
    const colors = ['rgba(8,84,42,0.4)', 'rgba(20,120,48,0.42)', 'rgba(170,232,80,0.4)', 'rgba(226,250,130,0.3)'];
    context.strokeStyle = random.pick(colors);
    context.lineWidth = 1 + random() * 1.6;
    wrapped(context, size, random() * size, random() * size, 24, () => {
      context.beginPath();
      context.moveTo(0, 0);
      context.quadraticCurveTo(Math.cos(angle) * length * 0.5 + 2, Math.sin(angle) * length * 0.5, Math.cos(angle + 0.4) * length, Math.sin(angle + 0.4) * length);
      context.stroke();
    });
  }
  return withLevels(tile, 6.5);
}

function sandTile(random) {
  const size = 512;
  const tile = makeCanvas(size, size);
  const context = tile.getContext('2d');
  const image = context.createImageData(size, size);
  const turn = (Math.PI * 2) / size;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const wander = Math.sin(x * turn * 2 + Math.sin(y * turn * 3) * 1.6) * 2.4 + Math.sin(x * turn * 5) * 0.8;
      const ripple = Math.sin(y * turn * 15 + wander);
      const patch = 0.45 + 0.55 * Math.sin(x * turn * 3 + 1) * Math.sin(y * turn * 2 + 2);
      const value = ripple * 34 * Math.max(0.15, patch) + (random() - 0.5) * 58;
      const i = (y * size + x) * 4;
      image.data[i] = value > 0 ? 255 : 132;
      image.data[i + 1] = value > 0 ? 250 : 84;
      image.data[i + 2] = value > 0 ? 222 : 30;
      image.data[i + 3] = Math.min(150, Math.abs(value) * 1.75);
    }
  }
  context.putImageData(image, 0, 0);
  for (let i = 0; i < 260; i += 1) {
    context.fillStyle = random.pick(['rgba(120,76,34,0.45)', 'rgba(255,255,246,0.7)', 'rgba(224,120,92,0.5)']);
    context.beginPath();
    context.ellipse(random() * size, random() * size, 1 + random() * 2.2, 0.8 + random() * 1.4, random() * 3, 0, 7);
    context.fill();
  }
  return withLevels(tile, 9);
}

/** The bright net sunlight throws on shallow water: ridges between scattered cells. */
function causticTile(random) {
  const size = 256;
  const tile = makeCanvas(size, size);
  const context = tile.getContext('2d');
  const image = context.createImageData(size, size);
  const seeds = Array.from({ length: 26 }, () => [random() * size, random() * size]);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let first = 1e9;
      let second = 1e9;
      for (const [sx, sy] of seeds) {
        let dx = Math.abs(sx - x);
        let dy = Math.abs(sy - y);
        if (dx > size / 2) dx = size - dx;
        if (dy > size / 2) dy = size - dy;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < first) {
          second = first;
          first = distance;
        } else if (distance < second) second = distance;
      }
      const ridge = Math.max(0, 1 - (second - first) / 8.5);
      const i = (y * size + x) * 4;
      image.data[i] = 236;
      image.data[i + 1] = 255;
      image.data[i + 2] = 250;
      image.data[i + 3] = ridge * ridge * 215;
    }
  }
  context.putImageData(image, 0, 0);
  return withLevels(tile, 11);
}

/** Long wood grain with knots, laid along x: drawn over every bridge plank that is near. */
function woodGrain(random) {
  const canvas = makeCanvas(512, 64);
  const context = canvas.getContext('2d');
  for (let i = 0; i < 70; i += 1) {
    const y = random() * 64;
    context.strokeStyle = random() < 0.62 ? `rgba(66,32,10,${0.1 + random() * 0.28})` : `rgba(255,226,170,${0.08 + random() * 0.22})`;
    context.lineWidth = 0.6 + random() * 1.8;
    context.beginPath();
    context.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) context.lineTo(x, y + Math.sin(x * 0.02 + i) * 3 + (random() - 0.5) * 2);
    context.stroke();
  }
  for (let i = 0; i < 5; i += 1) {
    const x = random() * 512;
    const y = 12 + random() * 40;
    for (let ring = 4; ring > 0; ring -= 1) {
      context.strokeStyle = 'rgba(60,28,10,0.4)';
      context.lineWidth = 1.1;
      context.beginPath();
      context.ellipse(x, y, ring * 4.2, ring * 2, 0, 0, 7);
      context.stroke();
    }
  }
  for (const x of [14, 256, 498]) {
    for (const y of [16, 48]) {
      context.fillStyle = 'rgba(40,24,16,0.75)';
      context.beginPath();
      context.arc(x, y, 3, 0, 7);
      context.fill();
      context.fillStyle = 'rgba(255,240,214,0.55)';
      context.beginPath();
      context.arc(x - 0.8, y - 0.8, 1.1, 0, 7);
      context.fill();
    }
  }
  return canvas;
}

export function createTextures() {
  const random = seededRandom(77);
  return {
    asphalt: asphaltTile(random),
    grass: grassTile(random),
    sand: sandTile(random),
    caustic: causticTile(random),
    wood: woodGrain(random),
  };
}

/**
 * Lay a tile over the ground inside the current clip. The screen is cut into thin bands and columns,
 * each filled with the tile under the best affine fit to the true perspective at its centre.
 */
export function layGroundTexture(context, camera, texture, { alpha = 1, reach = 90, shiftX = 0, shiftY = 0, stretch = 1 } = {}) {
  const { width, height, focal, cosPitch, sinPitch, cosYaw, sinYaw } = camera;
  const drop = camera.z;
  const columns = camera.sparing ? 4 : 6;
  const [finest, coarsest, share] = camera.sparing ? [6, 48, 0.17] : [3, 34, 0.1];
  const step = Math.ceil(width / columns);
  let top = Math.max(0, Math.floor(camera.horizon + (focal * drop) / (reach * cosPitch * cosPitch) + 1));
  while (top < height) {
    const below = Math.max(finest, Math.min(coarsest, Math.floor((top - camera.horizon) * share)));
    const bottom = Math.min(height, top + below);
    const middle = (top + bottom) / 2;
    // The ground distance whose image falls on this row.
    const slope = (camera.centreY - middle) / focal;
    const forward = (drop * (cosPitch + slope * sinPitch)) / (sinPitch - slope * cosPitch);
    if (forward > 0) {
      const depth = forward * cosPitch + drop * sinPitch;
      const scale = focal / depth;
      const rowsPerMetre = (focal * drop) / (depth * depth);
      const wanted = 1 / (Math.sqrt(scale * rowsPerMetre) * stretch);
      let level = texture.levels[0];
      for (const candidate of texture.levels) if (candidate.perPixel <= wanted * 1.1) level = candidate;
      const fade = Math.min(1, ((reach - forward) / reach) * 2.2);
      const size = level.perPixel * stretch;
      context.globalAlpha = alpha * Math.max(0, fade);
      context.fillStyle = level.pattern;
      for (let column = 0; column < columns; column += 1) {
        const left = column * step;
        const centre = Math.min(width, left + step / 2);
        const right = (centre - camera.centreX) / scale;
        const worldX = camera.x + cosYaw * forward + sinYaw * right;
        const worldY = camera.y + sinYaw * forward - cosYaw * right;
        // Screen movement per metre east and per metre north, here.
        const slant = (-(centre - camera.centreX) * cosPitch) / depth;
        const ex = sinYaw * scale + cosYaw * slant;
        const ey = -cosYaw * rowsPerMetre;
        const nx = -cosYaw * scale + sinYaw * slant;
        const ny = -sinYaw * rowsPerMetre;
        const x = worldX - shiftX;
        const y = worldY - shiftY;
        level.pattern.setTransform(new DOMMatrix([ex * size, ey * size, nx * size, ny * size, centre - ex * x - nx * y, middle - ey * x - ny * y]));
        context.fillRect(left, top, step, bottom - top);
      }
    }
    top = bottom;
  }
  context.globalAlpha = 1;
}
