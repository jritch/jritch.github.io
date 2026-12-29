// The character: a layered 2.5D rig. Face features live on a curved head and are re-projected
// every frame, so turning the head slides near parts further than far ones.
import {
  C, TAU, lerp, clamp, spline, shape, crescent, strokes, ellipse, limbPath, sample, lightDir, heartPath, starPath,
} from './draw.js';
import { drawHand } from './hands.js';

// Neutral pose. Everything numeric here is sprung towards its target by main.js.
export const REST = {
  bodyX: 0, bodyY: 0, lean: 0, squash: 0, breath: 0, shrugL: 0, shrugR: 0,
  yaw: 0.2, pitch: 0, roll: 0.02, headX: 0, headY: 0,
  eyeL: 1, eyeR: 1, happy: 0, gx: 0, gy: 0, pupil: 1, shine: 0,
  browY: 0, browA: 0, browL: 0, browR: 0,
  open: 0, wide: 1, smile: 0.7, skew: 0.35, wavy: 0, round: 0,
  puffL: 0, puffR: 0, blush: 0.4, gloom: 0, hair: 0, sway: 0,
  lx: -214, ly: 352, lz: 1, lb: 0.75, la: 0, lu: 0,
  rx: 214, ry: 352, rz: 1, rb: 0.75, ra: 0, ru: 0,
  // mood of the whole stage: focus lines, pink glow, hot glow, night
  lines: 0, pink: 0, warm: 0, night: 0,
};

const HEAD = { x: 0, y: -186, pivot: 112 };

export function headTransform(p) {
  return new DOMMatrix()
    .translate(HEAD.x + p.headX, HEAD.y + HEAD.pivot + p.headY)
    .rotate((p.roll * 180) / Math.PI)
    .translate(0, -HEAD.pivot);
}

export function bodyTransform(p) {
  return new DOMMatrix()
    .translate(p.bodyX, 430 + p.bodyY)
    .rotate((p.lean * 180) / Math.PI)
    .scale(1 + p.squash * 0.5, 1 - p.squash)
    .translate(0, -430);
}

function projector(p) {
  const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch);
  return (x, y, z) => {
    const x1 = x * cy + z * sy, z1 = z * cy - x * sy;
    return [x1, y * cp + z1 * sp];
  };
}
const surf = (x, y) => 98 * Math.sqrt(Math.max(0.06, 1 - (x / 126) ** 2)) * (y > 40 ? 1 - (y - 40) / 420 : 1);

// Where a point on the face ends up in body space, for props that go to the mouth or ears
export function onFace(p, x, y, lift = 0) {
  const [px, py] = projector(p)(x, y, surf(x, y) + lift);
  const q = headTransform(p).transformPoint({ x: px, y: py });
  return [q.x, q.y];
}

// ---------------------------------------------------------------- torso

function torso(ctx, p, L, R) {
  const b = p.breath, sl = p.shrugL, sr = p.shrugR;
  const path = spline([
    [-56, -34 - sl * 0.5], [-108, -10 - sl], [-160, 22 - sl], [-186, 76 - sl * 0.6],
    [-182 - b * 2, 170], [-190 - b * 3, 290], [-196, 400], [-190, 700, 1],
    [190, 700, 1], [196, 400], [190 + b * 3, 290], [182 + b * 2, 170],
    [186, 76 - sr * 0.6], [160, 22 - sr], [108, -10 - sr], [56, -34 - sr * 0.5],
  ]);
  // both outlines go down before any fill, so the body and sleeves share one silhouette
  shape(ctx, L.sleeve.path, null, C.shirtLine);
  shape(ctx, R.sleeve.path, null, C.shirtLine);
  shape(ctx, path, C.shirt, C.shirtLine);
  crescent(ctx, path, -34, -10, C.shirtShade);
  crescent(ctx, path, -6, 0, C.rim + '99');

  // soft light on the chest, then folds
  ctx.save();
  ctx.clip(path);
  const light = spline([[-150, 40], [-96, 34], [-52, 78], [-24, 124], [-60, 146], [-116, 128], [-152, 88]]);
  ctx.fillStyle = C.shirtLight + '88';
  ctx.fill(light);
  strokes(ctx, C.shirtLine, 3.5,
    [[-134, 118], [-112, 146], [-76, 158]],
    [[136, 112], [112, 146], [70, 160]],
    [[-178, 250], [-140, 272], [-96, 276]],
    [[176, 214], [146, 246], [104, 256]],
    [[-164, 330], [-120, 342], [-84, 338]],
    [[158, 318], [120, 334], [90, 334]]);
  ctx.restore();
}

function neck(ctx, p) {
  // the top of the neck follows the head, the bottom stays in the collar
  const m = headTransform(p);
  const top = (x, y) => { const q = m.transformPoint({ x, y }); return [q.x, q.y]; };
  const t = Math.sin(p.yaw) * 14;
  const sl = p.shrugL * 0.5, sr = p.shrugR * 0.5;
  const skin = spline([
    [...top(-62 + t, 70), 1], [...top(-58 + t, 112)], [-62, -36 - sl], [-84, -20 - sl, 1],
    [-52, 26], [-8, 62], [4, 66], [16, 62], [56, 26],
    [84, -20 - sr, 1], [62, -36 - sr], [...top(58 + t, 112)], [...top(62 + t, 70), 1],
  ]);
  shape(ctx, skin, C.skin, C.skinLine);
  ctx.save();
  ctx.clip(skin);
  // hard shadow thrown by the chin
  const a = top(-90 + t * 1.6, 92), c = top(18 + t * 2, 160), d = top(96 + t, 96);
  ctx.fillStyle = C.skinShade;
  ctx.fill(spline([[a[0], a[1] - 60, 1], a, [c[0] - 46, c[1] - 8], [c[0] + 8, c[1] + 6], [c[0] + 50, c[1] - 12], d, [d[0], d[1] - 60, 1]]));
  ctx.restore();
  strokes(ctx, C.skinDeep, 3, [[-36, 10], [-18, 20], [-8, 24]], [[46, 8], [28, 20], [18, 24]]);

  // collar
  const collar = (off) => [[-86 - off * 0.3, -21 - sl], [-54 - off * 0.8, 28 + off * 0.4], [-8, 64 + off], [4, 68 + off], [16, 64 + off], [58 + off * 0.8, 28 + off * 0.4], [86 + off * 0.3, -21 - sr]];
  const band = spline(collar(0), false);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = C.shirtLine; ctx.lineWidth = 17; ctx.stroke(band);
  ctx.strokeStyle = C.shirtLight; ctx.lineWidth = 10; ctx.stroke(band);
}

// ---------------------------------------------------------------- arms

function solveArm(p, s) {
  const k = s < 0 ? 'l' : 'r';
  const T = [p[k + 'x'], p[k + 'y']], z = p[k + 'z'];
  const raise = clamp((120 - T[1]) / 260);
  const S = [s * (146 - raise * 8), 54 - (s < 0 ? p.shrugL : p.shrugR) - raise * 16];
  const near = clamp(1 - 0.3 * (z - 1), 0.5, 1.1);
  let L1 = 158 * near, L2 = 150 * near;
  const dx = T[0] - S[0], dy = T[1] - S[1], d = Math.max(20, Math.hypot(dx, dy));
  if (d > L1 + L2) { const f = d / (L1 + L2); L1 *= f; L2 *= f; }
  const a = clamp((L1 * L1 - L2 * L2 + d * d) / (2 * d), -L1, L1);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a)) * p[k + 'b'];
  const ux = dx / d, uy = dy / d;
  // the elbow bends out and down; easing through the flip point avoids a visible snap
  let ox = s * uy, oy = -s * ux;
  const side = clamp((ox * s * 0.8 + oy * 0.6) * 4, -1, 1);
  ox *= side; oy *= side;
  const E = [S[0] + ux * a + ox * h, S[1] + uy * a + oy * h];
  // the hand follows the forearm, plus an offset, or stays upright on screen as `u` goes to 1
  let hand = Math.atan2(T[1] - E[1], T[0] - E[0]) + Math.PI / 2;
  if (hand > Math.PI) hand -= TAU;
  return { s, S, E, T, z, hand: hand * (1 - p[k + 'u']) + s * p[k + 'a'] };
}

function limb(a, b, r0, r1, bulge = 0, n = 6) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(r0, r1, t) + Math.sin(t * Math.PI) * bulge]);
  }
  return limbPath(out);
}

function sleeve(arm) {
  const { S, E } = arm;
  const dx = E[0] - S[0], dy = E[1] - S[1], len = Math.hypot(dx, dy) || 1;
  const u = [dx / len, dy / len], n = [-u[1], u[0]];
  const L = clamp(len * 0.62, 50, 100);
  const pt = (a, b, c) => [S[0] + u[0] * a + n[0] * b, S[1] + u[1] * a + n[1] * b, c];
  const path = spline([
    pt(-32, -36), pt(-42, 0), pt(-32, 36), pt(8, 55), pt(L, 59, 1), pt(L + 9, 28), pt(L + 10, -28), pt(L, -59, 1), pt(8, -55),
  ]);
  return { path, pt, L };
}

function upperArm(ctx, arm) {
  const { S, E, s } = arm;
  const skin = arm.skin = limb([lerp(S[0], E[0], 0.4), lerp(S[1], E[1], 0.4)], E, 41, 39);
  shape(ctx, skin, C.skin, C.skinLine);
  const [lx, ly] = lightDir(ctx);
  crescent(ctx, skin, lx * 17, ly * 17, C.skinShade);

  const { path, pt, L } = arm.sleeve;
  // shadow the sleeve throws on the arm
  ctx.save();
  ctx.clip(skin);
  ctx.fillStyle = C.skinShade;
  ctx.fill(spline([pt(L - 20, 70, 1), pt(L + 20, 60), pt(L + 22, 0), pt(L + 20, -60), pt(L - 20, -70, 1)]));
  ctx.restore();

  ctx.fillStyle = C.shirt;
  ctx.fill(path);
  crescent(ctx, path, lx * 20, ly * 20, C.shirtShade);
  if (s > 0) crescent(ctx, path, -6, -1, C.rim + '99');
  // blend the top of the sleeve into the shoulder, then ink only the lower part
  const melt = [S[0] - s * 34, S[1] - 6];
  const g = ctx.createRadialGradient(...melt, 30, ...melt, 82);
  g.addColorStop(0, C.shirt); g.addColorStop(1, C.shirt + '00');
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = g;
  ctx.fillRect(melt[0] - 90, melt[1] - 90, 180, 180);
  ctx.restore();
  ctx.save();
  const away = new Path2D();
  away.rect(-900, -900, 1800, 1800);
  away.arc(...melt, 74, 0, TAU);
  ctx.clip(away, 'evenodd');
  ctx.strokeStyle = C.shirtLine; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.stroke(path);
  ctx.restore();
  strokes(ctx, C.shirtLine, 3,
    [pt(L - 9, 56), pt(L - 1, 27), pt(L, -27), pt(L - 9, -56)],
    [pt(30, 48), pt(50, 28), pt(62, 24)], [pt(34, -46), pt(56, -26), pt(70, -22)]);
}

function foreArm(ctx, arm, pose, hold) {
  const { S, E, T, z, s } = arm;
  const w = 25 * (0.4 + 0.6 * z) * (z > 1 ? 1.12 : 1);
  const path = limb(E, T, 38, w, 4);
  const [lx, ly] = lightDir(ctx);
  // an open elbow gets no line where the forearm runs into the upper arm
  const dx = S[0] - E[0], dy = S[1] - E[1], fx = T[0] - E[0], fy = T[1] - E[1];
  const folded = (fx * dx + fy * dy) / (Math.hypot(dx, dy) * Math.hypot(fx, fy) || 1) > 0.6;
  ctx.save();
  if (!folded) {
    const outside = new Path2D();
    outside.rect(-900, -1200, 1800, 2400);
    outside.addPath(arm.skin);
    ctx.clip(outside, 'evenodd');
  }
  shape(ctx, path, null, C.skinLine);
  ctx.restore();
  ctx.fillStyle = C.skin;
  ctx.fill(path);
  crescent(ctx, path, lx * 15, ly * 15, C.skinShade);
  const put = (fn) => {
    ctx.save();
    ctx.translate(T[0], T[1]);
    ctx.rotate(arm.hand);
    ctx.scale(s * 1.28 * z, 1.28 * z);
    fn();
    ctx.restore();
  };
  if (hold && hold.under) put(() => hold.under(ctx));
  put(() => drawHand(ctx, pose));
  if (hold && hold.over) put(() => hold.over(ctx));
}

// ---------------------------------------------------------------- head

function eye(ctx, p, pr, side, mode, time) {
  const cx = side * 50, cy = 14;
  const Q = (u, v, corner) => { const x = cx + side * u, y = cy + v; const q = pr(x, y, surf(x, y)); return [q[0], q[1], corner]; };
  const o = side < 0 ? p.eyeL : p.eyeR;
  const h = clamp(p.happy);
  const U = [-27, -15, 5, 23, 32];
  const topOpen = [6, -14, -22, -18, -6], lowOpen = [6, 18, 21, 14, -6];
  const shut = [lerp(11, 12, h), lerp(17, -3, h), lerp(20, -10, h), lerp(16, -5, h), lerp(7, 11, h)];
  const squint = h * 0.3;
  const low = lowOpen.map((v, i) => lerp(v, shut[i], clamp(squint + (1 - Math.min(1, o)) * 0.35)));
  const top = topOpen.map((v, i) => lerp(shut[i], v * (o > 1 ? 1 + (o - 1) * 0.9 : 1), Math.min(1, o)));

  if (o < 0.14) {
    // closed: one confident curve with two little lashes
    const mid = U.map((u, i) => Q(u, shut[i]));
    strokes(ctx, C.hairLine, 7, mid);
    const e = Q(U[4], shut[4]), f = Q(U[4] + 8, shut[4] + (h > 0.5 ? 4 : -5));
    strokes(ctx, C.hairLine, 5, [e, f]);
    return;
  }

  const upper = U.map((u, i) => Q(u, top[i], i === 0 || i === 4 ? 1 : 0));
  const lower = [3, 2, 1].map((i) => Q(U[i], low[i]));
  const white = spline([...upper, ...lower]);

  ctx.save();
  ctx.clip(white);
  ctx.fillStyle = C.white;
  ctx.fillRect(-200, -200, 400, 400);

  const gx = p.gx * 11 * side, gy = p.gy * 9;
  const c = Q(gx, 1 + gy), r = Q(gx + 1, 1 + gy), l = Q(gx - 1, 1 + gy);
  const fx = Math.abs(r[0] - l[0]) / 2;
  ctx.translate(c[0], c[1]);
  if (mode === 'heart') {
    const s = 0.86 + Math.sin(time * 9) * 0.07;
    ctx.scale(fx * s, s);
    shape(ctx, heartPath(0.95), '#ff4d7e', '#b01648', 2);
    ellipse(ctx, -10, -9, 4.5, 6, '#ffd3e0', 0.5);
  } else {
    ctx.scale(fx, 1);
    const rx = 17 * lerp(0.62, 1, p.pupil), ry = 20 * lerp(0.62, 1, p.pupil);
    ellipse(ctx, 0, 0, rx + 2, ry + 2, '#14234f');
    const g = ctx.createLinearGradient(0, -ry, 0, ry);
    g.addColorStop(0, '#1f3f96'); g.addColorStop(0.45, '#3a7fe0'); g.addColorStop(1, '#9be8ff');
    ellipse(ctx, 0, 0, rx, ry, g);
    ellipse(ctx, 0, ry * 0.55, rx * 0.62, ry * 0.3, '#c8f6ff99');
    ellipse(ctx, 0, -1, rx * 0.44, ry * 0.48, '#0c1538');
    ellipse(ctx, -6.5, -9, 6, 7.2, '#fff');
    ellipse(ctx, 7, 8.5, 2.8, 3.2, '#fff');
    if (p.shine > 0.05) {
      ctx.save();
      ctx.translate(5, -2);
      ctx.scale(p.shine, p.shine);
      ctx.fillStyle = '#fff';
      ctx.fill(starPath(4, 10 + Math.sin(time * 10) * 2, 3));
      ctx.restore();
    }
  }
  ctx.restore();

  // lid shadow on the eyeball
  ctx.save();
  ctx.clip(white);
  ctx.strokeStyle = 'rgba(52,44,110,.28)';
  ctx.lineWidth = 17;
  ctx.stroke(spline(upper, false));
  ctx.restore();

  // upper lash line, thicker towards the outside
  const T = [2.5, 6.5, 8.5, 8, 3];
  const lash = spline([
    ...U.map((u, i) => Q(u, top[i] + 1, i === 0 ? 1 : 0)),
    Q(39, lerp(shut[4], -9, Math.min(1, o)), 1),
    ...[3, 2, 1].map((i) => Q(U[i], top[i] - T[i])),
  ]);
  ctx.fillStyle = C.hairLine;
  ctx.fill(lash);
  strokes(ctx, C.skinLine, 2.6, [Q(30, low[3] - 12), Q(23, low[3] + 0.5), Q(7, low[2] + 1), Q(-6, low[1] + 3)]);
  if (o > 0.5) strokes(ctx, C.skinDeep, 2.6, [Q(-14, top[1] - 13), Q(5, top[2] - 15.5), Q(24, top[3] - 14)]);
}

function flameEye(ctx, pr, side, time) {
  const q = pr(side * 50, 26, surf(50, 26));
  ctx.save();
  ctx.translate(q[0], q[1]);
  flame(ctx, 1.08, time * 1.2 + side);
  ctx.restore();
}

export function flame(ctx, s, time) {
  const w = (k, a) => Math.sin(time * 11 + k) * a;
  const layer = (k, color) => {
    ctx.fillStyle = color;
    ctx.fill(spline([
      [0, 12 * k], [-24 * k, 4 * k], [-27 * k, -18 * k], [-17 * k + w(1, 2), -36 * k], [-13 * k + w(2, 3), -50 * k, 1],
      [-4 * k, -40 * k], [2 + w(3, 4), -78 * k, 1], [15 * k, -46 * k], [19 * k + w(4, 3), -56 * k, 1], [28 * k, -20 * k], [23 * k, 4 * k],
    ]));
  };
  ctx.save();
  ctx.scale(s, s);
  layer(1.14, '#d8380f'); layer(1, '#ff7a1a'); layer(0.72, '#ffc02e'); layer(0.42, '#fff6c9');
  ctx.restore();
}

function brow(ctx, p, pr, side) {
  const lift = -p.browY * 13 - (side < 0 ? p.browL : p.browR) * 13;
  const Q = (u, v, corner) => {
    const x = side * (50 + u), y = -32 + v + lift + p.browA * (u < 0 ? 11 : -5) * (Math.abs(u) / 28);
    const q = pr(x, y, surf(x, y) + 3); return [q[0], q[1], corner];
  };
  const path = spline([
    Q(-29, 7, 1), Q(-27, -6), Q(4, -15), Q(25, -10), Q(41, 5, 1), Q(24, 2), Q(4, -1), Q(-14, 5),
  ]);
  ctx.fillStyle = C.brow;
  ctx.fill(path);
}

function mouth(ctx, p, pr, time) {
  const cy = 80;
  const w = lerp(27 * p.wide, 15, clamp(p.round));
  const s = p.smile, o = clamp(p.open, 0, 1.4);
  const Q = (u, v, c) => { const y = cy + v; const q = pr(u, y, surf(u, y) + 4); return [q[0], q[1], c]; };
  if (p.wavy > 0.3) {
    const pts = [];
    for (let i = 0; i <= 6; i++) pts.push(Q(-27 + i * 9, (i % 2 ? -5 : 4) + Math.sin(time * 30 + i) * 1.5));
    strokes(ctx, C.line, 5, pts);
    return;
  }
  const L = -s * 8 + p.skew * 2, R = -s * 8 - p.skew * 7;
  if (o < 0.07) {
    strokes(ctx, C.line, 4.6, [Q(-w, L), Q(-w * 0.45, s * 3.5), Q(w * 0.2, s * 5), Q(w * 0.72, s * 0.5 - p.skew * 1.5), Q(w * 1.06, R)]);
    if (s > 0.2) strokes(ctx, C.skinDeep, 3.4, [Q(w * 1.02, R - 5), Q(w * 1.14, R), Q(w * 1.08, R + 5)]);
    strokes(ctx, C.skinShade, 4, [Q(-9, s * 5 + 13), Q(1, s * 5 + 15), Q(10, s * 5 + 13)]);
    return;
  }
  const r = clamp(p.round);
  const topY = lerp(s * 2 - 2, -13 * o, r), botY = o * lerp(38, 26, r) + s * 3;
  const path = spline([
    Q(-w, lerp(L, 4 * o, r), r > 0.5 ? 0 : 1), Q(-w * 0.5, topY), Q(w * 0.5, topY), Q(w, lerp(R, 4 * o, r), r > 0.5 ? 0 : 1),
    Q(w * 0.7, botY * 0.72), Q(0, botY), Q(-w * 0.7, botY * 0.72),
  ]);
  shape(ctx, path, '#7b1f33', C.line, 3);
  ctx.save();
  ctx.clip(path);
  const t = Q(0, botY + 3);
  ellipse(ctx, t[0], t[1], w * 0.62, 15 * Math.min(1, o + 0.25), '#ff7f8a');
  if (r < 0.6) {
    ctx.fillStyle = '#fff';
    ctx.fill(spline([Q(-w * 0.95, L - 8, 1), Q(w * 0.95, R - 8, 1), Q(w * 0.7, topY + 6), Q(0, topY + 9), Q(-w * 0.7, topY + 6)]));
  }
  ctx.restore();
}

function ear(ctx, pr, side, yaw) {
  const q = pr(side * 113, 20, -8);
  ctx.save();
  ctx.translate(q[0], q[1]);
  ctx.scale(side * (1 - side * yaw * 0.7), 1);
  const path = spline([[-8, -26], [10, -33], [22, -20], [20, 2], [11, 22], [0, 30], [-10, 22]]);
  shape(ctx, path, C.skin, C.skinLine);
  crescent(ctx, path, side * -5, -3, C.skinShade);
  strokes(ctx, C.skinDeep, 3, [[2, -20], [12, -19], [13, -4], [6, 8]], [[1, -6], [7, -2], [4, 6]]);
  ctx.restore();
}

function quiff(ctx, p, pr) {
  const lift = p.hair, sw = p.sway;
  // the taller a point sits, the more it swings
  const H = (x, y, z, corner) => {
    const k = clamp((-60 - y) / 170);
    const q = pr(x + sw * k * 26, y - lift * k * 46, z);
    return [q[0], q[1], corner];
  };
  const mass = spline([
    H(-102, -48, 44, 1), H(-124, -58, 30), H(-150, -74, 22, 1),
    H(-139, -94, 20), H(-150, -114, 18), H(-176, -130, 16, 1),
    H(-157, -146, 14), H(-156, -168, 12), H(-172, -196, 8, 1),
    H(-134, -204, 8), H(-112, -222, 6), H(-104, -250, 0, 1),
    H(-66, -244, 0), H(-14, -256, 0), H(46, -246, 0), H(88, -226, 0), H(130, -222, 0, 1),
    H(127, -196, 2), H(146, -158, 6), H(150, -112, 10), H(134, -72, 6), H(108, -34, 12, 1),
    H(104, -66, 56), H(90, -90, 76, 1), H(66, -74, 90), H(38, -62, 98, 1), H(30, -80, 99),
    H(2, -66, 101), H(-34, -44, 98, 1), H(-38, -66, 97), H(-66, -58, 82),
  ]);
  // each strand runs from the hairline on the right, up and over to a tip on the left
  const S = [
    [[14, -70, 100], [-44, -84, 92], [-104, -100, 56], [-174, -130, 16]],
    [[52, -74, 95], [-14, -112, 96], [-88, -148, 58], [-170, -195, 8]],
    [[84, -88, 80], [36, -146, 86], [-32, -198, 44], [-102, -248, 0]],
    [[106, -72, 54], [94, -148, 58], [56, -206, 30], [2, -252, 0]],
    [[118, -62, 38], [130, -130, 28], [122, -184, 14], [92, -224, 0]],
  ];
  const on = (i, t, dx = 0, dy = 0) => { const q = sample(S[i], t); return H(q[0] + dx, q[1] + dy, q[2]); };
  const corner = (q) => [q[0], q[1], 1];

  shape(ctx, mass, C.hair, C.hairLine, 4.5);
  ctx.save();
  ctx.clip(mass);

  // underside of the front roll
  ctx.fillStyle = C.hairShade;
  ctx.fill(spline([
    H(-190, -118, 16, 1), on(0, 0.75, 0, 6), on(0, 0.4, 0, 2), on(0, 0, 40, -14), H(96, -108, 70), H(170, -120, 10, 1), H(170, 20, 20, 1), H(-190, 20, 20, 1),
  ]));
  // a tapered shade plane tucked under every strand
  const width = [0, 26, 34, 34, 26];
  for (let i = 1; i < 5; i++) {
    const edge = [0, 0.25, 0.5, 0.75, 1].map((t) => on(i, t));
    const under = [0.8, 0.55, 0.3].map((t) => on(i, t, i > 2 ? -width[i] * 0.9 : -8, i > 2 ? 6 : width[i] * (1.25 - t * 0.5)));
    ctx.fill(spline([corner(edge[0]), ...edge.slice(1, 4), corner(edge[4]), ...under]));
  }
  ctx.fillStyle = C.hairDeep;
  ctx.fill(spline([H(-190, -66, 20, 1), H(-104, -72, 58), H(-50, -72, 92), H(10, -84, 100), H(60, -88, 94), H(104, -92, 56), H(134, -120, 24), H(170, -190, 0, 1), H(170, 20, 20, 1), H(-190, 20, 20, 1)]));

  // glossy band crossing the strands
  ctx.fillStyle = C.hairLight;
  for (const [i, a, b] of [[0, 0.42, 0.72], [1, 0.38, 0.68], [2, 0.4, 0.66], [3, 0.46, 0.68]]) {
    const mid = (a + b) / 2;
    ctx.fill(spline([
      corner(on(i, a, 3, -8)), on(i, mid, -2, -7), corner(on(i, b, 0, -9)),
      ...[[b - 0.05, 0.62], [mid - 0.02, 0.7], [a + 0.05, 0.6]].map(([t, k]) => {
        const lo = on(i, t), hi = on(i + 1, t);
        return [lerp(lo[0], hi[0], k * 0.62), lerp(lo[1], hi[1], k * 0.62)];
      }),
    ]));
  }

  for (const s of S) strokes(ctx, C.hairLine, 3.6, s.map((q) => H(...q)));
  strokes(ctx, C.hairDeep, 2.4,
    [on(0, 0.55, 0, 16), on(0, 0.8, 0, 14), on(0, 0.95, 10, 14)],
    [on(1, 0.3, 0, -22), on(1, 0.6, 0, -26), on(1, 0.9, 6, -14)],
    [on(2, 0.35, 26, -10), on(2, 0.65, 30, -12), on(2, 0.92, 34, 0)],
    [on(4, 0.2, -14, 0), on(4, 0.55, -20, -6), on(4, 0.85, -30, -4)]);
  // cool rim light on the outer right edge only
  ctx.beginPath();
  ctx.rect(60, -330, 200, 270);
  ctx.clip();
  crescent(ctx, mass, -7, 2, C.rim + 'aa');
  ctx.restore();
}

function head(ctx, p, opt, time) {
  const pr = projector(p);
  const F = (x, y, z, c) => { const q = pr(x, y, z); return [q[0], q[1], c]; };

  // back of the skull and the short sides
  const skull = spline([F(-111, 26, -6), F(-121, -30, -4), F(-116, -96, 0), F(-60, -150, 0), F(0, -160, 0), F(60, -150, 0), F(116, -96, 0), F(121, -30, -4), F(111, 26, -6)]);
  shape(ctx, skull, C.hairDeep, C.hairLine);
  ear(ctx, pr, -1, p.yaw);
  ear(ctx, pr, 1, p.yaw);

  const puffL = p.puffL * 13, puffR = p.puffR * 13;
  const jaw = clamp(p.open) * 9;
  const face = spline([
    F(-110, -40, 0), F(-111, 10, 4), F(-108 - puffL, 52, 14), F(-91 - puffL * 0.6, 94 + jaw * 0.4, 30), F(-50, 129 + jaw, 52), F(-16, 142 + jaw, 60), F(16, 142 + jaw, 60),
    F(50, 129 + jaw, 52), F(91 + puffR * 0.6, 94 + jaw * 0.4, 30), F(108 + puffR, 52, 14), F(111, 10, 4), F(110, -40, 0), F(92, -96, 10), F(0, -118, 40), F(-92, -96, 10),
  ]);
  shape(ctx, face, C.skin, C.skinLine);
  crescent(ctx, face, -15, -9, C.skinShade);
  crescent(ctx, face, -5, 0, C.rim + '88');

  ctx.save();
  ctx.clip(face);
  // shadow of the quiff on the forehead
  ctx.fillStyle = C.skinShade;
  ctx.fill(spline([F(-130, -120, 40, 1), F(-112, -36, 34), F(-78, -58, 74), F(-46, -50, 92), F(-34, -40, 95, 1), F(-10, -64, 100), F(34, -56, 98, 1), F(64, -60, 90), F(82, -76, 82, 1), F(98, -52, 58), F(130, -30, 20), F(130, -130, 20, 1)]));
  // short sides and sideburns
  for (const s of [-1, 1]) {
    const side = spline([F(s * 130, -120, 0, 1), F(s * 88, -92, 60, 1), F(s * 94, -58, 50), F(s * 92, -26, 46), F(s * 98, 2, 34), F(s * 103, 22, 24, 1), F(s * 130, 26, 0, 1)]);
    shape(ctx, side, C.hairShade, C.hairLine, 2.5);
    crescent(ctx, side, s * -8, -6, C.hairDeep);
  }
  // blush
  if (p.blush > 0.02) {
    for (const s of [-1, 1]) {
      const c = F(s * 74, 54, surf(74, 54));
      ctx.globalAlpha = clamp(p.blush) * 0.75;
      ellipse(ctx, c[0], c[1], 22 * (1 - s * -Math.sin(p.yaw) * 0.8), 12, '#ff9a92');
      ctx.globalAlpha = clamp(p.blush);
      if (p.blush > 0.6) strokes(ctx, '#ee6f73', 3, ...[-10, 0, 10].map((d) => [[c[0] + d + 3, c[1] - 6], [c[0] + d - 3, c[1] + 6]]));
    }
    ctx.globalAlpha = 1;
  }
  // blue dread creeping down the forehead
  if (p.gloom > 0.02) {
    const g = ctx.createLinearGradient(0, -110, 0, 30);
    g.addColorStop(0, `rgba(70,84,170,${0.75 * p.gloom})`); g.addColorStop(1, 'rgba(90,110,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-160, -140, 320, 200);
    ctx.globalAlpha = clamp(p.gloom);
    strokes(ctx, '#4a5494', 2.6, ...[-30, -14, 2, 18, 34].map((x, i) => [F(x, -84, 98), F(x, -40 + (i % 2) * 16, 98)]));
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // nose: a soft shade plane and a short line
  ctx.fillStyle = C.skinShade;
  ctx.fill(spline([F(2, 26, 110, 1), F(13, 46, 116), F(12, 57, 112), F(0, 60, 114), F(-8, 56, 114, 1), F(3, 48, 124)]));
  strokes(ctx, C.skinLine, 3.4, [F(-10, 54, 112), F(-3, 59, 120), F(6, 59, 120), F(13, 53, 112)]);

  mouth(ctx, p, pr, time);
  if (opt.eyes === 'flame') { flameEye(ctx, pr, -1, time); flameEye(ctx, pr, 1, time); } else {
    eye(ctx, p, pr, -1, opt.eyes, time);
    eye(ctx, p, pr, 1, opt.eyes, time);
  }
  quiff(ctx, p, pr);
  brow(ctx, p, pr, -1);
  brow(ctx, p, pr, 1);
  if (opt.wear) opt.wear(ctx, pr, time);
}

// ---------------------------------------------------------------- assembly

// opt: { lh, rh, eyes, wear, holdL, holdR, prop(ctx), propOver(ctx), behindL, behindR }
export function drawCharacter(ctx, p, opt, time) {
  ctx.save();
  const m = bodyTransform(p);
  ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  const L = solveArm(p, -1), R = solveArm(p, 1);
  L.sleeve = sleeve(L);
  R.sleeve = sleeve(R);

  if (opt.behindL) foreArm(ctx, L, opt.lh, opt.holdL);
  if (opt.behindR) foreArm(ctx, R, opt.rh, opt.holdR);
  torso(ctx, p, L, R);
  neck(ctx, p);
  upperArm(ctx, L);
  upperArm(ctx, R);

  ctx.save();
  const h = headTransform(p);
  ctx.transform(h.a, h.b, h.c, h.d, h.e, h.f);
  head(ctx, p, opt, time);
  ctx.restore();

  if (opt.prop) opt.prop(ctx, time);
  if (!opt.behindL) foreArm(ctx, L, opt.lh, opt.holdL);
  if (!opt.behindR) foreArm(ctx, R, opt.rh, opt.holdR);
  if (opt.propOver) opt.propOver(ctx, time);
  ctx.restore();
}
