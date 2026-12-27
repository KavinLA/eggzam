// Collision, ray casting and the bots' path grid, all built from the boxes in map.js.
import { boxes, SIZE, water, CENTRE, ladders } from './map.js';
export const R = 0.4, H = 1.5, STEP = 0.55, REACH = 2.2; // REACH: how far above its feet an egg can grab a ledge
export const solids = boxes.filter(b => b.solid);
const CELL = 4, NX = Math.ceil((SIZE.x1 - SIZE.x0) / CELL), NZ = Math.ceil((SIZE.z1 - SIZE.z0) / CELL);
const hash = Array.from({ length: NX * NZ }, () => []);
const cl = (v, n) => v < 0 ? 0 : v >= n ? n - 1 : v;
for (const b of solids) {
  const i0 = cl(Math.floor((b.x0 - SIZE.x0) / CELL), NX), i1 = cl(Math.floor((b.x1 - SIZE.x0) / CELL), NX), k0 = cl(Math.floor((b.z0 - SIZE.z0) / CELL), NZ), k1 = cl(Math.floor((b.z1 - SIZE.z0) / CELL), NZ);
  for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) hash[k * NX + i].push(b);
}
// Highest top (or lowest bottom) among boxes overlapping an egg at x,y,z; null when the spot is free.
function overlap(x, y, z, r = R, h = H) {
  let top = null, bot = null;
  const i0 = cl(Math.floor((x - r - SIZE.x0) / CELL), NX), i1 = cl(Math.floor((x + r - SIZE.x0) / CELL), NX), k0 = cl(Math.floor((z - r - SIZE.z0) / CELL), NZ), k1 = cl(Math.floor((z + r - SIZE.z0) / CELL), NZ);
  for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) for (const b of hash[k * NX + i])
    if (b.x0 < x + r && b.x1 > x - r && b.z0 < z + r && b.z1 > z - r && b.y0 < y + h && b.y1 > y + 1e-4) { if (top === null || b.y1 > top) top = b.y1; if (bot === null || b.y0 < bot) bot = b.y0; }
  return top === null ? null : { top, bot };
}
export const free = (x, y, z, r, h) => !overlap(x, y, z, r, h);
export const inWater = e => e.y < 0.3 && water.some(w => e.x > w.x0 && e.x < w.x1 && e.z > w.z0 && e.z < w.z1);

// The ladder an egg is pushing against, if any. ux, uz: which way it wants to go.
export function onLadder(e, ux, uz) { for (const l of ladders) { if (e.y > l.y - 0.02) continue; const dx = e.x - l.x, dz = e.z - l.z, out = dx * l.nx + dz * l.nz; if (out > -0.1 && out < 0.95 && Math.abs(dx * l.nz) + Math.abs(dz * l.nx) < 0.75) return { l, push: -(ux * l.nx + uz * l.nz) }; } return null; }

export function moveEgg(e, dt) {
  const n = Math.max(1, Math.ceil(Math.hypot(e.vx, e.vy, e.vz) * dt / 0.3)), s = dt / n;
  for (let i = 0; i < n; i++) {
    for (const ax of ['x', 'z']) {
      const p = e[ax]; e[ax] += e['v' + ax] * s;
      const o = overlap(e.x, e.y, e.z);
      if (o) {
        if (e.ground && o.top - e.y <= STEP && free(e.x, o.top, e.z)) e.y = o.top; else { if (e.up && o.top - e.y <= REACH && o.top > e.y && e.vy > -9 && free(e.x, o.top, e.z)) { e.vy = Math.max(e.vy, Math.sqrt(40 * (o.top - e.y)) + 0.8); e.ground = false; } e[ax] = p; } // Space held against a ledge: up you go
      }
    }
    e.vy -= 20 * s; const wasGround = e.ground; e.ground = false; e.y += e.vy * s;
    const o = overlap(e.x, e.y, e.z);
    if (o) { if (e.vy <= 0) { e.y = o.top; e.ground = true; } else e.y = o.bot - H - 1e-3; e.vy = 0; }
    if (e.y <= 0) { e.y = 0; e.vy = 0; e.ground = true; }
    // walking down stairs: stay on the step below instead of hopping
    if (wasGround && !e.ground && e.vy <= 0) { const d = overlap(e.x, e.y - STEP, e.z); if (d && d.top <= e.y && free(e.x, d.top, e.z)) { e.y = d.top; e.vy = 0; e.ground = true; } }
  }
}
// Distance along a ray to the first solid box or the ground, up to max. Also gives the surface normal axis.
export const rayHit = { n: 'y', s: 1 };
export function ray(ox, oy, oz, dx, dy, dz, max) {
  let best = max;
  if (dy < 0) { const t = -oy / dy; if (t < best) { best = t; rayHit.n = 'y'; rayHit.s = 1; } }
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
  for (let q = 0; q < solids.length; q++) {
    const b = solids[q];
    let a = (b.x0 - ox) * ix, c = (b.x1 - ox) * ix; const tx = a < c ? a : c, Tx = a < c ? c : a;
    a = (b.z0 - oz) * iz; c = (b.z1 - oz) * iz; const tz = a < c ? a : c, Tz = a < c ? c : a;
    if (tx > Tz || tz > Tx) continue;
    a = (b.y0 - oy) * iy; c = (b.y1 - oy) * iy; const ty = a < c ? a : c, Ty = a < c ? c : a;
    const t = tx > tz ? (tx > ty ? tx : ty) : (tz > ty ? tz : ty), T = Math.min(Tx, Ty, Tz);
    if (t < T && t >= 0 && t < best) { best = t; if (t === tx) { rayHit.n = 'x'; rayHit.s = dx > 0 ? -1 : 1; } else if (t === tz) { rayHit.n = 'z'; rayHit.s = dz > 0 ? -1 : 1; } else { rayHit.n = 'y'; rayHit.s = dy > 0 ? -1 : 1; } }
  }
  return best;
}
export function sees(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1e-6;
  return ray(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - 1e-3;
}

/* ---------- path grid ---------- */
const GX = SIZE.x1 - SIZE.x0, GZ = SIZE.z1 - SIZE.z0;
const col = Array.from({ length: GX * GZ }, () => []);
export let nodes = [];
for (let k = 0; k < GZ; k++) for (let i = 0; i < GX; i++) {
  const x = SIZE.x0 + i + 0.5, z = SIZE.z0 + k + 0.5, hs = new Set([0]);
  const near = hash[Math.floor(k / CELL) * NX + Math.floor(i / CELL)].filter(b => b.x0 < x + R && b.x1 > x - R && b.z0 < z + R && b.z1 > z - R);
  for (const b of near) if (b.y1 < 9.5) hs.add(b.y1);
  for (const y of hs) if (free(x, y, z)) { const nd = { x, y, z, i, k, e: [], g: 0, f: 0, from: null, run: 0, done: 0, ok: false, wet: inWater({ x, y, z }) }; col[k * GX + i].push(nd); nodes.push(nd); }
}
const at = (i, k) => i < 0 || k < 0 || i >= GX || k >= GZ ? [] : col[k * GX + i];
const link = (n, m) => { const up = m.y - n.y; if (up > 1.05 || up < -4.6) return 0;
  if (up > STEP) return free(n.x, m.y, n.z) ? 2.5 : 0;            // hop onto a crate
  if (up < -STEP) return free(m.x, n.y, m.z) ? 1.5 : 0;           // drop off a ledge
  return free(up < 0 ? m.x : n.x, Math.max(n.y, m.y), up < 0 ? m.z : n.z) ? 1 : 0; };
for (const n of nodes) {
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const m of at(n.i + a, n.k + b)) { const c = link(n, m); if (c) n.e.push([m, c * (m.wet ? 2 : 1), c > 2]); }
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const m of at(n.i + a, n.k + b)) if (m.y === n.y && at(n.i + a, n.k).some(q => q.y === n.y) && at(n.i, n.k + b).some(q => q.y === n.y)) n.e.push([m, 1.42 * (m.wet ? 2 : 1), false]);
}
{ // keep only places that can be reached from the centre AND can get back to it
  const seed = nodeAt(CENTRE.x, 0, CENTRE.z), flood = (adj) => { const s = new Set([seed]), q = [seed]; while (q.length) for (const m of adj(q.pop())) if (!s.has(m)) { s.add(m); q.push(m); } return s; };
  const rev = new Map(nodes.map(n => [n, []])); for (const n of nodes) for (const [m] of n.e) rev.get(m).push(n);
  const a = flood(n => n.e.map(e => e[0])), b = flood(n => rev.get(n));
  for (const n of nodes) n.ok = a.has(n) && b.has(n);
  nodes = nodes.filter(n => n.ok); for (const n of nodes) n.e = n.e.filter(e => e[0].ok);
}
export function nodeAt(x, y, z) {
  const i = Math.floor(x - SIZE.x0), k = Math.floor(z - SIZE.z0); let best = null, bd = 1e9;
  for (let r = 0; r < 4 && !best; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (const n of at(i + a, k + b)) { if (!n.ok && nodes.length && nodes[0].ok) continue; const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 2; if (d < bd) { bd = d; best = n; } }
  return best;
}
let run = 0;
export function path(a, b) {
  if (!a || !b) return null; run++;
  const heap = [a], h = n => Math.hypot(n.x - b.x, n.z - b.z) + Math.abs(n.y - b.y);
  a.g = 0; a.f = h(a); a.run = run; a.from = null; a.done = 0;
  const up = i => { while (i) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  while (heap.length) {
    const n = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[i].f <= heap[c].f) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } }
    if (n === b) { const p = []; for (let q = b; q; q = q.from) p.push(q); return p.reverse(); }
    if (n.done === run) continue; n.done = run;
    for (const [m, c] of n.e) { const g = n.g + c; if (m.run !== run || g < m.g) { m.run = run; m.g = g; m.f = g + h(m); m.from = n; heap.push(m); up(heap.length - 1); } }
  }
  return null;
}
export const groundNodes = nodes.filter(n => n.y === 0 && !n.wet);
