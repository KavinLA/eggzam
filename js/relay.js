// A way through for friends whose networks block direct connections. Messages go by way of free public MQTT brokers, over an
// ordinary secure web connection. They are encrypted with a key made from the room code, and nothing is stored.
const enc = new TextEncoder(), dec = new TextDecoder();
// The first one uses the ordinary web port, which strict Wi-Fi leaves open.
export const BROKERS = ['wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const urls = () => window.EGG_RELAY || BROKERS; // tests point this at a local broker
export async function roomKey(code) {
  const base = await crypto.subtle.importKey('raw', enc.encode('eggzam-3-' + code), 'PBKDF2', false, ['deriveBits', 'deriveKey']), salt = t => ({ name: 'PBKDF2', hash: 'SHA-256', iterations: 60000, salt: enc.encode(t) });
  const key = await crypto.subtle.deriveKey(salt('key'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), id = [...new Uint8Array(await crypto.subtle.deriveBits(salt('topic'), base, 96))].map(b => b.toString(16).padStart(2, '0')).join('');
  return { topic: 'eggzam/3/' + id, async lock(m) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(m)))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o; }, async open(b) { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)))); } };
}
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const packet = (h, body) => { const l = []; let n = body.length; do { l.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n); const o = new Uint8Array(1 + l.length + body.length); o[0] = h; o.set(l, 1); o.set(body, 1 + l.length); return o; };
// One broker connection that keeps itself alive. It listens on `listen` and calls onMsg(message).
export function pipe(url, key, listen, { onMsg, onUp = () => {}, onDown = () => {} }) {
  let ws, up = false, dead = false, wait = 1500, ping, out = Promise.resolve(), inn = Promise.resolve(), buf = new Uint8Array(0);
  const handle = (h, p) => {
    if (h >> 4 === 2) { if (p[1]) return ws.close(); ws.send(packet(0x82, [0, 1, ...str(listen), 0])); }
    else if (h >> 4 === 9) { up = true; wait = 1500; onUp(); }
    else if (h >> 4 === 3) { const b = p.slice(2 + (p[0] << 8 | p[1])); inn = inn.then(() => key.open(b)).then(onMsg).catch(() => {}); }
  };
  const go = () => { if (dead) return; try { ws = new WebSocket(url, 'mqtt'); } catch { return; } ws.binaryType = 'arraybuffer'; buf = new Uint8Array(0); const slow = setTimeout(() => { if (!up) ws.close(); }, 9000);
    ws.onopen = () => { const id = 'eggzam' + Math.random().toString(36).slice(2, 12); ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str(id)])); clearInterval(ping); ping = setInterval(() => { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); }, 20000); };
    ws.onmessage = e => { const a = new Uint8Array(e.data), n = new Uint8Array(buf.length + a.length); n.set(buf); n.set(a, buf.length); buf = n;
      for (;;) { if (buf.length < 2) return; let i = 1, len = 0, m = 1, b; do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * m; m *= 128; } while (b & 128); if (buf.length < i + len) return; const h = buf[0], p = buf.slice(i, i + len); buf = buf.slice(i + len); handle(h, p); } };
    ws.onclose = () => { clearTimeout(slow); clearInterval(ping); if (up) { up = false; onDown(); } if (!dead) { setTimeout(go, wait); wait = Math.min(15000, wait * 1.7); } }; };
  go();
  return { url, get up() { return up; }, get busy() { return ws?.bufferedAmount > 40000; }, send(to, m) { if (!up) return; out = out.then(() => key.lock(m)).then(b => { if (up && ws.readyState === 1) ws.send(packet(0x30, [...str(to), ...b])); }).catch(() => {}); }, close() { dead = true; out.then(() => { clearInterval(ping); ws?.close(); }); } };
}
export const relayUrls = urls;
