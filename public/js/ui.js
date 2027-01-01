// Tournament-poster interface: cobalt ground, cream and yellow slabs cut on a slant, heavy ink edges.
const UC = { ink: C(INK), cob: C('#2347c5'), cob2: C('#1c3aa8'), cob3: C('#2f58e0'), yel: C('#ffd21f'), red: C('#f0392b'), cream: C('#fff4dc') };
const panels = {};
function panel(g, x, y, w, h, kind = '') {
  const key = w + 'x' + h + kind; let c = panels[key];
  if (!c) { const btn = kind === 'btn' || kind === 'on', sk = btn ? Math.min(8, h * .22) : 0, p = new Pix(w + 6, h + 6), on = kind === 'on';
    const slab = (dx, dy, m, col) => p.poly([[sk + dx + m, dy + m], [w + dx - m, dy + m], [w - sk + dx - m, h + dy - m], [dx + m, h + dy - m]], col);
    slab(3, 4, 0, on ? UC.red : UC.ink); slab(0, 0, 0, UC.ink);
    if (btn) { slab(0, 0, 2, (a, b) => on ? (b < h * .5 ? C('#ffe14a') : UC.yel) : b > h * .82 ? C('#e6d3ac') : UC.cream); if (on) p.rect(sk + 3, 3, w - sk - 8, 1, C('#fff9c8')); }
    else { slab(0, 0, 2, (a, b) => { const t = b / h + (BAYER[(b & 3) * 4 + (a & 3)] - .5) * .3; return t < .5 ? C('#1f2560') : C('#191d4e'); }); if (kind === 'big') { p.rect(2, 2, w - 4, 6, UC.yel); for (let i = 0; i < w - 4; i += 10) p.poly([[i + 6, 2], [i + 11, 2], [i + 7, 8], [i + 2, 8]], UC.ink); } p.rect(2, h - 4, w - 4, 2, C('#3a46a0')); }
    c = panels[key] = p.canvas(); }
  g.drawImage(c, x, y);
}
let grd; const dots = {};
function arena(g, t, a = '#2347c5', b = '#1c3aa8', c = '#16308f') { // moving diagonal bands and halftone
  const key = a + b; if (!dots[key]) { const p = new Pix(VW + 128, VH), A = C(a), B = C(b), D = C(c); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.d[y * p.w + x] = (((x + y * .5) / 64) | 0) % 2 ? A : B; for (let y = 4; y < p.h; y += 8) for (let x = (y / 8 | 0) % 2 * 4; x < p.w; x += 8) { const r = (y / p.h) ** 1.6 * 4.4; if (r > .7) p.disc(x, y, r, r, D); } dots[key] = p.canvas(); }
  g.drawImage(dots[key], -((t * .35) % 128) | 0, 0);
}
function burst(g, cx, cy, t, a, b, R = 520, n = 14) { for (let i = 0; i < n; i++) { const q = (i + t * .0025) / n * 6.283, w = 3.1416 / n; g.fillStyle = b; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(q) * R, cy + Math.sin(q) * R); g.lineTo(cx + Math.cos(q + w) * R, cy + Math.sin(q + w) * R); g.fill(); } }

// ---- covers: 96 x 72 pictures for the select screen -------------------------------------
const CW = 96, CH = 72;
const starPts = (x, y, R, r, n, a0 = -1.5708) => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + i / n * 3.1416, q = i % 2 ? r : R; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
const COVER_BG = {
  plain: ['สีเรียบ', () => 0], grad: ['ไล่สี', (x, y, w, h) => y / h + (BAYER[(y & 3) * 4 + (x & 3)] - .5) * .4 > .5],
  rays: ['แสงแฉก', (x, y, w, h) => ((Math.atan2(y - h * .62, x - w * .5) / 3.1416 * 9 + 20) | 0) % 2], stripes: ['ลายทาง', (x, y) => ((x + y) / 12 | 0) % 2], bars: ['แถบตั้ง', x => (x / 10 | 0) % 2],
  check: ['ตารางหมากรุก', (x, y) => ((x / 10 | 0) + (y / 10 | 0)) % 2], dots: ['จุดฮาล์ฟโทน', (x, y, w, h) => Math.hypot((x % 8) - 4, (y % 8) - 4) < y / h * 5], grid: ['ตารางไซเบอร์', (x, y, w, h) => y > h * .55 ? ((x - w / 2) / (y - h * .5) * 9 + 900 | 0) % 6 === 0 || [.6, .68, .8, .95].some(k => Math.abs(y - h * k) < .7) : (x * 7 + y * 13) % 61 === 0],
  stars: ['ดวงดาว', (x, y) => (x * 131 + y * 71 + ((x * y) % 13)) % 97 < 3], moon: ['พระจันทร์', (x, y, w, h) => Math.hypot(x - w * .68, y - h * .36) < h * .3], flame: ['เปลวไฟ', (x, y, w, h) => y > h * (.62 + Math.sin(x * .33) * .16 + Math.sin(x * .71 + 1) * .1)], bolt: ['สายฟ้า', (x, y, w, h) => { const k = (x - w * .5) + (y - h / 2) * .5 + (y > h * .5 ? 12 : -4); return Math.abs(k) < 9 - Math.abs(y - h / 2) * .12; }],
  city: ['เงาเมือง', (x, y, w, h) => { const b = (x / 9 | 0), H = h * (.35 + ((b * 37) % 11) / 24); return y > h - H && !((x % 3 === 1) && (y % 5 === 2) && (b * 7 + (y / 5 | 0) * 3) % 4 === 0); }], swirl: ['ก้นหอย', (x, y, w, h) => ((Math.atan2(y - h / 2, x - w / 2) / 6.283 * 4 + Math.hypot(x - w / 2, y - h / 2) / 13 + 20) | 0) % 2],
};
const COVER_BD = { none: 'ไม่มีกรอบ', thin: 'เส้นบาง', thick: 'เส้นหนา', double: 'สองชั้น', corner: 'มุมเหล็ก', torn: 'ขอบขาด' };
const STICKERS = { star: 'ดาว', bolt: 'สายฟ้า', heart: 'หัวใจ', flame: 'ไฟ', skull: 'กะโหลก', crown: 'มงกุฎ', burst: 'ระเบิด', slash: 'รอยฟัน', moon: 'จันทร์', drop: 'หยดน้ำ', eye: 'ดวงตา', ring: 'วงแหวน', arrow: 'ลูกศร', gear: 'เฟือง', note: 'ตัวโน้ต', diamond: 'เพชร' };
function stickerAt(k, u, v) { // unit shape test, returns 0 none, 1 colour, 2 light, 3 dark
  const d = Math.hypot(u, v), a = Math.atan2(v, u);
  switch (k) {
    case 'star': { const q = ((a + 1.5708) / 6.283 * 5 % 1 + 1) % 1, r = .42 + .58 * Math.abs(q * 2 - 1) ** 1.3; return d < r ? (u + v < -.3 ? 2 : 1) : 0; }
    case 'bolt': { const x = u + v * .35; return (v < .12 && x > -.35 && x < .3 && v > -1) || (v >= -.12 && v < 1 && x > -.1 - (1 - v) * .1 && x < .5 - v * .5) ? (u < -.1 ? 2 : 1) : 0; }
    case 'heart': { const x = u * 1.15, y = -v * 1.1 + .1, q = x * x + y * y - .45; return q ** 3 - x * x * y ** 3 * 1.6 < 0 ? (u < -.25 && v < -.1 ? 2 : 1) : 0; }
    case 'flame': { const r = .62 * Math.sqrt(Math.max(0, 1 - ((v - .35) / .65) ** 2)), w = v < .2 ? Math.max(0, (v + 1) / 1.2) * .56 + Math.sin(v * 9) * .08 : r; return Math.abs(u) < w && v < 1 ? (Math.abs(u) < w * .5 && v > .1 ? 2 : 1) : 0; }
    case 'skull': { if (Math.hypot(u, v + .2) < .74 || (Math.abs(u) < .42 && v > 0 && v < .85)) { if (Math.hypot(Math.abs(u) - .32, v + .12) < .22 || (Math.abs(u) < .08 && v > .2 && v < .36) || (v > .5 && Math.abs((u * 5 + 10) % 1 - .5) < .16)) return 3; return u + v < -.6 ? 2 : 1; } return 0; }
    case 'crown': return v > .3 && v < .75 && Math.abs(u) < .85 ? (v > .55 ? 3 : 1) : v <= .3 && v > -.7 && Math.abs(u) < .85 && v > -.7 + Math.abs(((u + .85) / .85 * 1.5) % 1 - .5) * 1.9 ? (u < -.2 ? 2 : 1) : 0;
    case 'burst': { const r = .56 + .44 * Math.abs(((a + 3.2) / 6.283 * 11) % 1 * 2 - 1); return d < r ? (d < r * .55 ? 2 : 1) : 0; }
    case 'slash': { for (const o of [-.5, 0, .5]) { const x = u + v * .5 + o; if (Math.abs(x) < .13 * (1 - v * v) + .02 && Math.abs(v) < 1) return Math.abs(x) < .05 ? 2 : 1; } return 0; }
    case 'moon': return d < .95 && Math.hypot(u - .42, v + .16) > .76 ? (u < -.6 ? 2 : 1) : 0;
    case 'drop': { const w = v < .2 ? (v + 1) / 1.2 * .6 : Math.sqrt(Math.max(0, 1 - ((v - .3) / .68) ** 2)) * .62; return v < 1 && v > -1 && Math.abs(u) < w ? (u < -.2 && v > .1 ? 2 : 1) : 0; }
    case 'eye': { const w = .62 * Math.sqrt(Math.max(0, 1 - u * u)); return Math.abs(v) < w ? (d < .2 ? 3 : d < .42 ? 1 : 2) : 0; }
    case 'ring': return d < .95 && d > .62 ? (v < -.3 ? 2 : 1) : 0;
    case 'arrow': return (u < .1 && Math.abs(v) < .3 && u > -.95) || (u >= .1 && Math.abs(v) < (.95 - u) * .95) ? (v < -.12 ? 2 : 1) : 0;
    case 'gear': { const r = Math.abs(((a + 3.2) / 6.283 * 8) % 1 - .5) < .26 ? .96 : .74; return d < r && d > .3 ? (u + v < -.4 ? 2 : 1) : 0; }
    case 'note': return Math.hypot((u + .3) / .4, (v - .6) / .32) < 1 || (u > 0 && u < .14 && v > -.9 && v < .6) || (u >= .1 && u < .62 && Math.abs(v + .7 - (u - .1) * .7) < .2) ? 1 : 0;
    case 'diamond': return v > -.6 && v < -.15 ? (Math.abs(u) < .55 + (v + .6) * .9 ? (u < 0 ? 2 : 1) : 0) : v >= -.15 && Math.abs(u) < (.95 - v) * .87 ? (u < -.1 ? 2 : 1) : 0;
  } return 0;
}
function stampSticker(p, q) { const R = 11 * q.s, c = ramp(q.c), ca = Math.cos(rad(q.r)), sa = Math.sin(rad(q.r)), T = (x, y) => { const X = (x - q.x) / R * (q.f ? -1 : 1), Y = (y - q.y) / R; return stickerAt(q.k, X * ca + Y * sa, -X * sa + Y * ca); }; for (let y = Math.floor(q.y - R * 1.5); y <= q.y + R * 1.5; y++) for (let x = Math.floor(q.x - R * 1.5); x <= q.x + R * 1.5; x++) { const v = T(x + .5, y + .5); if (v) p.set(x, y, v === 3 ? UC.ink : c[v === 2 ? 5 : 3]); else if (T(x + 1.5, y + .5) || T(x - .5, y + .5) || T(x + .5, y + 1.5) || T(x + .5, y - .5)) p.set(x, y, UC.ink); } }
const covers = new Map();
// where the head sits inside a rendered picture
const headOf = f => { const h = f.xf(f.s.C); return [h[0] - (f.x0 || 0), h[1] - (f.y0 || 0)]; };
function cover(D, pal = 0) {
  const key = D.key + '/' + pal; let c = covers.get(key); if (c) return c;
  const K = D.cover, p = new Pix(CW, CH), a = C(K.c1), b = C(K.c2), fn = COVER_BG[K.bg][1]; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) p.d[y * CW + x] = fn(x, y, CW, CH) ? b : a;
  const can = mkCanvas(CW, CH), g = can.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(p.canvas(), 0, 0);
  if (D.sheet) { const s = sheetPic(D, pal, { k: 'cov' }, 1); g.drawImage(s.img, 50 - s.hx, 34 - s.hy); }
  else { const A = animOf(D, K.an), fr = clamp(K.fr, 0, A.f.length - 1), z = K.z, w = 320, h = 320, f = renderFrame(D, pal, { ...A.f[fr], fy: (A.f[fr].fy || 0) + 14 }, z / D.B.sc, null, { w, h, ox: 150, oy: 150 + (D.B.to + (A.f[fr].hy || 70) + (A.f[fr].oy || 0) + 10) * z, px: A.px && A.px[fr] }), hd = headOf(f);
  g.save(); g.translate(Math.round(CW / 2 + K.x), Math.round(CH * .44 - K.y)); g.rotate(rad(K.rot)); if (K.flip) g.scale(-1, 1); g.drawImage(f.img, Math.round(-hd[0]), Math.round(-hd[1])); g.restore(); }
  const q = new Pix(CW, CH); for (const s of K.st) stampSticker(q, s);
  const bc = C(K.bc), bl = ramp(K.bc)[5]; const edge = n => { q.rect(0, 0, CW, n, bc); q.rect(0, CH - n, CW, n, bc); q.rect(0, 0, n, CH, bc); q.rect(CW - n, 0, n, CH, bc); };
  if (K.bd === 'thin') edge(1); if (K.bd === 'thick') edge(3); if (K.bd === 'double') { edge(4); for (const [x, y, w, h] of [[2, 2, CW - 4, 1], [2, CH - 3, CW - 4, 1], [2, 2, 1, CH - 4], [CW - 3, 2, 1, CH - 4]]) q.rect(x, y, w, h, bl); }
  if (K.bd === 'corner') { edge(1); for (const [x, y, sx, sy] of [[0, 0, 1, 1], [CW - 1, 0, -1, 1], [0, CH - 1, 1, -1], [CW - 1, CH - 1, -1, -1]]) for (let i = 0; i < 16; i++) for (let j = 0; j < 16 - i; j++) q.set(x + i * sx, y + j * sy, i + j > 12 ? bl : bc); }
  if (K.bd === 'torn') for (let i = 0; i < CW; i++) { const n = 3 + ((i * 37) % 7 > 3 ? 2 : 0) + ((i * 13) % 5 > 2 ? 1 : 0); q.rect(i, 0, 1, n, bc); q.rect(i, CH - n, 1, n, bc); }
  g.drawImage(q.canvas(), 0, 0);
  if (K.txt) text(g, D.name, CW / 2, CH - 7, 12, { col: K.tc, out: INK, al: 'c' });
  if (K.px) { const d = decPx(K.px, CW * CH), o = new Pix(CW, CH); for (let i = 0; i < d.length; i++) if (d[i] && d[i] !== CUT) o.d[i] = u12(d[i]); g.drawImage(o.canvas(), 0, 0); }
  if (covers.size > 40) covers.clear(); covers.set(key, can); return can;
}
// ---- big moving picture of a fighter, drawn a frame at a time and then kept ----------------
const bigs = new Map();
function avatarPic(D, pal, t, z = 1.5, name = 'avatar', budget = 1) {
  if (D.sheet) { const A = animOf(D, name); return sheetPic(D, pal, A.f[(t / A.sp | 0) % A.f.length], z); }
  const key = D.key + '/' + pal + '/' + z + name; let S = bigs.get(key); if (!S) { if (bigs.size > 16) bigs.delete(bigs.keys().next().value); bigs.set(key, S = []); }
  const A = animOf(D, name), n = A.f.length, i = (t / A.sp | 0) % n;
  for (let k = 0; k < n && budget > 0; k++) { const j = (i + k) % n; if (!S[j]) { S[j] = renderFrame(D, pal, { ...A.f[j], fy: (A.f[j].fy || 0) + 10, ph: j / n, wind: Math.max(.15, A.f[j].wind || 0) }, z / Math.max(1, D.B.sc * .94), null, { w: 560, h: 480, ox: 260, oy: 430, px: A.px && A.px[j] }); budget--; } }
  for (let k = 0; k < n; k++) if (S[(i - k + n) % n]) return S[(i - k + n) % n];
}
const forget = key => { dropSprites(key); for (const m of [covers, bigs]) for (const k of [...m.keys()]) if (k.startsWith(key + '/')) m.delete(k); for (const k of [...matCache.keys()]) if (k.startsWith(key + '/')) matCache.delete(k); };
function icon(D, pal) { const key = D.key + '/' + pal + '/icon'; let c = covers.get(key); if (c) return c; if (D.sheet) { c = mkCanvas(74, 60); const s = sheetPic(D, pal, { k: 'ico' }, 1); c.getContext('2d').drawImage(s.img, 29 - s.hx, 24 - s.hy); if (s.mir) { c.mir = mkCanvas(74, 60); c.mir.getContext('2d').drawImage(s.mir, 29 - s.hx, 24 - s.hy); } covers.set(key, c); return c; } const z = 1.3, oy = 40 + (D.B.to + 84) * z, f = renderFrame(D, pal, { ...animOf(D, 'idle').f[0], hd: 0, ln: 4, rot: 0, hx: 0, hy: 70, ox: 0, oy: 0, fy: 14, h1: [4, -40, 14], h2: [10, -40, -10] }, z / D.B.sc, null, { w: 74, h: 60, ox: 28, oy }); c = mkCanvas(74, 60); c.getContext('2d').drawImage(f.img, 28 - f.ax, oy - f.ay); covers.set(key, c); return c; }

function portrait(D, pal, z = 2.35) { const key = D.key + '/' + pal + '/bust' + z; let c = covers.get(key); if (c) return c; if (D.sheet) return sheetPic(D, pal, { k: z < 2.5 && D.sheet.fr.cut ? 'cut' : 'bust' }, 1); const a = animOf(D, 'idle').f[0], w = 150 + 100 * z | 0, h = 120 + 100 * z | 0, f = renderFrame(D, pal, { ...a, fy: 20, oy: 0 }, z / Math.max(.9, D.B.sc), null, { w, h, ox: w * .42 | 0, oy: 62 * z + (D.B.to + (a.hy || 70) + 10) * z | 0 }); [f.hx, f.hy] = headOf(f); covers.set(key, f); return f; }
const fxr = {}; const fxRamp = (D, pal) => fxr[D.pal[pal].f] || (fxr[D.pal[pal].f] = { r: ramp(D.pal[pal].f), h: D.pal[pal].f });
const css = v => '#' + [v & 255, v >> 8 & 255, v >> 16 & 255].map(x => x.toString(16).padStart(2, '0')).join('');
const shotPics = {};
function shotPic(look, col, t) { // eight-frame projectile pictures
  const f = (t >> 1) % 8, key = look + col + f; let c = shotPics[key]; if (c) return c; const p = new Pix(56, 40), r = ramp(col), cx = 30, cy = 20, a = f / 8 * 6.283, W = C('#fffdf0');
  const spin = (fn) => { for (let y = 0; y < 40; y++) for (let x = 0; x < 56; x++) { const X = x + .5 - cx, Y = y + .5 - cy, v = fn(X * Math.cos(a) + Y * Math.sin(a), -X * Math.sin(a) + Y * Math.cos(a), X, Y); if (v) p.set(x, y, v); } };
  const st = { star: ['star', 13], heart: ['heart', 13], skull: ['skull', 14], note: ['note', 14] }[look];
  if (look === 'star') spin((x, y) => { const v = stickerAt('burst', x / 14, y / 14), q = stickerAt('star', x / 15, y / 15); return Math.hypot(x, y) < 3 ? UC.ink : q ? r[q === 2 ? 6 : 4] : 0; });
  else if (st) { for (let y = 0; y < 40; y++) for (let x = 0; x < 56; x++) { const v = stickerAt(st[0], (x + .5 - cx) / st[1], (y + .5 - cy) / st[1]); if (v) p.set(x, y, v === 3 ? UC.ink : r[v === 2 ? 6 : 4]); } }
  else if (look === 'wave') for (let y = 0; y < 40; y++) for (let x = 0; x < 56; x++) { const X = x - 18, Y = y - 20, d = Math.hypot(X, Y), e = Math.hypot(X + 9, Y); if (d < 19 && e > 19 && X > -4) p.set(x, y, d > 16 ? W : d > 12 ? r[5] : r[3]); }
  else if (look === 'fist') { p.disc(34, 20, 11, 10, (x, y, u, v) => r[u + v < -.4 ? 6 : u - v > .7 ? 3 : 4]); for (let i = 0; i < 4; i++) p.disc(43, 13 + i * 4.6, 3.4, 2.6, r[5]); p.rect(25, 24, 14, 5, r[3]); for (let i = 0; i < 3; i++) p.rect(2 + ((f * 3 + i * 7) % 12), 12 + i * 7, 18, 2, r[i + 3]); }
  else if (look === 'bolt') { let y = 20; for (let x = 4; x < 52; x += 6) { const n = 20 + ((x * 7 + f * 13) % 15) - 7; p.line(x, y, x + 6, n, r[4], 5); p.line(x, y, x + 6, n, W, 2); y = n; } }
  else if (look === 'pawn') { for (let i = 0; i < 4; i++) p.rect(1 + ((f * 5 + i * 9) % 14), 10 + i * 6, 15, 2, r[i % 3 + 2]); const T = (x, y) => Math.hypot(x, y + 8) < 5.4 || (y >= -4 && y < -2 && Math.abs(x) < 5.4) || (y >= -2 && y < 7 && Math.abs(x) < 2.4 + (y + 2) * .32) || (y >= 7 && y < 12 && Math.abs(x) < 7.6); spin((x, y) => T(x, y) ? (x < -1.2 ? W : x > 2.6 ? r[3] : r[5]) : T(x + 1.3, y) || T(x - 1.3, y) || T(x, y + 1.3) || T(x, y - 1.3) ? UC.ink : 0); }
  else if (look === 'card') spin((x, y) => Math.abs(x) < 8 && Math.abs(y) < 11 ? (Math.abs(x) > 6.6 || Math.abs(y) > 9.6 ? UC.ink : stickerAt('diamond', x / 6, y / 7) ? r[3] : W) : 0);
  else { for (let i = 5; i > 0; i--) p.disc(cx - i * 4.4, cy + Math.sin(f + i) * 2.4, 11 - i * 1.7, 9 - i * 1.4, r[i > 3 ? 2 : i > 1 ? 3 : 4]); p.disc(cx, cy, 11, 10, (x, y, u, v) => { const d = Math.hypot(u, v); return look === 'orb' ? (Math.hypot(u + .35, v + .35) < .28 ? W : d > .82 ? r[2] : r[clamp(3 + (Math.sin(u * 6 + f) > 0 ? 1 : 0), 0, 6)]) : d < .45 ? W : d < .75 ? r[6] : r[5]; }); }
  return shotPics[key] = p.canvas();
}
