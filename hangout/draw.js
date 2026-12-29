// Shared drawing helpers: palette, smooth paths and cel-shading tricks.

export const TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const ramp = (t, a, b) => ease((t - a) / (b - a));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
// 0 -> 1 with a springy overshoot, for things popping into view
export const pop = (t) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
};

export const C = {
  line: '#3a1c22',
  skin: '#ffdfc9', skinShade: '#f3b59d', skinDeep: '#d9887a', skinLine: '#7a3a35',
  hair: '#9a5633', hairShade: '#6b3323', hairDeep: '#4a2119', hairLight: '#d6925c', hairLine: '#33140f',
  shirt: '#35343f', shirtShade: '#23222c', shirtLight: '#4d4d5e', shirtLine: '#121118',
  rim: '#9fb4ff',
  brow: '#3d211c',
  white: '#fffdf9',
};

// Smooth curve through points. A point's third value of 1 makes it a sharp corner.
export function spline(pts, closed = true, path = new Path2D(), k = 1 / 6) {
  const n = pts.length;
  const at = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  path.moveTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p1 = at(i), p2 = at(i + 1);
    const p0 = p1[2] ? p1 : at(i - 1);
    const p3 = p2[2] ? p2 : at(i + 2);
    path.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k,
      p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k,
      p2[0], p2[1]);
  }
  if (closed) path.closePath();
  return path;
}

export function shape(ctx, path, fill, line, lw = 4) {
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = lw * 2;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
  }
  if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
}

// Shade the sliver of `path` left uncovered when the same shape slides by (dx, dy).
export function crescent(ctx, path, dx, dy, color) {
  const cut = new Path2D();
  cut.rect(-2000, -2000, 4000, 4000);
  cut.addPath(path, new DOMMatrix().translate(dx, dy));
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = color;
  ctx.fill(cut, 'evenodd');
  ctx.restore();
}

export function strokes(ctx, color, lw, ...lines) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const pts of lines) ctx.stroke(spline(pts, false));
}

export function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Unit vector pointing at the light (up and to the left on screen), in the current local space.
export function lightDir(ctx) {
  const m = ctx.getTransform();
  const det = m.a * m.d - m.b * m.c || 1;
  const sx = -0.75, sy = -0.66;
  const x = (m.d * sx - m.c * sy) / det, y = (-m.b * sx + m.a * sy) / det;
  const len = Math.hypot(x, y) || 1;
  return [x / len, y / len];
}

// Outline of a limb through sampled points [x, y, r], with rounded ends.
export function limbPath(pts) {
  const left = [], right = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, [x, y, r] = pts[i];
    left.push([x + nx * r, y + ny * r]);
    right.unshift([x - nx * r, y - ny * r]);
  }
  const cap = (p, q, s) => {
    const len = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, r = p[2];
    const ux = (p[0] - q[0]) / len, uy = (p[1] - q[1]) / len, k = 0.72;
    return [[p[0] + (ux * k - uy * k * s) * r, p[1] + (uy * k + ux * k * s) * r], [p[0] + ux * r, p[1] + uy * r],
      [p[0] + (ux * k + uy * k * s) * r, p[1] + (uy * k - ux * k * s) * r]];
  };
  return spline([...left, ...cap(pts[n - 1], pts[n - 2], 1), ...right, ...cap(pts[0], pts[1], 1)]);
}

// A constant-width rounded tube (fingers). The line pass, the shade pass and an offset light
// pass give it an outline and a cel-shaded edge.
export function tube(ctx, pts, w, { line, shade, light, lw }) {
  const [lx, ly] = lightDir(ctx);
  const path = spline(pts, false);
  ctx.lineCap = ctx.lineJoin = 'round';
  const pass = (color, width) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(path); };
  pass(line, w + lw * 2);
  pass(shade, w);
  ctx.save();
  ctx.translate(lx * w * 0.12, ly * w * 0.12);
  pass(light, w * 0.76);
  ctx.restore();
}

// Point at t on the smooth curve through pts
export function sample(pts, t) {
  const n = pts.length - 1, f = clamp(t) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
  const at = (j) => pts[clamp(j, 0, n)];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return b.slice(0, 3).map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u
    + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u));
}

export function heartPath(s = 1) {
  const p = new Path2D();
  p.moveTo(0, 26 * s);
  p.bezierCurveTo(-44 * s, -4 * s, -28 * s, -34 * s, 0, -14 * s);
  p.bezierCurveTo(28 * s, -34 * s, 44 * s, -4 * s, 0, 26 * s);
  p.closePath();
  return p;
}

export function starPath(n, outer, inner, rot = -Math.PI / 2, jitter) {
  const p = new Path2D();
  for (let i = 0; i < n * 2; i++) {
    const r = (i % 2 ? inner : outer) * (jitter ? jitter(i) : 1);
    const a = rot + (i * Math.PI) / n;
    p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  p.closePath();
  return p;
}
