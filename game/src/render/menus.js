// The screens round the race: title with racer select, pause, and the results with their podium. Every
// button works with the mouse; draw() leaves the clickable areas in `buttons`.
import { DIFFICULTY, INK, LAPS, SUNNY } from '../config.js';
import { drawHelmet } from '../art/icons.js';
import { RACERS } from '../race/roster.js';
import { ISLANDS } from '../track/islands.js';
import { PALETTES } from '../art/palettes.js';
import { createCourse } from '../track/course.js';
import { createMinimap } from './minimap.js';
import { card, clockText, displayText, drawLogo, label, PLACE_COLORS, suffixOf } from './lettering.js';

export function createMenus() {
  /** { x, y, width, height, action, value } for whatever is on screen now. */
  const buttons = [];
  let maps = null;

  /** The three island maps, painted the first time the title needs them. */
  function islandMaps() {
    maps ??= ISLANDS.map((plan) => createMinimap(createCourse(plan), PALETTES[plan.id]).base);
    return maps;
  }

  /** The cup, or any one island: a row of tiles with their maps. */
  function drawEvents(context, centre, top, chosen) {
    const wide = 190;
    const left = centre - (wide * 4 + 36) / 2;
    for (let i = 0; i < 4; i += 1) {
      const x = left + i * (wide + 12);
      const own = i === chosen;
      card(context, x, top, wide, 134, { radius: 16, fill: own ? 'rgba(255,90,69,0.94)' : 'rgba(10,26,56,0.8)', edge: own ? '#ffffff' : 'rgba(255,255,255,0.3)', line: own ? 4 : 2 });
      if (i === 0) {
        islandMaps().forEach((map, k) => context.drawImage(map, x + 9 + k * 40, top + 12 + k * 13, 92, 67));
        label(context, 'KORAL CUP · 3 RACES', x + wide / 2, top + 124, 16, { align: 'center', weight: 900, maxWidth: wide - 16 });
      } else {
        context.drawImage(islandMaps()[i - 1], x + 28, top + 8, 134, 98);
        label(context, `${ISLANDS[i - 1].name.toUpperCase()} · ${ISLANDS[i - 1].mood}`, x + wide / 2, top + 124, 15, { align: 'center', weight: 900, maxWidth: wide - 16 });
      }
      buttons.push({ x, y: top, width: wide, height: 134, action: 'event', value: i });
    }
  }

  function button(context, text, x, y, width, height, action, value, { fill = '#ff5a45', ink = '#ffffff', size = 24 } = {}) {
    card(context, x, y, width, height, { radius: height / 2, fill, edge: '#ffffff', line: 3 });
    label(context, text, x + width / 2, y + height / 2 + size * 0.36, size, { align: 'center', fill: ink, weight: 900 });
    buttons.push({ x, y, width, height, action, value });
  }

  /** Sound and pause, always in the top right corner. */
  function drawCorner(context, width, muted, racing) {
    const icons = racing ? [['mute', muted], ['pause', false]] : [['mute', muted]];
    icons.forEach(([action, off], i) => {
      const x = width - 62 - i * 52;
      card(context, x, 18, 42, 42, { radius: 13 });
      context.fillStyle = off ? '#ff8a7a' : '#ffffff';
      context.strokeStyle = context.fillStyle;
      context.lineWidth = 3;
      if (action === 'pause') {
        context.fillRect(x + 13, 29, 6, 20);
        context.fillRect(x + 23, 29, 6, 20);
      } else {
        context.beginPath();
        for (const [px, py] of [[9, 34], [15, 34], [23, 27], [23, 51], [15, 44], [9, 44]]) context.lineTo(x + px, py);
        context.fill();
        context.beginPath();
        if (off) {
          context.moveTo(x + 27, 34);
          context.lineTo(x + 36, 44);
          context.moveTo(x + 36, 34);
          context.lineTo(x + 27, 44);
        } else {
          context.arc(x + 23, 39, 7, -0.9, 0.9);
          context.moveTo(x + 30.5, 29.5);
          context.arc(x + 23, 39, 12, -0.9, 0.9);
        }
        context.stroke();
      }
      buttons.push({ x, y: 18, width: 42, height: 42, action, value: 0 });
    });
  }

  function drawBars(context, racer, x, y) {
    [['SPEED', racer.speed, 0.97, 1.04], ['BOOST', racer.pickup, 0.92, 1.13], ['GRIP', racer.grip, 0.95, 1.1]].forEach(([name, value, low, high], i) => {
      const top = y + i * 17;
      label(context, name, x, top + 9, 11, { fill: '#9fe9f4', weight: 800 });
      context.fillStyle = 'rgba(255,255,255,0.22)';
      context.fillRect(x + 44, top + 1, 82, 8);
      context.fillStyle = SUNNY;
      context.fillRect(x + 44, top + 1, 82 * Math.max(0.12, (value - low) / (high - low)), 8);
    });
  }

  function drawTitle(context, width, height, choice, time) {
    const centre = width / 2;
    drawLogo(context, centre, 108 + Math.sin(time * 1.6) * 4, 92);
    drawEvents(context, centre, 186, choice.event);
    const wide = 164;
    const left = centre - (wide * 6 + 12 * 5) / 2;
    RACERS.forEach((racer, i) => {
      const chosen = i === choice.racer;
      const x = left + i * (wide + 12);
      const y = height - 306 - (chosen ? 12 : 0);
      card(context, x, y, wide, 186, { radius: 18, fill: chosen ? 'rgba(255,90,69,0.92)' : 'rgba(10,26,56,0.8)', edge: chosen ? '#ffffff' : 'rgba(255,255,255,0.3)', line: chosen ? 4 : 2 });
      context.fillStyle = racer.body;
      context.beginPath();
      context.arc(x + wide / 2, y + 62, 44, 0, 7);
      context.fill();
      drawHelmet(context, racer, x + wide / 2, y + 66, 32);
      displayText(context, racer.name, x + wide / 2, y + 128, 23, { align: 'center', outline: 5 });
      drawBars(context, racer, x + 18, y + 137);
      buttons.push({ x, y, width: wide, height: 186, action: 'racer', value: i });
    });
    card(context, centre - 300, height - 110, 600, 30, { radius: 15 });
    label(context, `${RACERS[choice.racer].motto}  ·  6 karts  ·  ${LAPS} laps  ·  5 items  ·  a short cut on every island`, centre, height - 89, 16, { maxWidth: 580, align: 'center', weight: 700, fill: '#fff3c9' });
    DIFFICULTY.forEach(({ name }, i) => {
      const chosen = i === choice.difficulty;
      button(context, name, centre - 400 + i * 112, height - 70, 104, 42, 'difficulty', i, { fill: chosen ? SUNNY : 'rgba(10,26,56,0.8)', ink: chosen ? INK : '#ffffff', size: 18 });
    });
    button(context, 'START RACE  ⏎', centre - 40, height - 74, 440, 50, 'start', 0, { size: 25 });
  }

  function drawPause(context, width, height) {
    context.fillStyle = 'rgba(8,16,44,0.62)';
    context.fillRect(0, 0, width, height);
    displayText(context, 'PAUSED', width / 2, height / 2 - 90, 84, { align: 'center', fill: ['#fff3a6', '#ff8a2a'] });
    button(context, 'RESUME  (P)', width / 2 - 170, height / 2 - 40, 340, 54, 'pause', 0);
    button(context, 'RESTART  (R)', width / 2 - 170, height / 2 + 28, 340, 54, 'restart', 0, { fill: '#1f6bff' });
    button(context, 'TITLE SCREEN  (T)', width / 2 - 170, height / 2 + 96, 340, 54, 'title', 0, { fill: 'rgba(10,26,56,0.9)' });
    label(context, 'Drift: hold SPACE or SHIFT while steering, let go when the sparks turn blue or purple.', width / 2, height / 2 + 190, 19, { align: 'center', fill: '#d9f6ff' });
    label(context, 'Mouse: hold left to drive toward the pointer, right to drift, wheel to use an item.  C looks back.', width / 2, height / 2 + 218, 19, { align: 'center', fill: '#d9f6ff' });
  }

  /** `racers` in the order they stand: the race's own, or the cup's when it is decided. */
  function drawPodium(context, racers, x, base) {
    const blocks = [[1, -98, 66, '#c9d6e4'], [0, 0, 94, '#ffc52e'], [2, 98, 48, '#e8925a']];
    for (const [place, shift, tall, color] of blocks) {
      const left = x + shift - 47;
      context.fillStyle = INK;
      context.fillRect(left - 3, base - tall - 3, 100, tall + 6);
      context.fillStyle = color;
      context.fillRect(left, base - tall, 94, tall);
      context.fillStyle = 'rgba(255,255,255,0.45)';
      context.fillRect(left, base - tall, 94, 8);
      displayText(context, String(place + 1), x + shift, base - tall / 2 + 17, 38, { align: 'center', outline: 7 });
      if (racers[place]) drawHelmet(context, racers[place], x + shift, base - tall - 27, 25);
    }
  }

  /** The flag, the place, the podium and every racer's time. Slides in as the camera swings round. */
  function drawResults(context, race, width, height) {
    const { player, cup } = race;
    const decided = cup !== null && cup.isOver();
    const table = cup === null ? null : cup.standings();
    const champion = decided && table[0].id === player.racer.id;
    const ease = Math.min(1, race.sinceFinish / 0.7);
    const slide = (1 - ease) ** 3 * 520;
    const won = player.rank === 1;
    const wide = 384;
    const x = width - wide - 24 + slide;
    displayText(context, 'FINISH!', 34 - slide, 118, 100, { fill: ['#ffffff', '#8ff0ff'], outline: 22 });
    displayText(context, String(player.rank), 26 - slide, height - 76, 250, { fill: PLACE_COLORS[player.rank - 1], outline: 32 });
    displayText(context, suffixOf(player.rank), 190 - slide, height - 178, 86, { fill: PLACE_COLORS[player.rank - 1], outline: 19 });
    displayText(context, champion ? 'CUP CHAMPION!' : won ? 'WINNER!' : 'PLACE', 34 - slide, height - 24, 46, { fill: '#ffffff', outline: 13 });

    card(context, x, 82, wide, height - 172, { radius: 26, fill: 'rgba(10,26,56,0.88)', edge: '#ffffff', line: 3 });
    const { plan } = race.course;
    card(context, 34 - slide, 142, 270, 34, { radius: 17, fill: INK, edge: '#ffffff' });
    label(context, `${cup === null ? 'SINGLE RACE' : `RACE ${cup.round + 1}/${cup.rounds}`}  ·  ${plan.name.toUpperCase()}`, 169 - slide, 165, 17, { align: 'center', weight: 900, maxWidth: 250 });
    displayText(context, decided ? 'KORAL CUP' : 'RESULTS', x + 24, 132, decided ? 33 : 38, { fill: ['#fff3a6', '#ff8a2a'], outline: 8 });
    label(context, `LAP ${LAPS}/${LAPS}`, x + wide - 24, 130, 26, { align: 'right', weight: 900, fill: '#9fe9f4' });
    drawPodium(context, decided ? table : race.ranking.map(({ racer }) => racer), x + wide / 2, 296);
    race.ranking.forEach((kart, i) => {
      const y = 308 + i * 42;
      const own = kart.isPlayer;
      card(context, x + 14, y, wide - 28, 38, { radius: 12, fill: own ? 'rgba(255,90,69,0.96)' : 'rgba(255,255,255,0.1)', edge: own ? '#ffffff' : 'rgba(255,255,255,0.08)', line: own ? 2.5 : 1 });
      displayText(context, String(i + 1), x + 38, y + 28, 23, { align: 'center', outline: 5, fill: PLACE_COLORS[i] });
      drawHelmet(context, kart.racer, x + 76, y + 21, 13.5);
      label(context, own ? `${kart.racer.name} (YOU)` : kart.racer.name, x + 100, y + 26, 19, { weight: 800, maxWidth: 104 });
      const gap = kart.finished && i > 0 ? `+${(kart.finishTime - race.ranking[0].finishTime).toFixed(2)}` : clockText(kart.finishTime);
      label(context, kart.finished ? gap : `lap ${Math.min(LAPS, kart.lap)}/${LAPS}`, x + wide - (cup === null ? 28 : 92), y + 26, 20, { align: 'right', weight: 800, fill: kart.finished ? '#ffffff' : '#9fe9f4' });
      if (cup !== null) label(context, `${cup.pointsOf(kart.racer)} pts`, x + wide - 26, y + 26, 18, { align: 'right', weight: 900, fill: SUNNY });
    });
    label(context, 'TIME', x + 24, height - 112, 16, { fill: '#9fe9f4', weight: 800 });
    label(context, clockText(player.finishTime), x + 70, height - 110, 25, { weight: 900 });
    label(context, 'BEST LAP', x + 178, height - 112, 16, { fill: '#9fe9f4', weight: 800 });
    label(context, clockText(race.bestLap), x + wide - 28, height - 110, 25, { weight: 900, align: 'right', fill: SUNNY });
    button(context, cup === null ? 'RACE AGAIN  ⏎' : decided ? 'NEW CUP  ⏎' : 'NEXT RACE  ⏎', x, height - 76, 236, 48, 'restart', 0, { size: 22 });
    button(context, 'TITLE', x + 248, height - 76, 136, 48, 'title', 0, { fill: '#1f6bff', size: 22 });
  }

  function begin() {
    buttons.length = 0;
  }

  /** The button under a point, or undefined. */
  const hit = (x, y) => buttons.findLast((area) => x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height);

  return { begin, hit, areas: () => buttons, drawCorner, drawTitle, drawPause, drawResults };
}
