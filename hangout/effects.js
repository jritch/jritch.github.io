// Particles and the speech bubble.
import { TAU, C, clamp, pop, rand, pick, ellipse, shape, spline, heartPath, starPath, strokes } from './draw.js';
import { note, zed } from './props.js';

const HEART = heartPath(1), SPARK = starPath(4, 22, 6);
const DROP = spline([[0, -13, 1], [8, 2], [5, 11], [0, 13], [-5, 11], [-8, 2]]);
const PARTY = ['#ff5d8f', '#ffd23f', '#4fe0c3', '#5fc7ff', '#a98bff', '#ffffff'];
const fade = (q, tail = 0.35) => clamp((1 - q.t / q.life) / tail);

// life in seconds, gravity in units/s², drag per second
const KINDS = {
  heart: { life: 2, g: -20, drag: 1.1, draw(ctx, q) { ctx.rotate(Math.sin(q.t * 4 + q.seed) * 0.22); ctx.scale(q.size * pop(q.t / 0.25), q.size * pop(q.t / 0.25)); ctx.globalAlpha = fade(q); shape(ctx, HEART, q.color, '#8d1444', 2.5); ellipse(ctx, -11, -10, 4, 6, '#ffd9e4', 0.6); }, color: () => pick(['#ff4d7e', '#ff7aa8', '#ff3f74']) },
  spark: { life: 0.9, g: 0, drag: 3.5, draw(ctx, q) { const s = Math.sin((q.t / q.life) * Math.PI) * q.size; ctx.rotate(q.t * 1.5); ctx.scale(s, s); shape(ctx, SPARK, '#fff', '#ffc22e', 3); } },
  crumb: { life: 0.8, g: 900, drag: 0.5, draw(ctx, q) { ctx.rotate(q.seed + q.t * 9); shape(ctx, spline([[-5, -3], [4, -5], [6, 3], [-3, 5]]), q.color, '#4a2417', 1.5); }, color: () => pick(['#f0ac55', '#7ccb4a', '#7a3b22', '#ffc83a']) },
  tear: { life: 0.75, g: 620, drag: 0.4, draw(ctx, q) { ctx.rotate(Math.atan2(q.vy, q.vx) - Math.PI / 2 + Math.PI); ctx.scale(q.size, q.size); ctx.globalAlpha = fade(q); shape(ctx, DROP, '#aee6ff', '#2b7fc4', 2); } },
  drop: { life: 1.8, g: 0, drag: 0, draw(ctx, q) { const s = q.size * 1.7 * pop(q.t / 0.25); ctx.translate(0, q.t * 12); ctx.scale(s, s); ctx.globalAlpha = fade(q); shape(ctx, DROP, '#aee6ff', '#2b7fc4', 2); ellipse(ctx, -2.5, 4, 1.8, 3.4, '#fff'); } },
  steam: { life: 1.3, g: -10, drag: 0.8, draw(ctx, q) { const s = q.size * (0.6 + q.t * 0.9); ctx.globalAlpha = 0.6 * fade(q, 0.8) * clamp(q.t * 6); ellipse(ctx, Math.sin(q.t * 5 + q.seed) * 6, 0, s, s * 0.9, '#fff'); } },
  confetti: { life: 3.2, g: 420, drag: 1.7, draw(ctx, q) { ctx.rotate(q.seed + q.t * 3); ctx.scale(1, Math.cos(q.t * 9 + q.seed)); ctx.globalAlpha = fade(q, 0.2); ctx.fillStyle = q.color; ctx.fillRect(-8, -5, 16, 10); }, color: () => pick(PARTY) },
  ember: { life: 1.1, g: -60, drag: 0.3, draw(ctx, q) { ctx.globalAlpha = fade(q, 0.7); const s = q.size * (1 - 0.5 * (q.t / q.life)); ctx.rotate(0.8); ctx.fillStyle = q.color; ctx.fillRect(-s / 2, -s / 2, s, s); }, color: () => pick(['#ff7a1a', '#ffc02e', '#fff0b0']) },
  note: { life: 1.9, g: 0, drag: 0.4, draw(ctx, q) { const s = q.size * pop(q.t / 0.25); ctx.translate(Math.sin(q.t * 4 + q.seed) * 12, 0); ctx.rotate(Math.sin(q.t * 4 + q.seed) * 0.25); ctx.scale(s, s); ctx.globalAlpha = fade(q); note(ctx, q.color); }, color: () => pick(['#ff4f79', '#ffd23f', '#4fe0c3', '#ffffff']) },
  zzz: { life: 2.6, g: 0, drag: 0.1, draw(ctx, q) { ctx.translate(Math.sin(q.t * 3) * 8, 0); ctx.rotate(-0.12); ctx.globalAlpha = fade(q); zed(ctx, 0, 0, q.size * (0.6 + q.t * 0.45) * pop(q.t / 0.3)); } },
  question: { life: 1.5, g: 0, drag: 0.5, draw(ctx, q) { const s = q.size * pop(q.t / 0.25); ctx.rotate(Math.sin(q.seed) * 0.3); ctx.scale(s, s); ctx.globalAlpha = fade(q); for (const [c, w] of [['#5a1144', 17], ['#ffd23f', 9]]) { strokes(ctx, c, w, [[-13, -12], [-8, -24], [6, -26], [15, -15], [8, -3], [1, 3], [0, 9]]); ellipse(ctx, 0, 24, w / 2 + 0.5, w / 2 + 0.5, c); } } },
  impact: { life: 0.42, g: 0, drag: 0, draw(ctx, q) {
    const k = q.t / q.life, s = q.size * (0.5 + pop(k * 1.6) * 0.7);
    ctx.scale(s, s); ctx.globalAlpha = 0.85 * (1 - k * k); ctx.rotate(q.seed);
    shape(ctx, starPath(11, 170, 104, 0, (i) => 0.85 + 0.3 * Math.abs(Math.sin(i * 7.3 + q.seed))), '#ffe25a', '#ff7a1a', 6);
    ctx.fillStyle = '#fff'; ctx.fill(starPath(11, 118, 72, 0.15));
  } },
};

export class Particles {
  constructor() { this.list = []; this.max = 220; }
  emit(kind, x, y, opts = {}) {
    if (this.list.length >= this.max) return;
    const K = KINDS[kind];
    this.list.push({ kind, x, y, vx: 0, vy: 0, size: 1, t: 0, life: K.life * rand(0.85, 1.15), seed: rand(0, TAU), color: K.color && K.color(), ...opts });
  }
  step(dt) {
    for (const q of this.list) {
      const K = KINDS[q.kind], d = Math.exp(-K.drag * dt);
      q.t += dt; q.vx *= d; q.vy = q.vy * d + K.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    }
    this.list = this.list.filter((q) => q.t < q.life);
  }
  draw(ctx) {
    for (const q of this.list) { ctx.save(); ctx.translate(q.x, q.y); KINDS[q.kind].draw(ctx, q); ctx.restore(); }
  }
}

function wrap(ctx, text, max) {
  const lines = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const next = cur ? cur + ' ' + word : word;
    if (cur && ctx.measureText(next).width > max) { lines.push(cur); cur = word; } else cur = next;
  }
  lines.push(cur);
  return lines;
}

// Tighten the wrap width while the line count holds, so no line is left with a lone word
function balanced(ctx, text, max) {
  let lines = wrap(ctx, text, max);
  for (let w = max * 0.94; lines.length > 1 && w > max * 0.4; w *= 0.94) {
    const next = wrap(ctx, text, w);
    if (next.length > lines.length) break;
    lines = next;
  }
  return lines;
}

// box: { right, y, maxWidth, w } in CSS pixels. The bubble hangs to the left of `right`,
// level with `y`, with its tail pointing at (tipX, tipY).
export function drawBubble(ctx, b, box, font) {
  const inn = pop(b.t / 0.22), out = clamp((b.life - b.t) / 0.14);
  if (inn <= 0 || out <= 0) return;
  const shout = b.style === 'shout' || b.style === 'ghost';
  const size = box.size * (shout ? 1.3 : 1);
  ctx.save();
  ctx.font = `${size}px ${font}`;
  const lines = balanced(ctx, b.text, box.maxWidth - size * (shout ? 2.2 : 1.7));
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)), lh = size * 1.28;
  const hw = tw / 2 + size * (shout ? 1.15 : 0.85), hh = (lines.length * lh) / 2 + size * (shout ? 0.95 : 0.62);
  const ghostly = b.style === 'ghost', reach0 = shout ? hw * 1.42 : hw;
  const x = ghostly ? clamp(box.ghostX, reach0 + 6, box.w - reach0 - 6) : Math.max(reach0 + 6, box.right - hw);
  const y = ghostly ? Math.max(hh * 1.5 + 6, box.ghostY) : Math.max((shout ? hh * 1.5 : hh) + 6, box.y);
  const line = ghostly ? '#4d4a86' : C.shirtLine;
  const wob = Math.sin(b.t * 3) * 0.012;

  const body = new Path2D();
  if (shout) {
    const n = 15;
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU, k = i % 2 ? 0.97 : 1.2 + 0.13 * Math.sin(i * 5.1);
      pts.push([Math.cos(a) * hw * 1.1 * k, Math.sin(a) * hh * 1.18 * k, i % 2 ? 0 : 1]);
    }
    spline(pts, true, body, 0.08);
  } else body.roundRect(-hw, -hh, hw * 2, hh * 2, Math.min(hh, size * 1.1));

  ctx.translate(x, y);
  ctx.rotate(wob);
  const s = inn * (0.6 + 0.4 * out);
  ctx.scale(s, s);
  ctx.globalAlpha = out;
  const dx = (ghostly ? box.ghostTipX : box.tipX) - x, dy = (ghostly ? box.ghostTipY : box.tipY) - y;
  const len = Math.hypot(dx, dy) || 1, reach = Math.min(1, (Math.hypot(hw, hh) + size * 1.1) / len);
  const nx = (-dy / len) * size * 0.42, ny = (dx / len) * size * 0.42;
  const tail = spline([[nx + dx * 0.12, ny + dy * 0.12, 1], [dx * reach, dy * reach, 1], [-nx + dx * 0.12, -ny + dy * 0.12, 1]]);
  const lw = Math.max(2, size * 0.13);
  ctx.save();
  ctx.translate(size * 0.16, size * 0.2);
  ctx.fillStyle = 'rgba(16,30,80,.28)'; ctx.fill(body);
  ctx.restore();
  if (!shout) shape(ctx, tail, '#fff', line, lw);
  shape(ctx, body, b.style === 'shout' ? '#ffe25a' : '#fff', line, lw);
  if (!shout) { ctx.fillStyle = '#fff'; ctx.fill(tail); }
  ctx.fillStyle = ghostly ? '#4d4a86' : '#1b1a24';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, 0, (i - (lines.length - 1) / 2) * lh + size * 0.04));
  ctx.restore();
}
