// Particles and loose items: drift sparks, tyre smoke, sand, spray, splinters, confetti, plus the tide
// wave and oil slicks. Each lives in the world, so the camera can film it from anywhere.
import { DRIFT } from '../config.js';
import { clamp, seededRandom } from '../random.js';
import { driftLevel } from '../race/kart.js';
import { makeCanvas } from '../art/textures.js';
import { starShape } from '../art/sprites.js';

const LIMIT = 1100;
const CONFETTI = ['#ff4a3a', '#ffd23c', '#19d3d0', '#ffffff', '#9a4bf5', '#4ade5a', '#ff7ab8', '#2f8bff'];

function softPuff(color) {
  const canvas = makeCanvas(96, 96);
  const context = canvas.getContext('2d');
  const glow = context.createRadialGradient(44, 40, 4, 48, 48, 47);
  glow.addColorStop(0, `rgba(${color},0.95)`);
  glow.addColorStop(0.45, `rgba(${color},0.55)`);
  glow.addColorStop(1, `rgba(${color},0)`);
  context.fillStyle = glow;
  context.fillRect(0, 0, 96, 96);
  return canvas;
}

export function createEffects(course, seed = 9) {
  const random = seededRandom(seed);
  const particles = [];
  const puffs = { smoke: softPuff('255,255,255'), sand: softPuff('244,212,146'), grass: softPuff('150,196,92'), spray: softPuff('214,250,255'), ink: softPuff('86,48,170') };

  function add(kind, x, y, z, vx, vy, vz, life, size, color) {
    if (particles.length >= LIMIT) particles.shift();
    particles.push({ kind, x, y, z, vx, vy, vz, age: 0, life, size, color, spin: random() * 6.28 });
  }

  const wide = (reach) => (random() - 0.5) * 2 * reach;

  /** The rear wheels' contact points. */
  function rearWheels(kart) {
    const fx = Math.cos(kart.yaw);
    const fy = Math.sin(kart.yaw);
    return [-1, 1].map((side) => [kart.x - fx * 1 + fy * side * 0.95, kart.y - fy * 1 - fx * side * 0.95]);
  }

  /** What each kart throws up this step. `mark` lays rubber on the road. */
  function trail(kart, time, mark) {
    if (kart.rescueTime > 0) return;
    const wheels = rearWheels(kart);
    const back = [-Math.cos(kart.course), -Math.sin(kart.course)];
    const sliding = kart.drift !== 0 && !kart.airborne;
    const soft = kart.surface === 'sand' || kart.surface === 'trail' || kart.surface === 'sandbar' ? 'sand' : kart.surface === 'grass' ? 'grass' : null;
    // Low-tide trail: glowing plankton spores kick up behind the wheels.
    if (kart.onTrail && Math.abs(kart.speed) > 4 && random() < 0.75) {
      add('spark', wheels[0][0], wheels[0][1], kart.z + 0.16, back[0] * 3 + wide(2.2), back[1] * 3 + wide(2.2), 1.2 + random() * 2.2, 0.35 + random() * 0.3, 0.09, random() < 0.5 ? '#38f5e6' : '#b8fff4');
    }
    if (kart.gliderTime > 0 && random() < 0.6) {
      add('spark', kart.x, kart.y, kart.z + 0.9, back[0] * 5 + wide(2.6), back[1] * 5 + wide(2.6), wide(1.2), 0.3, 0.09, '#7fe8ff');
    }
    if (kart.inkTime > 0 && Math.abs(kart.speed) > 5 && random() < 0.35) {
      add('puff', kart.x, kart.y, kart.z + 0.5, back[0] * 2 + wide(1.4), back[1] * 2 + wide(1.4), 0.8, 0.5, 0.5, 'ink');
    }
    if ((sliding || kart.spinTime > 0) && !soft && !kart.place.deck) {
      if (kart.lastWheels) wheels.forEach((wheel, i) => mark(kart.lastWheels[i][0], kart.lastWheels[i][1], wheel[0], wheel[1], time));
      kart.lastWheels = wheels;
    } else kart.lastWheels = null;
    for (const [x, y] of wheels) {
      if (sliding) {
        const level = driftLevel(kart);
        if (random() < 0.42) add('puff', x, y, kart.z + 0.2, back[0] * 4 + wide(1.3), back[1] * 4 + wide(1.3), 0.9 + random(), 0.55 + random() * 0.35, 0.5 + random() * 0.4, soft ?? 'smoke');
        if (level > 0) {
          for (let i = 0; i < 3; i += 1) add('spark', x, y, kart.z + 0.12, back[0] * (4 + random() * 9) + wide(4), back[1] * (4 + random() * 9) + wide(4), 1.6 + random() * 4.6, 0.22 + random() * 0.3, 0.07 + random() * 0.07, DRIFT.colors[level - 1]);
        }
      } else if (soft && Math.abs(kart.speed) > 6 && random() < 0.55) {
        add('puff', x, y, kart.z + 0.15, back[0] * 3 + wide(1.6), back[1] * 3 + wide(1.6), 1.4 + random() * 1.4, 0.5 + random() * 0.4, 0.45 + random() * 0.5, soft);
      }
      if (kart.boostTime > 0 && random() < 0.7) add('spark', x, y, kart.z + 0.6, back[0] * 8 + wide(2), back[1] * 8 + wide(2), wide(1.6), 0.25 + random() * 0.2, 0.09, random() < 0.5 ? '#ffb02e' : '#ffe98a');
    }
  }

  function burst(count, make) {
    for (let i = 0; i < count; i += 1) make(random() * Math.PI * 2, random());
  }

  /** Turn something the race reported into something to see. */
  function react({ type, kart, detail, other }) {
    const { x, y, z } = kart;
    if (type === 'strike') {
      burst(22, (angle, share) => add('spark', x, y, z + 0.8, Math.cos(angle) * 10 * share, Math.sin(angle) * 10 * share, 3 + share * 6, 0.5, 0.12, random.pick(['#ffd23c', '#ff7a1a', '#ffffff'])));
      burst(10, (angle, share) => add('puff', x, y, z + 0.6, Math.cos(angle) * 5 * share, Math.sin(angle) * 5 * share, 2 + share * 2, 0.7, 0.6 + share * 0.4, 'smoke'));
      if (detail && detail.kind === 'oil') burst(14, (angle, share) => add('chip', detail.x, detail.y, detail.z + 0.2, Math.cos(angle) * 5 * share, Math.sin(angle) * 5 * share, 2 + share * 4, 0.7, 0.12, random.pick(['#6a4bd6', '#b9a4ff', '#1a1230'])));
    } else if (type === 'waveHit') {
      burst(18, (angle, share) => add('puff', x, y, z + 0.6, Math.cos(angle) * 4 * share, Math.sin(angle) * 4 * share, 2 + share * 3, 0.7, 0.5 + share * 0.3, 'spray'));
    } else if (type === 'inked') {
      burst(16, (angle, share) => add('chip', x, y, z + 1.4, Math.cos(angle) * 6 * share, Math.sin(angle) * 6 * share, 2 + share * 4, 0.8, 0.14 + share * 0.08, random.pick(['#5a34c8', '#8f6cff', '#22124a', '#39e0ff'])));
    } else if (type === 'warp') {
      burst(28, (angle, share) => add('spark', x, y, z + 0.7, Math.cos(angle) * 9 * share, Math.sin(angle) * 9 * share, 2 + share * 5, 0.55, 0.12, random.pick(['#38f5e2', '#a8fff0', '#ffffff'])));
    } else if (type === 'rival') {
      burst(10, (angle, share) => add('star', x, y, z + 2.2, Math.cos(angle) * 5 * share, Math.sin(angle) * 5 * share, 2 + share * 2, 0.7, 0.3, '#ff4b3e'));
    } else if (type === 'trail') {
      burst(26, (angle, share) => add('spark', x, y, z + 0.4, Math.cos(angle) * 6 * share, Math.sin(angle) * 6 * share, 2 + share * 4, 0.8, 0.11, random.pick(['#38f5e6', '#b8fff4', '#ffffff'])));
    } else if (type === 'crate') {
      burst(16, (angle, share) => add('chip', detail.x, detail.y, detail.z + 0.9, Math.cos(angle) * (3 + share * 6) + Math.cos(kart.course) * 9, Math.sin(angle) * (3 + share * 6) + Math.sin(kart.course) * 9, 2 + share * 5, 0.6 + share * 0.4, 0.07 + share * 0.08, random.pick(['#ffa63c', '#f08a2c', '#ffd23c', '#fff6dc'])));
      burst(14, (angle, share) => add('spark', detail.x, detail.y, detail.z + 1, Math.cos(angle) * 9 * share, Math.sin(angle) * 9 * share, 3 + share * 5, 0.4 + share * 0.3, 0.1, '#ffe98a'));
    } else if (type === 'spin') burst(12, (angle) => add('star', x, y, z + 1.4, Math.cos(angle) * 4.5, Math.sin(angle) * 4.5, 3 + random() * 2, 0.9, 0.36, '#ffd23c'));
    else if (type === 'bump') burst(5, (angle, share) => add('spark', x, y, z + 0.6, Math.cos(angle) * 6 * share, Math.sin(angle) * 6 * share, 2 + share * 3, 0.3, 0.08, '#fff3c0'));
    else if (type === 'shieldBreak') burst(20, (angle, share) => add('chip', x, y, z + 0.9, Math.cos(angle) * 7, Math.sin(angle) * 7, 2 + share * 4, 0.6, 0.11, random.pick(['#ff5f86', '#ffb54a', '#ffffff'])));
    else if (type === 'miniTurbo') burst(18, (angle, share) => add('spark', x, y, z + 0.4, Math.cos(angle) * 8 * share - Math.cos(kart.course) * 8, Math.sin(angle) * 8 * share - Math.sin(kart.course) * 8, 1 + share * 4, 0.45, 0.12, DRIFT.colors[detail - 1]));
    else if (type === 'splash') burst(46, (angle, share) => add('puff', x, y, 0.2, Math.cos(angle) * 5 * share, Math.sin(angle) * 5 * share, 4 + share * 6, 0.8 + share * 0.4, 0.5 + share * 0.4, 'spray'));
    else if (type === 'land') burst(8, (angle) => add('puff', x, y, z + 0.1, Math.cos(angle) * 4, Math.sin(angle) * 4, 0.6, 0.5, 0.6, 'smoke'));
    else if (type === 'finish' && kart.isPlayer) celebrate(detail === 1 ? 420 : 160);
  }

  /** Confetti cannons at both feet of the arch, and a cloud of it over the line. */
  function celebrate(count) {
    const line = course.samples[0];
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const lateral = side * (line.half + 1.4);
      const speed = 6 + random() * 11;
      const color = random.pick(CONFETTI);
      if (i % 3 === 0) add('confetti', line.x + line.rx * wide(9) + line.tx * wide(14), line.y + line.ry * wide(9) + line.ty * wide(14), 6 + random() * 6, wide(1.5), wide(1.5), wide(1), 5 + random() * 2.5, 0.15 + random() * 0.13, color);
      else add('confetti', line.x + line.rx * lateral, line.y + line.ry * lateral, 1.5, -side * line.rx * speed * 0.7 + line.tx * (2 + random() * 11), -side * line.ry * speed * 0.7 + line.ty * (2 + random() * 11), 7 + random() * 9, 4.5 + random() * 3, 0.15 + random() * 0.13, color);
    }
  }

  /** Keep it raining round the winner for as long as the camera circles. */
  function shower(kart) {
    for (let i = 0; i < 3; i += 1) add('confetti', kart.x + wide(11), kart.y + wide(11), kart.z + 7 + random() * 2, wide(1.4), wide(1.4), -1, 4.5, 0.13 + random() * 0.12, random.pick(CONFETTI));
  }

  function step(dt) {
    let kept = 0;
    for (const particle of particles) {
      particle.age += dt;
      if (particle.age >= particle.life) continue;
      const light = particle.kind === 'confetti';
      const drag = light ? 1.6 : particle.kind === 'puff' ? 2.2 : 0.7;
      const hold = Math.max(0, 1 - drag * dt);
      particle.vx *= hold;
      particle.vy *= hold;
      if (light) particle.vz = Math.max(-1.7, particle.vz * hold - 6 * dt);
      else if (particle.kind !== 'puff') particle.vz -= 13 * dt;
      else if (particle.color === 'spray') particle.vz -= 11 * dt;
      particle.x += particle.vx * dt + (light ? Math.sin(particle.age * 3 + particle.spin) * dt : 0);
      particle.y += particle.vy * dt;
      particle.z = Math.max(0.03, particle.z + particle.vz * dt);
      particles[kept] = particle;
      kept += 1;
    }
    particles.length = kept;
  }

  function drawParticle(context, camera, particle) {
    if (!camera.project(particle.x, particle.y, particle.z)) return;
    const { x, y, depth } = camera.spot;
    if (depth < 1.2) return;
    const left = 1 - particle.age / particle.life;
    const size = camera.scaleAt(depth) * particle.size;
    if (particle.kind === 'puff') {
      const grown = size * (1 + (1 - left) * 2.2);
      // Thin the smoke right in front of the lens, or a pack sliding ahead hides the road.
      context.globalAlpha = left * 0.44 * clamp((depth - 4.6) / 5, 0, 1);
      context.drawImage(puffs[particle.color], x - grown, y - grown, grown * 2, grown * 2);
      context.globalAlpha = 1;
    } else if (particle.kind === 'spark') {
      if (!camera.project(particle.x - particle.vx * 0.06, particle.y - particle.vy * 0.06, particle.z - particle.vz * 0.06)) return;
      const tail = [camera.spot.x, camera.spot.y];
      const length = Math.hypot(x - tail[0], y - tail[1]) || 1;
      const head = clamp(size, 0.8, camera.height * 0.0036);
      const nx = (-(y - tail[1]) / length) * head;
      const ny = ((x - tail[0]) / length) * head;
      context.globalAlpha = Math.min(1, left * 1.7) * clamp((depth - 1.6) / 2, 0, 1);
      for (const [color, width] of [[particle.color, 1.9], ['#ffffff', 0.8]]) {
        context.fillStyle = color;
        context.beginPath();
        context.moveTo(tail[0], tail[1]);
        context.lineTo(x + nx * width, y + ny * width);
        context.lineTo(x + ((x - tail[0]) / length) * head * width, y + ((y - tail[1]) / length) * head * width);
        context.lineTo(x - nx * width, y - ny * width);
        context.fill();
      }
      context.globalAlpha = 1;
    } else if (particle.kind === 'star') {
      context.fillStyle = particle.color;
      context.strokeStyle = '#7a3a08';
      context.lineWidth = clamp(size * 0.2, 1, camera.height * 0.006);
      starShape(context, x, y, Math.min(size, camera.height * 0.035), particle.age * 7);
      context.stroke();
      context.fill();
    } else {
      const turn = particle.spin + particle.age * (particle.kind === 'confetti' ? 5 : 12);
      context.save();
      context.translate(x, y);
      context.rotate(turn * 0.6);
      context.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(turn)));
      context.globalAlpha = Math.min(1, left * 4);
      context.fillStyle = particle.color;
      const half = Math.min(size, camera.height * 0.016);
      context.fillRect(-half, -half * 0.62, half * 2, half * 1.24);
      if (particle.kind === 'chip' && half > 3) {
        context.strokeStyle = 'rgba(74,34,10,0.75)';
        context.lineWidth = 1.4;
        context.strokeRect(-half, -half * 0.62, half * 2, half * 1.24);
      }
      context.restore();
    }
  }

  function drawOil(context, camera, slick, time) {
    const grow = Math.min(1, slick.age * 5);
    for (const [scale, color] of [[2.15, 'rgba(24,12,56,0.9)'], [1.7, 'rgba(74,36,150,0.75)'], [1.05, 'rgba(40,200,210,0.5)'], [0.5, 'rgba(255,130,220,0.6)']]) {
      const ring = Array.from({ length: 22 }, (_, i) => {
        const angle = (i / 22) * Math.PI * 2;
        const reach = scale * grow * (0.86 + 0.16 * Math.sin(i * 2.1 + scale * 3) + 0.03 * Math.sin(time * 2 + i));
        return [slick.x + Math.cos(angle) * reach, slick.y + Math.sin(angle) * reach * 0.86];
      });
      context.beginPath();
      camera.addRing(context, ring, slick.z + 0.03);
      context.fillStyle = color;
      context.fill();
    }
  }

  /** The tide wave: a curling wall of water across the whole road, foam on top, light through it. */
  function drawWave(context, camera, wave, time) {
    const spread = 7.4;
    const steps = 18;
    const rise = Math.min(1, wave.age * 3) * Math.min(1, (wave.life - wave.age) * 2.5);
    const fx = Math.cos(wave.heading);
    const fy = Math.sin(wave.heading);
    const point = (t, up, forward) => {
      const lateral = (t - 0.5) * 2 * spread;
      const bow = -((t - 0.5) ** 2) * 7;
      const x = wave.x + fy * lateral + fx * (bow + forward);
      const y = wave.y - fx * lateral + fy * (bow + forward);
      return camera.project(x, y, wave.z + up * rise) ? [camera.spot.x, camera.spot.y] : null;
    };
    const height = (t) => 2.5 * Math.sin(Math.PI * (0.1 + 0.8 * t)) ** 0.6 + 0.16 * Math.sin(t * 21 + time * 9);
    const sheet = (low, high, color) => {
      const lower = [];
      const upper = [];
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        lower.push(point(t, ...low(t)));
        upper.push(point(t, ...high(t)));
      }
      const outline = [...lower, ...upper.reverse()];
      if (outline.some((corner) => corner === null)) return;
      context.fillStyle = color;
      context.beginPath();
      for (const [x, y] of outline) context.lineTo(x, y);
      context.fill();
    };
    sheet(() => [0, -3], () => [0.05, -1], 'rgba(255,255,255,0.6)');
    sheet(() => [0, -1.6], (t) => [height(t), 0.2], 'rgba(10,130,190,0.92)');
    sheet((t) => [height(t) * 0.35, -1], (t) => [height(t) * 0.98, 0.2], 'rgba(24,186,214,0.92)');
    sheet((t) => [height(t) * 0.66, -0.5], (t) => [height(t) * 0.98, 0.3], 'rgba(130,244,240,0.9)');
    for (let i = 0; i <= steps * 2; i += 1) {
      const t = i / (steps * 2);
      const top = point(t, height(t) + 0.05, 0.55 + 0.2 * Math.sin(i * 1.7 + time * 12));
      if (!top) continue;
      const size = camera.scaleAt(camera.spot.depth) * (0.28 + 0.13 * Math.sin(i * 2.3 + time * 7));
      context.fillStyle = i % 3 === 0 ? '#d6fbff' : '#ffffff';
      context.beginPath();
      context.arc(top[0], top[1], Math.max(0.5, size), 0, 7);
      context.fill();
    }
  }

  return { particles, trail, react, step, shower, celebrate, drawParticle, drawOil, drawWave, clear: () => { particles.length = 0; } };
}
