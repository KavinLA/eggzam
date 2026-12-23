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
export const pickups = []; // {x,y,z,t}
export const classrooms = []; // zones used by the 75% Attendance mode {n,x,y,z,r}

function B(x, y, z, w, h, d, c, solid = true) { boxes.push({ x0: x, y0: y, z0: z, x1: x + w, y1: y + h, z1: z + d, c, solid }); }
const deco = (x, y, z, w, h, d, c) => B(x, y, z, w, h, d, c, false);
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

// Walk-in building: hall on the ground floor, windowed first floor reached by stairs, closed storeys above.
function building(o) {
  const { x, z, w, d, h = 16, c, trim = C.white, name, short, face = 's' } = o, X = x + w, Z = z + d;
  const skip = o.closed || '';
  const dw = (side, a, b) => skip.includes(side) ? [] : doors(a, b);
  wall('x', x, X, z, 0, 4, dw('n', x, X), c); wall('x', x, X, Z - 1, 0, 4, dw('s', x, X), c);
  wall('z', z + 1, Z - 1, x, 0, 4, dw('w', z, Z), c); wall('z', z + 1, Z - 1, X - 1, 0, 4, dw('e', z, Z), c);
  flat(x, z, w, d, C.floor, 0.03);
  // stairs climb east along the north wall; the slab has a hole above them
  const sx = x + 2, sz = z + 1;
  for (let i = 0; i < 8; i++) B(sx + i, 0, sz, 1, 0.5 * (i + 1), 2, C.sand);
  const slab = (a, b, e, f) => { if (b > a && f > e) B(a, 4, e, b - a, 0.5, f - e, C.floor); };
  slab(x, X, z, sz); slab(x, sx, sz, sz + 2); slab(sx + 8, X, sz, sz + 2); slab(x, X, sz + 2, Z);
  B(sx, 4.5, sz + 2, 7, 1, 1, trim); // railing beside the stairwell
  wall('x', x, X, z, 4.5, 8.5, windows(x, X), c); wall('x', x, X, Z - 1, 4.5, 8.5, windows(x, X), c);
  wall('z', z + 1, Z - 1, x, 4.5, 8.5, windows(z, Z), c); wall('z', z + 1, Z - 1, X - 1, 4.5, 8.5, windows(z, Z), c);
  B(x, 8.5, z, w, 0.5, d, trim);
  if (h > 9) mass(x, 9, z, w, h - 9, d, c, trim);
  // furniture downstairs and up: something to hide behind
  for (let i = 0; i < Math.floor((w - 6) / 5); i++) { B(x + 4 + i * 5, 0, Z - 4, 2, 1, 1, C.wood); B(x + 3 + i * 5, 4.5, Z - 4, 2, 1, 1, C.wood); }
  const mx = (x + X) / 2, mz = (z + Z) / 2, sw = Math.min(Math.max(w, d) - 2, name.length * 0.62 + 1.5);
  if (face.includes('s')) signs.push({ t: name, x: mx, y: 4.3, z: Z + 0.06, ry: 0, w: sw });
  if (face.includes('n')) signs.push({ t: name, x: mx, y: 4.3, z: z - 0.06, ry: Math.PI, w: sw });
  if (face.includes('w')) signs.push({ t: name, x: x - 0.06, y: 4.3, z: mz, ry: -Math.PI / 2, w: Math.min(sw, d - 2) });
  if (face.includes('e')) signs.push({ t: name, x: X + 0.06, y: 4.3, z: mz, ry: Math.PI / 2, w: Math.min(sw, d - 2) });
  zone(name, short, x, z, w, d);
  classrooms.push({ n: short, x: Math.round(mx) + 0.5, y: 0, z: Math.round(mz) + 1.5, r: 5 });
  pickups.push({ x: X - 2.5, y: 4.5, z: Z - 2.5, t: 'ammo' });
}
// Closed block with window bands on each storey.
function mass(x, y, z, w, h, d, c, trim = C.white, glass = C.glass) {
  B(x, y, z, w, h, d, c);
  for (let f = y + 1; f + 1.4 < y + h; f += 3) {
    deco(x + 0.8, f, z - 0.05, w - 1.6, 1.3, 0.05, glass); deco(x + 0.8, f, z + d, w - 1.6, 1.3, 0.05, glass);
    deco(x - 0.05, f, z + 0.8, 0.05, 1.3, d - 1.6, glass); deco(x + w, f, z + 0.8, 0.05, 1.3, d - 1.6, glass);
  }
  deco(x - 0.15, y + h - 0.4, z - 0.15, w + 0.3, 0.5, d + 0.3, trim);
}
function block(x, z, w, d, h, name, short, c, north) { // solid building, sign on the south (or north) face
  mass(x, 0, z, w, h, d, c); zone(name, short, x, z, w, d);
  signs.push({ t: name, x: x + w / 2, y: 3.2, z: north ? z - 0.12 : z + d + 0.12, ry: north ? Math.PI : 0, w: Math.min(w - 1, name.length * 0.62 + 1.5) });
}
const crate = (x, z, n = 1) => { B(x, 0, z, 1, 1, 1, C.crate); if (n > 1) B(x + 1, 0, z, 1, 1, 1, C.crate); if (n > 2) B(x, 1, z, 1, 1, 1, C.crate); };
const hedge = (x, z, w, d) => B(x, 0, z, w, 1, d, 0x4f8a3c);
function shuttle(x, z, along) { // campus electric shuttle
  const [w, d] = along === 'x' ? [6, 2] : [2, 6];
  B(x, 0.4, z, w, 2, d, C.bus); deco(x - 0.03, 1.3, z - 0.03, w + 0.06, 0.7, d + 0.06, C.dark); deco(x - 0.04, 0.7, z - 0.04, w + 0.08, 0.25, d + 0.08, 0x2c5aa0);
  for (const a of [0.8, 4.6]) for (const s of [-0.05, 1.55]) along === 'x' ? deco(x + a, 0, z + s, 0.7, 0.7, 0.5, 0x222222) : deco(x + s, 0, z + a, 0.5, 0.7, 0.7, 0x222222);
}
const tree = (x, z, s = 1, palm = false) => { trees.push({ x, z, s, palm }); boxes.push({ x0: x - 0.25, y0: 0, z0: z - 0.25, x1: x + 0.25, y1: 3 * s, z1: z + 0.25, c: 0x7a5a3a, solid: true }); };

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
zone('Main Gate', 'GATE', -54, 38, 15, 7); B(-48, 0, 33, 3, 1, 3, C.sand); deco(-47.7, 1, 33.3, 2.4, 0.05, 2.4, C.water); deco(-46.7, 1, 34.3, 0.4, 1.2, 0.4, C.white);
building({ x: -58, z: 12, w: 20, d: 12, h: 15, c: C.cream, trim: C.brick, name: 'MAIN BUILDING', short: 'MAIN', face: 'sn' });
building({ x: -74, z: -6, w: 13, d: 12, h: 12, c: C.brick, name: 'G.D. NAIDU BLOCK', short: 'GDN', face: 'se' });
building({ x: -57, z: -7, w: 14, d: 13, h: 9, c: C.rose, trim: C.cream, name: 'ANNA AUDITORIUM', short: 'ANNA', face: 'sn' });
block(-74, 13, 11, 8, 10, 'CDMM BUILDING', 'CDMM', C.ochre);
flat(-41, -8, 7, 13, 0x3f7fae); flat(-33, -8, 7, 13, 0xb9593c); // Anna Audi tennis and basketball courts
for (const [x, w] of [[-41, 7], [-33, 7]]) { flat(x + 0.4, -7.6, w - 0.8, 0.12, 0xffffff); flat(x + 0.4, 4.5, w - 0.8, 0.12, 0xffffff); flat(x + 0.4, -7.6, 0.12, 12.2, 0xffffff); flat(x + w - 0.5, -7.6, 0.12, 12.2, 0xffffff); flat(x + 0.4, -1.6, w - 0.8, 0.12, 0xffffff); }
B(-40, 0, -2, 5, 1, 0.2, C.white); for (const z of [-8, 5]) { B(-30, 0, z, 0.25, 3.2, 0.25, C.dark); deco(-30.7, 2.6, z + (z < 0 ? 0.3 : -0.12), 1.7, 1.1, 0.08, C.white); } zone('Anna Audi Courts', 'COURTS', -41, -8, 15, 13);
building({ x: -36, z: 12, w: 14, d: 12, h: 18, c: C.sand, trim: C.teal, name: 'E.V. PERIYAR LIBRARY', short: 'LIB', face: 'ns' });
flat(-38, 30, 20, 13, 0x8fbf5c); zone('Kalpana Chawla Ground', 'KC GROUND', -38, 30, 20, 13);

// middle: SMV, Foodys, food court, Technology Tower, lake
building({ x: -19, z: 12, w: 15, d: 12, h: 12, c: C.white, trim: C.brick, name: 'SIR M. VISVESVARAYA BLOCK', short: 'SMV', face: 'ns' });
flat(-21, -9, 15, 13, 0x8b8f98); for (let i = 0; i < 6; i++) flat(-20 + i * 2.5, -8.5, 0.12, 4, 0xffffff); zone('Woodys', 'WOODYS', -21, -9, 15, 13);
building({ x: 2, z: -23, w: 17, d: 14, h: 24, c: C.sky, trim: C.white, name: 'TECHNOLOGY TOWER', short: 'TT', face: 'sw' });
for (const [x, z] of [[2, 14], [11, 14], [2, 23], [11, 23]]) B(x, 0, z, 1, 4, 1, C.white); // Foodys pavilion; stairs lead to its roof
B(1, 4, 13, 12, 0.5, 12, C.brick); flat(1, 13, 12, 12, C.floor); for (const [x, z] of [[4, 16], [8, 16], [4, 20], [8, 20]]) B(x, 0, z, 2, 1, 2, C.wood);
for (let i = 0; i < 8; i++) B(13, 0, 13 + i, 2, 0.5 * (i + 1), 1, C.sand); B(13, 0, 21, 2, 4.5, 2, C.sand); signs.push({ t: 'FOODYS', x: 7, y: 4.26, z: 12.94, ry: Math.PI, w: 5, bg: '#7a1f12' });
zone('Foodys', 'FOODYS', 1, 13, 12, 12); classrooms.push({ n: 'FOODYS', x: 7.5, y: 0, z: 19.5, r: 5 });
for (const [x, z, c] of [[12, -6, C.ochre], [15, -1, C.rose], [11, 3, C.teal]]) { B(x, 0, z, 3, 3, 3, c); deco(x - 0.3, 3, z - 0.3, 3.6, 0.3, 3.6, C.white); } zone('Food Court', 'FOOD COURT', 9, -8, 10, 15);
for (const [x, z, w, d] of [[17, 8, 9, 18], [26, 4, 13, 16]]) { water.push({ x0: x, z0: z, x1: x + w, z1: z + d }); flat(x, z, w, d, C.water); }
for (const [x, z, w, d] of [[16, 9, 1, 6], [16, 18, 1, 7], [18, 26, 7, 1], [28, 3, 9, 1], [27, 20, 5, 1], [39, 6, 1, 5]]) B(x, 0, z, w, 0.5, d, C.sand); zone('VIT Lake', 'LAKE', 16, 3, 24, 24);

// east: women's hostels, Silver Jubilee Tower and its ground, Pearl Research Park, Mahatma Gandhi Block
block(22, -23, 11, 10, 13, 'JHANSI RANI BLOCK', 'JR BLOCK', C.rose);
building({ x: 36, z: -23, w: 17, d: 18, h: 27, c: C.cream, trim: C.ochre, name: 'SILVER JUBILEE TOWER', short: 'SJT', face: 'sw' });
flat(41, 0, 13, 26, 0x9cc765); flat(47, 7, 1.5, 11, 0xd8bb84); flat(46, 8, 3.5, 0.12, 0xffffff); flat(46, 17, 3.5, 0.12, 0xffffff); zone('SJT Ground', 'SJT GROUND', 41, 0, 13, 26); classrooms.push({ n: 'SJT GROUND', x: 47.5, y: 0, z: 12.5, r: 5 });
building({ x: 59, z: 0, w: 15, d: 14, h: 22, c: C.ochre, trim: C.white, name: 'PEARL RESEARCH PARK', short: 'PRP', face: 'sw' });
block(63, 18, 10, 6, 7, 'PRE-CLINICAL LAB', 'LAB', C.sky);
building({ x: 59, z: -22, w: 15, d: 13, h: 14, c: C.teal, trim: C.white, name: 'MAHATMA GANDHI BLOCK', short: 'MGB', face: 'nsw' });

// the railway: an embankment you can climb, with the campus subways running through it
{ const cuts = [[-8, -4], [21, 25], [54, 58]]; let p = X0 + 1; for (const [a, b] of [...cuts, [X1 - 1, X1 - 1]]) { if (a > p) B(p, 0, -34, a - p, 3.5, 4, 0x9b8a72); if (b > a) B(a, 3, -34, b - a, 0.5, 4, 0x9b8a72); p = b; }
  for (const z of [-33, -31.3]) deco(X0 + 1, 3.5, z, X1 - X0 - 2, 0.12, 0.15, 0x5b6270); for (let x = X0 + 2; x < X1 - 2; x += 2) deco(x, 3.5, -33.4, 0.4, 0.06, 2.7, 0x6b5138);
  for (const [n, x] of [['MAIN SUBWAY', -6], ['TT SUBWAY', 23], ['SJT SUBWAY', 56]]) signs.push({ t: n, x, y: 3.3, z: -29.94, ry: 0, w: 4.4 }, { t: n, x, y: 3.3, z: -34.06, ry: Math.PI, w: 4.4 });
  for (const [x, z] of [[-36, -30], [32, -30], [-18, -36], [44, -36]]) { for (let i = 0; i < 6; i++) B(x + i, 0, z, 1, 0.5 * (i + 1), 2, C.sand); B(x + 6, 0, z, 2, 3.5, 2, C.sand); }
  for (const x of [-62, -51, 4]) { B(x, 3.8, -33, 10, 2.4, 2, 0x2c5aa0); deco(x + 0.5, 4.9, -33.04, 9, 0.7, 2.08, 0xdfeaf2); deco(x - 0.05, 4.3, -33.05, 10.1, 0.2, 2.1, 0xf2efe6); deco(x + 0.6, 3.5, -32.8, 8.8, 0.3, 1.6, 0x222222); }
  zone('Railway Line', 'RAILWAY', X0 + 1, -34, X1 - X0 - 2, 4); }
// north of the line: men's hostels and the outdoor stadium
for (const [x, n, c] of [[-73, 'A', C.rose], [-58, 'H', C.cream], [-43, 'J', C.sky], [-28, 'D', C.sand], [29, 'K', C.cream], [43, 'L', C.rose], [59, 'Q', C.sand]]) block(x, -49, 12, 9, 13, `MEN'S HOSTEL ${n} BLOCK`, 'MH ' + n, c);
flat(-13, -49, 38, 14, C.track); flat(-9.5, -45.5, 31, 7, 0x6aa548); for (let i = 0; i < 4; i++) B(-4, 0, -46 - i, 20, 0.5 * (i + 1), 1, i % 2 ? C.cream : C.sky);
for (const x of [-5, 16]) B(x, 0, -49, 1, 6, 1, C.white); B(-5, 6, -49, 22, 0.3, 4, C.teal); zone('Outdoor Stadium', 'STADIUM', -13, -49, 38, 14); classrooms.push({ n: 'STADIUM', x: 6.5, y: 0, z: -40.5, r: 5 });
// south: women's hostels beyond King Road
for (const [x, n, c] of [[-14, 'A', C.cream], [2, 'B', C.rose], [17, 'G', C.sky]]) block(x, 33, 12, 9, 15, `LADIES' HOSTEL ${n} BLOCK`, 'LH ' + n, c, true);

shuttle(-30, 8, 'x'); shuttle(-70, 8, 'x'); shuttle(-48, 29, 'z'); shuttle(24, -27, 'x'); shuttle(56, 16, 'z'); shuttle(-19, -8, 'z'); shuttle(-14, -8, 'z');
for (const [x, z, n] of [[-42, 9, 3], [-60, 26, 2], [-20, 26, 3], [-2, 0, 3], [-1, 17, 2], [9, -7, 2], [-60, -4, 2], [-24, -6, 3], [-66, -14, 3], [-48, -14, 3], [-34, -16, 2], [-15, -18, 3], [-28, -22, 2], [-54, -24, 3], [20, -13, 2], [34, -9, 3], [55, -9, 2], [45, 3, 3], [50, 20, 2], [44, 22, 3], [59, 16, 3], [59, 24, 2], [35, 30, 3], [48, 33, 2], [62, 34, 3], [32, 40, 2], [52, 41, 3], [-30, 35, 3], [-24, 39, 2], [-66, 30, 3], [-56, 34, 2], [-16, -37, 2], [28, -37, 3], [56, -40, 2], [-61, -37, 3], [-30, -38, 2], [12, -38, 2], [-70, 26, 2], [0, 30, 3], [70, 30, 3]]) crate(x, z, n);
for (const [x, z, w, d] of [[-38, 14, 1, 7], [-21, 14, 1, 8], [-60, 14, 1, 8], [-24, 0, 1, 5], [-42, -14, 8, 1], [-70, -20, 8, 1], [-18, -13, 8, 1], [22, -10, 9, 1], [41, 27, 12, 1], [60, 28, 10, 1], [30, 25, 1, 6], [-12, 30, 9, 1], [6, 30, 9, 1], [-62, 38, 6, 1], [40, 36, 1, 6], [66, -5, 7, 1]]) hedge(x, z, w, d);
for (const [x, z, s, p] of [[-51, 27.5, 1, 1], [-42, 30.5, 1, 1], [-51.5, 36.5, 1, 1], [-41.5, 37, 1, 1], [-66, 24.5, 1.2], [-70, 36, 1.3], [-60, 42, 1.1], [-62.5, 9.8 + 3, 1], [-40, 26.5, 1, 1], [-26, -12, 1.2], [-45, -18, 1.3], [-60, -20, 1.2], [-38, -25, 1.1], [-70, -26, 1.2], [-20, 28.5, 1], [-34, 42, 1.2], [-20, 43, 1.1], [-7, 28.6, 1, 1], [13.5, 28.6, 1, 1], [22, 29, 1.2], [15, 11, 1, 1], [24, 1.5, 1, 1], [33, 1.5, 1, 1], [38.5, 22, 1, 1], [32, 23, 1.3], [36, 36, 1.3], [44, 40, 1.1], [57, 38.5, 1.3], [70, 40, 1.2], [68, 33, 1.1], [74, 27, 1.2], [61, 20, 1], [38.5, -2, 1.1], [53.5, -2.5, 1.1], [19.8, -7.5, 1], [-9, -21, 1.1], [-4.5, -12, 1, 1], [1.5, -7.5, 1, 1], [34.5, -14, 1, 1], [60.5, -4.5, 1], [-46, -38, 1], [-15, -46, 1], [26.7, -42, 1.1], [56.5, -46, 1], [-72, -16, 1.1]]) tree(x, z, s, !!p);
for (const [x, z, t] of [[-46.5, 37.5, 'nade'], [-28.5, 26.5, 'coffee'], [-37.5, -10.5, 'coffee'], [7.5, 1.5, 'ammo'], [7.5, 23.5, 'coffee'], [-13.5, 2.5, 'nade'], [-68.5, -11.5, 'ammo'], [34.5, -1.5, 'coffee'], [47.5, 7.5, 'nade'], [70.5, 16.5, 'coffee'], [38.5, 34.5, 'ammo'], [6.5, -36.5, 'coffee'], [-37.5, -36.5, 'nade'], [36.5, -37.5, 'nade'], [-0.5, 38.5, 'nade'], [65.5, -36, 'coffee'], [-67.5, 34.5, 'coffee']]) pickups.push({ x, y: 0, z, t });
for (const [x, t] of [[-20.5, 'nade'], [40.5, 'ammo']]) pickups.push({ x, y: 3.5, z: -31.5, t }); // on top of the railway
