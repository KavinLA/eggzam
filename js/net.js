// Friends' rooms. Browsers talk directly to each other (WebRTC); PeerJS's free public server only introduces them.
// The person who makes the room is the host. No accounts, no database, nothing is stored.
const PRE = 'eggzam-vit-1-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const opts = () => window.EGG_PEER || { debug: 0 }; // tests point this at a local server
export const MAX = 10;
const lib = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../vendor/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = () => no(new Error('Could not load the multiplayer library.')); document.head.append(s); });
const why = e => ({ 'peer-unavailable': 'No room with that code. Check it, or ask the host to keep the game open.', 'browser-incompatible': 'This browser does not support direct connections.', network: 'Could not reach the matchmaking server.', 'server-error': 'The matchmaking server is not answering.' }[e.type] || 'The connection failed. College Wi-Fi sometimes blocks direct connections; a phone hotspot usually works.');
export async function hostRoom({ onJoin, onMsg, onLeave }) {
  await lib(); const code = Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''), conns = new Map();
  const peer = new window.Peer(PRE + code, opts()); await new Promise((ok, no) => { peer.on('open', ok); peer.on('error', e => no(new Error(why(e)))); setTimeout(() => no(new Error('The matchmaking server did not answer in time.')), 12000); });
  peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
  peer.on('connection', c => { let id = null; const gone = () => { if (id !== null) { conns.delete(id); const i = id; id = null; onLeave(i); } };
    c.on('data', m => { try { if (!m || typeof m !== 'object') return; if (m.k === 'join' && id === null) { if (conns.size + 1 >= MAX) { c.send({ k: 'full' }); return; } onJoin(m, (i) => { id = i; conns.set(i, c); }, x => c.send(x)); } else if (id !== null) onMsg(id, m); } catch (e) { console.warn('dropped a bad message', e); } }); c.on('close', gone); c.on('error', gone); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') gone(); }); });
  return { code, count: () => conns.size, send(m, skip) { for (const [i, c] of conns) if (i !== skip && c.open && !(m.k === 'snap' && c.dataChannel?.bufferedAmount > 60000)) c.send(m); }, close() { peer.destroy(); } };
}
export async function joinRoom(code, look, { onMsg, onClose }) {
  await lib(); const peer = new window.Peer(opts());
  return new Promise((ok, no) => {
    let up = false; const fail = e => { if (up) return; peer.destroy(); no(e instanceof Error && !e.type ? e : new Error(why(e))); }; const timer = setTimeout(() => fail(new Error(why({}))), 15000);
    peer.on('error', fail); peer.on('open', () => { const c = peer.connect(PRE + code.toUpperCase(), { reliable: true, serialization: 'json' });
      c.on('open', () => c.send({ k: 'join', ...look }));
      c.on('data', m => { if (!up) { if (m.k === 'full') return fail(new Error('That room is full.')); if (m.k !== 'welcome') return; up = true; clearTimeout(timer); ok({ first: m, code: code.toUpperCase(), send: x => { if (c.open) c.send(x); }, close: () => peer.destroy() }); return; } onMsg(m); });
      const end = () => { if (up) { up = false; onClose(); } else fail(new Error(why({}))); }; c.on('close', end); c.on('iceStateChanged', s => { if (s === 'failed') end(); }); });
  });
}
