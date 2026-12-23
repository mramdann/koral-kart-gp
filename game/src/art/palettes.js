// The light on each island: noon on Pulau Karang, sunset on Pulau Bara, night on Pulau Lampion. Every
// painter takes its colours from here, so a new mood is a new entry and no new drawing code.
import { makeCanvas } from './textures.js';

export const PALETTES = {
  karang: {
    wash: null,
    air: ['#1583dd', '#46b4f2', '#9fe0f8', '#ffeecb'],
    sun: { bearing: -2.25, height: 0.36, core: '255,255,236', glow: '255,220,150', strength: 0.24, disc: 0 },
    skyWash: null,
    volcano: false, stars: false, skyLanterns: false,
    sea: ['#5cc8e4', '#1fa3cf', '#0c9dc6', '#0fb3c9', '#16c6cc'],
    shelves: ['rgba(38,206,214,0.38)', 'rgba(70,226,218,0.48)', 'rgba(140,244,226,0.58)'],
    surf: ['rgba(255,255,255,0.62)', 'rgba(152,244,230,0.92)', 'rgba(255,255,255,0.95)', 'rgba(196,240,222,0.95)'],
    caustic: 1, glint: '#ffffff',
    wetSand: '#cfa566', sand: ['#f9e6bd', '#f7dfa9', '#f0ca82'],
    rim: '#c8bd63', meadow: ['#8fd06a', '#6cc447', '#45a934'], grain: 1,
    trail: ['rgba(190,150,84,0.75)', '#efcf92'],
    verge: 'rgba(150,112,60,0.35)', kerb: ['#fff9ee', '#ff4b3e', '#12b5c4'],
    road: ['#a3a7b4', '#7d8292', '#5d6274'], centre: 'rgba(255,226,120,0.85)',
    haze: '224,243,248', edge: '24,10,60', warm: '255,226,150', shadow: 0.34,
    map: { sea: 'rgba(12,120,170,0.9)', shore: 'rgba(120,240,236,0.8)', sand: '#f7dda2', meadow: '#5fbd48' },
    lamps: null, motes: null, headlights: false,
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
