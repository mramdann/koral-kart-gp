// Builds the karts and their drivers out of polygons: hulls, pods, wheels, helmets and the topper that
// makes each racer recognisable. Local axes are [forward, right, up] in metres; the ground is up = 0.
const TAU = Math.PI * 2;

export function hexToRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

const shadeOf = ([r, g, b], amount) => [r, g, b].map((channel) => Math.max(0, Math.min(255, amount > 0 ? channel + (255 - channel) * amount : channel * (1 + amount))));

function createMesh() {
  return { points: [], faces: [] };
}

/** Add one polygon whose outside faces away from `inside`. */
function addFace(mesh, corners, inside, color, gloss = 0.25) {
  let nx = 0;
  let ny = 0;
  let nz = 0;
  const middle = [0, 0, 0];
  for (let i = 0; i < corners.length; i += 1) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
    for (let axis = 0; axis < 3; axis += 1) middle[axis] += a[axis] / corners.length;
  }
  const length = Math.hypot(nx, ny, nz);
  if (length < 1e-7) return;
  const outward = nx * (middle[0] - inside[0]) + ny * (middle[1] - inside[1]) + nz * (middle[2] - inside[2]) >= 0 ? 1 : -1;
  const first = mesh.points.length;
  for (const corner of corners) mesh.points.push(corner);
  mesh.faces.push({
    corners: corners.map((_, i) => first + i),
    normal: [(nx / length) * outward, (ny / length) * outward, (nz / length) * outward],
    middle, color, gloss,
  });
}

/** Skin a row of outlines; `paint(ring, segment)` colours each panel. Ends are capped unless open. */
function skin(mesh, rings, paint, { gloss = 0.25, open = false } = {}) {
  const centres = rings.map((ring) => [0, 1, 2].map((axis) => ring.reduce((sum, point) => sum + point[axis], 0) / ring.length));
  for (let i = 0; i < rings.length - 1; i += 1) {
    const inside = [0, 1, 2].map((axis) => (centres[i][axis] + centres[i + 1][axis]) / 2);
    for (let j = 0; j < rings[i].length; j += 1) {
      const k = (j + 1) % rings[i].length;
      addFace(mesh, [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]], inside, paint(i, j), gloss);
    }
  }
  if (open) return;
  addFace(mesh, rings[0], centres[1], paint(0, -1), gloss);
  addFace(mesh, rings.at(-1), centres.at(-2), paint(rings.length - 2, -1), gloss);
}

/** A rounded outline across the forward axis: `power` 2 is an ellipse, higher is boxier. */
function outline(forward, right, up, halfWidth, halfHeight, segments, power = 3) {
  return Array.from({ length: segments }, (_, i) => {
    const angle = ((i + 0.5) / segments) * TAU;
    const round = (value) => Math.sign(value) * Math.abs(value) ** (2 / power);
    return [forward, right + round(Math.cos(angle)) * halfWidth, up + round(Math.sin(angle)) * halfHeight];
  });
}

function hull(mesh, sections, segments, paint, options) {
  skin(mesh, sections.map(([forward, right, up, width, height, power]) => outline(forward, right, up, width, height, segments, power ?? 3)), paint, options);
}

/** A pipe between two points. */
function tube(mesh, from, to, radiusA, radiusB, segments, color, gloss = 0.3) {
  const axis = [0, 1, 2].map((i) => to[i] - from[i]);
  const length = Math.hypot(...axis);
  const [ax, ay, az] = axis.map((value) => value / length);
  const helper = Math.abs(az) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [ay * helper[2] - az * helper[1], az * helper[0] - ax * helper[2], ax * helper[1] - ay * helper[0]];
  const size = Math.hypot(...u);
  u = u.map((value) => value / size);
  const v = [ay * u[2] - az * u[1], az * u[0] - ax * u[2], ax * u[1] - ay * u[0]];
  const ring = (centre, radius) => Array.from({ length: segments }, (_, i) => {
    const angle = (i / segments) * TAU;
    return [0, 1, 2].map((k) => centre[k] + (u[k] * Math.cos(angle) + v[k] * Math.sin(angle)) * radius);
  });
  skin(mesh, [ring(from, radiusA), ring(to, Math.max(0.004, radiusB))], () => color, { gloss });
}

function ball(mesh, [cf, cr, cu], [rf, rr, ru], rows, columns, paint, gloss = 0.5) {
  const at = (row, column) => {
    const latitude = -Math.PI / 2 + (row / rows) * Math.PI;
    const longitude = (column / columns) * TAU;
    return [cf + Math.cos(latitude) * Math.cos(longitude) * rf, cr + Math.cos(latitude) * Math.sin(longitude) * rr, cu + Math.sin(latitude) * ru];
  };
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const corners = row === 0 ? [at(0, 0), at(1, column + 1), at(1, column)]
        : row === rows - 1 ? [at(row, column), at(row, column + 1), at(rows, 0)]
          : [at(row, column), at(row, column + 1), at(row + 1, column + 1), at(row + 1, column)];
      const latitude = -90 + ((row + 0.5) / rows) * 180;
      let longitude = ((column + 0.5) / columns) * 360;
      if (longitude > 180) longitude -= 360;
      addFace(mesh, corners, [cf, cr, cu], paint(latitude, longitude), gloss);
    }
  }
}

function box(mesh, [f0, f1], [r0, r1], [u0, u1], color, gloss = 0.25) {
  const ring = (forward) => [[forward, r0, u0], [forward, r1, u0], [forward, r1, u1], [forward, r0, u1]];
  skin(mesh, [ring(f0), ring(f1)], () => color, { gloss });
}

// ---- the kart ----

const CHROME = [206, 214, 228];
const DARK = [40, 42, 58];
const TYRE = [44, 45, 60];

function buildBody(racer, fine) {
  const mesh = createMesh();
  const body = hexToRgb(racer.body);
  const trim = hexToRgb(racer.trim);
  const accent = hexToRgb(racer.accent);
  const around = fine ? 14 : 8;
  const top = (segment) => segment >= around * 0.18 && segment < around * 0.32 - 0.01;
  const stripe = (ring, segment) => (segment >= 0 && top(segment) ? trim : body);

  // Floor pan and axles.
  box(mesh, [-1.25, 1.15], [-0.62, 0.62], [0.14, 0.24], DARK, 0.1);
  tube(mesh, [-0.88, -0.86, 0.42], [-0.88, 0.86, 0.42], 0.07, 0.07, 6, CHROME);
  tube(mesh, [0.98, -0.82, 0.36], [0.98, 0.82, 0.36], 0.055, 0.055, 6, CHROME);

  if (racer.shape === 'tug') {
    hull(mesh, [[1.62, 0, 0.46, 0.3, 0.16], [1.5, 0, 0.46, 0.5, 0.26], [1.05, 0, 0.48, 0.6, 0.3], [0.4, 0, 0.48, 0.62, 0.28], [-0.2, 0, 0.45, 0.62, 0.24], [-0.85, 0, 0.5, 0.6, 0.3], [-1.35, 0, 0.54, 0.48, 0.24]], around, stripe);
    // A rope fender right round the bow.
    hull(mesh, [[1.7, 0, 0.4, 0.36, 0.09, 2.4], [1.52, 0, 0.4, 0.68, 0.12, 2.4], [1.28, 0, 0.4, 0.78, 0.1, 2.4]], around, () => trim);
    tube(mesh, [-1.02, 0.46, 0.7], [-1.08, 0.46, 1.26], 0.12, 0.14, fine ? 10 : 6, accent);
    tube(mesh, [-1.08, 0.46, 1.26], [-1.09, 0.46, 1.36], 0.15, 0.15, fine ? 10 : 6, trim);
  } else if (racer.shape === 'dart') {
    hull(mesh, [[1.82, 0, 0.3, 0.05, 0.05], [1.45, 0, 0.36, 0.2, 0.13], [0.95, 0, 0.42, 0.34, 0.2], [0.35, 0, 0.45, 0.46, 0.24], [-0.25, 0, 0.44, 0.52, 0.22], [-0.85, 0, 0.5, 0.52, 0.28], [-1.4, 0, 0.56, 0.36, 0.2]], around, stripe, { gloss: 0.4 });
    box(mesh, [1.3, 1.62], [-0.86, 0.86], [0.2, 0.27], trim);
    for (const side of [-1, 1]) {
      box(mesh, [1.24, 1.68], [side * 0.86 - 0.03, side * 0.86 + 0.03], [0.17, 0.44], accent);
      box(mesh, [-1.42, -1.28], [side * 0.5 - 0.035, side * 0.5 + 0.035], [0.6, 1.02], DARK);
      box(mesh, [-1.62, -1.12], [side * 0.86 - 0.035, side * 0.86 + 0.035], [0.86, 1.2], accent);
    }
    box(mesh, [-1.58, -1.18], [-0.84, 0.84], [1.0, 1.07], body, 0.4);
  } else {
    hull(mesh, [[1.72, 0, 0.36, 0.14, 0.09], [1.56, 0, 0.38, 0.34, 0.18], [1.1, 0, 0.43, 0.46, 0.24], [0.45, 0, 0.45, 0.52, 0.26], [-0.2, 0, 0.44, 0.55, 0.23], [-0.85, 0, 0.5, 0.56, 0.29], [-1.36, 0, 0.55, 0.42, 0.22]], around, stripe, { gloss: 0.4 });
    hull(mesh, [[1.6, 0, 0.24, 0.62, 0.06, 4], [1.46, 0, 0.25, 0.86, 0.09, 4], [1.26, 0, 0.25, 0.84, 0.07, 4]], around, () => trim);
    for (const side of [-1, 1]) box(mesh, [-1.5, -1.0], [side * 0.5 - 0.035, side * 0.5 + 0.035], [0.72, 1.0], accent);
  }

  // Side pods with a coloured flash.
  for (const side of [-1, 1]) {
    hull(mesh, [[0.66, side * 0.72, 0.34, 0.1, 0.08], [0.46, side * 0.75, 0.36, 0.22, 0.16], [-0.1, side * 0.78, 0.38, 0.26, 0.2], [-0.46, side * 0.76, 0.4, 0.22, 0.19]], fine ? 12 : 8,
      (ring, segment) => (ring === 1 && segment >= 0 ? accent : body), { gloss: 0.4 });
  }
  // Seat, engine and twin exhausts.
  hull(mesh, [[-0.78, 0, 0.86, 0.3, 0.3], [-0.7, 0, 0.88, 0.36, 0.36], [-0.58, 0, 0.86, 0.33, 0.33]], around, (ring, segment) => (top(segment) || top((segment + around / 2) % around) ? trim : accent), { gloss: 0.2 });
  box(mesh, [-1.42, -0.96], [-0.34, 0.34], [0.64, 0.86], [92, 98, 120], 0.5);
  box(mesh, [-1.36, -1.02], [-0.24, 0.24], [0.86, 0.96], CHROME, 0.7);
  for (const side of [-1, 1]) {
    tube(mesh, [-1.1, side * 0.4, 0.5], [-1.74, side * 0.42, 0.66], 0.085, 0.115, fine ? 10 : 6, CHROME, 0.8);
    tube(mesh, [-1.72, side * 0.42, 0.655], [-1.75, side * 0.42, 0.663], 0.085, 0.085, fine ? 10 : 6, [24, 22, 34], 0);
  }
  tube(mesh, [0.42, 0, 0.66], [0.18, 0, 0.86], 0.03, 0.03, 5, DARK);
  tube(mesh, [0.2, 0, 0.85], [0.16, 0, 0.88], 0.2, 0.2, fine ? 12 : 7, DARK);
  return mesh;
}

function buildTorso(racer, fine, cheering) {
  const mesh = createMesh();
  const suit = hexToRgb(racer.suit);
  const body = hexToRgb(racer.body);
  const around = fine ? 12 : 7;
  const ring = (up, width, depth, back = 0) => Array.from({ length: around }, (_, i) => {
    const angle = ((i + 0.5) / around) * TAU;
    return [-0.32 - back + Math.cos(angle) * depth, Math.sin(angle) * width, up];
  });
  skin(mesh, [ring(0.5, 0.27, 0.22), ring(0.78, 0.31, 0.24), ring(0.98, 0.29, 0.2), ring(1.1, 0.15, 0.13)], (row) => (row === 1 ? body : suit), { gloss: 0.12 });
  for (const side of [-1, 1]) {
    const shoulder = [-0.3, side * 0.26, 0.97];
    const elbow = cheering ? [-0.26, side * 0.52, 1.22] : [-0.06, side * 0.43, 0.8];
    const hand = cheering ? [-0.2, side * 0.6, 1.66] : [0.19, side * 0.19, 0.88];
    tube(mesh, shoulder, elbow, 0.095, 0.085, fine ? 8 : 5, suit, 0.1);
    tube(mesh, elbow, hand, 0.085, 0.07, fine ? 8 : 5, suit, 0.1);
    ball(mesh, hand, [0.11, 0.11, 0.11], fine ? 6 : 4, fine ? 8 : 5, () => [255, 255, 255], 0.1);
  }
  return mesh;
}

// ---- the helmet and its topper; the helmet's centre is the origin ----

const HEAD = 0.43;

function addTopper(mesh, racer, fine) {
  const color = hexToRgb(racer.topper);
  const around = fine ? 8 : 5;
  if (racer.hat === 'antlers') {
    for (const side of [-1, 1]) {
      const root = [0, side * 0.16, 0.36];
      const fork = [-0.02, side * 0.32, 0.62];
      tube(mesh, root, fork, 0.065, 0.055, around, color);
      for (const tip of [[0.1, side * 0.3, 0.86], [-0.06, side * 0.5, 0.84], [-0.2, side * 0.36, 0.74]]) {
        tube(mesh, fork, tip, 0.05, 0.038, around, color);
        ball(mesh, tip, [0.055, 0.055, 0.055], 4, 6, () => shadeOf(color, 0.45));
      }
    }
  } else if (racer.hat === 'captain') {
    const sides = fine ? 14 : 8;
    const flat = (up, radius, push = 0) => Array.from({ length: sides }, (_, i) => [push + Math.cos((i / sides) * TAU) * radius, Math.sin((i / sides) * TAU) * radius, up]);
    const navy = [22, 38, 92];
    skin(mesh, [flat(0.24, 0.39), flat(0.38, 0.4)], () => navy);
    skin(mesh, [flat(0.38, 0.4), flat(0.5, 0.53), flat(0.57, 0.5), flat(0.6, 0.3)], () => color, { gloss: 0.15 });
    skin(mesh, [flat(0.24, 0.3, 0.26), flat(0.28, 0.3, 0.26)], () => [18, 20, 36], { gloss: 0.8 });
    ball(mesh, [0.41, 0, 0.36], [0.05, 0.09, 0.09], 4, 8, () => [255, 208, 56], 0.9);
    ball(mesh, [-0.41, 0, 0.32], [0.04, 0.07, 0.07], 4, 8, () => [255, 208, 56], 0.9);
  } else if (racer.hat === 'pineapple') {
    for (const [tilt, count, tall] of [[0.72, 7, 0.34], [0.42, 6, 0.44], [0.12, 3, 0.52]]) {
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * TAU + tilt;
        const tip = [Math.cos(angle) * tall * Math.sin(tilt) * 1.25, Math.sin(angle) * tall * Math.sin(tilt) * 1.25, 0.36 + tall * Math.cos(tilt)];
        tube(mesh, [Math.cos(angle) * 0.07, Math.sin(angle) * 0.07, 0.36], tip, 0.075, 0.006, 4, i % 2 === 0 ? color : shadeOf(color, 0.35), 0.1);
      }
    }
  } else if (racer.hat === 'propeller') {
    tube(mesh, [0, 0, 0.4], [0, 0, 0.62], 0.035, 0.03, around, [255, 226, 74]);
    for (const side of [-1, 1]) {
      const paint = side > 0 ? color : [255, 226, 74];
      skin(mesh, [outline(0.02, side * 0.05, 0.62, 0.02, 0.05, 6, 2), outline(-0.02, side * 0.05, 0.62, 0.02, 0.05, 6, 2)], () => paint);
      addFace(mesh, [[0.1, side * 0.04, 0.65], [0.13, side * 0.42, 0.67], [-0.05, side * 0.46, 0.62], [-0.08, side * 0.04, 0.62]], [0, side * 0.2, 0], paint);
      addFace(mesh, [[0.1, side * 0.04, 0.64], [0.13, side * 0.42, 0.66], [-0.05, side * 0.46, 0.61], [-0.08, side * 0.04, 0.61]], [0, side * 0.2, 2], shadeOf(paint, -0.3));
    }
    ball(mesh, [0, 0, 0.67], [0.06, 0.06, 0.06], 4, 6, () => [255, 255, 255]);
  } else if (racer.hat === 'hibiscus') {
    for (const side of [-1, 1]) {
      const heart = [0.02, side * 0.25, 0.37];
      for (let i = 0; i < 5; i += 1) {
        const angle = (i / 5) * TAU + 0.3;
        ball(mesh, [heart[0] + Math.cos(angle) * 0.15, heart[1] + Math.sin(angle) * 0.13 * 0.9, heart[2] + 0.03 - Math.sin(angle) * side * 0.1], [0.12, 0.11, 0.06], 4, fine ? 8 : 5, () => (i % 2 === 0 ? color : shadeOf(color, 0.28)), 0.1);
      }
      tube(mesh, heart, [heart[0] + 0.04, heart[1] + side * 0.12, heart[2] + 0.2], 0.035, 0.03, 5, [255, 226, 74]);
    }
  } else if (racer.hat === 'beacon') {
    const lamp = [255, 232, 150];
    tube(mesh, [0, 0, 0.36], [0, 0, 0.74], 0.2, 0.15, around, [232, 236, 244]);
    tube(mesh, [0, 0, 0.58], [0, 0, 0.68], 0.185, 0.185, around, color);
    tube(mesh, [0, 0, 0.74], [0, 0, 0.8], 0.22, 0.22, around, [40, 52, 78]);
    ball(mesh, [0, 0, 0.88], [0.17, 0.17, 0.17], fine ? 8 : 5, around + 2, () => lamp, 0.8);
    for (const side of [-1, 0, 1]) {
      addFace(mesh, [[0.05, side * 0.22, 0.88], [0.55 + Math.abs(side) * 0.1, side * 0.52, 0.96], [-0.02, side * 0.52, 0.82], [-0.04, side * 0.2, 0.86]], [0, side * 0.2, 0.85], [255, 244, 180]);
    }
    ball(mesh, [0, 0, 1.05], [0.05, 0.05, 0.09], 4, 6, () => [255, 210, 90]);
  } else if (racer.hat === 'lantern') {
    tube(mesh, [0, 0, 0.36], [0, 0, 0.62], 0.035, 0.03, around, [58, 28, 52]);
    ball(mesh, [0, 0, 0.78], [0.24, 0.24, 0.2], fine ? 8 : 5, around + 2, (latitude) => (Math.abs(latitude) < 42 ? color : shadeOf(color, -0.35)), 0.2);
    tube(mesh, [0, 0, 0.97], [0, 0, 1.04], 0.05, 0.03, around, [255, 236, 180]);
    tube(mesh, [0, 0, 0.58], [0, 0, 0.52], 0.035, 0.02, around, [232, 70, 80]);
  } else if (racer.hat === 'horn') {
    for (const side of [-1, 1]) {
      tube(mesh, [0, side * 0.26, 0.36], [0.02, side * 0.44, 0.58], 0.075, 0.06, around, color);
      tube(mesh, [0.02, side * 0.44, 0.58], [-0.06, side * 0.56, 0.86], 0.06, 0.02, around, shadeOf(color, 0.3));
      ball(mesh, [-0.06, side * 0.56, 0.88], [0.055, 0.055, 0.055], 4, 6, () => [255, 224, 120]);
    }
  } else if (racer.hat === 'peak') {
    const rock = [96, 110, 106];
    const foot = [[0.24, -0.3, 0.32], [0.24, 0.3, 0.32], [-0.24, 0.3, 0.32], [-0.24, -0.3, 0.32]];
    const peak = [-0.08, 0.02, 0.86];
    for (let i = 0; i < 4; i += 1) addFace(mesh, [foot[i], foot[(i + 1) % 4], peak], [0, 0, 0.34], i === 0 ? color : rock, 0.15);
    const snow = [[0.1, -0.14, 0.56], [0.1, 0.14, 0.56], [-0.14, 0.14, 0.56], [-0.14, -0.14, 0.56]];
    for (let i = 0; i < 4; i += 1) addFace(mesh, [snow[i], snow[(i + 1) % 4], peak], [0, 0, 0.56], shadeOf(color, 0.35), 0.2);
  } else if (racer.hat === 'wing') {
    for (const side of [-1, 1]) {
      const near = [0.12, side * 0.14, 0.4];
      const tip = [-0.26, side * 0.7, 0.66];
      const back = [-0.3, side * 0.56, 0.46];
      const front = [0.14, side * 0.48, 0.44];
      const inner = [0, side * 0.36, 0.76];
      for (const lift of [0, -0.045]) {
        addFace(mesh, [[near[0], near[1], near[2] + lift], [front[0], front[1], front[2] + lift], [tip[0], tip[1], tip[2] + lift], [inner[0], inner[1], inner[2] + lift], [back[0], back[1], back[2] + lift]], [0, side * 0.3, 0.32], lift === 0 ? color : shadeOf(color, -0.25), 0.2);
      }
    }
  } else if (racer.hat === 'shell') {
    for (let i = 0; i < 7; i += 1) {
      const angle = -Math.PI * 0.16 - (i / 6) * Math.PI * 0.68;
      const x = Math.cos(angle + Math.PI / 2) * 0.1 - 0.02;
      const y = Math.cos(angle) * 0.46;
      const lift = 0.4 + Math.sin(angle) * 0.42;
      ball(mesh, [x, y, lift], [0.06, 0.15, 0.2], 4, fine ? 8 : 5, () => (i % 2 === 0 ? color : shadeOf(color, 0.3)), 0.2);
    }
    ball(mesh, [0, 0, 0.38], [0.16, 0.16, 0.08], 4, around, () => shadeOf(color, -0.35));
  } else {
    // A shark's fin, swept back.
    const fin = (scale, right) => [[0.24, right, 0.3], [-0.06 - 0.12 * scale, right, 0.84], [-0.26, right, 0.8], [-0.2, right, 0.5], [-0.4, right, 0.14]];
    skin(mesh, [fin(1, -0.06), fin(1, 0.06)], () => color, { gloss: 0.4 });
    for (const side of [-1, 1]) for (const up of [-0.16, -0.24]) box(mesh, [-0.1, 0.06], [side * 0.41 - 0.02, side * 0.41 + 0.02], [up, up + 0.035], [34, 48, 66]);
  }
}

function buildHead(racer, fine) {
  const mesh = createMesh();
  const helmet = hexToRgb(racer.helmet);
  const stripe = hexToRgb(racer.stripe);
  const rows = fine ? 13 : 7;
  const columns = fine ? 22 : 12;
  ball(mesh, [0, 0, 0], [HEAD, HEAD * 0.97, HEAD], rows, columns, (latitude, longitude) => {
    const side = Math.abs(longitude);
    if (side < 68 && latitude > -20 && latitude < 24) return latitude > 9 ? [92, 176, 224] : [22, 34, 72];
    if (side < 82 && latitude > -30 && latitude < 34) return [38, 40, 60];
    if (latitude < -52) return [46, 46, 66];
    if (racer.hat === 'pineapple') return (Math.floor((longitude + 360) / 33) + Math.floor((latitude + 90) / 27)) % 2 === 0 ? helmet : stripe;
    if (racer.hat === 'propeller') return Math.floor((longitude + 360) / 49) % 2 === 0 ? helmet : stripe;
    const across = Math.abs(Math.cos((latitude * Math.PI) / 180) * Math.sin((longitude * Math.PI) / 180));
    return across < 0.24 ? stripe : helmet;
  }, 0.75);
  addTopper(mesh, racer, fine);
  return mesh;
}

/** A wheel centred on its axle: tread blocks that show it turning, and a star-spoked hub. */
function buildWheel(radius, width, racer, fine) {
  const mesh = createMesh();
  const around = fine ? 18 : 10;
  const trim = hexToRgb(racer.accent);
  const half = width / 2;
  const ring = (right, reach) => Array.from({ length: around }, (_, i) => {
    const angle = (i / around) * TAU;
    return [Math.cos(angle) * reach, right, Math.sin(angle) * reach];
  });
  skin(mesh, [ring(-half, radius * 0.84), ring(-half + 0.07, radius), ring(half - 0.07, radius), ring(half, radius * 0.84)],
    (row, segment) => (row === 1 && segment % 3 === 0 ? [74, 76, 96] : row === 1 ? TYRE : [58, 60, 80]), { gloss: 0.15, open: true });
  for (const side of [-1, 1]) {
    const inside = [0, 0, 0];
    const outer = ring(side * half, radius * 0.84);
    const rim = ring(side * (half + 0.005), radius * 0.6);
    const hub = ring(side * (half + 0.03), radius * 0.2);
    for (let i = 0; i < around; i += 1) {
      const k = (i + 1) % around;
      addFace(mesh, [outer[i], outer[k], rim[k], rim[i]], inside, [50, 52, 70], 0.1);
      addFace(mesh, [rim[i], rim[k], hub[k], hub[i]], inside, i % 3 === 0 ? [255, 255, 255] : trim, 0.5);
    }
    addFace(mesh, hub, inside, [240, 244, 250], 0.7);
  }
  return mesh;
}

/** Split a mesh into flat arrays the painter can run through quickly. */
function bake(mesh) {
  return { points: Float64Array.from(mesh.points.flat()), count: mesh.points.length, faces: mesh.faces };
}

export const WHEELS = [
  { forward: 0.98, right: -0.88, radius: 0.37, front: true }, { forward: 0.98, right: 0.88, radius: 0.37, front: true },
  { forward: -0.88, right: -0.93, radius: 0.47, front: false }, { forward: -0.88, right: 0.93, radius: 0.47, front: false },
];

export function buildKartMeshes(racer) {
  return [true, false].map((fine) => ({
    body: bake(buildBody(racer, fine)),
    torso: bake(buildTorso(racer, fine, false)),
    cheer: bake(buildTorso(racer, fine, true)),
    head: bake(buildHead(racer, fine)),
    frontWheel: bake(buildWheel(0.37, 0.34, racer, fine)),
    rearWheel: bake(buildWheel(0.47, 0.44, racer, fine)),
  }));
}

/** The item crate: a slatted wooden box with a rope cross, also drawn with the kart painter. */
export function buildCrateMesh() {
  const mesh = createMesh();
  const h = 0.62;
  const planks = [[255, 158, 52], [244, 134, 40], [255, 176, 74]];
  const face = (corner, inside) => {
    for (let i = 0; i < 3; i += 1) {
      const a = -h + (i * h * 2) / 3;
      const b = a + (h * 2) / 3 - 0.035;
      addFace(mesh, [corner(-h, a, 0), corner(h, a, 0), corner(h, b, 0), corner(-h, b, 0)], inside, planks[i], 0.15);
    }
    for (const side of [-1, 1]) {
      addFace(mesh, [corner(side * h, -h, 0.03), corner(side * (h - 0.17), -h, 0.03), corner(side * (h - 0.17), h, 0.03), corner(side * h, h, 0.03)], inside, [255, 214, 74], 0.4);
      addFace(mesh, [corner(-h, side * h, 0.034), corner(h, side * h, 0.034), corner(h, side * (h - 0.17), 0.034), corner(-h, side * (h - 0.17), 0.034)], inside, [255, 214, 74], 0.4);
    }
    const star = [];
    for (let i = 0; i < 10; i += 1) {
      const reach = i % 2 === 0 ? 0.42 : 0.2;
      star.push(corner(Math.sin((i * Math.PI) / 5) * reach, Math.cos((i * Math.PI) / 5) * reach, 0.05));
    }
    addFace(mesh, star, inside, [255, 255, 246], 0.3);
  };
  const origin = [0, 0, 0];
  for (const side of [-1, 1]) {
    face((a, b, out) => [side * (h + out), a, b], origin);
    face((a, b, out) => [a, side * (h + out), b], origin);
    face((a, b, out) => [a, b, side * (h + out)], origin);
  }
  return bake(mesh);
}

export function buildCoconutMesh() {
  const mesh = createMesh();
  ball(mesh, [0, 0, 0], [0.56, 0.56, 0.56], 9, 14, (latitude, longitude) => {
    for (const [la, lo] of [[62, 0], [38, 40], [38, -40]]) if (Math.hypot(latitude - la, longitude - lo) < 17) return [48, 26, 16];
    return (Math.round(latitude / 20) + Math.round(longitude / 26)) % 2 === 0 ? [150, 92, 46] : [176, 114, 62];
  }, 0.3);
  return bake(mesh);
}
