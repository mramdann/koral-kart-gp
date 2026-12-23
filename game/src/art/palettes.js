// The light on each island: bright sun on Pulau Koral, sea fog on Pulau Kabut, festival night on Pulau
// Lampion, sunset on Pulau Bara, waterfall haze on Pulau Batu and dawn on Pulau Puncak. Every painter
// takes its colours from here, so a new mood is a new entry and no new drawing code.
import { makeCanvas } from './textures.js';

export const PALETTES = {
  koral: {
    wash: null,
    air: ['#1284e2', '#45b8f4', '#a2e6fa', '#fff0cf'],
    sun: { bearing: -2.25, height: 0.36, core: '255,255,236', glow: '255,220,150', strength: 0.24, disc: 0 },
    skyWash: null,
    volcano: false, stars: false, skyLanterns: false,
    sea: ['#63d0e8', '#22aad4', '#0d9fcb', '#10b9cf', '#19cfd2'],
    shelves: ['rgba(40,212,218,0.4)', 'rgba(76,230,222,0.5)', 'rgba(154,248,228,0.6)'],
    surf: ['rgba(255,255,255,0.66)', 'rgba(156,246,232,0.94)', 'rgba(255,255,255,0.96)', 'rgba(200,244,226,0.95)'],
    caustic: 1, glint: '#ffffff',
    wetSand: '#d3a967', sand: ['#fce8be', '#f8deA6', '#f1cb80'],
    rim: '#c8bd63', meadow: ['#93d46c', '#6ec849', '#46ac36'], grain: 1,
    trail: ['rgba(190,150,84,0.75)', '#efcf92'],
    verge: 'rgba(150,112,60,0.35)', kerb: ['#fff9ee', '#ff4b3e', '#12b5c4'],
    road: ['#a4a9b6', '#7d8292', '#5d6274'], centre: 'rgba(255,226,120,0.85)',
    haze: '224,243,248', edge: '24,10,60', warm: '255,226,150', shadow: 0.34,
    map: { sea: 'rgba(12,126,176,0.9)', shore: 'rgba(128,244,240,0.85)', sand: '#f7dda2', meadow: '#5fbd48' },
    lamps: null, motes: null, headlights: false,
  },
  kabut: {
    wash: ['#c6d2d6', '#9aacb6'],
    air: ['#6f8b98', '#93a9b2', '#bfcdd2', '#e3e8e6'],
    sun: { bearing: -2.25, height: 0.3, core: '255,252,238', glow: '235,225,200', strength: 0.18, disc: 0 },
    skyWash: ['#b7c6cc', '#a9bac2'],
    volcano: false, stars: false, skyLanterns: false,
    sea: ['#9dbac0', '#6b939c', '#4c7a86', '#3f6e7c', '#46808c'],
    shelves: ['rgba(120,196,196,0.28)', 'rgba(150,214,208,0.34)', 'rgba(200,236,226,0.42)'],
    surf: ['rgba(240,250,250,0.66)', 'rgba(190,228,226,0.9)', 'rgba(255,255,255,0.94)', 'rgba(198,228,224,0.95)'],
    caustic: 0.7, glint: '#f2fbff',
    wetSand: '#9a9a86', sand: ['#cbc6ac', '#b9b49a', '#9c9a86'],
    rim: '#8a9a7c', meadow: ['#7fa488', '#658f76', '#4f7864'], grain: 0.75,
    trail: ['rgba(130,150,130,0.7)', '#cfd2b8'],
    verge: 'rgba(70,84,80,0.4)', kerb: ['#f4f6f2', '#e0503c', '#2a9aa8'],
    road: ['#9aa2a8', '#78818a', '#5c666f'], centre: 'rgba(255,222,130,0.8)',
    haze: '206,220,224', edge: '16,28,44', warm: '240,226,190', shadow: 0.26,
    map: { sea: 'rgba(66,108,118,0.92)', shore: 'rgba(200,230,228,0.85)', sand: '#c9c3a8', meadow: '#6f9a7e' },
    lamps: { color: '255,196,110', reach: 6.2, strength: 0.42 }, motes: { color: '220,238,240', rise: 0.4 }, headlights: true,
  },
  lampion: {
    wash: ['#93a2ee', '#5a62b8'],
    air: ['#0b1046', '#1b2478', '#3f3f9e', '#a066b4'],
    sun: { bearing: 0.36, height: 0.3, core: '255,252,232', glow: '170,190,255', strength: 0.34, disc: 0.05 },
    skyWash: ['#5b62c4', '#7a62c0'],
    volcano: false, stars: true, skyLanterns: true,
    sea: ['#8c74c8', '#3f56b4', '#1c3c9c', '#143a94', '#1a55a8'],
    shelves: ['rgba(30,120,220,0.3)', 'rgba(30,170,230,0.36)', 'rgba(60,226,240,0.44)'],
    surf: ['rgba(90,240,255,0.7)', 'rgba(40,150,210,0.92)', 'rgba(170,255,255,0.95)', 'rgba(80,130,190,0.95)'],
    caustic: 0.8, glint: '#b8f4ff',
    wetSand: '#4a4a86', sand: ['#9a92c4', '#7d78b2', '#5f5c98'],
    rim: '#4a5f8c', meadow: ['#3f7c86', '#2c6a70', '#1d4f60'], grain: 0.55,
    trail: ['rgba(255,190,90,0.5)', '#a08fb4'],
    verge: 'rgba(16,14,60,0.45)', kerb: ['#f4f0ff', '#ff3f7a', '#20d6e8'],
    road: ['#7d80b4', '#555a90', '#3a3f70'], centre: 'rgba(255,222,120,0.95)',
    haze: '150,140,220', edge: '4,4,34', warm: '255,190,110', shadow: 0.4,
    map: { sea: 'rgba(20,44,120,0.92)', shore: 'rgba(90,230,250,0.85)', sand: '#8a84c0', meadow: '#2f7478' },
    lamps: { color: '255,176,80', reach: 6.4, strength: 0.6 }, motes: { color: '255,232,130', rise: 0.25 }, headlights: true,
  },
  bara: {
    wash: ['#ffd2ae', '#c98aa8'],
    air: ['#3b1d72', '#a8327e', '#ff7046', '#ffd36b'],
    sun: { bearing: 0.42, height: 0.1, core: '255,250,214', glow: '255,150,60', strength: 0.55, disc: 0.075 },
    skyWash: ['#ff9d9a', '#ff9a5e'],
    volcano: true, stars: false, skyLanterns: false,
    sea: ['#ffc46a', '#f08350', '#b8507c', '#6d3f96', '#4a3490'],
    shelves: ['rgba(255,140,110,0.22)', 'rgba(255,160,120,0.26)', 'rgba(255,190,140,0.34)'],
    surf: ['rgba(255,226,196,0.6)', 'rgba(214,128,140,0.9)', 'rgba(255,240,220,0.95)', 'rgba(190,120,134,0.95)'],
    caustic: 0.75, glint: '#ffe9a8',
    wetSand: '#2f2238', sand: ['#8d5a5c', '#694653', '#4d3547'],
    rim: '#7a5a34', meadow: ['#a89044', '#7d8a3a', '#4f6a35'], grain: 0.6,
    trail: ['rgba(255,110,40,0.6)', '#7c4a44'],
    verge: 'rgba(40,20,40,0.45)', kerb: ['#fff1dc', '#ff3d2e', '#ff9a1f'],
    road: ['#a08b9c', '#6d607a', '#4a4360'], centre: 'rgba(255,214,90,0.95)',
    haze: '255,176,120', edge: '40,6,50', warm: '255,150,70', shadow: 0.42,
    map: { sea: 'rgba(110,52,130,0.92)', shore: 'rgba(255,170,120,0.8)', sand: '#6a4658', meadow: '#8c8a3c' },
    lamps: { color: '255,140,40', reach: 4.6, strength: 0.42 }, motes: { color: '255,150,50', rise: 1.5 }, headlights: false,
  },
  batu: {
    wash: ['#c8f2ec', '#8cc6c4'],
    air: ['#0f6fc4', '#2f9be0', '#8ad4ee', '#e3f8ee'],
    sun: { bearing: -2.25, height: 0.4, core: '255,255,240', glow: '220,244,220', strength: 0.22, disc: 0 },
    skyWash: null,
    volcano: false, stars: false, skyLanterns: false,
    sea: ['#5fd2d6', '#20a6c2', '#0f8eb4', '#0f9ab4', '#19b6bc'],
    shelves: ['rgba(40,210,200,0.4)', 'rgba(70,228,210,0.48)', 'rgba(150,246,226,0.58)'],
    surf: ['rgba(255,255,255,0.7)', 'rgba(160,248,236,0.94)', 'rgba(255,255,255,0.96)', 'rgba(196,244,226,0.95)'],
    caustic: 0.95, glint: '#ffffff',
    wetSand: '#8fb49a', sand: ['#e2e6c4', '#ccd8b2', '#aebf9a'],
    rim: '#6f9a6c', meadow: ['#6fcf76', '#48b45a', '#2d9048'], grain: 1,
    trail: ['rgba(90,160,130,0.7)', '#b8dcc0'],
    verge: 'rgba(50,100,80,0.4)', kerb: ['#f6fff6', '#ff4b3e', '#12b5c4'],
    road: ['#9ca8b0', '#77838e', '#58646f'], centre: 'rgba(255,230,130,0.86)',
    haze: '210,238,236', edge: '8,32,54', warm: '255,240,190', shadow: 0.32,
    map: { sea: 'rgba(16,112,146,0.92)', shore: 'rgba(140,246,236,0.85)', sand: '#d2dcb4', meadow: '#43ad5c' },
    lamps: null, motes: { color: '210,250,255', rise: 0.7 }, headlights: false,
  },
  puncak: {
    wash: ['#d6d8ff', '#a6b2e2'],
    air: ['#2a3a8c', '#6f62b8', '#e08a8e', '#ffd49a'],
    sun: { bearing: 0.36, height: 0.12, core: '255,252,226', glow: '255,186,130', strength: 0.44, disc: 0.06 },
    skyWash: ['#ffb4a0', '#c8a0d8'],
    volcano: false, stars: false, skyLanterns: false,
    sea: ['#b9a4e0', '#7a7ccc', '#4a62b0', '#3a54a0', '#4a6cb0'],
    shelves: ['rgba(150,170,240,0.3)', 'rgba(170,196,244,0.36)', 'rgba(210,226,250,0.46)'],
    surf: ['rgba(255,240,236,0.7)', 'rgba(210,196,240,0.92)', 'rgba(255,252,250,0.95)', 'rgba(190,180,226,0.95)'],
    caustic: 0.8, glint: '#fff2e0',
    wetSand: '#9c92a8', sand: ['#e0d4c8', '#c6bac0', '#a89eb4'],
    rim: '#8a7ea0', meadow: ['#7fae8a', '#5c947a', '#427a6c'], grain: 0.85,
    trail: ['rgba(160,140,190,0.7)', '#d8cce4'],
    verge: 'rgba(70,60,110,0.42)', kerb: ['#fff4f0', '#ff4f6a', '#3a8ad8'],
    road: ['#9c9ab8', '#777696', '#58587a'], centre: 'rgba(255,224,150,0.9)',
    haze: '236,206,220', edge: '20,12,54', warm: '255,196,150', shadow: 0.36,
    map: { sea: 'rgba(56,70,148,0.92)', shore: 'rgba(216,206,250,0.85)', sand: '#cfc4c4', meadow: '#5c947a' },
    lamps: null, motes: { color: '255,226,190', rise: 0.8 }, headlights: false,
  },
};

/** Wash a finished picture in the island's light, top colour to bottom colour, keeping its outline. */
export function washPicture(canvas, wash) {
  if (wash === null) return canvas;
  const outline = makeCanvas(canvas.width, canvas.height);
  outline.getContext('2d').drawImage(canvas, 0, 0);
  const context = canvas.getContext('2d');
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  const light = context.createLinearGradient(0, 0, 0, canvas.height);
  light.addColorStop(0, wash[0]);
  light.addColorStop(1, wash[1]);
  context.globalCompositeOperation = 'multiply';
  context.fillStyle = light;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(outline, 0, 0);
  context.restore();
  return canvas;
}

/** One flat colour under the same light, for surfaces drawn as plain shapes. */
export function washColor(hex, wash) {
  if (wash === null) return hex;
  const part = (color, i) => Number.parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round((part(hex, i) * (part(wash[0], i) + part(wash[1], i))) / 510)).join(',')})`;
}
