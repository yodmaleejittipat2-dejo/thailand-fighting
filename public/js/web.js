// Online rooms for the public website. Gives net.js the same small "room" it expects:
// presence (what each player says about himself), a lobby, and two-seat tables.
// The lobby asks /api/room every few seconds; at a table the two browsers talk directly (WebRTC).
const WebRoom = {
  async open() {
    const pick = (n, s = '') => { for (const v of crypto.getRandomValues(new Uint8Array(n))) s += 'abcdefghijklmnopqrstuvwxyz012345'[v & 31]; return s; };
    const id = pick(16), key = pick(24), me = { n: '', st: 'idle', w: null }; let others = [], onP = null, dead = null, onC = null, fails = 0, timer = 0, busy = false, again = false, table = null, gone = false;
    const call = async o => { const r = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, key, ...o }), signal: AbortSignal.timeout(9000) }); let d = {}; try { d = await r.json(); } catch (e) { throw new Error('http'); } if (!r.ok) { const x = new Error(d.e || 'http'); x.code = d.e; throw x; } return d; };
    const self = () => ({ peer: id, kind: 'viewer', sameTab: true, presence: { ...me } }), all = () => [self(), ...others.map(p => ({ peer: p.id, kind: 'viewer', sameTab: false, presence: { n: p.n, st: p.st, w: p.w } }))];
    const looking = () => !table && window.GAME && GAME.scr === 'online' && !document.hidden;
    const beat = async force => {
      clearTimeout(timer); if (gone) return; if (busy) { again = again || force; return; }
      if (force || looking()) {
        busy = true; try { const d = await call({ op: 'beat', ...me }); fails = 0; others = Array.isArray(d.peers) ? d.peers : []; if (onC) onC(true); busy = false; if (onP && !table) onP({ peers: all() }); } catch (e) { busy = false; if (++fails > 2) { gone = true; if (dead) dead(e); return; } }
        if (again) { again = false; return beat(true); }
      }
      clearTimeout(timer); timer = setTimeout(beat, me.st === 'seek' ? 1500 : 4000);
    };
    let soon = 0; const room = {
      peers: all, onPeers(f, d) { onP = f; dead = d; }, onConnection(f) { onC = f; },
      async presence(o) { Object.assign(me, o); clearTimeout(soon); soon = setTimeout(() => beat(true), 60); },
      async join(name, host) { const t = await WebTable(name, host, id, call); table = t; t.closed = () => { if (table === t) { table = null; beat(); } }; return t; },
    };
    addEventListener('pagehide', () => { if (table) { const q = table.held(); table.leave(true); if (q) navigator.sendBeacon('/api/room', JSON.stringify({ op: 'up', id, key, ...q })); } else if (me.st !== 'game') navigator.sendBeacon('/api/room', JSON.stringify({ op: 'bye', id, key })); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });
    return room;
  },
  link: code => location.origin + location.pathname + '?room=' + code,
  invited: (() => { const c = new URLSearchParams(location.search).get('room'); if (c !== null) history.replaceState(null, '', location.pathname); return /^\d{4}$/.test(c || '') ? c : ''; })(),
};

async function WebTable(name, host, id, call) {
  const role = host ? 'h' : 'g', seat = { room: name, role }, mine = {}; await call({ op: 'sit', ...seat });
  let pc = null, main = null, fast = null, foe = null, foeId = '', theirs = {}, onP = null, dead = null, over = false, timer = 0, since = 0, got = false, iceList = null;
  const T = { closed: null }, self = () => ({ peer: id, kind: 'viewer', sameTab: true, presence: { ...mine } }), emit = () => { if (!over && onP) onP({ peers: [self(), ...(foe ? [{ peer: foeId, kind: 'viewer', sameTab: false, presence: theirs }] : [])] }); };
  const end = why => { if (over) return; const d = dead; T.leave(); if (d) d(why); };
  const drop = () => { if (foe) { foe = null; emit(); } };
  const hear = e => { if (typeof e.data !== 'string' || e.data.length > 20000) return; let o; try { o = JSON.parse(e.data); } catch (x) { return; } if (!o || typeof o !== 'object' || Array.isArray(o)) return; if (o.bye === 1) { drop(); return; } theirs = { ...theirs, ...o }; if (!foe && !o.hi) return; foe = true; emit(); };
  const wire = ch => { ch.onmessage = hear; if (ch.label === 'main') { main = ch; ch.onopen = () => { if (got) return; got = true; clearTimeout(timer); ch.send(JSON.stringify({ ...mine, hi: 1 })); call({ op: 'up', ...seat }).catch(() => { }); }; ch.onclose = drop; if (ch.readyState === 'open') ch.onopen(); } else fast = ch; };
  const fresh = async () => {
    if (pc) pc.close(); main = fast = null; if (!iceList) try { iceList = (await call({ op: 'ice' })).ice; } catch (e) { iceList = [{ urls: 'stun:stun.cloudflare.com:3478' }]; }
    const q = pc = new RTCPeerConnection({ iceServers: iceList }); since = performance.now(); q.onconnectionstatechange = () => { if (q !== pc) return; if (q.connectionState === 'failed') { if (got) drop(); else end('net'); } };
    if (host) { wire(q.createDataChannel('main')); wire(q.createDataChannel('fast', { ordered: false, maxRetransmits: 0 })); } else q.ondatachannel = e => wire(e.channel); return q;
  };
  // wait until this browser has listed the addresses it can be reached at, then send them in one note
  const ready = q => new Promise(k => { if (q.iceGatheringState === 'complete') return k(); const z = setTimeout(k, 2500); q.addEventListener('icegatheringstatechange', () => { if (q.iceGatheringState === 'complete') { clearTimeout(z); k(); } }); });
  let note = null, fails = 0, answered = false; const born = performance.now();
  const turn = async () => {
    if (over || got) return;
    try {
      const d = await call({ op: 'sig', ...seat, ...(note || {}) }), o = d.o; fails = 0; if (over || got) return;
      if (host) {
        if (o && o.id !== foeId) { foeId = o.id; answered = false; note = null; const q = await fresh(); await q.setLocalDescription(await q.createOffer()); await ready(q); if (over) return; note = { sdp: q.localDescription.sdp, to: foeId }; }
        else if (o && o.sdp && !answered) { answered = true; await pc.setRemoteDescription({ type: 'answer', sdp: o.sdp }); }
      } else if (o && o.sdp && o.sdp !== answered) { answered = o.sdp; foeId = o.id; const q = await fresh(); await q.setRemoteDescription({ type: 'offer', sdp: o.sdp }); await q.setLocalDescription(await q.createAnswer()); await ready(q); if (over) return; note = { sdp: q.localDescription.sdp, to: foeId }; }
      if (since && performance.now() - since > 20000) return end('net');
      if (host && performance.now() - born > 900e3) return end('idle');
    } catch (e) { if (e.code === 'gone' && !got) return end('gone'); if (++fails > 4 && !got) return end('net'); }
    if (!over && !got) timer = setTimeout(turn, foeId ? 700 : document.hidden ? 1000 : 1800);
  };
  return Object.assign(T, {
    held: () => got ? null : seat,
    async presence(o) { Object.assign(mine, o); if (!got || !main || main.readyState !== 'open') return; const k = Object.keys(o), s = JSON.stringify(o); if (k.length === 1 && k[0] === 'm' && o.m && fast && fast.readyState === 'open') { if (fast.bufferedAmount < 40000) fast.send(s); } else main.send(s); },
    onPeers(f, d) { onP = f; dead = d; turn(); },
    async leave(quick) {
      if (over) return; over = true; clearTimeout(timer); if (main && main.readyState === 'open') try { main.send('{"bye":1}'); } catch (e) { }
      if (!got) { if (!quick) call({ op: 'up', ...seat }).catch(() => { }); }
      const q = pc; pc = null; if (q) setTimeout(() => q.close(), quick ? 0 : 300); if (T.closed) T.closed();
    },
  });
}
