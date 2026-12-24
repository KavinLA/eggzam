// Eggs, guns and hats, built from simple shapes. No image or model files.
// Each model is assembled from parts, then baked into one mesh with vertex colours, so ten eggs cost few draw calls.
import * as T from '../vendor/three.min.js';
import { SHELLS, TEAMS, CLASSES } from './data.js';
const mats = new Map();
export const mat = c => { if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c })); return mats.get(c); };
export const cube = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(1, 20, 14), tube = new T.CylinderGeometry(1, 1, 1, 18);
export const part = (g, geo, c, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, typeof c === 'number' ? mat(c) : c); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); g.add(m); return m; };
const GLOSS = new T.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x4a4a4a }), CLOTH = new T.MeshPhongMaterial({ vertexColors: true, shininess: 12, specular: 0x222222 });
export function bake(group, material = CLOTH) {
  group.updateMatrixWorld(true); const P = [], N = [], C = [];
  group.traverse(m => { if (!m.isMesh) return; let g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); if (g.index) g = g.toNonIndexed(); const p = g.attributes.position.array, n = g.attributes.normal.array, c = m.material.color; for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); } for (let i = 0; i < p.length; i += 3) C.push(c.r, c.g, c.b); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return new T.Mesh(g, material);
}
// a box with chamfered edges
function chamfer(w, h, d, r = 0.012) { r = Math.min(r, w / 3, h / 3, d / 3); const x = w / 2 - r, y = h / 2 - r, s = new T.Shape(); s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 1 }); g.translate(0, 0, -(d / 2 - r)); return g; }
function link(g, a, b, r, c) { // rounded rod between two points
  const p = new T.Vector3(...a), q = new T.Vector3(...b), d = q.clone().sub(p), m = new T.Mesh(new T.CapsuleGeometry(r, d.length(), 4, 10), mat(c)); m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.add(m); return m;
}

/* ---------- egg body ---------- */
const rAt = h => { const s = Math.acos(Math.max(-1, Math.min(1, (0.76 - h) / 0.76))); return Math.sin(s) * 0.45 * (1 + 0.13 * Math.cos(s)); };
const lathe = (h0, h1, off, n = 14) => { const p = []; for (let i = 0; i <= n; i++) { const h = h0 + (h1 - h0) * i / n; p.push(new T.Vector2(Math.max(0.001, rAt(h) + off), h)); } return new T.LatheGeometry(p, 36); };
const pts = []; for (let i = 0; i <= 30; i++) { const h = 0.76 - Math.cos(i / 30 * Math.PI) * 0.76; pts.push(new T.Vector2(Math.max(0.0001, rAt(h)), h)); }
export const eggGeo = new T.LatheGeometry(pts, 40);
const speckle = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#fdfaf6'); gr.addColorStop(1, '#d8cbbd'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 170; i++) { g.fillStyle = `rgba(110,72,44,${0.1 + r() * 0.22})`; g.beginPath(); g.ellipse(r() * 256, 12 + r() * 232, 0.6 + r() * 1.5, 0.6 + r() * 1.2, r() * 3, 0, 7); g.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t; })();
const HULL = new T.MeshBasicMaterial({ color: 0x2a2430, side: T.BackSide }), hullGeo = (() => { const g = eggGeo.clone(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.014, p.getY(i) + n.getY(i) * 0.014, p.getZ(i) + n.getZ(i) * 0.014); return g; })();
const crackGeo = (() => { const v = []; for (const [a0, y0] of [[-1.9, 1.3], [0.2, 1.2], [2.6, 1.0], [-0.9, 0.9]]) { let a = a0, y = y0; for (let i = 0; i < 8; i++) { const b = a + (i % 2 ? 0.2 : -0.06), c = y - (i % 2 ? 0.02 : 0.1), p = (q, h, o = 0) => { const r = rAt(h) + 0.006; return [Math.cos(q + o) * r, h, Math.sin(q + o) * r]; }, w = 0.028 * (1 - i / 10); v.push(...p(a, y, -w), ...p(b, c, -w), ...p(b, c, w), ...p(a, y, -w), ...p(b, c, w), ...p(a, y, w)); a = b; y = c; } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); return g; })();
const CRACK = new T.MeshBasicMaterial({ color: 0x3a2a1c, side: T.DoubleSide });

/* ---------- guns: point along -z, grip near the origin ---------- */
const DK = 0x23262d, GR = 0x3a3f49, MT = 0x7d8592, TAN = 0xb89a6a, OR = 0xe88a2a, WD = 0x8a5630, GN = 0x55663f;
const gunCache = {};
function buildGun(key) {
  const g = new T.Group(), b = (c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => part(g, chamfer(w, h, d), c, x, y, z, 1, 1, 1, rx, ry, rz), t = (c, r, l, x, y, z, r2 = r) => part(g, new T.CylinderGeometry(r2, r, l, 16), c, x, y, z, 1, 1, 1, -Math.PI / 2);
  const rail = (z, l, y) => { b(DK, 0.034, 0.014, l, 0, y, z); for (let i = 0; i < l / 0.03; i++) part(g, cube, GR, 0, y + 0.009, z - l / 2 + 0.015 + i * 0.03, 0.036, 0.008, 0.014); };
  const grip = (c, z = 0.06, y = -0.12) => { b(c, 0.05, 0.16, 0.07, 0, y, z, -0.3); for (let i = 0; i < 4; i++) part(g, cube, DK, 0, y + 0.045 - i * 0.03, z + 0.012 - i * 0.004 + i * 0.009, 0.053, 0.007, 0.066, -0.3); };
  const guard = z => { part(g, new T.TorusGeometry(0.036, 0.006, 6, 14, Math.PI), DK, 0, -0.055, z, 1, 1, 1, Math.PI, Math.PI / 2); part(g, cube, MT, 0, -0.066, z, 0.008, 0.032, 0.01, 0.25); };
  const reflex = (z, y, c = 0xff3b2a) => { for (const q of [-1, 1]) b(DK, 0.006, 0.05, 0.05, q * 0.025, y, z); b(DK, 0.056, 0.007, 0.05, 0, y + 0.027, z); b(DK, 0.056, 0.012, 0.07, 0, y - 0.027, z); part(g, ball, c, 0, y, z - 0.02, 0.0022, 0.0022, 0.0022); };
  const scope = (r, l, z, y, lens = 0x79d7ff) => { t(DK, r, l * 0.62, 0, y, z); t(DK, r * 1.05, l * 0.24, 0, y, z - l * 0.4, r * 1.45); t(DK, r * 1.25, l * 0.2, 0, y, z + l * 0.38); t(lens, r * 1.3, 0.006, 0, y, z - l * 0.522); t(lens, r * 1.1, 0.006, 0, y, z + l * 0.482); for (const q of [-0.16, 0.16]) b(GR, 0.03, 0.05, 0.03, 0, y - r - 0.012, z + q * l * 1.3); part(g, tube, GR, 0, y + r + 0.012, z, 0.017, 0.026, 0.017); part(g, tube, GR, r + 0.012, y, z, 0.017, 0.026, 0.017, 0, 0, Math.PI / 2); };
  if (key === 'rifle') {
    b(GR, 0.066, 0.1, 0.32, 0, 0.005, -0.03); b(TAN, 0.074, 0.08, 0.27, 0, 0.012, -0.32); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) part(g, cube, DK, s * 0.0375, 0.012, -0.23 - i * 0.06, 0.003, 0.026, 0.038);
    t(DK, 0.014, 0.24, 0, 0.016, -0.56); t(DK, 0.022, 0.075, 0, 0.016, -0.69); for (let i = 0; i < 3; i++) part(g, cube, MT, 0, 0.016, -0.67 - i * 0.02, 0.046, 0.012, 0.007);
    rail(-0.16, 0.56, 0.062); reflex(-0.08, 0.108);
    b(TAN, 0.044, 0.12, 0.074, 0, -0.1, -0.115, 0.12); b(TAN, 0.044, 0.1, 0.074, 0, -0.195, -0.137, 0.32); b(DK, 0.048, 0.018, 0.08, 0, -0.245, -0.155, 0.32); grip(DK); guard(-0.015);
    t(DK, 0.021, 0.16, 0, 0.012, 0.2); b(TAN, 0.052, 0.13, 0.13, 0, -0.012, 0.28); b(DK, 0.056, 0.15, 0.022, 0, -0.018, 0.352); part(g, cube, MT, 0.0345, 0.02, -0.05, 0.004, 0.026, 0.07); b(DK, 0.04, 0.09, 0.034, 0, -0.07, -0.34);
  }
  if (key === 'smg') {
    b(DK, 0.066, 0.1, 0.36, 0, 0.012, -0.08); b(OR, 0.07, 0.022, 0.3, 0, 0.012, -0.08); t(GR, 0.027, 0.16, 0, 0.018, -0.33); for (let i = 0; i < 5; i++) part(g, new T.TorusGeometry(0.028, 0.004, 6, 14), MT, 0, 0.018, -0.275 - i * 0.027); t(MT, 0.012, 0.05, 0, 0.018, -0.43);
    rail(-0.08, 0.28, 0.069); reflex(-0.03, 0.113); b(GR, 0.038, 0.24, 0.056, 0, -0.15, -0.14, 0.08); b(OR, 0.042, 0.018, 0.06, 0, -0.27, -0.15, 0.08); grip(DK, 0.045); guard(-0.03);
    for (const s of [-1, 1]) t(MT, 0.007, 0.2, s * 0.024, 0.01, 0.2); b(DK, 0.062, 0.12, 0.02, 0, -0.012, 0.3); b(DK, 0.032, 0.085, 0.032, 0, -0.065, -0.24);
  }
  if (key === 'shotgun') {
    b(GR, 0.066, 0.1, 0.26, 0, 0, -0.02); t(DK, 0.021, 0.62, 0, 0.03, -0.44); t(GR, 0.019, 0.52, 0, -0.018, -0.39); for (const z of [-0.62, -0.18]) b(DK, 0.05, 0.085, 0.022, 0, 0.007, z); b(WD, 0.076, 0.066, 0.18, 0, -0.018, -0.36); for (let i = 0; i < 5; i++) part(g, cube, 0x6a3f22, 0, -0.018, -0.3 - i * 0.03, 0.079, 0.069, 0.009);
    b(WD, 0.05, 0.085, 0.16, 0, -0.045, 0.16, 0.28); b(WD, 0.052, 0.125, 0.17, 0, -0.09, 0.29, 0.1); b(DK, 0.056, 0.135, 0.02, 0, -0.1, 0.38, 0.1); guard(0.02); part(g, ball, 0xffd35a, 0, 0.058, -0.735, 0.008, 0.008, 0.008); part(g, cube, MT, 0.0345, 0.012, -0.02, 0.004, 0.032, 0.09); for (let i = 0; i < 4; i++) { t(0xc23a2e, 0.012, 0.045, -0.044, 0.005, -0.085 + i * 0.034); part(g, tube, 0xd9b34a, -0.044, 0.005, -0.06 + i * 0.034, 0.0125, 0.012, 0.0125, Math.PI / 2); }
  }
  if (key === 'marksman') {
    b(GN, 0.062, 0.1, 0.36, 0, 0, -0.03); b(GN, 0.066, 0.07, 0.3, 0, 0.004, -0.35); t(DK, 0.013, 0.36, 0, 0.014, -0.66); t(DK, 0.02, 0.08, 0, 0.014, -0.87); rail(-0.14, 0.44, 0.058); scope(0.026, 0.27, -0.08, 0.115);
    b(DK, 0.044, 0.13, 0.085, 0, -0.105, -0.13, 0.1); grip(DK); guard(-0.02); b(GN, 0.05, 0.075, 0.2, 0, -0.005, 0.24); b(GN, 0.05, 0.13, 0.08, 0, -0.03, 0.34); b(DK, 0.054, 0.145, 0.02, 0, -0.035, 0.39); b(DK, 0.036, 0.026, 0.13, 0, 0.045, 0.27); for (const s of [-1, 1]) b(MT, 0.011, 0.011, 0.2, s * 0.024, -0.045, -0.44);
  }
  if (key === 'sniper') {
    b(GN, 0.062, 0.1, 0.44, 0, -0.012, -0.06); b(GN, 0.056, 0.06, 0.24, 0, -0.02, -0.38); t(DK, 0.018, 0.68, 0, 0.026, -0.62, 0.014); t(DK, 0.026, 0.11, 0, 0.026, -1); for (let i = 0; i < 3; i++) part(g, cube, MT, 0, 0.026, -0.97 - i * 0.028, 0.055, 0.016, 0.009); t(MT, 0.022, 0.24, 0, 0.026, -0.05);
    scope(0.033, 0.4, -0.1, 0.13); link(g, [0.03, 0.026, 0.05], [0.085, 0.005, 0.07], 0.007, MT); part(g, ball, DK, 0.09, 0, 0.072, 0.017, 0.017, 0.017); b(DK, 0.044, 0.09, 0.09, 0, -0.095, -0.13); guard(-0.02);
    b(GN, 0.05, 0.12, 0.09, 0, -0.085, 0.09, -0.35); b(GN, 0.052, 0.1, 0.24, 0, -0.045, 0.27); b(GN, 0.05, 0.034, 0.15, 0, 0.026, 0.27); b(DK, 0.056, 0.14, 0.025, 0, -0.045, 0.4); for (const s of [-1, 1]) link(g, [s * 0.022, -0.05, -0.47], [s * 0.05, -0.065, -0.28], 0.007, MT);
  }
  if (key === 'launcher') {
    b(GR, 0.075, 0.09, 0.26, 0, 0, 0); part(g, tube, GN, 0, 0, -0.17, 0.088, 0.13, 0.088, Math.PI / 2); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.52; part(g, tube, 0xd9b34a, Math.cos(a) * 0.055, Math.sin(a) * 0.055, -0.238, 0.02, 0.012, 0.02, Math.PI / 2); part(g, cube, DK, Math.cos(a + 0.52) * 0.087, Math.sin(a + 0.52) * 0.087, -0.17, 0.012, 0.012, 0.1); }
    t(DK, 0.042, 0.34, 0, 0.055, -0.4); t(GR, 0.05, 0.05, 0, 0.055, -0.55); t(0x0c0d10, 0.032, 0.004, 0, 0.055, -0.577); b(GN, 0.06, 0.05, 0.16, 0, 0.0, -0.36); b(DK, 0.034, 0.1, 0.036, 0, -0.07, -0.36); grip(DK); guard(-0.02); rail(-0.02, 0.18, 0.052); reflex(-0.02, 0.1, 0x5cff6a); t(DK, 0.02, 0.18, 0, 0, 0.21); b(GN, 0.052, 0.12, 0.1, 0, -0.02, 0.31); b(DK, 0.056, 0.135, 0.02, 0, -0.022, 0.37);
  }
  if (key === 'pistol') {
    b(MT, 0.046, 0.054, 0.27, 0, 0.03, -0.1); b(DK, 0.042, 0.034, 0.23, 0, -0.012, -0.08); t(DK, 0.012, 0.03, 0, 0.034, -0.245); for (let i = 0; i < 5; i++) part(g, cube, GR, 0, 0.03, 0 + i * 0.008, 0.048, 0.042, 0.003); b(DK, 0.01, 0.012, 0.012, 0, 0.063, -0.22); for (const s of [-1, 1]) b(DK, 0.01, 0.014, 0.012, s * 0.013, 0.063, 0.02); grip(DK, 0.022, -0.09); b(GR, 0.047, 0.014, 0.075, 0, -0.176, 0.046, -0.3); guard(-0.045);
  }
  return bake(g, GLOSS);
}
export const gunModel = key => (gunCache[key] ||= buildGun(key)).clone();
// height of each gun's sight line above its origin, used when aiming
export const SIGHT = { rifle: 0.108, smg: 0.113, shotgun: 0.066, marksman: 0.19, sniper: 0.13, launcher: 0.1, pistol: 0.07 };
// where the two hands hold each gun: [right hand], [left hand]
const HOLD = { rifle: [[0.005, -0.11, 0.07], [-0.01, -0.06, -0.33]], smg: [[0.005, -0.1, 0.06], [-0.01, -0.1, -0.24]], shotgun: [[0.005, -0.06, 0.12], [-0.01, -0.06, -0.36]], marksman: [[0.005, -0.11, 0.07], [-0.01, -0.05, -0.34]], sniper: [[0.005, -0.08, 0.1], [-0.01, -0.07, -0.36]], launcher: [[0.005, -0.11, 0.07], [-0.01, -0.12, -0.36]], pistol: [[0.005, -0.08, 0.035], [-0.035, -0.095, 0.02]] };
function hand(g, [x, y, z], s, skin) { part(g, ball, skin, x, y, z, 0.05, 0.048, 0.058); for (let i = 0; i < 3; i++) part(g, ball, skin, x - s * 0.036, y + 0.022 - i * 0.022, z - 0.022, 0.024, 0.014, 0.024); part(g, ball, skin, x + s * 0.03, y + 0.034, z - 0.012, 0.016, 0.016, 0.034); }
// the first-person view: gun, hands and sleeves
export function firstPerson(key, shell, sleeve) {
  const g = new T.Group(), h = new T.Group(), [r, l] = HOLD[key], skin = SHELLS[shell]; hand(h, r, 1, skin); hand(h, l, -1, skin);
  link(h, [r[0] + 0.02, r[1] - 0.04, r[2] + 0.08], [0.16, -0.36, 0.62], 0.055, sleeve); link(h, [l[0] - 0.03, l[1] - 0.05, l[2] + 0.07], [-0.3, -0.42, 0.42], 0.055, sleeve); part(h, new T.TorusGeometry(0.052, 0.012, 8, 16), 0xf4f1ea, r[0] + 0.03, r[1] - 0.055, r[2] + 0.1, 1, 1, 1, 0.5); part(h, new T.TorusGeometry(0.052, 0.012, 8, 16), 0xf4f1ea, l[0] - 0.045, l[1] - 0.07, l[2] + 0.1, 1, 1, 1, 0.6, -0.5);
  g.add(gunModel(key), bake(h)); return g;
}

/* ---------- hats and outfits ---------- */
function hat(g, i) {
  if (i === 1) { part(g, lathe(1.27, 1.43, 0.02), 0x22252e, 0, 0, 0); part(g, chamfer(0.76, 0.035, 0.76), 0x2b2f3b, 0, 1.5, 0, 1, 1, 1, 0.04, 0.6); part(g, ball, 0xf7c948, 0, 1.525, 0, 0.03, 0.02, 0.03); link(g, [0, 1.523, 0], [0.36, 1.51, 0.1], 0.008, 0xf7c948); link(g, [0.36, 1.51, 0.1], [0.37, 1.33, 0.1], 0.008, 0xf7c948); part(g, new T.ConeGeometry(0.03, 0.11, 10), 0xf7c948, 0.37, 1.28, 0.1); }
  if (i === 2) { part(g, new T.SphereGeometry(0.38, 28, 14, 0, 6.284, 0, 1.55), 0xf7c948, 0, 1.24, 0, 1, 0.95, 1.05); part(g, new T.CylinderGeometry(0.43, 0.45, 0.035, 30), 0xf7c948, 0, 1.245, -0.04, 1, 1, 1.08); for (const x of [-0.1, 0, 0.1]) part(g, chamfer(0.035, 0.05, 0.56, 0.02), 0xffe08a, x, 1.59 - Math.abs(x) * 0.25, 0); part(g, tube, 0xffffff, 0, 1.38, -0.37, 0.07, 0.05, 0.07, Math.PI / 2 - 0.35); part(g, tube, 0xfff3b0, 0, 1.385, -0.4, 0.05, 0.02, 0.05, Math.PI / 2 - 0.35); }
  if (i === 3) { part(g, new T.CylinderGeometry(0.25, 0.345, 0.26, 28), 0x4f8f6a, 0, 1.45, 0); part(g, new T.CylinderGeometry(0.348, 0.352, 0.05, 28), 0x2f5f45, 0, 1.35, 0); part(g, new T.CylinderGeometry(0.35, 0.53, 0.13, 28, 1, true), new T.MeshLambertMaterial({ color: 0x4f8f6a }), 0, 1.28, 0); part(g, new T.CylinderGeometry(0.34, 0.51, 0.12, 28), 0x3f7758, 0, 1.272, 0); }
  if (i === 4) { part(g, new T.TorusGeometry(0.44, 0.032, 10, 30, Math.PI), 0x22252e, 0, 1.13, 0); part(g, new T.TorusGeometry(0.44, 0.045, 10, 16, 1.1), 0x3a3f4c, 0, 1.13, 0, 1, 1, 1, 0, 0, 1.02); for (const s of [-1, 1]) { part(g, tube, 0x22252e, s * 0.41, 1.08, 0, 0.13, 0.08, 0.13, 0, 0, Math.PI / 2); part(g, tube, 0xe2503a, s * 0.455, 1.08, 0, 0.09, 0.03, 0.09, 0, 0, Math.PI / 2); } }
  if (i === 5) { part(g, lathe(1.2, 1.26, 0.012, 2), 0x22252e, 0, 0, 0); part(g, chamfer(0.5, 0.17, 0.1, 0.045), 0x3c4354, 0, 1.23, -0.33, 1, 1, 1, -0.35); for (const s of [-1, 1]) part(g, chamfer(0.19, 0.11, 0.03, 0.02), 0x8fe6f2, s * 0.115, 1.243, -0.378, 1, 1, 1, -0.35); }
}
const shade = (c, k) => new T.Color(c).multiplyScalar(k).getHex();
function outfit(g, cls, kit, badge) {
  const f = (h, o = 0) => -(rAt(h) + o), W = 0xf6f3ec, coat = cls === 'labrat';
  part(g, lathe(0.05, 0.3, 0.012, 8), coat ? 0x4d5a72 : shade(kit, 0.6), 0, 0, 0); part(g, lathe(0.27, 0.66, 0.02), coat ? 0xf1f4f5 : kit, 0, 0, 0); part(g, lathe(0.27, 0.315, 0.03, 2), 0x3a2b22, 0, 0, 0); part(g, chamfer(0.09, 0.06, 0.02), 0xd9b34a, 0, 0.292, f(0.29, 0.035)); part(g, lathe(0.635, 0.675, 0.032, 2), coat ? badge : shade(kit, 1.35), 0, 0, 0);
  const row = (c, x = 0) => { for (const h of [0.4, 0.49, 0.58]) part(g, ball, c, x, h, f(h, 0.024), 0.016, 0.016, 0.01); };
  if (cls === 'topper') { part(g, chamfer(0.17, 0.32, 0.02), W, 0, 0.5, f(0.5, 0.014), 1, 1, 1, -0.06); part(g, chamfer(0.05, 0.24, 0.02), 0xc23a2e, 0, 0.5, f(0.5, 0.028), 1, 1, 1, -0.06); for (const s of [-1, 1]) part(g, chamfer(0.07, 0.26, 0.02), shade(kit, 0.75), s * 0.1, 0.53, f(0.53, 0.012), 1, 1, 1, -0.06, s * 0.2, s * -0.22); }
  if (cls === 'bench') { part(g, new T.TorusGeometry(0.47, 0.055, 10, 28), shade(kit, 0.8), 0, 0.69, 0, 1, 1, 1, Math.PI / 2); part(g, chamfer(0.3, 0.12, 0.03, 0.02), shade(kit, 0.78), 0, 0.41, f(0.41, 0.022)); for (const s of [-1, 1]) link(g, [s * 0.06, 0.66, f(0.66, 0.04)], [s * 0.07, 0.52, f(0.52, 0.035)], 0.009, W); }
  if (cls === 'dayschol') { row(W); for (const s of [-1, 1]) part(g, new T.TorusGeometry(0.2, 0.028, 8, 16, 2.6), 0x3b4a2f, s * 0.24, 0.52, -0.3, 1, 1, 1, 0, s * 0.75, 0.3); }
  if (cls === 'invig') { row(0xd9b34a, 0); part(g, chamfer(0.13, 0.16, 0.02), 0x8a5a34, -0.22, 0.47, -0.42, 1, 1, 1, -0.05, 0.5); part(g, chamfer(0.11, 0.13, 0.01), W, -0.225, 0.47, -0.434, 1, 1, 1, -0.05, 0.5); }
  if (cls === 'fresher') { for (const h of [0.42, 0.52]) part(g, lathe(h, h + 0.04, 0.026, 2), W, 0, 0, 0); part(g, lathe(1.17, 1.23, 0.012, 2), shade(kit, 1.1), 0, 0, 0); }
  if (coat) { part(g, cube, 0xb9c3c8, 0, 0.47, f(0.47, 0.024), 0.008, 0.36, 0.006, -0.04); row(0x5b6270, 0.03); part(g, chamfer(0.12, 0.1, 0.012), 0xdfe5e8, 0.2, 0.52, -0.425, 1, 1, 1, 0, -0.45); for (const [x, c] of [[0.175, 0x57c26a], [0.215, 0x3f8fe0]]) link(g, [x, 0.55, -0.44], [x, 0.61, -0.45], 0.009, c); }
  // ID card on a lanyard
  for (const s of [-1, 1]) link(g, [s * 0.17, 0.7, f(0.7) * 0.93], [s * 0.035 + 0.12, 0.56, f(0.55, 0.045)], 0.009, badge); part(g, chamfer(0.12, 0.15, 0.012), 0xffffff, 0.12, 0.47, f(0.47, 0.03), 1, 1, 1, -0.05, -0.25); part(g, cube, badge, 0.121, 0.528, f(0.528, 0.036), 0.115, 0.035, 0.014, -0.05, -0.25); part(g, cube, 0x9db2c8, 0.095, 0.47, f(0.47, 0.034), 0.045, 0.055, 0.014, -0.05, -0.25);
  // backpack
  part(g, chamfer(0.42, 0.42, 0.18, 0.05), cls === 'dayschol' ? 0x3b4a2f : 0x39414f, 0, 0.56, 0.5); part(g, chamfer(0.32, 0.18, 0.07, 0.03), cls === 'dayschol' ? 0x55663f : 0x505a6c, 0, 0.47, 0.6); part(g, tube, 0xb9c3cc, 0.25, 0.52, 0.48, 0.045, 0.2, 0.045); part(g, new T.TorusGeometry(0.05, 0.012, 6, 12), 0x22252e, 0, 0.79, 0.48);
}
export function eggModel(p, teams) {
  const g = new T.Group(), body = new T.Group(); g.add(body); const col = SHELLS[p.shell], kit = teams ? TEAMS[p.team].c : CLASSES[p.cls].kit, badge = teams ? TEAMS[p.team].c : 0x6b4fbf;
  const shell = new T.Mesh(eggGeo, new T.MeshPhongMaterial({ color: col, map: speckle, shininess: 48, specular: 0x555049 })); body.add(shell, new T.Mesh(hullGeo, HULL));
  const k = new T.Group(); outfit(k, p.cls, kit, badge); hat(k, p.hat);
  // face
  for (const s of [-1, 1]) { part(k, ball, 0x3a2b22, s * 0.135, 1.165, -0.355, 0.07, 0.016, 0.02, -0.4, 0, s * (p.cls === 'invig' ? 0.35 : -0.14)); part(k, ball, 0xf09a8a, s * 0.225, 0.905, -0.375, 0.05, 0.03, 0.02, 0, s * -0.5); }
  part(k, new T.TorusGeometry(0.05, 0.011, 6, 14, Math.PI), 0x3a2b22, 0, 0.915, -0.436, 1, 1, 1, 0.1, 0, Math.PI);
  if (p.cls === 'invig') { for (const s of [-1, 1]) part(k, new T.TorusGeometry(0.095, 0.011, 8, 22), 0x22252e, s * 0.13, 1.03, -0.425, 1, 1, 1, -0.15, s * -0.22); link(k, [-0.04, 1.04, -0.44], [0.04, 1.04, -0.44], 0.009, 0x22252e); }
  body.add(bake(k));
  const ey = new T.Group(); for (const s of [-1, 1]) { part(ey, ball, 0xffffff, s * 0.13, 0, -0.385, 0.07, 0.088, 0.035, -0.18, s * -0.28); part(ey, ball, 0x2b2016, s * 0.125, -0.006, -0.413, 0.038, 0.054, 0.016, -0.18, s * -0.25); part(ey, ball, 0xffffff, s * 0.125 + 0.014, 0.024, -0.428, 0.012, 0.016, 0.006); }
  const eyes = bake(ey, GLOSS); eyes.position.y = 1.03; body.add(eyes);
  const crack = new T.Mesh(crackGeo, CRACK); crack.visible = false; body.add(crack);
  const shoe = new T.Group(); part(shoe, ball, 0xf4f1ea, 0, 0.0, -0.02, 0.125, 0.035, 0.18); part(shoe, ball, teams ? shade(kit, 0.8) : 0x39414f, 0, 0.045, -0.01, 0.11, 0.07, 0.155); part(shoe, cube, 0xffffff, 0, 0.105, -0.05, 0.08, 0.012, 0.02); part(shoe, cube, 0xffffff, 0, 0.095, -0.09, 0.075, 0.012, 0.02); part(shoe, tube, 0xf4f1ea, 0, 0.11, 0.05, 0.06, 0.07, 0.06);
  const sm = bake(shoe), feet = [-1, 1].map(s => { const m = s < 0 ? sm : sm.clone(); m.position.set(s * 0.17, 0.03, -0.03); g.add(m); return m; });
  const arm = new T.Group(); arm.position.set(0.3, 0.8, -0.38); body.add(arm); const key = CLASSES[p.cls].gun, sleeve = p.cls === 'labrat' && !teams ? 0xf1f4f5 : kit;
  const guns = [key, 'pistol'].map(q => { const u = new T.Group(), h = new T.Group(), [r, l] = HOLD[q]; hand(h, r, 1, col); hand(h, l, -1, col); link(h, [r[0] + 0.01, r[1] - 0.01, r[2] + 0.05], [0.13, -0.12, 0.3], 0.05, sleeve); link(h, [l[0] - 0.04, l[1] - 0.01, l[2] + 0.04], [-0.42, -0.14, 0.02], 0.05, sleeve); u.add(gunModel(q), bake(h)); u.scale.setScalar(1.22); arm.add(u); return u; }); guns[1].visible = false;
  return { g, body, shell, crack, feet, arm, guns, eyes, cls: p.cls };
}
export const grenadeModel = () => { const g = new T.Group(); part(g, ball, 0x5b7040, 0, 0, 0, 0.11, 0.14, 0.11); for (const y of [-0.06, 0, 0.06]) part(g, new T.TorusGeometry(0.108 - Math.abs(y) * 0.25, 0.008, 6, 18), 0x3f5030, 0, y, 0, 1, 1, 1, Math.PI / 2); part(g, tube, MT, 0, 0.15, 0, 0.035, 0.05, 0.035); part(g, cube, MT, 0.05, 0.12, 0, 0.012, 0.13, 0.03, 0, 0, 0.25); part(g, new T.TorusGeometry(0.035, 0.007, 6, 14), 0xd9b34a, -0.06, 0.16, 0); return bake(g, GLOSS); };
export const shellModel = () => { const g = new T.Group(); part(g, tube, 0x55663f, 0, 0, 0, 0.08, 0.16, 0.08); part(g, ball, 0xd9b34a, 0, 0.08, 0, 0.08, 0.1, 0.08); return bake(g, GLOSS); };
