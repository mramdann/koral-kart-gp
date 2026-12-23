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
  glider(context) {
    context.fillStyle = '#3f8cff';
    context.strokeStyle = '#163f8c';
    context.lineWidth = 8;
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(0, -32);
    context.quadraticCurveTo(34, -12, 58, 6);
    context.quadraticCurveTo(36, 20, 14, 26);
    context.quadraticCurveTo(10, 44, 0, 52);
    context.quadraticCurveTo(-10, 44, -14, 26);
    context.quadraticCurveTo(-36, 20, -58, 6);
    context.quadraticCurveTo(-34, -12, 0, -32);
    context.stroke();
    context.fill();
    context.fillStyle = '#7fd6ff';
    context.beginPath();
    context.moveTo(0, -20);
    context.quadraticCurveTo(20, -6, 32, 6);
    context.quadraticCurveTo(4, 8, 0, 30);
    context.quadraticCurveTo(-4, 8, -32, 6);
    context.quadraticCurveTo(-20, -6, 0, -20);
    context.fill();
    dot(context, -17, 10, 5, 5, '#ffffff');
    dot(context, 17, 10, 5, 5, '#ffffff');
    dot(context, 0, 44, 7, 16, '#3f8cff');
  },
  shell(context) {
    context.fillStyle = '#ff5a1f';
    context.strokeStyle = '#7c1d0c';
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(0, -50);
    context.bezierCurveTo(40, -26, 52, 26, 8, 48);
    context.bezierCurveTo(-44, 32, -36, -24, 0, -50);
    context.fill();
    context.stroke();
    context.fillStyle = '#ffb02e';
    context.beginPath();
    context.moveTo(-6, -30);
    context.bezierCurveTo(20, -8, 24, 26, 2, 40);
    context.bezierCurveTo(-22, 22, -20, -8, -6, -30);
    context.fill();
    context.fillStyle = '#ffe26a';
    starShape(context, -8, 18, 26, 0.5, 5, 0.5);
    context.fill();
    for (const [x, y, r] of [[12, -44, 13], [-2, -54, 10], [24, -30, 9]]) dot(context, x, y, r, r, '#ffe26a');
  },
  magnet(context) {
    context.lineCap = 'round';
    context.strokeStyle = '#7a0f3a';
    context.lineWidth = 34;
    context.beginPath();
    context.arc(0, -2, 32, Math.PI, 0);
    context.lineTo(32, 32);
    context.moveTo(-32, -2);
    context.lineTo(-32, 32);
    context.stroke();
    context.strokeStyle = '#ff3f8e';
    context.lineWidth = 24;
    context.beginPath();
    context.arc(0, -2, 32, Math.PI, 0);
    context.lineTo(32, 32);
    context.moveTo(-32, -2);
    context.lineTo(-32, 32);
    context.stroke();
    for (const x of [-32, 32]) {
      context.fillStyle = '#f2f6ff';
      context.fillRect(x - 14, 26, 28, 22);
    }
    for (const [x, y, r] of [[-48, -34, 8], [48, -34, 8], [0, -46, 9]]) {
      dot(context, x, y, r, r, '#ffd23c');
      starShape(context, x, y, r * 1.5, 0.2, 4, 0.36);
      context.fillStyle = '#ffe98a';
      context.fill();
    }
  },
  squid(context) {
    context.fillStyle = '#7a5cff';
    context.beginPath();
    context.moveTo(0, -50);
    context.bezierCurveTo(34, -34, 32, 10, 8, 24);
    context.bezierCurveTo(-28, 12, -36, -34, 0, -50);
    context.fill();
    context.strokeStyle = '#c8b6ff';
    context.lineWidth = 9;
    context.lineCap = 'round';
    for (let i = 0; i < 5; i += 1) {
      const start = -28 + i * 14;
      context.beginPath();
      context.moveTo(start, 20);
      context.quadraticCurveTo(start + (i - 2) * 7, 40, start - (i - 2) * 6, 58 - Math.abs(i - 2) * 5);
      context.stroke();
    }
    for (const x of [-13, 13]) {
      dot(context, x, -12, 8, 10, '#ffffff');
      dot(context, x, -10, 4, 5, '#1a1040');
    }
    context.fillStyle = '#39e0ff';
    for (let i = 0; i < 7; i += 1) dot(context, -32 + i * 11, 44 + (i % 2) * 8, 5, 5, '#39e0ff');
  },
  warp(context) {
    for (const [r, color, width] of [[46, '#0b5a70', 12], [42, '#38f5d2', 8], [26, '#a8fff0', 5]]) {
      context.strokeStyle = color;
      context.lineWidth = width;
      context.beginPath();
      context.ellipse(0, 4, r, r * 0.72, -0.2, 0, TAU);
      context.stroke();
    }
    context.fillStyle = 'rgba(56,245,210,0.35)';
    context.beginPath();
    context.ellipse(0, 4, 36, 25, -0.2, 0, TAU);
    context.fill();
    context.fillStyle = '#ffffff';
    starShape(context, 0, 0, 24, 0.3, 4, 0.34);
    context.fill();
    dot(context, -30, -24, 5, 5, '#ffe98a');
    dot(context, 32, -18, 4, 4, '#ffe98a');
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
  beacon(context, color) {
    context.fillStyle = color;
    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(side * 8, -60);
      context.lineTo(side * 58, -84);
      context.lineTo(side * 58, -56);
      context.closePath();
      context.fill();
    }
    context.fillStyle = '#ffffff';
    context.fillRect(-8, -92, 16, 52);
    context.fillStyle = color;
    context.fillRect(-11, -74, 22, 12);
    dot(context, 0, -98, 15, 12, '#fff2a8');
    dot(context, -3, -101, 5, 4, '#ffffff');
  },
  lantern(context, color) {
    context.fillStyle = '#3a1c34';
    context.fillRect(-2.5, -66, 5, 22);
    const skin = context.createRadialGradient(0, -82, 3, 0, -82, 34);
    skin.addColorStop(0, '#fffbe2');
    skin.addColorStop(0.55, color);
    skin.addColorStop(1, '#c2303c');
    context.fillStyle = skin;
    context.beginPath();
    context.ellipse(0, -82, 26, 30, 0, 0, TAU);
    context.fill();
    context.strokeStyle = '#8c2030';
    context.lineWidth = 2.4;
    context.beginPath();
    context.ellipse(0, -82, 10, 30, 0, 0, TAU);
    context.stroke();
    context.fillStyle = '#3a1c34';
    context.fillRect(-14, -114, 28, 6);
    context.fillRect(-14, -56, 28, 6);
    context.beginPath();
    context.moveTo(-6, -50);
    context.lineTo(0, -32);
    context.lineTo(6, -50);
    context.fill();
  },
  horn(context, color) {
    for (const side of [-1, 1]) {
      context.fillStyle = '#2a2030';
      context.beginPath();
      context.moveTo(side * 14, -42);
      context.quadraticCurveTo(side * 38, -66, side * 56, -104);
      context.quadraticCurveTo(side * 34, -88, side * 30, -74);
      context.quadraticCurveTo(side * 26, -58, side * 6, -42);
      context.fill();
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(side * 30, -72);
      context.quadraticCurveTo(side * 38, -84, side * 56, -104);
      context.quadraticCurveTo(side * 40, -86, side * 32, -76);
      context.fill();
      dot(context, side * 56, -104, 6, 6, '#ffe26a');
    }
  },
  peak(context, color) {
    context.fillStyle = '#5d6b6a';
    context.beginPath();
    context.moveTo(-50, -40);
    context.lineTo(-10, -100);
    context.lineTo(10, -74);
    context.lineTo(28, -112);
    context.lineTo(52, -40);
    context.closePath();
    context.fill();
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(-10, -100);
    context.lineTo(0, -84);
    context.lineTo(-12, -82);
    context.lineTo(-22, -72);
    context.lineTo(-30, -56);
    context.lineTo(-14, -64);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(28, -112);
    context.lineTo(40, -86);
    context.lineTo(28, -88);
    context.lineTo(18, -78);
    context.lineTo(10, -96);
    context.closePath();
    context.fill();
  },
  wing(context, color) {
    for (const side of [-1, 1]) {
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(side * 14, -44);
      context.quadraticCurveTo(side * 44, -96, side * 74, -88);
      context.quadraticCurveTo(side * 60, -72, side * 62, -62);
      context.quadraticCurveTo(side * 46, -64, side * 44, -50);
      context.quadraticCurveTo(side * 30, -56, side * 16, -38);
      context.closePath();
      context.fill();
      context.strokeStyle = 'rgba(255,255,255,0.6)';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(side * 20, -50);
      context.quadraticCurveTo(side * 44, -80, side * 66, -82);
      context.stroke();
    }
  },
  shell(context, color) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(0, -38);
    for (let i = 0; i <= 8; i += 1) {
      const angle = Math.PI * (1.06 + i * 0.11);
      const reach = i % 2 === 0 ? 62 : 48;
      context.lineTo(Math.cos(angle) * reach, -38 + Math.sin(angle) * reach);
    }
    context.closePath();
    context.fill();
    context.strokeStyle = 'rgba(255,255,255,0.7)';
    context.lineWidth = 3.5;
    for (let i = 1; i < 8; i += 2) {
      const angle = Math.PI * (1.06 + i * 0.11);
      context.beginPath();
      context.moveTo(0, -44);
      context.lineTo(Math.cos(angle) * 50, -38 + Math.sin(angle) * 50);
      context.stroke();
    }
    dot(context, 0, -40, 9, 9, '#ffffff');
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
