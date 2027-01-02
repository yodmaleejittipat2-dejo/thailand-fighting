// Fighters are small 3D figures (bones + tapered shapes) rendered down to hard pixels, frame by frame.
// A fighter is plain data (see cleanDef): built-in ones and player-made ones work exactly the same way.
const rad = d => d * Math.PI / 180;
const V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};
const off = (o, F, U, R, f, u, r) => [o[0] + F[0] * f + U[0] * u + R[0] * r, o[1] + F[1] * f + U[1] * u + R[1] * r, o[2] + F[2] * f + U[2] * u + R[2] * r];

function ik(A, T, l1, l2, hint) {
  let d = V.sub(T, A), D = V.len(d); const max = (l1 + l2) * .995;
  if (D > max) { T = V.add(A, d, max / D); d = V.sub(T, A); D = max; }
  if (D < Math.abs(l1 - l2) + 1) D = Math.abs(l1 - l2) + 1;
  const u = V.norm(d), a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const p = V.norm(V.add(hint, u, -V.dot(hint, u)));
  return [V.add(V.add(A, u, a), p, h), T];
}

// ---- pose -> joints ---------------------------------------------------------
const POSE0 = { hx: 0, hy: 70, ln: 8, yw: 50, hd: 0, rot: 0, ox: 0, oy: 0, h1: [11, -9, 15], h2: [29, -3, -9], f1: [-19, 0], f2: [20, 0], a1: 0, a2: 0, e1: [-1, -1, .4], e2: [-.1, -1, -.4], k1: [1, .1, .35], k2: [1, .1, -.1], ph: 0, open: 0, mo: 0 };
const pose = (o, b = POSE0) => ({ ...b, ...o });
function mixPose(a, b, t) {
  const r = {};
  for (const k in a) r[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, (b[k][i] ?? v), t)) : lerp(a[k], b[k], t);
  r.open = t < .5 ? a.open : b.open; r.mo = t < .5 ? a.mo : b.mo;
  return r;
}
function joints(B, p) {
  const ln = rad(p.ln), y = rad(p.yw), yh = y * .55, s = {};
  const frame = (ln, y) => [[Math.cos(y) * Math.cos(ln), -Math.cos(y) * Math.sin(ln), Math.sin(y)], [Math.sin(ln), Math.cos(ln), 0], [-Math.sin(y) * Math.cos(ln), Math.sin(y) * Math.sin(ln), Math.cos(y)]];
  s.H = [p.hx, p.hy, 0];
  [s.F, s.U, s.R] = frame(ln, y);
  [s.Fh, s.Uh, s.Rh] = frame(ln * .4, yh);
  s.N = V.add(s.H, s.U, B.to);
  s.S1 = off(s.N, s.F, s.U, s.R, 0, -4, B.sh); s.S2 = off(s.N, s.F, s.U, s.R, 0, -4, -B.sh);
  s.J1 = V.add(s.H, s.Rh, B.hw); s.J2 = V.add(s.H, s.Rh, -B.hw);
  const hz = (h, z) => h.length > 2 ? h[2] : z;
  [s.E1, s.W1] = ik(s.S1, [s.N[0] + p.h1[0], s.N[1] + p.h1[1], hz(p.h1, 10)], B.ua, B.fa, p.e1);
  [s.E2, s.W2] = ik(s.S2, [s.N[0] + p.h2[0], s.N[1] + p.h2[1], hz(p.h2, -8)], B.ua, B.fa, p.e2);
  [s.K1, s.A1] = ik(s.J1, [p.f1[0], p.f1[1] + 6, p.f1[2] ?? 9], B.th, B.sn, p.k1);
  [s.K2, s.A2] = ik(s.J2, [p.f2[0], p.f2[1] + 6, p.f2[2] ?? -9], B.th, B.sn, p.k2);
  const toe = (A, a) => [[A[0] - 3 * Math.cos(rad(a)) + Math.sin(rad(a)) * -3, A[1] - 3 * Math.cos(rad(a)) - 3 * Math.sin(rad(a)), A[2]], [A[0] + 11 * Math.cos(rad(a)) + 3.5 * Math.sin(rad(a)), A[1] + 11 * Math.sin(rad(a)) - 3.5 * Math.cos(rad(a)), A[2] + 3]];
  [s.H1, s.T1] = toe(s.A1, p.a1); [s.H2, s.T2] = toe(s.A2, p.a2);
  const hl = ln * .55 - rad(p.hd), hy = rad(40 + (p.yw - 50) * .25 + (p.fy || 0));
  [s.Ff, s.Uf, s.Rf] = frame(hl, hy);
  s.C = off(s.N, s.Ff, s.Uf, s.Rf, 3, 14 * (B.hr || 1), 0);
  s.p = p;
  return s;
}

Object.assign(POSE0, { fy: 0, club: [-.85, .7, .3], wing: .35, wind: 0, blink: 0 });

// ---- editable numbers ---------------------------------------------------------
const BODY = [['sc', 'ขนาดตัว', .8, 1.22, .01], ['hr', 'ขนาดหัว', .8, 1.6, .02], ['sh', 'ไหล่กว้าง', 9, 27, .5], ['ch', 'อกหนา', 7, 20, .5], ['wa', 'เอว', 6, 18, .5], ['hip', 'สะโพก', 8, 18, .5], ['to', 'ลำตัวยาว', 36, 56, 1], ['ar', 'แขนหนา', 3.6, 11.5, .2], ['ua', 'แขนยาว', 19, 31, .5], ['lr', 'ขาหนา', 6.4, 14.5, .2], ['mu', 'กล้ามเนื้อ', .7, 1.3, .02], ['fist', 'กำปั้น', 4, 10, .2], ['nk', 'คอหนา', 3, 10, .2]];
const BODY0 = { sc: 1, to: 45, sh: 17, hw: 7.5, ua: 24, fa: 23, th: 39, sn: 38, ar: 6.8, lr: 9.6, ch: 13, wa: 9.6, hip: 11, nk: 5.6, mu: 1.06, hr: 1, fem: 0, fist: 5.6 };
const SHAPES = { mid: ['สมส่วน', {}], slim: ['ผอมเพรียว', { sh: 14.5, ch: 10.4, ar: 5.2, lr: 8, wa: 8, mu: .92, fist: 5 }], big: ['ล่ำบึ้ก', { sc: 1.08, sh: 22, ch: 17, ar: 9, lr: 12, wa: 13, hip: 14, nk: 8, mu: 1.14, fist: 7 }], fem: ['หญิง เพรียว', { sc: .97, sh: 12.5, ch: 9.6, ar: 4.5, lr: 7.9, wa: 7, hip: 10.4, nk: 3.9, mu: .9, fem: 1, fist: 4.4, to: 42 }], femb: ['หญิง แข็งแรง', { sh: 15, ch: 11, ar: 5.8, lr: 9.4, wa: 8, hip: 11.4, nk: 4.6, mu: 1, fem: 1, fist: 5.2, to: 43 }], chibi: ['หัวโต ตัวจิ๋ว', { sc: .84, hr: 1.5, sh: 13, ch: 11, ar: 6, lr: 9, to: 38, wa: 9 }], tank: ['อ้วนใหญ่', { sc: 1.05, sh: 20, ch: 18, ar: 8.6, lr: 13, wa: 18, hip: 17, nk: 8, mu: .9, fist: 7 }] };
const COLS = [['skin', 'ผิว / ขน'], ['hair', 'ผม'], ['a', 'ชุดหลัก'], ['b', 'ชุดรอง'], ['t', 'ขอบ / ลาย'], ['m', 'โลหะ'], ['p', 'สีอ่อน'], ['g', 'แสง / อัญมณี'], ['e', 'ตา'], ['f', 'พลัง']];
const PAL0 = { skin: '#d9976a', hair: '#3a2a3a', a: '#d92f2f', b: '#2c3350', t: '#f4efe4', m: '#a9b4c6', p: '#efe2c6', g: '#4fe3ff', e: '#4a6fd6', f: '#ff7a2a' };

// ---- moves as poses -------------------------------------------------------------
const P_ = POSE0, G = o => pose(o), IDLE = pose({});
const CR = pose({ hy: 42, ln: 24, f1: [-20, 0], f2: [22, 0], h1: [12, -8, 15], h2: [29, -3, -9] });
const LIE = pose({ hy: 11, rot: 88, ln: -4, hd: 4, h1: [-16, -30, 26], h2: [14, 14, -16], f1: [-6, -62], f2: [8, -56], oy: 0, a1: -70, a2: -60, e1: [0, 0, 1], e2: [1, 0, 0] });
const AIR = pose({ hy: 76, ln: 6, f1: [-10, 26], f2: [16, 40], a1: -35, a2: -20, h1: [6, -10, 12], h2: [26, -2, -8] });
// su: wind-up, ac: contact, re: recovery, lim: limb that leaves a trail
const ANIM = {
  idle: { loop: 1, k: [IDLE, G({ hy: 68, h1: [11, -11, 15], h2: [29, -5, -9], ln: 9 }), G({ hy: 66.5, h1: [11, -12, 15], h2: [30, -6, -9], ln: 10 }), G({ hy: 69, h1: [11, -10, 15], h2: [30, -4, -9] })], tw: 1 },
  walk: { loop: 1, tw: 1, k: [G({ hy: 71, f1: [-24, 0], f2: [22, 0], a1: -18 }), G({ hy: 73, f1: [-6, 9], f2: [10, 0], a1: -14 }), G({ hy: 71, f1: [20, 2, 9], f2: [-8, 0], a1: 12, h1: [15, -1, 12], h2: [23, 2, -8] }), G({ hy: 73, f1: [8, 0], f2: [-2, 9], a2: -14 })] },
  crouch: { k: [CR] },
  up: { k: [G({ hy: 78, ln: 2, f1: [-12, 12], f2: [8, 22], a1: -50, a2: -40, h1: [10, -16, 12], h2: [24, 10, -8] })] },
  down: { k: [AIR] },
  dash: { k: [G({ hy: 62, ln: 26, f1: [-34, 6], f2: [26, 2], a1: -40, hx: 4, h1: [10, -10, 12], h2: [26, 0, -8] })] },
  dodge: { k: [G({ hy: 58, ln: 34, yw: 40, f1: [-36, 8], f2: [24, 0], a1: -50, hx: 6, h1: [-14, -22, 16], h2: [18, -16, -10], hd: -8, wind: 1 }), G({ hy: 50, ln: 46, yw: 30, f1: [-44, 10], f2: [30, 2], a1: -56, hx: 10, h1: [-26, -20, 16], h2: [4, -24, -12], hd: -16, wind: 1 }), G({ hy: 60, ln: 18, f1: [-26, 0], f2: [26, 0], h1: [8, -14, 14], h2: [26, -6, -9], wind: .5 })] },
  back: { k: [G({ hy: 66, ln: -10, f1: [-26, 2], f2: [22, 8], a2: 20, hx: -4 })] },
  guard: { k: [G({ hy: 66, ln: -3, h1: [14, 6, 12], h2: [19, 9, -2], f1: [-24, 0], f2: [18, 0], hd: 8 })] },
  cguard: { k: [pose({ ln: 12, h1: [15, 6, 12], h2: [20, 8, -2], hd: 8 }, CR)] },
  hurt: { tw: 0, k: [G({ hy: 66, ln: -16, hd: -26, yw: 54, h1: [2, -22, 14], h2: [20, -16, -8], f1: [-24, 0], f2: [20, 0], mo: 1 }), G({ hy: 67, ln: -6, hd: -10, h1: [8, -12, 12], h2: [22, -8, -8], mo: 1 })] },
  gut: { k: [G({ hy: 62, ln: 38, hd: 18, hx: -6, h1: [14, -24, 12], h2: [18, -20, -4], f1: [-26, 0], f2: [18, 0], mo: 1 }), G({ hy: 65, ln: 22, hd: 8, hx: -3, h1: [12, -14, 12], h2: [20, -10, -4], mo: 1 })] },
  churt: { k: [pose({ ln: 2, hd: -16, h1: [6, -14, 12], h2: [20, -10, -8], mo: 1 }, CR)] },
  fly: { k: [G({ rot: 40, hy: 72, ln: -18, hd: -20, h1: [18, 2, 14], h2: [30, 16, -10], f1: [18, 18], f2: [30, 34], a1: -20, a2: -10, mo: 1 }), G({ rot: 78, hy: 60, ln: -20, hd: -16, h1: [4, 16, 14], h2: [16, 26, -10], f1: [14, -2], f2: [26, 10], a1: -40, a2: -30, mo: 1 })] },
  lie: { k: [LIE] },
  rise: { tw: 1, k: [pose({ rot: 40, hy: 24, ln: 20, f1: [4, -10], f2: [22, -2], h1: [-14, -20, 14], h2: [22, -10, -8] }), pose({ hy: 40, ln: 34 }, CR)] },
  jab: { lim: 'W2', su: [G({ yw: 30, h2: [16, 2, -8] })], ac: [G({ hx: 7, ln: 14, yw: 68, h2: [64, 5, -4], f2: [25, 0], e2: [0, -1, -.6] })], re: [G({ hx: 2, yw: 52, h2: [42, 2, -7] })] },
  kick: { lim: 'T1', su: [G({ hy: 71, ln: -4, yw: 30, f1: [8, 34], a1: 10, h1: [6, -6, 12] })], ac: [G({ hy: 73, hx: 4, ln: -22, yw: 6, f1: [82, 86, 4], a1: 44, f2: [2, 0], h1: [-8, -18, 14], h2: [22, 2, -8], k1: [.3, 1, .2] })], re: [G({ hy: 72, ln: -8, yw: 20, f1: [30, 40], a1: 20, f2: [6, 0] })] },
  heavy: { lim: 'E1', su: [G({ hy: 65, ln: -2, yw: 62, h1: [-6, -8, 14], h2: [26, 4, -8] }), G({ hy: 64, ln: -4, yw: 66, h1: [-10, -2, 14], h2: [28, 4, -8] })], ac: [G({ hx: 12, hy: 65, ln: 22, yw: -34, h1: [14, -6, 0], e1: [1, .9, .3], h2: [6, -14, -14], f1: [-18, 0], f2: [32, 0], a1: -24, mo: 1 })], re: [G({ hx: 9, hy: 66, ln: 16, yw: 4, h1: [22, -6, 8], h2: [16, -6, -8], f2: [28, 0] })] },
  cjab: { lim: 'W2', su: [pose({ yw: 30, h2: [16, 0, -8] }, CR)], ac: [pose({ hx: 3, yw: 66, h2: [63, 6, -5] }, CR)], re: [pose({ yw: 52, h2: [34, 2, -7] }, CR)] },
  ckick: { lim: 'T2', su: [pose({ f2: [14, 8], ln: 14 }, CR)], ac: [pose({ hy: 38, ln: 2, hx: -6, f2: [74, 2], a2: 24, h1: [-6, -20, 12], h2: [18, -2, -8] }, CR)], re: [pose({ f2: [38, 4], a2: 12, ln: 12 }, CR)] },
  sweep: { lim: 'T1', su: [pose({ hy: 36, ln: 30, yw: 70, f1: [-30, 2], h1: [6, -26, 14] }, CR)], ac: [pose({ hy: 30, hx: -8, ln: 8, yw: -10, f1: [74, 3, 6], a1: 14, f2: [10, 0], h1: [-24, -30, 12], h2: [20, -8, -10], mo: 1 }, CR)], re: [pose({ hy: 36, ln: 22, f1: [34, 6], f2: [12, 0], h1: [-4, -20, 12] }, CR)] },
  upper: { lim: 'W1', su: [pose({ hy: 40, ln: 30, yw: 60, h1: [2, -30, 14] }, CR)], ac: [G({ hy: 77, hx: 8, ln: -6, yw: -20, h1: [20, 34, 4], h2: [8, -14, -12], f1: [-14, 4], a1: -40, f2: [20, 0], e1: [1, -.3, .2], hd: -16, mo: 1 })], re: [G({ hy: 74, hx: 5, ln: -2, yw: 10, h1: [22, 16, 8], h2: [12, -8, -10] })] },
  jpunch: { lim: 'W1', su: [pose({ h1: [-8, 10, 14], yw: 60 }, AIR)], ac: [pose({ ln: 26, yw: -20, h1: [46, -24, 4], h2: [8, -8, -10], mo: 1 }, AIR)], re: [pose({ ln: 18, h1: [24, -14, 8] }, AIR)] },
  jkick: { lim: 'T2', su: [pose({ f2: [20, 46], ln: 2 }, AIR)], ac: [pose({ ln: -8, f2: [74, 34], a2: 14, f1: [-4, 44], a1: -40, h1: [-6, -14, 12], h2: [18, -8, -8], mo: 1 }, AIR)], re: [pose({ f2: [36, 34] }, AIR)] },
  throw: { lim: 'W1', su: [G({ hx: 8, ln: 16, yw: 0, h1: [34, 2, 8], h2: [36, 6, -6] })], ac: [G({ hx: 2, hy: 62, ln: -26, yw: 74, h1: [-6, 26, 12], h2: [4, 30, -8], f1: [-26, 0], f2: [24, 0], mo: 1 })], re: [G({ hy: 60, ln: 30, h1: [22, -26, 10], h2: [30, -20, -8], f1: [-26, 0] })] },
  // specials
  knee: { lim: 'K1', su: [pose({ hy: 48, ln: 26, h1: [6, -14, 12], h2: [28, 0, -8] }, CR)], ac: [G({ hy: 84, hx: 6, ln: -14, yw: 0, f1: [18, 52, 6], a1: -60, k1: [1, .9, .1], f2: [-22, 14], a2: -60, h1: [2, 12, 14], h2: [20, 20, -6], mo: 1 })], re: [AIR] },
  elbow: { lim: 'E1', su: [pose({ hy: 40, ln: 34, yw: 64, h1: [0, -26, 14] }, CR)], ac: [G({ hy: 86, ln: -10, yw: -30, h1: [6, 22, 6], e1: [.9, 1, 0], h2: [4, -18, -12], f1: [-10, 26], f2: [12, 44], a1: -50, a2: -40, hd: -14, mo: 1 })], re: [AIR] },
  cast: { lim: 'W1', su: [G({ hy: 64, ln: -10, yw: 66, h1: [-14, 4, 14], h2: [-2, 8, -8], open: 1, wing: .9 }), G({ hy: 62, ln: -14, yw: 70, h1: [-18, 10, 14], h2: [-8, 16, -8], open: 1, wing: 1.1 })], ac: [G({ hy: 64, hx: 8, ln: 18, yw: -4, h1: [42, 2, 6], h2: [40, 8, -8], open: 1, f1: [-26, 0], f2: [30, 0], wing: -.2, mo: 1 })], re: [G({ hx: 4, ln: 12, yw: 20, h1: [28, -4, 8], h2: [32, 2, -8], open: 1 })] },
  spin: { lim: 'T1', tw: 1, su: [pose({ hy: 44, ln: 20, yw: 80, wing: 1 }, CR)], ac: [G({ hy: 88, ln: -12, yw: -40, f1: [48, 66, 4], a1: 30, f2: [-4, 18], a2: -60, h1: [-20, 8, 12], h2: [20, 26, -10], open: 1, wing: 1.2 }), G({ hy: 92, ln: 4, yw: 60, f1: [-34, 60, 4], a1: -30, f2: [6, 16], a2: -60, h1: [20, 14, 12], h2: [-14, 26, -10], open: 1, wing: .2 })], re: [pose({ wing: 1.1, open: 1 }, AIR)] },
  smash: { lim: 'tip', su: [G({ hy: 72, ln: -16, yw: 66, h1: [-4, 32, 14], h2: [16, 26, -4], club: [-.8, .8, .1] }), G({ hy: 74, ln: -20, yw: 70, h1: [-8, 36, 14], h2: [14, 30, -4], club: [-1, .5, .1] })], ac: [G({ hy: 54, hx: 10, ln: 40, yw: 0, h1: [34, -26, 10], h2: [34, -20, -4], club: [1, -.42, .1], f1: [-28, 0], f2: [32, 0], mo: 1 })], re: [G({ hy: 58, hx: 8, ln: 30, h1: [30, -22, 10], h2: [28, -14, -4], club: [1, -.2, .1], f1: [-26, 0], f2: [30, 0] })] },
  roll: { lim: 'T1', tw: 1, su: [pose({ hy: 44, ln: 30 }, CR)], ac: [0, -90, -180, -270].map(r => pose({ rot: r, hy: 44, ln: 40, hd: 24, f1: [14, 22], f2: [20, 26], h1: [16, -26, 10], h2: [20, -24, -6], a1: -20, a2: -20 })), re: [pose({ hy: 50, ln: 26 }, CR)] },
  flip: { lim: 'T1', su: [pose({ hy: 40, ln: 26 }, CR)], ac: [G({ hy: 72, rot: 70, ln: 6, f1: [30, 76, 6], a1: 10, f2: [10, 44], h1: [0, -30, 12], h2: [10, -34, -8], mo: 1 }), G({ hy: 84, rot: 170, ln: 20, f1: [24, 44, 6], f2: [6, 24], h1: [6, -26, 12], h2: [12, -30, -8] })], re: [pose({ rot: 300, ln: 30, hy: 70 }, AIR)] },
};
Object.assign(ANIM, {
  rise2: ANIM.elbow,
  wheavy: { lim: 'tip', su: [G({ hy: 65, ln: -8, yw: 70, h1: [-14, 12, 14], club: [-1, .7, .2] }), G({ hy: 64, ln: -12, yw: 74, h1: [-18, 16, 14], club: [-1, .3, .2] })], ac: [G({ hx: 10, hy: 62, ln: 24, yw: -24, h1: [36, -4, 8], club: [1, .12, .1], h2: [2, -16, -14], f1: [-26, 0], f2: [32, 0], mo: 1 })], re: [G({ hx: 7, hy: 64, ln: 18, yw: 0, h1: [30, -12, 8], club: [1, -.2, .1], f2: [28, 0] })] },
  wupper: { lim: 'tip', su: [pose({ hy: 42, ln: 30, yw: 60, h1: [-6, -34, 14], club: [-.9, -.3, .1] }, CR)], ac: [G({ hy: 74, hx: 8, ln: -4, yw: -10, h1: [26, 26, 8], club: [.5, 1, .1], h2: [6, -14, -12], mo: 1 })], re: [G({ hy: 72, h1: [18, 18, 10], club: [.1, 1, .1] })] },
  lunge: { lim: 'W1', su: [G({ hy: 58, ln: 4, yw: 74, h1: [-20, -8, 14], h2: [30, 0, -8], f1: [-26, 0], f2: [20, 0] }), G({ hy: 54, ln: 12, yw: 80, h1: [-24, -10, 14], h2: [30, -2, -8], f1: [-30, 0], f2: [22, 0] })], ac: [G({ hx: 12, hy: 56, ln: 30, yw: -44, h1: [64, 2, 0], e1: [0, -1, .4], h2: [-10, -20, -14], f1: [-46, 6], a1: -46, f2: [34, 0], mo: 1, wind: 1 })], re: [G({ hx: 8, hy: 60, ln: 20, yw: -10, h1: [36, -6, 6], h2: [6, -14, -12], f1: [-30, 0], f2: [32, 0] })] },
  tele: { lim: 'W1', su: [pose({ hy: 48, ln: 20, h1: [16, 6, 10], h2: [18, 8, -4], open: 1 }, CR), pose({ hy: 40, ln: 26, h1: [14, 4, 10], h2: [16, 6, -4] }, CR), G({ hy: 74, yw: 74, ln: -8, h1: [-10, 26, 14], h2: [24, 10, -8] })], ac: [G({ hy: 62, hx: 8, ln: 30, yw: -30, h1: [42, -14, 4], h2: [0, -16, -14], f1: [-26, 0], f2: [32, 0], mo: 1 })], re: [G({ hy: 64, hx: 5, ln: 18, yw: 6, h1: [28, -14, 8] })] },
  toss: { lim: 'W1', su: [G({ hy: 66, ln: -16, yw: 78, h1: [-26, 6, 14], h2: [30, 12, -8], f2: [24, 10], a2: 20 }), G({ hy: 66, ln: -20, yw: 82, h1: [-26, 16, 14], h2: [32, 14, -8], f2: [26, 14], a2: 24 })], ac: [G({ hy: 64, hx: 8, ln: 24, yw: -30, h1: [42, 10, 4], h2: [-8, -14, -14], open: 1, f1: [-28, 0], a1: -26, f2: [32, 0], mo: 1 })], re: [G({ hy: 64, hx: 5, ln: 18, yw: 0, h1: [30, -14, 8], f2: [28, 0] })] },
  tornado: { lim: 'T1', su: [pose({ hy: 50, ln: 14, yw: 88 }, CR)], ac: [[0, [46, 62, 6]], [120, [-30, 60, 6]], [240, [30, 64, -12]]].map(([y, f], i) => G({ hy: 82, oy: 6, ln: 6, yw: 40 - y, f1: f, a1: 20, f2: [i - 2, 14], a2: -50, h1: [22 - i * 18, -4, 14], h2: [-16 + i * 16, 4, -14], mo: 1, wind: 1 })), re: [pose({ hy: 48, ln: 20 }, CR)] },
  parry: { su: [G({ hy: 60, ln: 4, yw: 60, h1: [16, 4, 14], h2: [30, 10, -8], open: 1, f1: [-26, 0], f2: [24, 0] })], ac: [G({ hy: 58, ln: 0, yw: 64, h1: [20, 12, 14], h2: [34, -10, -8], open: 1, f1: [-28, 0], f2: [26, 0] }), G({ hy: 58, ln: 0, yw: 64, h1: [22, -10, 14], h2: [32, 14, -8], open: 1, f1: [-28, 0], f2: [26, 0] })], re: [G({ hy: 64 })] },
  beam: { su: [G({ hy: 58, ln: -8, yw: 84, h1: [-24, -22, 14], h2: [-16, -20, 6], open: 1, f1: [-28, 0], f2: [24, 0], wind: .4 }), G({ hy: 56, ln: -12, yw: 88, h1: [-28, -24, 14], h2: [-20, -22, 8], open: 1, f1: [-30, 0], f2: [24, 0], wind: .7 })], ac: [G({ hx: 4, hy: 56, ln: 14, yw: 6, h1: [42, 0, 8], h2: [42, 4, -8], open: 1, f1: [-34, 0], f2: [28, 0], mo: 1, wind: 1 }), G({ hx: 3, hy: 55, ln: 12, yw: 6, h1: [41, -1, 8], h2: [41, 3, -8], open: 1, f1: [-34, 0], f2: [28, 0], mo: 1, wind: .9 })], re: [G({ hy: 62, ln: 14, h1: [28, -12, 10], h2: [32, -6, -8] })] },
});
delete ANIM.elbow;
// how a fighter stands
const STANCE = {
  box: ['นักชก', {}], muay: ['มวยไทย', { hy: 74, ln: 1, h1: [13, 1, 14], h2: [23, 7, -7], f1: [-13, 0], f2: [14, 0] }], kara: ['คาราเต้', { hy: 58, ln: 0, yw: 64, h1: [-6, -24, 18], h2: [32, -10, -8], f1: [-30, 0], f2: [27, 0] }],
  ninja: ['นินจา', { hy: 54, ln: 30, h1: [-18, -10, 18], h2: [24, -12, -8], open: .6, f1: [-32, 0], f2: [22, 0], hd: 14 }], brute: ['จอมพลัง', { hy: 66, ln: 22, h1: [18, -32, 24], h2: [30, -30, -16], f1: [-25, 0], f2: [25, 0], hd: 12 }],
  mage: ['จอมเวท', { hy: 75, ln: 1, h1: [20, -20, 18], h2: [32, 4, -8], open: .8, f1: [-9, 0], f2: [11, 0], club: [.15, 1, .2] }], cool: ['ยืนเท่', { hy: 76, ln: -5, h1: [3, -44, 13], h2: [5, -44, -11], f1: [-11, 0], f2: [12, 0], hd: 4 }], sword: ['ถือดาบ', { hy: 67, ln: 6, h1: [18, -20, 13], h2: [24, -18, -3], club: [.55, 1, .15], f1: [-23, 0], f2: [21, 0] }],
  beast: ['สัตว์ร้าย', { hy: 52, ln: 40, h1: [26, -36, 20], h2: [36, -28, -14], open: .4, f1: [-26, 0], f2: [20, 0], hd: 30 }], float: ['ลอยตัว', { hy: 78, oy: 8, ln: 4, h1: [2, -28, 24], h2: [26, -22, -18], open: 1, f1: [-12, 2], f2: [4, 8], a1: -50, a2: -40 }],
};
// looping shows for the select screen, the menu and the win pose
const wv = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n * Math.PI * 2, i / n));
const SHOW = {
  shadow: ['ชกลม', () => [G({}), G({ yw: 66, hx: 4, h2: [60, 4, -4] }), G({}), G({ yw: 68, hx: 5, h2: [62, 6, -4] }), G({ hx: 6, ln: 16, yw: -30, h1: [58, 2, 2], h2: [8, -8, -12] }), G({ ln: 4 }), G({ hy: 60, ln: 14 }), G({ hy: 75, hx: 6, ln: -4, yw: -16, h1: [22, 30, 4], h2: [8, -14, -12] })], 1, 4],
  power: ['รวมพลัง', () => wv(8, (a, t) => t < .6 ? G({ hy: 58 + Math.sin(a * 6) * .8, ln: 6, h1: [14, -26, 24], h2: [26, -24, -18], f1: [-26, 0], f2: [26, 0], mo: 1, wind: .4 }) : G({ hy: 70, ln: -10, hd: -16, h1: [-16, 6, 26], h2: [36, 10, -20], f1: [-24, 0], f2: [24, 0], mo: 1, wind: 1, wing: 1.2, open: 0 })), 0, 6],
  dance: ['เต้น', () => wv(8, a => G({ hx: Math.sin(a) * 9, hy: 68 + Math.cos(a * 2) * 4, ln: Math.sin(a) * 9, yw: 60 + Math.sin(a) * 26, hd: Math.sin(a) * 10, h1: [8 - Math.sin(a) * 14, -4 + Math.sin(a) * 24, 18], h2: [20 - Math.sin(a) * 10, -4 - Math.sin(a) * 24, -14], f1: [-16, Math.max(0, Math.sin(a)) * 8], f2: [16, Math.max(0, -Math.sin(a)) * 8], open: .6 })), 0, 5],
  flex: ['เบ่งกล้าม', () => [G({ hy: 74, ln: 0, yw: 74, h1: [-18, 14, 6], h2: [26, 14, -4], e1: [-1, -.1, 1], e2: [1, -.1, -.4], f1: [-14, 0], f2: [15, 0] }), G({ hy: 72, ln: 3, yw: 80, h1: [-12, 20, 6], h2: [20, 20, -4], e1: [-1, -.1, 1], e2: [1, -.1, -.4], f1: [-14, 0], f2: [15, 0], mo: 1 }), G({ hy: 66, ln: 20, yw: 66, h1: [16, -34, 18], h2: [24, -34, 4], f1: [-20, 0], f2: [18, 0], mo: 1 }), G({ hy: 66, ln: 22, yw: 62, h1: [18, -36, 18], h2: [24, -36, 6], f1: [-20, 0], f2: [18, 0], mo: 1 })], 2, 5],
  point: ['ชี้ท้า', () => [G({ hy: 74, ln: 0, h1: [2, -40, 14], h2: [10, -30, -10], f1: [-12, 0], f2: [13, 0] }), G({ hy: 74, ln: 4, yw: 58, h1: [2, -40, 14], h2: [58, 2, 8], f1: [-12, 0], f2: [15, 0], mo: 1 }), G({ hy: 73, ln: 6, yw: 60, h1: [2, -40, 14], h2: [60, 4, 8], f1: [-12, 0], f2: [15, 0], mo: 1 }), G({ hy: 74, ln: 2, h1: [2, -40, 14], h2: [22, -8, -6], f1: [-12, 0], f2: [13, 0] })], 2, 5],
  taunt: ['กวักมือ', () => [G({ hy: 72, h2: [44, -8, 4], h1: [-4, -30, 16], open: .2 }), G({ hy: 72, h2: [36, 2, 4], h1: [-4, -30, 16], open: 1.6 }), G({ hy: 71, h2: [44, -8, 4], h1: [-4, -30, 16], open: .2 }), G({ hy: 72, h2: [36, 2, 4], h1: [-4, -30, 16], open: 1.6 })], 1, 5],
  kicks: ['เตะโชว์', () => [G({}), G({ hy: 71, ln: -4, yw: 30, f1: [8, 34], a1: 10 }), G({ hy: 74, hx: 4, ln: -24, yw: 4, f1: [80, 100, 4], a1: 50, f2: [2, 0], h1: [-8, -18, 14], k1: [.3, 1, .2] }), G({ hy: 74, hx: 4, ln: -28, yw: 0, f1: [70, 124, 4], a1: 60, f2: [2, 0], h1: [-8, -18, 14], k1: [.3, 1, .2] }), G({ hy: 72, ln: -8, yw: 20, f1: [30, 44], a1: 20, f2: [6, 0] })], 1, 5],
  spin: ['หมุนโชว์ตัว', () => wv(16, (a, t) => G({ hy: 74, ln: 0, yw: 50 + t * 360, fy: t * 200 - (t > .5 ? 200 : 0), h1: [Math.sin(a + 2) * 24, -24, Math.cos(a + 2) * 24], h2: [Math.sin(a - 1) * 24, -24, Math.cos(a - 1) * 24], f1: [-8 * Math.cos(a), 0, 9 * Math.cos(a)], f2: [8 * Math.cos(a), 0, -9 * Math.cos(a)] })), 0, 5],
  wave: ['โบกมือ', () => wv(8, a => G({ hy: 74, ln: -2, yw: 64, h2: [30 + Math.sin(a * 2) * 9, 26, -2], h1: [4, -36, 16], e2: [1, -1, -.2], open: 1, f1: [-11, 0], f2: [12, 0], mo: 1 })), 0, 5],
  bow: ['โค้งคำนับ', () => [G({ hy: 74, ln: 0, h1: [-6, -44, 24], h2: [6, -44, -20], f1: [-7, 0], f2: [7, 0] }), G({ hy: 73, hx: -4, ln: 40, hd: 20, h1: [-2, -44, 24], h2: [8, -44, -20], f1: [-7, 0], f2: [7, 0] }), G({ hy: 73, hx: -5, ln: 46, hd: 22, h1: [-2, -44, 24], h2: [8, -44, -20], f1: [-7, 0], f2: [7, 0] })], 2, 6],
  twirl: ['ควงอาวุธ', () => wv(12, a => G({ hy: 71, ln: 2, h1: [26 + Math.cos(a) * 5, -6 + Math.sin(a) * 6, 14], h2: [10, -26, -10], club: [Math.cos(-a), Math.sin(-a), .2], open: 0 })), 0, 4],
  float: ['ลอยตัว', () => wv(10, a => G({ hy: 78, oy: 14 + Math.sin(a) * 5, ln: 2 + Math.sin(a) * 3, h1: [-6, -22 + Math.sin(a + 1) * 4, 26], h2: [32, -18 + Math.sin(a + 2) * 4, -18], open: 1, f1: [-12, 2 + Math.sin(a) * 2], f2: [4, 10 + Math.sin(a + 1) * 3], a1: -50, a2: -40, wing: .7 + Math.sin(a) * .5, wind: .3 })), 0, 6],
  laugh: ['หัวเราะ', () => wv(6, a => G({ hy: 73 + Math.sin(a * 2) * 1.5, ln: -10 + Math.sin(a * 2) * 3, hd: -18, h1: [2, -40, 18], h2: [10, -40, -14], e1: [-1, 0, 1], e2: [1, 0, -1], f1: [-15, 0], f2: [16, 0], mo: 1 })), 0, 5],
  calm: ['ยืนหายใจ', null, 0, 7],
  cheer: ['ชูแขนฉลอง', () => [G({ hy: 66, ln: 6, h1: [4, -24, 18], h2: [20, -20, -12], f1: [-13, 0], f2: [13, 0] }), G({ hy: 76, oy: 8, ln: -6, hd: -10, h1: [-10, 40, 10], h2: [24, 40, -8], e1: [-1, .3, 1], e2: [1, .3, -1], f1: [-13, 4], f2: [13, 4], a1: -30, a2: -30, mo: 1, wing: 1.2, club: [0, 1, 0] }), G({ hy: 72, ln: -6, hd: -10, h1: [-8, 38, 10], h2: [22, 38, -8], e1: [-1, .3, 1], e2: [1, .3, -1], f1: [-13, 0], f2: [13, 0], mo: 1, club: [0, 1, 0] })], 1, 6],
};
// every animation a fighter has: name shown, group, and whether it strikes
const LISTING = [['idle', 'ยืนพร้อมสู้', 0], ['walk', 'เดิน', 0], ['dash', 'พุ่งตัว', 0], ['dodge', 'พุ่งหลบไปหน้า (Shift)', 0], ['back', 'พุ่งหลบถอยหลัง', 0], ['crouch', 'ย่อ', 0], ['up', 'กระโดดขึ้น', 0], ['down', 'กำลังตก', 0], ['jab', 'โจมตีเบา', 1], ['kick', 'เตะ', 1], ['heavy', 'โจมตีหนัก', 1], ['cjab', 'ย่อโจมตี', 1], ['ckick', 'ย่อเตะ', 1], ['sweep', 'กวาดขา', 1], ['upper', 'งัดลอย', 1], ['jpunch', 'กระโดดโจมตี', 1], ['jkick', 'กระโดดเตะ', 1], ['throw', 'จับทุ่ม', 1], ['s0', 'สกิล 1', 2], ['s1', 'สกิล 2', 2], ['s2', 'สกิล 3', 2], ['x', 'ไม้ตาย', 2], ['guard', 'ป้องกัน', 3], ['cguard', 'ย่อป้องกัน', 3], ['hurt', 'โดนตีบน', 3], ['gut', 'โดนตีท้อง', 3], ['churt', 'โดนตีตอนย่อ', 3], ['fly', 'กระเด็น', 3], ['lie', 'นอนล้ม', 3], ['rise', 'ลุกขึ้น', 3], ['avatar', 'หน้าเลือกตัวละคร', 4], ['ready', 'เปิดตัว', 4], ['win', 'ชนะ', 4]];
const tween = (K, n, loop) => { const o = []; K.forEach((p, i) => { o.push(p); if (n && (loop || i < K.length - 1)) for (let j = 1; j <= n; j++) o.push(mixPose(p, K[(i + 1) % K.length], j / (n + 1))); }); return o; };
function showFrames(D, id) { const s = SHOW[id]; if (!s || !s[1]) return { f: baseAnim(D, 'idle').f, sp: 7, loop: 1 }; return { f: tween(s[1](), s[2], 1), sp: s[3], loop: 1 }; }
const SKILL_ANIM = { preach: 'beam', awaken: 'cast', lecture: 'smash', truth: 'smash', flurry: 'beam', mirage: 'cast', hums: 'cast', symph: 'smash', rap: 'beam', boombap: 'smash', kalm: 'cast', cypher: 'smash', curse: 'beam', dome: 'smash', callup: 'cast', opening: 'smash', pyprint: 'cast', pyloop: 'beam', pysnake: 'smash', king: 'smash', setup: 'beam', typing: 'cast', redo: 'lunge', exam: 'smash', flow: 'parry', stick: 'lunge', turn: 'parry', rule: 'smash', hug: 'throw', gum: 'cast', stiff: 'lunge', goo: 'smash', saw: 'tornado', wire: 'cast', mist: 'cast', cold: 'smash', slash: 'tornado', needle: 'lunge', snare: 'cast', room: 'smash', takraw: 'flip', rod: 'cast', fix: 'smash', rig: 'kick', shh: 'beam', boom: 'lunge', word: 'cast', noise: 'beam', mind: 'cast', rewind: 'parry', decoy: 'toss', unmask: 'heavy', knight: 'knee', pawn: 'cast', castle: 'tele', mate: 'smash', drink: 'parry', takes: 'tornado', muse: 'parry', promo: 'cast', sac: 'toss', steed: 'lunge', saucer: 'tele', dare: 'parry', abduct: 'cast', flail: 'lunge', scan: 'cast', joke: 'smash', bricks: 'cast', hurl: 'toss', tantrum: 'smash', blitz: 'lunge', trap: 'smash', blackout: 'heavy', ego: 'parry', copy: 'cast', cage: 'cast', trade: 'parry', wall: 'cast', shock: 'smash', shot: 'cast', quake: 'smash', knee: 'knee', rise: 'rise2', spin: 'spin', flip: 'flip', roll: 'roll', lunge: 'lunge', tele: 'tele', bomb: 'toss', tornado: 'tornado', parry: 'parry', beam: 'beam', volley: 'cast', rush: null };
// the animation before the player changes it: {f: poses, hf..he: contact frames, sp: ticks a frame, loop}
function baseAnim(D, n) {
  const S = STANCE[D.stance][1], st = p => ({ ...p, ...S });
  if (n === 'idle') return { f: tween([0, -2, -3, -1].map(d => { const p = st(POSE0); return { ...p, hy: p.hy + d, ln: p.ln - d * .6, h1: [p.h1[0], p.h1[1] + d * .8, p.h1[2]], h2: [p.h2[0] - d * .3, p.h2[1] + d * .8, p.h2[2]], oy: p.oy + (D.stance === 'float' ? d * -1.6 : 0) }; }), 1, 1), sp: 7, loop: 1 };
  if (n === 'walk') return { f: tween(ANIM.walk.k.map(p => { const o = { ...p }; for (const k of ['h1', 'h2', 'ln', 'open', 'club', 'hd', 'oy']) if (k in S) o[k] = S[k]; if (S.hy) o.hy = p.hy + (S.hy - 70) * .7; return o; }), 1, 1), sp: 5, loop: 1 };
  if (n === 'avatar') return showFrames(D, D.av); if (n === 'win') return { ...showFrames(D, D.wn) };
  if (n === 'ready') return { f: tween([st(POSE0), G({ hy: 58, ln: 16, h1: [8, -34, 22], h2: [24, -30, -14], f1: [-24, 0], f2: [24, 0], wind: .5 }), G({ hy: 74, ln: -8, hd: -8, h1: [-14, -8, 24], h2: [36, 4, -16], f1: [-20, 0], f2: [20, 0], mo: 1, wind: 1, wing: 1.1 }), st(POSE0)], 1, 0), sp: 7 };
  let a = n; const w = armed(D);
  if (/^s\d$/.test(n)) a = SKILL_ANIM[D.sk[+n[1]]]; else if (n === 'x') a = SKILL_ANIM[D.ult] || 'heavy';
  if (w && a === 'heavy') a = 'wheavy'; if (w && a === 'upper') a = 'wupper';
  const A = ANIM[a] || ANIM.jab;
  if (A.k) return { f: tween(A.k, A.tw ? 1 : 0, A.loop), sp: 6, loop: A.loop };
  return { f: [...A.su, ...A.ac, ...A.re], hf: A.su.length, he: A.su.length + A.ac.length - 1, lim: A.lim, sp: 5 };
}
function animOf(D, n) {
  const c = D._an || (D._an = {}); if (c[n]) return c[n];
  const b = baseAnim(D, n), u = D.anims[n]; if (!u) return c[n] = b;
  return c[n] = { ...b, f: u.f.map(q => ({ ...POSE0, ...q.p })), px: u.f.map(q => q.x || ''), hf: b.hf === undefined ? undefined : clamp(u.hf ?? b.hf, 0, u.f.length - 1), he: b.hf === undefined ? undefined : clamp(u.he ?? u.hf ?? b.he, u.hf ?? 0, u.f.length - 1), sp: u.sp || b.sp, lim: u.lim === '' ? '' : u.lim || b.lim };
}

// ---- painted pixels: 12-bit colour runs, "colour*count" in base 36 ---------------------
const PW = 200, PH = 200, POX = 95, POY = 176, CUT = 4097;
const c12 = h => { const c = hex(h); return ((c[0] >> 4) << 8 | (c[1] >> 4) << 4 | c[2] >> 4) + 1; };
const u12 = v => { v--; const r = v >> 8 & 15, g = v >> 4 & 15, b = v & 15; return pack(r * 17, g * 17, b * 17); };
const hex12 = v => { v--; return '#' + [v >> 8 & 15, v >> 4 & 15, v & 15].map(x => x.toString(16).repeat(2)).join(''); };
function encPx(d) { const o = []; let i = 0; while (i < d.length) { let j = i; while (j < d.length && d[j] === d[i]) j++; o.push(d[i].toString(36) + '*' + (j - i).toString(36)); i = j; } return o.length === 1 && o[0][0] === '0' ? '' : o.join(','); }
const pxCache = new Map();
function decPx(s, n) { const k = n + s; let d = pxCache.get(k); if (d) return d; d = new Uint16Array(n); let i = 0; for (const r of s.split(',')) { const [c, m] = r.split('*'), v = parseInt(c, 36) | 0, e = Math.min(n, i + (parseInt(m, 36) | 0)); if (v > 0 && v <= CUT) d.fill(v, i, e); i = e; if (i >= n) break; } if (pxCache.size > 400) pxCache.clear(); pxCache.set(k, d); return d; }
const PS = 24, BONES = { head: 'หัว', chest: 'อก', back: 'หลัง', hip: 'สะโพก', arm1: 'ไหล่ใกล้', arm2: 'ไหล่ไกล', hand1: 'มือใกล้', hand2: 'มือไกล', foot1: 'เท้าใกล้', foot2: 'เท้าไกล' };
const flatMat = {}; const matOf = v => flatMat[v] || (flatMat[v] = { r: new Array(7).fill(u12(v)) });

// ---- colours ----------------------------------------------------------------------------
const matCache = new Map();
function materials(D, pal) {
  const key = D.key + '/' + pal; let M = matCache.get(key); if (M) return M;
  const P = D.pal[pal] || D.pal[0], base = { white: '#f6f0e6', dark: '#241426', dark2: '#54382c', mouth: '#7a1626', ...PAL0, ...P }; base.pale = base.p; base.lip = base.lip || '#c8404f'; M = {};
  for (const k in base) if (/^#[0-9a-f]{6}$/i.test(base[k])) M[k] = { r: ramp(base[k], k === 'm' ? 1.35 : k === 'skin' ? 1.02 : 1.05), metal: k === 'm' || k === 'g' };
  if (matCache.size > 90) matCache.clear(); matCache.set(key, M); return M;
}

// ---- renderer -------------------------------------------------------------------------------
const LIGHT = V.norm([.38, .74, .56]), OUT = pack(24, 10, 28), RW = 420, RH = 400;
let zb = null, gb, tb, mb;
function renderFrame(D, pal, p, scale = 1, trail = null, opt = {}) {
  const w = opt.w || RW, h = opt.h || RH, ox = opt.ox ?? w >> 1, oy = opt.oy ?? h - 70, B = D.B, S = scale * B.sc, M = materials(D, pal);
  if (!zb || zb.length < w * h) { zb = new Float32Array(w * h); gb = new Uint8Array(w * h); tb = new Uint8Array(w * h); mb = new Array(w * h); }
  zb.fill(-1e9); gb.fill(0); p = { ...POSE0, ...p };
  const s = joints(B, p), cr = Math.cos(rad(p.rot)), sr = Math.sin(rad(p.rot)), hx = p.hx, hy = p.hy;
  const xf = v => { const x = v[0] - hx, y = v[1] - hy; return [ox + (hx + x * cr - y * sr + p.ox) * S, oy - (hy + x * sr + y * cr + p.oy) * S, v[2] * S]; };
  const lx = LIGHT[0], ly = LIGHT[1], lz = LIGHT[2];
  const cap = (a, b, ra, rb, m, g, e) => {
    if (!m) return;
    const A = xf(a), Q = xf(b); ra = Math.max(.75, ra * S); rb = Math.max(.6, rb * S);
    const rm = Math.max(ra, rb), x0 = Math.max(0, Math.floor(Math.min(A[0], Q[0]) - rm)), x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], Q[0]) + rm)), y0 = Math.max(0, Math.floor(Math.min(A[1], Q[1]) - rm)), y1 = Math.min(h - 1, Math.ceil(Math.max(A[1], Q[1]) + rm));
    const dx = Q[0] - A[0], dy = Q[1] - A[1], L = dx * dx + dy * dy, zk = (e && e.z) || 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + .5 - A[0], py = y + .5 - A[1];
      let t = L < .5 ? (Q[2] > A[2] ? 1 : 0) : (px * dx + py * dy) / L; if (e && e.cut && (t > 1 || (e.cut > 1 && t < 0)) && L > 3) continue; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const r = ra + (rb - ra) * t, qx = px - dx * t, qy = py - dy * t, d = qx * qx + qy * qy; if (d > r * r) continue;
      const nz = Math.sqrt(1 - d / (r * r)), z = A[2] + (Q[2] - A[2]) * t + nz * r * zk, i = y * w + x; if (z <= zb[i]) continue;
      const nx = qx / r, ny = -qy / r; let l = nx * lx + ny * ly + nz * lz, tone, mat = m;
      if (e && e.t2 && t > e.t2) mat = e.m2;
      if (e && e.m3 && ((t * e.st * 2) | 0) & 1) mat = e.m3;
      if (mat.metal) { const sp = Math.pow(Math.max(0, l), 5); l = l * .72 + sp * .62 - .06; }
      tone = l < -.28 ? 0 : l < .06 ? 1 : l < .36 ? 2 : l < .7 ? 3 : l < .9 ? 4 : 5;
      if (nx < -.55 && ny > -.35 && nz < .62 && tone < 3) tone = Math.min(4, tone + 2);
      if (e) {
        if (e.st && !e.m3 && ((t * e.st * 2) | 0) & 1) tone = Math.max(0, tone - 1);
        if (e.fold && t > .25 && Math.abs(((nx * 2.6 + 9) % 1) - .5) < .16) tone = Math.max(0, tone - 1);
        if (e.dia && mat === m) { const u = Math.sqrt(L) * t / (4.5 * S), v = nx * r / (4.5 * S); if (Math.abs((u + v + 40) % 2 - 1) < .22 || Math.abs((u - v + 40) % 2 - 1) < .22) tone = Math.min(6, tone + 1); }
        if (e.flat !== undefined) tone = e.flat; if (e.spec && l > .8) tone = 6;
      }
      zb[i] = z; gb[i] = g; tb[i] = tone; mb[i] = mat;
    }
  };
  dress(D, s, cap, M, opt.only);
  const ART_ = D.art && !opt.only, ol = !ART_ || D.art.ol;
  if (ART_) drawArt(D, s, p, S, xf, w, h, (x, y, z, g, m) => { const i = y * w + x; if (z <= zb[i]) return; zb[i] = z; gb[i] = g; tb[i] = 3; mb[i] = m; });
  // pieces the player drew, each pinned to a bone
  D.pieces.forEach((q, n) => {
    if (!q.px || opt.only) return; const d = decPx(q.px, PS * PS), o = { head: [s.C, s.Uf, s.Ff], chest: [off(s.N, s.F, s.U, s.R, B.ch * .4, -14, 0), s.U, s.F], back: [off(s.N, s.F, s.U, s.R, -B.ch, -12, 0), s.U, s.F], hip: [s.H, s.Uh, s.Fh], arm1: [s.S1, V.norm(V.sub(s.S1, s.E1)), s.F], arm2: [s.S2, V.norm(V.sub(s.S2, s.E2)), s.F], hand1: [s.W1, V.norm(V.sub(s.W1, s.E1)), s.F], hand2: [s.W2, V.norm(V.sub(s.W2, s.E2)), s.F], foot1: [s.A1, V.norm(V.sub(s.K1, s.A1)), s.F], foot2: [s.A2, V.norm(V.sub(s.K2, s.A2)), s.F] }[q.b] || [s.C, s.Uf, s.Ff];
    const a = xf(o[0]), b = xf(V.add(o[0], o[1], 10)), an = Math.atan2(b[0] - a[0], a[1] - b[1]) + rad(q.r), ca = Math.cos(an), sa = Math.sin(an), k = q.s * S, z = a[2] + (q.z > 0 ? 34 : -34) * S;
    const an0 = an - rad(q.r), cx = a[0] + (q.x * Math.cos(an0) + q.y * Math.sin(an0)) * S, cy = a[1] + (q.x * Math.sin(an0) - q.y * Math.cos(an0)) * S, R = PS * .71 * k + 1;
    for (let y = Math.max(0, cy - R | 0); y < Math.min(h, cy + R); y++) for (let x = Math.max(0, cx - R | 0); x < Math.min(w, cx + R); x++) { const ux = x + .5 - cx, uy = y + .5 - cy, tx = Math.floor((ux * ca + uy * sa) / k + PS / 2), ty = Math.floor((-ux * sa + uy * ca) / k + PS / 2); if (tx < 0 || ty < 0 || tx >= PS || ty >= PS) continue; const v = d[ty * PS + tx], i = y * w + x; if (!v || v === CUT || z <= zb[i]) continue; zb[i] = z; gb[i] = 120 + n; tb[i] = 3; mb[i] = matOf(v); }
  });
  const pix = new Pix(w, h), O = pix.d, gap = 3.2 * S;
  if (trail) drawTrail(pix, trail, S, ox, oy);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!gb[i]) { const e = Math.max(x ? gb[i - 1] : 0, x < w - 1 ? gb[i + 1] : 0, y ? gb[i - w] : 0, y < h - 1 ? gb[i + w] : 0); if (e && (ol || e < 140)) O[i] = OUT; continue; }
    let tn = tb[i]; const z = zb[i], g = gb[i];
    if (g < 120) for (const j of [i - 1, i + 1, i - w, i + w]) if (gb[j] && gb[j] !== g && zb[j] - z > gap) { tn = Math.min(tn, zb[j] - z > gap * 2.2 ? 0 : 1); if (zb[j] - z > gap * 3.2) tn = -1; break; }
    O[i] = tn < 0 ? OUT : mb[i].r[tn];
  }
  if (opt.px) { const d = decPx(opt.px, PW * PH), q = scale; for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const v = d[y * PW + x]; if (!v) continue; const X = Math.round(ox + (x - POX) * q), Y = Math.round(oy + (y - POY) * q), n = Math.max(1, Math.ceil(q)); for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) pix.set(X + a, Y + b, v === CUT ? 0 : u12(v)); } }
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (O[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) { x0 = y0 = 0; x1 = y1 = 1; }
  const cw = x1 - x0 + 1, chh = y1 - y0 + 1, out = new Pix(cw, chh);
  for (let y = 0; y < chh; y++) out.d.set(O.subarray((y + y0) * w + x0, (y + y0) * w + x0 + cw), y * cw);
  return { img: out.canvas(), ax: ox - x0, ay: oy - y0, x0, y0, s, xf };
}
function drawTrail(pix, tr, S, ox, oy) {
  const n = tr.pts.length;
  for (let k = 0; k < n - 1; k++) { const a = tr.pts[k], b = tr.pts[k + 1], age = k / (n - 1), f = v => [ox + v[0] * S, oy - v[1] * S], c = tr.cols[Math.min(tr.cols.length - 1, (age * tr.cols.length) | 0)];
    pix.poly([f(a.tip), f(b.tip), f(V.mix(b.mid, b.tip, .5 * (1 - age))), f(V.mix(a.mid, a.tip, .5 * (1 - age)))], (x, y) => age * 1.25 + .1 > BAYER[(y & 3) * 4 + (x & 3)] ? c : pix.get(x, y)); }
}
const LIMBS = { '': 'ไม่มี', W1: 'มือใกล้', W2: 'มือไกล', E1: 'ศอก', K1: 'เข่า', T1: 'เท้าใกล้', T2: 'เท้าไกล', tip: 'อาวุธ' };
function sweepOf(D, from, to, lim) {
  if (!lim || !(lim in LIMBS)) return null; const pts = [], M = D._no || (D._no = materials(D, 0)), r = ramp(D.pal[0].f || PAL0.f), cols = [r[3], r[5], packHex('#fffbe8')];
  const spin = (p, v) => { const c = Math.cos(rad(p.rot)), s = Math.sin(rad(p.rot)), x = v[0] - p.hx, y = v[1] - p.hy; return [p.hx + x * c - y * s + p.ox, p.hy + x * s + y * c + p.oy, 0]; };
  for (let i = 0; i <= 10; i++) { const p = mixPose({ ...POSE0, ...from }, { ...POSE0, ...to }, i / 10), s = joints(D.B, p); if (lim === 'tip') dress(D, s, () => { }, M); pts.push({ tip: spin(p, s[lim]), mid: spin(p, s[{ W1: 'E1', W2: 'E2', T1: 'K1', T2: 'K2', E1: 'S1', K1: 'J1', tip: 'W1' }[lim]]) }); }
  return { pts, cols };
}
// sprites are drawn the first time they are needed, then kept
const sheets = new Map();
function sprite(D, pal, n, i, trail) {
  if (D.sheet) { const A = animOf(D, n); return sheetPic(D, pal, A.f[clamp(i | 0, 0, A.f.length - 1)], 1); }
  const key = D.key + '/' + pal; let S = sheets.get(key); if (!S) { if (sheets.size > 14) { const o = sheets.keys().next().value; sheets.delete(o); } sheets.set(key, S = {}); }
  const A = animOf(D, n); i = clamp(i | 0, 0, A.f.length - 1); const tr = trail && A.lim && i > 0, k = n + i + (tr ? 't' : ''); if (S[k]) return S[k];
  const p = A.f[i]; return S[k] = renderFrame(D, pal, { ...p, ph: A.loop ? i / A.f.length : .1 + i * .13, wind: Math.max(p.wind || 0, A.hf !== undefined && i >= A.hf && i <= A.he ? 1 : 0) }, 1, tr ? sweepOf(D, A.f[i - 1], p, A.lim) : null, { px: A.px && A.px[i] });
}
const dropSprites = key => { for (const k of [...sheets.keys()]) if (k.startsWith(key + '/')) sheets.delete(k); };

// ---- fighter data: checked and clamped, whoever wrote it --------------------------------------
const num = (v, a, b, d) => Number.isFinite(v) ? clamp(v, a, b) : d;
const str = (v, n, d = '') => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, '').slice(0, n) : d;
const pick = (v, o, d) => typeof v === 'string' && Object.prototype.hasOwnProperty.call(o, v) ? v : d;
const PLIM = { hx: 90, hy: 170, ln: 180, yw: 720, hd: 120, rot: 720, ox: 90, oy: 130, a1: 180, a2: 180, open: 2, mo: 1, wing: 2, wind: 1, fy: 360, blink: 1 }, PARR = { h1: 3, h2: 3, f1: 3, f2: 3, e1: 3, e2: 3, k1: 3, k2: 3, club: 3 };
const r1 = v => Math.round(v * 10) / 10;
function cleanPose(p) { const o = {}; p = p && typeof p === 'object' ? p : {}; for (const k in PLIM) if (Number.isFinite(p[k]) && p[k] !== POSE0[k]) o[k] = r1(clamp(p[k], -PLIM[k], PLIM[k])); for (const k in PARR) if (Array.isArray(p[k]) && p[k].length >= 2 && p[k].slice(0, 3).every(Number.isFinite)) { const v = p[k].slice(0, 3).map(x => Math.round(clamp(x, -160, 160) * 100) / 100); if (v.join() !== POSE0[k].join()) o[k] = v; } return o; }
const cleanPx = (s, max) => typeof s === 'string' && s.length <= max && /^[0-9a-z*,]*$/.test(s) ? s : '';
const COVER0 = { bg: 'rays', c1: '#f5b81f', c2: '#e8452c', an: 'avatar', fr: 0, z: 1.5, x: 0, y: 0, rot: 0, flip: 0, bd: 'thick', bc: '#141433', txt: 1, tc: '#ffffff', st: [], px: '' };
const hexOr = (v, d) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d;
function cleanDef(r) {
  r = r && typeof r === 'object' ? r : {}; const D = { v: 1, name: str(r.name, 14, 'นักสู้ใหม่') || 'นักสู้ใหม่', title: str(r.title, 28, ''), say: str(r.say, 60, ''), body: {}, look: {}, pal: [], stats: [], sk: [], skn: [], anims: {}, pieces: [], art: null };
  const rb = r.body || {}; for (const [k, , a, b] of BODY) D.body[k] = num(rb[k], a, b, BODY0[k]); D.body.fem = rb.fem ? 1 : 0;
  D.body.fa = Math.round((D.body.ua - 1) * 10) / 10; D.B = { ...BODY0, ...D.body, hw: clamp(D.body.hip * .68, 5, 12) };
  const rl = r.look || {}; for (const k of SLOTS) D.look[k] = pick(rl[k], PARTS[k].list, Object.keys(PARTS[k].list)[0]);
  for (const i of [0, 1]) { const o = {}, q = (r.pal && r.pal[i]) || (i ? D.pal[0] : {}) || {}; for (const [k] of COLS) o[k] = hexOr(q[k], i ? D.pal[0][k] : PAL0[k]); D.pal.push(o); }
  let left = 12; for (let i = 0; i < 4; i++) { const v = Math.round(num((r.stats || [])[i], 1, 5, 3)); D.stats.push(v); } while (D.stats.reduce((a, b) => a + b) > 12) { const i = D.stats.indexOf(Math.max(...D.stats)); D.stats[i]--; }
  const all = Object.keys(SKILL_INFO); for (let i = 0; i < 3; i++) { let k = pick((r.sk || [])[i], SKILL_INFO, all[i]); if (D.sk.includes(k)) k = all.find(q => !D.sk.includes(q)); D.sk.push(k); }
  D.ult = pick(r.ult, ULT_INFO, 'rush'); for (let i = 0; i < 4; i++) D.skn.push(str((r.skn || [])[i], 20, '')); D.shot = pick(r.shot, SHOT_LOOK, 'ball');
  D.stance = pick(r.stance, STANCE, 'box'); D.av = pick(r.av, SHOW, 'shadow'); D.wn = pick(r.wn, SHOW, 'cheer');
  const ra = r.anims || {}; let budget = 700000; for (const [n] of LISTING) { const a = ra[n]; if (!a || !Array.isArray(a.f) || !a.f.length) continue; const o = { f: a.f.slice(0, 24).map(q => { const e = { p: cleanPose(q && q.p) }, x = cleanPx(q && q.x, Math.min(60000, budget)); if (x) { e.x = x; budget -= x.length; } return e; }) }; if (Number.isInteger(a.hf)) o.hf = clamp(a.hf, 0, o.f.length - 1); if (Number.isInteger(a.he)) o.he = clamp(a.he, o.hf || 0, o.f.length - 1); if (Number.isFinite(a.sp)) o.sp = Math.round(clamp(a.sp, 1, 30)); if (typeof a.lim === 'string' && a.lim in LIMBS) o.lim = a.lim; D.anims[n] = o; }
  if (Array.isArray(r.pieces)) D.pieces = r.pieces.slice(0, 8).map(q => ({ n: str(q && q.n, 14, 'ชิ้นส่วน'), b: pick(q && q.b, BONES, 'head'), x: num(q.x, -60, 60, 0), y: num(q.y, -60, 60, 0), r: num(q.r, -180, 180, 0), s: num(q.s, .3, 3, 1), z: q.z < 0 ? -1 : 1, px: cleanPx(q.px, 6000) }));
  if (r.art && typeof r.art === 'object' && r.art.p && typeof r.art.p === 'object') { const o = {}; let left = 160000; for (const k in ART) { const x = cleanPx(r.art.p[k], Math.min(26000, left)); if (x) { o[k] = x; left -= x.length; } } if (Object.keys(o).length) D.art = { ol: r.art.ol === 0 ? 0 : 1, sh: r.art.sh === 0 ? 0 : 1, p: o }; }
  const c = r.cover || {}, K = COVER0; D.cover = { bg: pick(c.bg, COVER_BG, K.bg), c1: hexOr(c.c1, K.c1), c2: hexOr(c.c2, K.c2), an: LISTING.some(l => l[0] === c.an) ? c.an : K.an, fr: Math.round(num(c.fr, 0, 40, 0)), z: num(c.z, .3, 3.4, K.z), x: num(c.x, -80, 80, 0), y: num(c.y, -90, 90, 0), rot: num(c.rot, -180, 180, 0), flip: c.flip ? 1 : 0, bd: pick(c.bd, COVER_BD, K.bd), bc: hexOr(c.bc, K.bc), txt: c.txt === 0 ? 0 : 1, tc: hexOr(c.tc, K.tc), st: (Array.isArray(c.st) ? c.st : []).slice(0, 12).map(q => ({ k: pick(q && q.k, STICKERS, 'star'), x: num(q.x, -10, 100, 48), y: num(q.y, -10, 90, 36), s: num(q.s, .4, 4, 1), r: num(q.r, -180, 180, 0), c: hexOr(q.c, '#ffffff'), f: q.f ? 1 : 0 })), px: cleanPx(c.px, 40000) };
  return D;
}
const plain = D => { const o = {}; for (const k of ['v', 'name', 'title', 'say', 'body', 'look', 'pal', 'stats', 'sk', 'skn', 'ult', 'shot', 'stance', 'av', 'wn', 'anims', 'pieces', 'cover']) o[k] = D[k]; if (D.art) o.art = D.art; return o; };
function hashOf(s) { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36); }
const FIGHTERS = {}; // id -> ready fighter
function register(raw, id) { const D = cleanDef(raw); D.id = id || 'u' + hashOf(JSON.stringify(plain(D))); D.key = D.id; if (!id && FIGHTERS[D.id]) return FIGHTERS[D.id]; D.custom = !id; FIGHTERS[D.id] = D; KIT[D.id] = kitOf(D); return D; }
