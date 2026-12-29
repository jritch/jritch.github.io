// Hands. Every pose is drawn for the viewer-right arm: wrist at (0, 0), fingers pointing up (-y),
// thumb towards the body (-x). The rig mirrors them for the other arm.
import { C, tube, spline, shape, strokes, crescent } from './draw.js';

const SKIN = { line: C.skinLine, shade: C.skinShade, light: C.skin, lw: 3 };

function finger(ctx, pts, w) {
  tube(ctx, pts, w, SKIN);
}

function ray(x, y, len, deg, curl = 0) {
  const a = (deg * Math.PI) / 180;
  const mx = x + Math.sin(a) * len * 0.55, my = y - Math.cos(a) * len * 0.55;
  const b = a + (curl * Math.PI) / 180;
  return [[x, y], [mx, my], [mx + Math.sin(b) * len * 0.45, my - Math.cos(b) * len * 0.45]];
}

function palm(ctx, pts) {
  const p = spline(pts);
  shape(ctx, p, C.skin);
  crescent(ctx, p, -5, -3, C.skinShade);
}

const POSES = {
  open(ctx) {
    finger(ctx, ray(-12, -20, 44, -52, 22), 17);
    finger(ctx, ray(19, -46, 34, 20), 13.5);
    finger(ctx, ray(8, -50, 44, 8), 15);
    finger(ctx, ray(-5, -51, 47, -3), 15);
    finger(ctx, ray(-17, -48, 42, -14), 15);
    const p = spline([[-15, 4], [-25, -26], [-23, -52], [0, -58], [24, -52], [26, -26], [15, 4]]);
    ctx.save();
    // outline only the two sides and leave the finger and wrist joins open
    ctx.beginPath(); ctx.rect(-60, -44, 120, 42); ctx.clip();
    shape(ctx, p, C.skin, C.skinLine, 3);
    ctx.restore();
    finger(ctx, ray(-12, -20, 44, -52, 22), 17);
    palm(ctx, [[-15, 6], [-24, -24], [-23, -48], [0, -55], [23, -48], [25, -26], [15, 6]]);
    strokes(ctx, C.skinDeep, 2.4, [[-14, -42], [0, -36], [17, -40]], [[-20, -30], [-4, -24], [-3, -8]]);
  },

  relaxed(ctx) {
    finger(ctx, ray(13, -34, 32, 2, -24), 14);
    finger(ctx, ray(5, -37, 37, -2, -22), 15);
    finger(ctx, ray(-5, -37, 38, -6, -20), 15);
    finger(ctx, ray(-14, -34, 35, -8, -16), 15);
    const p = spline([[-15, 4], [-23, -20], [-20, -42], [0, -48], [19, -40], [23, -20], [15, 4]]);
    ctx.save();
    ctx.beginPath(); ctx.rect(-60, -32, 120, 30); ctx.clip();
    shape(ctx, p, C.skin, C.skinLine, 3);
    ctx.restore();
    palm(ctx, [[-15, 6], [-22, -20], [-20, -38], [0, -43], [18, -37], [22, -20], [15, 6]]);
    finger(ctx, ray(-14, -16, 36, -20, 14), 15);
  },

  fist(ctx) {
    const p = spline([[-17, 4], [-29, -20], [-27, -46], [0, -55], [27, -46], [29, -20], [17, 4]]);
    ctx.save();
    ctx.beginPath(); ctx.rect(-60, -90, 120, 88); ctx.clip();
    shape(ctx, p, C.skin, C.skinLine, 3);
    ctx.restore();
    palm(ctx, [[-17, 6], [-28, -20], [-26, -44], [0, -52], [26, -44], [28, -20], [17, 6]]);
    for (const [x, y] of [[21, -44], [8, -48], [-6, -48], [-19, -45]]) finger(ctx, [[x, y], [x, y + 22]], 14.5);
    finger(ctx, [[-25, -16], [-8, -19], [8, -20]], 16);
  },

  thumb(ctx) {
    finger(ctx, [[-2, -44], [-6, -64], [-3, -84]], 19);
    const p = spline([[-15, 6], [-22, -10], [-20, -52], [6, -60], [28, -48], [28, -10], [15, 6]]);
    ctx.save();
    ctx.beginPath(); ctx.rect(-60, -90, 120, 88); ctx.clip();
    shape(ctx, p, C.skin, C.skinLine, 3);
    ctx.restore();
    palm(ctx, [[-14, 6], [-18, -12], [-16, -50], [4, -57], [27, -46], [27, -10], [14, 6]]);
    for (let i = 3; i >= 0; i--) finger(ctx, [[8, -46 + i * 12.5], [-19 + i * 1.5, -47 + i * 12.5]], 14);
  },

  // Wrapped around something held on the body side of the hand
  grip(ctx) {
    const p = spline([[-12, 6], [-14, -20], [-6, -54], [14, -58], [30, -44], [29, -12], [15, 6]]);
    ctx.save();
    ctx.beginPath(); ctx.rect(-60, -90, 120, 88); ctx.clip();
    shape(ctx, p, C.skin, C.skinLine, 3);
    ctx.restore();
    palm(ctx, [[-12, 8], [-13, -20], [-6, -52], [14, -56], [29, -43], [28, -12], [15, 8]]);
    for (let i = 3; i >= 0; i--) finger(ctx, [[12, -47 + i * 12], [-10, -50 + i * 12.5], [-27 + i * 2.5, -47 + i * 12]], 14);
  },

  // Half of a two-handed heart: fingers arch over the top, thumb points down to the middle
  heart(ctx) {
    // two fingers are enough: the others hide behind them from this angle
    for (const k of [11, 0]) finger(ctx, [[14 + k * 0.5, -26], [11 + k * 0.6, -52 - k * 0.6], [-9 + k * 0.3, -67 - k], [-33, -47 - k]], 17);
    finger(ctx, [[0, -16], [-14, -4], [-32, 10]], 17);
    palm(ctx, [[-11, 6], [-9, -16], [3, -34], [18, -36], [25, -18], [14, 6]]);
  },
};

export function drawHand(ctx, pose) {
  (POSES[pose] || POSES.relaxed)(ctx);
}
