// Small flat drawings for the dashboard: the five items and each racer's helmet with its topper.
import { starShape } from './sprites.js';

const TAU = Math.PI * 2;

function dot(context, x, y, rx, ry, color, turn = 0) {
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(x, y, rx, ry, turn, 0, TAU);
  context.fill();
}

const ITEM_PAINTERS = {
  coconut(context) {
    for (const [y, alpha] of [[-26, 0.9], [0, 1], [26, 0.9]]) {
      context.strokeStyle = `rgba(255,214,60,${alpha})`;
      context.lineWidth = 7;
      context.beginPath();
      context.moveTo(-58, y);
      context.lineTo(-34, y);
      context.stroke();
    }
    dot(context, 8, 0, 41, 41, '#4a2a12');
    dot(context, 8, 0, 37, 37, '#9a5f2e');
    dot(context, -3, -11, 21, 18, '#c98d4e');
    dot(context, -9, -18, 8, 6, '#f0c890');
    for (const [x, y] of [[16, -10], [30, 2], [14, 8]]) dot(context, x, y, 6, 7, '#2c1608');
  },
  wave(context) {
    context.fillStyle = '#0f8fc0';
    context.beginPath();
    context.moveTo(-50, 36);
    context.bezierCurveTo(-44, -30, 0, -56, 34, -34);
    context.bezierCurveTo(56, -18, 40, 8, 22, 0);
    context.bezierCurveTo(26, -14, 8, -20, 4, -2);
    context.bezierCurveTo(2, 18, 26, 32, 50, 30);
    context.lineTo(50, 40);
    context.lineTo(-50, 40);
    context.fill();
    context.strokeStyle = '#4fe0ee';
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(-36, 34);
    context.bezierCurveTo(-30, -14, -2, -36, 20, -28);
    context.stroke();
    for (const [x, y, r] of [[34, -34, 11], [46, -20, 9], [40, -4, 8], [22, -42, 9], [6, -46, 7]]) dot(context, x, y, r, r, '#ffffff');
  },
  oil(context) {
    dot(context, 0, 22, 50, 20, '#1d1338');
    dot(context, -32, 6, 14, 9, '#1d1338');
    dot(context, 36, 8, 12, 8, '#1d1338');
    context.fillStyle = '#2b1c54';
    context.beginPath();
    context.moveTo(0, -48);
    context.bezierCurveTo(34, -8, 30, 28, 0, 28);
    context.bezierCurveTo(-30, 28, -34, -8, 0, -48);
    context.fill();
    dot(context, -9, 4, 6, 13, '#b48cff', 0.3);
    dot(context, 12, 12, 9, 5, '#35e0d0');
    dot(context, 0, 24, 24, 5, '#ff7ad0');
  },
  shield(context) {
    context.lineWidth = 10;
    context.strokeStyle = '#ff5f86';
    context.fillStyle = 'rgba(255,190,205,0.55)';
    context.beginPath();
    context.arc(0, 0, 38, 0, TAU);
    context.fill();
    context.stroke();
    for (let i = 0; i < 8; i += 1) dot(context, Math.cos(i * 0.785) * 40, Math.sin(i * 0.785) * 40, 9, 9, i % 2 === 0 ? '#ffb54a' : '#ff3f74');
    context.strokeStyle = '#ffffff';
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.beginPath();
    context.arc(0, 0, 23, Math.PI * 1.05, Math.PI * 1.5);
    context.stroke();
  },
  starfish(context) {
    context.lineJoin = 'round';
    context.fillStyle = '#ff8a1f';
    context.strokeStyle = '#c24d10';
    context.lineWidth = 9;
    starShape(context, 0, 2, 48, 0.1, 5, 0.52);
    context.stroke();
    context.fill();
    context.fillStyle = '#ffd23c';
    starShape(context, 0, 2, 32, 0.1, 5, 0.5);
    context.fill();
    for (let i = 0; i < 5; i += 1) dot(context, Math.sin(0.1 + i * 1.257) * 20, 2 - Math.cos(0.1 + i * 1.257) * 20, 3.6, 3.6, '#ff8a1f');
    dot(context, -7, -1, 4, 5.5, '#3a1a10');
    dot(context, 8, -1, 4, 5.5, '#3a1a10');
  },
};

/** One item, centred on (x, y) and about `size` across. */
export function drawItemIcon(context, item, x, y, size) {
  context.save();
  context.translate(x, y);
  context.scale(size / 110, size / 110);
  ITEM_PAINTERS[item](context);
  context.restore();
}

const TOPPER_PAINTERS = {
  antlers(context, color) {
    context.strokeStyle = color;
    context.lineWidth = 10;
    context.lineCap = 'round';
    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(side * 16, -40);
      context.lineTo(side * 32, -66);
      context.lineTo(side * 26, -90);
      context.moveTo(side * 32, -66);
      context.lineTo(side * 54, -82);
      context.stroke();
    }
  },
  captain(context) {
    dot(context, 0, -54, 54, 18, '#ffffff');
    context.fillStyle = '#16265c';
    context.fillRect(-41, -48, 82, 17);
    dot(context, 0, -30, 46, 8, '#0c1230');
    dot(context, 0, -42, 9, 9, '#ffd23c');
  },
  pineapple(context, color) {
    context.fillStyle = color;
    for (const [x, tall] of [[-34, 26], [-18, 42], [0, 52], [18, 42], [34, 26]]) {
      context.beginPath();
      context.moveTo(x * 0.5 - 10, -40);
      context.lineTo(x, -46 - tall);
      context.lineTo(x * 0.5 + 10, -40);
      context.fill();
    }
  },
  propeller(context, color) {
    context.fillStyle = '#ffe24a';
    context.fillRect(-4, -68, 8, 26);
    dot(context, -26, -70, 27, 8, color, -0.12);
    dot(context, 26, -70, 27, 8, '#ffe24a', -0.12);
    dot(context, 0, -70, 7, 7, '#ffffff');
  },
  hibiscus(context, color) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i += 1) dot(context, side * 32 + Math.cos(i * 1.257) * 14, -44 + Math.sin(i * 1.257) * 13, 12, 10, color, i * 1.257);
      dot(context, side * 32, -44, 6, 6, '#ffe24a');
    }
  },
  fin(context, color) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(-26, -40);
    context.quadraticCurveTo(-4, -92, 34, -96);
    context.quadraticCurveTo(20, -64, 26, -38);
    context.fill();
  },
};

/** A racer's helmet from the front, its shell centred on (x, y) with the given radius. */
export function drawHelmet(context, racer, x, y, radius) {
  context.save();
  context.translate(x, y);
  context.scale(radius / 50, radius / 50);
  TOPPER_PAINTERS[racer.hat](context, racer.topper);
  dot(context, 0, 0, 52, 50, '#141a33');
  dot(context, 0, 0, 47, 45, racer.helmet);
  context.save();
  context.beginPath();
  context.ellipse(0, 0, 47, 45, 0, 0, TAU);
  context.clip();
  context.fillStyle = racer.stripe;
  context.fillRect(-11, -50, 22, 44);
  context.fillStyle = 'rgba(20,10,50,0.2)';
  context.beginPath();
  context.ellipse(16, 14, 52, 50, 0, 0, TAU);
  context.rect(60, -60, -130, 130);
  context.fill('evenodd');
  context.restore();
  context.fillStyle = '#141a33';
  context.beginPath();
  context.roundRect(-39, -17, 78, 36, 17);
  context.fill();
  context.fillStyle = '#2f5f9c';
  context.beginPath();
  context.roundRect(-33, -12, 66, 26, 12);
  context.fill();
  dot(context, -13, -4, 14, 5, 'rgba(210,245,255,0.95)', -0.2);
  context.restore();
}
