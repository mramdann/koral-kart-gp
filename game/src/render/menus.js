// Screens round the race: 2 cups, 6 islands, 12 racers, modes, pause, 12-kart results.
import { DIFFICULTY, INK, LAPS, SUNNY } from '../config.js';
import { drawHelmet } from '../art/icons.js';
import { RACERS } from '../race/roster.js';
import { CUPS } from '../race/cup.js';
import { ISLANDS } from '../track/islands.js';
import { PALETTES } from '../art/palettes.js';
import { createCourse } from '../track/course.js';
import { createMinimap } from './minimap.js';
import { FEATS } from '../race/feats.js';
import { card, clockText, displayText, drawLogo, label, PLACE_COLORS, suffixOf } from './lettering.js';
export function createMenus() {
  const buttons = [];
  let maps = null;
  function islandMaps() {
    maps ??= ISLANDS.map((p) => createMinimap(createCourse(p), PALETTES[p.id]).base);
    return maps;
  }
  function button(ctx, text, x, y, w, h, action, value, { fill = '#ff5a45', ink = '#ffffff', size = 22 } = {}) {
    card(ctx, x, y, w, h, { radius: h / 2, fill, edge: '#ffffff', line: 2.5 });
    label(ctx, text, x + w / 2, y + h / 2 + size * 0.36, size, { align: 'center', fill: ink, weight: 900, maxWidth: w - 16 });
    buttons.push({ x, y, width: w, height: h, action, value });
  }
  function drawEvents(ctx, centre, top, chosen) {
    const count = 2 + ISLANDS.length, w = 140, gap = 8, left = centre - (w * count + gap * (count - 1)) / 2, allMaps = islandMaps();
    for (let i = 0; i < count; i += 1) {
      const x = left + i * (w + gap), own = i === chosen;
      card(ctx, x, top, w, 118, { radius: 14, fill: own ? 'rgba(255,90,69,0.95)' : 'rgba(10,26,56,0.82)', edge: own ? '#ffffff' : 'rgba(255,255,255,0.3)', line: own ? 3.5 : 1.5 });
      if (i < 2) {
        const cup = CUPS[i];
        cup.islands.forEach((ii, k) => ctx.drawImage(allMaps[ii], x + 8 + k * 28, top + 10 + k * 8, 68, 50));
        label(ctx, cup.name.toUpperCase(), x + w / 2, top + 96, 13, { align: 'center', weight: 900, maxWidth: w - 10, fill: '#fff3a6' });
        label(ctx, '3 RACES CUP', x + w / 2, top + 111, 10, { align: 'center', weight: 800, maxWidth: w - 10, fill: '#d9f6ff' });
      } else {
        const isl = ISLANDS[i - 2];
        ctx.drawImage(allMaps[i - 2], x + 20, top + 7, 100, 74);
        label(ctx, isl.name.toUpperCase(), x + w / 2, top + 96, 12.5, { align: 'center', weight: 900, maxWidth: w - 10 });
        label(ctx, isl.mood || 'REEF TIDE', x + w / 2, top + 111, 10, { align: 'center', weight: 700, maxWidth: w - 10, fill: '#9fe9f4' });
      }
      buttons.push({ x, y: top, width: w, height: 118, action: 'event', value: i });
    }
  }
  function drawCorner(ctx, width, muted, racing) {
    const icons = racing ? [['mute', muted], ['pause', false]] : [['mute', muted]];
    icons.forEach(([action, off], i) => {
      const x = width - 62 - i * 52;
      card(ctx, x, 18, 42, 42, { radius: 13 });
      ctx.fillStyle = off ? '#ff8a7a' : '#ffffff'; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 3;
      if (action === 'pause') { ctx.fillRect(x + 13, 29, 6, 20); ctx.fillRect(x + 23, 29, 6, 20); }
      else {
        ctx.beginPath(); for (const [px, py] of [[9,34],[15,34],[23,27],[23,51],[15,44],[9,44]]) ctx.lineTo(x + px, py); ctx.fill();
        ctx.beginPath();
        if (off) { ctx.moveTo(x + 27, 34); ctx.lineTo(x + 36, 44); ctx.moveTo(x + 36, 34); ctx.lineTo(x + 27, 44); }
        else { ctx.arc(x + 23, 39, 7, -0.9, 0.9); ctx.moveTo(x + 30.5, 29.5); ctx.arc(x + 23, 39, 12, -0.9, 0.9); }
        ctx.stroke();
      }
      buttons.push({ x, y: 18, width: 42, height: 42, action, value: 0 });
    });
  }
  function drawBars(ctx, r, x, y, barW = 66) {
    [['SPD', r.speed, 0.96, 1.05], ['BST', r.pickup, 0.91, 1.14], ['GRP', r.grip, 0.94, 1.11]].forEach(([n, v, lo, hi], i) => {
      const top = y + i * 16;
      label(ctx, n, x, top + 8, 10, { fill: '#9fe9f4', weight: 800 });
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x + 30, top + 1, barW, 7);
      ctx.fillStyle = SUNNY; ctx.fillRect(x + 30, top + 1, barW * Math.max(0.12, Math.min(1, (v - lo) / (hi - lo))), 7);
    });
  }
  function drawTitle(ctx, width, height, choice, time, featCount = 0) {
    const c = width / 2;
    drawLogo(ctx, c, 76 + Math.sin(time * 1.6) * 3, 72);
    card(ctx, c - 390, 114, 780, 26, { radius: 13, fill: 'rgba(10,26,56,0.85)', edge: 'rgba(143,240,255,0.55)', line: 1.5 });
    label(ctx, 'LOW-TIDE SHORTCUTS EVERY LAP \u00b7 6 ISLANDS \u00b7 12 RIVALS \u00b7 10 ITEMS \u00b7 3-TIER DRIFT \u00b7 24 FEATS', c, 132, 12.5, { align: 'center', weight: 900, fill: '#8ff0ff', maxWidth: 760 });
    drawEvents(ctx, c, 150, choice.event);
    const cols = 6, w = 190, h = 122, gap = 10, left = c - (w * cols + gap * (cols - 1)) / 2;
    RACERS.forEach((r, i) => {
      const col = i % cols, row = Math.floor(i / cols), own = i === choice.racer;
      const x = left + col * (w + gap), y = 286 + row * (h + 10) - (own ? 4 : 0);
      card(ctx, x, y, w, h, { radius: 15, fill: own ? 'rgba(255,90,69,0.94)' : 'rgba(10,26,56,0.82)', edge: own ? '#ffffff' : 'rgba(255,255,255,0.28)', line: own ? 3.5 : 1.5 });
      ctx.fillStyle = r.body; ctx.beginPath(); ctx.arc(x + 42, y + 48, 30, 0, 7); ctx.fill();
      drawHelmet(ctx, r, x + 42, y + 51, 22);
      displayText(ctx, r.name, x + 82, y + 36, 21, { outline: 4 });
      label(ctx, '#' + r.number + ' ' + r.shape.toUpperCase(), x + 82, y + 54, 10.5, { fill: '#fff3c9', weight: 800 });
      drawBars(ctx, r, x + 82, y + 63, 66);
      buttons.push({ x, y, width: w, height: h, action: 'racer', value: i });
    });
    card(ctx, c - 595, 558, 1190, 32, { radius: 16, fill: 'rgba(10,26,56,0.84)' });
    label(ctx, RACERS[choice.racer].name + ' \u2014 ' + RACERS[choice.racer].motto + '  \u00b7  Feats ' + featCount + '/' + FEATS.length, c, 579, 15, { maxWidth: 1160, align: 'center', weight: 800, fill: '#fff3c9' });
    const ry = 602;
    DIFFICULTY.forEach(({ name }, i) => { const own = i === choice.difficulty; button(ctx, name, c - 595 + i * 108, ry, 100, 40, 'difficulty', i, { fill: own ? SUNNY : 'rgba(10,26,56,0.82)', ink: own ? INK : '#ffffff', size: 16 }); });
    button(ctx, choice.mode === 'trial' ? 'TIME TRIAL: ON' : 'TIME TRIAL', c - 255, ry, 160, 40, 'mode', choice.mode === 'trial' ? 'cup' : 'trial', { fill: choice.mode === 'trial' ? '#00b4d8' : 'rgba(10,26,56,0.82)', size: 14 });
    button(ctx, choice.mirrored ? 'MIRROR: ON' : 'MIRROR: OFF', c - 85, ry, 150, 40, 'mirror', 0, { fill: choice.mirrored ? '#9b5de5' : 'rgba(10,26,56,0.82)', size: 14 });
    button(ctx, 'START RACE  \u25b6', c + 85, ry - 4, 510, 48, 'start', 0, { size: 24 });
    label(ctx, 'WASD/Arrows drive \u00b7 Space/Shift drift (3-tier) \u00b7 E item \u00b7 C look back \u00b7 Tab next event \u00b7 P pause \u00b7 M mute', c, 682, 13, { align: 'center', fill: '#d9f6ff', weight: 700 });
  }
  function drawPause(ctx, width, height) {
    ctx.fillStyle = 'rgba(8,16,44,0.62)'; ctx.fillRect(0, 0, width, height);
    displayText(ctx, 'PAUSED', width / 2, height / 2 - 90, 84, { align: 'center', fill: ['#fff3a6', '#ff8a2a'] });
    button(ctx, 'RESUME  (P)', width / 2 - 170, height / 2 - 40, 340, 54, 'pause', 0);
    button(ctx, 'RESTART  (R)', width / 2 - 170, height / 2 + 28, 340, 54, 'restart', 0, { fill: '#1f6bff' });
    button(ctx, 'TITLE SCREEN  (T)', width / 2 - 170, height / 2 + 96, 340, 54, 'title', 0, { fill: 'rgba(10,26,56,0.9)' });
    label(ctx, 'Drift: hold SPACE or SHIFT while steering; release at blue or purple sparks for mini-turbo.', width / 2, height / 2 + 190, 18, { align: 'center', fill: '#d9f6ff' });
    label(ctx, 'Mouse: left to drive, right to drift, wheel for item. C looks back.', width / 2, height / 2 + 218, 18, { align: 'center', fill: '#d9f6ff' });
  }
  function drawPodium(ctx, racers, x, base) {
    const blocks = [[1, -86, 48, '#c9d6e4'], [0, 0, 68, '#ffc52e'], [2, 86, 36, '#e8925a']];
    for (const [place, shift, tall, color] of blocks) {
      const left = x + shift - 40;
      ctx.fillStyle = INK; ctx.fillRect(left - 2, base - tall - 2, 84, tall + 4);
      ctx.fillStyle = color; ctx.fillRect(left, base - tall, 80, tall);
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(left, base - tall, 80, 6);
      displayText(ctx, String(place + 1), x + shift, base - tall / 2 + 12, 28, { align: 'center', outline: 5 });
      if (racers[place]) drawHelmet(ctx, racers[place], x + shift, base - tall - 21, 19);
    }
  }
  function drawResults(ctx, race, width, height) {
    const { player, cup } = race, decided = cup !== null && cup.isOver(), table = cup === null ? null : cup.standings();
    const champion = decided && table[0].id === player.racer.id, slide = (1 - Math.min(1, race.sinceFinish / 0.7)) ** 3 * 520, won = player.rank === 1;
    const wide = 446, x = width - wide - 22 + slide;
    displayText(ctx, 'FINISH!', 34 - slide, 114, 96, { fill: ['#ffffff', '#8ff0ff'], outline: 20 });
    displayText(ctx, String(player.rank), 26 - slide, height - 86, player.rank >= 10 ? 190 : 230, { fill: PLACE_COLORS[player.rank - 1] || '#ffffff', outline: 30 });
    displayText(ctx, suffixOf(player.rank), (player.rank >= 10 ? 256 : 178) - slide, height - 180, 78, { fill: PLACE_COLORS[player.rank - 1] || '#ffffff', outline: 17 });
    displayText(ctx, champion ? 'CUP CHAMPION!' : won ? 'WINNER!' : 'OF ' + race.karts.length, 34 - slide, height - 30, 42, { fill: '#ffffff', outline: 12 });
    const { plan } = race.course;
    card(ctx, 34 - slide, 134, 340, 32, { radius: 16, fill: INK, edge: '#ffffff' });
    const evLabel = cup === null ? (race.mode === 'trial' ? 'TIME TRIAL' : 'SINGLE RACE') : cup.name.toUpperCase() + ' R' + (cup.round + 1) + '/' + cup.rounds;
    label(ctx, evLabel + ' \u00b7 ' + plan.name.toUpperCase(), 204 - slide, 156, 15, { align: 'center', weight: 900, maxWidth: 320 });
    const fresh = Array.isArray(race.newFeats) ? race.newFeats : [];
    if (fresh.length > 0) {
      card(ctx, 34 - slide, 178, 340, 56, { radius: 14, fill: 'rgba(10,26,56,0.9)', edge: SUNNY, line: 2 });
      label(ctx, 'FEATS UNLOCKED (+' + fresh.length + ')', 50 - slide, 198, 12, { fill: SUNNY, weight: 900 });
      label(ctx, fresh.slice(0, 3).map((f) => f.title || f.name || f.id).join(' \u00b7 '), 50 - slide, 220, 12.5, { fill: '#ffffff', weight: 800, maxWidth: 308 });
    }
    card(ctx, x, 66, wide, height - 148, { radius: 22, fill: 'rgba(10,26,56,0.9)', edge: '#ffffff', line: 2.5 });
    displayText(ctx, decided ? cup.name.toUpperCase() : 'RESULTS', x + 20, 108, 28, { fill: ['#fff3a6', '#ff8a2a'], outline: 6 });
    label(ctx, 'LAP ' + LAPS + '/' + LAPS + (race.mirrored ? ' \u00b7 MIRROR' : ''), x + wide - 20, 106, 18, { align: 'right', weight: 900, fill: '#9fe9f4' });
    drawPodium(ctx, decided ? table : race.ranking.map(({ racer }) => racer), x + wide / 2, 206);
    race.ranking.forEach((k, i) => {
      const y = 214 + i * 31, own = k.isPlayer;
      card(ctx, x + 12, y, wide - 24, 27, { radius: 8, fill: own ? 'rgba(255,90,69,0.96)' : 'rgba(255,255,255,0.09)', edge: own ? '#ffffff' : 'rgba(255,255,255,0.06)', line: own ? 2 : 1 });
      displayText(ctx, String(i + 1), x + 32, y + 20, 17, { align: 'center', outline: 4, fill: PLACE_COLORS[i] || '#d9f6ff' });
      drawHelmet(ctx, k.racer, x + 60, y + 14, 10.5);
      label(ctx, own ? k.racer.name + ' (YOU)' : k.racer.name, x + 80, y + 19, 14.5, { weight: 800, maxWidth: 130 });
      const gap = k.finished && i > 0 ? '+' + (k.finishTime - race.ranking[0].finishTime).toFixed(2) : clockText(k.finishTime);
      label(ctx, k.finished ? gap : 'L' + Math.min(LAPS, k.lap) + '/' + LAPS, x + wide - (cup === null ? 22 : 84), y + 19, 14.5, { align: 'right', weight: 800, fill: k.finished ? '#ffffff' : '#9fe9f4' });
      if (cup !== null) label(ctx, cup.pointsOf(k.racer) + 'p', x + wide - 20, y + 19, 14, { align: 'right', weight: 900, fill: SUNNY });
    });
    label(ctx, 'TIME', x + 20, height - 92, 13, { fill: '#9fe9f4', weight: 800 });
    label(ctx, clockText(player.finishTime), x + 62, height - 90, 20, { weight: 900 });
    label(ctx, 'BEST LAP', x + 196, height - 92, 13, { fill: '#9fe9f4', weight: 800 });
    label(ctx, clockText(race.bestLap), x + wide - 20, height - 90, 20, { weight: 900, align: 'right', fill: SUNNY });
    button(ctx, cup === null ? 'RACE AGAIN  \u25b6' : decided ? 'NEW CUP  \u25b6' : 'NEXT RACE  \u25b6', x, height - 68, 286, 46, 'restart', 0, { size: 20 });
    button(ctx, 'TITLE', x + 298, height - 68, 148, 46, 'title', 0, { fill: '#1f6bff', size: 20 });
  }
  function begin() { buttons.length = 0; }
  const hit = (x, y) => buttons.findLast((a) => x >= a.x && x <= a.x + a.width && y >= a.y && y <= a.y + a.height);
  return { begin, hit, areas: () => buttons, drawCorner, drawTitle, drawPause, drawResults };
}
