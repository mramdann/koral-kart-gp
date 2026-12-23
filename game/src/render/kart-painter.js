// Paints polygon models onto the canvas: transforms, sun and sky light, back-to-front order, a dark
// outline that keeps karts readable when small, layered soft shadows, exhaust flames and shields.
import { clamp } from '../random.js';
import { FONT_DISPLAY, SPIN } from '../config.js';
import { RACERS } from '../race/roster.js';
import { buildCoconutMesh, buildCrateMesh, buildKartMeshes, WHEELS } from '../art/kart-mesh.js';
import { SUN_BEARING } from './sky.js';

/** Toward the sun, for shading. */
const SUN = [Math.cos(SUN_BEARING) * 0.62, Math.sin(SUN_BEARING) * 0.62, 0.785];

/** Crates glow from inside, so they stay bright on their shaded side. */
const CRATE_LIGHT = [255, 196, 70, 0.14];

export function createKartPainter() {
  const models = new Map(RACERS.map((racer) => [racer.id, buildKartMeshes(racer)]));
  const crateMesh = buildCrateMesh();
  const coconutMesh = buildCoconutMesh();
  /** Faces waiting to be drawn, reused between models. */
  const queue = [];
  let queued = 0;
  const screen = new Float64Array(9000);

  /** Compose a kart-space rotation (columns are where forward, right and up end up). */
  function turnedBasis(yaw, dive, lean) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cd = Math.cos(dive);
    const sd = Math.sin(dive);
    const cl = Math.cos(lean);
    const sl = Math.sin(lean);
    const forward = [cy, sy, 0];
    const right = [sy, -cy, 0];
    const f = [forward[0] * cd, forward[1] * cd, -sd];
    const u0 = [forward[0] * sd, forward[1] * sd, cd];
    return {
      f,
      r: [right[0] * cl - u0[0] * sl, right[1] * cl - u0[1] * sl, -u0[2] * sl],
      u: [right[0] * sl + u0[0] * cl, right[1] * sl + u0[1] * cl, u0[2] * cl],
    };
  }

  /** Spin a part about its own right axis (wheels) and turn it about up (steering, heads). */
  function partBasis(base, roll, turn) {
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    const ct = Math.cos(turn);
    const st = Math.sin(turn);
    const mix = (a, b, x, y) => [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y];
    const f = mix(base.f, base.r, ct, st);
    const r = mix(base.f, base.r, -st, ct);
    return { f: mix(f, base.u, cr, -sr), r, u: mix(f, base.u, sr, cr) };
  }

  /** Light a mesh, project it and queue the faces that look at the camera. */
  function queueMesh(camera, mesh, origin, basis, scale = 1, nearer = 0, tint = null) {
    const { f, r, u } = basis;
    const toView = (v) => {
      const forward = v[0] * camera.cosYaw + v[1] * camera.sinYaw;
      return [v[0] * camera.sinYaw - v[1] * camera.cosYaw, forward * camera.sinPitch + v[2] * camera.cosPitch, forward * camera.cosPitch - v[2] * camera.sinPitch];
    };
    const from = toView([origin[0] - camera.x, origin[1] - camera.y, origin[2] - camera.z]);
    const vf = toView(f);
    const vr = toView(r);
    const vu = toView(u);
    const { points, count, faces } = mesh;
    for (let i = 0; i < count; i += 1) {
      const a = points[i * 3] * scale;
      const b = points[i * 3 + 1] * scale;
      const c = points[i * 3 + 2] * scale;
      const depth = from[2] + vf[2] * a + vr[2] * b + vu[2] * c;
      if (depth < camera.near) return;
      const zoom = camera.focal / depth;
      screen[i * 3] = camera.centreX + (from[0] + vf[0] * a + vr[0] * b + vu[0] * c) * zoom;
      screen[i * 3 + 1] = camera.centreY - (from[1] + vf[1] * a + vr[1] * b + vu[1] * c) * zoom;
      screen[i * 3 + 2] = depth;
    }
    const sunF = f[0] * SUN[0] + f[1] * SUN[1] + f[2] * SUN[2];
    const sunR = r[0] * SUN[0] + r[1] * SUN[1] + r[2] * SUN[2];
    const sunU = u[0] * SUN[0] + u[1] * SUN[1] + u[2] * SUN[2];
    for (const face of faces) {
      const [nf, nr, nu] = face.normal;
      const { middle } = face;
      const mx = from[0] + (vf[0] * middle[0] + vr[0] * middle[1] + vu[0] * middle[2]) * scale;
      const my = from[1] + (vf[1] * middle[0] + vr[1] * middle[1] + vu[1] * middle[2]) * scale;
      const mz = from[2] + (vf[2] * middle[0] + vr[2] * middle[1] + vu[2] * middle[2]) * scale;
      const nx = vf[0] * nf + vr[0] * nr + vu[0] * nu;
      const ny = vf[1] * nf + vr[1] * nr + vu[1] * nu;
      const nz = vf[2] * nf + vr[2] * nr + vu[2] * nu;
      const facing = nx * mx + ny * my + nz * mz;
      if (facing >= 0) continue;
      const up = f[2] * nf + r[2] * nr + u[2] * nu;
      const sun = Math.max(0, sunF * nf + sunR * nr + sunU * nu);
      const sky = 0.5 + 0.5 * up;
      const range = Math.hypot(mx, my, mz);
      const rim = (1 + facing / range) ** 3;
      const shine = face.gloss * (Math.max(0, sun - 0.72) * 3.2) ** 2 * 60 + rim * 34 * sky;
      const [cr, cg, cb] = face.color;
      let red = cr * (0.52 + 0.2 * sky + 0.52 * sun) + shine;
      let green = cg * (0.52 + 0.22 * sky + 0.48 * sun) + shine;
      let blue = cb * (0.57 + 0.27 * sky + 0.38 * sun) + shine;
      if (tint !== null) {
        red += (tint[0] - red) * tint[3];
        green += (tint[1] - green) * tint[3];
        blue += (tint[2] - blue) * tint[3];
      }
      const entry = queue[queued] ?? (queue[queued] = { depth: 0, color: '', xs: [], size: 0 });
      entry.depth = range - nearer;
      entry.color = `rgb(${red > 255 ? 255 : red | 0},${green > 255 ? 255 : green | 0},${blue > 255 ? 255 : blue | 0})`;
      entry.size = face.corners.length;
      for (let i = 0; i < face.corners.length; i += 1) {
        entry.xs[i * 2] = screen[face.corners[i] * 3];
        entry.xs[i * 2 + 1] = screen[face.corners[i] * 3 + 1];
      }
      queued += 1;
    }
  }

  function traceFace(context, entry) {
    const { xs, size } = entry;
    context.moveTo(xs[0], xs[1]);
    for (let i = 1; i < size; i += 1) context.lineTo(xs[i * 2], xs[i * 2 + 1]);
    context.closePath();
  }

  /** Trace a face half a pixel larger all round, so no seam shows between it and its neighbours. */
  function traceSnugFace(context, entry) {
    const { xs, size } = entry;
    let middleX = 0;
    let middleY = 0;
    for (let i = 0; i < size; i += 1) {
      middleX += xs[i * 2] / size;
      middleY += xs[i * 2 + 1] / size;
    }
    for (let i = 0; i < size; i += 1) {
      const dx = xs[i * 2] - middleX;
      const dy = xs[i * 2 + 1] - middleY;
      const grow = 1 + 0.6 / (Math.abs(dx) + Math.abs(dy) + 0.2);
      if (i === 0) context.moveTo(middleX + dx * grow, middleY + dy * grow);
      else context.lineTo(middleX + dx * grow, middleY + dy * grow);
    }
  }

  /** Draw what is queued: one dark outline round it all, then every face from the back. */
  function flush(context, outlineWidth) {
    const waiting = queue.slice(0, queued).sort((a, b) => b.depth - a.depth);
    queued = 0;
    context.lineJoin = 'round';
    if (outlineWidth > 0.4) {
      context.beginPath();
      for (const entry of waiting) traceFace(context, entry);
      context.strokeStyle = 'rgba(18,14,40,0.9)';
      context.lineWidth = outlineWidth;
      context.stroke();
    }
    // Neighbours in the order that share a colour go down in one fill.
    let color = '';
    for (const entry of waiting) {
      if (entry.color !== color) {
        if (color !== '') context.fill();
        color = entry.color;
        context.beginPath();
        context.fillStyle = color;
      }
      traceSnugFace(context, entry);
    }
    if (color !== '') context.fill();
  }

  /** Four soft layers of shade, thrown away from the sun and thinning as the kart leaves the ground. */
  function drawShadow(context, camera, kart, ground) {
    const height = Math.max(0, kart.z - ground);
    const fade = 1 / (1 + height * 1.1);
    const throwX = -SUN[0] * (0.42 + height);
    const throwY = -SUN[1] * (0.42 + height);
    const fx = Math.cos(kart.yaw);
    const fy = Math.sin(kart.yaw);
    for (const [grow, strength, shift] of [[1.3, 0.1, 1], [1.14, 0.15, 0.8], [0.98, 0.2, 0.5], [0.8, 0.22, 0.2]]) {
      const ring = [];
      for (let i = 0; i < 20; i += 1) {
        const angle = (i / 20) * Math.PI * 2;
        const round = (value) => Math.sign(value) * Math.abs(value) ** 0.55;
        const a = round(Math.cos(angle)) * 1.62 * grow;
        const b = round(Math.sin(angle)) * 1.1 * grow;
        ring.push([kart.x + throwX * shift + fx * a + fy * b, kart.y + throwY * shift + fy * a - fx * b]);
      }
      context.beginPath();
      camera.addRing(context, ring, ground + 0.02);
      context.fillStyle = `rgba(14,12,44,${strength * fade})`;
      context.fill();
    }
  }

  /** Text laid on a panel of the kart: `across` and `down` are the panel's local directions. */
  function drawDecal(context, camera, origin, basis, at, across, down, text, ink, plate) {
    const world = (p) => [0, 1, 2].map((i) => origin[i] + basis.f[i] * p[0] + basis.r[i] * p[1] + basis.u[i] * p[2]);
    const corner = (p) => (camera.project(...world(p)) ? [camera.spot.x, camera.spot.y] : null);
    const centre = corner(at);
    const right = corner(at.map((value, i) => value + across[i]));
    const below = corner(at.map((value, i) => value + down[i]));
    if (!centre || !right || !below) return;
    const ax = right[0] - centre[0];
    const ay = right[1] - centre[1];
    const bx = below[0] - centre[0];
    const by = below[1] - centre[1];
    if (ax * by - ay * bx <= 2) return;
    context.save();
    context.transform(ax / 50, ay / 50, bx / 50, by / 50, centre[0], centre[1]);
    context.fillStyle = 'rgba(18,14,40,0.9)';
    context.beginPath();
    context.arc(0, 0, 56, 0, 7);
    context.fill();
    context.fillStyle = plate;
    context.beginPath();
    context.arc(0, 0, 49, 0, 7);
    context.fill();
    context.fillStyle = ink;
    context.font = `900 58px ${FONT_DISPLAY}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 0, 4);
    context.restore();
  }

  function drawFlames(context, camera, kart, origin, basis, time) {
    const strength = clamp(kart.boostTime * 3, 0, 1);
    if (strength <= 0) return;
    context.save();
    context.globalCompositeOperation = 'lighter';
    for (const side of [-1, 1]) {
      const at = (back, up) => [0, 1, 2].map((i) => origin[i] - basis.f[i] * back + basis.r[i] * side * 0.42 + basis.u[i] * up);
      if (!camera.project(...at(1.74, 0.67))) continue;
      const { x, y, depth } = camera.spot;
      const flicker = 0.8 + 0.2 * Math.sin(time * 61 + side * 2 + kart.index);
      if (!camera.project(...at(1.74 + 1.9 * strength * flicker, 0.92))) continue;
      const tipX = camera.spot.x;
      const tipY = camera.spot.y;
      const size = camera.scaleAt(depth) * 0.24;
      for (const [grow, color] of [[2.5, 'rgba(255,110,20,0.5)'], [1.6, 'rgba(255,190,40,0.75)'], [0.85, 'rgba(255,255,220,0.95)']]) {
        const glow = context.createRadialGradient(x, y, 0, x, y, size * grow * 1.4);
        glow.addColorStop(0, color);
        glow.addColorStop(1, 'rgba(255,80,0,0)');
        context.fillStyle = glow;
        context.beginPath();
        context.arc(x, y, size * grow * 1.4, 0, 7);
        context.fill();
        context.fillStyle = color;
        const dx = tipX - x;
        const dy = tipY - y;
        const length = Math.hypot(dx, dy) || 1;
        const px = (-dy / length) * size * grow * 0.55;
        const py = (dx / length) * size * grow * 0.55;
        const share = 0.5 + grow * 0.2;
        context.beginPath();
        context.moveTo(x + px, y + py);
        context.quadraticCurveTo(x + dx * share * 0.6 + px, y + dy * share * 0.6 + py, x + dx * share, y + dy * share);
        context.quadraticCurveTo(x + dx * share * 0.6 - px, y + dy * share * 0.6 - py, x - px, y - py);
        context.fill();
      }
    }
    context.restore();
  }

  /** Coral Shield: a glassy bubble with a turning ring of coral beads. */
  function drawShield(context, camera, kart, time) {
    if (kart.shieldTime <= 0 && kart.rescueTime <= 0) return;
    if (!camera.project(kart.x, kart.y, kart.z + 0.85)) return;
    const { x, y, depth } = camera.spot;
    const radius = camera.scaleAt(depth) * 1.85;
    const fading = kart.shieldTime > 0 && kart.shieldTime < 1.5 ? 0.5 + 0.5 * Math.sin(time * 18) : 1;
    const rescue = kart.rescueTime > 0;
    const glass = context.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
    glass.addColorStop(0, 'rgba(255,255,255,0.5)');
    glass.addColorStop(0.45, rescue ? 'rgba(120,235,255,0.14)' : 'rgba(255,180,200,0.05)');
    glass.addColorStop(0.85, rescue ? 'rgba(60,210,240,0.3)' : 'rgba(255,110,150,0.2)');
    glass.addColorStop(1, rescue ? 'rgba(200,250,255,0.85)' : 'rgba(255,220,226,0.9)');
    context.globalAlpha = fading;
    context.fillStyle = glass;
    context.beginPath();
    context.arc(x, y, radius, 0, 7);
    context.fill();
    if (!rescue) {
      for (let i = 0; i < 12; i += 1) {
        const angle = (i / 12) * Math.PI * 2 + time * 2.6;
        const front = Math.sin(angle) > 0;
        context.fillStyle = i % 2 === 0 ? (front ? '#ff5f86' : '#b8406a') : (front ? '#ffb54a' : '#b87a3a');
        const bead = radius * (front ? 0.1 : 0.065);
        const beadX = x + Math.cos(angle) * radius * 1.02;
        const beadY = y + Math.sin(angle) * radius * 0.3;
        context.beginPath();
        context.arc(beadX, beadY, bead, 0, 7);
        context.fill();
        context.fillStyle = 'rgba(255,255,255,0.75)';
        context.beginPath();
        context.arc(beadX - bead * 0.3, beadY - bead * 0.35, bead * 0.32, 0, 7);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }

  /** Status dressing around a kart: a grudge badge, ink from a Storm Squid, Manta Glider wings. */
  function drawStatus(context, camera, kart, time) {
    if (!camera.project(kart.x, kart.y, kart.z + 0.9)) return;
    const { x, y, depth } = camera.spot;
    const scale = camera.scaleAt(depth);
    if (kart.gliderTime > 0) {
      const flap = 1 + 0.08 * Math.sin(time * 9 + kart.index);
      context.save();
      context.globalAlpha = 0.85;
      for (const side of [-1, 1]) {
        const wing = context.createLinearGradient(x, y - scale * 0.5, x + side * scale * 2.1, y - scale * 0.1);
        wing.addColorStop(0, '#2f6bff');
        wing.addColorStop(1, '#7fe8ff');
        context.fillStyle = wing;
        context.beginPath();
        context.moveTo(x + side * scale * 0.45, y - scale * 0.42);
        context.quadraticCurveTo(x + side * scale * 1.4, y - scale * 1.25 * flap, x + side * scale * 2.25, y - scale * 0.82 * flap);
        context.quadraticCurveTo(x + side * scale * 1.55, y - scale * 0.36, x + side * scale * 0.85, y - scale * 0.06);
        context.closePath();
        context.fill();
      }
      context.restore();
    }
    if (kart.inkTime > 0) {
      context.save();
      context.globalAlpha = Math.min(0.82, kart.inkTime * 0.5);
      context.fillStyle = '#2a145e';
      for (const [dx, dy, r] of [[-0.5, -0.75, 0.6], [0.22, -0.62, 0.68], [0.01, -0.95, 0.52], [-0.15, -0.42, 0.5]]) {
        context.beginPath();
        context.ellipse(x + scale * dx, y + scale * dy, scale * r, scale * r * 0.78, dx * 2, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    }
    if (kart.rivalTime > 0 && !kart.isPlayer) {
      if (!camera.project(kart.x, kart.y, kart.z + 3.05)) return;
      const { x: bx, y: by } = camera.spot;
      const tall = clamp(scale * 0.52, 14, 34);
      const bob = Math.sin(time * 8 + kart.index) * tall * 0.08;
      context.save();
      context.translate(bx, by + bob);
      const wide = tall * 3.3;
      context.fillStyle = '#e8241c';
      context.strokeStyle = '#ffffff';
      context.lineWidth = Math.max(2, tall * 0.13);
      context.beginPath();
      context.roundRect(-wide / 2, -tall, wide, tall * 1.42, tall * 0.42);
      context.fill();
      context.stroke();
      context.fillStyle = '#ffffff';
      context.font = `italic 900 ${Math.round(tall * 0.94)}px ${FONT_DISPLAY}`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('RIVAL!', 0, tall * 0.24);
      context.restore();
    }
  }

  function drawKart(context, camera, kart, time) {
    if (!camera.project(kart.x, kart.y, kart.z + 0.5) || camera.spot.depth < 1.6) return;
    const { depth, x } = camera.spot;
    const scale = camera.scaleAt(depth);
    if (x < -scale * 2.4 || x > camera.width + scale * 2.4 || depth > 260) return;
    drawShadow(context, camera, kart, kart.place.z);

    const wide = scale * 2.9;
    const fine = wide > (camera.sparing ? 420 : 120);
    const model = models.get(kart.racer.id)[fine ? 0 : 1];
    const hopping = kart.hop > 0 ? Math.sin(kart.hop * Math.PI) * 0.34 : 0;
    const idle = Math.sin(time * 31 + kart.index * 2) * 0.008;
    const slope = kart.airborne ? -0.05 : -Math.atan2(kart.rise, Math.max(8, Math.abs(kart.speed)));
    const flat = turnedBasis(kart.yaw, slope, 0);
    const sprung = turnedBasis(kart.yaw, slope + kart.dive, -kart.lean);
    const lift = kart.z + hopping;
    const origin = [kart.x, kart.y, lift + idle - kart.squash * 0.12];
    const at = (basis, f, r, u) => [0, 1, 2].map((i) => origin[i] + basis.f[i] * f + basis.r[i] * r + basis.u[i] * u);
    const tint = kart.soakTime > 0 ? [60, 190, 230, 0.32] : null;

    queueMesh(camera, model.body, origin, sprung, 1, 0, tint);
    for (const wheel of WHEELS) {
      const mesh = wheel.front ? model.frontWheel : model.rearWheel;
      const centre = [0, 1, 2].map((i) => [kart.x, kart.y, lift][i] + flat.f[i] * wheel.forward + flat.r[i] * wheel.right + flat.u[i] * wheel.radius);
      queueMesh(camera, mesh, centre, partBasis(flat, kart.wheelTurn * (0.45 / wheel.radius), wheel.front ? kart.steer * 0.42 + kart.driftAngle * 0.5 * (kart.drift === 0 ? 0 : -1) : 0), 1, 0.12);
    }
    const leaning = turnedBasis(kart.yaw, slope + kart.dive * 0.5, kart.lean * 1.4);
    queueMesh(camera, kart.cheer > 0.5 ? model.cheer : model.torso, origin, leaning, 1, 0.1, tint);
    const nod = kart.spinTime > 0 ? Math.sin((kart.spinTime / SPIN.time) * 20) * 0.2 : 0;
    const look = partBasis(leaning, nod, kart.steer * 0.32 + kart.driftAngle * 0.6);
    queueMesh(camera, model.head, at(leaning, -0.3, 0, 1.45), look, 1, 0.3, tint);
    flush(context, clamp(scale * 0.05, 1.4, 6.5));

    if (wide > 70) {
      const { racer } = kart;
      const ahead = (camera.x - kart.x) * Math.cos(kart.yaw) + (camera.y - kart.y) * Math.sin(kart.yaw);
      if (ahead < -1.5) drawDecal(context, camera, origin, sprung, [-1.46, 0, 0.74], [0, 0.17, 0], [0, 0, -0.17], String(racer.number), '#141a33', '#ffffff');
      else if (ahead > 1.5) drawDecal(context, camera, origin, sprung, [1.16, 0, racer.shape === 'tug' ? 0.81 : 0.69], [0, -0.17, 0], [0.17, 0, -0.03], String(racer.number), '#141a33', '#ffffff');
    }
    drawFlames(context, camera, kart, origin, sprung, time);
    drawShield(context, camera, kart, time);
    drawStatus(context, camera, kart, time);
  }

  /** An item crate: spinning, bobbing, in a halo that can be read from across a corner. */
  function drawCrate(context, camera, crate, time) {
    const bob = 0.95 + Math.sin(time * 2.6 + crate.index) * 0.12;
    if (!camera.project(crate.x, crate.y, crate.z + bob) || camera.spot.depth > 170) return;
    const { x, y, depth } = camera.spot;
    const scale = camera.scaleAt(depth);
    context.beginPath();
    camera.addRing(context, Array.from({ length: 14 }, (_, i) => [crate.x + Math.cos(i * 0.4488) * 0.85, crate.y + Math.sin(i * 0.4488) * 0.85]), crate.z + 0.02);
    context.fillStyle = 'rgba(14,12,44,0.32)';
    context.fill();
    const glow = context.createRadialGradient(x, y, scale * 0.3, x, y, scale * 1.7);
    glow.addColorStop(0, 'rgba(255,240,150,0.85)');
    glow.addColorStop(0.45, 'rgba(255,214,60,0.38)');
    glow.addColorStop(1, 'rgba(255,200,40,0)');
    context.fillStyle = glow;
    context.fillRect(x - scale * 1.7, y - scale * 1.7, scale * 3.4, scale * 3.4);
    context.strokeStyle = 'rgba(120,255,240,0.9)';
    context.lineWidth = clamp(scale * 0.07, 1, 5);
    context.beginPath();
    context.ellipse(x, y, scale * 1.28, scale * (0.3 + 0.1 * Math.sin(time * 3 + crate.index)), 0.35, 0, 7);
    context.stroke();
    queueMesh(camera, crateMesh, [crate.x, crate.y, crate.z + bob], turnedBasis(time * 1.5 + crate.index * 0.7, 0.16, 0.12), 1.12, 0, CRATE_LIGHT);
    flush(context, clamp(scale * 0.05, 1.2, 5));
  }

  function drawCoconut(context, camera, nut, time) {
    const height = nut.z + 0.56 + nut.bounce;
    if (!camera.project(nut.x, nut.y, height)) return;
    const { x, y, depth } = camera.spot;
    const scale = camera.scaleAt(depth);
    context.beginPath();
    camera.addRing(context, Array.from({ length: 14 }, (_, i) => [nut.x + Math.cos(i * 0.4488) * 0.62, nut.y + Math.sin(i * 0.4488) * 0.62]), nut.z + 0.02);
    context.fillStyle = 'rgba(14,12,44,0.4)';
    context.fill();
    const glow = context.createRadialGradient(x, y, scale * 0.3, x, y, scale * 1.5);
    glow.addColorStop(0, 'rgba(255,150,40,0.75)');
    glow.addColorStop(1, 'rgba(255,90,20,0)');
    context.fillStyle = glow;
    context.fillRect(x - scale * 1.5, y - scale * 1.5, scale * 3, scale * 3);
    queueMesh(camera, coconutMesh, [nut.x, nut.y, height], partBasis(turnedBasis(nut.heading, 0, 0), time * 17, 0), 1);
    flush(context, clamp(scale * 0.045, 1, 4));
  }

  /** Volcano Shell: a blazing coconut-shaped shell that skips along the road ahead of a kart. */
  function drawShell(context, camera, shell, time) {
    const height = shell.z + 0.6 + shell.bounce * 1.15;
    if (!camera.project(shell.x, shell.y, height)) return;
    const { x, y, depth } = camera.spot;
    const scale = camera.scaleAt(depth);
    context.beginPath();
    camera.addRing(context, Array.from({ length: 14 }, (_, i) => [shell.x + Math.cos(i * 0.4488) * 0.8, shell.y + Math.sin(i * 0.4488) * 0.8]), shell.z + 0.02);
    context.fillStyle = 'rgba(40,10,10,0.45)';
    context.fill();
    const glow = context.createRadialGradient(x, y, scale * 0.2, x, y, scale * 2.1);
    glow.addColorStop(0, 'rgba(255,210,70,0.95)');
    glow.addColorStop(0.4, 'rgba(255,90,20,0.7)');
    glow.addColorStop(1, 'rgba(255,40,10,0)');
    context.fillStyle = glow;
    context.fillRect(x - scale * 2.1, y - scale * 2.1, scale * 4.2, scale * 4.2);
    queueMesh(camera, coconutMesh, [shell.x, shell.y, height], partBasis(turnedBasis(shell.heading, 0, 0), -time * 21, 0), 1.5, 0, [255, 96, 24, 0.62]);
    flush(context, clamp(scale * 0.05, 1, 4.5));
    for (let i = 0; i < 5; i += 1) {
      const angle = time * 9 + i * 1.256;
      const fx = x + Math.cos(angle) * scale * 0.9;
      const fy = y - scale * 0.2 + Math.sin(angle) * scale * 0.42;
      context.fillStyle = i % 2 === 0 ? 'rgba(255,196,60,0.85)' : 'rgba(255,110,30,0.8)';
      context.beginPath();
      context.arc(fx, fy, Math.max(1, scale * 0.11), 0, Math.PI * 2);
      context.fill();
    }
  }

  return { drawKart, drawCrate, drawCoconut, drawShell };
}
