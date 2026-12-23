// Light that falls on the road after dark: warm pools under the torches and lanterns, headlight beams in
// front of every kart, and embers or fireflies drifting through the air.
export function createLighting(scenery, palette) {
  const lamps = scenery.props.filter(({ kind }) => kind === 'lamp');

  /** A soft round light lying flat on the ground, squashed by the perspective. */
  function pool(context, camera, x, y, z, reach, color, strength) {
    if (!camera.project(x, y, z)) return;
    const { x: sx, y: sy, depth } = camera.spot;
    const wide = camera.scaleAt(depth) * reach;
    if (depth > 130 || sx + wide < 0 || sx - wide > camera.width) return;
    const flat = Math.min(1, Math.max(0.06, (camera.z - z) / depth + 0.05));
    context.save();
    context.translate(sx, sy);
    context.scale(1, flat);
    const light = context.createRadialGradient(0, 0, 0, 0, 0, wide);
    light.addColorStop(0, `rgba(${color},${strength})`);
    light.addColorStop(0.5, `rgba(${color},${strength * 0.4})`);
    light.addColorStop(1, `rgba(${color},0)`);
    context.fillStyle = light;
    context.fillRect(-wide, -wide, wide * 2, wide * 2);
    context.restore();
  }

  function drawBeam(context, camera, kart) {
    const fx = Math.cos(kart.yaw);
    const fy = Math.sin(kart.yaw);
    const near = [kart.x + fx * 1.5, kart.y + fy * 1.5];
    const far = [kart.x + fx * 13, kart.y + fy * 13];
    if (!camera.project(near[0], near[1], kart.z)) return;
    const [ax, ay] = [camera.spot.x, camera.spot.y];
    if (!camera.project(far[0], far[1], kart.z)) return;
    const light = context.createLinearGradient(ax, ay, camera.spot.x, camera.spot.y);
    light.addColorStop(0, 'rgba(255,240,190,0.5)');
    light.addColorStop(1, 'rgba(255,240,190,0)');
    context.beginPath();
    camera.addQuad(context, near[0] + fy * 0.6, near[1] - fx * 0.6, kart.z, near[0] - fy * 0.6, near[1] + fx * 0.6, kart.z,
      far[0] - fy * 3.4, far[1] + fx * 3.4, kart.z, far[0] + fy * 3.4, far[1] - fx * 3.4, kart.z);
    context.fillStyle = light;
    context.fill();
  }

  /** On the ground, after the shadows and before anything that stands up. */
  function drawOnGround(context, camera, race, time) {
    if (palette.lamps === null) return;
    context.save();
    context.globalCompositeOperation = 'lighter';
    const { color, reach, strength } = palette.lamps;
    for (const lamp of lamps) pool(context, camera, lamp.x, lamp.y, 0, reach, color, strength * (0.9 + 0.1 * Math.sin(time * 9 + lamp.phase * 7)));
    if (palette.headlights) for (const kart of race.karts) if (!kart.place.deck) drawBeam(context, camera, kart);
    context.restore();
  }

  /** Motes near the camera; each one's path is a pure function of time. */
  function drawMotes(context, camera, time) {
    if (palette.motes === null) return;
    const { color, rise } = palette.motes;
    const cell = 9;
    const baseX = Math.round((camera.x + camera.cosYaw * 24) / cell);
    const baseY = Math.round((camera.y + camera.sinYaw * 24) / cell);
    context.save();
    context.globalCompositeOperation = 'lighter';
    for (let i = -4; i <= 4; i += 1) {
      for (let j = -4; j <= 4; j += 1) {
        const roll = Math.sin((baseX + i) * 91.3 + (baseY + j) * 47.9) * 9871.7;
        const chance = roll - Math.floor(roll);
        const height = ((chance * 9 + time * rise * (0.6 + chance)) % 7) + 0.5;
        const x = (baseX + i + chance) * cell + Math.sin(time * 0.9 + chance * 30) * 1.4;
        const y = (baseY + j + ((chance * 13) % 1)) * cell + Math.cos(time * 0.7 + chance * 20) * 1.4;
        if (!camera.project(x, y, height) || camera.spot.depth < 5) continue;
        const size = Math.min(9, camera.scaleAt(camera.spot.depth) * 0.16);
        const { x: sx, y: sy } = camera.spot;
        const glow = context.createRadialGradient(sx, sy, 0, sx, sy, size);
        glow.addColorStop(0, `rgba(255,250,220,${0.5 + 0.5 * Math.sin(time * 3 + chance * 50) ** 2})`);
        glow.addColorStop(0.3, `rgba(${color},0.6)`);
        glow.addColorStop(1, `rgba(${color},0)`);
        context.fillStyle = glow;
        context.fillRect(sx - size, sy - size, size * 2, size * 2);
      }
    }
    context.restore();
  }

  return { drawOnGround, drawMotes };
}
