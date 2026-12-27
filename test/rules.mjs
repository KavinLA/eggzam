// node test/rules.mjs : checks the campus against OpenStreetMap, climbing, trains, and plays every mode through with bots only.
import { Game } from '../js/game.js'; import { MODES } from '../js/data.js';
import { nodeAt, nodes, path, free } from '../js/world.js'; import { classrooms, pickups, REAL, placed, zones, water, roadGap, railZ, ladders, lines, trainAt, TRAIN, SIZE } from '../js/map.js';
let bad = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) bad++; };
const reach = p => { const n = nodeAt(p.x, p.y, p.z); return n && Math.hypot(n.x - p.x, n.z - p.z) <= 1.01 && Math.abs(n.y - p.y) < 0.6; };
for (const c of classrooms) ok(reach(c), c.n + ' can be reached'); ok(pickups.every(p => reach(p) || console.log(p)), 'every pickup can be reached');
{ let f = 0; for (let i = 0; i < 300; i++) if (!path(nodes[(i * 7919) % nodes.length], nodes[(i * 104729 + 13) % nodes.length])) f++; ok(!f, 'a path exists between any two spots'); }
{ // the layout
  const at = n => placed.find(p => p.n === n) || zones.find(z => z.s === n), off = Object.entries(REAL).map(([n, [x, z]]) => { const p = at(n); return [n, p ? Math.hypot((p.x0 + p.x1) / 2 - (x - 65) / 6, (p.z0 + p.z1) / 2 - (z + 50) / 6) : 99]; }).sort((a, b) => b[1] - a[1]);
  ok(off[0][1] < 2.5, `${off.length} places are where OpenStreetMap has them (furthest off: ${off[0][0]}, ${off[0][1].toFixed(1)} m)`);
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0, two = []; placed.forEach((a, i) => placed.forEach((b, j) => { if (j < i && hit(a, b)) two.push(a.n + ' on ' + b.n); })); ok(!two.length, 'nothing stands on anything else, buses and fountains included ' + two.slice(0, 5));
  ok(!placed.some(p => p.n !== 'BUS' && water.some(w => hit(p, w))), 'nothing stands in the lake');
  const road = placed.filter(p => !/BUS|GATE|LADDER/.test(p.n)).filter(p => { for (let x = p.x0; x <= p.x1; x += 0.5) for (let z = p.z0; z <= p.z1; z += 0.5) if (roadGap(x, z) < -0.35) return true; }); ok(!road.length, 'no road runs through a building ' + road.map(p => p.n));
  ok('ABCDEFGHJKLMNPQRST'.split('').every(c => at('MH ' + c)), "men's hostels A to T are all there");
  const south = nodeAt(83.5, 0, railZ(83.5) + 6), north = nodeAt(83.5, 0, railZ(83.5) - 6), way = path(south, north); ok(way && way.length < 20 && way.every(n => n.y === 0), 'the PRP / SJT subway leads from the S and T block side to Pearl Research Park');
  // every block: at least two doorways, each reached from outside and each opening into the same ground floor
  const poor = []; for (const p of zones.filter(z => placed.some(q => q.n === z.s && q.x0 === z.x0 && q.z1 - q.z0 > 3) && !/COURT|TENNIS|VOLLEY|BASKET|GROUND|GATE|FOODYS/.test(z.s))) { const inside = nodes.filter(n => n.y === 0 && n.x > p.x0 + 1 && n.x < p.x1 - 1 && n.z > p.z0 + 1 && n.z < p.z1 - 1), d = { n: 0, s: 0, w: 0, e: 0 };
    for (const n of nodes) { if (n.y !== 0) continue; const ix = n.x > p.x0 + 1 && n.x < p.x1 - 1, iz = n.z > p.z0 + 1 && n.z < p.z1 - 1; if (ix && n.z === p.z0 + 0.5) d.n++; if (ix && n.z === p.z1 - 0.5) d.s++; if (iz && n.x === p.x0 + 0.5) d.w++; if (iz && n.x === p.x1 - 0.5) d.e++; } if (!inside.length || Object.values(d).filter(Boolean).length < 2) poor.push(p.s); }
  ok(!poor.length, 'every block has a way in and another way out ' + poor);
}
{ // parkour
  const g = new Game({ host: true, mode: 'roam', bots: 9, on() {}, send() {} }), e = g.add({ name: 'a' }); g.setMe(e.id); g.spawn(e); ok(g.ents.size === 1, 'Free Roam has no bots');
  const go = (sec, f) => { for (let i = 0; i < sec * 60; i++) { g.tick(1 / 60, (e, dt) => f(e, dt)); } }, put = (x, y, z) => Object.assign(e, { x, y, z, vx: 0, vy: 0, vz: 0, zip: null, up: false, ground: true }), away = () => { g.rail = 19; };
  const stuck = ladders.filter(l => { away(); put(l.x + l.nx * 1.2, 0, l.z + l.nz * 1.2); e.yaw = Math.atan2(l.nx, l.nz); let up = false; for (let i = 0; i < 60 * (l.y / 6 + 1.5) && !up; i++) { g.tick(1 / 60, (e, dt) => g.drive(e, dt, 1, 0, false)); up = e.ground && Math.abs(e.y - l.y) < 0.05; } return !up; }); ok(ladders.length > 50 && !stuck.length, `all ${ladders.length} ladders lead to a roof ` + stuck.map(l => [l.x, l.z, l.y]).join(' / '));
  let bad = 0; for (const l of lines) for (const [from, to] of [[l.la, l.lb], [l.lb, l.la]]) { const a = from === l.la ? l.a : l.b, b = from === l.la ? l.b : l.a; away(); put(a.x, a.y - 2.3, a.z); e.yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z)); g.tick(1 / 60, (e, dt) => g.drive(e, dt, 0, 0, true)); if (!e.zip || e.zip.l !== l) { bad++; continue; } for (let i = 0; i < 60 * 9 && e.zip; i++) g.tick(1 / 60, (e, dt) => g.drive(e, dt, 0, 0, false)); if (e.zip || Math.hypot(e.x - to.x, e.z - to.z) > 0.8 || Math.abs(e.y - to.y) > 0.1 || !free(e.x, e.y + 0.01, e.z)) bad++; } ok(!bad, `all ${lines.length} rope lines carry you to the other roof, both ways (${bad} bad)`);
  const near = new Map(); ladders.forEach(l => near.set(l, 0)); ok(ladders.filter(l => !lines.some(q => [q.la, q.lb].some(p => Math.abs(p.y - l.y) < 0.01 && Math.hypot(p.x - l.x, p.z - l.z) < 30))).length <= 4, 'nearly every roof has a rope line to another');
  { const s = placed.find(p => p.n === 'AMUL'); put(s.x1 + 1, 0, s.z0 + 1); e.yaw = Math.PI / 2; let top = 0; go(1.5, (e, dt) => { g.drive(e, dt, 1, 0, true); if (e.ground) top = Math.max(top, e.y); }); ok(top > 2.9, 'holding Space climbs a food stall'); }
  { const x = 0.5; g.rail = 0; put(x, 3.5, railZ(x) - 0.9); let hit = 0, z = 0; for (let i = 0; i < 60 * 18 && !hit; i++) { g.tick(1 / 60, (e, dt) => g.drive(e, dt, 0, 0, false)); if (Math.hypot(e.vx, e.vz) > 5) hit = g.rail; } go(1.5, (e, dt) => g.drive(e, dt, 0, 0, false)); ok(hit > 3 && Math.abs(e.z - railZ(e.x)) > 0.9 && e.hp === 100, `a train throws you off the line, unhurt (after ${hit.toFixed(1)} s)`); }
  const b = g.add({ name: 'b' }); g.spawn(b); b.shield = 0; g.hit(e, b, 99, 'sniper', true); g.fromClient(e.id, { k: 'hit', t: b.id, d: 99 }); g.fromClient(e.id, { k: 'proj', pid: 'x', t0: 'nade' }); g.nade(e); ok(b.hp === 100 && !g.fire(e) && !g.projs.length && Math.hypot(b.x - e.x, b.z - e.z) < 12, 'no fighting in Free Roam, and friends start next to each other'); const t = g.time; go(5, () => {}); ok(g.time === t && !g.over, 'Free Roam has no clock');
}
{ let n = 0; for (let k = 0; k < 30; k++) { let seen = false; for (let t = k * TRAIN.every; t < (k + 1) * TRAIN.every; t += 0.1) if (trainAt(t).cars.some(c => c.x > SIZE.x0 && c.x < SIZE.x1)) seen = true; n += seen; } ok(n === 30 && !trainAt(19.9).cars.length && TRAIN.every === 20, 'a train runs every 20 seconds and leaves before the next'); }
{ // how long a person who just stands there lasts against one bot
  const last = {}; for (const level of ['easy', 'mid', 'hard']) { const T = []; for (let r = 0; r < 12; r++) { const g = new Game({ host: true, mode: 'ffa', bots: 0, level, on() {}, send() {} }), a = g.add({ name: 'a' }), b = g.add({ name: 'b', cls: 'topper' }, { bot: true }); g.balance = () => {}; g.spawn(a); g.spawn(b); a.net = null; Object.assign(a, { x: 48.5, y: 0, z: 9.5, shield: 0 }); Object.assign(b, { x: 48.5, y: 0, z: 22.5, yaw: 0, shield: 9 }); let t = 0; while (a.alive && t < 90) { g.tick(1 / 60, () => {}); t += 1 / 60; } T.push(t); } T.sort((x, y) => x - y); last[level] = T[6]; }
  console.log('     seconds to crack someone standing still 13 m away:', JSON.stringify(last)); ok(last.easy > 15 && last.easy > last.mid && last.mid > last.hard, 'easier levels are easier');
}
for (const mode of Object.keys(MODES).filter(m => !MODES[m].free)) {
  let moving = 0; const n = {}; const g = new Game({ host: true, mode, bots: 9, level: 'mid', on: (ev, e) => { n[ev.k] = (n[ev.k] || 0) + 1; if (ev.k === 'shot' && e.bot && Math.hypot(e.vx, e.vz) > 0.4) moving++; }, send() {} }); let still = 0; const last = new Map();
  for (let i = 0; g.clock < 485 && !n.end; i++) { g.tick(1 / 60, () => {}); if (i % 600 === 0) for (const e of g.ents.values()) { const l = last.get(e.id); if (l && e.alive && Math.hypot(l[0] - e.x, l[1] - e.z) < 0.5) still++; last.set(e.id, [e.x, e.z]); } }
  ok(n.end === 1 && n.kill > 15, `${mode}: round ends (${Math.round(g.clock)} s, ${n.kill} cracks)`); ok(!moving && n.shot > 50, `${mode}: bots stand still when they fire (${n.shot} shots)`); ok(still < 130, `${mode}: bots do not get stuck (${still})`);
  for (let i = 0; i < 60 * 11; i++) g.tick(1 / 60, () => {}); ok(n.round === 1 && g.over <= 0, `${mode}: next round starts`);
}
{ // a dishonest guest
  const g = new Game({ host: true, mode: 'teams', bots: 0, level: 'mid', on() {}, send() {} }), a = g.add({ name: '<b>x</b>', cls: 'constructor', shell: 1e9 }), b = g.add({ name: 'b' }), c = g.add({ name: 'c' }); [a, b, c].forEach(e => { g.spawn(e); e.shield = 0; });
  ok(a.name === 'bxb' && a.cls === 'topper' && a.shell < 8, 'names and looks are cleaned');
  g.fromClient(a.id, { k: 'hit', t: c.id, d: 99, w: 'pistol' }); ok(c.hp === 100, 'no damage to your own team');
  g.fromClient(a.id, { k: 'hit', t: b.id, d: NaN }); g.fromClient(a.id, { k: 'st', s: [1e9, NaN, 'x', 0, 9] }); g.fromClient(a.id, { k: 'shot', w: 'rifle', e: [null, 3] }); ok(b.hp === 100 && a.net.x === SIZE.x1 - 1, 'nonsense numbers are clamped');
}
console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
