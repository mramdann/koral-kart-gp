// Island scenery painted once at boot with canvas strokes: palms, reef coral, parasols, fans, huts,
// the lighthouse, boats and small beach life. Light always falls from the upper left.
import { seededRandom } from '../random.js';
import { washPicture } from './palettes.js';
import { makeCanvas } from './textures.js';

const TAU = Math.PI * 2;

/** A finished picture with smaller copies for the distance; `ax`, `ay` mark where it stands. */
function sprite(width, height, paint, ax = 0.5, ay = 0.985) {
  let canvas = makeCanvas(width, height);
  paint(canvas.getContext('2d'));
  const levels = [canvas];
  while (canvas.width > 40) {
    const half = makeCanvas(Math.ceil(canvas.width / 2), Math.ceil(canvas.height / 2));
    const context = half.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(canvas, 0, 0, half.width, half.height);
    levels.push(half);
    canvas = half;
  }
  return { width, height, levels, ax, ay };
}

function ellipse(context, x, y, rx, ry, color, turn = 0) {
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), turn, 0, TAU);
  context.fill();
}

function shape(context, color, points) {
  context.fillStyle = color;
  context.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  context.closePath();
  context.fill();
}

function sideLight(context, x0, x1, light, middle, dark) {
  const gradient = context.createLinearGradient(x0, 0, x1, 0);
  gradient.addColorStop(0, light);
  gradient.addColorStop(0.45, middle);
  gradient.addColorStop(1, dark);
  return gradient;
}

// ---- palms ----

function paintFrond(context, random, cx, cy, angle, length, droop, tones) {
  const tipX = cx + Math.cos(angle) * length;
  const tipY = cy + Math.sin(angle) * length * 0.62 + droop;
  const bendX = cx + Math.cos(angle) * length * 0.55;
  const bendY = cy + Math.sin(angle) * length * 0.62 - length * 0.2;
  const at = (t) => {
    const u = 1 - t;
    return [u * u * cx + 2 * u * t * bendX + t * t * tipX, u * u * cy + 2 * u * t * bendY + t * t * tipY];
  };
  for (let i = 30; i >= 2; i -= 1) {
    const t = i / 30;
    const [x, y] = at(t);
    const [px, py] = at(t - 0.03);
    const along = Math.atan2(y - py, x - px);
    const reach = (22 + 66 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)) ** 0.8) * (length / 270);
    for (const side of [-1, 1]) {
      const spread = 1.12 - t * 0.62;
      const way = along + side * spread;
      const ex = x + Math.cos(way) * reach;
      const ey = y + Math.sin(way) * reach * 0.86 + reach * 0.36;
      const facing = Math.sin(way) * 0.5 + Math.cos(way) * 0.3 + (random() - 0.5) * 0.5;
      context.fillStyle = facing < -0.2 ? tones[0] : facing < 0.25 ? tones[1] : tones[2];
      const width = 4.6 * (length / 270);
      context.beginPath();
      context.moveTo(x - Math.sin(way) * width, y + Math.cos(way) * width);
      context.quadraticCurveTo((x + ex) / 2 + 2, (y + ey) / 2 - reach * 0.12 - width, ex, ey);
      context.quadraticCurveTo((x + ex) / 2, (y + ey) / 2 - reach * 0.06 + width, x + Math.sin(way) * width, y - Math.cos(way) * width);
      context.fill();
    }
  }
  context.strokeStyle = tones[3];
  context.lineWidth = 5 * (length / 270);
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(cx, cy);
  context.quadraticCurveTo(bendX, bendY, tipX, tipY);
  context.stroke();
}

function palm(seed, lean) {
  return sprite(720, 860, (context) => {
    const random = seededRandom(seed);
    const baseX = 360;
    const baseY = 846;
    const crownX = 360 + lean;
    const crownY = 270;
    const back = ['#2c8f4a', '#1d7440', '#135a37', '#4f8f3c'];
    const front = ['#b9e85a', '#58bd3f', '#2b9440', '#d9e27a'];
    const middle = ['#86d14a', '#3da63f', '#1f7f3d', '#a9cc5c'];
    for (let i = 0; i < 8; i += 1) paintFrond(context, random, crownX, crownY - 6, -Math.PI + (i / 7) * Math.PI + (random() - 0.5) * 0.24, 240 + random() * 40, 40 + random() * 60, back);
    // The trunk, ring by ring, curving up from a swollen foot.
    for (let i = 0; i <= 74; i += 1) {
      const t = i / 74;
      const x = baseX + lean * t ** 1.7;
      const y = baseY + (crownY - baseY) * t;
      const half = 21 - t * 8.5 + 13 * Math.max(0, 0.1 - t) * 10;
      context.fillStyle = sideLight(context, x - half, x + half, i % 3 === 0 ? '#c79a66' : '#eec48c', i % 3 === 0 ? '#9a6f45' : '#b98a58', '#5f3f2b');
      context.beginPath();
      context.ellipse(x, y, half, 6.4, 0, 0, TAU);
      context.fill();
    }
    for (const [dx, dy] of [[-20, 16], [16, 20], [-2, 30], [30, 4], [-34, 0]]) {
      ellipse(context, crownX + dx, crownY + dy, 17, 18, '#5a3518');
      ellipse(context, crownX + dx - 4, crownY + dy - 5, 9, 9, '#a06a35');
      ellipse(context, crownX + dx - 6, crownY + dy - 8, 3.4, 3.4, '#e0b27a');
    }
    for (const [angle, length, droop] of [[0.5, 230, 90], [2.64, 230, 90], [0.12, 285, 95], [3.02, 285, 95]]) paintFrond(context, random, crownX, crownY, angle + (random() - 0.5) * 0.2, length, droop + random() * 30, middle);
    for (let i = 0; i < 7; i += 1) paintFrond(context, random, crownX, crownY - 8, -Math.PI * 0.97 + (i / 6) * Math.PI * 0.94 + (random() - 0.5) * 0.2, 210 + random() * 50, 50 + random() * 50, front);
  });
}

// ---- reef ----

function branchCoral(context, random, x, y, angle, length, width, tones) {
  if (width < 3.4) {
    ellipse(context, x, y, width * 0.9, width * 0.9, tones[2]);
    return;
  }
  const ex = x + Math.cos(angle) * length;
  const ey = y + Math.sin(angle) * length;
  context.lineCap = 'round';
  for (const [color, scale, shift] of [[tones[0], 1.3, 1.6], [tones[1], 1, 0], [tones[2], 0.36, -width * 0.24]]) {
    context.strokeStyle = color;
    context.lineWidth = width * scale;
    context.beginPath();
    context.moveTo(x + shift, y);
    context.lineTo(ex + shift, ey);
    context.stroke();
  }
  const arms = random() < 0.35 ? 3 : 2;
  for (let i = 0; i < arms; i += 1) branchCoral(context, random, ex, ey, angle + (i - (arms - 1) / 2) * 0.72 + (random() - 0.5) * 0.3, length * (0.72 + random() * 0.14), width * 0.7, tones);
}

function rockLump(context, x, y, rx, ry, tones) {
  ellipse(context, x, y, rx, ry, tones[2]);
  ellipse(context, x - rx * 0.1, y - ry * 0.12, rx * 0.86, ry * 0.82, tones[1]);
  ellipse(context, x - rx * 0.26, y - ry * 0.34, rx * 0.52, ry * 0.42, tones[0]);
}

function brainCoral(context, x, y, r, tones) {
  rockLump(context, x, y, r, r * 0.84, tones);
  context.strokeStyle = tones[2];
  context.lineWidth = r * 0.07;
  for (let i = -3; i <= 3; i += 1) {
    context.beginPath();
    for (let t = -10; t <= 10; t += 1) {
      const px = x + (t / 10) * r * 0.82 * Math.sqrt(Math.max(0, 1 - (i / 4) ** 2));
      const py = y + (i / 4) * r * 0.68 + Math.sin(t * 1.5 + i * 2) * r * 0.07;
      if (t === -10) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.stroke();
  }
}

export function starShape(context, x, y, radius, turn = 0, points = 5, waist = 0.48) {
  context.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const reach = i % 2 === 0 ? radius : radius * waist;
    const angle = turn - Math.PI / 2 + (i * Math.PI) / points;
    context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  context.closePath();
}

function coralReef(seed, tones, other) {
  return sprite(440, 380, (context) => {
    const random = seededRandom(seed);
    const rock = ['#c9b8cf', '#8d7b9b', '#574a6b'];
    rockLump(context, 130, 320, 118, 62, rock);
    rockLump(context, 316, 324, 112, 58, rock);
    for (let i = 0; i < 4; i += 1) branchCoral(context, random, 120 + i * 26, 296, -Math.PI / 2 + (i - 1.5) * 0.34, 64, 24, tones);
    for (let i = 0; i < 3; i += 1) branchCoral(context, random, 292 + i * 26, 300, -Math.PI / 2 + (i - 1) * 0.36, 48, 18, other);
    rockLump(context, 218, 334, 96, 46, rock);
    brainCoral(context, 76, 314, 46, ['#ffe58a', '#f3b63a', '#b5741c']);
    brainCoral(context, 366, 326, 38, ['#a8f5d8', '#3cc9a4', '#1a7d72']);
    context.fillStyle = '#ff7a2f';
    starShape(context, 222, 328, 26, 0.3);
    context.fill();
    context.fillStyle = '#ffc07a';
    starShape(context, 220, 326, 13, 0.3);
    context.fill();
  }, 0.5, 0.965);
}

// ---- people ----

const SKINS = ['#f3c69a', '#c98d5e', '#8a5a3a', '#e0aa78', '#6e4630'];
const SHIRTS = ['#ff4a3a', '#1f6bff', '#ffc414', '#1fae4b', '#9a3df2', '#ffffff', '#ff7ab0', '#14c4c4', '#ff8a1f'];

function paintFan(context, random, x, foot, tall, armsUp) {
  const skin = random.pick(SKINS);
  const shirt = random.pick(SHIRTS);
  const u = tall / 100;
  context.lineCap = 'round';
  const limb = (color, width, points) => {
    context.strokeStyle = color;
    context.lineWidth = width * u;
    context.beginPath();
    points.forEach(([px, py], i) => (i === 0 ? context.moveTo(x + px * u, foot + py * u) : context.lineTo(x + px * u, foot + py * u)));
    context.stroke();
  };
  limb(skin, 8, [[-6, -34], [-8, -3]]);
  limb(skin, 8, [[6, -34], [8, -3]]);
  limb(random.pick(['#27406e', '#ffffff', '#e8663f', '#2b2b3f']), 13, [[-5, -38], [-6, -26]]);
  limb('#27406e', 13, [[5, -38], [6, -26]]);
  shape(context, shirt, [[-14, -68], [14, -68], [12, -36], [-12, -36]].map(([a, b]) => [x + a * u, foot + b * u]));
  shape(context, 'rgba(0,0,30,0.16)', [[3, -68], [14, -68], [12, -36], [4, -36]].map(([a, b]) => [x + a * u, foot + b * u]));
  if (armsUp) {
    limb(skin, 7, [[-13, -64], [-22, -82], [-18, -102]]);
    limb(skin, 7, [[13, -64], [23, -80], [21, -102]]);
  } else {
    limb(skin, 7, [[-13, -64], [-25, -70], [-24, -90]]);
    limb(skin, 7, [[13, -64], [20, -52], [16, -40]]);
  }
  if (random() < 0.36) {
    const color = random.pick(SHIRTS);
    limb('#fff6df', 2.4, [[-18, -96], [-20, -134]]);
    shape(context, color, [[-20, -134], [8, -128], [-20, -114]].map(([a, b]) => [x + a * u, foot + b * u]));
  }
  ellipse(context, x, foot - 80 * u, 11.5 * u, 12.5 * u, skin);
  const hair = random.pick(['#2a1a14', '#5a3218', '#d8a040', '#1d1d2a']);
  context.fillStyle = hair;
  context.beginPath();
  context.ellipse(x, foot - 84 * u, 12.6 * u, 10.5 * u, 0, Math.PI, TAU);
  context.fill();
  if (random() < 0.4) {
    ellipse(context, x, foot - 88 * u, 19 * u, 4.6 * u, '#f4d58a');
    ellipse(context, x, foot - 92 * u, 10.5 * u, 7 * u, '#ffe7a8');
  }
  context.strokeStyle = '#7a2a22';
  context.lineWidth = 2 * u;
  context.beginPath();
  context.arc(x, foot - 78 * u, 5 * u, 0.2, Math.PI - 0.2);
  context.stroke();
}

function fanGroup(seed) {
  return sprite(420, 300, (context) => {
    const random = seededRandom(seed);
    for (let i = 0; i < 5; i += 1) paintFan(context, random, 52 + i * 79 + (random() - 0.5) * 16, 282 - (i % 2) * 12, 168 + random() * 34, random() < 0.7);
    for (let i = 0; i < 4; i += 1) paintFan(context, random, 92 + i * 80 + (random() - 0.5) * 16, 296, 150 + random() * 26, random() < 0.6);
  });
}

/** Three packed tiers under a striped awning with bunting: one 8 metre bay of the grandstand. */
export function paintGrandstand(seed) {
  const canvas = makeCanvas(768, 512);
  const context = canvas.getContext('2d');
  const random = seededRandom(seed);
  context.fillStyle = '#3a2f57';
  context.fillRect(0, 70, 768, 442);
  for (let tier = 0; tier < 3; tier += 1) {
    const foot = 262 + tier * 98;
    context.fillStyle = ['#574a7e', '#6a5a93', '#7d6ba8'][tier];
    context.fillRect(0, foot - 20, 768, 120);
    for (let i = 0; i < 15; i += 1) paintFan(context, random, 26 + i * 51 + (random() - 0.5) * 14, foot + 12, 104 + random() * 18, random() < 0.62);
    context.fillStyle = tier === 2 ? '#ff5a45' : '#fff3df';
    context.fillRect(0, foot + 6, 768, tier === 2 ? 56 : 14);
    context.fillStyle = 'rgba(30,20,60,0.22)';
    context.fillRect(0, foot + 20, 768, 6);
  }
  context.font = '900 38px "Arial Black", Impact, sans-serif';
  context.textAlign = 'center';
  context.fillStyle = '#ffffff';
  context.fillText('KORAL KART GP', 384, 504);
  for (let i = 0; i < 12; i += 1) {
    context.fillStyle = i % 2 === 0 ? '#ff5a45' : '#fff6e6';
    context.fillRect(i * 64, 12, 64, 62);
    context.beginPath();
    context.arc(i * 64 + 32, 74, 32, 0, Math.PI);
    context.fill();
  }
  const shade = context.createLinearGradient(0, 74, 0, 170);
  shade.addColorStop(0, 'rgba(20,10,50,0.5)');
  shade.addColorStop(1, 'rgba(20,10,50,0)');
  context.fillStyle = shade;
  context.fillRect(0, 106, 768, 70);
  context.fillStyle = 'rgba(255,255,255,0.3)';
  context.fillRect(0, 12, 768, 10);
  for (const x of [6, 762]) {
    context.fillStyle = '#e9d9ff';
    context.fillRect(x - 6, 12, 12, 500);
  }
  return canvas;
}

export function paintAdvert(word, index) {
  const canvas = makeCanvas(768, 112);
  const context = canvas.getContext('2d');
  const [ground, ink] = [['#ff4a3a', '#ffffff'], ['#13265c', '#ffd23c'], ['#ffd23c', '#13265c'], ['#0fb5b8', '#ffffff'], ['#ffffff', '#ff4a3a'], ['#8a35e0', '#ffffff']][index % 6];
  context.fillStyle = ground;
  context.fillRect(0, 0, 768, 112);
  context.fillStyle = 'rgba(255,255,255,0.2)';
  context.fillRect(0, 0, 768, 12);
  context.fillStyle = 'rgba(0,0,30,0.2)';
  context.fillRect(0, 100, 768, 12);
  context.fillStyle = ink;
  context.font = 'italic 900 68px "Arial Black", Impact, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(word, 384, 60, 700);
  return canvas;
}

/** `lean` 1 points the arrows toward the end of the board, -1 toward its start. */
export function paintChevrons(lean) {
  const canvas = makeCanvas(768, 112);
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 768, 112);
  context.fillStyle = '#ff3b30';
  for (let i = -1; i < 8; i += 1) {
    const x = i * 110 + 20;
    const tip = 48 * lean;
    context.beginPath();
    [[x, 0], [x + 54, 0], [x + 54 + tip, 56], [x + 54, 112], [x, 112], [x + tip, 56]].forEach(([px, py]) => context.lineTo(px, py));
    context.fill();
  }
  return canvas;
}

// ---- beach ----

function parasol(colors, seed) {
  return sprite(420, 440, (context) => {
    const random = seededRandom(seed);
    ellipse(context, 214, 420, 150, 18, 'rgba(90,60,30,0.32)');
    shape(context, colors[0], [[36, 408], [176, 388], [214, 410], [70, 434]]);
    shape(context, '#ffffff', [[82, 402], [112, 397], [148, 421], [116, 427]]);
    // Deck chair.
    shape(context, '#fff4dc', [[262, 330], [292, 322], [352, 402], [326, 408]]);
    shape(context, colors[1], [[272, 332], [284, 328], [340, 404], [330, 406]]);
    context.strokeStyle = '#8a5a2c';
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(262, 422);
    context.lineTo(330, 366);
    context.moveTo(350, 424);
    context.lineTo(290, 350);
    context.stroke();
    context.strokeStyle = sideLight(context, 204, 216, '#fff7e4', '#d9c49a', '#8d744c');
    context.lineWidth = 11;
    context.beginPath();
    context.moveTo(210, 100);
    context.lineTo(210, 422);
    context.stroke();
    ellipse(context, 210, 176, 186, 38, '#5a3350');
    const rim = (t) => [210 - Math.cos(t * Math.PI) * 190, 176 + Math.sin(t * Math.PI) * 42];
    for (let i = 0; i < 8; i += 1) {
      const [ax, ay] = rim(i / 8);
      const [bx, by] = rim((i + 1) / 8);
      context.fillStyle = colors[i % 2];
      context.beginPath();
      context.moveTo(210, 26);
      context.quadraticCurveTo(210 + (ax - 210) * 0.78, 34 + (ay - 34) * 0.3, ax, ay);
      context.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 22, bx, by);
      context.quadraticCurveTo(210 + (bx - 210) * 0.78, 34 + (by - 34) * 0.3, 210, 26);
      context.fill();
    }
    const glow = context.createRadialGradient(130, 70, 10, 200, 130, 210);
    glow.addColorStop(0, 'rgba(255,255,240,0.5)');
    glow.addColorStop(0.5, 'rgba(255,255,240,0)');
    glow.addColorStop(1, 'rgba(60,10,60,0.34)');
    context.globalCompositeOperation = 'source-atop';
    context.fillStyle = glow;
    context.fillRect(0, 0, 420, 220);
    context.globalCompositeOperation = 'source-over';
    ellipse(context, 210, 24, 9, 9, '#ffd23c');
    ellipse(context, 60 + random() * 30, 418, 17, 15, '#ff7a3a');
    ellipse(context, 66, 412, 7, 5, '#ffe0a8');
  });
}

function surfboards(sets) {
  return sprite(260, 320, (context) => {
    ellipse(context, 130, 306, 112, 12, 'rgba(90,60,30,0.34)');
    sets.forEach(([base, stripe], i) => {
      const x = 58 + i * 72;
      const lean = (i - 1) * 0.11;
      context.save();
      context.translate(x, 306);
      context.rotate(lean);
      context.fillStyle = sideLight(context, -30, 30, '#ffffff', base, base);
      context.beginPath();
      context.moveTo(0, -292 + i * 14);
      context.bezierCurveTo(40, -230, 38, -60, 18, 0);
      context.lineTo(-18, 0);
      context.bezierCurveTo(-38, -60, -40, -230, 0, -292 + i * 14);
      context.fill();
      context.fillStyle = stripe;
      context.fillRect(-5, -270 + i * 14, 10, 268);
      context.fillRect(-32, -150, 64, 15);
      context.fillRect(-32, -122, 64, 7);
      context.restore();
    });
  });
}

function hut() {
  return sprite(620, 500, (context) => {
    const random = seededRandom(5);
    ellipse(context, 310, 482, 280, 17, 'rgba(60,40,20,0.36)');
    context.fillStyle = '#4b2c1f';
    context.fillRect(92, 230, 436, 240);
    for (let i = 0; i < 6; i += 1) {
      ellipse(context, 150 + i * 64, 300, 13, 24, ['#ff5a45', '#ffd23c', '#1fc7c0', '#ff7ab0', '#8fe04a', '#5aa8ff'][i]);
      context.fillStyle = '#7a5030';
      context.fillRect(128 + i * 64, 322, 46, 6);
    }
    context.fillStyle = sideLight(context, 80, 540, '#e2a25c', '#c07b3c', '#7d4824');
    context.fillRect(76, 372, 468, 100);
    for (let i = 0; i < 24; i += 1) {
      context.fillStyle = i % 2 === 0 ? 'rgba(70,34,12,0.32)' : 'rgba(255,226,170,0.16)';
      context.fillRect(76 + i * 19.5, 372, i % 2 === 0 ? 4 : 12, 100);
    }
    context.fillStyle = '#ffe2ad';
    context.fillRect(62, 358, 496, 19);
    for (const x of [78, 522]) {
      context.fillStyle = sideLight(context, x, x + 22, '#f7d79a', '#caa056', '#80602e');
      context.fillRect(x, 190, 22, 284);
    }
    // Thatch: straw over straw, darkest at the bottom of each course.
    for (let row = 0; row < 7; row += 1) {
      const y = 70 + row * 25;
      const half = 118 + row * 30;
      for (let i = 0; i < 88; i += 1) {
        const x = 310 - half + (i / 87) * half * 2 + (random() - 0.5) * 7;
        context.strokeStyle = random.pick(['#e9c46b', '#d0a04a', '#f7dd94', '#b3823a', '#97692c']);
        context.lineWidth = 5.5;
        context.beginPath();
        context.moveTo(x - (x - 310) * 0.09, y - 30);
        context.lineTo(x + (random() - 0.5) * 6, y + 34 + random() * 10);
        context.stroke();
      }
    }
    context.fillStyle = 'rgba(60,20,40,0.2)';
    context.beginPath();
    context.moveTo(310, 40);
    context.lineTo(640, 270);
    context.lineTo(400, 270);
    context.fill();
    shape(context, '#ff5a45', [[196, 332], [424, 332], [436, 366], [184, 366]]);
    context.fillStyle = '#ffffff';
    context.font = 'italic 900 27px "Arial Black", Impact, sans-serif';
    context.textAlign = 'center';
    context.fillText('KELAPA BAR', 310, 359);
  });
}

function lighthouse() {
  return sprite(330, 900, (context) => {
    const rock = ['#cdbfd6', '#917f9f', '#584a6c'];
    rockLump(context, 100, 862, 96, 44, rock);
    rockLump(context, 236, 868, 92, 40, rock);
    for (let i = 0; i < 7; i += 1) {
      const y0 = 850 - i * 88;
      const y1 = y0 - 88;
      const w0 = 78 - i * 5.4;
      const w1 = w0 - 5.4;
      const red = i % 2 === 1;
      context.fillStyle = sideLight(context, 165 - w0, 165 + w0, red ? '#ff7d68' : '#ffffff', red ? '#f0402f' : '#f3ece0', red ? '#9c1f2c' : '#a99fb6');
      context.beginPath();
      context.moveTo(165 - w0, y0);
      context.lineTo(165 - w1, y1);
      context.lineTo(165 + w1, y1);
      context.lineTo(165 + w0, y0);
      context.fill();
    }
    for (const [x, y] of [[152, 700], [170, 520], [156, 350]]) {
      context.fillStyle = '#27406e';
      context.beginPath();
      context.arc(x + 10, y, 11, Math.PI, 0);
      context.fillRect(x - 1, y, 22, 26);
      context.fill();
    }
    context.fillStyle = '#5a3018';
    context.beginPath();
    context.arc(165, 806, 23, Math.PI, 0);
    context.fillRect(142, 806, 46, 48);
    context.fill();
    context.fillStyle = sideLight(context, 90, 240, '#fff', '#d8d0e0', '#7f7492');
    context.fillRect(98, 218, 134, 20);
    context.strokeStyle = '#ffffff';
    context.lineWidth = 4;
    for (let x = 102; x <= 230; x += 16) {
      context.beginPath();
      context.moveTo(x, 218);
      context.lineTo(x, 186);
      context.stroke();
    }
    context.strokeRect(100, 184, 130, 4);
    const lamp = context.createLinearGradient(126, 0, 206, 0);
    lamp.addColorStop(0, '#fff8c2');
    lamp.addColorStop(0.5, '#ffd23c');
    lamp.addColorStop(1, '#e88b1a');
    context.fillStyle = lamp;
    context.fillRect(128, 128, 74, 90);
    context.fillStyle = '#f0402f';
    for (const x of [126, 160, 196]) context.fillRect(x, 124, 7, 94);
    context.fillStyle = sideLight(context, 112, 218, '#ff8a74', '#f0402f', '#8f1c2a');
    context.beginPath();
    context.moveTo(110, 128);
    context.quadraticCurveTo(165, 20, 220, 128);
    context.fill();
    ellipse(context, 165, 62, 8, 8, '#ffd23c');
  }, 0.5, 0.985);
}

function boat(colors) {
  return sprite(300, 360, (context) => {
    context.globalAlpha = 0.28;
    shape(context, colors[0], [[60, 326], [240, 326], [206, 356], [96, 356]]);
    context.globalAlpha = 1;
    context.fillStyle = '#6b4526';
    context.fillRect(146, 30, 8, 262);
    context.fillStyle = sideLight(context, 40, 150, '#ffffff', colors[0], colors[0]);
    context.beginPath();
    context.moveTo(142, 36);
    context.quadraticCurveTo(60, 170, 34, 268);
    context.lineTo(142, 268);
    context.fill();
    context.fillStyle = colors[1];
    context.beginPath();
    context.moveTo(94, 126);
    context.quadraticCurveTo(76, 160, 62, 196);
    context.lineTo(142, 196);
    context.lineTo(142, 126);
    context.fill();
    context.fillStyle = sideLight(context, 158, 260, '#ffffff', '#fff1d6', '#d9b98c');
    context.beginPath();
    context.moveTo(160, 58);
    context.quadraticCurveTo(236, 170, 254, 266);
    context.lineTo(160, 266);
    context.fill();
    context.fillStyle = sideLight(context, 30, 270, '#ffffff', '#fff5e2', '#b39a86');
    context.beginPath();
    context.moveTo(20, 284);
    context.lineTo(284, 280);
    context.quadraticCurveTo(262, 328, 220, 332);
    context.lineTo(74, 332);
    context.quadraticCurveTo(40, 326, 20, 284);
    context.fill();
    context.fillStyle = colors[0];
    context.fillRect(40, 300, 226, 11);
    ellipse(context, 150, 334, 128, 5, 'rgba(255,255,255,0.75)');
  }, 0.5, 0.93);
}

function bush(flowers, seed) {
  return sprite(300, 220, (context) => {
    const random = seededRandom(seed);
    ellipse(context, 150, 204, 134, 14, 'rgba(10,50,20,0.4)');
    for (let i = 0; i < 230; i += 1) {
      const t = i / 230;
      const angle = random() * Math.PI;
      const reach = Math.sqrt(random());
      const x = 150 + Math.cos(angle) * reach * 128;
      const y = 200 - Math.sin(angle) * reach * 158 * (0.6 + 0.4 * Math.sin(angle));
      const tones = t < 0.4 ? ['#126238', '#1a7a40'] : t < 0.75 ? ['#26984a', '#3aad48'] : ['#6ccc4c', '#a4e05c'];
      const turn = -Math.PI / 2 + (x - 150) * 0.011 + (random() - 0.5) * 1.2;
      ellipse(context, x, y, 21 + random() * 11, 7 + random() * 3.5, random.pick(tones), turn);
    }
    for (let i = 0; i < 9; i += 1) {
      const x = 48 + random() * 204;
      const y = 74 + random() * 98;
      for (let petal = 0; petal < 5; petal += 1) ellipse(context, x + Math.cos(petal * 1.257) * 8.5, y + Math.sin(petal * 1.257) * 7.5, 8, 6, flowers, petal * 1.257);
      ellipse(context, x, y, 4.4, 4.4, '#ffe14a');
    }
  }, 0.5, 0.94);
}

function tuft(seed) {
  return sprite(128, 96, (context) => {
    const random = seededRandom(seed);
    context.lineCap = 'round';
    for (let i = 0; i < 26; i += 1) {
      const x = 40 + random() * 48;
      const tip = x + (x - 64) * 1.3 + (random() - 0.5) * 12;
      context.strokeStyle = random.pick(['#1f8a3c', '#4db53f', '#a5de58', '#2f9b44']);
      context.lineWidth = 3 + random() * 2.4;
      context.beginPath();
      context.moveTo(x, 92);
      context.quadraticCurveTo(x, 56, tip, 16 + random() * 34);
      context.stroke();
    }
  });
}

function shell(kind) {
  return sprite(96, 64, (context) => {
    ellipse(context, 48, 52, 34, 7, 'rgba(110,70,30,0.35)');
    if (kind === 0) {
      context.save();
      context.translate(48, 36);
      context.scale(1, 0.6);
      for (const [color, radius] of [['#d14a1c', 33], ['#ff7a35', 29], ['#ffb27a', 13]]) {
        context.fillStyle = color;
        starShape(context, 0, 0, radius, 0.35);
        context.fill();
      }
      context.restore();
    } else if (kind === 1) {
      for (let i = -3; i <= 3; i += 1) ellipse(context, 48 + i * 6.4, 36 - (9 - i * i) * 0.7, 6, 17, i % 2 === 0 ? '#ffd9cf' : '#ff9f9a', i * 0.24);
      ellipse(context, 48, 51, 9, 5, '#e87a78');
    } else {
      rockLump(context, 40, 42, 26, 15, ['#e9dccb', '#c1ab95', '#83705f']);
      rockLump(context, 68, 47, 15, 9, ['#e9dccb', '#c1ab95', '#83705f']);
    }
  }, 0.5, 0.86);
}

function balloon(colors) {
  return sprite(260, 360, (context) => {
    context.strokeStyle = '#6b4526';
    context.lineWidth = 3;
    for (const x of [102, 158]) {
      context.beginPath();
      context.moveTo(x, 240);
      context.lineTo(130 + (x - 130) * 0.6, 316);
      context.stroke();
    }
    for (let i = 0; i < 8; i += 1) {
      const a = -1 + i / 4;
      const b = -1 + (i + 1) / 4;
      context.fillStyle = colors[i % colors.length];
      context.beginPath();
      context.moveTo(130 + a * 6, 12);
      context.bezierCurveTo(130 + a * 158, 40, 130 + a * 122, 190, 130 + a * 30, 252);
      context.lineTo(130 + b * 30, 252);
      context.bezierCurveTo(130 + b * 122, 190, 130 + b * 158, 40, 130 + b * 6, 12);
      context.fill();
    }
    const glow = context.createRadialGradient(84, 78, 8, 120, 120, 150);
    glow.addColorStop(0, 'rgba(255,255,240,0.6)');
    glow.addColorStop(0.5, 'rgba(255,255,240,0)');
    glow.addColorStop(1, 'rgba(60,10,70,0.4)');
    context.globalCompositeOperation = 'source-atop';
    context.fillStyle = glow;
    context.fillRect(0, 0, 260, 256);
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = sideLight(context, 108, 152, '#e2a25c', '#b0713a', '#6b3f1f');
    context.fillRect(110, 314, 40, 32);
  });
}

/** Paint a soft round glow at (x, y). */
function glowSpot(context, x, y, reach, color, strength = 1) {
  const glow = context.createRadialGradient(x, y, 0, x, y, reach);
  glow.addColorStop(0, `rgba(${color},${strength})`);
  glow.addColorStop(0.35, `rgba(${color},${strength * 0.4})`);
  glow.addColorStop(1, `rgba(${color},0)`);
  context.fillStyle = glow;
  context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
}

/** A bamboo torch with a live flame, for Pulau Bara's roadside. */
function torch() {
  return sprite(180, 420, (context) => {
    context.fillStyle = sideLight(context, 80, 100, '#b98046', '#7a4a2a', '#3a2020');
    context.fillRect(82, 150, 16, 266);
    for (const y of [210, 280, 350]) shape(context, '#e0a860', [[80, y], [100, y], [100, y + 6], [80, y + 6]]);
    glowSpot(context, 90, 96, 88, '255,120,30', 0.85);
    shape(context, '#2a1a26', [[60, 128], [120, 128], [106, 160], [74, 160]]);
    for (const [color, wide, tall] of [['#ff4a1c', 34, 92], ['#ff9a22', 25, 70], ['#ffe26a', 15, 46], ['#fffbe0', 7, 24]]) {
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(90 - wide, 128);
      context.bezierCurveTo(90 - wide * 1.3, 128 - tall * 0.5, 90 - wide * 0.1, 128 - tall * 0.6, 94, 128 - tall);
      context.bezierCurveTo(90 + wide * 0.5, 128 - tall * 0.55, 90 + wide * 1.3, 128 - tall * 0.45, 90 + wide, 128);
      context.fill();
    }
  });
}

/** A pole with a big paper lantern and a small one under it, for Pulau Lampion's festival. */
function lanternPost(paper, rib, light) {
  return sprite(220, 420, (context) => {
    context.fillStyle = sideLight(context, 40, 54, '#c98a5a', '#7c4636', '#3a2038');
    context.fillRect(40, 30, 14, 386);
    context.fillRect(34, 34, 116, 10);
    glowSpot(context, 130, 116, 88, light, 0.95);
    for (const [cy, rx, ry] of [[112, 46, 54], [208, 24, 28]]) {
      context.fillStyle = '#3a1c34';
      context.fillRect(129, cy - ry - 20, 3, 22);
      const skin = context.createRadialGradient(130, cy + ry * 0.2, 2, 130, cy, rx * 1.2);
      skin.addColorStop(0, '#fffbe2');
      skin.addColorStop(0.45, paper);
      skin.addColorStop(1, rib);
      context.fillStyle = skin;
      context.beginPath();
      context.ellipse(130, cy, rx, ry, 0, 0, TAU);
      context.fill();
      context.strokeStyle = rib;
      context.lineWidth = 2.5;
      for (const share of [0.33, 0.7]) {
        context.beginPath();
        context.ellipse(130, cy, rx * share, ry, 0, 0, TAU);
        context.stroke();
      }
      context.fillStyle = '#3a1c34';
      context.fillRect(130 - rx * 0.45, cy - ry - 4, rx * 0.9, 9);
      context.fillRect(130 - rx * 0.45, cy + ry - 5, rx * 0.9, 9);
    }
  });
}

/** The board that gives the short cut away: its name and a fat arrow, pointing left or right. */
function cutSign(name, right) {
  return sprite(420, 400, (context) => {
    for (const x of [96, 308]) {
      context.fillStyle = sideLight(context, x, x + 18, '#c98a4c', '#8c5830', '#53301c');
      context.fillRect(x, 190, 18, 206);
    }
    context.save();
    if (!right) {
      context.translate(420, 0);
      context.scale(-1, 1);
    }
    const outline = [[18, 40], [300, 40], [300, 4], [412, 124], [300, 244], [300, 208], [18, 208]];
    shape(context, '#0b2038', outline);
    const inset = [[32, 54], [314, 54], [314, 38], [394, 124], [314, 210], [314, 194], [32, 194]];
    const board = context.createLinearGradient(0, 40, 0, 210);
    board.addColorStop(0, '#fff07a');
    board.addColorStop(1, '#ffa51f');
    shape(context, board, inset);
    context.restore();
    context.textAlign = 'center';
    context.fillStyle = '#0b2038';
    const middle = right ? 182 : 238;
    context.font = 'italic 900 50px "Arial Black", Impact, sans-serif';
    context.fillText('SHORT CUT', middle, 118, 280);
    context.font = '900 40px "Arial Black", Impact, sans-serif';
    context.fillStyle = '#d0262f';
    context.fillText(name.toUpperCase(), middle, 170, 270);
  });
}

// ---- harbour, market, cliffs, waterfall, crater and pines ----

/** A timber pier on posts with a moored dinghy, for Pulau Kabut's foggy harbour. */
function dock(seed) {
  return sprite(520, 400, (context) => {
    const random = seededRandom(seed);
    // Water shadow under the pier.
    context.globalAlpha = 0.3;
    shape(context, '#123048', [[40, 340], [480, 322], [510, 366], [70, 388]]);
    context.globalAlpha = 1;
    // Posts dropping into the sea.
    for (const [x, y, h] of [[70, 300, 96], [160, 324, 80], [256, 338, 70], [352, 338, 74], [448, 326, 88], [500, 300, 88], [110, 208, 62], [390, 210, 62]]) {
      context.fillStyle = sideLight(context, x - 13, x + 13, '#a8743e', '#74492a', '#3a2318');
      context.fillRect(x - 12, y, 24, h);
      ellipse(context, x, y + h - 6, 20, 8, 'rgba(40,140,170,0.45)');
      ellipse(context, x, y + 2, 17, 6, '#c9985c');
    }
    // The deck: two receding plank beds.
    for (const [topL, topR, botL, botR, count] of [[46, 476, 88, 444, 12], [214, 388, 256, 352, 6]]) {
      for (let i = 0; i < count; i += 1) {
        const t = i / count;
        const u = (i + 1) / count;
        const ax = topL + (botL - topL) * t;
        const bx = topR + (botR - topR) * t;
        const cx = topR + (botR - topR) * u;
        const dx = topL + (botL - topL) * u;
        const tone = random.pick(['#c09058', '#a87848', '#d7a668', '#8f6238']);
        shape(context, tone, [[ax, 176 + t * 166], [bx, 170 + t * 152], [cx, 170 + u * 152], [dx, 176 + u * 166]]);
        context.strokeStyle = 'rgba(60,34,20,0.45)';
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(ax, 176 + t * 166);
        context.lineTo(bx, 170 + t * 152);
        context.stroke();
      }
      context.strokeStyle = '#e6c084';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(topL, 172);
      context.lineTo(botL, 340);
      context.moveTo(topR, 166);
      context.lineTo(botR, 336);
      context.stroke();
    }
    // A lamp post and a coil of rope on the pier head.
    context.fillStyle = '#5a3b26';
    context.fillRect(446, 56, 12, 118);
    ellipse(context, 452, 46, 20, 22, '#ffe7a0');
    ellipse(context, 446, 40, 8, 9, '#ffffff');
    for (let i = 0; i < 4; i += 1) {
      context.strokeStyle = i % 2 === 0 ? '#e9cf9a' : '#b88f5a';
      context.lineWidth = 5;
      context.beginPath();
      context.ellipse(128, 188, 26 - i * 4, 11 - i * 2, 0, 0, TAU);
      context.stroke();
    }
  });
}

/** A striped-roof market stall with fruit crates, for the harbour and the night market. */
function stall(seed) {
  const stripes = seed % 2 === 0 ? ['#ff5a45', '#fff4e2'] : ['#1fb6c9', '#fff4e2'];
  return sprite(420, 380, (context) => {
    const random = seededRandom(seed);
    for (const x of [44, 342]) {
      context.fillStyle = sideLight(context, x, x + 20, '#d0a06a', '#986a3c', '#5a3820');
      context.fillRect(x, 150, 20, 216);
    }
    // Counter and hanging cloth.
    shape(context, '#7c4e2a', [[28, 286], [392, 286], [392, 366], [28, 366]]);
    for (let i = 0; i < 7; i += 1) {
      context.fillStyle = i % 2 === 0 ? stripes[0] : stripes[1];
      context.fillRect(32 + i * 51, 292, 46, 68);
    }
    // Goods on the counter: coconuts, pineapples, lantern fruit.
    for (let i = 0; i < 9; i += 1) {
      const x = 56 + i * 37 + (random() - 0.5) * 8;
      ellipse(context, x, 282, 15, 12, random.pick(['#ffb02e', '#ff5a45', '#7ed957', '#ffd23c', '#e0408a']));
      ellipse(context, x - 4, 278, 5, 4, 'rgba(255,255,255,0.55)');
    }
    // Striped awning.
    for (let i = 0; i < 9; i += 1) {
      const x0 = 14 + i * 44;
      shape(context, i % 2 === 0 ? stripes[0] : stripes[1], [[x0, 76], [x0 + 44, 76], [x0 + 50, 166], [x0 - 6, 166]]);
      ellipse(context, x0 + 22, 166, 26, 11, i % 2 === 0 ? stripes[0] : stripes[1]);
    }
    shape(context, '#a83a2a', [[14, 76], [186, 8], [280, 8], [406, 76]]);
    shape(context, 'rgba(255,255,255,0.3)', [[14, 76], [186, 8], [236, 8], [96, 76]]);
    // A little sign over the awning.
    shape(context, '#14324e', [[142, 26], [290, 26], [290, 66], [142, 66]]);
    context.fillStyle = '#ffe27a';
    context.font = 'italic 900 28px "Arial Black", Impact, sans-serif';
    context.textAlign = 'center';
    context.fillText('PASAR', 216, 58);
  });
}

/** A wet cliff face with a waterfall pouring into a foam pool. */
function waterfall(seed) {
  return sprite(420, 640, (context) => {
    const random = seededRandom(seed);
    const rock = ['#c8d4c4', '#8fa294', '#58695f'];
    for (let i = 0; i < 12; i += 1) {
      const x = 60 + random() * 300;
      const y = 220 + random() * 330;
      rockLump(context, x, y, 70 + random() * 40, 52 + random() * 30, rock);
    }
    // Mossy top and hanging vines.
    for (let i = 0; i < 20; i += 1) {
      const x = 36 + random() * 348;
      ellipse(context, x, 220 + (random() - 0.5) * 26, 46, 22, random.pick(['#4fae5a', '#6ec86a', '#2f8a4a']));
    }
    // Falling water: three layered ribbons with streaking highlight.
    for (const [x, width, color] of [[150, 104, 'rgba(120,214,232,0.85)'], [172, 72, 'rgba(210,246,255,0.9)'], [196, 32, 'rgba(255,255,255,0.9)']]) {
      const pour = context.createLinearGradient(0, 120, 0, 590);
      pour.addColorStop(0, color);
      pour.addColorStop(0.7, color);
      pour.addColorStop(1, 'rgba(255,255,255,0.95)');
      context.fillStyle = pour;
      context.beginPath();
      context.moveTo(x, 120);
      context.quadraticCurveTo(x - 18, 350, x - 28, 594);
      context.lineTo(x + width + 28, 594);
      context.quadraticCurveTo(x + width + 12, 350, x + width, 120);
      context.closePath();
      context.fill();
    }
    for (let i = 0; i < 34; i += 1) {
      const x = 140 + random() * 150;
      const y = 140 + random() * 430;
      context.strokeStyle = 'rgba(255,255,255,0.65)';
      context.lineWidth = 2 + random() * 3;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x - 4, y + 26 + random() * 30);
      context.stroke();
    }
    // Foam pool at the foot.
    for (let i = 0; i < 26; i += 1) {
      ellipse(context, 70 + random() * 280, 586 + random() * 30, 26 + random() * 30, 12 + random() * 12, i % 3 === 0 ? 'rgba(255,255,255,0.9)' : 'rgba(190,240,248,0.75)');
    }
  }, 0.5, 0.99);
}

/** A tall coral-limestone sea cliff with green ledges. */
function cliff(seed) {
  return sprite(520, 520, (context) => {
    const random = seededRandom(seed);
    const rock = ['#d2d6cc', '#95a39c', '#5d6b6a'];
    for (let i = 0; i < 9; i += 1) {
      const x = 80 + (i / 8) * 360 + (random() - 0.5) * 30;
      const tall = 200 + Math.sin((i / 8) * Math.PI) * 120 + random() * 40;
      rockLump(context, x, 490 - tall * 0.35, 84 + random() * 26, tall * 0.62, rock);
    }
    for (let i = 0; i < 16; i += 1) {
      ellipse(context, 60 + random() * 400, 260 + random() * 190, 34 + random() * 26, 13 + random() * 8, random.pick(['#4faa5c', '#7acb6c', '#3a8c54']));
    }
    for (let i = 0; i < 10; i += 1) {
      const x = 80 + random() * 360;
      const y = 210 + random() * 180;
      ellipse(context, x, y, 10 + random() * 8, 8 + random() * 6, random.pick(['#ff8a5c', '#ffd23c', '#ff6fa8', '#7fe8ff']));
    }
    // Surf breaking at the base.
    for (let i = 0; i < 14; i += 1) ellipse(context, 40 + random() * 440, 502 + random() * 14, 30 + random() * 24, 10 + random() * 8, 'rgba(240,252,252,0.8)');
  }, 0.5, 0.99);
}

/** A smoking volcanic crater cone with a glowing rim. */
function crater(seed) {
  return sprite(560, 480, (context) => {
    const random = seededRandom(seed);
    shape(context, '#2c2030', [[20, 470], [120, 300], [206, 150], [280, 132], [364, 168], [450, 304], [540, 470]]);
    shape(context, '#5c3a44', [[96, 470], [180, 300], [248, 176], [284, 232], [332, 220], [396, 330], [452, 470]]);
    shape(context, '#8a4a40', [[170, 470], [232, 342], [278, 250], [306, 310], [346, 360], [374, 470]]);
    // Lava crest.
    const glow = context.createRadialGradient(286, 160, 6, 286, 170, 130);
    glow.addColorStop(0, 'rgba(255,244,190,0.98)');
    glow.addColorStop(0.35, 'rgba(255,150,40,0.92)');
    glow.addColorStop(1, 'rgba(255,70,20,0)');
    context.fillStyle = glow;
    context.fillRect(150, 40, 280, 240);
    for (const [x, y, w, h, tone] of [[272, 160, 36, 170, '#ff9a22'], [304, 190, 26, 150, '#ff6a1f'], [236, 230, 16, 106, '#ffd25a']]) {
      context.fillStyle = tone;
      context.beginPath();
      context.moveTo(x, y);
      context.bezierCurveTo(x + w + 16, y + h * 0.4, x - 14, y + h * 0.7, x + w, y + h);
      context.bezierCurveTo(x + w * 0.4, y + h * 0.65, x + w * 0.7, y + h * 0.3, x, y);
      context.fill();
    }
    // Smoke plume.
    for (let i = 0; i < 16; i += 1) {
      const y = 130 - i * 9;
      ellipse(context, 286 + Math.sin(i * 0.8) * 18 + i * 2, y, 30 + i * 3.6, 22 + i * 2.4, `rgba(92,76,104,${0.32 - i * 0.016})`);
    }
    for (let i = 0; i < 22; i += 1) ellipse(context, 80 + random() * 400, 430 + random() * 40, 22 + random() * 20, 14 + random() * 10, random.pick(['#3a2a3a', '#52323c', '#6a3a3a']));
  }, 0.5, 0.985);
}

/** A wind-bent island pine, dark needles and a twisted trunk. */
function pine(seed) {
  return sprite(380, 620, (context) => {
    const random = seededRandom(seed);
    const bend = (seed % 3 - 1) * 46;
    context.strokeStyle = '#5a3a2c';
    context.lineCap = 'round';
    for (let i = 0; i < 30; i += 1) {
      const t = i / 29;
      const x = 190 + bend * t * t;
      const y = 606 - t * 420;
      context.strokeStyle = sideLight(context, x - 18 + t * 8, x + 18 - t * 8, '#a87450', '#6f4a36', '#35221e');
      context.lineWidth = 38 - t * 24;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + bend * 0.02, y - 16);
      context.stroke();
    }
    const crown = [[190 + bend, 196, 150], [190 + bend - 46, 260, 122], [190 + bend + 52, 270, 126], [190 + bend + 8, 330, 138]];
    for (const [cx, cy, wide] of crown) {
      for (let i = 0; i < 34; i += 1) {
        const angle = -Math.PI * 0.95 + (i / 33) * Math.PI * 0.9 + (random() - 0.5) * 0.12;
        const length = wide * (0.7 + random() * 0.45);
        context.strokeStyle = random.pick(['#1f5a42', '#2c7a50', '#164a3c', '#3a8e58']);
        context.lineWidth = 8;
        context.beginPath();
        context.moveTo(cx, cy);
        context.lineTo(cx + Math.cos(angle) * length, cy + Math.sin(angle) * length * 0.66 + 22);
        context.stroke();
      }
      ellipse(context, cx, cy + 4, 26, 16, '#2a6a4a');
    }
  });
}

/** Things that give their own light, so no wash dims them. */
function createGlowingSprites(cutName) {
  return {
    lamp: [torch(), lanternPost('#ff6a4a', '#c3203c', '255,110,70'), lanternPost('#ffc04a', '#e07a12', '255,190,80'), lanternPost('#ff8ad0', '#b03aa8', '255,120,210')],
    sign: [cutSign(cutName, false), cutSign(cutName, true)],
  };
}

/** Every picture the scenery uses, washed in the island's light. */
export function createSprites(wash, cutName) {
  const sprites = paintSprites();
  for (const { levels } of Object.values(sprites).flat()) for (const level of levels) washPicture(level, wash);
  return { ...sprites, ...createGlowingSprites(cutName) };
}

function paintSprites() {
  return {
    palm: [palm(11, 74), palm(23, -86), palm(37, 26)],
    coral: [
      coralReef(3, ['#b3264f', '#ff5f86', '#ffc0cc'], ['#b04a10', '#ff9a3a', '#ffdca0']),
      coralReef(8, ['#b34a0c', '#ff8b2e', '#ffd59a'], ['#5a1fa0', '#a65cf5', '#e2c4ff']),
      coralReef(15, ['#5b1fa3', '#a457f2', '#e4c6ff'], ['#b3264f', '#ff5f86', '#ffc0cc']),
    ],
    fans: [fanGroup(1), fanGroup(2), fanGroup(3), fanGroup(4)],
    parasol: [parasol(['#ff4f42', '#fff8ea'], 1), parasol(['#ffc928', '#ff7a2a'], 2), parasol(['#12b8c0', '#fff8ea'], 3), parasol(['#ff6fa8', '#ffe27a'], 4)],
    surfboards: [surfboards([['#ff6a55', '#fff'], ['#ffd23c', '#1d3f9c'], ['#19c5c2', '#fff']]), surfboards([['#8d4bf0', '#ffe14a'], ['#ffffff', '#ff5a45'], ['#4cc95a', '#fff']])],
    hut: [hut()],
    lighthouse: [lighthouse()],
    boat: [boat(['#ff5a45', '#ffd23c']), boat(['#1f8bff', '#ffffff']), boat(['#ffb01f', '#ff5a45'])],
    bush: [bush('#ff4f9a', 4), bush('#ffffff', 5), bush('#ffb21f', 6)],
    tuft: [tuft(1), tuft(2)],
    shell: [shell(0), shell(1), shell(2)],
    balloon: [balloon(['#ff5a45', '#fff3dc', '#ffc93c']), balloon(['#17b9c6', '#ffffff']), balloon(['#9a4bf5', '#ffd23c', '#ff6fa8'])],
    dock: [dock(1), dock(2)],
    stall: [stall(2), stall(3)],
    waterfall: [waterfall(5), waterfall(8)],
    cliff: [cliff(7), cliff(11)],
    crater: [crater(13)],
    pine: [pine(1), pine(2), pine(3)],
  };
}

/** Draw a sprite standing on the last point the camera projected, `metres` tall. */
export function drawSprite(context, camera, picture, metres, flip = false, sway = 0) {
  const { spot } = camera;
  const tall = camera.scaleAt(spot.depth) * metres;
  if (tall < 2) return;
  const wide = (tall * picture.width) / picture.height;
  const left = spot.x - wide * picture.ax;
  if (left > camera.width || left + wide < 0 || spot.y - tall > camera.height || spot.y < 0) return;
  let level = 0;
  while (level < picture.levels.length - 1 && picture.levels[level + 1].height >= tall * 0.95) level += 1;
  if (flip || sway !== 0) {
    context.save();
    context.translate(spot.x, spot.y);
    context.transform(flip ? -1 : 1, 0, sway, 1, 0, 0);
    context.drawImage(picture.levels[level], -wide * picture.ax, -tall * picture.ay, wide, tall);
    context.restore();
  } else context.drawImage(picture.levels[level], left, spot.y - tall * picture.ay, wide, tall);
}
