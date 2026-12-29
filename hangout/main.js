import { clamp, rand, pick } from './draw.js';
import { REST, drawCharacter } from './rig.js';
import { ACTIONS, TOUCH, IDLES } from './actions.js';
import { Particles, drawBubble } from './effects.js';
import { buildScene, focusLines } from './scene.js';
import { drawIcon } from './props.js';

const canvas = document.getElementById('scene');
const board = document.getElementById('board');
const list = document.getElementById('actions');
const live = document.getElementById('live');
const ctx = canvas.getContext('2d');
const FONT = '"Mochiy Pop One", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');

// ---------------------------------------------------------------- springs
// [stiffness, damping ratio]. Below 1 overshoots a little, which gives the follow-through.
const SPRING = { default: [170, 0.8] };
const group = (keys, k, z) => keys.split(' ').forEach((key) => { SPRING[key] = [k, z]; });
group('bodyX bodyY lean squash', 260, 0.62);
group('lx ly rx ry', 185, 0.76);
group('lz rz', 420, 0.7);
group('la ra lu ru lb rb', 260, 0.85);
group('eyeL eyeR happy', 900, 1);
group('open wide round smile skew wavy', 800, 0.9);
group('gx gy pupil', 420, 1);
group('puffL puffR browY browA browL browR', 380, 0.75);
group('hair', 300, 0.42);
group('lines warm pink gloom shine', 120, 1);
group('night', 30, 1);

const cur = { ...REST }, vel = Object.fromEntries(Object.keys(REST).map((k) => [k, 0]));
function stepSprings(target, dt) {
  for (const key in REST) {
    if (key === 'sway') continue;
    const [k, z] = SPRING[key] || SPRING.default;
    vel[key] += ((target[key] - cur[key]) * k - vel[key] * 2 * z * Math.sqrt(k)) * dt;
    cur[key] += vel[key] * dt;
  }
  // the quiff lags behind whatever the head is doing
  const push = -(vel.roll * 0.32 + vel.lean * 0.5 + vel.bodyX * 0.0022 + vel.yaw * 0.3 + vel.headX * 0.003);
  vel.sway += ((clamp(push, -1, 1) - cur.sway) * 150 - vel.sway * 7) * dt;
  cur.sway += vel.sway * dt;
}

// ---------------------------------------------------------------- actions
const particles = new Particles();
let bubble = null, shake = 0, playing = null, idleIn = 4;

function play(def, name = null, arg = 0) {
  playing = { def, name, t: 0, fired: new Set(), arg };
  bubble = null;
  for (const b of list.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.act === name));
}
function stop() {
  playing = null;
  idleIn = rand(2.5, 5.5);
  for (const b of list.querySelectorAll('button')) b.setAttribute('aria-pressed', 'false');
}

const fx = {
  cur,
  get arg() { return playing.arg; },
  once(key, when, fn) {
    if (playing.t >= when && !playing.fired.has(key)) { playing.fired.add(key); fn(); }
  },
  every(key, gap, on, fn) {
    if (!on) return;
    const slot = key + Math.floor(playing.t / gap);
    if (!playing.fired.has(slot)) { playing.fired.add(slot); fn(); }
  },
  emit(kind, x, y, opts) { particles.emit(kind, x, y, opts); },
  burst(kind, n, x, y, speed) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.3, 0.3);
      particles.emit(kind, x, y, { vx: Math.cos(a) * speed * rand(0.6, 1), vy: Math.sin(a) * speed * rand(0.6, 1), size: rand(0.6, 1.1) });
    }
  },
  say(text, secs, style = 'talk') {
    bubble = { text, life: secs, t: 0, style };
    live.textContent = text;
  },
  kick(amount) { if (!calmQuery.matches) shake = Math.max(shake, amount); },
};

// ---------------------------------------------------------------- idle life
let blink = 0, blinkIn = 1.5;
const look = { x: 0, y: 0, in: 1 };
const pointer = { x: 0, y: 0, ago: 99 };
let lastIdle = null;

function idlePose(p, time, dt) {
  const calm = calmQuery.matches ? 0.4 : 1;
  const breath = Math.sin(time * 1.9);
  p.breath = 1 + breath;
  p.bodyY = breath * 2.4 * calm;
  p.shrugL = p.shrugR = breath * 2.6 * calm;
  p.headY = -breath * 1.6 * calm;
  p.lean = Math.sin(time * 0.62) * 0.011 * calm;
  p.bodyX = Math.sin(time * 0.62) * 5 * calm;
  p.roll = REST.roll + Math.sin(time * 0.62 + 0.9) * 0.022 * calm;
  p.lx += Math.sin(time * 0.95) * 4 * calm; p.rx += Math.sin(time * 0.95 + 0.6) * 4 * calm;

  look.in -= dt;
  if (look.in < 0) {
    look.in = rand(1.1, 3.4);
    const away = Math.random() < 0.5;
    look.x = away ? rand(-0.7, 0.7) : 0; look.y = away ? rand(-0.5, 0.4) : 0;
  }
  pointer.ago += dt;
  const tracking = pointer.ago < 2.6;
  const gx = tracking ? pointer.x : look.x, gy = tracking ? pointer.y : look.y;
  p.gx = gx; p.gy = gy;
  p.yaw = tracking ? pointer.x * 0.3 : REST.yaw + gx * 0.08;
  p.pitch = gy * 0.06;
}

function stepBlink(dt) {
  blinkIn -= dt;
  if (blinkIn < 0) blinkIn = Math.random() < 0.18 ? 0.24 : rand(1.8, 4.8);
  const since = blinkIn < 0.16 ? 1 - Math.abs(blinkIn - 0.08) / 0.08 : 0;
  blink = clamp(since * 1.5);
}

// ---------------------------------------------------------------- layout
let W = 0, H = 0, dpr = 1, scene = null, K = 1, CX = 0, CY = 0, freeW = 0;
function layout() {
  const s = canvas.getBoundingClientRect(), b = board.getBoundingClientRect();
  const w = Math.round(s.width), h = Math.round(s.height), d = Math.min(2, window.devicePixelRatio || 1);
  if (!w || !h) return;
  const beside = b.left > s.left + s.width * 0.35 && b.top < s.bottom - 60;
  freeW = beside ? b.left - s.left : w;
  const narrow = freeW < 640;
  K = Math.min(h / 840, freeW / (narrow ? 720 : 780));
  CX = freeW * (narrow ? 0.55 : 0.5);
  CY = Math.max(476 * K, h - 324 * K);
  if (w !== W || h !== H || d !== dpr || !scene) {
    W = w; H = h; dpr = d;
    canvas.width = W * dpr; canvas.height = H * dpr;
    scene = buildScene(W, H, dpr);
  }
}

// ---------------------------------------------------------------- frame
let time = 0, last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (!scene) return;
  time += dt;

  const p = { ...REST }, o = { lh: 'relaxed', rh: 'relaxed' };
  idlePose(p, time, dt);
  if (playing) {
    playing.t += dt;
    if (playing.t >= playing.def.dur) stop(); else playing.def.frame(playing.t, p, o, fx);
  } else if (!calmQuery.matches) {
    idleIn -= dt;
    if (idleIn < 0) { lastIdle = pick(IDLES.filter((d) => d !== lastIdle)); play(lastIdle); }
  }

  if (bubble) {
    bubble.t += dt;
    // flap the mouth while the words come out
    if (!o.noTalk && bubble.style !== 'ghost' && bubble.t < Math.min(bubble.life - 0.3, bubble.text.length * 0.062)) {
      p.open = 0.18 + 0.5 * Math.abs(Math.sin(bubble.t * 14)) * (0.6 + 0.4 * Math.sin(bubble.t * 5.3));
      p.round = 0.25 + 0.25 * Math.sin(bubble.t * 9);
    }
    if (bubble.t > bubble.life) bubble = null;
  }

  for (let left = dt; left > 0; left -= 1 / 120) stepSprings(p, Math.min(left, 1 / 120));
  stepBlink(dt);
  particles.step(dt);
  shake *= Math.exp(-dt * 9);
  render(o);
}

function render(o) {
  const pose = { ...cur, eyeL: cur.eyeL * (1 - blink), eyeR: cur.eyeR * (1 - blink) };
  const sx = Math.sin(time * 91) * shake * K, sy = Math.cos(time * 77) * shake * K;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  // turning the head and leaning also slides the backdrop, which is what sells the depth
  const px = calmQuery.matches ? 0 : -cur.yaw * 1.6 - cur.lean * 6;
  scene.draw(ctx, time, px, cur.pitch, cur.night);

  const headY = CY - 190 * K;
  if (cur.pink > 0.02 || cur.warm > 0.02) {
    const g = ctx.createRadialGradient(CX, headY, 60 * K, CX, headY, Math.max(W, H) * 0.8);
    const hot = cur.warm > cur.pink;
    g.addColorStop(0, hot ? '#fff1a8' : '#fff0f6'); g.addColorStop(0.45, hot ? '#ff9a2e' : '#ffa6c9'); g.addColorStop(1, hot ? '#c71f12' : '#f0629d');
    ctx.globalAlpha = clamp(Math.max(cur.pink, cur.warm)) * 0.9;
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  const flicker = calmQuery.matches ? 0 : Math.floor(time * 14);
  focusLines(ctx, W, H, CX, headY + 60 * K, 330 * K, cur.lines, 'rgba(255,255,255,.92)', flicker);

  ctx.save();
  ctx.translate(CX + sx, CY + sy);
  ctx.scale(K, K);
  if (o.back) o.back(ctx, time);
  drawCharacter(ctx, pose, o, time);
  particles.draw(ctx);
  ctx.restore();

  if (cur.night > 0.01) {
    ctx.fillStyle = `rgba(26,18,92,${0.3 * clamp(cur.night)})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (bubble) {
    const size = clamp(26 * K, 14, 30), right = CX - 122 * K;
    drawBubble(ctx, bubble, {
      w: W, size, right, y: CY - (bubble.style === 'shout' ? 405 : 345) * K, maxWidth: Math.max(size * 6, Math.min(size * 11.5, right - 4)),
      tipX: CX - 112 * K + cur.bodyX * K, tipY: CY - 128 * K,
      ghostX: CX + 250 * K, ghostY: CY - 440 * K, ghostTipX: CX + 226 * K, ghostTipY: CY - 300 * K,
    }, FONT);
  }
}

// ---------------------------------------------------------------- input
function paintIcons() {
  for (const c of list.querySelectorAll('canvas')) {
    const px = 176;
    c.width = c.height = px;
    drawIcon(c.getContext('2d'), c.dataset.icon, px);
  }
}

for (const [name, def] of Object.entries(ACTIONS)) {
  const li = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.act = name;
  button.setAttribute('aria-pressed', 'false');
  const icon = document.createElement('canvas');
  icon.dataset.icon = name;
  icon.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.textContent = def.label;
  button.append(icon, label);
  button.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 100 100" aria-hidden="true"><path pathLength="100" d="M22 14C50-4 92 8 97 44c4 34-22 55-50 53C15 95-3 66 5 38 11 17 34 3 60 5c14 1 25 7 32 17"/></svg>');
  button.addEventListener('click', () => play(def, name));
  li.append(button);
  list.append(li);
}
paintIcons();

function toBody(e) {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left - CX) / K, (e.clientY - r.top - CY) / K];
}
addEventListener('pointermove', (e) => {
  const [x, y] = toBody(e);
  pointer.x = clamp(x / 420, -1, 1); pointer.y = clamp((y + 180) / 420, -1, 1); pointer.ago = 0;
}, { passive: true });

function touched(x, y) {
  if (Math.hypot(x / 150, (y + 330) / 100) < 1) return ['pat', 0];
  if (Math.hypot(x / 118, (y + 170) / 135) < 1) return ['poke', x];
  if (Math.abs(x) < 190 && y > -10) return ['tickle', 0];
  return null;
}
canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = touched(...toBody(e)) ? 'pointer' : ''; }, { passive: true });
canvas.addEventListener('click', (e) => {
  const hit = touched(...toBody(e));
  if (hit) play(TOUCH[hit[0]], null, hit[1]);
});

new ResizeObserver(layout).observe(canvas);
new ResizeObserver(layout).observe(board);
layout();
if (document.fonts) document.fonts.load(`20px ${FONT}`, 'Hey!').catch(() => {});
requestAnimationFrame((now) => { last = now; requestAnimationFrame(frame); });
setTimeout(() => { if (!playing) play(ACTIONS.hello, 'hello'); }, 700);
