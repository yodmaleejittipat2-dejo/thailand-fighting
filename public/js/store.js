// Player-made fighters: five places, kept in this browser and, when signed in, in the player's own private storage.
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
async function zip(str) { if (!window.CompressionStream) return '0' + b64(new TextEncoder().encode(str)); const r = new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('deflate-raw'))); return '1' + b64(new Uint8Array(await r.arrayBuffer())); }
async function unzip(z, max = 1500000) { const u = Uint8Array.from(atob(z.slice(1)), c => c.charCodeAt(0)); if (z[0] === '0') return new TextDecoder().decode(u); const rd = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), o = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > max) { rd.cancel(); throw new Error('too big'); } o.push(value); } return new TextDecoder().decode(await new Blob(o).arrayBuffer()); }
const Store = {
  max: 5, slots: [null, null, null, null, null], D: [null, null, null, null, null], cloud: 'wait', busy: {}, onChange: null,
  boot() { try { const s = JSON.parse(localStorage.getItem('thfight_made') || '[]'); for (let i = 0; i < 5; i++) if (s[i] && Number.isFinite(s[i].at)) this.slots[i] = s[i]; } catch (e) { } this.refresh(); this.sync(); },
  refresh() { this.slots.forEach((s, i) => { const old = this.D[i]; this.D[i] = s && s.d ? register(s.d) : null; if (old && !this.D.includes(old)) { forget(old.key); delete FIGHTERS[old.id]; delete KIT[old.id]; } }); if (this.onChange) this.onChange(); },
  local() { try { localStorage.setItem('thfight_made', JSON.stringify(this.slots)); return true; } catch (e) { return false; } },
  async sync() {
    try {
      if (!window.claude || !claude.use) throw 0; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); const id = user && await user.id(); if (!db || !id) throw 0; this.col = db.collection('data/users/' + id);
      let hit = false; for (let i = 0; i < 5; i++) { const s = await this.col.doc('fighter' + i).get(), q = s.exists && s.data(); if (q && Number.isFinite(q.at) && q.at > (this.slots[i] ? this.slots[i].at : 0)) { this.slots[i] = { at: q.at, d: q.z ? JSON.parse(await unzip(q.z)) : null }; hit = true; } else if (this.slots[i] && (!q || q.at < this.slots[i].at)) this.push(i); }
      this.cloud = 'on'; if (hit) { this.local(); this.refresh(); }
    } catch (e) { this.cloud = 'off'; this.col = null; if (this.onChange) this.onChange(); }
  },
  async push(i) { if (!this.col) return; if (this.busy[i]) { this.busy[i] = 2; return; } this.busy[i] = 1; try { const s = this.slots[i], z = s.d ? await zip(JSON.stringify(s.d)) : ''; if (z.length < 245000) await this.col.doc('fighter' + i).set({ at: s.at, z }); else this.cloud = 'big'; } catch (e) { this.cloud = 'off'; } const again = this.busy[i] === 2; this.busy[i] = 0; if (again) this.push(i); },
  save(i, D) { this.slots[i] = { at: Date.now(), d: plain(cleanDef(plain(D))) }; const ok = this.local(); this.refresh(); clearTimeout(this.late); this.late = setTimeout(() => this.push(i), 2500); return ok || !!this.col; },
  del(i) { this.slots[i] = { at: Date.now(), d: null }; this.local(); this.refresh(); this.push(i); },
};

// one fighter as a small text file a friend can add
const Share = {
  dl: null, boot() { try { if (window.claude && claude.use) claude.use('downloads').then(d => { this.dl = d; }, () => { }); } catch (e) { } },
  fileName: D => 'ไทยแลนด์ไฟติ้ง ' + (D.name.replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').trim() || 'นักสู้') + '.json',
  async pack(D) { return JSON.stringify({ game: 'thailand-fighting', kind: 'fighter', v: 1, name: D.name, data: await zip(JSON.stringify(plain(D))) }); },
  async unpack(t) { if (typeof t !== 'string' || t.length > 1500000) throw 0; const o = JSON.parse(t.trim()); if (!o || o.game !== 'thailand-fighting' || o.kind !== 'fighter' || typeof o.data !== 'string') throw 0; const r = JSON.parse(await unzip(o.data)); if (!r || typeof r !== 'object' || !r.body || !r.look) throw 0; return plain(cleanDef(r)); },
  async save(D, text) {
    if (this.dl) try { await this.dl.save({ filename: this.fileName(D), data: text }); return 'saved'; } catch (e) { return e && e.code === 'declined' ? 'declined' : 'no'; }
    if (window.claude) return 'no'; // no file saving in this view: the caller shows the text code instead
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = this.fileName(D); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'saved';
  },
};
