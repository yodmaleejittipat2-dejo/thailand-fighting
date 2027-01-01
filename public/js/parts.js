// The wardrobe: every body, face, hair and clothing part a fighter can be built from.
// q.c(a, b, ra, rb, material, group, extra) lays one tapered shape on the skeleton.
const lag = (s, k) => Math.sin(s.p.ph * Math.PI * 2 + k);
function ribbon(c, a, dir, n, len, r, m, g, s, sway = 1, m2) {
  let p = a, d = V.norm(dir);
  for (let i = 0; i < n; i++) { d = V.norm([d[0] + (-.12 + lag(s, i * .8) * .22 - (s.p.wind || 0) * .5) * sway, d[1] - .1, d[2]]); const q = V.add(p, d, len); c(p, q, r, r * .92, m2 && i === n - 1 ? m2 : m, g); p = q; }
}
// K says which material shows on each stretch of the body once clothes are chosen
function human(q) {
  const { s, c, B, M, K } = q, { F, U, R, Fh, Uh, Rh } = s, w = B.sh, ch = B.ch, m = B.mu, fem = B.fem, T = K.torso;
  const at = q.at, ah = q.ah;
  q.hip = 1; c(ah(s.H, 0, 1, 3), ah(s.H, 0, 1, -3), B.hip, B.hip, K.hip || K.thigh, 1); q.hip = 0;
  c(at(s.H, 1, 7, 0), at(s.H, 1, 16, 0), B.wa, B.wa * 1.08, K.belly || T, 1);
  c(at(s.N, -1, -14, w * .42), at(s.N, -1, -14, -w * .42), ch, ch, T, 1);
  c(at(s.N, -1, -6, w * .62), at(s.N, -1, -6, -w * .62), ch * .62, ch * .62, T, 1);
  if (fem) for (const k of [1, -1]) c(at(s.N, ch * .5, -14, k * w * .36), at(s.N, ch * .46, -15, k * w * .36), ch * .46, ch * .46, K.bust || T, 1);
  else if (!K.loose) for (const k of [1, -1]) {
    c(at(s.N, ch * .62, -11, k * w * .3), at(s.N, ch * .34, -8, k * w * .72), ch * .47 * m, ch * .36 * m, T, 11 + k);
    c(at(s.N, 0, -14, k * w * .8), at(s.H, 0, 14, k * B.wa * .75), ch * .36, ch * .22, T, 1);
    for (let i = 0; i < 3; i++) c(at(s.H, B.wa * .74, 9 + i * 6.4, k * 2.9), at(s.H, B.wa * .72, 9 + i * 6.4, k * 4.4), 3.3 * m, 2.7 * m, K.belly || T, 14 + i * 2 + (k > 0 ? 1 : 0));
  } else c(at(s.N, 1, -14, 0), at(s.H, 1, 8, 0), ch * 1.02, B.wa * 1.2, T, 1);
  c(at(s.N, 0, -4, 0), s.C, B.nk, B.nk * .92, K.neck || M.skin, 2);
  for (const k of [1, -1]) c(at(s.N, -2, 1, 0), at(s.N, -2, -4, k * w * .75), B.nk * .85, 3.4, K.neck || T, 1);
  for (const [S, E, W, g] of q.arms) {
    const r = B.ar, d = V.norm(V.sub(W, E)), up = V.norm(V.sub(E, S)), fr = V.norm(V.add(F, up, -V.dot(F, up)));
    c(V.add(S, U, 1), V.add(S, up, 8), r * 1.3 * m, r * 1.05, K.up, g);
    c(S, E, r, r * .78, K.up, g + 1); c(V.add(V.add(S, up, 9), fr, r * .32), V.add(V.add(S, up, 17), fr, r * .25), r * .86 * m, r * .62, K.up, g + 1);
    c(E, W, r * .84, r * .56, K.fore, g + 2); c(V.add(E, d, 3), V.add(E, d, 10), r * .95 * (fem ? .88 : m), r * .76, K.fore, g + 2);
    if (s.p.open) { const z = V.norm(V.add(d, [0, 1, 0], s.p.open)); c(V.add(W, d, 2), V.add(W, d, 5), r * .55, r * .52, K.hand, g + 4); for (let i = -1; i <= 1; i++) c(V.add(W, d, 5), V.add(V.add(W, z, 13 - Math.abs(i)), [0, 0, 1], i * 2.4), 1.7, 1, K.hand, g + 4); }
    else { const fs = B.fist * (K.fist || 1); c(V.add(W, d, 3), V.add(W, d, 6.5), fs, fs * .94, K.hand, g + 4, K.wrap); c(V.add(V.add(W, d, 8), [0, fs * .5, 0]), V.add(V.add(W, d, 8), [0, -fs * .4, 0]), fs * .62, fs * .6, K.hand, g + 5); }
  }
  for (const [J, Kn, A, He, T1, g] of q.legs) {
    const r = B.lr, d = V.norm(V.sub(A, Kn)), u = V.norm(V.sub(Kn, J)), bk = V.norm(V.add(Fh, d, -V.dot(Fh, d)));
    c(J, Kn, r * 1.12, r * .72, K.thigh, g); c(V.add(V.add(J, u, 10), bk, 2), V.add(V.add(J, u, 26), bk, 2), r * .92 * m, r * .66, K.thigh, g);
    c(Kn, A, r * .66, r * .42, K.shin, g + 2); c(V.add(V.add(Kn, d, 6), bk, -2.6), V.add(V.add(Kn, d, 17), bk, -1.6), r * .66 * m, r * .4, K.shin, g + 2); c(V.add(Kn, bk, 2), V.add(Kn, bk, 2.4), r * .6, r * .5, K.shin, g + 1);
    c(He, T1, 4.6, 3.3, K.foot, g + 4); c(A, He, r * .44, 4.4, K.foot, g + 4); c(V.add(T1, [0, 0, 2.5]), V.add(T1, [2, 0, 2.5]), 2.3, 2, K.foot, g + 5);
  }
}
const limbs = (q, a, fn) => q[a].forEach((v, i) => fn(...v, i ? -1 : 1));
const seg = (A, Z) => { const d = V.norm(V.sub(Z, A)); return t => V.add(A, d, t); };
function ringAround(q, r, u, hh, m, n, spike, g, m2) { for (let i = -n; i <= n; i++) { const a = i / n * 1.75; q.c(q.f(Math.cos(a) * r - 1, u, Math.sin(a) * r * 1.08), q.f(Math.cos(a) * r * 1.06 - 1, u + hh(i), Math.sin(a) * r * 1.12), spike[0], spike[1], m2 && i % 2 ? m2 : m, g); } }

const PARTS = {
  face: { label: 'ใบหน้า', list: {
    human: ['มนุษย์', q => face(q)],
    calm: ['มนุษย์ ตาหลับ', q => face(q, { eye: 'shut' })],
    big: ['มนุษย์ ตาโต', q => face(q, { eye: 'big' })],
    glow: ['ตาเรืองแสง', q => face(q, { eye: 'glow' })],
    ogre: ['ออเกอร์เขี้ยวยาว', q => { face(q, { brow: 1.7, eye: 'glow', nose: 1.6 }); const { c, f, M } = q; c(f(8.6, -6, 4.4), f(8.6, -6, -4.4), 1.6, 1.6, M.lip, 65); for (const k of [1, -1]) { c(f(9.4, -6, k * 4), f(10.2, 0, k * 5.6), 1.6, .4, M.white, 68); c(f(-1, 2, k * 10), f(-5, 6, k * 15), 3, .6, M.skin, 63); } }],
    robot: ['หุ่นยนต์', q => { const { c, f, M } = q; c(f(-1.5, 4, 0), f(0, 0, 0), 10.2, 10, M.m, 60); c(f(2, -3, 3), f(2, -3, -3), 7.4, 7.4, M.m, 60); c(f(4, -7.4, 3), f(4, -7.4, -3), 4.6, 4.6, M.dark2, 61); c(f(8.4, 1.4, 5), f(8.4, 1.4, -5), 2.3, 2.3, M.dark, 62, { flat: 1 }); c(f(10, 1.4, 4.2), f(10, 1.4, -4.2), 1.2, 1.2, M.e, 63, { flat: 5 }); for (const k of [1, -1]) c(f(-1, 0, k * 9), f(-1, 0, k * 11.5), 3.4, 2.6, M.dark2, 64); for (let i = -1; i <= 1; i++) c(f(8.4, -5.6, i * 2.4), f(8, -9, i * 2.4), .7, .7, M.dark, 65, { flat: 0 }); }],
    wolf: ['หมาป่า', q => { const { c, f, M, s } = q; c(f(-2, 3, 0), f(-1, 0, 0), 10.8, 10.2, M.skin, 60); for (const k of [1, -1]) { c(f(-2, 9, k * 6), f(-3, 21, k * 9), 4, .6, M.skin, 63); c(f(-.6, 10, k * 6), f(-2, 18, k * 8.4), 2.2, .4, M.pale, 64); c(f(1, -4, k * 7), f(-5, -11, k * 10), 5, .8, M.skin, 60); c(f(8.2, 2.4, k * 2.8), f(7, 3.4, k * 5.4), 1.5, .8, M.e, 62, { flat: 5 }); c(f(9, 2.3, k * 3.6), f(9, 2.3, k * 3.7), .8, .8, M.dark, 62, { flat: 0 }); c(f(9, 4.4, k * 1.4), f(6.6, 6.6, k * 6), 1.5, .9, M.skin, 63); } c(f(5, -2.6, 0), f(16, -3.4, 0), 5.6, 3, M.pale, 65); c(f(4, 1, 0), f(15.4, -1.4, 0), 4.4, 2.6, M.skin, 65); c(f(17.6, -1.4, .8), f(17.6, -1.4, -.8), 1.8, 1.8, M.dark, 66, { flat: 1 }); const o = s.p.mo ? 4.6 : 1.6; c(f(4, -6 - o * .4, 0), f(13, -5.4 - o, 0), 3.4, 1.9, M.pale, 60); if (s.p.mo) c(f(5, -6, 0), f(13, -6.6, 0), 2.2, 1.6, M.mouth, 67, { flat: 2 }); for (const k of [1, -1]) for (const x of [10, 14]) c(f(x, -5, k * 2.4), f(x, -8, k * 2.4), .9, .3, M.white, 68, { flat: 5 }); }],
    skull: ['หัวกะโหลก', q => { const { c, f, M, s } = q; c(f(-1.5, 3, 0), f(0, 1, 0), 10.4, 9.8, M.white, 60); c(f(3, -5.6, 1.6), f(3, -5.6, -1.6), 5.6, 5.6, M.white, 60); for (const k of [1, -1]) { c(f(8, .6, k * 3.6), f(7.6, .8, k * 4.4), 3, 2.7, M.dark, 61, { flat: 0 }); c(f(10.4, .6, k * 3.8), f(10.4, .6, k * 3.9), 1, 1, M.e, 62, { flat: 5 }); } c(f(9, -3, 0), f(8.8, -1.6, 0), 1.3, .5, M.dark, 63, { flat: 0 }); c(f(8, -6, 3), f(8, -6, -3), .5, .5, M.dark, 63, { flat: 0 }); for (let i = -2; i <= 2; i++) c(f(8.2, -5, i * 1.4), f(8, -7.4, i * 1.4), .4, .4, M.dark, 63, { flat: 1 }); if (s.p.mo) c(f(7, -9, 2.6), f(7, -9, -2.6), 2, 2, M.dark, 64, { flat: 0 }); }],
    monkey: ['วานร', q => { const { c, f, M, s } = q; c(f(-2, 3, 0), f(-1, 0, 0), 11, 10.4, M.skin, 60); for (const k of [1, -1]) { c(f(2, -3, k * 6), f(-4, -7, k * 9), 5, 3, M.skin, 60); c(f(5.4, 1.4, k * 3.4), f(4, -1, k * 4.4), 4.6, 4, M.pale, 61); c(f(9, 1.6, k * 3.2), f(8.4, 1.6, k * 4.6), 2.1, 1.9, M.e, 62, { flat: 5 }); c(f(10.9, 1.4, k * 3.7), f(10.9, 1.4, k * 3.8), 1.2, 1.2, M.dark, 62, { flat: 0 }); c(f(10, 4.6, k * 1.6), f(8, 6.2, k * 6.6), 1.5, 1, M.skin, 63); c(f(-1, 1, k * 11), f(-2, 3, k * 12.5), 3.6, 3.2, M.pale, 64); } c(f(7, -4.4, 1.6), f(7, -4.4, -1.6), 5, 5, M.pale, 65); c(f(11.4, -1.6, .9), f(11.4, -1.6, -.9), 1.5, 1.5, M.dark2, 66); if (s.p.mo) c(f(10.6, -6.2, 2.6), f(10.6, -6.2, -2.6), 2.7, 2.7, M.mouth, 66, { flat: 1 }); else c(f(11.2, -5.4, 2.8), f(11.2, -5.4, -2.8), .8, .8, M.dark, 66, { flat: 1 }); }],
    blank: ['หน้าเรียบ ไร้หน้า', q => { const { c, f, M } = q; c(f(-1.5, 3, 0), f(-.5, 1, 0), 10.4, 9.8, M.skin, 60); c(f(1.4, -3, 0), f(3, -6.6, 0), 7.7, 4.8, M.skin, 60); }],
  } },
  hair: { label: 'ทรงผม', list: {
    none: ['โล้น', null],
    crop: ['สั้นเรียบ', q => { const { c, f, M } = q; c(f(-3, 7, 0), f(-3.4, 4, 0), 9.6, 9.9, M.hair, 66); c(f(3, 9.6, 3), f(3, 9.6, -3), 4.4, 4.4, M.hair, 66); for (let i = 0; i < 6; i++) c(f(6 - i * 3, 11, (i % 2) * 3 - 1), f(4 - i * 3.6, 15.5 - i * .5, (i % 2) * 3 - 1), 3, .5, M.hair, 66); }],
    spiky: ['ตั้งแหลม', q => { const { c, f, M } = q; c(f(-3, 7, 0), f(-3.4, 3, 0), 9.8, 10, M.hair, 66); for (let i = 0; i < 9; i++) { const a = -.5 + i * .34, r = 19 + (i % 3) * 3; for (const k of [-1, 1]) c(f(Math.cos(a) * 7 - 3, Math.sin(a + .5) * 7 + 5, k * 4), f(Math.cos(a + .35) * r * .7 - 4, 6 + Math.sin(a + .55) * r * .8, k * (5 + i % 2 * 3)), 4.4, .4, M.hair, 66 + (i & 1)); } for (const k of [-1, 0, 1]) c(f(7, 9.5, k * 5), f(12, 4.6, k * 6.4), 3, .4, M.hair, 68); }],
    wild: ['พองปลิว', q => { const { c, f, M } = q; c(f(-3, 7, 0), f(-4, 2, 0), 10.4, 10.6, M.hair, 66); for (let i = 0; i < 12; i++) { const a = .5 + i * .24, L = 24 + (i * 7 % 5) * 2.4; c(f(Math.cos(a) * 7 - 3, Math.sin(a) * 7 + 5, (i % 3 - 1) * 6), f(Math.cos(a) * L - 5, Math.sin(a) * L + 3 + lag(q.s, i) * .8, (i % 3 - 1) * 9), 5.4, .5, M.hair, 66 + i % 2); } for (const k of [-1, 0, 1]) c(f(7, 10, k * 5), f(12.6, 5, k * 6), 3.4, .4, M.hair, 69); }],
    long: ['ยาวตรง', q => { const { c, f, M, s } = q; c(f(-3.4, 5, 0), f(-3.4, 2, 0), 10.4, 10.2, M.hair, 66); for (const z of [-7, -3, 1, 5, 8]) ribbon(c, f(-8, 2, z), [-.15, -1, 0], 5, 6.6, 4.4, M.hair, 66, s, .45); for (const k of [-1, 1]) c(f(5.4, 9.6, k * 4), f(4, 0, k * 10), 4, 2, M.hair, 67); }],
    pony: ['หางม้า', q => { const { c, f, M, s } = q; c(f(-3, 6, 0), f(-3.4, 2, 0), 10, 10, M.hair, 66); for (const k of [-1, 1]) c(f(6, 9, k * 4), f(5, 2, k * 9), 3.4, 1, M.hair, 67); const a = f(-11, 9, 0); c(a, V.add(a, s.Ff, -3), 3.4, 3.4, M.t, 68); ribbon(c, V.add(a, s.Ff, -4), [-1, .35, 0], 6, 6.6, 4.6, M.hair, 69, s, 1.1); }],
    twin: ['แกละคู่', q => { const { c, f, M, s } = q; c(f(-3, 6, 0), f(-3.4, 2, 0), 10, 10, M.hair, 66); for (const k of [-1, 1]) { c(f(6, 9, k * 4), f(5.4, 1.4, k * 9), 3.6, 1, M.hair, 67); const a = f(-6, 8, k * 9); c(a, a, 3.4, 3.4, M.t, 68); ribbon(c, a, [-.8, .2, k * .5], 6, 6.2, 4, M.hair, 69, s, .9); } }],
    bob: ['บ๊อบ', q => { const { c, f, M } = q; c(f(-3, 6, 0), f(-3, 0, 0), 10.8, 10.8, M.hair, 66); for (const k of [-1, 1]) c(f(2, 6, k * 8), f(2, -6, k * 9.4), 4.4, 3.6, M.hair, 66); c(f(-6, -2, 4), f(-6, -2, -4), 7, 7, M.hair, 66); for (let i = -2; i <= 2; i++) c(f(6.6, 10, i * 3), f(9, 5, i * 3.4), 2.8, 1.4, M.hair, 67); }],
    mohawk: ['โมฮอว์ก', q => { const { c, f, M } = q; for (let i = 0; i < 8; i++) { const a = .35 + i * .37; c(f(Math.cos(a) * 8 - 2, Math.sin(a) * 9 + 4, 0), f(Math.cos(a) * 19 - 3, Math.sin(a) * 20 + 4, 0), 3.2, 1.2, M.hair, 66 + (i & 1)); } c(f(-3, 3, 0), f(-3, 2, 0), 9.9, 9.9, M.skin, 60); }],
    afro: ['แอฟโฟร', q => { const { c, f, M } = q; c(f(-4, 9, 4), f(-4, 9, -4), 14, 14, M.hair, 66); for (let i = 0; i < 14; i++) { const a = i * .45; c(f(Math.cos(a) * 12 - 4, 9 + Math.sin(a) * 12, (i % 3 - 1) * 6), f(Math.cos(a) * 13 - 4, 9 + Math.sin(a) * 13, (i % 3 - 1) * 6), 4.4, 4, M.hair, 66 + (i & 1)); } }],
    topknot: ['มวยจุก', q => { const { c, f, M } = q; c(f(-3, 6, 0), f(-3.6, 2, 0), 10, 9.9, M.hair, 66); c(f(-4, 15, 0), f(-5, 19, 0), 3, 4.6, M.hair, 67); c(f(-4, 15, 1), f(-4, 15, -1), 3.2, 3.2, M.t, 68); }],
    braids: ['เปียยาว', q => { const { c, f, M, s } = q; c(f(-3, 6, 0), f(-3.4, 2, 0), 10.2, 10, M.hair, 66); let p = f(-11, 0, 0); for (let i = 0; i < 8; i++) { const n = [p[0] - 2.6 + lag(s, i * .6) * 1.4 - (s.p.wind || 0) * 5, p[1] - 5.6 + (s.p.wind || 0) * 4, p[2]]; c(p, n, 4 - i * .2, 3.4 - i * .2, i === 7 ? M.t : M.hair, 67 + (i & 1)); p = n; } for (const k of [-1, 1]) c(f(6, 9, k * 4), f(5, 2, k * 9), 3.4, 1, M.hair, 66); }],
    slick: ['เสยหลัง', q => { const { c, f, M } = q; for (let i = -2; i <= 2; i++) { c(f(5, 9.4, i * 3.4), f(-6, 11, i * 3.6), 3.6, 4.4, M.hair, 66 + (i & 1)); c(f(-6, 11, i * 3.6), f(-13, 1, i * 3), 4.4, 2, M.hair, 66 + (i & 1)); } c(f(-4, 4, 0), f(-4, 0, 0), 9.8, 9.6, M.hair, 66); }],
    curtain: ['หน้าม้าปิดตา', q => { const { c, f, M } = q; c(f(-3, 6, 0), f(-3.4, 1, 0), 10.6, 10.6, M.hair, 66); for (let i = 0; i < 5; i++) c(f(4, 12 - i * .4, 7 - i * 3), f(10.6 - i * .4, 3 - (4 - i) * 2.4, 7.4 - i * 3.4), 4, 1, M.hair, 67 + (i & 1)); }],
  } },
  head: { label: 'หมวกและเครื่องหัว', list: {
    none: ['ไม่ใส่', null],
    band: ['ผ้าคาดหัว', q => { const { c, f, M, s } = q; for (let i = -4; i <= 4; i++) { const a = i / 4 * 1.75; c(f(Math.cos(a) * 9.6 - 1, 6.2, Math.sin(a) * 10.6), f(Math.cos(a + .4) * 9.6 - 1, 6.2, Math.sin(a + .4) * 10.6), 2.1, 2.1, M.a, 74); } const k = f(-11, 6, 3); c(k, V.add(k, s.Fh, -5), 2.4, 1.6, M.t, 75); ribbon(c, V.add(k, s.Fh, -4), [-1, -.15, .1], 4, 5.6, 1.9, M.a, 75, s, 1.3, M.t); }],
    cap: ['หมวกแก๊ป', q => { const { c, f, M } = q; c(f(-2, 7.4, 0), f(-2.4, 6, 0), 10.8, 11, M.a, 74, { cut: 0 }); c(f(6, 6.6, 6), f(6, 6.6, -6), 2, 2, M.t, 75); for (const z of [-6, -3, 0, 3, 6]) c(f(8, 6.6, z), f(17 - Math.abs(z) * .5, 5.4, z), 2, 1.6, M.b, 76); c(f(-2, 18.4, 0), f(-2, 18.6, 0), 1.6, 1.6, M.t, 77); }],
    beanie: ['หมวกไหมพรม', q => { const { c, f, M } = q; c(f(-2, 7.6, 0), f(-2.4, 6, 0), 11, 11.2, M.a, 74); for (let i = -5; i <= 5; i++) { const a = i / 5 * 1.9; c(f(Math.cos(a) * 10.4 - 2, 4.8, Math.sin(a) * 11), f(Math.cos(a) * 10.4 - 2, 8, Math.sin(a) * 11), 2.2, 2, i % 2 ? M.b : M.t, 75); } c(f(-3, 20, 0), f(-3, 20.6, 0), 4, 4, M.t, 76); }],
    helmet: ['หมวกกันน็อก', q => { const { c, f, M } = q; c(f(-2, 5, 0), f(-1, 0, 0), 12.6, 12.2, M.a, 74); c(f(4, -6, 4), f(4, -6, -4), 6.6, 6.6, M.a, 74); c(f(9.6, 1.6, 5.4), f(9.6, 1.6, -5.4), 4.2, 4.2, M.dark, 75, { flat: 1 }); c(f(12, 3.2, 5), f(12.4, 3.4, 0), 1.3, 1.1, M.g, 76, { flat: 5 }); c(f(4, 16, 0), f(-10, 14, 0), 2.4, 2.4, M.t, 77); }],
    knight: ['หมวกอัศวิน', q => { const { c, f, M, s } = q; c(f(-1.6, 4, 0), f(0, -2, 0), 12.2, 11.4, M.m, 74); c(f(11.4, 1, 6), f(11.4, 1, -6), 1.2, 1.2, M.dark, 75, { flat: 0 }); c(f(12, 12, 0), f(12.6, -9, 0), 1.5, 1.2, M.t, 76); for (const z of [-3, 3]) for (const u of [-5, -8]) c(f(11, u, z), f(11, u, z * 1.4), .7, .7, M.dark, 76, { flat: 0 }); ribbon(c, f(-3, 16, 0), [-.5, .8, 0], 5, 6, 4, M.a, 77, s, 1); }],
    crown: ['มงกุฎ', q => { const { c, f, M } = q; ringAround(q, 9.8, 8.6, i => 5 + (i % 2 ? 0 : 4), M.m, 5, [2.6, .7], 75); ringAround(q, 9.8, 8, () => 1, M.m, 7, [2.4, 2.4], 74); c(f(9.8, 9.4, 0), f(10, 10, 0), 2.2, 2, M.g, 76, { spec: 1 }); }],
    horns: ['เขาปีศาจ', q => { const { c, f, M } = q; for (const k of [1, -1]) { c(f(3, 10, k * 5), f(6, 17, k * 9), 3.6, 2.6, M.t, 74, { st: 2 }); c(f(6, 17, k * 9), f(3, 25, k * 8.4), 2.6, .5, M.t, 74); } }],
    samurai: ['หมวกซามูไร', q => { const { c, f, M } = q; c(f(-2, 7.6, 0), f(-2.4, 5, 0), 11.6, 11.8, M.a, 74); for (let i = -4; i <= 4; i++) { const a = 3.14 + i * .36; c(f(Math.cos(a) * 11 - 2, 3, Math.sin(a) * 11), f(Math.cos(a) * 16 - 2, -6, Math.sin(a) * 15), 3.4, 3, M.b, 75 + (i & 1)); } c(f(9.4, 7, 5), f(9.4, 7, -5), 2.4, 2.4, M.t, 77); for (const k of [1, -1]) { c(f(10, 9, k * 1.5), f(12, 16, k * 8), 2, 1.4, M.m, 78); c(f(12, 16, k * 8), f(9, 25, k * 9), 1.4, .4, M.m, 78); } }],
    straw: ['หมวกสาน', q => { const { c, f, M } = q; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; c(f(-1.5, 15, 0), f(Math.cos(a) * 21 - 1.5, 6.6, Math.sin(a) * 21), 3, 3, M.t, 74, { st: 3 }); } }],
    witch: ['หมวกแม่มด', q => { const { c, f, M, s } = q; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; c(f(-2, 9, 0), f(Math.cos(a) * 19 - 2, 7.6, Math.sin(a) * 19), 2.6, 2, M.a, 74); } c(f(-2, 10, 0), f(-5, 25, 0), 10, 5, M.a, 75); c(f(-5, 25, 0), f(-14, 33 + lag(s, 0), 0), 5, .8, M.a, 75); for (let i = -5; i <= 5; i++) { const a = i / 5 * 1.7; c(f(Math.cos(a) * 9.6 - 2, 11.6, Math.sin(a) * 9.8), f(Math.cos(a) * 9.4 - 2, 13, Math.sin(a) * 9.6), 1.8, 1.6, M.t, 76); } }],
    hood: ['ฮู้ดคลุม', q => { const { c, f, M } = q; c(f(-3.4, 5, 0), f(-3.4, 0, 0), 12.4, 12.4, M.a, 60); for (let i = -4; i <= 4; i++) { const a = 1.57 + i * .5; c(f(6, Math.sin(a) * 11 + 1.5, Math.cos(a) * 10.4), f(6, Math.sin(a + .5) * 11 + 1.5, Math.cos(a + .5) * 10.4), 2.4, 2.4, M.t, 74); } c(f(-8, 11, 0), f(-16, 14, 0), 6, .8, M.a, 74); }],
    phones: ['หูฟัง', q => { const { c, f, M } = q; for (let i = -4; i <= 4; i++) { const a = i * .36; c(f(-1.5, 2 + Math.cos(a) * 15.4, Math.sin(a) * 13.4), f(-1.5, 2 + Math.cos(a + .36) * 15.4, Math.sin(a + .36) * 13.4), 1.7, 1.7, M.b, 74); } for (const k of [1, -1]) { c(f(-1, 1, k * 10.4), f(-1, 1, k * 13.6), 5.4, 4.8, M.a, 75); c(f(-1, 1, k * 14), f(-1, 1, k * 14.4), 2.6, 2.4, M.g, 76, { flat: 5 }); } }],
    halo: ['วงแหวนนางฟ้า', q => { const { c, f, M, s } = q; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, z = (i + 1) / 16 * 6.283, u = 21 + lag(s, 0); c(f(Math.cos(a) * 10 - 2, u, Math.sin(a) * 10), f(Math.cos(z) * 10 - 2, u, Math.sin(z) * 10), 1.4, 1.4, M.g, 74, { flat: 5 }); } }],
    ears: ['หูแมว', q => { const { c, f, M } = q; for (const k of [1, -1]) { c(f(-1, 11, k * 6), f(0, 21, k * 9), 4.6, .6, M.hair, 74); c(f(.8, 12, k * 6), f(1, 18.6, k * 8.4), 2.6, .4, M.lip, 75); } }],
    bunny: ['หูกระต่าย', q => { const { c, f, M, s } = q; for (const k of [1, -1]) { const o = lag(s, k) * 1.4; c(f(-1, 11, k * 4.4), f(-3 + o, 24, k * 6.4), 3.2, 3.6, M.white, 74); c(f(-3 + o, 24, k * 6.4), f(-9 + o, 33, k * 8.4), 3.6, 1.2, M.white, 74); c(f(.6, 14, k * 4.6), f(-.6 + o, 24, k * 6.4), 1.4, 1.6, M.lip, 75); } }],
  } },
  fx: { label: 'เครื่องประดับหน้า', list: {
    none: ['ไม่ใส่', null],
    ninja: ['ผ้าปิดปาก', q => { const { c, f, M } = q; c(f(2, -4.4, 0), f(3.6, -7.4, 0), 9, 6, M.a, 70); c(f(6.4, -2.6, 4), f(6.4, -2.6, -4), 4.4, 4.4, M.a, 70); }],
    shades: ['แว่นดำ', q => { const { c, f, M } = q; for (const k of [1, -1]) { c(f(10, 1.2, k * 2.4), f(8.6, 1.4, k * 6), 2.5, 2.1, M.dark, 70, { flat: 0 }); c(f(11.8, 2.2, k * 3), f(11.4, 2.4, k * 4.4), .5, .5, M.white, 71, { flat: 5 }); c(f(8, 2, k * 7.4), f(-1, 2, k * 10), .7, .7, M.dark, 70, { flat: 0 }); } c(f(10.6, 2, 1.6), f(10.6, 2, -1.6), .8, .8, M.dark, 70, { flat: 0 }); }],
    glasses: ['แว่นกลม', q => { const { c, f, M } = q; for (const k of [1, -1]) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, b = (i + 1) / 9 * 6.283; c(f(10.4, 1 + Math.sin(a) * 3.2, k * 3.9 + Math.cos(a) * 3.2), f(10.4, 1 + Math.sin(b) * 3.2, k * 3.9 + Math.cos(b) * 3.2), .5, .5, M.m, 70, { flat: 4 }); } c(f(10.8, 1.4, .8), f(10.8, 1.4, -.8), .5, .5, M.m, 70, { flat: 4 }); }],
    visor: ['ไวเซอร์เรืองแสง', q => { const { c, f, M } = q; for (let i = -4; i < 4; i++) { const a = i / 4 * 1.5, b = (i + 1) / 4 * 1.5; c(f(Math.cos(a) * 10.6 - .4, 1.6, Math.sin(a) * 10.4), f(Math.cos(b) * 10.6 - .4, 1.6, Math.sin(b) * 10.4), 2.6, 2.6, M.g, 70, { flat: i === 1 ? 6 : 4 }); } }],
    patch: ['ผ้าปิดตา', q => { const { c, f, M } = q; c(f(9.8, 1, 3.4), f(9.6, 1, 4), 3, 2.8, M.dark, 70, { flat: 1 }); c(f(9, 4, 5), f(-4, 9, 9), .8, .8, M.dark, 70, { flat: 1 }); c(f(9.6, 4, 2), f(6, 9, -5), .8, .8, M.dark, 70, { flat: 1 }); }],
    beard: ['เคราดก', q => { const { c, f, M } = q; for (let i = -3; i <= 3; i++) c(f(6.4 - Math.abs(i), -5.6 + Math.abs(i) * 1.4, i * 2.4), f(6.6 - Math.abs(i) * .7, -14 + Math.abs(i) * 1.6, i * 1.9), 3, 1.4, M.hair, 70 + (i & 1)); c(f(9.6, -4, 2.4), f(9.6, -4, -2.4), 1.1, 1.1, M.hair, 72); }],
    stache: ['หนวดโค้ง', q => { const { c, f, M } = q; for (const k of [1, -1]) { c(f(10.4, -4, k * .6), f(8.6, -4.8, k * 5), 1.5, 1, M.hair, 70); c(f(8.6, -4.8, k * 5), f(7.6, -2.6, k * 7.6), 1, .3, M.hair, 70); } }],
    gas: ['หน้ากากกันแก๊ส', q => { const { c, f, M } = q; c(f(4, -4, 2), f(4, -4, -2), 7.6, 7.6, M.dark2, 70); for (const k of [1, -1]) { c(f(8, -6, k * 5), f(11, -7.6, k * 7), 3.6, 3.4, M.m, 71); c(f(9, 1.2, k * 4), f(9.8, 1.2, k * 4.2), 3.6, 3, M.g, 72, { flat: 5 }); } c(f(10, -4.6, 0), f(12.4, -5, 0), 2.6, 2.2, M.m, 73); }],
    paint: ['ลายสงคราม', q => { const { c, f, M } = q; for (const k of [1, -1]) { c(f(8.8, -1.6, k * 4), f(7, -5.4, k * 6), .8, .5, M.a, 70, { flat: 3 }); c(f(9, -2.6, k * 2.6), f(7.6, -6.4, k * 4.6), .8, .5, M.a, 70, { flat: 3 }); } c(f(8.8, 8.4, 0), f(10, 3.6, 0), 1, .5, M.a, 70, { flat: 3 }); }],
    scar: ['แผลเป็น', q => { const { c, f, M } = q; c(f(8.6, 6, 5.4), f(8.8, -4, 3), .6, .4, M.lip, 70, { flat: 2 }); }],
  } },
  top: { label: 'เสื้อ', list: {
    none: ['ไม่ใส่เสื้อ', null, q => { if (q.B.fem) q.K.torso = q.M.a, q.K.belly = q.M.skin; }],
    tank: ['เสื้อกล้าม', null, q => { q.K.torso = q.M.a; }],
    crop: ['ครอปท็อป', q => { const { c, at, s, M, B } = q; c(at(s.N, 1, -21, B.wa * .5), at(s.N, 1, -21, -B.wa * .5), B.ch * .82, B.ch * .82, M.t, 1, { cut: 0 }); }, q => { q.K.torso = q.M.a; q.K.belly = q.M.skin; }],
    tee: ['เสื้อยืด', q => { sleeve(q, .62, q.M.a, 1.42, q.M.t); const { c, at, s, M, B } = q; c(at(s.N, 3, 0, 5), at(s.N, 3, 0, -5), 3.6, 3.6, M.t, 81); c(at(s.N, B.ch * .92, -13, 3), at(s.N, B.ch * .92, -13, -3), 2.6, 2.6, M.t, 82); }, q => { q.K.torso = q.K.up = q.M.a; q.K.loose = 1; }],
    stripe: ['เสื้อลายขวาง', q => { sleeve(q, .62, q.M.a, 1.42, q.M.t); const { c, at, s, M, B } = q; c(at(s.N, 1, -3, 0), at(s.H, 1, 6, 0), B.ch * 1.04, B.wa * 1.24, M.a, 1, { st: 4, m3: M.t }); }, q => { q.K.torso = q.K.up = q.M.a; q.K.loose = 1; }],
    hoodie: ['ฮู้ดดี้', q => { sleeve(q, 1, q.M.a, 1.3); fore(q, 1, q.M.a, 1.34, q.M.t); const { c, at, s, M, B } = q; c(at(s.N, -7, 0, 6), at(s.N, -7, 0, -6), 7, 7, M.a, 81); c(at(s.N, 2, 0, 8), at(s.N, 5, -3, 0), 4, 3.6, M.a, 82); c(at(s.N, 2, 0, -8), at(s.N, 5, -3, 0), 4, 3.6, M.a, 82); for (const k of [1, -1]) c(at(s.N, B.ch * .96, -5, k * 2.4), at(s.N, B.ch * 1.04, -14, k * 2.6), .9, .9, M.white, 83); c(at(s.H, B.wa * .9, 7, 5), at(s.H, B.wa * .9, 7, -5), 5, 5, M.a, 84); }, q => { q.K.torso = q.K.up = q.M.a; q.K.loose = 1; }],
    jacket: ['แจ็กเก็ตเปิดอก', q => { jacket(q); sleeve(q, 1, q.M.a, 1.3); fore(q, .86, q.M.a, 1.32, q.M.t); }, q => { q.K.torso = q.M.b; q.K.up = q.M.a; }],
    vest: ['เสื้อกั๊ก', q => jacket(q)],
    coat: ['โค้ตยาว', q => { jacket(q); sleeve(q, 1, q.M.a, 1.34); fore(q, .9, q.M.a, 1.4, q.M.t); tails(q, q.M.a, 7); }, q => { q.K.torso = q.M.b; q.K.up = q.M.a; }],
    gi: ['ชุดคาราเต้', q => { sleeve(q, 1, q.M.a, 1.5); fore(q, .4, q.M.a, 1.6, q.M.a); const { c, at, s, M, B } = q; for (const k of [1, -1]) c(at(s.N, 3, 0, k * 8), at(s.H, B.wa * 1.1, 10, -k * 3), 3, 3, M.b, 82 + k); tails(q, q.M.a, 2); }, q => { q.K.torso = q.K.up = q.M.a; q.K.loose = 1; }],
    armor: ['เกราะอก', q => { const { c, at, s, M, B } = q; c(at(s.N, 2, -10, B.sh * .5), at(s.N, 2, -10, -B.sh * .5), B.ch * .96, B.ch * .96, M.m, 80); for (const k of [1, -1]) c(at(s.N, B.ch * .7, -11, k * B.sh * .32), at(s.N, B.ch * .5, -9, k * B.sh * .6), B.ch * .5, B.ch * .42, M.m, 81 + k); for (let i = 0; i < 3; i++) c(at(s.H, 2.4, 8 + i * 6, 4), at(s.H, 2.4, 8 + i * 6, -4), B.wa * 1.05, B.wa * 1.05, i & 1 ? M.b : M.m, 84 + i); c(at(s.N, B.ch * 1.05, -14, 0), at(s.N, B.ch * 1.08, -16, 0), 3, 2.4, M.g, 88, { spec: 1 }); }, q => { q.K.torso = q.M.b; q.K.up = q.M.b; }],
    mecha: ['เกราะหุ่นยนต์', q => { const { c, at, s, M, B } = q; for (const u of [-5, -13, -20]) c(at(s.N, 2.4, u, B.sh * .6), at(s.N, 2.4, u, -B.sh * .6), B.ch * .8, B.ch * .8, M.a, 80); for (const k of [1, -1]) c(at(s.N, B.ch * .78, -5, k * B.sh * .56), at(s.N, B.ch * .78, -9, k * B.sh * .56), 4, 4, M.t, 84 + k); c(at(s.N, B.ch * .62, -13, 0), at(s.N, B.ch * .66, -13.4, 0), B.ch * .5, B.ch * .48, M.m, 81); c(at(s.N, B.ch * 1.04, -13, 0), at(s.N, B.ch * 1.1, -13, 0), 4.8, 4.4, M.g, 82, { flat: 5 }); c(at(s.H, 1, 9, 0), at(s.H, 1, 18, 0), B.wa * .92, B.wa * .84, M.dark2, 83, { st: 3 }); for (const k of [1, -1]) c(at(s.N, 0, -2, k * B.sh * .5), at(s.N, -3, 5, k * B.sh * .6), 4, 3, M.t, 84); }, q => { q.K.torso = q.M.m; q.K.belly = q.M.dark2; q.K.up = q.K.fore = q.K.hand = q.M.m; q.K.neck = q.M.dark2; }],
    suit: ['สูทผูกไท', q => { sleeve(q, 1, q.M.a, 1.26); fore(q, .94, q.M.a, 1.28, q.M.white); const { c, at, s, M, B } = q; c(at(s.N, B.ch * .62, -3, 0), at(s.N, B.ch * .9, -17, 0), 4.6, 1, M.white, 81); c(at(s.N, B.ch * .86, -4, 0), at(s.N, B.ch * 1.08, -18, 0), 1.7, 2.2, M.t, 82); for (const k of [1, -1]) c(at(s.N, 3, -1, k * 6), at(s.N, B.ch * .98, -18, k * 1), 3, 1.2, M.a, 83 + k); tails(q, q.M.a, 2); }, q => { q.K.torso = q.K.up = q.M.a; q.K.loose = 1; }],
    body: ['บอดี้สูทเส้นไฟ', q => { const { c, at, s, M, B } = q; for (const k of [1, -1]) { c(at(s.N, B.ch * .72, -3, k * 6), at(s.H, B.wa * .94, 14, k * 3), .9, .9, M.g, 82, { flat: 5 }); } limbs(q, 'arms', (S, E, W, g) => { const a = seg(S, E); c(V.add(a(8), s.F, B.ar * .8), V.add(a(20), s.F, B.ar * .7), .8, .8, M.g, g + 3, { flat: 5 }); }); }, q => { q.K.torso = q.K.up = q.K.fore = q.M.a; q.K.neck = q.M.a; }],
    robe: ['ชุดคลุมจอมเวท', q => { sleeve(q, 1, q.M.a, 1.5); fore(q, .9, q.M.a, 2, q.M.t); tails(q, q.M.a, 9, 1); const { c, at, s, M, B } = q; c(at(s.N, 0, 0, 8), at(s.N, 0, 0, -8), 5.6, 5.6, M.b, 81); c(at(s.N, B.ch * .8, -5, 0), at(s.N, B.ch * .9, -7, 0), 3, 2.6, M.g, 82, { spec: 1 }); c(at(s.N, B.ch * .9, -10, 0), at(s.H, B.wa * 1.24, 4, 0), 2.2, 2.4, M.t, 83); }, q => { q.K.torso = q.K.up = q.M.a; q.K.loose = 1; }],
  } },
  shoulder: { label: 'ไหล่', list: {
    none: ['ไม่ใส่', null],
    pads: ['แผ่นไหล่', q => shoulders(q, (c, S, g, k, o, M) => { c(o(0, 2, 0), o(-1, 1, k * 4), 9.4, 8, M.a, g); c(o(1, 5, k * 2), o(1, 4, k * 6), 3, 2.6, M.t, g + 1); })],
    spikes: ['ไหล่หนาม', q => shoulders(q, (c, S, g, k, o, M) => { c(o(0, 2, 0), o(-1, 1, k * 3), 9, 7.6, M.b, g); for (const [a, b] of [[-5, 8], [1, 11], [6, 7]]) c(o(a * .6, b * .5, k * 3), o(a * 1.6, b * 1.7, k * 6), 3, .4, M.m, g + 1); })],
    plate: ['เกราะไหล่ซ้อน', q => shoulders(q, (c, S, g, k, o, M) => { c(o(0, 4, 0), o(-1, 3, k * 3), 9.6, 8.4, M.m, g); c(o(0, -3, k * 2), o(0, -4, k * 4), 8.4, 7.4, M.m, g + 1); c(o(0, 9, k * 2), o(0, 9.4, k * 3), 3, 2.4, M.g, g + 2, { spec: 1 }); })],
    block: ['ไหล่หุ่นยนต์', q => shoulders(q, (c, S, g, k, o, M) => { c(o(-4, 5, k * 3), o(5, 5, k * 3), 8, 8, M.a, g); c(o(-4, -2, k * 3), o(5, -2, k * 3), 7, 7, M.a, g); c(o(8, 3, k * 5), o(8.4, 3, k * 5), 2.4, 2, M.g, g + 1, { flat: 5 }); })],
    fur: ['ขนเฟอร์', q => { shoulders(q, (c, S, g, k, o, M) => { for (let i = 0; i < 6; i++) c(o(5 - i * 2.4, 3, k * 2), o(9 - i * 4, -2 - (i % 2) * 3, k * 8), 4.4, 1, M.pale, g + (i & 1)); }); const { c, at, s, M } = q; for (let i = -3; i <= 3; i++) c(at(s.N, 0, 1, i * 3), at(s.N, 5 - Math.abs(i), -4, i * 4), 4.4, 1.6, M.pale, 86 + (i & 1)); }],
    wing: ['ปีกไหล่', q => shoulders(q, (c, S, g, k, o, M) => { c(o(0, 2, 0), o(0, 2, k * 3), 8.6, 7, M.m, g); for (let i = 0; i < 3; i++) c(o(-2, 5, k * 4), o(-10 - i * 3, 14 - i * 5, k * 10), 3, .5, i & 1 ? M.t : M.a, g + 1 + i); })],
  } },
  arms: { label: 'แขนและมือ', list: {
    none: ['มือเปล่า', null],
    wraps: ['เชือกพันมือ', q => fore(q, .72, q.M.pale, 1.12, null, { st: 6 }), q => { q.K.hand = q.M.pale; q.K.wrap = { st: 3 }; }],
    boxing: ['นวมมวย', q => limbs(q, 'arms', (S, E, W, g) => { const a = seg(W, V.add(W, V.sub(W, E))); q.c(a(-4), a(1), 6, 6.4, q.M.white, g + 6); }), q => { q.K.hand = q.M.a; q.K.fist = 1.75; }],
    gloves: ['ถุงมือเปิดนิ้ว', q => fore(q, .28, q.M.b, 1.2, q.M.t), q => { q.K.hand = q.M.b; }],
    bracer: ['ปลอกแขนโลหะ', q => limbs(q, 'arms', (S, E, W, g) => { const a = seg(E, W), L = V.len(V.sub(W, E)); q.c(a(L * .5), a(L - 1), q.B.ar * 1.06, q.B.ar * .9, q.M.m, g + 3, { st: 3 }); })],
    gauntlet: ['ถุงมือเหล็ก', q => limbs(q, 'arms', (S, E, W, g) => { const a = seg(E, W), L = V.len(V.sub(W, E)); q.c(a(L * .2), a(L), q.B.ar * 1.12, q.B.ar * 1.02, q.M.m, g + 3, { t2: .82, m2: q.M.t }); }), q => { q.K.hand = q.M.m; q.K.fist = 1.22; }],
    claws: ['กรงเล็บ', q => limbs(q, 'arms', (S, E, W, g) => { const d = V.norm(V.sub(W, E)); for (let i = -1; i <= 1; i++) { const a = V.add(V.add(W, d, 8), [0, i * 3, 0]); q.c(a, V.add(V.add(a, d, 14), [0, -2, 0]), 1.7, .4, q.M.m, g + 6); } })],
    cannon: ['แขนปืนใหญ่', q => { const [S, E, W, g] = q.arms[0], a = seg(E, W); q.c(a(4), a(22), 8, 9, q.M.m, g + 3, { st: 2 }); q.c(a(22), a(29), 9, 9.6, q.M.a, g + 4, { cut: 2 }); q.c(a(28), a(29), 5.6, 5.4, q.M.g, g + 5, { flat: 5 }); }],
    band: ['ผ้ารัดต้นแขน', q => limbs(q, 'arms', (S, E, W, g) => { const a = seg(S, E); q.c(a(12), a(14.5), q.B.ar * 1.1, q.B.ar * 1.07, q.M.a, g + 1, { z: 1 }); ribbon(q.c, V.add(a(12), q.s.Fh, -5), [-.7, -.6, 0], 2, 5, 1.4, q.M.t, g + 1, q.s); })],
    fire: ['มือไฟ', q => limbs(q, 'arms', (S, E, W, g) => { for (let i = 0; i < 6; i++) q.c(V.add(W, [0, 2, 0]), V.add(W, [-6 + i * 2.6 + lag(q.s, i) * 2, 10 + (i % 3) * 5, 5]), 5, .5, i & 1 ? q.M.f : q.M.g, g + 7, { flat: 3 + i % 3 }); })],
  } },
  waist: { label: 'เอว', list: {
    none: ['ไม่ใส่', null],
    belt: ['เข็มขัด', q => { const { c, ah, s, M, B } = q; c(ah(s.H, 0, 5, 4), ah(s.H, 0, 5, -4), B.hip + 1.8, B.hip + 1.8, M.dark2, 90, { z: 1 }); c(ah(s.H, 0, 8, 4), ah(s.H, 0, 8, -4), B.wa + 1, B.wa + 1, q.K.torso, 90); c(ah(s.H, 0, 1, 4), ah(s.H, 0, 1, -4), B.hip + 1.2, B.hip + 1.2, q.K.hip || q.K.thigh, 90); c(ah(s.H, B.hip + 1.6, 5, 0), ah(s.H, B.hip + 1.8, 4, 0), 3, 2.8, M.m, 91); }],
    sash: ['ผ้าคาดเอว', q => { const { c, ah, s, M, B } = q; c(ah(s.H, 0, 6, 4), ah(s.H, 0, 6, -4), B.hip + 1.4, B.hip + 1.4, M.t, 90); c(ah(s.H, B.hip, 5, 3), ah(s.H, B.hip + 1, 3, 3), 3, 3, M.t, 91); ribbon(c, ah(s.H, B.hip, 3, 4), [.05, -1, .1], 4, 6.4, 2.6, M.t, 91, s, .7); ribbon(c, ah(s.H, B.hip - 2, 3, 6), [-.2, -1, .1], 3, 6, 2.4, M.t, 92, s, .7); }],
    champ: ['เข็มขัดแชมป์', q => { const { c, ah, s, M, B } = q; c(ah(s.H, 0, 6, 4), ah(s.H, 0, 6, -4), B.hip + 2, B.hip + 2, M.dark, 90); c(ah(s.H, B.hip * .9, 6, 2), ah(s.H, B.hip * .9, 6, -2), 6, 6, M.m, 91); c(ah(s.H, B.hip + 5, 6, 0), ah(s.H, B.hip + 5.4, 6, 0), 2.6, 2.4, M.g, 92, { spec: 1 }); }],
    loin: ['ผ้าเตี่ยวหน้า', q => { const { c, ah, s, M, B } = q; c(ah(s.H, 0, 5, 4), ah(s.H, 0, 5, -4), B.hip + 1.8, B.hip + 1.8, M.m, 90); c(ah(s.H, B.hip, 3, 0), ah(s.H, B.hip + 4, -26, 1), 4.4, 6.6, M.a, 91, { t2: .84, m2: M.t, cut: 1 }); }],
    plates: ['เกราะเอว', q => { const { c, ah, s, M, B } = q; c(ah(s.H, 0, 5, 4), ah(s.H, 0, 5, -4), B.hip + 2, B.hip + 2, M.t, 90); for (const k of [1, 0, -1]) c(ah(s.H, B.hip * (k ? .5 : .9), 2, k * B.hip * .9), ah(s.H, B.hip * (k ? .6 : 1.1), -15, k * B.hip * 1.3), 6, 7, M.m, 91 + k, { cut: 1, t2: .8, m2: M.t }); }],
    pouch: ['กระเป๋าคาด', q => { const { c, ah, s, M, B } = q; c(ah(s.H, 0, 5, 4), ah(s.H, 0, 5, -4), B.hip + 1.6, B.hip + 1.6, M.dark2, 90, { st: 4 }); for (const k of [1, -1]) { c(ah(s.H, B.hip * .7, 3, k * B.hip * .9), ah(s.H, B.hip * .7, -2, k * B.hip * .9), 4, 4, M.b, 91); c(ah(s.H, B.hip * .7 + 3, 2, k * B.hip * .9), ah(s.H, B.hip * .7 + 3.4, 2, k * B.hip * .9), 1.3, 1.2, M.m, 92); } }],
  } },
  legs: { label: 'กางเกง', list: {
    shorts: ['กางเกงมวย', q => { hipwear(q, q.M.a, q.M.t); limbs(q, 'legs', (J, Kn, A, H, T, g) => { const e = V.mix(J, Kn, .56); q.c(J, e, 12, 14.6, q.M.a, g + 1, { t2: .84, m2: q.M.t, cut: 1 }); q.c(V.add(J, [0, 0, 5]), V.add(e, [0, 0, 7]), 7, 9, q.M.b, g + 1, { t2: .84, m2: q.M.t, cut: 1 }); }); }],
    trunks: ['กางเกงรัดรูปสั้น', q => hipwear(q, q.M.b, q.M.t), q => { q.K.hip = q.M.b; }],
    pants: ['กางเกงขายาว', q => { hipwear(q, q.M.b); limbs(q, 'legs', (J, Kn, A, H, T, g) => { q.c(J, Kn, 11.4, 8.6, q.M.b, g); q.c(Kn, V.mix(Kn, A, .92), 8.6, 7.4, q.M.b, g + 2, { cut: 1 }); }); }, q => { q.K.thigh = q.K.hip = q.M.b; }],
    jogger: ['กางเกงวอร์มแถบข้าง', q => { hipwear(q, q.M.b, q.M.t); limbs(q, 'legs', (J, Kn, A, H, T, g) => { q.c(J, Kn, 11.8, 9, q.M.b, g); q.c(Kn, V.mix(Kn, A, .84), 9, 6.4, q.M.b, g + 2, { t2: .86, m2: q.M.t }); q.c(V.add(J, [0, 0, 11 * q.B.lr / 9.6]), V.add(Kn, [0, 0, 8 * q.B.lr / 9.6]), 1.6, 1.6, q.M.t, g + 3); q.c(V.add(Kn, [0, 0, 8 * q.B.lr / 9.6]), V.add(V.mix(Kn, A, .8), [0, 0, 6 * q.B.lr / 9.6]), 1.6, 1.4, q.M.t, g + 3); }); }, q => { q.K.thigh = q.K.hip = q.M.b; }],
    baggy: ['กางเกงพอง', q => { hipwear(q, q.M.b, q.M.t); limbs(q, 'legs', (J, Kn, A, H, T, g) => { q.c(J, Kn, 13, 12.4, q.M.b, g); q.c(Kn, V.mix(Kn, A, .74), 12.4, 9, q.M.b, g); q.c(V.mix(Kn, A, .78), V.mix(Kn, A, .9), 6.4, 6, q.M.t, g + 3); }); }, q => { q.K.thigh = q.K.hip = q.M.b; }],
    hakama: ['ฮากามะ', q => { hipwear(q, q.M.b, q.M.t); limbs(q, 'legs', (J, Kn, A, H, T, g) => { q.c(J, Kn, 13, 13.6, q.M.b, g, { fold: 1 }); q.c(Kn, V.mix(Kn, A, .84), 13.6, 15, q.M.b, g, { cut: 1, fold: 1 }); }); }, q => { q.K.thigh = q.K.hip = q.M.b; }],
    skirt: ['กระโปรง', q => { hipwear(q, q.M.b, q.M.t); limbs(q, 'legs', (J, Kn, A, H, T, g) => q.c(J, V.mix(J, Kn, .5), 12, 15.5, q.M.b, 56, { t2: .84, m2: q.M.t, cut: 1, fold: 1 })); }],
    tights: ['เลกกิ้ง', q => { hipwear(q, q.M.b); }, q => { q.K.thigh = q.K.shin = q.K.hip = q.M.b; }],
    ripped: ['ยีนส์ขาด', q => { hipwear(q, q.M.b); limbs(q, 'legs', (J, Kn, A, H, T, g) => { q.c(J, V.mix(J, Kn, .84), 11, 9.4, q.M.b, g, { cut: 1 }); for (let i = 0; i < 4; i++) q.c(V.add(V.mix(J, Kn, .8), [i * 4 - 6, 0, 6 - i]), V.add(V.mix(J, Kn, 1), [i * 4.6 - 7, -2 - (i % 2) * 4, 6 - i]), 3, .5, q.M.b, g + 1); }); }, q => { q.K.hip = q.M.b; }],
    plate: ['เกราะขา', q => { hipwear(q, q.M.b, q.M.t); limbs(q, 'legs', (J, Kn, A, H, T, g) => { q.c(V.mix(J, Kn, .2), V.mix(J, Kn, .8), 11.6, 10, q.M.m, g + 1, { cut: 2 }); q.c(V.add(Kn, q.s.Fh, 4), V.add(Kn, q.s.Fh, 5), 6.6, 5.6, q.M.t, g + 3); q.c(V.mix(Kn, A, .2), V.mix(Kn, A, .92), 9, 7.4, q.M.m, g + 2, { cut: 2 }); }); }, q => { q.K.thigh = q.K.shin = q.K.hip = q.M.b; }],
    mecha: ['ขาหุ่นยนต์', q => { hipwear(q, q.M.dark2, q.M.a); limbs(q, 'legs', (J, Kn, A, H, T, g) => { q.c(V.mix(J, Kn, .15), V.mix(J, Kn, .82), 11.6, 9.6, q.M.a, g + 1, { cut: 2 }); q.c(Kn, V.add(Kn, q.s.Fh, 2), 7, 7, q.M.dark2, g + 3); q.c(V.mix(Kn, A, .16), V.mix(Kn, A, 1), 8.4, 11, q.M.a, g + 2, { cut: 1, t2: .8, m2: q.M.m }); q.c(V.add(V.mix(Kn, A, .4), q.s.Fh, 8), V.add(V.mix(Kn, A, .6), q.s.Fh, 9), 1.4, 1.4, q.M.g, g + 4, { flat: 5 }); }); }, q => { q.K.thigh = q.K.shin = q.K.foot = q.M.m; q.K.hip = q.M.dark2; }],
    fur: ['ขาขน', null, q => { q.K.thigh = q.K.shin = q.K.foot = q.K.hip = q.M.skin; }],
  } },
  feet: { label: 'รองเท้า', list: {
    bare: ['เท้าเปล่า', null],
    sneaker: ['ผ้าใบ', q => shoe(q, q.M.a, q.M.white, 5.4), q => { q.K.foot = q.M.a; }],
    boots: ['บูต', q => { limbs(q, 'legs', (J, Kn, A, H, T, g) => q.c(V.mix(Kn, A, .5), A, 8, 6.4, q.M.dark2, g + 3, { t2: 0, cut: 2 })); shoe(q, q.M.dark2, q.M.dark, 5.8); }, q => { q.K.foot = q.M.dark2; }],
    long: ['บูตยาวสี', q => { limbs(q, 'legs', (J, Kn, A, H, T, g) => { q.c(V.mix(Kn, A, .1), A, 8.4, 5.6, q.M.a, g + 3, { cut: 2 }); q.c(V.mix(Kn, A, .06), V.mix(Kn, A, .16), 9, 8.8, q.M.t, g + 4, { cut: 2 }); }); shoe(q, q.M.a, q.M.dark, 5.2); }, q => { q.K.foot = q.M.a; }],
    greave: ['รองเท้าเหล็ก', q => { limbs(q, 'legs', (J, Kn, A, H, T, g) => q.c(V.mix(Kn, A, .46), A, 8, 7, q.M.m, g + 3, { cut: 2 })); shoe(q, q.M.m, q.M.t, 6); }, q => { q.K.foot = q.M.m; }],
    wraps: ['ผ้าพันข้อเท้า', q => limbs(q, 'legs', (J, Kn, A, H, T, g) => { const a = seg(A, Kn); q.c(a(1), a(9), 5.2, 5.6, q.M.pale, g + 3, { st: 4 }); })],
    sandal: ['รองเท้าสาน', q => limbs(q, 'legs', (J, Kn, A, H, T, g) => { q.c(V.add(H, [0, -3.6, 0]), V.add(T, [2, -2.6, 0]), 2, 1.8, q.M.dark2, g + 6); q.c(V.mix(H, T, .5), V.add(V.mix(H, T, .5), [0, 0, 3]), 4.6, 4.2, q.M.dark2, g + 6); q.c(A, V.add(A, [0, 3, 0]), 5, 5, q.M.dark2, g + 6); })],
    mecha: ['เท้าหุ่นยนต์', q => shoe(q, q.M.a, q.M.dark2, 7.4), q => { q.K.foot = q.M.a; }],
  } },
  back: { label: 'ด้านหลัง', list: {
    none: ['ไม่มี', null],
    cape: ['ผ้าคลุม', q => { const { c, at, s, M, B } = q; for (let i = -3; i <= 3; i++) ribbon(c, at(s.N, -B.ch * .7, -3, i * B.sh * .32), [-.35, -1, 0], 9, 9.4, 5.6, M.a, 3 + (i & 1), s, .6, M.t); c(at(s.N, 0, -2, B.sh * .8), at(s.N, 0, -2, -B.sh * .8), 5, 5, M.t, 85); }],
    scarf: ['ผ้าพันคอปลิว', q => { const { c, at, s, M } = q; c(at(s.N, 1, 1, 6), at(s.N, 1, 1, -6), 6.6, 6.6, M.t, 85); ribbon(c, at(s.N, -8, 1, 3), [-1, .15, 0], 8, 6.6, 3.4, M.t, 86, s, 1.5); ribbon(c, at(s.N, -8, 0, 5), [-1, -.15, 0], 6, 6.4, 3, M.t, 87, s, 1.4); }],
    angel: ['ปีกขนนก', q => wings(q, q.M.white, q.M.pale, q.M.t)],
    bat: ['ปีกค้างคาว', q => { const { c, at, s, M } = q, fl = s.p.wing ?? .35; for (const k of [-1, 1]) { const o = at(s.N, -7, -8, k * 5), e = [o[0] - 22, o[1] + 26 + fl * 16 + lag(s, 0) * 2, k * 14 - 8]; c(o, e, 2.6, 2, M.b, 4); for (let i = 0; i < 4; i++) { const t = [e[0] - 30 + i * 13, e[1] - 18 - i * 14 + lag(s, i) * 2, k * 14 - 8]; for (let u = 0; u < 5; u++) c(V.mix(e, o, i / 5 + u * .04), t, 4.4, .7, M.a, 5, { z: .3 }); c(V.mix(e, o, i / 6), t, 1.5, .5, M.b, 6); } c(e, V.add(e, [2, 7, 0]), 1.8, .4, M.t, 7); } }],
    wtail: ['หางหมาป่า', q => { const { c, ah, s, M } = q; let p = ah(s.H, -9, 2, 0), a = rad(205); for (let i = 0; i < 6; i++) { a -= rad(11 + lag(s, i * .6) * 8); const n = [p[0] + Math.cos(a) * 8, p[1] + Math.sin(a) * 8, -3]; c(p, n, [4, 6, 7.4, 7, 5, 3][i], [6, 7.4, 7, 5, 3, .6][i], i > 3 ? M.pale : M.skin, 4); p = n; } }],
    ctail: ['หางเรียวยาว', q => { const { c, ah, s, M } = q; let p = ah(s.H, -9, 2, 0), a = rad(200); for (let i = 0; i < 11; i++) { a -= rad(20 + lag(s, i * .55) * 9 + (i > 7 ? 18 : 0)); const n = [p[0] + Math.cos(a) * 7, p[1] + Math.sin(a) * 7, -4]; c(p, n, 3.6 - i * .1, 3.5 - i * .1, i > 8 ? M.t : M.skin, 4); p = n; } }],
    jet: ['เจ็ตแพ็ก', q => { const { c, at, s, M, B } = q; for (const k of [1, -1]) { c(at(s.N, -B.ch - 5, -4, k * 7), at(s.N, -B.ch - 5, -26, k * 7), 7, 7, M.m, 4, { st: 2 }); c(at(s.N, -B.ch - 5, 3, k * 7), at(s.N, -B.ch - 5, 8, k * 7), 5, 1, M.a, 5); const f = at(s.N, -B.ch - 5, -31, k * 7); c(f, V.add(f, [-3, -13 - lag(s, k) * 4, 0]), 5, .5, M.f, 6, { flat: 4 }); c(f, V.add(f, [-2, -8, 0]), 3, .5, M.white, 7, { flat: 5 }); } }],
    katana: ['ดาบสะพายหลัง', q => { const { c, at, s, M, B } = q; const a = at(s.N, -B.ch - 2, 14, B.sh * .6), b = at(s.N, -B.ch - 4, -40, -B.sh * .6); c(a, b, 2.4, 2, M.dark, 4); c(a, V.add(a, V.norm(V.sub(a, b)), 14), 2, 2, M.a, 5, { st: 4 }); c(V.add(a, [0, 1, -2]), V.add(a, [0, 1, 2]), 3.8, 3.8, M.t, 6); }],
    pack: ['เป้สะพาย', q => { const { c, at, s, M, B } = q; c(at(s.N, -B.ch - 5, -8, 4), at(s.N, -B.ch - 5, -8, -4), 9.4, 9.4, M.b, 4); c(at(s.N, -B.ch - 5, -20, 4), at(s.N, -B.ch - 5, -20, -4), 10, 10, M.b, 4); c(at(s.N, -B.ch - 13, -20, 3), at(s.N, -B.ch - 13, -20, -3), 5, 5, M.t, 5); for (const k of [1, -1]) c(at(s.N, B.ch * .4, -1, k * B.sh * .6), at(s.N, B.ch * .7, -20, k * B.sh * .7), 1.8, 1.8, M.b, 86); }],
    orbs: ['ลูกพลังลอย', q => { const { c, at, s, M } = q; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + s.p.ph * 1.257; c(at(s.N, Math.cos(a) * 36 - 4, Math.sin(a) * 30 - 8, -14), at(s.N, Math.cos(a) * 36 - 4, Math.sin(a) * 30 - 7.6, -14), 5, 4.6, i & 1 ? M.f : M.g, 4 + i, { spec: 1 }); } }],
    shell: ['กระดองเต่า', q => { const { c, at, s, M, B } = q; c(at(s.N, -B.ch * .8, -16, 4), at(s.N, -B.ch * .8, -16, -4), 17, 17, M.a, 4, { dia: 1 }); c(at(s.N, -B.ch * .5, -16, 6), at(s.N, -B.ch * .5, -16, -6), 18, 18, M.t, 3); }],
  } },
  weapon: { label: 'อาวุธ', list: {
    none: ['ไม่ใช้อาวุธ', null],
    sword: ['ดาบอัศวิน', q => blade(q, (c, a, M, n) => { c(a(-9), a(6), 2, 2, M.dark2, 95); c(V.add(a(7), n, 8), V.add(a(7), n, -8), 2.2, 2.2, M.t, 96); c(a(8), a(50), 4, 3.6, M.m, 95, { z: .4 }); c(a(50), a(58), 3.6, .5, M.m, 95, { z: .4 }); c(a(-11), a(-12), 2.8, 2.4, M.g, 97, { spec: 1 }); return 56; })],
    katana: ['คาตานะ', q => blade(q, (c, a, M, n) => { c(a(-13), a(6), 2, 2, M.a, 95, { st: 4 }); c(V.add(a(7), n, 3), V.add(a(7), n, -3), 2.4, 2.4, M.t, 96); let p = a(8); for (let i = 1; i <= 6; i++) { const k = V.add(a(8 + i * 9), n, i * i * .22); c(p, k, 2.4, i > 5 ? .4 : 2.3, M.m, 95, { z: .4 }); p = k; } return 60; })],
    great: ['ดาบยักษ์', q => blade(q, (c, a, M, n) => { c(a(-14), a(6), 2.4, 2.4, M.dark2, 95, { st: 4 }); c(V.add(a(8), n, 9), V.add(a(8), n, -9), 3, 3, M.t, 96); c(a(10), a(60), 8, 9, M.m, 95, { z: .35 }); c(a(60), a(72), 9, .6, M.m, 95, { z: .35 }); c(V.add(a(14), [0, 0, 4]), V.add(a(52), [0, 0, 4]), 1.6, 1.4, M.g, 97, { flat: 5 }); return 68; })],
    laser: ['ดาบแสง', q => blade(q, (c, a, M, n) => { c(a(-8), a(7), 2.6, 2.6, M.m, 95, { st: 3 }); c(a(8), a(60), 3.2, 2.6, M.f, 95, { flat: 4 }); c(V.add(a(9), [0, 0, 4]), V.add(a(58), [0, 0, 4]), 1.4, 1, M.white, 96, { flat: 6 }); return 58; })],
    staff: ['ไม้เท้าเวท', q => blade(q, (c, a, M, n) => { c(a(-30), a(38), 2, 2.2, M.dark2, 95); for (const k of [1, -1]) c(a(38), V.add(a(50), n, k * 7), 2.2, 1, M.t, 96); c(a(49), a(50), 5.6, 5.4, M.g, 97, { spec: 1 }); return 50; })],
    spear: ['หอก', q => blade(q, (c, a, M, n) => { c(a(-34), a(44), 1.9, 1.9, M.dark2, 95); c(a(42), a(47), 3.4, 3, M.t, 96); c(a(46), a(66), 4.6, .5, M.m, 97, { z: .4 }); return 64; })],
    hammer: ['ค้อนสงคราม', q => blade(q, (c, a, M, n) => { c(a(-20), a(44), 2.4, 2.4, M.dark2, 95); c(V.add(a(46), n, 11), V.add(a(46), n, -11), 9, 9, M.m, 96, { cut: 2 }); c(V.add(a(46), n, 11), V.add(a(46), n, 14), 9.6, 9.6, M.t, 97, { cut: 2 }); c(V.add(a(46), n, -14), V.add(a(46), n, -11), 9.6, 9.6, M.t, 97, { cut: 2 }); return 50; })],
    club: ['กระบองหนาม', q => blade(q, (c, a, M, n) => { c(a(-12), a(16), 2.6, 2.8, M.dark2, 95); c(a(14), a(58), 3.8, 8.4, M.dark2, 95, { cut: 1 }); for (const t of [18, 32, 46, 56]) c(a(t), a(t + 3), 4.8 + (t - 14) * .11, 5 + (t - 14) * .11, M.m, 96, { cut: 2 }); for (const t of [26, 40, 52]) for (const k of [1, -1, 0]) c(a(t), V.add(V.add(a(t), n, k * 13), [0, 0, k ? 3 : 13]), 3, .4, M.m, 98); return 60; })],
    axe: ['ขวาน', q => blade(q, (c, a, M, n) => { c(a(-18), a(48), 2.2, 2.2, M.dark2, 95); for (let i = 0; i < 6; i++) c(V.add(a(40), n, 2), V.add(a(28 + i * 5), n, 18 - Math.abs(i - 2.5) * 1.6), 4, 1.6, M.m, 96, { z: .4 }); c(a(48), a(56), 2.4, .4, M.m, 97); return 50; })],
    wrench: ['ประแจ', q => blade(q, (c, a, M, n) => { c(a(-12), a(38), 3, 3.2, M.m, 95); c(a(40), a(44), 7, 7, M.m, 96); for (const k of [1, -1]) c(V.add(a(44), n, k * 6), V.add(a(54), n, k * 5), 3.4, 2.6, M.m, 96); return 50; })],
    bat: ['ไม้เบสบอล', q => blade(q, (c, a, M, n) => { c(a(-12), a(10), 2, 2.2, M.b, 95, { st: 4 }); c(a(10), a(50), 2.6, 5, M.t, 95); c(a(50), a(54), 5, 4, M.t, 95); return 52; })],
    scythe: ['เคียว', q => blade(q, (c, a, M, n) => { c(a(-30), a(50), 2, 2, M.dark2, 95); let p = a(50); for (let i = 1; i <= 6; i++) { const k = V.add(a(52 - i * i * .8), n, i * 6.4); c(p, k, 5.4 - i * .7, 4.8 - i * .76, M.m, 96, { z: .4 }); p = k; } return 50; })],
  } },
};
// helpers shared by several garments
function sleeve(q, t, m, k, hem) { limbs(q, 'arms', (S, E, W, g) => q.c(S, V.mix(S, E, t), q.B.ar * k * 1.04, q.B.ar * k, m, g + 1, t < 1 ? { t2: .84, m2: hem || m, cut: 1 } : null)); }
function fore(q, t, m, k, hem, x) { limbs(q, 'arms', (S, E, W, g) => q.c(x ? V.mix(E, W, 1 - t) : E, x ? W : V.mix(E, W, t), q.B.ar * .86 * k, q.B.ar * .7 * k, m, g + 3, x || { t2: .84, m2: hem || m, cut: 1 })); }
function jacket(q) { const { c, at, s, M, B } = q; for (const k of [1, -1]) { c(at(s.N, B.ch * .1, -8, k * B.sh * .74), at(s.H, 0, 3, k * B.wa * 1.02), B.ch * .74, B.ch * .56, M.a, 80 + k); c(at(s.N, B.ch * .5, 0, k * B.sh * .42), at(s.N, B.ch * .72, -13, k * B.sh * .56), 3.4, 2.4, M.t, 83 + k); } c(at(s.N, -B.ch * .4, -4, B.sh * .5), at(s.N, -B.ch * .4, -4, -B.sh * .5), B.ch * .8, B.ch * .8, M.a, 80); c(at(s.N, -4, 1, 5), at(s.N, -4, 1, -5), 5, 5, M.t, 86); }
function tails(q, m, n, front) { const { c, ah, s, B, M } = q; for (let i = -2; i <= 2; i++) ribbon(c, ah(s.H, -B.hip * .7, 2, i * B.hip * .5), [-.25, -1, 0], n, 6.6, 5.4, m, 8 + (i & 1), s, .55, M.t); limbs(q, 'legs', (J, Kn, A, H, T, g, k) => { c(J, V.mix(J, Kn, Math.min(.92, n * .14)), 12.4, 13.4, m, g, { cut: 1, t2: .9, m2: M.t }); if (front) c(Kn, V.mix(Kn, A, .55), 13.4, 14.6, m, g, { cut: 1, t2: .84, m2: M.t }); }); }
function hipwear(q, m, hem) { const { c, ah, s, B, M } = q; c(ah(s.H, 0, 1, 4), ah(s.H, 0, 1, -4), B.hip + 2, B.hip + 2, m, 90); c(ah(s.H, 0, -5, 3), ah(s.H, 0, -5, -3), B.hip + .8, B.hip + .8, m, 90); if (hem) c(ah(s.H, 0, 5.4, 4), ah(s.H, 0, 5.4, -4), B.hip + 1.6, B.hip + 1.6, hem, 89); }
function shoe(q, m, sole, r) { limbs(q, 'legs', (J, Kn, A, H, T, g) => { q.c(H, T, r, r * .82, m, g + 5); q.c(A, H, r * .9, r, m, g + 5); q.c(V.add(H, [-1, -r * .72, 0]), V.add(T, [3, -r * .5, 0]), r * .5, r * .46, sole, g + 6); }); }
function shoulders(q, fn) { const { F, U, R } = q.s; [[q.s.S1, 1, 25], [q.s.S2, -1, 35]].forEach(([S, k, g]) => fn(q.c, S, g, k, (a, b, r) => off(S, F, U, R, a, b, r), q.M)); }
function wings(q, m1, m2, tip) { const { c, at, s } = q, fl = s.p.wing ?? .35; for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { const a = rad(28 + i * 21 - fl * 74 + lag(s, 0) * 5), L = 46 - Math.abs(i - 2) * 4.5, o = at(s.N, -7, -8, k * 5), e = [o[0] - Math.cos(a) * L, o[1] + Math.cos(a - .9) * L * .9, k * (12 + i) - 8]; c(o, V.mix(o, e, .55), 2.5, 5, i % 2 ? m1 : m2, 3 + i, { z: .5 }); c(V.mix(o, e, .5), e, 4.8, 1, i % 2 ? m1 : m2, 3 + i, { z: .5, t2: .72, m2: tip }); } }
function blade(q, fn) { const { s, c, M } = q, d = V.norm(V.sub(s.W1, s.E1)), n = V.norm(s.p.club || [-.85, .7, .3]), g = V.add(s.W1, d, 5), L = fn(c, t => V.add(g, n, t), M, V.norm([n[1], -n[0], 0])); s.tip = V.add(g, n, L); }

function face(q, o = {}) {
  const { c, f, M, s, B } = q, D = M.dark, fem = B.fem, eye = s.p.blink ? 'shut' : o.eye, big = eye === 'big' ? 1.4 : 1;
  c(f(-1.5, 3, 0), f(-.5, 1, 0), 10.4, 9.8, M.skin, 60); c(f(1.4, -3, 0), f(3.6, -7.4, 0), 7.7, fem ? 4 : 5.2, M.skin, 60);
  if (!fem) c(f(5, -8.6, 1.4), f(5, -8.6, -1.4), 3.2, 3.2, M.skin, 60);
  for (const k of [1, -1]) {
    c(f(5.2, -2.6, k * 4), f(2.6, -1.8, k * 6.2), 3.4, 3, M.skin, 60);
    if (eye === 'shut') c(f(9, .6, k * 2.2), f(7.6, 1, k * 5.6), .6, .5, D, 62, { flat: 0 });
    else {
      c(f(8.1, .9, k * 2.7), f(7, 1.1, k * 5.1), 1.7 * big, 1.35 * big, eye === 'glow' ? M.e : M.white, 61, { flat: 5 });
      if (eye !== 'glow') { c(f(9.2, .9, k * 3.5), f(9.1, .8, k * 3.7), 1.25 * big, 1.2 * big, M.e, 61, { flat: 2 }); c(f(10, .9, k * 3.6), f(10, .9, k * 3.6), .6, .6, D, 61, { flat: 0 }); }
      c(f(9.2, 2.2 * big, k * 2), f(7.6, 2.5 * big, k * 5.9), .55, .5, D, 62, { flat: 0 }); if (fem) c(f(7.7, 2.3, k * 5.6), f(6.6, 3.4, k * 7.2), .55, .3, D, 62, { flat: 0 });
    }
    const an = s.p.mo ? 1.5 : .7; c(f(9.4, 4.6 * (big > 1 ? 1.1 : 1) - an, k * 1.7), f(7.4, 5.3, k * 6.3), o.brow || (fem ? .62 : 1.05), .5, M.hair, 62, { flat: 1 });
    c(f(-1, 0, k * 9.4), f(-1.5, 2, k * 9.6), 2.5, 2.6, M.skin, 63);
  }
  c(f(8.6, 1.4, 0), f(10.2, -2.3, 0), 1.1, (fem ? 1.25 : 1.75) * (o.nose || 1), M.skin, 64);
  if (s.p.mo) { c(f(8, -6.2, 1.8), f(8, -6.2, -1.8), 1.9, 1.9, M.mouth, 65, { flat: 1 }); c(f(9, -5.1, 1.6), f(9, -5.1, -1.6), .6, .6, M.white, 65, { flat: 5 }); }
  else { c(f(8.7, -5.9, 1.9), f(8.7, -5.9, -1.9), fem ? .95 : .6, fem ? .95 : .6, fem ? M.lip : D, 65, { flat: fem ? 3 : 1 }); if (!fem) c(f(8.2, -7.3, 1.3), f(8.2, -7.3, -1.3), .9, .9, M.skin, 66); }
}
const SLOTS = Object.keys(PARTS);
function dress(D, s, c, M, only) {
  const art = !only && D.art ? D.art.p : null; let slot = '';
  if (only || art) { const c0 = c; c = (a, b, ra, rb, m, g, e) => { const r = regionOf(slot, g, q.hip); if (only && ((g >= 30 && g < 40) || (g >= 50 && g < 60))) return; if (only ? r !== only : art[r]) return; c0(a, b, ra, rb, m, g, e); }; }
  const B = D.B, { F, U, R, Fh, Uh, Rh } = s, h = B.hr, L = D.look, sk = M.skin;
  const q = { s, B, M, K: { torso: sk, up: sk, fore: sk, hand: sk, thigh: sk, shin: sk, foot: sk }, at: (o, f, u, r) => off(o, F, U, R, f, u, r), ah: (o, f, u, r) => off(o, Fh, Uh, Rh, f, u, r), f: (a, u, r) => off(s.C, s.Ff, s.Uf, s.Rf, a * h, u * h, r * h), c,
    arms: [[s.S1, s.E1, s.W1, 20], [s.S2, s.E2, s.W2, 30]], legs: [[s.J1, s.K1, s.A1, s.H1, s.T1, 40], [s.J2, s.K2, s.A2, s.H2, s.T2, 50]] };
  const get = k => PARTS[k].list[L[k]] || Object.values(PARTS[k].list)[0];
  for (const k of ['top', 'legs', 'feet', 'arms']) { const p = get(k); if (p[2]) p[2](q); }
  human(q);
  const lk = B.lr / 9.6, legC = lk <= 1 ? c : (a, b, ra, rb, m, g, e) => g >= 40 && g < 64 ? c(a, b, ra * lk, rb * lk, m, g, e) : c(a, b, ra, rb, m, g, e), sk2 = Math.max(.8, B.ar / 7), shC = (a, b, ra, rb, m, g, e) => c(a, b, ra * sk2, rb * sk2, m, g, e);
  const headC = h === 1 ? c : (a, b, ra, rb, m, g, e) => c(a, b, ra * h, rb * h, m, g, e);
  for (const k of SLOTS) { const p = get(k); if (!p[1]) continue; if (k === 'hair' && ['helmet', 'knight', 'hood'].includes(L.head)) continue; q.c = 'face,hair,head,fx'.includes(k) ? headC : k === 'legs' || k === 'feet' ? legC : k === 'shoulder' ? shC : c; slot = k; p[1](q); }
  if (art && art.weapon) s.tip = V.add(V.add(s.W1, V.norm(V.sub(s.W1, s.E1)), 5), V.norm(s.p.club || [-.85, .7, .3]), weaponLen(art.weapon));
  if (s.tip === undefined) s.tip = s.W1;
}
