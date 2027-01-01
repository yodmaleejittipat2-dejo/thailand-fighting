// Pixel drawing kit: a hard-edged pixel buffer, colour ramps and pixel text.
// Nothing here is anti-aliased, so everything stays crisp when scaled up.
const VW = 640, VH = 360;                       // the game's own resolution
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const packHex = (h, a = 255) => { const c = hex(h); return pack(c[0], c[1], c[2], a); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360; s = clamp(s, 0, 1); l = clamp(l, 0, 1);
  const f = n => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0) * 255 | 0, f(8) * 255 | 0, f(4) * 255 | 0];
}
// Seven tones from one colour: shadows lean to purple, lights lean to yellow.
function ramp(base, punch = 1) {
  const [h, s, l] = rgb2hsl(...hex(base));
  const toward = (to, k) => { let d = ((to - h + 540) % 360) - 180; return h + d * k; };
  return [-.72, -.5, -.27, 0, .2, .42, .7].map(k => {
    k *= punch;
    const c = k < 0 ? hsl2rgb(toward(275, -k * .32), s * (1 - k * .12), l * (1 + k * .98))
                    : hsl2rgb(toward(48, k * .4), s * (1 - k * .15), l + (1 - l) * k * .78);
    return pack(...c);
  });
}

class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.d[j * this.w + i] = c;
  }
  // vertical gradient through several colours, blended by ordered dithering
  grad(x, y, w, h, cols) {
    const n = cols.length - 1;
    for (let j = 0; j < h; j++) {
      const t = j / h * n, k = Math.min(n - 1, t | 0), f = t - k;
      for (let i = 0; i < w; i++) this.set(x + i, y + j, f > BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] ? cols[k + 1] : cols[k]);
    }
  }
  poly(pts, c) {
    let y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.max(0, Math.ceil(y0 - .5)); y <= Math.min(this.h - 1, Math.floor(y1 - .5)); y++) {
      const xs = [], yc = y + .5;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c);
    }
  }
  disc(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const a = (x + .5 - cx) / rx, b = (y + .5 - cy) / ry;
      if (a * a + b * b <= 1) this.set(x, y, typeof c === 'function' ? c(x, y, a, b) : c);
    }
  }
  line(x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(lerp(x0, x1, i / n)), y = Math.round(lerp(y0, y1, i / n));
      if (w === 1) this.set(x, y, c); else this.rect(x - (w >> 1), y - (w >> 1), w, w, c);
    }
  }
  canvas() {
    const c = mkCanvas(this.w, this.h);
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0);
    return c;
  }
}

// ---- pixel text ------------------------------------------------------------
// Thai has no ready pixel face here, so real letters are drawn small and cut to
// hard pixels, then given a banded fill, an outline and a drop.
const FONT = { ui: '"Chakra Petch"', big: '"Kanit"' };
const textCache = new Map();
const tcv = mkCanvas(8, 8), tcx = tcv.getContext('2d', { willReadFrequently: true });

function makeText(str, size, o) {
  const face = `${o.weight || (o.big ? 900 : 700)} ${size}px ${o.big ? FONT.big : FONT.ui}, sans-serif`;
  tcx.font = face;
  const pad = 4 + (o.ex || 0), w = Math.ceil(tcx.measureText(str).width) + pad * 2 + 4, asc = Math.ceil(size * 1.35), h = asc + Math.ceil(size * .55) + pad;
  tcv.width = w; tcv.height = h;
  tcx.font = face; tcx.fillStyle = '#fff'; tcx.textBaseline = 'alphabetic';
  if (o.skew) tcx.setTransform(1, 0, -o.skew, 1, o.skew * asc, 0);
  tcx.fillText(str, pad, asc);
  const src = tcx.getImageData(0, 0, w, h).data, W = w, p = new Pix(w, h), on = new Uint8Array(w * h);
  const cut = o.cut || (size < 17 ? 105 : 128);
  for (let i = 0; i < w * h; i++) on[i] = src[i * 4 + 3] > cut ? 1 : 0;
  const cols = (Array.isArray(o.col) ? o.col : [o.col || '#ffffff']).map(c => packHex(c));
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[y * W + x];
  if (o.ex) { const e = packHex(o.exCol || INK); for (let k = o.ex; k > 0; k--) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) p.set(x + a, y + k + b, e); }
  if (o.out) { const e = packHex(o.out); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) p.set(x + a, y + b, e); }
  if (o.drop) { const e = packHex(o.drop); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y) && !at(x + 1, y + 1)) p.set(x + 1, y + 1, e); }
  const top = asc - size * .8, span = size * .95, hi = o.hi && packHex(o.hi);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) {
    const t = clamp((y - top) / span, 0, .999) * cols.length;
    p.set(x, y, hi && !at(x, y - 1) ? hi : cols[t | 0]);
  }
  const c = p.canvas();
  return { c, pad, asc, w: w - pad * 2 - 4 };
}
function text(g, str, x, y, size = 14, o = {}) {
  str = String(str);
  const key = str + '|' + size + '|' + (o.k || (o.k = JSON.stringify(o)));
  let t = textCache.get(key);
  if (!t) { if (textCache.size > 700) textCache.clear(); textCache.set(key, t = makeText(str, size, o)); }
  const dx = o.al === 'c' ? -(t.w >> 1) : o.al === 'r' ? -t.w : 0;
  g.drawImage(t.c, Math.round(x + dx - t.pad), Math.round(y - t.asc));
  return t.w;
}
// shared text styles (module constants so their cache keys are built once)
const INK = '#12122e';
const TX = {
  body: { col: '#fffaf0', out: INK }, dim: { col: '#b9c6f4', out: INK }, gold: { col: ['#fff7b0', '#ffd21f', '#ff9a1a'], out: INK },
  jade: { col: ['#dffcff', '#6fe4ff'], out: INK }, red: { col: ['#ffd9cc', '#ff8a70'], out: INK }, ink: { col: INK },
};
const al = (s, a) => { const k = '_' + a; return s[k] || (s[k] = { ...s, k: undefined, al: a }); };
