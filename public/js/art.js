// Hand-drawn bodies: the player draws each part on its own small canvas, and the skeleton
// moves the drawings like a paper puppet. One drawn pixel is one game pixel.
// w,h canvas; a joint the part hangs from; L length to the next joint (0: keeps its size);
// at: where that joint sits on the whole-body sheet; far: the other-side version of a limb.
const HEADS = { a: [22, 24], w: 44, h: 46, at: [100, 58] };
const ART = {
  hairB: { n: 'ผมด้านหลัง', t: 'หัว', w: 80, h: 96, a: [40, 32], at: [100, 58], z: -22 },
  face: { n: 'หัวและหน้า', t: 'หัว', ...HEADS, z: 27 },
  hairF: { n: 'ผมด้านหน้า หมวก', t: 'หัว', w: 68, h: 62, a: [34, 38], at: [100, 58], z: 31 },
  face2: { n: 'หน้าตอนอ้าปาก', t: 'หัว', ...HEADS, at: [170, 50], z: 27, opt: 1 },
  body: { n: 'ลำตัว เสื้อ', t: 'ตัว', w: 64, h: 74, a: [32, 13], L: 45, at: [100, 73], z: 22 },
  hips: { n: 'สะโพก กระโปรง', t: 'ตัว', w: 68, h: 64, a: [34, 15], at: [100, 118], z: 20 },
  back: { n: 'ผ้าคลุม ปีก หาง', t: 'ตัว', w: 110, h: 120, a: [70, 30], at: [100, 76], z: -60, opt: 1 },
  arm: { n: 'ต้นแขน', t: 'แขน', w: 32, h: 46, a: [16, 10], L: 24, at: [62, 78], z: 34 },
  fore: { n: 'แขนท่อนล่าง', t: 'แขน', w: 32, h: 44, a: [16, 9], L: 23, at: [62, 102], z: 38 },
  hand: { n: 'มือกำ', t: 'แขน', w: 32, h: 32, a: [16, 9], at: [62, 125], z: 40 },
  palm: { n: 'มือแบ', t: 'แขน', w: 32, h: 32, a: [16, 9], at: [172, 112], z: 40, opt: 1 },
  weapon: { n: 'อาวุธ', t: 'แขน', w: 48, h: 112, a: [24, 92], at: [24, 128], z: 36, up: 1, opt: 1 },
  thigh: { n: 'ต้นขา', t: 'ขา', w: 40, h: 62, a: [20, 11], L: 39, at: [84, 120], z: 14 },
  shin: { n: 'หน้าแข้ง', t: 'ขา', w: 38, h: 58, a: [19, 9], L: 38, at: [84, 159], z: 15 },
  foot: { n: 'เท้า รองเท้า', t: 'ขา', w: 44, h: 28, a: [15, 10], at: [84, 197], z: 16, ax: 1 },
};
const FARS = { arm: [138, 78], fore: [138, 102], hand: [138, 125], thigh: [118, 120], shin: [118, 159], foot: [118, 197] };
for (const k in FARS) ART[k + '2'] = { ...ART[k], n: ART[k].n + ' ข้างไกล', at: FARS[k], far: k };
const SHEET = { w: 200, h: 220 };
const darkMat = {}; const matDark = v => darkMat[v] || (darkMat[v] = { r: (() => { const c = hex(hex12(v)); return new Array(7).fill(pack(c[0] * .66 | 0, c[1] * .64 | 0, c[2] * .76 | 0)); })() });
// which drawn part stands in for a piece of the built-in body or clothing
function regionOf(slot, g, hip) {
  if (slot === 'face' || slot === 'fx') return 'face'; if (slot === 'hair' || slot === 'head') return 'hairF'; if (slot === 'back' || slot === 'weapon') return slot; if (slot === 'shoulder') return 'arm'; if (slot === 'waist') return 'hips';
  if (g >= 20 && g < 40) return ['arm', 'arm', 'fore', 'fore'][g % 10] || 'hand'; if (g >= 40 && g < 60) return ['thigh', 'thigh', 'shin', 'shin'][g % 10] || 'foot';
  if (slot === 'legs' || slot === 'feet' || hip) return 'hips'; return 'body';
}
const tipCache = {}; // how far a drawn weapon reaches above the grip
function weaponLen(px) { if (tipCache[px]) return tipCache[px]; const A = ART.weapon, d = decPx(px, A.w * A.h); let i = 0; while (i < d.length && !d[i]) i++; return tipCache[px] = Math.max(14, A.a[1] - (i / A.w | 0)); }
function drawArt(D, s, p, S, xf, w, h, plot) {
  const P = D.art.p, near = s.S1[2] >= s.S2[2], legN = s.J1[2] >= s.J2[2], turn = s.F[0] < 0 ? -1 : 1, hturn = s.Ff[0] < 0 ? -1 : 1, hr = D.B.hr, lagA = Math.sin(p.ph * Math.PI * 2); let id = 140;
  const part = (key, src, A, B, z, o = {}) => {
    const c = ART[key], px = P[src]; if (!px) return; const d = decPx(px, c.w * c.h), a = xf(A), b = xf(B); let dx = b[0] - a[0], dy = b[1] - a[1]; const len = Math.hypot(dx, dy); if (len < .01) { dx = 0; dy = 1; } else { dx /= len; dy /= len; }
    if (o.rot) { const q = o.rot, cs = Math.cos(q), sn = Math.sin(q); [dx, dy] = [dx * cs - dy * sn, dx * sn + dy * cs]; }
    const k = S * (o.s || 1), kl = c.L ? Math.max(.45 * S, len / c.L) : k, fl = o.flip || 1; let ux, uy, vx, vy, ku, kv;
    if (c.ax) { ux = dx; uy = dy; vx = -dy * fl; vy = dx * fl; ku = kl; kv = k; } else { ux = dy * fl; uy = -dx * fl; vx = dx; vy = dy; ku = k * (o.sx || 1); kv = kl; }
    const ax = c.a[0] + .5, ay = c.a[1] + .5; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [i, j] of [[0, 0], [c.w, 0], [0, c.h], [c.w, c.h]]) { const e = (i - ax) * ku, f = (j - ay) * kv, X = a[0] + e * ux + f * vx, Y = a[1] + e * uy + f * vy; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(w - 1, Math.ceil(x1)); y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(h - 1, Math.ceil(y1)); const g = id++, Z = z * S;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const rx = x + .5 - a[0], ry = y + .5 - a[1], i = Math.floor((rx * ux + ry * uy) / ku + ax), j = Math.floor((rx * vx + ry * vy) / kv + ay); if (i < 0 || j < 0 || i >= c.w || j >= c.h) continue; const v = d[j * c.w + i]; if (v && v !== CUT) plot(x, y, key === 'body' && j < c.a[1] - 2 ? -3 * S : Z, g, o.dark ? matDark(v) : matOf(v)); }
  };
  const down = (o, U, n = 20) => V.add(o, U, -n), sway = (lagA * .05 + (p.wind || 0) * .3) * hturn;
  part('back', 'back', off(s.N, s.F, s.U, s.R, -3, -3, 0), down(off(s.N, s.F, s.U, s.R, -3, -3, 0), s.U), ART.back.z, { flip: turn, rot: (lagA * .04 + (p.wind || 0) * .25) * turn, sx: 1 + ((p.wing ?? .35) - .35) * .22 });
  part('hairB', 'hairB', s.C, down(s.C, s.Uf), ART.hairB.z, { flip: hturn, s: hr, rot: sway });
  for (const i of [0, 1]) {
    const isN = (i === 0) === near, z = isN ? 1 : 0, S_ = i ? s.S2 : s.S1, E = i ? s.E2 : s.E1, W = i ? s.W2 : s.W1, src = k => isN ? k : P[k + '2'] ? k + '2' : k, o = k => ({ flip: turn, dark: !isN && D.art.sh && !P[k + '2'] }), zz = k => z ? ART[k].z : -70 + ART[k].z;
    part('arm', src('arm'), S_, E, zz('arm'), o('arm')); part('fore', src('fore'), E, W, zz('fore'), o('fore'));
    const palm = p.open > .3 && P.palm, end = V.add(W, V.sub(W, E)); part('hand', palm ? 'palm' : src('hand'), W, end, zz('hand'), palm ? { flip: turn, dark: !isN && D.art.sh } : o('hand'));
    if (!i && P.weapon) { const n = V.norm(p.club || [-.85, .7, .3]), g = V.add(W, V.norm(V.sub(W, E)), 5); part('weapon', 'weapon', g, V.add(g, n, -20), zz('weapon'), { flip: turn }); }
    const legNear = (i === 0) === legN, J = i ? s.J2 : s.J1, K = i ? s.K2 : s.K1, A = i ? s.A2 : s.A1, H = i ? s.H2 : s.H1, T = i ? s.T2 : s.T1, lz = k => legNear ? ART[k].z : -30 + ART[k].z, lsrc = k => legNear ? k : P[k + '2'] ? k + '2' : k, lo = k => ({ flip: turn, dark: !legNear && D.art.sh && !P[k + '2'] });
    part('thigh', lsrc('thigh'), J, K, lz('thigh'), lo('thigh')); part('shin', lsrc('shin'), K, A, lz('shin'), lo('shin'));
    const a = xf(H), b = xf(T), kn = xf(K), an = xf(A), side = (-(b[1] - a[1])) * (an[0] - kn[0]) + (b[0] - a[0]) * (an[1] - kn[1]) < 0 ? -1 : 1; part('foot', lsrc('foot'), A, V.add(A, V.sub(T, H)), lz('foot'), { ...lo('foot'), flip: side });
  }
  part('hips', 'hips', s.H, down(s.H, s.Uh), ART.hips.z, { flip: s.Fh[0] < 0 ? -1 : 1 });
  part('body', 'body', s.N, s.H, ART.body.z, { flip: turn });
  part('face', p.mo && P.face2 ? 'face2' : 'face', s.C, down(s.C, s.Uf), ART.face.z, { flip: hturn, s: hr });
  part('hairF', 'hairF', s.C, down(s.C, s.Uf), ART.hairF.z, { flip: hturn, s: hr });
}
// the dummy under the drawing: the same body standing straight, cut to one part
const guideCache = new Map();
function artGuide(D, key) {
  const c = ART[key], k = c.far || key; const B = { ...D.B, sc: 1, ua: 24, fa: 23, to: 45, th: 39, sn: 38, hr: 1 }, tag = k + JSON.stringify([D.body, D.look, D.pal[0]]); let r = guideCache.get(tag); if (r) return r;
  const y = 50 * Math.PI / 180, sn = Math.sin(y), cs = Math.cos(y), yh = y * .55, arm = i => [-sn * B.sh * i, -50.9, cs * B.sh * i], leg = i => [-Math.sin(yh) * B.hw * i, 0, Math.cos(yh) * B.hw * i];
  const f = renderFrame({ ...D, B, art: null, pieces: [], key: D.key }, 0, { hy: 82.6, ln: 0, hd: 0, yw: 50, h1: arm(1), h2: arm(-1), f1: leg(1), f2: leg(-1), club: [0, 1, 0], mo: key === 'face2' ? 1 : 0, open: key === 'palm' ? 1 : 0, ph: 0 }, 1, null, { w: 260, h: 260, ox: 130, oy: 220, only: { palm: 'hand', hairB: 'none', face2: 'face' }[k] || k });
  const s = f.s, j = f.xf({ hairB: s.C, face: s.C, face2: s.C, hairF: s.C, body: s.N, hips: s.H, back: s.N, arm: s.S1, fore: s.E1, hand: s.W1, palm: s.W1, weapon: s.W1, thigh: s.J1, shin: s.K1, foot: s.A1 }[k]);
  const out = mkCanvas(c.w, c.h), x = out.getContext('2d'); x.drawImage(f.img, Math.round(c.a[0] + .5 - j[0] + f.x0), Math.round(c.a[1] + .5 - j[1] + f.y0)); if (guideCache.size > 160) guideCache.clear(); guideCache.set(tag, out); return out;
}

PARTS.legs.list.dummy = ['หุ่นเปล่า', null];
