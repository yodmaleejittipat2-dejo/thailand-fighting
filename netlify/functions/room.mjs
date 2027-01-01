// Meeting point for online play. It only helps two browsers find each other:
// who is waiting, which room they share, and the two connection notes (WebRTC offer / answer).
// The fight itself then runs directly between the two computers, never through here.
import { getStore } from '@netlify/blobs';

const LOBBY_STALE = 15e3, HOST_STALE = 90e3, GUEST_STALE = 25e3, MAX_LOBBY = 40;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const ID = /^[a-z0-9]{16}$/, KEY = /^[a-z0-9]{24}$/, ROOM = /^(r\d{4}|q[a-z0-9]{1,20}-[a-z0-9]{1,20})$/;
const clean = s => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, 14) : '';

export async function handle(b, db, now = Date.now()) {
  if (!b || typeof b !== 'object') return json({ e: 'bad' }, 400);
  if (b.op === 'ice') return json({ ice: await ice() });
  if (typeof b.id !== 'string' || typeof b.key !== 'string' || !ID.test(b.id) || !KEY.test(b.key)) return json({ e: 'bad' }, 400);

  if (b.op === 'beat' || b.op === 'bye') {
    const mine = 'on/' + b.id, old = await db.get(mine, { type: 'json' });
    if (old && old.key !== b.key) return json({ e: 'id' }, 403);
    if (b.op === 'bye') { await db.delete(mine); return json({}); }
    const me = { key: b.key, n: clean(b.n), st: b.st === 'seek' ? 'seek' : b.st === 'game' ? 'game' : 'idle', w: typeof b.w === 'string' && ID.test(b.w) ? b.w : null, t: now };
    await db.setJSON(mine, me);
    const { blobs } = await db.list({ prefix: 'on/' }), peers = [];
    await Promise.all(blobs.slice(0, 200).map(async ({ key }) => {
      const id = key.slice(3); if (id === b.id) return; const p = await db.get(key, { type: 'json' }); if (!p) return;
      if (now - p.t > LOBBY_STALE) { if (now - p.t > 60e3) await db.delete(key); return; }
      peers.push({ id, n: p.n, st: p.st, w: p.w });
    }));
    peers.sort((x, y) => x.id < y.id ? -1 : 1);
    return json({ peers: peers.slice(0, MAX_LOBBY) });
  }

  if (typeof b.room !== 'string' || !ROOM.test(b.room) || (b.role !== 'h' && b.role !== 'g')) return json({ e: 'bad' }, 400);
  const seat = `t/${b.room}/${b.role}`, other = `t/${b.room}/${b.role === 'h' ? 'g' : 'h'}`, alive = (r, role) => r && now - r.t < (role === 'h' ? HOST_STALE : GUEST_STALE);

  if (b.op === 'sit') {
    const cur = await db.getWithMetadata(seat, { type: 'json' });
    if (cur && cur.data && alive(cur.data, b.role) && cur.data.key !== b.key) return json({ e: 'full' }, 409);
    if (b.role === 'g' && b.room[0] === 'r' && !alive(await db.get(other, { type: 'json' }), 'h')) return json({ e: 'none' }, 404);
    const { modified } = await db.setJSON(seat, { id: b.id, key: b.key, t: now, sdp: null, to: null }, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    return modified ? json({}) : json({ e: 'full' }, 409);
  }
  const mine = await db.get(seat, { type: 'json' });
  if (!mine || mine.key !== b.key) return json({ e: 'gone' }, 410);
  if (b.op === 'up') { await db.delete(seat); return json({}); }
  if (b.op === 'sig') {
    if (typeof b.sdp === 'string' && b.sdp.length < 12000 && typeof b.to === 'string' && ID.test(b.to)) { mine.sdp = b.sdp; mine.to = b.to; }
    mine.t = now; await db.setJSON(seat, mine);
    const o = await db.get(other, { type: 'json' });
    return json({ o: alive(o, b.role === 'h' ? 'g' : 'h') ? { id: o.id, sdp: o.to === b.id ? o.sdp : null } : null });
  }
  return json({ e: 'bad' }, 400);
}

// Free address lookup for everyone; a relay as well when the two Cloudflare values are set in Netlify.
let kept = null;
async function ice() {
  const id = process.env.TURN_KEY_ID, tok = process.env.TURN_KEY_API_TOKEN, base = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
  if (!id || !tok) return base; if (kept && Date.now() < kept.till) return kept.ice;
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id)}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: '{"ttl":14400}', signal: AbortSignal.timeout(4000) });
    const o = await r.json(), list = (Array.isArray(o.iceServers) ? o.iceServers : [o.iceServers]).filter(s => s && s.urls).map(s => ({ ...s, urls: [].concat(s.urls).filter(u => !/:53(\?|$)/.test(u)) }));
    if (!r.ok || !list.length) throw new Error('turn ' + r.status); kept = { ice: list, till: Date.now() + 3600e3 }; return list;
  } catch (e) { console.warn('relay not available', e.message); return base; }
}

export default async req => {
  if (req.method !== 'POST') return json({ e: 'post' }, 405);
  const t = await req.text(); if (t.length > 16000) return json({ e: 'big' }, 413);
  let b; try { b = JSON.parse(t); } catch (e) { return json({ e: 'bad' }, 400); }
  try { return await handle(b, getStore({ name: 'rooms', consistency: 'strong' })); } catch (e) { console.error(e); return json({ e: 'down' }, 503); }
};
export const config = { path: '/api/room', rateLimit: { windowLimit: 400, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
