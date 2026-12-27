// The campus. Units are metres in the game; x runs west to east, z runs north to south.
// Everything solid is an axis-aligned box on whole-metre lines, so bots can path on a 1 m grid.
export const SIZE = { x0: -118, x1: 142, z0: -96, z1: 58 };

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
const zone = (n, s, x, z, w, d) => zones.push({ n, s, x0: x, z0: z, x1: x + w, z1: z + d });

// A wall one metre thick. axis 'x' runs along x. holes: [from, to, low, high] measured along the wall and in height.
function wall(axis, a0, a1, at, y0, y1, holes, c) {
  const put = (a, b, lo, hi) => { if (b > a && hi > lo) axis === 'x' ? B(a, lo, at, b - a, hi - lo, 1, c) : B(at, lo, a, 1, hi - lo, b - a, c); };
  let p = a0;
  for (const [f, t, lo, hi] of [...holes].sort((m, n) => m[0] - n[0])) { put(p, f, y0, y1); put(f, t, y0, lo); put(f, t, hi, y1); p = t; }
  put(p, a1, y0, y1);
}
const doors = (a, b) => { const m = Math.round((a + b) / 2) - 1; return [[m, m + 3, 0, 3]]; };
const windows = (a, b) => { const r = []; for (let p = a + 2; p + 2 <= b - 1; p += 4) r.push([p, p + 2, 5.5, 7.5]); return r; };

// Thin trim that follows a wall and leaves gaps for its doors.
function strip(axis, a0, a1, at, out, y, h, holes, c) { let p = a0; const put = (a, b) => { if (b > a) axis === 'x' ? deco(a, y, out < 0 ? at + out : at, b - a, h, Math.abs(out), c) : deco(out < 0 ? at + out : at, y, a, Math.abs(out), h, b - a, c); }; for (const [f, t] of holes) { put(p, f); p = t; } put(p, a1); }

// What stands inside a building. Each unit fills whole metres so the bots can walk round it.
const BOOKS = [0xb5523b, 0x2f8f83, 0x23408e, 0xe0a23a, 0x6b4fbf, 0x4f8a3c];
const UNITS = {
  desk(x, y, z) { B(x, y, z, 2, 1, 1, C.wood); deco(x + 0.3, y + 1, z + 0.3, 0.45, 0.04, 0.3, 0xffffff); deco(x + 1.1, y + 1, z + 0.25, 0.4, 0.1, 0.3, BOOKS[(x + z) & 3]); },
  computer(x, y, z) { B(x, y, z, 2, 1, 1, 0xd9dde3); for (const o of [0.2, 1.15]) { deco(x + o, y + 1.08, z + 0.35, 0.65, 0.42, 0.05, 0x22262f); deco(x + o + 0.04, y + 1.12, z + 0.4, 0.57, 0.34, 0.02, 0x4fb3e8); deco(x + o + 0.27, y + 1, z + 0.32, 0.1, 0.1, 0.1, 0x22262f); deco(x + o, y + 1, z + 0.62, 0.6, 0.03, 0.2, 0x3a3f49); } },
  books(x, y, z) { B(x, y, z, 2, 2.5, 1, 0x8a5a34); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) for (const s of [0, 1]) deco(x + 0.1 + i * 0.2, y + 0.15 + r * 0.6, s ? z + 1 : z - 0.05, 0.15, 0.36 + ((i * 7 + r) % 3) * 0.05, 0.05, BOOKS[(i * 5 + r * 3 + s) % 6]); },
  seats(x, y, z) { for (let i = 0; i < 2; i++) { deco(x + 0.1 + i, y + 0.45, z + 0.2, 0.8, 0.14, 0.6, 0x9c2f3a); deco(x + 0.1 + i, y + 0.5, z + 0.75, 0.8, 0.55, 0.13, 0x9c2f3a); deco(x + 0.15 + i, y, z + 0.4, 0.7, 0.45, 0.2, C.dark); } hide(x, y, z, 2, 1, 1); },
  machine(x, y, z) { B(x, y, z, 2, 0.8, 1, 0x5c7f6a); B(x, y + 0.8, z, 0.7, 0.7, 1, 0x4a6b58); round(x + 1.3, y + 1.05, z + 0.5, 0.16, 1.1, 0xb9bec9, 0.16, { axis: 'x' }); deco(x + 0.15, y + 1.1, z + 1, 0.35, 0.25, 0.03, 0xf7c948); },
  bench(x, y, z) { hide(x, y, z, 2, 1, 1); deco(x, y + 0.92, z, 2, 0.08, 0.45, C.wood); for (const o of [0.08, 1.8]) deco(x + o, y, z + 0.1, 0.12, 0.92, 0.3, C.dark); deco(x, y + 0.45, z + 0.62, 2, 0.08, 0.36, C.wood); for (const o of [0.08, 1.8]) deco(x + o, y, z + 0.7, 0.12, 0.45, 0.2, C.dark); },
  bed(x, y, z) { B(x, y, z, 2, 0.5, 1, 0x8a5a34); deco(x + 0.04, y + 0.5, z + 0.05, 1.92, 0.12, 0.9, BOOKS[(x * 3 + z) & 3]); deco(x + 0.08, y + 0.62, z + 0.18, 0.4, 0.1, 0.64, 0xffffff); },
  lab(x, y, z) { B(x, y, z, 2, 1, 1, 0xf1f4f5); deco(x - 0.02, y + 0.94, z - 0.02, 2.04, 0.07, 1.04, 0x39414f); for (const [o, c] of [[0.35, 0x57c26a], [0.75, 0x3f8fe0], [1.5, 0xe2503a]]) { round(x + o, y + 1.01, z + 0.5, 0.12, 0.22, c, 0.03); round(x + o, y + 1.23, z + 0.5, 0.035, 0.1, 0xdff5ff); } },
};
// Plinth, skirting inside, door frames and canopies. The front door says ENTRY, the others say EXIT.
function entrances(x, z, X, Z, D, c, trim, front = 's') {
  for (const [ax, a, b, at, out, k] of [['x', x, X, z, -0.07, 'n'], ['x', x, X, Z, 0.07, 's'], ['z', z, Z, x, -0.07, 'w'], ['z', z, Z, X, 0.07, 'e']]) {
    strip(ax, a, b, at, out, 0, 0.45, D[k], 0x8b8378); strip(ax, a + 1, b - 1, at - Math.sign(out) * 1, -out * 0.6, 0, 1.1, D[k], trim === C.white ? 0xc9d3d8 : trim);
    for (const [f, t] of D[k]) { const v = Math.sign(out), P = (u, y, l, hh, dd, cc) => ax === 'x' ? deco(u, y, v > 0 ? at : at - dd, l, hh, dd, cc) : deco(v > 0 ? at : at - dd, y, u, dd, hh, l, cc); P(f - 0.2, 0, 0.2, 3.2, 0.12, C.dark); P(t, 0, 0.2, 3.2, 0.12, C.dark); P(f, 3, t - f, 0.2, 0.12, C.dark); P(f - 0.7, 3.25, t - f + 1.4, 0.16, 1.5, trim); P(f - 0.7, 3.41, t - f + 1.4, 0.1, 0.12, c); P(f - 0.3, 0.002, t - f + 0.6, 0.06, 1.1, 0xb8ada0);
      const u = (f + t) / 2, e = at + v * 1.54; signs.push({ t: k === front ? 'ENTRY' : 'EXIT', x: ax === 'x' ? u : e, y: 3.33, z: ax === 'x' ? e : u, ry: ax === 'x' ? (v > 0 ? 0 : Math.PI) : v * Math.PI / 2, w: 1.3, h: 0.36, bg: k === front ? '#1f7a4a' : '#a3312a', small: true }); }
  }
}
// Walk-in building: hall on the ground floor, windowed first floor reached by stairs, closed storeys above.
// levels: storeys on the real building (OpenStreetMap); inside: [ground floor, first floor] unit names.
function building(o) {
  const { x, z, w, d, c, trim = C.white, name, short, face = 's', levels = 2, style = 'band', inside = ['desk', 'desk'], room = true } = o, X = x + w, Z = z + d, h = 9 + Math.max(0, levels - 2) * 3;
  const D = { n: [[X - 3, X - 1, 0, 3]], s: doors(x, X), w: doors(z, Z), e: doors(z, Z) };
  wall('x', x, X, z, 0, 4, D.n, c); wall('x', x, X, Z - 1, 0, 4, D.s, c); wall('z', z + 1, Z - 1, x, 0, 4, D.w, c); wall('z', z + 1, Z - 1, X - 1, 0, 4, D.e, c);
  flat(x, z, w, d, C.floor, 0.03);
  entrances(x, z, X, Z, D, c, trim);
  // stairs climb east along the north wall; the slab has a hole above them
  const sx = x + 2, sz = z + 1;
  for (let i = 0; i < 8; i++) { B(sx + i, 0, sz, 1, 0.5 * (i + 1), 2, C.sand); deco(sx + i - 0.02, 0.5 * (i + 1) - 0.08, sz, 0.1, 0.09, 2.01, 0x8a5a34); deco(sx + i + 0.45, 0.5 * (i + 1), sz + 1.92, 0.05, 0.85, 0.05, C.dark); for (const q of [0, 0.5]) deco(sx + i + q - 0.02, 0.5 * (i + 1) + 0.6 + q / 2, sz + 1.9, 0.54, 0.26, 0.08, 0x8a5a34); }
  const slab = (a, b, e, f) => { if (b > a && f > e) B(a, 4, e, b - a, 0.5, f - e, C.floor); };
  slab(x, X, z, sz); slab(x, sx, sz, sz + 2); slab(sx + 8, X, sz, sz + 2); slab(x, X, sz + 2, Z);
  hide(sx, 4.5, sz + 2, 7, 1, 1); deco(sx, 5.42, sz + 2.05, 7, 0.08, 0.12, 0x8a5a34); for (let i = 0; i <= 14; i++) deco(sx + i * 0.495, 4.5, sz + 2.08, 0.05, 0.92, 0.05, C.dark);
  wall('x', x, X, z, 4.5, 8.5, windows(x, X), c); wall('x', x, X, Z - 1, 4.5, 8.5, windows(x, X), c); wall('z', z + 1, Z - 1, x, 4.5, 8.5, windows(z, Z), c); wall('z', z + 1, Z - 1, X - 1, 4.5, 8.5, windows(z, Z), c);
  for (const [f] of windows(x, X)) for (const [at, v] of [[z, -1], [Z, 1]]) { const q = dd => v > 0 ? at : at - dd; deco(f - 0.2, 5.36, q(0.2), 2.4, 0.14, 0.2, trim); deco(f - 0.3, 7.5, q(0.5), 2.6, 0.12, 0.5, trim); deco(f + 0.96, 5.5, v > 0 ? at - 0.55 : at + 0.47, 0.08, 2, 0.08, C.dark); }
  for (const [f] of windows(z, Z)) for (const [at, v] of [[x, -1], [X, 1]]) { const q = dd => v > 0 ? at : at - dd; deco(q(0.2), 5.36, f - 0.2, 0.2, 0.14, 2.4, trim); deco(q(0.5), 7.5, f - 0.3, 0.5, 0.12, 2.6, trim); deco(v > 0 ? at - 0.55 : at + 0.47, 5.5, f + 0.96, 0.08, 2, 0.08, C.dark); }
  B(x, 8.5, z, w, 0.5, d, trim); if (h > 9) mass(x, 9, z, w, h - 9, d, c, trim, style); else roof(x, 9, z, w, d, trim);
  corners(x, 0, z, w, 8.5, d, trim);
  // furniture: two rows below, two above
  inside.forEach((u, f) => { const y = f * 4.5; for (let i = 0; i < Math.floor((w - 6) / 5); i++) { UNITS[u](x + 4 + i * 5, y, Z - 4); if (d >= 13 || f) UNITS[u](x + 2 + i * 5, y, z + 5); } });
  for (const y of [3.93, 8.43]) for (let i = x + 3; i < X - 2; i += 4) for (const q of [z + 5.5, Z - 3]) deco(i, y, q, 1.6, 0.06, 0.3, 0xfffbe6);
  // notice board, name plate and blackboard
  deco(X - 1.06, 1.1, Z - 4, 0.06, 1.2, 1.8, 0x8a5a34); deco(X - 1.09, 1.2, Z - 3.9, 0.04, 1, 1.6, 0xc99a62); for (const [q, r, k] of [[0.15, 0.2, 0xffffff], [0.6, 0.4, 0xf7c948], [1.05, 0.15, 0x9ad0c2]]) deco(X - 1.11, 1.2 + r, Z - 3.9 + q, 0.03, 0.45, 0.35, k);
  deco(x + 1, 5.6, Z - 4.2, 0.06, 1.3, 2.6, 0x8a5a34); deco(x + 1.05, 5.68, Z - 4.1, 0.03, 1.14, 2.4, 0x24493c);
  const mx = (x + X) / 2, mz = (z + Z) / 2, sw = Math.min(Math.max(w, d) - 2, name.length * 0.62 + 1.5);
  if (face.includes('s')) signs.push({ t: name, x: mx, y: 4.3, z: Z + 0.12, ry: 0, w: sw });
  if (face.includes('n')) signs.push({ t: name, x: mx, y: 4.3, z: z - 0.12, ry: Math.PI, w: sw });
  if (face.includes('w')) signs.push({ t: name, x: x - 0.12, y: 4.3, z: mz, ry: -Math.PI / 2, w: Math.min(sw, d - 2) });
  if (face.includes('e')) signs.push({ t: name, x: X + 0.12, y: 4.3, z: mz, ry: Math.PI / 2, w: Math.min(sw, d - 2) });
  zone(name, short, x, z, w, d);
  if (room) classrooms.push({ n: short, x: Math.round(mx) + 0.5, y: 0, z: Math.round(mz) + 1.5, r: 5 });
  pickups.push({ x: X - 2.5, y: 4.5, z: Z - 2.5, t: 'ammo' });
}
function corners(x, y, z, w, h, d, c) { for (const [a, b] of [[x, z], [x + w, z], [x, z + d], [x + w, z + d]]) deco(a - (a > x ? 0.45 : 0.13), y, b - (b > z ? 0.45 : 0.13), 0.58, h, 0.58, c); }
const tops = []; // roofs you can stand on
function roof(x, y, z, w, d, trim) { // low parapet, water tanks, stair head, air conditioners. All solid: they are cover up there.
  tops.push({ x0: x, z0: z, x1: x + w, z1: z + d, y });
  for (const [a, b, l, m] of [[x - 0.15, z - 0.15, w + 0.3, 0.35], [x - 0.15, z + d - 0.2, w + 0.3, 0.35], [x - 0.15, z, 0.35, d], [x + w - 0.2, z, 0.35, d]]) deco(a, y - 0.3, b, l, 0.5, m, trim);
  if (w >= 8 && d >= 7) { B(x + 2, y, z + 2, 3, 2.2, 3, 0xe9e2d2); deco(x + 1.8, y + 2.2, z + 1.8, 3.4, 0.18, 3.4, trim); }
  if (w >= 9 && d >= 8) for (let i = 0; i < 2; i++) { hide(x + w - 3.6, y, z + 1.9 + i * 2.2, 1.6, 2, 1.6); round(x + w - 2.8, y + 0.3, z + 2.7 + i * 2.2, 0.9, 1.5, 0x2a2d33, 0.9); round(x + w - 2.8, y + 1.8, z + 2.7 + i * 2.2, 0.9, 0.35, 0x2a2d33, 0.4); }
  if (w >= 9 && d >= 9) for (let i = 0; i < 3; i++) { B(x + 2 + i * 1.7, y, z + d - 2.9, 1.1, 0.9, 0.9, 0xd9dde3); deco(x + 2.2 + i * 1.7, y + 0.15, z + d - 2, 0.7, 0.6, 0.03, 0x5b6270); }
}
// Closed storeys. style: band (long windows under sunshades), curtain (glass front), hostel (rooms with balconies).
function mass(x, y, z, w, h, d, c, trim = C.white, style = 'band') {
  B(x, y, z, w, h, d, c); corners(x, y, z, w, h, d, style === 'curtain' ? C.white : trim); roof(x, y + h, z, w, d, trim);
  const X = x + w, Z = z + d; let n = 0;
  for (let f = y + 0.75; f + 1.9 < y + h + 0.3; f += 3, n++) {
    if (style === 'hostel') {
      for (const [at, v] of [[z, -1], [Z, 1]]) for (let i = 0, k = Math.floor((w - 1.4) / 2.6); i < k; i++) { const u = x + (w - k * 2.6) / 2 + i * 2.6, q = t => v > 0 ? at : at - t; deco(u + 0.5, f + 0.15, q(0.05), 1.6, 1.5, 0.05, C.glass); deco(u + 0.4, f + 1.65, q(0.4), 1.8, 0.1, 0.4, trim);
        if ((i + n) % 2 === 0 && f > 4) { deco(u + 0.2, f - 0.75, q(0.95), 2.2, 0.14, 0.95, trim); deco(u + 0.2, f + 0.2, v > 0 ? at + 0.88 : at - 0.95, 2.2, 0.07, 0.07, C.dark); for (let j = 0; j < 6; j++) deco(u + 0.24 + j * 0.42, f - 0.62, v > 0 ? at + 0.89 : at - 0.94, 0.04, 0.84, 0.04, C.dark); if ((i * 3 + n * 5) % 4 === 0) deco(u + 0.5, f - 0.35, v > 0 ? at + 0.95 : at - 0.99, 0.7, 0.55, 0.04, BOOKS[(i + n * 2) % 6]); }
        else if ((i * 2 + n) % 3 === 0) { deco(u + 0.9, f - 0.55, q(0.4), 0.8, 0.5, 0.4, 0xe6e8ea); deco(u + 1, f - 0.48, v > 0 ? at + 0.4 : at - 0.42, 0.45, 0.36, 0.02, 0x5b6270); } }
      for (const [at, v] of [[x, -1], [X, 1]]) for (let q = z + 1.4; q + 1.6 < Z; q += 2.8) { deco(v > 0 ? at : at - 0.05, f + 0.15, q, 0.05, 1.5, 1.6, C.glass); deco(v > 0 ? at : at - 0.35, f + 1.65, q - 0.1, 0.35, 0.1, 1.8, trim); }
      deco(x - 0.06, f - 0.78, z - 0.06, w + 0.12, 0.16, d + 0.12, trim); continue;
    }
    const g = style === 'curtain' ? 2.45 : 1.65, b = style === 'curtain' ? f - 0.45 : f;
    deco(x + 0.6, b, z - 0.06, w - 1.2, g, 0.06, C.glass); deco(x + 0.6, b, Z, w - 1.2, g, 0.06, C.glass); deco(x - 0.06, b, z + 0.6, 0.06, g, d - 1.2, C.glass); deco(X, b, z + 0.6, 0.06, g, d - 1.2, C.glass);
    if (style === 'band') { for (const a of [z - 0.5, Z]) deco(x + 0.4, f + 1.68, a, w - 0.8, 0.12, 0.5, trim); for (const a of [x - 0.5, X]) deco(a, f + 1.68, z + 0.4, 0.5, 0.12, d - 0.8, trim); }
    else for (const [a, e, l, m] of [[x, z - 0.12, w, 0.12], [x, Z, w, 0.12], [x - 0.12, z, 0.12, d], [X, z, 0.12, d]]) deco(a, b + g, e, l, 0.14, m, C.white);
  }
}
// Smaller block or hostel: a furnished ground floor with a way in and a way out, closed storeys above.
function block(x, z, w, d, levels, name, short, c, north, style = 'hostel', unit = style === 'hostel' ? 'bed' : 'desk') {
  const X = x + w, Z = z + d, h = Math.max(4.5, Math.min(12, levels) * 3), gap = (a, b) => { if (b - a >= 9) return doors(a, b); const m = a + Math.floor((b - a - 2) / 2); return [[m, m + 2, 0, 3]]; };
  const D = { n: gap(x, X), s: gap(x, X), w: d >= 7 ? gap(z, Z) : [], e: d >= 7 ? gap(z, Z) : [] };
  wall('x', x, X, z, 0, 4, D.n, c); wall('x', x, X, Z - 1, 0, 4, D.s, c); wall('z', z + 1, Z - 1, x, 0, 4, D.w, c); wall('z', z + 1, Z - 1, X - 1, 0, 4, D.e, c); flat(x, z, w, d, C.floor, 0.03);
  corners(x, 0, z, w, 4, d, C.white); entrances(x, z, X, Z, D, c, C.white, north ? 'n' : 's'); mass(x, 4, z, w, h - 4, d, c, C.white, style); zone(name, short, x, z, w, d);
  for (const u of [x + 1, X - 3]) for (const v of [z + 1, Z - 2]) if (w >= 7 && d >= 5 && (u + 2 <= D.n[0][0] || u >= D.n[0][1]) && (!D.w.length || v + 1 <= D.w[0][0] || v >= D.w[0][1])) UNITS[unit](u, 0, v);
  for (let i = x + 1.5; i < X - 1.6; i += 3) deco(i, 3.93, z + d / 2 - 0.15, 1.2, 0.06, 0.3, 0xfffbe6);
  const Y = north ? z : Z, v = north ? -1 : 1; signs.push({ t: name, x: x + w / 2, y: 4.15, z: Y + v * 0.16, ry: north ? Math.PI : 0, w: Math.min(w - 0.6, name.length * 0.62 + 1.5) });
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
export const REAL = { MAIN: [-446, 84], LIB: [-341, 75], SMV: [-246, 86], GDN: [-559, 7], ANNA: [-469, 0], CDMM: [-546, 92], TT: [-53, -73], SJT: [426, -106], PRP: [670, -110], MGB: [860, -231], FOODYS: [-180, 112], 'JR BLOCK': [142, -119], 'IDA SCUDDER': [221, -100], 'SUU KYI': [308, -106], 'MOTHER TERESA': [74, -106], RUBY: [546, -137], LAKE: [56, 51], WOODYS: [-274, -15], 'SJT GROUND': [357, 55], 'KC GROUND': [-330, 196], GREENOS: [-173, 67], 'LH A': [-196, 185], 'LH B': [-199, 231], 'LH G': [-35, 218], 'LH H': [-56, 267], 'LH J': [-88, 203], 'MH A': [-293, -343], 'MH C': [-198, -334], 'MH D': [-129, -329], 'MH E': [-22, -330], 'MH G': [-28, -378], 'MH H': [-280, -266], 'MH J': [-199, -261], 'MH K': [156, -255], 'MH L': [295, -278], 'MH M': [454, -317], 'MH R': [355, -368], GATE: [-443, 181], FOUNTAIN: [-441, 150], 'INDOOR STADIUM': [-88, -233], HEALTH: [-581, 55], 'MH B': [-271, -502], 'MH F': [-179, -443], 'MH D ANNEXE': [-125, -373], 'MH N': [448, -561], 'MH P': [467, -437], 'MH Q': [382, -434], 'MH S': [619, -462], 'MH T': [629, -532], CHILLOUT: [509, -387], 'B ANNEXE': [-285, -547] };
export const CENTRE = { x: -18.5, y: 0, z: 7.5 }, GATE = { x: -84.5, z: 31 };
const X0 = SIZE.x0, X1 = SIZE.x1, Z0 = SIZE.z0, Z1 = SIZE.z1;
flat(X0, Z0, X1 - X0, Z1 - Z0, C.grass, 0);

/* roads, from the map's own lines */
const road = (w, ...p) => roads.push({ w, c: C.road, p }), lane = (w, ...p) => roads.push({ w, c: C.path, p });
lane(1.6, [-61, 31], [-58, 28], [-58, 16]); lane(1.6, [-28, 12], [-32, 20], [-32.5, 34]); lane(1.8, [-15, 38], [-20.7, 39], [-20.7, 49], [-26, 47.5]); lane(1.6, [-67, -30], [-67.5, -8], [-66, 0]); lane(1.6, [34, 8], [27.5, 15.5], [-4, 29.5], [-21, 35], [-32, 34]); // lake walk
road(2.6, [-95, 30.6], [-35, 32]); road(2.6, [-95, 15], [-83, 15], [-57, 15], [-45, 14.5], [-34.5, 14.2]); road(1.8, [-96, 1], [-96, 41]); road(2.2, [-75, 6], [-75, 31]); // King, Fleming, Chandra, Venky
road(2.6, [-34, -10], [-34, 9], [-35, 52], [-36, 57]); road(2, [-41.7, -9], [-44, -3], [-44, 14]); road(2.6, [-34, -10], [-32, -11.6], [18, -19], [67, -26.5], [122, -42], [141, -42]); road(2.6, [-34, -10], [-41.8, -9], [-41.8, -21], [-44, -26.5], [-53, -27.5], [-73, -30]); // Naipaul, Amrtya Sen, Jimmy Carter, Main Subway, Lee
road(2.2, [-72, -43.4], [-44, -42.5], [-35.2, -40.7], [7.3, -39.4], [39, -44.6], [62.4, -48.3]); road(2.6, [71, -5], [70.5, 2], [61, 57]); road(2.6, [70.5, 1.4], [91, -1], [115.5, 0], [117, -24], [117, -40]); road(2.6, [63.5, 41], [86, 41], [86, 31.5], [88, 29], [108, 29], [112, 27], [115.5, 16], [115.5, 0]); road(1.8, [70, -27.2], [71, -5]);
road(2.6, [102.5, -61.6], [80.6, -62], [80, -49], [81.6, -43.4], [84.8, -29.2], [89, -9.1], [91, -1]); // from S and T blocks through the PRP/SJT subway to Pearl Research Park
road(2, [102, -61.6], [102, -92]); road(1.6, [80, -62], [70.6, -62.3]); road(1.6, [70.6, -91.5], [70.2, -62.3], [70.6, -50.3], [71.6, -41], [70.8, -39], [57.7, -37.2], [55.5, -47]); road(2, [62.8, -78], [62.5, -57.7], [62.4, -48.3]); road(1.4, [44, -49], [44, -57.8], [62.5, -57.8]); // round M, N, P, Q and R blocks; Crick Avenue
road(2.2, [-73.6, -21.4], [-72.7, -29.9], [-71.8, -43.4], [-70.2, -60.6], [-69, -74.2], [-67.6, -89.7], [-67.2, -94]); road(2, [-70.2, -60.6], [-47, -59.4], [-31.6, -60.3], [-4.3, -61.9], [4.3, -61.8], [7.5, -59.3], [8.2, -53], [7.3, -39.4]); // Planck, Kissinger, Anwar Sadat
road(1.4, [-69, -74.2], [-65.5, -71.9], [-48.4, -71.2], [-31.1, -70.3]); road(1, [-31.4, -60.3], [-31.2, -70.3]); road(1.2, [-24.6, -60.8], [-24.8, -50], [-25.1, -40.2]); road(1.4, [-71, -54], [-57, -53.6]); road(1.4, [-64.2, -29.6], [-64.2, -43]); road(1.4, [-38.4, -29.6], [-37.8, -41]); // Baltimore, Bardeen, Compton, Lehn
road(2, [-94, 31], [-91, 35.5], [-88, 37], [-85, 37.3], [-81, 37], [-78, 35], [-75, 31.4]); road(2.4, [-85, 37.3], [-85, 44]); // the crescent round the Main Gate Fountain
road(4.5, [-118, 45], [-103, 44.6], [-85, 44], [-65, 50.5], [-32, 60]); // Katpadi road, outside the gate

/* the ground people can reach: everything beyond these walls is solid */
const out = (x0, z0, x1, z1) => hide(x0, 0, z0, x1 - x0, 40, z1 - z0), K = C.sand;
out(X0, 42, -78, Z1); out(-78, 48, -54, Z1); out(89, 33, X1, Z1); out(122, -17, X1, 33);
wall('x', X0, -89, 41, 0, 4, [], K); wall('x', -81, -78, 41, 0, 4, [], K); wall('z', 41, 48, -78, 0, 4, [], K); wall('x', -78, -54, 47, 0, 4, [], K); wall('z', 47, Z1, -54, 0, 4, [], K); wall('x', -53, 89, Z1 - 1, 0, 4, [], K); wall('z', 32, Z1, 88, 0, 4, [], K); wall('x', 88, 122, 32, 0, 4, [], K); wall('z', -18, 33, 121, 0, 4, [], K); wall('x', 122, X1, -18, 0, 4, [], K); wall('z', -52, -17, X1 - 1, 0, 4, [], K); wall('z', -13, 42, X0, 0, 4, [], K); wall('x', -78, 104, Z0, 0, 4, [], K); wall('z', Z0, -13, -78, 0, 4, [], K); wall('z', Z0, -45, 103, 0, 4, [], K);

/* the railway: an embankment you can climb, with the real subways running through it */
export const RAIL = [[-118, -8], [-96, -9.6], [-60, -12.8], [-21, -18], [10, -22.6], [34, -26.6], [65, -33.4], [98, -41.4], [142, -53]];
const along = (P, x) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0] || i === P.length - 1) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (x - a) / (c - a); } };
export const railZ = x => along(RAIL, x), RAILX = [X0 - 60, X1 + 60], RAIL_Y = 3.5; const rz = railZ;
const beam = (x0, x1, y, h, w, c, off = 0) => { const X = [x0, ...RAIL.map(p => p[0]).filter(x => x > x0 && x < x1), x1]; for (let i = 1; i < X.length; i++) beams.push({ x0: X[i - 1], z0: rz(X[i - 1]) + off, x1: X[i], z1: rz(X[i]) + off, y, h, w, c }); };
{ const cuts = [[-69, -65], [-44, -40], [-6, -2], [82, 86]], names = ['SOUVENIR SUBWAY', 'MAIN SUBWAY', 'TT SUBWAY', 'PRP / SJT SUBWAY'], cut = x => cuts.some(([a, b]) => x >= a && x < b), away = x => x < -78 || x >= 104, row = x => Math.round(rz(x + 0.5) - 2);
  for (let s = X0, x = X0; x < X1; x++) { const n = x + 1; if (n < X1 && row(n) === row(x) && cut(n) === cut(x) && away(n) === away(x)) continue; hide(s, cut(x) ? 3 : 0, row(x), n - s, cut(x) ? 0.5 : 3.5, 4); if (away(x)) out(s, Z0, n, row(x)); s = n; }
  let p = RAILX[0]; for (const [a, b] of [...cuts, [RAILX[1], RAILX[1]]]) { beam(p, a, 0, 3.5, 4.1, 0x9b8a72); if (b > a) beam(a, b, 3, 0.5, 4.1, 0x9b8a72); p = b; }
  cuts.forEach(([a, b], i) => { const m = (a + b) / 2; signs.push({ t: names[i], x: m, y: 3.28, z: rz(m) + 2.6, ry: 0, w: 3.8, h: 0.7 }, { t: names[i], x: m, y: 3.28, z: rz(m) - 2.6, ry: Math.PI, w: 3.8, h: 0.7 }); });
  for (const o of [-1.3, -0.5, 0.5, 1.3]) beam(...RAILX, 3.5, 0.13, 0.12, 0x5b6270, o); for (let x = X0 + 1; x < X1; x += 1.5) deco(x, 3.5, rz(x) - 1.7, 0.35, 0.05, 3.4, 0x6b5138);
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
const hall = o => { building(o); put(o.short, o.x, o.z, o.w, o.d); }, slabs = (x, z, w, d, l, name, short, c, north, style) => { block(x, z, w, d, l, name, short, c, north, style); put(short, x, z, w, d); };
hall({ x: -111, z: 2, w: 13, d: 13, c: C.brick, name: 'G.D. NAIDU BLOCK', short: 'GDN', levels: 1, inside: ['machine', 'machine'], face: 'se' });
slabs(-110, 16, 5, 5, 2, 'HEALTH CENTRE', 'HEALTH', C.white, false, 'band'); slabs(-107, 23, 10, 4, 3, 'CDMM BUILDING', 'CDMM', C.ochre, false, 'band');
hall({ x: -94, z: 3, w: 12, d: 10, c: C.rose, trim: C.cream, name: 'ANNA AUDITORIUM', short: 'ANNA', levels: 2, inside: ['seats', 'seats'], face: 'sw' });
hall({ x: -95, z: 17, w: 18, d: 12, c: C.cream, trim: C.brick, name: 'MAIN BUILDING', short: 'MAIN', levels: 3, inside: ['bench', 'desk'], face: 'sn' });
hall({ x: -73, z: 17, w: 12, d: 10, c: C.sand, trim: C.teal, name: 'E.V. PERIYAR LIBRARY', short: 'LIB', levels: 3, inside: ['books', 'books'], face: 'ns' });
hall({ x: -57, z: 17, w: 13, d: 12, c: C.white, trim: C.brick, name: 'SIR M. VISVESVARAYA BLOCK', short: 'SMV', levels: 2, inside: ['computer', 'bench'], face: 'ns' });
hall({ x: -30, z: -9, w: 21, d: 12, c: C.sky, trim: C.white, name: 'TECHNOLOGY TOWER', short: 'TT', levels: 7, style: 'curtain', inside: ['computer', 'computer'], face: 'sw' });
slabs(-8, -10, 5, 7, 4, 'TT ANNEXE', 'TT ANNEXE', C.sky, false, 'band'); slabs(-2, -13, 9, 6, 6, 'MOTHER TERESA BLOCK', 'MOTHER TERESA', C.rose); slabs(-2, -5, 11, 5, 1, "WOMEN'S INDOOR SPORTS", 'SPORTS', C.teal, false, 'band');
slabs(8, -15, 10, 7, 6, 'JHANSI RANI BLOCK', 'JR BLOCK', C.rose); slabs(22, -13, 7, 9, 6, 'IDA SCUDDER BLOCK', 'IDA SCUDDER', C.cream); slabs(30, -12, 6, 8, 6, "LADIES' HOSTEL", 'LH', C.sand); slabs(37, -16, 8, 12, 6, 'SUU KYI BLOCK', 'SUU KYI', C.sky);
hall({ x: 51, z: -18, w: 18, d: 18, c: C.cream, trim: C.ochre, name: 'SILVER JUBILEE TOWER', short: 'SJT', levels: 9, inside: ['bench', 'computer'], face: 'swe' });
slabs(73, -24, 11, 18, 8, 'RUBY TOWER', 'RUBY', 0xb8505a, false, 'curtain');
// Pearl Research Park is a ring of blocks; the middle one is open
hall({ x: 94, z: -17, w: 14, d: 13, c: C.ochre, trim: C.white, name: 'PEARL RESEARCH PARK', short: 'PRP', levels: 8, style: 'curtain', inside: ['lab', 'lab'], face: 'swne' });
slabs(90, -31, 7, 11, 8, 'PRP E BLOCK', 'PRP E', C.ochre, false, 'curtain'); slabs(106, -36, 8, 16, 8, 'PRP A BLOCK', 'PRP A', C.ochre, false, 'curtain'); slabs(110, -15, 4, 12, 8, 'PRP B', 'PRP B', C.ochre, false, 'curtain');
hall({ x: 125, z: -36, w: 15, d: 12, c: C.teal, trim: C.white, name: 'MAHATMA GANDHI BLOCK', short: 'MGB', levels: 4, inside: ['bench', 'desk'], face: 'nsw' });
// curved glass bay on Silver Jubilee Tower, after its curved footprint
round(60, 9, 0.4, 5, 20.6, C.glass, 5, { m: 'glass' }); for (let y = 9; y < 30; y += 3) round(60, y - 0.05, 0.4, 5.12, 0.3, C.ochre, 5.12); round(60, 29.6, 0.4, 5.2, 0.5, C.cream, 5.2);
// Foodys: an open pavilion; stairs lead to its roof
for (const [x, z] of [[-43, 23], [-38, 23], [-43, 28], [-38, 28]]) B(x, 0, z, 1, 4, 1, C.white); B(-43, 4, 23, 6, 0.5, 6, C.brick); flat(-43, 23, 6, 6, C.floor); B(-41, 0, 25, 2, 1, 2, C.wood); signs.push({ t: 'FOODYS', x: -40, y: 4.26, z: 29.08, ry: 0, w: 4, bg: '#7a1f12', h: 0.8 }, { t: 'FOODYS', x: -40, y: 4.26, z: 22.92, ry: Math.PI, w: 4, bg: '#7a1f12', h: 0.8 });
zone('Foodys', 'FOODYS', -43, 23, 6, 6); put('FOODYS', -43, 23, 6, 6);

/* courts and grounds */
const court = (n, s, x, z, w, d, c, hoops) => { flat(x, z, w, d, c); const L = 0.1, W = 0xffffff; for (const [a, b, e, f] of [[0.3, 0.3, w - 0.6, L], [0.3, d - 0.4, w - 0.6, L], [0.3, 0.3, L, d - 0.6], [w - 0.4, 0.3, L, d - 0.6], [0.3, d / 2, w - 0.6, L]]) flat(x + a, z + b, e, f, W); if (hoops) { hoop(x + w / 2, z + 0.15, 1); hoop(x + w / 2, z + d - 0.15, -1); } else { deco(x + 0.3, 0.25, z + d / 2, w - 0.6, 0.75, 0.05, 0xe9edf0); for (const q of [0.3, w - 0.3]) hide(x + q - 0.1, 0, z + d / 2 - 0.1, 0.2, 1.1, 0.2), round(x + q, 0, z + d / 2, 0.06, 1.1, C.dark); } zone(n, s, x, z, w, d); put(s, x, z, w, d); };
court('Anna Audi Tennis Court', 'TENNIS', -81, -5, 7, 6, 0x3f7fae); court('Anna Audi Basketball Court', 'BASKETBALL', -86, -5, 4, 6, 0xb9593c, 1); court('Anna Audi Volleyball Court', 'VOLLEYBALL', -94, -5, 7, 6, 0xd8bb84); court('Anna Audi Basketball Court', 'COURT', -81, 6, 4, 6, 0xb9593c, 1);
court('TT Basketball Court', 'TT COURT', -41, -4, 4, 6, 0xb9593c, 1); court('TT Volleyball Court', 'TT VOLLEY', -41, 5, 4, 6, 0xd8bb84); court("Men's Hostel Tennis Courts", 'MH TENNIS', -53, -25, 6, 6, 0x3f7fae); court("Men's Hostel Basketball Court", 'MH BASKET', -60, -25, 4, 6, 0xb9593c, 1); court("Men's Hostel Volleyball Court", 'MH VOLLEY', -65, -25, 4, 6, 0xd8bb84);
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
slabs(-50, 35, 12, 7, 7, "LADIES' HOSTEL A BLOCK", 'LH A', C.cream, true); slabs(-50, 44, 12, 7, 7, "LADIES' HOSTEL B BLOCK", 'LH B', C.rose); slabs(-30, 40, 7, 5, 7, 'LH J BLOCK', 'LH J', C.sky, true); slabs(-32, 47, 5, 6, 4, 'GUEST HOUSE', 'GUEST HOUSE', C.white, false, 'band'); slabs(-19, 40, 5, 9, 17, 'LH G BLOCK', 'LH G', C.sky, true); slabs(-25, 51, 9, 5, 17, 'LH H BLOCK', 'LH H', C.cream, true);
/* men's hostels, north of the railway */
const mh = (x, z, w, d, l, b, c, north) => slabs(x, z, w, d, l, `MEN'S HOSTEL ${b}`, 'MH ' + b, c, north), tower = (x, z, w, d, l, b, c, trim, face) => hall({ x, z, w, d, c, trim, name: `MEN'S HOSTEL ${b}`, short: 'MH ' + b, levels: l, style: 'hostel', inside: ['bed', 'bed'], face, room: false });
mh(-66, -52, 12, 6, 5, 'A', C.rose); mh(-65, -78, 17, 5, 5, 'B', C.cream); slabs(-61, -85, 5, 4, 3, 'B ANNEXE', 'B ANNEXE', C.cream); mh(-48, -51, 8, 7, 5, 'C', C.cream); mh(-38, -49, 11, 5, 5, 'D', C.sand); mh(-37, -58, 10, 7, 5, 'D ANNEXE', C.sand, true); mh(-22, -50, 14, 6, 5, 'E', C.cream); mh(-49, -69, 17, 7, 5, 'F', C.rose); mh(-23, -58, 16, 7, 6, 'G', C.sky, true);
mh(-62, -41, 9, 10, 10, 'H', C.cream); mh(-49, -40, 10, 10, 10, 'J', C.sky); mh(10, -37, 11, 7, 10, 'K', C.cream); mh(33, -42, 11, 8, 10, 'L', C.rose); mh(60, -47, 9, 7, 11, 'M', C.sky); mh(65, -78, 4, 27, 6, 'P', C.sand); mh(45, -56, 7, 7, 18, 'R', C.sand);
tower(57, -91, 12, 11, 11, 'N', C.cream, C.brick, 'se'); tower(45, -69, 15, 10, 14, 'Q', C.sky, C.white, 'sn'); tower(87, -74, 12, 10, 10, 'S', C.rose, C.white, 'sw'); tower(88, -86, 12, 10, 10, 'T', C.sand, C.white, 'sw');
slabs(-65, -94, 12, 5, 4, "MEN'S HOSTEL", 'MH', C.sand); slabs(-26, -69, 4, 7, 4, "MEN'S HOSTEL", 'MH 2', C.sand);
slabs(22, -41, 10, 7, 2, 'FOOD MALL', 'FOOD MALL', C.ochre, false, 'band'); slabs(-30, -34, 9, 7, 2, 'MH INDOOR STADIUM', 'INDOOR STADIUM', C.teal, false, 'band'); slabs(72, -61, 5, 9, 2, 'CHILLOUT', 'CHILLOUT', C.ochre, false, 'band');
water.push({ x0: 2, z0: -80, x1: 7, z1: -71, pool: true }); zone('MH Swimming Pool', 'POOL', 2, -80, 5, 9);

/* food stalls, at their mapped spots */
const stall = (n, ...a) => { kiosk(...a); put(n, a[0], a[1], a[2], a[3] + 1); };
stall('NESCAFE', -71, 10, 2, 2, 'NESCAFE', 0xb5232b, '#8a1218'); stall('APPLES', -61, 10, 2, 2, 'APPLES', 0x7fb356, '#7a1f12'); stall('AMUL', -43, 17, 2, 2, 'AMUL', 0xf4f1ea, '#1b4fa0'); stall('DC BAKERY', -32, 6, 2, 2, 'DC BAKERY', C.ochre); stall('FOOD COURT', -29, 5, 3, 3, 'FOOD COURT', C.rose); stall('FOOD COURT 2', -25, 7, 3, 2, 'FOOD COURT', C.teal); zone('Food Court', 'FOOD COURT', -32, 4, 11, 8); stall('FOOD PARK', -52, -33, 2, 2, 'FOOD PARK', C.ochre); stall('CHOTA DHOBI', -34, -33, 3, 3, 'CHOTA DHOBI', C.sky); stall('ONE FOOD WORLD', -70, -41, 3, 3, 'ONE FOOD', C.rose);
B(-69, 0, -27, 1, 1.5, 1, 0x8b8378); deco(-69.3, 1.5, -27.3, 1.6, 0.14, 1.6, C.sand); { const x = -68.5, z = -26.5, c = 0xd9cdb4; round(x, 1.6, z, 0.42, 1.5, c, 0.3); round(x, 3.1, z, 0.3, 0.12, c, 0.16); round(x, 3.2, z, 0.24, 0.5, c, 0.24, { dome: 1 }); round(x, 2.9, z + 0.22, 0.13, 0.42, 0xb8ada0, 0.2); signs.push({ t: 'TIRUVALLUVAR', x, y: 0.95, z: z + 0.54, ry: 0, w: 1, h: 0.3 }); put('STATUE', -69, -27, 1, 1); }

/* ways up on to the railway */
const climb = (x, south) => { const e = Math.round(rz(x + 6.5) - 2) + (south ? 4 : -2); for (let i = 0; i < 6; i++) B(x + i, 0, e, 1, 0.5 * (i + 1), 2, C.sand); B(x + 6, 0, e, 2, 3.5, 2, C.sand); put('RAMP', x, e, 8, 2); };
climb(-62, true); climb(45, true); climb(92, true); climb(-36, false); climb(48, false);

/* shuttles: on roads that run straight, and parked at Woodys. Never where something already stands. */
const bus = (x, z, a) => { const w = a === 'x' ? 6 : 2, d = a === 'x' ? 2 : 6; if (placed.some(b => b.x0 < x + w && b.x1 > x && b.z0 < z + d && b.z1 > z)) throw new Error('bus on ' + x + ',' + z); shuttle(x, z, a); put('BUS', x, z, w, d); };
bus(-72, 14, 'x'); bus(-36, 38, 'z'); bus(96, 28, 'x'); bus(85, 34, 'z'); bus(-64, 1, 'z'); bus(-59, 1, 'z'); bus(-49, 1, 'z');

/* parkour: a ladder up every building, and rope lines between roofs that stand near each other. Nothing is moved to make room for them. */
const inBox = (x0, y0, z0, x1, y1, z1, b) => b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0 && b.z0 < z1 && b.z1 > z0, blocked = (...q) => boxes.some(b => b.solid && inBox(...q, b));
for (const t of tops) { const w = t.x1 - t.x0, spots = []; for (const [fz, nz] of [[t.z1, 1], [t.z0, -1]]) for (const x of [t.x1 - 0.5, t.x0 + 0.5]) spots.push({ x, z: fz, nx: 0, nz }); for (const [fx, nx] of [[t.x1, 1], [t.x0, -1]]) for (const z of [t.z1 - 0.5, t.z0 + 0.5]) spots.push({ x: fx, z, nx, nz: 0 });
  const l = spots.find(s => { const x = s.x + s.nx * 0.65, z = s.z + s.nz * 0.65; return !blocked(x - 0.6, 0.1, z - 0.6, x + 0.6, t.y + 2, z + 0.6) && !water.some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) && x > X0 + 2 && x < X1 - 2; }); if (!l) throw new Error('no room for a ladder at ' + t.x0 + ',' + t.z0 + ' ' + w);
  l.y = t.y; ladders.push(l); t.ladder = l; const a = l.nx ? [0, 0.24] : [0.24, 0], px = l.x + l.nx * 0.16, pz = l.z + l.nz * 0.16; for (const s of [-1, 1]) deco(px + a[0] * s - 0.035, 0, pz + a[1] * s - 0.035, 0.07, t.y + 0.9, 0.07, 0xf7c948); for (let y = 0.4; y < t.y + 0.8; y += 0.5) deco(px - (a[0] || 0.03), y, pz - (a[1] || 0.03), 2 * (a[0] || 0.03), 0.06, 2 * (a[1] || 0.03), 0xf7c948);
  put('LADDER', l.x + l.nx * 0.5 - 0.5, l.z + l.nz * 0.5 - 0.5, 1, 1); }
{ const near = (a0, a1, b0, b1) => a1 <= b0 ? [a1, b0] : b1 <= a0 ? [a0, b1] : [(Math.max(a0, b0) + Math.min(a1, b1)) / 2, (Math.max(a0, b0) + Math.min(a1, b1)) / 2], pairs = [], I = 0.6, root = tops.map((_, i) => i), find = i => root[i] === i ? i : root[i] = find(root[i]), count = tops.map(() => 0);
  const make = (A, B) => { const [ax, bx] = near(A.x0 + I, A.x1 - I, B.x0 + I, B.x1 - I), [az, bz] = near(A.z0 + I, A.z1 - I, B.z0 + I, B.z1 - I), q = Math.hypot(bx - ax, bz - az); if (q < 2) return null;
    const end = (T, x, z) => { const cx = (T.x0 + T.x1) / 2, cz = (T.z0 + T.z1) / 2; for (const k of [0.8, 1, 1.4, 1.8]) for (const [ux, uz] of [[Math.sign(cx - x), 0], [0, Math.sign(cz - z)], [Math.sign(cx - x), Math.sign(cz - z)]]) { const X = x + ux * k, Z = z + uz * k; if (X > T.x0 + 0.45 && X < T.x1 - 0.45 && Z > T.z0 + 0.45 && Z < T.z1 - 0.45 && !blocked(X - 0.45, T.y + 0.05, Z - 0.45, X + 0.45, T.y + 1.7, Z + 0.45) && Math.hypot(X - T.ladder.x, Z - T.ladder.z) > 0.9) return { x: X, y: T.y, z: Z }; } return null; }, la = end(A, ax, az), lb = end(B, bx, bz); if (!la || !lb) return null;
    const a = { x: ax, y: A.y + 2.3, z: az }, b = { x: bx, y: B.y + 2.3, z: bz }; for (let i = 1, n = Math.ceil(q); i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, y = a.y + (b.y - a.y) * t, z = az + (bz - az) * t; if (tops.some(T => T !== A && T !== B && inBox(x - 0.5, y - 2, z - 0.5, x + 0.5, y + 0.2, z + 0.5, { ...T, y0: 0, y1: T.y + 2.3 })) || Math.abs(z - rz(x)) < 2.6 && y - 2 < 8.2) return null; } return { a, b, la, lb, q }; };
  for (let i = 0; i < tops.length; i++) for (let j = 0; j < i; j++) { const l = make(tops[i], tops[j]); if (l && l.q < 48 && Math.abs(l.a.y - l.b.y) < l.q * 1.3 + 4) pairs.push([l.q + Math.abs(l.a.y - l.b.y) * 0.3, i, j, l]); } pairs.sort((a, b) => a[0] - b[0]);
  for (const [s, i, j, l] of pairs) { const joined = find(i) === find(j); if (joined && (s > 20 || count[i] > 2 || count[j] > 2)) continue; if (lines.some(m => [m.a, m.b].some(p => [l.a, l.b].some(q => Math.hypot(p.x - q.x, p.z - q.z) < 1.3 && Math.abs(p.y - q.y) < 3)))) { if (joined) continue; } root[find(i)] = find(j); count[i]++; count[j]++; lines.push(l); for (const p of [l.a, l.b]) { round(p.x, p.y - 2.3, p.z, 0.09, 2.45, 0xd8412f, 0.07); round(p.x, p.y + 0.1, p.z, 0.16, 0.16, 0xf7c948, 0.16); } } }

/* cover, trees and street furniture fill the gaps. Same seed every time, so everyone has the same campus. */
let seed = 20261; const rand = (a, b) => (seed = seed * 16807 % 2147483647, a + seed / 2147483647 * (b - a)), int = (a, b) => Math.floor(rand(a, b));
const AREAS = [[-116, -4, -36, 40, 46], [-74, 33, -56, 45, 7], [-52, 32, 0, 56, 14], [-34, -8, 34, 38, 22], [34, 2, 64, 56, 22], [66, 3, 120, 31, 22], [64, 32, 87, 55, 9], [18, -18, 120, 0, 14], [118, -40, 140, -20, 6], [-75, -44, 0, -20, 24], [0, -56, 82, -28, 24], [-76, -94, -20, -44, 26], [-20, -94, 42, -56, 24], [42, -94, 101, -56, 20]];
const scatter = (n, w, d, pad, make) => { for (const [a, b, c, e, q] of AREAS) for (let i = 0, k = 0; i < q * n && k < 60 * q; k++) { const x = int(a, c), z = int(b, e); if (!clear(x, z, w, d, pad)) continue; make(x, z); i++; } };
scatter(0.42, 2, 2, 1.1, (x, z) => { crate(x, z, 2 + int(0, 2)); put('CRATES', x, z, 2, 2); });
scatter(0.2, 5, 1, 1.1, (x, z) => { hedge(x, z, 5, 1); put('HEDGE', x, z, 5, 1); }); scatter(0.12, 1, 5, 1.1, (x, z) => { hedge(x, z, 1, 5); put('HEDGE', x, z, 1, 5); });
for (const [x, z] of [[-91, 34], [-88.5, 34], [-80, 34], [-78, 33], [-94, 38], [-79, 39]]) if (clear(x - 0.3, z - 0.3, 0.6, 0.6, 0.2)) { tree(x, z, 1, true); put('PALM', x - 0.3, z - 0.3, 0.6, 0.6); }
scatter(0.62, 1, 1, 1.05, (x, z) => { const near = water.some(w => x > w.x0 - 5 && x < w.x1 + 5 && Math.abs(z - w.z0) < 5); tree(x + 0.5, z + 0.5, rand(0.95, 1.35), near ? rand(0, 1) < 0.6 : rand(0, 1) < 0.12); put('TREE', x, z, 1, 1); });
scatter(0.2, 2, 1, 1.05, (x, z) => { bench(x, z); put('BENCH', x, z, 2, 1); });
for (const r of roads.slice(5, -1)) for (let i = 1; i < r.p.length; i++) { const [a, b] = r.p[i - 1], [c, d] = r.p[i], l = Math.hypot(c - a, d - b), ux = (c - a) / l, uz = (d - b) / l; for (let t = 5; t < l; t += 13) { const o = r.w / 2 + 0.75, x = a + ux * t - uz * o, z = b + uz * t + ux * o; if (clear(x - 0.12, z - 0.12, 0.24, 0.24, 0.5)) { lamp(x, z, uz > 0.5 || uz < -0.5 ? Math.sign(uz) || 1 : 1); put('LAMP', x - 0.12, z - 0.12, 0.24, 0.24); } } }
for (const [x, z] of [[-76.5, 16.6], [-45, 31], [-24, 11], [70, 5], [-37, -28], [92, 2]]) if (clear(x - 0.4, z - 0.4, 1.4, 0.8, 0.3)) { bin(x, z); put('BIN', x - 0.4, z - 0.4, 1.4, 0.8); }
for (const [x, z, n] of [[-56, 11, 6], [-53, -42.5, 5], [12, -28.6, 5], [70.5, -1.5, 0]]) for (let i = 0; i < n; i++) props.push({ t: 'bike', x: x + i * 0.75, z, ry: 0.25, c: BOOKS[i % 6] });
scatter(0.1, 1, 1, 0.6, (x, z) => { const t = ['coffee', 'nade', 'ammo'][pickups.length % 3]; pickups.push({ x: x + 0.5, y: 0, z: z + 0.5, t }); put('PICKUP', x, z, 1, 1); });
for (const [x, t] of [[-30.5, 'nade'], [30.5, 'ammo'], [94.5, 'nade']]) pickups.push({ x, y: 3.5, z: Math.round(rz(x)) + 0.5, t }); // on top of the railway
zebras.push({ x: -86.5, z: 30, w: 4, d: 1.4 }, { x: -52, z: 14.2, w: 4, d: 1.4 });
for (const [x, z] of [[-112, 48], [-104, 51], [-96, 49], [-74, 54], [-62, 56], [96, 38], [106, 44], [118, 37], [130, 45], [128, -6], [134, 6], [127, 18], [137, 26], [-100, -30], [-90, -22], [-108, -20], [-86, -44], [-96, -50], [112, -56], [120, -66], [132, -60]]) trees.push({ x, z, s: 1.3, palm: false });
