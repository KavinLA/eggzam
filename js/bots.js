// Bot brains. They walk the path grid, look with the same line-of-sight test the players are held to, and fire the same guns.
import { WEAPONS } from './data.js';
import { path, nodeAt, nodes, sees } from './world.js';
import { pickups as PICK, classrooms } from './map.js';
import { EYE } from './game.js';
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const any = a => a[Math.floor(Math.random() * a.length)];
const RANGE = { shotgun: 6, smg: 10, rifle: 18, marksman: 26, sniper: 34, launcher: 14, pistol: 12 };
let lastPath = -1; // at most one path search per tick across all bots

function goal(g, e) {
  const o = g.obj, near = (x, y, z, r) => { const c = nodes.filter(n => Math.abs(n.x - x) < r && Math.abs(n.z - z) < r && Math.abs(n.y - y) < 1); return c.length ? any(c) : nodeAt(x, y, z); };
  if (e.hp < 45 && Math.random() < 0.7) { let b = null, bd = 30; PICK.forEach((p, i) => { const d = Math.hypot(p.x - e.x, p.z - e.z); if (p.t === 'coffee' && g.pick[i] <= 0 && d < bd) { bd = d; b = p; } }); if (b) return nodeAt(b.x, b.y, b.z); }
  if (g.mode === 'ticket' && Math.random() < 0.8) { const c = g.ents.get(o.by); if (!c) return nodeAt(o.x, o.y, o.z); if (c !== e) return near(o.x, o.y, o.z, c.team === e.team ? 6 : 2); }
  if (g.mode === 'attend' && Math.random() < 0.85) { const r = classrooms[o.i]; return near(r.x, r.y, r.z, 4); }
  if (e.ammo[0][1] === 0) { const a = PICK.map((p, i) => [p, i]).filter(([p, i]) => p.t === 'ammo' && g.pick[i] <= 0); if (a.length) { const [p] = any(a); return nodeAt(p.x, p.y, p.z); } }
  const foes = [...g.ents.values()].filter(t => t.alive && g.enemies(e, t));
  if (foes.length && Math.random() < 0.75) { foes.sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z)); const f = foes[Math.min(foes.length - 1, Math.floor(Math.random() * 3))]; return near(f.x, f.y, f.z, 8); }
  return any(nodes);
}
export function think(g, e, dt) {
  const L = g.level, a = e.ai ||= { look: Math.random() * 0.2, foe: null, seen: 0, path: null, i: 0, repath: 0, strafe: 1, swap: 0, ex: 0, ey: 0, stuck: 0, lx: e.x, lz: e.z, hold: 0 };
  // eyes
  a.look -= dt;
  if (a.look <= 0) {
    a.look = 0.18 + Math.random() * 0.1; let best = null, bd = 48; const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw);
    for (const t of g.ents.values()) {
      if (!t.alive || !g.enemies(e, t) || t.shield > 0) continue; const x = t.x - e.x, z = t.z - e.z, d = Math.hypot(x, z) * (t === a.foe ? 0.7 : 1); if (d > bd) continue;
      if (d > 5 && t !== a.foe && a.hitBy !== t.id && (x * fx + z * fz) / (Math.hypot(x, z) || 1) < 0.35) continue;
      if (sees(e.x, e.y + EYE, e.z, t.x, t.y + 1, t.z)) { best = t; bd = d; }
    }
    if (best !== a.foe) { a.foe = best; a.seen = 0; } a.hitBy = 0; a.ex = (Math.random() - 0.5) * 2 * L.err; a.ey = (Math.random() - 0.5) * 2 * L.err;
  }
  const f = a.foe?.alive ? a.foe : null; let fwd = 0, side = 0, jump = false, yaw = e.yaw, pitch = 0;
  // legs
  a.repath -= dt; if ((!a.path || a.i >= a.path.length || a.repath <= 0) && lastPath !== g.clock) { lastPath = g.clock; a.path = path(nodeAt(e.x, e.y, e.z), goal(g, e)); a.i = 1; a.repath = 5 + Math.random() * 4; }
  let mx = 0, mz = 0; const nx = a.path?.[a.i];
  if (nx) { mx = nx.x - e.x; mz = nx.z - e.z; const d = Math.hypot(mx, mz); if (d < 0.35 && Math.abs(nx.y - e.y) < 0.8) a.i++; if (nx.y - e.y > 0.6 && d < 1.6) jump = true; mx /= d || 1; mz /= d || 1; yaw = Math.atan2(-mx, -mz); }
  a.stuck += dt; if (a.stuck > 1) { if (Math.hypot(e.x - a.lx, e.z - a.lz) < 0.4 && !f && !a.hold) { a.path = null; jump = true; } a.stuck = 0; a.lx = e.x; a.lz = e.z; }
  if (f) {
    a.seen += dt; const x = f.x - e.x, z = f.z - e.z, d = Math.hypot(x, z), key = g.gun(e), w = WEAPONS[key], want = RANGE[key], lead = w.proj ? d / 26 : 0;
    yaw = Math.atan2(-(x + f.vx * lead), -(z + f.vz * lead)) + a.ex; pitch = Math.atan2(f.y + (w.proj ? 0.3 + d * d * 0.0067 : 0.85) - e.y - EYE, d) + a.ey;
    a.swap -= dt; if (a.swap <= 0) { a.swap = 0.6 + Math.random(); a.strafe = Math.random() < 0.5 ? -1 : 1; }
    // Off the path only on open flat ground; indoors and on stairs, keep to the path.
    const obj = (g.mode === 'attend' || g.obj?.by === e.id) && Math.random() < 0.98;
    if (e.y < 0.1 && !obj && d < want * 1.6) { const s = a.strafe; mx = -z / d * s + x / d * (d > want ? 0.8 : d < want * 0.5 ? -0.8 : 0); mz = x / d * s + z / d * (d > want ? 0.8 : d < want * 0.5 ? -0.8 : 0); jump = Math.random() < dt * 0.4; if (a.repath > 1.5) a.repath = 1.5; }
    if (a.seen > L.react && Math.abs(turn(e.yaw, yaw)) < 0.12 && (!w.proj || d > 5)) { if (w.auto ? Math.sin(g.clock * 5 + e.id) > -0.5 : Math.random() < dt * 7) g.fire(e); }
    if (e.nades && a.seen > 1.2 && d > 9 && d < 24 && Math.random() < dt * 0.12) { const p = e.pitch; e.pitch = 0.1 + d * 0.012; g.nade(e); e.pitch = p; }
    if (d < 1.8 && Math.random() < dt * 3) g.whack(e);
    if (e.ammo[e.slot][0] === 0 && e.slot === 0 && d < 12) g.swap(e, 1);
  } else { if (e.slot && e.reload <= 0 && (e.ammo[0][0] || e.ammo[0][1])) g.swap(e, 0); if (e.ammo[e.slot][0] < WEAPONS[g.gun(e)].mag * 0.5) g.startReload(e); }
  a.hold = g.mode === 'attend' && !nx;
  const k = 1 - Math.exp(-dt * L.turn); e.yaw += turn(e.yaw, yaw) * k; e.pitch += (pitch - e.pitch) * k;
  const s = Math.sin(e.yaw), c = Math.cos(e.yaw); fwd = -s * mx - c * mz; side = c * mx - s * mz; g.drive(e, dt, fwd, side, jump);
}
