// Friends' rooms. The person who makes the room is the host. No accounts, no database, nothing is stored.
// First choice: browsers talk directly to each other (WebRTC), introduced by PeerJS's free public server.
// If that does not work within a few seconds, the guest goes through a public relay instead (relay.js).
import { roomKey, pipe, relayUrls } from './relay.js';
const PRE = 'eggzam-vit-4-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] }; // the TURN login is PeerJS's public one
const opts = () => window.EGG_PEER || { debug: 0, config: ICE }; // tests point this at a local server
export const MAX = 10;
const lib = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../vendor/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = () => no(new Error('Could not load the multiplayer library.')); document.head.append(s); });
// Takes a code typed in any way, or a whole invite link.
export const readCode = t => { t = String(t).trim(); const m = /[?&#]room=([a-z0-9]{5})/i.exec(t); return (m ? m[1] : t.replace(/[^a-z0-9]/gi, '')).toUpperCase(); };
const rid = () => Math.random().toString(36).slice(2, 12), QUIET = 14000;

export async function hostRoom({ onJoin, onMsg, onLeave }) {
  const code = Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''), key = await roomKey(code), who = new Map(), seen = new Set(); let shut = false, tick = 0;
  await lib().catch(() => {});
  // who: egg id -> { send, busy, end }
  const enter = (m, link) => { if (seen.has(m.jid)) return null; if (who.size + 1 >= MAX) { link.send({ k: 'full' }); return null; } if (m.jid) seen.add(m.jid); link.jid = m.jid; let id = null; onJoin(m, i => { id = i; who.set(i, link); }, x => link.send(x)); return id; };
  const leave = id => { const l = who.get(id); if (who.delete(id)) { seen.delete(l.jid); onLeave(id); } };
  let ready, sure; const first = new Promise((ok, no) => { ready = ok; sure = setTimeout(() => no(new Error('Could not reach the matchmaking server or the relay. Check your internet connection.')), 14000); });
  /* direct */
  let peer = null, trying = 0;
  const open = () => { if (shut || !window.Peer) return; peer = new window.Peer(PRE + code, opts()); peer.on('open', () => ready()); peer.on('error', () => {});
    peer.on('connection', c => { let id = null; const gone = () => { if (id !== null) { const i = id; id = null; leave(i); } };
      c.on('data', m => { try { if (!m || typeof m !== 'object') return; if (m.k === 'join' && id === null) id = enter(m, { send: x => { if (c.open) c.send(x); }, get busy() { return c.dataChannel?.bufferedAmount > 60000; }, end: () => c.close() }); else if (id !== null) onMsg(id, m); } catch (e) { console.warn('dropped a bad message', e); } });
      c.on('close', gone); c.on('error', gone); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') gone(); }); }); };
  // Phones and hidden tabs drop the introduction server. Keep going back to it, or the code stops working for late friends.
  const care = () => { if (shut || !window.Peer || Date.now() - trying < 2500) return; if (peer?.open) return; trying = Date.now(); if (!peer || peer.destroyed) open(); else if (peer.disconnected) { try { peer.reconnect(); } catch { peer.destroy(); } } };
  open(); trying = Date.now(); const loop = setInterval(care, 3000), back = () => { if (!document.hidden) { trying = 0; care(); } }; document.addEventListener('visibilitychange', back); addEventListener('online', back);
  /* relay */
  const far = new Map(); // guest's own id -> { id, pipe, at }
  const pipes = relayUrls().map(url => { const p = pipe(url, key, key.topic + '/h', { onUp: ready, onMsg(w) { if (!w || typeof w.f !== 'string') return; const m = w.m, g = far.get(w.f); if (g) { g.at = Date.now(); if (m?.k === 'bye') { far.delete(w.f); leave(g.id); } else if (m?.k !== 'join' && m?.k !== 'hi') { try { onMsg(g.id, m); } catch (e) { console.warn('dropped a bad message', e); } } return; }
    if (m?.k !== 'join') return; const link = { slow: true, send: x => p.send(key.topic + '/' + w.f, x), get busy() { return p.busy; }, end: () => p.send(key.topic + '/' + w.f, { k: 'bye' }) }, id = enter(m, link); if (id !== null) far.set(w.f, { id, at: Date.now() }); } }); return p; });
  const check = setInterval(() => { for (const [f, g] of far) if (Date.now() - g.at > QUIET) { far.delete(f); leave(g.id); } }, 2000);
  const close = () => { if (shut) return; shut = true; clearInterval(loop); clearInterval(check); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); removeEventListener('pagehide', close); for (const l of who.values()) l.end(); pipes.forEach(p => p.close()); peer?.destroy(); };
  addEventListener('pagehide', close);
  try { await first; } catch (e) { close(); throw e; } clearTimeout(sure);
  return { code, count: () => who.size, send(m, skip) { tick += m.k === 'snap' ? 1 : 0; for (const [i, l] of who) if (i !== skip && !(m.k === 'snap' && (l.busy || l.slow && tick % 2))) l.send(m); }, close };
}

export async function joinRoom(code, look, { onMsg, onClose, onNote = () => {} }) {
  code = readCode(code); const key = await roomKey(code), jid = rid(), hello = { k: 'join', jid, ...look }; await lib().catch(() => {});
  return new Promise((ok, no) => {
    let done = false, met = false, noRoom = false, over = false; const ways = [], stop = w => ways.forEach(x => x !== w && x.close());
    const lose = msg => { if (done || over) return; over = true; clearTimeout(limit); clearTimeout(second); stop(); no(new Error(msg)); };
    const limit = setTimeout(() => lose(met && !noRoom ? 'The room is there, but the two networks would not connect. Ask the host to keep the game on screen and try again, or put one of you on a phone hotspot.' : noRoom ? 'No room with that code. Check it, or ask the host to keep the game open.' : 'Could not reach the room. Check the code and your internet connection.'), 26000);
    const win = (way, m) => { if (done || over) return way.close(); done = true; clearTimeout(limit); clearTimeout(second); stop(way); ok({ first: m, code, via: way.via, send: way.send, close: way.close }); };
    const lost = way => { if (done && !over && way.won) { over = true; way.close(); onClose(); } };
    const take = (way, m) => { if (!m || over) return; if (way.won) return m.k === 'bye' ? lost(way) : onMsg(m); if (m.k === 'full') return lose('That room is full.'); if (m.k === 'welcome' && !done) { way.won = true; win(way, m); } };
    const direct = () => { if (!window.Peer) return; let peer, shut = false, retry; const way = { via: 'direct', send: () => {}, close: () => { shut = true; clearTimeout(retry); peer?.destroy(); } }; ways.push(way);
      const again = () => { clearTimeout(retry); if (!shut && !way.won) retry = setTimeout(() => { peer?.destroy(); dial(); }, 3000); };
      const dial = () => { if (shut) return; peer = new window.Peer(opts()); peer.on('error', e => { if (e.type === 'peer-unavailable') noRoom = true; if (!way.won) again(); });
        peer.on('open', () => { met = true; noRoom = false; const c = peer.connect(PRE + code, { reliable: true, serialization: 'json' }); if (!c) return again(); way.send = x => { if (c.open) c.send(x); }; c.on('open', () => { met = true; c.send(hello); }); c.on('data', m => take(way, m)); const end = () => way.won ? lost(way) : again(); c.on('close', end); c.on('iceStateChanged', s => { if (s === 'failed') { met = true; end(); } }); }); }; dial(); };
    const relay = url => { const me = rid(); let at = Date.now(), sent = 0, beat; const p = pipe(url, key, key.topic + '/' + me, { onUp() { if (!way.won) say(hello); }, onMsg(m) { at = Date.now(); take(way, m); } }), say = m => p.send(key.topic + '/h', { f: me, m });
      const way = { via: 'relay', send: x => { if (x.k === 'st') { const n = Date.now(); if (n - sent < 105) return; sent = n; } say(x); }, close: () => { clearInterval(beat); removeEventListener('pagehide', way.close); if (way.won) say({ k: 'bye' }); p.close(); } }; ways.push(way); addEventListener('pagehide', way.close);
      beat = setInterval(() => { if (way.won) { say({ k: 'hi' }); if (Date.now() - at > QUIET) lost(way); } else if (p.up && !done) say(hello); }, 3000); };
    direct(); const second = setTimeout(() => { if (done || over) return; onNote('Still trying. Going through the relay...'); relayUrls().forEach(relay); }, window.Peer ? 5000 : 0);
  });
}
