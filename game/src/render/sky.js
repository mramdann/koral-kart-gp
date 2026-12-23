// Everything beyond the reef: the island's own sky, the sun and its glow, banks of cumulus, blue islands on
// the horizon and hot-air balloons, painted once as a panorama and turned with the camera.
import { seededRandom, wrapAngle } from '../random.js';
import { washPicture } from '../art/palettes.js';
import { makeCanvas } from '../art/textures.js';

const PANORAMA_WIDTH = 4096;
const PANORAMA_HEIGHT = 460;
/** Where the light that shades karts and throws shadows comes from. */
export const SUN_BEARING = -2.25;

function paintCloud(context, random, x, base, width, height) {
  const puffs = [];
  const count = Math.round(12 + width / 16);
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const hump = Math.sin(Math.PI * t) ** 0.7;
    const radius = height * (0.2 + 0.32 * hump * (0.6 + random() * 0.6));
    puffs.push([x + (t - 0.5) * width, base - radius * 0.62 - hump * height * 0.42 * random(), radius]);
  }
  const layers = [['rgba(150,176,214,0.5)', 5, 1], ['rgba(226,236,250,0.92)', 0, 0.97], ['rgba(255,255,255,0.96)', -5, 0.8], ['rgba(255,250,232,1)', -9, 0.5]];
  for (const [color, lift, scale] of layers) {
    context.fillStyle = color;
    for (const [px, py, radius] of puffs) {
      for (const wrap of [-PANORAMA_WIDTH, 0, PANORAMA_WIDTH]) {
        context.beginPath();
        context.arc(px + wrap - (1 - scale) * radius * 0.4, py + lift * (height / 90) - (1 - scale) * radius * 0.45, radius * scale, 0, 7);
        context.fill();
      }
    }
  }
}

/** A mountainous island in haze: lit left faces, shaded right ones, a green skirt and a pale beach. */
function paintIsland(context, random, x, width, height, haze) {
  const base = PANORAMA_HEIGHT;
  const mix = (r, g, b) => `rgb(${Math.round(r + (150 - r) * haze)},${Math.round(g + (205 - g) * haze)},${Math.round(b + (232 - b) * haze)})`;
  const peaks = [];
  for (let i = 0; i <= 16; i += 1) {
    const t = i / 16;
    peaks.push([x + (t - 0.5) * width, base - height * Math.sin(Math.PI * t) ** 1.35 * (0.72 + 0.28 * Math.cos(i * 2.1) + random() * 0.14)]);
  }
  context.fillStyle = mix(38, 118, 112);
  context.beginPath();
  context.moveTo(x - width / 2, base);
  for (const [px, py] of peaks) context.lineTo(px, py);
  context.lineTo(x + width / 2, base);
  context.fill();
  for (let i = 1; i < 16; i += 1) {
    const [px, py] = peaks[i];
    const lit = i % 2 === 0;
    context.fillStyle = lit ? mix(120, 190, 110) : mix(24, 88, 104);
    context.beginPath();
    context.moveTo(px, py);
    context.lineTo(peaks[i + (lit ? -1 : 1)][0], peaks[i + (lit ? -1 : 1)][1]);
    context.lineTo(px + (lit ? -0.4 : 0.5) * (width / 16), base);
    context.lineTo(px, base);
    context.fill();
  }
  // Lower spurs in front of the peaks, then the jungle at their feet.
  for (let i = 0; i < 22; i += 1) {
    const t = 0.06 + (i / 21) * 0.88;
    const px = x + (t - 0.5) * width;
    const tall = height * Math.sin(Math.PI * t) * (0.24 + random() * 0.3);
    const half = width * (0.03 + random() * 0.035);
    context.fillStyle = mix(96, 172, 98);
    context.beginPath();
    context.moveTo(px - half, base);
    context.lineTo(px, base - tall);
    context.lineTo(px + half * 0.25, base);
    context.fill();
    context.fillStyle = mix(30, 104, 96);
    context.beginPath();
    context.moveTo(px + half * 0.25, base);
    context.lineTo(px, base - tall);
    context.lineTo(px + half, base);
    context.fill();
  }
  for (let i = 0; i < 60; i += 1) {
    const t = i / 59;
    context.fillStyle = i % 3 === 0 ? mix(70, 150, 74) : mix(40, 122, 74);
    context.beginPath();
    context.arc(x + (t - 0.5) * width * 1.02, base - 1, 3 + random() * height * 0.07 * Math.sin(Math.PI * (0.1 + 0.8 * t)), 0, 7);
    context.fill();
  }
  context.fillStyle = mix(250, 226, 170);
  context.beginPath();
  context.ellipse(x, base, width * 0.56, 5, 0, Math.PI, 0);
  context.fill();
}

/** Pulau Bara's smoking cone, lava running down its flanks. */
function paintVolcano(context, random, x) {
  const base = PANORAMA_HEIGHT;
  const [wide, tall] = [330, 236];
  const smoke = [[0, 0, 26], [16, -26, 34], [44, -52, 42], [84, -74, 48], [132, -92, 52], [188, -102, 50], [240, -108, 40]];
  for (const [color, scale] of [['rgba(70,30,74,0.9)', 1.12], ['rgba(140,60,90,0.9)', 0.92], ['rgba(255,140,96,0.55)', 0.6]]) {
    context.fillStyle = color;
    for (const [dx, dy, radius] of smoke) {
      context.beginPath();
      context.arc(x + dx, base - tall - 14 + dy, radius * scale, 0, 7);
      context.fill();
    }
  }
  const side = (t) => tall * (1 - t) ** 1.75;
  context.fillStyle = '#4a1f52';
  context.beginPath();
  for (let i = -20; i <= 20; i += 1) context.lineTo(x + Math.sign(i) * (22 + (Math.abs(i) / 20) * wide), base - side(Math.abs(i) / 20) + (random() - 0.5) * 5);
  context.fill();
  context.fillStyle = 'rgba(255,120,80,0.35)';
  context.beginPath();
  context.moveTo(x + 6, base - tall);
  for (let i = 0; i <= 20; i += 1) context.lineTo(x + 22 + (i / 20) * wide, base - side(i / 20));
  context.lineTo(x + wide * 0.35, base);
  context.fill();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const [lean, reach, width] of [[-0.34, 0.72, 9], [0.1, 0.9, 12], [0.5, 0.6, 8]]) {
    for (const [color, scale] of [['rgba(255,70,20,0.45)', 2.4], ['#ff5a1c', 1], ['#ffe06a', 0.42]]) {
      context.strokeStyle = color;
      context.lineWidth = width * scale;
      context.beginPath();
      for (let i = 0; i <= 12; i += 1) {
        const t = (i / 12) * reach;
        context.lineTo(x + lean * wide * t * 0.9 + Math.sin(i * 1.9 + lean * 9) * 6, base - tall + 2 + (tall - side(t * Math.max(0.35, Math.abs(lean)) * 1.1)) + t * tall * 0.42);
      }
      context.stroke();
    }
  }
  const mouth = context.createRadialGradient(x, base - tall, 0, x, base - tall, 74);
  mouth.addColorStop(0, 'rgba(255,240,150,1)');
  mouth.addColorStop(0.25, 'rgba(255,140,40,0.85)');
  mouth.addColorStop(1, 'rgba(255,90,30,0)');
  context.fillStyle = mouth;
  context.fillRect(x - 80, base - tall - 80, 160, 160);
}

export function createSky(sprites, palette) {
  const panorama = makeCanvas(PANORAMA_WIDTH, PANORAMA_HEIGHT);
  const context = panorama.getContext('2d');
  const random = seededRandom(314);
  for (let i = 0; i < 15; i += 1) paintCloud(context, random, (i + random() * 0.6) * (PANORAMA_WIDTH / 15), 396 - random() * 40, 150 + random() * 190, 44 + random() * 40);
  for (let i = 0; i < 11; i += 1) paintCloud(context, random, (i + random() * 0.7) * (PANORAMA_WIDTH / 11), 280 - random() * 120, 220 + random() * 260, 80 + random() * 70);
  for (const [bearing, width, height, haze] of [[0.02, 470, 128, 0.34], [0.5, 230, 54, 0.55], [1.25, 380, 96, 0.4], [1.9, 210, 48, 0.55], [2.75, 520, 142, 0.3], [-2.75, 240, 56, 0.5], [-1.2, 330, 84, 0.42], [-0.55, 220, 50, 0.55]]) {
    const x = (((-bearing / (Math.PI * 2)) % 1) + 1) % 1 * PANORAMA_WIDTH;
    for (const wrap of [-PANORAMA_WIDTH, 0, PANORAMA_WIDTH]) if (Math.abs(x + wrap - PANORAMA_WIDTH / 2) < PANORAMA_WIDTH) paintIsland(context, seededRandom(Math.round(bearing * 100)), x + wrap, width, height, haze);
  }
  washPicture(panorama, palette.skyWash);
  if (palette.volcano) paintVolcano(context, seededRandom(6), (((-0.02 / (Math.PI * 2)) % 1) + 1) % 1 * PANORAMA_WIDTH - 60);
  const stars = Array.from({ length: palette.stars ? 420 : 0 }, () => [random() * Math.PI * 2 - Math.PI, 0.06 + random() * 0.9, 0.6 + random() * 1.5, random() * 6.28]);
  const lanterns = Array.from({ length: palette.skyLanterns ? 90 : 0 }, () => [random() * Math.PI * 2 - Math.PI, 0.07 + random() ** 1.4 * 0.5, 0.35 + random() * 0.9, random() * 6.28]);
  const balloons = palette.skyLanterns ? [] : [[0.24, 0.24, 0, 1], [-0.3, 0.3, 1, 0.75], [1.05, 0.26, 2, 0.9], [2.95, 0.25, 0, 1], [-2.72, 0.3, 2, 0.7], [1.75, 0.3, 1, 0.8], [-1.35, 0.24, 0, 0.8]];

  function drawSun(target, camera) {
    const turn = wrapAngle(palette.sun.bearing - camera.yaw);
    if (Math.abs(turn) > 1.25) return;
    const x = camera.centreX - Math.tan(turn) * camera.focal;
    const y = camera.horizon - palette.sun.height * camera.focal;
    const reach = camera.height * 0.85;
    const glow = target.createRadialGradient(x, y, 0, x, y, reach);
    glow.addColorStop(0, `rgba(${palette.sun.core},1)`);
    glow.addColorStop(0.05, `rgba(${palette.sun.core},0.98)`);
    glow.addColorStop(0.09, `rgba(${palette.sun.glow},0.6)`);
    glow.addColorStop(0.35, `rgba(${palette.sun.glow},${palette.sun.strength})`);
    glow.addColorStop(1, `rgba(${palette.sun.glow},0)`);
    target.fillStyle = glow;
    target.fillRect(0, 0, camera.width, camera.height);
    if (palette.sun.disc === 0) return;
    target.fillStyle = `rgb(${palette.sun.core})`;
    target.beginPath();
    target.arc(x, y, palette.sun.disc * camera.focal, 0, 7);
    target.fill();
  }

  function drawStars(target, camera, time) {
    target.fillStyle = '#ffffff';
    for (const [bearing, height, size, phase] of stars) {
      const turn = wrapAngle(bearing - camera.yaw);
      if (Math.abs(turn) > 1.1) continue;
      target.globalAlpha = 0.55 + 0.45 * Math.sin(time * 1.7 + phase);
      target.fillRect(camera.centreX - Math.tan(turn) * camera.focal, camera.horizon - height * camera.focal, size * 1.6, size * 1.6);
    }
    target.globalAlpha = 1;
  }

  /** Paper lanterns let go into the night, rising slowly over the festival. */
  function drawSkyLanterns(target, camera, time) {
    for (const [bearing, height, size, phase] of lanterns) {
      const turn = wrapAngle(bearing + Math.sin(time * 0.05 + phase) * 0.03 - camera.yaw);
      if (Math.abs(turn) > 1.1) continue;
      const tall = camera.focal * 0.034 * size;
      const x = camera.centreX - Math.tan(turn) * camera.focal;
      const y = camera.horizon - (height + Math.sin(time * 0.2 + phase) * 0.008) * camera.focal;
      const glow = target.createRadialGradient(x, y, 0, x, y, tall * 1.7);
      glow.addColorStop(0, 'rgba(255,190,90,0.7)');
      glow.addColorStop(1, 'rgba(255,130,50,0)');
      target.fillStyle = glow;
      target.fillRect(x - tall * 1.7, y - tall * 1.7, tall * 3.4, tall * 3.4);
      const paper = target.createLinearGradient(0, y - tall / 2, 0, y + tall / 2);
      paper.addColorStop(0, '#ff8a3a');
      paper.addColorStop(1, '#fff3b0');
      target.fillStyle = paper;
      target.beginPath();
      target.roundRect(x - tall * 0.34, y - tall / 2, tall * 0.68, tall, tall * 0.2);
      target.fill();
    }
  }

  function draw(target, camera, time) {
    const { width, horizon, focal, yaw } = camera;
    const top = Math.max(1, Math.ceil(horizon) + 1);
    const air = target.createLinearGradient(0, horizon - focal * 0.75, 0, horizon);
    air.addColorStop(0, palette.air[0]);
    air.addColorStop(0.45, palette.air[1]);
    air.addColorStop(0.78, palette.air[2]);
    air.addColorStop(1, palette.air[3]);
    target.fillStyle = air;
    target.fillRect(0, 0, width, top);
    drawStars(target, camera, time);
    drawSun(target, camera);
    // The panorama covers the full circle; draw the slice in view, twice when it wraps.
    const scale = (focal * Math.PI * 2) / PANORAMA_WIDTH;
    const span = PANORAMA_WIDTH * scale;
    let left = camera.centreX - ((((-yaw / (Math.PI * 2)) % 1) + 1) % 1) * span;
    while (left > 0) left -= span;
    for (; left < width; left += span) target.drawImage(panorama, left, horizon - PANORAMA_HEIGHT * scale + 1, span, PANORAMA_HEIGHT * scale);
    drawSkyLanterns(target, camera, time);
    for (const [bearing, height, variant, size] of balloons) {
      const turn = wrapAngle(bearing + Math.sin(time * 0.03 + bearing) * 0.02 - yaw);
      if (Math.abs(turn) > 1.1) continue;
      const picture = sprites.balloon[variant];
      const tall = focal * 0.115 * size;
      const x = camera.centreX - Math.tan(turn) * focal;
      const y = horizon - height * focal + Math.sin(time * 0.5 + bearing * 5) * 3;
      target.drawImage(picture.levels[tall < 180 ? 1 : 0], x - (tall * picture.width) / picture.height / 2, y - tall / 2, (tall * picture.width) / picture.height, tall);
    }
  }

  return { draw };
}
