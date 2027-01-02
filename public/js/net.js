// Online play. Matchmaking runs on presence (who is here and what they want), the fight
// runs on rollback: both computers simulate the same match from inputs only, guess the
// other player's next input, and quietly replay the last few frames when a guess was wrong.
class Rollback {
  constructor(S, me, onEv, opt = {}) {
    this.S = S; this.me = me; this.onEv = onEv; this.delay = opt.delay ?? 2; this.max = 14;
    this.frame = 0; this.loc = []; this.rem = []; this.used = []; this.saved = []; this.lastRem = -1; this.ack = -1;
    for (let i = 0; i < this.delay; i++) this.loc[i] = 0;
    this.rf = 0; this.radv = 0; this.seen = new Map(); this.sums = {}; this.desync = false; this.n = 0; this.rt = 0; this.rtt = 0; this.rolled = 0; this.skip = 0; this.stall = 0;
  }
  guess() { return this.lastRem >= 0 ? this.rem[this.lastRem] & HOLD : 0; }  // keep holding directions, never repeat a button
  run(f) {
    this.saved[f] = cloneState(this.S); if (f > 40) this.saved[f - 40] = null;
    const r = f <= this.lastRem ? this.rem[f] : this.guess(); this.used[f] = r;
    const l = this.loc[f] || 0;
    step(this.S, this.me ? r : l, this.me ? l : r, (k, d) => { const key = this.S.f + k + (d.w ?? '') + (d.k ?? ''); if (this.seen.has(key)) return; this.seen.set(key, 1); if (this.seen.size > 900) for (const q of [...this.seen.keys()].slice(0, 400)) this.seen.delete(q); this.onEv(k, d); });
  }
  tick(raw) {
    if (this.frame - this.lastRem > this.max) { this.stall++; return false; }
    // the computer that runs ahead waits a frame now and then so both stay level
    if (--this.skip <= 0 && this.frame > 20 && (this.frame - this.rf) - this.radv >= 3) { this.skip = 12; return false; }
    this.stall = 0; this.loc[this.frame + this.delay] = raw & MASK; this.run(this.frame); this.frame++;
    this.sum(); return true;
  }
  sum() { const F = Math.floor(Math.min(this.lastRem, this.frame - 1) / 60) * 60; if (F > 0 && !(F in this.sums) && this.saved[F]) { this.sums[F] = checksum(this.saved[F]); this.cf = F; } }
  packet() { const s = this.ack + 1, e = this.frame + this.delay; return { a: this.lastRem, s, i: this.loc.slice(s, Math.min(e, s + 90)), f: this.frame, v: this.frame - this.rf, n: this.n = (this.n + 1) % 1e6, t: performance.now() | 0, e: this.rt, cf: this.cf || 0, cs: this.sums[this.cf] || 0 }; }
  receive(m) {
    if (!m || !Array.isArray(m.i) || !Number.isInteger(m.s) || !Number.isInteger(m.a) || !Number.isInteger(m.f)) return;
    if (m.a > this.ack && m.a < this.frame + this.delay) this.ack = m.a;
    if (m.f >= this.rf && m.f < this.frame + 600) { this.rf = m.f; this.radv = +m.v || 0; }
    if (m.t !== this.rt) { this.rt = m.t; if (m.e) { const r = performance.now() - m.e; if (r >= 0 && r < 5000) this.rtt = this.rtt ? this.rtt * .9 + r * .1 : r; } }
    let bad = Infinity;
    m.i.slice(0, 120).forEach((v, k) => { const f = m.s + k; if (f !== this.lastRem + 1 || !Number.isInteger(v)) return; v &= MASK; this.rem[f] = v; this.lastRem = f; if (f < this.frame && this.used[f] !== v) bad = Math.min(bad, f); });
    if (bad < this.frame && this.saved[bad]) { this.S = cloneState(this.saved[bad]); this.rolled = this.frame - bad; for (let f = bad; f < this.frame; f++) this.run(f); }
    this.sum();
    if (m.cf && this.sums[m.cf] !== undefined && m.cs !== this.sums[m.cf]) this.desync = true;
  }
}

const WEB = typeof WebRoom !== 'undefined'; // true on the public website, false inside Claude
const Net = {
  room: null, state: 'off', table: null, err: '', here: 0, foe: null, host: false, code: '', name: '', wins: [0, 0], go: null, no: 0,
  async init() {
    if (WEB && this.state === 'none') this.state = 'off'; if (this.state !== 'off') return; this.state = 'connecting';
    let r = null;
    try { if (WEB) r = await WebRoom.open(); else if (window.claude && claude.use) r = await Promise.race([claude.use('room'), new Promise(k => setTimeout(() => k(null), 20000))]); } catch (e) { }
    if (!r) { this.state = 'none'; return; }
    this.room = r; const dead = () => { this.state = 'none'; };
    r.onConnection(c => { if (this.state === 'connecting' && c) this.state = 'ready'; this.conn = c; }, dead);
    r.onPeers(c => this.lobby(c.peers), dead);
    setTimeout(() => { if (this.state === 'connecting') this.state = 'none'; }, 15000);
    this.say({ n: this.name, st: 'idle', w: null });
  },
  say(o) { if (this.room) this.room.presence(o).catch(() => { }); },
  tell(o) { if (this.table) this.table.presence(o).catch(() => { }); },
  me() { const q = this.room && this.room.peers().find(p => p.sameTab); return q ? q.peer : ''; },
  lobby(ps) {
    const v = ps.filter(p => p.kind === 'viewer'); this.here = v.length;
    if (this.state !== 'seek' || this.busy) return;
    const me = this.me(); if (!me) return;
    const mine = v.find(p => p.sameTab), agreed = v.find(p => p.peer !== me && p.presence.w === me && mine.presence.w === p.peer);
    if (agreed) return this.sit('q' + [me, agreed.peer].sort().map(s => s.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20)).join('-'), me < agreed.peer);
    const s = v.filter(p => p.presence.st === 'seek').map(p => p.peer).sort(), i = s.indexOf(me), want = i < 0 ? null : s[i ^ 1] || null;
    if ((mine.presence.w || null) !== want) this.say({ w: want });
  },
  seek() { this.err = ''; this.state = 'seek'; this.say({ st: 'seek', w: null, n: this.name }); this.lobby(this.room.peers()); },
  async sit(name, host, code = '', tries = 0) {
    this.busy = true; this.host = host; this.code = code; this.err = ''; this.foe = null; this.go = null; this.no = 0; this.wins = [0, 0]; this.leftAt = 0;
    try { this.table = await (WEB ? this.room.join(name, host) : this.room.join(name)); } catch (e) { this.busy = false; if (e && e.code === 'full' && host && code && tries < 4) return this.create(tries + 1); this.state = 'ready'; this.err = e && e.code === 'none' ? 'ไม่พบห้อง ' + code + ' ตรวจเลขห้องกับเพื่อนอีกครั้ง' : e && e.code === 'full' ? 'ห้องนี้มีคนครบแล้ว' : 'เข้าห้องไม่ได้ในตอนนี้ ลองใหม่อีกครั้ง'; this.say({ st: 'idle', w: null }); return; }
    this.busy = false; this.state = 'wait'; this.since = performance.now();
    this.sendJob = null; this.inbox = null; this.tell({ r: host ? 'h' : 'g', n: this.name, o: null, c: null, k: 0, go: null, m: null, d: null, a: null, hv: null }); this.say({ st: 'game' });
    this.table.onPeers(c => this.seat(c.peers), why => this.leave(why === 'net' ? 'ต่อกับเครื่องอีกฝ่ายไม่ได้ ลองเปลี่ยนเน็ตแล้วเข้าใหม่' : why === 'idle' ? 'รอนานเกินไป เปิดห้องใหม่ได้เลย' : 'การเชื่อมต่อห้องหลุด ลองเข้าใหม่อีกครั้ง'));
  },
  create(tries = 0) { return this.sit('r' + (this.code = String(1000 + Math.random() * 9000 | 0)), true, this.code, tries); },
  join(code) { return this.sit('r' + code, false, code); },
  seat(ps) {
    const me = this.me(), others = ps.filter(p => p.peer !== me && p.kind === 'viewer');
    if (this.state === 'wait') {
      if (this.host) { const q = others.find(p => p.presence.r === 'g'); if (q) { this.tell({ o: q.peer }); this.foe = q; this.state = 'paired'; } }
      else { const q = others.find(p => p.presence.r === 'h'); if (q && q.presence.o === me) { this.foe = q; this.state = 'paired'; } else if (q && q.presence.o) return this.leave('ห้องนี้มีคนครบแล้ว'); }
    } else if (this.foe) { const q = others.find(p => p.peer === this.foe.peer); if (q) { this.foe = q; this.leftAt = 0; } else if (!this.leftAt) this.leftAt = performance.now(); }
    if (this.foe && this.table) { this.pump(); this.take(); }
    if (this.onSeat) this.onSeat();
  },
  foeName() { const n = this.foe && this.foe.presence.n; return (typeof n === 'string' ? n.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, 14) : '') || 'คู่ต่อสู้'; },
  // a player-made fighter travels in small numbered pieces through presence
  async sendFighter(D) { if (this.sendJob && this.sendJob.id === D.id) return; const z = await zip(JSON.stringify(plain(D))); const n = Math.ceil(z.length / 2600); this.sendJob = { id: D.id, z, n, i: -1 }; this.pump(); },
  pump() { const j = this.sendJob, a = this.foe && this.foe.presence.a; if (!j || this.foe.presence.hv === j.id) return; const i = a && a.id === j.id && Number.isInteger(a.i) ? clamp(a.i, 0, j.n - 1) : 0; if (i !== j.i) { j.i = i; this.tell({ d: { id: j.id, n: j.n, i, z: j.z.slice(i * 2600, i * 2600 + 2600) } }); } },
  async take() {
    const d = this.foe && this.foe.presence.d; if (!d || typeof d.id !== 'string' || !/^u[0-9a-z]{4,20}$/.test(d.id) || !Number.isInteger(d.n) || d.n < 1 || d.n > 130 || typeof d.z !== 'string' || d.z.length > 2600) return;
    if (FIGHTERS[d.id]) { if (this.hv !== d.id) { this.hv = d.id; this.tell({ hv: d.id }); } return; }
    let b = this.inbox; if (!b || b.id !== d.id) b = this.inbox = { id: d.id, n: d.n, p: [] };
    if (d.i === b.p.length && b.p.length < b.n) { b.p.push(d.z); this.tell({ a: { id: b.id, i: b.p.length } }); if (b.p.length === b.n && !b.done) { b.done = 1; try { const F = register(JSON.parse(await unzip(b.p.join(''), 900000))); this.hv = F.id; this.tell({ hv: F.id === d.id ? d.id : null }); if (F.id !== d.id) this.err = 'ตัวละครของอีกฝ่ายอ่านไม่ได้'; } catch (e) { this.err = 'รับตัวละครของอีกฝ่ายไม่สำเร็จ'; } } }
    else if (!b.p.length) this.tell({ a: { id: b.id, i: 0 } });
  },
  foeNum(k, max) { const v = this.foe && this.foe.presence[k]; return Number.isInteger(v) && v >= 0 && v < max ? v : 0; },
  poll() { // timeouts
    const t = performance.now(), W = WEB ? 30000 : 9000;
    if (this.state === 'wait' && !this.host && t - this.since > W) this.leave(this.code ? 'ไม่พบห้อง ' + this.code + ' ตรวจเลขห้องกับเพื่อนอีกครั้ง' : 'คู่ต่อสู้ไม่ตอบรับ ลองค้นหาใหม่');
    if (this.state === 'wait' && this.host && !this.code && t - this.since > W) this.leave('คู่ต่อสู้ไม่ตอบรับ ลองค้นหาใหม่');
    if (this.leftAt && t - this.leftAt > 6000 && this.state === 'paired') { this.leave('คู่ต่อสู้ออกจากห้องแล้ว'); return 'left'; }
  },
  leave(err = '') { const q = this.table; this.table = null; this.foe = null; this.go = null; this.leftAt = 0; this.err = err; if (q) q.leave().catch(() => { }); if (this.room && this.state !== 'none') { this.state = 'ready'; this.say({ st: 'idle', w: null }); } if (this.onLeave) this.onLeave(); },
};
