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
  - Twin **Plasma Cannons** (`LMB`): alternating barrels converge on the reticle, bolts inherit ship velocity, hostiles near the reticle are **locked** with a **lead pip** (light aim assist when firing on it), guns gimbal up to ~24°, a **heat** arc around the reticle locks the guns out on overheat. Bolts splash on terrain and can mine mineral deposits from the air.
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
  - **Interactive `SURFACE MAP`** (`M` or click radar) covering `-1000..+1000` with click-to-place 3D waypoint pillars, **`GPS → SHIP`**, **`TRAVEL`**, and **`CLEAR`**.
  - **Animated `SYSTEM MAP`** showing all 3 orbiting planets, deep-space distances, dashed GPS route lines, **`SET GPS`**, and instant **`WARP`**.
  - **Timed Pulse Drive** (`H` or click a sky beacon) to soar across deep space toward distant planet stars with live `KM` and `ETA` countdown.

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
| `G` | Collect nearby mineral deposit / harvest flora for carbon |
| `LMB` / `T` | Fire equipped weapon |
| `RMB` (hold) | Aim down sights: tighter spread, zoom, slower walk (Longshot: full scope) |
| `1` / `2` / `3` / `4` | Switch weapon (`Pulse Rifle`, `Plasma Launcher`, `Rail Lance`, `Longshot` scoped marksman) |
| `R` | Reload weapon (consumes `Energy Cells`) |
| `Z` / `X` / `V` | Use `Med Injector` / `O₂ Canister` / `Thermal Gel` (on foot) |
| `U` | Hide / restore HUD (minimal vitals & ammo strip) |
| `F` | Board Ranger Surveyor |
| `I` / `C` / `J` / `M` | Inventory / Crafting / Discovery Log / Maps |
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
| `Space` / `Ctrl` | VTOL climb / descend (climb above `ALT 220 M` for deep space) |
| `B` | Toggle landing gear |
| `LMB` (hold) / `T` | Fire twin plasma cannons |
| Mouse | Free-look (eases back behind the ship when the mouse rests) |
| `V` | Cycle camera (`CHASE`, `COCKPIT`, `NOSE`, `WIDE`) |
| `L` | Toggle auto-level stabilizer (`STAB` / `FREE`) |
| `H` | Engage / cancel Pulse Drive to locked GPS planet |
| `F` | Auto-land (airborne) / abort / disembark (landed) |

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
