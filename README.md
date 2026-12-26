# ECHOVERSE — Space Survival & Flight Exploration

A browser-based 3D sci-fi survival, planetary exploration, and spaceflight game built with **Babylon.js**, HTML, CSS, and vanilla JavaScript.

## Run locally

Run through a local HTTP server (required for CDN models/textures):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Features

- **3 Massive Playable Planets (`2200×2200` each)** with distinct biomes, gravity, atmosphere, mountain ranges, and cached CC0 Quaternius 3D nature assets:
  - **LYSARA-4** — Temperate fungal highlands (`0.82 G`, `O₂ / N₂`, `CLEAR`), canopy trees, cyan ferrite formations.
  - **IGNIS-7** — Volcanic basalt caldera (`1.14 G`, `CO₂ / SO₂`, `ASHFALL`), dead ironwood, pulsing lava basins, amber pyrite clusters.
  - **GLACIES-2** — Frozen glacial tundra (`0.68 G`, `N₂ / Ar`, `FROST`), frosted snow pines, frozen ice lakes, cryo quartz.
- **Region Map**: every planet is split into plains, rolling hills, cliff-edged plateaus (terraced mesas on IGNIS), ridged mountain ranges and winding valleys. On IGNIS the valleys fill with lava, on GLACIES they freeze into walkable ice rivers. The current region shows on the planet card and cockpit radar, with a toast when you walk into a new one. Cliffs are too steep to walk up; ramps on some plateau edges let you climb.
- **Grouped Surface Props**: forests with one dominant species, undergrowth and deadfall; boulder fields with a few giants; mineral veins beside rock fields; grazer herds on open ground; and grass, flowers and pebbles near the player. Each model is drawn with thin instances (one draw call per sub-mesh, only instances within view range are uploaded). Tree trunks and large boulders are solid. Placement is seeded, so every visit to a planet looks the same. Tuning lives in `REGION_PROFILES` and `PROP_SETS` in `src/game.js`.
- **Seamless Surface → Low Orbit → Deep Space Transition**: Climb vertically (`Space`) to peel away the atmospheric gradient sky dome and enter the pitch-black **Milky Way** cosmos (`2k_stars_milky_way.jpg`), 360 twinkling stars, a blazing textured **Sun** (`2k_sun.jpg`) with layered corona shells, tumbling orbital asteroids, and distant star-like neighboring planets.
- **Animated 3D Explorer Character**: Loaded from `Soldier.glb` (Mixamo Vanguard via Three.js examples) with `Idle`, `Walk`, and `Run` skeletal animations and an offline capsule fallback.
- **Locked Chase Camera**: Zero-lag trailing camera locked to the character on foot and to the ship's heading in flight, with low-sensitivity mouse drag look and scroll-wheel zoom.
- **Advanced Spaceship Physics & Weapons (`Ranger Surveyor`)**:
  - 3D momentum, inertia, atmospheric/vacuum drag, auto-banking turns, and planet-specific gravity.
  - Afterburner **Boost** capacitor (`Shift + W`) with FOV speed rush and dynamic exhaust flares.
  - Twin **Plasma Cannons** (`LMB`): alternating barrels converge on the reticle, bolts inherit ship velocity (`380 m/s`), **`TAB`** cycles/hard-locks hostile ships (raiders prioritized), holding **`RMB`** auto-locks and smoothly steers the ship onto the target's lead pip, hard-locked guns auto-track anywhere inside the ~35° gimbal cone, an edge-of-screen chevron tracks off-screen targets, and a **heat** arc around the reticle locks the guns out on overheat. Bolts splash on terrain and can mine mineral deposits from the air.
  - **Cockpit view**: slim canopy, frosted-glass dashboard (systems, radar, weapons / nav) and a projected HUD with a conformal pitch ladder, heading tape, flight-path marker and speed / altitude readouts; the view banks with the ship.
  - 4 Flight Camera views (`V`): **`CHASE`**, **`COCKPIT`**, **`NOSE`**, and **`WIDE`**.
  - Stabilizer toggle (`L`): **`STAB`** (auto-level) vs **`FREE`** stunt flight.
- **Realistic 2-Stage Landing Mechanism**:
  - 4 articulated hydraulic landing struts with spring-damper suspension compression.
  - 4 belly VTOL / retro-thruster cones and expanding planet-tinted ground dust rings.
  - Slope-aligned holographic landing pad (green = safe, amber = caution, cyan = autoland).
  - Airborne **`F`** engages flared **`AUTOLAND`** (press **`F`** again to abort); **`B`** toggles landing gear manually.
- **Interplanetary Travel & Full GPS / Maps System**:
  - **Live GPS Bar** showing bearing arrow, distance, target (`WAYPOINT`, `RANGER SHIP`, or planet), and heading.
  - **Heading-Up Circular Radar** inside `RADAR / SCAN ARRAY` with sweep line, terrain elevation, entity blips, and dashed GPS guide line.
  - **Interactive `SURFACE MAP`** (`M` toggles, or click the radar): wheel to zoom (1–7×), drag to pan, **FIT** / **FOLLOW**; sharp hillshaded terrain charted in the background; a region overlay with named regions; **fog of war** that clears as you walk or fly (wider at altitude); a breadcrumb trail; a scale bar; and layer toggles (regions, sites, minerals, life, trail, markers, grid).
  - Click to set a GPS waypoint (snaps to a site, marker or the ship); **right-click** drops up to 12 named markers, which also show on the radar. The sidebar shows the cursor's coordinates, region, elevation and bearing, survey progress (charted % and sites found), and a list of known sites with distance and searched status (click one to GPS to it). Plus **`GPS → SHIP`**, **`TRAVEL`** and **`CLEAR`**.
  - **Animated `SYSTEM MAP`** showing all 3 orbiting planets, deep-space distances, dashed GPS route lines, **`SET GPS`**, and instant **`WARP`**.
  - **Timed Pulse Drive** (`H` or click a sky beacon) to soar across deep space toward distant planet stars with live `KM` and `ETA` countdown.

- **Ranger Hull, Crashes & Repair**: hard impacts (speed *into* the ground), station collisions and raider fire wear down shields, then hull. At 0% the Ranger tumbles out of the sky and crashes on whichever planet you are over; you are thrown clear and the smoking hull stays put until it is repaired to 35% with **Repair Kits** or a **Field Patch** (2 Hull Plating + 3 Ferrite Dust) from the ship panel (`K`).
- **Fuel**: thrust, boost, lift and the pulse drive burn fuel; the pulse drive needs 10%, a system-map warp costs 25%. With empty tanks the main engines cut out and the hull sinks (reserve thrusters still auto-land). Load **Fuel Cells** at the ship (`K`).
- **Points of Interest & Looting** (`G` to search, `TAKE` / `TAKE ALL`): 7 crashed ships on every planet (some smoking, some guarded by Derelict Sentinels), 3 cargo pods, and on **LYSARA-4 only** 4 abandoned facilities with refilling **fuel depots**. 3 derelict **orbital stations** float in space above each world: fly within ~95 m below 420 km/h and press `G` to dock and salvage (their defence grid launches raiders). Looted sites stay looted per planet.
- **Cargo Drops**: every 1–2.5 minutes a burning cargo pod falls from orbit a few hundred metres away (impact blast, then a lootable pod with the rarest supplies: Quantum Cores, Weapon Mods, Fuel Cells, Repair Kits).
- **More Aliens & Space Combat**: each world adds a charger (wind-up + straight-line charge), an acid spitter (keeps range, lobs ballistic globs) and wasp swarms, plus plasma-bursting Derelict Sentinels at wrecks/facilities. In orbit and deep space **Void Raiders** and **Corsair Gunships** make strafing runs with leading cannon fire.
- **Space Alert**: a persistent alert banner whenever you are in deep space (hostile count / nearest, hull, shield, fuel, stations on the scanner).
- **Exploration Scanner** (`N`): a bearing strip with unique icons and distances for wrecks, cargo pods, facilities, fuel depots, stations, minerals and hostile ships, plus a nearest-contacts list. Distant signals show as *UNKNOWN* until you close in; identified sites are added to the radar and surface map. The battery drains while scanning and **only recharges docked inside the Ranger** (boarding docks it; `N` aboard undocks it for active scanning in flight).
- Tuning lives in `SHIP_SYS`, `SCANNER`, `LOOT_TABLES`, `RAIDERS`, `SENTINEL` and `EXTRA_SPECIES` in `src/game.js`.

- **Inventory:** 24-slot exosuit storage with per-item stack sizes (e.g. Ferrite 50, Repair Kit 3), categories, rarity tiers, a slot grid with a detail pane (use / drop / store), and a 40-slot **Ranger cargo hold** reachable at the ship. Overflow goes to the hold while you're at the ship; otherwise it stays behind (loot stays in the container, pickups stay on the ground). The hold is not halved when the exosuit fails. Ship repairs and refuelling draw from both the suit and the hold.

- **Day & Night**: a 12-minute local day (1× / 2× / 4×) with sunrise and sunset colours. The sun and moon cross the sky and cast real-time shadows. Night brings stars, the Milky Way and moonlight; flora and crystals glow and night-only predators hunt (Lumen Stalker, Ember Wraith, Rime Prowler). Each planet has its own time zone. **Solar power** follows sunlight and storm cover, and drives the scanner-dock charge rate and shield regeneration.
- **Planetary Weather**: each world cycles through its own weather, with ~25 s warnings before hazardous fronts:
  - *LYSARA-4*: clear, lightning storms, acid rain, toxic fog, heavy rain and meteor showers.
  - *IGNIS-7*: volcanic eruptions (vent plumes and lava bombs), lava explosions, ashfall storms, heat waves, toxic sulfur fog and meteor showers.
  - *GLACIES-2*: whiteout blizzards, heavy snowfall, ice storms, freezing fog, gale-force icy winds and aurora borealis.
- **Meteors**: showers and the odd stray meteor streak across the sky. Impacts blast a crater and leave a **Meteoric Iridium** deposit plus loose **Meteor Fragments** (craft them into Quantum Cores).
- **Environmental Survival**: an ambient temperature (time of day, weather, wind chill) sets the suit's thermal load. Once the reserve is gone, **body temperature** drifts toward ambient and causes hypothermia or heatstroke. Hazards include acid rain, toxic gas, ice shards, lightning strikes, lava bombs and meteor impacts, plus wind that pushes you. Protection comes from the suit (30%), a **Hazard Filter** (`Y`, 150 s) and **shelter**: the Ranger cabin, under the Ranger, facility domes and wreck hulls. Emergency warnings show the countdown, damage rate and shelter status.
- **Settings** (pause menu or `O`): toggles for dynamic day/night, dynamic weather, weather effects, environmental damage and shadows; weather intensity Low / Normal / Extreme; time speed 1× / 2× / 4×; and a **live weather preview** for all three planets. Settings are saved in the browser.
- **Descent**: hold `C` (or `Ctrl`) to descend as fast as `Space` climbs. `R` engages **auto-descent** from orbit down to a 40 m hover, with re-entry flames. `F` auto-landing now drops quickly from orbit before its gentle final flare.

## Controls

### On Foot
| Input | Action |
|---|---|
| Click the game | Capture the mouse (`Esc` releases it and pauses) |
| Mouse / Scroll | Look around / Camera zoom (scope zoom `3×`/`5×`/`8×` while scoped) |
| `WASD` / Arrow keys | Move |
| `Shift` | Sprint |
| `Space` | Jump |
| `E` | Scan nearby specimen |
| `Q` | Toggle first / third person view |
| `G` | Collect mineral / harvest flora · search a wreck, cargo pod, facility or fuel depot |
| `N` | Exploration scanner on / off (battery recharges only in the Ranger) |
| `K` | Ranger systems: refuel, repair, scanner dock |
| `LMB` / `T` | Fire equipped weapon |
| `RMB` (hold) | Aim down sights: tighter spread, zoom, slower walk (Longshot: full scope) |
| `1` / `2` / `3` / `4` | Switch weapon (`Pulse Rifle`, `Plasma Launcher`, `Rail Lance`, `Longshot` scoped marksman) |
| `R` | Reload weapon (consumes `Energy Cells`) |
| `Z` / `X` / `V` | Use `Med Injector` / `O₂ Canister` / `Thermal Gel` (on foot) |
| `U` | Hide / restore HUD (minimal vitals & ammo strip) |
| `Y` | Use a Hazard Filter (acid / toxic gas protection) |
| `O` | Settings (environment, weather, time speed) |
| `F` | Board Ranger Surveyor |
| `I` / `C` / `J` / `M` | Inventory (toggle) / Crafting / Discovery Log / Maps (toggle) |
| `Esc` | Pause |

### Spaceship Flight
| Input | Action |
|---|---|
| `W` / `S` | Forward / reverse thrust |
| `Shift + W` | Afterburner boost |
| `X` | Airbrake & hover stabilizer |
| `A` / `D` (`←` / `→`) | Yaw & bank turn |
| `↑` / `↓` | Pitch nose up / down |
| `Q` / `E` | Roll / barrel roll |
| `Space` / `C` (or `Ctrl`) | VTOL climb / descend (climb above `ALT 220 M` for deep space) |
| `R` | Auto-descent: drop from orbit to a 40 m hover (`R` again or `Space`/`C` cancels) |
| `B` | Toggle landing gear |
| `LMB` (hold) / `T` | Fire twin plasma cannons |
| Mouse | Free-look (eases back behind the ship when the mouse rests) |
| `V` | Cycle camera (`CHASE`, `COCKPIT`, `NOSE`, `WIDE`) |
| `L` | Toggle auto-level stabilizer (`STAB` / `FREE`) |
| `H` | Engage / cancel Pulse Drive to locked GPS planet |
| `F` | Auto-land (airborne) / abort / disembark (landed) |
| `G` | Dock with a nearby derelict station and salvage it |
| `N` | Dock (charge) / undock (scan) the exploration scanner |
| `K` | Ranger systems panel |

## Mobile / Touch

The game is fully playable on phones in landscape. It was tuned for a 6.78" 2780×1264 screen like the Realme GT 6T, and works on any modern Android or iOS browser. Touch mode switches on by itself on touch devices; add `?touch` to the URL to force it on a desktop.

- Tap to start. The game goes fullscreen and locks to landscape; in portrait it asks you to rotate.
- **Left stick**: walk, and push it all the way to sprint. In the ship it is thrust and yaw.
- **Drag anywhere on the right**: look and aim.
- **On foot buttons**: FIRE, AIM (toggle), JUMP (hold for the jetpack), RLD, USE (collect), SCAN, BOARD, WPN (cycle weapons), ZOOM (scoped weapon).
- **In the ship**: ▲ UP / ▼ DOWN, NOSE ▲/▼, BOOST, BRAKE, LAND (autoland), AUTO ↓ (auto-descent), DOCK, FIRE.
- **Quick items**: MED, O₂, GEL, FLT.
- **☰ menu**: inventory, craft, maps, ship, logbook, scanner, view, pulse drive, gear, stabilizer, settings, fullscreen.
- **Map**: tap to set GPS, long-press to drop a marker, drag to pan, and use the +/– buttons to zoom.
- **What changes on phones**: keyboard hints and secondary HUD panels are hidden. The render resolution is capped at 1.35× DPR, shadows default to off, and precipitation density is lowered to keep the frame rate up. You can turn shadows back on in Settings.

## Remote Assets & Attribution

This prototype loads assets dynamically from public CDNs (internet access required; procedural fallbacks exist for core meshes):
- **Engine**: [Babylon.js](https://doc.babylonjs.com/)
- **Spaceship**: [Mint.gg Sci-Fi Cargo Freighter (CC0)](https://mint.gg/free-3d-models/sci-fi-cargo-freighter-spaceship)
- **Explorer Character**: `Soldier.glb` from [Three.js examples](https://github.com/mrdoob/three.js) via jsDelivr
- **Biome Models**: Quaternius Nature Pack (CC0) via [`trebeljahr/quaternius-showcase`](https://github.com/trebeljahr/quaternius-showcase) on jsDelivr
- **Planet, Sun & Milky Way Textures**: Solar System Scope 2K textures via [`themrboyd/solar-system-threejs`](https://github.com/themrboyd/solar-system-threejs) on jsDelivr

## Project Structure

```text
echoverse/
├── index.html
├── README.md
├── assets/
└── src/
    ├── game.js
    └── styles.css
```
