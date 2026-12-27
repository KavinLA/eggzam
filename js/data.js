// Classes, weapons and modes. All balance numbers live here.
// dmg: per pellet, gap: seconds between shots, spread: radians standing still, fall: [full damage up to, 60% damage from] in metres.
export const WEAPONS = {
  rifle:  { name: 'Assault Rifle', dmg: 16, gap: 0.105, mag: 30, spare: 150, reload: 2.0, auto: true,  spread: 0.016, kick: 0.012, fall: [28, 60], zoom: 1.35 },
  shotgun:   { name: 'Shotgun', dmg: 11, gap: 0.80,  mag: 6,  spare: 36,  reload: 2.4, auto: false, spread: 0.065, kick: 0.05,  fall: [7, 22],  zoom: 1.15, pellets: 9 },
  marksman: { name: 'Marksman Rifle', dmg: 34, gap: 0.26,  mag: 14, spare: 70,  reload: 1.9, auto: false, spread: 0.007, kick: 0.026, fall: [45, 90], zoom: 2.0 },
  sniper:  { name: 'Sniper', dmg: 88, gap: 1.25,  mag: 5,  spare: 25,  reload: 2.6, auto: false, spread: 0.045, kick: 0.07,  fall: [200, 300], zoom: 4.2, scope: true },
  smg: { name: 'SMG', dmg: 11, gap: 0.062, mag: 40, spare: 200, reload: 1.7, auto: true,  spread: 0.030, kick: 0.007, fall: [14, 38], zoom: 1.2 },
  launcher:   { name: 'Grenade Launcher', dmg: 115, gap: 0.9,  mag: 2,  spare: 14,  reload: 2.3, auto: false, spread: 0.008, kick: 0.06,  zoom: 1.2, proj: 'launcher' },
  pistol:     { name: 'Pistol', dmg: 22, gap: 0.17,  mag: 12, spare: 60,  reload: 1.2, auto: false, spread: 0.014, kick: 0.018, fall: [18, 45], zoom: 1.25 },
};
export const WKEYS = Object.keys(WEAPONS);
export const CLASSES = {
  topper:   { name: 'Topper',      gun: 'rifle',    speed: 1.0,  kit: 0x2c3e73, text: 'Steady automatic fire. Good at most distances.' },
  bench:    { name: 'Backbencher', gun: 'shotgun',  speed: 1.04, kit: 0x8c3b3b, text: 'Nine pellets a shot. Get close.' },
  dayschol: { name: 'Day Scholar', gun: 'marksman', speed: 1.0,  kit: 0x4c7a4f, text: 'One accurate shot per click, with a 2x sight.' },
  invig:    { name: 'Invigilator', gun: 'sniper',   speed: 0.95, kit: 0x4a4458, text: 'Long-range scope. One hit up top cracks anyone.' },
  fresher:  { name: 'Fresher',     gun: 'smg',      speed: 1.1,  kit: 0xe07a2e, text: 'Fastest legs, fastest gun, weakest hits.' },
  labrat:   { name: 'Lab Rat',     gun: 'launcher', speed: 0.97, kit: 0xe9edf0, text: 'Fires grenades that burst. Watch your own feet.' },
};
export const MODES = {
  ffa:    { name: 'Relative Grading', text: 'Everyone for themselves. First to 20 cracks.', goal: 20, unit: 'cracks' },
  teams:  { name: 'Slot Clash',       text: 'Morning slot against evening slot. First team to 40 cracks.', goal: 40, unit: 'cracks', teams: true },
  ticket: { name: 'Hall Ticket',      text: 'Grab the ticket and stay alive. Your team scores while one of you holds it. First to 90.', goal: 90, unit: 'points', teams: true },
  roam:   { name: 'Free Roam',        text: 'No bots and no fighting. Walk, climb and look around, alone or with friends.', goal: 0, unit: '', free: true },
  attend: { name: '75% Attendance',   text: 'Stand in the marked classroom to gain attendance. It moves every 45 seconds. First to 75%.', goal: 75, unit: '%', teams: true },
};
// err: aim error in radians. react: seconds of standing still before the first shot. dmg: share of the normal damage done to people.
// pace: walking speed. rest: seconds between bursts. eyes: how far they notice you, in metres. gang: how many may fire at one person at a time.
export const LEVELS = {
  easy: { name: 'CAT-1', err: 0.15, react: 1.5, turn: 3, dmg: 0.4, pace: 0.55, rest: 1.6, eyes: 24, gang: 1, nade: 0 },
  mid: { name: 'CAT-2', err: 0.1, react: 1, turn: 5, dmg: 0.55, pace: 0.7, rest: 1, eyes: 34, gang: 2, nade: 0.04 },
  hard: { name: 'FAT', err: 0.055, react: 0.7, turn: 8, dmg: 0.8, pace: 0.85, rest: 0.6, eyes: 46, gang: 4, nade: 0.1 },
};
export const TEAMS = [{ name: 'Morning', c: 0x2f6fde, css: '#2f6fde' }, { name: 'Evening', c: 0xe2503a, css: '#e2503a' }];
export const SHELLS = [0xfff3dd, 0xf0c79b, 0xb97a4b, 0xf7c948, 0x9ad0c2, 0xf3a6b5, 0xb8a5e3, 0x5b6270];
export const HATS = ['None', 'Grad cap', 'Hard hat', 'Bucket hat', 'Headphones', 'Lab goggles'];
export const BOT_NAMES = ['Omelette', 'Bhurji', 'Kalakki', 'Podimas', 'Half Boil', 'Egg Puff', 'Kothu', 'Shakshuka', 'Benedict', 'Egg Roll', 'Masala Egg', 'Karandi'];
export const ROUND = 480, REST = 10;
export const NADE = { dmg: 120, r: 6 }, FLASK_R = 4;
