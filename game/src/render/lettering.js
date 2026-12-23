// Lettering and panels shared by the dashboard and the menus: outlined display type, plain labels,
// glassy cards, and the words the game uses for places and times.
import { CORAL, FONT_DISPLAY, FONT_TEXT, INK, SUNNY } from '../config.js';

export const PLACE_COLORS = [
  ['#fff3a6', '#ffb400'], ['#ffffff', '#a9bdd2'], ['#ffd9a8', '#e0813a'], ['#ffffff', '#8fe3f2'],
  ['#ffffff', '#8fe3f2'], ['#ffffff', '#8fe3f2'], ['#ffffff', '#8fe3f2'], ['#ffffff', '#8fe3f2'],
  ['#ffffff', '#8fe3f2'], ['#ffffff', '#8fe3f2'], ['#ffffff', '#8fe3f2'], ['#ffffff', '#8fe3f2'],
];

export const suffixOf = (place) => ['ST', 'ND', 'RD'][place - 1] ?? 'TH';

/** 83.456 as 1:23.45. */
export function clockText(seconds) {
  if (!Number.isFinite(seconds)) return '-:--.--';
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const rest = Math.floor((safe - minutes * 60) * 100) / 100;
  return `${minutes}:${rest.toFixed(2).padStart(5, '0')}`;
}

/** Big display type with a dark outline and, when `fill` is a pair, a top-to-bottom gradient. */
export function displayText(context, text, x, y, size, { fill = '#ffffff', align = 'left', outline = size * 0.2, italic = true, ink = INK, maxWidth } = {}) {
  context.font = `${italic ? 'italic ' : ''}900 ${size}px ${FONT_DISPLAY}`;
  context.textAlign = align;
  context.textBaseline = 'alphabetic';
  context.lineJoin = 'round';
  if (outline > 0) {
    context.strokeStyle = ink;
    context.lineWidth = outline;
    context.strokeText(text, x, y + size * 0.035, maxWidth);
  }
  if (Array.isArray(fill)) {
    const gradient = context.createLinearGradient(0, y - size * 0.76, 0, y);
    gradient.addColorStop(0, fill[0]);
    gradient.addColorStop(1, fill[1]);
    context.fillStyle = gradient;
  } else context.fillStyle = fill;
  context.fillText(text, x, y, maxWidth);
}

export function label(context, text, x, y, size, { fill = '#ffffff', align = 'left', weight = 700, maxWidth } = {}) {
  context.font = `${weight} ${size}px ${FONT_TEXT}`;
  context.textAlign = align;
  context.textBaseline = 'alphabetic';
  context.fillStyle = fill;
  context.fillText(text, x, y, maxWidth);
}

/** A dark glass card with a bright top edge. */
export function card(context, x, y, width, height, { radius = 16, fill = 'rgba(10,26,56,0.78)', edge = 'rgba(255,255,255,0.32)', line = 2 } = {}) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = edge;
  context.lineWidth = line;
  context.stroke();
}

/** The game's name, letters in sunset colours over a chequered underline. */
export function drawLogo(context, x, y, size) {
  displayText(context, 'KORAL KART', x, y, size, { fill: ['#fff0b8', '#ff8a2a'], align: 'center', outline: size * 0.24 });
  const width = context.measureText('KORAL KART').width;
  const cell = size * 0.12;
  const top = y + size * 0.24;
  context.fillStyle = INK;
  context.fillRect(x - width / 2 - cell * 0.4, top - cell * 0.4, width * 0.66 + cell * 0.8, cell * 2.8);
  for (let row = 0; row < 2; row += 1) {
    for (let column = 0; column * cell < width * 0.66; column += 1) {
      context.fillStyle = (row + column) % 2 === 0 ? '#ffffff' : INK;
      context.fillRect(x - width / 2 + column * cell, top + row * cell, cell, cell);
    }
  }
  displayText(context, 'GP', x + width / 2 + size * 0.04, y + size * 0.62, size * 0.86, { fill: ['#ffffff', SUNNY], align: 'right', outline: size * 0.22, ink: CORAL });
}
