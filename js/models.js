// Eggs, guns and hats, built from simple shapes. No image or model files.
import * as T from '../vendor/three.min.js';
import { SHELLS, TEAMS, CLASSES } from './data.js';
const mats = new Map();
export const mat = c => { if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c })); return mats.get(c); };
const cube = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(1, 16, 12), tube = new T.CylinderGeometry(1, 1, 1, 14);
export const part = (g, geo, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, typeof c === 'number' ? mat(c) : c); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); g.add(m); return m; };
export { cube, ball, tube };

const pts = []; for (let i = 0; i <= 22; i++) { const t = i / 22 * Math.PI; pts.push(new T.Vector2(Math.max(0.0001, Math.sin(t) * 0.45 * (1 + 0.13 * Math.cos(t))), 0.76 - Math.cos(t) * 0.76)); }
export const eggGeo = new T.LatheGeometry(pts, 28);
const crackGeo = (() => { const v = []; for (const [a0, y0] of [[-1.9, 1.15], [0.6, 0.95], [2.4, 0.6]]) { let a = a0, y = y0; for (let i = 0; i < 7; i++) { const b = a + (i % 2 ? 0.2 : 0.05), c = y - (i % 2 ? 0.02 : 0.13), p = (q, h) => { const s = Math.acos(Math.max(-1, Math.min(1, (0.76 - h) / 0.76))), r = Math.sin(s) * 0.45 * (1 + 0.13 * Math.cos(s)) + 0.008; return [Math.cos(q) * r, h, Math.sin(q) * r]; }; v.push(...p(a, y), ...p(b, c)); a = b; y = c; } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); return g; })();

// Guns point along -z with the grip near the origin.
export function gunModel(key) {
  const g = new T.Group(), b = (c, x, y, z, w, h, d, rx = 0) => part(g, cube, c, x, y, z, w, h, d, rx), t = (c, x, y, z, r, l) => part(g, tube, c, x, y, z, r, l, r, Math.PI / 2);
  const K = 0x2b2f3a, W = 0xf2efe6;
  if (key === 'laptop') { b(0x8d95a5, 0, 0, -0.1, 0.09, 0.13, 0.5); b(0x39414f, 0, 0.1, 0.02, 0.32, 0.03, 0.22); b(0x57b7d8, 0, 0.125, 0.02, 0.26, 0.012, 0.14); t(K, 0, 0.01, -0.48, 0.025, 0.34); b(K, 0, -0.14, -0.13, 0.06, 0.2, 0.1, 0.2); b(K, 0, -0.12, 0.09, 0.06, 0.15, 0.07, -0.2); }
  if (key === 'chalk') { b(0x9c6236, 0, -0.01, 0.06, 0.1, 0.13, 0.4); b(0x2f5a4a, 0, 0.03, -0.24, 0.16, 0.12, 0.28); for (const x of [-0.045, 0.045]) t(W, x, 0.04, -0.5, 0.035, 0.36); b(0x9c6236, 0, -0.12, 0.12, 0.07, 0.15, 0.08, -0.25); }
  if (key === 'compass') { b(0xc9a23c, 0, 0, -0.08, 0.08, 0.11, 0.5); t(0xb9bec9, 0, 0.01, -0.55, 0.02, 0.5); part(g, tube, 0xc9a23c, 0, 0.13, -0.06, 0.05, 0.2, 0.05, Math.PI / 2); part(g, tube, 0x57b7d8, 0, 0.13, -0.165, 0.042, 0.012, 0.042, Math.PI / 2); b(K, 0, -0.13, -0.08, 0.055, 0.15, 0.09); b(K, 0, -0.12, 0.12, 0.06, 0.15, 0.07, -0.25); }
  if (key === 'redpen') { t(0xc8312b, 0, 0.01, -0.3, 0.045, 0.85); t(W, 0, 0.01, -0.78, 0.034, 0.14); part(g, new T.ConeGeometry(0.034, 0.12, 12), 0xc9a23c, 0, 0.01, -0.91, 1, 1, 1, -Math.PI / 2); b(0x7e1b17, 0, -0.02, 0.2, 0.09, 0.14, 0.24); part(g, tube, K, 0, 0.13, -0.1, 0.05, 0.32, 0.05, Math.PI / 2); part(g, tube, 0x9be0ff, 0, 0.13, 0.062, 0.042, 0.012, 0.042, Math.PI / 2); b(K, 0, -0.14, 0.1, 0.06, 0.16, 0.07, -0.25); }
  if (key === 'stapler') { b(0x2c7a78, 0, 0.05, -0.14, 0.1, 0.07, 0.5, 0.06); b(0xb9bec9, 0, -0.01, -0.14, 0.07, 0.04, 0.46); b(0x1f5553, 0, -0.05, -0.12, 0.11, 0.04, 0.52); b(K, 0, -0.17, 0.06, 0.06, 0.2, 0.08, -0.15); b(K, 0, -0.16, -0.16, 0.05, 0.18, 0.07); }
  if (key === 'flask') { t(0x6b7280, 0, 0, -0.12, 0.075, 0.6); t(0x3b4252, 0, 0, -0.42, 0.092, 0.07); part(g, ball, 0x6fdc6f, 0, 0.14, -0.05, 0.08, 0.08, 0.08); part(g, tube, 0xdff5ff, 0, 0.24, -0.05, 0.028, 0.1, 0.028); b(K, 0, -0.15, 0.08, 0.06, 0.18, 0.08, -0.2); }
  if (key === 'nib') { b(0x23408e, 0, 0.02, -0.08, 0.07, 0.09, 0.28); part(g, new T.ConeGeometry(0.035, 0.12, 4), 0xc9a23c, 0, 0.02, -0.28, 1, 1, 1, -Math.PI / 2); b(0x17295c, 0, -0.09, 0.02, 0.06, 0.15, 0.08, -0.15); }
  g.traverse(m => { m.castShadow = false; }); return g;
}
function hat(i) {
  const g = new T.Group();
  if (i === 1) { part(g, tube, 0x22252e, 0, 1.4, 0, 0.27, 0.16, 0.27); part(g, cube, 0x22252e, 0, 1.51, 0, 0.72, 0.04, 0.72, 0, 0.6); part(g, cube, 0xf7c948, 0.3, 1.38, 0.12, 0.03, 0.26, 0.03); }
  if (i === 2) { part(g, ball, 0xf7c948, 0, 1.3, 0, 0.37, 0.32, 0.37); part(g, tube, 0xf7c948, 0, 1.31, -0.05, 0.43, 0.03, 0.45); }
  if (i === 3) { part(g, new T.CylinderGeometry(0.25, 0.34, 0.24, 18), 0x4f8f6a, 0, 1.44, 0, 1, 1, 1); part(g, new T.CylinderGeometry(0.34, 0.5, 0.12, 18), 0x4f8f6a, 0, 1.28, 0, 1, 1, 1); }
  if (i === 4) { part(g, new T.TorusGeometry(0.42, 0.035, 8, 20, Math.PI), 0x22252e, 0, 1.12, 0, 1, 1, 1); for (const s of [-1, 1]) part(g, tube, 0xe2503a, s * 0.41, 1.1, 0, 0.12, 0.09, 0.12, 0, 0, Math.PI / 2); }
  if (i === 5) { part(g, new T.TorusGeometry(0.4, 0.03, 8, 24), 0x22252e, 0, 1.06, 0, 1, 1, 1, Math.PI / 2); for (const s of [-1, 1]) part(g, tube, 0x9fe3ee, s * 0.14, 1.06, -0.4, 0.12, 0.07, 0.12, Math.PI / 2, 0, 0); }
  return g;
}
export function eggModel(p, teams) {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const shell = new T.Mesh(eggGeo, new T.MeshLambertMaterial({ color: SHELLS[p.shell] })); body.add(shell);
  for (const s of [-1, 1]) { part(body, ball, 0x23262f, s * 0.13, 1.02, -0.375, 0.045, 0.075, 0.03, -0.2); part(body, ball, 0xffffff, s * 0.13 + 0.015, 1.05, -0.402, 0.014, 0.02, 0.01); }
  const col = teams ? TEAMS[p.team].c : 0x6b4fbf; part(body, new T.TorusGeometry(0.462, 0.028, 8, 28), col, 0, 0.72, 0, 1, 1, 1, Math.PI / 2 - 0.12);
  part(body, cube, 0xffffff, 0, 0.55, -0.47, 0.17, 0.22, 0.02, -0.05); part(body, cube, col, 0, 0.62, -0.483, 0.17, 0.06, 0.02, -0.05);
  body.add(hat(p.hat));
  const crack = new T.LineSegments(crackGeo, new T.LineBasicMaterial({ color: 0x4a3524 })); crack.visible = false; body.add(crack);
  const feet = [-1, 1].map(s => part(g, ball, 0x3a3f4c, s * 0.17, 0.05, -0.03, 0.12, 0.07, 0.17));
  const arm = new T.Group(); arm.position.set(0.34, 0.8, -0.3); body.add(arm);
  const guns = [gunModel(CLASSES[p.cls].gun), gunModel('nib')]; for (const q of guns) { q.scale.setScalar(1.15); arm.add(q); } guns[1].visible = false;
  part(arm, ball, shell.material, 0.02, -0.1, 0.08, 0.085, 0.085, 0.085); part(arm, ball, shell.material, -0.06, -0.06, -0.24, 0.08, 0.08, 0.08);
  return { g, body, shell, crack, feet, arm, guns, cls: p.cls };
}
