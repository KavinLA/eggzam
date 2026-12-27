// Menu, input, HUD and the main loop.
import { WEAPONS, CLASSES, MODES, LEVELS, TEAMS, SHELLS, HATS } from './data.js';
import { SIZE, zones, classrooms, pickups, trainAt } from './map.js';
import { Game, cleanName } from './game.js';
import { View, paintPlan, PLAN } from './view.js';
import { play, wake, setVol, sound, footsteps, rumble } from './sound.js';
import { sees } from './world.js';
import { hostRoom, joinRoom, readCode } from './net.js';
const $ = s => document.querySelector(s), body = document.body, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const touch = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;

/* ---------- saved choices ---------- */
let P = { name: '', cls: 'topper', shell: 0, hat: 1, mode: 'ffa', bots: 7, level: 'easy', sens: 1, fov: 78, vol: 0.6, ears: true };
try { P = { ...P, ...JSON.parse(localStorage.getItem('eggzam') || '{}') }; } catch {}
if (!CLASSES[P.cls]) P.cls = 'topper'; if (!MODES[P.mode]) P.mode = 'ffa'; if (!LEVELS[P.level]) P.level = 'easy';
const save = () => { try { localStorage.setItem('eggzam', JSON.stringify(P)); } catch {} };
const look = () => ({ name: cleanName(P.name), cls: P.cls, shell: P.shell, hat: P.hat });

let view, game = null, room = null, watch = null, plan;
/* ---------- menu ---------- */
function options(root, name, list, val, set, cls = 'opt') { const d = el('div'); for (const [k, label, color, sub] of list) { const l = el('label', cls), i = el('input'); i.type = 'radio'; i.name = name; i.value = k; i.checked = String(k) === String(val); i.onchange = () => set(k); l.append(i); if (color) { const s = el('i'); s.style.background = color; i.setAttribute('aria-label', label); l.append(s); } else { const s = el('span', '', label); if (sub) s.append(el('small', '', sub)); l.append(s); } d.append(l); } root.append(d); }
const texts = () => { const free = !!MODES[P.mode].free; $('#bots').disabled = $('#level').disabled = free; $('#botRow').hidden = free; const c = CLASSES[P.cls]; $('#classText').textContent = c.text; $('#modeText').textContent = MODES[P.mode].text; };
const clsList = Object.entries(CLASSES).map(([k, c]) => [k, c.name, null, WEAPONS[c.gun].name]);
options($('#classes'), 'cls', clsList, P.cls, k => { P.cls = k; texts(); save(); });
options($('#modes'), 'mode', Object.entries(MODES).map(([k, m]) => [k, m.name]), P.mode, k => { P.mode = k; texts(); save(); });
options($('#shells'), 'shell', SHELLS.map((c, i) => [i, 'Shell colour ' + (i + 1), '#' + c.toString(16).padStart(6, '0')]), P.shell, k => { P.shell = k; save(); }, 'sw');
options($('#reclass'), 'cls2', clsList, P.cls, k => { P.cls = k; save(); });
const fillSel = (id, list, key, f = v => v) => { const s = $(id); for (const [v, t] of list) s.append(new Option(t, v)); s.value = P[key]; s.onchange = () => { P[key] = f(s.value); save(); }; };
fillSel('#hat', HATS.map((h, i) => [i, h]), 'hat', Number); fillSel('#bots', [0, 3, 5, 7, 9].map(n => [n, n || 'None']), 'bots', Number); fillSel('#level', Object.entries(LEVELS).map(([k, l], i) => [k, `${l.name} (${['easy', 'medium', 'hard'][i]})`]), 'level');
$('#name').value = P.name; $('#name').oninput = e => { P.name = e.target.value; save(); }; texts();
for (const [id, k, f] of [['#sens', 'sens'], ['#fov', 'fov', v => { if (view) view.fov = v; }], ['#vol', 'vol', setVol]]) { $(id).value = P[k]; $(id).oninput = e => { P[k] = +e.target.value; f?.(P[k]); save(); }; }
sound.vol = P.vol; $('#ears').checked = P.ears; $('#ears').onchange = e => { P.ears = e.target.checked; save(); };
for (const [k, t] of [['W A S D', 'Move'], ['Mouse', 'Look'], ['Left click', 'Fire'], ['Right click', 'Aim'], ['Space', 'Jump. Hold it against a ledge to climb up'], ['Yellow ladder', 'Walk into it to climb to the roof'], ['Red post on a roof', 'Space to ride the rope to the next roof'], ['R', 'Reload'], ['1, 2, E or wheel', 'Switch gun'], ['Q or G', 'Throw a grenade'], ['F', 'Melee'], ['Tab', 'Scores'], ['M', 'Campus map'], ['Enter', 'Chat'], ['Esc', 'Pause']]) $('#keys').append(el('dt', '', k), el('dd', '', t));
addEventListener('click', e => { const o = e.target.closest('[data-open]'), c = e.target.closest('[data-close]'); if (o) { $('#' + o.dataset.open).hidden = false; $('#' + o.dataset.open + ' [data-close]').focus(); } if (c) { c.closest('.veil').hidden = true; if (game && $('#pause').hidden) grab(); } });
const say = t => { $('#msg').textContent = t; };
const busy = b => { for (const q of ['#play', '#mkRoom', '#joinRoom']) $(q).disabled = b; };

$('#sheet').onsubmit = e => { e.preventDefault(); wake(); start(new Game({ host: true, mode: P.mode, bots: P.bots, level: P.level, on: onEvent, send() {} })); };
$('#mkRoom').onclick = async () => {
  wake(); busy(true); say('Making a room...'); let g;
  try { room = await hostRoom({
    onJoin(m, accept, reply) { const e = g.add(m); reply(g.welcome(e.id)); accept(e.id); g.balance(); g.spawn(e); g.emit({ k: 'say', text: `${e.name} joined` }); roomLine(); },
    onMsg(id, m) { g.fromClient(id, m); }, onLeave(id) { if (!g) return; const n = g.ents.get(id)?.name; g.remove(id); if (n) g.emit({ k: 'say', text: `${n} left` }); roomLine(); } });
    const r = room; g = new Game({ host: true, mode: P.mode, bots: P.bots, level: P.level, on: onEvent, send: (m, skip) => r.send(m, skip) }); say(''); start(g); banner(`Room code ${room.code}`, 6);
  } catch (e) { say(e.message); } busy(false);
};
const join = async text => {
  const code = readCode(text); if (code.length !== 5) return say('A room code is 5 letters and numbers.'); $('#code').value = code; wake(); busy(true); say('Joining. This can take up to 25 seconds...');
  try { let g; const early = []; room = await joinRoom(code, look(), { onNote: say, onMsg: m => g ? g.fromHost(m) : early.push(m), onClose: () => { leave(); say('The host closed the room, or the connection dropped.'); } });
    const r = room, first = room.first; g = new Game({ host: false, on: onEvent, send: m => r.send(m) }); game = g; g.join(first); early.forEach(m => g.fromHost(m)); say(''); start(g); } catch (e) { room = null; say(e.message); } busy(false);
};
$('#joinRoom').onclick = () => join($('#code').value); $('#code').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); join(e.target.value); } };
$('#invite').onclick = async () => { const link = `${location.origin}${location.pathname}?room=${room.code}`; try { await navigator.clipboard.writeText(link); $('#invite').textContent = 'Link copied'; } catch { prompt('Copy this link', link); } setTimeout(() => { $('#invite').textContent = 'Copy invite link'; }, 2500); };
const roomLine = () => { $('#invite').hidden = !room; $('#roomTag').textContent = room ? `Room ${room.code}` : ''; $('#roomLine').textContent = room ? `Room code ${room.code}. ${game?.host ? 'You are the host: the room closes when you leave.' : 'You are a guest.'} The game keeps running while you are here.` : 'The game waits for you.'; };

function start(g) {
  game = g; if (g.host) { const e = g.add(look()); g.setMe(e.id); g.balance(); g.spawn(e); }
  body.className = 'in-game' + (g.M.free ? ' roam' : ''); $('#hud').hidden = false; $('#touch').hidden = !touch; $('#feed').replaceChildren(); $('#chat ol').replaceChildren(); $('#board').hidden = true; $('#pause').hidden = true; watch = null; view.eyeY = null; view.zoomK = 0; roomLine(); document.activeElement?.blur(); grab(); if (!room) banner(g.M.name + '. ' + g.M.text, 4); $('#hint').textContent = '';
}
function leave() { rumble(0); room?.close(); room = null; game = null; view.clear(); body.className = 'in-menu'; $('#hud').hidden = $('#pause').hidden = true; for (const k in keys) delete keys[k]; mouse.fire = mouse.zoom = false; document.exitPointerLock?.(); say(''); $('#classes [value=' + P.cls + ']').checked = true; texts(); }
$('#leave').onclick = leave; $('#resume').onclick = () => { $('#pause').hidden = true; grab(); };

/* ---------- input ---------- */
const keys = {}, mouse = { fire: false, zoom: false, click: false }, tm = { x: 0, y: 0 }; let locked = false, noLock = touch, chatting = false;
const cv = $('#view');
function grab() { if (touch || noLock || !game) return; try { const r = cv.requestPointerLock(); r?.catch?.(() => lockFailed()); } catch { lockFailed(); } }
let fails = 0; function lockFailed() { if (++fails >= 2) noLock = true; } // some embedded pages forbid pointer lock: then the mouse steers without it
const open = () => game && $('#pause').hidden && $('#mapBox').hidden && $('#setBox').hidden && $('#helpBox').hidden;
const live = () => open() && (locked || noLock) && !chatting;
const pause = () => { if (game) { $('#pause').hidden = false; mouse.fire = mouse.zoom = false; roomLine(); } };
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === cv; if (!locked && game && open() && game.me.alive && !game.over && !chatting) pause(); if (locked) fails = 0; });
cv.addEventListener('mousedown', e => { if (!game || touch) return; if (!locked && !noLock) { if (game.me.alive) grab(); return; } if (e.button === 0) mouse.fire = mouse.click = true; if (e.button === 2) mouse.zoom = true; });
addEventListener('mouseup', e => { if (e.button === 0) mouse.fire = false; if (e.button === 2) mouse.zoom = false; });
addEventListener('contextmenu', e => { if (game) e.preventDefault(); });
const turnBy = (dx, dy, k) => { const m = game.me; if (!m.alive) return; const z = m.zoom ? 1 / WEAPONS[game.gun(m)].zoom : 1; m.yaw -= dx * k * P.sens * z; m.pitch = Math.max(-1.5, Math.min(1.5, m.pitch - dy * k * P.sens * z)); };
addEventListener('mousemove', e => { if (live() && !touch && Math.abs(e.movementX) < 400) turnBy(e.movementX, e.movementY, 0.0022); });
addEventListener('wheel', e => { if (live() && game.me.alive && Math.abs(e.deltaY) > 3) game.swap(game.me); }, { passive: true });
const chatIn = $('#chat input'); chatIn.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { if (e.key === 'Enter') game.chat(chatIn.value); chatIn.value = ''; chatIn.hidden = true; chatting = false; chatIn.blur(); } };
addEventListener('keydown', e => {
  if (!game || e.target.matches?.('input,select')) return; if (e.code === 'Tab' && open()) { e.preventDefault(); keys.Tab = true; return; }
  if (e.code === 'KeyM' && !e.repeat) { const m = $('#mapBox'); if (m.hidden && open()) { m.hidden = false; document.exitPointerLock?.(); } else if (!m.hidden) { m.hidden = true; if ($('#pause').hidden) grab(); } return; }
  if (e.code === 'Escape' && !e.repeat) { const v = ['#mapBox', '#setBox', '#helpBox'].map($).find(q => !q.hidden); if (v) v.hidden = true; else if (!$('#pause').hidden) { $('#pause').hidden = true; grab(); } else pause(); return; }
  if (!open()) return; if (e.code === 'Space') e.preventDefault(); keys[e.code] = true; if (e.repeat) return; const m = game.me;
  if (e.code === 'Enter') { if (!m.alive) { respawn(); return; } e.preventDefault(); chatting = true; mouse.fire = false; for (const k in keys) delete keys[k]; chatIn.hidden = false; chatIn.focus(); return; }
  if (!m.alive) { if (e.code === 'Space') respawn(); return; }
  if (e.code === 'KeyR') game.startReload(m); if (e.code === 'KeyQ' || e.code === 'KeyG') game.nade(m); if (e.code === 'KeyF') whack(); if (e.code === 'KeyE') game.swap(m); if (e.code === 'Digit1') game.swap(m, 0); if (e.code === 'Digit2') game.swap(m, 1);
});
addEventListener('keyup', e => { delete keys[e.code]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; mouse.fire = mouse.zoom = false; });
const whack = () => game.whack(game.me);
function respawn() { if (!game || game.me.alive || game.me.wait > 0 || game.over) return; game.requestSpawn(P.cls); grab(); }
$('#again').onclick = respawn;
// touch: left stick moves, dragging the rest of the screen looks around
{ const st = $('#stick'), nub = $('#stick i'); let sid = null, lid = null, lx, ly; const mv = t => { const r = st.getBoundingClientRect(); let x = (t.clientX - r.left - 60) / 48, y = (t.clientY - r.top - 60) / 48; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } tm.x = x; tm.y = y; nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
  st.addEventListener('touchstart', e => { sid = e.changedTouches[0].identifier; mv(e.changedTouches[0]); e.preventDefault(); }, { passive: false });
  cv.addEventListener('touchstart', e => { if (lid === null) { const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
  const lookT = t => { if (live()) turnBy(t.clientX - lx, t.clientY - ly, 0.006); lx = t.clientX; ly = t.clientY; };
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (t.identifier === sid) mv(t); else if (t.identifier === lid) lookT(t); } }, { passive: true });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; tm.x = tm.y = 0; nub.style.transform = ''; } if (t.identifier === lid) lid = null; } }; addEventListener('touchend', end); addEventListener('touchcancel', end);
  for (const b of document.querySelectorAll('#touch button')) { const k = b.dataset.t; b.addEventListener('touchstart', e => { e.preventDefault(); if (!game) return; if (k === 'menu') return pause(); const m = game.me; if (!m.alive) return; if (k === 'fire') { mouse.fire = mouse.click = true; if (lid === null) { const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; } } if (k === 'jump') keys.Space = true; if (k === 'zoom') mouse.zoom = !mouse.zoom; if (k === 'nade') game.nade(m); if (k === 'reload') game.startReload(m); if (k === 'swap') game.swap(m); }, { passive: false }); b.addEventListener('touchend', () => { if (k === 'fire') mouse.fire = false; if (k === 'jump') delete keys.Space; }); }
  $('#hud').addEventListener('touchstart', () => {}, { passive: true }); }
let stepD = 0;
function control(e, dt) {
  const ok = live(), k = c => ok && keys[c] ? 1 : 0, w = WEAPONS[game.gun(e)]; e.zoom = ok && mouse.zoom && e.reload <= 0 ? 1 : 0;
  game.drive(e, dt, k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') - (ok ? tm.y : 0), k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + (ok ? tm.x : 0), !!k('Space'));
  if (ok && (w.auto ? mouse.fire || mouse.click : mouse.click)) { if (e.ammo[e.slot][0] <= 0 && e.reload <= 0 && mouse.click) play('empty'); if (game.fire(e) || e.cool <= 0.08) mouse.click = false; } if (!ok) mouse.click = false;
  if (e.ground) { stepD += Math.hypot(e.vx, e.vz) * dt; if (stepD > 2.4) { stepD = 0; play('step'); } }
}

/* ---------- events from the game ---------- */
const nameOf = id => game?.ents.get(id)?.name ?? 'Someone', timers = {};
const fade = (q, on, ms) => { const e = $(q); e.style.transition = 'none'; e.style.opacity = on; clearTimeout(timers[q]); timers[q] = setTimeout(() => { e.style.transition = 'opacity .3s'; e.style.opacity = 0; }, ms); };
const banner = (t, s = 2.5) => { $('#big').textContent = t; fade('#big', 1, s * 1000); };
function line(root, li, ms, max) { root.append(li); while (root.children.length > max) root.firstChild.remove(); setTimeout(() => li.remove(), ms); }
const VERB = { nade: 'Grenade', whack: 'Melee' };
function onEvent(ev, e) {
  const g = game, me = g?.me; if (!g || !me) return;
  switch (ev.k) {
    case 'shot': view.onShot(ev, e, me); if (e && e !== me) play(ev.w, e, me); break;
    case 'myshot': view.kick = Math.min(0.14, view.kick + WEAPONS[ev.w].kick); view.fired = g.clock; me.pitch = Math.min(1.5, me.pitch + WEAPONS[ev.w].kick * 0.22); me.yaw += (Math.random() - 0.5) * WEAPONS[ev.w].kick * 0.2; play(ev.w); break;
    case 'proj': if (e && (e !== me || ev.t0 === 'nade')) play(ev.t0, e === me ? null : e, me); break;
    case 'boom': view.onBoom(ev, me); play('boom', ev, me); break;
    case 'hurt': if (ev.a === me.id && ev.id !== me.id) { $('#mark').className = ev.hp <= 0 ? 'kill' : ev.h ? 'crit' : ''; fade('#mark', 1, 90); play(ev.h ? 'crit' : 'hit'); }
      if (ev.id === me.id) { fade('#hurtTint', Math.min(1, 0.35 + ev.d / 80), 120); play('hurt'); const a = g.ents.get(ev.a); if (a && a !== me) { $('#hurtDir').style.transform = `rotate(${Math.atan2(a.x - me.x, -(a.z - me.z)) + me.yaw}rad)`; fade('#hurtDir', 1, 700); } } break;
    case 'kill': { if (!e) break; view.onKill(e); play('crack', e === me ? null : e, me); const li = el('li', ev.a === me.id || ev.id === me.id ? 'me' : ''); const tool = VERB[ev.w] || WEAPONS[ev.w]?.name || ''; if (ev.a === ev.id) li.append(`${e.name} cracked their own shell`); else li.append(nameOf(ev.a), el('i', '', tool + (ev.h ? ', up top' : '')), e.name); line($('#feed'), li, 6000, 5);
      if (ev.a === me.id && e !== me) { play('kill'); banner(me.streak === 5 ? 'Five in a row: extra damage for 12 seconds' : `Cracked ${e.name}`, 1.6); } if (e === me) { watch = g.ents.get(ev.a) || me; $('#deadBy').textContent = ev.a === me.id ? 'You cracked your own shell.' : `${nameOf(ev.a)} cracked you with the ${tool}.`; $('#reclass [value=' + P.cls + ']').checked = true; mouse.fire = mouse.zoom = false; if (!touch) document.exitPointerLock?.(); } break; }
    case 'spawn': if (e === me) { watch = null; view.eyeY = null; view.vk = null; fade('#big', 0, 0); } break;
    case 'pick': if (e === me) { play('pick'); banner({ coffee: 'Filter coffee: shell patched up', ammo: 'Ammo refilled', nade: 'Picked up a grenade' }[pickups[ev.i].t], 1.4); } break;
    case 'zip': play('jump'); break; case 'bump': play('hurt'); banner('Mind the train', 1.5); break;
    case 'reload': play('reload'); break; case 'jump': play('jump'); break; case 'whack': view.whackT = 1; play('whack'); break;
    case 'say': banner(ev.text, 2.2); play('say'); break;
    case 'chat': { const li = el('li'); li.append(el('b', '', (e?.name ?? 'Egg') + ': '), ev.text); line($('#chat ol'), li, 12000, 6); break; }
    case 'end': { play('bell'); mouse.fire = mouse.zoom = false; banner(g.M.teams ? (ev.w < 0 ? 'Pens down. It is a tie' : `Pens down. ${TEAMS[ev.w].name} slot wins`) : `Pens down. ${ev.w === me.id ? 'You win' : nameOf(ev.w) + ' wins'}`, 9); break; }
    case 'round': banner('New round', 2); if (!g.host || !me.alive) me.wait = 0; g.requestSpawn(P.cls); break;
  }
}

/* ---------- HUD ---------- */
const mini = $('#mini canvas').getContext('2d'); let hudT = 0; const txt = (q, t) => { const e = $(q); if (e.textContent !== t) e.textContent = t; };
function hud(dt) {
  const g = game, me = g.me, w = WEAPONS[g.gun(me)], am = me.ammo[me.slot] || [0, 0];
  $('#cross').style.setProperty('--s', Math.round(3 + g.spread(me) * innerHeight / 2 / Math.tan(view.cam.fov * Math.PI / 360)) + 'px'); const sc = w.scope && view.zoomK > 0.6 && me.alive; $('#scope').style.opacity = sc ? 1 : 0; $('#cross').hidden = g.M.free || sc || !me.alive || g.over > 0;
  { const a = $('#arrow'), o = g.obj; let t = null, y = 1.5, label = ''; if (g.mode === 'ticket' && o.by !== me.id) { t = g.ents.get(o.by) || o; y = 2.9; label = 'Ticket'; } if (g.mode === 'attend') { t = classrooms[o.i]; y = 3; label = t.n; } if (t && me.alive && !g.over) { const v = view.cam.position.clone().set(t.x, (t.y || 0) + y, t.z), d = Math.round(Math.hypot(t.x - me.x, t.z - me.z)); v.applyMatrix4(view.cam.matrixWorldInverse); const back = v.z > 0; v.applyMatrix4(view.cam.projectionMatrix); let x = v.x, q = v.y; if (back) { x = -x || 0.01; q = -0.8; x = x > 0 ? 0.92 : -0.92; } x = Math.max(-0.92, Math.min(0.92, x)); q = Math.max(-0.8, Math.min(0.75, q)); a.style.display = 'block'; a.style.transform = `translate(${(x + 1) / 2 * innerWidth}px,${(1 - q) / 2 * innerHeight}px)`; txt('#arrow', `${label} ${d} m`); } else a.style.display = 'none'; }
  hudT -= dt; if (hudT > 0) return; hudT = 0.05;
  const hp = Math.max(0, Math.ceil(me.hp)); txt('#hpN', String(hp)); $('#hpFill').setAttribute('y', 80 - hp * 0.8); $('#hpCrack').style.opacity = hp < 60 ? 1 : 0; txt('#amN', me.reload > 0 ? '...' : String(am[0])); txt('#amS', String(am[1])); txt('#gunN', me.reload > 0 ? 'Reloading' : w.name); txt('#nadeN', `Grenades: ${me.nades}`);
  const t = Math.max(0, Math.ceil(g.over > 0 ? g.over : g.time)); txt('#clock', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`); const all = [...g.ents.values()].sort((a, b) => b.pts - a.pts || a.deaths - b.deaths), u = g.mode === 'attend' ? '%' : '', A = $('#sA'), B = $('#sB');
  if (g.M.teams) { txt('#sA', `${TEAMS[0].name} ${Math.floor(g.score[0])}${u}`); txt('#sB', `${TEAMS[1].name} ${Math.floor(g.score[1])}${u}`); A.style.background = TEAMS[0].css; B.style.background = TEAMS[1].css; } else { txt('#sA', `You ${Math.round(me.pts)}`); const o = all.find(e => e !== me); txt('#sB', o ? `${o.name} ${Math.round(o.pts)}` : 'Nobody else'); A.style.background = B.style.background = ''; }
  txt('#objText', g.mode === 'ticket' ? (g.obj.by === me.id ? 'You have the hall ticket. Stay alive' : g.obj.by ? `${nameOf(g.obj.by)} has the hall ticket` : 'The hall ticket is up for grabs') : g.mode === 'attend' ? `Class: ${classrooms[g.obj.i].n}, ${Math.ceil(g.obj.t)} s left` : '');
  { const l = me.alive && me.y > 3 && g.lineAt(me); txt('#hint', me.zip ? 'Space: let go' : l ? (touch ? 'Jump: ride the rope to the next roof' : 'Space: ride the rope to the next roof') : ''); }
  const z = zones.find(z => me.x > z.x0 && me.x < z.x1 && me.z > z.z0 && me.z < z.z1); txt('#place', z ? z.n : 'Campus');
  $('#dead').hidden = me.alive || g.over > 0 || !!g.M.free; const b = $('#again'); b.disabled = me.wait > 0; txt('#again', me.wait > 0 ? `Back in ${Math.ceil(me.wait)}` : 'Get back in');
  const show = keys.Tab || g.over > 0; $('#board').hidden = !show; if (show) board(all);
  // minimap: turns with you; enemies show only while they are shooting-loud (gold boost) or carrying the ticket
  const c = mini, s = 3.2; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#a9bf7c'; c.fillRect(0, 0, 180, 180); c.translate(90, 90); c.rotate(me.yaw); c.scale(s, s); c.translate(-me.x, -me.z); c.drawImage(plan, SIZE.x0, SIZE.z0, SIZE.x1 - SIZE.x0, SIZE.z1 - SIZE.z0);
  const dot = (x, z, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, z, r, 0, 7); c.fill(); c.lineWidth = 0.4; c.strokeStyle = '#fff'; c.stroke(); };
  pickups.forEach((p, i) => { if (!g.M.free && g.pick[i] <= 0) dot(p.x, p.z, 0.8, { coffee: '#ff8a5c', ammo: '#f7c948', nade: '#ffffff' }[p.t]); }); if (g.mode === 'attend') { const q = classrooms[g.obj.i]; c.fillStyle = 'rgba(249,179,28,.6)'; c.beginPath(); c.arc(q.x, q.z, q.r, 0, 7); c.fill(); } if (g.mode === 'ticket') dot(g.obj.x, g.obj.z, 1.8, '#f9b31c');
  for (const e of all) if (e !== me && e.alive && (g.M.free || g.M.teams && e.team === me.team || e.boost > 0)) dot(e.x, e.z, 1.3, g.M.teams ? TEAMS[e.team].css : '#6b4fbf');
  c.setTransform(1, 0, 0, 1, 90, 90); c.fillStyle = '#fff'; c.strokeStyle = '#1d2a5a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(6, 7); c.lineTo(0, 3); c.lineTo(-6, 7); c.closePath(); c.fill(); c.stroke();
}
let boardKey = ''; function board(all) { const g = game, rows = all.map(e => [e.id, e.name, Math.round(e.pts), e.kills, e.deaths]), k = JSON.stringify([rows, g.over > 0]); if (k === boardKey) return; boardKey = k; const t = $('#board'); t.replaceChildren(el('caption', '', g.M.name)); const h = el('tr'); for (const x of g.M.free ? ['Here now'] : ['Name', 'Points', 'Cracks', 'Cracked']) h.append(el('th', '', x)); t.append(h); for (const [id, n, ...v] of rows) { const e = g.ents.get(id), r = el('tr', e === g.me ? 'me' : ''), td = el('td'); if (g.M.teams) { const d = el('i', 'dot'); d.style.background = TEAMS[e.team].css; td.append(d); } td.append(n); r.append(td); if (!g.M.free) for (const x of v) r.append(el('td', '', String(x))); t.append(r); } }

/* ---------- main loop ---------- */
let horn = -1; function trainNoise() { const g = game, me = g.me, t = trainAt(g.rail); let d = 999, at = null; for (const c of t.cars) { const q = Math.hypot(c.x - me.x, c.z - me.z, me.y - 4); if (q < d) { d = q; at = c; } } rumble(halted() ? 0 : Math.max(0, 1 - d / 60) ** 2, at ? ((at.x - me.x) * Math.cos(me.yaw) - (at.z - me.z) * Math.sin(me.yaw)) / (d + 4) : 0); if (d < 55 && horn !== t.n && !halted()) { horn = t.n; play('horn', at, me); } }
const halted = () => game?.host && !room && !open(); // a solo game stops while a panel is open
let last = 0; function step(now, draw) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (draw && !game) return view.menu(dt, look(), now / 1000);
  if (!game) return; if (!halted()) { const n = Math.ceil(dt / 0.034); for (let i = 0; i < n && game; i++) game.tick(dt / n, control); } if (!game || !draw) return; if (P.ears && P.vol > 0) footsteps(game.ents, game.me, game.M.teams, sees); trainNoise(); view.frame(halted() ? 0 : dt, game, watch); hud(dt);
}
(async () => {
  await Promise.race([Promise.all([document.fonts.load('400 40px Bungee'), document.fonts.load('700 40px "Atkinson Hyperlegible"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  try { view = new View(cv); } catch (e) { console.error(e); busy(true); say('This browser cannot show 3D graphics (WebGL). Try Chrome, Edge or Firefox with hardware acceleration on.'); return; }
  view.fov = P.fov; plan = paintPlan(false); const big = paintPlan(true), bm = $('#bigMap'); bm.width = big.width; bm.height = big.height; bm.getContext('2d').drawImage(big, 0, 0);
  const loop = t => { requestAnimationFrame(loop); step(t, true); }; requestAnimationFrame(loop);
  // a hidden tab gets no animation frames: a worker's timer keeps a friends' room running for everyone else
  const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)']))); wk.onmessage = () => { if (document.hidden && room) step(performance.now(), false); };
  window.EGG = { get game() { return game; }, view, get room() { return room; } };
  const c = new URLSearchParams(location.search).get('room'); if (c) { $('#code').value = readCode(c); say('You are invited to a room. Pick a name and press Join.'); }
})();
