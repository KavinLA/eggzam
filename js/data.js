// Classes, weapons and modes. All balance numbers live here.
// dmg: per pellet, gap: seconds between shots, spread: radians standing still, fall: [full damage up to, 60% damage from] in metres.
export const WEAPONS = {
  laptop:  { name: 'Lappy-47',      dmg: 16, gap: 0.105, mag: 30, spare: 150, reload: 2.0, auto: true,  spread: 0.016, kick: 0.012, fall: [28, 60], zoom: 1.35 },
  chalk:   { name: 'Chalk Duster',  dmg: 11, gap: 0.80,  mag: 6,  spare: 36,  reload: 2.4, auto: false, spread: 0.065, kick: 0.05,  fall: [7, 22],  zoom: 1.15, pellets: 9 },
  compass: { name: 'Compass DMR',   dmg: 34, gap: 0.26,  mag: 14, spare: 70,  reload: 1.9, auto: false, spread: 0.007, kick: 0.026, fall: [45, 90], zoom: 2.0 },
  redpen:  { name: 'Red Pen',       dmg: 88, gap: 1.25,  mag: 5,  spare: 25,  reload: 2.6, auto: false, spread: 0.045, kick: 0.07,  fall: [200, 300], zoom: 4.2, scope: true },
  stapler: { name: 'Stapler SMG',   dmg: 11, gap: 0.062, mag: 40, spare: 200, reload: 1.7, auto: true,  spread: 0.030, kick: 0.007, fall: [14, 38], zoom: 1.2 },
  flask:   { name: 'Flask Lobber',  dmg: 115, gap: 0.9,  mag: 2,  spare: 14,  reload: 2.3, auto: false, spread: 0.008, kick: 0.06,  zoom: 1.2, proj: 'flask' },
  nib:     { name: 'Nib-9',         dmg: 22, gap: 0.17,  mag: 12, spare: 60,  reload: 1.2, auto: false, spread: 0.014, kick: 0.018, fall: [18, 45], zoom: 1.25 },
};
export const WKEYS = Object.keys(WEAPONS);
export const CLASSES = {
  topper:   { name: 'Topper',      gun: 'laptop',  speed: 1.0,  text: 'Steady automatic rifle. Good at most distances.' },
  bench:    { name: 'Backbencher', gun: 'chalk',   speed: 1.04, text: 'Nine pieces of chalk a shot. Get close.' },
  dayschol: { name: 'Day Scholar', gun: 'compass', speed: 1.0,  text: 'One accurate shot per click, with a 2x sight.' },
  invig:    { name: 'Invigilator', gun: 'redpen',  speed: 0.95, text: 'Long-range scope. One hit up top cracks anyone.' },
  fresher:  { name: 'Fresher',     gun: 'stapler', speed: 1.1,  text: 'Fastest legs, fastest gun, weakest hits.' },
  labrat:   { name: 'Lab Rat',     gun: 'flask',   speed: 0.97, text: 'Lobs flasks that burst. Watch your own feet.' },
};
export const MODES = {
  ffa:    { name: 'Relative Grading', text: 'Everyone for themselves. First to 20 cracks.', goal: 20, unit: 'cracks' },
  teams:  { name: 'Slot Clash',       text: 'Morning slot against evening slot. First team to 40 cracks.', goal: 40, unit: 'cracks', teams: true },
  ticket: { name: 'Hall Ticket',      text: 'Grab the ticket and stay alive. Your team scores while one of you holds it. First to 90.', goal: 90, unit: 'points', teams: true },
  attend: { name: '75% Attendance',   text: 'Stand in the marked classroom to gain attendance. It moves every 45 seconds. First to 75%.', goal: 75, unit: '%', teams: true },
};
export const LEVELS = { easy: { name: 'CAT-1', err: 0.085, react: 0.75, turn: 4 }, mid: { name: 'CAT-2', err: 0.045, react: 0.42, turn: 7 }, hard: { name: 'FAT', err: 0.02, react: 0.2, turn: 12 } };
export const TEAMS = [{ name: 'Morning', c: 0x2f6fde, css: '#2f6fde' }, { name: 'Evening', c: 0xe2503a, css: '#e2503a' }];
export const SHELLS = [0xfff3dd, 0xf0c79b, 0xb97a4b, 0xf7c948, 0x9ad0c2, 0xf3a6b5, 0xb8a5e3, 0x5b6270];
export const HATS = ['None', 'Grad cap', 'Hard hat', 'Bucket hat', 'Headphones', 'Lab goggles'];
export const BOT_NAMES = ['Omelette', 'Bhurji', 'Kalakki', 'Podimas', 'Half Boil', 'Egg Puff', 'Kothu', 'Shakshuka', 'Benedict', 'Egg Roll', 'Masala Egg', 'Karandi'];
export const ROUND = 480, REST = 10;
export const NADE = { dmg: 120, r: 6 }, FLASK_R = 4;
