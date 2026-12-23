// Everything on the 3D canvas: campus, eggs, first-person gun, effects and the campus map picture.
import * as T from '../vendor/three.min.js';
import { boxes, signs, trees, zones, pickups, classrooms, SIZE, CENTRE } from './map.js';
import { WEAPONS, CLASSES, TEAMS, SHELLS } from './data.js';
import { eggModel, gunModel, mat, part, cube, ball, tube } from './models.js';
import { sees } from './world.js';
import { EYE } from './game.js';
const W = SIZE.x1 - SIZE.x0, D = SIZE.z1 - SIZE.z0, hex = c => '#' + c.toString(16).padStart(6, '0');
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const isFlat = b => !b.solid && b.y1 - b.y0 < 0.03 && b.y0 < 0.1;

function paintGround(s) {
  const c = canvas(W * s, D * s), g = c.getContext('2d'); g.scale(s, s); g.translate(-SIZE.x0, -SIZE.z0);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const fl = boxes.filter(isFlat); 
  fl.forEach((b, i) => { g.fillStyle = hex(b.c); g.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
    if (i === 0) for (let n = 0; n < 2600; n++) { g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,190,.10)' : 'rgba(20,70,20,.10)'; g.fillRect(SIZE.x0 + rnd() * W, SIZE.z0 + rnd() * D, 0.3 + rnd() * 2, 0.2 + rnd()); }
    if (b.c === 0xc9b79a) { g.strokeStyle = 'rgba(80,60,30,.22)'; g.lineWidth = 0.05; g.beginPath(); for (let x = b.x0 + 1; x < b.x1; x++) { g.moveTo(x, b.z0); g.lineTo(x, b.z1); } for (let z = b.z0 + 1; z < b.z1; z++) { g.moveTo(b.x0, z); g.lineTo(b.x1, z); } g.stroke(); }
    if (b.c === 0xc4593f) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.08; for (const k of [0.5, 1.2, 1.9, 2.6]) g.strokeRect(b.x0 + k, b.z0 + k, b.x1 - b.x0 - 2 * k, b.z1 - b.z0 - 2 * k); }
    if (b.c === 0x4aa8c9) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.08; for (let n = 0; n < 40; n++) { const x = b.x0 + 1 + rnd() * (b.x1 - b.x0 - 3), z = b.z0 + 0.5 + rnd() * (b.z1 - b.z0 - 1); g.beginPath(); g.moveTo(x, z); g.quadraticCurveTo(x + 0.5, z - 0.25, x + 1, z); g.stroke(); } } });
  return c;
}
// Top-down campus plan, used for the minimap and the big map.
export const PLAN = 8;
export function paintPlan(labels) {
  const c = canvas(W * PLAN, D * PLAN), g = c.getContext('2d'); g.scale(PLAN, PLAN); g.translate(-SIZE.x0, -SIZE.z0);
  for (const b of boxes) if (isFlat(b)) { g.fillStyle = hex(b.c); g.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); }
  for (const t of trees) { g.fillStyle = '#3f7d35'; g.beginPath(); g.arc(t.x, t.z, 1.3 * t.s, 0, 7); g.fill(); }
  for (const b of [...boxes].filter(b => b.solid && b.y1 - b.y0 > 0.3).sort((a, b) => a.y1 - b.y1)) { g.fillStyle = hex(b.c); g.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); }
  g.strokeStyle = '#1d2a5a'; g.lineWidth = 0.35; for (const z of zones) if (!/LAKE|STADIUM|GATE|GROUND|COURT|WOODYS|RAILWAY/.test(z.s)) g.strokeRect(z.x0, z.z0, z.x1 - z.x0, z.z1 - z.z0);
  if (labels) { g.textAlign = 'center'; g.textBaseline = 'middle'; for (const z of zones) { const t = z.s; g.font = '700 2.5px "Atkinson Hyperlegible",sans-serif'; const w = g.measureText(t).width + 1.4, x = (z.x0 + z.x1) / 2, y = (z.z0 + z.z1) / 2; g.fillStyle = '#fffaf0'; g.fillRect(x - w / 2, y - 1.7, w, 3.4); g.fillStyle = '#1d2a5a'; g.fillText(t, x, y + 0.1); } }
  return c;
}

export class View {
  constructor(el) {
    this.r = new T.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.autoClear = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(75, 1, 0.08, 400); this.cam.rotation.order = 'YXZ'; this.scene.fog = new T.Fog(0xcfe6f2, 70, 210);
    this.vm = new T.Scene(); this.vmCam = new T.PerspectiveCamera(58, 1, 0.01, 10); this.vm.add(new T.HemisphereLight(0xffffff, 0x99886a, 2.6)); const vl = new T.DirectionalLight(0xfff2d0, 2); vl.position.set(-1, 2, 1); this.vm.add(vl);
    this.gunG = new T.Group(); this.gunG.scale.setScalar(0.8); this.vm.add(this.gunG); this.eggs = new Map(); this.projs = new Map(); this.kick = 0; this.bob = 0; this.shake = 0; this.eyeY = null; this.quality = 1; this.slow = 0;
    this.buildWorld(); this.buildFx(); addEventListener('resize', () => this.size()); this.size();
  }
  size() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio, 2) * this.quality); this.r.setSize(w, h, false); this.cam.aspect = this.vmCam.aspect = w / h; this.cam.updateProjectionMatrix(); this.vmCam.updateProjectionMatrix(); }
  buildWorld() {
    const S = this.scene; S.add(new T.HemisphereLight(0xf2f8ff, 0xe6d6b8, 2.2));
    const sun = new T.DirectionalLight(0xffedc4, 2.3); sun.position.set(-55, 80, 48); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -98, right: 98, top: 72, bottom: -72, near: 1, far: 240 }); sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; S.add(sun);
    this.r.shadowMap.autoUpdate = false; this.r.shadowMap.needsUpdate = true;
    const sc = canvas(16, 256), sg = sc.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3f93d6'); gr.addColorStop(0.36, '#8cc6ea'); gr.addColorStop(0.5, '#fdf0d2'); gr.addColorStop(1, '#cfe6f2'); sg.fillStyle = gr; sg.fillRect(0, 0, 16, 256);
    S.add(new T.Mesh(new T.SphereGeometry(300, 24, 16), new T.MeshBasicMaterial({ map: tex(sc), side: T.BackSide, fog: false })));
    const ground = new T.Mesh(new T.PlaneGeometry(W, D), new T.MeshLambertMaterial({ map: tex(paintGround(22)) })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.add(ground);
    const far = new T.Mesh(new T.CircleGeometry(290, 40), mat(0xa9bf7c)); far.rotation.x = -Math.PI / 2; far.position.y = -0.3; S.add(far);
    // Vellore's rocky hills on the skyline
    for (const [a, r, s] of [[0.3, 190, 46], [0.75, 205, 60], [1.25, 190, 38], [2.2, 200, 52], [2.8, 185, 40], [3.7, 200, 58], [4.4, 190, 36], [5.2, 205, 55], [5.8, 190, 42]]) { const m = new T.Mesh(new T.IcosahedronGeometry(s, 1), new T.MeshLambertMaterial({ color: 0xb79c7d, flatShading: true })); m.position.set(Math.cos(a) * r, -s * 0.35, Math.sin(a) * r); m.scale.set(1.5, 0.8, 1.2); m.rotation.y = a * 5; S.add(m); }
    // every box in one mesh
    const P = [], N = [], C = [], F = [[1, 0, 0, 0.93], [-1, 0, 0, 0.93], [0, 1, 0, 1], [0, -1, 0, 0.8], [0, 0, 1, 0.98], [0, 0, -1, 0.98]], col = new T.Color();
    for (const b of boxes) { if (isFlat(b)) continue; for (const [nx, ny, nz, sh] of F) {
      if (ny === -1 && b.y0 <= 0) continue; const X = [b.x0, b.x1], Y = [b.y0, b.y1], Z = [b.z0, b.z1]; let q;
      if (nx) { const x = X[nx > 0 ? 1 : 0]; q = [[x, Y[0], Z[1]], [x, Y[0], Z[0]], [x, Y[1], Z[0]], [x, Y[1], Z[1]]]; if (nx < 0) q.reverse(); }
      else if (ny) { const y = Y[ny > 0 ? 1 : 0]; q = [[X[0], y, Z[1]], [X[1], y, Z[1]], [X[1], y, Z[0]], [X[0], y, Z[0]]]; if (ny < 0) q.reverse(); }
      else { const z = Z[nz > 0 ? 1 : 0]; q = [[X[0], Y[0], z], [X[1], Y[0], z], [X[1], Y[1], z], [X[0], Y[1], z]]; if (nz < 0) q.reverse(); }
      col.set(b.c).multiplyScalar(sh); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...q[i]); N.push(nx, ny, nz); C.push(col.r, col.g, col.b); } } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; S.add(m);
    // trees
    const o = new T.Object3D(), leaf = trees.filter(t => !t.palm), palm = trees.filter(t => t.palm);
    const blobs = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), leaf.length * 3), fr = new T.InstancedMesh(new T.ConeGeometry(0.32, 2.6, 4), mat(0x5d9c42), palm.length * 8);
    leaf.forEach((t, i) => [[0, 3.6, 0, 1.6], [0.9, 3, 0.5, 1.1], [-0.8, 3.1, -0.5, 1.2]].forEach(([x, y, z, s], j) => { o.position.set(t.x + x * t.s, y * t.s, t.z + z * t.s); o.scale.setScalar(s * t.s); o.rotation.set(i, j, i * 2); o.updateMatrix(); blobs.setMatrixAt(i * 3 + j, o.matrix); blobs.setColorAt(i * 3 + j, col.set([0x5f9f45, 0x6fae4c, 0x528f3f][(i + j) % 3])); }));
    palm.forEach((t, i) => { const tr = new T.Mesh(new T.CylinderGeometry(0.14, 0.24, 5, 8), mat(0x9a7a52)); tr.position.set(t.x, 2.5, t.z); tr.castShadow = true; S.add(tr); for (let j = 0; j < 8; j++) { const a = j / 8 * 6.283; o.position.set(t.x + Math.cos(a) * 1.1, 4.85, t.z + Math.sin(a) * 1.1); o.scale.set(1, 1, 0.35); o.rotation.set(0, -a, -Math.PI / 2 - 0.35, 'YXZ'); o.updateMatrix(); fr.setMatrixAt(i * 8 + j, o.matrix); } });
    blobs.castShadow = fr.castShadow = true; S.add(blobs, fr);
    for (const s of signs) { const h = 1.1, c = canvas(1024, Math.round(1024 * h / s.w)), g = c.getContext('2d'); g.fillStyle = s.bg || '#1d2a5a'; g.fillRect(0, 0, c.width, c.height); let f = c.height * 0.62; g.font = `400 ${f}px "Bungee",sans-serif`; const w = g.measureText(s.t).width; if (w > 960) f *= 960 / w; g.font = `400 ${f}px "Bungee",sans-serif`; g.fillStyle = '#fff6df'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.t, 512, c.height * 0.53); const q = new T.Mesh(new T.PlaneGeometry(s.w, h), new T.MeshLambertMaterial({ map: tex(c) })); q.position.set(s.x, s.y, s.z); q.rotation.y = s.ry; S.add(q); }
    // pickups
    this.picks = pickups.map(p => { const g = new T.Group(); g.position.set(p.x, p.y, p.z); const i = new T.Group(); g.add(i);
      if (p.t === 'coffee') { part(i, tube, 0xc9ced8, 0, 0.2, 0, 0.3, 0.08, 0.3); part(i, new T.CylinderGeometry(0.2, 0.15, 0.42, 16), 0xe3e6ec, 0, 0.44, 0, 1, 1, 1); part(i, tube, 0x8a5a33, 0, 0.65, 0, 0.17, 0.02, 0.17); part(i, ball, 0xf3dcb8, 0, 0.66, 0, 0.12, 0.05, 0.12); }
      if (p.t === 'ammo') { part(i, cube, 0x23408e, 0, 0.35, 0, 0.55, 0.4, 0.38); part(i, cube, 0xf7c948, 0, 0.35, 0, 0.57, 0.12, 0.4); part(i, cube, 0xfff6df, 0, 0.57, 0, 0.45, 0.05, 0.3); }
      if (p.t === 'nade') { for (const [x, z] of [[-0.14, 0], [0.14, 0.05], [0, -0.16]]) part(i, ball, 0xffffff, x, 0.35, z, 0.19, 0.1, 0.19); part(i, tube, 0x4f8a3c, 0, 0.25, 0, 0.36, 0.03, 0.36); }
      const ring = new T.Mesh(new T.RingGeometry(0.42, 0.52, 28), new T.MeshBasicMaterial({ color: { coffee: 0xff8a5c, ammo: 0xf7c948, nade: 0xffffff }[p.t], transparent: true, opacity: 0.85 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring); S.add(g); return { g, i }; });
    // objectives
    this.ticket = new T.Group(); part(this.ticket, cube, 0xfff6df, 0, 0, 0, 0.75, 0.5, 0.04); part(this.ticket, cube, 0xf7c948, 0, 0.17, 0, 0.76, 0.12, 0.05); part(this.ticket, cube, 0x1d2a5a, 0.2, -0.06, 0, 0.2, 0.22, 0.05); S.add(this.ticket);
    this.ring = new T.Mesh(new T.CylinderGeometry(1, 1, 3.4, 40, 1, true), new T.MeshBasicMaterial({ color: 0xf7c948, transparent: true, opacity: 0.25, side: T.DoubleSide, depthWrite: false })); this.ring.position.y = 1.7; S.add(this.ring); this.ticket.visible = this.ring.visible = false;
  }
  buildFx() {
    this.bits = []; this.bitM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0xffffff }), 420); this.bitM.frustumCulled = false; const z = new T.Matrix4().makeScale(0, 0, 0), c = new T.Color(1, 1, 1); for (let i = 0; i < 420; i++) { this.bitM.setMatrixAt(i, z); this.bitM.setColorAt(i, c); } this.scene.add(this.bitM); this.tmp = new T.Object3D(); this.col = c;
    this.tr = Array.from({ length: 60 }, () => { const m = new T.Mesh(cube, new T.MeshBasicMaterial({ color: 0xfff2b0, transparent: true })); m.visible = false; this.scene.add(m); return { m, t: 0 }; }); this.tri = 0;
    this.booms = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.SphereGeometry(1, 18, 12), new T.MeshBasicMaterial({ color: 0xffd25e, transparent: true, depthWrite: false })); m.visible = false; this.scene.add(m); return { m, t: 9, r: 4 }; }); this.bi = 0;
    this.yolks = Array.from({ length: 30 }, () => { const m = new T.Group(); part(m, ball, 0xfffdf5, 0, 0, 0, 0.75, 0.025, 0.62); part(m, ball, 0xf9b31c, 0.08, 0.04, 0, 0.27, 0.12, 0.27); m.visible = false; this.scene.add(m); return m; }); this.yi = 0;
    this.flash = new T.Mesh(new T.IcosahedronGeometry(0.09, 0), new T.MeshBasicMaterial({ color: 0xffe487 })); this.flash.visible = false; this.vm.add(this.flash);
  }
  burst(x, y, z, n, colors, v = 3, s = 0.08, life = 0.9) { for (let i = 0; i < n; i++) { if (this.bits.length >= 420) this.bits.shift(); this.bits.push({ x, y, z, vx: (Math.random() - 0.5) * v * 2, vy: Math.random() * v * 1.3, vz: (Math.random() - 0.5) * v * 2, s: s * (0.5 + Math.random()), t: life * (0.6 + Math.random() * 0.6), r: Math.random() * 9, c: colors[i % colors.length] }); } }
  tracer(ax, ay, az, bx, by, bz, c = 0xfff2b0) { const t = this.tr[this.tri = (this.tri + 1) % this.tr.length], d = Math.hypot(bx - ax, by - ay, bz - az); if (d < 0.5) return; t.m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); t.m.scale.set(0.022, 0.022, d); t.m.lookAt(bx, by, bz); t.m.material.color.set(c); t.m.visible = true; t.t = 0.09; }
  onShot(ev, e, me) {
    const w = WEAPONS[ev.w]; let ax, ay, az;
    if (e === me) { const c = this.cam, s = Math.sin(c.rotation.y), k = Math.cos(c.rotation.y); ax = c.position.x + k * 0.22 - s * 0.6; ay = c.position.y - 0.16 + Math.sin(c.rotation.x) * 0.6; az = c.position.z - s * 0.22 - k * 0.6; }
    else { const s = Math.sin(e.yaw), k = Math.cos(e.yaw); ax = e.x + k * 0.36 - s * 0.9; ay = e.y + 0.85; az = e.z - s * 0.36 - k * 0.9; const v = this.eggs.get(e.id); if (v) v.recoil = 0.12; }
    const c = { redpen: 0xff5a4a, chalk: 0xffffff, stapler: 0xd8e4ee, compass: 0xffe08a }[ev.w];
    for (const [x, y, z, hit] of ev.e) { this.tracer(ax, ay, az, x, y, z, c); hit ? this.burst(x, y, z, 4, [0xfff3dd, 0xf9b31c], 2, 0.06, 0.5) : this.burst(x, y, z, w.pellets ? 1 : 3, [0xe8dcc0, 0xb8a888], 1.5, 0.05, 0.45); }
  }
  onBoom(ev, me) { const b = this.booms[this.bi = (this.bi + 1) % 8]; b.m.position.set(ev.x, ev.y, ev.z); b.t = 0; b.r = ev.t0 === 'nade' ? 4.2 : 3; b.m.material.color.set(ev.t0 === 'nade' ? 0xfff6df : 0x8df07a); b.m.visible = true; this.burst(ev.x, ev.y + 0.2, ev.z, 26, ev.t0 === 'nade' ? [0xffffff, 0xf3e6c8, 0xd98a3a] : [0x6fdc6f, 0xc9ffd0, 0xffffff], 6, 0.13); if (me) this.shake = Math.max(this.shake, 0.5 - Math.hypot(ev.x - me.x, ev.z - me.z) / 24); }
  onKill(e) { this.burst(e.x, e.y + 0.7, e.z, 34, [SHELLS[e.shell], SHELLS[e.shell], 0xf9b31c], 4, 0.16, 1.3); let y = e.y; const m = this.yolks[this.yi = (this.yi + 1) % 30]; m.position.set(e.x, y + 0.04, e.z); m.rotation.y = Math.random() * 6; m.visible = true; m.userData.t = 14; }
  tag(e, team) { const c = canvas(512, 96), g = c.getContext('2d'); g.font = '700 54px "Atkinson Hyperlegible",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,26,50,.85)'; g.strokeText(e.name, 256, 48); g.fillStyle = team ? (e.team ? '#ffb3a6' : '#a9ccff') : '#fff6df'; g.fillText(e.name, 256, 48); const s = new T.Sprite(new T.SpriteMaterial({ map: tex(c), transparent: true, depthWrite: false })); s.scale.set(2.2, 0.41, 1); s.position.y = 2; return s; }
  egg(e, g) {
    let v = this.eggs.get(e.id); if (v && v.cls === e.cls) return v; if (v) this.drop(e.id);
    v = eggModel(e, g.M.teams); v.tag = this.tag(e, g.M.teams); v.g.add(v.tag); v.shadow = new T.Mesh(new T.CircleGeometry(0.46, 20), new T.MeshBasicMaterial({ color: 0x1a2030, transparent: true, opacity: 0.32, depthWrite: false })); v.shadow.rotation.x = -Math.PI / 2; v.shadow.position.y = 0.03; v.g.add(v.shadow); v.walk = 0; v.recoil = 0; v.seenT = 0; v.seen = false; this.scene.add(v.g); this.eggs.set(e.id, v); return v;
  }
  drop(id) { const v = this.eggs.get(id); if (v) { this.scene.remove(v.g); v.tag.material.map.dispose(); this.eggs.delete(id); } }
  clear() { for (const id of [...this.eggs.keys()]) this.drop(id); for (const m of this.projs.values()) this.scene.remove(m); this.projs.clear(); for (const y of this.yolks) y.visible = false; }
  effects(dt) {
    for (let i = 0; i < 420; i++) { const b = this.bits[i], o = this.tmp; if (b) { b.t -= dt; b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.03) { b.y = 0.03; b.vy *= -0.3; b.vx *= 0.7; b.vz *= 0.7; } o.position.set(b.x, b.y, b.z); o.rotation.set(b.r + b.t * 5, b.r, 0); const s = b.s * Math.min(1, b.t * 4); o.scale.set(s, s * 0.35, s); this.bitM.setColorAt(i, this.col.set(b.c)); } else o.scale.setScalar(0); o.updateMatrix(); this.bitM.setMatrixAt(i, o.matrix); if (!b && i > (this.lastBits || 0)) break; }
    this.lastBits = this.bits.length; this.bits = this.bits.filter(b => b.t > 0); this.bitM.instanceMatrix.needsUpdate = this.bitM.instanceColor.needsUpdate = true;
    for (const t of this.tr) if (t.t > 0) { t.t -= dt; t.m.material.opacity = Math.max(0, t.t / 0.09); if (t.t <= 0) t.m.visible = false; }
    for (const b of this.booms) if (b.m.visible) { b.t += dt; const k = b.t / 0.35; b.m.scale.setScalar(b.r * (0.25 + 0.75 * Math.sqrt(Math.min(1, k)))); b.m.material.opacity = Math.max(0, 0.75 * (1 - k)); if (k >= 1) b.m.visible = false; }
    for (const y of this.yolks) if (y.visible) { y.userData.t -= dt; y.scale.setScalar(Math.min(1, Math.max(0.01, y.userData.t))); if (y.userData.t <= 0) y.visible = false; }
  }
  // menu backdrop: your egg in the stadium with the campus turning behind it
  menu(dt, look, now) {
    const key = JSON.stringify(look); if (this.mk !== key) { if (this.mEgg) this.scene.remove(this.mEgg.g); this.mk = key; this.mEgg = eggModel({ ...look, team: 0 }, false); this.scene.add(this.mEgg.g); }
    const a = now * 0.09, c = this.cam, narrow = innerWidth < 860; this.mEgg.g.visible = true; this.mEgg.g.position.set(CENTRE.x, 0, CENTRE.z); this.mEgg.g.rotation.y = a + 0.35 + Math.sin(now * 0.7) * 0.25; this.mEgg.body.position.y = Math.abs(Math.sin(now * 2.2)) * 0.05;
    c.position.set(CENTRE.x + Math.sin(a + Math.PI) * 4, 1.25, CENTRE.z + Math.cos(a + Math.PI) * 4); c.rotation.set(0, a + Math.PI, 0); c.fov = 50; if (!narrow) c.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.22, -innerHeight * 0.02, innerWidth, innerHeight); else c.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.3, innerWidth, innerHeight); c.updateProjectionMatrix();
    this.picks.forEach(p => { p.i.rotation.y += dt; }); this.ticket.visible = this.ring.visible = false; this.effects(dt); this.r.clear(); this.r.render(this.scene, c);
  }
  frame(dt, g, watch) {
    if (this.mEgg) this.mEgg.g.visible = false; const me = g.me, c = this.cam, now = g.clock;
    // camera
    if (c.view?.enabled) c.clearViewOffset();
    const fw = watch || me; if (this.eyeY === null || Math.abs(fw.y - this.eyeY) > 2.5) this.eyeY = fw.y; this.eyeY += (fw.y - this.eyeY) * (1 - Math.exp(-dt * 22)); this.kick *= Math.exp(-dt * 11); this.shake = Math.max(0, this.shake - dt * 1.2);
    const key = g.gun(me), w = WEAPONS[key]; this.zoomK = (this.zoomK || 0) + ((me.zoom && me.alive ? 1 : 0) - (this.zoomK || 0)) * (1 - Math.exp(-dt * 18));
    if (me.alive) { const sp = Math.hypot(me.vx, me.vz); this.bob += dt * sp * 1.5; c.position.set(me.x, this.eyeY + EYE + Math.sin(this.bob) * 0.025 * Math.min(1, sp / 6), me.z); c.rotation.set(me.pitch + this.kick * 0.6 + (Math.random() - 0.5) * this.shake * 0.12, me.yaw + (Math.random() - 0.5) * this.shake * 0.12, 0); }
    else { const t = watch || me, a = now * 0.4; c.position.set(t.x + Math.sin(a) * 3.2, t.y + 3, t.z + Math.cos(a) * 3.2); if (!sees(t.x, t.y + 1, t.z, c.position.x, c.position.y, c.position.z)) c.position.set(t.x, t.y + 3.4, t.z + 0.1); c.lookAt(t.x, t.y + 0.7, t.z); }
    const fov = this.fov / (1 + (w.zoom - 1) * this.zoomK); if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; } c.updateProjectionMatrix();
    // eggs
    for (const id of this.eggs.keys()) if (!g.ents.has(id)) this.drop(id);
    for (const e of g.ents.values()) {
      const v = this.egg(e, g); v.g.visible = e.alive && e !== me; if (!v.g.visible) continue; v.g.position.set(e.x, e.y, e.z); v.g.rotation.y = e.yaw;
      const sp = Math.hypot(e.vx, e.vz); v.walk += dt * sp * 1.9; v.recoil *= Math.exp(-dt * 14); v.body.position.y = 0.05 + Math.abs(Math.sin(v.walk)) * 0.07 * Math.min(1, sp / 4); v.body.rotation.z = Math.sin(v.walk) * 0.06 * Math.min(1, sp / 4); v.body.rotation.x = -e.pitch * 0.12 - Math.min(0.12, sp * 0.014);
      v.feet.forEach((f, i) => { const q = v.walk + i * Math.PI; f.position.z = -0.03 + Math.cos(q) * 0.2 * Math.min(1, sp / 4); f.position.y = 0.05 + Math.max(0, Math.sin(q)) * 0.12 * Math.min(1, sp / 4); });
      v.arm.rotation.x = e.pitch + (e.reload > 0 ? -0.7 : 0); v.arm.position.z = -0.3 + v.recoil; v.guns[0].visible = !e.slot; v.guns[1].visible = !!e.slot; v.crack.visible = e.hp < 60; v.shell.material.emissive.setHex(e.boost > 0 ? 0x7a4b00 : e.shield > 0 ? 0x224488 : 0);
      const ally = g.M.teams && e.team === me.team; v.seenT -= dt; if (v.seenT <= 0) { v.seenT = 0.25; v.seen = ally || sees(c.position.x, c.position.y, c.position.z, e.x, e.y + 1.2, e.z); } v.tag.visible = v.seen; v.tag.material.depthTest = !ally; const d = Math.hypot(e.x - c.position.x, e.z - c.position.z), s = Math.min(2.6, Math.max(1, d / 14)) * c.fov / 75; v.tag.scale.set(2.2 * s, 0.41 * s, 1);
    }
    // projectiles
    for (const [p, m] of this.projs) if (p.dead || !g.projs.includes(p)) { this.scene.remove(m); this.projs.delete(p); }
    for (const p of g.projs) { let m = this.projs.get(p); if (!m) { m = new T.Group(); if (p.t0 === 'nade') part(m, ball, 0xffffff, 0, 0, 0, 0.2, 0.11, 0.2); else { part(m, ball, 0x6fdc6f, 0, 0, 0, 0.14, 0.14, 0.14); part(m, tube, 0xdff5ff, 0, 0.17, 0, 0.05, 0.14, 0.05); } this.scene.add(m); this.projs.set(p, m); } m.position.set(p.x, p.y, p.z); m.rotation.set(p.t * 9, p.t * 4, 0); }
    this.picks.forEach((p, i) => { p.g.visible = g.pick[i] <= 0; p.i.rotation.y += dt * 1.6; p.i.position.y = Math.sin(now * 2 + i) * 0.08 + 0.08; });
    const o = g.obj; this.ticket.visible = g.mode === 'ticket' && !!o && o.by !== me.id; if (this.ticket.visible) { const h = g.ents.get(o.by); this.ticket.position.set(h ? h.x : o.x, (h ? h.y + 2.5 : o.y + 1) + Math.sin(now * 3) * 0.12, h ? h.z : o.z); this.ticket.rotation.y = now * 2; }
    this.ring.visible = g.mode === 'attend' && !!o; if (this.ring.visible) { const q = classrooms[o.i]; this.ring.position.set(q.x, 1.7, q.z); this.ring.scale.set(q.r, 1, q.r); this.ring.material.color.set(o.own === 0 || o.own === 1 ? TEAMS[o.own].c : 0xf7c948); }
    this.effects(dt);
    // first-person gun
    if (this.vk !== key) { this.vk = key; if (this.vg) this.gunG.remove(this.vg); this.vg = gunModel(key); this.gunG.add(this.vg); part(this.vg, ball, 0xfff3dd, 0.01, -0.13, 0.1, 0.07, 0.07, 0.07); part(this.vg, ball, 0xfff3dd, -0.05, -0.08, -0.22, 0.065, 0.065, 0.065); this.raise = 1; }
    this.raise = Math.max(0, (this.raise || 0) - dt * 4); this.whackT = Math.max(0, (this.whackT || 0) - dt * 3.2); this.vg.children.slice(-2).forEach(m => { m.material = this.skin ||= new T.MeshLambertMaterial(); m.material.color.set(SHELLS[me.shell]); });
    const z = this.zoomK, rl = me.reload > 0 ? Math.sin(Math.PI * Math.min(1, me.reload / w.reload)) : 0, k = this.kick, wh = Math.sin(this.whackT * Math.PI), mv = Math.min(1, Math.hypot(me.vx, me.vz) / 6) * (1 - z);
    this.gunG.position.set(0.24 * (1 - z) * Math.min(1, innerWidth / innerHeight) + Math.cos(this.bob * 0.5) * 0.012 * mv - wh * 0.2, -0.23 + 0.055 * z + Math.sin(this.bob) * 0.01 * mv - rl * 0.14 - this.raise * 0.3, -0.52 + k * 1.5 - wh * 0.3); this.gunG.rotation.set(k * 2 - rl * 0.7 - this.raise * 0.6, 0.05 * (1 - z) + wh * 0.9, rl * 0.35);
    this.flash.visible = me.alive && k > 0 && now - (this.fired || -9) < 0.045; this.flash.position.set(this.gunG.position.x, this.gunG.position.y + 0.03, -1.15); this.flash.rotation.z = now * 50;
    this.gunG.visible = me.alive && !(w.scope && z > 0.6);
    this.r.clear(); this.r.render(this.scene, c); if (me.alive) { this.r.clearDepth(); this.r.render(this.vm, this.vmCam); }
    // drop the resolution if the machine is struggling
    if (dt > 0.03 && dt < 0.2) this.slow += dt; else this.slow = Math.max(0, this.slow - dt * 0.5); if (this.slow > 3 && this.quality > 0.5) { this.quality = Math.max(0.5, this.quality - 0.2); this.slow = 0; this.size(); }
  }
}
