// What the player has done with each fighter: games, wins, longest combo, the ladder cup (1 bronze, 2 silver, 3 gold) and one personal mission.
// Kept in this browser and, when signed in, in the player's own private storage. Every number only ever goes up, so two copies merge by taking the larger one.
const MISSIONS = {
  rex: { t: 'ชนะหนึ่งยกโดยไม่เสียเลือดเลย', perfect: 1 }, titan: { t: 'ชนะหนึ่งยกโดยเลือดเหลือเกิน 80%', left: .8 }, yuki: { t: 'หลบเฉียดหมัดให้ได้ 3 ครั้ง', k: 'slip', n: 3 }, singh: { t: 'ตีคอมโบให้ได้ 12 ฮิต', combo: 12 }, fang: { t: 'ชนะหนึ่งยกภายใน 20 วินาที', fast: 20 }, nova: { t: 'ปิดยกด้วยไม้ตาย', ult: 1 },
  magnus: { t: 'ปิดยกด้วยไม้ตายรุกฆาต', ult: 1 }, haruki: { t: 'ฟื้นเลือดรวมให้ได้ 400', k: 'heal', n: 400, sum: 1 }, therook: { t: 'กรีดร้องให้คู่แข่งตัวแข็ง 2 ครั้ง', k: 'frozen', n: 2, foe: 1 }, alion: { t: 'สวนด้วยท่า เข้ามาสิ ให้ได้ 2 ครั้ง', k: 'dare', n: 2 },
  nutri: { t: 'ชนะหนึ่งยกโดยมีมงกุฎครบ 3 ขั้น', crown: 3 }, phupha: { t: 'เข้าโหมดเอาจริง 3 ครั้ง', k: 'serious', n: 3 }, mickey: { t: 'เข้าร่างเอาจริง 2 ครั้ง', k: 'fury', n: 2 }, garfild: { t: 'หลอกด้วยหน้ากากลวง 3 ครั้ง', k: 'fooled', n: 3 }, ak: { t: 'ตะโกนเงียบโดนคู่แข่ง 2 ครั้ง', k: 'gagged', n: 2, foe: 1 }, nava: { t: 'เบ็ดเกี่ยวคู่แข่งให้ได้ 4 ครั้ง', k: 'hooked', n: 4, foe: 1 }, poom: { t: 'กอดรัดปีศาจให้ได้ 3 ครั้ง', k: 'hugged', n: 3, foe: 1 },
  krudon: { t: 'ปัดหมัดด้วยปัดสายน้ำ 2 ครั้ง', k: 'deflect', n: 2 }, krutop: { t: 'สั่ง Setup!!! ให้คู่แข่งตัวตรง 3 ครั้ง', k: 'upright', n: 3, foe: 1 }, krua: { t: 'ให้งูรัดขาคู่แข่ง 3 ครั้ง', k: 'wrapped', n: 3, foe: 1 }, posurachai: { t: 'ทำให้คำสาปเป็นจริง 2 ครั้ง', k: 'cursed', n: 2, foe: 1 },
  thon: { t: 'ใช้ตาสว่างปัดแล้วสวนให้ได้ 2 ครั้ง', k: 'woke', n: 2 }, kain9: { t: 'กดตรงจังหวะในไม้ตาย 4 ครั้ง', k: 'onbeat', n: 4 }, silken: { t: 'กดลูกศรถูกในไม้ตาย 4 ครั้ง', k: 'arrow9', n: 4, ok: 1 },
};
const Rec = {
  c: {}, n: 0, best: 0, toast: [], col: null,
  get(id) { return { g: 0, w: 0, b: 0, k: 0, m: 0, l: 0, s: 0, ...this.c[id] }; },
  clean(o) { const r = {}; if (o && typeof o === 'object') for (const id of Object.keys(o).slice(0, 80)) { const q = o[id]; if (!q || typeof q !== 'object' || !/^[a-z0-9]{2,20}$/.test(id)) continue; const v = {}; for (const [k, top] of [['g', 1e6], ['w', 1e6], ['b', 999], ['k', 3], ['m', 1], ['l', 30], ['s', 999]]) v[k] = Number.isFinite(q[k]) ? Math.max(0, Math.min(top, Math.floor(q[k]))) : 0; r[id] = v; } return r; },
  boot() { try { this.c = this.clean(JSON.parse(localStorage.getItem('thfight_rec') || '{}')); } catch (e) { } this.sync(); },
  save() { try { localStorage.setItem('thfight_rec', JSON.stringify(this.c)); } catch (e) { } clearTimeout(this.late); this.late = setTimeout(() => this.push(), 3000); },
  merge(o) { let up = false; for (const id in o) { const a = this.get(id), v = {}; for (const k in a) { v[k] = Math.max(a[k], o[id][k]); if (v[k] !== a[k]) up = true; } this.c[id] = v; } return up; },
  async sync() { try { if (!window.claude || !claude.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = user && await user.id(); if (!db || !id) return; this.col = db.collection('data/users/' + id); const s = await this.col.doc('record').get(), q = s.exists && s.data(); if (q && typeof q.z === 'string' && this.merge(this.clean(JSON.parse(q.z)))) this.save(); } catch (e) { this.col = null; } },
  async push() { if (!this.col) return; try { await this.col.doc('record').set({ at: Date.now(), z: JSON.stringify(this.c) }); } catch (e) { } },
  // only fights against the computer count here, and never the ones with the numbers changed
  counts(m) { return !!m && !m.fun && { arcade: 1, duel: 1, team: 1, surv: 1 }[m.mode] === 1 && !m.D[0].custom; },
  start() { this.n = 0; },
  put(id, o) { const a = { ...this.get(id) }; for (const k in o) a[k] = Math.max(a[k], o[k]); this.c[id] = a; this.save(); },
  ev(m, k, d) {
    if (!this.counts(m) || !m.S) return; const S = m.S, p = S.p[0], id = p.id, M = MISSIONS[id]; let hit = false;
    if (k === 'hit' && d.w === 1) { const n = S.p[1].cmb; if (n > this.get(id).b) this.put(id, { b: n }); if (M && M.combo && n >= M.combo) hit = true; }
    if (!M || this.get(id).m) return;
    if (M.k === k && d.w === (M.foe ? 1 : 0) && (!M.ok || (d.ok && d.me))) { this.n += M.sum ? d.n || 0 : 1; if (this.n >= M.n) hit = true; }
    if (k === 'ko' && d.w === 0) { const r = p.hp / KIT[id].hp; if ((M.perfect && d.perfect) || (M.left && r >= M.left) || (M.fast && ROUND_T - S.tm <= M.fast * 60) || (M.ult && ((p.st === 'atk' && p.mv === 'X') || S.sm.some(q => q.u))) || (M.crown && p.eg >= M.crown)) hit = true; }
    if (hit) { this.put(id, { m: 1 }); this.say('star', 'ภารกิจสำเร็จ!', M.t, id); }
  },
  done(m, won, online) { const me = online ? m.me : 0, D = m && m.D[me]; if (!D || D.custom || (!online && !this.counts(m))) return; const a = this.get(D.id); this.put(D.id, { g: a.g + 1, w: a.w + (won === me ? 1 : 0) }); },
  cup(id, lv) { if (!FIGHTERS[id] || FIGHTERS[id].custom) return 0; const k = lv + 1, up = k > this.get(id).k; if (up) this.put(id, { k }); return k; },
  say(i, a, b, id) { this.toast.push({ i, a, b, id, t: 0 }); },
  total() { let far = 0, cup = 0, gold = 0, mis = 0, g = 0, w = 0; for (const id in this.c) { const q = this.c[id]; if (q.k) cup++; if (q.k > 2) gold++; mis += q.m; g += q.g; w += q.w; far = Math.max(far, q.s || 0); } return { far, cup, gold, mis, g, w }; },
};
