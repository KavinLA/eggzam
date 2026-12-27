// The simulation. One browser is the host: it owns bots, health, scores and pickups. Every browser moves its own egg and
// works out its own hits; the host checks and applies them. A solo game is simply a host with nobody connected.
import { WEAPONS, WKEYS, CLASSES, MODES, LEVELS, BOT_NAMES, SHELLS, HATS, ROUND, REST, NADE, FLASK_R } from './data.js';
import { pickups as PICK, classrooms, CENTRE, SIZE, GATE, lines, railZ, trainAt, TRAIN } from './map.js';
import { moveEgg, ray, rayHit, sees, groundNodes, nodeAt, inWater, free, onLadder } from './world.js';
import { think } from './bots.js';

export const EYE = 1.18, HEAD = 1.02;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), pick = a => a[Math.floor(Math.random() * a.length)];
const num = (v, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; };
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} ._'-]/gu, '').trim().slice(0, 14) || 'Egg';
const cleanLook = p => ({ name: cleanName(p.name), cls: Object.hasOwn(CLASSES, p.cls) ? p.cls : 'topper', shell: Math.floor(num(p.shell, 0, SHELLS.length - 1)), hat: Math.floor(num(p.hat, 0, HATS.length - 1)) });

export class Game {
  constructor({ host, mode = 'ffa', bots = 0, level = 'mid', on, send }) {
    Object.assign(this, { host, mode, level: LEVELS[level], on, send, ents: new Map(), projs: [], pick: PICK.map(() => 0), time: ROUND, over: 0, score: [0, 0], obj: null, me: null, seq: 1, pid: 1, clock: 0, snapT: 0, rail: 0, fill: MODES[mode].free ? 0 : bots });
    if (host) this.resetObj();
  }
  get M() { return MODES[this.mode]; }
  /* ----- people ----- */
  make(p) {
    const e = { id: p.id, team: p.team ?? 0, bot: !!p.bot, local: false, ...cleanLook(p), hp: 100, alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, ground: true, kills: 0, deaths: 0, pts: 0, streak: 0, slot: 0, ammo: [], nades: 1, cool: 0, reload: 0, heat: 0, shield: 0, boost: 0, hurtAt: -9, wait: 0, net: null, step: 0, zoom: 0 };
    this.ents.set(e.id, e); return e;
  }
  add(look, extra = {}) { // host only
    const id = this.seq++, cnt = [0, 0]; for (const e of this.ents.values()) cnt[e.team] += extra.bot || !e.bot ? 100 : 1;
    const p = { id, ...cleanLook(look), bot: !!extra.bot, team: this.M.teams ? (cnt[1] < cnt[0] ? 1 : 0) : 0 };
    const e = this.make(p); this.emit({ k: 'add', p }); return e;
  }
  remove(id) { const e = this.ents.get(id); if (!e) return; if (this.obj?.by === id) { this.obj.by = 0; this.obj.x = e.x; this.obj.y = e.y; this.obj.z = e.z; } this.ents.delete(id); this.emit({ k: 'rem', id }); }
  balance() { // keep the number of eggs steady: bots leave as friends join
    const all = [...this.ents.values()], people = all.filter(e => !e.bot).length, bots = all.filter(e => e.bot), want = Math.max(0, this.fill - Math.max(0, people - 1));
    while (bots.length > want) { const big = all.filter(e => e.team && this.ents.has(e.id)).length * 2 > this.ents.size ? 1 : 0; let i = bots.findIndex(b => b.team === big); if (i < 0) i = 0; this.remove(bots.splice(i, 1)[0].id); }
    for (let i = bots.length; i < want; i++) {
      const used = new Set([...this.ents.values()].map(e => e.name));
      const b = this.add({ name: pick(BOT_NAMES.filter(n => !used.has(n))) || 'Egg', cls: pick(Object.keys(CLASSES)), shell: Math.floor(rnd(SHELLS.length)), hat: Math.floor(rnd(HATS.length)) }, { bot: true });
      this.spawn(b);
    }
  }
  enemies(a, b) { return a !== b && (!this.M.teams || a.team !== b.team); }
  /* ----- messages ----- */
  emit(ev, skip) { this.apply(ev); this.send(ev, skip); }
  spawn(e) { // host
    const foes = [...this.ents.values()].filter(o => o.alive && this.enemies(e, o)); let best = null, bs = -1e9; const mates = [...this.ents.values()].filter(o => o !== e && o.alive && !foes.includes(o));
    if (this.M.free) { const others = [...foes, ...mates], c = others.length ? pick(others) : GATE, l = groundNodes.filter(n => Math.hypot(n.x - c.x, n.z - c.z) < 9); best = pick(l.length ? l : groundNodes); }
    else for (let i = 0; i < 70; i++) { // near the others, out of their sight, and by your own side in a team game
      const n = pick(groundNodes); let s = Math.random() * 6; const near = (l, x) => Math.min(x, ...l.map(f => Math.hypot(f.x - n.x, f.z - n.z)));
      if (this.M.teams) s -= Math.max(0, (e.team ? 5 - n.x : n.x + 25)) * 1.2 + Math.max(0, Math.abs(n.x + 10) - 75) + Math.max(0, near(mates, 60) - 30) * 0.4; else if (!foes.length) s -= Math.max(0, Math.hypot(n.x - CENTRE.x, n.z - CENTRE.z) - 45);
      if (foes.length) { const d = near(foes, 300); s += Math.min(d, 28) - Math.max(0, d - 38) * 0.6; if (d < 35 && foes.some(f => sees(f.x, f.y + EYE, f.z, n.x, EYE, n.z))) s -= 25; }
      if (s > bs) { bs = s; best = n; }
    }
    this.emit({ k: 'spawn', id: e.id, x: best.x, y: best.y, z: best.z, cls: e.cls });
  }
  apply(ev) { // every browser runs this for each event
    const e = this.ents.get(ev.id);
    switch (ev.k) {
      case 'add': if (!this.ents.has(ev.p.id)) this.make(ev.p); break;
      case 'rem': this.ents.delete(ev.id); break;
      case 'spawn': if (!e) return; {
        const g = CLASSES[ev.cls].gun;
        Object.assign(e, { cls: ev.cls, x: ev.x, y: ev.y, z: ev.z, vx: 0, vy: 0, vz: 0, hp: 100, alive: true, slot: 0, ammo: [[WEAPONS[g].mag, WEAPONS[g].spare], [WEAPONS.pistol.mag, WEAPONS.pistol.spare]], nades: 1, reload: 0, cool: 0.3, shield: 2, boost: 0, streak: 0, net: null, ai: null, zip: null, up: false, yaw: Math.atan2(ev.x - CENTRE.x, ev.z - CENTRE.z), pitch: 0 });
      } break;
      case 'shot': if (e) e.shield = 0; break;
      case 'proj': if (!this.projs.some(p => p.pid === ev.pid)) this.projs.push({ ...ev, t: 0, mine: false }); break;
      case 'hurt': if (e) { e.hp = ev.hp; e.hurtAt = this.clock; } break;
      case 'kill': { const a = this.ents.get(ev.a); if (e) { e.alive = false; e.hp = 0; e.deaths++; e.streak = 0; e.wait = 3; e.boost = 0; }
        if (a && a !== e) { a.kills++; a.streak++; if (a.streak === 5) a.boost = 12; } break; }
      case 'pick': this.pick[ev.i] = 18; if (e) this.give(e, PICK[ev.i].t); break;
      case 'end': this.over = REST; this.winner = ev.w; break;
      case 'round': this.time = ROUND; this.over = 0; this.score = [0, 0]; this.projs = []; this.pick.fill(0); for (const o of this.ents.values()) { o.kills = o.deaths = o.pts = o.streak = 0; o.alive = false; o.wait = 0; } break;
    }
    this.on(ev, e);
  }
  give(e, t) {
    if (t === 'ammo') { const g = WEAPONS[CLASSES[e.cls].gun]; if (e.ammo[0]) { e.ammo[0][1] = Math.min(g.spare, e.ammo[0][1] + Math.ceil(g.spare * 0.6)); e.ammo[1][1] = WEAPONS.pistol.spare; } }
    if (t === 'nade') e.nades = Math.min(3, e.nades + 1);
  }
  welcome(id) { return { k: 'welcome', c: this.rail, id, mode: this.mode, time: this.time, over: this.over, winner: this.winner, score: this.score, obj: this.obj, pick: this.pick, ents: [...this.ents.values()].map(e => ({ id: e.id, name: e.name, cls: e.cls, shell: e.shell, hat: e.hat, team: e.team, bot: e.bot, s: this.pack(e) })) }; }
  join(w) { this.mode = w.mode; this.time = w.time; this.over = w.over; this.winner = w.winner; this.score = w.score; this.obj = w.obj; this.pick = w.pick; for (const p of w.ents) { const e = this.make(p); this.unpack(e, p.s, true); } this.setMe(w.id); }
  setMe(id) { this.me = this.ents.get(id); this.me.local = true; }
  pack(e) { const r = v => Math.round(v * 100) / 100; return [e.id, r(e.x), r(e.y), r(e.z), r(e.yaw), r(e.pitch), Math.ceil(e.hp), e.alive ? 1 : 0, e.slot, e.kills, e.deaths, Math.round(e.pts), e.boost > 0 ? 1 : 0, e.reload > 0 ? 1 : 0]; }
  unpack(e, s, all) {
    e.kills = s[9]; e.deaths = s[10]; e.pts = s[11]; e.boost = s[12] ? Math.max(e.boost, 0.3) : 0;
    if (e.local && !all) { if (e.alive) e.hp = s[6]; return; }
    e.net = { x: s[1], y: s[2], z: s[3], yaw: s[4], pitch: s[5] }; e.hp = s[6]; e.slot = s[8]; e.reload = s[13] ? 1 : 0;
    if (!e.alive && s[7]) { e.x = s[1]; e.y = s[2]; e.z = s[3]; } e.alive = !!s[7];
  }
  fromHost(m) {
    if (m.c !== undefined && Math.abs(m.c - this.rail) > 0.35) this.rail = m.c;
    if (m.k === 'welcome') return this.join(m);
    if (m.k === 'snap') { this.time = m.t; this.score = m.s; this.obj = m.o; for (const s of m.e) { const e = this.ents.get(s[0]); if (e) this.unpack(e, s); } return; }
    this.apply(m);
  }
  fromClient(id, m) { // host: nothing a client sends is trusted as it stands
    const e = this.ents.get(id); if (!e || !m) return;
    if (m.k === 'st' && e.alive && Array.isArray(m.s)) { const [x, y, z, yaw, pitch, slot, rel] = m.s; e.net = { x: num(x, SIZE.x0 + 1, SIZE.x1 - 1), y: num(y, 0, 60), z: num(z, SIZE.z0 + 1, SIZE.z1 - 1), yaw: num(yaw, -1e4, 1e4), pitch: num(pitch, -1.6, 1.6) }; e.slot = slot ? 1 : 0; e.reload = rel ? 1 : 0; }
    else if (m.k === 'spawn' && !e.alive && e.wait <= 0 && !this.over) { if (Object.hasOwn(CLASSES, m.cls)) e.cls = m.cls; this.spawn(e); }
    else if (m.k === 'chat') this.emit({ k: 'chat', id, text: String(m.text ?? '').slice(0, 90) });
    else if (this.M.free) return; // nothing below exists in Free Roam
    else if (m.k === 'shot' && e.alive && WEAPONS[m.w] && Array.isArray(m.e)) this.emit({ k: 'shot', id, w: m.w, e: m.e.slice(0, 9).map(p => [num(p?.[0], -300, 300), num(p?.[1], -9, 99), num(p?.[2], -300, 300), p?.[3] ? 1 : 0]) }, id);
    else if (m.k === 'proj' && e.alive && (m.t0 === 'launcher' || m.t0 === 'nade')) { const p = { k: 'proj', id, pid: String(m.pid).slice(0, 16), t0: m.t0 }; for (const q of ['x', 'y', 'z', 'vx', 'vy', 'vz']) p[q] = num(m[q], -300, 300); this.emit(p, id); }
    else if (m.k === 'hit') { const t = this.ents.get(m.t); if (t) this.hurt(e, t, num(m.d, 0, 180), String(m.w).slice(0, 8), !!m.h); }
  }
  chat(text) { text = text.trim().slice(0, 90); if (!text) return; this.host ? this.emit({ k: 'chat', id: this.me.id, text }) : this.send({ k: 'chat', text }); }
  requestSpawn(cls) { const e = this.me; if (e.alive || e.wait > 0 || this.over) return; if (this.host) { e.cls = cls; this.spawn(e); } else if (!(this.asked > this.clock)) { this.asked = this.clock + 0.5; this.send({ k: 'spawn', cls }); } }

  /* ----- damage ----- */
  hit(a, t, d, w, h) { if (this.host) this.hurt(a, t, d, w, h); else this.send({ k: 'hit', t: t.id, d: Math.round(d), w, h: h ? 1 : 0 }); }
  hurt(a, t, d, w, h) { // host
    if (this.M.free || !t.alive || this.over || t.shield > 0 || d <= 0 || (a !== t && !this.enemies(a, t))) return;
    if (a.boost > 0 && a !== t) d *= 1.6; if (a.bot && !t.bot) d *= this.level.dmg; if (a.ai && a !== t) a.ai.dealt = this.clock;
    t.hp -= d; t.hurtAt = this.clock; if (t.ai) t.ai.hitBy = a.id;
    if (t.hp > 0) return this.emit({ k: 'hurt', id: t.id, a: a.id, d: Math.round(d), hp: t.hp, h });
    this.emit({ k: 'hurt', id: t.id, a: a.id, d: Math.round(d), hp: 0, h });
    this.emit({ k: 'kill', id: t.id, a: a.id, w, h });
    if (a === t) a.pts -= 1; else { a.pts += 1; if (this.mode === 'teams') this.score[a.team]++; if (this.mode === 'ticket' && this.obj.by === a.id) { this.score[a.team] += 3; a.pts += 2; } }
    if (this.obj?.by === t.id) { Object.assign(this.obj, { by: 0, x: t.x, y: t.y, z: t.z, lost: 0 }); this.emit({ k: 'say', text: `${t.name} dropped the hall ticket` }); }
  }
  splash(p) { // run by the browser that owns the thrower
    const a = this.ents.get(p.id), r = p.t0 === 'nade' ? NADE.r : FLASK_R, dm = p.t0 === 'nade' ? NADE.dmg : WEAPONS.launcher.dmg; if (!a) return;
    for (const t of this.ents.values()) { if (!t.alive) continue; const d = Math.hypot(t.x - p.x, t.y + 0.7 - p.y, t.z - p.z); if (d < r && sees(p.x, p.y + 0.1, p.z, t.x, t.y + 0.8, t.z)) this.hit(a, t, dm * (1 - 0.8 * Math.max(0, d - 0.8) / r) * (t === a ? 0.5 : 1), p.t0, false); }
  }
  /* ----- shooting: called for the local egg, and by the host for bots ----- */
  gun(e) { return e.slot ? 'pistol' : CLASSES[e.cls].gun; }
  startReload(e) { const w = WEAPONS[this.gun(e)], a = e.ammo[e.slot]; if (e.reload <= 0 && a && a[0] < w.mag && a[1] > 0) { e.reload = w.reload; if (e.local) this.on({ k: 'reload' }, e); } }
  swap(e, s = 1 - e.slot) { if (s === e.slot) return; e.slot = s; e.reload = 0; e.cool = Math.max(e.cool, 0.35); e.heat = 0; }
  aimDir(e, sp = 0) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * sp, yaw = e.yaw + Math.cos(a) * r, p = e.pitch + Math.sin(a) * r, c = Math.cos(p); return [-Math.sin(yaw) * c, Math.sin(p), -Math.cos(yaw) * c]; }
  spread(e) { const w = WEAPONS[this.gun(e)], mv = Math.hypot(e.vx, e.vz) / 7; let s = w.spread * (1 + mv * 0.7 + (e.ground ? 0 : 1)) + e.heat * 0.02; if (e.zoom) s *= w.scope ? 0.02 : 0.45; return s; }
  fire(e) {
    const key = this.gun(e), w = WEAPONS[key], am = e.ammo[e.slot]; if (this.M.free || !e.alive || this.over || e.cool > 0 || e.reload > 0 || !am) return false;
    if (am[0] <= 0) { this.startReload(e); if (e.reload <= 0 && e.slot === 0) this.swap(e, 1); return false; }
    am[0]--; e.cool = w.gap; e.shield = 0;
    const ox = e.x, oy = e.y + EYE, oz = e.z, sp = this.spread(e); e.heat = Math.min(1.5, e.heat + (w.auto ? 0.16 : 0.3));
    if (w.proj) { const d = this.aimDir(e, sp), v = 26; this.throwIt(e, 'launcher', d, v, 1.2); if (e.local) this.on({ k: 'myshot', w: key }, e); return true; }
    const ends = [], tally = new Map();
    for (let i = 0; i < (w.pellets || 1); i++) {
      const [dx, dy, dz] = this.aimDir(e, sp); let d = ray(ox, oy, oz, dx, dy, dz, 140), who = null;
      for (const t of this.ents.values()) { if (!t.alive || !this.enemies(e, t)) continue; const q = eggHit(ox, oy, oz, dx, dy, dz, t); if (q < d) { d = q; who = t; } }
      const y = oy + dy * d; ends.push([+(ox + dx * d).toFixed(2), +y.toFixed(2), +(oz + dz * d).toFixed(2), who ? 1 : 0]);
      if (who) { const h = y > who.y + HEAD, f = Math.min(1, Math.max(0, (d - w.fall[0]) / (w.fall[1] - w.fall[0]))), g = tally.get(who) || [0, false]; g[0] += w.dmg * (1 - 0.4 * f) * (h ? 1.5 : 1); g[1] ||= h; tally.set(who, g); }
    }
    const ev = { k: 'shot', id: e.id, w: key, e: ends };
    if (this.host) this.emit(ev); else { this.on(ev, e); this.send(ev); }
    if (e.local) this.on({ k: 'myshot', w: key }, e);
    for (const [t, [d, h]] of tally) this.hit(e, t, d, key, h);
    return true;
  }
  throwIt(e, t0, d, v, up) {
    const ox = e.x, oy = e.y + EYE, oz = e.z, k = Math.min(0.5, Math.max(0, ray(ox, oy, oz, ...d, 0.6) - 0.1));
    const ev = { k: 'proj', id: e.id, pid: e.id + ':' + this.pid++, t0, x: ox + d[0] * k, y: oy + d[1] * k, z: oz + d[2] * k, vx: d[0] * v + e.vx * 0.3, vy: d[1] * v + up, vz: d[2] * v + e.vz * 0.3 };
    this.projs.push({ ...ev, t: 0, mine: true }); if (this.host) this.emit(ev); else { this.on(ev, e); this.send(ev); }
  }
  nade(e) { if (this.M.free || !e.alive || e.nades <= 0 || e.cool > 0 || this.over) return; e.nades--; e.cool = 0.5; e.shield = 0; this.throwIt(e, 'nade', this.aimDir(e), 17, 3); }
  whack(e) { // melee
    if (this.M.free || !e.alive || e.cool > 0 || this.over) return; e.cool = 0.55; e.reload = 0; e.shield = 0; if (e.local) this.on({ k: 'whack' }, e);
    const [dx, , dz] = this.aimDir(e); for (const t of this.ents.values()) { if (!t.alive || !this.enemies(e, t)) continue; const x = t.x - e.x, z = t.z - e.z, d = Math.hypot(x, z); if (d < 2.2 && Math.abs(t.y - e.y) < 1.4 && (d < 0.6 || (x * dx + z * dz) / d > 0.5) && sees(e.x, e.y + 1, e.z, t.x, t.y + 1, t.z)) { this.hit(e, t, 55, 'whack', false); break; } }
  }
  /* ----- each frame ----- */
  // rope lines: Space at a post to ride, Space again to let go
  lineAt(e) { if (e.zip) return null; let best = null, bd = 1.9; for (const l of lines) for (const [k, p] of [[0, l.a], [1, l.b]]) { const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < bd && Math.abs(p.y - 2.3 - e.y) < 0.6) { const q = k ? l.a : l.b, f = ((q.x - p.x) * -Math.sin(e.yaw) + (q.z - p.z) * -Math.cos(e.yaw)) / (l.q || 1), s = d - f; if (!best || s < best.s) best = { l, k, s }; } } return best; }
  ride(e, dt, jump) {
    const z = e.zip, { l, k } = z, a = k ? l.b : l.a, b = k ? l.a : l.b, land = k ? l.la : l.lb, len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), v = Math.min(17, 5 + z.t * 22); z.t += dt; z.d += v * dt; const f = Math.min(1, z.d / len);
    e.x = a.x + (b.x - a.x) * f; e.y = a.y + (b.y - a.y) * f - 1.95; e.z = a.z + (b.z - a.z) * f; e.vx = (b.x - a.x) / len * v; e.vy = 0; e.vz = (b.z - a.z) / len * v; e.ground = false;
    if (f >= 1) { Object.assign(e, { x: land.x, y: land.y + 0.02, z: land.z, zip: null }); e.vx *= 0.2; e.vz *= 0.2; } else if (jump && !z.held && z.t > 0.35 && free(e.x, e.y, e.z)) { e.zip = null; e.vy = 5; e.vx *= 0.6; e.vz *= 0.6; } if (!jump) z.held = false;
  }
  shove(e) { // a train on the line throws you off it
    if (e.y < 3.2 || e.y > 6.1 || e.zip || Math.abs(e.z - railZ(e.x)) > 2.6) return; const t = trainAt(this.rail); for (const c of t.cars) if (Math.abs(e.x - c.x) < TRAIN.len / 2 + 0.4 && Math.abs(e.z - railZ(e.x) - 0.9 * -t.dir) < 1.2) { const s = Math.sign(e.z - railZ(e.x) - 0.9 * -t.dir) || -t.dir; e.vx = t.dir * 10; e.vz = s * 9; e.vy = 6; e.ground = false; if (e.local && !(this.bumped > this.clock)) { this.bumped = this.clock + 1; this.on({ k: 'bump' }, e); } return; }
  }
  drive(e, dt, fwd, side, jump, pace = 1) { // turn wishes into speed; shared by you and the bots
    if (e.zip) return this.ride(e, dt, jump); if (e.local && jump && !e.up && e.ground) { const l = this.lineAt(e); if (l) { e.zip = { l: l.l, k: l.k, d: 0, t: 0, held: true }; this.on({ k: 'zip' }, e); return; } } e.up = jump;
    const sp = 6.6 * pace * CLASSES[e.cls].speed * (inWater(e) ? 0.5 : 1) * (e.zoom ? 0.6 : 1), l = Math.hypot(fwd, side) || 1, s = Math.sin(e.yaw), c = Math.cos(e.yaw);
    fwd /= Math.max(1, l); side /= Math.max(1, l); const tx = (-s * fwd + c * side) * sp, tz = (-c * fwd - s * side) * sp, k = 1 - Math.exp(-dt * (e.ground ? 14 : 3.5));
    e.vx += (tx - e.vx) * k; e.vz += (tz - e.vz) * k; if (jump && e.ground) { e.vy = 7.4; e.ground = false; if (e.local) this.on({ k: 'jump' }, e); }
    if (e.local) { const h = onLadder(e, tx, tz); if (h && !jump && (h.push > 1 || h.push < -1 && !e.ground)) { e.vy = h.push > 1 ? 6.4 : -5; e.up = true; if (h.push > 1) { e.vx = -h.l.nx * 3; e.vz = -h.l.nz * 3; e.ground = false; } } }
    moveEgg(e, dt); this.shove(e);
  }
  tick(dt, input) {
    this.clock += dt; this.rail += dt; if (this.over > 0) this.over -= dt; else if (!this.M.free) this.time = Math.max(0, this.time - dt);
    for (let i = 0; i < this.pick.length; i++) if (this.pick[i] > 0) this.pick[i] -= dt;
    for (const e of this.ents.values()) {
      e.cool -= dt; e.shield -= dt; e.boost -= dt; if (!e.alive) { e.wait -= dt; continue; }
      e.heat = Math.max(0, e.heat - dt * 1.6);
      const mine = e.local || (this.host && e.bot);
      if (mine && e.reload > 0) { e.reload -= dt; if (e.reload <= 0) { const w = WEAPONS[this.gun(e)], a = e.ammo[e.slot], n = Math.min(w.mag - a[0], a[1]); a[0] += n; a[1] -= n; } }
      if (e.local) { if (!this.over) input(e, dt); else { e.zoom = 0; this.drive(e, dt, 0, 0, false); } }
      else if (e.bot && this.host) { if (!this.over) think(this, e, dt); else this.drive(e, dt, 0, 0, false); }
      else if (e.net) { const k = 1 - Math.exp(-dt * 14), n = e.net, ox = e.x, oz = e.z; if (Math.hypot(n.x - e.x, n.z - e.z) > 6) { e.x = n.x; e.y = n.y; e.z = n.z; } e.x += (n.x - e.x) * k; e.y += (n.y - e.y) * k; e.z += (n.z - e.z) * k; e.yaw += Math.atan2(Math.sin(n.yaw - e.yaw), Math.cos(n.yaw - e.yaw)) * k; e.pitch += (n.pitch - e.pitch) * k; if (dt > 0) { e.vx = (e.x - ox) / dt; e.vz = (e.z - oz) / dt; } }
      if (this.host && this.clock - e.hurtAt > 5 && e.hp < 100) e.hp = Math.min(100, e.hp + 12 * dt);
    }
    this.fly(dt);
    if (this.host) this.rule(dt);
    this.snapT -= dt; if (this.snapT <= 0) { this.snapT = 1 / 18;
      if (this.host) this.send({ k: 'snap', c: Math.round(this.rail * 100) / 100, t: Math.round(this.time * 10) / 10, s: this.score.map(v => Math.round(v * 10) / 10), o: this.obj, e: [...this.ents.values()].map(e => this.pack(e)) });
      else if (this.me?.alive) { const s = this.pack(this.me); this.send({ k: 'st', s: [s[1], s[2], s[3], s[4], s[5], s[8], s[13]] }); } }
  }
  fly(dt) {
    for (const p of this.projs) {
      p.t += dt; const n = 3, s = dt / n; let boom = p.t > (p.t0 === 'nade' ? 2.1 : 6);
      for (let i = 0; i < n && !boom; i++) {
        p.vy -= (p.t0 === 'nade' ? 18 : 9) * s; const v = Math.hypot(p.vx, p.vy, p.vz) || 1e-6, d = ray(p.x, p.y, p.z, p.vx / v, p.vy / v, p.vz / v, v * s + 0.12);
        if (d < v * s + 0.119) {
          if (p.t0 === 'launcher') { const k = Math.max(0, d - 0.1) / v; p.x += p.vx * k; p.y += p.vy * k; p.z += p.vz * k; boom = true; break; }
          const a = 'v' + rayHit.n; p[a] = -p[a] * 0.42; for (const q of ['vx', 'vy', 'vz']) if (q !== a) p[q] *= 0.75; continue;
        }
        p.x += p.vx * s; p.y = Math.max(0.05, p.y + p.vy * s); p.z += p.vz * s;
        if (p.t0 === 'launcher') for (const t of this.ents.values()) if (t.alive && t.id !== p.id && Math.abs(t.x - p.x) < 0.55 && Math.abs(t.z - p.z) < 0.55 && p.y > t.y && p.y < t.y + 1.6) boom = true;
      }
      if (boom) { p.dead = true; this.on({ k: 'boom', x: p.x, y: p.y, z: p.z, t0: p.t0 }); if (p.mine) this.splash(p); }
    }
    this.projs = this.projs.filter(p => !p.dead);
  }
  /* ----- rules, host only ----- */
  resetObj() { this.obj = this.mode === 'ticket' ? { ...CENTRE, by: 0, lost: 0 } : this.mode === 'attend' ? { i: Math.floor(rnd(classrooms.length)), t: 45, own: -1 } : null; }
  rule(dt) {
    if (this.over > 0) return; if (this.winner !== undefined) { this.winner = undefined; this.resetObj(); this.emit({ k: 'round' }); }
    if (this.M.free) return; this.balance();
    const all = [...this.ents.values()];
    for (const e of all) {
      if (e.bot && !e.alive && e.wait <= 0) this.spawn(e); if (!e.alive) continue;
      PICK.forEach((p, i) => { if (this.pick[i] > 0 || Math.hypot(e.x - p.x, e.z - p.z) > 1 || Math.abs(e.y - p.y) > 1.2) return; if (p.t === 'coffee') { if (e.hp >= 100) return; e.hp = Math.min(100, e.hp + 50); } if (p.t === 'nade' && e.nades >= 3 && (e.local || e.bot)) return; this.emit({ k: 'pick', i, id: e.id }); });
    }
    const o = this.obj;
    if (this.mode === 'ticket') {
      const c = this.ents.get(o.by);
      if (c?.alive) { this.score[c.team] += dt; c.pts += dt / 5; o.x = c.x; o.y = c.y; o.z = c.z; }
      else { o.by = 0; o.lost += dt; if (o.lost > 20) Object.assign(o, CENTRE, { lost: 0 }); for (const e of all) if (e.alive && Math.hypot(e.x - o.x, e.z - o.z) < 1.2 && Math.abs(e.y - o.y) < 1.5) { o.by = e.id; this.emit({ k: 'say', text: `${e.name} has the hall ticket` }); break; } }
    }
    if (this.mode === 'attend') {
      const r = classrooms[o.i], n = [0, 0]; o.t -= dt;
      for (const e of all) if (e.alive && Math.hypot(e.x - r.x, e.z - r.z) < r.r && e.y < 3) { n[e.team]++; e.pts += dt / 6; }
      o.own = n[0] && n[1] ? 2 : n[0] ? 0 : n[1] ? 1 : -1; if (o.own === 0 || o.own === 1) this.score[o.own] += dt;
      if (o.t <= 0) { { const near = classrooms.map((c, i) => i).filter(i => i !== o.i && Math.hypot(classrooms[i].x - r.x, classrooms[i].z - r.z) < 95); o.i = pick(near); } o.t = 45; this.emit({ k: 'say', text: `Class moved to ${classrooms[o.i].n}` }); }
    }
    let win; const g = this.M.goal;
    if (this.M.teams) { if (this.score[0] >= g || this.score[1] >= g || this.time <= 0) win = Math.abs(this.score[0] - this.score[1]) < 0.05 ? -1 : this.score[0] > this.score[1] ? 0 : 1; }
    else { const top = all.sort((a, b) => b.pts - a.pts || a.deaths - b.deaths)[0]; if (top && (top.pts >= g || this.time <= 0)) win = top.id; }
    if (win !== undefined) this.emit({ k: 'end', w: win });
  }
}
// Distance along a ray to an egg (stretched sphere), or Infinity.
export function eggHit(ox, oy, oz, dx, dy, dz, t) {
  const a = 0.5, b = 0.8, x = (ox - t.x) / a, y = (oy - t.y - 0.76) / b, z = (oz - t.z) / a, ex = dx / a, ey = dy / b, ez = dz / a;
  const A = ex * ex + ey * ey + ez * ez, Bq = x * ex + y * ey + z * ez, Cq = x * x + y * y + z * z - 1, q = Bq * Bq - A * Cq; if (q < 0) return Infinity;
  const s = (-Bq - Math.sqrt(q)) / A; return s > 0 ? s : Infinity;
}
export { nodeAt, free };
