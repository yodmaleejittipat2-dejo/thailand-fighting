// All sound is synthesised here: strikes, interface clicks, and four original tunes.
const Snd = (() => {
  let voice = null, ac, master, sfx, mus, nz, cur = '', timer, pos = 0, next = 0, vol = { m: .6, s: .8 };
  const on = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { return; }
    master = ac.createDynamicsCompressor(); master.connect(ac.destination);
    sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(master); mus.connect(master); level();
    nz = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (typeof AK_VOICE !== 'undefined' && !voice) { voice = {}; for (const k in AK_VOICE) try { const b = atob(AK_VOICE[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); ac.decodeAudioData(u.buffer, q => { voice[k] = q; }, () => { }); } catch (e) { } }
    const c = cur; cur = ''; play(c);
  };
  const level = () => { if (ac) { sfx.gain.value = vol.s * .9; mus.gain.value = vol.m * .42; } };
  const env = (out, t, a, g, d) => { const e = ac.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + a + d); e.connect(out); return e; };
  const tone = (out, type, f0, f1, t, d, g, a = .002) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); o.connect(env(out, t, a, g, d)); o.start(t); o.stop(t + a + d + .05); return o; };
  const noise = (out, f0, f1, q, t, d, g, type = 'bandpass', a = .002) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = nz; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); s.connect(f); f.connect(env(out, t, a, g, d)); s.start(t, Math.random()); s.stop(t + a + d + .05); };
  const FX = {
    hit(t, p = 1) { noise(sfx, 2600 - p * 340, 260, .7, t, .07 + p * .03, .55 + p * .1); tone(sfx, 'sine', 210 - p * 22, 42, t, .11 + p * .05, .7 + p * .08); tone(sfx, 'square', 130, 40, t, .05 + p * .015, .16); if (p >= 3) noise(sfx, 900, 90, .5, t + .02, .24, .5, 'lowpass'); },
    block(t) { noise(sfx, 3400, 1500, 2, t, .07, .32); tone(sfx, 'triangle', 420, 190, t, .09, .34); },
    whoosh(t, p = 1) { noise(sfx, 500 + p * 100, 1900 + p * 260, 1.4, t, .09 + p * .02, .13 + p * .03, 'bandpass', .02); },
    jump(t) { noise(sfx, 420, 1100, 1.2, t, .1, .13); }, land(t) { noise(sfx, 500, 120, .7, t, .07, .22, 'lowpass'); }, fall(t) { tone(sfx, 'sine', 120, 38, t, .22, .8); noise(sfx, 700, 90, .6, t, .2, .5, 'lowpass'); }, dodge(t) { noise(sfx, 900, 3600, 1.6, t, .16, .2, 'bandpass', .02); noise(sfx, 420, 160, .8, t, .1, .16, 'lowpass'); }, slip(t) { tone(sfx, 'triangle', 1100, 2200, t, .16, .24); tone(sfx, 'triangle', 1650, 3300, t + .05, .18, .16); }, heal(t) { [660, 880, 1320].forEach((f, i) => tone(sfx, 'triangle', f, f * 1.01, t + i * .06, .16, .16)); }, laugh(t) { for (let i = 0; i < 6; i++) { const f = 430 - i * 26 + (i % 2) * 40; tone(sfx, 'sawtooth', f, f * .72, t + i * .095, .07, .15); tone(sfx, 'square', f * 2, f * 1.4, t + i * .095, .05, .05); } }, ufo(t) { for (let i = 0; i < 4; i++) tone(sfx, 'sine', i % 2 ? 980 : 520, i % 2 ? 520 : 980, t + i * .09, .1, .16); tone(sfx, 'sine', 70, 46, t, .5, .4); }, scream(t) { tone(sfx, 'sawtooth', 420, 1250, t, .28, .2); tone(sfx, 'square', 860, 1900, t + .02, .34, .09); noise(sfx, 1600, 4200, 1.2, t, .4, .3, 'bandpass', .02); tone(sfx, 'sawtooth', 1200, 300, t + .28, .34, .16); }, piece(t) { noise(sfx, 260, 900, 1.1, t, .16, .26, 'lowpass'); tone(sfx, 'triangle', 180, 420, t, .16, .22); noise(sfx, 3200, 1800, 2.4, t + .1, .04, .16); }, step(t) { noise(sfx, 700, 1500, 1, t, .1, .12); },
    rew(t) { for (let i = 0; i < 9; i++) tone(sfx, 'square', 500 + i * 190 + (i % 2) * 260, 760 + i * 210, t + i * .034, .035, .09); noise(sfx, 1200, 5200, 2, t, .34, .22, 'bandpass', .02); }, clap(t) { noise(sfx, 2600, 1100, 1.2, t, .05, .7); tone(sfx, 'square', 720, 240, t, .06, .26); noise(sfx, 900, 300, .9, t + .02, .12, .3, 'lowpass'); }, snip(t) { for (const d of [0, .055]) { noise(sfx, 5200, 7800, 4, t + d, .035, .34, 'bandpass'); tone(sfx, 'triangle', 2600, 3500, t + d, .03, .13); } },
    film(t, p = 1) { for (let i = 0; i < 9; i++) noise(sfx, 3800 + (i * 1733 % 2600), 5200 - (i * 977 % 1800), 3, t + i * .021 + (i % 3) * .008, .02 + (i % 4) * .008, .26 * p); noise(sfx, 1400, 4200, .8, t, .22, .16 * p, 'bandpass', .03); },
    drag(t) { noise(sfx, 2100, 1500, 7, t, .26, .2, 'bandpass', .03); tone(sfx, 'sawtooth', 148, 120, t, .24, .05, .03); }, breath_(t) { noise(sfx, 420, 1500, 1.1, t, .36, .22, 'bandpass', .2); },
    heart(t) { tone(sfx, 'sine', 74, 38, t, .16, 1); tone(sfx, 'sine', 62, 32, t + .19, .2, .8); },
    chop(t) { noise(sfx, 3200, 140, .6, t, .16, 1, 'lowpass'); tone(sfx, 'sine', 120, 34, t, .5, 1); tone(sfx, 'square', 300, 70, t, .07, .32); for (const f of [1870, 2960]) tone(sfx, 'triangle', f, f * .97, t + .01, .3, .12); },
    ting(t) { for (const f of [2350, 3720, 5100]) tone(sfx, 'triangle', f, f * .985, t, .13, .13); noise(sfx, 2400, 1200, 1.4, t, .035, .4); }, reel(t) { for (let i = 0; i < 9; i++) noise(sfx, 3600, 2800, 5, t + i * .032, .014, .3); noise(sfx, 900, 3400, 1.4, t, .2, .2, 'bandpass', .03); }, boing(t) { for (let i = 0; i < 6; i++) tone(sfx, 'triangle', 190 + i * 62, 330 + i * 80, t + i * .042, .06, .26); tone(sfx, 'sine', 120, 420, t, .22, .4); }, wail(t) { tone(sfx, 'sawtooth', 520, 880, t, .16, .16, .02); tone(sfx, 'sawtooth', 880, 430, t + .17, .5, .17, .02); tone(sfx, 'square', 1040, 520, t + .17, .5, .05, .02); tone(sfx, 'sawtooth', 660, 360, t + .5, .32, .1, .02); }, goal(t) { for (const d of [0, .2, .42]) { tone(sfx, 'square', 2300, 2340, t + d, d > .3 ? .7 : .12, .1); tone(sfx, 'square', 2480, 2520, t + d, d > .3 ? .7 : .12, .08); } noise(sfx, 700, 1500, .5, t, 2, .55, 'bandpass', .25); noise(sfx, 1900, 1100, .7, t + .1, 1.7, .25, 'bandpass', .3); },
    yell(t, k) { const b = voice && voice[k]; duck_(t, k === 'l' ? 2.2 : k === 'm' ? .9 : .6, k === 'l' ? 2.4 : 1); if (b) { const s = ac.createBufferSource(), e = ac.createGain(); s.buffer = b; e.gain.value = k === 'b' ? .9 : 1.5; s.connect(e); e.connect(sfx); s.start(t); } else if (k !== 'b') { tone(sfx, 'sawtooth', 230, 330, t, k === 'l' ? 1.6 : .5, .4, .03); tone(sfx, 'square', 115, 165, t, k === 'l' ? 1.6 : .5, .3, .03); noise(sfx, 900, 1900, 1.2, t, k === 'l' ? 1.5 : .5, .5); } if (k !== 'b') { tone(sfx, 'sine', 110, 30, t, k === 'l' ? 1.2 : .5, .9); noise(sfx, 500, 90, .6, t, .5, .5, 'lowpass'); } }, breath(t) { noise(sfx, 500, 2600, 1.1, t, .55, .4, 'bandpass', .3); FX.yell(t, 'b'); },
    fire(t) { noise(sfx, 900, 240, .8, t, .34, .4); tone(sfx, 'sawtooth', 150, 480, t, .22, .13); },
    shot(t) { for (let i = 0; i < 4; i++) tone(sfx, 'triangle', 900 + i * 330, 700 + i * 300, t + i * .03, .16, .12); noise(sfx, 1800, 4600, 2, t, .22, .13); },
    quake(t) { tone(sfx, 'sine', 95, 28, t, .5, 1); noise(sfx, 420, 60, .5, t, .5, .75, 'lowpass'); },
    beam(t) { tone(sfx, 'sawtooth', 110, 90, t, 1.1, .3); tone(sfx, 'square', 440, 420, t, 1, .07); noise(sfx, 1400, 900, .6, t, 1.1, .5); }, boom(t) { noise(sfx, 1800, 60, .5, t, .4, .8, 'lowpass'); tone(sfx, 'sine', 150, 30, t, .35, .9); }, warp(t) { tone(sfx, 'sine', 300, 1700, t, .13, .22); tone(sfx, 'triangle', 1700, 500, t + .07, .12, .14); }, parry(t) { for (const f of [1568, 2093, 3136]) tone(sfx, 'triangle', f, f, t, .4, .2); }, save(t) { [523, 659, 784, 1046].forEach((f, i) => tone(sfx, 'square', f, f, t + i * .06, .1, .08)); },
    super(t) { tone(sfx, 'sawtooth', 90, 760, t, .6, .2); for (const f of [523, 784, 1046, 1568]) tone(sfx, 'triangle', f, f, t + .28, .8, .13); noise(sfx, 300, 6200, 1, t, .55, .3); gong(t + .3, .5); },
    ko(t) { tone(sfx, 'sine', 170, 26, t, .95, 1); noise(sfx, 2600, 70, .5, t, .85, .8, 'lowpass'); gong(t + .06, .9); },
    move(t) { tone(sfx, 'square', 740, 740, t, .03, .09); tone(sfx, 'triangle', 1108, 1108, t + .02, .06, .12); }, ok(t) { [660, 880, 1320].forEach((f, i) => tone(sfx, 'square', f, f, t + i * .05, .09, .09)); gong(t, .16); }, back(t) { tone(sfx, 'square', 520, 300, t, .09, .1); },
    coin(t) { tone(sfx, 'square', 988, 988, t, .07, .13); tone(sfx, 'square', 1319, 1319, t + .08, .42, .13); }, bell(t) { for (let i = 0; i < 3; i++) for (const f of [1244, 1870, 2790]) tone(sfx, 'triangle', f, f * .995, t + i * .17, .5, .14); }, lock(t) { kl(sfx, t, 1, .9); gong(t, .4); [392, 587, 784].forEach((f, i) => tone(sfx, 'sawtooth', f, f, t + i * .06, .2, .07)); }, count(t) { tone(sfx, 'square', 880, 880, t, .06, .1); }, perfect(t) { [784, 988, 1174, 1568, 1976].forEach((f, i) => tone(sfx, 'triangle', f, f, t + i * .08, .4, .18)); },
  };
  // music drops out while he shouts, stays gone for a beat, then creeps back
  const duck_ = (t, hold, back) => { const v = vol.m * .42, g = mus.gain; if (!v || hold < .1) return; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v * .02, t + .05); g.setValueAtTime(v * .02, t + hold); g.linearRampToValueAtTime(v, t + hold + back); };
  const gong = (t, g) => [98, 147, 196.5, 261, 331, 468].forEach((f, i) => tone(sfx, 'sine', f * 1.02, f, t, 1.7 - i * .2, g * .22));
  // instruments
  const kl = (o, t, hi, g) => { tone(o, 'sine', hi ? 260 : 132, hi ? 150 : 58, t, hi ? .12 : .24, g); if (hi) noise(o, 2400, 1200, .5, t, .13, g * .8); else noise(o, 500, 200, .8, t, .03, g * .4); };
  const ching = (o, t, open, g) => noise(o, 9000, 7000, .8, t, open ? .16 : .035, g * .3, 'highpass');
  const ranat = (o, t, f, g) => { tone(o, 'square', f, f, t, .1, g * .13); tone(o, 'square', f * 1.005, f * 1.005, t + .004, .14, g * .09); };
  const pi = (o, t, f, d, g) => { const s = tone(o, 'sawtooth', f, f, t, d, g * .11, .02), l = ac.createOscillator(), a = ac.createGain(); s.frequency.cancelScheduledValues(t); s.frequency.setValueAtTime(f * .955, t); s.frequency.linearRampToValueAtTime(f, t + .06); l.frequency.value = 6.4; a.gain.value = f * .013; l.connect(a); a.connect(s.frequency); l.start(t + .1); l.stop(t + d + .1); };
  const bass = (o, t, f, d, g) => { const s = ac.createOscillator(), b = ac.createBiquadFilter(); s.type = 'sawtooth'; s.frequency.value = f; b.type = 'lowpass'; b.frequency.setValueAtTime(900, t); b.frequency.exponentialRampToValueAtTime(160, t + d); s.connect(b); b.connect(env(o, t, .004, g * .42, d)); s.start(t); s.stop(t + d + .1); };
  const N = { '.': 0 }; 'A2 C3 D3 E3 G3 A3 C4 D4 E4 G4 A4 C5 D5 E5 G5 A5 C6 D6 E6'.split(' ').forEach((n, i) => { const m = { C: -9, D: -7, E: -5, G: -2, A: 0 }[n[0]] + (+n[1] - 4) * 12; N['abcdefghijklmnopqrs'[i]] = 440 * 2 ** (m / 12); });
  // 16 steps a bar: r ranat, p reed, b bass, k drums (o low, x high), c ching (- closed, + open)
  const TUNE = {
    menu: { bpm: 116, r: ['k.m.n.m.k.i.h...', 'i.k.m.k.i.h.f...', 'k.m.n.p.n.m.k...', 'm.k.i.h.i.k.....'], p: ['................', '....n...m.k.....', '................', '....k...m.n.....'], b: ['a.....a...a.d...', 'c.....c...c.e...', 'a.....a...a.d...', 'd.....d...e.....'], k: ['o.....x.o...x.x.', 'o.....x.o...x...'], c: ['....-.......+...'] },
    fight: { bpm: 142, r: ['kkmknkmkpkmknkmk', 'iikimikinikimiki', 'kkmknkmkpkmknkmk', 'hhkhmhkhikmnpnmk'], p: ['................', '................', 'k...n...p.n.m...', 'm...k...i.k.....', '................', '................', 'p...r...p.n.m...', 'n...m.k.k.......'], b: ['a.aaa.aca.aaa.dc', 'c.ccc.cdc.ccc.ed', 'a.aaa.aca.aaa.dc', 'd.ddd.dee.eee.ec'], k: ['o..xo.x.o.xxo.x.', 'o..xo.x.oxo.xxxx'], c: ['-.+.-.+.-.+.-.+.'] },
    boss: { bpm: 156, r: ['ffffifffkfffifff', 'eeeeheeejeeeheee', 'ffffifffkfffmfkf', 'hhhhkhhhmknmpnmk'], p: ['f.......i...h...', 'e...............', 'f.......k...m...', 'n.......m.k.....'], b: ['aaaaaaaaaaaacccc', 'eeeeeeeeeeeedddd', 'aaaaaaaaaaaacccc', 'ddddddddeeeeeeee'], k: ['o.xoo.x.o.xoo.xx', 'o.xoo.x.oxxoxxxx'], c: ['+.-.+.-.+.-.+.--'] },
    win: { bpm: 118, r: ['k.k.m.n.p...n.p.', 'r...p.n.p.......', 'k.k.m.n.p...n.m.', 'n...m.k.k.......'], p: ['................', '........r...p...', '................', '................'], b: ['a...a...d...d...', 'e...e...a...a...', 'a...a...d...d...', 'e...e...a.......'], k: ['o...x...o.o.x...'], c: ['+...-...+...-...'] },
  };
  function tick() {
    if (!ac || !cur || ac.state !== 'running') return; const T = TUNE[cur], sp = 60 / T.bpm / 4;
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .16) {
      const bar = pos >> 4, i = pos & 15, at = a => a[bar % a.length][i], t = next; let c;
      if (N[c = at(T.r)]) ranat(mus, t, N[c], .5); if (N[c = at(T.p)]) pi(mus, t, N[c], sp * 3.6, .62); if (N[c = at(T.b)]) bass(mus, t, N[c] / 2, sp * 1.7, .8);
      c = at(T.k); if (c === 'o') kl(mus, t, 0, 1); else if (c === 'x') kl(mus, t, 1, .6); c = at(T.c); if (c === '-') ching(mus, t, 0, .5); else if (c === '+') ching(mus, t, 1, .5);
      next += sp; pos++;
    }
  }
  function play(n) { if (n === cur) return; cur = n; pos = 0; if (ac) next = ac.currentTime + .08; if (!timer) timer = setInterval(tick, 40); }
  return { on, play, fx(n, p) { if (ac && ac.state === 'running' && FX[n]) try { FX[n](ac.currentTime + .001, p); } catch (e) { } }, set(m, s) { vol.m = m; vol.s = s; level(); } };
})();
