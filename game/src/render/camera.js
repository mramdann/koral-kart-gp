// The camera: turns world metres into screen pixels with true perspective, clips flat shapes to what
// the lens can see, and films the race (chase view, grid fly-in, look-back and the winner's orbit).
import { clamp, lerp, smoothstep, wrapAngle } from '../random.js';
import { INTRO_TIME, COUNTDOWN_TIME } from '../race/race.js';

const NEAR = 0.6;
const FIELD_OF_VIEW = 52 * (Math.PI / 180);

export function createCamera() {
  const camera = {
    x: 0, y: 0, z: 4, yaw: 0, pitch: 0.2, zoom: 1, width: 1280, height: 720,
    focal: 800, cosYaw: 1, sinYaw: 0, cosPitch: 1, sinPitch: 0, centreX: 640, centreY: 360, horizon: 300, spread: 1,
    /** Set on a slow machine: painters then use their plainer models and coarser strips. */
    sparing: false,
    near: NEAR, resize, aim, project, viewPoint, addRing, addQuad,
    scaleAt: (depth) => camera.focal / depth,
  };
  /** The last projected point. */
  const spot = { x: 0, y: 0, depth: 0 };
  camera.spot = spot;

  function resize(width, height) {
    camera.width = width;
    camera.height = height;
  }

  /** Recompute everything that depends on where the camera is and points; call once a frame. */
  function aim() {
    camera.focal = (camera.height / 2 / Math.tan(FIELD_OF_VIEW / 2)) * camera.zoom;
    camera.cosYaw = Math.cos(camera.yaw);
    camera.sinYaw = Math.sin(camera.yaw);
    camera.cosPitch = Math.cos(camera.pitch);
    camera.sinPitch = Math.sin(camera.pitch);
    camera.centreX = camera.width / 2;
    camera.centreY = camera.height / 2;
    camera.horizon = camera.centreY - camera.focal * Math.tan(camera.pitch);
    camera.spread = (camera.width / 2 / camera.focal) * 1.12;
  }

  /** World to view: metres right, metres up and metres away from the lens. */
  function viewPoint(x, y, z, out) {
    const dx = x - camera.x;
    const dy = y - camera.y;
    const dz = z - camera.z;
    const forward = dx * camera.cosYaw + dy * camera.sinYaw;
    out.right = dx * camera.sinYaw - dy * camera.cosYaw;
    out.depth = forward * camera.cosPitch - dz * camera.sinPitch;
    out.up = forward * camera.sinPitch + dz * camera.cosPitch;
    return out;
  }

  const seen = { right: 0, depth: 0, up: 0 };

  /** Project a world point into `camera.spot`; false when it is behind the lens. */
  function project(x, y, z) {
    viewPoint(x, y, z, seen);
    spot.depth = seen.depth;
    if (seen.depth < NEAR) return false;
    const scale = camera.focal / seen.depth;
    spot.x = camera.centreX + seen.right * scale;
    spot.y = camera.centreY - seen.up * scale;
    return true;
  }

  // Clipping works on [right, up, depth] triples in two buffers that swap at each plane.
  let from = new Float64Array(6144);
  let to = new Float64Array(6144);

  function clipAgainst(count, side) {
    let kept = 0;
    const measure = (i) => (side === 0 ? from[i + 2] - NEAR : side * from[i] + camera.spread * from[i + 2] + 1);
    for (let i = 0; i < count; i += 1) {
      const a = i * 3;
      const b = ((i + 1) % count) * 3;
      const da = measure(a);
      const db = measure(b);
      if (da >= 0) {
        to[kept] = from[a];
        to[kept + 1] = from[a + 1];
        to[kept + 2] = from[a + 2];
        kept += 3;
      }
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        to[kept] = from[a] + (from[b] - from[a]) * t;
        to[kept + 1] = from[a + 1] + (from[b + 1] - from[a + 1]) * t;
        to[kept + 2] = from[a + 2] + (from[b + 2] - from[a + 2]) * t;
        kept += 3;
      }
    }
    [from, to] = [to, from];
    return kept / 3;
  }

  function traceClipped(context, count) {
    let left = count;
    for (const side of [0, 1, -1]) {
      left = clipAgainst(left, side);
      if (left < 3) return;
    }
    for (let i = 0; i < left; i += 1) {
      const scale = camera.focal / from[i * 3 + 2];
      const x = camera.centreX + from[i * 3] * scale;
      const y = camera.centreY - from[i * 3 + 1] * scale;
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
  }

  /** Add a flat closed shape ([[x, y], ...] at height z) to the current path. */
  function addRing(context, ring, z = 0) {
    const count = Math.min(ring.length, 1000);
    for (let i = 0; i < count; i += 1) {
      viewPoint(ring[i][0], ring[i][1], z, seen);
      from[i * 3] = seen.right;
      from[i * 3 + 1] = seen.up;
      from[i * 3 + 2] = seen.depth;
    }
    traceClipped(context, count);
  }

  /** Add a four-cornered world shape to the current path; each corner is [x, y, z]. */
  function addQuad(context, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
    const corners = [ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz];
    let behind = 0;
    for (let i = 0; i < 4; i += 1) {
      viewPoint(corners[i * 3], corners[i * 3 + 1], corners[i * 3 + 2], seen);
      from[i * 3] = seen.right;
      from[i * 3 + 1] = seen.up;
      from[i * 3 + 2] = seen.depth;
      if (seen.depth < NEAR) behind += 1;
    }
    if (behind === 4) return false;
    traceClipped(context, 4);
    return true;
  }

  return camera;
}

/** Decides where the camera goes each step: smooth in play, exact on demand for a still. */
export function createCameraman(camera) {
  const rig = { yaw: 0, height: 3.1, distance: 6.4, pitch: 0.2, zoom: 1, shake: 0, settled: false };

  function chase(kart, dt, lookBack) {
    const drift = kart.driftAngle * 0.35;
    const wantedYaw = kart.course - drift + (lookBack ? Math.PI : 0);
    const follow = rig.settled && !lookBack && !rig.wasBack ? 1 - Math.exp(-7.5 * dt) : 1;
    rig.wasBack = lookBack;
    rig.yaw = wrapAngle(rig.yaw + wrapAngle(wantedYaw - rig.yaw) * follow);
    const rush = clamp(kart.boostTime * 2.5, 0, 1);
    const ease = rig.settled ? 1 - Math.exp(-5 * dt) : 1;
    rig.distance = lerp(rig.distance, 6.1 + rush * 0.9, ease);
    rig.zoom = lerp(rig.zoom, 1 - rush * 0.1, ease);
    rig.height = lerp(rig.height, kart.z + 3.05, rig.settled ? 1 - Math.exp(-9 * dt) : 1);
    rig.shake = Math.max(0, rig.shake - dt * 2.6);
    rig.settled = true;
    camera.x = kart.x - Math.cos(rig.yaw) * rig.distance;
    camera.y = kart.y - Math.sin(rig.yaw) * rig.distance;
    camera.z = rig.height + Math.sin(rig.shake * 40) * rig.shake * 0.16;
    camera.yaw = rig.yaw;
    camera.pitch = 0.205;
    camera.zoom = rig.zoom;
  }

  /** Before the lights: sweep down over the grid, then settle in behind the player. */
  function flyIn(race) {
    const { player } = race;
    const arrive = smoothstep(-(INTRO_TIME + COUNTDOWN_TIME), -2.2, race.clock);
    const t = smoothstep(-1, -0.08, race.clock);
    const middle = race.course.pointAt(-12.4, lerp(0.4, 0, t));
    const distance = lerp(lerp(25, 19.2, arrive), 6.1, t);
    const lookX = lerp(middle.x, player.x, t);
    const lookY = lerp(middle.y, player.y, t);
    camera.yaw = player.course + lerp(lerp(0.75, 0.1, arrive), 0, t);
    camera.x = lookX - Math.cos(camera.yaw) * distance;
    camera.y = lookY - Math.sin(camera.yaw) * distance;
    camera.z = lerp(lerp(11.5, 8.3, arrive), 3.05, t);
    camera.pitch = lerp(lerp(0.4, 0.29, arrive), 0.205, t);
    camera.zoom = 1;
    rig.settled = false;
    rig.yaw = camera.yaw;
  }

  /** After the flag: swing round to the winner's face with the arch behind. */
  function celebrate(race, dt) {
    const { player } = race;
    const t = smoothstep(0, 1.5, race.sinceFinish);
    const spin = lerp(0, Math.PI - 0.46, t) + Math.max(0, race.sinceFinish - 1.5) * 0.1;
    rig.yaw = wrapAngle(rig.yaw + wrapAngle(player.course - rig.yaw) * (1 - Math.exp(-4 * dt)));
    camera.yaw = rig.yaw + spin;
    const distance = lerp(6.1, 7.2, t);
    // Step aside so the winner stands clear of the results card on the right.
    const aside = lerp(0, 0.75, t);
    camera.x = player.x - Math.cos(camera.yaw) * distance + Math.sin(camera.yaw) * aside;
    camera.y = player.y - Math.sin(camera.yaw) * distance - Math.cos(camera.yaw) * aside;
    camera.z = player.z + lerp(3.05, 2.5, t);
    camera.pitch = lerp(0.205, 0.13, t);
    camera.zoom = 1;
  }

  /** The title screen: drift slowly past the line-up. */
  function showroom(race, time) {
    const spot = race.karts[2];
    camera.yaw = spot.course + Math.PI - 0.55 + Math.sin(time * 0.16) * 0.3;
    camera.x = spot.x + 1 - Math.cos(camera.yaw) * 12;
    camera.y = spot.y - Math.sin(camera.yaw) * 12;
    camera.z = 3.7 + Math.sin(time * 0.21) * 0.3;
    camera.pitch = 0.27;
    camera.zoom = 1;
    rig.settled = false;
  }

  function film(race, dt, lookBack = false) {
    if (race.clock < 0) flyIn(race);
    else if (race.player.finished) celebrate(race, dt);
    else chase(race.player, dt, lookBack);
    camera.aim();
  }

  return {
    film,
    showroom(race, time) {
      showroom(race, time);
      camera.aim();
    },
    shake: (amount) => { rig.shake = Math.min(1, rig.shake + amount); },
  };
}
