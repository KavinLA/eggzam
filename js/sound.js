// All sounds are made in the browser; there are no audio files.
let ac, out, noise; export const sound = { vol: 0.6 };
export function wake() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } out = ac.createGain(); out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } out.gain.value = sound.vol; if (ac.state === 'suspended') ac.resume(); }
export function setVol(v) { sound.vol = v; if (out) out.gain.value = v; }
function tone(f0, f1, t, v, type = 'sine', at = 0, pan = 0) { const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(), n = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + t); p.pan.value = pan; o.connect(g).connect(p).connect(out); o.start(n); o.stop(n + t); }
function hiss(f, t, v, type = 'lowpass', at = 0, pan = 0, q = 0.8) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(), n = ac.currentTime + at; s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + t); p.pan.value = pan; s.connect(b).connect(g).connect(p).connect(out); s.start(n, Math.random() * 0.5); s.stop(n + t); }
const S = {
  rifle: (v, p) => { hiss(2600, 0.1, 0.5 * v, 'lowpass', 0, p); tone(230, 70, 0.08, 0.35 * v, 'square', 0, p); }, smg: (v, p) => { hiss(3800, 0.05, 0.4 * v, 'bandpass', 0, p); tone(420, 160, 0.04, 0.22 * v, 'square', 0, p); },
  shotgun: (v, p) => { hiss(1300, 0.28, 0.95 * v, 'lowpass', 0, p); tone(130, 40, 0.2, 0.6 * v, 'triangle', 0, p); }, marksman: (v, p) => { hiss(3000, 0.14, 0.55 * v, 'lowpass', 0, p); tone(320, 80, 0.11, 0.4 * v, 'sawtooth', 0, p); },
  sniper: (v, p) => { hiss(1900, 0.45, 0.9 * v, 'lowpass', 0, p); tone(210, 35, 0.34, 0.6 * v, 'sawtooth', 0, p); }, pistol: (v, p) => { hiss(3200, 0.08, 0.42 * v, 'lowpass', 0, p); tone(500, 150, 0.06, 0.24 * v, 'square', 0, p); },
  launcher: (v, p) => { tone(190, 620, 0.13, 0.5 * v, 'sine', 0, p); hiss(900, 0.12, 0.3 * v, 'lowpass', 0, p); }, nade: (v, p) => hiss(700, 0.16, 0.4 * v, 'bandpass', 0, p), boom: (v, p) => { hiss(620, 0.7, 1.1 * v, 'lowpass', 0, p); tone(95, 28, 0.5, 0.9 * v, 'sine', 0, p); hiss(4200, 0.25, 0.3 * v, 'highpass', 0.02, p); },
  hit: () => tone(1250, 900, 0.05, 0.28, 'triangle'), crit: () => { tone(1700, 1300, 0.07, 0.32, 'triangle'); }, hurt: () => { hiss(900, 0.12, 0.5); tone(240, 110, 0.12, 0.3, 'triangle'); }, crack: (v, p) => { hiss(5200, 0.06, 0.7 * v, 'highpass', 0, p); hiss(2600, 0.1, 0.5 * v, 'bandpass', 0.05, p); tone(300, 70, 0.22, 0.3 * v, 'sine', 0.05, p); },
  kill: () => { tone(660, 660, 0.09, 0.25, 'triangle'); tone(990, 990, 0.16, 0.25, 'triangle', 0.08); }, reload: () => { hiss(2500, 0.04, 0.35, 'bandpass', 0.08); hiss(1700, 0.05, 0.4, 'bandpass', 0.5); }, pick: () => { tone(520, 780, 0.1, 0.22, 'sine'); tone(880, 1040, 0.12, 0.2, 'sine', 0.07); }, step: v => hiss(420, 0.05, 0.13 * v), jump: () => tone(210, 380, 0.09, 0.12, 'sine'), empty: () => hiss(3000, 0.025, 0.25, 'bandpass'), whack: () => hiss(1100, 0.13, 0.45, 'bandpass'),
  horn: (v, p) => { for (const f of [311, 370, 466]) { tone(f, f * 0.99, 1.1, 0.16 * v, 'sawtooth', 0, p); } },
  bell: () => { for (let i = 0; i < 9; i++) { tone(1480, 1460, 0.09, 0.12, 'square', i * 0.085); } }, say: () => tone(740, 740, 0.12, 0.16, 'sine'),
};
export function play(k, at, me) { if (!ac || !S[k] || sound.vol <= 0) return; let v = 1, p = 0; if (at && me) { const x = at.x - me.x, z = at.z - me.z, d = Math.hypot(x, z); v = Math.min(1, 1 / (1 + d * 0.09)) * (d > 75 ? 0 : 1); if (v < 0.02) return; p = Math.max(-0.8, Math.min(0.8, (x * Math.cos(me.yaw) - z * Math.sin(me.yaw)) / (d + 2))); } S[k](v, p); }

/* ---------- other eggs' footsteps, placed around the listener's head ---------- */
export const EARS = 24; // metres at which steps fade out
// x right, y up, z behind, in metres from the listener. c and to can be another audio context, for the tests.
export function footstep(x, y, z, v, walled, c = ac, to = out) {
  if (!c || !to || !noise) return; const d = Math.hypot(x, y, z), n = c.currentTime, p = c.createPanner(), low = c.createBiquadFilter(), end = c.createGain(), k = Math.max(0, 1 - d / EARS) ** 1.4 * v * (walled ? 0.6 : 1); if (k < 0.01) return;
  p.panningModel = 'HRTF'; p.rolloffFactor = 0; const s = Math.max(d, 0.5); p.positionX.value = x / s; p.positionY.value = y / s; p.positionZ.value = d < 0.5 ? -0.5 : z / s;
  low.type = 'lowpass'; low.frequency.value = walled ? 750 : z > 0 ? 9000 - 5000 * z / s : 9000; end.gain.value = k; low.connect(end).connect(p).connect(to); // duller behind a wall, and a little duller behind you
  for (const [f, type, t, g, at] of [[210, 'lowpass', 0.09, 2.2, 0], [1900, 'bandpass', 0.05, 0.9, 0.004], [5200, 'highpass', 0.03, 0.3, 0.012]]) { const b = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain(); b.buffer = noise; q.type = type; q.frequency.value = f * (0.9 + Math.random() * 0.2); a.gain.setValueAtTime(g, n + at); a.gain.exponentialRampToValueAtTime(0.001, n + at + t); b.connect(q).connect(a).connect(low); b.start(n + at, Math.random() * 0.5); b.stop(n + at + t); }
}
const track = new Map();
// Called every frame: one step for each stride another egg takes within earshot. sees(...) says whether a wall is in the way.
export function footsteps(ents, me, teams, sees, emit = footstep) {
  for (const id of track.keys()) if (!ents.has(id)) track.delete(id);
  for (const e of ents.values()) {
    if (e === me) continue; const t = track.get(e.id), dx = t ? e.x - t.x : 0, dy = t ? e.y - t.y : 0, dz = t ? e.z - t.z : 0, go = Math.hypot(dx, dz), run = t?.run || 0; const q = { x: e.x, y: e.y, z: e.z, run }; track.set(e.id, q);
    if (!e.alive || !me.alive || go > 3 || !e.ground || Math.abs(dy) > go * 1.2 + 0.01) continue; // cracked, just came back, or in the air
    q.run += go; if (q.run < 2.2) continue; q.run = 0; const x = e.x - me.x, y = e.y - me.y, z = e.z - me.z; if (Math.hypot(x, y, z) > EARS) continue;
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw); emit(x * c - z * s, y, x * s + z * c, teams && e.team === me.team ? 0.35 : 1, !sees(me.x, me.y + 1.2, me.z, e.x, e.y + 0.8, e.z));
  }
}

// The train: one looping rumble whose loudness (0 to 1) and side are set every frame.
let rum; export function rumble(v, pan = 0) {
  if (!ac || !noise) return; if (!rum) { if (v <= 0) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0; s.connect(f).connect(g).connect(p).connect(out); s.start(); rum = { g, p }; }
  rum.g.gain.setTargetAtTime(v * (0.75 + 0.25 * Math.sin(ac.currentTime * 14)) * 1.1, ac.currentTime, 0.05); rum.p.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, pan)), ac.currentTime, 0.05);
}
