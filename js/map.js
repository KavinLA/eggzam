// The campus. Units are metres in the game; x runs west to east, z runs north to south.
// Everything solid is an axis-aligned box on whole-metre lines, so bots can path on a 1 m grid.
export const SIZE = { x0: -76, x1: 76, z0: -50, z1: 46 };

const C = { cream: 0xf3e6c8, brick: 0xb5523b, white: 0xf4f1ea, sand: 0xdcc08e, glass: 0x4f8fb0, dark: 0x3b4252, road: 0x6d7079, path: 0xd9c7a3,
  grass: 0x7fb356, floor: 0xc9b79a, wood: 0xa8713f, crate: 0xc98f4e, track: 0xc4593f, water: 0x4aa8c9, teal: 0x2f8f83, ochre: 0xe0a23a, rose: 0xd98a86, sky: 0x9fc3d6, bus: 0xf2f2ee };

export const boxes = [];   // {x0,y0,z0,x1,y1,z1,c,solid}
export const signs = [];   // {t,x,y,z,ry,w,bg}
export const trees = [];   // {x,z,s,palm}
export const zones = [];   // named places: {n,s,x0,z0,x1,z1}
export const water = [];   // rectangles that slow you down
export const rounds = [];  // cylinders and domes, drawn only: {x,y,z,r0 (bottom),r1 (top),h,c,m,dome,axis}
export const props = [];   // small models drawn by scene.js: {t,x,z,ry,c}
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
  lab(x, y, z) { B(x, y, z, 2, 1, 1, 0xf1f4f5); deco(x - 0.02, y + 0.94, z - 0.02, 2.04, 0.07, 1.04, 0x39414f); for (const [o, c] of [[0.35, 0x57c26a], [0.75, 0x3f8fe0], [1.5, 0xe2503a]]) { round(x + o, y + 1.01, z + 0.5, 0.12, 0.22, c, 0.03); round(x + o, y + 1.23, z + 0.5, 0.035, 0.1, 0xdff5ff); } },
};
// Walk-in building: hall on the ground floor, windowed first floor reached by stairs, closed storeys above.
// levels: storeys on the real building (OpenStreetMap); inside: [ground floor, first floor] unit names.
function building(o) {
  const { x, z, w, d, c, trim = C.white, name, short, face = 's', levels = 2, style = 'band', inside = ['desk', 'desk'] } = o, X = x + w, Z = z + d, h = 9 + Math.max(0, levels - 2) * 3;
  const D = { n: [[X - 3, X - 1, 0, 3]], s: doors(x, X), w: doors(z, Z), e: doors(z, Z) };
  wall('x', x, X, z, 0, 4, D.n, c); wall('x', x, X, Z - 1, 0, 4, D.s, c); wall('z', z + 1, Z - 1, x, 0, 4, D.w, c); wall('z', z + 1, Z - 1, X - 1, 0, 4, D.e, c);
  flat(x, z, w, d, C.floor, 0.03);
  // plinth, skirting inside, door frames and canopies
  for (const [ax, a, b, at, out, k] of [['x', x, X, z, -0.07, 'n'], ['x', x, X, Z, 0.07, 's'], ['z', z, Z, x, -0.07, 'w'], ['z', z, Z, X, 0.07, 'e']]) {
    strip(ax, a, b, at, out, 0, 0.45, D[k], 0x8b8378); strip(ax, a + 1, b - 1, at - Math.sign(out) * 1, -out * 0.6, 0, 1.1, D[k], trim === C.white ? 0xc9d3d8 : trim);
    for (const [f, t] of D[k]) { const v = Math.sign(out), P = (u, y, l, hh, dd, cc) => ax === 'x' ? deco(u, y, v > 0 ? at : at - dd, l, hh, dd, cc) : deco(v > 0 ? at : at - dd, y, u, dd, hh, l, cc); P(f - 0.2, 0, 0.2, 3.2, 0.12, C.dark); P(t, 0, 0.2, 3.2, 0.12, C.dark); P(f, 3, t - f, 0.2, 0.12, C.dark); P(f - 0.7, 3.25, t - f + 1.4, 0.16, 1.5, trim); P(f - 0.7, 3.41, t - f + 1.4, 0.1, 0.12, c); P(f - 0.3, 0.002, t - f + 0.6, 0.06, 1.1, 0xb8ada0); }
  }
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
  classrooms.push({ n: short, x: Math.round(mx) + 0.5, y: 0, z: Math.round(mz) + 1.5, r: 5 });
  pickups.push({ x: X - 2.5, y: 4.5, z: Z - 2.5, t: 'ammo' });
}
function corners(x, y, z, w, h, d, c) { for (const [a, b] of [[x, z], [x + w, z], [x, z + d], [x + w, z + d]]) deco(a - (a > x ? 0.45 : 0.13), y, b - (b > z ? 0.45 : 0.13), 0.58, h, 0.58, c); }
function roof(x, y, z, w, d, trim) { // parapet, water tanks, stair head, air conditioners
  for (const [a, b, l, m] of [[x - 0.15, z - 0.15, w + 0.3, 0.35], [x - 0.15, z + d - 0.2, w + 0.3, 0.35], [x - 0.15, z, 0.35, d], [x + w - 0.2, z, 0.35, d]]) deco(a, y - 0.3, b, l, 1.1, m, trim);
  deco(x + 2, y, z + 2, 3.2, 2.2, 3, 0xe9e2d2); deco(x + 1.8, y + 2.2, z + 1.8, 3.6, 0.18, 3.4, trim); for (let i = 0; i < 2; i++) { round(x + w - 2.4, y + 0.3, z + 2.2 + i * 2.6, 0.95, 1.5, 0x2a2d33, 0.95); round(x + w - 2.4, y + 1.8, z + 2.2 + i * 2.6, 0.95, 0.35, 0x2a2d33, 0.4); }
  for (let i = 0; i < 3; i++) { deco(x + 2 + i * 1.7, y, z + d - 2.4, 1.1, 0.9, 0.9, 0xd9dde3); deco(x + 2.2 + i * 1.7, y + 0.15, z + d - 1.5, 0.7, 0.6, 0.03, 0x5b6270); }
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
function block(x, z, w, d, levels, name, short, c, north, style = 'hostel') { // solid building, sign on the south (or north) face
  const Z = north ? z : z + d, v = north ? -1 : 1, m = x + w / 2;
  mass(x, 0, z, w, Math.min(12, levels) * 3, d, c, C.white, style); zone(name, short, x, z, w, d);
  strip('x', x, x + w, Z, v * 0.07, 0, 0.45, [[m - 1.2, m + 1.2]], 0x8b8378); deco(m - 1.2, 0, v > 0 ? Z : Z - 0.12, 2.4, 2.5, 0.12, 0x6a3f22); deco(m - 0.03, 0, v > 0 ? Z + 0.1 : Z - 0.15, 0.06, 2.5, 0.05, C.dark); deco(m - 2, 2.55, v > 0 ? Z : Z - 1.3, 4, 0.15, 1.3, C.white);
  signs.push({ t: name, x: m, y: 3.3, z: Z + v * 0.45, ry: north ? Math.PI : 0, w: Math.min(w - 1, name.length * 0.62 + 1.5) });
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
   Positions follow OpenStreetMap (data (c) OpenStreetMap contributors, ODbL): who stands next to whom, which side of the
   railway and of the lake. Distances are squeezed to about a tenth so a fight is never far away. PLAN.md lists what was moved. */
export const CENTRE = { x: 7.5, y: 0, z: -2.5 };
const X0 = SIZE.x0, X1 = SIZE.x1, Z0 = SIZE.z0, Z1 = SIZE.z1;
flat(X0, Z0, X1 - X0, Z1 - Z0, C.grass, 0);
// roads: Fleming Road, King Road, Jimmy Carter Road, Naipaul Avenue, the gate road and Dr Bawendi Road
flat(-76, 7, 88, 4, C.road); flat(-61, 25, 72, 3, C.road); flat(-24, -29, 100, 5, C.road); flat(-3, -24, 4, 52, C.road); flat(-49, 24, 5, 22, C.road); flat(55, -24, 3, 60, C.road); flat(-61, -10, 3, 38, C.path);
for (let x = -74; x < 10; x += 5) flat(x, 8.9, 2, 0.2, 0xf5f0dc); for (let x = -22; x < 74; x += 5) flat(x, -26.6, 2, 0.2, 0xf5f0dc);
wall('x', X0, X1, Z1 - 1, 0, 5, [], C.sand); wall('x', X0, X1, Z0, 0, 5, [], C.sand); wall('z', Z0 + 1, Z1 - 1, X0, 0, 5, [], C.sand); wall('z', Z0 + 1, Z1 - 1, X1 - 1, 0, 5, [], C.sand);

// west: gate, main building, G.D. Naidu, CDMM, auditorium, courts, library
B(-52, 0, 40, 2, 7, 2, C.brick); B(-43, 0, 40, 2, 7, 2, C.brick); B(-52, 7, 40, 11, 2, 2, C.cream);
signs.push({ t: 'VELLORE INSTITUTE OF TECHNOLOGY', x: -46.5, y: 8, z: 39.93, ry: Math.PI, w: 10 }, { t: 'VELLORE INSTITUTE OF TECHNOLOGY', x: -46.5, y: 8, z: 42.07, ry: 0, w: 10 });
zone('Main Gate', 'GATE', -54, 38, 15, 7); fountain(-46.5, 34.5, 1.5);
building({ x: -58, z: 12, w: 20, d: 12, c: C.cream, trim: C.brick, name: 'MAIN BUILDING', short: 'MAIN', levels: 3, inside: ['bench', 'desk'], face: 'sn' });
building({ x: -74, z: -6, w: 13, d: 12, c: C.brick, name: 'G.D. NAIDU BLOCK', short: 'GDN', levels: 1, inside: ['machine', 'machine'], face: 'se' });
building({ x: -57, z: -7, w: 14, d: 13, c: C.rose, trim: C.cream, name: 'ANNA AUDITORIUM', short: 'ANNA', levels: 2, inside: ['seats', 'seats'], face: 'sn' });
block(-74, 13, 11, 8, 3, 'CDMM BUILDING', 'CDMM', C.ochre, false, 'band');
flat(-41, -8, 7, 13, 0x3f7fae); flat(-33, -8, 7, 13, 0xb9593c); // Anna Audi tennis and basketball courts
for (const [x, w] of [[-41, 7], [-33, 7]]) { flat(x + 0.4, -7.6, w - 0.8, 0.12, 0xffffff); flat(x + 0.4, 4.5, w - 0.8, 0.12, 0xffffff); flat(x + 0.4, -7.6, 0.12, 12.2, 0xffffff); flat(x + w - 0.5, -7.6, 0.12, 12.2, 0xffffff); flat(x + 0.4, -1.6, w - 0.8, 0.12, 0xffffff); }
B(-40, 0, -2, 5, 1, 0.2, C.white); hoop(-29.5, -8.6, 1); hoop(-29.5, 5.6, -1); zone('Anna Audi Courts', 'COURTS', -41, -8, 15, 13);
building({ x: -36, z: 12, w: 14, d: 12, c: C.sand, trim: C.teal, name: 'E.V. PERIYAR LIBRARY', short: 'LIB', levels: 3, inside: ['books', 'books'], face: 'ns' });
flat(-38, 30, 20, 13, 0x8fbf5c); zone('Kalpana Chawla Ground', 'KC GROUND', -38, 30, 20, 13);

// middle: SMV, Foodys, food court, Technology Tower, lake
building({ x: -19, z: 12, w: 15, d: 12, c: C.white, trim: C.brick, name: 'SIR M. VISVESVARAYA BLOCK', short: 'SMV', levels: 2, inside: ['computer', 'bench'], face: 'ns' });
flat(-21, -9, 15, 13, 0x8b8f98); for (let i = 0; i < 6; i++) flat(-20 + i * 2.5, -8.5, 0.12, 4, 0xffffff); zone('Woodys', 'WOODYS', -21, -9, 15, 13);
building({ x: 2, z: -23, w: 17, d: 14, c: C.sky, trim: C.white, name: 'TECHNOLOGY TOWER', short: 'TT', levels: 7, style: 'curtain', inside: ['computer', 'computer'], face: 'sw' });
for (const [x, z] of [[2, 14], [11, 14], [2, 23], [11, 23]]) B(x, 0, z, 1, 4, 1, C.white); // Foodys pavilion; stairs lead to its roof
B(1, 4, 13, 12, 0.5, 12, C.brick); flat(1, 13, 12, 12, C.floor); for (const [x, z] of [[4, 16], [8, 16], [4, 20], [8, 20]]) B(x, 0, z, 2, 1, 2, C.wood);
for (let i = 0; i < 8; i++) B(13, 0, 13 + i, 2, 0.5 * (i + 1), 1, C.sand); B(13, 0, 21, 2, 4.5, 2, C.sand); signs.push({ t: 'FOODYS', x: 7, y: 4.26, z: 12.94, ry: Math.PI, w: 5, bg: '#7a1f12' });
zone('Foodys', 'FOODYS', 1, 13, 12, 12); classrooms.push({ n: 'FOODYS', x: 7.5, y: 0, z: 19.5, r: 5 });
for (const [x, z, c] of [[12, -6, C.ochre], [15, -1, C.rose], [11, 3, C.teal]]) kiosk(x, z, 3, 3, c === C.ochre ? 'DC BAKERY' : 'FOOD COURT', c); zone('Food Court', 'FOOD COURT', 9, -8, 10, 15);
for (const [x, z, w, d] of [[17, 8, 9, 18], [26, 4, 13, 16]]) { water.push({ x0: x, z0: z, x1: x + w, z1: z + d }); flat(x, z, w, d, C.water); }
for (const [x, z, w, d] of [[16, 9, 1, 6], [16, 18, 1, 7], [18, 26, 7, 1], [28, 3, 9, 1], [27, 20, 5, 1], [39, 6, 1, 5]]) B(x, 0, z, w, 0.5, d, C.sand); zone('VIT Lake', 'LAKE', 16, 3, 24, 24);

// east: women's hostels, Silver Jubilee Tower and its ground, Pearl Research Park, Mahatma Gandhi Block
block(22, -23, 11, 10, 5, 'JHANSI RANI BLOCK', 'JR BLOCK', C.rose);
building({ x: 36, z: -23, w: 17, d: 18, c: C.cream, trim: C.ochre, name: 'SILVER JUBILEE TOWER', short: 'SJT', levels: 9, inside: ['bench', 'computer'], face: 'sw' });
flat(41, 0, 13, 26, 0x9cc765); flat(47, 7, 1.5, 11, 0xd8bb84); flat(46, 8, 3.5, 0.12, 0xffffff); flat(46, 17, 3.5, 0.12, 0xffffff); zone('SJT Ground', 'SJT GROUND', 41, 0, 13, 26); classrooms.push({ n: 'SJT GROUND', x: 47.5, y: 0, z: 12.5, r: 5 });
building({ x: 59, z: 0, w: 15, d: 14, c: C.ochre, trim: C.white, name: 'PEARL RESEARCH PARK', short: 'PRP', levels: 8, style: 'curtain', inside: ['lab', 'lab'], face: 'sw' });
block(63, 18, 10, 6, 2, 'PRE-CLINICAL LAB', 'LAB', C.sky, false, 'band');
building({ x: 59, z: -22, w: 15, d: 13, c: C.teal, trim: C.white, name: 'MAHATMA GANDHI BLOCK', short: 'MGB', levels: 4, inside: ['bench', 'desk'], face: 'nsw' });

// the railway: an embankment you can climb, with the campus subways running through it
{ const cuts = [[-8, -4], [21, 25], [54, 58]]; let p = X0 + 1; for (const [a, b] of [...cuts, [X1 - 1, X1 - 1]]) { if (a > p) B(p, 0, -34, a - p, 3.5, 4, 0x9b8a72); if (b > a) B(a, 3, -34, b - a, 0.5, 4, 0x9b8a72); p = b; }
  for (const z of [-33, -31.3]) deco(X0 + 1, 3.5, z, X1 - X0 - 2, 0.12, 0.15, 0x5b6270); for (let x = X0 + 2; x < X1 - 2; x += 2) deco(x, 3.5, -33.4, 0.4, 0.06, 2.7, 0x6b5138);
  for (const [n, x] of [['MAIN SUBWAY', -6], ['TT SUBWAY', 23], ['SJT SUBWAY', 56]]) signs.push({ t: n, x, y: 3.3, z: -29.94, ry: 0, w: 4.4 }, { t: n, x, y: 3.3, z: -34.06, ry: Math.PI, w: 4.4 });
  for (const [x, z] of [[-36, -30], [32, -30], [-18, -36], [44, -36]]) { for (let i = 0; i < 6; i++) B(x + i, 0, z, 1, 0.5 * (i + 1), 2, C.sand); B(x + 6, 0, z, 2, 3.5, 2, C.sand); }
  for (let x = -70; x < 74; x += 12) { round(x, 3.5, -30.35, 0.1, 5, 0x6b7280, 0.08); deco(x - 0.05, 8, -33, 0.1, 0.1, 2.7, 0x6b7280); } deco(X0 + 1, 7.9, -32.1, X1 - X0 - 2, 0.03, 0.03, 0x22262f);
  for (const x of [-62, -51, 4]) { B(x, 3.8, -33, 10, 2.4, 2, 0x2c5aa0); for (let i = 0; i < 7; i++) deco(x + 1.15 + i * 1.15, 4.95, -33.04, 0.8, 0.6, 2.08, 0x20303f); for (const o of [0.2, 9.1]) deco(x + o, 4, -33.05, 0.7, 1.9, 2.1, 0x1f4680); deco(x - 0.1, 6.2, -33.1, 10.2, 0.14, 2.2, 0xb9bec9); deco(x - 0.05, 4.3, -33.05, 10.1, 0.2, 2.1, 0xf2efe6); deco(x + 0.6, 3.5, -32.8, 8.8, 0.3, 1.6, 0x222222); }
  zone('Railway Line', 'RAILWAY', X0 + 1, -34, X1 - X0 - 2, 4); }
// north of the line: men's hostels and the outdoor stadium
for (const [x, n, c, l] of [[-73, 'A', C.rose, 5], [-58, 'H', C.cream, 10], [-43, 'J', C.sky, 10], [-28, 'D', C.sand, 5], [29, 'K', C.cream, 10], [43, 'L', C.rose, 10], [59, 'Q', C.sand, 14]]) block(x, -49, 12, 9, l, `MEN'S HOSTEL ${n} BLOCK`, 'MH ' + n, c);
flat(-13, -49, 38, 14, C.track); flat(-9.5, -45.5, 31, 7, 0x6aa548); for (let i = 0; i < 4; i++) B(-4, 0, -46 - i, 20, 0.5 * (i + 1), 1, i % 2 ? C.cream : C.sky);
for (const x of [-5, 16]) B(x, 0, -49, 1, 6, 1, C.white); B(-5, 6, -49, 22, 0.3, 4, C.teal); zone('Outdoor Stadium', 'STADIUM', -13, -49, 38, 14); classrooms.push({ n: 'STADIUM', x: 6.5, y: 0, z: -40.5, r: 5 });
// south: women's hostels beyond King Road
for (const [x, n, c, l] of [[-14, 'A', C.cream, 7], [2, 'B', C.rose, 7], [17, 'G', C.sky, 10]]) block(x, 33, 12, 9, l, `LADIES' HOSTEL ${n} BLOCK`, 'LH ' + n, c, true);

shuttle(-30, 8, 'x'); shuttle(-70, 8, 'x'); shuttle(-48, 29, 'z'); shuttle(24, -27, 'x'); shuttle(56, 16, 'z'); shuttle(-19, -8, 'z'); shuttle(-14, -8, 'z');
for (const [x, z, n] of [[-42, 9, 3], [-60, 26, 2], [-20, 26, 3], [-1, 17, 2], [-60, -4, 2], [-24, -6, 3], [-66, -14, 3], [-48, -14, 3], [-34, -16, 2], [-28, -22, 2], [-54, -24, 3], [20, -13, 2], [34, -9, 3], [55, -9, 2], [45, 3, 3], [50, 20, 2], [44, 22, 3], [59, 16, 3], [59, 24, 2], [35, 30, 3], [48, 33, 2], [62, 34, 3], [32, 40, 2], [52, 41, 3], [-30, 35, 3], [-24, 39, 2], [-66, 30, 3], [-56, 34, 2], [-16, -37, 2], [28, -37, 3], [56, -40, 2], [-61, -37, 3], [12, -38, 2], [-70, 26, 2], [0, 30, 3], [70, 30, 3]]) crate(x, z, n);
for (const [x, z, w, d] of [[-38, 14, 1, 7], [-21, 14, 1, 8], [-60, 14, 1, 8], [-42, -14, 8, 1], [-70, -20, 8, 1], [22, -10, 9, 1], [41, 27, 12, 1], [60, 28, 10, 1], [30, 25, 1, 6], [-12, 30, 9, 1], [6, 30, 9, 1], [-62, 38, 6, 1], [40, 36, 1, 6], [66, -5, 7, 1]]) hedge(x, z, w, d);
for (const [x, z, s, p] of [[-51, 27.5, 1, 1], [-42, 30.5, 1, 1], [-51.5, 36.5, 1, 1], [-41.5, 37, 1, 1], [-66, 24.5, 1.2], [-70, 36, 1.3], [-60, 42, 1.1], [-62.5, 9.8 + 3, 1], [-40, 26.5, 1, 1], [-26, -12, 1.2], [-45, -18, 1.3], [-60, -20, 1.2], [-38, -25, 1.1], [-70, -26, 1.2], [-20, 28.5, 1], [-34, 42, 1.2], [-20, 43, 1.1], [-7, 28.6, 1, 1], [13.5, 28.6, 1, 1], [22, 29, 1.2], [15, 11, 1, 1], [24, 1.5, 1, 1], [33, 1.5, 1, 1], [38.5, 22, 1, 1], [32, 23, 1.3], [36, 36, 1.3], [44, 40, 1.1], [57, 38.5, 1.3], [70, 40, 1.2], [68, 33, 1.1], [74, 27, 1.2], [61, 20, 1], [38.5, -2, 1.1], [53.5, -2.5, 1.1], [19.8, -7.5, 1], [-4.5, -12, 1, 1], [1.5, -7.5, 1, 1], [34.5, -14, 1, 1], [60.5, -4.5, 1], [-46, -38, 1], [-15, -46, 1], [26.7, -42, 1.1], [56.5, -46, 1], [-72, -16, 1.1]]) tree(x, z, s, !!p);
for (const [x, z, t] of [[-46.5, 37.5, 'nade'], [-28.5, 26.5, 'coffee'], [-37.5, -10.5, 'coffee'], [7.5, 1.5, 'ammo'], [7.5, 23.5, 'coffee'], [-13.5, 2.5, 'nade'], [-68.5, -11.5, 'ammo'], [34.5, -1.5, 'coffee'], [47.5, 7.5, 'nade'], [70.5, 16.5, 'coffee'], [38.5, 34.5, 'ammo'], [6.5, -36.5, 'coffee'], [-37.5, -36.5, 'nade'], [36.5, -37.5, 'nade'], [-0.5, 38.5, 'nade'], [65.5, -36, 'coffee'], [-67.5, 34.5, 'coffee']]) pickups.push({ x, y: 0, z, t });
for (const [x, t] of [[-20.5, 'nade'], [40.5, 'ammo']]) pickups.push({ x, y: 3.5, z: -31.5, t }); // on top of the railway

// named stalls, a statue and a court, placed from OpenStreetMap
kiosk(-25, 3, 3, 3, 'NESCAFE', 0xb5232b, '#8a1218'); kiosk(-9, 2, 3, 3, 'AMUL', 0xf4f1ea, '#1b4fa0'); kiosk(-25, -39, 4, 2, 'FOOD PARK', C.ochre); kiosk(-19, 1, 3, 2, 'APPLES FRUIT ZONE', 0x7fb356, '#7a1f12');
B(-35, 0, -39, 2, 1.5, 2, 0x8b8378); deco(-35.15, 1.5, -39.15, 2.3, 0.14, 2.3, C.sand); round(-34, 1.6, -38, 0.42, 1.5, 0xd9cdb4, 0.3); round(-34, 3.1, -38, 0.3, 0.12, 0xd9cdb4, 0.16); round(-34, 3.2, -38, 0.24, 0.5, 0xd9cdb4, 0.24, { dome: 1 }); round(-34, 2.9, -37.78, 0.13, 0.42, 0xb8ada0, 0.2); signs.push({ t: 'TIRUVALLUVAR', x: -34, y: 0.95, z: -36.96, ry: 0, w: 1.9, h: 0.4 });
flat(-13, -22, 8, 9, 0x3f7fae); for (const [x, z, w, d] of [[-12.6, -21.6, 7.2, 0.12], [-12.6, -13.5, 7.2, 0.12], [-12.6, -21.6, 0.12, 8.2], [-5.5, -21.6, 0.12, 8.2], [-12.6, -17.6, 7.2, 0.12]]) flat(x, z, w, d, 0xffffff); hoop(-9, -22.3, 1); zone('TT Courts', 'TT COURTS', -13, -22, 8, 9);
fountain(5, -6.5, 1); // TT Fountain Garden
// a curved glass bay on Silver Jubilee Tower, after the building's curved footprint
round(44.5, 9, -5.6, 5, 20.6, C.glass, 5, { m: 'glass' }); for (let y = 9; y < 30; y += 3) round(44.5, y - 0.05, -5.6, 5.12, 0.3, C.ochre, 5.12); round(44.5, 29.6, -5.6, 5.2, 0.5, C.cream, 5.2);
// main gate: guard cabin and barriers
B(-41, 0, 36, 2, 2.6, 2, C.cream); deco(-41.2, 2.6, 35.8, 2.4, 0.16, 2.4, C.brick); deco(-40.7, 1.1, 35.95, 1.4, 0.9, 0.05, C.glass); deco(-49.95, 0, 39.3, 0.35, 1, 0.3, C.ochre); for (let i = 0; i < 8; i++) deco(-49.8, 1 + i * 0.5, 39.4, 0.1, 0.5, 0.1, i % 2 ? 0xffffff : 0xd8412f);
// columns in front of the Main Building
for (const x of [-52, -49.8, -46.2, -44]) { round(x, 0, 25.4, 0.22, 3.25, C.white, 0.18); hide(x - 0.2, 0, 25.2, 0.4, 3.2, 0.4); round(x, 0, 25.4, 0.32, 0.25, C.sand, 0.3); }
for (const [x, z, dx] of [[-66, 6.6, 1], [-36, 11.4, -1], [-10, 6.6, 1], [-50, 24.6, 1], [-30, 28.5, 1], [-8, 28.5, 1], [-43.6, 31, -1], [-49.4, 38, 1], [-14, -23.6, 1], [34.5, -23.7, 1], [54.6, -4, 1], [58.4, 16.5, -1], [54.6, 26, 1], [1.4, 6, -1], [27, -1, 1], [40.3, 13, 1], [-24, -30.6 + 1.2, 1]]) lamp(x, z, dx);
for (const [x, z] of [[-38, 27.8 + 1.2], [-22, 6 - 0.0], [20, 1], [30, 1], [41, -2], [8, 9], [-64, 23], [47, 29], [-26, 28], [-12, 5.5]]) bench(Math.round(x), Math.round(z));
for (const [x, z] of [[-39.5, 5.6], [-6, 11.4], [9.6, 1.6], [56.5 + 2.2, -5.4], [-62, 26.6], [15.6, 27.6], [-20.6, -37.4]]) bin(x, z);
for (const [x, z, n] of [[-73, 24.5, 5], [-34, 26.8 + 1.6, 6], [22, -11.9, 5], [62, 15.6, 5], [-57, -38.6, 6], [31, -38.8, 5]]) for (let i = 0; i < n; i++) props.push({ t: 'bike', x: x + i * 0.75, z, ry: 0.25, c: BOOKS[i % 6] });
zebras.push({ x: -3, z: 5, w: 4, d: 1.6 }, { x: -3, z: 11.4, w: 4, d: 1.6 }, { x: -49, z: 28.6, w: 5, d: 1.6 }, { x: -3, z: -23.6, w: 4, d: 1.6 }, { x: 55, z: -23.6, w: 3, d: 1.6 });
