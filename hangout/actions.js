// What the character does. Every action is a function of its own clock `t` that moves the target
// pose `p` and the drawing options `o`; the springs in main.js turn those into motion.
import { lerp, clamp, ramp, pop, rand, pick, ellipse } from './draw.js';
import { onFace } from './rig.js';
import { burger, mug, popper, ghost, headphones } from './props.js';

const sin = Math.sin, abs = Math.abs;
const both = (p, o, x, y, extra = {}) => {
  p.lx = -x; p.rx = x; p.ly = p.ry = y;
  for (const [k, v] of Object.entries(extra)) { if (k === 'pose') { o.lh = o.rh = v; } else { p['l' + k] = p['r' + k] = v; } }
};
const placed = (ctx, x, y, s, r, fn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); fn(); ctx.restore(); };

export const ACTIONS = {
  hello: {
    label: 'Hello', dur: 3.1,
    frame(t, p, o, fx) {
      fx.once('say', 0.15, () => fx.say(pick(['Hey! Good to see you!', 'Oh, hi there!', 'Heyyy, what\u2019s up?']), 2.4));
      p.browY = 0.7; p.roll = 0.1; p.smile = 1; p.yaw = 0.05; p.gx = 0; p.gy = 0;
      if (t < 0.14) { p.squash = 0.03; return; }
      const w = sin(t * 11.5);
      p.rx = 258 + w * 30; p.ry = -148 - abs(w) * 8; p.ra = w * 0.3; o.rh = 'open';
      p.bodyY = -abs(sin(t * 5.7)) * 7; p.lean = -0.025 + w * 0.008;
      p.open = t < 0.5 ? 0.75 : 0.3;
      if (t > 1.5) { p.happy = 1; p.eyeL = p.eyeR = 0; p.open = 0.55; }
    },
  },

  burger: {
    label: 'Burger', dur: 11.8,
    frame(t, p, o, fx) {
      fx.once('say', 0.35, () => fx.say(pick(['For me?! Thank you!', 'Ooh. Burger time!']), 1.5));
      p.yaw = 0.04; p.lu = p.ru = 0.55; p.blush = 0.55;
      o.lh = o.rh = 'grip'; o.noTalk = t > 1.6;
      const T0 = 1.5, LEN = 2.05;
      const i = Math.floor((t - T0) / LEN), u = t - T0 - i * LEN;
      let bites = clamp(i, 0, 4), size = pop(t / 0.4), x = 0, y = 150;

      if (t < T0) {
        p.shine = 1; p.eyeL = p.eyeR = 1.15; p.browY = 0.8; p.gy = 0.9; p.gx = 0; p.pitch = 0.1;
        p.open = t < 0.9 ? 0.5 : 0.25; p.smile = 1;
        y = 150 - ramp(t, 0.7, 1.3) * 22;
      } else if (i < 4) {
        const up = ramp(u, 0, 0.32) * (1 - ramp(u, 0.6, 0.95));
        x = [24, -24, 0, 0][i] * up;
        y = lerp(128, i === 3 ? -14 : 14, up);
        const chomp = u > 0.5;
        if (!chomp) {
          p.open = 1.25; p.wide = 1.1; p.pitch = 0.08; p.happy = 0; p.eyeL = p.eyeR = 0.75; p.gy = 0.8; p.browY = 0.4;
          p.headY = 4 * up;
        } else {
          bites = Math.min(4, i + 1);
          fx.once('bite' + i, T0 + i * LEN + 0.5, () => {
            const [mx, my] = onFace(fx.cur, 0, 100);
            for (let k = 0; k < 10; k++) fx.emit('crumb', mx + rand(-34, 34), my + rand(-4, 14), { vx: rand(-130, 130), vy: rand(-190, -20) });
            fx.kick(5);
          });
          // happy, cheeks-full chewing
          const c = sin(u * 15);
          p.happy = 1; p.eyeL = p.eyeR = 0;
          p.puffL = 0.75 + c * 0.35; p.puffR = 0.75 - c * 0.35;
          p.open = 0; p.wide = 0.62 + c * 0.1; p.smile = 0.9; p.skew = 0;
          p.pitch = 0.05 + abs(c) * 0.05; p.roll = 0.02 + sin(u * 4) * 0.05; p.blush = 0.95; p.browY = 0.5 + c * 0.1;
        }
        if (i === 3) size = 1 - ramp(u, 0.34, 0.5);
      } else {
        // swallow, then a contented thumbs up
        size = 0;
        const v = t - T0 - 4 * LEN;
        o.lh = o.rh = 'relaxed'; p.lu = p.ru = 0; p.lx = -214; p.ly = 352; 
        if (v < 0.35) { p.pitch = -0.2; p.eyeL = p.eyeR = 0; p.happy = 1; p.smile = 0.6; p.wide = 0.7; } else {
          fx.once('mm', T0 + 4 * LEN + 0.4, () => { fx.say('So good.', 1.4); fx.burst('spark', 5, -120, -190, 150); });
          p.rx = 214; p.ry = 20; p.ru = 1; p.rz = 1.25; o.rh = 'thumb'; o.noTalk = false;
          p.eyeR = 0; p.happy = 1; p.eyeL = 1; p.browL = 0.6; p.smile = 1; p.roll = 0.08; p.blush = 0.8;
        }
        return;
      }
      p.lx = x - 86; p.rx = x + 86; p.ly = p.ry = y + 42;
      if (size > 0.01) {
        o.prop = (ctx) => {
          const q = fx.cur, tilt = (q.ry - q.ly) / 260;
          placed(ctx, (q.lx + q.rx) / 2, (q.ly + q.ry) / 2 - 42, size, tilt, () => burger(ctx, Math.min(3, bites)));
        };
      }
    },
  },

  coffee: {
    label: 'Coffee', dur: 5.6,
    frame(t, p, o, fx) {
      fx.once('say', 0.3, () => fx.say(pick(['Ooh, coffee.', 'You read my mind.']), 1.1));
      const lift = ramp(t, 1.3, 1.8) * (1 - ramp(t, 3.3, 3.8));
      const tilt = -0.52 * ramp(t, 1.7, 2.2) * (1 - ramp(t, 3.1, 3.5));
      p.yaw = 0.1; p.ru = 0.85; o.rh = 'grip';
      p.rx = lerp(176, 104, lift); p.ry = lerp(150, -68, lift);
      if (t < 1.3) { p.gx = 0.5; p.gy = 0.9; p.pitch = 0.08; p.browY = 0.6; p.smile = 1; } else if (t < 3.5) {
        p.eyeL = p.eyeR = 0; p.round = 1; p.open = 0.22; p.pitch = 0.04 - 0.12 * ramp(t, 1.8, 2.4); p.browY = 0.5; o.noTalk = true;
        p.puffL = p.puffR = 0.25 + 0.25 * sin(t * 9);
      } else {
        fx.once('ahh', 3.8, () => { fx.say('Ahhh.', 1.3); const [x, y] = onFace(fx.cur, 0, 90); for (let k = 0; k < 6; k++) fx.emit('steam', x + rand(-10, 10), y, { vx: rand(-90, -20), vy: rand(-50, -10), size: rand(12, 22) }); });
        p.happy = 1; p.eyeL = p.eyeR = 0; p.blush = 0.95; p.smile = 1; p.shrugL = p.shrugR = -8; p.roll = 0.08;
        p.open = t < 4.6 ? 0.45 : 0; p.round = t < 4.6 ? 0.4 : 0;
      }
      const size = pop(t / 0.35) * (1 - ramp(t, 5.3, 5.6));
      fx.every('steam', 0.16, t > 0.4 && t < 5.2 && tilt > -0.1, () => fx.emit('steam', fx.cur.rx - 62 + rand(-20, 20), fx.cur.ry - 92, { vx: rand(-8, 8), vy: rand(-55, -35), size: rand(8, 14) }));
      o.prop = (ctx) => placed(ctx, fx.cur.rx - 10, fx.cur.ry - 42, size, tilt, () => { ctx.translate(-50, 0); mug(ctx); });
    },
  },

  five: {
    label: 'High five', dur: 3.2,
    frame(t, p, o, fx) {
      o.rh = 'open'; p.ru = 0.8; p.yaw = 0.04; p.gx = 0.1;
      if (t < 0.75) {
        fx.once('say', 0.05, () => fx.say('Up high!', 0.8));
        p.rx = 262; p.ry = -96; p.rz = 0.92; p.lean = 0.05; p.browY = 0.8; p.open = 0.5; p.smile = 1; p.bodyY = 6 * ramp(t, 0.35, 0.7);
      } else if (t < 1.65) {
        p.rx = 172; p.ry = 24; p.rz = 2.35; p.lean = -0.05; p.bodyY = -14;
        p.open = 0.95; p.smile = 1; p.browY = 0.9;
        fx.once('hit', 0.92, () => {
          fx.kick(16); fx.emit('impact', 185, -110, {});
          fx.burst('spark', 9, 185, -110, 420);
          fx.say(pick(['Nailed it!', 'Yes! Perfect.']), 1.7, 'shout');
        });
        if (t > 0.95) { p.happy = 1; p.eyeL = p.eyeR = 0; p.lines = 0.75; }
      } else {
        // shake out the sting
        p.rx = 236 + sin(t * 34) * 12; p.ry = 30; p.rz = 1.05; p.ra = sin(t * 34) * 0.4;
        p.smile = 1; p.skew = 0.8; p.open = 0.15; p.browY = 0.3; p.browA = -0.5; p.roll = 0.1; p.eyeR = 0; p.happy = 0.8;
      }
    },
  },

  love: {
    label: 'Love', dur: 4.2,
    frame(t, p, o, fx) {
      fx.once('say', 0.55, () => fx.say(pick(['Right back at you!', 'Aww! Love that.']), 2.2));
      p.blush = 1; p.smile = 1; p.pink = 1; p.yaw = 0.05; p.browY = 0.5;
      const beat = abs(sin(t * 4.6));
      both(p, o, 47, 92 - beat * 10, { pose: 'heart', u: 1, b: 0.8, z: 1.12 + beat * 0.05 });
      p.roll = sin(t * 2.3) * 0.09; p.bodyY = -beat * 5; p.shrugL = p.shrugR = 8;
      if (t < 2.2) o.eyes = t > 0.35 ? 'heart' : undefined; else { p.happy = 1; p.eyeL = p.eyeR = 0; }
      p.open = t < 2.4 ? 0.45 : 0;
      fx.every('heart', 0.15, t > 0.5 && t < 3.7, () => {
        if (Math.random() < 0.5) fx.emit('heart', rand(-20, 20), 40, { vx: rand(-150, 150), vy: rand(-240, -120), size: rand(0.5, 0.95) });
        else fx.emit('heart', rand(-330, 330), 260, { vx: rand(-20, 20), vy: rand(-230, -140), size: rand(0.4, 1.1) });
      });
    },
  },

  joke: {
    label: 'Joke', dur: 5.2,
    frame(t, p, o, fx) {
      if (t < 1.25) {
        // hold it in...
        p.roll = 0.13 * ramp(t, 0, 0.4); p.gx = 0.2; p.browL = t < 0.8 ? 0.9 : 0; p.smile = 0.2;
        if (t > 0.75) { p.puffL = p.puffR = 1; p.wide = 0.5; p.blush = 1; p.eyeL = p.eyeR = 0.6; p.bodyX = sin(t * 60) * 3; p.browA = -0.6; fx.once('pf', 0.8, () => fx.say('Pfff\u2026', 0.5)); o.noTalk = true; }
        return;
      }
      fx.once('ha', 1.27, () => { fx.say('HAHAHA!', 2.2, 'shout'); fx.kick(6); });
      if (t < 3.9) {
        const j = abs(sin(t * 13));
        p.happy = 1; p.eyeL = p.eyeR = 0; p.open = 0.75 + j * 0.45; p.wide = 1.15; p.smile = 1; p.blush = 0.95; o.noTalk = true;
        p.bodyY = -j * 13; p.shrugL = p.shrugR = j * 14; p.pitch = -0.14 + 0.1 * sin(t * 3); p.roll = sin(t * 3.4) * 0.12; p.lean = sin(t * 3.4) * 0.03; p.browY = 0.5;
        p.lx = -48; p.ly = 236; o.lh = 'relaxed'; p.la = 0.25; p.lb = 0.9;
        if (t > 2.4) { p.rx = 236; p.ry = 60 + j * 26; o.rh = 'open'; p.ra = 0.4; }
        fx.every('tear', 0.13, t > 1.6, () => { const s = pick([-1, 1]); const [x, y] = onFace(fx.cur, s * 82, 16); fx.emit('tear', x, y, { vx: s * rand(90, 190), vy: rand(-190, -80) }); });
      } else {
        // wipe away a tear
        fx.once('ok', 4, () => fx.say('Okay, that\u2019s a good one.', 1.4));
        p.happy = 1; p.eyeR = 0; p.eyeL = 0.7; p.smile = 1; p.blush = 0.8; p.open = 0.2;
        p.rx = 104 + sin(t * 9) * 9; p.ry = -112; p.rb = 0.8; o.rh = 'fist'; p.ra = -0.5; p.roll = 0.08;
      }
    },
  },

  party: {
    label: 'Party', dur: 5,
    frame(t, p, o, fx) {
      const fired = t > 1.05;
      const size = pop(t / 0.3) * (1 - ramp(t, 4.6, 4.9));
      p.smile = 1; p.browY = 0.7; p.yaw = 0.05; o.rh = 'grip'; p.ru = 0.6;
      if (!fired) {
        fx.once('say', 0.2, () => fx.say('Three, two, one\u2026', 0.8));
        p.rx = 178; p.ry = 78; p.lx = 96; p.ly = 172; o.lh = 'fist'; p.lb = 0.6; p.lu = 0.4;
        p.eyeR = 0; p.happy = 0.3; p.eyeL = 0.8; p.gx = 0.8; p.gy = 0.4; p.skew = 0.8; p.lean = 0.03; p.bodyY = ramp(t, 0.6, 1) * 8;
      } else {
        fx.once('bang', 1.06, () => {
          const c = fx.cur, x = c.rx - 6 + 38, y = c.ry - 130;
          fx.kick(12); fx.emit('impact', x, y, { size: 0.6 });
          for (let k = 0; k < 80; k++) { const a = rand(-2.5, -0.85), v = rand(280, 1050); fx.emit('confetti', x, y, { vx: Math.cos(a) * v, vy: sin(a) * v }); }
          fx.say('WOOHOO!', 2.6, 'shout');
        });
        fx.every('rain', 0.05, t < 3.6, () => fx.emit('confetti', rand(-420, 420), -560, { vx: rand(-40, 40), vy: rand(60, 160) }));
        const j = abs(sin((t - 1.05) * 6.2));
        p.bodyY = -j * 30; p.squash = 0.03 * (1 - j); p.lines = t < 1.9 ? 0.7 : 0;
        p.lx = -240 + sin(t * 6.2) * 14; p.ly = -138 - j * 12; o.lh = 'open'; p.la = sin(t * 12) * 0.2;
        p.rx = 232 + sin(t * 6.2) * 14; p.ry = -160 - j * 12; p.ru = 0.5;
        p.happy = 1; p.eyeL = p.eyeR = 0; p.open = 1; p.wide = 1.1; p.blush = 0.8; p.pitch = -0.1; p.roll = sin(t * 6.2) * 0.07; o.noTalk = true;
      }
      o.prop = (ctx) => placed(ctx, fx.cur.rx - 8 + (fired ? 2 : 10), fx.cur.ry - 66, size * 1.15, fired ? 0.1 : 0.42, () => popper(ctx, fired));
    },
  },

  boo: {
    label: 'Boo!', dur: 5,
    frame(t, p, o, fx) {
      const rise = pop((t - 0.25) / 0.6) * (1 - ramp(t, 2.9, 3.4));
      const gy = lerp(120, -250, clamp(rise, 0, 1.2));
      if (rise > 0.01) o.back = (ctx, time) => placed(ctx, 226, gy + sin(time * 3) * 7, 1.15, 0.1 + (t > 2.2 ? sin(t * 22) * 0.05 : 0), () => ghost(ctx, time, t > 1.25 && t < 2 ? 1 : 0.35));
      if (t < 1.3) {
        // something is behind me...
        if (t > 0.75) { p.gx = 1; p.gy = -0.4; p.yaw = 0.34; p.smile = 0.1; p.browL = 0.5; p.browR = 0.5; }
        return;
      }
      fx.once('boo', 1.3, () => { fx.say('BOO!', 1, 'ghost'); });
      if (t < 2.75) {
        fx.once('jump', 1.42, () => fx.kick(20));
        const s = sin(t * 70) * 3;
        p.eyeL = p.eyeR = 1.5; p.pupil = 0; p.wavy = 1; p.gloom = 1; p.hair = 1; p.browY = 1.5; p.browA = -1; p.lines = 1; p.blush = 0; o.noTalk = true;
        p.yaw = -0.12; p.gx = t < 1.7 ? 0 : 0.8; p.gy = 0; p.bodyX = -26 + s; p.roll = -0.07;
        p.bodyY = t < 1.65 ? -38 : 0; p.shrugL = p.shrugR = 26;
        both(p, o, 224, -26, { pose: 'open', u: 0.8, a: 0.25 + s * 0.02 });
        fx.every('sweat', 0.12, t > 1.6, () => { const q = pick([-1, 1]); const [x, y] = onFace(fx.cur, q * 96, -40); fx.emit('tear', x, y, { vx: q * rand(80, 170), vy: rand(-160, -60) }); });
      } else {
        fx.once('phew', 3.3, () => { fx.say('Okay. You got me.', 1.6); const [x, y] = onFace(fx.cur, 78, -28); fx.emit('drop', x, y, {}); });
        p.eyeL = p.eyeR = t < 3.4 ? 0 : 0.8; p.happy = 0; p.browA = -0.7; p.browY = 0.5; p.smile = 0.4; p.skew = 0.9;
        p.shrugL = p.shrugR = t < 3.3 ? 16 : -10; p.pitch = 0.1; p.bodyY = t < 3.3 ? -4 : 6;
        p.rx = 40; p.ry = 128; o.rh = 'relaxed'; p.rb = 0.8; p.ra = 0.1;
      }
    },
  },

  hype: {
    label: 'Hype', dur: 4.8,
    frame(t, p, o, fx) {
      const up = t > 2.7;
      p.browA = 1; p.browY = -0.3; p.smile = 1; p.yaw = 0.03; p.shrugL = p.shrugR = 10; p.blush = 0.2;
      const tremble = sin(t * 80) * 2.4;
      if (t < 0.6) { p.pitch = 0.24; p.eyeL = p.eyeR = 0; p.smile = 0.3; both(p, o, 96, 130, { pose: 'fist', u: 0.9 }); p.squash = 0.02; return; }
      o.eyes = 'flame'; p.warm = 1; p.lines = 0.85; p.hair = 0.35 + 0.15 * sin(t * 17); p.pitch = -0.04; p.bodyX = tremble;
      p.open = 0.65; p.wide = 1.2;
      fx.once('go', 0.7, () => { fx.say('LET\u2019S GOOO!', 2.8, 'shout'); fx.kick(14); });
      fx.every('ember', 0.05, true, () => fx.emit('ember', rand(-300, 300), rand(120, 300), { vx: rand(-20, 20), vy: rand(-420, -220), size: rand(4, 11) }));
      if (!up) both(p, o, 100, 62 + abs(sin(t * 9)) * 16, { pose: 'fist', u: 0.9, z: 1.1 }); else {
        fx.once('punch', 2.75, () => fx.kick(12));
        p.lx = -110; p.ly = 96; o.lh = 'fist'; p.lu = 0.9;
        p.rx = 214; p.ry = -232 + sin(t * 10) * 10; p.rz = 1.12; o.rh = 'fist'; p.lean = -0.05; p.bodyY = -16; p.open = 1; p.roll = -0.06;
      }
    },
  },

  music: {
    label: 'Music', dur: 8,
    frame(t, p, o, fx) {
      const on = ramp(t, 0.1, 0.5) * (1 - ramp(t, 7.6, 7.95)), B = 0.52;
      const beat = abs(sin((Math.PI * t) / B)), sway = sin((Math.PI * t) / (2 * B));
      o.wear = (ctx, pr) => { ctx.save(); ctx.globalAlpha = clamp(on * 2); ctx.translate(0, (1 - on) * -170); headphones(ctx, pr); ctx.restore(); };
      if (t < 0.7) { both(p, o, 170, -120, { pose: 'open', b: 0.9 }); p.gy = -0.8; p.browY = 0.6; return; }
      fx.once('say', 1.9, () => fx.say(pick(['This one slaps.', 'Oh, I love this part.']), 2));
      p.lean = sway * 0.055; p.bodyX = sway * 16; p.bodyY = beat * 11; p.roll = -sway * 0.12; p.pitch = 0.03 + beat * 0.1; p.yaw = sway * 0.16;
      p.smile = 1; p.blush = 0.6; p.browY = 0.35 + beat * 0.3; p.shrugL = -sway * 9; p.shrugR = sway * 9;
      const eyesOpen = t > 1.8 && t < 3.2;
      if (!eyesOpen) { p.eyeL = p.eyeR = 0; p.happy = t > 5 ? 1 : 0; }
      if (t < 4.2) {
        p.rx = 196; p.ry = -104; p.rb = 0.95; o.rh = 'relaxed'; p.ra = -0.55;
        p.lx = -150; p.ly = 78 + beat * 26; o.lh = 'fist'; p.lu = 0.8;
      } else both(p, o, 214 - beat * 14, -66 + beat * 38, { pose: 'open', u: 0.7, a: sway * 0.3 });
      if (t > 5) p.open = 0.35 * beat;
      fx.every('note', 0.3, t > 0.9 && t < 7.4, () => { const s = pick([-1, 1]); fx.emit('note', s * rand(150, 200), rand(-250, -130), { vx: s * rand(20, 60), vy: rand(-110, -60), size: rand(0.7, 1.05) }); });
    },
  },

  nap: {
    label: 'Nap', dur: 9.6,
    frame(t, p, o, fx) {
      o.noTalk = true;
      if (t < 7.1) p.night = ramp(t, 0.2, 2.2);
      if (t < 1.5) {
        // yawn
        const y = ramp(t, 0.1, 0.5) * (1 - ramp(t, 1.15, 1.45));
        p.open = y * 1.15; p.round = y; p.eyeL = p.eyeR = 1 - 0.9 * ramp(t, 0.1, 0.5); p.happy = 0.8 * y; p.pitch = -0.14 * y; p.browY = 0.8 * y; p.shrugL = p.shrugR = 14 * y;
        p.lx = lerp(-214, -46, y); p.ly = lerp(352, -40, y); o.lh = 'open'; p.la = 0.1;
      } else if (t < 7.1) {
        const b = sin((t - 1.5) * 2.1), drop = ramp(t, 1.5, 2.6);
        // a couple of head-bobs before going under
        const nod = t < 3 ? abs(sin((t - 1.5) * 2.1)) * 0.12 : 0;
        p.eyeL = p.eyeR = t < 2.1 ? 0.35 : 0; p.happy = 0; p.pitch = 0.22 * drop - nod; p.roll = 0.24 * drop + b * 0.015; p.headY = 12 * drop + b * 3;
        p.smile = 0.5; p.open = t > 3 ? 0.1 + 0.12 * (b > 0 ? b : 0) : 0; p.round = 0.7; p.blush = 0.65; p.browY = 0.2; p.browA = -0.4;
        p.shrugL = p.shrugR = -10 + b * 7; p.bodyY = 6 - b * 3; p.lean = 0.025;
        fx.every('zzz', 0.85, t > 2.6, () => { const [x, y] = onFace(fx.cur, 60, -90); fx.emit('zzz', x + 60, y - 60, { vx: rand(26, 48), vy: rand(-78, -56), size: rand(15, 24) }); });
        const size = ramp(t, 2.6, 3.4) * (25 + 14 * sin((t - 2.6) * 2.1 - 1));
        if (size > 1) {
          o.propOver = (ctx) => {
            const [x, y] = onFace(fx.cur, 14, 60, 16);
            const cx = x + size * 0.75, cy = y + size * 0.6;
            ellipse(ctx, cx, cy, size + 2.5, size + 2.5, '#4a86c9');
            ellipse(ctx, cx, cy, size, size, '#d3f0ff');
            ellipse(ctx, cx + size * 0.16, cy + size * 0.18, size * 0.76, size * 0.76, '#b4e0fb');
            ellipse(ctx, cx, cy, size * 0.72, size * 0.72, '#d3f0ff');
            ellipse(ctx, cx - size * 0.38, cy - size * 0.4, size * 0.2, size * 0.28, '#fff', 0.7);
          };
        }
      } else if (t < 8.1) {
        fx.once('pop', 7.12, () => { const [x, y] = onFace(fx.cur, 30, 80); fx.emit('impact', x, y, { size: 0.35 }); fx.burst('tear', 6, x, y, 170); fx.kick(7); fx.say('Huh?! I\u2019m up!', 1.5); });
        o.noTalk = false; p.eyeL = p.eyeR = 1.35; p.pupil = 0.25; p.browY = 1.2; p.bodyY = t < 7.3 ? -34 : 0; p.open = 0.5; p.round = 0.6; p.hair = 0.5; p.gx = sin(t * 9); p.smile = 0;
      } else {
        // rub an eye
        p.rx = 74 + sin(t * 13) * 10; p.ry = -104; p.rb = 0.8; o.rh = 'fist'; p.ra = -0.6; p.eyeR = 0; p.eyeL = 0.55; p.roll = 0.09; p.smile = 0.6; p.browA = -0.4; p.blush = 0.6;
      }
    },
  },

  shrug: {
    label: 'Huh?', dur: 3.4,
    frame(t, p, o, fx) {
      fx.once('say', 0.35, () => fx.say(pick(['I guess?', 'No idea, honestly.', 'Your guess is as good as mine.']), 2.2));
      if (t < 0.2) { p.squash = 0.02; return; }
      const w = sin(t * 3) * 6;
      both(p, o, 262, 52 + w, { pose: 'open', a: 0.42 });
      p.shrugL = p.shrugR = 34; p.headY = 6; p.roll = -0.15; p.gx = 0.75; p.gy = -0.85; p.browY = 0.9; p.browL = 0.4; p.browA = -0.35; p.smile = -0.35; p.skew = 0.6; p.yaw = 0.14;
      if (t > 1.9) { p.gx = 0; p.gy = 0; p.smile = 0.8; p.skew = 0.8; }
      fx.every('q', 0.5, t > 0.4 && t < 2, () => { const s = pick([-1, 1]); fx.emit('question', s * rand(170, 240), rand(-330, -240), { vx: s * 14, vy: rand(-60, -40), size: rand(0.8, 1.2) }); });
    },
  },
};

// Reactions to touching the character directly
export const TOUCH = {
  pat: {
    dur: 2,
    frame(t, p, o, fx) {
      fx.once('say', 0.1, () => fx.say(pick(['Hehe.', 'Careful with the hair!', 'Mm, okay.']), 1.5));
      fx.once('h', 0.15, () => fx.burst('heart', 4, 0, -420, 160));
      p.happy = 1; p.eyeL = p.eyeR = 0; p.blush = 1; p.smile = 1; p.pitch = 0.1; p.headY = 10 + sin(t * 12) * 6; p.hair = -0.25 + sin(t * 12) * 0.12; p.roll = sin(t * 6) * 0.07; p.shrugL = p.shrugR = 10;
    },
  },
  poke: {
    dur: 1.7,
    frame(t, p, o, fx) {
      const s = fx.arg < 0 ? -1 : 1;
      fx.once('say', 0.05, () => { fx.say(pick(['Boop!', 'Hey, that\u2019s my face.', 'Oof.']), 1.3); fx.kick(4); });
      if (t < 0.3) { p.roll = -s * 0.14; p.headX = -s * 16; p.eyeL = p.eyeR = 0; p.happy = 0.6; p.wide = 0.6; p['puff' + (s < 0 ? 'R' : 'L')] = 0.8; } else { p.gx = s * 0.8; p.eyeL = p.eyeR = 0.9; p.browL = s < 0 ? 0.8 : 0; p.browR = s > 0 ? 0.8 : 0; p.puffL = p.puffR = 0.7; p.wide = 0.55; p.smile = -0.4; p.blush = 0.9; }
    },
  },
  tickle: {
    dur: 1.9,
    frame(t, p, o, fx) {
      fx.once('say', 0.1, () => fx.say(pick(['Ha! That tickles!', 'Hey! Haha!']), 1.5));
      const j = abs(sin(t * 15));
      p.happy = 1; p.eyeL = p.eyeR = 0; p.open = 0.5 + j * 0.4; p.smile = 1; p.blush = 0.9; p.bodyX = sin(t * 15) * 9; p.lean = sin(t * 7.5) * 0.04; p.roll = -sin(t * 7.5) * 0.1; p.shrugL = p.shrugR = 12 + j * 8;
      both(p, o, 66, 196, { pose: 'relaxed', b: 0.9, a: -0.2 });
      o.noTalk = true;
    },
  },
};

// Little things to do when nobody is asking for anything
export const IDLES = [
  { // look around
    dur: 3.6,
    frame(t, p) {
      const s = t < 1.7 ? -1 : 1;
      if (t < 3.2) { p.yaw = s * 0.32; p.gx = s * 0.8; p.gy = -0.2; p.roll = s * 0.03; p.browY = 0.25; p.lean = s * 0.012; }
    },
  },
  { // sweep the quiff back
    dur: 3.2,
    frame(t, p, o, fx) {
      const k = ramp(t, 0.45, 1.35);
      if (t < 1.6) {
        p.rx = lerp(150, 10, k); p.ry = lerp(-262, -338, sin(k * Math.PI) * 0.5 + k * 0.5); p.rb = 0.9; o.rh = 'relaxed'; p.ra = -0.75 - k * 0.35;
        p.roll = 0.09; p.hair = -0.3 * k; p.pitch = 0.05; p.eyeL = p.eyeR = 0.75; p.skew = 0.9; p.gx = -0.3;
      } else {
        fx.once('glint', 1.75, () => { fx.emit('spark', 128, -372, { vx: 0, vy: 0, size: 1.5 }); fx.emit('spark', -150, -330, { vx: 0, vy: 0, size: 1 }); });
        p.hair = 0.18; p.smile = 1; p.skew = 0.9; p.browL = 0.7; p.yaw = 0.24; p.roll = -0.03;
      }
    },
  },
  { // hands on hips
    dur: 4.6,
    frame(t, p, o) {
      both(p, o, 172, 258, { pose: 'fist', b: 1, a: -0.6 });
      p.roll = 0.07; p.smile = 0.9; p.shrugL = p.shrugR = 5; p.browY = 0.2; p.yaw = 0.16 + sin(t * 1.4) * 0.1;
      if (t > 2 && t < 2.9) p.pitch = 0.12 * abs(sin((t - 2) * 7));
    },
  },
  { // yawn
    dur: 2.6,
    frame(t, p, o, fx) {
      const y = ramp(t, 0.1, 0.7) * (1 - ramp(t, 1.5, 2));
      o.noTalk = true;
      p.open = y * 1.1; p.round = y; p.eyeL = p.eyeR = 1 - y * 0.95; p.happy = y * 0.7; p.pitch = -0.12 * y; p.browY = y * 0.8; p.shrugL = p.shrugR = 16 * y;
      p.lx = lerp(-214, -44, y); p.ly = lerp(352, -36, y); if (y > 0.05) o.lh = 'open';
      fx.once('tear', 1.7, () => { const [x, q] = onFace(fx.cur, 84, 24); fx.emit('drop', x, q, { size: 0.55 }); });
    },
  },
  { // hum a tune
    dur: 4.4,
    frame(t, p, o, fx) {
      const s = sin(t * 3.6);
      p.roll = s * 0.09; p.lean = -s * 0.02; p.bodyX = s * 7; p.eyeL = p.eyeR = t < 3.8 ? 0 : 1; p.round = 0.9; p.open = t < 3.8 ? 0.16 : 0; p.browY = 0.3; o.noTalk = true;
      fx.every('note', 0.6, t < 3.6, () => fx.emit('note', rand(70, 130), -150, { vx: rand(30, 70), vy: rand(-90, -60), size: rand(0.5, 0.75) }));
    },
  },
  { // a wink
    dur: 1.6,
    frame(t, p) { p.roll = 0.09; p.smile = 1; p.yaw = 0.05; p.gx = 0; p.gy = 0; p.browL = 0.5; if (t > 0.35 && t < 1) { p.eyeR = 0; p.happy = 1; } },
  },
];
