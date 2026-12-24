// node test/rules.mjs : checks the campus and plays every mode through with bots only.
import { Game } from '../js/game.js'; import { MODES } from '../js/data.js';
import { nodeAt, nodes, path } from '../js/world.js'; import { classrooms, pickups } from '../js/map.js';
let bad = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) bad++; };
const reach = p => { const n = nodeAt(p.x, p.y, p.z); return n && Math.hypot(n.x - p.x, n.z - p.z) <= 1.01 && Math.abs(n.y - p.y) < 0.6; };
for (const c of classrooms) ok(reach(c), c.n + ' can be reached'); ok(pickups.every(p => reach(p) || console.log(p)), 'every pickup can be reached');
{ let f = 0; for (let i = 0; i < 300; i++) if (!path(nodes[(i * 7919) % nodes.length], nodes[(i * 104729 + 13) % nodes.length])) f++; ok(!f, 'a path exists between any two spots'); }
for (const mode of Object.keys(MODES)) {
  const n = {}; const g = new Game({ host: true, mode, bots: 9, level: 'mid', on: e => { n[e.k] = (n[e.k] || 0) + 1; }, send() {} }); let still = 0; const last = new Map();
  for (let i = 0; g.clock < 485 && !n.end; i++) { g.tick(1 / 60, () => {}); if (i % 600 === 0) for (const e of g.ents.values()) { const l = last.get(e.id); if (l && e.alive && Math.hypot(l[0] - e.x, l[1] - e.z) < 0.5) still++; last.set(e.id, [e.x, e.z]); } }
  ok(n.end === 1 && n.kill > 15, `${mode}: round ends (${Math.round(g.clock)} s, ${n.kill} cracks)`); ok(still < 12, `${mode}: bots keep moving (${still})`);
  for (let i = 0; i < 60 * 11; i++) g.tick(1 / 60, () => {}); ok(n.round === 1 && g.over <= 0, `${mode}: next round starts`);
}
{ // a dishonest guest
  const g = new Game({ host: true, mode: 'teams', bots: 0, level: 'mid', on() {}, send() {} }), a = g.add({ name: '<b>x</b>', cls: 'constructor', shell: 1e9 }), b = g.add({ name: 'b' }), c = g.add({ name: 'c' }); [a, b, c].forEach(e => { g.spawn(e); e.shield = 0; });
  ok(a.name === 'bxb' && a.cls === 'topper' && a.shell < 8, 'names and looks are cleaned');
  g.fromClient(a.id, { k: 'hit', t: c.id, d: 99, w: 'pistol' }); ok(c.hp === 100, 'no damage to your own team');
  g.fromClient(a.id, { k: 'hit', t: b.id, d: NaN }); g.fromClient(a.id, { k: 'st', s: [1e9, NaN, 'x', 0, 9] }); g.fromClient(a.id, { k: 'shot', w: 'rifle', e: [null, 3] }); ok(b.hp === 100 && a.net.x === 75, 'nonsense numbers are clamped');
}
console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
