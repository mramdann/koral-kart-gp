// Contact: karts lean on each other by weight, and bounce off rocks, posts and palm trunks.
import { KART } from '../config.js';
import { clamp, wrapAngle } from '../random.js';

/** Push two overlapping karts apart, the lighter one further, and swap a little sideways speed. */
function bumpPair(a, b, emit) {
  if (a.rescueTime > 0 || b.rescueTime > 0 || Math.abs(a.z - b.z) > 1.4) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = KART.radius * 2;
  const distance = Math.hypot(dx, dy);
  if (distance >= reach || distance < 1e-6) return;
  const nx = dx / distance;
  const ny = dy / distance;
  const total = a.racer.weight + b.racer.weight;
  const shareA = b.racer.weight / total;
  const shareB = a.racer.weight / total;
  const overlap = reach - distance;
  a.x -= nx * overlap * shareA;
  a.y -= ny * overlap * shareA;
  b.x += nx * overlap * shareB;
  b.y += ny * overlap * shareB;
  const closing = (Math.cos(a.course) * a.speed - Math.cos(b.course) * b.speed) * nx
    + (Math.sin(a.course) * a.speed - Math.sin(b.course) * b.speed) * ny;
  const force = clamp(1.6 + closing * 0.55, 1.2, 9);
  a.pushX -= nx * force * shareA;
  a.pushY -= ny * force * shareA;
  b.pushX += nx * force * shareB;
  b.pushY += ny * force * shareB;
  if (closing > 2.5) emit('bump', a, closing / 12, b);
}

function bounceOffSolid(kart, solid, emit) {
  const dx = kart.x - solid.x;
  const dy = kart.y - solid.y;
  const reach = KART.radius * 0.85 + solid.radius;
  const distance = Math.hypot(dx, dy);
  if (distance >= reach || distance < 1e-6 || kart.z > 2) return;
  const nx = dx / distance;
  const ny = dy / distance;
  kart.x = solid.x + nx * reach;
  kart.y = solid.y + ny * reach;
  const into = -(Math.cos(kart.course) * nx + Math.sin(kart.course) * ny);
  if (into <= 0) return;
  const hit = into * Math.abs(kart.speed);
  kart.pushX += nx * Math.min(8, 1.5 + hit * 0.45);
  kart.pushY += ny * Math.min(8, 1.5 + hit * 0.45);
  // Glance round the obstacle instead of stopping dead against it.
  const along = Math.atan2(nx, -ny);
  const turn = wrapAngle(along - kart.course);
  kart.course = wrapAngle(kart.course + clamp(Math.abs(turn) < Math.PI / 2 ? turn : wrapAngle(turn + Math.PI), -0.5, 0.5));
  kart.speed *= 1 - 0.62 * into;
  if (hit > 3) emit('bump', kart, hit / 18);
}

export function resolveContacts(karts, solids, emit) {
  for (let i = 0; i < karts.length; i += 1) {
    for (let j = i + 1; j < karts.length; j += 1) bumpPair(karts[i], karts[j], emit);
  }
  for (const kart of karts) {
    if (kart.rescueTime > 0 || kart.place.deck) continue;
    for (const solid of solids) bounceOffSolid(kart, solid, emit);
  }
}
