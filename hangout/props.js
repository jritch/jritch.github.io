// Things the character can hold, eat, wear or be startled by, plus the round board icons.
import { C, TAU, spline, shape, crescent, strokes, ellipse, heartPath, starPath, lerp } from './draw.js';
import { drawHand } from './hands.js';
import { flame } from './rig.js';

const INK = '#4a2417';

// ---------------------------------------------------------------- burger
// Centred on (0, 0), about 150 wide and 116 tall.
function burgerArt(ctx) {
  const bottom = spline([[-68, 24, 1], [68, 24, 1], [66, 44], [46, 56], [-46, 56], [-66, 44]]);
  shape(ctx, bottom, '#e39a45', INK);
  crescent(ctx, bottom, -8, -8, '#c47a2c');

  const lettuce = [[-76, 12, 1]];
  for (let i = 0; i <= 8; i++) lettuce.push([-72 + i * 18, i % 2 ? 34 : 22]);
  lettuce.push([76, 12, 1]);
  shape(ctx, spline(lettuce), '#7ccb4a', '#2f6a24');

  const patty = spline([[-70, -2], [70, -2], [76, 10], [68, 22], [-68, 22], [-76, 10]]);
  shape(ctx, patty, '#7a3b22', INK);
  crescent(ctx, patty, 0, -7, '#5b2817');
  strokes(ctx, '#9c5633', 3, [[-56, 6], [-40, 4]], [[-14, 7], [6, 5]], [[36, 6], [50, 5]]);

  const cheese = spline([[-72, -10, 1], [72, -10, 1], [66, 0], [44, 4], [30, 20, 1], [16, 4], [-18, 3], [-36, 14, 1], [-50, 3], [-68, 0]]);
  shape(ctx, cheese, '#ffc83a', '#a45f10');

  for (const x of [-42, 4, 46]) {
    const t = spline([[x - 26, -18], [x + 24, -18], [x + 26, -10], [x, -6], [x - 26, -10]]);
    shape(ctx, t, '#f2553d', '#8f1f1b', 3);
  }

  const top = spline([[-72, -16, 1], [-74, -34], [-50, -58], [0, -68], [50, -58], [74, -34], [72, -16, 1], [0, -11]]);
  shape(ctx, top, '#f0ac55', INK);
  crescent(ctx, top, -11, -10, '#d18937');
  ctx.save();
  ctx.clip(top);
  ellipse(ctx, -30, -50, 26, 9, '#ffd391', -0.32);
  ctx.restore();
  for (const [x, y, r] of [[-40, -38, 0.5], [-14, -54, -0.2], [2, -36, 0.4], [26, -50, 0.7], [44, -34, -0.3], [-20, -30, 0.1]]) {
    ellipse(ctx, x + 1, y + 1.5, 5.6, 3.6, '#a8642a', r);
    ellipse(ctx, x, y, 5, 3, '#fff3d4', r);
  }
}

// Bites come out of the top edge, because that is the side facing the character's mouth.
const BITES = [
  [[-34, -58, 24], [-12, -52, 20]],
  [[20, -58, 24], [42, -46, 22], [4, -40, 18]],
  [[-54, -26, 26], [-26, -14, 28], [10, -8, 28], [44, -12, 28], [68, -14, 26], [-72, -14, 20]],
];
const burgerCache = [];
export function burger(ctx, bites = 0) {
  if (!burgerCache[bites]) {
    const c = document.createElement('canvas');
    c.width = c.height = 480;
    const g = c.getContext('2d');
    g.setTransform(2.5, 0, 0, 2.5, 240, 240);
    burgerArt(g);
    const holes = BITES.slice(0, bites).flat();
    if (holes.length) {
      const cut = (grow, color, op) => {
        g.globalCompositeOperation = op;
        g.fillStyle = color;
        for (const [x, y, r] of holes) {
          g.beginPath(); g.arc(x, y, r + grow, 0, TAU); g.fill();
        }
      };
      cut(9, '#ffe3b0', 'source-atop');
      cut(4, INK, 'source-atop');
      cut(0, '#000', 'destination-out');
      // everything above the bite line is gone too
      g.beginPath();
      for (const [x, y, r] of holes) g.rect(x - r * 0.8, y - 80, r * 1.6, 80);
      g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    burgerCache[bites] = c;
  }
  ctx.drawImage(burgerCache[bites], -96, -96, 192, 192);
}

export function mug(ctx) {
  // handle on the +x side, for the viewer-right hand
  const handle = spline([[34, -16], [60, -20], [64, 8], [36, 22]], false);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1c4a55'; ctx.lineWidth = 20; ctx.stroke(handle);
  ctx.strokeStyle = '#2fa7b5'; ctx.lineWidth = 12; ctx.stroke(handle);
  const body = spline([[-42, -40, 1], [42, -40, 1], [40, 26], [28, 42], [-28, 42], [-40, 26]]);
  shape(ctx, body, '#3fc3cf', '#1c4a55');
  crescent(ctx, body, -14, -4, '#2596a5');
  ellipse(ctx, 0, -40, 45, 11, '#1c4a55');
  ellipse(ctx, 0, -40, 40, 8, '#bdf2f4');
  ellipse(ctx, 0, -38, 35, 6, '#5a3020');
  ctx.save();
  ctx.translate(-4, 4);
  shape(ctx, heartPath(0.62), '#fff');
  ctx.restore();
}

export function popper(ctx, fired) {
  // points up; the open end is at the top
  const cone = spline([[-34, -46, 1], [34, -46, 1], [5, 56, 1], [-5, 56, 1]]);
  shape(ctx, cone, '#ff5d8f', '#6d163b');
  ctx.save();
  ctx.clip(cone);
  ctx.fillStyle = '#ffd23f';
  for (const y of [-30, 2, 34]) ctx.fill(spline([[-50, y + 10, 1], [50, y - 12, 1], [50, y + 2, 1], [-50, y + 24, 1]]));
  ctx.restore();
  crescent(ctx, cone, -9, 0, '#0002');
  ellipse(ctx, 0, -46, 38, 12, '#6d163b');
  ellipse(ctx, 0, -46, 33, 8, fired ? '#4c1230' : '#fff3c4');
}

export function ghost(ctx, time, open = 1) {
  const w = (i) => Math.sin(time * 5 + i) * 4;
  const body = spline([
    [-62, 70, 1], [-66, 0], [-50, -58], [0, -82], [50, -58], [66, 0], [62, 70, 1],
    [44, 54 + w(0)], [28, 78 + w(1), 1], [12, 56 + w(2)], [-6, 80 + w(3), 1], [-24, 56 + w(4)], [-42, 76 + w(5), 1],
  ]);
  for (const s of [-1, 1]) {
    const arm = spline([[s * 50, -6], [s * 82, -34 + w(s)], [s * 94, -20 + w(s)], [s * 80, 10], [s * 54, 26]]);
    shape(ctx, arm, '#f6f4ff', '#4d4a86');
  }
  shape(ctx, body, '#fbfaff', '#4d4a86');
  crescent(ctx, body, -16, -8, '#cfcdf5');
  ellipse(ctx, -20, -24, 9, 14, '#322e5c');
  ellipse(ctx, 22, -24, 9, 14, '#322e5c');
  ellipse(ctx, -23, -30, 3.4, 4.6, '#fff');
  ellipse(ctx, 19, -30, 3.4, 4.6, '#fff');
  ellipse(ctx, 1, 10, 16, 6 + open * 15, '#322e5c');
  ellipse(ctx, 1, 14 + open * 8, 9, 4 + open * 5, '#ff7f9d');
  ellipse(ctx, -40, -4, 10, 6, '#ffb5cf');
  ellipse(ctx, 42, -4, 10, 6, '#ffb5cf');
}

// Headphones, drawn in head space. pr projects a point on the head to the canvas.
export function headphones(ctx, pr) {
  const F = (x, y, z) => pr(x, y, z);
  const band = spline([F(-124, -10, 0), F(-140, -100, 0), F(-98, -196, 0), F(0, -236, 0), F(98, -196, 0), F(140, -100, 0), F(124, -10, 0)], false);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3b0d3a'; ctx.lineWidth = 27; ctx.stroke(band);
  ctx.strokeStyle = '#ff4f79'; ctx.lineWidth = 19; ctx.stroke(band);
  ctx.save();
  ctx.translate(-3, -4);
  ctx.strokeStyle = '#ff9db4'; ctx.lineWidth = 5; ctx.stroke(band);
  ctx.restore();
  for (const s of [-1, 1]) {
    const q = F(s * 122, 18, 0);
    ctx.save();
    ctx.translate(q[0], q[1]);
    ctx.scale(s, 1);
    const cushion = spline([[-16, -38], [2, -42], [2, 42], [-16, 38], [-22, 0]]);
    shape(ctx, cushion, '#4a3a55', '#1f1428');
    const cup = spline([[0, -44], [22, -38], [32, 0], [22, 38], [0, 44], [-4, 0]]);
    shape(ctx, cup, '#ff4f79', '#3b0d3a');
    crescent(ctx, cup, s > 0 ? -9 : 9, -6, '#c92a58');
    ellipse(ctx, 14, 0, 7, 15, '#ffe07a');
    ctx.restore();
  }
}

export function note(ctx, color = '#ff4f79') {
  shape(ctx, spline([[-2, 14, 1], [-2, -30, 1], [26, -38, 1], [26, 6, 1], [20, 6, 1], [20, -24, 1], [4, -19, 1], [4, 14, 1]]), color, '#3b0d3a', 2.5);
  for (const [x, y] of [[-6, 16], [16, 8]]) { ellipse(ctx, x, y, 12.5, 10, '#3b0d3a', -0.4); ellipse(ctx, x, y, 10, 7.5, color, -0.4); }
}

// ---------------------------------------------------------------- icons
// Each is drawn inside a circle of radius 60 centred on (0, 0).

const at = (ctx, x, y, s, r, fn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); fn(); ctx.restore(); };
const motion = (ctx, color, ...lines) => strokes(ctx, color, 5, ...lines);

export const ICONS = {
  hello: ['#ffd23f', (ctx) => {
    at(ctx, 3, 38, 0.84, 0.2, () => drawHand(ctx, 'open'));
    motion(ctx, '#b36b00', [[-39, -30], [-46, -16], [-45, -2]], [[43, -14], [46, 0], [41, 14]]);
  }],
  burger: ['#ff8a4c', (ctx) => at(ctx, 0, 4, 0.62, 0, () => burgerArt(ctx))],
  coffee: ['#ffe2bd', (ctx) => {
    at(ctx, -6, 14, 0.72, 0, () => mug(ctx));
    motion(ctx, '#a9704a', [[-22, -24], [-16, -33], [-22, -42]], [[2, -24], [8, -34], [2, -45]]);
  }],
  five: ['#5fc7ff', (ctx) => {
    at(ctx, 0, 0, 1, 0.1, () => shape(ctx, starPath(9, 56, 38), '#fff', '#1c5d94', 2.5));
    at(ctx, 1, 37, 0.86, 0, () => drawHand(ctx, 'open'));
  }],
  love: ['#ffc2d6', (ctx) => {
    at(ctx, 0, 6, 1.32, 0, () => {
      const h = heartPath();
      shape(ctx, h, '#ff3f74', '#7d0f39', 3);
      crescent(ctx, h, -5, -4, '#d11f58');
      ellipse(ctx, -13, -11, 5, 7, '#ffc4d5', 0.6);
    });
  }],
  joke: ['#a6e36e', (ctx) => {
    // the classic disguise: glasses, eyebrows, nose and moustache
    for (const s of [-1, 1]) {
      strokes(ctx, '#2a1a1e', 10, [[s * 9, -33], [s * 24, -39], [s * 38, -30]]);
      ellipse(ctx, s * 22, -9, 19, 18, '#2a1a1e');
      ellipse(ctx, s * 22, -9, 13, 12, '#fff');
      ellipse(ctx, s * 22 + 3, -8, 5, 6, '#2a1a1e');
    }
    shape(ctx, spline([[-22, 40, 1], [-34, 26], [-12, 20], [0, 26], [12, 20], [34, 26], [22, 40, 1], [0, 34]]), '#5a2f22', '#2a1a1e', 3);
    shape(ctx, spline([[-6, -8], [6, -8], [14, 14], [0, 24], [-14, 14]]), '#ffb999', '#7a3a35', 3);
  }],
  party: ['#8f7bff', (ctx) => {
    at(ctx, -14, 16, 0.6, 0.72, () => popper(ctx, false));
    const bits = [[24, -34, '#ffd23f'], [38, -10, '#6ff0c0'], [2, -38, '#ff7aa8'], [44, 12, '#fff'], [22, -8, '#fff']];
    for (const [x, y, c] of bits) at(ctx, x, y, 1, x, () => { ctx.fillStyle = c; ctx.fillRect(-5, -3.5, 10, 7); });
    strokes(ctx, '#6ff0c0', 5, [[14, -22], [22, -20], [20, -30], [30, -26]]);
  }],
  boo: ['#6f6bd6', (ctx) => at(ctx, 0, 2, 0.6, 0.06, () => ghost(ctx, 0, 0.8))],
  hype: ['#3a2a55', (ctx) => at(ctx, 0, 31, 1.06, 0, () => flame(ctx, 1, 0.4))],
  music: ['#4fe0c3', (ctx) => {
    ctx.lineCap = 'round';
    const band = spline([[-34, 12], [-32, -22], [0, -40], [32, -22], [34, 12]], false);
    ctx.strokeStyle = '#3b0d3a'; ctx.lineWidth = 18; ctx.stroke(band);
    ctx.strokeStyle = '#ff4f79'; ctx.lineWidth = 11; ctx.stroke(band);
    for (const s of [-1, 1]) {
      const cup = spline([[s * 22, -2], [s * 42, 0], [s * 48, 18], [s * 40, 36], [s * 22, 38]]);
      shape(ctx, cup, '#ff4f79', '#3b0d3a', 3);
      crescent(ctx, cup, -5, -4, '#c92a58');
    }
    at(ctx, -5, 16, 0.6, 0, () => note(ctx, '#ffe07a'));
  }],
  nap: ['#27408f', (ctx) => {
    const moon = spline([[4, -40, 1], [-30, -26], [-40, 6], [-20, 34], [14, 38], [36, 18, 1], [8, 16], [-8, -4], [-6, -24]]);
    shape(ctx, moon, '#ffe07a', '#141f4d');
    crescent(ctx, moon, -6, -6, '#f0b94a');
    zed(ctx, 18, -14, 13); zed(ctx, 38, -34, 9);
  }],
  shrug: ['#ff9fce', (ctx) => {
    const q = (color, lw) => {
      strokes(ctx, color, lw, [[-20, -16], [-14, -34], [8, -38], [23, -22], [14, -5], [1, 4], [0, 14]]);
      ellipse(ctx, 0, 34, lw / 2 + 1, lw / 2 + 1, color);
    };
    q('#5a1144', 23); q('#fff', 14);
  }],
};

export function zed(ctx, x, y, s, color = '#fff', line = '#141f4d') {
  const pts = [[x - s, y - s, 1], [x + s, y - s, 1], [x - s, y + s, 1], [x + s, y + s, 1]];
  strokes(ctx, line, s * 0.95, pts);
  strokes(ctx, color, s * 0.48, pts);
}

export function drawIcon(ctx, name, size) {
  const [bg, art] = ICONS[name];
  ctx.save();
  ctx.scale(size / 128, size / 128);
  ctx.translate(64, 64);
  ctx.beginPath(); ctx.arc(0, 0, 60, 0, TAU);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = bg; ctx.fillRect(-64, -64, 128, 128);
  const g = ctx.createRadialGradient(-22, -30, 6, 0, 0, lerp(60, 90, 0.4));
  g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,0,60,.22)');
  ctx.fillStyle = g; ctx.fillRect(-64, -64, 128, 128);
  ctx.restore();
  art(ctx);
  ctx.beginPath(); ctx.arc(0, 0, 59, 0, TAU);
  ctx.strokeStyle = C.white; ctx.lineWidth = 7; ctx.stroke();
  ctx.restore();
}
