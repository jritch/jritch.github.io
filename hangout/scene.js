// The rooftop behind the character. Each depth layer is painted once per resize and then
// just slid around, so the parallax costs almost nothing per frame.
import { TAU, lerp, clamp, ellipse } from './draw.js';

function rng(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

function layer(w, h, dpr, paint) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  paint(g, w, h);
  return { c, w, h };
}

// A summer cumulus: lit puffs laid over the same puffs in shadow colour
function cloud(g, x, y, w, h, r, tones, simple) {
  const puffs = [];
  const n = Math.round(7 + (w / h) * 3);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), arch = Math.sin(Math.PI * t) ** 0.8;
    puffs.push([x + (t - 0.5) * w * 0.86, y - arch * h * (0.45 + r() * 0.2), h * (0.15 + arch * (0.13 + r() * 0.1))]);
    if (arch > 0.6) puffs.push([x + (t - 0.5) * w * 0.7, y - arch * h * (0.78 + r() * 0.2), h * (0.12 + r() * 0.1)]);
    puffs.push([x + (t - 0.5) * w * 0.8, y - arch * h * (0.22 + r() * 0.1), h * (0.12 + arch * 0.15)]);
    puffs.push([x + (t - 0.5) * w * 0.94, y - h * 0.08, h * (0.1 + arch * 0.1)]);
  }
  const c = document.createElement('canvas');
  c.width = g.canvas.width; c.height = g.canvas.height;
  const k = c.getContext('2d');
  k.setTransform(g.getTransform());
  const disc = (x0, y0, q, color) => { k.fillStyle = color; k.beginPath(); k.arc(x0, y0, q, 0, TAU); k.fill(); };
  // back to front, so each puff keeps a lit crown and a shaded underside
  puffs.sort((a, b) => a[1] - a[2] * 0.5 - (b[1] - b[2] * 0.5));
  if (simple) {
    for (const [i, off, k1] of [[0, 0, 1], [1, 0.14, 0.92], [2, 0.36, 0.7]]) {
      k.globalCompositeOperation = i ? 'source-atop' : 'source-over';
      for (const [a, b, q] of puffs) disc(a - q * off * 0.6, b - q * off, q * k1, tones[i]);
    }
  } else {
    for (const [a, b, q] of puffs) {
      disc(a, b, q, tones[0]);
      disc(a - q * 0.05, b - q * 0.07, q * 0.915, tones[1]);
      disc(a - q * 0.13, b - q * 0.17, q * 0.785, tones[2]);
    }
  }
  // the whole mass falls into shade towards the lower right
  k.globalCompositeOperation = 'source-atop';
  const shade = k.createLinearGradient(x - w * 0.1, y - h * 0.9, x + w * 0.34, y);
  shade.addColorStop(0.35, tones[0] + '00'); shade.addColorStop(1, tones[0] + 'd0');
  k.fillStyle = shade;
  k.fillRect(x - w, y - h * 2, w * 2, h * 2.4);
  // flat, hazy base
  k.globalCompositeOperation = 'destination-out';
  const f = k.createLinearGradient(0, y - h * 0.16, 0, y + h * 0.04);
  f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000');
  k.fillStyle = f;
  k.fillRect(x - w, y - h * 0.16, w * 2, h);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore();
}

export function buildScene(w, h, dpr) {
  const unit = Math.max(h, w * 0.5);
  const wide = Math.max(w * 1.6, unit * 2);
  const horizon = h * 0.8;
  const r = rng(7);

  const sky = layer(w, h, 1, (g) => {
    const a = g.createLinearGradient(0, 0, 0, horizon);
    a.addColorStop(0, '#1976e0'); a.addColorStop(0.45, '#4fb0ff'); a.addColorStop(0.8, '#a9e2ff'); a.addColorStop(1, '#e9fbff');
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    const s = g.createRadialGradient(w * 0.08, -h * 0.05, 0, w * 0.08, -h * 0.05, unit * 0.9);
    s.addColorStop(0, 'rgba(255,255,240,.85)'); s.addColorStop(0.25, 'rgba(255,252,220,.3)'); s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s; g.fillRect(0, 0, w, h);
  });

  const far = layer(wide, h, Math.min(dpr, 1.5), (g) => {
    const t = ['#a5d2fb', '#d2ebff', '#f3fbff'];
    for (const [x, y, s] of [[0.12, 0.3, 0.16], [0.4, 0.2, 0.1], [0.62, 0.36, 0.14], [0.88, 0.17, 0.12]]) {
      cloud(g, wide * x, h * y, unit * s * 2.6, unit * s, r, t, true);
    }
  });
  const near = layer(wide, h, Math.min(dpr, 1.5), (g) => {
    const t = ['#8fb8ef', '#c9e0fa', '#ffffff'];
    cloud(g, wide * 0.23, horizon + 6, unit * 0.86, unit * 0.52, r, t);
    cloud(g, wide * 0.72, horizon + 6, unit * 0.95, unit * 0.42, r, t);
    cloud(g, wide * 0.49, horizon + 6, unit * 0.5, unit * 0.2, r, t);
  });

  const lights = [];
  const city = layer(wide, h, dpr, (g) => {
    for (const [tone, pane, base, hi] of [['#9cc6ee', '#b9dbf7', 0.02, 0.17], ['#6fa3d8', '#a5d0f5', -0.04, 0.12]]) {
      for (let x = -20; x < wide;) {
        const bw = unit * (0.05 + r() * 0.07), bh = unit * (0.05 + r() * hi), y = horizon - bh - unit * base;
        g.fillStyle = tone; g.fillRect(x, y, bw + 1, h);
        const roof = r();
        if (roof > 0.72) { g.fillRect(x + bw * 0.45, y - unit * 0.05, 2, unit * 0.05); } else if (roof > 0.5) { g.fillRect(x + bw * 0.2, y - unit * 0.02, bw * 0.4, unit * 0.022); }
        g.fillStyle = pane;
        const s = unit * 0.013;
        for (let a = x + s; a < x + bw - s; a += s * 1.9) {
          for (let b = y + s; b < y + unit * 0.24; b += s * 2.1) {
            if (r() > 0.35) { g.fillRect(a, b, s, s * 1.1); if (r() > 0.6) lights.push([a, b, s]); }
          }
        }
        x += bw * (0.92 + r() * 0.2);
      }
    }
  });
  const glow = layer(wide, h, 1, (g) => {
    for (const [x, y, s] of lights) { g.fillStyle = r() > 0.3 ? '#ffd97a' : '#ffefc4'; g.fillRect(x, y, s, s * 1.1); }
  });

  // chain-link fence with rails
  const fence = layer(wide, h, dpr, (g) => {
    const top = h * 0.6, m = unit * 0.034;
    g.save();
    g.beginPath(); g.rect(0, top, wide, h - top); g.clip();
    g.strokeStyle = 'rgba(247,252,255,.62)'; g.lineWidth = Math.max(1, unit * 0.0024);
    g.beginPath();
    for (let x = -h; x < wide + h; x += m) { g.moveTo(x, top); g.lineTo(x + h, top + h); g.moveTo(x, top); g.lineTo(x - h, top + h); }
    g.stroke();
    g.restore();
    const bar = (x, y, bw, bh, vertical) => {
      g.fillStyle = '#3d6fa8'; g.fillRect(x - 1.5, y - 1.5, bw + 3, bh + 3);
      g.fillStyle = '#e9f5ff'; g.fillRect(x, y, bw, bh);
      g.fillStyle = '#a9c9e8';
      if (vertical) g.fillRect(x + bw * 0.6, y, bw * 0.4, bh); else g.fillRect(x, y + bh * 0.6, bw, bh * 0.4);
    };
    const t = Math.max(6, unit * 0.016);
    for (let x = wide * 0.03; x < wide; x += unit * 0.42) bar(x, top - t, t, h, true);
    bar(-5, top - t * 0.5, wide + 10, t * 1.1);
  });

  const stars = Array.from({ length: 70 }, () => [r() * w, r() * h * 0.62, 0.6 + r() * 1.5, r() * TAU]);

  function slide(ctx, L, x) {
    // wrap horizontally so drifting layers never run out
    let o = (((x % L.w) + L.w) % L.w) - L.w;
    for (; o < w; o += L.w) ctx.drawImage(L.c, o, 0, L.w, L.h);
  }

  return {
    draw(ctx, time, px, py, night) {
      ctx.drawImage(sky.c, 0, 0, w, h);
      slide(ctx, far, time * unit * 0.004 + px * 5);
      slide(ctx, near, time * unit * 0.0022 + px * 9 - wide * 0.05);
      if (night > 0.01) {
        ctx.globalAlpha = clamp(night) * 0.93;
        const a = ctx.createLinearGradient(0, 0, 0, horizon);
        a.addColorStop(0, '#0b1140'); a.addColorStop(0.6, '#2a2f80'); a.addColorStop(1, '#8a5ab0');
        ctx.fillStyle = a; ctx.fillRect(0, 0, w, h);
        for (const [x, y, s, k] of stars) {
          ctx.globalAlpha = clamp(night) * (0.5 + 0.5 * Math.sin(time * 2 + k));
          ellipse(ctx, x, y, s, s, '#fff');
        }
        ctx.globalAlpha = 1;
      }
      const cx = -wide * 0.06 + px * 14;
      ctx.save();
      ctx.translate(cx, py * 4);
      ctx.drawImage(city.c, 0, 0, wide, h);
      if (night > 0.01) {
        ctx.globalAlpha = clamp(night) * 0.7; ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#1b1c58'; ctx.fillRect(-cx, horizon - unit * 0.02, w, h);
        ctx.globalAlpha = clamp(night); ctx.drawImage(glow.c, 0, 0, wide, h);
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(-wide * 0.05 + px * 24, py * 7);
      ctx.drawImage(fence.c, 0, 0, wide, h);
      ctx.restore();
    },
  };
}

// Manga focus lines closing in on (cx, cy), reshuffled a few times a second
export function focusLines(ctx, w, h, cx, cy, inner, amount, color, seed) {
  if (amount < 0.02) return;
  const r = rng(1 + seed * 131);
  const R = Math.hypot(w, h);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = clamp(amount);
  ctx.fillStyle = color;
  ctx.beginPath();
  const n = 74;
  for (let i = 0; i < n; i++) {
    const a = ((i + r() * 0.8) / n) * TAU, d = inner * lerp(1.7, 1, amount) * (1 + r() * 0.5), t = 0.006 + r() * 0.017;
    ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
    ctx.lineTo(Math.cos(a - t) * R, Math.sin(a - t) * R);
    ctx.lineTo(Math.cos(a + t) * R, Math.sin(a + t) * R);
  }
  ctx.fill();
  ctx.restore();
}
