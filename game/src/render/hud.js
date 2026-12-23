// The dashboard during a race: lap counter and clock, running order, item slot, big place number,
// speed with the drift charge, start lights and the short messages that tell you what just happened.
import { DRIFT, DRIVE, INK, ITEM_INFO, LAPS, SUNNY } from '../config.js';
import { clamp } from '../random.js';
import { drawHelmet, drawItemIcon } from '../art/icons.js';
import { driftLevel } from '../race/kart.js';
import { createMinimap } from './minimap.js';
import { card, clockText, displayText, drawLogo, label, PLACE_COLORS, suffixOf } from './lettering.js';

const ITEM_KEYS = Object.keys(ITEM_INFO);

export function createHud(course, palette) {
  const minimap = createMinimap(course, palette);
  const messages = [];
  let zoneName = '';
  let zoneAge = 9;
  let wasOnTrail = false;

  /** Show a line of big type for a moment. The newest takes the stage. */
  function say(text, fill = '#ffffff', life = 1.5) {
    messages.length = 0;
    messages.push({ text, fill, age: 0, life });
  }

  /** Put the race's own news into words. */
  function react({ type, kart, detail }) {
    if (!kart.isPlayer) return;
    if (type === 'miniTurbo') say(['MINI TURBO!', 'SUPER TURBO!', 'ULTRA TURBO!'][detail - 1], ['#ffffff', DRIFT.colors[detail - 1]], 1.1);
    else if (type === 'gotItem') say(`${ITEM_INFO[detail].name.toUpperCase()}!`, ['#ffffff', '#ffe27a'], 1.3);
    else if (type === 'overtake') say(`UP TO ${detail}${suffixOf(detail)}!`, ['#ffffff', '#7dffb0'], 1.1);
    else if (type === 'lap') say(detail === LAPS ? 'FINAL LAP!' : `LAP ${detail}`, ['#fff3a6', '#ff8a2a'], 2);
    else if (type === 'rocketStart') say('ROCKET START!', ['#fff3a6', '#ff8a2a'], 1.4);
    else if (type === 'spin') say('SPLAT!', ['#ffffff', '#ff7a6a'], 1);
    else if (type === 'shieldBreak') say('BLOCKED!', ['#ffffff', '#ff9ab4'], 1);
    else if (type === 'splash' || type === 'stray') say('TIDE BUBBLE TO THE RESCUE', ['#ffffff', '#8fe9ff'], 1.6);
  }

  function step(dt, race) {
    for (const message of messages) message.age += dt;
    if (messages.length > 0 && messages[0].age > messages[0].life) messages.length = 0;
    const { onTrail } = race.player;
    if (onTrail && !wasOnTrail) say(`${course.shortcut.name.toUpperCase()}: SHORT CUT!`, ['#ffffff', '#ffe14a'], 1.5);
    wasOnTrail = onTrail;
    const zone = course.zoneAt(race.player.place.s);
    zoneAge += dt;
    if (zone !== zoneName) {
      zoneName = zone;
      zoneAge = 0;
    }
  }

  function drawLapCard(context, race) {
    const { player } = race;
    card(context, 22, 20, 236, 122, { radius: 20, fill: 'rgba(10,26,56,0.86)' });
    label(context, 'LAP', 42, 62, 24, { fill: '#9fe9f4', weight: 800 });
    displayText(context, String(clamp(player.lap, 1, LAPS)), 98, 80, 66, { fill: ['#ffffff', SUNNY], outline: 10 });
    displayText(context, `/${LAPS}`, 154, 80, 46, { fill: '#ffffff', outline: 8 });
    label(context, clockText(player.finished ? player.finishTime : Math.max(0, race.clock)), 42, 126, 31, { weight: 800 });
    if (race.cup) label(context, `RACE ${race.cup.round + 1}/${race.cup.rounds}`, 242, 124, 16, { fill: SUNNY, weight: 900, align: 'right' });
    else label(context, 'TIME', 238, 124, 15, { fill: '#9fe9f4', weight: 800, align: 'right' });
  }

  function drawStandings(context, race) {
    const top = 154;
    race.ranking.forEach((kart, i) => {
      const y = top + i * 37;
      const own = kart.isPlayer;
      card(context, 22, y, own ? 196 : 176, 33, { radius: 11, fill: own ? 'rgba(255,90,69,0.96)' : 'rgba(10,26,56,0.84)', edge: own ? '#ffffff' : 'rgba(255,255,255,0.18)', line: own ? 2.5 : 1.2 });
      displayText(context, String(i + 1), 44, y + 25, 21, { align: 'center', outline: 4 });
      drawHelmet(context, kart.racer, 76, y + 19, 12);
      label(context, own ? `${kart.racer.name} (YOU)` : kart.racer.name, 99, y + 23, 17, { weight: 800, maxWidth: 108 });
    });
  }

  function drawItemSlot(context, race, x, time) {
    const { player } = race;
    const y = 78;
    const spinning = player.rouletteTime > 0;
    const item = spinning ? ITEM_KEYS[Math.floor(time * 16) % ITEM_KEYS.length] : player.item;
    context.beginPath();
    context.arc(x, y, 58, 0, 7);
    context.fillStyle = 'rgba(10,26,56,0.78)';
    context.fill();
    context.lineWidth = 9;
    context.strokeStyle = INK;
    context.stroke();
    context.lineWidth = 6;
    context.strokeStyle = item ? ITEM_INFO[item].color : 'rgba(255,255,255,0.55)';
    context.stroke();
    if (!item) {
      label(context, 'ITEM', x, y + 7, 20, { align: 'center', fill: 'rgba(255,255,255,0.7)', weight: 800 });
      return;
    }
    drawItemIcon(context, item, x, y, 84);
    if (spinning) return;
    if (player.charges > 1) displayText(context, `x${player.charges}`, x + 58, y + 50, 34, { align: 'center', fill: SUNNY, outline: 8 });
    card(context, x - 92, y + 64, 184, 30, { radius: 15, fill: INK });
    label(context, ITEM_INFO[item].name.toUpperCase(), x - 12, y + 85, 15, { align: 'center', weight: 800, maxWidth: 140 });
    context.fillStyle = SUNNY;
    context.beginPath();
    context.roundRect(x + 63, y + 68, 24, 22, 6);
    context.fill();
    label(context, 'E', x + 75, y + 85, 16, { align: 'center', fill: INK, weight: 900 });
  }

  function drawPlace(context, race, height) {
    const place = race.player.rank;
    displayText(context, String(place), 26, height - 30, 168, { fill: PLACE_COLORS[place - 1], outline: 24 });
    displayText(context, suffixOf(place), 140, height - 92, 58, { fill: PLACE_COLORS[place - 1], outline: 13 });
    displayText(context, '/ 6', 146, height - 34, 38, { fill: '#ffffff', outline: 10 });
  }

  /** Speed, and under it the drift charge filling through yellow, blue and purple. */
  function drawSpeed(context, race, right, height) {
    const { player } = race;
    const x = right - 178;
    card(context, x, height - 116, 166, 94, { radius: 18 });
    displayText(context, String(Math.round(Math.abs(player.speed) * DRIVE.dashboard)), x + 104, height - 60, 46, { align: 'right', outline: 8, fill: player.boostTime > 0 ? ['#fff3a6', '#ff8a2a'] : '#ffffff' });
    label(context, 'km/h', x + 112, height - 61, 18, { fill: '#9fe9f4', weight: 800 });
    const level = driftLevel(player);
    for (let i = 0; i < 3; i += 1) {
      const from = i === 0 ? 0 : DRIFT.levels[i - 1];
      const share = clamp((player.driftCharge - from) / (DRIFT.levels[i] - from), 0, 1);
      const left = x + 14 + i * 47;
      context.fillStyle = 'rgba(255,255,255,0.2)';
      context.beginPath();
      context.roundRect(left, height - 46, 43, 13, 5);
      context.fill();
      if (share <= 0) continue;
      context.fillStyle = level > i ? DRIFT.colors[i] : '#ffffff';
      context.beginPath();
      context.roundRect(left, height - 46, 43 * share, 13, 5);
      context.fill();
    }
  }

  function drawMessage(context, centre, height) {
    if (messages.length === 0) return;
    const [message] = messages;
    const pop = message.age < 0.16 ? 1.5 - message.age * 3.1 : 1;
    context.save();
    context.globalAlpha = clamp((message.life - message.age) * 4, 0, 1);
    context.translate(centre, 214);
    context.scale(pop, pop);
    displayText(context, message.text, 0, 0, 40, { align: 'center', fill: message.fill, outline: 11 });
    context.restore();
  }

  function drawZone(context, centre, height) {
    const alpha = Math.min(clamp(zoneAge * 3, 0, 1), clamp((2.8 - zoneAge) * 2, 0, 1));
    if (alpha <= 0) return;
    context.globalAlpha = alpha;
    card(context, centre - 140, height - 54, 280, 34, { radius: 17 });
    label(context, zoneName.toUpperCase(), centre, height - 31, 18, { align: 'center', weight: 800, fill: '#fff3c9' });
    context.globalAlpha = 1;
  }

  /** The count beside the grid while the gantry's lights burn, then GO! across the middle. */
  function drawCountdown(context, race, width, height) {
    const lit = race.lights();
    if (lit === 0 || race.clock > 1) return;
    const go = lit === 4;
    const beat = go ? race.clock : (race.clock + 3) % 1;
    const pop = 1 + 0.45 * Math.max(0, 0.22 - beat) * 4;
    const size = (go ? 150 : 158) * pop;
    context.globalAlpha = go ? clamp((1 - beat) * 3.4, 0, 1) : 1;
    if (go) displayText(context, 'GO!', width / 2, height * 0.43, size, { align: 'center', outline: size * 0.17, fill: ['#f0ffd8', '#2fdc5c'] });
    else {
      label(context, 'GET READY', width - 148, 214, 27, { align: 'center', weight: 900 });
      displayText(context, String(4 - lit), width - 154, 346, size, { align: 'center', outline: size * 0.16, fill: ['#fff3a6', '#ff7a2a'] });
    }
    context.globalAlpha = 1;
  }

  /** On the grid: what can come out of a crate. */
  function drawItemCard(context) {
    card(context, 22, 386, 196, 118, { radius: 16, fill: 'rgba(10,26,56,0.86)' });
    label(context, '5 CRATE ITEMS', 120, 407, 15, { align: 'center', weight: 900, fill: SUNNY });
    ITEM_KEYS.forEach((item, i) => {
      const x = i < 3 ? 56 + i * 64 : 88 + (i - 3) * 64;
      const y = i < 3 ? 435 : 479;
      context.fillStyle = '#fff3d6';
      context.beginPath();
      context.arc(x, y, 21, 0, 7);
      context.fill();
      drawItemIcon(context, item, x, y, 36);
    });
  }

  /** Which island this is, and which race of the cup. */
  function drawEventCard(context, race, centre) {
    const { plan } = race.course;
    card(context, centre - 126, 146, 252, 32, { radius: 16, fill: 'rgba(10,26,56,0.86)' });
    const event = race.cup ? `RACE ${race.cup.round + 1}/${race.cup.rounds}` : 'SINGLE RACE';
    label(context, `${event}  ·  ${plan.name.toUpperCase()}`, centre, 168, 17, { align: 'center', weight: 900, maxWidth: 236 });
  }

  function drawControls(context, centre, height) {
    const keys = [['W / ↑', 'go'], ['A D / ← →', 'steer'], ['SPACE', 'drift'], ['E', 'item'], ['S / ↓', 'brake']];
    const widths = keys.map(([key, use]) => 26 + key.length * 10 + use.length * 9.4);
    let x = centre - widths.reduce((sum, width) => sum + width, 0) / 2 - 8;
    card(context, x - 14, height - 58, widths.reduce((sum, width) => sum + width, 0) + 40, 40, { radius: 20 });
    keys.forEach(([key, use], i) => {
      const wide = key.length * 10 + 12;
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.roundRect(x, height - 50, wide, 24, 7);
      context.fill();
      label(context, key, x + wide / 2, height - 32, 15, { align: 'center', fill: INK, weight: 800 });
      label(context, use, x + wide + 6, height - 32, 16, { weight: 700, fill: '#d9f6ff' });
      x += widths[i] + 8;
    });
  }

  /** Paint the dashboard over the finished scene, in a 720-high layout `width` units wide. */
  function draw(context, race, width, height, time) {
    const centre = width / 2;
    drawLapCard(context, race);
    drawStandings(context, race);
    drawPlace(context, race, height);
    minimap.draw(context, race, width - minimap.width - 22, height - minimap.height - 22, time);
    if (race.clock < 0) {
      drawLogo(context, width - 138, 108, 33);
      drawEventCard(context, race, width - 148);
      drawItemCard(context);
      drawControls(context, centre - 8, height);
    } else {
      drawItemSlot(context, race, centre, time);
      drawSpeed(context, race, width - minimap.width - 22, height);
      drawZone(context, centre - 92, height);
      drawMessage(context, centre, height);
    }
    drawCountdown(context, race, width, height);
  }

  return { draw, react, step, say, reset: () => { messages.length = 0; zoneAge = 9; wasOnTrail = false; zoneName = course.zoneAt(0); } };
}
