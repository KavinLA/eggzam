# Eggzam: plan and design

A browser shooter in the style of Shell Shockers (shellshock.io), set on a small-scale VIT Vellore campus. It has its own name, code, weapons, art and sounds. Nothing is copied from Shell Shockers.

Address: https://kavinla.github.io/eggzam/

## What was taken from Shell Shockers, and what is different
Shell Shockers is a free browser first-person shooter by Blue Wizard Digital in which every player is an armed egg. Classes are tied to weapons, and its modes include free for all, teams and Captula the Spatula.

| Idea | Here |
| --- | --- |
| Armed eggs, cartoon look | Eggs with faces, ID cards and hats |
| Class decides the main gun, everyone has a pistol | Six classes, plus a pistol |
| Shell cracks as you are hit | The egg in the corner drains and cracks; other eggs show cracks below 60 |
| Grenades and melee | Grenades and a melee hit |
| Capture an object as a team | Hall Ticket |
| Small block-built arenas | One campus map based on OpenStreetMap |

The damage and reload numbers are our own. Shell Shockers' own figures were not looked up.

## Rules
100 shell. It heals after 5 seconds without a hit. Hits on the top third do 1.5 times the damage. After being cracked you wait 3 seconds, may change class, and get 2 seconds of protection, which ends when you fire. Five cracks in a row give 1.6 times damage for 12 seconds. A round lasts 8 minutes at most.

| Class | Gun | Damage | Between shots | Magazine | Best at |
| --- | --- | --- | --- | --- | --- |
| Topper | Assault Rifle | 16 | 0.105 s | 30 | most distances |
| Backbencher | Shotgun | 9 x 11 | 0.8 s | 6 | under 7 m |
| Day Scholar | Marksman Rifle | 34 | 0.26 s | 14 | 20 to 45 m |
| Invigilator | Sniper | 88 | 1.25 s | 5 | long range, scoped |
| Fresher | SMG | 11 | 0.062 s | 40 | under 14 m, fastest legs |
| Lab Rat | Grenade Launcher | up to 115, 4 m burst | 0.9 s | 2 | corners and groups |

Modes:
- Relative Grading: everyone for themselves, first to 20 cracks.
- Slot Clash: Morning against Evening, first team to 40.
- Hall Ticket: one ticket on the map. The holder's team gains a point a second, and 3 for each crack by the holder. First to 90.
- 75% Attendance: stand in the marked classroom. It moves every 45 seconds. Nobody gains while both teams are inside. First to 75%.

Pickups: filter coffee (+50 shell), ammo box, grenade. Each comes back after 18 seconds.

## The campus
Positions come from OpenStreetMap (c OpenStreetMap contributors, ODbL). The real campus is about 1.4 km across; the game is 152 x 96 m, so gaps are squeezed much more than buildings.

Kept true: the gate on the south-west, with Main Building, G.D. Naidu, CDMM, Anna Auditorium and the courts, and the library around it; then SMV, Foodys, the food court and Technology Tower; the lake south of Technology Tower; Silver Jubilee Tower east of it with SJT Ground to the south; the railway north of the academic blocks with subways through to the men's hostels; women's hostels both south of King Road and beside Technology Tower.

Changed for play:
- Pearl Research Park is south-east of SJT instead of level with it, to leave room for Mahatma Gandhi Block.
- The outdoor stadium is right behind the railway. In reality the men's hostels come first.
- The railway is straight and raised, so the subways are at ground level.
- Only some hostel blocks are shown.
- The number of floors follows OpenStreetMap for most buildings, with the tallest hostels stopped at 12. Colours, fronts and interiors are guesses made without photos. Correct them in `js/map.js`.
- Nescafe, Amul, DC Bakery, Apples Fruit Zone, Food Park, the Tiruvalluvar statue, the gate fountain and the Technology Tower garden and courts are real places from OpenStreetMap; their look is invented.

Nine buildings can be entered. Each has doors, stairs and an upper floor with windows, and its own furniture: bookshelves in the library, seats in Anna Auditorium, machines in G.D. Naidu, computers in Technology Tower, lab benches in Pearl Research Park. The Foodys roof and the railway can be climbed.

## Footsteps
You hear other eggs walk within 24 m, from the side they are on (the browser's HRTF panner, made for headphones). Steps get louder as they come closer, duller behind a wall, and team mates are quieter. The Settings switch is on at first. It applies to everyone, bots included, but bots do not listen for you.

## Look
The menu is an answer sheet: cream paper, blue ink, a red margin line, and yolk yellow for the one main button. Signs use Bungee, text uses Atkinson Hyperlegible. The 3D scene is a warm, sunny cartoon campus with textured walls, grass, flowers, moving water and Vellore's rocky hills on the skyline. Each class has its own clothes, in the team colour in team modes. There are no image, model or audio files; everything is drawn or synthesised in code.

## How it is built
Plain JavaScript modules, no build step. Edit and reload.
- `js/data.js`: classes, guns, modes, bot levels. All balance numbers.
- `js/map.js`: the campus as boxes on whole-metre lines.
- `js/world.js`: collision, ray casting, the 1 m path grid.
- `js/game.js`: the simulation and rules. `js/bots.js`: bot behaviour.
- `js/scene.js`: the scenery and its textures. `js/models.js`: eggs, guns, hats. `js/view.js`: camera, effects, first-person gun. All use three.js. `js/sound.js`: sounds. `js/net.js`: rooms. `js/main.js`: menu, input, HUD.
- `vendor/`: three.js 0.188 (only the parts used) and PeerJS 1.5.5, both MIT.

The scenery is cut into map squares so whatever is off screen is skipped, and grass and small props are hidden far away. If frames stay slow, the game lowers the resolution and drops the grass.

Rooms for friends: the person who makes the room is the host, and their browser runs bots, health and scores. Browsers connect directly (WebRTC) after PeerJS's free public server introduces them. Up to 10 people. There is no database and no cost. Limits:
- The room ends when the host leaves.
- Some college Wi-Fi blocks direct connections. There is no relay server.
- Each browser works out its own hits, so a modified copy could cheat. The host blocks nonsense and team damage. Fine among friends, not for a competition.
- Players in a room can see each other's IP address at the network level, as with any direct connection.

## Tests
```
node test/rules.mjs                 # map and rules, no browser
node test/browser.cjs solo [folder] # controls, menus, phone; needs playwright
node test/browser.cjs room          # two browsers in one room; also needs the npm package "peer"
```

## Next steps, in order
1. Try it on college Wi-Fi with 4 to 6 people. If joining fails, a relay (TURN) server is needed. OPEN: owner to decide on one, as most cost money.
2. Fix building colours and shapes from photos of the campus.
3. Tune damage from real matches.
4. A public lobby and leaderboard would need a server. OPEN: owner's decision.
5. OPEN: this uses VIT's name and campus. Ask the university before promoting it as anything official.
