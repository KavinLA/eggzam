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
| Small block-built arenas | One campus map laid out from OpenStreetMap |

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
- Free Roam: see below.
- 75% Attendance: stand in the marked classroom. It moves every 45 seconds. Nobody gains while both teams are inside. First to 75%.

Pickups: filter coffee (+50 shell), ammo box, grenade. Each comes back after 18 seconds.

## Free Roam
No bots, no guns, no pickups, no clock and no score. Friends start next to each other, the first person at the main gate. The host ignores any shot or hit it is sent.

## Bots
Bots stand still before they fire and never fire while walking. If nothing lands for 7 seconds they move on. Numbers are in `LEVELS` in `js/data.js`. In the test, one bot 13 m away takes this long to crack someone who does not move (middle of 12 tries): CAT-1 about 23 s (it was 5 s), CAT-2 about 6 s, FAT about 2.5 s. On CAT-1 only one bot fires at a person at a time.

## The campus
Positions come from OpenStreetMap (c OpenStreetMap contributors, ODbL), read on 27 December 2026. The whole campus uses one scale: 1 m in the game is 6 m on campus, 260 x 177 m in all. `js/shapes.js` holds the outline of every building, worked out from its real outline; `test/osm.json` keeps the real outlines to compare with. `REAL` in `js/map.js` holds the true centre of 52 places and the test fails if any of them is more than 2.5 m off. The test also fails if anything overlaps anything else, or a road runs through a building.

What differs from the real place:
- Outlines are drawn in whole-metre steps and turned square to the grid, so slanted or round walls become steps. Courtyards inside buildings are filled in.
- Blocks narrower than 5 m at this scale are widened to 5 m, so they can be entered. A few blocks are moved about 1 m, so there is a gap between neighbours.
- Hostels H and J are X-shaped on the map and drawn here with notched sides.
- The railway is on a raised bank so the four subways (Souvenir, Main, TT, PRP / SJT) are at ground level.
- Heights follow the floors in OpenStreetMap where given, stopped at 12. Other heights, all colours, fronts and rooms are guesses. Correct them in `js/map.js`.
- Two men's hostel buildings and one women's hostel building have no name in OpenStreetMap, so their boards only say what they are. There is no block O in OpenStreetMap.
- The outdoor stadium (stand, running track and pitch) is behind the men's hostels, where the map has it. The second athletics track, west of the campus boundary, is left out. So are M Annexe and the laboratory beside PRP, which have no room between the road and the edge of the game map.
- Four men's hostel side buildings have no name on the map, so they have no board.

Every block can be entered and has at least two doorways, the front one marked ENTRY and the others EXIT. Main, GDN, SMV, TT, SJT, PRP, MGB and hostels Q, S and T have an open first floor. In the others the ground floor is open and the floors above are closed.

## Climbing
Nothing was moved to make room for these.
- Hold Space against a ledge up to about 3.5 m high to climb it: crates, stalls, buses, the railway bank.
- Every building has a yellow ladder to its roof. Walk into it.
- Red posts on the roofs hold ropes to neighbouring roofs. Space rides one, either way. Space again lets go. Falling does no damage.
- Bots do not use ladders or ropes.

## Flicker
Two surfaces in the same place fight over which is seen, and flicker. The test fails if any two of different colours do. Distant detail switches off 6 m later than it switches on, so it does not blink. The canvas is resized only just before a frame is drawn; doing it afterwards shows an empty frame.

## Trains
A train runs every 20 seconds, on alternate tracks. Everyone in a room sees the same train. Standing on that track gets you thrown off it, without damage.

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
- `js/scene.js`: the scenery and its textures. `js/models.js`: eggs, guns, hats. `js/view.js`: camera, effects, first-person gun. All use three.js. `js/sound.js`: sounds. `js/net.js`: rooms. `js/relay.js`: the relay. `js/main.js`: menu, input, HUD.
- `vendor/`: three.js 0.188 (only the parts used) and PeerJS 1.5.5, both MIT.

The scenery is cut into map squares so whatever is off screen is skipped, and grass and small props are hidden far away. If frames stay slow, the game lowers the resolution and drops the grass.

Rooms for friends: the person who makes the room is the host, and their browser runs bots, health and scores. Browsers connect directly (WebRTC) after PeerJS's free public server introduces them. If that has not worked after 5 seconds, the guest goes through a relay as well (`js/relay.js`): free public MQTT brokers run by Eclipse, EMQX, HiveMQ and Mosquitto, over an ordinary secure web connection. The first way that works is used. Up to 10 people. There is no database and no cost. Limits:
- The relay is slower than a direct connection, and the free brokers promise nothing. Messages are encrypted with a key made from the room code, so the brokers see only scrambled data, but a 5-letter code is not strong secrecy.
- A phone that switches to another app may pause the host's game. Guests are dropped after about 14 seconds of silence.
- The room ends when the host leaves.
- Each browser works out its own hits, so a modified copy could cheat. The host blocks nonsense and team damage. Fine among friends, not for a competition.
- Players in a room can see each other's IP address at the network level, as with any direct connection.

## Tests
```
node test/rules.mjs                 # map and rules, no browser
node test/browser.cjs solo [folder] # controls, menus, phone; needs playwright
node test/browser.cjs room          # two browsers in one room; also needs the npm package "peer"
node test/browser.cjs relay         # the same with direct connections dead; also needs "ws"
```

## Next steps, in order
1. Try rooms on college Wi-Fi with 4 to 6 people. The relay code is tested against a local broker; the public brokers could not be reached from the build machine, so they are still to be tried for real. OPEN: if they are too slow or blocked on college Wi-Fi, the next step is a relay of our own, for example a separate free Supabase project. Owner to decide.
2. Fix building colours and shapes from photos of the campus.
3. Tune damage from real matches.
4. A public lobby and leaderboard would need a server. OPEN: owner's decision.
5. OPEN: this uses VIT's name and campus. Ask the university before promoting it as anything official.
