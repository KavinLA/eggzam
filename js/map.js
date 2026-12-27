// The campus. Units are metres in the game; x runs west to east, z runs north to south.
// Everything solid is an axis-aligned box on whole-metre lines, so bots can path on a 1 m grid.
import { SHAPES } from './shapes.js';
export const SIZE = { x0: -118, x1: 142, z0: -119, z1: 58 };

const C = { cream: 0xf3e6c8, brick: 0xb5523b, white: 0xf4f1ea, sand: 0xdcc08e, glass: 0x4f8fb0, dark: 0x3b4252, road: 0x6d7079, path: 0xd9c7a3,
  grass: 0x7fb356, floor: 0xc9b79a, wood: 0xa8713f, crate: 0xc98f4e, track: 0xc4593f, water: 0x4aa8c9, teal: 0x2f8f83, ochre: 0xe0a23a, rose: 0xd98a86, sky: 0x9fc3d6, bus: 0xf2f2ee };

export const boxes = [];   // {x0,y0,z0,x1,y1,z1,c,solid}
export const signs = [];   // {t,x,y,z,ry,w,bg}
export const trees = [];   // {x,z,s,palm}
export const zones = [];   // named places: {n,s,x0,z0,x1,z1}
export const water = [];   // rectangles that slow you down
export const rounds = [];  // cylinders and domes, drawn only: {x,y,z,r0 (bottom),r1 (top),h,c,m,dome,axis}
export const props = [];   // small models drawn by scene.js: {t,x,z,ry,c}
export const roads = [];   // painted lines: {w, c, p: [[x,z],...]}
export const beams = [];   // long boxes at any angle, drawn only: {x0,z0,x1,z1,y,w,h,c}
export const placed = [];  // everything set down on the ground, so nothing can end up inside anything else: {n,x0,z0,x1,z1}
export const ladders = []; // up the outside of a building: {x,z,nx,nz (away from the wall),y (roof)}
export const lines = [];   // rope lines between roofs: {a:{x,y,z}, b:{x,y,z}} (post tops) with landings {la, lb}
export const zebras = [];  // painted crossings {x,z,w,d}
export const pickups = []; // {x,y,z,t}
export const classrooms = []; // zones used by the 75% Attendance mode {n,x,y,z,r}

function B(x, y, z, w, h, d, c, solid = true) { boxes.push({ x0: x, y0: y, z0: z, x1: x + w, y1: y + h, z1: z + d, c, solid }); }
const deco = (x, y, z, w, h, d, c) => B(x, y, z, w, h, d, c, false);
const hide = (x, y, z, w, h, d) => boxes.push({ x0: x, y0: y, z0: z, x1: x + w, y1: y + h, z1: z + d, c: 0x888888, solid: true, hidden: true }); // solid but not drawn: something rounder stands there
const round = (x, y, z, r0, h, c, r1 = r0, o = {}) => rounds.push({ x, y, z, r0, r1, h, c, ...o });
const flat = (x, z, w, d, c, y = 0.02) => B(x, y - 0.02, z, w, 0.02, d, c, false);
export const inZone = (q, x, z) => q.rects ? q.rects.some(([a, b, w, d]) => x > a && x < a + w && z > b && z < b + d) : x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1;
const zone = (n, s, x, z, w, d) => zones.push({ n, s, x0: x, z0: z, x1: x + w, z1: z + d });

// A wall one metre thick. axis 'x' runs along x. holes: [from, to, low, high] measured along the wall and in height.
function wall(axis, a0, a1, at, y0, y1, holes, c) {
  const put = (a, b, lo, hi) => { if (b > a && hi > lo) axis === 'x' ? B(a, lo, at, b - a, hi - lo, 1, c) : B(at, lo, a, 1, hi - lo, b - a, c); };
  let p = a0;
  for (const [f, t, lo, hi] of [...holes].sort((m, n) => m[0] - n[0])) { put(p, f, y0, y1); put(f, t, y0, lo); put(f, t, hi, y1); p = t; }
  put(p, a1, y0, y1);
}
// What stands inside a building. Each unit fills whole metres so the bots can walk round it.
const BOOKS = [0xb5523b, 0x2f8f83, 0x23408e, 0xe0a23a, 0x6b4fbf, 0x4f8a3c];
const F = (x, y, z, w, h, d, c) => B(x + 0.03, y, z + 0.03, w - 0.06, h, d - 0.06, c); // 3 cm clear of the wall
const UNITS = {
  desk(x, y, z) { F(x, y, z, 2, 1, 1, C.wood); deco(x + 0.3, y + 1, z + 0.3, 0.45, 0.04, 0.3, 0xffffff); deco(x + 1.1, y + 1, z + 0.25, 0.4, 0.1, 0.3, BOOKS[(x + z) & 3]); },
  computer(x, y, z) { F(x, y, z, 2, 1, 1, 0xd9dde3); for (const o of [0.2, 1.15]) { deco(x + o, y + 1.08, z + 0.35, 0.65, 0.42, 0.05, 0x22262f); deco(x + o + 0.04, y + 1.12, z + 0.4, 0.57, 0.34, 0.02, 0x4fb3e8); deco(x + o + 0.27, y + 1, z + 0.32, 0.1, 0.1, 0.1, 0x22262f); deco(x + o, y + 1, z + 0.62, 0.6, 0.03, 0.2, 0x3a3f49); } },
  books(x, y, z) { F(x, y, z, 2, 2.5, 1, 0x8a5a34); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) for (const s of [0, 1]) deco(x + 0.1 + i * 0.2, y + 0.15 + r * 0.6, s ? z + 1 : z - 0.05, 0.15, 0.36 + ((i * 7 + r) % 3) * 0.05, 0.05, BOOKS[(i * 5 + r * 3 + s) % 6]); },
  seats(x, y, z) { for (let i = 0; i < 2; i++) { deco(x + 0.1 + i, y + 0.45, z + 0.2, 0.8, 0.14, 0.6, 0x9c2f3a); deco(x + 0.1 + i, y + 0.5, z + 0.75, 0.8, 0.55, 0.13, 0x9c2f3a); deco(x + 0.15 + i, y, z + 0.4, 0.7, 0.45, 0.2, C.dark); } hide(x, y, z, 2, 1, 1); },
  machine(x, y, z) { B(x, y, z, 2, 0.8, 1, 0x5c7f6a); B(x, y + 0.8, z, 0.7, 0.7, 1, 0x4a6b58); round(x + 1.3, y + 1.05, z + 0.5, 0.16, 1.1, 0xb9bec9, 0.16, { axis: 'x' }); deco(x + 0.15, y + 1.1, z + 1, 0.35, 0.25, 0.03, 0xf7c948); },
  bench(x, y, z) { hide(x, y, z, 2, 1, 1); deco(x, y + 0.92, z, 2, 0.08, 0.45, C.wood); for (const o of [0.08, 1.8]) deco(x + o, y, z + 0.1, 0.12, 0.92, 0.3, C.dark); deco(x, y + 0.45, z + 0.62, 2, 0.08, 0.36, C.wood); for (const o of [0.08, 1.8]) deco(x + o, y, z + 0.7, 0.12, 0.45, 0.2, C.dark); },
  bed(x, y, z) { F(x, y, z, 2, 0.5, 1, 0x8a5a34); deco(x + 0.04, y + 0.5, z + 0.05, 1.92, 0.12, 0.9, BOOKS[(x * 3 + z) & 3]); deco(x + 0.08, y + 0.62, z + 0.18, 0.4, 0.1, 0.64, 0xffffff); },
  lab(x, y, z) { F(x, y, z, 2, 1, 1, 0xf1f4f5); deco(x - 0.02, y + 0.94, z - 0.02, 2.04, 0.07, 1.04, 0x39414f); for (const [o, c] of [[0.35, 0x57c26a], [0.75, 0x3f8fe0], [1.5, 0xe2503a]]) { round(x + o, y + 1.01, z + 0.5, 0.12, 0.22, c, 0.03); round(x + o, y + 1.23, z + 0.5, 0.035, 0.1, 0xdff5ff); } },
};
/* ---------- buildings ----------
   Every building follows its real outline (js/shapes.js), so walls, windows, parapets and rooms are worked out from the shape. */
const key = (i, j) => (i + 500) * 2000 + j + 500;
const pack = cells => { // cells -> few rectangles
  const rows = {}, out = [], open = new Map(); for (const [i, j] of cells) (rows[j] ||= []).push(i);
  for (const j of Object.keys(rows).map(Number).sort((a, b) => a - b)) { const r = rows[j].sort((a, b) => a - b), runs = []; for (const i of r) { const l = runs[runs.length - 1]; if (l && l[1] === i) l[1]++; else runs.push([i, i + 1]); }
    const now = new Map(); for (const [a, b] of runs) { const k = a + '_' + b, o = open.get(k); if (o && o[1] + o[3] === j) { o[3]++; now.set(k, o); } else { const q = [a, j, b - a, 1]; out.push(q); now.set(k, q); } } open.clear(); now.forEach((v, k) => open.set(k, v)); }
  return out;
};
function shapeOf(rects) {
  const cells = [], set = new Set(), runs = [], edge = new Map(); for (const [x, z, w, d] of rects) for (let i = x; i < x + w; i++) for (let j = z; j < z + d; j++) if (!set.has(key(i, j))) { set.add(key(i, j)); cells.push([i, j]); }
  const has = (i, j) => set.has(key(i, j)), inner = (i, j) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (!has(i + a, j + b)) return false; return true; };
  for (const [k, di, dj] of [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]]) { const ax = di ? 'z' : 'x', v = di + dj, lines = {};
    for (const [i, j] of cells) if (!has(i + di, j + dj)) (lines[di ? i : j] ||= []).push(di ? j : i);
    for (const [q, l] of Object.entries(lines)) { l.sort((a, b) => a - b); let r = null; for (const p of l) { if (!r || r.b !== p) runs.push(r = { k, ax, v, a: p, b: p, at: +q + (v > 0 ? 1 : 0), row: +q }); r.b = p + 1; edge.set(k + (di ? key(+q, p) : key(p, +q)), r); } } }
  for (const r of runs) { r.len = r.b - r.a; r.cell = (p, deep = 0) => r.ax === 'x' ? [p, r.row - r.v * deep] : [r.row - r.v * deep, p]; r.from = has(...r.cell(r.a - 1)) ? r.a - 1 : r.a + 1; r.to = has(...r.cell(r.b)) ? r.b + 1 : r.b - 1; // inside face
    r.deco = (u, y, l, h, d, c, off = 0) => { const at = r.v > 0 ? r.at + off : r.at - d - off; if (l > 0) r.ax === 'x' ? deco(u, y, at, l, h, d, c) : deco(at, y, u, d, h, l, c); }; }
  const xs = cells.map(c => c[0]), zs = cells.map(c => c[1]);
  return { cells, has, inner, runs, edge, main: rects[0], x0: Math.min(...xs), x1: Math.max(...xs) + 1, z0: Math.min(...zs), z1: Math.max(...zs) + 1 };
}
const taken = new Map(); for (const [n, l] of Object.entries(SHAPES)) for (const [x, z, w, d] of l) for (let i = x; i < x + w; i++) for (let j = z; j < z + d; j++) taken.set(key(i, j), n);
const doorways = [];
function walls(S, y0, y1, holes, c) {
  const levels = {}; for (const [i, j] of S.cells) { if (S.inner(i, j)) continue; const h = holes.get(key(i, j)); for (const [a, b] of h ? [[y0, h[0]], [h[1], y1]] : [[y0, y1]]) if (b > a) (levels[a + '_' + b] ||= []).push([i, j]); }
  for (const [k, l] of Object.entries(levels)) { const [a, b] = k.split('_').map(Number); for (const [x, z, w, d] of pack(l)) B(x, a, z, w, b - a, d, c); }
}
const windows = r => { const o = []; if (r.len >= 5) for (let p = r.a + 2; p + 2 <= r.b - 1; p += 4) o.push(p); return o; };
// One doorway in each side that has room for it, as near the middle as the stairs and the neighbours allow.
function findDoors(S, n, stair) {
  const out = []; for (const far of [-2, -1]) for (const k of 'snwe') if (!out.some(q => q.r.k === k) && !(far === -1 && out.length > 1)) for (const r of S.runs.filter(r => r.k === k && r.len >= 4).sort((a, b) => b.len - a.len)) { const w = r.len >= 9 ? 3 : 2, spots = []; for (let p = r.a + 1; p + w <= r.b - 1; p++) spots.push(p); spots.sort((p, q) => Math.abs(p + w / 2 - (r.a + r.b) / 2) - Math.abs(q + w / 2 - (r.a + r.b) / 2));
    const f = spots.find(p => { for (let u = p; u < p + w; u++) { for (const deep of [1, 2]) { const c = r.cell(u, deep); if (deep === 1 && !S.inner(...c) || stair(...c)) return false; } for (let o = -1; o >= far; o--) if (taken.has(key(...r.cell(u, o)))) return false; } return true; });
    if (f !== undefined) { out.push({ r, f, t: f + w, d: far === -2 ? 1.5 : 0.8 }); break; } }
  return out;
}
// levels: storeys on the real building; two: the first floor is open too, with stairs; inside: what furnishes each floor.
function build(id, o) {
  const { name = '', c, trim = C.white, face = 's', levels = 2, style = 'band', inside = ['desk', 'desk'], two = false, room = false } = o, short = 's' in o ? o.s : id, S = shapeOf(SHAPES[id]), top = two ? 9 + Math.max(0, levels - 2) * 3 : Math.max(4.5, Math.min(12, levels) * 3);
  let st = null; if (two) for (let j = S.z0; j < S.z1 && !st; j++) for (let i = S.x0; i < S.x1 && !st; i++) { let ok = true; for (let a = 0; a < 10 && ok; a++) for (let b = 0; b < 4 && ok; b++) ok = b === 3 && a < 6 || S.inner(i + a, j + b); if (ok) st = { x: i + 1, z: j }; }
  if (two && !st) throw new Error('no room for stairs in ' + id);
  const stair = (i, j) => !!st && i >= st.x - 1 && i < st.x + 9 && j >= st.z && j < st.z + 2, D = findDoors(S, id, stair), holes = new Map(), used = [new Set(), new Set()], keep = (f, i, j) => used[f].add(key(i, j)); if (D.length < 2) throw new Error('not enough doors in ' + id);
  for (const { r, f, t } of D) for (let u = f; u < t; u++) { holes.set(key(...r.cell(u)), [0, 3]); for (const q of [1, 2]) keep(0, ...r.cell(u, q)); }
  const all = pack(S.cells); walls(S, 0, 4, holes, c); for (const [x, z, w, d] of all) flat(x, z, w, d, C.floor, 0.03);
  // plinth outside, skirting inside, door frames and canopies. The front door says ENTRY, the others say EXIT.
  for (const r of S.runs) { const d = D.find(q => q.r === r), cut = (a, b, pad, f) => { if (!d) f(a, b); else { f(a, d.f - pad); f(d.t + pad, b); } };
    cut(r.a, r.b, 0.2, (a, b) => r.deco(a, 0, b - a, 0.45, 0.07, 0x8b8378)); cut(r.from, r.to, 0.02, (a, b) => { if (b > a) r.deco(a, 0, b - a, 1.1, 0.04, trim === C.white ? 0xc9d3d8 : trim, -1.04); }); }
  const front = D.find(q => q.r.k === face[0]) || D[0];
  for (const q of D) { const { r, f, t, d: cd } = q, l = t - f; for (const u of [f - 0.2, t]) r.deco(u, 0, 0.2, 3.2, 0.12, C.dark); r.deco(f, 3, l, 0.2, 0.12, C.dark); r.deco(f - 0.7, 3.25, l + 1.4, 0.16, cd, trim); r.deco(f - 0.7, 3.41, l + 1.4, 0.1, 0.17, c); r.deco(f - 0.18, 0.002, l + 0.36, 0.06, 1.1, 0xb8ada0);
    const u = (f + t) / 2, e = r.at + r.v * (cd + 0.04), x = r.ax === 'x', a = r.at + r.v * 1.5; doorways.push(x ? { x0: f - 0.8, x1: t + 0.8, z0: Math.min(r.at, a), z1: Math.max(r.at, a) } : { z0: f - 0.8, z1: t + 0.8, x0: Math.min(r.at, a), x1: Math.max(r.at, a) });
    signs.push({ t: q === front ? 'ENTRY' : 'EXIT', x: x ? u : e, y: 3.33, z: x ? e : u, ry: x ? (r.v > 0 ? 0 : Math.PI) : r.v * Math.PI / 2, w: 1.3, h: 0.36, bg: q === front ? '#1f7a4a' : '#a3312a', small: true }); }
  if (two) { const sx = st.x, sz = st.z; // stairs climb east; the slab has a hole above them
    for (let i = 0; i < 8; i++) { B(sx + i, 0, sz, 1, 0.5 * (i + 1), 2, C.sand); deco(sx + i - 0.04, 0.5 * (i + 1) - 0.07, sz + 0.01, 0.12, 0.1, 2, 0x8a5a34); deco(sx + i + 0.43, 0.5 * (i + 1), sz + 1.92, 0.05, 0.85, 0.05, C.dark); for (const q of [0, 0.5]) deco(sx + i + q - 0.02, 0.5 * (i + 1) + 0.6 + q / 2, sz + 1.9, 0.52, 0.26, 0.08, 0x8a5a34); }
    for (const [x, z, w, d] of pack(S.cells.filter(([i, j]) => !(i >= sx && i < sx + 8 && j >= sz && j < sz + 2)))) B(x, 4, z, w, 0.5, d, C.floor);
    hide(sx, 4.5, sz + 2, 7, 1, 1); deco(sx, 5.42, sz + 2.05, 7, 0.08, 0.12, 0x8a5a34); for (let i = 0; i <= 14; i++) deco(sx + i * 0.495, 4.5, sz + 2.08, 0.05, 0.92, 0.05, C.dark);
    for (let i = sx - 1; i < sx + 9; i++) for (let j = sz; j < sz + 3; j++) { keep(0, i, j); keep(1, i, j); }
    const win = new Map(); for (const r of S.runs) for (const p of windows(r)) { for (const u of [p, p + 1]) win.set(key(...r.cell(u)), [5.5, 7.5]); r.deco(p - 0.2, 5.36, 2.4, 0.14, 0.2, trim); r.deco(p - 0.3, 7.5, 2.6, 0.12, 0.5, trim); r.deco(p + 0.96, 5.5, 0.08, 2, 0.08, C.dark, -0.55); }
    walls(S, 4.5, 8.5, win, c); for (const [x, z, w, d] of all) B(x, 8.5, z, w, 0.5, d, trim); posts(S, 0, 8.75, trim); if (top > 9) mass(S, all, 9, top - 9, c, trim, style); else roof(S, 9, trim, id);
  } else { posts(S, 0, 4.25, trim); mass(S, all, 4, top - 4, c, trim, style); }
  if (top > 9 || !two) roof(S, top, trim, id);
  const mx = (S.x0 + S.x1) / 2, mz = (S.z0 + S.z1) / 2, spare = (f, i, j) => S.inner(i, j) && !used[f].has(key(i, j)), nearest = (f, x, z, wide) => { let best = null, bd = 1e9; for (const [i, j] of S.cells) { let ok = true; for (let a = -wide; a <= wide && ok; a++) for (let b = -wide; b <= wide && ok; b++) ok = spare(f, i + a, j + b); const d = Math.hypot(i + 0.5 - x, j + 0.5 - z); if (ok && d < bd) { bd = d; best = [i, j]; } } return best; };
  if (room) { const q = nearest(0, mx, mz, 1) || nearest(0, mx, mz, 0); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) keep(0, q[0] + a, q[1] + b); classrooms.push({ n: short, x: q[0] + 0.5, y: 0, z: q[1] + 0.5, r: 5 }); }
  if (two) { const q = nearest(1, S.x1, S.z1, 0); keep(1, ...q); pickups.push({ x: q[0] + 0.5, y: 4.5, z: q[1] + 0.5, t: 'ammo' }); }
  // furniture with a metre to walk all round it
  for (const f of two ? [0, 1] : [0]) { const unit = [new Set()]; let n = 0; for (let j = S.z0; j < S.z1; j++) for (let i = S.x0; i < S.x1; i++) { let ok = n < 16 && spare(f, i, j) && spare(f, i + 1, j); for (let a = -1; a < 3 && ok; a++) for (let b = -1; b < 2 && ok; b++) ok = S.inner(i + a, j + b) && !unit[0].has(key(i + a, j + b)); for (const a of [-2, 3]) if (unit[0].has(key(i + a, j))) ok = false; if (!ok) continue; UNITS[inside[f]](i, f * 4.5, j); unit[0].add(key(i, j)); unit[0].add(key(i + 1, j)); n++; } }
  for (const y of two ? [3.93, 8.43] : [3.93]) for (const [i, j] of S.cells) if ((i - S.x0) % 4 === 2 && (j - S.z0) % 4 === 2 && S.inner(i, j) && S.inner(i + 1, j)) deco(i, y, j + 0.35, 1.4, 0.06, 0.3, 0xfffbe6);
  for (const r of S.runs.filter(r => r.ax === 'z' && r.len >= 7)) { const d = D.find(q => q.r === r); if (!d || r.b - 1.5 - d.t > 2.2) { r.deco(r.b - 3.5, 1.2, 1.8, 1.2, 0.06, 0x8a5a34, -1.06); r.deco(r.b - 3.4, 1.3, 1.6, 1, 0.04, 0xc99a62, -1.1); for (const [q, y, k] of [[0.15, 0.2, 0xffffff], [0.6, 0.4, 0xf7c948], [1.05, 0.15, 0x9ad0c2]]) r.deco(r.b - 3.4 + q, 1.3 + y, 0.35, 0.45, 0.03, k, -1.13); } } // notice boards
  if (name) for (const k of face) { const r = S.runs.filter(r => r.k === k).sort((a, b) => b.len - a.len)[0], u = (r.a + r.b) / 2, e = r.at + r.v * 0.16, x = r.ax === 'x'; signs.push({ t: name, x: x ? u : e, y: two ? 4.3 : 4.15, z: x ? e : u, ry: x ? (r.v > 0 ? 0 : Math.PI) : r.v * Math.PI / 2, w: Math.min(r.len - 0.6, name.length * 0.62 + 1.5) }); }
  zones.push({ n: o.z || name, s: short, id, rects: all, x0: S.x0, z0: S.z0, x1: S.x1, z1: S.z1 }); for (const [x, z, w, d] of all) placed.push({ n: id, x0: x, z0: z, x1: x + w, z1: z + d });
}
// White posts on the corners between two long sides.
function posts(S, y, h, c) { for (const [i, j] of S.cells) for (const [k, l, x, z] of [['w', 'n', i, j], ['e', 'n', i + 1, j], ['w', 's', i, j + 1], ['e', 's', i + 1, j + 1]]) { const p = S.edge.get(k + key(i, j)), q = S.edge.get(l + key(i, j)); if (p && q && p.len > 2 && q.len > 2) deco(x - (k === 'e' ? 0.45 : 0.13), y, z - (l === 's' ? 0.45 : 0.13), 0.58, h - 0.25, 0.58, c); } }
const tops = []; // roofs you can stand on; the first rectangle is the largest
function roof(S, y, trim, id) { // low parapet, water tanks, stair head, air conditioners. All solid: they are cover up there.
  const [x, z, w, d] = S.main; tops.push({ id, x0: x, z0: z, x1: x + w, z1: z + d, y, runs: S.runs, parts: pack(S.cells) });
  for (const r of S.runs) r.deco(r.a - (r.ax === 'x' ? 0.15 : 0), y - 0.3, r.len + (r.ax === 'x' ? 0.3 : 0), 0.5, 0.35, trim, -0.2);
  if (w >= 8 && d >= 7) { B(x + 2, y, z + 2, 3, 2.2, 3, 0xe9e2d2); deco(x + 1.8, y + 2.2, z + 1.8, 3.4, 0.18, 3.4, trim); }
  if (w >= 9 && d >= 8) for (let i = 0; i < 2; i++) { hide(x + w - 3.6, y, z + 1.9 + i * 2.2, 1.6, 2, 1.6); round(x + w - 2.8, y + 0.3, z + 2.7 + i * 2.2, 0.9, 1.5, 0x2a2d33, 0.9); round(x + w - 2.8, y + 1.8, z + 2.7 + i * 2.2, 0.9, 0.35, 0x2a2d33, 0.4); }
  if (w >= 9 && d >= 9) for (let i = 0; i < 3; i++) { B(x + 2 + i * 1.7, y, z + d - 2.9, 1.1, 0.9, 0.9, 0xd9dde3); deco(x + 2.2 + i * 1.7, y + 0.15, z + d - 2, 0.7, 0.6, 0.03, 0x5b6270); }
}
// Closed storeys. style: band (long windows under sunshades), curtain (glass front), hostel (rooms with balconies).
function mass(S, all, y, h, c, trim, style) {
  for (const [x, z, w, d] of all) B(x, y, z, w, h, d, c); posts(S, y, h, style === 'curtain' ? C.white : trim); let n = 0;
  for (let f = y + 0.75; f + 1.9 < y + h + 0.3; f += 3, n++) for (const r of S.runs) { const x = r.ax === 'x';
    if (style === 'hostel') {
      r.deco(r.a - (x ? 0.08 : 0), f - 0.78, r.len + (x ? 0.16 : 0), 0.16, 0.08, trim); if (r.len < 3) continue;
      if (x) for (let i = 0, k = Math.floor((r.len - 1.4) / 2.6); i < k; i++) { const u = r.a + (r.len - k * 2.6) / 2 + i * 2.6; r.deco(u + 0.5, f + 0.15, 1.6, 1.5, 0.08, C.glass); r.deco(u + 0.4, f + 1.65, 1.8, 0.1, 0.4, trim);
        if ((i + n) % 2 === 0 && f > 4) { r.deco(u + 0.2, f - 0.74, 2.2, 0.14, 0.95, trim); r.deco(u + 0.2, f + 0.2, 2.2, 0.07, 0.07, C.dark, 0.88); for (let j = 0; j < 6; j++) r.deco(u + 0.24 + j * 0.42, f - 0.6, 0.04, 0.8, 0.04, C.dark, 0.89); if ((i * 3 + n * 5) % 4 === 0) r.deco(u + 0.5, f - 0.35, 0.7, 0.55, 0.04, BOOKS[(i + n * 2) % 6], 0.955); }
        else if ((i * 2 + n) % 3 === 0) { r.deco(u + 0.9, f - 0.55, 0.8, 0.5, 0.4, 0xe6e8ea); r.deco(u + 1, f - 0.48, 0.45, 0.36, 0.03, 0x5b6270, 0.4); } }
      else for (let q = r.a + 0.9; q + 1.6 < r.b - 0.3; q += 2.8) { r.deco(q, f + 0.15, 1.6, 1.5, 0.08, C.glass); r.deco(q - 0.1, f + 1.65, 1.8, 0.1, 0.35, trim); }
      continue; }
    const g = style === 'curtain' ? 2.45 : 1.65, b = style === 'curtain' ? f - 0.45 : f; if (r.len > 2) r.deco(r.a + 0.6, b, r.len - 1.2, g, 0.08, C.glass);
    if (style === 'band') { if (r.len > 2) r.deco(r.a + 0.4, f + 1.68, r.len - 0.8, 0.12, 0.5, trim); } else r.deco(r.a - (x ? 0.14 : 0), b + g, r.len + (x ? 0.28 : 0), 0.14, 0.14, C.white);
  }
}
// Food stall: striped awning, counter and shelves on the south side.
function kiosk(x, z, w, d, name, c, bg) {
  B(x, 0, z, w, 3, d, c); deco(x - 0.12, 3, z - 0.12, w + 0.24, 0.22, d + 0.24, C.white); const Z = z + d; deco(x + 0.25, 1, Z, w - 0.5, 1.25, 0.03, 0x2b2622); deco(x + 0.15, 0.88, Z, w - 0.3, 0.12, 0.45, C.wood); deco(x + 0.15, 0, Z, w - 0.3, 0.88, 0.08, 0xf4f1ea);
  for (let i = 0; i < (w - 0.6) / 0.24; i++) for (const y of [1.3, 1.75]) deco(x + 0.35 + i * 0.24, y, Z + 0.03, 0.14, 0.24, 0.06, BOOKS[(i * 3 + (y > 1.5 ? 2 : 0)) % 6]);
  for (let i = 0, k = Math.round(w / 0.5); i < k; i++) { deco(x + i * w / k, 2.42, Z, w / k, 0.07, 0.6, i % 2 ? 0xffffff : 0xd8412f); deco(x + i * w / k, 2.24, Z + 0.6, w / k, 0.2, 0.5, i % 2 ? 0xffffff : 0xd8412f); }
  signs.push({ t: name, x: x + w / 2, y: 2.86, z: Z + 0.07, ry: 0, w: w - 0.1, h: 0.62, bg });
}
const lamp = (x, z, dx = 1) => { hide(x - 0.12, 0, z - 0.12, 0.24, 4, 0.24); round(x, 0, z, 0.16, 0.4, C.dark, 0.1); round(x, 0.4, z, 0.07, 4.2, C.dark, 0.05); deco(Math.min(x, x + dx), 4.55, z - 0.05, Math.abs(dx), 0.08, 0.1, C.dark); deco(x + dx - 0.4, 4.44, z - 0.14, 0.8, 0.12, 0.28, 0xfff3c0); };
const bench = (x, z) => { hide(x, 0, z, 2, 0.5, 1); for (const o of [0.15, 0.38, 0.61]) deco(x, 0.42, z + o, 2, 0.06, 0.18, C.wood); for (const y of [0.65, 0.88]) deco(x, y, z + 0.84, 2, 0.16, 0.05, C.wood); for (const o of [0.15, 1.75]) { deco(x + o, 0, z + 0.2, 0.1, 0.42, 0.6, C.dark); deco(x + o, 0.42, z + 0.88, 0.1, 0.62, 0.05, C.dark); } };
const bin = (x, z) => { hide(x - 0.3, 0, z - 0.3, 1.2, 0.9, 0.6); for (const [o, c] of [[0, 0x2f8f4f], [0.6, 0x2c5aa0]]) { round(x + o, 0, z, 0.2, 0.75, c, 0.26); round(x + o, 0.75, z, 0.28, 0.1, c, 0.16); } };
const fountain = (x, z, r) => { hide(x - r, 0, z - r, 2 * r, 1, 2 * r); round(x, 0, z, r, 0.6, C.sand, r); round(x, 0.6, z, r + 0.12, 0.14, C.white, r + 0.12); round(x, 0.742, z, r - 0.14, 0.02, C.water, r - 0.14); round(x, 0.7, z, 0.18, 1, C.white, 0.12); round(x, 1.65, z, 0.12, 0.16, C.white, r * 0.5); round(x, 1.82, z, r * 0.45, 0.02, C.water, r * 0.45); props.push({ t: 'spray', x, z, y: 1.8, r }); };
const hoop = (x, z, v) => { hide(x - 0.12, 0, z - 0.12, 0.24, 3, 0.24); round(x, 0, z, 0.09, 3.3, C.dark, 0.07); deco(x - 0.9, 2.7, z + v * 0.62 - 0.03, 1.8, 1.1, 0.06, C.white); deco(x - 0.35, 2.85, z + v * 0.655 - 0.01, 0.7, 0.5, 0.02, 0xd8412f); deco(x - 0.05, 3, Math.min(z, z + v * 0.6), 0.1, 0.1, 0.6, C.dark); props.push({ t: 'ring', x, z: z + v * 0.95, y: 2.9 }); };
const crate = (x, z, n = 1) => { B(x, 0, z, 1, 1, 1, C.crate); if (n > 1) B(x + 1, 0, z, 1, 1, 1, C.crate); if (n > 2) B(x, 1, z, 1, 1, 1, C.crate); };
const hedge = (x, z, w, d) => B(x, 0, z, w, 1, d, 0x4f8a3c);
function shuttle(x, z, along) { // campus electric shuttle
  const [w, d] = along === 'x' ? [6, 2] : [2, 6];
  B(x, 0.4, z, w, 2, d, C.bus); deco(x - 0.03, 1.3, z - 0.03, w + 0.06, 0.7, d + 0.06, C.dark); deco(x - 0.04, 0.7, z - 0.04, w + 0.08, 0.25, d + 0.08, 0x2c5aa0);
  // seats show through the open sides; a sign and headlights at the ends
  if (along === 'x') { deco(x - 0.05, 0.75, z + 0.25, 0.05, 0.22, 0.4, 0xfff3c0); deco(x - 0.05, 0.75, z + 1.35, 0.05, 0.22, 0.4, 0xfff3c0); for (let i = 1; i < 6; i++) deco(x + i, 1.25, z - 0.05, 0.1, 0.8, 2.1, C.bus); } else { deco(x + 0.25, 0.75, z + 6, 0.4, 0.22, 0.05, 0xfff3c0); deco(x + 1.35, 0.75, z + 6, 0.4, 0.22, 0.05, 0xfff3c0); for (let i = 1; i < 6; i++) deco(x - 0.05, 1.25, z + i, 2.1, 0.8, 0.1, C.bus); }
  deco(x - 0.08, 2.4, z - 0.08, w + 0.16, 0.12, d + 0.16, C.bus); for (const a of [0.8, 4.6]) for (const s of [-0.05, 1.55]) along === 'x' ? deco(x + a, 0, z + s, 0.7, 0.7, 0.5, 0x222222) : deco(x + s, 0, z + a, 0.5, 0.7, 0.7, 0x222222);
}
const tree = (x, z, s = 1, palm = false) => { trees.push({ x, z, s, palm }); hide(x - 0.25, 0, z - 0.25, 0.5, 3 * s, 0.5); };

/* ---------- layout ----------
   Every place is where OpenStreetMap has it (data (c) OpenStreetMap contributors, ODbL), at one scale: 1 m here is 6 m on campus.
   x = (metres east of 79.16 E - 65) / 6, z = (metres south of 12.97 N + 50) / 6. REAL holds the true centres; test/rules.mjs compares them. */
export const REAL = { MAIN: [-446, 84], LIB: [-341, 75], SMV: [-246, 86], GDN: [-559, 7], ANNA: [-469, 0], CDMM: [-546, 92], TT: [-53, -73], SJT: [426, -106], PRP: [678, -157], MGB: [860, -231], FOODYS: [-180, 112], 'JR BLOCK': [142, -119], 'IDA SCUDDER': [221, -100], 'SUU KYI': [308, -106], 'MOTHER TERESA': [74, -106], RUBY: [546, -137], LAKE: [56, 51], WOODYS: [-274, -15], 'SJT GROUND': [357, 55], 'KC GROUND': [-330, 196], GREENOS: [-173, 67], 'LH A': [-196, 185], 'LH B': [-199, 231], 'LH G': [-35, 218], 'LH H': [-56, 267], 'LH J': [-88, 203], 'MH A': [-293, -343], 'MH C': [-198, -334], 'MH D': [-129, -329], 'MH E': [-22, -330], 'MH G': [-28, -378], 'MH H': [-280, -266], 'MH J': [-199, -261], 'MH K': [156, -255], 'MH L': [295, -278], 'MH M': [454, -317], 'MH R': [355, -368], STAND: [8, -665], GATE: [-443, 181], FOUNTAIN: [-441, 150], 'INDOOR STADIUM': [-88, -233], HEALTH: [-581, 55], 'MH B': [-271, -502], 'MH F': [-179, -443], 'MH D ANNEXE': [-125, -373], 'MH N': [448, -561], 'MH P': [467, -437], 'MH Q': [382, -434], 'MH S': [619, -462], 'MH T': [629, -532], CHILLOUT: [509, -387], 'B ANNEXE': [-285, -547] };
export const CENTRE = { x: -18.5, y: 0, z: 7.5 }, GATE = { x: -84.5, z: 31 };
const X0 = SIZE.x0, X1 = SIZE.x1, Z0 = SIZE.z0, Z1 = SIZE.z1;
flat(X0, Z0, X1 - X0, Z1 - Z0, C.grass, 0);

/* roads, from the map's own lines */
const road = (w, ...p) => roads.push({ w, c: C.road, p }), lane = (w, ...p) => roads.push({ w, c: C.path, p });
lane(1.6, [-62, 31], [-60.4, 27], [-60.4, 16]); lane(1.6, [-28, 12], [-32, 20], [-32.5, 34]); lane(1.8, [-15, 38], [-20.7, 39], [-20.7, 49], [-26, 47.5]); lane(1.6, [-67, -30], [-67.5, -8], [-66, 0]); lane(1.6, [34, 8], [27.5, 15.5], [-4, 29.5], [-21, 35], [-32, 34]); // lake walk
road(2.6, [-95, 30.6], [-35, 32]); road(2.6, [-95, 15], [-83, 15], [-57, 15], [-45, 14.5], [-34.5, 14.2]); road(1.8, [-96, 1], [-96, 41]); road(2.2, [-75, 6], [-75, 31]); // King, Fleming, Chandra, Venky
road(2.6, [-34, -10], [-34, 9], [-35, 52], [-36, 57]); road(2, [-41.7, -9], [-44, -3], [-44, 14]); road(2.6, [-34, -10], [-32, -11.6], [18, -19], [67, -26.5], [122, -42], [141, -42]); road(2.6, [-34, -10], [-41.8, -9], [-41.8, -21], [-44, -26.5], [-53, -27.5], [-73, -30]); // Naipaul, Amrtya Sen, Jimmy Carter, Main Subway, Lee
road(2.2, [-72, -43.4], [-44, -42.5], [-35.2, -40.7], [7.3, -39.4], [39, -44.6], [62.4, -48.3]); road(2.6, [71, -5], [70.5, 2], [61, 57]); road(2.6, [70.5, 1.4], [91, -1], [115.5, 0], [117, -24], [117, -40]); road(2.6, [63.5, 41], [86, 41], [86, 31.5], [88, 29], [108, 29], [112, 27], [115.5, 16], [115.5, 0]); road(1.8, [70, -27.2], [71, -5]);
road(2.6, [102.5, -61.6], [80.6, -62], [80, -49], [81.6, -43.4], [84.8, -29.2], [89, -9.1], [91, -1]); // from S and T blocks through the PRP/SJT subway to Pearl Research Park
road(2, [102, -61.6], [102, -109]); road(1.6, [80, -62], [70.6, -62.3]); road(1.6, [70.6, -91.5], [70.2, -62.3], [70.6, -50.3], [71.6, -41], [70.8, -39], [57.7, -37.2], [55.5, -47]); road(2, [62.8, -78], [62.5, -57.7], [62.4, -48.3]); road(1.4, [44, -49], [44, -57.8], [62.5, -57.8]); // round M, N, P, Q and R blocks; Crick Avenue
road(2.2, [-73.6, -21.4], [-72.7, -29.9], [-71.8, -43.4], [-70.2, -60.6], [-69, -74.2], [-67.6, -89.7], [-67.2, -94]); road(2, [-70.2, -60.6], [-47, -59.4], [-31.6, -60.3], [-4.3, -61.9], [4.3, -61.8], [7.5, -59.3], [8.2, -53], [7.3, -39.4]); // Planck, Kissinger, Anwar Sadat
road(1.4, [-69, -74.2], [-65.5, -71.9], [-48.4, -71.2], [-31.1, -70.3]); road(1, [-31.4, -60.3], [-31.2, -70.3]); road(1.2, [-24.6, -60.8], [-24.8, -50], [-25.1, -40.2]); road(1.4, [-71, -54], [-57, -53.6]); road(1.4, [-64.2, -29.6], [-64.2, -43]); road(1.4, [-38.4, -29.6], [-37.8, -41]); // Baltimore, Bardeen, Compton, Lehn
road(2, [-94, 31], [-91, 35.5], [-88, 37], [-85, 37.3], [-81, 37], [-78, 35], [-75, 31.4]); road(2.4, [-85, 37.3], [-85, 44]); // the crescent round the Main Gate Fountain
road(4.5, [-118, 45], [-103, 44.6], [-85, 44], [-65, 50.5], [-32, 60]); // Katpadi road, outside the gate

road(1.8, [-17.4, -61], [-13.6, -96], [-13.4, -107]); lane(1.2, [-13.4, -107], [-12.6, -111], [-6.4, -113], [-4, -116.6], [7.4, -116.9], [11.9, -110.6], [10.9, -98], [14.6, -97.9], [37.2, -92.2], [45.4, -88.5], [54.7, -86], [55.2, -88.3], [57.9, -91.5], [70.6, -91.5]); // to the outdoor stadium and on to N Block

/* the ground people can reach: everything beyond these walls is solid */
const out = (x0, z0, x1, z1) => hide(x0, 0, z0, x1 - x0, 40, z1 - z0), K = C.sand;
out(X0, 42, -78, Z1); out(-78, 48, -54, Z1); out(89, 33, X1, Z1); out(122, -17, X1, 33);
wall('x', X0, -89, 41, 0, 4, [], K); wall('x', -81, -78, 41, 0, 4, [], K); wall('z', 41, 48, -78, 0, 4, [], K); wall('x', -78, -54, 47, 0, 4, [], K); wall('z', 47, Z1, -54, 0, 4, [], K); wall('x', -53, 89, Z1 - 1, 0, 4, [], K); wall('z', 32, Z1, 88, 0, 4, [], K); wall('x', 88, 122, 32, 0, 4, [], K); wall('z', -18, 33, 121, 0, 4, [], K); wall('x', 122, X1, -18, 0, 4, [], K); wall('z', -52, -17, X1 - 1, 0, 4, [], K); wall('z', -13, 42, X0, 0, 4, [], K); wall('x', -78, -18, -96, 0, 4, [], K); wall('z', Z0, -95, -18, 0, 4, [], K); wall('x', -17, 24, Z0, 0, 4, [], K); wall('z', Z0, -111, 23, 0, 4, [], K); wall('x', 24, 104, -112, 0, 4, [], K); out(-78, Z0, -18, -96); out(24, Z0, 104, -112); wall('z', -95, -13, -78, 0, 4, [], K); wall('z', -111, -45, 103, 0, 4, [], K);

/* the railway: an embankment you can climb, with the real subways running through it */
export const RAIL = [[-118, -8], [-96, -9.6], [-60, -12.8], [-21, -18], [10, -22.6], [34, -26.6], [65, -33.4], [98, -41.4], [142, -53]];
const along = (P, x) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0] || i === P.length - 1) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (x - a) / (c - a); } };
export const railZ = x => along(RAIL, x), RAILX = [X0 - 60, X1 + 60], RAIL_Y = 3.5; const rz = railZ;
const beam = (x0, x1, y, h, w, c, off = 0) => { const X = [x0, ...RAIL.map(p => p[0]).filter(x => x > x0 && x < x1), x1]; for (let i = 1; i < X.length; i++) beams.push({ x0: X[i - 1], z0: rz(X[i - 1]) + off, x1: X[i], z1: rz(X[i]) + off, y, h, w, c }); };
{ const cuts = [[-69, -65], [-44, -40], [-6, -2], [82, 86]], names = ['SOUVENIR SUBWAY', 'MAIN SUBWAY', 'TT SUBWAY', 'PRP / SJT SUBWAY'], cut = x => cuts.some(([a, b]) => x >= a && x < b), away = x => x < -78 || x >= 104, row = x => Math.round(rz(x + 0.5) - 2);
  for (let s = X0, x = X0; x < X1; x++) { const n = x + 1; if (n < X1 && row(n) === row(x) && cut(n) === cut(x) && away(n) === away(x)) continue; hide(s, cut(x) ? 3 : 0, row(x), n - s, cut(x) ? 0.5 : 3.5, 4); if (away(x)) out(s, Z0, n, row(x)); s = n; }
  let p = RAILX[0]; for (const [a, b] of [...cuts, [RAILX[1], RAILX[1]]]) { beam(p, a, 0, 3.5, 4.1, 0x9b8a72); if (b > a) beam(a, b, 3, 0.5, 4.1, 0x9b8a72); p = b; }
  cuts.forEach(([a, b], i) => { const m = (a + b) / 2; signs.push({ t: names[i], x: m, y: 3.28, z: rz(m) + 2.6, ry: 0, w: 3.8, h: 0.7 }, { t: names[i], x: m, y: 3.28, z: rz(m) - 2.6, ry: Math.PI, w: 3.8, h: 0.7 }); });
  for (const o of [-1.3, -0.5, 0.5, 1.3]) beam(...RAILX, 3.5, 0.13, 0.12, 0x5b6270, o); for (let x = X0 + 1; x < X1 - 1.4; x += 1.5) deco(x, 3.5, rz(x) - 1.7, 0.35, 0.05, 3.4, 0x6b5138);
  for (let x = X0 + 4; x < X1; x += 14) if (!cut(x)) { round(x, 3.5, rz(x) + 1.9, 0.09, 4.6, 0x6b7280, 0.07); deco(x - 0.05, 7.9, rz(x) - 1.6, 0.1, 0.1, 3.5, 0x6b7280); } beam(...RAILX, 7.8, 0.03, 0.03, 0x22262f, 0.9); beam(...RAILX, 7.8, 0.03, 0.03, 0x22262f, -0.9); }
/* One train every 20 seconds, on alternate tracks. Everyone in a room sees it at the same moment: it depends only on the clock. */
export const TRAIN = { every: 20, v: 27, cars: 5, len: 8, gap: 0.5 };
export function trainAt(t) { const n = Math.floor(t / TRAIN.every), p = t - n * TRAIN.every, dir = n % 2 ? -1 : 1, off = 0.9 * -dir, head = dir > 0 ? RAILX[0] + TRAIN.v * p : RAILX[1] - TRAIN.v * p, cars = [];
  for (let i = 0; i < TRAIN.cars; i++) { const x = head - dir * (TRAIN.len / 2 + i * (TRAIN.len + TRAIN.gap)); if (x > RAILX[0] + 4 && x < RAILX[1] - 4) { const a = rz(x - 3), b = rz(x + 3); cars.push({ i, x, z: (a + b) / 2 + off, ry: Math.atan2(a - b, 6) }); } } return { n, dir, cars }; }

/* Things set down on the map. `clear` is the rule that keeps them apart: not on a building, road, court, lake or each other. */
const put = (n, x, z, w, d) => placed.push({ n, x0: x, z0: z, x1: x + w, z1: z + d });
export const LAKE = [[-29, 32], [-30, 32], [-31, 31], [-27, 14.5], [-25, 13], [-15, 12], [-14, 11], [-13, 5], [-12, 4], [11, 1], [13, 2], [15, 6], [17, 8], [21, 9], [28, 9], [27, 11], [24, 14], [-3, 27]];
for (let z = 1; z < 32; z++) { const q = []; LAKE.forEach(([ax, az], i) => { const [bx, bz] = LAKE[(i + 1) % LAKE.length], m = z + 0.5; if ((az > m) !== (bz > m)) q.push(ax + (bx - ax) * (m - az) / (bz - az)); }); q.sort((a, b) => a - b); for (let i = 0; i + 1 < q.length; i += 2) water.push({ x0: q[i], z0: z, x1: q[i + 1], z1: z + 1 }); }
export const roadGap = (x, z) => { let m = 99; for (const r of roads) for (let i = 1; i < r.p.length; i++) { const [a, b] = r.p[i - 1], [c, d] = r.p[i], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); m = Math.min(m, Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) - r.w / 2); } return m; };
const clear = (x, z, w, d, pad = 1) => { const X = x + w, Z = z + d, hit = b => b.x0 < X + pad && b.x1 > x - pad && b.z0 < Z + pad && b.z1 > z - pad; if (x < X0 + 2 || X > X1 - 2 || z < Z0 + 2 || Z > Z1 - 2 || placed.some(hit) || water.some(hit) || boxes.some(b => b.solid && b.y0 < 2 && hit(b))) return false; for (let a = x; a <= X + 0.01; a += w / Math.ceil(w)) for (let b = z; b <= Z + 0.01; b += d / Math.ceil(d)) if (roadGap(a, b) < 0.35) return false; return true; };

/* academic side, west to east */
build('GDN', { name: 'G.D. NAIDU BLOCK', c: C.brick, levels: 1, two: true, room: true, inside: ['machine', 'machine'], face: 'se' });
build('HEALTH', { name: 'HEALTH CENTRE', c: C.white }); build('CDMM', { name: 'CDMM BUILDING', c: C.ochre, levels: 3 });
build('ANNA', { name: 'ANNA AUDITORIUM', c: C.rose, trim: C.cream, room: true, inside: ['seats'], face: 'sw' });
build('MAIN', { name: 'MAIN BUILDING', c: C.cream, trim: C.brick, levels: 3, two: true, room: true, inside: ['bench', 'desk'], face: 'sn' });
build('LIB', { name: 'E.V. PERIYAR LIBRARY', c: C.sand, trim: C.teal, levels: 3, room: true, inside: ['books'], face: 'ns' });
build('SMV', { name: 'SIR M. VISVESVARAYA BLOCK', c: C.white, trim: C.brick, two: true, room: true, inside: ['computer', 'bench'], face: 'ns' });
build('TT', { name: 'TECHNOLOGY TOWER', c: C.sky, levels: 7, style: 'curtain', two: true, room: true, inside: ['computer', 'computer'], face: 'sw' });
build('SJT', { name: 'SILVER JUBILEE TOWER', c: C.cream, trim: C.ochre, levels: 9, two: true, room: true, inside: ['bench', 'computer'], face: 'swe' });
build('RUBY', { name: 'RUBY TOWER', c: 0xb8505a, levels: 8, style: 'curtain', face: 'sw' });
build('PRP', { name: 'PEARL RESEARCH PARK', c: C.ochre, levels: 8, style: 'curtain', two: true, room: true, inside: ['lab', 'lab'], face: 'swne' });
build('MGB', { name: 'MAHATMA GANDHI BLOCK', c: C.teal, levels: 4, two: true, room: true, inside: ['bench', 'desk'], face: 'nsw' });
build('TT ANNEXE', { name: 'TT ANNEXE', c: C.sky, levels: 4 }); build('SPORTS', { name: "WOMEN'S INDOOR SPORTS", c: C.teal, levels: 1 });
const beds = { style: 'hostel', inside: ['bed', 'bed'] }, lh = (id, name, c, levels = 6, face = 's') => build(id, { name, c, levels, face, ...beds });
lh('MOTHER TERESA', 'MOTHER TERESA BLOCK', C.rose); lh('JR BLOCK', 'JHANSI RANI BLOCK', C.rose); lh('IDA SCUDDER', 'IDA SCUDDER BLOCK', C.cream); lh('LH', "LADIES' HOSTEL", C.sand); lh('SUU KYI', 'SUU KYI BLOCK', C.sky);
// Foodys: an open pavilion; stairs lead to its roof
for (const [x, z] of [[-43, 23], [-38, 23], [-43, 28], [-38, 28]]) B(x, 0, z, 1, 4, 1, C.white); B(-43, 4, 23, 6, 0.5, 6, C.brick); flat(-43, 23, 6, 6, C.floor); B(-41, 0, 25, 2, 1, 2, C.wood); signs.push({ t: 'FOODYS', x: -40, y: 4.26, z: 29.08, ry: 0, w: 4, bg: '#7a1f12', h: 0.8 }, { t: 'FOODYS', x: -40, y: 4.26, z: 22.92, ry: Math.PI, w: 4, bg: '#7a1f12', h: 0.8 });
zone('Foodys', 'FOODYS', -43, 23, 6, 6); put('FOODYS', -43, 23, 6, 6);

/* courts and grounds */
const court = (n, s, x, z, w, d, c, hoops) => { flat(x, z, w, d, c); const L = 0.1, W = 0xffffff; for (const [a, b, e, f] of [[0.3, 0.3, w - 0.6, L], [0.3, d - 0.4, w - 0.6, L], [0.3, 0.3, L, d - 0.6], [w - 0.4, 0.3, L, d - 0.6], [0.3, d / 2, w - 0.6, L]]) flat(x + a, z + b, e, f, W); if (hoops) { hoop(x + w / 2, z + 0.15, 1); hoop(x + w / 2, z + d - 0.15, -1); } else { deco(x + 0.3, 0.25, z + d / 2, w - 0.6, 0.75, 0.05, 0xe9edf0); for (const q of [0.3, w - 0.3]) hide(x + q - 0.1, 0, z + d / 2 - 0.1, 0.2, 1.1, 0.2), round(x + q, 0, z + d / 2, 0.06, 1.1, C.dark); } zone(n, s, x, z, w, d); put(s, x, z, w, d); };
court('Anna Audi Tennis Court', 'TENNIS', -80, -4, 7, 6, 0x3f7fae); court('Anna Audi Basketball Court', 'BASKETBALL', -86, -3, 4, 6, 0xb9593c, 1); court('Anna Audi Volleyball Court', 'VOLLEYBALL', -94, -3, 7, 6, 0xd8bb84); court('Anna Audi Basketball Court', 'COURT', -81, 6, 4, 6, 0xb9593c, 1);
court('TT Basketball Court', 'TT COURT', -41, -4, 4, 6, 0xb9593c, 1); court('TT Volleyball Court', 'TT VOLLEY', -41, 5, 4, 6, 0xd8bb84); court("Men's Hostel Tennis Courts", 'MH TENNIS', -53, -25, 6, 6, 0x3f7fae); court("Men's Hostel Basketball Court", 'MH BASKET', -60, -26, 4, 6, 0xb9593c, 1); court("Men's Hostel Volleyball Court", 'MH VOLLEY', -65, -26, 4, 6, 0xd8bb84);
flat(-68, 0, 22, 12, 0x8b8f98); for (let i = 0; i < 9; i++) flat(-67 + i * 2.5, 0.4, 0.12, 4, 0xffffff); zone('Woodys', 'WOODYS', -68, 0, 22, 12); // parking
flat(-76, 34, 21, 12, 0x8fbf5c); zone('Kalpana Chawla Ground', 'KC GROUND', -76, 34, 21, 12); classrooms.push({ n: 'KC GROUND', x: -65.5, y: 0, z: 40.5, r: 5 });
flat(35, 3, 28, 29, 0x9cc765); flat(48, 11, 1.5, 11, 0xd8bb84); flat(47, 12, 3.5, 0.12, 0xffffff); flat(47, 21, 3.5, 0.12, 0xffffff); zone('SJT Ground', 'SJT GROUND', 35, 3, 28, 29); classrooms.push({ n: 'SJT GROUND', x: 48.5, y: 0, z: 16.5, r: 5 }); flat(-43, 17, 7, 5, 0x6aa548); zone('Greenos', 'GREENOS', -43, 17, 7, 5);
zone('VIT Lake', 'LAKE', -31, 1, 59, 31); zone('Railway Line', 'RAILWAY', X0 + 1, -9, 1, 1); zones.pop();

for (const c of classrooms.filter(c => /GROUND/.test(c.n))) put('OPEN', c.x - 2, c.z - 2, 4, 4);

/* main gate and its fountain: nothing else stands in the crescent */
B(-89, 0, 39, 1, 6, 2, C.brick); B(-82, 0, 39, 1, 6, 2, C.brick); B(-89, 6, 39, 8, 2, 2, C.cream); for (const [z, r] of [[38.93, Math.PI], [41.07, 0]]) signs.push({ t: 'VELLORE INSTITUTE OF TECHNOLOGY', x: -85, y: 7, z, ry: r, w: 7.6, h: 0.9 }); put('GATE', -89, 39, 8, 2); zone('Main Gate', 'GATE', -90, 36, 10, 6);
for (let i = 0; i < 10; i++) deco(-88 + i * 0.6, 1, 40, 0.6, 0.12, 0.12, i % 2 ? 0xffffff : 0xd8412f); hide(-88, 0, 40, 6, 3, 1); fountain(-84.5, 34.2, 1.3); put('FOUNTAIN', -85.8, 32.9, 2.6, 2.6);
for (const x of [-90, -88, -84, -82]) round(x, 0, 29.35, 0.2, 3.25, C.white, 0.17);

/* women's hostels, south */
lh('LH A', "LADIES' HOSTEL A BLOCK", C.cream, 7, 'n'); lh('LH B', "LADIES' HOSTEL B BLOCK", C.rose, 7); lh('LH J', 'LH J BLOCK', C.sky, 7, 'n'); build('GUEST HOUSE', { name: 'GUEST HOUSE', c: C.white, levels: 4 }); lh('LH G', 'LH G BLOCK', C.sky, 17, 'n'); lh('LH H', 'LH H BLOCK', C.cream, 17, 'n');
/* men's hostels, north of the railway */
const mh = (b, c, levels, face = 's', o = {}) => build('MH ' + b, { name: "MEN'S HOSTEL " + b, c, levels, face, ...beds, ...o });
mh('A', C.rose, 5); mh('B', C.cream, 5); mh('C', C.cream, 5); mh('D', C.sand, 5); mh('D ANNEXE', C.sand, 5); mh('E', C.cream, 5); mh('F', C.rose, 5); mh('G', C.sky, 6, 'n'); mh('H', C.cream, 10); mh('J', C.sky, 10); mh('K', C.cream, 10); mh('L', C.rose, 10); mh('M', C.sky, 11); mh('P', C.sand, 6, 'w'); mh('R', C.sand, 18);
mh('N', C.cream, 11, 'se', { trim: C.brick }); mh('Q', C.sky, 14, 'sn', { two: true }); mh('S', C.rose, 10, 'sw', { two: true }); mh('T', C.sand, 10, 'sw', { two: true });
build('B ANNEXE', { name: 'B ANNEXE', c: C.cream, levels: 3, ...beds }); for (const n of ['MH', 'MH 2']) build(n, { name: "MEN'S HOSTEL", c: C.sand, levels: 4, ...beds });
build('FOOD MALL', { name: 'FOOD MALL', c: C.ochre, inside: ['bench'] }); build('INDOOR STADIUM', { name: 'MH INDOOR STADIUM', c: C.teal, inside: ['bench'] }); build('CHILLOUT', { name: 'CHILLOUT', c: C.ochre, inside: ['bench'] });
for (const [n, c] of [['POOL HOUSE', C.white], ['HOSTEL 3', C.cream], ['HOSTEL 4', C.sand], ['BLOCK 5', C.white]]) build(n, { s: '', z: "Men's Hostels", c, levels: 2 }); // on the map without a name

/* the outdoor stadium: running track, football pitch and the covered stand */
export const TRACK = [[10.4, -108], [10.1, -110.3], [8.5, -113], [6.8, -114.9], [4.3, -115.6], [1.7, -115.6], [-0.6, -114.8], [-2.8, -112.4], [-4.4, -108.7], [-6.1, -95.5], [-5.8, -93.3], [-4.7, -90.9], [-3.2, -88.8], [-0.9, -87.9], [1.8, -87.7], [4.6, -88.2], [7.1, -90.3], [8.8, -93.2], [10.4, -108]].map(([x, z]) => [x + (2.2 - x) * 0.07, z + (-101.6 - z) * 0.05]);
roads.push({ w: 2.2, c: C.track, p: TRACK, track: true }); for (const o of [-0.95, -0.32, 0.32, 0.95]) roads.push({ w: 0.07, c: 0xffffff, track: true, p: TRACK.map(([x, z]) => { const l = Math.hypot(x - 2.2, z + 101.6); return [x + (x - 2.2) / l * o, z + (z + 101.6) / l * o]; }) });
flat(-2, -110, 8, 17, 0x8fbf5c); for (const [x, z, w, d] of [[-2, -110, 8, 0.1], [-2, -93.1, 8, 0.1], [-2, -110, 0.1, 17], [5.9, -110, 0.1, 17], [-2, -101.6, 8, 0.1], [0.2, -108, 3.6, 0.1], [0.2, -95.1, 3.6, 0.1]]) flat(x, z, w, d, 0xffffff);
for (const [z, v] of [[-110, -1], [-93, 1]]) { for (const x of [0.6, 3.4]) { hide(x - 0.1, 0, z - 0.1, 0.2, 2, 0.2); round(x, 0, z, 0.06, 2, C.white); } deco(0.6, 1.94, z - 0.05, 2.8, 0.1, 0.1, C.white); deco(0.6, 0, z + v * 0.7, 2.8, 1.9, 0.03, 0xe9edf0); }
for (let i = 0; i < 4; i++) { B(-9 - i, 0, -108, 1, 0.5 * (i + 1), 13, C.sand); for (let k = 0; k < 13; k++) deco(-8.75 - i, 0.5 * (i + 1), -107.8 + k, 0.4, 0.1, 0.6, [0x2c5aa0, 0xe0a23a][k >> 2 & 1]); }
for (const z of [-108, -102, -95.3]) deco(-11.95, 2, z, 0.25, 3.3, 0.25, C.dark); deco(-12.2, 5.3, -108.4, 4.8, 0.18, 13.8, C.teal); signs.push({ t: 'OUTDOOR STADIUM', x: -7.36, y: 5.1, z: -101.5, ry: Math.PI / 2, w: 8, h: 0.8 }); put('STAND', -12, -108, 4, 13); put('OPEN GROUND', -2, -111, 8, 19); zone('Outdoor Stadium', 'OUTDOOR STADIUM', -13, -117, 24, 31); // too far from the other rooms to be a class
water.push({ x0: 2, z0: -80, x1: 7, z1: -71, pool: true }); zone('MH Swimming Pool', 'POOL', 2, -80, 5, 9);

/* food stalls, at their mapped spots */
const stall = (n, ...a) => { kiosk(...a); put(n, a[0], a[1], a[2], a[3] + 1); };
stall('NESCAFE', -71, 10, 2, 2, 'NESCAFE', 0xb5232b, '#8a1218'); stall('APPLES', -61, 10, 2, 2, 'APPLES', 0x7fb356, '#7a1f12'); stall('AMUL', -43, 17, 2, 2, 'AMUL', 0xf4f1ea, '#1b4fa0'); stall('DC BAKERY', -32, 6, 2, 2, 'DC BAKERY', C.ochre); stall('FOOD COURT', -29, 5, 3, 3, 'FOOD COURT', C.rose); stall('FOOD COURT 2', -25, 7, 3, 2, 'FOOD COURT', C.teal); zone('Food Court', 'FOOD COURT', -32, 4, 11, 8); stall('FOOD PARK', -51.5, -33, 2, 2, 'FOOD PARK', C.ochre); stall('CHOTA DHOBI', -34, -33, 3, 3, 'CHOTA DHOBI', C.sky); stall('ONE FOOD WORLD', -68, -42, 3, 3, 'ONE FOOD', C.rose);
B(-69, 0, -27, 1, 1.5, 1, 0x8b8378); deco(-69.3, 1.5, -27.3, 1.6, 0.14, 1.6, C.sand); { const x = -68.5, z = -26.5, c = 0xd9cdb4; round(x, 1.6, z, 0.42, 1.5, c, 0.3); round(x, 3.1, z, 0.3, 0.12, c, 0.16); round(x, 3.2, z, 0.24, 0.5, c, 0.24, { dome: 1 }); round(x, 2.9, z + 0.22, 0.13, 0.42, 0xb8ada0, 0.2); signs.push({ t: 'TIRUVALLUVAR', x, y: 0.95, z: z + 0.54, ry: 0, w: 1, h: 0.3 }); put('STATUE', -69, -27, 1, 1); }

/* ways up on to the railway */
const climb = (x, south) => { const e = Math.round(rz(x + 6.5) - 2) + (south ? 4 : -2); for (let i = 0; i < 6; i++) B(x + i, 0, e, 1, 0.5 * (i + 1), 2, C.sand); B(x + 6, 0, e, 2, 3.5, 2, C.sand); put('RAMP', x, e, 8, 2); };
climb(-62, true); climb(45, true); climb(92, true); climb(-36, false); climb(48, false);

/* shuttles: on roads that run straight, and parked at Woodys. Never where something already stands. */
const bus = (x, z, a) => { const w = a === 'x' ? 6 : 2, d = a === 'x' ? 2 : 6; if (placed.some(b => b.x0 < x + w && b.x1 > x && b.z0 < z + d && b.z1 > z)) throw new Error('bus on ' + x + ',' + z); shuttle(x, z, a); put('BUS', x, z, w, d); };
bus(-72, 14, 'x'); bus(-36, 38, 'z'); bus(96, 28, 'x'); bus(85, 34, 'z'); bus(-64, 1, 'z'); bus(-59, 1, 'z'); bus(-49, 1, 'z');

/* parkour: a ladder up every building, and rope lines between roofs that stand near each other. Nothing is moved to make room for them. */
const inBox = (x0, y0, z0, x1, y1, z1, b) => b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0 && b.z0 < z1 && b.z1 > z0, blocked = (...q) => boxes.some(b => b.solid && inBox(...q, b));
for (const t of tops) { const w = t.x1 - t.x0, spots = [], add = (r, p) => spots.push(r.ax === 'x' ? { x: p, z: r.at, nx: 0, nz: r.v } : { x: r.at, z: p, nx: r.v, nz: 0 }), R = [...t.runs].sort((a, b) => b.len - a.len); for (const r of R) if (r.len > 2) { add(r, r.b - 0.5); add(r, r.a + 0.5); } for (const r of R) for (let p = r.a + 1.5; p < r.b - 1; p++) add(r, p);
  const l = spots.find(s => { const x = s.x + s.nx * 0.65, z = s.z + s.nz * 0.65; return !doorways.some(q => x > q.x0 - 0.4 && x < q.x1 + 0.4 && z > q.z0 - 0.4 && z < q.z1 + 0.4) && !blocked(x - 0.6, 0.1, z - 0.6, x + 0.6, t.y + 2, z + 0.6) && !water.some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) && x > X0 + 2 && x < X1 - 2; }); if (!l) throw new Error('no room for a ladder at ' + t.x0 + ',' + t.z0 + ' ' + w);
  l.y = t.y; ladders.push(l); t.ladder = l; const a = l.nx ? [0, 0.24] : [0.24, 0], px = l.x + l.nx * 0.16, pz = l.z + l.nz * 0.16; for (const s of [-1, 1]) deco(px + a[0] * s - 0.035, 0, pz + a[1] * s - 0.035, 0.07, t.y + 0.9, 0.07, 0xf7c948); for (let y = 0.37; y < t.y + 0.8; y += 0.5) deco(px - (a[0] || 0.03), y, pz - (a[1] || 0.03), 2 * (a[0] || 0.03), 0.06, 2 * (a[1] || 0.03), 0xf7c948);
  put('LADDER', l.x + l.nx * 0.5 - 0.5, l.z + l.nz * 0.5 - 0.5, 1, 1); }
{ const near = (a0, a1, b0, b1) => a1 <= b0 ? [a1, b0] : b1 <= a0 ? [a0, b1] : [(Math.max(a0, b0) + Math.min(a1, b1)) / 2, (Math.max(a0, b0) + Math.min(a1, b1)) / 2], pairs = [], I = 0.6, root = tops.map((_, i) => i), find = i => root[i] === i ? i : root[i] = find(root[i]), count = tops.map(() => 0);
  const make = (A, B) => { const [ax, bx] = near(A.x0 + I, A.x1 - I, B.x0 + I, B.x1 - I), [az, bz] = near(A.z0 + I, A.z1 - I, B.z0 + I, B.z1 - I), q = Math.hypot(bx - ax, bz - az); if (q < 2) return null;
    const end = (T, x, z) => { const cx = (T.x0 + T.x1) / 2, cz = (T.z0 + T.z1) / 2; for (const k of [0.8, 1, 1.4, 1.8]) for (const [ux, uz] of [[Math.sign(cx - x), 0], [0, Math.sign(cz - z)], [Math.sign(cx - x), Math.sign(cz - z)]]) { const X = x + ux * k, Z = z + uz * k; if (X > T.x0 + 0.45 && X < T.x1 - 0.45 && Z > T.z0 + 0.45 && Z < T.z1 - 0.45 && !blocked(X - 0.45, T.y + 0.05, Z - 0.45, X + 0.45, T.y + 1.7, Z + 0.45) && Math.hypot(X - T.ladder.x, Z - T.ladder.z) > 0.9) return { x: X, y: T.y, z: Z }; } return null; }, la = end(A, ax, az), lb = end(B, bx, bz); if (!la || !lb) return null;
    const a = { x: ax, y: A.y + 2.3, z: az }, b = { x: bx, y: B.y + 2.3, z: bz }; for (let i = 1, n = Math.ceil(q); i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, y = a.y + (b.y - a.y) * t, z = az + (bz - az) * t; if (tops.some(T => T.parts.some(([px, pz, w, d]) => inBox(x - 0.5, y - 2, z - 0.5, x + 0.5, y + 0.2, z + 0.5, { x0: px, z0: pz, x1: px + w, z1: pz + d, y0: 0, y1: T === A || T === B ? T.y : T.y + 2.3 }))) || Math.abs(z - rz(x)) < 2.6 && y - 2 < 8.2) return null; } return { a, b, la, lb, q }; };
  for (let i = 0; i < tops.length; i++) for (let j = 0; j < i; j++) { const l = make(tops[i], tops[j]); if (l && l.q < 48 && Math.abs(l.a.y - l.b.y) < l.q * 1.3 + 4) pairs.push([l.q + Math.abs(l.a.y - l.b.y) * 0.3, i, j, l]); } pairs.sort((a, b) => a[0] - b[0]);
  for (const [s, i, j, l] of pairs) { const joined = find(i) === find(j); if (joined && (s > 20 || count[i] > 2 || count[j] > 2)) continue; if (lines.some(m => [m.a, m.b].some(p => [l.a, l.b].some(q => Math.hypot(p.x - q.x, p.z - q.z) < 1.3 && Math.abs(p.y - q.y) < 3)))) { if (joined) continue; } root[find(i)] = find(j); count[i]++; count[j]++; lines.push(l); for (const p of [l.a, l.b]) { round(p.x, p.y - 2.3, p.z, 0.09, 2.45, 0xd8412f, 0.07); round(p.x, p.y + 0.1, p.z, 0.16, 0.16, 0xf7c948, 0.16); } } }

/* cover, trees and street furniture fill the gaps. Same seed every time, so everyone has the same campus. */
let seed = 20261; const rand = (a, b) => (seed = seed * 16807 % 2147483647, a + seed / 2147483647 * (b - a)), int = (a, b) => Math.floor(rand(a, b));
const AREAS = [[-116, -4, -36, 40, 46], [-74, 33, -56, 45, 7], [-52, 32, 0, 56, 14], [-34, -8, 34, 38, 22], [34, 2, 64, 56, 22], [66, 3, 120, 31, 22], [64, 32, 87, 55, 9], [18, -18, 120, 0, 14], [118, -40, 140, -20, 6], [-75, -44, 0, -20, 24], [0, -56, 82, -28, 24], [-76, -94, -20, -44, 26], [-20, -86, 42, -56, 22], [42, -94, 101, -56, 20], [12, -111, 101, -95, 18]];
const scatter = (n, w, d, pad, make) => { for (const [a, b, c, e, q] of AREAS) for (let i = 0, k = 0; i < q * n && k < 60 * q; k++) { const x = int(a, c), z = int(b, e); if (!clear(x, z, w, d, pad)) continue; make(x, z); i++; } };
scatter(0.42, 2, 2, 1.1, (x, z) => { crate(x, z, 2 + int(0, 2)); put('CRATES', x, z, 2, 2); });
scatter(0.2, 5, 1, 1.1, (x, z) => { hedge(x, z, 5, 1); put('HEDGE', x, z, 5, 1); }); scatter(0.12, 1, 5, 1.1, (x, z) => { hedge(x, z, 1, 5); put('HEDGE', x, z, 1, 5); });
for (const [x, z] of [[-91, 34], [-88.5, 34], [-80, 34], [-78, 33], [-94, 38], [-79, 39]]) if (clear(x - 0.3, z - 0.3, 0.6, 0.6, 0.2)) { tree(x, z, 1, true); put('PALM', x - 0.3, z - 0.3, 0.6, 0.6); }
scatter(0.62, 1, 1, 1.05, (x, z) => { const near = water.some(w => x > w.x0 - 5 && x < w.x1 + 5 && Math.abs(z - w.z0) < 5); tree(x + 0.5, z + 0.5, rand(0.95, 1.35), near ? rand(0, 1) < 0.6 : rand(0, 1) < 0.12); put('TREE', x, z, 1, 1); });
scatter(0.2, 2, 1, 1.05, (x, z) => { bench(x, z); put('BENCH', x, z, 2, 1); });
for (const r of roads.slice(5).filter(r => !r.track && r.w < 4)) for (let i = 1; i < r.p.length; i++) { const [a, b] = r.p[i - 1], [c, d] = r.p[i], l = Math.hypot(c - a, d - b), ux = (c - a) / l, uz = (d - b) / l; for (let t = 5; t < l; t += 13) { const o = r.w / 2 + 0.75, x = a + ux * t - uz * o, z = b + uz * t + ux * o; if (clear(x - 0.12, z - 0.12, 0.24, 0.24, 0.5)) { lamp(x, z, uz > 0.5 || uz < -0.5 ? Math.sign(uz) || 1 : 1); put('LAMP', x - 0.12, z - 0.12, 0.24, 0.24); } } }
for (const [x, z] of [[-76.5, 16.6], [-45, 31], [-24, 11], [70, 5], [-37, -28], [92, 2]]) if (clear(x - 0.4, z - 0.4, 1.4, 0.8, 0.3)) { bin(x, z); put('BIN', x - 0.4, z - 0.4, 1.4, 0.8); }
for (const [x, z, n] of [[-56, 11, 6], [-53, -42.5, 5], [12, -28.6, 5], [70.5, -1.5, 0]]) for (let i = 0; i < n; i++) props.push({ t: 'bike', x: x + i * 0.75, z, ry: 0.25, c: BOOKS[i % 6] });
scatter(0.1, 1, 1, 0.6, (x, z) => { const t = ['coffee', 'nade', 'ammo'][pickups.length % 3]; pickups.push({ x: x + 0.5, y: 0, z: z + 0.5, t }); put('PICKUP', x, z, 1, 1); });
for (const [x, t] of [[-30.5, 'nade'], [30.5, 'ammo'], [94.5, 'nade']]) pickups.push({ x, y: 3.5, z: Math.round(rz(x)) + 0.5, t }); // on top of the railway
zebras.push({ x: -86.5, z: 30, w: 4, d: 1.4 }, { x: -52, z: 14.2, w: 4, d: 1.4 });
for (const [x, z] of [[-112, 48], [-104, 51], [-96, 49], [-74, 54], [-62, 56], [96, 38], [106, 44], [118, 37], [130, 45], [128, -6], [134, 6], [127, 18], [137, 26], [-100, -30], [-90, -22], [-108, -20], [-86, -44], [-96, -50], [112, -56], [120, -66], [132, -60]]) trees.push({ x, z, s: 1.3, palm: false });
