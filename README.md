# ECHOVERSE — Space Survival & Flight Exploration

A browser-based 3D sci-fi survival, planetary exploration and spaceflight game built with **Babylon.js**, HTML, CSS and vanilla JavaScript. It plays on desktop (keyboard and mouse) and on phones (touch controls, landscape).

## Run locally

The game must be served over HTTP, because it loads models and textures from CDNs:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Add `?touch` to force the phone controls on a desktop, or `?debug` to expose `window.__echo` for testing.

## Features

### Star systems & worlds

Three star systems, each with three playable `2200×2200` planets. Each planet has its own biome, gravity, atmosphere, climate, weather and creatures.

| System | Star | Worlds |
|---|---|---|
| **LYSARA** (start, Sector 07) | G2V yellow star | **LYSARA-4**: temperate fungal highlands (`0.82 G`, `O₂ / N₂`) · **IGNIS-7**: volcanic basalt caldera with lava basins (`1.14 G`, `CO₂ / SO₂`) · **GLACIES-2**: frozen glacial tundra with ice lakes (`0.68 G`, `N₂ / Ar`) |
| **VEYRA** (Sector 12, 42 LY) | M1V red dwarf | **SAHAR-3**: arid canyon badlands (`0.94 G`, `CO₂ / N₂`) · **KORA-9**: toxic, acid, high-gravity plains (`1.36 G`, `SO₂ / Cl₂`) · **VESPA-1**: barren cratered moon with no air (`0.38 G`, trace Ar) |
| **NYX** (Sector 19, 85 LY) | B3V blue giant | **AETHER-6**: glowing violet highlands (`0.74 G`, `N₂ / Xe`) · **BOREAS-5**: ringed cryo-storm world (`0.86 G`, `N₂ / CH₄`) · **OBSIDIAN-8**: obsidian-glass storm world (`1.24 G`, `N₂ / SO₂`) |

- **Regions**: every planet is split into plains, rolling hills, cliff-edged plateaus, ridged mountain ranges and winding valleys. Valleys fill with lava on volcanic worlds and freeze into walkable ice rivers on frozen ones. Cliffs are too steep to climb, but some plateau edges have ramps.
- **Grouped surface props**: forests with one main species, boulder fields with a few giants, mineral veins beside rock fields, grazer herds on open ground, and grass and flowers near the player. Props use thin instances, and placement is seeded, so a planet looks the same on every visit. Tuning lives in `REGION_PROFILES` and `PROP_SETS`.
- **Surface → orbit → deep space**: climbing with `Space` fades out the sky and reveals the Milky Way, 360 twinkling stars, a textured sun with a corona, orbital asteroids and the neighbouring planets. The flat terrain blends into a curved planet globe as you climb. Deep space starts at **220 m** altitude.

### Explorer & combat

- **Animated explorer** (`Soldier.glb`) with idle, walk and run animations, plus an offline capsule fallback.
- **Camera**: click the game to capture the mouse for free look; it falls back to drag-look if pointer lock is refused. Use the scroll wheel to zoom and `Q` to switch between first and third person.
- **Weapons**: Pulse Rifle, Plasma Launcher, Rail Lance and the scoped **Longshot**. Holding `RMB` aims down sights; the scope has `3×`/`5×`/`8×` zoom. Firing uses ammo, and reloading uses Energy Cells.
- **Creatures**: each world has its own fauna plus a charger, an acid spitter and wasp swarms. Derelict Sentinels guard wrecks and facilities. Night-only predators hunt on the Lysara worlds (Lumen Stalker, Ember Wraith, Rime Prowler).

### Tactical gear

Gear runs on batteries that recharge aboard or near the Ranger.

- **Torch** (`L` or `P` on foot).
- **Ship headlights** (`P` in flight).
- **Binoculars** (`B` on foot): 2× / 4× / 8× / 12× zoom with the scroll wheel, `N` night vision, `H` thermal vision, and `B` or `Esc` to put them away. Your weapon stays holstered while you look through them.
  - **Scouting**: hold the reticle on something for about a second to identify it. Unknown scanner sites are identified and added to the radar and map. Creatures show their name, threat level and health. Flora, fauna and minerals can be catalogued from range with `E`.
  - **Marking**: `LMB` sets a GPS waypoint at the point you are looking at, and `RMB` drops a map marker there. Both are named after the target once it is identified.
  - **Optics** lose range in fog, dust storms, snow and at night. Night-only predators are nearly invisible to them in the dark.
  - **Night vision** sees about 1.6 km in the dark but glares out in daylight (about 300 m).
  - **Thermal** shows heat signatures in line of sight out to 650 m (900 m for hot sites), and sees through fog. Each signature is labelled with its temperature and its difference (Δ) from the planet's ambient temperature, so warm bodies stand out on cold worlds and fade on hot ones. Meteor impacts, wreck reactors, cargo, the Ranger and raider engines are also hot spots. Thermal cannot identify plants or minerals.

### Ranger Surveyor (spaceship)

- **Flight physics**: momentum and inertia, atmospheric drag that thins in vacuum, auto-banking turns and per-planet gravity. **Boost** (`Shift + W`) has its own capacitor and widens the field of view.
- **Twin plasma cannons** (`LMB`):
  - The barrels alternate and converge on the reticle, and bolts inherit the ship's velocity.
  - `Tab` cycles hard locks on targets, prioritising raiders.
  - Holding `RMB` auto-locks and steers onto the target's lead pip.
  - A heat arc locks the guns out when they overheat.
  - Bolts can mine mineral deposits from the air.
- **Cockpit view**: canopy, frosted-glass dashboard and a projected HUD with a pitch ladder, heading tape and flight-path marker. `V` cycles the cameras: `CHASE`, `COCKPIT`, `NOSE` and `WIDE`. `L` switches between the auto-level stabiliser (`STAB`) and free stunt flight (`FREE`).
- **Landing**:
  - Hydraulic struts with suspension, retro-thrusters, ground dust rings and a slope-aligned holographic landing pad.
  - Airborne `F` engages **autoland**.
  - `C` / `Ctrl` descends as fast as `Space` climbs.
  - `R` engages **auto-descent** from orbit down to a 40 m hover, with re-entry flames.
- **Hull, crashes and repair**: hard impacts, collisions and raider fire wear down the shields, then the hull. At 0% the Ranger crashes; repair it to 35% with Repair Kits or a Field Patch from the ship panel (`K`).
- **Fuel**:
  - Thrust, boost, lift, the pulse drive and travel all burn fuel.
  - The pulse drive needs 6%.
  - A system-map warp costs 12%.
  - A hyperjump costs 25% plus 1 Quantum Core.
  - An interstellar cruise costs about 0.2% per light-year.
  - With empty tanks the main engines cut out (reserve thrusters still autoland).
  - Load Fuel Cells from the ship panel (`K`).

### Ship operations & safety
- **Boarding** (`F`, or walk up the ramp) puts you in the cockpit with the engines off. The ship stays parked until you start it.
- **Startup**: wait for the systems to boot, close the hatch (`Y`), start the engine (`Enter`), then climb with `Space`.
- **Engine states**: off, starting, running, shutting down. The engine can only be stopped on the ground.
- **Hatch states**: open, closing, closed / locked. You can start and take off with it open, but you get a red alarm, wind, camera shake and rattling gear. The pulse drive, cruise and hyperjump need it closed.
- **Cabin**: `0` leaves the pilot seat and `F` takes it again. The ship holds its course while you walk around.
- **Falling out**: walking or jumping through an open hatch in flight drops you out at the ship's speed, and the ship flies on. Hold `Space` for suit thrusters (they burn Energy Cells) or press `Enter` to recall the ship, which catches you or lands beside you.
- **Landing** (`F`) keeps you aboard. Press `F` again to exit; a closed hatch opens first.
- On phones these are buttons in the ship panel, and also in the ☰ menu.

### Travel & navigation

- **Inside a system**:
  - **Pulse drive** (`H`, or click a planet beacon in the sky): flies you to a neighbouring planet with a live km and ETA countdown, usually 10–20 s.
  - **System map warp**: instant, costs 12% fuel.
- **Interstellar cruise** (`M` → `GALAXY MAP` → **FLY THERE**, only from deep space in the Ranger):
  - You fly the trip yourself. Keep the nose on the ✦ target-star marker, because progress only counts while you're on course.
  - Controls:
    - `W` / `S`: throttle.
    - `Shift`: overdrive (1.75× speed, 1.8× fuel per LY).
    - `X`: brake.
    - `H`: abort, which brings you straight back to the system you left.
  - Trip times at full throttle, with fuel:
    - Lysara → Veyra: about 2 min, 9%.
    - Veyra ↔ Nyx: about 3 min, 12%.
    - Lysara → Nyx: about 4 min, 17%.
  - On the way: speed streaks, the home system shrinking behind you, and the target star and its worlds growing ahead.
  - Every 20–30 s you meet one of:
    - **asteroid fields**: steer around or slow down; hits damage the hull;
    - **nebulae**: recharge shields;
    - **derelicts**: fly within 60 m to salvage;
    - **raider ambushes**.
  - You arrive in orbit above the new system's first world, clear of its stations. Landing and auto-descent are locked until you arrive or abort.
- **Hyperjump** (Galaxy Map → **HYPERJUMP**, only from deep space): a 4 s charge-up (`X` or `H` cancels, and leaving deep space aborts it), then a hyperspace tunnel to the new system. Costs 25% fuel and 1 Quantum Core.
- **GPS & radar**: a live GPS bar (bearing, distance, target, heading) and a heading-up radar with a sweep line, terrain and blips.
- **Interstellar GPS**: on the Galaxy Map, tap any world to lock GPS on it, even one in another star system (tap it again to clear).
  - The GPS bar and the cockpit show the world, its system and the distance in light-years, with a bearing arrow toward that star.
  - In flight, a ◎ marker (clamped to the screen edge when it's off-screen) and a glowing star in the sky show which way to fly. The star is faint near the ground and bright in deep space.
  - The Galaxy Map rings the target system.
  - Cruising or hyperjumping to that system drops you in orbit over the GPS world instead of the first planet. The GPS target stays set while you move between worlds of your home system.
- **Surface map** (`M`, or click the radar):
  - Zoom 1–7× with the wheel or the +/– buttons; drag to pan; **FIT** / **FOLLOW** modes.
  - Hillshaded terrain, named regions, and fog of war that clears as you explore (wider at altitude).
  - A breadcrumb trail, a scale bar and layer toggles.
  - Click to set GPS. Right-click (long-press on phones) to drop up to 12 named markers.
  - The sidebar shows cursor info, survey progress and known sites.
- **System map**: the current system's planets, distances, charted %, GPS routes and warp. **Galaxy map**: all three stars with distances, cruise and hyperjump costs, and whether you're ready to travel.

### Expedition systems

- **Points of interest & looting** (`G` to search; `TAKE` / `TAKE ALL`):
  - On every planet: 7 crashed ships, some smoking and some guarded, plus 3 cargo pods.
  - On **LYSARA-4** only: 4 abandoned facilities with refilling **fuel depots**.
  - Above each world: 3 derelict **orbital stations**. Fly within ~95 m below 420 km/h and press `G` to dock and salvage; their defence grid launches raiders. Looted sites stay looted.
- **Cargo drops**: every 1–2.5 minutes a burning cargo pod falls from orbit nearby. It carries the rarest supplies: Quantum Cores, Weapon Mods, Fuel Cells and Repair Kits.
- **Space combat**: Void Raiders and Corsair Gunships make strafing runs with leading cannon fire in orbit and deep space.
- **Space alert**: a banner in deep space showing hostile count and nearest hostile, hull, shield, fuel and nearby stations.
- **Exploration scanner** (`N`):
  - A bearing strip with icons and distances for sites, minerals and hostiles, plus a list of the nearest contacts.
  - Distant signals show as *UNKNOWN* until you close in.
  - The battery only recharges while the scanner is docked in the Ranger.
- **Inventory** (`I`):
  - 24-slot exosuit storage with stack sizes, categories, rarity tiers and a detail pane (use / drop / store).
  - A 40-slot **Ranger cargo hold**, reachable at the ship.
  - Overflow goes to the hold while you're at the ship; otherwise it stays behind.
  - Repairs and refuelling draw from both the suit and the hold.
- **Crafting** (`C` on foot), including Quantum Cores made from Meteor Fragments.

### Research facilities
- **One enterable research facility per planet.** It is marked on the map from the start. Walk to the entrance bunker and press `G`.
- **8 rooms on 2 levels**, joined by corridors: Airlock Lobby, Security Hub, Crew Quarters and Power Control above; Research Lab, Reactor Room, Containment Chamber and Specimen Vault below.
- **Route**: restore power (east) and find the blue keycard (west) → unlock the stairwell → use the research terminal → stabilise the reactor → open containment for the red keycard → open the vault.
- **Research terminal**: `G` opens four scientific records, which are added to the logbook. Copying the full archive triggers a 45 s **emergency lockdown** with two sentinels.
- **Reactor**: engage all three coolant regulators within 40 s of the first, or the core vents and they reset.
- **12 hostiles** (3 security turrets, 3 sentinels, 5 native creatures, 1 contained specimen) and **5 loot containers**.
- Restoring power also brings life support online and arms the turrets in the Security Hub.
- Progress is kept until the page is reloaded. Dying returns you to the surface.
- **Performance**: the interior is built within about 130 m of the entrance and removed beyond 260 m. Only rooms visible through open doors are drawn, and hostiles elsewhere are frozen. Room meshes are shared and instanced; collision uses invisible boxes.

### Environment & survival

- **Day & night**:
  - A 12-minute local day (1× / 2× / 4×), and each planet has its own time zone.
  - The sun and moon cast real-time shadows.
  - Night brings stars, moonlight and glowing flora.
  - **Solar power** follows sunlight and storm cover, and drives scanner charging and shield regeneration.
- **Planetary weather**: every world cycles through its own weather, with about 25 s warning before hazardous fronts:
  - **Lysara worlds**:
    - LYSARA-4: lightning storms, acid rain, toxic fog, heavy rain.
    - IGNIS-7: volcanic eruptions with lava bombs, lava explosions, ashfall, heat waves, sulfur fog.
    - GLACIES-2: whiteout blizzards, snowfall, ice storms, freezing fog, icy gales, aurora.
  - **Veyra worlds**:
    - SAHAR-3: dust storms, heat waves.
    - KORA-9: sulfur haze, acid rain, toxic fog.
    - VESPA-1: vacuum calm.
  - **Nyx worlds**:
    - AETHER-6: amethyst aurora, spore mist.
    - BOREAS-5: whiteouts, cryo aurora, ice storms.
    - OBSIDIAN-8: plasma storms, ashfall.
  - Several worlds also get meteor showers.
- **Meteors**: impacts blast a crater and leave a **Meteoric Iridium** deposit plus loose **Meteor Fragments**.
- **Survival**:
  - Ambient temperature (time of day, weather, wind chill) sets the suit's thermal load. Once the reserve is gone, **body temperature** drifts toward hypothermia or heatstroke.
  - Hazards include acid, toxic gas, ice shards, lightning, lava bombs, meteor impacts and wind push.
  - Protection comes from the suit, a **Hazard Filter** (`Y`, 150 s) and shelter (the Ranger cabin, under the Ranger, facility domes and wreck hulls).
- **Settings** (pause menu or `O`), saved in the browser:
  - Toggles for day/night, dynamic weather, weather effects, environmental damage and shadows.
  - Weather intensity and time speed.
  - A live weather preview for the worlds of the current system.

Tuning constants live in `SHIP_SYS`, `CRUISE`, `SCANNER`, `LOOT_TABLES`, `RAIDERS`, `SENTINEL`, `EXTRA_SPECIES`, `PLANET_CLIMATE` and `WEATHER` in `src/game.js`.

## Controls

### On foot
| Input | Action |
|---|---|
| Click the game | Capture the mouse (`Esc` releases it and pauses) |
| Mouse / Scroll | Look around / camera zoom (scope or binocular zoom when active) |
| `WASD` / Arrow keys | Move |
| `Shift` | Sprint |
| `Space` | Jump |
| `LMB` / `T` | Fire equipped weapon |
| `RMB` (hold) | Aim down sights (Longshot: full scope) |
| `1` / `2` / `3` / `4` | Pulse Rifle / Plasma Launcher / Rail Lance / Longshot |
| `R` | Reload (uses Energy Cells) |
| `E` | Scan nearby specimen |
| `G` | Collect mineral / harvest flora · search a wreck, cargo pod, facility or fuel depot · enter a research facility and use its doors, switches and terminal |
| `Q` | First / third person |
| `L` / `P` | Torch on / off |
| `B` | Binoculars (`N` night vision, `H` thermal, wheel zoom, `E` remote scan, `LMB` GPS, `RMB` map marker) |
| `N` | Exploration scanner on / off |
| `Z` / `X` / `V` | Med Injector / O₂ Canister / Thermal Gel |
| `Y` | Hazard Filter |
| `K` | Ranger systems: refuel, repair, scanner dock |
| `F` | Board the Ranger |
| `I` / `C` / `J` / `M` | Inventory / Crafting / Discovery Log / Maps |
| `O` | Settings |
| `U` | Hide / restore HUD |
| `Esc` | Close the open panel, settings or menu (one layer per press); otherwise pause / resume |

### Spaceship flight
| Input | Action |
|---|---|
| `W` / `S` | Forward / reverse thrust |
| `Enter` | Engine start / stop (on foot: recall the ship after falling out) |
| `Y` | Open / close the cabin hatch |
| `0` | Leave / take the pilot seat |
| `Shift + W` | Afterburner boost |
| `X` | Airbrake & hover stabiliser |
| `A` / `D` (`←` / `→`) | Yaw & bank turn |
| `↑` / `↓` | Pitch nose up / down |
| `Q` / `E` | Roll |
| `Space` / `C` (or `Ctrl`) | Climb / descend (climb above 220 m for deep space) |
| `R` | Auto-descent to a 40 m hover (`R` again or `Space`/`C` cancels) |
| `F` | Autoland (airborne) / abort / disembark (landed) |
| `B` | Landing gear |
| `LMB` (hold) / `T` | Twin plasma cannons |
| `RMB` (hold) / `Tab` / `Z` | Auto-track target / cycle hard lock / clear lock |
| `V` | Camera: `CHASE`, `COCKPIT`, `NOSE`, `WIDE` |
| `L` | Auto-level stabiliser (`STAB` / `FREE`) |
| `P` | Headlights |
| `H` | Pulse drive to the locked planet · abort an interstellar cruise · cancel a hyperjump charge |
| `G` | Dock with a nearby derelict station |
| `N` | Dock (charge) / undock (scan) the scanner |
| `K` | Ranger systems panel |
| `M` | Maps (Galaxy Map tab for cruise and hyperjump) |

### Interstellar cruise
| Input | Action |
|---|---|
| Steer (`A`/`D`, `↑`/`↓`, `Space`/`C`) | Keep the nose on the ✦ target star |
| `W` / `S` | Throttle up / down |
| `Shift` | Overdrive |
| `X` | Brake |
| `H` | Abort, returning you to the system you left |

## Mobile / Touch

The game is playable on phones in landscape. It was tuned for a Realme GT 6T-sized screen (915×412 CSS px) and works in modern Android and iOS browsers. Touch mode turns on by itself on touch devices.

- Tap to start. The game goes fullscreen and locks to landscape; in portrait it asks you to rotate.
- **Left stick**: walk, and push it all the way to sprint. In the ship it is thrust and yaw; during a cruise it is throttle and steering.
- **Drag on the right**: look and aim.
- **On-foot buttons**: FIRE, AIM, JUMP, RLD, USE, SCAN, BOARD, WPN, ZOOM, BINO.
- **Binocular bar** (while looking through the binoculars): + / − zoom, NV, THM, SCAN, GPS, MARK, ✕.
- **Ship buttons**: ▲ UP / ▼ DOWN, NOSE ▲/▼, BOOST (overdrive during a cruise), BRAKE, LAND, AUTO ↓, DOCK, FIRE.
- **Quick items**: MED, O₂, GEL, FLT.
- **☰ menu**: inventory, craft, maps, ship, logbook, scanner, view, pulse drive (aborts a cruise), gear, stabiliser, settings, fullscreen.
- **Map**: tap to set GPS, long-press to drop a marker, drag to pan, +/– to zoom. Use the Galaxy Map tab for FLY THERE and HYPERJUMP.
- **Phone-specific changes**: keyboard hints and secondary HUD panels are hidden. Render resolution is capped at 1.35× DPR, shadows default to off (turn them on in Settings), and rain and snow are lighter.

## Remote Assets & Attribution

Assets load from public CDNs (internet access required; procedural fallbacks exist for core meshes):
- **Engine**: [Babylon.js](https://doc.babylonjs.com/)
- **Spaceship**: [Mint.gg Sci-Fi Cargo Freighter (CC0)](https://mint.gg/free-3d-models/sci-fi-cargo-freighter-spaceship)
- **Explorer Character**: `Soldier.glb` from [Three.js examples](https://github.com/mrdoob/three.js) via jsDelivr
- **Biome Models**: Quaternius Nature Pack (CC0) via [`trebeljahr/quaternius-showcase`](https://github.com/trebeljahr/quaternius-showcase) on jsDelivr
- **Planet, Sun & Milky Way Textures**: Solar System Scope 2K textures via [`themrboyd/solar-system-threejs`](https://github.com/themrboyd/solar-system-threejs) on jsDelivr

## Project Structure

```text
├── index.html      page, HUD and overlay markup
├── README.md
└── src/
    ├── game.js     the whole game (one IIFE; systems are separate commented sections)
    └── styles.css  HUD, panels, touch layout
```
