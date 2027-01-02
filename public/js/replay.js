// Watching a match again. The fight is worked out from buttons alone, so a whole match is just who fought, where, and every button pressed.
// Kept in this browser: the latest matches, and the ones the player pinned. A rule change makes old ones play out differently, so each is checked before it is shown.
const Rep = {
  list: [], max: 10, pins: 12,
  pack(a) { let s = '', i = 0; while (i < a.length) { let n = 1; while (i + n < a.length && a[i + n] === a[i]) n++; s += (a[i] || 0).toString(36) + (n > 1 ? '*' + n.toString(36) : '') + ','; i += n; } return s; },
  open(s) { const o = []; for (const q of s.split(',')) { if (!q) continue; const [v, n] = q.split('*'), x = parseInt(v, 36) || 0; for (let k = n ? parseInt(n, 36) : 1; k > 0 && o.length < 60000; k--) o.push(x); } return o; },
  boot() { try { const q = JSON.parse(localStorage.getItem('thfight_rep') || '[]'); this.list = Array.isArray(q) ? q.filter(e => e && e.o && typeof e.a === 'string' && typeof e.b === 'string' && typeof e.o.a === 'string').slice(0, this.max + this.pins) : []; } catch (e) { } },
  save() { let l = this.list; for (let k = 0; k < 8; k++) try { localStorage.setItem('thfight_rep', JSON.stringify(l)); return; } catch (e) { const i = l.findLastIndex(q => !q.pin); if (i < 0) return; l.splice(i, 1); } },
  // what made this one worth keeping
  tags(m, S) { const t = [], w = S.win, p = S.p[w]; if (p && w < 2) { const r = p.hp / KIT[p.id].hp; if (r > 0 && r < .12) t.push('เฉียดฉิว'); if (r >= 1) t.push('ไม่เสียเลือด'); } if (m.top > 7) t.push('คอมโบ ' + m.top + ' ฮิต'); if (m.ults > 2) t.push('ไม้ตาย ' + m.ults + ' ครั้ง'); if (m.justs > 1) t.push('กันพอดี ' + m.justs + ' ครั้ง'); return t.slice(0, 2); },
  keep(m, win) {
    if (!m || m.kept || m.mode === 'train' || m.mode === 'learn' || m.mode === 'replay') return null; let i0, i1, S = m.S;
    if (m.rb) { const r = m.rb, n = Math.min(r.frame, r.lastRem + 1), mine = [], his = []; S = n < r.frame ? r.saved[n] : r.S; if (!S || S.ph !== 'end') return null; // only as far as both sides' buttons are really known
      for (let f = 0; f < n; f++) { mine.push(r.loc[f] || 0); his.push(r.rem[f] || 0); } [i0, i1] = m.me ? [his, mine] : [mine, his]; } else { if (!m.log) return null; [i0, i1] = m.log; } if (i0.length < 200) return null;
    m.kept = 1; const fk = m.fk, o = { a: m.a, b: m.b, stage: m.stage, names: m.names, boss: m.boss ? 1 : undefined, fun: m.fun ? 1 : undefined, fk, carry: m.carry, best: S.best, sv: m.sv };
    const e = { id: Date.now().toString(36) + (Math.random() * 1296 | 0).toString(36), at: Date.now(), mode: m.mode, run: m.run, no: m.war ? m.war.n : m.no, o: JSON.parse(JSON.stringify(o)), a: this.pack(i0), b: this.pack(i1), n: i0.length, win: win ?? S.win, ck: checksum(S), w: S.p.map(p => p.wins), t: this.tags(m, S), me: m.me };
    if (m.run) this.list = this.list.filter(q => q.run !== m.run || q.pin); this.list.unshift(e); let k = 0; this.list = this.list.filter(q => q.pin || ++k <= this.max); this.save(); return e;
  },
  pin(e) { if (!e.pin && this.list.filter(q => q.pin).length >= this.pins) return false; e.pin = e.pin ? 0 : 1; this.save(); return true; },
  drop(e) { this.list = this.list.filter(q => q !== e); this.save(); },
  has: e => !!(FIGHTERS[e.o.a] && FIGHTERS[e.o.b]),
};
