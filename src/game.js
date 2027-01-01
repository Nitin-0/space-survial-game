(() => {
  "use strict";
  const canvas = document.getElementById("renderCanvas");
  const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, adaptToDeviceRatio: true });
  const $ = (id) => document.getElementById(id);
  const NATURE_BASE = "https://cdn.jsdelivr.net/gh/trebeljahr/quaternius-showcase@e47a86cdc6a7c57ea8c8e515602953da2e24c50e/public/glb/nature_pack/";
  const TEX_BASE = "https://cdn.jsdelivr.net/gh/themrboyd/solar-system-threejs@d3a8583af9915037c7de45d30ea1bfdb1cff3f4e/public/textures/";
  // Pinned CC0 Quaternius packs (jsDelivr first, raw GitHub fallback — see loadContainerWithFallback)
  const QS_BASE = "https://cdn.jsdelivr.net/gh/trebeljahr/quaternius-showcase@e47a86cdc6a7c57ea8c8e515602953da2e24c50e/public/glb/";
  const GUN_BASE = QS_BASE + "modular_sci_fi_guns_pack/";
  const SPACE_BASE = QS_BASE + "ultimate_space_pack/";
  const SHIPS_BASE = QS_BASE + "spaceships_pack/";
  const DINO_BASE = QS_BASE + "dinosaurs_pack/";
  const WORLD_SIZE = 5200;
  const MAP_HALF = WORLD_SIZE / 2;
  const FLIGHT_BOUND = MAP_HALF - 120;
  const TERRAIN_RES = 300; // grid cells per side (~17 m spacing: crisp enough for plateau cliffs)
  const G0 = 9.81;
  const STAR_SYSTEMS = [
    {
      id: "lysara", name: "LYSARA", sector: "SECTOR 07", starType: "G2V YELLOW STAR",
      desc: "Home survey system lit by a steady golden-yellow main-sequence star.",
      sunTint: [0.32, 0.18, 0.04], sunScale: 1.0,
      corona: [{ d: 1200, c: [1.0, 0.72, 0.28], a: 0.38 }, { d: 1680, c: [1.0, 0.48, 0.14], a: 0.20 }, { d: 2320, c: [1.0, 0.36, 0.10], a: 0.09 }],
      mapGrad: ["#fff7d6", "#ffd27a", "rgba(255,150,50,0)"], uiColor: "#ffd27a",
      mapX: 0.19, mapY: 0.63,
      ly: { lysara: 0, veyra: 42, nyx: 85 }
    },
    {
      id: "veyra", name: "VEYRA", sector: "SECTOR 12", starType: "M1V RED DWARF",
      desc: "Harsh inner frontier bathed in deep amber light — arid canyons, acid basins, and a cratered moon.",
      sunTint: [0.42, 0.11, 0.02], sunScale: 0.88,
      corona: [{ d: 1140, c: [1.0, 0.46, 0.18], a: 0.44 }, { d: 1580, c: [0.92, 0.24, 0.08], a: 0.24 }, { d: 2150, c: [0.72, 0.12, 0.05], a: 0.11 }],
      mapGrad: ["#ffe0c4", "#ff7e42", "rgba(210,70,25,0)"], uiColor: "#ff8a4d",
      mapX: 0.51, mapY: 0.29,
      ly: { lysara: 42, veyra: 0, nyx: 58 }
    },
    {
      id: "nyx", name: "NYX", sector: "SECTOR 19", starType: "B3V BLUE GIANT",
      desc: "Remote high-energy star system of violet highlands, ringed cryo-storms, and volcanic obsidian glass.",
      sunTint: [0.12, 0.24, 0.45], sunScale: 1.22,
      corona: [{ d: 1320, c: [0.72, 0.90, 1.0], a: 0.42 }, { d: 1860, c: [0.38, 0.68, 1.0], a: 0.24 }, { d: 2580, c: [0.22, 0.44, 0.95], a: 0.12 }],
      mapGrad: ["#f0faff", "#78c8ff", "rgba(60,130,255,0)"], uiColor: "#7ec8ff",
      mapX: 0.81, mapY: 0.59,
      ly: { lysara: 85, veyra: 58, nyx: 0 }
    }
  ];
  const systemById = (id) => STAR_SYSTEMS.find(s => s.id === id) || STAR_SYSTEMS[0];
  const systemDistanceLY = (a, b) => (systemById(a).ly || {})[b] ?? 0;
  const HYPERJUMP_FUEL = 25;
  const HYPERJUMP_CORES = 1;
  const PLANETS = [
    {
      id: "lysara", systemId: "lysara", texStyle: "grass", name: "LYSARA-4", sector: "SECTOR 07 / LYSARA",
      type: "TEMPERATE • FUNGAL HIGHLANDS",
      desc: "Vast emerald mountains, mossy valleys, ancient canopy trees, and cyan ferrite veins.",
      gravity: "0.82 G", atmosphere: "O₂ / N₂", weather: "CLEAR",
      seed: 7194,
      clearColor: "#638d86", fogColor: "#638d86", fogDensity: 0.00145,
      hemiIntensity: 0.92, hemiGround: "#2e3d33", sunColor: "#fff6e5", sunIntensity: 1.2,
      skyTop: "#15334a", skyMid: "#2c6170", skyHorizon: "#7aa69b",
      starColor: "#6ef0c2",
      ground: "#4d7057", rock: "#737d6b",
      crystal: "#8bc4b9", crystalEmissive: "#3d9389",
      floraColor: "#729d78", floraEmissive: "#315b4c",
      bloomColor: "#d1b57e", bloomEmissive: "#8b6541",
      creature: "#bd9b78",
      floraName: "Lysaran Canopy", mineralName: "Ferrite Formation", faunaName: "Mire Grazer",
      planetTex: TEX_BASE + "2k_earth_daymap.jpg",
      ring: false,
      heightFn: (x, z) => {
        const flat = Math.min(1, Math.hypot(x, z) / 85);
        const hills = Math.sin(x * .0095) * 14 + Math.cos(z * .011) * 12 + Math.sin((x + z) * .0065) * 10 + Math.sin(x * .032) * 2.2 + Math.cos(z * .036) * 1.9;
        const ranges = Math.sin(x * .0021) * Math.cos(z * .0018) * 34 + Math.sin((x - z) * .0011) * 12;
        return (hills + ranges) * (0.2 + flat * 0.8);
      },
      survival: { o2Drain: 0.11, thermalDrain: 0.07, hazard: "MILD" },
      monsters: [
        { kind: "ground", name: "Veridian Raptor", url: DINO_BASE + "Velociraptor.glb", height: 1.9, yaw: 0, tint: "#7fa35a",
          hp: 80, speed: 8.5, damage: 12, mass: 95, radius: 1.1, aggro: 55, leap: true,
          anims: { idle: "Idle", walk: "Walk", run: "Run", attack: "Attack", death: "Death", jump: "Jump" } },
        { kind: "flyer", name: "Spore Drifter", url: SPACE_BASE + "Enemy_Small-transformed.glb", height: 1.5, yaw: 0, tint: "#b8e07a",
          hp: 45, speed: 7, damage: 8, mass: 30, radius: 0.9, aggro: 45, hover: 4.5,
          anims: { idle: "Flying_Idle", walk: "Flying_Idle", run: "Fast_Flying", attack: "Headbutt", death: "Death", hit: "HitReact" } }
      ]
    },
    {
      id: "ignis", systemId: "lysara", texStyle: "volcanic", name: "IGNIS-7", sector: "SECTOR 07 / IGNIS",
      type: "VOLCANIC • BASALT CALDERA",
      desc: "Towering volcanic ridges, charred ironwood, lava basins, and molten pyrite.",
      gravity: "1.14 G", atmosphere: "CO₂ / SO₂", weather: "ASHFALL",
      seed: 4412,
      clearColor: "#5c2b1e", fogColor: "#6e3121", fogDensity: 0.00155,
      hemiIntensity: 0.82, hemiGround: "#3b170e", sunColor: "#ffad7a", sunIntensity: 1.4,
      skyTop: "#240d10", skyMid: "#592219", skyHorizon: "#b35634",
      starColor: "#ff7e4a",
      ground: "#473028", rock: "#664034",
      crystal: "#ff9b54", crystalEmissive: "#c73d10",
      floraColor: "#6e4e40", floraEmissive: "#3b1d12",
      bloomColor: "#ffae5c", bloomEmissive: "#c94b16",
      creature: "#9e6d56",
      floraName: "Ashen Ironwood", mineralName: "Pyrite Cluster", faunaName: "Cinder Strider",
      planetTex: TEX_BASE + "2k_mars.jpg",
      ring: false, basin: "lava", basinLevel: -10.5,
      heightFn: (x, z) => {
        const flat = Math.min(1, Math.hypot(x, z) / 85);
        const ridge = Math.sin(x * .011) * 16 + Math.cos(z * .012) * 14 + Math.abs(Math.sin((x - z) * .007)) * 18 - 10 + Math.sin(x * .036) * 2.5;
        const volcanoes = Math.max(0, Math.sin(x * .0019) * Math.sin(z * .0023)) * 46;
        return (ridge + volcanoes) * (0.2 + flat * 0.8);
      },
      survival: { o2Drain: 0.32, thermalDrain: 0.42, hazard: "HEAT" },
      monsters: [
        { kind: "ground", name: "Magma Brute", url: SPACE_BASE + "Enemy_Large-transformed.glb", height: 3.1, yaw: 0, tint: "#d0703c",
          hp: 170, speed: 5.2, damage: 20, mass: 260, radius: 1.5, aggro: 50, leap: false,
          anims: { idle: "Idle", walk: "Walk", run: "Run", attack: "Punch", death: "Death", hit: "HitReact", jump: "Jump" } },
        { kind: "flyer", name: "Cinder Wisp", url: SPACE_BASE + "Enemy_Flying-transformed.glb", height: 1.8, yaw: 0, tint: "#ff9a4a",
          hp: 55, speed: 8, damage: 10, mass: 35, radius: 1.0, aggro: 50, hover: 5.5,
          anims: { idle: "Flying_Idle", walk: "Flying_Idle", run: "Fast_Flying", attack: "Headbutt", death: "Death", hit: "HitReact" } }
      ]
    },
    {
      id: "glacies", systemId: "lysara", texStyle: "snow", name: "GLACIES-2", sector: "SECTOR 07 / GLACIES",
      type: "FROZEN • GLACIAL TUNDRA",
      desc: "Vast snowfields, towering glacial peaks, frosted pines, frozen lakes, and cryo quartz.",
      gravity: "0.68 G", atmosphere: "N₂ / Ar", weather: "FROST",
      seed: 9081,
      clearColor: "#6b96bd", fogColor: "#7ea8cc", fogDensity: 0.0013,
      hemiIntensity: 0.9, hemiGround: "#4f6e8a", sunColor: "#d6ecff", sunIntensity: 1.05,
      skyTop: "#132c4d", skyMid: "#2c5f8f", skyHorizon: "#9bc4e3",
      starColor: "#8ed8ff",
      ground: "#9bbad2", rock: "#6889a8",
      crystal: "#a6f0ff", crystalEmissive: "#2892c7",
      floraColor: "#638fa8", floraEmissive: "#264e6b",
      bloomColor: "#c8f2ff", bloomEmissive: "#5ba8d6",
      creature: "#d8e3ec",
      floraName: "Frostleaf Pine", mineralName: "Cryo Quartz", faunaName: "Tundra Grazer",
      planetTex: TEX_BASE + "2k_neptune.jpg",
      ring: true, ringTex: TEX_BASE + "2k_saturn_ring_alpha.png", basin: "ice", basinLevel: -9.5,
      heightFn: (x, z) => {
        const flat = Math.min(1, Math.hypot(x, z) / 85);
        const peaks = Math.sin(x * .0085) * 18 + Math.cos(z * .0092) * 15 + Math.sin((x + z) * .0058) * 14 + Math.cos(z * .03) * 2.2;
        const glaciers = Math.pow(Math.max(0, Math.sin(x * .0016) * Math.cos(z * .0015)), 2) * 60;
        return (peaks + glaciers) * (0.2 + flat * 0.8);
      },
      survival: { o2Drain: 0.22, thermalDrain: 0.36, hazard: "COLD" },
      monsters: [
        { kind: "ground", name: "Frost Raptor", url: DINO_BASE + "Velociraptor.glb", height: 2.0, yaw: 0, tint: "#cfe6f5",
          hp: 70, speed: 9.5, damage: 11, mass: 85, radius: 1.1, aggro: 60, leap: true,
          anims: { idle: "Idle", walk: "Walk", run: "Run", attack: "Attack", death: "Death", jump: "Jump" } },
        { kind: "flyer", name: "Rime Sprite", url: SPACE_BASE + "Enemy_ExtraSmall-transformed.glb", height: 1.3, yaw: 0, tint: "#a6e8ff",
          hp: 35, speed: 9, damage: 7, mass: 22, radius: 0.8, aggro: 50, hover: 4,
          anims: { idle: "Flying_Idle", walk: "Flying_Idle", run: "Fast_Flying", attack: "Headbutt", death: "Death", hit: "HitReact" } }
      ]
    },
    /* ================= VEYRA SYSTEM (M1V RED DWARF · 42 LY) ================= */
    {
      id: "sahar", systemId: "veyra", texStyle: "desert", name: "SAHAR-3", sector: "SECTOR 12 / SAHAR",
      type: "ARID • CANYON BADLANDS",
      desc: "Sun-scorched ochre canyons, wind-carved sandstone mesas, dust gales, and amber dunes.",
      gravity: "0.94 G", atmosphere: "CO₂ / N₂", weather: "DUST",
      seed: 3107,
      clearColor: "#8f6741", fogColor: "#9c7047", fogDensity: 0.0014,
      hemiIntensity: 0.88, hemiGround: "#543822", sunColor: "#ffcca0", sunIntensity: 1.35,
      skyTop: "#361e12", skyMid: "#7d4a28", skyHorizon: "#c9945d",
      starColor: "#ffb86c",
      ground: "#9c734b", rock: "#7a5337",
      crystal: "#f2c16b", crystalEmissive: "#a86b1a",
      floraColor: "#8c7a49", floraEmissive: "#3b3016",
      bloomColor: "#e6a863", bloomEmissive: "#945b22",
      creature: "#c9a578",
      floraName: "Dune Scrub", mineralName: "Sunstone Vein", faunaName: "Sand Strider",
      planetTex: TEX_BASE + "2k_saturn.jpg",
      ring: false,
      heightFn: (x, z) => {
        const flat = Math.min(1, Math.hypot(x, z) / 85);
        const dunes = Math.sin(x * .0075 + Math.cos(z * .004) * 1.4) * 14 + Math.cos(z * .009) * 10 + Math.sin(x * .028) * 1.8;
        const mesas = Math.max(0, Math.sin(x * .0024) * Math.cos(z * .0022)) * 42;
        return (dunes + mesas) * (0.2 + flat * 0.8);
      },
      survival: { o2Drain: 0.24, thermalDrain: 0.34, hazard: "HEAT" },
      monsters: [
        { kind: "ground", name: "Dune Raptor", url: DINO_BASE + "Velociraptor.glb", height: 2.0, yaw: 0, tint: "#b88a54",
          hp: 90, speed: 9.2, damage: 13, mass: 98, radius: 1.1, aggro: 56, leap: true,
          anims: { idle: "Idle", walk: "Walk", run: "Run", attack: "Attack", death: "Death", jump: "Jump" } },
        { kind: "flyer", name: "Sirocco Drone", url: SPACE_BASE + "Enemy_Small-transformed.glb", height: 1.5, yaw: 0, tint: "#e0aa64",
          hp: 50, speed: 7.8, damage: 9, mass: 32, radius: 0.9, aggro: 48, hover: 4.5,
          anims: { idle: "Flying_Idle", walk: "Flying_Idle", run: "Fast_Flying", attack: "Headbutt", death: "Death", hit: "HitReact" } }
      ]
    },
    {
      id: "kora", systemId: "veyra", texStyle: "toxic", name: "KORA-9", sector: "SECTOR 12 / KORA",
      type: "TOXIC • ACID HIGH-G PLAINS",
      desc: "Crushing gravity, chartreuse sulfur mists, boiling acid pools, and corroded iron spires.",
      gravity: "1.36 G", atmosphere: "SO₂ / Cl₂", weather: "ACID",
      seed: 5829,
      clearColor: "#59632c", fogColor: "#6e7a34", fogDensity: 0.00185,
      hemiIntensity: 0.78, hemiGround: "#333818", sunColor: "#d9e07e", sunIntensity: 1.15,
      skyTop: "#1c240c", skyMid: "#47521d", skyHorizon: "#9aa34b",
      starColor: "#c8eb59",
      ground: "#696e3a", rock: "#4b4f32",
      crystal: "#c8f254", crystalEmissive: "#6b9914",
      floraColor: "#78853a", floraEmissive: "#354012",
      bloomColor: "#dce868", bloomEmissive: "#7c8c18",
      creature: "#99a356",
      floraName: "Acid Reed", mineralName: "Sulfur Node", faunaName: "Bile Walker",
      planetTex: TEX_BASE + "2k_venus_surface.jpg",
      ring: false, basin: "acid", basinLevel: -9.8,
      heightFn: (x, z) => {
        const flat = Math.min(1, Math.hypot(x, z) / 85);
        const swell = Math.sin(x * .0105) * 13 + Math.cos(z * .0102) * 12 + Math.sin((x + z) * .006) * 11;
        const crater = -Math.max(0, Math.cos(x * .0032) * Math.sin(z * .0031)) * 18;
        return (swell + crater) * (0.2 + flat * 0.8);
      },
      survival: { o2Drain: 0.36, thermalDrain: 0.24, hazard: "TOXIC" },
      monsters: [
        { kind: "ground", name: "Acid Hulk", url: SPACE_BASE + "Enemy_Large-transformed.glb", height: 3.0, yaw: 0, tint: "#8ca63f",
          hp: 185, speed: 5.0, damage: 22, mass: 290, radius: 1.5, aggro: 52, leap: false,
          anims: { idle: "Idle", walk: "Walk", run: "Run", attack: "Punch", death: "Death", hit: "HitReact", jump: "Jump" } },
        { kind: "flyer", name: "Spore Hornet", url: SPACE_BASE + "Enemy_Flying-transformed.glb", height: 1.7, yaw: 0, tint: "#c5ed52",
          hp: 58, speed: 8.2, damage: 11, mass: 36, radius: 1.0, aggro: 52, hover: 5.2,
          anims: { idle: "Flying_Idle", walk: "Flying_Idle", run: "Fast_Flying", attack: "Headbutt", death: "Death", hit: "HitReact" } }
      ]
    },
    {
      id: "vespa", systemId: "veyra", texStyle: "barren", name: "VESPA-1", sector: "SECTOR 12 / VESPA",
      type: "BARREN • CRATERED MOON",
      desc: "Silent airless regolith scarred by ancient impacts under a blazing red-dwarf star.",
      gravity: "0.38 G", atmosphere: "TRACE Ar", weather: "VACUUM",
      seed: 1943,
      clearColor: "#1a1d24", fogColor: "#252933", fogDensity: 0.00075,
      hemiIntensity: 0.68, hemiGround: "#1c1d22", sunColor: "#ffd8c2", sunIntensity: 1.48,
      skyTop: "#05060a", skyMid: "#0d1017", skyHorizon: "#2a2e38",
      starColor: "#d0d7e3",
      ground: "#6e7178", rock: "#4f5259",
      crystal: "#9cd1ff", crystalEmissive: "#3b6da3",
      floraColor: "#636870", floraEmissive: "#22262e",
      bloomColor: "#b8c0cc", bloomEmissive: "#555d69",
      creature: "#989da6",
      floraName: "Basalt Spire", mineralName: "Iridium Ore", faunaName: "Moon Crawler",
      planetTex: TEX_BASE + "2k_moon.jpg",
      ring: false,
      heightFn: (x, z) => {
        const flat = Math.min(1, Math.hypot(x, z) / 85);
        const crat = Math.abs(Math.sin(x * .0055) * Math.cos(z * .0058)) * 22 - 8;
        const rim = Math.sin(x * .014) * 7 + Math.cos(z * .015) * 6 + Math.sin(x * .038) * 1.6;
        return (crat + rim) * (0.2 + flat * 0.8);
      },
      survival: { o2Drain: 0.44, thermalDrain: 0.28, hazard: "VACUUM" },
      monsters: [
        { kind: "ground", name: "Regolith Stalker", url: DINO_BASE + "Velociraptor.glb", height: 1.85, yaw: 0, tint: "#8c929c",
          hp: 82, speed: 9.8, damage: 11, mass: 70, radius: 1.05, aggro: 58, leap: true,
          anims: { idle: "Idle", walk: "Walk", run: "Run", attack: "Attack", death: "Death", jump: "Jump" } },
        { kind: "flyer", name: "Null Skimmer", url: SPACE_BASE + "Enemy_ExtraSmall-transformed.glb", height: 1.35, yaw: 0, tint: "#b0c4db",
          hp: 40, speed: 9.5, damage: 8, mass: 20, radius: 0.85, aggro: 52, hover: 4.5,
          anims: { idle: "Flying_Idle", walk: "Flying_Idle", run: "Fast_Flying", attack: "Headbutt", death: "Death", hit: "HitReact" } }
      ]
    },
    /* ================= NYX SYSTEM (B3V BLUE GIANT · 85 LY) ================= */
    {
      id: "aether", systemId: "nyx", texStyle: "spore", name: "AETHER-6", sector: "SECTOR 19 / AETHER",
      type: "EXOTIC • VIOLET HIGHLANDS",
      desc: "Bioluminescent amethyst valleys glowing softly beneath Nyx's brilliant blue-white sun.",
      gravity: "0.74 G", atmosphere: "N₂ / Xe", weather: "SPORE MIST",
      seed: 8421,
      clearColor: "#3c2b59", fogColor: "#4b3570", fogDensity: 0.00145,
      hemiIntensity: 0.88, hemiGround: "#281840", sunColor: "#d6e8ff", sunIntensity: 1.25,
      skyTop: "#0e0a29", skyMid: "#2a1e59", skyHorizon: "#75529e",
      starColor: "#c996ff",
      ground: "#574378", rock: "#483b63",
      crystal: "#e09eff", crystalEmissive: "#8a2be2",
      floraColor: "#8b66b8", floraEmissive: "#482178",
      bloomColor: "#ff9ee5", bloomEmissive: "#a1358a",
      creature: "#b596d9",
      floraName: "Aether Frond", mineralName: "Void Quartz", faunaName: "Lumen Grazer",
      planetTex: TEX_BASE + "2k_uranus.jpg",
      ring: false,
      heightFn: (x, z) => {
        const flat = Math.min(1, Math.hypot(x, z) / 85);
        const waves = Math.sin(x * .008) * 16 + Math.cos(z * .0095) * 14 + Math.sin((x - z) * .0055) * 12;
        const spires = Math.pow(Math.max(0, Math.sin(x * .002) * Math.sin(z * .0019)), 2) * 52;
        return (waves + spires) * (0.2 + flat * 0.8);
      },
      survival: { o2Drain: 0.2, thermalDrain: 0.16, hazard: "MILD" },
      monsters: [
        { kind: "ground", name: "Prism Raptor", url: DINO_BASE + "Velociraptor.glb", height: 2.0, yaw: 0, tint: "#a870db",
          hp: 105, speed: 9.4, damage: 14, mass: 96, radius: 1.15, aggro: 60, leap: true,
          anims: { idle: "Idle", walk: "Walk", run: "Run", attack: "Attack", death: "Death", jump: "Jump" } },
        { kind: "flyer", name: "Aether Wisp", url: SPACE_BASE + "Enemy_Small-transformed.glb", height: 1.5, yaw: 0, tint: "#e39eff",
          hp: 58, speed: 8.6, damage: 10, mass: 28, radius: 0.9, aggro: 52, hover: 4.8,
          anims: { idle: "Flying_Idle", walk: "Flying_Idle", run: "Fast_Flying", attack: "Headbutt", death: "Death", hit: "HitReact" } }
      ]
    },
    {
      id: "boreas", systemId: "nyx", texStyle: "snow", name: "BOREAS-5", sector: "SECTOR 19 / BOREAS",
      type: "RINGED • CRYO-STORM WORLD",
      desc: "Towering cobalt ice rings arch over tempestuous frozen seas and razor-sharp glaciers.",
      gravity: "0.86 G", atmosphere: "N₂ / CH₄", weather: "BLIZZARD",
      seed: 6275,
      clearColor: "#2d5385", fogColor: "#3a69a3", fogDensity: 0.0014,
      hemiIntensity: 0.92, hemiGround: "#1e3759", sunColor: "#ccebff", sunIntensity: 1.18,
      skyTop: "#08142e", skyMid: "#193b70", skyHorizon: "#6ba4d9",
      starColor: "#75d1ff",
      ground: "#78a4cf", rock: "#486b91",
      crystal: "#91f2ff", crystalEmissive: "#1f8cc7",
      floraColor: "#4f7ba1", floraEmissive: "#1d3d59",
      bloomColor: "#b8f4ff", bloomEmissive: "#3b95c4",
      creature: "#bdd6eb",
      floraName: "Cobalt Pine", mineralName: "Glacial Prism", faunaName: "Storm Grazer",
      planetTex: TEX_BASE + "2k_jupiter.jpg",
      ring: true, ringTex: TEX_BASE + "2k_saturn_ring_alpha.png", basin: "ice", basinLevel: -9.5,
      heightFn: (x, z) => {
        const flat = Math.min(1, Math.hypot(x, z) / 85);
        const swell = Math.sin(x * .0092) * 19 + Math.cos(z * .0088) * 17 + Math.sin((x + z) * .0062) * 15;
        const peaks = Math.pow(Math.max(0, Math.cos(x * .0017) * Math.sin(z * .0016)), 2) * 66;
        return (swell + peaks) * (0.2 + flat * 0.8);
      },
      survival: { o2Drain: 0.25, thermalDrain: 0.4, hazard: "COLD" },
      monsters: [
        { kind: "ground", name: "Glacier Brute", url: SPACE_BASE + "Enemy_Large-transformed.glb", height: 3.1, yaw: 0, tint: "#6ea8de",
          hp: 200, speed: 5.5, damage: 22, mass: 280, radius: 1.5, aggro: 54, leap: false,
          anims: { idle: "Idle", walk: "Walk", run: "Run", attack: "Punch", death: "Death", hit: "HitReact", jump: "Jump" } },
        { kind: "flyer", name: "Squall Sprite", url: SPACE_BASE + "Enemy_ExtraSmall-transformed.glb", height: 1.4, yaw: 0, tint: "#8ce7ff",
          hp: 46, speed: 10, damage: 9, mass: 24, radius: 0.85, aggro: 54, hover: 4.2,
          anims: { idle: "Flying_Idle", walk: "Flying_Idle", run: "Fast_Flying", attack: "Headbutt", death: "Death", hit: "HitReact" } }
      ]
    },
    {
      id: "obsidian", systemId: "nyx", texStyle: "obsidian", name: "OBSIDIAN-8", sector: "SECTOR 19 / OBSIDIAN",
      type: "STORM • OBSIDIAN GLASS",
      desc: "Jagged black volcanic glass torn by blue lightning, fissures of plasma magma, and rich salvage.",
      gravity: "1.24 G", atmosphere: "N₂ / SO₂", weather: "STORM",
      seed: 9517,
      clearColor: "#242736", fogColor: "#2d3245", fogDensity: 0.0014,
      hemiIntensity: 0.72, hemiGround: "#151721", sunColor: "#a6ccff", sunIntensity: 1.28,
      skyTop: "#070812", skyMid: "#15192e", skyHorizon: "#3a4566",
      starColor: "#63b8ff",
      ground: "#2b2f3d", rock: "#1d202b",
      crystal: "#70d6ff", crystalEmissive: "#2277cc",
      floraColor: "#3d445c", floraEmissive: "#1a2442",
      bloomColor: "#ff9b4a", bloomEmissive: "#c4450d",
      creature: "#586075",
      floraName: "Glass Spire", mineralName: "Obsidian Core", faunaName: "Arc Strider",
      planetTex: TEX_BASE + "2k_mercury.jpg",
      ring: false, basin: "lava", basinLevel: -10.8,
      heightFn: (x, z) => {
        const flat = Math.min(1, Math.hypot(x, z) / 85);
        const crags = Math.abs(Math.sin((x + z) * .0085)) * 24 - 10 + Math.sin(x * .014) * 12 + Math.cos(z * .013) * 11;
        const spires = Math.max(0, Math.sin(x * .0024) * Math.cos(z * .0021)) * 54;
        return (crags + spires) * (0.2 + flat * 0.8);
      },
      survival: { o2Drain: 0.34, thermalDrain: 0.36, hazard: "STORM" },
      monsters: [
        { kind: "ground", name: "Obsidian Titan", url: SPACE_BASE + "Enemy_Large-transformed.glb", height: 3.3, yaw: 0, tint: "#3b4661",
          hp: 230, speed: 5.6, damage: 25, mass: 320, radius: 1.55, aggro: 56, leap: false,
          anims: { idle: "Idle", walk: "Walk", run: "Run", attack: "Punch", death: "Death", hit: "HitReact", jump: "Jump" } },
        { kind: "flyer", name: "Storm Wisp", url: SPACE_BASE + "Enemy_Flying-transformed.glb", height: 1.85, yaw: 0, tint: "#6ec6ff",
          hp: 66, speed: 9.2, damage: 12, mass: 38, radius: 1.0, aggro: 54, hover: 5.5,
          anims: { idle: "Flying_Idle", walk: "Flying_Idle", run: "Fast_Flying", attack: "Headbutt", death: "Death", hit: "HitReact" } }
      ]
    }
  ];

  /* ---------- REGION MAP ----------
     Low-frequency noise splits every planet into readable regions layered over its signature
     height function: flat PLAINS, cliff-edged PLATEAUS, ridged MOUNTAIN ranges, winding VALLEYS
     (below the lava/ice line on IGNIS/GLACIES, so they become lava channels and frozen rivers),
     with the old rolling terrain left in between as HILLS. Pure functions of (x,z): the mesh,
     the map, prop placement and the region readout all agree without storing anything. */
  const REGION_KEYS = ["plains", "hills", "plateau", "mountain", "valley"];
  const REGION_PROFILES = {
    lysara: {
      names: { plains: "MOSSFLOW PLAINS", hills: "FUNGAL HIGHLANDS", plateau: "CANOPY TABLELANDS", mountain: "VERDANT SPINE", valley: "MIRE VALLEY" },
      mountainAmp: 118, plateauTop: 30, terrace: 0, plainsLevel: 2, valleyDepth: 15, valleyFloor: null, hillsK: 0.62
    },
    ignis: {
      names: { plains: "ASH FLATS", hills: "CINDER BADLANDS", plateau: "BASALT MESAS", mountain: "CALDERA RIDGE", valley: "MAGMA RIFT" },
      mountainAmp: 120, plateauTop: 27, terrace: 8, plainsLevel: -3, valleyDepth: 0, valleyFloor: -15, hillsK: 0.6
    },
    glacies: {
      names: { plains: "WHITE EXPANSE", hills: "TUNDRA HILLS", plateau: "GLACIER SHELF", mountain: "CRYO PEAKS", valley: "FROZEN RIVER" },
      mountainAmp: 132, plateauTop: 36, terrace: 0, plainsLevel: 1, valleyDepth: 0, valleyFloor: -13.5, hillsK: 0.6, mBias: 0.025
    },
    sahar: {
      names: { plains: "OCHRE FLATS", hills: "RED DUNES", plateau: "SANDSTONE MESAS", mountain: "CANYON WALLS", valley: "DRY ARROYO" },
      mountainAmp: 110, plateauTop: 34, terrace: 10, plainsLevel: 0, valleyDepth: 18, valleyFloor: null, hillsK: 0.56
    },
    kora: {
      names: { plains: "SULFUR FLATS", hills: "CORRODED HILLS", plateau: "VERDIGRIS SHELF", mountain: "ACID RIDGES", valley: "CAUSTIC BASIN" },
      mountainAmp: 98, plateauTop: 24, terrace: 6, plainsLevel: -2, valleyDepth: 0, valleyFloor: -14.5, hillsK: 0.62
    },
    vespa: {
      names: { plains: "GRAY MARE", hills: "CRATER FIELDS", plateau: "EJECTA BENCH", mountain: "RINGWALL PEAKS", valley: "LUNAR RILLE" },
      mountainAmp: 124, plateauTop: 28, terrace: 0, plainsLevel: -1, valleyDepth: 16, valleyFloor: null, hillsK: 0.58
    },
    aether: {
      names: { plains: "LUMEN MEADOWS", hills: "VIOLET UPLANDS", plateau: "SPORE TABLE", mountain: "AMETHYST SPINE", valley: "GLOW HOLLOW" },
      mountainAmp: 128, plateauTop: 32, terrace: 0, plainsLevel: 2, valleyDepth: 14, valleyFloor: null, hillsK: 0.64
    },
    boreas: {
      names: { plains: "COBALT DRIFT", hills: "SQUALL RIDGES", plateau: "ICE SHELF", mountain: "BOREAL PEAKS", valley: "CRYO TRENCH" },
      mountainAmp: 138, plateauTop: 38, terrace: 0, plainsLevel: 1, valleyDepth: 0, valleyFloor: -13.5, hillsK: 0.6, mBias: 0.02
    },
    obsidian: {
      names: { plains: "SLATE FLATS", hills: "GLASS BADLANDS", plateau: "OBSIDIAN MESA", mountain: "THUNDER CRAGS", valley: "PLASMA RIFT" },
      mountainAmp: 136, plateauTop: 30, terrace: 9, plainsLevel: -2, valleyDepth: 0, valleyFloor: -15.5, hillsK: 0.62
    }
  };
  const REGION_SCALE = 1 / 1050; // one region "cell" is roughly a kilometre across
  function hash2(ix, iz, seed) {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 982451653);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, z, seed) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, z, seed, oct = 4) {
    let s = 0, a = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) { s += vnoise(x * f, z * f, seed + i * 31) * a; n += a; a *= 0.5; f *= 2.03; }
    return s / n;
  }
  // Sharp-crested ridges (spines, aretes) rather than round blobs
  function ridged(x, z, seed, oct = 5) {
    let s = 0, a = 0.5, f = 1, n = 0, w = 1;
    for (let i = 0; i < oct; i++) {
      let r = 1 - Math.abs(vnoise(x * f, z * f, seed + i * 57) * 2 - 1);
      r *= r; r *= w; w = Math.min(1, Math.max(0, r * 1.7));
      s += r * a; n += a; a *= 0.5; f *= 2.1;
    }
    return s / n;
  }
  const sstep = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  // Region weights at (x,z); `out` is reused to avoid allocations in hot loops.
  function regionWeights(p, x, z, out = {}) {
    const sd = p.seed, s = REGION_SCALE;
    const M = fbm(x * s, z * s, sd + 101, 4);
    const P = fbm(x * s * 1.7 + 31.7, z * s * 1.7 - 12.3, sd + 202, 4);
    const V = fbm(x * s * 1.25 - 7.1, z * s * 1.25 + 4.4, sd + 303, 4);
    const mb = REGION_PROFILES[p.id].mBias || 0;
    const mountain = sstep(0.55 + mb, 0.66 + mb, M);
    // Plateau rims: mostly sharp cliffs, softened in places into climbable ramps
    const ramp = 0.008 + 0.05 * sstep(0.45, 0.75, fbm(x * s * 5, z * s * 5, sd + 404, 2));
    const plateau = sstep(0.585 - ramp, 0.585 + ramp, P) * (1 - sstep(0.47, 0.56, M));
    const plains = sstep(0.47, 0.39, M) * (1 - plateau);
    const line = 1 - Math.abs(V * 2 - 1);
    const valley = sstep(0.9, 0.975, line) * (1 - mountain * 0.35);
    out.mountain = mountain; out.plateau = plateau; out.plains = plains; out.valley = valley;
    out.hills = Math.max(0, 1 - Math.max(mountain, plateau, plains, valley));
    out.M = M;
    return out;
  }
  const _rw = {};
  const CITY_SITE = { planet: "lysara", x: 260, z: -260, half: 145, blend: 85, y: 2.0 };
  const inCityPad = (p, x, z, pad = 0) => p && p.id === CITY_SITE.planet && Math.max(Math.abs(x - CITY_SITE.x), Math.abs(z - CITY_SITE.z)) < CITY_SITE.half + pad;
  function shapeTerrain(p, x, z) {
    const prof = REGION_PROFILES[p.id], base = p.baseHeightFn(x, z);
    const w = regionWeights(p, x, z, _rw), s = REGION_SCALE;
    let h = base * prof.hillsK;
    // Plains: broad, almost level ground with a faint swell
    h += (prof.plainsLevel + base * 0.1 + (fbm(x * s * 9, z * s * 9, p.seed + 505, 2) - 0.5) * 4 - h) * w.plains;
    // Mountain ranges: ridged spines that rise out of the hills
    if (w.mountain > 0) h += w.mountain * prof.mountainAmp * (0.22 + 0.78 * Math.pow(ridged(x * s * 3.4, z * s * 3.4, p.seed + 606), 1.25));
    // Plateaus: flat-topped tablelands (terraced mesas on IGNIS)
    if (w.plateau > 0) {
      let top = prof.plateauTop + (fbm(x * s * 6, z * s * 6, p.seed + 707, 2) - 0.5) * 5;
      if (prof.terrace) top = Math.round(top / prof.terrace) * prof.terrace + (top % prof.terrace) * 0.12;
      h += (Math.max(h, top) - h) * w.plateau;
    }
    // Valleys: winding channels; on lava/ice worlds they drop below the basin line
    if (w.valley > 0) {
      const floor = prof.valleyFloor != null ? Math.min(h, prof.valleyFloor) : h - prof.valleyDepth;
      h += (floor - h) * w.valley;
    }
    // Landing zone keeps the original, gently flattened terrain
    const d = Math.hypot(x, z);
    if (d < 340) h = base + (h - base) * sstep(110, 340, d);
    // Flatten the abandoned city district on LYSARA-4
    if (p.id === CITY_SITE.planet) {
      const cd = Math.max(Math.abs(x - CITY_SITE.x), Math.abs(z - CITY_SITE.z));
      if (cd < CITY_SITE.half + CITY_SITE.blend) {
        const k = 1 - sstep(CITY_SITE.half - 6, CITY_SITE.half + CITY_SITE.blend, cd);
        h = h + (CITY_SITE.y - h) * k;
      }
    }
    return h;
  }
  function regionAt(p, x, z) {
    const w = regionWeights(p, x, z, {});
    let best = "hills", bw = w.hills;
    for (const k of REGION_KEYS) if (w[k] > bw) { bw = w[k]; best = k; }
    return best;
  }
  function regionName(p, x, z) { return inCityPad(p, x, z) ? "OLD METROPOLIS" : Math.hypot(x, z) < 190 ? "LANDING ZONE" : REGION_PROFILES[p.id].names[regionAt(p, x, z)]; }
  PLANETS.forEach(p => { p.baseHeightFn = p.heightFn; p.heightFn = (x, z) => shapeTerrain(p, x, z); });

  /* ---------- SURFACE PROPS ----------
     Trees grow in forest clusters, rocks gather in boulder fields and scree, minerals run in veins
     and grazers move in herds, all steered by the region map. Every model is drawn as ONE
     thin-instanced mesh per sub-mesh (a handful of draw calls for thousands of props) and only the
     instances within view range are uploaded. Grass, flowers and pebbles are generated per
     12 m cell around the player from a cell hash, so they're stable as you walk and cost nothing
     far away. Trees and big rocks are solid. */
  const PROP_SETS = {
    lysara: {
      trees: [
        { file: "CommonTree_1", h: 9.5, w: 3, name: "Lysaran Canopy" },
        { file: "CommonTree_2", h: 10.5, w: 2, name: "Lysaran Canopy" },
        { file: "CommonTree_4", h: 8.2, w: 2, name: "Lysaran Canopy" },
        { file: "Willow_2", h: 9.5, w: 0.3, wet: 5, name: "Mire Willow" },
        { file: "PineTree_2", h: 12.5, w: 0.2, high: 5, name: "Ridge Pine" }
      ],
      rocks: [{ file: "Rock_Moss_1" }, { file: "Rock_Moss_4" }, { file: "Rock_Moss_6" }, { file: "Rock_2" }, { file: "Rock_6" }], rockH: 3.3,
      decor: [{ file: "Bush_1", h: 1.6, w: 3 }, { file: "BushBerries_1", h: 1.4, w: 2 }, { file: "TreeStump_Moss", h: 1.0, w: 1 }, { file: "WoodLog_Moss", h: 0.9, w: 1 }],
      cover: [{ file: "Grass", h: 0.7, w: 5, meadow: 1, wide: 1.8, tint: "#5b8a43" }, { file: "Grass_Short", h: 0.42, w: 4, wide: 2, tint: "#66924a" },
              { file: "Flowers", h: 0.6, w: 1.5, meadow: 3 }, { file: "Plant_1", h: 0.8, w: 1, tint: "#5f8f4e" }, { file: "Plant_3", h: 1.0, w: 0.8, tint: "#557f45" },
              { file: "Rock_3", h: 0.32, w: 0.8, pebble: 1 }],
      forest: { clusters: 56, lone: 90, w: { plains: 0.3, hills: 1, plateau: 0.75, mountain: 0.4, valley: 1.2 } },
      boulders: { fields: 30, lone: 150, w: { plains: 0.25, hills: 0.6, plateau: 0.9, mountain: 1.2, valley: 0.5 } },
      cover_w: { plains: 1, hills: 0.75, plateau: 0.65, mountain: 0.22, valley: 0.9 },
      herd: { plains: 1, hills: 0.5, valley: 0.6 }
    },
    ignis: {
      trees: [
        { file: "CommonTree_Dead_1", h: 9, w: 3, name: "Ashen Ironwood" },
        { file: "CommonTree_Dead_3", h: 7.5, w: 2, name: "Ashen Ironwood" },
        { file: "BirchTree_Dead_2", h: 8.5, w: 1.5, name: "Charred Spire" },
        { file: "Willow_Dead_3", h: 6.5, w: 0.3, wet: 3, name: "Cinder Willow" }
      ],
      rocks: [{ file: "Rock_1", tint: "#4a3c37" }, { file: "Rock_3", tint: "#3e3431" }, { file: "Rock_4", tint: "#56443b" }, { file: "Rock_7", tint: "#463936" }], rockH: 4.0,
      decor: [{ file: "TreeStump", h: 1.0, w: 2 }, { file: "WoodLog", h: 0.8, w: 2 }, { file: "Bush_2", h: 1.1, w: 1, tint: "#5a4134" }],
      cover: [{ file: "Rock_5", h: 0.3, w: 4, pebble: 1, tint: "#4d3d36" }, { file: "Rock_3", h: 0.45, w: 2, pebble: 1, tint: "#5a463c" },
              { file: "Grass_Short", h: 0.4, w: 2.5, meadow: 2, wide: 2, tint: "#6e5546" }, { file: "Plant_2", h: 0.6, w: 0.8, tint: "#7a4a33" }],
      forest: { clusters: 28, lone: 60, w: { plains: 0.45, hills: 0.8, plateau: 0.55, mountain: 0.15, valley: 0 } },
      boulders: { fields: 46, lone: 220, w: { plains: 0.6, hills: 1, plateau: 0.9, mountain: 1.3, valley: 0.3 } },
      cover_w: { plains: 0.8, hills: 0.7, plateau: 0.55, mountain: 0.35, valley: 0.2 },
      herd: { plains: 1, hills: 0.7 }
    },
    glacies: {
      trees: [
        { file: "PineTree_Snow_1", h: 11.2, w: 3, name: "Frostleaf Pine" },
        { file: "PineTree_Snow_2", h: 12.5, w: 2, name: "Frostleaf Pine" },
        { file: "PineTree_Snow_4", h: 10, w: 2, name: "Frostleaf Pine" },
        { file: "BirchTree_Snow_2", h: 9, w: 0.6, wet: 2, name: "Rime Birch" },
        { file: "CommonTree_Dead_Snow_3", h: 7, w: 0.5, high: 2, name: "Frozen Snag" }
      ],
      rocks: [{ file: "Rock_Snow_1" }, { file: "Rock_Snow_3" }, { file: "Rock_Snow_4" }, { file: "Rock_Snow_6" }], rockH: 3.8,
      decor: [{ file: "Willow_Dead_Snow_3", h: 3.2, w: 3 }, { file: "TreeStump_Snow", h: 1.0, w: 1.5 }, { file: "Rock_Snow_7", h: 0.9, w: 2 }],
      cover: [{ file: "Rock_Snow_2", h: 0.35, w: 2, pebble: 1 },
              { file: "Grass_Short", h: 0.4, w: 3, meadow: 2, wide: 2, tint: "#8a9e8c" }],
      forest: { clusters: 50, lone: 80, w: { plains: 0.35, hills: 1.1, plateau: 0.6, mountain: 0.55, valley: 0 } },
      boulders: { fields: 34, lone: 170, w: { plains: 0.3, hills: 0.7, plateau: 0.8, mountain: 1.3, valley: 0.2 } },
      cover_w: { plains: 0.45, hills: 0.6, plateau: 0.5, mountain: 0.25, valley: 0.15 },
      herd: { plains: 1, hills: 0.6 }
    },
    sahar: {
      trees: [
        { file: "CommonTree_Dead_1", h: 7.2, w: 2.2, tint: "#9c7548", name: "Dry Acacia" },
        { file: "CommonTree_Dead_3", h: 6.2, w: 1.8, tint: "#8c653a", name: "Dune Scrub" },
        { file: "BirchTree_Dead_2", h: 7.0, w: 1.0, tint: "#a87e4d", name: "Sunspire Snag" }
      ],
      rocks: [{ file: "Rock_1", tint: "#9e6b43" }, { file: "Rock_3", tint: "#875634" }, { file: "Rock_4", tint: "#b07c4f" }, { file: "Rock_7", tint: "#7a4d30" }], rockH: 4.2,
      decor: [{ file: "TreeStump", h: 0.9, w: 1.5, tint: "#8c653c" }, { file: "Bush_2", h: 1.2, w: 2.2, tint: "#8e7b44" }],
      cover: [{ file: "Rock_5", h: 0.3, w: 3.5, pebble: 1, tint: "#9a6c44" }, { file: "Grass_Short", h: 0.4, w: 2.2, meadow: 2, wide: 2, tint: "#a89050" }],
      forest: { clusters: 22, lone: 55, w: { plains: 0.4, hills: 0.7, plateau: 0.45, mountain: 0.15, valley: 0.9 } },
      boulders: { fields: 44, lone: 200, w: { plains: 0.5, hills: 0.9, plateau: 1.0, mountain: 1.3, valley: 0.6 } },
      cover_w: { plains: 0.65, hills: 0.6, plateau: 0.45, mountain: 0.25, valley: 0.7 },
      herd: { plains: 1, hills: 0.5, valley: 0.7 }
    },
    kora: {
      trees: [
        { file: "Willow_Dead_3", h: 7.4, w: 2.4, tint: "#7a8535", name: "Acid Reed" },
        { file: "CommonTree_Dead_1", h: 8.2, w: 2.0, tint: "#636b2c", name: "Sulfur Stalk" },
        { file: "BirchTree_Dead_2", h: 8.8, w: 1.3, tint: "#8c963d", name: "Bile Spire" }
      ],
      rocks: [{ file: "Rock_Moss_1", tint: "#636b31" }, { file: "Rock_3", tint: "#4c5228" }, { file: "Rock_6", tint: "#707537" }], rockH: 3.8,
      decor: [{ file: "TreeStump_Moss", h: 1.0, w: 1.8, tint: "#68702e" }, { file: "Bush_1", h: 1.4, w: 2.0, tint: "#7a8a35" }],
      cover: [{ file: "Plant_2", h: 0.65, w: 2.2, tint: "#93a83b" }, { file: "Rock_3", h: 0.36, w: 2.4, pebble: 1, tint: "#5a612d" }],
      forest: { clusters: 34, lone: 70, w: { plains: 0.65, hills: 0.95, plateau: 0.55, mountain: 0.2, valley: 0 } },
      boulders: { fields: 38, lone: 185, w: { plains: 0.5, hills: 0.85, plateau: 0.95, mountain: 1.25, valley: 0.25 } },
      cover_w: { plains: 0.7, hills: 0.65, plateau: 0.45, mountain: 0.2, valley: 0.1 },
      herd: { plains: 1, hills: 0.7 }
    },
    vespa: {
      trees: [
        { file: "CommonTree_Dead_3", h: 5.5, w: 0.8, tint: "#5e626b", name: "Basalt Spire" }
      ],
      rocks: [{ file: "Rock_1", tint: "#696d75" }, { file: "Rock_2", tint: "#52565e" }, { file: "Rock_4", tint: "#7b808a" }, { file: "Rock_6", tint: "#5c6068" }], rockH: 4.1,
      decor: [{ file: "Rock_3", h: 0.9, w: 2.0, tint: "#666a73" }, { file: "Rock_5", h: 0.7, w: 2.0, tint: "#545861" }],
      cover: [{ file: "Rock_5", h: 0.28, w: 3.5, pebble: 1, tint: "#6e727a" }, { file: "Rock_3", h: 0.4, w: 2.0, pebble: 1, tint: "#5b5f66" }],
      forest: { clusters: 6, lone: 14, w: { plains: 0.15, hills: 0.25, plateau: 0.2, mountain: 0.1, valley: 0.1 } },
      boulders: { fields: 54, lone: 260, w: { plains: 0.75, hills: 1.0, plateau: 0.9, mountain: 1.35, valley: 0.8 } },
      cover_w: { plains: 0.45, hills: 0.5, plateau: 0.4, mountain: 0.35, valley: 0.35 },
      herd: { plains: 0.9, hills: 0.6, valley: 0.5 }
    },
    aether: {
      trees: [
        { file: "CommonTree_1", h: 9.8, w: 2.8, tint: "#9066c4", name: "Aether Frond" },
        { file: "CommonTree_2", h: 11.0, w: 2.2, tint: "#a86cd9", name: "Lumen Canopy" },
        { file: "Willow_2", h: 9.6, w: 1.2, wet: 4, tint: "#7759bf", name: "Violet Willow" },
        { file: "PineTree_2", h: 12.2, w: 0.8, high: 4, tint: "#6e55b5", name: "Spore Pine" }
      ],
      rocks: [{ file: "Rock_Moss_1", tint: "#59487a" }, { file: "Rock_2", tint: "#4b3e66" }, { file: "Rock_6", tint: "#6b5591" }], rockH: 3.5,
      decor: [{ file: "Bush_1", h: 1.7, w: 3, tint: "#b06ee6" }, { file: "BushBerries_1", h: 1.4, w: 2.2, tint: "#e382ff" }],
      cover: [{ file: "Grass", h: 0.72, w: 4.5, meadow: 1, wide: 1.8, tint: "#8c61c2" }, { file: "Flowers", h: 0.65, w: 2.2, meadow: 3, tint: "#ff99ea" }, { file: "Plant_1", h: 0.85, w: 1.2, tint: "#a46bdb" }],
      forest: { clusters: 52, lone: 88, w: { plains: 0.4, hills: 1.05, plateau: 0.7, mountain: 0.35, valley: 1.15 } },
      boulders: { fields: 32, lone: 155, w: { plains: 0.3, hills: 0.65, plateau: 0.85, mountain: 1.2, valley: 0.5 } },
      cover_w: { plains: 1.0, hills: 0.8, plateau: 0.6, mountain: 0.25, valley: 0.9 },
      herd: { plains: 1, hills: 0.6, valley: 0.7 }
    },
    boreas: {
      trees: [
        { file: "PineTree_Snow_1", h: 11.4, w: 3, tint: "#84b9e6", name: "Cobalt Pine" },
        { file: "PineTree_Snow_2", h: 12.8, w: 2, tint: "#75acd9", name: "Cobalt Pine" },
        { file: "BirchTree_Snow_2", h: 9.2, w: 0.9, wet: 2, tint: "#a0cef2", name: "Squall Birch" }
      ],
      rocks: [{ file: "Rock_Snow_1", tint: "#6b93b8" }, { file: "Rock_Snow_3", tint: "#5a80a3" }, { file: "Rock_Snow_4", tint: "#7ca5cc" }], rockH: 4.0,
      decor: [{ file: "Willow_Dead_Snow_3", h: 3.4, w: 2.5, tint: "#7ba7cf" }, { file: "Rock_Snow_7", h: 1.0, w: 2, tint: "#6990b5" }],
      cover: [{ file: "Rock_Snow_2", h: 0.35, w: 2.2, pebble: 1, tint: "#7aa2c7" }, { file: "Grass_Short", h: 0.42, w: 2.5, meadow: 2, wide: 2, tint: "#78a7c2" }],
      forest: { clusters: 44, lone: 74, w: { plains: 0.35, hills: 1.05, plateau: 0.55, mountain: 0.5, valley: 0 } },
      boulders: { fields: 36, lone: 180, w: { plains: 0.35, hills: 0.75, plateau: 0.85, mountain: 1.35, valley: 0.2 } },
      cover_w: { plains: 0.45, hills: 0.55, plateau: 0.45, mountain: 0.25, valley: 0.15 },
      herd: { plains: 1, hills: 0.6 }
    },
    obsidian: {
      trees: [
        { file: "CommonTree_Dead_1", h: 9.6, w: 2.5, tint: "#2f3647", name: "Glass Spire" },
        { file: "BirchTree_Dead_2", h: 10.2, w: 2.0, tint: "#3a4661", name: "Arc Snag" },
        { file: "CommonTree_Dead_3", h: 7.4, w: 1.6, tint: "#252b38", name: "Basalt Shard" }
      ],
      rocks: [{ file: "Rock_1", tint: "#222630" }, { file: "Rock_3", tint: "#1c2029" }, { file: "Rock_4", tint: "#2e3547" }, { file: "Rock_7", tint: "#181c24" }], rockH: 4.3,
      decor: [{ file: "Rock_3", h: 1.1, w: 2.0, tint: "#262c3b" }, { file: "TreeStump", h: 0.9, w: 1.5, tint: "#242936" }],
      cover: [{ file: "Rock_5", h: 0.32, w: 4.0, pebble: 1, tint: "#2c3345" }, { file: "Rock_3", h: 0.46, w: 2.2, pebble: 1, tint: "#202533" }],
      forest: { clusters: 24, lone: 52, w: { plains: 0.45, hills: 0.85, plateau: 0.5, mountain: 0.2, valley: 0 } },
      boulders: { fields: 50, lone: 230, w: { plains: 0.65, hills: 1.0, plateau: 0.95, mountain: 1.35, valley: 0.25 } },
      cover_w: { plains: 0.7, hills: 0.65, plateau: 0.55, mountain: 0.35, valley: 0.15 },
      herd: { plains: 0.9, hills: 0.7 }
    }
  };
  const PROP_VIEW = { tree: 1150, rock: 950, decor: 420 };
  const COVER_CELL = 12, COVER_R = 128, COVER_PER_CELL = 7, COVER_CAP = 1800;
  const COL_CELL = 20;
  let propModels = [], coverModels = [], propColliders = new Map(), propRef = { x: 1e9, z: 1e9 }, coverKey = "", coverHidden = false;
  let regionTimer = 0, regionShown = "", regionPending = "", regionPendingN = 0;
  const _pS = new BABYLON.Vector3(), _pP = new BABYLON.Vector3(), _pM = new BABYLON.Matrix(), _pQ = new BABYLON.Quaternion();

  function groundQuat(n, strength, yaw, out) {
    const up = BABYLON.Vector3.Up();
    const nn = BABYLON.Vector3.Lerp(up, n, strength).normalize();
    const yq = BABYLON.Quaternion.RotationAxis(up, yaw);
    const axis = BABYLON.Vector3.Cross(up, nn), len = axis.length();
    if (len < 1e-4) { out.copyFrom(yq); return out; }
    BABYLON.Quaternion.RotationAxis(axis.scale(1 / len), Math.asin(Math.min(1, len))).multiplyToRef(yq, out);
    return out;
  }
  function newPropModel(def, kind) {
    return { def, kind, items: [], mats: null, buf: null, meshes: null, viewR: PROP_VIEW[kind] || 600, dirty: true };
  }
  function addPropItem(md, x, y, z, sx, sy, sz, q) {
    md.items.push({ x, y, z, sx, sy, sz, q: q.clone(), hidden: false });
    return md.items[md.items.length - 1];
  }
  function bakePropMatrices(md) {
    md.mats = new Float32Array(Math.max(1, md.items.length) * 16);
    md.buf = new Float32Array(md.mats.length);
    md.items.forEach((it, i) => {
      _pS.set(it.sx, it.sy, it.sz); _pP.set(it.x, it.y, it.z);
      BABYLON.Matrix.ComposeToRef(_pS, it.q, _pP, _pM);
      _pM.copyToArray(md.mats, i * 16);
    });
  }
  // Turn a GLB into flat, normalised (1 m tall, base at y=0) meshes ready for thin instancing.
  function buildPropMeshes(container, key, tint) {
    const inst = container.instantiateModelsToScene(n => `prop-${key}-${n}`, false, { doNotInstantiate: true });
    const holder = new BABYLON.TransformNode(`prop-holder-${key}`, scene);
    inst.rootNodes.forEach(n => { n.parent = holder; });
    holder.computeWorldMatrix(true);
    const meshes = holder.getChildMeshes(false).filter(m => m.getTotalVertices && m.getTotalVertices() > 0);
    let minY = Infinity, maxY = -Infinity;
    meshes.forEach(m => {
      m.computeWorldMatrix(true);
      const bb = m.getBoundingInfo().boundingBox;
      minY = Math.min(minY, bb.minimumWorld.y); maxY = Math.max(maxY, bb.maximumWorld.y);
    });
    const rawH = maxY - minY;
    if (!(rawH > 1e-4)) { holder.dispose(); return null; }
    const norm = BABYLON.Matrix.Translation(0, -minY, 0).multiply(BABYLON.Matrix.Scaling(1 / rawH, 1 / rawH, 1 / rawH));
    const out = [];
    meshes.forEach(m => {
      const bake = m.getWorldMatrix().multiply(norm);
      m.parent = null;
      m.makeGeometryUnique();
      m.bakeTransformIntoVertices(bake);
      m.position.setAll(0); m.rotationQuaternion = null; m.rotation.setAll(0); m.scaling.setAll(1);
      // Quaternius exports metallic 0.4; with no environment map that renders foliage near-black
      if (m.material && m.material.metallic !== undefined) { m.material.metallic = 0; m.material.roughness = Math.max(m.material.roughness ?? 1, 0.88); }
      if (tint && m.material) {
        const c = BABYLON.Color3.FromHexString(tint), tm = m.material.clone(`${m.material.name}-${key}`);
        if (tm.albedoColor) tm.albedoColor = c.toLinearSpace();
        else if (tm.diffuseColor) tm.diffuseColor = c;
        m.material = tm; planetOwnedMaterials.push(tm);
      }
      out.push(m);
    });
    holder.dispose();
    return out;
  }
  function fallbackPropMeshes(kind, key) {
    if (kind === "tree") {
      const trunk = BABYLON.MeshBuilder.CreateCylinder(`fb-trunk-${key}`, { height: 0.32, diameterTop: 0.04, diameterBottom: 0.07, tessellation: 6 }, scene);
      trunk.position.y = 0.16; trunk.material = materials.bark;
      const crown = BABYLON.MeshBuilder.CreateCylinder(`fb-crown-${key}`, { height: 0.74, diameterTop: 0, diameterBottom: 0.42, tessellation: 7 }, scene);
      crown.position.y = 0.63; crown.material = materials.plant;
      trunk.bakeCurrentTransformIntoVertices(); crown.bakeCurrentTransformIntoVertices();
      return [trunk, crown];
    }
    if (kind === "rock") {
      const r = BABYLON.MeshBuilder.CreateIcoSphere(`fb-rock-${key}`, { radius: 0.62, subdivisions: 1 }, scene);
      r.scaling.y = 0.8; r.position.y = 0.48; r.material = materials.ground2;
      r.bakeCurrentTransformIntoVertices();
      return [r];
    }
    return null; // decor / cover simply don't appear if their model can't load
  }
  function attachPropMeshes(md, meshes, cap) {
    if (!meshes || !meshes.length) return;
    if (!md.buf) md.buf = new Float32Array(cap * 16);
    meshes.forEach(m => {
      m.parent = worldRoot;
      m.isPickable = false;
      m.alwaysSelectAsActiveMesh = true; // culled by range on the CPU instead
      m.doNotSyncBoundingInfo = true;
      m.thinInstanceSetBuffer("matrix", md.buf, 16, false);
      m.thinInstanceCount = 0;
      m.setEnabled(false);
      m.freezeWorldMatrix();
    });
    md.meshes = meshes; md.dirty = true;
  }
  function loadPropModel(md, token) {
    const key = `${currentPlanet.id}-${md.kind}-${md.def.file}`;
    const cap = md.kind === "cover" ? COVER_CAP : Math.max(1, md.items.length);
    getContainer(NATURE_BASE + md.def.file + ".glb").then(c => {
      if (token !== planetLoadToken) return;
      attachPropMeshes(md, buildPropMeshes(c, key, md.def.tint), cap);
    }).catch(err => {
      if (token !== planetLoadToken) return;
      console.warn(`Prop GLB unavailable: ${md.def.file}`, err);
      attachPropMeshes(md, fallbackPropMeshes(md.kind, key), cap);
    });
  }
  function refreshPropModel(md, rx, rz) {
    md.dirty = false;
    if (!md.meshes) return;
    const R2 = md.viewR * md.viewR, src = md.mats, dst = md.buf;
    let c = 0;
    for (let i = 0; i < md.items.length; i++) {
      const it = md.items[i];
      if (it.hidden) continue;
      const dx = it.x - rx, dz = it.z - rz;
      if (dx * dx + dz * dz > R2) continue;
      dst.set(src.subarray(i * 16, i * 16 + 16), c * 16); c++;
    }
    setPropCount(md, c);
  }
  function setPropCount(md, c) {
    const off = c === 0 || surfacePropsHidden;
    md.meshes.forEach(m => {
      if (off) { m.setEnabled(false); return; } // 0 thin instances would draw the bare mesh once
      m.thinInstanceCount = c; m.thinInstanceBufferUpdated("matrix"); m.setEnabled(true);
    });
  }
  function insertCol(c, minX, maxX, minZ, maxZ) {
    const x0 = Math.floor(minX / COL_CELL), x1 = Math.floor(maxX / COL_CELL);
    const z0 = Math.floor(minZ / COL_CELL), z1 = Math.floor(maxZ / COL_CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const key = cx * 4096 + cz;
      let list = propColliders.get(key);
      if (!list) { list = []; propColliders.set(key, list); }
      list.push(c);
    }
    return c;
  }
  function addCollider(x, z, r, top, bot = -1e9) {
    const c = { kind: "circle", x, z, r, top, bot, dead: false };
    return insertCol(c, x - r, x + r, z - r, z + r);
  }
  // Oriented box collider in XZ (Babylon left-handed Y rotation: local (lx,lz) -> (lx*c+lz*s, -lx*s+lz*c)).
  function addBoxCollider(x, z, w, d, yaw, top, bot = -1e9) {
    const hx = w * 0.5, hz = d * 0.5, co = Math.cos(yaw), si = Math.sin(yaw);
    const ex = Math.abs(hx * co) + Math.abs(hz * si);
    const ez = Math.abs(hx * si) + Math.abs(hz * co);
    const c = { kind: "box", x, z, hx, hz, co, si, top, bot, dead: false };
    return insertCol(c, x - ex, x + ex, z - ez, z + ez);
  }
  function resolveCircleXZ(pos, cx, cz, rr) {
    const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= rr * rr) return;
    const d = Math.sqrt(d2) || 1e-4;
    pos.x = cx + dx / d * rr; pos.z = cz + dz / d * rr;
  }
  function resolveBoxXZ(pos, bx, bz, hx, hz, co, si, r) {
    const dx = pos.x - bx, dz = pos.z - bz;
    let lx = dx * co - dz * si, lz = dx * si + dz * co;
    const cx = clamp(lx, -hx, hx), cz = clamp(lz, -hz, hz);
    const ex = lx - cx, ez = lz - cz, d2 = ex * ex + ez * ez;
    if (d2 >= r * r) return;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      lx = cx + ex / d * r; lz = cz + ez / d * r;
    } else {
      const dl = lx + hx, dr = hx - lx, db = lz + hz, df = hz - lz, mn = Math.min(dl, dr, db, df);
      if (mn === dl) lx = -hx - r;
      else if (mn === dr) lx = hx + r;
      else if (mn === db) lz = -hz - r;
      else lz = hz + r;
    }
    pos.x = bx + lx * co + lz * si;
    pos.z = bz - lx * si + lz * co;
  }
  function resolveShipHull(pos, r, h, allowRamp = true) {
    if (state.flying || !shipRoot || shipSys.crashed) return;
    const sc = currentShip(), sz = sc?.size || 10.5;
    const hx = sz * 0.34, hz = sz * 0.46;
    const sy = shipRoot.position.y;
    if (pos.y + h < sy - 2.5 || pos.y > sy + 3.4) return;
    const co = Math.cos(shipRoot.rotation.y), si = Math.sin(shipRoot.rotation.y);
    const dx = pos.x - shipRoot.position.x, dz = pos.z - shipRoot.position.z;
    const lx = dx * co - dz * si, lz = dx * si + dz * co;
    // Allow the player to walk onto the boarding ramp corridor when the hatch is open
    if (allowRamp && !shipOps.unmanned && shipOps.hatch === "OPEN" && lx > 1.0 && lx < hx + 1.2 && Math.abs(lz - CABIN.hz) < 1.1) return;
    resolveBoxXZ(pos, shipRoot.position.x, shipRoot.position.z, hx, hz, co, si, r);
  }
  function resolveWorldStep(pos, r, h, self = null) {
    const cx = Math.floor(pos.x / COL_CELL), cz = Math.floor(pos.z / COL_CELL);
    const seen = new Set();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const list = propColliders.get((cx + i) * 4096 + cz + j);
      if (!list) continue;
      for (const c of list) {
        if (c.dead || seen.has(c)) continue;
        seen.add(c);
        if (c.top <= pos.y + 0.35 || (c.bot !== undefined && c.bot >= pos.y + h)) continue;
        if (c.kind === "box") resolveBoxXZ(pos, c.x, c.z, c.hx, c.hz, c.co, c.si, r);
        else resolveCircleXZ(pos, c.x, c.z, r + c.r);
      }
    }
    // Dynamic entities: parked/hovering ship, grazers, hostile creatures
    resolveShipHull(pos, r, h, !self);
    for (const f of fauna) {
      if (!f || f === self || f.isDisposed?.()) continue;
      if (pos.y > f.position.y + 1.5 || pos.y + h < f.position.y - 0.5) continue;
      resolveCircleXZ(pos, f.position.x, f.position.z, r + 0.85);
    }
    for (const m of monsters) {
      if (!m || m === self || m.dead || !m.root || m.root.isDisposed?.()) continue;
      if (pos.y > m.root.position.y + m.height || pos.y + h < m.root.position.y - 0.3) continue;
      resolveCircleXZ(pos, m.root.position.x, m.root.position.z, r + Math.max(m.radius * 0.72, 0.55));
    }
  }
  // Swept collision pass: sub-steps fast movement/knockback so nothing can be tunneled through.
  function sweepWorldProps(pos, fromX, fromZ, r, h = 1.8, self = null) {
    const dx = pos.x - fromX, dz = pos.z - fromZ;
    const dist = Math.hypot(dx, dz), n = Math.min(32, Math.max(1, Math.ceil(dist / 0.25)));
    let x = fromX, z = fromZ;
    for (let i = 0; i < n; i++) {
      x += dx / n; z += dz / n;
      pos.x = x; pos.z = z;
      resolveWorldStep(pos, r, h, self);
      resolveWorldStep(pos, r, h, self);
      x = pos.x; z = pos.z;
    }
  }
  // Flying ship collision against world props, buildings, towers, crystals, and living monsters.
  function resolveFlyingShipCollisions(dt) {
    if (!shipRoot || shipOps.parked || cruise.active || jump.phase === "tunnel" || shipPhys.pulseTarget) return;
    const sc = currentShip(), r = (sc?.size || 10.5) * 0.38;
    const pos = shipRoot.position, sy = pos.y, sh = 3.0;
    const ox = pos.x, oz = pos.z;
    const cx = Math.floor(pos.x / COL_CELL), cz = Math.floor(pos.z / COL_CELL);
    const seen = new Set();
    let hit = false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const list = propColliders.get((cx + i) * 4096 + cz + j);
      if (!list) continue;
      for (const c of list) {
        if (c.dead || seen.has(c)) continue;
        seen.add(c);
        if (c.top <= sy - 1.4 || (c.bot !== undefined && c.bot >= sy + sh)) continue;
        const bx = pos.x, bz = pos.z;
        if (c.kind === "box") resolveBoxXZ(pos, c.x, c.z, c.hx, c.hz, c.co, c.si, r);
        else resolveCircleXZ(pos, c.x, c.z, r + c.r);
        if (pos.x !== bx || pos.z !== bz) hit = true;
      }
    }
    if (hit) {
      const nx = pos.x - ox, nz = pos.z - oz, nl = Math.hypot(nx, nz);
      if (nl > 1e-4) {
        const ux = nx / nl, uz = nz / nl;
        const vn = shipPhys.vel.x * ux + shipPhys.vel.z * uz;
        if (vn < 0) {
          shipPhys.vel.x -= 1.35 * vn * ux;
          shipPhys.vel.z -= 1.35 * vn * uz;
          const impact = -vn;
          if (impact > 12 && time - shipSys.lastImpact > 0.35) {
            shipSys.lastImpact = time;
            camShake = Math.max(camShake, clamp(impact / 35, 0.15, 0.7));
            shipTakeDamage(Math.min(18, (impact - 12) * 0.45), "COLLISION");
            spawnSpark(pos, "#ffd39b", 1.1);
          }
        }
      }
    }
    // Ship-to-monster ramming / bounce collision
    for (const m of monsters) {
      if (!m || m.dead || !m.root || m.root.isDisposed?.()) continue;
      const mc = monsterCenter(m), mr = Math.max(m.radius * 0.85, 0.75);
      if (sy > mc.y + m.height * 0.65 || sy + sh < mc.y - m.height * 0.65) continue;
      const dx = mc.x - pos.x, dz = mc.z - pos.z, d = Math.hypot(dx, dz), rr = r + mr;
      if (d < rr) {
        const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0;
        const push = rr - d;
        m.root.position.x += ux * push;
        m.root.position.z += uz * push;
        const spd = shipPhys.vel.length();
        if (spd > 6) {
          const imp = new V3(ux, 0.35, uz).scale(Math.min(28, spd * 0.9));
          damageMonster(m, Math.min(45, spd * 0.8), imp);
          spawnSpark(mc, "#ffe2b0", 0.9);
          camShake = Math.max(camShake, 0.18);
          shipPhys.vel.x *= 0.82; shipPhys.vel.z *= 0.82;
        }
      }
    }
  }
  // Keeps a body of radius r out of solid props (single-point helper kept for callers).
  function pushOutOfProps(pos, r) {
    sweepWorldProps(pos, pos.x, pos.z, r, 1.8);
  }
  function pickWeighted(list, wf) {
    let tot = 0;
    for (const e of list) tot += Math.max(0, wf(e));
    let r = rand() * tot;
    for (const e of list) { r -= Math.max(0, wf(e)); if (r <= 0) return e; }
    return list[0];
  }
  function regionScore(table, w) {
    let s = 0;
    for (const k of REGION_KEYS) s += (table[k] || 0) * w[k];
    return s;
  }

  function buildSurfaceProps(token) {
    const p = currentPlanet, set = PROP_SETS[p.id], basin = p.basin ? (p.basinLevel ?? -10) : -1e9;
    propModels = []; coverModels = []; propColliders = new Map(); propRef = { x: 1e9, z: 1e9 }; coverKey = ""; coverHidden = false;
    regionShown = ""; regionPending = ""; regionPendingN = 0; regionTimer = 0;
    const occ = new Map(), OCC = 6;
    const free = (x, z, r) => {
      const cx = Math.floor(x / OCC), cz = Math.floor(z / OCC), span = Math.ceil((r + 6) / OCC);
      for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) {
        const l = occ.get((cx + i) * 4096 + cz + j); if (!l) continue;
        for (const o of l) { const dx = o.x - x, dz = o.z - z, rr = o.r + r; if (dx * dx + dz * dz < rr * rr) return false; }
      }
      return true;
    };
    const claim = (x, z, r) => { const k = Math.floor(x / OCC) * 4096 + Math.floor(z / OCC); if (!occ.has(k)) occ.set(k, []); occ.get(k).push({ x, z, r }); };
    const site = (x, z, maxSlope) => {
      if (Math.abs(x) > MAP_HALF - 130 || Math.abs(z) > MAP_HALF - 130) return null;
      if (Math.hypot(x, z) < 9 || Math.hypot(x - 13, z + 12) < 12) return null; // spawn + parked ship
      if (inCityPad(p, x, z, 6)) return null; // keep trees/boulders out of the city streets
      const h = heightAt(x, z);
      if (h < basin + 0.8) return null;
      const n = terrainNormalAt(x, z);
      if (1 - n.y > maxSlope) return null;
      return { h, n, w: regionWeights(p, x, z, {}) };
    };
    const treeMd = set.trees.map(d => newPropModel(d, "tree"));
    const rockMd = set.rocks.map(d => newPropModel(d, "rock"));
    const decorMd = set.decor.map(d => newPropModel(d, "decor"));
    coverModels = set.cover.map(d => newPropModel(d, "cover"));
    const speciesW = (d, w, h) => d.w + (d.wet || 0) * w.valley + (d.high || 0) * (w.mountain + Math.max(0, h - 35) / 40);

    const plantTree = (x, z, sizeMul, forceIdx) => {
      const s = site(x, z, 0.2); if (!s) return false;
      const i = forceIdx ?? set.trees.indexOf(pickWeighted(set.trees, d => speciesW(d, s.w, s.h)));
      const d = set.trees[i], H = d.h * sizeMul;
      if (!free(x, z, 1.6 + H * 0.12)) return false;
      claim(x, z, 1.6 + H * 0.12);
      groundQuat(s.n, 0.1, rand() * Math.PI * 2, _pQ);
      const it = addPropItem(treeMd[i], x, footprintMin(x, z, 0.9) - 0.35, z, H, H, H, _pQ);
      it.col = addCollider(x, z, 0.28 + H * 0.025, footprintMin(x, z, 0.9) + H * 0.6);
      const node = new BABYLON.TransformNode("biome-flora", scene);
      node.parent = worldRoot; node.position.set(x, s.h, z); node.freezeWorldMatrix();
      node.metadata = { kind: "flora", name: d.name, scanned: false, harvestable: true };
      const md = treeMd[i];
      node.onDisposeObservable.add(() => { it.hidden = true; it.col.dead = true; md.dirty = true; });
      flora.push(node);
      return true;
    };
    const placeRock = (x, z, sizeMul) => {
      const s = site(x, z, 0.6); if (!s) return false;
      const H = set.rockH * sizeMul, r = H * 0.55;
      if (!free(x, z, r * 0.8)) return false;
      claim(x, z, r * 0.8);
      const i = Math.floor(rand() * rockMd.length);
      groundQuat(s.n, 0.85, rand() * Math.PI * 2, _pQ);
      const sx = H * (0.85 + rand() * 0.45), sz = H * (0.85 + rand() * 0.45);
      const y = footprintMin(x, z, r * 0.8) - 0.15 * H;
      addPropItem(rockMd[i], x, y, z, sx, H, sz, _pQ);
      if (H > 1.1) addCollider(x, z, Math.max(sx, sz) * 0.42, y + H * 0.92);
      return true;
    };
    const placeDecor = (x, z) => {
      const s = site(x, z, 0.3); if (!s) return false;
      const d = pickWeighted(set.decor, e => e.w), md = decorMd[set.decor.indexOf(d)];
      const H = d.h * (0.75 + rand() * 0.6);
      if (!free(x, z, 0.6)) return false;
      claim(x, z, 0.6);
      groundQuat(s.n, 0.7, rand() * Math.PI * 2, _pQ);
      addPropItem(md, x, heightAt(x, z) - 0.06, z, H, H, H, _pQ);
      return true;
    };
    // Rejection-sample a cluster centre whose region suits the cluster type
    const pickCentre = (table, maxSlope, minD = 60) => {
      for (let t = 0; t < 80; t++) {
        const x = (rand() - 0.5) * (WORLD_SIZE - 300), z = (rand() - 0.5) * (WORLD_SIZE - 300);
        if (Math.hypot(x, z) < minD) continue;
        const s = site(x, z, maxSlope); if (!s) continue;
        if (rand() < regionScore(table, s.w) / 1.3) return { x, z, s };
      }
      return null;
    };

    // Landing-zone grove (keeps the early "harvest flora" objective close by)
    for (let k = 0, placed = 0; k < 40 && placed < 7; k++) {
      const a = 2.2 + (rand() - 0.5) * 1.1, r = 22 + rand() * 26;
      if (plantTree(Math.cos(a) * r, Math.sin(a) * r, 0.75 + rand() * 0.4, 0)) placed++;
    }
    for (let k = 0; k < 6; k++) { const a = 2.2 + (rand() - 0.5) * 1.4, r = 18 + rand() * 34; placeDecor(Math.cos(a) * r, Math.sin(a) * r); }
    for (let k = 0; k < 3; k++) { const a = -0.6 + (rand() - 0.5) * 1.2, r = 30 + rand() * 20; placeRock(Math.cos(a) * r, Math.sin(a) * r, 0.5 + rand() * 0.5); }

    // Forests: dense cores, ragged edges, one dominant species, undergrowth and deadfall
    const forests = [];
    for (let f = 0; f < set.forest.clusters; f++) {
      const c = pickCentre(set.forest.w, 0.2); if (!c) continue;
      const R = 35 + rand() * 95, n = Math.round(R * (0.22 + rand() * 0.16));
      const dom = set.trees.indexOf(pickWeighted(set.trees, d => speciesW(d, c.s.w, c.s.h)));
      forests.push({ x: c.x, z: c.z, R });
      for (let k = 0, tries = 0; k < n && tries < n * 4; tries++) {
        const a = rand() * Math.PI * 2, r = R * Math.pow(rand(), 0.75);
        const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
        const core = 1 - r / R;
        if (plantTree(x, z, 0.75 + rand() * 0.35 + core * 0.3, rand() < 0.78 ? dom : undefined)) k++;
      }
      for (let k = 0, m = Math.round(n * 0.4); k < m; k++) {
        const a = rand() * Math.PI * 2, r = R * (0.3 + rand() * 0.85);
        placeDecor(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r);
      }
    }
    for (let k = 0; k < set.forest.lone; k++) {
      const c = pickCentre(set.forest.w, 0.2, 40);
      if (c) plantTree(c.x, c.z, 0.8 + rand() * 0.5);
    }

    // Boulder fields: a few giants among many smaller stones; extra scree under cliffs
    const fields = [];
    for (let f = 0; f < set.boulders.fields; f++) {
      const c = pickCentre(set.boulders.w, 0.6); if (!c) continue;
      const R = 18 + rand() * 46, n = 8 + Math.floor(rand() * 16);
      fields.push({ x: c.x, z: c.z, R });
      for (let k = 0, tries = 0; k < n && tries < n * 4; tries++) {
        const a = rand() * Math.PI * 2, r = R * Math.sqrt(rand());
        if (placeRock(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, 0.3 + Math.pow(rand(), 3) * 2.6)) k++;
      }
    }
    for (let k = 0; k < set.boulders.lone; k++) {
      const c = pickCentre(set.boulders.w, 0.6, 30);
      if (c) placeRock(c.x, c.z, 0.45 + rand() * 1.3);
    }

    // Minerals: veins next to boulder fields and on mountain flanks, the rest scattered
    let crystals = 0;
    const tryCrystal = (x, z) => {
      if (Math.abs(x) > MAP_HALF - 140 || Math.abs(z) > MAP_HALF - 140) return false;
      if (Math.hypot(x, z) < 9 || Math.hypot(x - 13, z + 12) < 14) return false; // keep spawn & parked ship pad clear
      if (inCityPad(p, x, z, 6)) return false;
      if (heightAt(x, z) < basin + 0.6 || !free(x, z, 0.9)) return false;
      claim(x, z, 0.9); createCrystal(x, z); crystals++; return true;
    };
    for (let i = 0; i < 4; i++) { const a = rand() * Math.PI * 2, r = 12 + rand() * 26; tryCrystal(Math.cos(a) * r, Math.sin(a) * r); }
    fields.slice(0, 26).forEach(fd => {
      const a0 = rand() * Math.PI * 2, n = 2 + Math.floor(rand() * 3);
      for (let k = 0; k < n; k++) {
        const a = a0 + (rand() - 0.5) * 0.6, r = fd.R * (0.5 + rand() * 0.7);
        tryCrystal(fd.x + Math.cos(a) * r, fd.z + Math.sin(a) * r);
      }
    });
    for (let t = 0; crystals < 120 && t < 600; t++) {
      const a = rand() * Math.PI * 2, r = 12 + Math.sqrt(rand()) * (MAP_HALF - 160);
      tryCrystal(Math.cos(a) * r, Math.sin(a) * r);
    }

    // Grazers move in small herds on open ground
    for (let t = 0, herds = 0, made = 0; t < 60 && herds < 9 && made < 36; t++) {
      const c = pickCentre(set.herd, 0.3, 60); if (!c || Math.hypot(c.x, c.z) > 1700) continue;
      herds++;
      const n = 3 + Math.floor(rand() * 4);
      for (let k = 0; k < n && made < 36; k++) {
        const a = rand() * Math.PI * 2, r = 4 + rand() * 18;
        const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
        if (heightAt(x, z) < basin + 0.6) continue;
        createCreature(x, z); made++;
      }
    }

    propModels = [...treeMd, ...rockMd, ...decorMd].filter(md => md.items.length);
    propModels.forEach(md => { bakePropMatrices(md); loadPropModel(md, token); });
    coverModels.forEach(md => loadPropModel(md, token));
  }

  // Grass, flowers and pebbles: deterministic per 12 m cell, only around the viewer.
  function rebuildCover(rx, rz) {
    const p = currentPlanet, set = PROP_SETS[p.id], basin = p.basin ? (p.basinLevel ?? -10) : -1e9;
    const counts = coverModels.map(() => 0), w = {};
    const c0x = Math.floor(rx / COVER_CELL), c0z = Math.floor(rz / COVER_CELL), span = Math.ceil(COVER_R / COVER_CELL);
    for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) {
      const cx = c0x + i, cz = c0z + j, wx = cx * COVER_CELL, wz = cz * COVER_CELL;
      const ddx = wx + COVER_CELL / 2 - rx, ddz = wz + COVER_CELL / 2 - rz;
      if (ddx * ddx + ddz * ddz > COVER_R * COVER_R) continue;
      const rng = seeded((hash2(cx, cz, p.seed + 909) * 4294967296) >>> 0);
      regionWeights(p, wx, wz, w);
      const patch = sstep(0.32, 0.68, fbm(wx / 70, wz / 70, p.seed + 808, 2));
      const dens = regionScore(set.cover_w, w) * (0.3 + 0.7 * patch);
      const n = Math.floor(dens * COVER_PER_CELL + rng());
      for (let k = 0; k < n; k++) {
        const x = wx + rng() * COVER_CELL, z = wz + rng() * COVER_CELL;
        const r1 = rng(), r2 = rng(), r3 = rng(), r4 = rng();
        if (Math.hypot(x - 13, z + 12) < 7) continue; // keep the ship pad clear
        const h = heightAt(x, z);
        if (h < basin + 0.3) continue;
        const nrm = terrainNormalAt(x, z), steep = 1 - nrm.y;
        let tot = 0;
        const wts = set.cover.map(d => {
          let v = d.w * (1 + (d.meadow || 0) * (w.plains + patch) * 0.5);
          if (steep > 0.3 && !d.pebble) v = 0;
          tot += v; return v;
        });
        if (tot <= 0) continue;
        let pick = r1 * tot, mi = 0;
        for (; mi < wts.length - 1; mi++) { pick -= wts[mi]; if (pick <= 0) break; }
        const md = coverModels[mi];
        if (!md.buf || counts[mi] >= COVER_CAP) continue;
        const H = set.cover[mi].h * (0.65 + r2 * 0.7);
        groundQuat(nrm, 0.6, r3 * Math.PI * 2, _pQ);
        const wd = H * (set.cover[mi].wide || 1) * (0.85 + r4 * 0.3);
        _pS.set(wd, H, wd); _pP.set(x, h - 0.04, z);
        BABYLON.Matrix.ComposeToRef(_pS, _pQ, _pP, _pM);
        _pM.copyToArray(md.buf, counts[mi] * 16);
        counts[mi]++;
      }
    }
    coverModels.forEach((md, i) => { if (md.meshes) setPropCount(md, counts[i]); });
  }
  function hideCover() { coverModels.forEach(md => { if (md.meshes) setPropCount(md, 0); }); }

  function updateSurfaceProps(dt) {
    if (fac.inside || surfacePropsHidden || (!propModels.length && !coverModels.length)) return;
    const ref = state.flying && shipRoot ? shipRoot.position : playerRoot.position;
    const moved = Math.hypot(ref.x - propRef.x, ref.z - propRef.z) > 45;
    if (moved) { propRef.x = ref.x; propRef.z = ref.z; }
    for (const md of propModels) if (md.meshes && (moved || md.dirty)) refreshPropModel(md, propRef.x, propRef.z);
    // Ground cover only matters near the ground
    const alt = ref.y - heightAt(ref.x, ref.z);
    if (state.flying && alt > 70) { if (!coverHidden) { hideCover(); coverHidden = true; coverKey = ""; } }
    else {
      const loaded = coverModels.filter(md => md.meshes).length;
      const key = `${Math.floor(ref.x / COVER_CELL)},${Math.floor(ref.z / COVER_CELL)},${loaded}`;
      if (key !== coverKey) { coverKey = key; coverHidden = false; rebuildCover(ref.x, ref.z); }
    }
    // Region readout (+ a quiet toast when you walk into a new one)
    regionTimer -= dt;
    if (regionTimer <= 0) {
      regionTimer = 0.5;
      const name = regionName(currentPlanet, ref.x, ref.z);
      if (name === regionPending) regionPendingN++; else { regionPending = name; regionPendingN = 1; }
      if (regionPendingN >= 2 && name !== regionShown) {
        const first = !regionShown;
        regionShown = name;
        if ($("regionName")) $("regionName").textContent = name;
        if (!first && !state.dead && !state.flying) toast(`ENTERING — ${name}`);
      }
    }
  }

  const PLAYABLE_SHIPS = [
    {
      id: "ranger", name: "RANGER SURVEYOR", role: "BALANCED EXPLORER",
      desc: "All-around planetary survey craft with steady armor, cargo, and efficiency.",
      hold: 40, speedMul: 1.0, boostRegenMul: 1.0, attMul: 1.0, heatMul: 1.0,
      dmgTakenMul: 1.0, shieldRegenMul: 1.0, fuelMul: 1.0, fuelLabel: "MID",
      bars: { cap: 50, spd: 62, atk: 58, def: 58, fuel: 55 },
      url: SHIPS_BASE + "Challenger.glb", size: 10.6, tint: "#8CCFC0", tintK: 0.12, yaw: 0, yLift: 0.35,
      nozzles: [[-1.05, 0.25, -3.15, 0.72], [1.05, 0.25, -3.15, 0.72]],
      gear: { bayY: 0.38, pivotY: -0.25, bayW: 0.86, bayD: 0.94, cavH: 0.22, neckH: 0.72, scale: 1.0, positions: [[-0.65, 1.45], [0.65, 1.45], [-1.65, -1.65], [1.65, -1.65]] }
    },
    {
      id: "cargo", name: "ATLAS HAULER", role: "CARGO FREIGHTER",
      desc: "Maximum cargo hold (80 slots), respectable armor and turrets, heavy energy burn.",
      hold: 80, speedMul: 0.82, boostRegenMul: 0.8, attMul: 1.15, heatMul: 1.05,
      dmgTakenMul: 0.78, shieldRegenMul: 1.15, fuelMul: 1.65, fuelLabel: "HIGH",
      bars: { cap: 100, spd: 42, atk: 65, def: 74, fuel: 92 },
      url: SHIPS_BASE + "Dispatcher.glb", size: 12.6, tint: "#c99846", tintK: 0.15, yaw: 0, yLift: -0.55,
      nozzles: [[0, 0.45, -3.7, 1.2], [-1.35, -0.35, -3.2, 0.65], [1.35, -0.35, -3.2, 0.65]],
      gear: { bayY: -0.10, pivotY: -0.60, bayW: 0.92, bayD: 1.02, cavH: 0.14, neckH: 0.68, scale: 1.08, positions: [[-1.30, 0.85], [1.30, 0.85], [-1.65, -2.25], [1.65, -2.25]] }
    },
    {
      id: "fighter", name: "VANGUARD VIPER", role: "STRIKE FIGHTER",
      desc: "Small hold, heavy shields and hard-hitting cannons with balanced fuel burn.",
      hold: 20, speedMul: 1.16, boostRegenMul: 1.15, attMul: 1.55, heatMul: 0.84,
      dmgTakenMul: 0.68, shieldRegenMul: 1.35, fuelMul: 1.12, fuelLabel: "MID",
      bars: { cap: 25, spd: 76, atk: 94, def: 86, fuel: 62 },
      url: SHIPS_BASE + "Executioner.glb", size: 9.8, tint: "#b84c42", tintK: 0.15, yaw: 0, yLift: 0.35,
      nozzles: [[-0.86, 0.25, -2.55, 0.92], [0.86, 0.25, -2.55, 0.92], [-4.22, 0.62, -1.92, 0.98], [4.22, 0.62, -1.92, 0.98]],
      gear: { bayY: 0.58, pivotY: -0.05, bayW: 0.84, bayD: 0.92, cavH: 0.20, neckH: 0.76, scale: 0.92, positions: [[-0.95, 1.20], [0.95, 1.20], [-1.55, -1.60], [1.55, -1.60]] }
    },
    {
      id: "speeder", name: "KESTREL INTERCEPTOR", role: "SPEED INTERCEPTOR",
      desc: "Blistering speed, rapid boost recovery, ultra-lean burn, light hull and hold.",
      hold: 12, speedMul: 1.48, boostRegenMul: 1.65, attMul: 0.85, heatMul: 0.92,
      dmgTakenMul: 1.28, shieldRegenMul: 0.9, fuelMul: 0.78, fuelLabel: "LOW",
      bars: { cap: 15, spd: 100, atk: 46, def: 40, fuel: 32 },
      url: SHIPS_BASE + "Spitfire.glb", size: 9.0, tint: "#65c2d9", tintK: 0.15, yaw: 0, yLift: -0.58,
      nozzles: [[-3.38, 0.42, -1.95, 0.76], [-3.38, -0.45, -1.95, 0.76], [3.38, 0.42, -1.95, 0.76], [3.38, -0.45, -1.95, 0.76]],
      gear: { bayY: 0.60, pivotY: -0.08, bayW: 0.78, bayD: 0.86, cavH: 0.20, neckH: 0.78, scale: 0.88, positions: [[-0.58, 1.15], [0.58, 1.15], [-2.05, -1.35], [2.05, -1.35]] }
    },
    {
      id: "striker", name: "TALON STRIKER", role: "ASSAULT FIGHTER",
      desc: "Agile combat interceptor balancing rapid firepower, strong boost, and solid armor.",
      hold: 24, speedMul: 1.22, boostRegenMul: 1.25, attMul: 1.42, heatMul: 0.86,
      dmgTakenMul: 0.82, shieldRegenMul: 1.2, fuelMul: 1.18, fuelLabel: "MID",
      bars: { cap: 30, spd: 82, atk: 88, def: 72, fuel: 66 },
      url: SHIPS_BASE + "Striker.glb", size: 9.6, tint: "#d96a4a", tintK: 0.14, yaw: 0, yLift: -0.25,
      nozzles: [[-0.9, 0.1, -2.9, 0.7], [0.9, 0.1, -2.9, 0.7]],
      gear: { bayY: 0.65, pivotY: 0.00, bayW: 0.84, bayD: 0.92, cavH: 0.22, neckH: 0.76, scale: 0.94, positions: [[-1.25, 1.25], [1.25, 1.25], [-1.58, -1.70], [1.58, -1.70]] }
    },
    {
      id: "omen", name: "OMEN DREADNOUGHT", role: "HEAVY CRUISER",
      desc: "Massive armored warship with devastating cannons and huge cargo hold; drinks fuel.",
      hold: 60, speedMul: 0.78, boostRegenMul: 0.72, attMul: 1.68, heatMul: 0.8,
      dmgTakenMul: 0.62, shieldRegenMul: 1.5, fuelMul: 1.78, fuelLabel: "MAX",
      bars: { cap: 75, spd: 34, atk: 100, def: 96, fuel: 100 },
      url: SHIPS_BASE + "Omen.glb", size: 13.6, tint: "#7a8599", tintK: 0.12, yaw: 0, yLift: -0.25,
      nozzles: [[0, 0.25, -4.35, 1.18], [-1.85, 0.05, -3.55, 0.62], [1.85, 0.05, -3.55, 0.62]],
      gear: { bayY: 0.30, pivotY: -0.35, bayW: 1.06, bayD: 1.14, cavH: 0.26, neckH: 0.78, scale: 1.12, positions: [[-1.30, 2.50], [1.30, 2.50], [-2.35, -2.35], [2.35, -2.35]] }
    },
    {
      id: "zenith", name: "ZENITH VOYAGER", role: "DEEP-SPACE EXPLORER",
      desc: "Ultra-efficient long-range expedition ship built for multi-system surveys.",
      hold: 48, speedMul: 1.12, boostRegenMul: 1.3, attMul: 1.05, heatMul: 0.94,
      dmgTakenMul: 0.88, shieldRegenMul: 1.2, fuelMul: 0.68, fuelLabel: "MIN",
      bars: { cap: 60, spd: 72, atk: 60, def: 66, fuel: 22 },
      url: SHIPS_BASE + "Zenith.glb", size: 11.0, tint: "#6fd1c4", tintK: 0.14, yaw: 0, yLift: -0.25,
      nozzles: [[-1.05, 0.12, -3.2, 0.76], [1.05, 0.12, -3.2, 0.76]],
      gear: { bayY: 0.98, pivotY: 0.12, bayW: 0.80, bayD: 0.88, cavH: 0.22, neckH: 0.98, scale: 0.96, positions: [[-0.58, 1.85], [0.58, 1.85], [-1.10, -2.05], [1.10, -2.05]] }
    },
    {
      id: "imperial", name: "SOVEREIGN FRIGATE", role: "ESCORT FRIGATE",
      desc: "Disciplined naval escort with heavy plating, dependable shields, and fierce volleys.",
      hold: 36, speedMul: 0.98, boostRegenMul: 0.95, attMul: 1.38, heatMul: 0.88,
      dmgTakenMul: 0.7, shieldRegenMul: 1.35, fuelMul: 1.28, fuelLabel: "HIGH",
      bars: { cap: 45, spd: 58, atk: 84, def: 84, fuel: 74 },
      url: SHIPS_BASE + "Imperial.glb", size: 11.8, tint: "#b8c2d1", tintK: 0.12, yaw: 0, yLift: -0.25,
      nozzles: [[-1.1, 0.18, -3.5, 0.82], [1.1, 0.18, -3.5, 0.82]],
      gear: { bayY: -0.14, pivotY: -0.58, bayW: 0.86, bayD: 0.96, cavH: 0.22, neckH: 0.58, scale: 0.98, positions: [[-1.28, 2.25], [1.28, 2.25], [-1.45, -2.10], [1.45, -2.10]] }
    },
    {
      id: "insurgent", name: "INSURGENT RAIDER", role: "ROGUE CORVETTE",
      desc: "Fast, scrappy frontier raider favoring hit-and-run speed and punchy guns.",
      hold: 28, speedMul: 1.28, boostRegenMul: 1.35, attMul: 1.32, heatMul: 0.9,
      dmgTakenMul: 0.95, shieldRegenMul: 1.05, fuelMul: 1.04, fuelLabel: "MID",
      bars: { cap: 35, spd: 86, atk: 80, def: 58, fuel: 58 },
      url: SHIPS_BASE + "Insurgent.glb", size: 10.2, tint: "#a3573d", tintK: 0.14, yaw: 0, yLift: -0.25,
      nozzles: [[-0.92, 0.1, -3.0, 0.72], [0.92, 0.1, -3.0, 0.72]],
      gear: { bayY: 0.22, pivotY: -0.32, bayW: 0.82, bayD: 0.90, cavH: 0.20, neckH: 0.66, scale: 0.94, positions: [[-0.85, 1.30], [0.85, 1.30], [-1.18, -1.80], [1.18, -1.80]] }
    },
    {
      id: "bob", name: "MULE UTILITY", role: "COMPACT HAULER",
      desc: "Sturdy industrial workhorse offering a big 64-slot hold with steadier handling than Atlas.",
      hold: 64, speedMul: 0.88, boostRegenMul: 0.88, attMul: 0.92, heatMul: 1.02,
      dmgTakenMul: 0.84, shieldRegenMul: 1.1, fuelMul: 1.32, fuelLabel: "HIGH",
      bars: { cap: 80, spd: 48, atk: 52, def: 70, fuel: 76 },
      url: SHIPS_BASE + "Bob.glb", size: 10.4, tint: "#d4b257", tintK: 0.14, yaw: 0, yLift: -0.25,
      nozzles: [[-1.0, 0.05, -2.95, 0.78], [1.0, 0.05, -2.95, 0.78]],
      gear: { bayY: 0.12, pivotY: -0.38, bayW: 0.88, bayD: 0.96, cavH: 0.22, neckH: 0.68, scale: 0.96, positions: [[-0.78, 0.85], [0.78, 0.85], [-2.25, -1.18], [2.25, -1.18]] }
    },
    {
      id: "pancake", name: "HALO SKIMMER", role: "STEALTH DISC",
      desc: "Sleek saucer-wing runner with nimble speed, crisp cannons, and lean fuel economy.",
      hold: 16, speedMul: 1.38, boostRegenMul: 1.5, attMul: 1.18, heatMul: 0.88,
      dmgTakenMul: 1.06, shieldRegenMul: 1.15, fuelMul: 0.74, fuelLabel: "LOW",
      bars: { cap: 20, spd: 94, atk: 70, def: 52, fuel: 28 },
      url: SHIPS_BASE + "Pancake.glb", size: 10.6, tint: "#86b5e3", tintK: 0.14, yaw: 0, yLift: -0.25,
      nozzles: [[-0.95, 0.42, -2.65, 0.62], [0.95, 0.42, -2.65, 0.62]],
      gear: { bayY: 0.36, pivotY: -0.25, bayW: 0.94, bayD: 1.02, cavH: 0.22, neckH: 0.72, scale: 1.0, positions: [[-2.15, 1.55], [2.15, 1.55], [-2.65, -1.50], [2.65, -1.50]] }
    }
  ];
  const shipById = (id) => PLAYABLE_SHIPS.find(s => s.id === id) || PLAYABLE_SHIPS[0];
  const currentShip = () => shipById(state.shipId);
  const shipHoldSlots = () => currentShip().hold;
  const shipModelsById = {};
  const shipModelMats = []; // kept out of poiMats so planet loads / FLY THERE never dispose ship materials & textures
  let shipFallbackNode = null;
  const state = {
    health: 100, oxygen: 100, thermal: 100,
    shipId: "ranger", ferrite: 0, carbon: 0,
    inventory: { "Ferrite Dust": 0, "Carbon": 0, "Bio-Gel": 0, "Energy Cells": 90, "Med Injector": 1, "O₂ Canister": 1, "Thermal Gel": 1 },
    stats: { ferrite: 0, carbon: 0, kills: 0 }, directive: 0,
    dead: false, deathTimer: 0, lastDamageTime: -99, warnings: {},
    discoveries: [], scanned: new Set(), target: null, paused: false,
    playerSpeed: 0.12, scanCooldown: 0, collectCooldown: 0,
    flying: false, flightSpeed: 0, flightMaxSpeed: 0.72,
    planetIndex: 0, systemId: "lysara", visitedPlanets: new Set(["lysara"]), visitedSystems: new Set(["lysara"])
  };
  let currentPlanet = PLANETS[0];
  let scene, camera, hemi, player, playerRoot, playerAnims = {}, currentAnim = null, terrain, sun, shipRoot, shipModel, shipExhaust = [], worldRoot, skyPlanets = [], lockedPlanetTarget = null, warpCooldown = 0, basinMat = null, materials = {}, resources = [], flora = [], fauna = [], time = 0;
  let planetLoadToken = 0;
  let planetOwnedMaterials = [];
  let targetScanTimer = 0;
  // Shortest signed angular difference (b - a) wrapped to [-PI, PI]
  const angleDelta = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; };
  const assetCache = new Map();
  const MOUSE_SENSITIVITY = 0.0022;
  let playerBodyNodes = [];
  let fpWeaponRig = null, fpSway = { x: 0, y: 0, bobT: 0, kick: 0 };
  const camState = {
    yaw: Math.PI, pitch: 0.16, radius: 8.5,
    shipYawOffset: 0, shipPitch: 0.16, shipRadius: 15.5,
    fpMode: false,
    dragging: false, lastX: 0, lastY: 0,
    lastLook: -99, effRadius: null // time of the last mouse-look input · camera distance after aim zoom
  };
  const shipPhys = {
    vel: new BABYLON.Vector3(0, 0, 0),
    yawVel: 0, pitchVel: 0, rollVel: 0,
    boostEnergy: 100, boosting: false, braking: false,
    autoLevel: true, camMode: 0, // 0: CHASE, 1: COCKPIT, 2: WIDE
    fireCooldown: 0, landingGear: true, manualGear: false,
    gearDeploy: 1.0, gearCompression: 0,
    autoLanding: false, touchdownTimer: -1,
    pulseTarget: null, // { sp, eta } when cruising to a distant planet star!
    shields: 100,
    // twin plasma cannons (see SHIP_GUNS)
    heat: 0, overheated: false, coolT: 0, barrel: 0, flashT: 0, gunKick: 0,
    lock: null, hardLock: null, tracking: false, lockT: 0, lead: null, assist: false, aimPoint: null, gimbaled: false
  };
  // Ranger operating state (see "ship operations" above toggleFlight)
  const shipOps = { engine: "OFF", engineT: 0, glow: 0, hatch: "OPEN", hatchT: 0, hatchK: 1, lockFlash: 0, parked: false, cabin: false, px: 0, py: 0, pz: 0, pvy: 0, bob: 0,
    holdVel: null, exitT: 0, bootT: 0, warnT: -9, unmanned: null, falling: false, cellT: 0, freeMouse: false, windK: 0, sig: "", lastLx: null };
  const SHIP_CAM_NAMES = ["CHASE", "COCKPIT", "NOSE", "WIDE"];
  const plasmaBolts = [];
  let landingStruts = [], gearGroup = null, gearMats = null, retroCones = [], landingPad = null, landingPadMat = null, dustRing = null, dustMat = null;
  let atmoDome = null, atmoMat = null, spaceDome = null, spaceStarMat = null, solarGroup = null, solarCoronaMats = [], orbitalAsteroids = [], spaceZone = "surface";
  let homeGlobe = null, homeGlobeMat = null, homeAtmoMat = null, homeHaloMat = null, homeRingMat = null, basinMesh = null, surfacePropsHidden = false, homeGlobeAnchor = null;
  const HOME_GLOBE_R = 2600;
  let waypoint = null, waypointMesh = null, gpsPlanetIndex = null, activeMapTab = "surface", selectedGalaxySysId = "veyra", openMapCanvasRef = null, openSystemCanvasRef = null, openGalaxyCanvasRef = null, terrainMapCache = new Map();

  function seeded(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  let rand = seeded(currentPlanet.seed);
  const mat = (name, color, emissive = null, rough = 0.9) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(color);
    m.specularColor = new BABYLON.Color3(0.12,0.16,0.15);
    m.roughness = rough;
    if (emissive) m.emissiveColor = BABYLON.Color3.FromHexString(emissive);
    return m;
  };
  function makeScene() {
    scene = new BABYLON.Scene(engine);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.skipPointerMovePicking = true; // no hover picking needed; saves CPU with many meshes
    materials.player = mat("explorer suit","#b7c8bd");
    materials.dark = mat("suit graphite","#273b3b");
    materials.glow = mat("visor","#74c8c0","#2b7773",0.2);
    materials.eye = mat("fauna eyes","#d6d9ae","#a9a86b");
    materials.ship = mat("ship hull","#aab8b2");
    materials.shipGlow = mat("ship engine","#d4bd83","#9b7440");
    materials.bark = mat("fungal trunk","#665b50");
    hemi = new BABYLON.HemisphericLight("ambient", new BABYLON.Vector3(0,1,0), scene);
    sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-.55,-1,.35), scene);
    sun.position = new BABYLON.Vector3(80,120,-60);

    createPlayer();
    createShip();
    camera = new BABYLON.TargetCamera("lockedCamera", new BABYLON.Vector3(0, 5, 8.5), scene);
    // Reverse depth buffer + a sane near plane: far hills and slopes no longer z-fight or
    // "swallow" trees/rocks at distance (minZ 0.2 / maxZ 20000 had very poor depth precision).
    camera.minZ = 0.35;
    camera.maxZ = 40000;
    scene.activeCamera = camera;
    // Clear depth only for rendering group 1 so the FPS gun viewmodel never clips into terrain or rocks
    scene.setRenderingAutoClearDepthStencil(1, true, true, false);
    createWeapons();
    loadPlanet(0, true);
    updateCamera(0);
    scene.onBeforeRenderObservable.add(update);
    return scene;
  }
  function updateCamera(dt){
    if(!camera||!playerRoot)return;
    let target, camPos, targetFov=0.8;
    if(state.flying&&shipRoot&&shipOps.cabin){
      [camPos,target]=cabinCamera();targetFov=1.05;
    }else if(state.flying&&shipRoot){
      const shipPitch=shipRoot.rotation.x, shipYaw=shipRoot.rotation.y;
      const fwd=new BABYLON.Vector3(Math.sin(shipYaw)*Math.cos(shipPitch),-Math.sin(shipPitch),Math.cos(shipYaw)*Math.cos(shipPitch));
      const speedRatio=Math.min(1,shipPhys.vel.length()/(state.flightMaxSpeed*1.65*60));
      targetFov=shipPhys.pulseTarget?1.12:shipPhys.boosting?1.04:0.8+speedRatio*0.14;
      const looking=time-camState.lastLook<0.8; // free-look while the mouse is moving, then ease back to the nose
      if(!looking){
        camState.shipYawOffset=BABYLON.Scalar.Lerp(camState.shipYawOffset,0,Math.min(1,dt*4.5));
        if(shipPhys.camMode===1||shipPhys.camMode===2)camState.shipPitch=BABYLON.Scalar.Lerp(camState.shipPitch,0.16,Math.min(1,dt*4.5));
      }
      if(shipPhys.camMode===1||shipPhys.camMode===2){
        // First-person Cockpit (with interior overlay) or unobstructed Nose view
        const lookYaw=shipYaw+camState.shipYawOffset*0.6;
        const lookPitch=shipPitch+(camState.shipPitch-0.16)*0.5;
        const lookFwd=new BABYLON.Vector3(Math.sin(lookYaw)*Math.cos(lookPitch),-Math.sin(lookPitch),Math.cos(lookYaw)*Math.cos(lookPitch));
        camPos=BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(0,1.55,3.8),shipRoot.computeWorldMatrix(true)); // pilot seat, in the ship's frame
        target=camPos.add(lookFwd.scale(48));
        targetFov=shipPhys.pulseTarget?1.16:shipPhys.boosting?1.08:shipPhys.camMode===1?0.96:0.86;
      }else{
        const yaw=shipYaw+camState.shipYawOffset;
        const basePitch=shipPhys.camMode===3?Math.max(0.24,camState.shipPitch):camState.shipPitch;
        // While tracking a locked hostile in CHASE view, let camera pitch follow the ship's nose so overhead enemies stay framed
        const pitch=shipPhys.tracking&&shipPhys.camMode===0?clamp(shipPitch+0.12,-0.75,0.75):basePitch;
        const r=shipPhys.camMode===3?25:camState.shipRadius;
        const hDist=Math.cos(pitch)*r;
        target=shipRoot.position.add(fwd.scale(4.5));
        target.y+=0.8;
        camPos=new BABYLON.Vector3(
          shipRoot.position.x-Math.sin(yaw)*hDist,
          shipRoot.position.y+Math.sin(pitch)*r+1.0,
          shipRoot.position.z-Math.cos(yaw)*hDist
        );
      }
    }else if(camState.fpMode||weaponState.scoped||gear.binoOn){
      const scoped=weaponState.scoped,bino=gear.binoOn,aim=curWeapon().aim;
      const yaw=camState.yaw;
      const lookPitch=clamp(-camState.pitch+(bino?0:weaponState.recoil),-1.05,1.05);
      const fwd=new BABYLON.Vector3(Math.sin(yaw)*Math.cos(lookPitch),Math.sin(lookPitch),Math.cos(yaw)*Math.cos(lookPitch));
      const moving=keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight;
      if(moving&&playerPhys.grounded)fpSway.bobT+=dt*(playerPhys.sprinting?12:8.2);
      const bobK=bino?0.12:scoped?0.15:1-weaponState.aimT*0.6; // steadier view while aiming, almost still in optics
      const bobY=(moving&&playerPhys.grounded?Math.sin(fpSway.bobT*2)*(playerPhys.sprinting?0.055:0.032):Math.sin(time*1.8)*0.008)*bobK;
      camPos=new BABYLON.Vector3(playerRoot.position.x,playerRoot.position.y+1.65+bobY,playerRoot.position.z);
      target=camPos.add(fwd.scale(24));
      playerRoot.rotation.y=yaw;
      const hipFov=playerPhys.sprinting&&moving?1.04:HIP_FOV_FP;
      targetFov=bino?binoFov():scoped?scopeFov():BABYLON.Scalar.Lerp(hipFov,(aim?.fov??0.8)*1.15,weaponState.aimT);
    }else{
      const yaw=camState.yaw;
      const pitch=Math.max(-0.7,camState.pitch-weaponState.recoil); // recoil kicks the view up
      // Aiming pulls the camera in over the right shoulder and narrows the view
      const aimT=weaponState.aimT,aim=curWeapon().aim;
      const r=BABYLON.Scalar.Lerp(camState.radius,Math.min(camState.radius,AIM_RADIUS),aimT);
      camState.effRadius=r;
      const hDist=Math.cos(pitch)*r;
      // Over-the-shoulder framing: the crosshair sits beside the explorer, not on their back
      const shoulder=0.85+0.2*aimT;
      targetFov=BABYLON.Scalar.Lerp(HIP_FOV_TP,aim?.fov??HIP_FOV_TP,aimT);
      target=new BABYLON.Vector3(
        playerRoot.position.x+Math.cos(yaw)*shoulder,
        playerRoot.position.y+1.8,
        playerRoot.position.z-Math.sin(yaw)*shoulder);
      camPos=new BABYLON.Vector3(
        target.x-Math.sin(yaw)*hDist,
        target.y+Math.sin(pitch)*r,
        target.z-Math.cos(yaw)*hDist
      );
      if(fac.inside)facCamera(target,camPos);
    }
    const minCamY=heightAt(camPos.x,camPos.z)+(camState.fpMode&&!state.flying?0.9:1.0);
    if(camPos.y<minCamY)camPos.y=minCamY;
    if(camShake>0.001){
      camPos.x+=(Math.random()-.5)*camShake;camPos.y+=(Math.random()-.5)*camShake;camPos.z+=(Math.random()-.5)*camShake;
      camShake*=Math.exp(-7*Math.max(dt,0.016));
    }
    camera.position.copyFrom(camPos);
    camera.setTarget(target);
    // From inside the ship the view banks with it (setTarget always levels the roll)
    if(state.flying&&shipRoot&&(shipOps.cabin||shipPhys.camMode===1||shipPhys.camMode===2))camera.rotation.z=shipRoot.rotation.z;
    aimOrigin.copyFrom(camPos);
    target.subtractToRef(camPos,aimDir);aimDir.normalize();
    camera.fov=BABYLON.Scalar.Lerp(camera.fov,targetFov*cruiseFovMul(),dt>0?Math.min(1,dt*(weaponState.aimT>0?14:6)):1);
    updateFPWeaponView(dt);
  }
  function setPlayerBodyVisible(vis){
    playerBodyNodes.forEach(n=>{if(n&&!n.isDisposed?.())n.setEnabled(vis);});
    if(weaponState.mount&&!weaponState.mount.isDisposed?.()){
      weaponState.mount.setEnabled(vis);
    }
  }
  function toggleFirstPerson(){
    if(state.flying)return;
    camState.fpMode=!camState.fpMode;
    setPlayerBodyVisible(!camState.fpMode&&!weaponState.scoped&&!gear.binoOn);
    if(fpWeaponRig)fpWeaponRig.setEnabled(camState.fpMode&&!state.dead);
    if(camState.fpMode){
      camState.pitch=clamp(camState.pitch,-0.9,0.9);
      toast("VIEW — FIRST PERSON (Q TO TOGGLE)");
    }else{
      toast("VIEW — THIRD PERSON (Q TO TOGGLE)");
    }
    updateCamera(0);
  }
  function updateFPWeaponView(dt){
    if(!fpWeaponRig)return;
    const active=camState.fpMode&&!state.flying&&!state.dead&&!weaponState.scoped&&!gear.binoOn;
    fpWeaponRig.setEnabled(active);
    if(!active)return;
    const w=WEAPONS[weaponState.index], g=weaponState.guns[weaponState.index];
    if(!g||!g.fpRoot)return;
    const o=w.fpOffset||{x:0.28,y:-0.22,z:0.80,rx:0,ry:-0.04,rz:0};
    const moving=keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight;
    const bobAmp=moving&&playerPhys.grounded?(playerPhys.sprinting?0.022:0.012):0.003;
    const bx=Math.cos(fpSway.bobT)*bobAmp;
    const by=Math.abs(Math.sin(fpSway.bobT))*bobAmp*1.15;
    fpSway.x=BABYLON.Scalar.Lerp(fpSway.x,0,Math.min(1,dt*10));
    fpSway.y=BABYLON.Scalar.Lerp(fpSway.y,0,Math.min(1,dt*10));
    fpSway.kick*=Math.exp(-12*Math.max(dt,0.016));
    const reloadT=weaponState.reloading>0?Math.sin(Math.min(1,weaponState.reloading/w.reload)*Math.PI):0;
    const a=weaponState.aimT,L=BABYLON.Scalar.Lerp;
    const ox=L(o.x,ADS_OFFSET.x,a),oy=L(o.y,ADS_OFFSET.y,a),oz=L(o.z,ADS_OFFSET.z,a);
    g.fpRoot.position.set(ox+bx*(1-a*0.7)+fpSway.x,oy-by*(1-a*0.7)+fpSway.y-reloadT*0.18,oz-fpSway.kick*(0.10-a*0.05));
    g.fpRoot.rotation.set(o.rx-fpSway.kick*(0.16-a*0.08)-reloadT*0.65,L(o.ry,0,a)+fpSway.x*0.9,o.rz+reloadT*0.22);
  }
  /* ---------- mouse look (pointer lock) ----------
     Click the game once to capture the mouse; from then on plain mouse movement looks around.
     Esc releases the mouse and pauses. If the browser refuses pointer lock, click-and-drag still works. */
  const pointerLocked=()=>document.pointerLockElement===canvas;
  const panelOpen=()=>!$("panelWrap").classList.contains("hidden");
  let lastUnlockAt=-1e9,lastTouchAt=-1e9,lockFailed=!canvas.requestPointerLock; // lockFailed: browser refused → clicks act directly
  let captureClickPending=false; // true during a first LMB click that only captures the pointer
  function syncMouseButtons(buttons){
    if(state.paused||panelOpen())return;
    if(gear.binoOn&&!state.flying){weaponState.mouseTrigger=false;weaponState.aimHeld=false;return;} // binoculars: LMB/RMB = GPS/marker
    weaponState.mouseTrigger=(buttons&1)!==0;
    weaponState.aimHeld=(buttons&2)!==0;
  }
  function lockPointer(){
    if(pointerLocked()||!canvas.requestPointerLock)return;
    try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{lockFailed=true;});}catch(err){lockFailed=true;}
  }
  function unlockPointer(){if(pointerLocked()&&document.exitPointerLock)document.exitPointerLock();}
  document.addEventListener("pointerlockchange",()=>{
    const locked=pointerLocked();
    if(locked){lockFailed=false;captureClickPending=false;}
    $("game-shell").classList.toggle("mouse-free",!locked);
    camState.dragging=false;
    if(!locked){
      lastUnlockAt=performance.now();
      weaponState.mouseTrigger=false;weaponState.aimHeld=false;
      // Esc while playing: the browser consumes it to release the mouse, so treat that as "pause"
      if(shipOps.freeMouse)shipOps.freeMouse=false;
      else if(!state.paused&&!panelOpen())togglePause();
    }
  });
  document.addEventListener("pointerlockerror",()=>{lockFailed=true;captureClickPending=false;});
  canvas.addEventListener("pointerdown",e=>{
    if(e.pointerType==="touch"){lastTouchAt=performance.now();return;} // touch input is handled by the on-screen controls
    if(state.paused)return;
    const aimingNow=(e.buttons&2)!==0||weaponState.aimHeld;
    if(!pointerLocked()&&!lockFailed&&!aimingNow&&e.button===0){
      // First plain LMB click captures the mouse (if pointer lock succeeds); drag still works as fallback
      captureClickPending=true;
      camState.dragging=true;camState.lastX=e.clientX;camState.lastY=e.clientY;
      if(!panelOpen())lockPointer();
      return;
    }
    captureClickPending=false;
    if(!pointerLocked()){
      if(e.button===0){camState.dragging=true;camState.lastX=e.clientX;camState.lastY=e.clientY;}
      if(!panelOpen())lockPointer();
    }
    syncMouseButtons(e.buttons); // LMB (1): fire / plasma cannons, RMB (2): aim down sights / scope
  });
  // Pointer Events do NOT fire a new pointerdown when chording a 2nd button (e.g. LMB while holding RMB to aim).
  // Listening to mousedown/mouseup + reading e.buttons guarantees aim + fire always work on every browser/trackpad.
  canvas.addEventListener("mousedown",e=>{
    if(state.paused||panelOpen()||performance.now()-lastTouchAt<500)return;
    if(captureClickPending&&!pointerLocked()&&!lockFailed&&(e.buttons&2)===0)return;
    if(e.button===0)weaponState.mouseTrigger=true;
    if(e.button===2)weaponState.aimHeld=true;
  });
  window.addEventListener("pointermove",e=>{
    if(e.pointerType==="touch"){lastTouchAt=performance.now();return;}
    if(state.paused)return;
    // Also keep chorded mouse buttons in sync during motion (handles trackpads/browsers that update buttons on move)
    if(!panelOpen()&&!captureClickPending&&(pointerLocked()||lockFailed||weaponState.aimHeld||(e.buttons&2)!==0)){
      syncMouseButtons(e.buttons);
    }
    let dx,dy;
    if(pointerLocked()){dx=e.movementX||0;dy=e.movementY||0;}
    else if(camState.dragging){dx=e.clientX-camState.lastX;dy=e.clientY-camState.lastY;camState.lastX=e.clientX;camState.lastY=e.clientY;}
    else return;
    applyLook(dx,dy); // shared with the touch look pad
  });
  window.addEventListener("pointerup",e=>{
    if(e.pointerType==="touch")return;
    if(e.button===0)camState.dragging=false;
    if((e.buttons&1)===0)captureClickPending=false;
    if(e.button===0||(e.buttons&1)===0)weaponState.mouseTrigger=false;
    if(e.button===2||(e.buttons&2)===0)weaponState.aimHeld=false;
  });
  window.addEventListener("mouseup",e=>{
    if(performance.now()-lastTouchAt<500)return;
    if(e.button===0){camState.dragging=false;captureClickPending=false;weaponState.mouseTrigger=false;}
    if(e.button===2)weaponState.aimHeld=false;
  });
  window.addEventListener("pointercancel",e=>{if(e.pointerType==="touch")return;camState.dragging=false;captureClickPending=false;weaponState.mouseTrigger=false;weaponState.aimHeld=false;});
  canvas.addEventListener("wheel",e=>{
    if(state.paused)return;
    e.preventDefault();
    if(gear.binoOn){cycleBinoZoom(e.deltaY<0?1:-1);return;} // wheel up = more magnification
    if(weaponState.scoped){cycleScopeZoom(e.deltaY<0?1:-1);return;} // wheel up = more zoom
    const delta=Math.sign(e.deltaY)*0.8;
    if(state.flying){
      camState.shipRadius=Math.max(10,Math.min(28,camState.shipRadius+delta));
    }else{
      camState.radius=Math.max(4.5,Math.min(16,camState.radius+delta));
    }
  },{passive:false});
  // Height of the RENDERED terrain (same triangles as the mesh), so objects sit exactly on the surface.
  let terrainGrid = null;
  function heightAt(x,z){
    if(x>FAC.minX)return facFloor(x,z); // off-map facility interiors
    const g=terrainGrid;
    if(!g||g.planetId!==currentPlanet.id)return currentPlanet.heightFn(x,z);
    const fx=(x/g.size+.5)*g.n, fz=(z/g.size+.5)*g.n;
    if(!(fx>=0&&fz>=0&&fx<g.n&&fz<g.n))return currentPlanet.heightFn(x,z);
    const ix=Math.floor(fx),iz=Math.floor(fz),tx=fx-ix,tz=fz-iz,w=g.n+1,h=g.h;
    const ha=h[iz*w+ix],hb=h[iz*w+ix+1],hc=h[(iz+1)*w+ix],hd=h[(iz+1)*w+ix+1];
    return tx+tz<=1?ha+(hb-ha)*tx+(hc-ha)*tz:hd+(hc-hd)*(1-tx)+(hb-hd)*(1-tz);
  }
  // Walkable surface: frozen lakes on GLACIES can be walked on.
  function walkHeight(x,z){
    const h=heightAt(x,z);
    if(x>FAC.minX)return h;
    return currentPlanet.basin==="ice"?Math.max(h,currentPlanet.basinLevel??-9.5):h;
  }
  // Lowest terrain point under a circular footprint (so nothing floats on the downhill side).
  function footprintMin(x,z,r){
    let m=heightAt(x,z);
    for(let k=0;k<6;k++){const a=k*Math.PI/3;m=Math.min(m,heightAt(x+Math.cos(a)*r,z+Math.sin(a)*r));}
    return m;
  }
  // Tilt a node toward the terrain normal (strength 0 = upright, 1 = fully slope-aligned) with a yaw.
  function alignToGround(node,x,z,strength,yaw){
    const up=BABYLON.Vector3.Up();
    const n=BABYLON.Vector3.Lerp(up,terrainNormalAt(x,z),strength).normalize();
    const yawQ=BABYLON.Quaternion.RotationAxis(up,yaw);
    const axis=BABYLON.Vector3.Cross(up,n),len=axis.length();
    node.rotationQuaternion=len<1e-4?yawQ:BABYLON.Quaternion.RotationAxis(axis.scale(1/len),Math.asin(Math.min(1,len))).multiply(yawQ);
  }
  function getContainer(url){
    if(!assetCache.has(url)){
      assetCache.set(url, loadContainerWithFallback(url));
    }
    return assetCache.get(url);
  }
  // jsDelivr refuses some files of the (over-50MB) Quaternius repo; raw GitHub serves the same pinned commit.
  function fallbackUrl(url){
    const m=url.match(/^https:\/\/cdn\.jsdelivr\.net\/gh\/([^/]+)\/([^@]+)@([^/]+)\/(.+)$/);
    return m?`https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}/${m[4]}`:null;
  }
  function loadContainerWithFallback(url){
    return BABYLON.SceneLoader.LoadAssetContainerAsync("", url, scene, undefined, ".glb").catch(err=>{
      const alt=fallbackUrl(url);
      if(!alt)throw err;
      return BABYLON.SceneLoader.LoadAssetContainerAsync("", alt, scene, undefined, ".glb");
    });
  }
  function normalizeAndPlaceInstance(entries, parent, targetHeight){
    // Measure the model UNPARENTED at the origin. (Previously it was measured while already parented
    // to a node placed on the terrain, so the node's world height leaked into the offset: models sank
    // into hillsides and floated over valleys.)
    const holder = new BABYLON.TransformNode("glb-instance", scene);
    entries.rootNodes.forEach(n => { n.parent = holder; });
    holder.computeWorldMatrix(true);
    let minY = Infinity, maxY = -Infinity;
    holder.getChildMeshes().forEach(m => {
      m.computeWorldMatrix(true);
      const bi = m.getBoundingInfo();
      minY = Math.min(minY, bi.boundingBox.minimumWorld.y);
      maxY = Math.max(maxY, bi.boundingBox.maximumWorld.y);
    });
    const rawH = maxY - minY;
    if (Number.isFinite(rawH) && rawH > 0.0001) {
      const s = targetHeight / rawH;
      holder.scaling.setAll(s);
      holder.position.y = -minY * s;
    }
    holder.parent = parent;
    return holder;
  }
  function createSkyTexture(topHex, midHex, horizonHex, id){
    const tex=new BABYLON.DynamicTexture(`skyTex-${id}`,{width:16,height:512},scene,false);
    const ctx=tex.getContext();
    const grad=ctx.createLinearGradient(0,0,0,512);
    grad.addColorStop(0.0,topHex);
    grad.addColorStop(0.38,midHex);
    grad.addColorStop(0.54,horizonHex);
    grad.addColorStop(1.0,horizonHex);
    ctx.fillStyle=grad;ctx.fillRect(0,0,16,512);
    tex.update();
    return tex;
  }
  function createSkyPlanets(){
    skyPlanets = [];
    const others = PLANETS.map((p, idx) => ({ p, idx })).filter(x => x.p.systemId === currentPlanet.systemId && x.p.id !== currentPlanet.id);
    // Massive majestic neighboring planets hanging across deep space (80x larger than the ship!)
    const placements = [
      { pos: new BABYLON.Vector3(-2600, 1550, -4700), diameter: 960 },
      { pos: new BABYLON.Vector3(2850, 1300, -5100), diameter: 820 }
    ];
    others.forEach(({ p, idx: planetIndex }, idx) => {
      const cfg = placements[idx];
      const globe = BABYLON.MeshBuilder.CreateSphere(`skyPlanet-${p.id}`, { diameter: cfg.diameter, segments: 48 }, scene);
      globe.parent = worldRoot;
      globe.position.copyFrom(cfg.pos);
      globe.isPickable = false;
      const pm = new BABYLON.StandardMaterial(`planetMat-${p.id}`, scene);
      const pTex = new BABYLON.Texture(p.planetTex, scene);
      pTex.level = 0.9;
      pm.diffuseTexture = pTex;
      pm.emissiveTexture = pTex;
      pm.emissiveColor = new BABYLON.Color3(0, 0, 0); // don't wash out real 2K planet detail!
      pm.specularColor = new BABYLON.Color3(0.06, 0.06, 0.06);
      pm.fogEnabled = false;
      globe.material = pm;
      // Subtle glowing atmospheric limb hugging the massive world
      const atmoRim = BABYLON.MeshBuilder.CreateSphere(`planetAtmo-${p.id}`, { diameter: cfg.diameter * 1.06, segments: 36 }, scene);
      atmoRim.parent = globe; atmoRim.isPickable = false;
      const arm = new BABYLON.StandardMaterial(`planetAtmoMat-${p.id}`, scene);
      arm.emissiveColor = BABYLON.Color3.FromHexString(p.starColor || "#a8f0ff");
      arm.diffuseColor = new BABYLON.Color3(0, 0, 0);
      arm.disableLighting = true; arm.fogEnabled = false; arm.alpha = 0.14;
      atmoRim.material = arm;
      // Soft distant glow halo (fades away completely as you fly closer)
      const halo = BABYLON.MeshBuilder.CreateSphere(`starHalo-${p.id}`, { diameter: cfg.diameter * 1.24, segments: 18 }, scene);
      halo.parent = globe; halo.isPickable = false;
      const hm = new BABYLON.StandardMaterial(`haloMat-${p.id}`, scene);
      hm.emissiveColor = BABYLON.Color3.FromHexString(p.starColor || "#a8f0ff");
      hm.diffuseColor = new BABYLON.Color3(0, 0, 0);
      hm.disableLighting = true; hm.fogEnabled = false; hm.alpha = 0.14;
      halo.material = hm;
      if (p.ring) {
        const ring = BABYLON.MeshBuilder.CreateTorus(`ring-${p.id}`, { diameter: cfg.diameter * 1.9, thickness: 48, tessellation: 72 }, scene);
        ring.parent = globe;
        ring.scaling.y = 0.04;
        ring.rotation.x = 0.25;
        ring.rotation.z = 0.22;
        ring.isPickable = false;
        const rm = new BABYLON.StandardMaterial(`ringMat-${p.id}`, scene);
        rm.diffuseColor = new BABYLON.Color3(0.65, 0.85, 1.0);
        rm.emissiveColor = new BABYLON.Color3(0.35, 0.62, 0.88);
        rm.alpha = 0.55; rm.fogEnabled = false;
        ring.material = rm;
      }
      skyPlanets.push({ mesh: globe, mat: pm, atmoRimMat: arm, halo, haloMat: hm, ringMat: p.ring ? globe.getChildMeshes().find(m => m.name.startsWith("ring-"))?.material : null, planetIndex, planet: p, radius: cfg.diameter * 0.5 });
    });
    rebuildPlanetBeacons();
  }
  function rebuildPlanetBeacons(){
    const host=$("planetBeacons");if(!host)return;
    host.innerHTML="";
    skyPlanets.forEach(sp=>{
      const btn=document.createElement("button");
      btn.type="button";
      btn.className="planet-beacon";
      btn.style.display="none";
      btn.innerHTML=`<b>✦ ${sp.planet.name}</b><small>-- KM</small>`;
      btn.onclick=()=>{if(state.flying)startPulseDrive(sp);};
      host.appendChild(btn);
      sp.beacon=btn;
    });
  }
  function startPulseDrive(sp){
    if(!state.flying||!sp||warpCooldown>0)return;
    if(shipOps.parked){toast("TAKE OFF BEFORE ENGAGING THE PULSE DRIVE");return;}
    if(!hatchSecure()){toast("PULSE DRIVE LOCKED — CLOSE THE HATCH FIRST [Y]");return;}
    if(shipPhys.pulseTarget&&shipPhys.pulseTarget.sp===sp){
      shipPhys.pulseTarget=null;
      toast("PULSE DRIVE DISENGAGED");
      return;
    }
    if(shipSys.fuel<SHIP_SYS.pulseMin){toast(`PULSE DRIVE NEEDS ${SHIP_SYS.pulseMin}% FUEL — LOAD FUEL CELLS [K]`);return;}
    shipPhys.autoLanding=false;
    shipPhys.manualGear=false;
    shipPhys.pulseTarget={sp};
    gpsPlanetIndex=sp.planetIndex;
    toast(`PULSE DRIVE ENGAGED — EN ROUTE TO ${sp.planet.name}`);
  }
  function warpByShip(index){
    if(warpCooldown>0||index===state.planetIndex)return;
    shipPhys.pulseTarget=null;
    const flash=$("warpFlash");
    if(flash){flash.classList.add("active");setTimeout(()=>flash.classList.remove("active"),260);}
    loadPlanet(index,false,true);
  }
  function updateFlightBeacons(dt){
    if(warpCooldown>0)warpCooldown=Math.max(0,warpCooldown-dt);
    if(travelBusy()){skyPlanets.forEach(sp=>{if(sp.beacon)sp.beacon.style.display="none";});lockedPlanetTarget=null;return;}
    const show=state.flying&&!state.paused&&shipRoot;
    if(!show){
      skyPlanets.forEach(sp=>{if(sp.beacon)sp.beacon.style.display="none";if(sp.haloMat)sp.haloMat.alpha=0.14;});
      lockedPlanetTarget=null;
    shipPhys.hardLock=null;shipPhys.lock=null;shipPhys.lead=null;shipPhys.tracking=false;
      return;
    }
    const pitch=shipRoot.rotation.x,yaw=shipRoot.rotation.y;
    const fwd=new BABYLON.Vector3(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize();
    const w=engine.getRenderWidth(true),h=engine.getRenderHeight(true);
    const vp=new BABYLON.Viewport(0,0,w,h);
    const tm=scene.getTransformMatrix();
    const idm=BABYLON.Matrix.Identity();
    let best=null,bestScore=-Infinity;

    for(const sp of skyPlanets){
      const toPlanet=sp.mesh.getAbsolutePosition().subtract(shipRoot.position);
      const dist=toPlanet.length();
      const dir=toPlanet.scale(1/Math.max(dist,0.001));
      const align=BABYLON.Vector3.Dot(fwd,dir);
    // Fade outer glow completely away as you approach; on the surface, updateSpaceTransition drives star scale/glow
    const spaceTNow=Math.max(0,Math.min(1,((shipRoot.position.y-heightAt(shipRoot.position.x,shipRoot.position.z))-55)/140));
    if(sp.haloMat){
      const approachFade=Math.max(0,Math.min(1,(dist-sp.radius-1800)/3200));
      sp.haloMat.alpha=(spaceTNow<0.25?0.65:0.16)*approachFade;
    }
      if(warpCooldown<=0&&dist<sp.radius+260){
        warpByShip(sp.planetIndex);
        return;
      }
      if(align>bestScore){bestScore=align;best={sp,dist,align};}
      if(sp.beacon){
        const p2=BABYLON.Vector3.Project(sp.mesh.getAbsolutePosition(),idm,tm,vp);
        const onScreen=p2.z>=0&&p2.z<=1&&p2.x>30&&p2.x<w-30&&p2.y>30&&p2.y<h-30;
        if(onScreen){
          const dpr=engine.getHardwareScalingLevel()||1;
          sp.beacon.style.display="block";
          sp.beacon.style.left=`${(p2.x*dpr)}px`;
          sp.beacon.style.top=`${Math.max(150,p2.y*dpr-24)}px`;
          const isPulse=shipPhys.pulseTarget&&shipPhys.pulseTarget.sp===sp;
          const isLocked=isPulse||(best&&best.sp===sp&&(align>0.65||sp.planetIndex===gpsPlanetIndex));
          sp.beacon.classList.toggle("locked",!!isLocked);
          const km=(dist/100).toFixed(1);
          sp.beacon.querySelector("small").textContent=isPulse?`${km} KM · ETA ${Math.ceil(Math.max(0,dist-sp.radius-260)/520)}S`:isLocked?`${km} KM · [H] PULSE`:`${km} KM`;
        }else{
          sp.beacon.style.display="none";
        }
      }
    }
    lockedPlanetTarget=best&&(best.align>0.55||best.sp.planetIndex===gpsPlanetIndex)?best:null;
    const fp=$("flightPrompt");
    if(fp){
      if(shipPhys.pulseTarget){
        const tsp=shipPhys.pulseTarget.sp;
        const d=BABYLON.Vector3.Distance(shipRoot.position,tsp.mesh.getAbsolutePosition());
        const rem=Math.max(0,d-tsp.radius-260);
        fp.innerHTML=`PULSE DRIVE → ${tsp.planet.name} (${(d/100).toFixed(1)} KM · ETA ${Math.ceil(rem/520)}S) · <kbd>H</kbd> CANCEL`;
        fp.classList.add("active");
      }else if(lockedPlanetTarget){
        fp.innerHTML=`<kbd>H</kbd> PULSE DRIVE TO ${lockedPlanetTarget.sp.planet.name} (${(lockedPlanetTarget.dist/100).toFixed(1)} KM)`;
        fp.classList.add("active");
      }else{
        fp.classList.remove("active");
      }
    }
  }
  // ---- Seamless tileable procedural noise for planet surface & basin textures ----
  function tileHash(ix, iy, period, seed){
    let x=((ix%period)+period)%period, y=((iy%period)+period)%period;
    let h=(x*374761393 + y*668265263 + seed*1442695041) | 0;
    h=((h^(h>>>13))*1274126177) | 0;
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  function tileNoise(u, v, period, seed){
    const fx=u*period, fy=v*period;
    const x0=Math.floor(fx), y0=Math.floor(fy);
    const tx=fx-x0, ty=fy-y0;
    const sx=tx*tx*(3-2*tx), sy=ty*ty*(3-2*ty);
    const a=tileHash(x0,y0,period,seed), b=tileHash(x0+1,y0,period,seed);
    const c=tileHash(x0,y0+1,period,seed), d=tileHash(x0+1,y0+1,period,seed);
    return (a+(b-a)*sx)*(1-sy) + (c+(d-c)*sx)*sy;
  }
  function tileFbm(u, v, basePeriod, octaves, seed){
    let sum=0, amp=0.5, norm=0, p=basePeriod;
    for(let o=0;o<octaves;o++){
      sum+=tileNoise(u,v,p,seed+o*97)*amp;
      norm+=amp; amp*=0.5; p*=2;
    }
    return sum/norm;
  }
  function buildNormalFromHeight(hArr, S, strength, name){
    const tex=new BABYLON.DynamicTexture(name,{width:S,height:S},scene,false);
    const ctx=tex.getContext(), img=ctx.createImageData(S,S), d=img.data;
    for(let y=0;y<S;y++){
      const ym=(y-1+S)%S, yp=(y+1)%S;
      for(let x=0;x<S;x++){
        const xm=(x-1+S)%S, xp=(x+1)%S;
        const dx=(hArr[y*S+xp]-hArr[y*S+xm])*strength;
        const dy=(hArr[yp*S+x]-hArr[ym*S+x])*strength;
        const nx=-dx, ny=-dy, nz=1;
        const inv=1/Math.hypot(nx,ny,nz);
        const i=(y*S+x)*4;
        d[i]=Math.round((nx*inv*0.5+0.5)*255);
        d[i+1]=Math.round((ny*inv*0.5+0.5)*255);
        d[i+2]=Math.round((nz*inv*0.5+0.5)*255);
        d[i+3]=255;
      }
    }
    ctx.putImageData(img,0,0); tex.update(false);
    tex.wrapU=tex.wrapV=BABYLON.Texture.WRAP_ADDRESSMODE;
    tex.anisotropicFilteringLevel=4;
    return tex;
  }
  function createBiomeTextures(planet){
    const S=256, seed=planet.seed||1337;
    const diff=new BABYLON.DynamicTexture(`groundDiff-${planet.id}`,{width:S,height:S},scene,false);
    const ctx=diff.getContext(), img=ctx.createImageData(S,S), d=img.data;
    const hArr=new Float32Array(S*S);
    for(let y=0;y<S;y++){
      const v=y/S;
      for(let x=0;x<S;x++){
        const u=x/S, idx=y*S+x, i=idx*4;
        const n1=tileFbm(u,v,4,4,seed);
        const n2=tileFbm(u,v,12,3,seed+413);
        const grain=tileHash(x,y,S,seed+991);
        const style=planet.texStyle||planet.id;
        let r=200,g=200,b=200,h=n1*0.65+n2*0.25+grain*0.1;
        if(style==="grass"){
          // Mossy emerald grass tufts, dappled soil flecks, subtle clover variation
          const tuft=Math.pow(n2,1.4);
          const soil=Math.max(0,0.44-n1)*2.4;
          r=148+tuft*58+grain*18-soil*18;
          g=168+tuft*62+grain*18-soil*42;
          b=140+tuft*36+grain*14-soil*32;
          h=n1*0.45+n2*0.4+grain*0.15;
        }else if(style==="volcanic"||style==="obsidian"){
          // Fractured volcanic basalt / obsidian glass with fine ash grit
          const crack=Math.abs(n1*2-1);
          const seam=Math.max(0,0.14-crack)/0.14;
          const ash=Math.max(0,n2-0.55)*1.8;
          const base=style==="obsidian"?112:146;
          r=base+n1*58+ash*28+grain*20-seam*66;
          g=(style==="obsidian"?116:130)+n1*54+ash*24+grain*18-seam*64;
          b=(style==="obsidian"?136:122)+n1*50+ash*24+grain*16-seam*58;
          h=n1*0.5+n2*0.3+grain*0.2-seam*0.42;
        }else if(style==="desert"){
          // Wind-rippled sandstone dunes and warm ochre pebbles
          const ripple=0.5+0.5*Math.sin((u*3+v*1+n1*1.1)*Math.PI*2);
          r=182+ripple*22+n2*28+grain*18;
          g=156+ripple*18+n2*24+grain*16;
          b=120+ripple*14+n2*18+grain*14;
          h=ripple*0.26+n1*0.42+n2*0.22+grain*0.1;
        }else if(style==="toxic"){
          // Corroded sulfur crust and mottled mineral lichen
          const pit=Math.max(0,0.42-n2)*2.1;
          r=154+n1*52+grain*18-pit*36;
          g=168+n1*54+grain*18-pit*26;
          b=110+n1*36+grain*14-pit*32;
          h=n1*0.48+n2*0.32+grain*0.2-pit*0.35;
        }else if(style==="barren"){
          // Cratered dusty lunar regolith
          const cDist=Math.abs(n1-0.5);
          const crater=Math.max(0,0.16-cDist)*3.2;
          r=152+n2*42+grain*26-crater*45;
          g=154+n2*42+grain*26-crater*45;
          b=160+n2*44+grain*26-crater*42;
          h=n1*0.45+n2*0.35+grain*0.2-crater*0.4;
        }else if(style==="spore"){
          // Velvety alien moss with pale bioluminescent speckles
          const glow=grain>0.98?38:0;
          r=162+n1*46+n2*28+glow;
          g=140+n1*38+n2*24+glow*0.4;
          b=186+n1*48+n2*30+glow;
          h=n1*0.45+n2*0.4+grain*0.15;
        }else{
          // Wind-swept snow ripples with crisp pale-blue crystalline sparkle
          const drift=0.5+0.5*Math.sin((u*4+v*2+n1*0.9)*Math.PI*2);
          const sparkle=grain>0.975?32:0;
          r=188+drift*46+n2*20+sparkle;
          g=202+drift*40+n2*18+sparkle;
          b=218+drift*32+n2*14+sparkle;
          h=drift*0.42+n1*0.36+n2*0.15+grain*0.07;
        }
        hArr[idx]=h;
        d[i]=clamp(Math.round(r),0,255);
        d[i+1]=clamp(Math.round(g),0,255);
        d[i+2]=clamp(Math.round(b),0,255);
        d[i+3]=255;
      }
    }
    ctx.putImageData(img,0,0); diff.update(false);
    diff.wrapU=diff.wrapV=BABYLON.Texture.WRAP_ADDRESSMODE;
    diff.anisotropicFilteringLevel=4;
    const bStyle=planet.texStyle||planet.id;
    const bumpStrength=(bStyle==="volcanic"||bStyle==="obsidian")?4.6:bStyle==="barren"?4.0:(bStyle==="grass"||bStyle==="spore")?3.0:bStyle==="desert"?2.6:2.2;
    const bump=buildNormalFromHeight(hArr,S,bumpStrength,`groundBump-${planet.id}`);
    return {diff,bump};
  }
  function createBasinTextures(kind, seed){
    const S=256;
    const tex=new BABYLON.DynamicTexture(`basinTex-${kind}`,{width:S,height:S},scene,false);
    const ctx=tex.getContext(), img=ctx.createImageData(S,S), d=img.data;
    const hArr=new Float32Array(S*S);
    for(let y=0;y<S;y++){
      const v=y/S;
      for(let x=0;x<S;x++){
        const u=x/S, idx=y*S+x, i=idx*4;
        const n1=tileFbm(u,v,4,4,seed+77);
        const n2=tileFbm(u,v,8,3,seed+211);
        if(kind==="lava"){
          // Dark cooled basalt crust split by bright blazing magma veins
          const ridge=1-Math.abs(n1*2-1);
          const vein=Math.pow(clamp((ridge-0.56)/0.44,0,1),1.6);
          const core=Math.pow(clamp((ridge-0.82)/0.18,0,1),1.4);
          const r=46+vein*209+core*12;
          const g=16+vein*112+core*128;
          const b=10+vein*18+core*110;
          d[i]=clamp(Math.round(r),0,255);d[i+1]=clamp(Math.round(g),0,255);d[i+2]=clamp(Math.round(b),0,255);d[i+3]=255;
          hArr[idx]=1-vein*0.7;
        }else if(kind==="acid"){
          // Bubbling toxic chartreuse pools with darker scum veins
          const ridge=1-Math.abs(n1*2-1);
          const glow=Math.pow(clamp((ridge-0.46)/0.54,0,1),1.4);
          const r=48+glow*135+n2*28;
          const g=72+glow*160+n2*30;
          const b=18+glow*38+n2*14;
          d[i]=clamp(Math.round(r),0,255);d[i+1]=clamp(Math.round(g),0,255);d[i+2]=clamp(Math.round(b),0,255);d[i+3]=255;
          hArr[idx]=0.5+n2*0.3;
        }else{
          // Translucent glacial lake ice with crisp pale fracture lines
          const crack=Math.max(0,0.09-Math.abs(n1*2-1))/0.09;
          const frost=Math.max(0,n2-0.45)*1.5;
          const r=92+frost*95+crack*110;
          const g=162+frost*65+crack*72;
          const b=210+frost*38+crack*38;
          d[i]=clamp(Math.round(r),0,255);d[i+1]=clamp(Math.round(g),0,255);d[i+2]=clamp(Math.round(b),0,255);d[i+3]=255;
          hArr[idx]=n2*0.4-crack*0.65;
        }
      }
    }
    ctx.putImageData(img,0,0); tex.update(false);
    tex.wrapU=tex.wrapV=BABYLON.Texture.WRAP_ADDRESSMODE;
    tex.uScale=tex.vScale=(kind==="lava"||kind==="acid")?42:34;
    tex.anisotropicFilteringLevel=4;
    const bump=kind==="ice"?buildNormalFromHeight(hArr,S,3.2,`basinBump-${kind}`):null;
    if(bump){bump.uScale=bump.vScale=34;}
    return {tex,bump};
  }
  let volFogLayers = [], grassField = { meshes: [], bufs: [], key: "", hidden: false, mat: null };
  // ---- Layered Volumetric Valley Fog Sheets (lightweight atmospheric mist planes) ----
  function createVolumetricFog(p){
    volFogLayers = [];
    const S = 128;
    const tex = new BABYLON.DynamicTexture(`volFogTex-${p.id}`, { width: S, height: S }, scene, false);
    const ctx = tex.getContext(), img = ctx.createImageData(S, S), d = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      const n = tileFbm(u, v, 3, 3, p.seed + 551);
      const rad = Math.hypot(u - 0.5, v - 0.5) * 2;
      const edge = clamp(1 - sstep(0.55, 1.0, rad), 0, 1);
      const a = clamp(sstep(0.28, 0.85, n) * edge * 255, 0, 255);
      const i = (y * S + x) * 4;
      d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(a);
    }
    ctx.putImageData(img, 0, 0); tex.update(false);
    tex.hasAlpha = true;
    const fc = BABYLON.Color3.FromHexString(p.fogColor);
    const vStyle = p.texStyle || p.id;
    if (vStyle === "barren") return; // crisp airless moon has no valley mist
    const baseY = (vStyle === "volcanic" || vStyle === "obsidian") ? -4 : vStyle === "snow" ? -2 : 2;
    const thick = (vStyle === "volcanic" || vStyle === "toxic") ? 0.22 : vStyle === "spore" ? 0.19 : 0.18;
    const layerDefs = [
      { y: baseY, size: 7800, baseA: thick, drift: 0.004 },
      { y: baseY + 14, size: 9600, baseA: thick * 0.65, drift: -0.0028 },
      { y: baseY + 34, size: 12000, baseA: 0.07, drift: 0.0018 }
    ];
    layerDefs.forEach((ld, idx) => {
      const mat = new BABYLON.StandardMaterial(`volFogMat-${p.id}-${idx}`, scene);
      mat.diffuseTexture = tex;
      mat.opacityTexture = tex;
      mat.emissiveColor = fc.scale(vStyle === "volcanic" ? 0.9 : 0.85);
      mat.diffuseColor = fc.scale(0.5);
      mat.specularColor = new BABYLON.Color3(0, 0, 0);
      mat.disableLighting = true;
      mat.backFaceCulling = false;
      mat.alpha = ld.baseA;
      mat.depthWrite = false;
      const plane = BABYLON.MeshBuilder.CreateGround(`vol-fog-${idx}`, { width: ld.size, height: ld.size, subdivisions: 1 }, scene);
      plane.parent = worldRoot;
      plane.position.y = ld.y;
      plane.material = mat;
      plane.isPickable = false;
      plane.renderingGroupId = 0;
      volFogLayers.push({ mesh: plane, mat, baseA: ld.baseA, drift: ld.drift, baseY: ld.y });
    });
  }
  function updateVolumetricFog(dt, spaceT){
    if (!volFogLayers.length) return;
    const envMul = Math.min(1.6, envFogMul());
    const nightDim = 1 - env.night * 0.55;
    const fc = scene.fogColor;
    volFogLayers.forEach((l, i) => {
      const fade = Math.max(0, 1 - spaceT * 1.15);
      l.mesh.setEnabled(fade > 0.01);
      if (fade <= 0.01) return;
      l.mat.alpha = l.baseA * fade * envMul * (0.85 + 0.15 * Math.sin(time * 0.25 + i * 1.7));
      l.mat.emissiveColor.set(fc.r * nightDim, fc.g * nightDim, fc.b * nightDim);
      if (l.mat.diffuseTexture) {
        l.mat.diffuseTexture.uOffset = (l.mat.diffuseTexture.uOffset + l.drift * dt) % 1;
        l.mat.diffuseTexture.vOffset = (l.mat.diffuseTexture.vOffset + l.drift * 0.55 * dt) % 1;
      }
      if (camera) { l.mesh.position.x = camera.position.x; l.mesh.position.z = camera.position.z; }
    });
  }
  // ---- Thousands of Thin-Instanced Curved Grass Tufts (2 draw calls total!) ----
  const GRASS_CELL = 8, GRASS_R = 76, GRASS_CAP_WIDE = 2400, GRASS_CAP_TALL = 1400;
  function makeGrassTuftMesh(name, blades, tall, mat){
    const positions = [], normals = [], colors = [], indices = [];
    let vBase = 0;
    for (let b = 0; b < blades; b++) {
      const a = (b / blades) * Math.PI * 2 + (b % 2) * 0.35;
      const ca = Math.cos(a), sa = Math.sin(a);
      const tx = -sa, tz = ca; // tangent across blade width
      const w = tall ? 0.07 : 0.095;
      const h = tall ? (0.72 + (b % 3) * 0.14) : (0.42 + (b % 2) * 0.12);
      const lean = tall ? 0.22 : 0.28;
      const ox = ca * 0.09, oz = sa * 0.09;
      // 3-segment curved blade tapering to a sharp tip (smooth organic silhouette!)
      const segs = 2;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const curW = w * (1 - t * 0.85);
        const y = t * h;
        const bend = t * t * lean;
        const cx = ox + ca * bend, cz = oz + sa * bend;
        // Root-to-tip ambient occlusion + sun-kissed tip gradient
        const ao = 0.42 + t * 0.72;
        if (s < segs) {
          positions.push(cx - tx * curW, y, cz - tz * curW, cx + tx * curW, y, cz + tz * curW);
          normals.push(0, 1, 0, 0, 1, 0);
          colors.push(ao * 0.9, ao, ao * 0.82, 1, ao * 0.9, ao, ao * 0.82, 1);
          const r0 = vBase + s * 2;
          indices.push(r0, r0 + 1, r0 + 2, r0 + 1, r0 + 3, r0 + 2);
        } else {
          positions.push(cx, y, cz);
          normals.push(0, 1, 0);
          colors.push(1.08, 1.15, 0.88, 1);
        }
      }
      vBase += segs * 2 + 1;
    }
    const vd = new BABYLON.VertexData();
    vd.positions = positions; vd.normals = normals; vd.colors = colors; vd.indices = indices;
    const mesh = new BABYLON.Mesh(name, scene);
    vd.applyToMesh(mesh);
    mesh.parent = worldRoot;
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.alwaysSelectAsActiveMesh = false;
    return mesh;
  }
  function createGrassField(p){
    grassField = { meshes: [], bufs: [], key: "", hidden: false, mat: null, cap: [GRASS_CAP_WIDE, GRASS_CAP_TALL] };
    const gStyle = p.texStyle || p.id;
    const grassPal = {
      grass: ["#5c8c46", "#1d3012"],
      volcanic: ["#6d4e3b", "#1b1008"],
      obsidian: ["#42495c", "#121520"],
      snow: ["#8da59c", "#223034"],
      desert: ["#a88b4e", "#2b210e"],
      toxic: ["#859636", "#232b09"],
      barren: ["#666970", "#181a1e"],
      spore: ["#8d5ec2", "#2f154f"]
    }[gStyle] || ["#5c8c46", "#1d3012"];
    const gm = new BABYLON.StandardMaterial(`grassTuftMat-${p.id}`, scene);
    gm.diffuseColor = BABYLON.Color3.FromHexString(grassPal[0]);
    gm.emissiveColor = BABYLON.Color3.FromHexString(grassPal[1]);
    gm.specularColor = new BABYLON.Color3(0.08, 0.1, 0.06);
    gm.backFaceCulling = false;
    grassField.mat = gm;
    const mWide = makeGrassTuftMesh(`grass-wide-${p.id}`, 5, false, gm);
    const mTall = makeGrassTuftMesh(`grass-tall-${p.id}`, 4, true, gm);
    const bufW = new Float32Array(GRASS_CAP_WIDE * 16);
    const bufT = new Float32Array(GRASS_CAP_TALL * 16);
    mWide.thinInstanceSetBuffer("matrix", bufW, 16, false);
    mTall.thinInstanceSetBuffer("matrix", bufT, 16, false);
    mWide.thinInstanceCount = 0;
    mTall.thinInstanceCount = 0;
    grassField.meshes = [mWide, mTall];
    grassField.bufs = [bufW, bufT];
  }
  function rebuildGrassField(rx, rz){
    if (!grassField.meshes.length) return;
    const p = currentPlanet, basin = p.basin ? (p.basinLevel ?? -10) : -1e9, gStyle = p.texStyle || p.id;
    if (gStyle === "barren") { grassField.meshes[0].thinInstanceCount = 0; grassField.meshes[1].thinInstanceCount = 0; return; }
    const perCell = (gStyle === "grass" || gStyle === "spore") ? 7 : gStyle === "snow" ? 3 : 2;
    const c0x = Math.floor(rx / GRASS_CELL), c0z = Math.floor(rz / GRASS_CELL), span = Math.ceil(GRASS_R / GRASS_CELL);
    let cW = 0, cT = 0;
    const bufW = grassField.bufs[0], bufT = grassField.bufs[1], w = {};
    for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) {
      const cx = c0x + i, cz = c0z + j, wx = cx * GRASS_CELL, wz = cz * GRASS_CELL;
      const ddx = wx + GRASS_CELL * 0.5 - rx, ddz = wz + GRASS_CELL * 0.5 - rz;
      const d2 = ddx * ddx + ddz * ddz;
      if (d2 > GRASS_R * GRASS_R) continue;
      const dist = Math.sqrt(d2);
      const edgeFade = clamp(1 - sstep(GRASS_R * 0.65, GRASS_R, dist), 0, 1);
      if (edgeFade < 0.08) continue;
      const rng = seeded((hash2(cx, cz, p.seed + 1313) * 4294967296) >>> 0);
      regionWeights(p, wx, wz, w);
      const patch = sstep(0.28, 0.72, fbm(wx / 62, wz / 62, p.seed + 1414, 2));
      const dens = (w.plains * 1.1 + w.hills * 0.85 + w.valley * ((gStyle === "grass" || gStyle === "spore") ? 1.15 : 0.1) + w.plateau * 0.55 + w.mountain * 0.15) * (0.25 + 0.85 * patch);
      const n = Math.floor(dens * perCell + rng() * 0.9);
      for (let k = 0; k < n; k++) {
        const x = wx + rng() * GRASS_CELL, z = wz + rng() * GRASS_CELL;
        const r1 = rng(), r2 = rng(), r3 = rng();
        if (Math.hypot(x - 13, z + 12) < 6.5) continue;
        const h = heightAt(x, z);
        if (h < basin + 0.35 || (gStyle === "snow" && h > 56)) continue;
        const nrm = terrainNormalAt(x, z);
        if (1 - nrm.y > 0.28) continue; // keep steep rocky cliffs bare
        const sc = (0.72 + r1 * 0.68) * edgeFade;
        groundQuat(nrm, 0.45, r2 * Math.PI * 2, _pQ);
        _pS.set(sc * (0.85 + r3 * 0.35), sc * (0.8 + r1 * 0.45), sc * (0.85 + r3 * 0.35));
        _pP.set(x, h - 0.05, z);
        BABYLON.Matrix.ComposeToRef(_pS, _pQ, _pP, _pM);
        if (r3 < 0.62 && cW < GRASS_CAP_WIDE) { _pM.copyToArray(bufW, cW * 16); cW++; }
        else if (cT < GRASS_CAP_TALL) { _pM.copyToArray(bufT, cT * 16); cT++; }
      }
    }
    grassField.meshes[0].thinInstanceCount = cW;
    grassField.meshes[1].thinInstanceCount = cT;
    if (cW) grassField.meshes[0].thinInstanceBufferUpdated("matrix");
    if (cT) grassField.meshes[1].thinInstanceBufferUpdated("matrix");
  }
  function updateGrassField(){
    if (fac.inside || !grassField.meshes.length || !playerRoot) return;
    const ref = state.flying && shipRoot ? shipRoot.position : playerRoot.position;
    const alt = ref.y - heightAt(ref.x, ref.z);
    if (state.flying && alt > 68) {
      if (!grassField.hidden) {
        grassField.meshes.forEach(m => { m.thinInstanceCount = 0; });
        grassField.hidden = true; grassField.key = "";
      }
      return;
    }
    const key = `${Math.floor(ref.x / GRASS_CELL)},${Math.floor(ref.z / GRASS_CELL)}`;
    if (key !== grassField.key) {
      grassField.key = key; grassField.hidden = false;
      rebuildGrassField(ref.x, ref.z);
    }
  }
  function createTerrain(){
    const size=WORLD_SIZE, n=TERRAIN_RES, positions=[], indices=[], normals=[], uvs=[], colors=[];
    const grid=new Float32Array((n+1)*(n+1));
    for(let iz=0;iz<=n;iz++) for(let ix=0;ix<=n;ix++){
      const x=(ix/n-.5)*size, z=(iz/n-.5)*size;
      const h=currentPlanet.heightFn(x,z);
      grid[iz*(n+1)+ix]=h;
      positions.push(x,h,z); uvs.push(ix/n*85,iz/n*85);
      if(ix<n&&iz<n){const a=iz*(n+1)+ix,b=a+1,c=a+n+1,d=c+1;indices.push(a,b,c,b,d,c);}
    }
    // Smooth displacement pass: relax sharp grid kinks on gentle slopes while preserving cliff edges
    const smoothH=new Float32Array(grid);
    for(let iz=1;iz<n;iz++) for(let ix=1;ix<n;ix++){
      const idx=iz*(n+1)+ix, c=grid[idx];
      const avg=(grid[idx-1]+grid[idx+1]+grid[idx-(n+1)]+grid[idx+(n+1)])*0.25;
      const diff=Math.abs(avg-c);
      const k=diff<4.5?0.26:0.06; // stronger smoothing on rolling hills, keeps plateau rims crisp
      smoothH[idx]=c+(avg-c)*k;
    }
    grid.set(smoothH);
    for(let i=0;i<=n*n+2*n;i++) positions[i*3+1]=grid[i];
    BABYLON.VertexData.ComputeNormals(positions,indices,normals);
    // Multi-biome texture splatting weights baked into vertex colors (grass, rock, snow, lava shorelines)
    const p=currentPlanet, tStyle=p.texStyle||p.id, mix=(a,b,t)=>a+(b-a)*t;
    const PALETTES={
      grass: {low:[0.26,0.40,0.28], mid:[0.42,0.64,0.38], alt:[0.60,0.66,0.40], cliff:[0.46,0.45,0.39], peak:[0.86,0.91,0.92], plain:[0.45,0.68,0.36], plat:[0.54,0.58,0.42], rim:[0.34,0.36,0.30], snow:46},
      volcanic: {low:[0.48,0.18,0.08], mid:[0.32,0.21,0.17], alt:[0.46,0.28,0.20], cliff:[0.20,0.15,0.14], peak:[0.54,0.38,0.30], plain:[0.40,0.32,0.28], plat:[0.26,0.17,0.14], rim:[0.92,0.36,0.12], snow:999},
      snow: {low:[0.48,0.68,0.84], mid:[0.74,0.84,0.92], alt:[0.62,0.76,0.88], cliff:[0.38,0.52,0.68], peak:[0.96,0.98,1.00], plain:[0.88,0.93,0.98], plat:[0.64,0.79,0.92], rim:[0.56,0.76,0.90], snow:12},
      desert: {low:[0.58,0.34,0.18], mid:[0.76,0.54,0.32], alt:[0.86,0.66,0.42], cliff:[0.52,0.30,0.18], peak:[0.88,0.72,0.54], plain:[0.82,0.62,0.38], plat:[0.66,0.40,0.22], rim:[0.60,0.38,0.22], snow:999},
      toxic: {low:[0.44,0.56,0.14], mid:[0.42,0.48,0.22], alt:[0.54,0.58,0.24], cliff:[0.28,0.30,0.18], peak:[0.64,0.68,0.34], plain:[0.48,0.52,0.26], plat:[0.34,0.38,0.20], rim:[0.76,0.92,0.24], snow:999},
      barren: {low:[0.28,0.30,0.34], mid:[0.48,0.50,0.54], alt:[0.60,0.62,0.66], cliff:[0.30,0.31,0.35], peak:[0.76,0.78,0.82], plain:[0.54,0.56,0.60], plat:[0.42,0.44,0.48], rim:[0.38,0.40,0.44], snow:999},
      spore: {low:[0.28,0.18,0.46], mid:[0.44,0.30,0.64], alt:[0.62,0.42,0.76], cliff:[0.30,0.24,0.42], peak:[0.84,0.76,0.98], plain:[0.52,0.36,0.70], plat:[0.36,0.26,0.54], rim:[0.74,0.48,0.92], snow:52},
      obsidian: {low:[0.24,0.16,0.28], mid:[0.18,0.20,0.27], alt:[0.26,0.30,0.40], cliff:[0.10,0.11,0.16], peak:[0.40,0.48,0.62], plain:[0.22,0.25,0.34], plat:[0.14,0.16,0.22], rim:[0.95,0.42,0.18], snow:999}
    };
    const palette=PALETTES[tStyle]||PALETTES.grass;
    const rw={};
    for(let i=0;i<(n+1)*(n+1);i++){
      const x=positions[i*3], h=positions[i*3+1], z=positions[i*3+2];
      const ny=Math.abs(normals[i*3+1]);
      const slope=clamp((1-ny)*4.4,0,1);
      const macro=clamp(0.5+0.32*Math.sin(x*0.0042+z*0.0029)+0.18*Math.cos(x*0.0085-z*0.0071),0,1);
      let r=mix(palette.mid[0],palette.alt[0],macro);
      let g=mix(palette.mid[1],palette.alt[1],macro);
      let b=mix(palette.mid[2],palette.alt[2],macro);
      regionWeights(p,x,z,rw);
      r=mix(r,palette.plain[0],rw.plains*0.58);g=mix(g,palette.plain[1],rw.plains*0.58);b=mix(b,palette.plain[2],rw.plains*0.58);
      r=mix(r,palette.plat[0],rw.plateau*0.62);g=mix(g,palette.plat[1],rw.plateau*0.62);b=mix(b,palette.plat[2],rw.plateau*0.62);
      const lowT=clamp(Math.max((0-h)/16,rw.valley*0.62),0,1);
      r=mix(r,palette.low[0],lowT*0.72);g=mix(g,palette.low[1],lowT*0.72);b=mix(b,palette.low[2],lowT*0.72);
      // Warm glowing ember rim along IGNIS lava shorelines / mossy shoreline / glacial ice edge
      if(p.basin){
        const bLvl=p.basinLevel??-10;
        const rimT=clamp(1-Math.abs(h-bLvl)/5.5,0,1);
        const rimK=p.basin==="lava"?0.68:p.basin==="acid"?0.62:0.45;
        r=mix(r,palette.rim[0],rimT*rimK);
        g=mix(g,palette.rim[1],rimT*rimK);
        b=mix(b,palette.rim[2],rimT*rimK);
      }
      // Alpine snow / frost caps on high mountain ridges
      const snowStart=palette.snow??999;
      const peakT=clamp((h-snowStart)/32,0,1)*(1-slope*0.55);
      r=mix(r,palette.peak[0],peakT*0.85);g=mix(g,palette.peak[1],peakT*0.85);b=mix(b,palette.peak[2],peakT*0.85);
      // Exposed rock strata on steep cliffs & slopes
      const cliffT=clamp((slope-0.16)/0.44,0,1);
      r=mix(r,palette.cliff[0],cliffT*0.92);g=mix(g,palette.cliff[1],cliffT*0.92);b=mix(b,palette.cliff[2],cliffT*0.92);
      colors.push(r,g,b,1);
    }
    const vd=new BABYLON.VertexData(); vd.positions=positions;vd.indices=indices;vd.normals=normals;vd.uvs=uvs;vd.colors=colors;
    terrain=new BABYLON.Mesh("planet-terrain",scene);vd.applyToMesh(terrain);
    terrainGrid={planetId:currentPlanet.id,n,size,h:grid};
    terrain.parent=worldRoot;
    const {diff,bump}=createBiomeTextures(p);
    materials.ground.diffuseColor=new BABYLON.Color3(1,1,1);
    materials.ground.diffuseTexture=diff;
    materials.ground.bumpTexture=bump;
    materials.ground.bumpTexture.level=(tStyle==="volcanic"||tStyle==="obsidian")?0.95:tStyle==="barren"?0.88:tStyle==="grass"?0.72:0.58;
    materials.ground.specularColor=tStyle==="snow"?new BABYLON.Color3(0.32,0.38,0.44):tStyle==="obsidian"?new BABYLON.Color3(0.36,0.42,0.54):tStyle==="volcanic"?new BABYLON.Color3(0.18,0.12,0.10):new BABYLON.Color3(0.06,0.08,0.06);
    terrain.material=materials.ground;
    terrain.material.backFaceCulling=false;
    terrain.checkCollisions=true;terrain.isPickable=true;
    terrain.freezeWorldMatrix();

    basinMat=null;basinMesh=null;
    if(currentPlanet.basin==="lava"){
      const lava=BABYLON.MeshBuilder.CreateGround("lava-basin",{width:size,height:size},scene);
      lava.parent=worldRoot;lava.position.y=currentPlanet.basinLevel??-10.5;lava.isPickable=false;
      const {tex}=createBasinTextures("lava",p.seed);
      basinMat=new BABYLON.StandardMaterial("lavaMat",scene);
      basinMat.diffuseTexture=tex;
      basinMat.emissiveTexture=tex;
      basinMat.diffuseColor=new BABYLON.Color3(0.25,0.12,0.08);
      basinMat.emissiveColor=new BABYLON.Color3(0.05,0.01,0);
      basinMat.specularColor=new BABYLON.Color3(0.45,0.22,0.1);
      lava.material=basinMat;
      lava.freezeWorldMatrix();
      basinMesh=lava;
    }else if(currentPlanet.basin==="acid"){
      const acid=BABYLON.MeshBuilder.CreateGround("acid-basin",{width:size,height:size},scene);
      acid.parent=worldRoot;acid.position.y=currentPlanet.basinLevel??-9.8;acid.isPickable=false;
      const {tex}=createBasinTextures("acid",p.seed);
      basinMat=new BABYLON.StandardMaterial("acidMat",scene);
      basinMat.diffuseTexture=tex;
      basinMat.emissiveTexture=tex;
      basinMat.diffuseColor=new BABYLON.Color3(0.45,0.62,0.12);
      basinMat.emissiveColor=new BABYLON.Color3(0.08,0.14,0.02);
      basinMat.specularColor=new BABYLON.Color3(0.65,0.85,0.22);
      basinMat.alpha=0.92;
      acid.material=basinMat;
      acid.freezeWorldMatrix();
      basinMesh=acid;
    }else if(currentPlanet.basin==="ice"){
      const ice=BABYLON.MeshBuilder.CreateGround("ice-basin",{width:size,height:size},scene);
      ice.parent=worldRoot;ice.position.y=currentPlanet.basinLevel??-9.5;ice.isPickable=false;
      const {tex,bump}=createBasinTextures("ice",p.seed);
      basinMat=new BABYLON.StandardMaterial("iceMat",scene);
      basinMat.diffuseTexture=tex;
      basinMat.bumpTexture=bump;
      basinMat.bumpTexture.level=0.7;
      basinMat.diffuseColor=new BABYLON.Color3(1,1,1);
      basinMat.emissiveColor=new BABYLON.Color3(0.08,0.22,0.34);
      basinMat.specularColor=new BABYLON.Color3(0.85,0.92,1);
      basinMat.specularPower=48;
      basinMat.alpha=0.86;
      ice.material=basinMat;
      ice.freezeWorldMatrix();
      basinMesh=ice;
    }
    createVolumetricFog(p);
    createGrassField(p);
  }
  function loadPlanet(index, initial=false, keepFlying=false){
    const p=PLANETS[index];if(!p)return;
    facUnload(); // the old world's facility interior goes with it
    resetShipOps(keepFlying?{engine:"RUNNING",hatch:"CLOSED",bootT:SHIP_OPS.boot}:{});
    const token=++planetLoadToken;
    currentPlanet=p;state.planetIndex=index;state.visitedPlanets.add(p.id);
    rand=seeded(p.seed);
    lockedPlanetTarget=null;
    shipPhys.hardLock=null;shipPhys.lock=null;shipPhys.lead=null;shipPhys.tracking=false;
    if(!keepFlying&&state.flying){
      state.flying=false;state.flightSpeed=0;
      $("flightHud").classList.remove("active");
      // The warp puts the explorer on foot: leave the ship the same way finishDisembark() does
      scanner.docked=false;scanner.on=scanner.battery>0;
      shipPhys.autoLanding=false;shipPhys.autoDescent=false;shipPhys.touchdownTimer=-1;
      shipPhys.boosting=false;shipPhys.braking=false;
      setPlayerBodyVisible(!camState.fpMode);
      if(fpWeaponRig)fpWeaponRig.setEnabled(camState.fpMode&&!state.dead);
    }
    // Dispose the old world WITHOUT cascading material disposal: GLB instances share materials
    // with the cached asset containers (and fallback meshes use global materials like bark),
    // so only materials created by the previous planet load are disposed explicitly.
    clearCombatEntities();
    terrainGrid=null;
    if(worldRoot){worldRoot.dispose(false,false);}
    planetOwnedMaterials.forEach(m=>{if(!m.isDisposed?.())m.dispose(false,true);});
    planetOwnedMaterials=[];
    const materialsBefore=new Set(scene.materials);
    worldRoot=new BABYLON.TransformNode(`world-${p.id}`,scene);
    flora=[];fauna=[];resources=shipRoot?[shipRoot]:[];
    state.target=null;

    // Atmosphere & lighting
    const cc=BABYLON.Color3.FromHexString(p.clearColor);
    scene.clearColor=new BABYLON.Color4(cc.r,cc.g,cc.b,1);
    scene.fogColor=BABYLON.Color3.FromHexString(p.fogColor);
    scene.fogDensity=p.fogDensity;
    hemi.intensity=p.hemiIntensity;
    hemi.groundColor=BABYLON.Color3.FromHexString(p.hemiGround);
    sun.diffuse=BABYLON.Color3.FromHexString(p.sunColor);
    sun.intensity=p.sunIntensity;

    // Planet biome materials
    materials.ground=mat("ground-"+p.id,p.ground);
    materials.ground2=mat("rock-"+p.id,p.rock);
    materials.crystal=mat("crystal-"+p.id,p.crystal,p.crystalEmissive,0.3);
    materials.plant=mat("plant-"+p.id,p.floraColor,p.floraEmissive);
    materials.flower=mat("bloom-"+p.id,p.bloomColor,p.bloomEmissive,0.5);
    materials.creature=mat("creature-"+p.id,p.creature);

    // Deep-space Milky Way cosmos skybox (rich velvet black with subtle cosmic band)
    spaceDome=BABYLON.MeshBuilder.CreateSphere("milkyway-space",{diameter:32000,segments:28},scene);
    spaceDome.parent=worldRoot;
    const mwMat=new BABYLON.StandardMaterial("milkywayMat-"+p.id,scene);
    mwMat.backFaceCulling=false;mwMat.disableLighting=true;mwMat.fogEnabled=false;
    mwMat.diffuseColor=new BABYLON.Color3(0,0,0);
    mwMat.specularColor=new BABYLON.Color3(0,0,0);
    const mwTex=new BABYLON.Texture(TEX_BASE+"2k_stars_milky_way.jpg",scene);
    mwTex.level=0.85;
    mwMat.emissiveTexture=mwTex;
    mwMat.emissiveColor=new BABYLON.Color3(0,0,0);
    spaceDome.material=mwMat;spaceDome.isPickable=false;

    // Planetary atmosphere gradient sky dome (fades smoothly to transparent as ship climbs to space!)
    atmoDome=BABYLON.MeshBuilder.CreateSphere("atmosphere",{diameter:26000,segments:24},scene);
    atmoDome.parent=worldRoot;
    atmoMat=new BABYLON.StandardMaterial("skyMat-"+p.id,scene);
    atmoMat.backFaceCulling=false;atmoMat.disableLighting=true;atmoMat.fogEnabled=false;
    atmoMat.emissiveTexture=createSkyTexture(p.skyTop,p.skyMid,p.skyHorizon,p.id);
    atmoMat.alpha=1.0;
    atmoDome.material=atmoMat;atmoDome.isPickable=false;

    // Dense 360-degree twinkling deep-space starfield (brightens dramatically in orbit/space)
    spaceStarMat=new BABYLON.StandardMaterial("starMat-"+p.id,scene);
    spaceStarMat.emissiveColor=new BABYLON.Color3(0.95,0.97,1.0);
    spaceStarMat.disableLighting=true;spaceStarMat.fogEnabled=false;spaceStarMat.alpha=0.12;
    for(let i=0;i<360;i++){
      const a=rand()*Math.PI*2;
      const phi=Math.acos(1-2*rand());
      const r=5200+rand()*1800;
      const star=BABYLON.MeshBuilder.CreateSphere("space-star",{diameter:rand()*14+6,segments:4},scene);
      star.parent=worldRoot;
      star.position.set(Math.sin(phi)*Math.cos(a)*r,Math.cos(phi)*r,Math.sin(phi)*Math.sin(a)*r);
      star.material=spaceStarMat;star.isPickable=false;
    }

    // Blazing central Sun colored & scaled for the active star system
    const sysInfo=systemById(p.systemId);
    state.systemId=sysInfo.id;
    state.visitedSystems.add(sysInfo.id);
    solarGroup=new BABYLON.TransformNode("central-sun",scene);
    solarGroup.parent=worldRoot;
    solarGroup.position.set(0,1450,-7200);
    const sunSphere=BABYLON.MeshBuilder.CreateSphere("sun-core",{diameter:920*(sysInfo.sunScale||1),segments:36},scene);
    sunSphere.parent=solarGroup;sunSphere.isPickable=false;
    const sunCoreMat=new BABYLON.StandardMaterial("sunCoreMat-"+p.id,scene);
    const sunTex=new BABYLON.Texture(TEX_BASE+"2k_sun.jpg",scene);
    sunCoreMat.emissiveTexture=sunTex;sunCoreMat.diffuseTexture=sunTex;
    sunCoreMat.emissiveColor=new BABYLON.Color3(sysInfo.sunTint[0],sysInfo.sunTint[1],sysInfo.sunTint[2]);
    sunCoreMat.disableLighting=true;sunCoreMat.fogEnabled=false;
    sunSphere.material=sunCoreMat;
    solarCoronaMats=[];
    sysInfo.corona.forEach((layer,idx)=>{
      const shell=BABYLON.MeshBuilder.CreateSphere(`sun-corona-${idx}`,{diameter:layer.d*(sysInfo.sunScale||1),segments:20},scene);
      shell.parent=solarGroup;shell.isPickable=false;
      const cm=new BABYLON.StandardMaterial(`coronaMat-${p.id}-${idx}`,scene);
      cm.emissiveColor=new BABYLON.Color3(layer.c[0],layer.c[1],layer.c[2]);
      cm.disableLighting=true;cm.fogEnabled=false;cm.alpha=layer.a;
      shell.material=cm;solarCoronaMats.push({mat:cm,base:layer.a});
    });

    // Orbital asteroid belt floating gently in upper orbit/space (ALT 210–420 M)
    orbitalAsteroids=[];
    const astMat=mat("asteroid-"+p.id,"#585c63","#181c22",0.95);
    for(let i=0;i<36;i++){
      const a=rand()*Math.PI*2,r=90+rand()*520;
      const rock=BABYLON.MeshBuilder.CreateIcoSphere(`orbital-asteroid-${i}`,{radius:3+rand()*7,subdivisions:1},scene);
      rock.parent=worldRoot;
      rock.position.set(Math.cos(a)*r,215+rand()*200,Math.sin(a)*r);
      rock.scaling.set(0.8+rand()*0.7,0.6+rand()*0.6,0.8+rand()*0.7);
      rock.rotation.set(rand()*3,rand()*3,rand()*3);
      rock.material=astMat;rock.isPickable=false;
      orbitalAsteroids.push({mesh:rock,spin:(rand()-0.5)*0.4});
    }
    spaceZone="surface";

    // Curved home-planet globe revealed beneath the ship when exiting into orbit/space
    surfacePropsHidden=false;homeGlobeAnchor=null;
    homeGlobe=BABYLON.MeshBuilder.CreateSphere(`homeGlobe-${p.id}`,{diameter:HOME_GLOBE_R*2,segments:64},scene);
    homeGlobe.parent=worldRoot;
    homeGlobe.position.set(0,-HOME_GLOBE_R-260,0);
    homeGlobe.isPickable=false;
    homeGlobeMat=new BABYLON.StandardMaterial(`homeGlobeMat-${p.id}`,scene);
    const hgTex=new BABYLON.Texture(p.planetTex,scene);
    hgTex.level=1.2;
    homeGlobeMat.diffuseTexture=hgTex;
    homeGlobeMat.emissiveTexture=hgTex;
    homeGlobeMat.emissiveColor=new BABYLON.Color3(0,0,0); // keep crisp real 2K planet detail
    homeGlobeMat.disableLighting=true;
    homeGlobeMat.specularColor=new BABYLON.Color3(0,0,0);
    homeGlobeMat.fogEnabled=false;
    homeGlobeMat.alpha=0;
    homeGlobe.material=homeGlobeMat;
    // Inner glowing atmospheric limb tracing the curved horizon
    const hAtmo=BABYLON.MeshBuilder.CreateSphere(`homeAtmo-${p.id}`,{diameter:HOME_GLOBE_R*2*1.032,segments:48},scene);
    hAtmo.parent=homeGlobe;hAtmo.isPickable=false;
    homeAtmoMat=new BABYLON.StandardMaterial(`homeAtmoMat-${p.id}`,scene);
    homeAtmoMat.emissiveColor=BABYLON.Color3.FromHexString(p.skyHorizon||p.starColor||"#8ed8ff");
    homeAtmoMat.diffuseColor=new BABYLON.Color3(0,0,0);
    homeAtmoMat.disableLighting=true;homeAtmoMat.fogEnabled=false;homeAtmoMat.alpha=0;
    homeAtmoMat.backFaceCulling=false;
    hAtmo.material=homeAtmoMat;
    // Outer soft atmospheric halo in deep space
    const hHalo=BABYLON.MeshBuilder.CreateSphere(`homeHalo-${p.id}`,{diameter:HOME_GLOBE_R*2*1.078,segments:36},scene);
    hHalo.parent=homeGlobe;hHalo.isPickable=false;
    homeHaloMat=new BABYLON.StandardMaterial(`homeHaloMat-${p.id}`,scene);
    homeHaloMat.emissiveColor=BABYLON.Color3.FromHexString(p.starColor||p.skyHorizon||"#9be5ff");
    homeHaloMat.diffuseColor=new BABYLON.Color3(0,0,0);
    homeHaloMat.disableLighting=true;homeHaloMat.fogEnabled=false;homeHaloMat.alpha=0;
    hHalo.material=homeHaloMat;
    homeRingMat=null;
    if(p.ring){
      const hRing=BABYLON.MeshBuilder.CreateTorus(`homeRing-${p.id}`,{diameter:HOME_GLOBE_R*3.6,thickness:210,tessellation:72},scene);
      hRing.parent=homeGlobe;hRing.scaling.y=0.035;hRing.rotation.x=0.22;hRing.rotation.z=0.18;hRing.isPickable=false;
      homeRingMat=new BABYLON.StandardMaterial(`homeRingMat-${p.id}`,scene);
      homeRingMat.diffuseColor=new BABYLON.Color3(0.65,0.85,1.0);
      homeRingMat.emissiveColor=new BABYLON.Color3(0.32,0.58,0.86);
      homeRingMat.fogEnabled=false;homeRingMat.alpha=0;
      hRing.material=homeRingMat;
    }
    homeGlobe.setEnabled(false);

    createSkyPlanets();
    createTerrain();
    buildSurfaceProps(token); // forests, boulder fields, mineral veins, herds (models stream in below)
    buildPOIs(token); // wrecks, fuel facilities (Lysara), cargo pods, orbital stations
    // Everything created synchronously above belongs to this planet and is disposed on the next load.
    planetOwnedMaterials=scene.materials.filter(m=>!materialsBefore.has(m));


    // Place explorer & parked ship cleanly (or stay airborne if warped by ship)
    if(keepFlying&&shipRoot){
      state.flying=true;
      state.flightSpeed=0.28;
      shipPhys.vel.set(0,0,-16);
      shipPhys.yawVel=0;shipPhys.pitchVel=0;shipPhys.rollVel=0;
      warpCooldown=2.5;
      if(playerRoot)playerRoot.setEnabled(false);
      shipRoot.position.set(0,heightAt(0,0)+22,12);
      shipRoot.rotation.set(0.08,Math.PI,0);
      camState.shipYawOffset=0;camState.shipPitch=0.16;camState.shipRadius=15.5;
      $("flightHud").classList.add("active");
      $("flightPrompt").classList.remove("active");
      $("scannerHint").textContent=`Orbital entry into ${p.name}. Descend or press F to land.`;
    }else{
      shipPhys.vel.set(0,0,0);
      shipPhys.yawVel=0;shipPhys.pitchVel=0;shipPhys.rollVel=0;
      if(playerRoot){
        playerRoot.setEnabled(true);
        playerRoot.position.set(0,walkHeight(0,0),0);
        playerPhys.vy=0;playerPhys.knock.set(0,0,0);
        playerRoot.rotation.y=Math.PI;
        camState.yaw=Math.PI;camState.pitch=0.16;camState.radius=8.5;
        setPlayerAnim("idle",true);
      }
      if(shipRoot)parkShip(13,-12,-.65);
    }
    spawnTimer=14; // grace period after arriving
    shipPhys.pulseTarget=null;
    if(gpsPlanetIndex===index)gpsPlanetIndex=null; // reached it (a target in another star system stays set)
    clearWaypoint(true);
    if(landingPad)landingPad.setEnabled(false);
    if(dustRing)dustRing.setEnabled(false);
    updatePlanetHUD();
    updateCamera(0);
    if(!initial)toast(keepFlying?`ORBITAL ENTRY — ${p.name}`:`WARPED TO ${p.name} — ${p.type}`);
  }
  function updatePlanetHUD(){
    const p=currentPlanet;
    const idx=String(state.planetIndex+1).padStart(2,"0");
    if($("sectorReadout"))$("sectorReadout").textContent=p.sector;
    if($("planetIndex"))$("planetIndex").textContent=idx;
    if($("planetName"))$("planetName").textContent=p.name;
    if($("planetType"))$("planetType").textContent=p.type;
    if($("planetGravity"))$("planetGravity").textContent=p.gravity;
    if($("planetAtmo"))$("planetAtmo").textContent=p.atmosphere;
    if($("planetWeather"))$("planetWeather").textContent=p.weather;
    if($("mineralCount"))$("mineralCount").textContent=`${resources.filter(x=>x.metadata?.collectible).length} deposits nearby`;
    if($("floraCount")){
      const n=state.discoveries.filter(d=>d.kind==="flora"&&d.planet===p.name).length;
      $("floraCount").textContent=n?`${n} species catalogued`:"Uncatalogued";
    }
  }
  function setPlayerAnim(name, force=false){
    const ag=playerAnims[name];
    if(!ag)return;
    if(!force&&currentAnim===name&&ag.isPlaying)return;
    Object.entries(playerAnims).forEach(([k,other])=>{
      if(other&&k!==name){
        other.stop();
        other.weight=0;
      }
    });
    ag.weight=1;
    ag.stop();
    ag.reset();
    ag.start(true,name==="run"?1.15:1.0,ag.from,ag.to,false);
    currentAnim=name;
  }
  function createPlayer(){
    playerRoot=new BABYLON.TransformNode("explorer-root",scene);

    // Procedural fallback remains visible if the remote character GLB cannot load.
    const fallback=new BABYLON.TransformNode("explorer fallback model",scene);
    fallback.parent=playerRoot;
    playerBodyNodes=[fallback];
    player=BABYLON.MeshBuilder.CreateCapsule("explorer",{height:2.1,radius:.48},scene);
    player.parent=fallback;player.position.y=1.05;player.material=materials.player;
    const torso=BABYLON.MeshBuilder.CreateBox("suit chest",{width:.82,height:.8,depth:.48},scene);
    torso.parent=fallback;torso.position.y=1.18;torso.material=materials.dark;
    const helmet=BABYLON.MeshBuilder.CreateSphere("helmet",{diameter: .72,segments:12},scene);
    helmet.parent=fallback;helmet.position.y=1.95;helmet.material=materials.glow;
    const pack=BABYLON.MeshBuilder.CreateBox("life support",{width:.58,height:.85,depth:.32},scene);
    pack.parent=fallback;pack.position.set(0,1.2,-.38);pack.material=materials.dark;

    // Animated sci-fi armored explorer (Vanguard Soldier GLB from Three.js examples via jsDelivr).
    const charUrl="https://cdn.jsdelivr.net/gh/mrdoob/three.js@d1ed6a8be759a754749c169d9df7eebde4713462/examples/models/gltf/Soldier.glb";
    BABYLON.SceneLoader.ImportMeshAsync(null,"",charUrl,scene,undefined,".glb").then(result=>{
      const modelRoot=new BABYLON.TransformNode("explorer imported GLB",scene);
      modelRoot.parent=playerRoot;
      result.meshes.forEach(mesh=>{
        if(!mesh.parent) mesh.parent=modelRoot;
      });
      modelRoot.scaling.setAll(1.18);
      modelRoot.rotation.y=Math.PI;
      result.animationGroups.forEach(ag=>{
        ag.stop();
        const key=ag.name.toLowerCase();
        if(key.includes("tpose")||key.includes("t-pose")||key.includes("t_pose")){
          ag.dispose();
        }else if(key.includes("idle")){
          playerAnims.idle=ag;
        }else if(key.includes("walk")){
          playerAnims.walk=ag;
        }else if(key.includes("run")){
          playerAnims.run=ag;
        }
      });
      fallback.setEnabled(false);
      playerBodyNodes=[modelRoot];
      modelRoot.setEnabled(!camState.fpMode&&!state.flying);
      setPlayerAnim("idle",true);
      const hand=(result.transformNodes||[]).find(t=>/righthand$/i.test(t.name.replace(/[^a-z]/gi,"")));
      if(hand)attachGunToHand(hand);
      toast("EXPLORER CHARACTER ONLINE");
    }).catch(err=>{
      console.warn("Remote character GLB unavailable; using procedural fallback.",err);
    });

    playerRoot.position.set(0,heightAt(0,0),0);
    playerRoot.rotation.y=Math.PI;
    playerRoot.checkCollisions=true;
    playerRoot.ellipsoid=new BABYLON.Vector3(.5,1,.5);
  }
  function createCrystal(x,z){
    const root=new BABYLON.TransformNode("mineral-deposit",scene);
    root.parent=worldRoot;root.position.set(x,footprintMin(x,z,0.7)-0.15,z);
    alignToGround(root,x,z,0.55,0);
    const shards=[];
    for(let j=0;j<3;j++){
      const c=BABYLON.MeshBuilder.CreatePolyhedron("mineral shard",{type:1,size:1},scene);
      c.scaling.set(.35+rand()*.35,1+rand()*1.2,.35+rand()*.35);
      c.position.set((rand()-.5)*.8,c.scaling.y*.55,(rand()-.5)*.8);c.rotation.z=(rand()-.5)*.35;
      shards.push(c);
    }
    const merged=BABYLON.Mesh.MergeMeshes(shards,true,true);
    if(merged){merged.parent=root;merged.material=materials.crystal;merged.isPickable=false;}
    root.metadata={kind:"mineral",name:currentPlanet.mineralName,scanned:false,collectible:true};
    const col=addCollider(x,z,0.78,root.position.y+2.2);
    root.onDisposeObservable.add(()=>{col.dead=true;});
    resources.push(root);
  }
  function createCreature(x,z){
    const root=new BABYLON.TransformNode("planet-fauna",scene);
    root.parent=worldRoot;root.position.set(x,walkHeight(x,z),z);
    const parts=[],eyes=[];
    const body=BABYLON.MeshBuilder.CreateSphere("grazer body",{diameter:1.2,segments:10},scene);
    body.scaling.set(1.1,.7,.8);body.position.y=.85;parts.push(body);
    const head=BABYLON.MeshBuilder.CreateSphere("grazer head",{diameter:.58,segments:8},scene);
    head.position.set(0,1.1,.65);parts.push(head);
    for(let k of [-1,1]){
      const eye=BABYLON.MeshBuilder.CreateSphere("eye",{diameter:.12,segments:6},scene);eye.position.set(k*.2,1.2,.9);eyes.push(eye);
      for(let j=0;j<2;j++){const leg=BABYLON.MeshBuilder.CreateCylinder("limb",{height:.65,diameter:.12},scene);leg.position.set(k*.36,.36,(j-.5)*.6);leg.rotation.z=k*.12;parts.push(leg);}
    }
    const bm=BABYLON.Mesh.MergeMeshes(parts,true,true);if(bm){bm.parent=root;bm.material=materials.creature;bm.isPickable=false;}
    const em=BABYLON.Mesh.MergeMeshes(eyes,true,true);if(em){em.parent=root;em.material=materials.eye;em.isPickable=false;}
    root.metadata={kind:"fauna",name:currentPlanet.faunaName,scanned:false};fauna.push(root);
  }
  function createShip(){
    shipRoot=new BABYLON.TransformNode("ranger ship",scene);
    shipRoot.position.set(13,heightAt(13,-12)+1.45,-12);
    shipRoot.rotation.y=-.65;
    shipRoot.metadata={kind:"ship",name:"Ranger-class Surveyor"};
    resources.push(shipRoot);

    // Procedural fallback remains visible if the remote GLB is blocked.
    const fallback=new BABYLON.TransformNode("ranger fallback model",scene);
    fallback.parent=shipRoot;
    shipFallbackNode=fallback;
    const hull=BABYLON.MeshBuilder.CreateBox("ship fuselage",{width:2.2,height:.7,depth:5.4},scene);
    hull.parent=fallback;hull.material=materials.ship;
    const cockpit=BABYLON.MeshBuilder.CreateSphere("cockpit",{diameter:1.2,segments:10},scene);
    cockpit.parent=fallback;cockpit.scaling.set(1,.45,.9);cockpit.position.set(0,.42,.3);cockpit.material=materials.glow;
    for(const s of [-1,1]){
      const wing=BABYLON.MeshBuilder.CreateBox("wing",{width:3.2,height:.16,depth:2},scene);
      wing.parent=fallback;wing.position.set(s*2,-.08,.6);wing.rotation.y=s*.12;wing.material=materials.ship;
      const engineGlow=BABYLON.MeshBuilder.CreateSphere("engine",{diameter:.42,segments:8},scene);
      engineGlow.parent=fallback;engineGlow.position.set(s*.7,-.05,-2.55);engineGlow.material=materials.shipGlow;
    }

    // Default starter ship from Quaternius Ultimate Spaceships Pack (fallback retained if CDN fails).
    const starter=shipById(state.shipId);
    if(starter&&starter.url){
      const holder=new BABYLON.TransformNode(`ship-model-${starter.id}`,scene);
      holder.parent=shipRoot;
      shipModelsById[starter.id]=holder;
      shipModel=holder;
      placeModel(starter.url,holder,starter.size,{byMax:true,tint:starter.tint,tintK:starter.tintK??0.15,yaw:starter.yaw||0,matSink:shipModelMats}).then(res=>{
        if(!res||holder.isDisposed?.())return;
        res.holder.position.y=(starter.yLift!==undefined?starter.yLift:-res.ext.y*0.32);
        if(state.shipId===starter.id){fallback.setEnabled(false);shipModel=holder;}
        else holder.setEnabled(false);
        toast(`${starter.name} 3D ASSET ONLINE`);
      }).catch(err=>{
        console.warn("Remote ship GLB unavailable; using procedural fallback.",err);
      });
    }

    // Multi-layered volumetric plasma thruster plumes aligned per ship model
    rebuildThrusters(currentShip());

    // Per-ship industrial articulated retractable landing gear + recessed bays
    rebuildLandingGear(currentShip());

    // 4 belly VTOL / landing thrusters reusing the hybrid industrial rocket propulsion system
    rebuildVtolThrusters(currentShip());

    // Holographic landing zone target ring projected on terrain beneath ship
    landingPad=new BABYLON.TransformNode("landing-pad-holo",scene);
    landingPadMat=new BABYLON.StandardMaterial("landing-pad-mat",scene);
    landingPadMat.emissiveColor=new BABYLON.Color3(0.32,0.95,0.66);
    landingPadMat.disableLighting=true;landingPadMat.alpha=0.72;
    const outer=BABYLON.MeshBuilder.CreateTorus("lp-outer",{diameter:10.5,thickness:0.24,tessellation:48},scene);
    outer.parent=landingPad;outer.material=landingPadMat;outer.isPickable=false;
    const inner=BABYLON.MeshBuilder.CreateTorus("lp-inner",{diameter:5.6,thickness:0.14,tessellation:36},scene);
    inner.parent=landingPad;inner.material=landingPadMat;inner.isPickable=false;
    for(let k=0;k<4;k++){
      const tick=BABYLON.MeshBuilder.CreateBox(`lp-tick-${k}`,{width:0.2,height:0.08,depth:1.6},scene);
      tick.parent=landingPad;const a=k*Math.PI/2;
      tick.position.set(Math.sin(a)*5.2,0.05,Math.cos(a)*5.2);tick.rotation.y=a;
      tick.material=landingPadMat;tick.isPickable=false;
    }
    landingPad.setEnabled(false);

    // Expanding ground-effect dust / thruster wash ring
    dustMat=new BABYLON.StandardMaterial("dust-wash-mat",scene);
    dustMat.emissiveColor=new BABYLON.Color3(0.65,0.72,0.65);
    dustMat.disableLighting=true;dustMat.alpha=0;
    dustRing=BABYLON.MeshBuilder.CreateTorus("dust-wash-ring",{diameter:7.5,thickness:0.9,tessellation:36},scene);
    dustRing.scaling.y=0.22;dustRing.material=dustMat;dustRing.isPickable=false;
    dustRing.setEnabled(false);
  }
  // Per-ship landing gear geometry, bay dimensions, and ground-pose helpers
  const DEFAULT_GEAR_CFG = {
    bayY: 0.30, pivotY: -0.25, bayW: 0.90, bayD: 0.98, cavH: 0.22, neckH: 0.68, scale: 1.0,
    positions: [[-0.65, 1.45], [0.65, 1.45], [-1.65, -1.65], [1.65, -1.65]]
  };
  const GEAR_FOOT_BOTTOM_LOCAL = 1.7125; // footRoot(-1.42) + rubberPad(-0.265) - halfHeight(0.0275)
  function shipGroundOffset(sc) {
    const g = sc?.gear || DEFAULT_GEAR_CFG;
    const s = g.scale ?? 1.0;
    return -(g.pivotY - GEAR_FOOT_BOTTOM_LOCAL * s) - 0.08;
  }
  function ensureGearMats() {
    if (gearMats) return gearMats;
    const gearBayInterior = mat("gear-bay-interior", "#0c1114", null, 0.95);
    gearBayInterior.backFaceCulling = false;
    gearMats = {
      metal: mat("gear-metal", "#46545a", null, 0.55),
      dark: mat("gear-dark", "#202a30", null, 0.65),
      steel: mat("gear-steel", "#89969a", null, 0.35),
      rubber: mat("gear-rubber", "#252a2c", null, 0.9),
      accent: mat("gear-accent", "#a66b37", null, 0.55),
      bayInterior: gearBayInterior
    };
    return gearMats;
  }
  function applyGearPose(d, comp = 0) {
    const doorRaw = BABYLON.Scalar.Clamp(d / 0.28, 0, 1);
    const doorT = doorRaw * doorRaw * (3 - 2 * doorRaw);
    const extRaw = BABYLON.Scalar.Clamp((d - 0.20) / 0.80, 0, 1);
    const extT = extRaw * extRaw * (3 - 2 * extRaw);
    const showGear = extT > 0.01;
    const showCavity = doorT > 0.02;
    landingStruts.forEach(({ pivot, side, cavity, doorL, doorR, pivotY, bayTopY, scale }) => {
      if (doorL) doorL.rotation.z = -doorT * 1.72;
      if (doorR) doorR.rotation.z = doorT * 1.72;
      if (cavity) cavity.setEnabled(showCavity);
      pivot.setEnabled(showGear);
      if (showGear) {
        pivot.rotation.z = side * (1 - extT) * 1.15;
        pivot.scaling.set(scale, scale * (0.28 + extT * (0.72 - comp)), scale);
        pivot.position.y = bayTopY - extT * (bayTopY - pivotY) + comp * 0.32 * scale;
      }
    });
  }
  function rebuildLandingGear(sc) {
    if (!shipRoot) return;
    if (gearGroup) {
      gearGroup.dispose(false, false); // keep shared gearMats alive
      gearGroup = null;
    }
    landingStruts = [];
    const gm = ensureGearMats();
    const g = sc?.gear || DEFAULT_GEAR_CFG;
    const { bayY, pivotY, bayW, bayD, cavH, neckH, positions } = g;
    const scale = g.scale ?? 1.0;
    const bayTopY = bayY + 0.12;

    gearGroup = new BABYLON.TransformNode("landing-gear-group", scene);
    gearGroup.parent = shipRoot;

    function gearRod(name, parent, start, end, diameter, material) {
      const a = new BABYLON.Vector3(...start);
      const b = new BABYLON.Vector3(...end);
      const direction = b.subtract(a);
      const length = direction.length();
      const rod = BABYLON.MeshBuilder.CreateCylinder(name, { height: length, diameter, tessellation: 10 }, scene);
      rod.parent = parent;
      rod.position = a.add(b).scale(0.5);
      const up = BABYLON.Vector3.Up();
      const dir = direction.normalize();
      const axis = BABYLON.Vector3.Cross(up, dir);
      if (axis.lengthSquared() > 0.0001) {
        rod.rotationQuaternion = BABYLON.Quaternion.RotationAxis(
          axis.normalize(),
          Math.acos(BABYLON.Scalar.Clamp(BABYLON.Vector3.Dot(up, dir), -1, 1))
        );
      }
      rod.material = material;
      rod.isPickable = false;
      return rod;
    }
    function gearJoint(name, parent, position, radius, material) {
      const joint = BABYLON.MeshBuilder.CreateSphere(name, { diameter: radius * 2, segments: 12 }, scene);
      joint.parent = parent;
      joint.position.set(...position);
      joint.material = material;
      joint.isPickable = false;
      return joint;
    }

    positions.forEach(([sx, sz], idx) => {
      const side = Math.sign(sx) || 1;

      // 0. Recessed underside landing-gear bay + twin hinged clamshell doors
      const bay = new BABYLON.TransformNode(`gear-bay-${idx}`, scene);
      bay.parent = gearGroup;
      bay.position.set(sx, bayY, sz);

      const frameT = 0.045, frameH = 0.055;
      const fNorth = BABYLON.MeshBuilder.CreateBox(`gear-bay-fn-${idx}`, { width: bayW + frameT * 2, height: frameH, depth: frameT }, scene);
      fNorth.parent = bay; fNorth.position.set(0, 0, bayD * 0.5 + frameT * 0.5); fNorth.material = gm.steel; fNorth.isPickable = false;
      const fSouth = BABYLON.MeshBuilder.CreateBox(`gear-bay-fs-${idx}`, { width: bayW + frameT * 2, height: frameH, depth: frameT }, scene);
      fSouth.parent = bay; fSouth.position.set(0, 0, -bayD * 0.5 - frameT * 0.5); fSouth.material = gm.steel; fSouth.isPickable = false;
      const fWest = BABYLON.MeshBuilder.CreateBox(`gear-bay-fw-${idx}`, { width: frameT, height: frameH, depth: bayD }, scene);
      fWest.parent = bay; fWest.position.set(-bayW * 0.5 - frameT * 0.5, 0, 0); fWest.material = gm.steel; fWest.isPickable = false;
      const fEast = BABYLON.MeshBuilder.CreateBox(`gear-bay-fe-${idx}`, { width: frameT, height: frameH, depth: bayD }, scene);
      fEast.parent = bay; fEast.position.set(bayW * 0.5 + frameT * 0.5, 0, 0); fEast.material = gm.steel; fEast.isPickable = false;

      const cavity = new BABYLON.TransformNode(`gear-bay-cavity-${idx}`, scene);
      cavity.parent = bay;
      const cTop = BABYLON.MeshBuilder.CreateBox(`gear-bay-top-${idx}`, { width: bayW, height: 0.04, depth: bayD }, scene);
      cTop.parent = cavity; cTop.position.y = cavH; cTop.material = gm.bayInterior; cTop.isPickable = false;
      const cN = BABYLON.MeshBuilder.CreateBox(`gear-bay-wn-${idx}`, { width: bayW, height: cavH, depth: 0.04 }, scene);
      cN.parent = cavity; cN.position.set(0, cavH * 0.5, bayD * 0.5); cN.material = gm.bayInterior; cN.isPickable = false;
      const cS = BABYLON.MeshBuilder.CreateBox(`gear-bay-ws-${idx}`, { width: bayW, height: cavH, depth: 0.04 }, scene);
      cS.parent = cavity; cS.position.set(0, cavH * 0.5, -bayD * 0.5); cS.material = gm.bayInterior; cS.isPickable = false;
      const cW = BABYLON.MeshBuilder.CreateBox(`gear-bay-ww-${idx}`, { width: 0.04, height: cavH, depth: bayD }, scene);
      cW.parent = cavity; cW.position.set(-bayW * 0.5, cavH * 0.5, 0); cW.material = gm.bayInterior; cW.isPickable = false;
      const cE = BABYLON.MeshBuilder.CreateBox(`gear-bay-we-${idx}`, { width: 0.04, height: cavH, depth: bayD }, scene);
      cE.parent = cavity; cE.position.set(bayW * 0.5, cavH * 0.5, 0); cE.material = gm.bayInterior; cE.isPickable = false;
      [-bayD * 0.25, bayD * 0.25].forEach((rz, ri) => {
        const ribIn = BABYLON.MeshBuilder.CreateBox(`gear-bay-rib-${idx}-${ri}`, { width: bayW - 0.06, height: 0.04, depth: 0.05 }, scene);
        ribIn.parent = cavity; ribIn.position.set(0, cavH - 0.025, rz); ribIn.material = gm.dark; ribIn.isPickable = false;
      });

      const doorW = bayW * 0.5 - 0.01;
      const doorPivotL = new BABYLON.TransformNode(`gear-door-pl-${idx}`, scene);
      doorPivotL.parent = bay;
      doorPivotL.position.set(-bayW * 0.5, -0.02, 0);
      const doorPanelL = BABYLON.MeshBuilder.CreateBox(`gear-door-l-${idx}`, { width: doorW, height: 0.035, depth: bayD - 0.04 }, scene);
      doorPanelL.parent = doorPivotL; doorPanelL.position.x = doorW * 0.5; doorPanelL.material = gm.dark; doorPanelL.isPickable = false;
      const doorTrimL = BABYLON.MeshBuilder.CreateBox(`gear-door-tl-${idx}`, { width: 0.05, height: 0.04, depth: bayD - 0.14 }, scene);
      doorTrimL.parent = doorPivotL; doorTrimL.position.x = doorW - 0.04; doorTrimL.material = gm.accent; doorTrimL.isPickable = false;

      const doorPivotR = new BABYLON.TransformNode(`gear-door-pr-${idx}`, scene);
      doorPivotR.parent = bay;
      doorPivotR.position.set(bayW * 0.5, -0.02, 0);
      const doorPanelR = BABYLON.MeshBuilder.CreateBox(`gear-door-r-${idx}`, { width: doorW, height: 0.035, depth: bayD - 0.04 }, scene);
      doorPanelR.parent = doorPivotR; doorPanelR.position.x = -doorW * 0.5; doorPanelR.material = gm.dark; doorPanelR.isPickable = false;
      const doorTrimR = BABYLON.MeshBuilder.CreateBox(`gear-door-tr-${idx}`, { width: 0.05, height: 0.04, depth: bayD - 0.14 }, scene);
      doorTrimR.parent = doorPivotR; doorTrimR.position.x = -doorW + 0.04; doorTrimR.material = gm.accent; doorTrimR.isPickable = false;

      const pivot = new BABYLON.TransformNode(`gear-pivot-${idx}`, scene);
      pivot.parent = gearGroup;
      pivot.position.set(sx, pivotY, sz);
      pivot.scaling.setAll(scale);

      // 1. Reinforced upper mounting assembly + connecting neck into recessed bay
      const mount = BABYLON.MeshBuilder.CreateBox(`gear-mount-${idx}`, { width: 0.48, height: 0.34, depth: 0.52 }, scene);
      mount.parent = pivot; mount.position.y = 0.05; mount.material = gm.dark; mount.isPickable = false;
      const neck = BABYLON.MeshBuilder.CreateCylinder(`gear-upper-neck-${idx}`, { height: neckH, diameter: 0.24, tessellation: 10 }, scene);
      neck.parent = pivot; neck.position.y = neckH * 0.5 - 0.02; neck.material = gm.dark; neck.isPickable = false;
      gearJoint(`gear-hinge-${idx}`, pivot, [0, -0.12, 0], 0.19, gm.steel);

      // 2. Main angled landing strut + muted-bronze upper collar
      gearRod(`gear-main-${idx}`, pivot, [0, -0.15, 0], [side * 0.17, -1.30, 0], 0.19, gm.metal);
      const collar = BABYLON.MeshBuilder.CreateCylinder(`gear-collar-${idx}`, { height: 0.20, diameter: 0.27, tessellation: 12 }, scene);
      collar.parent = pivot; collar.position.set(side * 0.02, -0.35, 0); collar.material = gm.accent; collar.isPickable = false;

      // 3. Exposed hydraulic piston + cylinder housing
      gearRod(`gear-piston-${idx}`, pivot, [side * 0.11, -0.45, 0.10], [side * 0.23, -1.35, 0.10], 0.075, gm.steel);
      gearRod(`gear-hydraulic-${idx}`, pivot, [side * 0.09, -0.43, 0.10], [side * 0.15, -0.95, 0.10], 0.13, gm.dark);

      // 4. Diagonal structural reinforcement
      gearRod(`gear-brace-a-${idx}`, pivot, [0, -0.40, 0], [side * 0.42, -1.28, 0], 0.085, gm.metal);
      gearRod(`gear-brace-b-${idx}`, pivot, [0, -0.40, 0], [side * 0.17, -1.28, 0.38], 0.075, gm.metal);
      gearJoint(`gear-lower-joint-${idx}`, pivot, [side * 0.17, -1.28, 0], 0.11, gm.steel);

      // 5. Circular landing foot assembly
      const footRoot = new BABYLON.TransformNode(`gear-foot-root-${idx}`, scene);
      footRoot.parent = pivot;
      footRoot.position.set(side * 0.17, -1.42, 0);
      const connector = BABYLON.MeshBuilder.CreateCylinder(`gear-foot-connector-${idx}`, { height: 0.22, diameter: 0.17, tessellation: 10 }, scene);
      connector.parent = footRoot; connector.position.y = -0.02; connector.material = gm.steel; connector.isPickable = false;
      const foot = BABYLON.MeshBuilder.CreateCylinder(`gear-foot-${idx}`, { height: 0.14, diameter: 0.82, tessellation: 20 }, scene);
      foot.parent = footRoot; foot.position.y = -0.17; foot.material = gm.metal; foot.isPickable = false;
      const rubberPad = BABYLON.MeshBuilder.CreateCylinder(`gear-rubber-${idx}`, { height: 0.055, diameter: 0.72, tessellation: 20 }, scene);
      rubberPad.parent = footRoot; rubberPad.position.y = -0.265; rubberPad.material = gm.rubber; rubberPad.isPickable = false;
      const rim = BABYLON.MeshBuilder.CreateTorus(`gear-rim-${idx}`, { diameter: 0.78, thickness: 0.045, tessellation: 20 }, scene);
      rim.parent = footRoot; rim.position.y = -0.09; rim.material = gm.steel; rim.isPickable = false;
      for (let i = 0; i < 4; i++) {
        const rib = BABYLON.MeshBuilder.CreateBox(`gear-rib-${idx}-${i}`, { width: 0.10, height: 0.045, depth: 0.48 }, scene);
        rib.parent = footRoot; rib.position.y = -0.205; rib.rotation.y = (Math.PI * 2 * i) / 4; rib.material = gm.dark; rib.isPickable = false;
      }

      landingStruts.push({ pivot, side, bay, cavity, doorL: doorPivotL, doorR: doorPivotR, pivotY, bayTopY, scale });
    });

    applyGearPose(shipPhys.gearDeploy, shipPhys.gearCompression);
  }
  // Landed attitude from the active ship's 4 landing-gear feet: height + pitch/roll so the hull follows the slope.
  function shipGroundPose(x,z,yaw){
    const sc=currentShip();
    const g=sc?.gear||DEFAULT_GEAR_CFG;
    const [fl,fr,bl,br]=g.positions;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const at=(lx,lz)=>heightAt(x+lx*c+lz*s,z-lx*s+lz*c);
    const FL=at(fl[0],fl[1]),FR=at(fr[0],fr[1]),BL=at(bl[0],bl[1]),BR=at(br[0],br[1]);
    const spanZ=Math.max(0.5,(fl[1]+fr[1])/2-(bl[1]+br[1])/2);
    const spanX=Math.max(0.5,(fr[0]+br[0])/2-(fl[0]+bl[0])/2);
    return {
      y:Math.max((FL+FR+BL+BR)/4,heightAt(x,z))+shipGroundOffset(sc),
      pitch:-Math.atan2((FL+FR)/2-(BL+BR)/2,spanZ),
      roll:Math.atan2((FR+BR)/2-(FL+BL)/2,spanX)
    };
  }
  function parkShip(x,z,yaw){
    const pose=shipGroundPose(x,z,yaw);
    shipRoot.position.set(x,pose.y,z);
    shipRoot.rotation.set(pose.pitch,yaw,pose.roll);
  }
  function terrainNormalAt(x,z){
    const e=0.6;
    const hL=heightAt(x-e,z),hR=heightAt(x+e,z);
    const hD=heightAt(x,z-e),hU=heightAt(x,z+e);
    return new BABYLON.Vector3(hL-hR,2*e,hD-hU).normalize();
  }
  function updateGearAndGroundFX(dt, alt, groundY, vSpeed, slopeAngle){
    // 3 states: Flying (stowed/invisible), Landing Preparation (doors open & gear extends), Landed (extended & locked)
    const wantDeploy = shipPhys.autoLanding || shipPhys.manualGear || (shipPhys.autoDescent && alt < 60) || !state.flying || shipOps.parked;
    shipPhys.landingGear = wantDeploy;
    const targetDeploy = wantDeploy ? 1 : 0;
    const step = dt * 0.95; // ~1.05 s full aircraft-style bay-door + strut sequence
    if (shipPhys.gearDeploy < targetDeploy) {
      shipPhys.gearDeploy = Math.min(targetDeploy, shipPhys.gearDeploy + step);
    } else if (shipPhys.gearDeploy > targetDeploy) {
      shipPhys.gearDeploy = Math.max(targetDeploy, shipPhys.gearDeploy - step);
    }
    shipPhys.gearCompression = BABYLON.Scalar.Lerp(shipPhys.gearCompression, 0, Math.min(1, dt * 6.0));

    applyGearPose(shipPhys.gearDeploy, shipPhys.gearCompression);

    // Hybrid multi-layer industrial VTOL thrusters when climbing up or landing
    updateVtolThrusters(dt, alt);

    if(landingPad){
      const showPad=state.flying&&(shipPhys.autoLanding||alt<26);
      landingPad.setEnabled(showPad);
      if(showPad){
        const n=terrainNormalAt(shipRoot.position.x,shipRoot.position.z);
        landingPad.position.set(shipRoot.position.x,groundY+0.25,shipRoot.position.z);
        landingPad.rotation.x=Math.atan2(n.z,n.y);
        landingPad.rotation.z=-Math.atan2(n.x,n.y);
        landingPad.rotation.y+=dt*(shipPhys.autoLanding?1.4:0.45);
        const hSpd=Math.hypot(shipPhys.vel.x,shipPhys.vel.z);
        const safe=slopeAngle<0.42&&hSpd<16&&Math.abs(vSpeed)<7.5&&shipPhys.gearDeploy>0.7;
        landingPadMat.emissiveColor=shipPhys.autoLanding
          ?new BABYLON.Color3(0.35,0.92,1.0)
          :safe
            ?new BABYLON.Color3(0.28,0.95,0.62)
            :new BABYLON.Color3(1.0,0.66,0.22);
        const pulse=0.92+Math.sin(time*4.5)*0.08;
        landingPad.scaling.setAll(shipPhys.autoLanding?0.92+alt*0.015:pulse);
      }
    }

    if(dustRing){
      const showDust=state.flying&&alt<16;
      dustRing.setEnabled(showDust);
      if(showDust){
        const phase=(time*1.8)%1;
        const prox=1-alt/16;
        dustRing.position.set(shipRoot.position.x,groundY+0.18,shipRoot.position.z);
        dustRing.scaling.set(0.65+phase*1.75,0.2,0.65+phase*1.75);
        const ds=currentPlanet.texStyle||currentPlanet.id;
        dustMat.emissiveColor=(ds==="volcanic"||ds==="obsidian")
          ?new BABYLON.Color3(0.95,0.48,0.22)
          :ds==="snow"
            ?new BABYLON.Color3(0.82,0.92,1.0)
            :ds==="desert"
              ?new BABYLON.Color3(0.9,0.72,0.46)
              :ds==="toxic"
                ?new BABYLON.Color3(0.75,0.88,0.3)
                :ds==="spore"
                  ?new BABYLON.Color3(0.78,0.52,0.96)
                  :new BABYLON.Color3(0.62,0.75,0.65);
        dustMat.alpha=(1-phase)*0.55*prox*(shipPhys.autoLanding?1.25:0.9);
      }
    }
  }

  const keys={};
  function closePanel(){$("panelWrap").classList.add("hidden");openPanelType=null;openMapCanvasRef=null;openSystemCanvasRef=null;openGalaxyCanvasRef=null;}
  // Esc closes whatever is on top, one layer per press: touch menu → settings (back to pause) → any panel.
  // Runs in the capture phase, ahead of every other keydown handler; binoculars and pause/resume keep their own Esc below.
  window.addEventListener("keydown",e=>{
    if(e.code!=="Escape"||e.repeat||state.dead)return;
    const sheet=$("tSheet"),sb=$("settingsBox");let closed=true;
    if(sheet&&!sheet.classList.contains("hidden"))sheet.classList.add("hidden");
    else if(state.paused&&sb&&!sb.classList.contains("hidden"))showPauseMain();
    else if(!$("panelWrap").classList.contains("hidden"))closePanel();
    else closed=false;
    if(!closed)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur?.();
  },true);
  window.addEventListener("keydown",e=>{
    if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"))return;
    keys[e.code]=true;
    if(["Space","ArrowUp","ArrowDown","Tab"].includes(e.code)&&(!e.code.startsWith("Tab")||state.flying))e.preventDefault();
    if(e.repeat)return;
    if((state.dead||state.paused)&&e.code!=="Escape")return; // only Escape (resume) works while paused or dead
    if(gear.binoOn&&!state.flying){
      if(e.code==="KeyB"||e.code==="Escape"){toggleBinoculars(false);return;}
      if(e.code==="KeyN"){toggleBinoMode(1);return;} // Night Vision
      if(e.code==="KeyH"){toggleBinoMode(2);return;} // Thermal Vision
      if(e.code==="KeyE"){binoScan();return;} // remote specimen scan
    }
    if(e.code==="KeyL"&&!state.flying){toggleTorch();return;}
    if(e.code==="KeyP"){if(state.flying)toggleHeadlights();else toggleTorch();return;}
    if(e.code==="KeyB"&&!state.flying){toggleBinoculars();return;}
    if(e.code==="Tab"&&state.flying){cycleShipLock(false);return;}
    if(e.code==="KeyZ"&&state.flying&&shipPhys.hardLock){
      shipPhys.hardLock=null;shipPhys.tracking=false;toast("TARGET LOCK CLEARED");return;
    }
    if(e.code==="KeyE"&&!state.flying)scanTarget();
    if(e.code==="KeyQ"&&!state.flying&&!gear.binoOn)toggleFirstPerson();
    if(e.code==="KeyF"){if(gear.binoOn)toggleBinoculars(false);toggleFlight();}                       // board / auto-land / abort / disembark
    if(e.code==="KeyG"&&!state.flying)collectTarget();        // collect minerals / harvest flora
    if(e.code==="KeyB"&&state.flying){
      shipPhys.manualGear=!shipPhys.manualGear;
      toast(shipPhys.manualGear?"LANDING GEAR DEPLOYED":"LANDING GEAR AUTO / RETRACT");
    }
    if(e.code==="KeyV"&&state.flying){
      shipPhys.camMode=(shipPhys.camMode+1)%SHIP_CAM_NAMES.length;
      toast(`FLIGHT CAMERA — ${SHIP_CAM_NAMES[shipPhys.camMode]}`);
    }
    if(e.code==="KeyL"&&state.flying){
      shipPhys.autoLevel=!shipPhys.autoLevel;
      toast(shipPhys.autoLevel?"AUTO-LEVEL STABILIZER ON":"FREE STUNT FLIGHT MODE");
    }
    if(e.code==="KeyH"&&state.flying){
      const sp=shipPhys.pulseTarget?.sp||skyPlanets.find(x=>x.planetIndex===gpsPlanetIndex)||lockedPlanetTarget?.sp||skyPlanets[0];
      if(sp)startPulseDrive(sp);
    }
    if(e.code==="KeyI"){ // I toggles the inventory
      if(!$("panelWrap").classList.contains("hidden")&&openPanelType==="inventory"){$("panelWrap").classList.add("hidden");openMapCanvasRef=null;openSystemCanvasRef=null;openGalaxyCanvasRef=null;}
      else openPanel("inventory");
    }
    if(e.code==="KeyC"&&!state.flying)openPanel("craft"); // C descends while flying
    if(e.code==="KeyJ")openPanel("discoveries");
    if(e.code==="KeyM"){
      if(!$("panelWrap").classList.contains("hidden")&&openPanelType==="map"){$("panelWrap").classList.add("hidden");openMapCanvasRef=null;openSystemCanvasRef=null;openGalaxyCanvasRef=null;}
      else openPanel("map");
    }
    if(e.code==="Escape"&&performance.now()-lastUnlockAt>300)togglePause();
  });
  window.addEventListener("keyup",e=>keys[e.code]=false);
  function finishDisembark(){
    state.flying=false;state.flightSpeed=0;
    shipPhys.autoLanding=false;shipPhys.touchdownTimer=-1;
    shipPhys.vel.set(0,0,0);shipPhys.yawVel=0;shipPhys.pitchVel=0;shipPhys.rollVel=0;
    shipPhys.boosting=false;shipPhys.braking=false;
    shipPhys.hardLock=null;shipPhys.lock=null;shipPhys.lead=null;shipPhys.tracking=false;
    shipPhys.gearDeploy=1.0;shipPhys.gearCompression=0;shipPhys.landingGear=true;
    applyGearPose(1.0, 0);
    parkShip(shipRoot.position.x,shipRoot.position.z,shipRoot.rotation.y);
    playerRoot.setEnabled(true);
    setPlayerBodyVisible(!camState.fpMode);
    if(fpWeaponRig)fpWeaponRig.setEnabled(camState.fpMode&&!state.dead);
    playerPhys.vy=0;playerPhys.knock.set(0,0,0);
    const sideX=Math.cos(shipRoot.rotation.y)*5.5,sideZ=-Math.sin(shipRoot.rotation.y)*5.5;
    playerRoot.position.set(shipRoot.position.x+sideX-Math.sin(shipRoot.rotation.y),0,shipRoot.position.z+sideZ-Math.cos(shipRoot.rotation.y)); // foot of the ramp
    playerRoot.position.y=walkHeight(playerRoot.position.x,playerRoot.position.z);
    playerRoot.rotation.y=shipRoot.rotation.y;
    camState.yaw=shipRoot.rotation.y;camState.pitch=0.16;camState.radius=8.5;
    setPlayerAnim("idle",true);
    if(landingPad)landingPad.setEnabled(false);
    if(dustRing)dustRing.setEnabled(false);
    updateVtolThrusters(0,0);
    updateCamera(0);
    $("flightHud").classList.remove("active");
    const keepEng=shipOps.engine==="RUNNING"||shipOps.engine==="STARTING"?{engine:shipOps.engine,engineT:shipOps.engineT,bootT:shipOps.engine==="RUNNING"?SHIP_OPS.boot:shipOps.bootT}:{};
    resetShipOps(keepEng);syncPreflightHUD();
    scanner.docked=false;scanner.on=scanner.battery>0;
    toast(`TOUCHDOWN COMPLETE — SCANNER ${scanner.on?`UNDOCKED · ${Math.round(scanner.battery)}%`:"EMPTY"}`);
  }
  /* ---------- ship operations: hatch, engines, cabin, falling out, recall ----------
       · shipOps.engine: OFF → STARTING → RUNNING → STOPPING → OFF. Only RUNNING gives thrust; it can only be stopped on the ground.
       · shipOps.hatch: OPEN / CLOSING / CLOSED. hatchK is the visual openness (0–1).
       · shipOps.parked: resting on the gear while aboard; released by thrust or climb once the engines run.
       · shipOps.cabin: out of the pilot seat, walking the cabin (ship-local coordinates) while the ship holds its course.
         The hatch is a real gap in the cabin wall: walking or jumping through it is the only way to leave.
         On the ground you step out; in flight you fall out with the ship's velocity and it flies on (shipOps.unmanned).
       · Falling: hold Space for suit thrusters (burn Energy Cells), or recall the ship to be caught.
     All signals are visual; there is no audio. */
  const SHIP_OPS={start:3.2,stop:2,close:1.5,boot:1.8,cellsPerSec:5,maxFall:58,catchR:7,recallSpeed:260};
  const CABIN={x:1.5,z0:-3,z1:3.5,floor:-0.1,h:2.25,hz:-1,hw:0.75}; // half width, length, floor, height, hatch centre / half width
  const NO_KEYS={};
  const pilotKeys=()=>shipOps.cabin?NO_KEYS:keys; // the controls are unattended while you walk the cabin
  const hatchSecure=()=>shipOps.hatch==="CLOSED";
  const shipAirborne=()=>state.flying&&!shipOps.parked;
  function resetShipOps(o={}){
    Object.assign(shipOps,{engine:"OFF",engineT:0,hatch:"OPEN",hatchT:0,parked:false,cabin:false,holdVel:null,exitT:0,bootT:0,unmanned:null,falling:false},o);
    shipOps.hatchK=shipOps.hatch==="OPEN"?1:0;
    showCabin(false);
  }
  function toggleEngine(){
    if(!state.flying||shipSys.crashing)return;
    const e=shipOps.engine;
    if(e==="OFF"||e==="STOPPING"){
      if(shipSys.fuel<=0){toast("NO FUEL — LOAD FUEL CELLS [K]");return;}
      shipOps.engine="STARTING";shipOps.engineT=0;
      toast(hatchSecure()?"ENGINE START SEQUENCE":"⚠ ENGINE START — HATCH UNSECURED");
    }else{
      if(!shipOps.parked){toast("ENGINE STOP IS LOCKED IN FLIGHT — LAND FIRST [F]");return;}
      shipOps.engine="STOPPING";shipOps.engineT=0;toast("MAIN ENGINES SHUTTING DOWN");
    }
  }
  function toggleHatch(){
    if(!state.flying||shipSys.crashing)return;
    if(shipOps.hatch==="CLOSED"){
      if(travelBusy()||shipPhys.pulseTarget){toast("HATCH LOCKED WHILE THE DRIVE IS ENGAGED");return;}
      shipOps.hatch="OPEN";toast(shipAirborne()?"⚠ HATCH OPEN IN FLIGHT — STAY CLEAR OF THE DOORWAY":"HATCH OPEN");
    }else if(shipOps.hatch==="OPEN"){shipOps.hatch="CLOSING";shipOps.hatchT=0;}
  }
  function toggleSeat(){
    if(!state.flying||shipSys.crashing)return;
    if(shipOps.cabin){
      shipOps.cabin=false;shipOps.holdVel=null;showCabin(false);
      camState.shipYawOffset=0;camState.shipPitch=0.16;return;
    }
    if(travelBusy()||shipPhys.pulseTarget||shipPhys.autoLanding){toast("STAY SEATED — AUTOPILOT MANOEUVRE IN PROGRESS");return;}
    enterCabin(0,1.7,Math.PI);
    toast(shipAirborne()?"COURSE HELD — YOU ARE OUT OF THE PILOT SEAT":"CABIN — WALK OUT THROUGH THE HATCH OR TAKE THE SEAT [F]");
  }
  function enterCabin(x,z,yaw){
    Object.assign(shipOps,{cabin:true,px:x,pz:z,py:0,pvy:0,holdVel:shipOps.parked?null:shipPhys.vel.clone()});
    shipPhys.boosting=false;shipPhys.braking=false;shipPhys.hardLock=null;shipPhys.tracking=false;
    weaponState.mouseTrigger=false;weaponState.aimHeld=false;
    camState.shipYawOffset=yaw;camState.shipPitch=0.16;showCabin(true);
  }
  function exitShip(){
    if(!state.flying||shipSys.crashing)return;
    if(!shipOps.parked){toast("LAND BEFORE DISEMBARKING [F]");return;}
    if(shipOps.hatch!=="OPEN"){shipOps.hatch="OPEN";shipOps.exitT=0.7;toast("OPENING HATCH");}
    else finishDisembark();
  }
  // Shared boarding path: parked ship (F or up the ramp) and mid-air recovery
  function enterShip({airborne=false,cabin=null}={}){
    const keepEng=shipOps.engine==="RUNNING"||shipOps.engine==="STARTING"?{engine:shipOps.engine,engineT:shipOps.engineT,bootT:shipOps.engine==="RUNNING"?SHIP_OPS.boot:shipOps.bootT}:{};
    const keep=airborne?{engine:"RUNNING",hatch:shipOps.hatch,bootT:SHIP_OPS.boot}:{parked:true,...keepEng};
    const vel=airborne&&shipOps.unmanned?shipOps.unmanned.vel.clone():V3.Zero();
    resetShipOps(keep);
    state.flying=true;state.flightSpeed=0;
    shipPhys.vel.copyFrom(vel);shipPhys.yawVel=0;shipPhys.pitchVel=0;shipPhys.rollVel=0;
    shipPhys.boosting=false;shipPhys.braking=false;shipPhys.autoLanding=false;shipPhys.autoDescent=false;shipPhys.touchdownTimer=-1;shipPhys.manualGear=false;
    playerPhys.vy=0;playerPhys.knock.set(0,0,0);
    playerRoot.setEnabled(false);if(fpWeaponRig)fpWeaponRig.setEnabled(false);
    camState.shipYawOffset=0;camState.shipPitch=0.16;camState.shipRadius=15.5;shipPhys.camMode=1;
    if(cabin)enterCabin(cabin[0],cabin[1],cabin[2]);
    $("flightHud").classList.add("active");$("flightPrompt").classList.remove("active");
    $("scannerHint").textContent=shipOps.engine==="RUNNING"?"Engine running — close the hatch [Y], then climb with Space.":"Close the hatch [Y], start the engine [Enter], then climb with Space.";
    scanner.docked=true;scanner.contacts=[];
    if(!airborne&&pointerLocked()){shipOps.freeMouse=true;unlockPointer();} // free the cursor for the preflight buttons without pausing
    updateCamera(0);syncPreflightHUD();
  }
  function touchdownAboard(){
    shipOps.parked=true;shipPhys.autoLanding=false;shipPhys.autoDescent=false;shipPhys.touchdownTimer=-1;shipPhys.vel.set(0,0,0);
    toast("LANDED — [ENTER] STOP ENGINE · [F] EXIT SHIP");
  }
  function parkedShipStep(dt){
    const K=pilotKeys(),run=shipOps.engine==="RUNNING";
    shipPhys.vel.set(0,0,0);shipPhys.yawVel=0;shipPhys.pitchVel=0;shipPhys.rollVel=0;shipPhys.boosting=false;shipPhys.braking=false;state.flightSpeed=0;
    parkShip(shipRoot.position.x,shipRoot.position.z,shipRoot.rotation.y);
    // Keep hull steady during ignition (no roll shudder)
    if(run)burnFuel(dt,SHIP_SYS.fuelIdle);
    if(!K.KeyW&&!K.Space)return;
    if(run&&shipSys.fuel>0){
      shipOps.parked=false;shipPhys.vel.y=5;
      if(!hatchSecure()){toast("⚠ HATCH UNSECURED — CLOSE IT BEFORE ASCENT [Y]");camShake=Math.max(camShake,0.35);}
    }else if(time-shipOps.warnT>2.4){
      shipOps.warnT=time;
      toast(shipOps.engine==="STARTING"?"ENGINES SPOOLING UP…":shipSys.fuel<=0?"NO FUEL — LOAD FUEL CELLS [K]":"ENGINES OFFLINE — START ENGINE [ENTER]");
    }
  }

  /* cabin interior, hatch door, boarding ramp, real lighting and wind streaks (built on first use) */
  function makeCabinTex(name, w, h, draw){
    const t=new BABYLON.DynamicTexture(`cabin-tex-${name}`,{width:w,height:h},scene,true);
    const c=t.getContext();draw(c,w,h);t.update(true);return t;
  }
function buildShipCabin() {
  if (shipOps.cabinRoot) return;

  const C = CABIN;
  const L = C.z1 - C.z0;
  const zm = (C.z0 + C.z1) / 2;
  const top = C.floor + C.h;
  const root = shipOps.cabinRoot =
    new BABYLON.TransformNode("ship-cabin", scene);

  root.parent = shipRoot;

  // --------------------------------------------------
  // 1. MATERIALS
  // --------------------------------------------------

  const makeMat = (name, color, rough = 0.7, metal = 0) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(color);
    m.specularColor = new BABYLON.Color3(0.24, 0.27, 0.29);
    m.specularPower = 48;
    m.roughness = rough;
    m.metallic = metal;
    return m;
  };

  const m = {
    hull: makeMat("cabin-hull", "#41494d", 0.75, 0.35),
    hullLight: makeMat("cabin-hull-light", "#687176", 0.68, 0.3),
    hullDark: makeMat("cabin-hull-dark", "#252c30", 0.8, 0.3),
    graphite: makeMat("cabin-graphite", "#171d21", 0.75, 0.35),
    steel: makeMat("cabin-steel", "#778187", 0.4, 0.75),
    brushed: makeMat("cabin-brushed-metal", "#a1a8a8", 0.38, 0.8),
    floor: makeMat("cabin-floor", "#30393d", 0.85, 0.2),
    rubber: makeMat("cabin-rubber", "#171c1f", 0.95),
    cushion: makeMat("cabin-cushion", "#30383b", 0.95),
    cushionLight: makeMat("cabin-cushion-light", "#465054", 0.92),
    amberMetal: makeMat("cabin-amber-metal", "#9a6840", 0.55, 0.45),
    locker: makeMat("cabin-locker", "#39454a", 0.7, 0.35),
    glass: makeMat("cabin-screen-frame", "#10171b", 0.3, 0.3),
    white: makeMat("cabin-white", "#c2c8c5", 0.5, 0.3)
  };

  const emissive = (name, color, intensity = 1) => {
    const a = makeMat(name, "#000000", 0.4);
    a.disableLighting = true;
    a.emissiveColor =
      BABYLON.Color3.FromHexString(color).scale(intensity);
    return a;
  };

  m.teal = emissive("cabin-teal", "#4b9f9a", 0.8);
  m.blue = emissive("cabin-blue", "#467d9a", 0.75);
  m.amber = emissive("cabin-amber", "#d08b45", 0.9);
  m.whiteLight = emissive("cabin-white-light", "#c6d1cc", 0.85);
  m.red = emissive("cabin-red", "#d34d3d", 0.8);
  m.strip = emissive("cabin-strip", "#b7c9c6", 0.8);
  m.alarm = emissive("cabin-alarm", "#d34d3d", 0.9);

  // Preserve material names used by the existing cabin.
  m.wall = m.hull;
  m.dark = m.graphite;
  m.seat = m.cushion;
  m.crate = m.amberMetal;
  m.trim = m.amberMetal;
  m.bed = m.cushion;
  m.edge = m.blue;
  m.cellTeal = m.teal;
  m.cellAmber = m.amber;
  m.coveBlue = m.blue;

  // --------------------------------------------------
  // 2. PROCEDURAL FLOOR TEXTURE
  // --------------------------------------------------

  const floorTex = makeCabinTex("floor-v2", 1024, 1024, (c, w, h) => {
    c.fillStyle = "#252e32";
    c.fillRect(0, 0, w, h);

    // Large removable deck plates.
    for (let y = 0; y < h; y += 128) {
      for (let x = 0; x < w; x += 128) {
        c.fillStyle = "#303a3f";
        c.fillRect(x + 3, y + 3, 122, 122);

        c.strokeStyle = "#161d21";
        c.lineWidth = 5;
        c.strokeRect(x + 5, y + 5, 118, 118);

        // Non-slip grooves.
        c.fillStyle = "#20282c";
        for (let gy = 20; gy < 110; gy += 13) {
          c.fillRect(x + 18, y + gy, 92, 4);
        }

        // Fasteners.
        c.fillStyle = "#899294";
        [[12,12],[116,12],[12,116],[116,116]].forEach(([px, py]) => {
          c.beginPath();
          c.arc(x + px, y + py, 3, 0, Math.PI * 2);
          c.fill();
        });
      }
    }

    // Central walkway.
    c.fillStyle = "#394449";
    c.fillRect(w * 0.31, 0, w * 0.38, h);

    c.fillStyle = "rgba(201,145,83,0.48)";
    c.fillRect(w * 0.305, 0, 7, h);
    c.fillRect(w * 0.688, 0, 7, h);

    // Subtle direction markings.
    c.fillStyle = "rgba(185,198,192,0.16)";
    for (let y = 30; y < h; y += 80) {
      c.fillRect(w * 0.48, y, w * 0.04, 3);
    }
  });

  floorTex.uScale = 1;
  floorTex.vScale = 1;
  m.floor.diffuseTexture = floorTex;

  // --------------------------------------------------
  // 3. GEOMETRY HELPERS
  // --------------------------------------------------

  const box = (w, h, d, x, y, z, mt, parent = root, name = "cabin-part") => {
    const b = BABYLON.MeshBuilder.CreateBox(name, {
      width: w,
      height: h,
      depth: d
    }, scene);

    b.parent = parent;
    b.position.set(x, y, z);
    b.material = mt;
    b.isPickable = false;
    return b;
  };

  const cyl = (name, h, dt, db, x, y, z, mt, parent = root, tess = 12) => {
    const b = BABYLON.MeshBuilder.CreateCylinder(name, {
      height: h,
      diameterTop: dt,
      diameterBottom: db,
      tessellation: tess
    }, scene);

    b.parent = parent;
    b.position.set(x, y, z);
    b.material = mt;
    b.isPickable = false;
    return b;
  };

  const sphere = (name, x, y, z, sx, sy, sz, mt, parent = root) => {
    const b = BABYLON.MeshBuilder.CreateSphere(name, {
      diameter: 1,
      segments: 12
    }, scene);

    b.parent = parent;
    b.position.set(x, y, z);
    b.scaling.set(sx, sy, sz);
    b.material = mt;
    b.isPickable = false;
    return b;
  };

  const plane = (name, w, h, x, y, z, mt, parent = root) => {
    const p = BABYLON.MeshBuilder.CreatePlane(name, {
      width: w,
      height: h,
      sideOrientation: BABYLON.Mesh.DOUBLESIDE
    }, scene);

    p.parent = parent;
    p.position.set(x, y, z);
    p.material = mt;
    p.isPickable = false;
    return p;
  };

  const detailLine = (x, y, z, w, h, d, mt = m.steel) =>
    box(w, h, d, x, y, z, mt);

  // --------------------------------------------------
  // 4. PRESSURE HULL AND STRUCTURE
  // --------------------------------------------------

  box(C.x * 2 + 0.2, 0.12, L, 0, C.floor - 0.06, zm, m.floor);
  box(C.x * 2 + 0.2, 0.12, L, 0, top + 0.06, zm, m.graphite);

  // Side bulkheads.
  box(0.12, C.h, L, -C.x - 0.05, C.floor + C.h / 2, zm, m.hull);
  
  const a = C.hz - C.hw;
  const b = C.hz + C.hw;
  const X = C.x + 0.05;

  // Right bulkhead with airlock opening.
  const wallR = (z0, z1, y0, y1) =>
    box(0.12, y1 - y0, z1 - z0,
      X, (y0 + y1) / 2, (z0 + z1) / 2, m.hull);

  wallR(C.z0, a, C.floor, top);
  wallR(b, C.z1, C.floor, top);
  wallR(a, b, C.floor + 2.02, top);

  // Aft pressure wall.
  box(C.x * 2, C.h, 0.14, 0,
    C.floor + C.h / 2, C.z0 - 0.06, m.hull);

  // Layered upper shoulder sections.
  for (const side of [-1, 1]) {
    const shoulder = box(0.46, 0.16, L - 0.3,
      side * (C.x - 0.24), top - 0.13, zm, m.graphite);

    shoulder.rotation.z = side * 0.55;

    // Inner metal trim.
    box(0.035, 0.035, L - 0.65,
      side * (C.x - 0.40), top - 0.27, zm, m.steel);
  }

  // Structural pressure rings.
  for (const z of [-2.35, 1.55]) {
    box(0.18, C.h - 0.22, 0.18,
      -C.x + 0.04, C.floor + C.h / 2, z, m.graphite);

    box(0.18, C.h - 0.22, 0.18,
      C.x - 0.04, C.floor + C.h / 2, z, m.graphite);

    box(C.x * 2 - 0.2, 0.16, 0.18,
      0, top - 0.08, z, m.graphite);

    box(C.x * 2 - 0.35, 0.025, 0.045,
      0, top - 0.17, z, m.amberMetal);
  }

  // Recessed side panel sections (skip starboard doorway zone so the hatch stays completely clear).
  for (const side of [-1, 1]) {
    for (const z of [-2.4, -0.7, 1.0]) {
      if (side === 1 && z === -0.7) continue;
      box(0.035, 0.72, 1.25,
        side * (C.x - 0.105), C.floor + 1.38, z, m.hullDark);

      box(0.025, 0.58, 1.08,
        side * (C.x - 0.075), C.floor + 1.38, z, m.hullLight);

      box(0.018, 0.48, 0.025,
        side * (C.x - 0.055), C.floor + 1.38, z - 0.49, m.steel);

      box(0.018, 0.48, 0.025,
        side * (C.x - 0.055), C.floor + 1.38, z + 0.49, m.steel);
    }
  }

  // --------------------------------------------------
  // 5. FLOOR DETAILS
  // --------------------------------------------------

  // Recessed floor perimeter.
  box(0.04, 0.025, L - 0.35,
    -C.x + 0.12, C.floor + 0.025, zm, m.graphite);

  box(0.04, 0.025, L - 0.35,
    C.x - 0.12, C.floor + 0.025, zm, m.graphite);

  // Walkway edge markings.
  for (const side of [-1, 1]) {
    box(0.025, 0.018, L - 0.8,
      side * 0.58, C.floor + 0.035, zm, m.amberMetal);
  }

  // Floor access plates.
  for (const z of [-2.3, -0.8, 0.8, 2.1]) {
    box(0.5, 0.018, 0.35, 0, C.floor + 0.015, z, m.hullDark);

    for (const x of [-0.2, 0.2]) {
      cyl("floor-fastener", 0.015, 0.035, 0.035,
        x, C.floor + 0.03, z, m.steel, root, 8);
    }
  }

  // --------------------------------------------------
  // 6. CEILING AND VENTILATION
  // --------------------------------------------------

  // Recessed ceiling service channel.
  box(1.65, 0.10, L - 0.55, 0, top - 0.05, zm, m.graphite);

  for (const z of [-2.3, -0.45, 1.4]) {
    box(1.30, 0.045, 0.26, 0, top - 0.12, z, m.hullDark);

    box(1.05, 0.018, 0.13, 0, top - 0.09, z, m.strip);
  }

  // Ceiling ventilation grilles.
  for (const z of [-1.65, 0.1]) {
    box(0.48, 0.035, 0.35, -0.88, top - 0.11, z, m.graphite);

    for (let i = 0; i < 6; i++) {
      box(0.40, 0.025, 0.018, -0.88,
        top - 0.08, z - 0.13 + i * 0.052, m.steel);
    }
  }

  // Side-wall ventilation grilles (keep starboard doorway clear).
  for (const side of [-1, 1]) {
    for (const z of [-2.0, 1.3]) {
      if (side === 1 && z === -2.0) continue;
      box(0.035, 0.30, 0.52,
        side * (C.x - 0.08), top - 0.65, z, m.graphite);

      for (let i = 0; i < 5; i++) {
        box(0.025, 0.025, 0.42,
          side * (C.x - 0.05), top - 0.77 + i * 0.06, z, m.steel);
      }
    }
  }

  // --------------------------------------------------
  // 7. AIRLOCK
  // --------------------------------------------------

  // Reinforced door frame.
  for (const z of [a, b]) {
    box(0.20, 2.06, 0.16,
      X - 0.02, C.floor + 1.03, z, m.graphite);

    box(0.025, 1.85, 0.045,
      X - 0.12, C.floor + 1.03, z, m.amberMetal);
  }

  box(0.20, 0.16, C.hw * 2 + 0.2,
    X - 0.02, C.floor + 2.05, C.hz, m.graphite);

  box(0.025, 0.035, C.hw * 2,
    X - 0.14, C.floor + 2.0, C.hz, m.amberMetal);

  // Sliding blast door.
  shipOps.door = box(0.10, 2.0, C.hw * 2,
    X, C.floor + 1.0, C.hz, m.graphite);

  // Door reinforcing rails (centered on sliding door).
  box(0.035, 1.65, 0.045,
    0, 0, 0, m.steel, shipOps.door);

  box(0.12, 0.09, C.hw * 1.8,
    -0.01, 0.42, 0, m.steel, shipOps.door);

  // Caution plate.
  box(0.26, 0.025, C.hw * 2,
    X - 0.12, C.floor + 0.015, C.hz, m.amberMetal);

  // Door grab handles.
  for (const z of [a - 0.17, b + 0.17]) {
    cyl("airlock-grab", 1.0, 0.035, 0.035,
      X - 0.20, C.floor + 1.0, z, m.steel);
  }

  // Airlock control terminal.
  box(0.055, 0.42, 0.26,
    C.x - 0.14, C.floor + 1.35, b + 0.30, m.graphite);

  box(0.065, 0.19, 0.15,
    C.x - 0.10, C.floor + 1.40, b + 0.30, m.teal);

  for (let i = 0; i < 3; i++) {
    box(0.025, 0.025, 0.08,
      C.x - 0.06, C.floor + 1.18 + i * 0.09,
      b + 0.30, i === 0 ? m.amber : m.steel);
  }

  // --------------------------------------------------
  // 8. COCKPIT
  // --------------------------------------------------

  // Front console base.
  box(C.x * 2, 0.42, 0.62,
    0, C.floor + 0.21, C.z1 - 0.20, m.graphite);

  box(C.x * 2 - 0.16, 0.10, 0.56,
    0, C.floor + 0.46, C.z1 - 0.20, m.hullDark);

  // Three separate instrument housings.
  const instrumentX = [-0.91, 0, 0.91];

  instrumentX.forEach((x, i) => {
    const w = i === 1 ? 0.78 : 0.68;

    const housing = box(w, 0.52, 0.09,
      x, C.floor + 0.99, C.z1 - 0.43, m.graphite);

    housing.rotation.x = -0.24;

    box(w - 0.10, 0.40, 0.025,
      x, C.floor + 1.00, C.z1 - 0.48,
      i === 1 ? m.glass : m.hullDark).rotation.x = -0.24;

    // Physical bezel controls.
    for (let j = 0; j < 3; j++) {
      cyl("cockpit-control", 0.025, 0.065, 0.065,
        x - 0.20 + j * 0.20, C.floor + 0.70,
        C.z1 - 0.43, j === 1 ? m.amberMetal : m.steel);
    }
  });

  // Keep the existing live cockpit monitor.
  const consoleTex = new BABYLON.DynamicTexture(
    "cabin-tex-console", { width: 768, height: 224 }, scene, true
  );

  const engTex = new BABYLON.DynamicTexture(
    "cabin-tex-eng", { width: 384, height: 256 }, scene, true
  );

  consoleTex.level = 1.2;
  engTex.level = 1.18;

  shipOps.consoleTex = consoleTex;
  shipOps.engTex = engTex;
  shipOps.monT = 0;

  const screenMat = new BABYLON.StandardMaterial("cabin-live-screen", scene);
  screenMat.diffuseColor = BABYLON.Color3.Black();
  screenMat.specularColor = BABYLON.Color3.Black();
  screenMat.emissiveColor = BABYLON.Color3.Black();
  screenMat.emissiveTexture = consoleTex;

  const engScreenMat = new BABYLON.StandardMaterial("cabin-eng-screen", scene);
  engScreenMat.diffuseColor = BABYLON.Color3.Black();
  engScreenMat.specularColor = BABYLON.Color3.Black();
  engScreenMat.emissiveColor = BABYLON.Color3.Black();
  engScreenMat.emissiveTexture = engTex;

  m.screen = screenMat;
  m.engScreen = engScreenMat;

  const mainScreen = plane(
    "cabin-main-screen", 1.95, 0.54,
    0, C.floor + 1.00, C.z1 - 0.53, screenMat
  );

  mainScreen.rotation.x = -0.24;

  // Instrument panel upper brow.
  box(2.7, 0.11, 0.28,
    0, top - 0.20, C.z1 - 0.34, m.graphite);

  // Windscreen pillars.
  for (const side of [-1, 1]) {
    const pillar = box(0.10, C.h + 0.08, 0.13,
      side * (C.x - 0.08), C.floor + C.h / 2, C.z1 - 0.04,
      m.graphite);

    pillar.rotation.z = side * 0.12;

    box(0.025, C.h * 0.68, 0.035,
      side * (C.x - 0.16), C.floor + C.h * 0.53,
      C.z1 - 0.11, m.steel).rotation.z = side * 0.12;
  }

  // --------------------------------------------------
  // 9. PILOT SEATS
  // --------------------------------------------------

  function createPilotSeat(sx, index) {
    const seat = new BABYLON.TransformNode(
      "expedition-pilot-seat-" + index, scene
    );

    seat.parent = root;
    seat.position.set(sx, C.floor, 2.38);

    // Pedestal and rotation mount.
    cyl("seat-pedestal", 0.32, 0.22, 0.30,
      0, 0.16, 0, m.graphite, seat);

    cyl("seat-adjuster", 0.08, 0.32, 0.32,
      0, 0.34, 0, m.steel, seat);

    // Seat pan with rounded-looking cushioning.
    box(0.55, 0.12, 0.55,
      0, 0.43, 0.04, m.graphite, seat);

    sphere("seat-base-cushion", 0, 0.51, 0.04,
      0.52, 0.15, 0.52, m.cushion, seat);

    // Backrest.
    const back = box(0.54, 0.88, 0.16,
      0, 0.91, -0.24, m.graphite, seat);

    back.rotation.x = -0.13;

    const pad = box(0.43, 0.70, 0.075,
      0, 0.91, -0.14, m.cushion, seat);

    pad.rotation.x = -0.13;

    // Soft lumbar and upper-back cushions.
    sphere("seat-lumbar", 0, 0.77, -0.08,
      0.39, 0.19, 0.08, m.cushionLight, seat);

    sphere("seat-upper", 0, 1.12, -0.08,
      0.38, 0.22, 0.08, m.cushion, seat);

    // Headrest.
    box(0.35, 0.20, 0.16,
      0, 1.40, -0.28, m.graphite, seat);

    sphere("seat-head-cushion", 0, 1.40, -0.17,
      0.30, 0.17, 0.08, m.cushionLight, seat);

    // Side bolsters.
    for (const side of [-1, 1]) {
      const bolster = box(0.10, 0.64, 0.22,
        side * 0.25, 0.83, -0.16, m.graphite, seat);

      bolster.rotation.x = -0.12;

      box(0.12, 0.08, 0.42,
        side * 0.30, 0.69, 0.06, m.cushionLight, seat);

      // Seat belt anchors.
      cyl("seat-belt-anchor", 0.07, 0.09, 0.09,
        side * 0.21, 0.57, 0.13, m.steel, seat);
    }

    // Restrained fabric stitching.
    for (const side of [-1, 1]) {
      box(0.015, 0.52, 0.018,
        side * 0.17, 0.88, -0.07, m.hullLight, seat);
    }

    return seat;
  }

  createPilotSeat(-0.70, 1);
  createPilotSeat(0.70, 2);

  // Flight yokes.
  for (const sx of [-0.70, 0.70]) {
    cyl("flight-yoke-column", 0.38, 0.055, 0.07,
      sx, C.floor + 0.78, C.z1 - 0.72, m.steel).rotation.x = -0.25;

    const grip = box(0.43, 0.06, 0.07,
      sx, C.floor + 0.97, C.z1 - 0.76, m.graphite);

    grip.rotation.z = 0.04;

    for (const side of [-1, 1]) {
      box(0.055, 0.15, 0.07,
        sx + side * 0.19, C.floor + 1.02,
        C.z1 - 0.76, m.graphite);
    }
  }

  // Central throttle assembly.
  box(0.34, 0.18, 0.40,
    0, C.floor + 0.75, C.z1 - 0.83, m.graphite);

  cyl("flight-throttle", 0.20, 0.065, 0.065,
    -0.08, C.floor + 0.94, C.z1 - 0.83, m.steel);

  box(0.12, 0.05, 0.08,
    -0.08, C.floor + 1.05, C.z1 - 0.83, m.amberMetal);

  // --------------------------------------------------
  // 10. PORT-SIDE EQUIPMENT BAY
  // --------------------------------------------------

  // Storage units.
  for (const z of [-0.95, 0.10]) {
    box(0.34, 1.30, 0.88,
      -C.x + 0.19, C.floor + 0.70, z, m.graphite);

    box(0.025, 1.12, 0.72,
      -C.x + 0.37, C.floor + 0.70, z, m.locker);

    // Door perimeter.
    box(0.025, 0.025, 0.75,
      -C.x + 0.39, C.floor + 1.27, z, m.steel);

    box(0.025, 0.025, 0.75,
      -C.x + 0.39, C.floor + 0.14, z, m.steel);

    // Recessed latch.
    box(0.035, 0.10, 0.12,
      -C.x + 0.40, C.floor + 0.76, z + 0.28, m.steel);

    // Identification strip.
    box(0.028, 0.07, 0.25,
      -C.x + 0.40, C.floor + 1.18, z - 0.23, m.amber);
  }

  // EVA suit mounting frame.
  box(0.40, 0.08, 0.80,
    -C.x + 0.20, C.floor + 0.12, 1.70, m.graphite);

  for (const z of [1.42, 1.98]) {
    cyl("suit-rack-support", 0.82, 0.055, 0.055,
      -C.x + 0.23, C.floor + 0.56, z, m.steel);

    sphere("suit-helmet", -C.x + 0.20, C.floor + 1.22, z,
      0.34, 0.34, 0.34, m.hullLight);
  }

  // O2 supply tanks.
  for (const z of [1.28, 1.72]) {
    cyl("oxygen-cylinder", 1.05, 0.24, 0.24,
      -C.x + 0.18, C.floor + 0.62, z, m.steel);

    cyl("oxygen-top-cap", 0.12, 0.18, 0.18,
      -C.x + 0.18, C.floor + 1.20, z, m.graphite);

    cyl("oxygen-band", 0.10, 0.25, 0.25,
      -C.x + 0.18, C.floor + 0.87, z, m.amberMetal);

    box(0.12, 0.12, 0.12,
      -C.x + 0.18, C.floor + 1.29, z, m.teal);
  }

  // --------------------------------------------------
  // 11. CREW BUNK
  // --------------------------------------------------

  box(0.76, 0.16, 1.48,
    -C.x + 0.40, C.floor + 0.42, -2.15, m.graphite);

  box(0.70, 0.12, 1.39,
    -C.x + 0.40, C.floor + 0.55, -2.15, m.cushion);

  // Mattress and pillow.
  sphere("crew-mattress", -C.x + 0.40, C.floor + 0.64, -2.15,
    0.67, 0.15, 1.34, m.cushion);

  sphere("crew-pillow", -C.x + 0.40, C.floor + 0.72, -2.67,
    0.50, 0.12, 0.20, m.cushionLight);

  // Bunk support and reading lamp.
  box(0.08, 0.65, 0.08,
    -C.x + 0.08, C.floor + 0.96, -2.65, m.steel);

  box(0.18, 0.055, 0.18,
    -C.x + 0.08, C.floor + 1.38, -2.65, m.amber);

  // Small overhead personal storage.
  box(0.72, 0.32, 0.52,
    -C.x + 0.40, C.floor + 1.76, -2.15, m.graphite);

  box(0.025, 0.19, 0.38,
    -C.x + 0.78, C.floor + 1.76, -2.15, m.steel);

  // --------------------------------------------------
  // 12. AFT ENGINEERING STATION
  // --------------------------------------------------

  box(2.1, 1.95, 0.35,
    0, C.floor + 0.98, C.z0 + 0.20, m.graphite);

  // Engineering monitor frame.
  box(1.36, 1.00, 0.08,
    0, C.floor + 1.35, C.z0 + 0.42, m.hullDark);

  const engScreen = plane(
    "cabin-eng-screen", 1.22, 0.82,
    0, C.floor + 1.35, C.z0 + 0.47, engScreenMat
  );

  engScreen.rotation.y = Math.PI;

  // Power distribution housings.
  for (const side of [-1, 1]) {
    const x = side * 0.83;

    box(0.32, 1.32, 0.28,
      x, C.floor + 0.85, C.z0 + 0.42, m.hull);

    box(0.23, 0.16, 0.035,
      x, C.floor + 1.32, C.z0 + 0.57, m.graphite);

    // Power cell.
    cyl("reactor-power-cell", 0.65, 0.15, 0.15,
      x, C.floor + 0.62, C.z0 + 0.48,
      side === -1 ? m.teal : m.amber);

    // Protective top and bottom mounts.
    box(0.25, 0.08, 0.23,
      x, C.floor + 1.01, C.z0 + 0.48, m.steel);

    box(0.25, 0.08, 0.23,
      x, C.floor + 0.23, C.z0 + 0.48, m.steel);
  }

  // Engineering maintenance conduits.
  for (const side of [-1, 1]) {
    cyl("engineering-conduit", 1.35, 0.055, 0.055,
      side * 1.12, C.floor + 0.95, C.z0 + 0.42, m.steel);
  }

  // --------------------------------------------------
  // 13. STARBOARD STORAGE / CARGO
  // --------------------------------------------------

  box(0.90, 0.07, 1.30,
    C.x - 0.55, C.floor + 0.035, -2.30, m.graphite);

  for (let i = 0; i < 2; i++) {
    const z = -2.60 + i * 0.52;

    box(0.48, 0.45, 0.46,
      C.x - 0.55, C.floor + 0.29, z, m.locker);

    box(0.05, 0.32, 0.05,
      C.x - 0.29, C.floor + 0.29, z, m.steel);

    box(0.04, 0.05, 0.24,
      C.x - 0.29, C.floor + 0.29, z, m.amberMetal);
  }

  // --------------------------------------------------
  // 14. CABLES AND SERVICE CONDUITS
  // --------------------------------------------------

  // Structural cable runs along the ceiling (port side only — keeps starboard airlock doorway unobstructed).
  for (const side of [-1]) {
    const cable = BABYLON.MeshBuilder.CreateTube(
      "cabin-service-cable",
      {
        path: [
          new V3(side * 1.22, top - 0.39, C.z0 + 0.35),
          new V3(side * 1.22, top - 0.39, -1.8),
          new V3(side * 1.22, top - 0.39, 0.0),
          new V3(side * 1.22, top - 0.39, C.z1 - 0.5)
        ],
        radius: 0.025,
        tessellation: 8
      }, scene
    );

    cable.parent = root;
    cable.material = m.graphite;
    cable.isPickable = false;
  }

  // --------------------------------------------------
  // 15. CEILING LIGHTING
  // --------------------------------------------------

  shipOps.strips = [-2.2, -0.4, 1.4].map((z, i) => {
    box(1.65, 0.08, 0.28,
      0, top - 0.04, z, m.graphite);

    return box(1.40, 0.025, 0.12,
      0, top - 0.085, z, m.strip.clone("cabin-strip-" + i));
  });

  // Physical light sources.
  const mkPL = (name, x, y, z, color, range, intensity) => {
    const light = new BABYLON.PointLight(
      name, new V3(x, y, z), scene
    );

    light.parent = root;
    light.diffuse = BABYLON.Color3.FromHexString(color);
    light.specular = new BABYLON.Color3(0.35, 0.37, 0.37);
    light.range = range;
    light.intensity = intensity;
    light.setEnabled(false);

    return light;
  };

  shipOps.cabinLights = [
    mkPL("cabin-main-light", 0, top - 0.42, 0,
      "#c5d0cc", 9, 0.95),

    mkPL("cabin-cockpit-light", 0, C.floor + 1.4, 2.3,
      "#9cb8b4", 5, 0.48),

    mkPL("cabin-engineering-light", 0, C.floor + 1.4, -2.2,
      "#c28d59", 5, 0.60),

    mkPL("cabin-crew-light", -1.0, C.floor + 1.3, -2.1,
      "#e0b17c", 3, 0.35)
  ];

  // --------------------------------------------------
  // 16. AIRLOCK STATUS LIGHT
  // --------------------------------------------------

  box(0.35, 0.08, 0.30,
    C.x - 0.20, C.floor + 2.16, C.hz, m.graphite);

  box(0.20, 0.025, 0.12,
    C.x - 0.20, C.floor + 2.21, C.hz, m.amber);

  // --------------------------------------------------
  // 17. LOOSE EQUIPMENT
  // --------------------------------------------------

  shipOps.loose = [
    [0.42, 0.42, 0.42, 1.02, 0.28, -2.55, m.crate],
    [0.38, 0.38, 0.38, 1.05, 0.24, -1.95, m.crate],
    [0.30, 0.22, 0.32, 1.02, 0.70, -2.48, m.hull],
    [0.12, 0.16, 0.12, -0.90, 0.98, 3.26, m.cushion],
    [0.30, 0.03, 0.22, 0.10, 0.96, 3.26, m.hull]
  ].map(([w, h, d, x, y, z, mt], i) => ({
    mesh: box(w, h, d, x, C.floor + y, z, mt),
    x, y: C.floor + y, z, i
  }));

  // --------------------------------------------------
  // 18. EXTERIOR HATCH (stairs/ramp removed — sliding blast door only)
  // --------------------------------------------------

  const hinge = shipOps.ramp =
    new BABYLON.TransformNode("ship-ramp", scene);

  hinge.parent = shipRoot;
  hinge.position.set(C.x, C.floor - 0.05, C.hz);
  hinge.setEnabled(false);

  // --------------------------------------------------
  // 19. EXTERIOR WIND EFFECT
  // --------------------------------------------------

  const wm = emissive("cabin-wind", "#cbdde3", 0.7);
  wm.alpha = 0.3;

  shipOps.windMat = wm;

  shipOps.wind = Array.from({ length: 26 }, () => {
    const s = box(0.025, 0.025, 1.8,
      0, 0, 0, wm, shipRoot, "cabin-wind-streak");

    s.setEnabled(false);

    return {
      mesh: s,
      x: (Math.random() < 0.7 ? 1 : -1) *
        (1.8 + Math.random() * 2.6),
      y: -0.6 + Math.random() * 3.2,
      z: -6 + Math.random() * 18,
      v: 0.7 + Math.random() * 0.6
    };
  });

  // --------------------------------------------------
  // 20. FINAL INITIALIZATION
  // --------------------------------------------------

  shipOps.cabinMats = m;

  showCabin(shipOps.cabin);
  drawCabinMonitors();
}
  function drawCabinMonitors(){
    const o=shipOps;if(!o.consoleTex||!o.engTex)return;
    const sc=currentShip(),hull=Math.round(shipSys.hull),fuel=Math.round(shipSys.fuel),shld=Math.round(shipPhys.shields),boost=Math.round(shipPhys.boostEnergy);
    const alt=Math.max(0,Math.round(shipAlt())),spd=Math.round(shipPhys.vel.length()*14);
    const hdg=String((Math.round(shipRoot.rotation.y*180/Math.PI)%360+360)%360).padStart(3,"0");
    const E=o.engine,H=o.hatch,alarm=H!=="CLOSED"&&(E==="RUNNING"||E==="STARTING");
    // 1. Wide Cockpit Console Monitor (768 x 224)
    {
      const c=o.consoleTex.getContext(),W=768,H2=224;
      c.fillStyle="#050b0f";c.fillRect(0,0,W,H2);
      const pane=(x,y,pw,ph,col)=>{c.fillStyle="rgba(8,20,26,0.92)";c.fillRect(x,y,pw,ph);c.strokeStyle=col;c.lineWidth=2;c.strokeRect(x,y,pw,ph);};
      const bar=(x,y,bw,lbl,v,col)=>{
        c.fillStyle="#789290";c.font="bold 13px monospace";c.fillText(lbl,x,y+11);
        c.fillStyle="rgba(30,52,58,0.9)";c.fillRect(x+54,y+1,bw-96,12);
        c.fillStyle=col;c.fillRect(x+54,y+1,(bw-96)*clamp(v/100,0,1),12);
        c.fillStyle="#e2f2ee";c.font="bold 13px monospace";c.fillText(String(v).padStart(3," ")+"%",x+bw-36,y+11);
      };
      // Left: live SYSTEMS bars
      pane(16,16,232,192,"rgba(94,224,208,0.55)");
      c.fillStyle="#5ee0d0";c.font="bold 15px monospace";c.fillText("SYSTEMS STATUS",30,42);
      bar(30,62,202,"HULL",hull,hull<40?"#ff6a55":"#5ee0d0");
      bar(30,96,202,"FUEL",fuel,fuel<25?"#ff6a55":"#e0a958");
      bar(30,130,202,"SHLD",shld,"#64b5ff");
      bar(30,164,202,"BOST",boost,"#8ccfc0");
      // Center: live NAV radar + flight readouts
      pane(264,16,240,192,alarm?"rgba(255,90,70,0.8)":"rgba(94,224,208,0.65)");
      c.strokeStyle="rgba(94,224,208,0.28)";c.lineWidth=1.5;
      [26,48,68].forEach(r=>{c.beginPath();c.arc(384,96,r,0,Math.PI*2);c.stroke();});
      c.beginPath();c.moveTo(316,96);c.lineTo(452,96);c.moveTo(384,28);c.lineTo(384,164);c.stroke();
      const sw=time*1.8;c.strokeStyle="rgba(94,224,208,0.75)";c.lineWidth=2;
      c.beginPath();c.moveTo(384,96);c.lineTo(384+Math.cos(sw)*66,96+Math.sin(sw)*66);c.stroke();
      c.fillStyle="#e0a958";c.beginPath();c.arc(412,72,4,0,Math.PI*2);c.fill();
      c.fillStyle="#8ccfc0";c.beginPath();c.moveTo(384,88);c.lineTo(391,103);c.lineTo(377,103);c.closePath();c.fill();
      c.fillStyle="#d6ece8";c.font="bold 13px monospace";
      c.fillText(`HDG ${hdg}°`,278,192);c.fillText(`ALT ${alt}M`,358,192);c.fillText(`${spd}K/H`,438,192);
      // Right: live PROPULSION & HATCH telemetry
      pane(520,16,232,192,alarm?"rgba(255,90,70,0.8)":"rgba(217,174,104,0.6)");
      c.fillStyle=alarm?"#ff6a55":"#e0a958";c.font="bold 15px monospace";c.fillText(sc.name.slice(0,18),534,42);
      c.fillStyle="#789290";c.font="12px monospace";c.fillText(`WORLD: ${(currentPlanet?.name||"—")}`,534,64);
      c.fillStyle=E==="RUNNING"?"#5ee0d0":E==="OFF"?"#8ea3a8":"#e0a958";
      c.font="bold 14px monospace";c.fillText(`ENGINE: ${E}`,534,90);
      c.fillStyle=H==="CLOSED"?"#5ee0d0":alarm?"#ff6a55":"#e0a958";
      c.fillText(`HATCH : ${H}`,534,114);
      // Live animated waveform
      c.strokeStyle=alarm?"#ff6a55":E==="RUNNING"?"#5ee0d0":"#4d7578";c.lineWidth=2.5;c.beginPath();
      const amp=E==="RUNNING"?20:E==="STARTING"?12:3;
      for(let x=0;x<200;x+=5){const y=162+Math.sin(x*0.09+time*(E==="RUNNING"?9:2))*amp+Math.cos(x*0.21-time*4)*(amp*0.35);x?c.lineTo(536+x,y):c.moveTo(536+x,y);}
      c.stroke();
      c.fillStyle="#789290";c.font="11px monospace";c.fillText(`O2 ${Math.round(state.oxygen)}%   TEMP ${env.bodyTemp?env.bodyTemp.toFixed(1):"37.0"}C`,534,196);
      o.consoleTex.update(true);
    }
    // 2. Aft Engineering / Power Monitor (384 x 256)
    {
      const c=o.engTex.getContext(),W=384,H2=256;
      c.fillStyle="#050b0f";c.fillRect(0,0,W,H2);
      c.strokeStyle=alarm?"#ff6a55":"rgba(94,224,208,0.6)";c.lineWidth=3;c.strokeRect(8,8,W-16,H2-16);
      c.fillStyle="#5ee0d0";c.font="bold 18px monospace";c.fillText("REACTOR / LIFE SUPPORT",24,38);
      [[hull,"HULL","#5ee0d0"],[fuel,"FUEL","#e0a958"],[shld,"SHLD","#64b5ff"],[Math.round(state.oxygen),"O2","#8ccfc0"]].forEach(([v,lbl,col],i)=>{
        const bx=30+i*86;
        c.fillStyle="#122229";c.fillRect(bx,60,52,126);
        c.fillStyle=v<25?"#ff6a55":col;
        const fh=Math.round(120*clamp(v/100,0,1));
        c.fillRect(bx+3,183-fh,46,fh);
        c.fillStyle="#dceee9";c.font="bold 14px monospace";c.fillText(`${v}%`,bx+10,206);
        c.fillStyle="#789290";c.font="12px monospace";c.fillText(lbl,bx+10,224);
      });
      c.fillStyle=alarm?"#ff6a55":H==="CLOSED"?"#5ee0d0":"#e0a958";
      c.font="bold 13px monospace";c.fillText(`AIRLOCK: ${H}   ·   ENG: ${E}`,26,242);
      o.engTex.update(true);
    }
  }
  function showCabin(on){
    if(shipOps.cabinRoot)shipOps.cabinRoot.setEnabled(on);
    if(shipOps.cabinLights)shipOps.cabinLights.forEach(l=>l.setEnabled(!!on));
    if(!shipRoot||shipOps.cabinShown===on)return;
    shipOps.cabinShown=on; // from inside, the cabin replaces the hull, gear and thruster meshes
    const own=new Set([shipOps.cabinRoot,shipOps.ramp,...(shipOps.wind||[]).map(w=>w.mesh)]);
    shipRoot.getChildren().forEach(c=>{if(!own.has(c))[c,...c.getChildMeshes(false)].forEach(m=>{if("layerMask" in m)m.layerMask=on?0:0x0FFFFFFF;});});
  }
  function cabinCamera(){
    const M=shipRoot.computeWorldMatrix(true),y=camState.shipYawOffset,p=camState.shipPitch-0.16;
    const pos=V3.TransformCoordinates(new V3(shipOps.px,CABIN.floor+1.62+shipOps.py+Math.sin(shipOps.bob)*0.025,shipOps.pz),M);
    return [pos,pos.add(V3.TransformNormal(new V3(Math.sin(y)*Math.cos(p),-Math.sin(p),Math.cos(y)*Math.cos(p)),M).scale(30))];
  }
  function moveInCabin(dt){
    const C=CABIN,o=shipOps,y=camState.shipYawOffset,panel=panelOpen();
    let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
    if(panel)f=r=0;
    const n=Math.hypot(f,r)||1,v=(keys.ShiftLeft||keys.ShiftRight?4.6:3)*dt/n;
    let x=o.px+(Math.sin(y)*f+Math.cos(y)*r)*v,z=o.pz+(Math.cos(y)*f-Math.sin(y)*r)*v;
    if(f||r)o.bob+=dt*10;
    if(!panel&&keys.Space&&o.py<=0)o.pvy=2.8;
    o.pvy-=8*dt;o.py=Math.min(C.h-1.85,Math.max(0,o.py+o.pvy*dt));if(o.py<=0)o.pvy=Math.max(0,o.pvy);
    // the doorway is the only opening, and only while the hatch stands open
    const through=o.hatch==="OPEN"&&o.hatchK>0.6&&Math.abs(z-C.hz)<C.hw-0.12;
    if(o.px>C.x-0.35)z=clamp(z,C.hz-C.hw+0.15,C.hz+C.hw-0.15);
    x=clamp(x,-C.x+0.55,through?C.x+0.6:C.x-0.38);z=clamp(z,C.z0+0.45,1.85);
    // Keep player out of cabin furniture/bulkhead fixtures (lockers, tanks, bunk, aft rack, cargo pad, seats)
    const cp={x,z};
    const fix=[[ -C.x+0.19,-0.95,0.22,0.48 ],[ -C.x+0.19,0.10,0.22,0.48 ], // port lockers
               [ -C.x+0.20,1.58,0.28,0.46 ],                              // EVA rack & O2 cylinders
               [ -C.x+0.40,-2.15,0.40,0.76 ],                             // crew bunk
               [ 0,C.z0+0.30,1.15,0.34 ],                                 // aft engineering station
               [ C.x-0.55,-2.30,0.48,0.68 ],                              // starboard cargo crates
               [ -0.70,2.38,0.36,0.40 ],[ 0.70,2.38,0.36,0.40 ]];         // pilot seats
    for(let k=0;k<2;k++)for(const [bx,bz,hx,hz] of fix)resolveBoxXZ(cp,bx,bz,hx,hz,1,0,0.26);
    o.px=clamp(cp.x,-C.x+0.55,through?C.x+0.6:C.x-0.38);
    o.pz=clamp(cp.z,C.z0+0.45,1.85);
    if(o.px>C.x+0.3){if(o.parked)finishDisembark();else bailOut();}
  }

  /* falling out, and the ship flying on without you */
  function bailOut(){
    const pos=V3.TransformCoordinates(new V3(CABIN.x+1.6,CABIN.floor,CABIN.hz),shipRoot.computeWorldMatrix(true));
    const v=shipPhys.vel.clone(),yaw=shipRoot.rotation.y,look=yaw+camState.shipYawOffset;
    resetShipOps({engine:"RUNNING",bootT:SHIP_OPS.boot,falling:true,unmanned:{vel:v.clone(),t:0,recall:false}});
    state.flying=false;state.flightSpeed=0;
    shipPhys.boosting=false;shipPhys.braking=false;shipPhys.autoDescent=false;shipPhys.lock=null;shipPhys.hardLock=null;shipPhys.lead=null;shipPhys.tracking=false;
    playerRoot.setEnabled(true);setPlayerBodyVisible(!camState.fpMode);if(fpWeaponRig)fpWeaponRig.setEnabled(camState.fpMode&&!state.dead);
    playerRoot.position.copyFrom(pos);playerRoot.position.y=Math.max(pos.y,walkHeight(pos.x,pos.z)+0.1);playerRoot.rotation.y=look;
    playerPhys.grounded=false;playerPhys.vy=v.y;playerPhys.knock.set(v.x+Math.cos(yaw)*3,0,v.z-Math.sin(yaw)*3);
    camState.yaw=look;camState.pitch=0.3;camState.radius=8.5;
    if(landingPad)landingPad.setEnabled(false);if(dustRing)dustRing.setEnabled(false);
    $("flightHud").classList.remove("active");
    scanner.docked=false;scanner.on=scanner.battery>0;camShake=Math.max(camShake,0.5);
    updateCamera(0);
    toast("YOU FELL FROM THE RANGER");
  }
  // Called from movePlayer after gravity
  function fallAssist(dt){
    if(!shipOps.falling)return;
    if(playerPhys.grounded){shipOps.falling=false;return;}
    playerPhys.vy=Math.max(playerPhys.vy,-SHIP_OPS.maxFall);
    const cells=state.inventory["Energy Cells"]||0;
    if(!keys.Space||cells<=0||playerPhys.vy>-9)return;
    playerPhys.vy=Math.min(-9,playerPhys.vy+(planetG()+30)*dt);
    shipOps.cellT+=dt*SHIP_OPS.cellsPerSec;
    const use=Math.min(cells,Math.floor(shipOps.cellT));if(use){shipOps.cellT-=use;state.inventory["Energy Cells"]=cells-use;}
    if(Math.random()<dt*24)spawnSpark(playerRoot.position.add(new V3((Math.random()-.5)*0.5,0.7,(Math.random()-.5)*0.5)),"#8fd8ff",0.5);
  }
  function recallShip(){
    const u=shipOps.unmanned;if(!u||state.flying||state.dead||fac.inside)return;
    if(u.recall)return;
    if(shipSys.fuel<=0){toast("RANGER HAS NO FUEL — IT CANNOT RETURN");return;}
    u.recall=true;u.spot=null;toast("RANGER RECALLED — INBOUND TO YOUR POSITION");
  }
  function recallSpot(p){ // flattest dry ground around the explorer
    let best=null,score=Infinity;
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,d=i%2?12:9,x=clamp(p.x+Math.cos(a)*d,-FLIGHT_BOUND,FLIGHT_BOUND),z=clamp(p.z+Math.sin(a)*d,-FLIGHT_BOUND,FLIGHT_BOUND),h=heightAt(x,z);
      const s=(1-terrainNormalAt(x,z).y)*40+Math.abs(h-p.y)+(basinBelow(h)?1000:0);
      if(s<score){score=s;best={x,z};}
    }
    return best;
  }
  function updateUnmanned(dt){
    const u=shipOps.unmanned,sp=shipRoot.position,pp=playerRoot.position;u.t+=dt;
    const want=u.vel.clone();let k=dt*0.5,floor=heightAt(sp.x,sp.z)+(u.recall?4:20);
    if(!u.recall){
      if(u.t>10||shipSys.fuel<=0)want.set(0,0,0); // autopilot slows to a hover so the ship can still be reached
      else want.y=0;
      if(want.lengthSquared()>1)burnFuel(dt,SHIP_SYS.fuelIdle);
    }else{
      burnFuel(dt,SHIP_SYS.fuelThrust);k=dt*6;
      if(shipOps.falling){
        const pv=new V3(playerPhys.knock.x,playerPhys.vy,playerPhys.knock.z),to=pp.add(pv.scale(0.15)).subtract(sp),d=to.length();
        if(V3.Distance(pp,sp)<SHIP_OPS.catchR){
          enterShip({airborne:true,cabin:[0,-1,Math.PI/2]});shipPhys.vel.set(pv.x*0.4,Math.max(-6,pv.y*0.2),pv.z*0.4);shipOps.holdVel=new V3(shipPhys.vel.x,2,shipPhys.vel.z);
          camShake=Math.max(camShake,0.6);toast("CAUGHT — CLOSE THE HATCH [Y] AND TAKE THE SEAT [F]");return;
        }
        want.copyFrom(to.scale(Math.min(SHIP_OPS.recallSpeed,d*3+12)/Math.max(d,0.01))).addInPlace(pv);k=dt*9;
      }else{
        if(!u.spot)u.spot=recallSpot(pp);
        const gy=shipGroundPose(u.spot.x,u.spot.z,shipRoot.rotation.y).y,dx=u.spot.x-sp.x,dz=u.spot.z-sp.z,d=Math.hypot(dx,dz),over=d<2.5;
        if(over&&sp.y-gy<0.5){
          shipPhys.gearDeploy=1;shipPhys.gearCompression=0;shipPhys.landingGear=true;applyGearPose(1,0);
          const yaw=shipRoot.rotation.y;resetShipOps({engine:"RUNNING",bootT:SHIP_OPS.boot});parkShip(u.spot.x,u.spot.z,yaw);
          toast("RANGER LANDED BESIDE YOU — HATCH OPEN");return;
        }
        const s=Math.min(120,d*1.6+1);want.set(dx/Math.max(d,0.01)*s,clamp((over?gy-1:gy+16)-sp.y,-40,40)*(over?0.9:1.4),dz/Math.max(d,0.01)*s);
        if(over)floor=gy-0.1;
      }
    }
    V3.LerpToRef(u.vel,want,Math.min(1,k),u.vel);
    sp.addInPlace(u.vel.scale(dt));
    if(sp.y<floor){sp.y+=(floor-sp.y)*Math.min(1,dt*(u.recall?12:3));u.vel.y=Math.max(0,u.vel.y);}
    for(const a of ["x","z"])if(Math.abs(sp[a])>FLIGHT_BOUND){sp[a]=Math.sign(sp[a])*FLIGHT_BOUND;u.vel[a]=0;}
    const R=shipRoot.rotation,L=(a,b)=>BABYLON.Scalar.Lerp(a,b,Math.min(1,dt*2.5));
    if(Math.hypot(u.vel.x,u.vel.z)>4)R.y+=angleDelta(R.y,Math.atan2(u.vel.x,u.vel.z))*Math.min(1,dt*3);
    R.x=L(R.x,0);R.z=L(R.z,0);
  }
  // Walk up the ramp of a parked ship with its hatch open
  function checkRampEntry(){
    if(state.flying||state.dead||shipOps.unmanned||shipOps.hatch!=="OPEN"||shipSys.crashed||fac.inside||fac.busy||!shipRoot){shipOps.lastLx=null;return;}
    const dx=playerRoot.position.x-shipRoot.position.x,dz=playerRoot.position.z-shipRoot.position.z;
    if(dx*dx+dz*dz>40||Math.abs(playerRoot.position.y-shipRoot.position.y)>4){shipOps.lastLx=null;return;}
    const c=Math.cos(shipRoot.rotation.y),s=Math.sin(shipRoot.rotation.y),lx=dx*c-dz*s,lz=dx*s+dz*c,last=shipOps.lastLx;shipOps.lastLx=lx;
    if(last!==null&&last!==undefined&&lx<last-0.004&&lx>1&&lx<2.9&&Math.abs(lz-CABIN.hz)<1){enterShip({cabin:[0.8,CABIN.hz,-Math.PI/2]});toast("ABOARD — TAKE THE PILOT SEAT [F]");}
  }

  function updateShipOps(dt){
    const o=shipOps,O=SHIP_OPS;
    buildShipCabin();
    if(o.engine==="STARTING"){o.engineT=Math.min(1,o.engineT+dt/O.start);
      if(o.engineT>=1){o.engine="RUNNING";toast(state.flying?(hatchSecure()?"ENGINES RUNNING — [SPACE] TO CLIMB":"⚠ ENGINES RUNNING — HATCH UNSECURED [Y]"):"RANGER ENGINES RUNNING");}}
    else if(o.engine==="STOPPING"){o.engineT=Math.min(1,o.engineT+dt/O.stop);if(o.engineT>=1){o.engine="OFF";o.engineT=0;}}
    o.glow=o.engine==="RUNNING"?1:o.engine==="STARTING"?o.engineT*(1+0.5*Math.sin(o.engineT*Math.PI)):o.engine==="STOPPING"?1-o.engineT:0;
    if(o.hatch==="CLOSING"){o.hatchT+=dt/O.close;o.hatchK=Math.max(0,1-o.hatchT);
      if(o.hatchT>=1){o.hatch="CLOSED";o.hatchK=0;o.lockFlash=0.7;camShake=Math.max(camShake,0.14);toast("HATCH CLOSED & LOCKED");}}
    else if(o.hatch==="OPEN")o.hatchK=Math.min(1,o.hatchK+dt/0.6);
    if(o.lockFlash>0)o.lockFlash-=dt;
    // Cockpit HUD & cabin lighting power up when the engine starts, and power down when shut off
    if(o.engine==="RUNNING"||o.engine==="STARTING")o.bootT=Math.min(O.boot,o.bootT+dt);
    else o.bootT=Math.max(0,o.bootT-dt*(o.engine==="STOPPING"?1.0:1.6));
    if(o.exitT>0){o.exitT-=dt;if(o.exitT<=0&&state.flying&&o.parked){finishDisembark();}}
    if(state.flying){if(o.cabin)moveInCabin(dt);}
    else{
      if(o.falling&&playerPhys.grounded)o.falling=false;
      if(o.unmanned)updateUnmanned(dt);
      if(!state.flying)updateThrusters(dt,o.unmanned?o.unmanned.vel.length():0);
      checkRampEntry();
    }
    updateHatchFX(dt);syncPreflightHUD();
  }
  function updateHatchFX(dt){
    const o=shipOps,shell=$("game-shell"),open=o.hatchK>0.05,air=shipAirborne(),alt=air?shipAlt():0;
    const alarm=state.flying&&open&&(o.engine==="RUNNING"||o.engine==="STARTING");
    const speed=air?shipPhys.vel.length():0,wind=air&&open?o.hatchK*clamp((280-alt)/160,0,1)*clamp(speed/40,0.12,1):0; // no air, no wind in orbit
    o.windK=wind;
    if(wind>0)camShake=Math.max(camShake,wind*0.13);
    shell.classList.toggle("hatch-alarm",alarm);shell.classList.toggle("in-cabin",!!(state.flying&&o.cabin));
    const m=o.cabinMats,C=(r,g,b)=>new BABYLON.Color3(r,g,b),blink=Math.sin(time*5)>0;
    m.alarm.emissiveColor=alarm?(blink?C(1,0.12,0.06):C(0.25,0.02,0.02)):hatchSecure()?C(0.2,0.8,0.5):C(0.75,0.55,0.15);
    m.edge.emissiveColor=alarm?C(1,0.3,0.12):hatchSecure()?C(0.25,0.7,0.6):C(0.9,0.68,0.25);
    if(o.cabin){
      const boot=clamp((o.bootT-0.25)/1.1,0,1);
      o.strips.forEach((s,i)=>{
        const on=clamp((o.bootT-0.3-i*0.45)*4,0,1)*(alarm&&air?0.55:1);
        s.material.emissiveColor=alarm&&blink?C(1*on,0.22*on,0.12*on):C(0.78*on,0.93*on,1.0*on);
      });
      // Keep subtle ambient bounce low so real cool-teal + warm-amber PointLights sculpt depth
      [["wall","#2a343b"],["dark","#151c22"],["steel","#5e6e78"],["floor","#1d262b"],["seat","#593a28"],["crate","#8c6c3b"],["trim","#c98d3c"],["locker","#344952"],["bed","#26343d"]].forEach(([k,h])=>{
        if(!m[k])return;
        m[k].emissiveColor=BABYLON.Color3.FromHexString(h).scale(0.08*boot);
        if(alarm&&blink)m[k].emissiveColor.r+=0.08;
      });
      // Drive the 3 real interior PointLights (main cool-blue, cockpit teal, aft warm amber)
      if(o.cabinLights){
        const [mainL,cpL,aftL]=o.cabinLights;
        const pwr=clamp((o.bootT-0.2)*2.5,0,1);
        if(mainL){
          mainL.diffuse=alarm?(blink?C(1,0.22,0.14):C(0.55,0.16,0.12)):C(0.71,0.86,0.93);
          mainL.intensity=(alarm?(blink?1.3:0.4):1.15)*pwr;
        }
        if(cpL){
          cpL.diffuse=alarm?C(1,0.35,0.18):C(0.30,0.88,0.82);
          cpL.intensity=(alarm?0.65:0.85)*clamp((o.bootT-0.1)*2.5,0,1);
        }
        if(aftL){
          aftL.diffuse=alarm?C(1,0.28,0.15):C(1.0,0.60,0.26);
          aftL.intensity=(alarm?0.65:1.10)*clamp((o.bootT-0.4)*2.5,0,1);
        }
      }
      if(m.coveBlue)m.coveBlue.emissiveColor=alarm?(blink?C(0.95,0.15,0.1):C(0.25,0.03,0.03)):C(0.18,0.62,0.95).scale(0.4+0.6*boot);
      // Keep emissiveColor at BLACK so the DynamicTexture never washes out white!
      if(m.screen)m.screen.emissiveColor=C(0,0,0);
      if(m.engScreen)m.engScreen.emissiveColor=C(0,0,0);
      if(o.consoleTex)o.consoleTex.level=clamp((o.bootT-0.1)*2.0,0.15,1.2);
      if(o.engTex)o.engTex.level=clamp((o.bootT-0.25)*2.0,0.15,1.18);
      o.monT=(o.monT||0)-dt;
      if(o.monT<=0){o.monT=0.2;drawCabinMonitors();}
    }
    o.door.position.z=CABIN.hz-o.hatchK*CABIN.hw*2*0.97;
    // Stairs/ramp removed — keep only the sliding blast door
    if(o.ramp)o.ramp.setEnabled(false);
    o.wind.forEach(w=>{const on=wind>0.05;if(w.mesh.isEnabled(false)!==on)w.mesh.setEnabled(on);if(!on)return;
      w.z-=dt*(20+speed)*w.v;if(w.z<-8)w.z=12;w.mesh.position.set(w.x,w.y,w.z);w.mesh.scaling.z=0.5+wind;});
    o.windMat.alpha=0.12+0.3*wind;
    const float=air&&alt>280?0.06:0;
    if(o.cabin)o.loose.forEach(l=>{const a=wind*0.05;l.mesh.position.set(l.x+Math.sin(time*31+l.i*2)*a,l.y+Math.abs(Math.sin(time*23+l.i*3))*a+float*(1+Math.sin(time*0.8+l.i)),l.z+Math.sin(time*27+l.i)*a);l.mesh.rotation.y=Math.sin(time*19+l.i)*wind*0.16;});
    const tag=$("ckLoose");if(tag)tag.style.transform=`rotate(${(Math.sin(time*2)*(1+wind*7)+Math.sin(time*29)*wind*13).toFixed(1)}deg)`;
    const boot=state.flying?o.bootT:0;[["ck-left",0.35],["ck-center",0.8],["ck-right",1.25]].forEach(([c,t])=>{const e=document.querySelector("."+c);if(e)e.classList.toggle("pw-off",boot<t);});
  }
  function syncPreflightHUD(){
    const o=shipOps,hud=$("preflightHud"),fab=$("recallFab");if(!hud)return;
    const E=o.engine,H=o.hatch,air=shipAirborne(),boot=E==="STARTING"&&o.bootT<SHIP_OPS.boot,alarm=H!=="CLOSED"&&(E==="RUNNING"||E==="STARTING");
    const full=state.flying&&!shipSys.crashing&&(!air||H!=="CLOSED"||o.cabin),show=full||(IS_TOUCH&&state.flying&&!shipSys.crashing);
    const busy=travelBusy()||!!shipPhys.pulseTarget;
    const sig=[show,full,E,Math.round(o.engineT*20),H,air,boot,o.cabin,busy,o.lockFlash>0].join();
    if(sig!==o.sig){
      o.sig=sig;hud.classList.toggle("hidden",!show);hud.classList.toggle("mini",show&&(!full||(IS_TOUCH&&o.cabin)));hud.classList.toggle("air",air);
      hud.classList.toggle("warn",H!=="CLOSED"&&!alarm);hud.classList.toggle("danger",alarm);hud.classList.toggle("locked",o.lockFlash>0);
      const set=(id,t,c)=>{const e=$(id);e.textContent=t;if(c!==undefined)e.className=c;};
      set("pfSysState",boot?"POWERING UP…":air?"IN FLIGHT":E==="OFF"?"ENGINE OFFLINE":"SYSTEM ONLINE");
      set("pfHatchState",H==="CLOSED"?"CLOSED / LOCKED":H==="CLOSING"?"CLOSING…":"OPEN",H==="CLOSED"?"":alarm?"pf-danger":"pf-warn");
      set("pfEngineState",E==="OFF"?"OFF · READY":E==="STARTING"?`STARTING ${Math.round(o.engineT*100)}%`:E==="STOPPING"?"SHUTTING DOWN":"RUNNING",E==="RUNNING"?"":E==="OFF"?"pf-dim":"pf-warn");
      $("pfAlert").classList.toggle("hidden",H==="CLOSED");$("pfAlert").classList.toggle("danger",alarm);
      set("pfAlertTitle",alarm?"HATCH UNSECURED":"HATCH WARNING");
      set("pfAlertText",air?"Hatch open in flight. Close it, and stay clear of the doorway.":"Cabin hatch unsecured. Close hatch before atmospheric ascent.");
      const btn=(id,t,off)=>{const b=$(id);b.textContent=IS_TOUCH?t.replace(/ \[.\]$/,""):t;b.disabled=!!off;};
      btn("pfHatchBtn",H==="CLOSED"?"OPEN HATCH [Y]":H==="CLOSING"?"CLOSING…":"CLOSE HATCH [Y]",H==="CLOSING"||busy);
      btn("pfEngineBtn",E==="RUNNING"||E==="STARTING"?"ENGINE STOP [↵]":"ENGINE START [↵]",air&&E==="RUNNING");
      $("pfEngineBtn").classList.toggle("running",E==="RUNNING"||E==="STARTING");
      btn("pfSeatBtn",o.cabin?"TAKE SEAT [F]":"LEAVE SEAT [0]",busy);btn("pfExitBtn",o.cabin||air?"EXIT SHIP":"EXIT SHIP [F]",air);
    }
    const lost=!!o.unmanned&&!state.flying&&!state.dead;fab.classList.toggle("hidden",!lost);
    if(lost){
      const h=Math.max(0,playerRoot.position.y-walkHeight(playerRoot.position.x,playerRoot.position.z)),brake=o.falling&&-playerPhys.vy>14&&h<-playerPhys.vy*1.6;
      const t=`${o.unmanned.recall?"RANGER INBOUND":`▲ RECALL RANGER${IS_TOUCH?"":" [ENTER]"}`} · ${Math.round(V3.Distance(playerRoot.position,shipRoot.position))} M`+(o.falling?`\nALT ${Math.round(h)} M · ${brake?"BRAKE NOW — ":""}HOLD ${IS_TOUCH?"JUMP":"SPACE"} FOR SUIT THRUSTERS (${state.inventory["Energy Cells"]||0} CELLS)`:"");
      if(fab.textContent!==t)fab.textContent=t;fab.classList.toggle("brake",brake);
    }
  }
  [["pfHatchBtn",toggleHatch],["pfEngineBtn",toggleEngine],["pfSeatBtn",toggleSeat],["pfExitBtn",exitShip],["recallFab",recallShip]].forEach(([id,fn])=>{
    const b=$(id);b.tabIndex=-1;b.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();});
    b.addEventListener("click",()=>{ // never keep focus: Space and Enter are flight keys
      b.blur();if(state.paused||state.dead)return;fn();
      if(!IS_TOUCH&&state.flying&&(shipOps.cabin||(shipOps.hatch!=="OPEN"&&(shipOps.engine==="STARTING"||shipOps.engine==="RUNNING"))))lockPointer();
    });
  });
  const CABIN_KEYS=new Set(["Enter","KeyY","Digit0","KeyF","KeyI","KeyJ","KeyM","KeyK","KeyO","KeyU","Escape"]);
  window.addEventListener("keydown",e=>{
    if(state.paused||state.dead||(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA")))return;
    if(state.flying&&shipOps.cabin&&!CABIN_KEYS.has(e.code)){keys[e.code]=true;if(e.code==="Space"||e.code==="Tab"||e.code.startsWith("Arrow"))e.preventDefault();e.stopImmediatePropagation();return;} // walking, not flying
    if(e.repeat||panelOpen())return;
    if(e.code==="Enter"){if(state.flying)toggleEngine();else recallShip();}
    else if(e.code==="KeyY"&&state.flying)toggleHatch();
    else if(e.code==="Digit0"&&state.flying)toggleSeat();
  },true);

  function toggleFlight(){
    if(!shipRoot||shipSys.crashing||fac.busy)return;
    if(!state.flying){
      if(shipSys.crashed){toast(`RANGER DISABLED — HULL ${Math.round(shipSys.hull)}% · REPAIR TO ${SHIP_SYS.flyHull}% [K]`);return;}
      const distance=BABYLON.Vector3.Distance(playerRoot.position,shipRoot.position);
      if(distance>23){toast("RANGER OUT OF RANGE — APPROACH THE SHIP");return;}
      const airborne=!!shipOps.unmanned; // reached the ship while it flies on without you
      enterShip({airborne,cabin:airborne?[0,CABIN.hz,Math.PI/2]:null});
      toast(airborne?"BACK ABOARD — TAKE THE SEAT [F]":shipSys.fuel<=0?"ABOARD — FUEL EMPTY · LOAD FUEL CELLS [K]":"COCKPIT ONLINE — CLOSE HATCH [Y] · START ENGINE [ENTER]");
    }else if(shipOps.cabin){toggleSeat();
    }else if(shipOps.parked){exitShip();
    }else{
      if(shipPhys.autoLanding){
        shipPhys.autoLanding=false;shipPhys.touchdownTimer=-1;
        toast("LANDING ABORTED — MANUAL CONTROL");
        return;
      }
      const gY=heightAt(shipRoot.position.x,shipRoot.position.z);
      const alt=Math.max(0,shipRoot.position.y-gY);
      const spd=shipPhys.vel.length();
      if(alt<=2.5&&spd<8&&shipPhys.gearDeploy>0.65){
        touchdownAboard();
      }else{
        shipPhys.autoLanding=true;shipPhys.autoDescent=false;
        shipPhys.touchdownTimer=-1;
        shipPhys.boosting=false;
        shipPhys.braking=false;
        shipPhys.manualGear=true;
        shipPhys.autoLevel=true;
        toast("AUTO-LANDING SEQUENCE ENGAGED — [F] TO ABORT");
      }
    }
  }
  /* ---------- ship cannons ----------
     Alternating twin barrels converge on the reticle's aim point. Bolts inherit the ship's velocity.
     A hostile near the reticle is soft-locked; TAB (or RMB in flight) hard-locks hostile ships and cycles targets.
     While hard-locked, the gimballed cannons auto-track the lead pip inside SHIP_GUNS.gimbal, and holding RMB
     gently steers the ship's nose onto the target. Every shot adds heat; at 100 the guns lock out until cooled. */
  const SHIP_GUNS={interval:0.085,speed:380,damage:20,splashR:3.2,splashK:0.35,impulse:900,
    heat:3.0,cool:36,coolDelay:0.25,resume:35,gimbal:0.62,assist:0.22,lockCone:0.28,lockKeep:0.48,
    range:1400,lockRange:1800,life:3.8,spread:0.0018,
    barrels:[new BABYLON.Vector3(-1.8,0.85,5.4),new BABYLON.Vector3(1.8,0.85,5.4)],
    bore:new BABYLON.Vector3(0,0.85,5.4)};
  function getLockCandidates(){
    if(!shipRoot)return[];
    const sp=shipRoot.position,G=SHIP_GUNS;
    const raiders=[],others=[];
    for(const m of monsters){
      if(m.dead||!m.root||m.root.isDisposed?.())continue;
      const d=V3.Distance(monsterCenter(m),sp);
      if(d<5||d>G.lockRange)continue;
      if(m.cfg.kind==="raider")raiders.push({m,d});
      else if(d<950)others.push({m,d});
    }
    raiders.sort((a,b)=>a.d-b.d);
    others.sort((a,b)=>a.d-b.d);
    return raiders.length?raiders:others;
  }
  function cycleShipLock(nearestOnly=false){
    if(!state.flying||!shipRoot)return null;
    const list=getLockCandidates();
    if(!list.length){
      shipPhys.hardLock=null;shipPhys.tracking=false;
      if(!nearestOnly)toast("NO HOSTILE SHIPS IN RANGE");
      return null;
    }
    let idx=0;
    if(!nearestOnly&&shipPhys.hardLock){
      const cur=list.findIndex(x=>x.m===shipPhys.hardLock);
      if(cur>=0)idx=(cur+1)%list.length;
    }
    const pick=list[idx];
    shipPhys.hardLock=pick.m;shipPhys.lock=pick.m;shipPhys.lockT=0;
    toast(`LOCKED — ${pick.m.cfg.name.toUpperCase()} (${Math.round(pick.d)} M)`);
    return pick.m;
  }
  let boltBase=null,shipFlashes=null;
  const shipForward=()=>{const p=shipRoot.rotation.x,y=shipRoot.rotation.y;
    return new BABYLON.Vector3(Math.sin(y)*Math.cos(p),-Math.sin(p),Math.cos(y)*Math.cos(p)).normalize();};
  function ensureShipGunFX(){
    if(boltBase)return;
    const bm=new BABYLON.StandardMaterial("ship-bolt-mat",scene);
    bm.emissiveColor=new BABYLON.Color3(0.80,0.93,1.0);bm.disableLighting=true;
    boltBase=BABYLON.MeshBuilder.CreateCylinder("ship-bolt",{height:3.4,diameterTop:0.08,diameterBottom:0.2,tessellation:8},scene);
    boltBase.rotation.x=Math.PI/2;boltBase.bakeCurrentTransformIntoVertices(); // long axis -> +Z for lookAt
    boltBase.material=bm;boltBase.isPickable=false;
    boltBase.position.set(0,-1e5,0); // template parked out of view; bolts are cheap instances of it
    const fm=new BABYLON.StandardMaterial("ship-flash-mat",scene);
    fm.emissiveColor=new BABYLON.Color3(1,0.94,0.84);fm.disableLighting=true;fm.alpha=0.85;
    shipFlashes=SHIP_GUNS.barrels.map((b,i)=>{
      const f=BABYLON.MeshBuilder.CreateSphere("ship-flash-"+i,{diameter:0.7,segments:8},scene);
      f.material=fm;f.parent=shipRoot;f.position.copyFrom(b);f.position.z+=0.6;f.isPickable=false;f.setEnabled(false);
      return f;
    });
  }
  function firePlasmaCannons(){
    if(!shipRoot||shipPhys.fireCooldown>0||shipPhys.overheated||shipOps.cabin||shipOps.engine!=="RUNNING")return;
    ensureShipGunFX();
    const G=SHIP_GUNS;
    shipPhys.fireCooldown=G.interval;
    const bi=shipPhys.barrel;shipPhys.barrel=1-bi;
    const muzzle=BABYLON.Vector3.TransformCoordinates(G.barrels[bi],shipRoot.computeWorldMatrix(true));
    const aim=shipPhys.aimPoint||muzzle.add(shipForward().scale(420));
    const dir=aim.subtract(muzzle);
    if(dir.lengthSquared()<1e-4)dir.copyFrom(shipForward());
    dir.normalize();
    dir.x+=(Math.random()-.5)*2*G.spread;dir.y+=(Math.random()-.5)*2*G.spread;dir.z+=(Math.random()-.5)*2*G.spread;dir.normalize();
    const vel=dir.scale(G.speed).addInPlace(shipPhys.vel); // inherit the ship's momentum
    const mesh=boltBase.createInstance("ship-bolt");
    mesh.isPickable=false;mesh.position.copyFrom(muzzle);mesh.lookAt(muzzle.add(vel));
    plasmaBolts.push({mesh,pos:muzzle.clone(),vel,life:G.life});
    shipPhys.heat=Math.min(100,shipPhys.heat+G.heat*(currentShip().heatMul||1));shipPhys.coolT=G.coolDelay;
    if(shipPhys.heat>=100){shipPhys.overheated=true;toast("CANNONS OVERHEATED — VENTING");}
    const f=shipFlashes[bi];
    f.setEnabled(true);f.scaling.set(0.6+Math.random()*0.4,0.6+Math.random()*0.4,1.4+Math.random()*0.8);
    shipPhys.flashT=0.045;shipPhys.gunKick=1;
    if(shipPhys.camMode===1)camShake=Math.max(camShake,0.03);
  }
  // Where to aim so a bolt (ship velocity + muzzle speed) meets a target moving at Vt. Returns the aim point or null.
  function interceptPoint(S,P,Vt){
    const s=SHIP_GUNS.speed,Vr=Vt.subtract(shipPhys.vel),D=P.subtract(S);
    const a=V3.Dot(Vr,Vr)-s*s,b=2*V3.Dot(D,Vr),c=V3.Dot(D,D);
    let t;
    if(Math.abs(a)<1e-6)t=b!==0?-c/b:-1;
    else{
      const disc=b*b-4*a*c;if(disc<0)return null;
      const r=Math.sqrt(disc),t1=(-b-r)/(2*a),t2=(-b+r)/(2*a);
      t=Math.min(t1,t2)>0?Math.min(t1,t2):Math.max(t1,t2);
    }
    if(!(t>0)||t>SHIP_GUNS.life)return null;
    return P.add(Vr.scale(t));
  }
  // Distance along a ray to the terrain (bisection-refined), or -1 if it stays clear.
  function rayTerrain(o,d,maxT){
    for(let t=10;t<maxT;t+=8){
      const p=o.add(d.scale(t));
      if(p.y<heightAt(p.x,p.z)){
        let lo=t-8,hi=t;
        for(let k=0;k<6;k++){const mid=(lo+hi)/2,q=o.add(d.scale(mid));if(q.y<heightAt(q.x,q.z))hi=mid;else lo=mid;}
        return hi;
      }
    }
    return -1;
  }
  // Per frame while flying (after the camera moved): target lock, lead, aim point and gimbal limit.
  function updateShipAim(dt){
    if(!state.flying||!shipRoot){shipPhys.lock=null;shipPhys.hardLock=null;shipPhys.tracking=false;shipPhys.lead=null;shipPhys.aimPoint=null;return;}
    const G=SHIP_GUNS,fwd=shipForward();
    const S=BABYLON.Vector3.TransformCoordinates(G.bore,shipRoot.computeWorldMatrix(true));
    // Aim ray: the view in the cockpit/nose cameras (free-look aims, within the gimbal); the ship's boresight in chase views
    const fromView=shipPhys.camMode===1||shipPhys.camMode===2;
    const o=fromView?aimOrigin:S,d=fromView?aimDir:fwd;
    // Validate existing hard-lock
    if(shipPhys.hardLock&&(shipPhys.hardLock.dead||shipPhys.hardLock.root?.isDisposed?.()||V3.Distance(monsterCenter(shipPhys.hardLock),S)>G.lockRange*1.25)){
      shipPhys.hardLock=null;shipPhys.tracking=false;
    }
    // Holding RMB in flight auto-locks the nearest hostile ship so RMB = lock & track target
    const wantsTrack=weaponState.aimHeld&&!shipSys.crashing&&!shipPhys.autoLanding&&!shipPhys.pulseTarget&&panelOpen()===false;
    if(wantsTrack&&!shipPhys.hardLock)cycleShipLock(true);
    // Lock: manual hard-lock always wins; otherwise soft-lock prefers hostile raiders closest to the aim ray
    const prev=shipPhys.lock;let lock=shipPhys.hardLock,best=Infinity;
    if(!lock){
      for(const m of monsters){
        if(m.dead||!m.root||m.root.isDisposed?.())continue;
        const v=monsterCenter(m).subtract(o),dist=v.length();
        if(dist<5||dist>G.range)continue;
        const ang=Math.acos(clamp(V3.Dot(v.scaleInPlace(1/dist),d),-1,1));
        const cone=m===prev?G.lockKeep:G.lockCone;
        const isRaider=m.cfg.kind==="raider";
        const score=ang-(m===prev?0.06:0)-(isRaider?0.12:0);
        if(ang<cone&&score<best){best=score;lock=m;}
      }
    }
    if(lock!==prev)shipPhys.lockT=0;
    shipPhys.lock=lock;shipPhys.lockT=Math.min(1,shipPhys.lockT+dt*4);
    shipPhys.tracking=!!(wantsTrack&&lock);
    // Aim point: terrain under the ray, or 420 m out
    const hit=rayTerrain(o,d,G.range);
    let aim=o.add(d.scale(hit>0?hit:420));
    shipPhys.lead=null;shipPhys.assist=false;
    if(lock){
      const lp=interceptPoint(S,monsterCenter(lock),lock.vel)||monsterCenter(lock);
      shipPhys.lead=lp;
      const ld=lp.subtract(o).normalize();
      const angToLead=Math.acos(clamp(V3.Dot(ld,d),-1,1));
      const hardLocked=lock===shipPhys.hardLock;
      // Hard-locked targets auto-track anywhere inside the gimbal cone; soft-locked within G.assist
      if(hardLocked||angToLead<G.assist){aim=lp;shipPhys.assist=true;}
    }
    // Gimbal limit relative to the nose
    let gd=aim.subtract(S);const gl=Math.max(gd.length(),1e-6);gd.scaleInPlace(1/gl);
    const cosA=V3.Dot(gd,fwd);shipPhys.gimbaled=false;
    if(cosA<Math.cos(G.gimbal)){
      const perp=gd.subtract(fwd.scale(cosA)),pl=perp.length();
      gd=pl>1e-5?fwd.scale(Math.cos(G.gimbal)).add(perp.scaleInPlace(1/pl).scale(Math.sin(G.gimbal))):fwd.clone();
      aim=S.add(gd.scale(Math.min(gl,420)));shipPhys.gimbaled=true;shipPhys.assist=false;
    }
    shipPhys.aimPoint=aim;
  }
  function boltImpact(p,onTerrain){
    const G=SHIP_GUNS;
    if(onTerrain){
      spawnSpark(p,"#ffe4c2",1.3);spawnDust(p);
      for(const m of monsters){ // small plasma splash
        if(m.dead)continue;
        const c=monsterCenter(m),dd=V3.Distance(c,p),reach=G.splashR+m.radius;
        if(dd<reach){const k=1-dd/reach,dir=c.subtract(p);dir.y=Math.max(dir.y,0)+0.6;dir.normalize();damageMonster(m,G.damage*(currentShip().attMul||1)*G.splashK*k,dir.scale(G.impulse*0.6*k));}
      }
    }else spawnSpark(p,"#e3f4ff",1.0);
    for(let j=resources.length-1;j>=0;j--){
      const r=resources[j];
      if(!r.metadata?.collectible||r.isDisposed())continue;
      if(V3.Distance(p,r.position)<4){mineDeposit(r,"MINERAL MINED BY SHIP CANNON — +3 FERRITE DUST");break;}
    }
  }
  function updatePlasmaBolts(dt){
    const G=SHIP_GUNS;
    // heat venting, muzzle flash and recoil timers
    if(shipPhys.coolT>0)shipPhys.coolT-=dt;
    else shipPhys.heat=Math.max(0,shipPhys.heat-G.cool*dt);
    if(shipPhys.overheated&&shipPhys.heat<=G.resume){shipPhys.overheated=false;toast("CANNONS VENTED — READY");}
    if(shipPhys.flashT>0){shipPhys.flashT-=dt;if(shipPhys.flashT<=0&&shipFlashes)shipFlashes.forEach(f=>f.setEnabled(false));}
    shipPhys.gunKick*=Math.exp(-14*dt);
    if(hitFlashT>0)hitFlashT-=dt;
    for(let i=plasmaBolts.length-1;i>=0;i--){
      const b=plasmaBolts[i];
      b.life-=dt;
      const next=b.pos.add(b.vel.scale(dt));
      let done=false;
      // swept hit test along this frame's path, so fast bolts cannot tunnel through a target
      for(const m of monsters){
        if(m.dead)continue;
        const h=segClosest(b.pos,next,monsterCenter(m));
        const hitPad=m.cfg.kind==="raider"?2.2:0.6;
        if(h.d<m.radius+hitPad){
          damageMonster(m,G.damage*(currentShip().attMul||1),b.vel.normalizeToNew().scale(G.impulse));
          boltImpact(h.p,false);done=true;break;
        }
      }
      if(!done&&next.y<heightAt(next.x,next.z)){
        let lo=0,hi=1; // refine the ground contact along the segment
        for(let k=0;k<5;k++){const mid=(lo+hi)/2,q=V3.Lerp(b.pos,next,mid);if(q.y<heightAt(q.x,q.z))hi=mid;else lo=mid;}
        const p=V3.Lerp(b.pos,next,hi);p.y=heightAt(p.x,p.z)+0.1;
        boltImpact(p,true);done=true;
      }
      b.pos.copyFrom(next);b.mesh.position.copyFrom(next);
      if(done||b.life<=0){b.mesh.dispose();plasmaBolts.splice(i,1);}
    }
  }
  function moveShip(dt){
    if(!state.flying||state.paused)return;
    if(shipSys.crashing){updateCrashFall(dt);return;}
    if(shipPhys.fireCooldown>0)shipPhys.fireCooldown=Math.max(0,shipPhys.fireCooldown-dt);
    const gravFactor=parseFloat(currentPlanet.gravity)||0.82;
    const gNow=heightAt(shipRoot.position.x,shipRoot.position.z);
    const nNow=terrainNormalAt(shipRoot.position.x,shipRoot.position.z);
    const slopeAngle=Math.acos(Math.max(-1,Math.min(1,nNow.y)));
    let alt=Math.max(0,shipRoot.position.y-gNow);

    const keys=pilotKeys();
    if(shipOps.parked){
      parkedShipStep(dt);
    }else if(cruise.active||jump.phase==="tunnel"){
      cruiseShipStep(dt); // interstellar cruise / hyperspace: steer only, the cruise layer moves past the hull
    }else if(shipPhys.pulseTarget){
      // Long-distance Pulse Drive Autopilot soaring toward a distant planet star!
      const sp=shipPhys.pulseTarget.sp;
      const dest=sp.mesh.getAbsolutePosition();
      const toDest=dest.subtract(shipRoot.position);
      const dist=toDest.length();
      const dir=toDest.scale(1/Math.max(dist,0.001));
      const targetYaw=Math.atan2(dir.x,dir.z);
      const targetPitch=-Math.asin(Math.max(-0.9,Math.min(0.9,dir.y)));
      // Turn via the shortest arc (avoids a near-360° spin when crossing ±PI)
      shipRoot.rotation.y+=angleDelta(shipRoot.rotation.y,targetYaw)*Math.min(1,dt*4.5);
      shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,targetPitch,Math.min(1,dt*4.5));
      shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z,0,Math.min(1,dt*4.0));
      shipPhys.boosting=true;shipPhys.braking=false;
      const pulseSpeed=520;
      shipPhys.vel.copyFrom(dir.scale(pulseSpeed));
      shipRoot.position.addInPlace(shipPhys.vel.scale(dt));
      state.flightSpeed=pulseSpeed/60;
      burnFuel(dt,SHIP_SYS.fuelPulse);
      if(keys.KeyX){shipPhys.pulseTarget=null;toast("PULSE DRIVE DISENGAGED");}
      if(dist<sp.radius+260){warpByShip(sp.planetIndex);return;}
    }else if(shipPhys.autoLanding){
      // Autonomous precision vertical landing sequence with terrain slope alignment
      shipPhys.boosting=false;shipPhys.braking=true;
      shipPhys.vel.x*=Math.exp(-4.2*dt);
      shipPhys.vel.z*=Math.exp(-4.2*dt);
      // Keep inside safe terrain perimeter during autoland
      shipRoot.position.x=Math.max(-FLIGHT_BOUND,Math.min(FLIGHT_BOUND,shipRoot.position.x));
      shipRoot.position.z=Math.max(-FLIGHT_BOUND,Math.min(FLIGHT_BOUND,shipRoot.position.z));
      const pose=shipGroundPose(shipRoot.position.x,shipRoot.position.z,shipRoot.rotation.y);
      shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,pose.pitch,Math.min(1,dt*3.5));
      shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z,pose.roll,Math.min(1,dt*3.5));

      const flareY=pose.y;
      const distY=shipRoot.position.y-flareY;
      if(distY>0.12&&shipPhys.touchdownTimer<0){
        const targetVy=distY>300?-80:distY>120?-48:distY>40?-22:distY>6?-8.5:distY>2.2?-3.8:-1.4; // fast re-entry from orbit, gentle flare
        shipPhys.vel.y=BABYLON.Scalar.Lerp(shipPhys.vel.y,targetVy,Math.min(1,dt*4.5));
        shipRoot.position.addInPlace(shipPhys.vel.scale(dt));
        if(shipRoot.position.y<=flareY){
          shipRoot.position.y=flareY;
          shipPhys.vel.set(0,0,0);
          shipPhys.gearCompression=0.22;
          shipPhys.touchdownTimer=0.45;
          toast("TOUCHDOWN CONFIRMED");
        }
      }else{
        shipRoot.position.y=flareY;
        shipPhys.vel.set(0,0,0);
        if(shipPhys.touchdownTimer<0)shipPhys.touchdownTimer=0.45;
        shipPhys.touchdownTimer-=dt;
        if(shipPhys.touchdownTimer<=0)touchdownAboard();
      }
    }else{
      // Angular momentum steering (yaw, pitch, roll)
      const yawInput=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
      const pitchInput=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);
      const rollInput=(keys.KeyQ?1:0)-(keys.KeyE?1:0);
      shipPhys.yawVel+=yawInput*3.2*dt;
      shipPhys.pitchVel+=pitchInput*2.6*dt;
      shipPhys.rollVel+=rollInput*3.4*dt;
      const angDamp=Math.exp(-4.5*dt);
      shipPhys.yawVel*=angDamp;
      shipPhys.pitchVel*=angDamp;
      shipPhys.rollVel*=angDamp;

      shipRoot.rotation.y+=shipPhys.yawVel*dt;
      // RMB target-tracking pursuit: gently steer the ship's nose onto the locked hostile's lead point
      const trackM=shipPhys.tracking&&shipPhys.lock&&!shipPhys.lock.dead?shipPhys.lock:null;
      if(trackM&&!yawInput&&!pitchInput){
        const aimPt=shipPhys.lead||monsterCenter(trackM);
        const toT=aimPt.subtract(shipRoot.position);
        const distT=Math.max(toT.length(),1e-3);
        const dirT=toT.scale(1/distT);
        const wantYaw=Math.atan2(dirT.x,dirT.z);
        const wantPitch=clamp(-Math.asin(clamp(dirT.y,-0.92,0.92)),-0.85,0.85);
        const dYaw=angleDelta(shipRoot.rotation.y,wantYaw);
        const k=Math.min(1,dt*4.2);
        shipRoot.rotation.y+=dYaw*k;
        shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,wantPitch,k);
        shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z,clamp(-dYaw*0.65,-0.5,0.5),Math.min(1,dt*4.5));
      }else if(shipPhys.autoLevel){
        shipRoot.rotation.x=Math.max(-0.85,Math.min(0.85,shipRoot.rotation.x+shipPhys.pitchVel*dt));
        const targetBank=-yawInput*0.42;
        shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z+shipPhys.rollVel*dt,targetBank,Math.min(1,dt*3.5));
        if(pitchInput===0)shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,0,Math.min(1,dt*1.8));
      }else{
        shipRoot.rotation.x+=shipPhys.pitchVel*dt;
        shipRoot.rotation.z+=shipPhys.rollVel*dt;
      }

      // Thrust, afterburner boost capacitor & airbrake
      // Hysteresis prevents rapid on/off thruster strobing when holding Shift+W at empty boost.
      const boostMin=shipPhys.boosting?0.1:20;
      const wantsBoost=!!(keys.ShiftLeft||keys.ShiftRight)&&!!keys.KeyW&&shipPhys.boostEnergy>boostMin&&shipSys.fuel>0;
      shipPhys.boosting=wantsBoost;
      shipPhys.braking=!!keys.KeyX;
      if(shipPhys.boosting){
        shipPhys.boostEnergy=Math.max(0,shipPhys.boostEnergy-12.5*dt); // ~8s continuous boost (was ~3.5s)
      }else{
        shipPhys.boostEnergy=Math.min(100,shipPhys.boostEnergy+18*(currentShip().boostRegenMul||1)*dt);
      }

      const pitch=shipRoot.rotation.x,yaw=shipRoot.rotation.y;
      const forward=new BABYLON.Vector3(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize();
      const sm=currentShip().speedMul||1;
      const thrustPower=(shipPhys.boosting?68:36)*sm;
      const fuelOk=shipSys.fuel>0;
      const engReady=shipOps.engine==="RUNNING";
      if(keys.KeyW&&fuelOk&&engReady)shipPhys.vel.addInPlace(forward.scale(thrustPower*dt));
      if(keys.KeyS&&engReady)shipPhys.vel.addInPlace(forward.scale(-24*dt));
      // Smooth extra rocket lift above ALT 45 M so climbing vertically to space feels brisk and exciting!
      const spaceLiftBoost=alt>45?1+Math.min(1.6,(alt-45)/140):1;
      if(keys.Space&&fuelOk&&engReady)shipPhys.vel.y+=(32*spaceLiftBoost)*dt/Math.max(0.65,gravFactor);
      if(!fuelOk&&alt>1.6)shipPhys.vel.y-=planetG()*0.45*dt; // engines dead: the hull sinks
      if(engReady)burnFuel(dt,SHIP_SYS.fuelIdle+(keys.KeyW?SHIP_SYS.fuelThrust:0)+(shipPhys.boosting?SHIP_SYS.fuelBoost:0)+(keys.Space?SHIP_SYS.fuelLift:0));
      if(keys.ControlLeft||keys.ControlRight||keys.KeyC)shipPhys.vel.y-=(30*spaceLiftBoost)*dt; // descend mirrors the climb boost
      autoDescentStep(dt,alt);

      // Gentle hover lift counters gravity automatically unless braking/descending
      if(!keys.ControlLeft&&!keys.ControlRight&&!keys.KeyC&&!keys.KeyS&&!shipPhys.autoDescent){
        shipPhys.vel.y+=Math.sin(time*1.8)*0.15*dt;
      }

      // Atmospheric drag (thins out in space!) & airbrake stabilizer
      const spaceDragT=Math.max(0,Math.min(1,(alt-75)/160));
      const baseDrag=BABYLON.Scalar.Lerp(0.92,0.28,spaceDragT);
      const drag=shipPhys.braking?Math.exp(-5.8*dt):Math.exp(-baseDrag*dt);
      shipPhys.vel.scaleInPlace(drag);
      if(shipOps.cabin&&shipOps.holdVel){ // autopilot holds the course while the pilot walks about
        V3.LerpToRef(shipPhys.vel,shipOps.holdVel,Math.min(1,dt*2),shipPhys.vel);
        if(alt<30)shipPhys.vel.y=Math.max(shipPhys.vel.y,(30-alt)*0.6);
      }
      if(shipPhys.braking){
        shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,0,Math.min(1,dt*4.5));
        shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z,0,Math.min(1,dt*4.5));
      }

      // Clamp max velocity (higher speed cap in upper orbit / space vacuum!)
      const maxSpeed=((shipPhys.boosting?88:52)+spaceDragT*42)*sm;
      const spdNow=shipPhys.vel.length();
      if(spdNow>maxSpeed)shipPhys.vel.scaleInPlace(maxSpeed/spdNow);
      state.flightSpeed=shipPhys.vel.length()/60;

      shipRoot.position.addInPlace(shipPhys.vel.scale(dt));

      // Solid collisions for the flying ship against buildings, trees, rocks, crystals, and monsters
      resolveFlyingShipCollisions(dt);

      // Keep ship within safe playable terrain perimeter (unless flying out to a distant star planet above ALT 120 M)
      if(alt<120){
        if(Math.abs(shipRoot.position.x)>FLIGHT_BOUND){shipRoot.position.x=Math.sign(shipRoot.position.x)*FLIGHT_BOUND;shipPhys.vel.x*=0.2;}
        if(Math.abs(shipRoot.position.z)>FLIGHT_BOUND){shipRoot.position.z=Math.sign(shipRoot.position.z)*FLIGHT_BOUND;shipPhys.vel.z*=0.2;}
      }

      // Terrain collision with gear compression & hard-impact feedback
      const groundY=heightAt(shipRoot.position.x,shipRoot.position.z);
      const minY=groundY+shipGroundOffset(currentShip());
      if(shipRoot.position.y<minY){
        shipTerrainImpact(); // hull damage from speed into the ground
        if(shipSys.crashing)return;
        const impactVy=-shipPhys.vel.y;
        shipRoot.position.y=minY;
        if(impactVy>9||shipPhys.gearDeploy<0.6){
          shipPhys.gearCompression=0.28;
          shipPhys.vel.y=impactVy*0.25;
          toast(shipPhys.gearDeploy<0.6?"GEAR RETRACTED — BELLY SCRAPE!":"HARD TOUCHDOWN — REDUCE V/S");
        }else if(impactVy>1.5){
          shipPhys.gearCompression=Math.min(0.24,impactVy*0.03);
          shipPhys.vel.y=0;
        }else{
          shipPhys.vel.y=0;
        }
        if(!keys.KeyW&&!keys.Space&&shipPhys.gearDeploy>=0.6&&shipPhys.vel.length()<4)touchdownAboard(); // settled on the gear
      }
    }

    const groundY=heightAt(shipRoot.position.x,shipRoot.position.z);
    alt=Math.max(0,shipRoot.position.y-groundY);
    const spd=shipPhys.vel.length();
    const vSpeed=shipPhys.vel.y;
    const yaw=shipRoot.rotation.y;
    updateGearAndGroundFX(dt,alt,groundY,vSpeed,slopeAngle);

    // Dynamic multi-layer plasma thruster plumes + trailing spark particles
    updateThrusters(dt,spd);

    // Update Flight Telemetry HUD
    const hdg=(((yaw*180/Math.PI)%360)+360)%360;
    const vsSign=vSpeed>=0?"+":"";
    const gearLabel=shipPhys.autoLanding?"AUTOLAND":shipPhys.autoDescent?"DESCENT":shipPhys.gearDeploy>=0.98?"GEAR":shipPhys.gearDeploy>0.02?(shipPhys.landingGear?"EXTEND":"RETRACT"):"UP";
    const kmh=Math.round((cruise.active?cruise.u:spd)*14);
    $("flightSpeed").textContent=`${kmh} KM/H`;
    if($("flightSpeedSub"))$("flightSpeedSub").textContent=`${kmh} KM/H`;
    $("flightAltitude").textContent=`ALT ${alt.toFixed(0)} M`;
    if($("flightVS"))$("flightVS").textContent=`${vsSign}${vSpeed.toFixed(1)} M/S`;
    if($("flightHeading"))$("flightHeading").textContent=`HDG ${String(Math.round(hdg)).padStart(3,"0")}°`;
    if($("boostBar"))$("boostBar").style.width=`${shipPhys.boostEnergy}%`;
    const fuelPct=Math.round(shipSys.fuel),hullPct=Math.round(shipSys.hull);
    if($("flightFuel")){$("flightFuel").textContent=`${fuelPct}%`;$("flightFuel").className=shipSys.fuel<20?"crit":"";}
    if($("flightHull")){$("flightHull").textContent=`${hullPct}%`;$("flightHull").className=shipSys.hull<35?"crit":"";}
    if($("flightFuelBar"))$("flightFuelBar").style.width=`${clamp(shipSys.fuel,0,100)}%`;
    if($("flightHullBar"))$("flightHullBar").style.width=`${clamp(shipSys.hull,0,100)}%`;
    if($("flightMode"))$("flightMode").textContent=`${shipPhys.autoLevel?"STAB":"FREE"} · ${SHIP_CAM_NAMES[shipPhys.camMode]} · ${gearLabel}`;
    const fh=$("flightHud");
    if(fh){
      fh.classList.toggle("is-boosting",!!shipPhys.boosting);
      fh.classList.toggle("vs-active",Math.abs(vSpeed)>=0.8);
      fh.classList.toggle("low-fuel",shipSys.fuel<25);
      fh.classList.toggle("low-hull",shipSys.hull<45);
      fh.classList.toggle("is-landing",!!(shipPhys.autoLanding||shipPhys.autoDescent));
    }
    if($("miniVel"))$("miniVel").textContent=`${Math.round(spd*14)} KM/H`;
    if($("miniAlt"))$("miniAlt").textContent=`${alt.toFixed(0)} M`;
    if($("miniVS"))$("miniVS").textContent=`${vsSign}${vSpeed.toFixed(1)}`;
    if($("miniHdg"))$("miniHdg").textContent=`${String(Math.round(hdg)).padStart(3,"0")}°`;
    if($("miniBoost"))$("miniBoost").textContent=`${Math.round(shipPhys.boostEnergy)}%`;
    if($("miniMode"))$("miniMode").textContent=`${shipPhys.autoLevel?"STAB":"FREE"} · ${gearLabel}`;
    updateCockpitUI(spd,alt,vSpeed,hdg,gearLabel);
  }

  function movePlayer(dt){
    if(state.paused||state.dead||fac.busy)return;
    const fromX=playerRoot.position.x,fromZ=playerRoot.position.z;
    const forward = new BABYLON.Vector3(Math.sin(camState.yaw), 0, Math.cos(camState.yaw));
    const right = new BABYLON.Vector3(forward.z, 0, -forward.x);
    let move=BABYLON.Vector3.Zero();
    if(keys.KeyW||keys.ArrowUp)move.addInPlace(forward);
    if(keys.KeyS||keys.ArrowDown)move.subtractInPlace(forward);
    if(keys.KeyD||keys.ArrowRight)move.addInPlace(right);
    if(keys.KeyA||keys.ArrowLeft)move.subtractInPlace(right);
    if(touchMove.mag>0.08){move.addInPlace(forward.scale(touchMove.y));move.addInPlace(right.scale(touchMove.x));} // analog joystick
    if(move.lengthSquared()>0){
      const moveMag=Math.min(1,move.length());
      move.normalize();
      const aimT=weaponState.aimT,aimMove=1+((curWeapon().aim?.move??1)-1)*aimT;
      const sprint=(keys.ShiftLeft||keys.ShiftRight||touchMove.mag>0.92)&&aimT<0.05?1.7:1; // no sprinting while aiming
      const airControl=playerPhys.grounded?1:0.55;
      const step=state.playerSpeed*sprint*aimMove*dt*60*airControl*Math.max(0.35,moveMag);
      const nextX = playerRoot.position.x + move.x * step;
      const nextZ = playerRoot.position.z + move.z * step;
      if (Number.isFinite(nextX) && Number.isFinite(nextZ)) {
        // Cliffs: refuse steps steeper than ~53 degrees that climb above the feet (slide along instead)
        const px=playerRoot.position.x,pz=playerRoot.position.z,py=playerRoot.position.y,h0=walkHeight(px,pz);
        const tooSteep=(x,z)=>{const hn=walkHeight(x,z);return hn>py+0.3&&(hn-h0)>Math.hypot(x-px,z-pz)*1.35;};
        let nx=nextX,nz=nextZ;
        if(tooSteep(nx,nz)){
          if(!tooSteep(nx,pz))nz=pz;else if(!tooSteep(px,nz))nx=px;else{nx=px;nz=pz;}
        }
        playerRoot.position.x = nx;
        playerRoot.position.z = nz;
        playerRoot.rotation.y=Math.atan2(move.x,move.z);
      }
      playerPhys.sprinting=sprint>1;
      setPlayerAnim(sprint>1?"run":"walk");
    }else{
      playerPhys.sprinting=false;
      setPlayerAnim("idle");
    }
    if(weaponState.aimHold>0)playerRoot.rotation.y=camState.yaw; // face where you shoot
    // Knockback momentum (from monster hits / blasts), with ground friction
    playerRoot.position.x+=playerPhys.knock.x*dt;
    playerRoot.position.z+=playerPhys.knock.z*dt;
    playerPhys.knock.scaleInPlace(Math.exp(-(playerPhys.grounded?7:0.8)*dt));
    if(fac.inside)facSweep(playerRoot.position,fromX,fromZ,0.45,1.8); // walls, doors and props
    else sweepWorldProps(playerRoot.position,fromX,fromZ,0.45,1.8); // terrain props, buildings, ship, creatures
    // Vertical physics with this planet's gravity: jump height really differs per world
    const g=planetG();
    const ground=walkHeight(playerRoot.position.x,playerRoot.position.z);
    if(keys.Space&&playerPhys.grounded){playerPhys.vy=5.4;playerPhys.grounded=false;}
    playerPhys.vy-=g*dt;fallAssist(dt);
    playerRoot.position.y+=playerPhys.vy*dt;
    if(playerRoot.position.y<=ground){
      const impact=-playerPhys.vy;
      if(impact>12)damagePlayer((impact-12)*7,"IMPACT TRAUMA");
      playerRoot.position.y=ground;playerPhys.vy=0;playerPhys.grounded=true;
    }else if(playerPhys.grounded&&playerRoot.position.y-ground<0.6&&playerPhys.vy<=0){
      playerRoot.position.y=ground;playerPhys.vy=0; // stick to the ground walking downhill
    }else{
      playerPhys.grounded=false;
    }
    if(fac.inside)facCeiling();
  }
  function nearestTarget(){
    let all=[...resources.filter(o=>o.metadata?.kind!=="ship"),...flora,...fauna,...monsters.filter(m=>!m.dead).map(m=>m.root)];
    let best=null,dist=12;
    for(const o of all){if(o.isDisposed())continue;const d=BABYLON.Vector3.Distance(playerRoot.position,o.position);if(d<dist){dist=d;best=o;}}
    return best;
  }
  function updateTarget(){
    if(state.flying){state.target=null;state.lootPoi=null;$("interaction").classList.remove("active");$("scanInteraction").classList.remove("active");return;}
    if(fac.inside){state.target=null;facShowTarget();return;}
    state.target=nearestTarget();
    const t=state.target, collect=$("interaction"),scan=$("scanInteraction");
    const canCollect=!!t&&(t.metadata?.collectible||t.metadata?.harvestable);
    collect.classList.toggle("active",canCollect);
    collect.querySelector("span").textContent=canCollect&&t.metadata.harvestable?"HARVEST CARBON":"COLLECT RESOURCE";
    state.lootPoi=nearbyLootPoi();
    if(state.lootPoi){collect.classList.add("active");collect.querySelector("span").textContent=`${POI_KINDS[state.lootPoi.kind].verb} ${state.lootPoi.name}`;}
    scan.classList.toggle("active",!!t);
    $("scannerHint").textContent=t?`${t.metadata?.name||"Unknown"} detected. Press E to analyse.`:"Aim at a nearby lifeform or mineral and press E to analyse.";
    $("scannerState").textContent=t?"TARGET LOCK":"STANDBY";
  }
  function scanTarget(remote){
    const t=remote||state.target;if(!t){toast("NO VALID TARGET IN RANGE");return;}
    if(state.scanned.has(t.uniqueId)){toast("SPECIMEN ALREADY CATALOGUED");return;}
    const data=t.metadata||{kind:"unknown",name:"Unknown"};
    state.scanned.add(t.uniqueId);
    const record={kind:data.kind,name:data.name,customName:data.name,planet:currentPlanet.name,position:`${Math.round(t.position.x)}, ${Math.round(t.position.z)}`,date:new Date().toLocaleDateString()};
    state.discoveries.push(record);
    data.scanned=true;
    if(data.kind==="flora"){const n=state.discoveries.filter(d=>d.kind==="flora"&&d.planet===currentPlanet.name).length;$("floraCount").textContent=`${n} species catalogued`;}
    $("scanCount").textContent=`${state.discoveries.length} LOGGED`;
    toast(`${data.name.toUpperCase()} — DATA UPLOADED`);
    updateTarget();
  }
  function collectTarget(){
    if(fac.inside){facUse();return;}
    if(state.lootPoi?.kind==="research"){enterFacility(state.lootPoi);return;}
    if(state.lootPoi){openLoot(state.lootPoi);return;}
    const t=state.target;
    if(t&&t.metadata?.harvestable&&!t.isDisposed()){
      if(roomFor(state.inventory,SUIT_SLOTS,"Carbon")<2){toast("EXOSUIT STORAGE FULL — STORE ITEMS IN THE RANGER HOLD (I AT THE SHIP)");invFullFlash();return;}
      giveItem("Carbon",2,{quiet:true});state.carbon+=2;state.stats.carbon+=2;
      t.dispose();flora=flora.filter(x=>x!==t);
      updateObjective();toast(`+2 CARBON HARVESTED · ${state.inventory["Carbon"]} CARRIED`);updateTarget();return;
    }
    if(!t||!t.metadata?.collectible){toast("NO COLLECTIBLE RESOURCE IN RANGE");return;}
    if(roomFor(state.inventory,SUIT_SLOTS,"Ferrite Dust")<3){toast("EXOSUIT STORAGE FULL — STORE ITEMS IN THE RANGER HOLD (I AT THE SHIP)");invFullFlash();return;}
    mineDeposit(t,"+3 FERRITE DUST ACQUIRED");
  }
  function mineDeposit(t,msg){
    if(t.metadata?.meteor){
      const g=giveItem("Meteor Fragment",2,{quiet:true});giveItem("Ferrite Dust",4,{quiet:true});
      t.dispose();resources=resources.filter(x=>x!==t);updateObjective();
      toast(`METEORIC IRIDIUM EXTRACTED — +${g.got+g.toHold} METEOR FRAGMENTS · +4 FERRITE`);return;
    }
    const got=giveItem("Ferrite Dust",3,{quiet:true}),n=got.got+got.toHold;
    state.ferrite+=n;state.stats.ferrite+=n;
    if(got.left)msg=`DEPOSIT MINED — STORAGE FULL, ${got.left} FERRITE LOST`;
    t.dispose();resources=resources.filter(x=>x!==t);
    $("mineralCount").textContent=`${resources.filter(x=>x.metadata?.collectible).length} deposits nearby`;
    updateObjective();if(msg)toast(msg);
  }
  const DIRECTIVES=[
    {title:"THE QUIET<br>FRONTIER",text:"Survey the surface. Recover ferrite (G at mineral deposits) to restore your scanner relay.",goal:3,label:"FERRITE COLLECTED",value:()=>state.stats.ferrite},
    {title:"ORGANIC<br>RESERVES",text:"Harvest flora (G near plants) for carbon. Carbon feeds O₂ canisters and med injectors.",goal:4,label:"CARBON HARVESTED",value:()=>state.stats.carbon},
    {title:"HOSTILE<br>BIOME",text:"Predators emerge from the wilds. Eliminate 5 hostiles (LMB to fire · hold RMB to aim).",goal:5,label:"HOSTILES ELIMINATED",value:()=>state.stats.kills},
    {title:"SYSTEM<br>SURVEYOR",text:"Fly the Ranger across 3 worlds of the frontier galaxy.",goal:3,label:"WORLDS VISITED",value:()=>state.visitedPlanets.size}
  ];
  function updateObjective(){
    let d=DIRECTIVES[state.directive];
    while(d&&d.value()>=d.goal&&state.directive<DIRECTIVES.length-1){
      state.directive++;d=DIRECTIVES[state.directive];
      toast(`DIRECTIVE COMPLETE — NEW: ${d.title.replace("<br>"," ")}`);
    }
    const n=Math.min(d.value(),d.goal);
    $("objectiveTitle").innerHTML=d.title;$("objectiveDesc").textContent=d.text;
    $("objectiveStep").textContent=`${String(state.directive+1).padStart(2,"0")} / ${String(DIRECTIVES.length).padStart(2,"0")}`;
    $("objectiveFill").style.width=`${n/d.goal*100}%`;
    $("objectiveText").textContent=n>=d.goal?"ALL DIRECTIVES COMPLETE — FREE ROAM":`${n} / ${d.goal} ${d.label}`;
  }
  function update(){
    if(state.paused)return;
    const dt=Math.min(Math.max(engine.getDeltaTime()/1000,0),0.1);
    time+=dt;if(state.flying)moveShip(dt);else movePlayer(dt);
    updateShipOps(dt);
    updateWeapons(dt);
    updateCamera(dt);
    updateShipAim(dt);
    updateFlightHUD(dt);
    updateProjectiles(dt);
    updateMonsters(dt);
    updateSpawner(dt);
    updatePickups(dt);
    updateFX(dt);
    updateSurfaceProps(dt);
    updateGrassField();
    updateSurvival(dt);
    updateTacticalGear(dt);
    const shell=$("game-shell");
    shell.classList.toggle("flying",!!state.flying);
    shell.classList.toggle("cam-cockpit",!!state.flying&&shipPhys.camMode===1&&!shipOps.cabin);
    shell.classList.toggle("fp-mode",!!camState.fpMode&&!state.flying);
    shell.classList.toggle("aiming",weaponState.aimT>0.5&&!weaponState.scoped&&!gear.binoOn);
    shell.classList.toggle("bino-on",!!gear.binoOn&&!state.flying);
    shell.classList.toggle("bino-nv",!!gear.binoOn&&!state.flying&&gear.binoMode===1);
    shell.classList.toggle("bino-thermal",!!gear.binoOn&&!state.flying&&gear.binoMode===2);
    const pos=state.flying&&shipRoot?shipRoot.position:playerRoot.position;
    $("coords").textContent=`X ${pos.x>=0?"+":""}${pos.x.toFixed(1)} / Z ${pos.z>=0?"+":""}${pos.z.toFixed(1)}`;
    skyPlanets.forEach((sp,i)=>{sp.mesh.rotation.y+=dt*(0.03+i*0.012);});
    updateFlightBeacons(dt);
    updateExpedition(dt);
    updatePlasmaBolts(dt);
    updateWaypointFX(dt);
    updateSpaceTransition(dt);
    updateFacilityLate();
    updateCruiseLate();
    binoAfterSky();
    updateGPSBar();
    updateTopCompass();
    drawMinimap();
    if(!$("panelWrap").classList.contains("hidden")){
      if(openMapCanvasRef)drawSurfaceMap(openMapCanvasRef);
      if(openSystemCanvasRef)drawSystemMap(openSystemCanvasRef);
      if(openGalaxyCanvasRef)drawGalaxyMap(openGalaxyCanvasRef);
    }
    if(basinMat&&currentPlanet.basin==="lava"){
      const glow=0.72+Math.sin(time*1.6)*0.28;
      basinMat.emissiveColor.set(0.08*glow,0.015*glow,0);
      if(basinMat.emissiveTexture){basinMat.emissiveTexture.uOffset=(time*0.012)%1;basinMat.emissiveTexture.vOffset=(time*0.007)%1;}
    }else if(basinMat&&currentPlanet.basin==="acid"){
      const glow=0.78+Math.sin(time*1.9)*0.22;
      basinMat.emissiveColor.set(0.09*glow,0.16*glow,0.02*glow);
      if(basinMat.emissiveTexture){basinMat.emissiveTexture.uOffset=(time*0.008)%1;basinMat.emissiveTexture.vOffset=(time*0.005)%1;}
    }
    fauna.forEach((o,i)=>{if(o.isDisposed?.())return;o.position.x+=Math.sin(time*.25+i)*dt*.08;o.position.z+=Math.cos(time*.2+i)*dt*.08;resolveWorldStep(o.position,0.85,1.5,o);o.position.y=walkHeight(o.position.x,o.position.z);});
    targetScanTimer-=dt;
    if(!state.flying&&!state.dead&&targetScanTimer<=0){
      targetScanTimer=0.2; // ~5 Hz target/prompt refresh instead of every frame
      updateTarget();
      const nearShip=BABYLON.Vector3.Distance(playerRoot.position,shipRoot.position)<23;
      const fp=$("flightPrompt");
      fp.innerHTML=`<kbd>F</kbd> BOARD ${currentShip().name}`;
      fp.classList.toggle("active",nearShip);
    }
  }
  function toast(message){
    if(IS_TOUCH)message=String(message).replace(/(\w) \[(?:Y|F|K|ENTER)\]/g,"$1").replace(/\[(?:F|ENTER)\] (?!TO )/g,"").replace("[F] TO","LAND BUTTON TO").replace("[SPACE]","▲"); // no keyboard on phones
    const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2300);}
  function togglePause(){
    state.paused=!state.paused;camState.dragging=false;weaponState.mouseTrigger=false;weaponState.aimHeld=false;
    $("pauseScreen").classList.toggle("hidden",!state.paused);if(!state.paused)showPauseMain();
    if(state.paused)unlockPointer();else lockPointer(); // re-capture on resume (the browser may ask for one more click)
  }
  // Any menu (pause / panels / death) hides the ship HUD layers so they never stack on the menu
  function syncMenuOpen(){
    const open=!$("pauseScreen").classList.contains("hidden")||!$("panelWrap").classList.contains("hidden");
    $("game-shell").classList.toggle("menu-open",open);
  }
  {const mo=new MutationObserver(syncMenuOpen);["pauseScreen","panelWrap"].forEach(id=>mo.observe($(id),{attributes:true,attributeFilter:["class"]}));}
  $("pauseBtn").addEventListener("click",togglePause);$("resumeBtn").addEventListener("click",togglePause);

  function getTerrainMapCanvas(planet){
    if(terrainMapCache.has(planet.id))return terrainMapCache.get(planet.id);
    const size=192,c=document.createElement("canvas");c.width=size;c.height=size;
    const ctx=c.getContext("2d"),img=ctx.createImageData(size,size);
    const base=BABYLON.Color3.FromHexString(planet.ground);
    for(let py=0;py<size;py++)for(let px=0;px<size;px++){
      const wx=(px/(size-1)*2-1)*MAP_HALF;
      const wz=(py/(size-1)*2-1)*MAP_HALF;
      const h=planet.heightFn(wx,wz);
      // Height tint + north-west hillshade so ranges, mesas and valleys read on the map
      const hs=(planet.heightFn(wx-18,wz-18)-h)*0.035;
      const shade=Math.max(0.45,Math.min(1.45,0.92+h*0.006+hs));
      let r=base.r*255*shade,g=base.g*255*shade,b=base.b*255*shade;
      if(planet.basin==="lava"&&h<(planet.basinLevel??-10.5)){r=245;g=88+Math.sin(wx*0.08)*20;b=24;}
      else if(planet.basin==="acid"&&h<(planet.basinLevel??-9.8)){r=165;g=218+Math.sin(wx*0.09)*18;b=42;}
      else if(planet.basin==="ice"&&h<(planet.basinLevel??-9.5)){r=82;g=168;b=222;}
      const i=(py*size+px)*4;
      img.data[i]=Math.min(255,r);img.data[i+1]=Math.min(255,g);img.data[i+2]=Math.min(255,b);img.data[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    terrainMapCache.set(planet.id,c);
    return c;
  }
  function setWaypoint(x,z,label=null,id=null){
    const wx=Math.max(-MAP_HALF+4,Math.min(MAP_HALF-4,x));
    const wz=Math.max(-MAP_HALF+4,Math.min(MAP_HALF-4,z));
    waypoint={x:wx,z:wz,label,id};
    if(!waypointMesh){
      const root=new BABYLON.TransformNode("waypoint-beacon",scene);
      const wm=new BABYLON.StandardMaterial("waypoint-mat",scene);
      wm.emissiveColor=new BABYLON.Color3(0.32,0.95,1.0);wm.disableLighting=true;wm.alpha=0.52;
      const beam=BABYLON.MeshBuilder.CreateCylinder("wp-beam",{height:90,diameterTop:0.35,diameterBottom:1.2,tessellation:12},scene);
      beam.parent=root;beam.position.y=45;beam.material=wm;beam.isPickable=false;
      const ring=BABYLON.MeshBuilder.CreateTorus("wp-ring",{diameter:7,thickness:0.32,tessellation:36},scene);
      ring.parent=root;ring.position.y=0.45;ring.material=wm;ring.isPickable=false;
      waypointMesh=root;
    }
    waypointMesh.position.set(wx,heightAt(wx,wz),wz);
    waypointMesh.setEnabled(true);
    toast(label?`GPS LOCKED — ${label}`:`WAYPOINT SET — X ${Math.round(wx)} / Z ${Math.round(wz)}`);
    mapView.dirty=true;
  }
  function clearWaypoint(silent=false){
    waypoint=null;
    if(waypointMesh)waypointMesh.setEnabled(false);
    if(!silent)toast("WAYPOINT CLEARED");
  }
  function updateWaypointFX(dt){
    if(!waypoint||!waypointMesh)return;
    waypointMesh.rotation.y+=dt*1.2;
    const pulse=0.92+Math.sin(time*4)*0.12;
    waypointMesh.scaling.set(pulse,1,pulse);
    const activePos=state.flying&&shipRoot?shipRoot.position:playerRoot.position;
    if(Math.hypot(activePos.x-waypoint.x,activePos.z-waypoint.z)<6.5){
      const lbl=waypoint.label||"WAYPOINT";
      clearWaypoint(true);
      toast(`${lbl} REACHED`);
    }
  }
  function updateSpaceTransition(dt){
    if(!atmoMat||!playerRoot)return;
    const activePos=state.flying&&shipRoot?shipRoot.position:playerRoot.position;
    const gY=heightAt(activePos.x,activePos.z);
    const alt=Math.max(0,activePos.y-gY);
    // Smooth transition: 0.0 on surface -> 1.0 in pitch-black deep space (ALT 55 M -> 195 M)
    const spaceT=Math.max(0,Math.min(1,(alt-55)/140));

    // Peel away atmospheric sky dome completely to reveal black Milky Way cosmos
    atmoMat.alpha=Math.max(0,1-spaceT)*(1-env.night*0.6); // the Milky Way shows through at night
    if(atmoDome)atmoDome.isVisible=spaceT<0.94;
    // Keep sky domes centered around camera so space feels infinite
    if(spaceDome)spaceDome.position.copyFrom(camera.position);
    if(atmoDome)atmoDome.position.set(camera.position.x,0,camera.position.z);

    // Blend clearColor from planet horizon to pitch-black deep space
    const pc=envClearColor(); // day/night + weather tinted
    const sc=new BABYLON.Color3(0.004,0.008,0.018);
    scene.clearColor=new BABYLON.Color4(
      BABYLON.Scalar.Lerp(pc.r,sc.r,spaceT),
      BABYLON.Scalar.Lerp(pc.g,sc.g,spaceT),
      BABYLON.Scalar.Lerp(pc.b,sc.b,spaceT),
      1
    );
    // Fade fog out to crystal-clear space vacuum
    scene.fogDensity=currentPlanet.fogDensity*envFogMul()*(1-spaceT);
    updateVolumetricFog(dt,spaceT);
    // Smoothly cross-fade flat playable terrain into the giant curved home-planet sphere as you climb into space
    const roundT=Math.max(0,Math.min(1,(alt-105)/145));
    const rEase=roundT*roundT*(3-2*roundT);
    const flatFade=sstep(0.15,0.70,roundT);
    if(terrain){terrain.visibility=1-flatFade;terrain.isVisible=flatFade<0.99;}
    if(basinMesh){basinMesh.visibility=1-flatFade;basinMesh.isVisible=flatFade<0.99;}
    const hideProps=roundT>0.74;
    if(hideProps!==surfacePropsHidden){
      surfacePropsHidden=hideProps;
      if(grassField&&grassField.meshes)grassField.meshes.forEach(m=>{if(m&&!m.isDisposed?.())m.setEnabled(!hideProps);});
      propModels.forEach(md=>{md.dirty=true;if(md.meshes)md.meshes.forEach(m=>{if(m&&!m.isDisposed?.())m.setEnabled(!hideProps);});});
      coverModels.forEach(md=>{if(md.meshes)md.meshes.forEach(m=>{if(m&&!m.isDisposed?.())m.setEnabled(!hideProps);});});
      if(cityRoot&&!cityRoot.isDisposed?.())cityRoot.setEnabled(!hideProps);
      if(!hideProps){propRef.x=1e9;propRef.z=1e9;coverKey="";}
    }
    if(homeGlobe){
      const showGlobe=roundT>0.01;
      homeGlobe.setEnabled(showGlobe);
      if(showGlobe){
        if(!homeGlobeAnchor){
          homeGlobeAnchor={x:activePos.x,y:gY,z:activePos.z};
          homeGlobe.position.set(homeGlobeAnchor.x,homeGlobeAnchor.y-HOME_GLOBE_R-140,homeGlobeAnchor.z);
        }
        homeGlobe.rotation.y+=dt*0.008;
        const gAlpha=sstep(0.0,0.52,roundT);
        if(homeGlobeMat)homeGlobeMat.alpha=gAlpha;
        if(homeAtmoMat)homeAtmoMat.alpha=gAlpha*0.32;
        if(homeHaloMat)homeHaloMat.alpha=gAlpha*0.16;
        if(homeRingMat)homeRingMat.alpha=gAlpha*0.52;
      }else{
        homeGlobeAnchor=null;
      }
    }
    // Brighten twinkling stars in space
    if(spaceStarMat)spaceStarMat.alpha=Math.max(0.14+spaceT*0.86,0.14+env.night*0.8);
    // On the surface: neighbor planets & sun appear tiny and subtle (like distant stars/moons)
    // In orbit/deep space: smoothly swell to colossal majestic 1.0x worlds dwarfing the ship!
    const ease=spaceT*spaceT*(3-2*spaceT);
    const planetScale=0.055+ease*0.945;
    skyPlanets.forEach(sp=>{
      sp.mesh.scaling.setAll(planetScale);
      if(sp.mat)sp.mat.alpha=0.45+ease*0.55;
      if(sp.atmoRimMat)sp.atmoRimMat.alpha=0.05+ease*0.11;
      if(sp.ringMat)sp.ringMat.alpha=ease*0.55; // rings emerge smoothly in orbit/space
      if(!state.flying&&sp.haloMat)sp.haloMat.alpha=0.65;
    });
    // Scale the blazing central sun too (modest daylight sun on surface -> giant solar star in space)
    if(solarGroup){
      const sunScale=0.16+ease*0.84;
      solarGroup.scaling.setAll(sunScale);
      solarGroup.rotation.y+=dt*0.04;
      solarCoronaMats.forEach(({mat:cm,base},i)=>{
        cm.alpha=base*(0.28+ease*0.9)*(0.9+Math.sin(time*(1.4+i*0.5))*0.1);
      });
    }
    // Slowly tumble orbital asteroids
    orbitalAsteroids.forEach(({mesh,spin})=>{
      mesh.rotation.y+=spin*dt;
      mesh.rotation.x+=spin*0.6*dt;
    });

    // Zone transition notifications & topbar readout
    const nextZone=alt>=220?"space":alt>=125?"orbit":"surface";
    if(nextZone!==spaceZone){
      spaceZone=nextZone;
      if($("sectorReadout")){
        $("sectorReadout").textContent=nextZone==="space"
          ?`DEEP SPACE / ${systemById(currentPlanet.systemId).name} SYSTEM`
          :nextZone==="orbit"
            ?`LOW ORBIT / ${currentPlanet.name}`
            :currentPlanet.sector;
      }
      if(state.flying){
        if(nextZone==="space")toast("EXOSPHERE BREACHED — DEEP SPACE REACHED");
        else if(nextZone==="orbit")toast("UPPER ATMOSPHERE — LOW ORBIT");
        else toast(`ATMOSPHERIC RE-ENTRY — ${currentPlanet.name}`);
      }
    }
  }
  function getActiveGPSTarget(){
    if(waypoint)return {label:waypoint.label||`WAYPOINT`,x:waypoint.x,z:waypoint.z,isPlanet:false,color:"#6ef2ff"};
    const ig=interstellarGPS();if(ig)return ig;
    if(gpsPlanetIndex!==null&&gpsPlanetIndex!==state.planetIndex){
      const sp=skyPlanets.find(x=>x.planetIndex===gpsPlanetIndex);
      if(sp){const p=sp.mesh.getAbsolutePosition();return {label:sp.planet.name,x:p.x,z:p.z,y:p.y,isPlanet:true,sp,color:sp.planet.starColor||"#6ef2ff"};}
    }
    if(!state.flying&&shipRoot)return {label:"RANGER SHIP",x:shipRoot.position.x,z:shipRoot.position.z,isPlanet:false,color:"#ffd26a"};
    if(skyPlanets.length){
      const sp=lockedPlanetTarget?.sp||skyPlanets[0];
      const p=sp.mesh.getAbsolutePosition();
      return {label:sp.planet.name,x:p.x,z:p.z,y:p.y,isPlanet:true,sp,color:sp.planet.starColor||"#6ef2ff"};
    }
    return null;
  }
  function updateGPSBar(){
    const tgt=getActiveGPSTarget();
    if(!tgt||!playerRoot)return;
    const pos=state.flying&&shipRoot?shipRoot.position:playerRoot.position;
    const yaw=state.flying&&shipRoot?shipRoot.rotation.y:camState.yaw;
    const dx=tgt.x-pos.x,dz=tgt.z-pos.z;
    const dist=tgt.isPlanet?Math.hypot(dx,(tgt.y||0)-pos.y,dz):Math.hypot(dx,dz);
    const targetAng=Math.atan2(dx,dz);
    let diff=targetAng-yaw;
    while(diff>Math.PI)diff-=Math.PI*2;
    while(diff<-Math.PI)diff+=Math.PI*2;
    const deg=Math.round(Math.abs(diff)*180/Math.PI);
    const arrow=deg<14?"▲":deg>160?"▼":diff>0?`▶ ${deg}°`:`◀ ${deg}°`;
    const hdg=(((yaw*180/Math.PI)%360)+360)%360;
    if($("gpsArrow"))$("gpsArrow").textContent=arrow;
    if($("gpsTarget")){$("gpsTarget").textContent=tgt.label;$("gpsTarget").style.color=tgt.color;}
    if($("gpsDist"))$("gpsDist").textContent=tgt.interstellar?`${tgt.ly} LY`:dist>=1000?`${(dist/1000).toFixed(1)} KM`:`${Math.round(dist)} M`;
    if($("gpsHeading")){
      if(state.flying){const dirs=["N","NE","E","SE","S","SW","W","NW"];$("gpsHeading").textContent=`${dirs[Math.round(hdg/45)%8]} ${String(Math.round(hdg)).padStart(3,"0")}°`;}
      else $("gpsHeading").textContent=`HDG ${String(Math.round(hdg)).padStart(3,"0")}°`;
    }
  }
  function drawMinimap(){
    const c=$("minimapCanvas");if(!c||!playerRoot)return;
    const ctx=c.getContext("2d"),W=c.width,H=c.height,cx=W/2,cy=H/2,R=W/2-2;
    if(fac.inside){drawFacilityRadar(ctx,W,H);return;}
    const pos=state.flying&&shipRoot?shipRoot.position:playerRoot.position;
    const yaw=camera?viewYaw():(state.flying&&shipRoot?shipRoot.rotation.y:camState.yaw);
    const range=state.flying?420:170;

    ctx.clearRect(0,0,W,H);
    ctx.save();
    ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.clip();

    // Tinted base
    ctx.fillStyle="#06141a";ctx.fillRect(0,0,W,H);

    // Draw terrain heatmap centered on player/ship (heading-up, aligned with mouse look direction)
    const tm=getTerrainMapCanvas(currentPlanet);
    const pxPerWorld=R/range;
    const rotAngle=yaw-Math.PI;
    ctx.save();
    ctx.translate(cx,cy);
    ctx.scale(-1,1); // match left-handed Babylon.js right = up × fwd
    ctx.rotate(rotAngle); // heading-up radar aligned with camera forward!
    ctx.globalAlpha=0.55;
    const mw=MAP_HALF*2*pxPerWorld;
    ctx.drawImage(tm,-(pos.x+MAP_HALF)*pxPerWorld,-(pos.z+MAP_HALF)*pxPerWorld,mw,mw);
    ctx.restore();

    // Radar rings & crosshair
    ctx.strokeStyle="rgba(131,199,184,0.28)";ctx.lineWidth=1;
    [R*0.33,R*0.66,R].forEach(rr=>{ctx.beginPath();ctx.arc(cx,cy,rr,0,Math.PI*2);ctx.stroke();});
    ctx.beginPath();ctx.moveTo(cx,cy-R);ctx.lineTo(cx,cy+R);ctx.moveTo(cx-R,cy);ctx.lineTo(cx+R,cy);ctx.stroke();

    // Sweep line
    const sa=(time*1.4)%(Math.PI*2);
    ctx.strokeStyle="rgba(131,199,184,0.42)";
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(sa)*R,cy+Math.sin(sa)*R);ctx.stroke();

    const fwdX=Math.sin(yaw),fwdZ=Math.cos(yaw);
    const toRadar=(wx,wz,clamp=false)=>{
      const dx=wx-pos.x,dz=wz-pos.z;
      // Left-handed Babylon.js: right = up × fwd = (fwdZ, -fwdX), up = fwd = (fwdX, fwdZ)
      let rx=(dx*fwdZ-dz*fwdX)*pxPerWorld;
      let ry=(-dx*fwdX-dz*fwdZ)*pxPerWorld;
      const d=Math.hypot(rx,ry);
      if(clamp&&d>R-7){rx=rx/d*(R-7);ry=ry/d*(R-7);}
      return [cx+rx,cy+ry,d<=R];
    };

    // Flora
    ctx.fillStyle="rgba(130,205,140,0.65)";
    flora.forEach(o=>{
      if(o.isDisposed())return;
      const [x,y,inR]=toRadar(o.position.x,o.position.z);
      if(inR){ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();}
    });
    // Fauna
    ctx.fillStyle="#f2d2a0";
    fauna.forEach(o=>{
      if(o.isDisposed())return;
      const [x,y,inR]=toRadar(o.position.x,o.position.z);
      if(inR){ctx.beginPath();ctx.arc(x,y,2.6,0,Math.PI*2);ctx.fill();}
    });
    // Minerals
    ctx.fillStyle=currentPlanet.crystal;
    resources.forEach(o=>{
      if(!o.metadata?.collectible||o.isDisposed())return;
      const [x,y,inR]=toRadar(o.position.x,o.position.z);
      if(inR){ctx.beginPath();ctx.moveTo(x,y-3.4);ctx.lineTo(x+3.4,y);ctx.lineTo(x,y+3.4);ctx.lineTo(x-3.4,y);ctx.closePath();ctx.fill();}
    });
    drawPoisOnRadar(ctx,toRadar,4.2);drawMarkersOnRadar(ctx,toRadar);
    // Ship marker (always clamped to edge if out of range)
    if(!state.flying&&shipRoot){
      const [sx,sy]=toRadar(shipRoot.position.x,shipRoot.position.z,true);
      ctx.fillStyle="#ffd26a";ctx.strokeStyle="#081418";ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(sx,sy-5);ctx.lineTo(sx+4.5,sy+4);ctx.lineTo(sx-4.5,sy+4);ctx.closePath();ctx.fill();ctx.stroke();
    }
    // Waypoint marker
    if(waypoint){
      const [wx,wy]=toRadar(waypoint.x,waypoint.z,true);
      ctx.strokeStyle="#6ef2ff";ctx.lineWidth=1.8;
      ctx.beginPath();ctx.arc(wx,wy,5,0,Math.PI*2);ctx.stroke();
      ctx.beginPath();ctx.arc(wx,wy,1.8,0,Math.PI*2);ctx.fillStyle="#6ef2ff";ctx.fill();
    }
    // Dashed GPS route line toward active target
    const gpsT=getActiveGPSTarget();
    if(gpsT){
      const [gx,gy]=toRadar(gpsT.x,gpsT.z,true);
      ctx.save();ctx.strokeStyle=gpsT.color;ctx.globalAlpha=0.72;ctx.lineWidth=1.4;ctx.setLineDash([4,3]);
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(gx,gy);ctx.stroke();
      ctx.restore();
    }
    // Rotating compass letters (N / E / S / W) anchored to world directions
    ctx.font="bold 10.5px 'IBM Plex Mono'";ctx.textAlign="center";ctx.textBaseline="middle";
    [["N",0,-1,"#ffffff"],["S",0,1,"rgba(214,232,238,0.82)"],["E",1,0,"rgba(214,232,238,0.82)"],["W",-1,0,"rgba(214,232,238,0.82)"]].forEach(([lbl,dx,dz,col])=>{
      const [lx,ly]=toRadar(pos.x+dx*range*0.92,pos.z+dz*range*0.92,true);
      ctx.fillStyle=col;ctx.fillText(lbl,lx,ly);
    });

    // Center heading arrow (player or ship)
    ctx.fillStyle="#ffffff";
    ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx+4.5,cy+5);ctx.lineTo(cx,cy+2.5);ctx.lineTo(cx-4.5,cy+5);ctx.closePath();ctx.fill();
    ctx.restore();
    // Distance pill beneath minimap (active GPS target or nearest POI)
    const rdv=$("radarDistVal");
    if(rdv){
      const gt=getActiveGPSTarget();
      let d=null;
      if(gt&&!gt.interstellar)d=Math.hypot(gt.x-pos.x,gt.z-pos.z);
      else{
        let best=Infinity;
        for(const p of pois){if(p.space)continue;const dd=Math.hypot(p.pos.x-pos.x,p.pos.z-pos.z);if(dd<best)best=dd;}
        if(best<Infinity)d=best;
      }
      rdv.textContent=d===null?"—":d>=1000?`${(d/1000).toFixed(1)} km`:`${Math.round(d)} m`;
    }
    // Live scanner status + battery readout beneath minimap
    const rsState=$("radarScanState"),rsBatt=$("radarScanBatt"),rsVal=$("radarBattVal"),rsFill=$("rsBattFill");
    if(rsState&&rsVal){
      const bp=clamp(Math.round(scanner.battery),0,100);
      const isChg=state.flying&&scanner.docked&&bp<100;
      const cls=bp<=0?"empty":scanner.docked?(isChg?"chg":""):scanner.on?"":"off";
      const lbl=bp<=0?"EMPTY":scanner.docked?(isChg?"CHARGING":"DOCKED"):scanner.on?"SCAN ON":"SCAN OFF";
      rsState.className="rs-state"+(cls?" "+cls:"");
      const sb=rsState.querySelector("b");if(sb&&sb.textContent!==lbl)sb.textContent=lbl;
      rsVal.textContent=`${bp}%`;
      if(rsBatt)rsBatt.className="rs-batt"+(bp<20?" low":isChg?" chg":"");
      if(rsFill)rsFill.setAttribute("width",(11.4*bp/100).toFixed(2));
    }
  }
  // Scrolling top-center horizontal compass driven by live camera heading
  let compassReady=false;
  const COMP_PX=3.0; // pixels per degree
  function initTopCompass(){
    const tr=$("tcTrack");if(!tr||compassReady)return;
    compassReady=true;
    const labels={0:"N",90:"E",180:"S",270:"W"};
    let html="";
    for(let deg=-360;deg<=720;deg+=15){
      const norm=((deg%360)+360)%360,x=(deg+360)*COMP_PX;
      const maj=norm%45===0;
      html+=`<span class="tc-tick${maj?" maj":""}" style="left:${x}px"></span>`;
      if(labels[norm])html+=`<span class="tc-lbl${norm===0?" n":""}" style="left:${x}px">${labels[norm]}</span>`;
    }
    tr.style.width=`${1080*COMP_PX}px`;
    tr.innerHTML=html;
  }
  function updateTopCompass(){
    if(IS_TOUCH||state.flying||gear.binoOn||hudHidden)return;
    const box=$("topCompass"),tr=$("tcTrack");if(!box||!tr)return;
    if(!compassReady)initTopCompass();
    const yaw=camera?viewYaw():camState.yaw;
    const deg=((yaw*180/Math.PI)%360+360)%360;
    const w=box.clientWidth||340;
    tr.style.transform=`translateX(${(w/2-(deg+360)*COMP_PX).toFixed(1)}px)`;
  }
  function drawSystemMap(canvasEl){
    if(!canvasEl)return;
    const ctx=canvasEl.getContext("2d"),W=canvasEl.width,H=canvasEl.height,cx=W/2,cy=H/2;
    const sys=systemById(currentPlanet.systemId);
    const sysPlanets=PLANETS.map((p,idx)=>({p,idx})).filter(x=>x.p.systemId===sys.id);
    ctx.clearRect(0,0,W,H);
    // Background stars
    ctx.fillStyle="rgba(220,245,250,0.45)";
    for(let i=0;i<42;i++){const sx=((i*137.5)%W),sy=((i*93.7)%H);ctx.fillRect(sx,sy,1.4,1.4);}
    // Central star colored for active star system
    const sg=ctx.createRadialGradient(cx,cy,3,cx,cy,36*(sys.sunScale||1));
    sg.addColorStop(0,sys.mapGrad[0]);sg.addColorStop(0.35,sys.mapGrad[1]);sg.addColorStop(1,sys.mapGrad[2]);
    ctx.fillStyle=sg;ctx.beginPath();ctx.arc(cx,cy,36*(sys.sunScale||1),0,Math.PI*2);ctx.fill();
    ctx.fillStyle=sys.mapGrad[0];ctx.beginPath();ctx.arc(cx,cy,12*(sys.sunScale||1),0,Math.PI*2);ctx.fill();
    ctx.fillStyle="rgba(5,9,11,0.55)";ctx.fillRect(cx-24,cy-6,48,12);
    ctx.fillStyle="rgba(245,248,245,0.88)";ctx.font="700 8px 'IBM Plex Mono'";ctx.textAlign="center";
    ctx.fillText(sys.name,cx,cy+3);
    const orbits=[
      {rx:88,ry:32,speed:0.24,offset:0.6,r:10},
      {rx:150,ry:52,speed:0.16,offset:2.4,r:12},
      {rx:214,ry:74,speed:0.11,offset:4.3,r:13}
    ];
    canvasEl._planetNodes=[];
    const nodePos=new Map();
    sysPlanets.forEach(({p,idx},localIdx)=>{
      const o=orbits[localIdx]||orbits[orbits.length-1];
      ctx.strokeStyle=idx===state.planetIndex?"rgba(155,235,215,0.5)":"rgba(180,220,215,0.18)";
      ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(cx,cy,o.rx,o.ry,0,0,Math.PI*2);ctx.stroke();
      const ang=o.offset+time*o.speed;
      const px=cx+Math.cos(ang)*o.rx,py=cy+Math.sin(ang)*o.ry;
      nodePos.set(idx,{x:px,y:py,r:o.r,index:idx,planet:p,color:p.starColor||p.ground});
    });
    // Dashed GPS route line between current planet and GPS-selected planet
    const routeIdx=gpsPlanetIndex!==null&&gpsPlanetIndex!==state.planetIndex?gpsPlanetIndex:null;
    if(routeIdx!==null&&nodePos.has(state.planetIndex)&&nodePos.has(routeIdx)){
      const a=nodePos.get(state.planetIndex),b=nodePos.get(routeIdx);
      ctx.save();ctx.strokeStyle="#6ef2ff";ctx.lineWidth=1.8;ctx.setLineDash([5,4]);
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();
    }
    nodePos.forEach((np,idx)=>{
      const p=np.planet;
      if(p.ring){
        ctx.strokeStyle="rgba(165,220,255,0.65)";ctx.lineWidth=2;
        ctx.beginPath();ctx.ellipse(np.x,np.y,np.r*1.85,np.r*0.55,-0.35,0,Math.PI*2);ctx.stroke();
      }
      ctx.fillStyle=np.color;ctx.beginPath();ctx.arc(np.x,np.y,np.r,0,Math.PI*2);ctx.fill();
      if(idx===state.planetIndex){
        ctx.strokeStyle="#9ff5dc";ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(np.x,np.y,np.r+5+Math.sin(time*4)*1.5,0,Math.PI*2);ctx.stroke();
      }else if(idx===gpsPlanetIndex){
        ctx.strokeStyle="#6ef2ff";ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(np.x,np.y,np.r+5+Math.sin(time*5)*1.5,0,Math.PI*2);ctx.stroke();
      }
      const sp=skyPlanets.find(x=>x.planetIndex===idx);
      const kmLabel=sp?` (${(sp.mesh.getAbsolutePosition().length()/100).toFixed(0)} KM)`:"";
      ctx.fillStyle="#e2f2ec";ctx.font="bold 9px 'IBM Plex Mono'";ctx.textAlign="center";
      ctx.fillText(p.name+kmLabel,np.x,np.y-np.r-8);
      canvasEl._planetNodes.push({x:np.x,y:np.y,r:np.r+12,index:idx});
    });
  }
  function drawGalaxyMap(canvasEl){
    if(!canvasEl)return;
    const ctx=canvasEl.getContext("2d"),W=canvasEl.width,H=canvasEl.height;
    ctx.clearRect(0,0,W,H);
    // Subtle nebula wash & deep-field stars
    const nb=ctx.createLinearGradient(0,0,W,H);
    nb.addColorStop(0,"rgba(18,42,58,0.45)");
    nb.addColorStop(0.5,"rgba(36,22,42,0.30)");
    nb.addColorStop(1,"rgba(16,38,68,0.48)");
    ctx.fillStyle=nb;ctx.fillRect(0,0,W,H);
    for(let i=0;i<90;i++){
      const sx=((i*193.3+17)%W),sy=((i*71.9+29)%H),sz=i%9===0?1.8:1.1;
      ctx.fillStyle=i%11===0?"rgba(180,220,255,0.65)":"rgba(225,240,238,0.35)";
      ctx.fillRect(sx,sy,sz,sz);
    }
    // Distance grid rings
    ctx.strokeStyle="rgba(140,207,192,0.08)";ctx.lineWidth=1;
    for(let r=60;r<=260;r+=65){ctx.beginPath();ctx.arc(W*0.5,H*0.5,r,0,Math.PI*2);ctx.stroke();}
    // Hyperjump lanes labeled in light-years (LY)
    const pairs=[["lysara","veyra"],["veyra","nyx"],["lysara","nyx"]];
    pairs.forEach(([aId,bId])=>{
      const a=systemById(aId),b=systemById(bId);
      const ax=a.mapX*W,ay=a.mapY*H,bx=b.mapX*W,by=b.mapY*H;
      const isSelected=(aId===state.systemId&&bId===selectedGalaxySysId)||(bId===state.systemId&&aId===selectedGalaxySysId);
      ctx.save();
      ctx.strokeStyle=isSelected?"rgba(217,174,104,0.88)":"rgba(140,207,192,0.28)";
      ctx.lineWidth=isSelected?2:1.2;
      ctx.setLineDash(isSelected?[7,4]:[4,6]);
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
      ctx.restore();
      const mx=(ax+bx)/2,my=(ay+by)/2;
      const ly=systemDistanceLY(aId,bId);
      ctx.fillStyle="rgba(5,9,11,0.82)";ctx.fillRect(mx-21,my-8,42,15);
      ctx.strokeStyle=isSelected?"rgba(217,174,104,0.6)":"rgba(88,125,117,0.45)";ctx.strokeRect(mx-21,my-8,42,15);
      ctx.fillStyle=isSelected?"#e6c687":"#8ccfc0";ctx.font="600 8px 'IBM Plex Mono'";ctx.textAlign="center";
      ctx.fillText(`${ly} LY`,mx,my+3);
    });
    // Render star nodes
    canvasEl._sysNodes=[];
    STAR_SYSTEMS.forEach(sys=>{
      const sx=sys.mapX*W,sy=sys.mapY*H;
      const isHere=sys.id===state.systemId;
      const isSel=sys.id===selectedGalaxySysId;
      const gR=26*(sys.sunScale||1);
      const sg=ctx.createRadialGradient(sx,sy,2,sx,sy,gR);
      sg.addColorStop(0,sys.mapGrad[0]);sg.addColorStop(0.4,sys.mapGrad[1]);sg.addColorStop(1,sys.mapGrad[2]);
      ctx.fillStyle=sg;ctx.beginPath();ctx.arc(sx,sy,gR,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=sys.mapGrad[0];ctx.beginPath();ctx.arc(sx,sy,7*(sys.sunScale||1),0,Math.PI*2);ctx.fill();
      if(isHere){
        ctx.strokeStyle="#8ccfc0";ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(sx,sy,16+Math.sin(time*4)*1.6,0,Math.PI*2);ctx.stroke();
      }else if(isSel){
        ctx.strokeStyle="#d9ae68";ctx.lineWidth=1.8;
        ctx.beginPath();ctx.arc(sx,sy,16+Math.sin(time*5)*1.4,0,Math.PI*2);ctx.stroke();
      }
      if(!isHere&&gpsPlanetIndex!==null&&PLANETS[gpsPlanetIndex]?.systemId===sys.id){ // interstellar GPS target
        ctx.save();ctx.strokeStyle="#6ef2ff";ctx.lineWidth=1.6;ctx.setLineDash([3,3]);
        ctx.beginPath();ctx.arc(sx,sy,24+Math.sin(time*4)*1.5,0,Math.PI*2);ctx.stroke();ctx.restore();
        ctx.fillStyle="#6ef2ff";ctx.font="600 8px 'IBM Plex Mono'";ctx.textAlign="center";
        ctx.fillText(`◎ GPS · ${PLANETS[gpsPlanetIndex].name}`,sx,sy+46);
      }
      ctx.fillStyle="#e6f2ee";ctx.font="700 10px 'IBM Plex Mono'";ctx.textAlign="center";
      ctx.fillText(`${sys.name} · ${sys.sector}`,sx,sy-21);
      const subTxt=isHere?"CURRENT SYSTEM":`${systemDistanceLY(state.systemId,sys.id)} LY · ${sys.starType}`;
      const subW=Math.max(76,subTxt.length*5.4);
      ctx.fillStyle="rgba(5,9,11,0.78)";ctx.fillRect(sx-subW/2,sy+20,subW,13);
      ctx.fillStyle=isHere?"#8ccfc0":"#9bb0a9";ctx.font="500 8px 'IBM Plex Mono'";
      ctx.fillText(subTxt,sx,sy+29);
      canvasEl._sysNodes.push({x:sx,y:sy,r:28,id:sys.id});
    });
  }
  /* ---------- cockpit dashboard (glass panes) ---------- */
  let ckTextAt=-1;
  function ckBar(id,v,state){ // state: "" | "warn" | "crit"
    const el=$(id);if(!el)return;
    el.style.width=`${clamp(v,0,100).toFixed(1)}%`;
    if(el.dataset.s!==state){el.dataset.s=state;el.className=state;}
  }
  const lowState=v=>v<18?"crit":v<35?"warn":"";
  function ckText(id,txt,cls){const el=$(id);if(!el)return;if(el.textContent!==txt)el.textContent=txt;if(cls!==undefined&&el.className!==cls)el.className=cls;}
  function updateCockpitUI(spd,alt,vSpeed,hdg,gearLabel){
    if(shipPhys.camMode!==1)return;
    // Inertia sway + cannon recoil on the dashboard
    const dash=$("ckDash");
    if(dash){
      const sx=clamp(-shipPhys.yawVel*6,-10,10);
      const sy=clamp(-vSpeed*0.25,-8,8)+shipPhys.gunKick*2.2;
      dash.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;
    }
    drawCockpitRadar();
    if(time-ckTextAt<0.1)return; // text & bars at 10 Hz
    ckTextAt=time;
    ckBar("ckShield",shipPhys.shields,lowState(shipPhys.shields));ckText("ckShieldV",String(Math.round(shipPhys.shields)));
    ckBar("ckLife",shipSys.hull,lowState(shipSys.hull));ckText("ckLifeV",String(Math.round(shipSys.hull)));
    ckBar("ckBoost",shipPhys.boostEnergy,lowState(shipPhys.boostEnergy));ckText("ckBoostV",String(Math.round(shipPhys.boostEnergy)));
    ckBar("ckThrust",shipSys.fuel,lowState(shipSys.fuel));ckText("ckThrustV",String(Math.round(shipSys.fuel)));
    ckBar("ckScan",scanner.battery,lowState(scanner.battery));ckText("ckScanV",String(Math.round(scanner.battery)));
    ckText("ckScanState",scannerModeText(),scanner.docked||scanning()?"":"warn");
    ckText("ckMode",`${shipPhys.autoLevel?"STAB":"FREE"} · ${gearLabel}`);
    const heat=shipPhys.heat,hot=heat>65;
    ckBar("ckHeat",heat,shipPhys.overheated?"crit":hot?"warn":"");ckText("ckHeatV",String(Math.round(heat)));
    ckText("ckGunState",shipPhys.overheated?"OVERHEAT":hot?"HOT":"READY",shipPhys.overheated?"crit":hot?"warn":"");
    const lk=shipPhys.lock;
    if(lk){
      ckText("ckLock",lk.cfg.name.toUpperCase(),"lock");
      ckText("ckLockDist",`${Math.round(V3.Distance(lk.root.position,shipRoot.position))} M`);
    }else{ckText("ckLock","NO TARGET","");ckText("ckLockDist","");}
    const tgt=getActiveGPSTarget();
    if(tgt){
      const pos=shipRoot.position;
      const d=tgt.isPlanet?Math.hypot(tgt.x-pos.x,(tgt.y||0)-pos.y,tgt.z-pos.z):Math.hypot(tgt.x-pos.x,tgt.z-pos.z);
      ckText("cpTarget",tgt.label);ckText("cpDist",tgt.interstellar?`${tgt.ly} LY`:d>=1000?`${(d/100).toFixed(1)} KM`:`${Math.round(d)} M`);
    }else{ckText("cpTarget","—");ckText("cpDist","");}
    ckText("ckPlanet",regionShown?`${currentPlanet.name} · ${regionShown}`:currentPlanet.name);
    const chip=(id,on,cls="")=>{const el=$(id);if(el)el.className=`ck-chip${on?" on":""}${on&&cls?" "+cls:""}`;};
    chip("cpBtnGear",shipPhys.gearDeploy>0.5);
    chip("cpBtnStab",shipPhys.autoLevel);
    chip("cpBtnLand",shipPhys.autoLanding,"warn");
    chip("cpBtnLights",gear.headlightsOn,"warn");
  }
  // Heading-up radar: minerals, hostiles (locked one ringed), GPS route, north marker
  function drawCockpitRadar(){
    const rc=$("cockpitRadar");if(!rc||!shipRoot)return;
    const ctx=rc.getContext("2d"),W=rc.width,H=rc.height,cx=W/2,cy=H/2,R=W*0.46;
    const pos=shipRoot.position,yaw=shipRoot.rotation.y,range=520;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle="rgba(255,255,255,0.025)";ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fill();
    ctx.lineWidth=1.2;
    [1/3,2/3].forEach(k=>{ctx.strokeStyle="rgba(235,242,245,0.10)";ctx.beginPath();ctx.arc(cx,cy,R*k,0,Math.PI*2);ctx.stroke();});
    ctx.strokeStyle="rgba(235,242,245,0.22)";ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle="rgba(235,242,245,0.06)";ctx.beginPath();ctx.moveTo(cx-R,cy);ctx.lineTo(cx+R,cy);ctx.moveTo(cx,cy-R);ctx.lineTo(cx,cy+R);ctx.stroke();
    // camera field of view wedge
    const half=Math.min(1.2,camera.fov*0.5*(engine.getRenderWidth()/Math.max(1,engine.getRenderHeight())));
    ctx.fillStyle="rgba(235,242,245,0.045)";ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,R,-Math.PI/2-half,-Math.PI/2+half);ctx.closePath();ctx.fill();
    const rot=yaw-Math.PI,cos=Math.cos(rot),sin=Math.sin(rot);
    const mapPt=(wx,wz,clampEdge=false)=>{
      const dx=wx-pos.x,dz=wz-pos.z;
      let px=(dx*cos-dz*sin)/range,py=(dx*sin+dz*cos)/range;
      const d=Math.hypot(px,py);
      if(clampEdge&&d>0.94){px=px/d*0.94;py=py/d*0.94;}
      return [cx+px*R,cy+py*R,d<=1];
    };
    ctx.fillStyle="rgba(236,242,245,0.75)";
    resources.forEach(o=>{if(!o.metadata?.collectible||o.isDisposed())return;const [x,y,ok]=mapPt(o.position.x,o.position.z);if(ok)ctx.fillRect(x-2,y-2,4,4);});
    monsters.forEach(m=>{
      if(m.dead)return;const [x,y,ok]=mapPt(m.root.position.x,m.root.position.z);if(!ok)return;
      ctx.fillStyle="#ef7a5f";ctx.beginPath();ctx.arc(x,y,3.6,0,Math.PI*2);ctx.fill();
      if(m===shipPhys.lock){ctx.strokeStyle="#ef7a5f";ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.stroke();}
    });
    const tgt=getActiveGPSTarget();
    if(tgt){
      const [gx,gy]=mapPt(tgt.x,tgt.z,true);
      ctx.save();ctx.strokeStyle="rgba(235,242,245,0.55)";ctx.setLineDash([5,4]);ctx.lineWidth=1.3;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(gx,gy);ctx.stroke();ctx.restore();
      ctx.strokeStyle="rgba(240,246,248,0.95)";ctx.lineWidth=1.5;ctx.beginPath();
      ctx.moveTo(gx,gy-6);ctx.lineTo(gx+6,gy);ctx.lineTo(gx,gy+6);ctx.lineTo(gx-6,gy);ctx.closePath();ctx.stroke();
    }
    // north marker on the rim
    const [nx,ny]=mapPt(pos.x,pos.z+range*10,true),na=Math.atan2(ny-cy,nx-cx);
    ctx.fillStyle="rgba(240,246,248,0.85)";ctx.font="600 15px 'Barlow Condensed',sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText("N",cx+Math.cos(na)*(R-13),cy+Math.sin(na)*(R-13));
    drawPoisOnRadar(ctx,mapPt,6);drawMarkersOnRadar(ctx,mapPt);
    // own ship
    ctx.fillStyle="#f2f6f8";ctx.beginPath();ctx.moveTo(cx,cy-9);ctx.lineTo(cx+6.5,cy+7);ctx.lineTo(cx,cy+3.5);ctx.lineTo(cx-6.5,cy+7);ctx.closePath();ctx.fill();
  }
  if($("cpBtnGear"))$("cpBtnGear").addEventListener("click",()=>{shipPhys.manualGear=!shipPhys.manualGear;toast(shipPhys.manualGear?"LANDING GEAR DEPLOYED":"LANDING GEAR AUTO / RETRACT");});
  if($("cpBtnStab"))$("cpBtnStab").addEventListener("click",()=>{shipPhys.autoLevel=!shipPhys.autoLevel;toast(shipPhys.autoLevel?"AUTO-LEVEL STABILIZER ON":"FREE STUNT FLIGHT MODE");});
  if($("cpBtnLand"))$("cpBtnLand").addEventListener("click",()=>{if(state.flying)toggleFlight();});
  if($("cpBtnMap"))$("cpBtnMap").addEventListener("click",()=>openPanel("map","surface"));
  if($("cpBtnLights"))$("cpBtnLights").addEventListener("click",()=>toggleHeadlights());
  if($("cpBtnCam"))$("cpBtnCam").addEventListener("click",()=>{shipPhys.camMode=(shipPhys.camMode+1)%SHIP_CAM_NAMES.length;toast(`FLIGHT CAMERA — ${SHIP_CAM_NAMES[shipPhys.camMode]}`);});

  /* ---------- projected flight HUD (canvas over the 3D view) ----------
     Every ship camera: gun reticle at the real aim point, heat arc, target lock brackets, lead pip, hit ticks.
     Cockpit camera adds a conformal pitch ladder, heading tape, flight-path marker and speed / altitude boxes. */
  const HUD_C="rgba(226,240,245,0.88)",HUD_DIM="rgba(226,240,245,0.42)",HUD_WARN="#e6a35a",HUD_CRIT="#ef7a5f";
  const fhud={cv:null,ctx:null,clean:true};
  function updateFlightHUD(dt){
    const cv=fhud.cv||(fhud.cv=$("flightHudCanvas"));if(!cv)return;
    const ctx=fhud.ctx||(fhud.ctx=cv.getContext("2d"));
    if(!state.flying||!shipRoot||shipOps.cabin){if(!fhud.clean){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);fhud.clean=true;}return;}
    const dpr=Math.min(2,window.devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;
    if(!W||!H)return;
    if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);fhud.clean=false;
    const view=camera.getViewMatrix(true),vp=view.multiply(camera.getProjectionMatrix(true)),port=new BABYLON.Viewport(0,0,W,H);
    const P=p=>{const v=V3.TransformCoordinates(p,view);if(v.z<0.5)return null;const q=V3.Project(p,BABYLON.Matrix.IdentityReadOnly,vp,port);return{x:q.x,y:q.y,z:v.z};};
    const focal=H/(2*Math.tan(camera.fov/2));
    ctx.lineCap="round";ctx.lineJoin="round";
    ctx.shadowColor="rgba(0,0,0,0.45)";ctx.shadowBlur=3; // legibility over bright sky, not a glow
    if(shipPhys.camMode===1)drawCockpitHUD(ctx,W,H,P);
    else if(!IS_TOUCH&&!hudHidden&&!cruise.active&&jump.phase!=="tunnel"&&!$("game-shell").classList.contains("menu-open"))drawExteriorArcsHUD(ctx,W,H);
    drawGunHUD(ctx,W,H,P,focal,view);
  }
  function drawSegArc(ctx,cx,cy,r,a0,a1,pct,segs,width,fillCol,dimCol="rgba(180,210,220,0.14)"){
    const gap=0.011,span=(a1-a0)/segs,lit=Math.round(clamp(pct,0,1)*segs);
    ctx.lineCap="butt";ctx.lineWidth=width;
    for(let i=0;i<segs;i++){
      const s=a0+i*span+gap*0.5,e=a0+(i+1)*span-gap*0.5;
      ctx.beginPath();ctx.arc(cx,cy,r,s,e,false);
      ctx.strokeStyle=i<lit?fillCol:dimCol;
      ctx.stroke();
    }
    ctx.lineCap="round";
  }
  function drawExteriorArcsHUD(ctx,W,H){
    const sc=currentShip(),spd=shipPhys.vel.length(),kmh=Math.round(spd*14);
    const maxKmh=Math.max(400,Math.round((shipPhys.boosting?1150:780)*(sc.speedMul||1)/50)*50);
    const spdPct=clamp(kmh/maxKmh,0,1);
    const alt=Math.max(0,shipRoot.position.y-heightAt(shipRoot.position.x,shipRoot.position.z));
    const yaw=shipRoot.rotation.y,hdg=(((yaw*180/Math.PI)%360)+360)%360;
    const dirs=["N","NE","E","SE","S","SW","W","NW"];
    const dirW=dirs[Math.round(hdg/45)%8];
    const shPct=clamp(shipPhys.shields/100,0,1);
    const huPct=clamp(shipSys.hull/100,0,1);
    const fuPct=clamp(shipSys.fuel/100,0,1);
    const cx=W*0.5,cy=H*0.50;
    const arcR=Math.min(H*0.66,W*0.37);
    const mono="'IBM Plex Mono',monospace",cond="'Barlow Condensed',sans-serif";
    const C_CYAN="#55d4f5",C_GREEN="#6ae08a",C_AMBER="#f0a848",C_RED="#ef6a5a",C_DIM="rgba(218,236,242,0.58)",C_TXT="#eef8fb";

    ctx.save();
    ctx.shadowColor="rgba(0,0,0,0.65)";ctx.shadowBlur=4;

    // ---------------------------------------------------------
    // 1. TOP NAVIGATION TAPE + ATMOSPHERIC STATUS PILL
    // ---------------------------------------------------------
    const tapeW=Math.min(440,W*0.38),tapeY=28,ppd=tapeW/96;
    const gt=getActiveGPSTarget();
    let navLabel=(currentPlanet?.name||"UNKNOWN");
    let navDist="—";
    if(gt){
      navLabel=gt.label||navLabel;
      if(gt.interstellar)navDist=`${gt.ly} LY`;
      else{
        const d=Math.hypot(gt.x-shipRoot.position.x,gt.z-shipRoot.position.z);
        navDist=d>=1000?`${(d/1000).toFixed(1)} KM`:`${Math.round(d)} M`;
      }
    }else if(alt>12){
      navDist=`ALT ${Math.round(alt)} M`;
    }
    // Top text strip: IGNIS-7 | 54.6 KM | NW 297°
    ctx.font=`600 11px ${mono}`;ctx.textBaseline="middle";
    const s1=navLabel,s2=`${navDist}`,s3=`${dirW} ${String(Math.round(hdg)).padStart(3,"0")}°`;
    const g1="  |  ";
    const tw1=ctx.measureText(s1).width,tg=ctx.measureText(g1).width,tw2=ctx.measureText(s2).width,tw3=ctx.measureText(s3).width;
    let tx=cx-(tw1+tg+tw2+tg+tw3)/2;
    ctx.textAlign="left";
    ctx.fillStyle=C_AMBER;ctx.fillText(s1,tx,15);tx+=tw1;
    ctx.fillStyle="rgba(200,224,232,0.42)";ctx.fillText(g1,tx,15);tx+=tg;
    ctx.fillStyle=C_TXT;ctx.fillText(s2,tx,15);tx+=tw2;
    ctx.fillStyle="rgba(200,224,232,0.42)";ctx.fillText(g1,tx,15);tx+=tg;
    ctx.fillStyle=C_TXT;ctx.fillText(s3,tx,15);

    // Compass tick line with subtle horizontal fade
    ctx.save();
    ctx.beginPath();ctx.rect(cx-tapeW/2,tapeY-2,tapeW,20);ctx.clip();
    const grad=ctx.createLinearGradient(cx-tapeW/2,0,cx+tapeW/2,0);
    grad.addColorStop(0,"rgba(220,240,246,0)");grad.addColorStop(0.18,"rgba(220,240,246,0.45)");
    grad.addColorStop(0.5,"rgba(220,240,246,0.75)");grad.addColorStop(0.82,"rgba(220,240,246,0.45)");grad.addColorStop(1,"rgba(220,240,246,0)");
    ctx.strokeStyle=grad;ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(cx-tapeW/2,tapeY+3);ctx.lineTo(cx+tapeW/2,tapeY+3);ctx.stroke();
    for(let d=Math.floor((hdg-50)/2)*2;d<=hdg+50;d+=2){
      const x=cx+(d-hdg)*ppd,alpha=clamp(1.15-Math.abs(x-cx)/(tapeW*0.48),0,1);
      if(alpha<=0.02)continue;
      const dd=((d%360)+360)%360,maj=dd%10===0;
      ctx.globalAlpha=alpha*(maj?0.78:0.38);
      ctx.strokeStyle="#dceef4";ctx.lineWidth=maj?1.3:1;
      ctx.beginPath();ctx.moveTo(x,tapeY+3);ctx.lineTo(x,tapeY+(maj?11:7));ctx.stroke();
    }
    ctx.restore();
    // Center upward chevron pointer under compass
    ctx.fillStyle=C_CYAN;ctx.beginPath();ctx.moveTo(cx,tapeY+15);ctx.lineTo(cx-4,tapeY+20);ctx.lineTo(cx+4,tapeY+20);ctx.closePath();ctx.fill();

    // Compact atmospheric status pill
    const atmoTxt=alt>=220?"DEEP SPACE · NO ATMOSPHERE":alt>=110?"UPPER ATMOSPHERE - LOW ORBIT":alt>=38?"LOWER ATMOSPHERE":"SURFACE FLIGHT";
    ctx.font=`600 9.5px ${mono}`;
    const pillW=ctx.measureText(atmoTxt).width+26,pillH=20,pillY=tapeY+28;
    ctx.fillStyle="rgba(8,18,24,0.56)";
    ctx.strokeStyle="rgba(165,212,226,0.38)";ctx.lineWidth=1;
    ctx.beginPath();ctx.roundRect(cx-pillW/2,pillY,pillW,pillH,10);ctx.fill();ctx.stroke();
    ctx.fillStyle=alt>=220?"#c8d8ff":C_TXT;ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(atmoTxt,cx,pillY+pillH/2+0.5);

    // ---------------------------------------------------------
    // 2. SUBTLE CENTER PITCH HORIZON ARCS (+5° / 0° / -5°)
    // ---------------------------------------------------------
    const pOff=clamp(shipRoot.rotation.x,-0.35,0.35)*80;
    ctx.save();
    ctx.translate(cx,cy+10);
    ctx.rotate(clamp(-shipRoot.rotation.z,-0.45,0.45)*0.45);
    const pr=Math.min(200,W*0.16);
    [-1,1].forEach(side=>{
      const aBase=side>0?0:Math.PI;
      ctx.strokeStyle="rgba(218,240,246,0.32)";ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(0,pOff*0.25,pr,aBase-0.36,aBase+0.36,false);ctx.stroke();
      for(let k=-5;k<=5;k++){
        const a=aBase+side*(k*0.068),maj=k%5===0,len=maj?12:5;
        const x1=Math.cos(a)*pr,y1=Math.sin(a)*pr+pOff*0.25;
        const x2=Math.cos(a)*(pr-len),y2=Math.sin(a)*(pr-len)+pOff*0.25;
        ctx.strokeStyle=maj?"rgba(235,248,252,0.72)":"rgba(218,240,246,0.32)";
        ctx.lineWidth=maj?1.3:1;
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
        if(maj){
          const lx=Math.cos(a)*(pr+18),ly=Math.sin(a)*(pr+18)+pOff*0.25;
          ctx.font=`500 9.5px ${mono}`;ctx.fillStyle="rgba(235,248,252,0.78)";
          ctx.textAlign="center";ctx.textBaseline="middle";
          ctx.fillText(k===0?"0°":`${k<0?"+":"−"}5°`,lx,ly);
        }
      }
    });
    ctx.restore();

    // ---------------------------------------------------------
    // 3. LEFT CURVED FLIGHT ARC (SPEED + ALTITUDE + HEADING)
    // ---------------------------------------------------------
    const lA0=Math.PI-0.46,lA1=Math.PI+0.46; // bottom-left -> top-left
    const lCx=cx-W*0.02,lCy=cy+8;
    // Outer decorative frame bracket
    ctx.strokeStyle="rgba(215,238,246,0.28)";ctx.lineWidth=1.1;
    ctx.beginPath();ctx.arc(lCx,lCy,arcR+18,lA0-0.02,lA1+0.02,false);ctx.stroke();
    // Segmented speed throttle gauge (bottom to top)
    const spdColor=shipPhys.boosting?"#7ef4ff":C_CYAN;
    drawSegArc(ctx,lCx,lCy,arcR,lA0,lA1,spdPct,42,10,spdColor,"rgba(180,220,232,0.16)");
    // Inner thin scale arc with numeric labels
    ctx.strokeStyle="rgba(215,238,246,0.24)";ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(lCx,lCy,arcR-14,lA0,lA1,false);ctx.stroke();
    [0,0.25,0.5,0.75,1].forEach(f=>{
      const a=lA0+(lA1-lA0)*f,vx=lCx+Math.cos(a)*(arcR-14),vy=lCy+Math.sin(a)*(arcR-14);
      const vx2=lCx+Math.cos(a)*(arcR-21),vy2=lCy+Math.sin(a)*(arcR-21);
      ctx.strokeStyle="rgba(225,244,250,0.5)";ctx.beginPath();ctx.moveTo(vx,vy);ctx.lineTo(vx2,vy2);ctx.stroke();
      const lx=lCx+Math.cos(a)*(arcR-34),ly=lCy+Math.sin(a)*(arcR-34);
      ctx.font=`500 9.5px ${mono}`;ctx.fillStyle=C_DIM;ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(String(Math.round(maxKmh*f)),lx,ly);
    });
    // Primary Speed readout anchored beside left arc
    const spX=lCx-arcR-14,spY=lCy+18;
    ctx.textAlign="right";ctx.textBaseline="middle";
    ctx.font=`600 28px ${cond}`;ctx.fillStyle=C_TXT;
    ctx.fillText(`${kmh}`,spX-34,spY);
    ctx.font=`600 10px ${mono}`;ctx.fillStyle=C_CYAN;
    ctx.fillText("KM/H",spX,spY+4);
    ctx.font=`500 8.5px ${mono}`;ctx.fillStyle=C_DIM;
    ctx.fillText(shipPhys.boosting?"BOOST / THR":"VEL / SPEED",spX,spY+19);

    // Vertical Altitude + Heading readout just inboard of left arc
    const altX=lCx-arcR+56,altY=lCy+2;
    ctx.strokeStyle="rgba(210,235,242,0.28)";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(altX-6,altY-58);ctx.lineTo(altX-6,altY+58);ctx.stroke();
    for(let i=-4;i<=4;i++){
      const y=altY+i*14,len=i%2===0?6:3;
      ctx.beginPath();ctx.moveTo(altX-6,y);ctx.lineTo(altX-6-len,y);ctx.stroke();
    }
    ctx.fillStyle=C_CYAN;ctx.beginPath();ctx.moveTo(altX-4,altY);ctx.lineTo(altX+2,altY-3.5);ctx.lineTo(altX+2,altY+3.5);ctx.closePath();ctx.fill();
    ctx.textAlign="left";
    ctx.font=`500 9px ${mono}`;ctx.fillStyle=C_DIM;ctx.fillText("ALT:",altX+8,altY-18);
    ctx.font=`600 21px ${cond}`;ctx.fillStyle=C_TXT;ctx.fillText(`${Math.round(alt)} M`,altX+8,altY+1);
    ctx.font=`500 9.5px ${mono}`;ctx.fillStyle=C_DIM;ctx.fillText(`HDG ${String(Math.round(hdg)).padStart(3,"0")}°`,altX+8,altY+21);

    // ---------------------------------------------------------
    // 4. RIGHT CURVED FLIGHT ARC (SHIELD · HULL · FUEL)
    // ---------------------------------------------------------
    const rCx=cx+W*0.02,rCy=cy+8;
    const rA0=-0.46,rA1=0.46; // top-right -> bottom-right
    ctx.strokeStyle="rgba(215,238,246,0.28)";ctx.lineWidth=1.1;
    ctx.beginPath();ctx.arc(rCx,rCy,arcR+18,rA0-0.02,rA1+0.02,false);ctx.stroke();
    const hullCol=huPct<0.3?C_RED:huPct<0.6?C_AMBER:C_GREEN;
    const fuelCol=fuPct<0.22?C_RED:C_AMBER;
    const shldCol=shPct<0.25?C_AMBER:C_CYAN;
    const bands=[
      {label:"SHIELD",val:`${Math.round(shipPhys.shields)}%`,pct:shPct,col:shldCol,a0:-0.45,a1:-0.17},
      {label:"HULL",val:`${Math.round(shipSys.hull)}%`,pct:huPct,col:hullCol,a0:-0.13,a1:0.15},
      {label:"FUEL",val:`${Math.round(shipSys.fuel)}%`,pct:fuPct,col:fuelCol,a0:0.19,a1:0.45}
    ];
    bands.forEach(b=>{
      // Fill upward from bottom of band to top of band
      const span=b.a1-b.a0,segs=16,lit=Math.round(clamp(b.pct,0,1)*segs),gap=0.008,step=span/segs;
      ctx.lineCap="butt";ctx.lineWidth=9;
      for(let i=0;i<segs;i++){
        const s=b.a1-(i+1)*step+gap*0.5,e=b.a1-i*step-gap*0.5;
        ctx.beginPath();ctx.arc(rCx,rCy,arcR,s,e,false);
        ctx.strokeStyle=i<lit?b.col:"rgba(180,220,232,0.14)";
        ctx.stroke();
      }
      ctx.lineCap="round";
      const mid=(b.a0+b.a1)/2;
      const lx=rCx+Math.cos(mid)*(arcR+28),ly=rCy+Math.sin(mid)*(arcR+28);
      ctx.textAlign="left";ctx.textBaseline="middle";
      ctx.font=`600 9.5px ${mono}`;ctx.fillStyle=C_DIM;ctx.fillText(b.label,lx,ly-9);
      ctx.font=`600 20px ${cond}`;ctx.fillStyle=C_TXT;ctx.fillText(b.val,lx,ly+9);
      // Small colored dot indicator on inner edge
      const dx=rCx+Math.cos(mid)*(arcR-14),dy=rCy+Math.sin(mid)*(arcR-14);
      ctx.fillStyle=b.col;ctx.beginPath();ctx.arc(dx,dy,2.6,0,Math.PI*2);ctx.fill();
    });

    // Quick status indicators inboard of right arc (PWR / SYS)
    const stX=rCx+arcR-106,stY=rCy+6;
    const pwrOk=shipSys.fuel>15&&shipOps.engine==="RUNNING";
    const sysOk=shipSys.hull>40&&hatchSecure();
    const pwrTxt=shipOps.engine==="OFF"?"PWR: OFFLINE":shipOps.engine==="STARTING"?"PWR: SPOOL":shipSys.fuel<=15?"PWR: LOW":"PWR: NOMINAL";
    const sysTxt=shipSys.hull<=40?"SYS: DMG":!hatchSecure()?"SYS: HATCH":"SYS: OK";
    [[pwrTxt,pwrOk?C_CYAN:C_AMBER,-11],[sysTxt,sysOk?C_GREEN:C_AMBER,11]].forEach(([txt,col,oy])=>{
      ctx.fillStyle=col;ctx.fillRect(stX,stY+oy-4,8,8);
      ctx.strokeStyle="rgba(255,255,255,0.28)";ctx.lineWidth=1;ctx.strokeRect(stX,stY+oy-4,8,8);
      ctx.font=`600 9.5px ${mono}`;ctx.fillStyle=C_TXT;ctx.textAlign="left";ctx.textBaseline="middle";
      ctx.fillText(txt,stX+14,stY+oy+0.5);
    });

    // ---------------------------------------------------------
    // 5. BOTTOM-RIGHT COMPACT FLIGHT CHIPS (STAB · CAM · BOOST)
    // ---------------------------------------------------------
    const chips=[
      [shipPhys.autoLevel?"STAB: ACT":"STAB: FREE",shipPhys.autoLevel?C_CYAN:C_AMBER],
      [SHIP_CAM_NAMES[shipPhys.camMode]||"CHASE",C_TXT],
      [shipPhys.boosting?"BOOST: ON":shipPhys.boostEnergy>=95?"BOOST: RDY":`BOOST: ${Math.round(shipPhys.boostEnergy)}%`,shipPhys.boosting?C_CYAN:shipPhys.boostEnergy<25?C_AMBER:C_GREEN]
    ];
    ctx.font=`600 9px ${mono}`;
    let rightX=W-22;const chipY=H-36,chipH=20;
    for(let i=chips.length-1;i>=0;i--){
      const [txt,col]=chips[i],cw=ctx.measureText(txt).width+16;
      const bx=rightX-cw;
      ctx.fillStyle="rgba(8,18,24,0.68)";
      ctx.strokeStyle=i===2&&shipPhys.boosting?C_CYAN:"rgba(165,212,226,0.34)";
      ctx.lineWidth=1;
      ctx.beginPath();ctx.roundRect(bx,chipY,cw,chipH,3);ctx.fill();ctx.stroke();
      ctx.fillStyle=col;ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(txt,bx+cw/2,chipY+chipH/2+0.5);
      rightX=bx-6;
    }
    ctx.font=`600 10px ${mono}`;ctx.fillStyle=C_DIM;ctx.textAlign="right";
    ctx.fillText(`${kmh} KM/H`,W-22,chipY-10);

    ctx.restore();
  }
  function hudText(ctx,txt,x,y,size,color,align="center",weight=500){
    ctx.font=`${weight} ${size}px 'Barlow Condensed',sans-serif`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(txt,x,y);
  }
  function drawCockpitHUD(ctx,W,H,P){
    const cp=camera.position,hf=new V3(aimDir.x,0,aimDir.z);
    if(hf.lengthSquared()<1e-6)return;
    hf.normalize();
    const up=new V3(0,1,0),right=new V3(hf.z,0,-hf.x);
    const h0=P(cp.add(hf.scale(1000))),h1=P(cp.add(hf.scale(1000)).addInPlace(right.scale(60)));
    const ang=h0&&h1?Math.atan2(h1.y-h0.y,h1.x-h0.x):0;
    // Conformal pitch ladder (10° rungs), clipped to the central windscreen
    const cx=W/2,cy=H*0.44,clipW=W*0.34,clipH=H*0.40;
    ctx.save();ctx.beginPath();ctx.rect(cx-clipW/2,cy-clipH/2,clipW,clipH);ctx.clip();
    ctx.lineWidth=1.3;
    for(let e=-80;e<=80;e+=10){
      const r=e*Math.PI/180,q=P(cp.add(hf.scale(Math.cos(r)*1000)).addInPlace(up.scale(Math.sin(r)*1000)));
      if(!q)continue;
      const dist=Math.hypot(q.x-cx,q.y-cy);if(dist>clipH*0.7)continue;
      ctx.globalAlpha=clamp(1.25-Math.pow(dist/(clipH*0.5),2),0,1); // rungs fade out toward the edge of the ladder window
      ctx.save();ctx.translate(q.x,q.y);ctx.rotate(ang);ctx.strokeStyle=HUD_C;
      if(e===0){
        ctx.beginPath();ctx.moveTo(-clipW*0.5,0);ctx.lineTo(-44,0);ctx.moveTo(44,0);ctx.lineTo(clipW*0.5,0);ctx.stroke();
      }else{
        const half=Math.min(96,W*0.06),gap=30,tick=e>0?6:-6;
        ctx.setLineDash(e>0?[]:[7,5]);
        ctx.beginPath();ctx.moveTo(-half,tick);ctx.lineTo(-half,0);ctx.lineTo(-gap,0);ctx.moveTo(gap,0);ctx.lineTo(half,0);ctx.lineTo(half,tick);ctx.stroke();
        ctx.setLineDash([]);
        hudText(ctx,String(Math.abs(e)),-half-14,0,12,HUD_C);hudText(ctx,String(Math.abs(e)),half+14,0,12,HUD_C);
      }
      ctx.restore();
    }
    ctx.globalAlpha=1;ctx.restore();
    // Flight-path marker: where the ship is actually travelling
    const v=shipPhys.vel;
    if(v.length()>4){
      const q=P(cp.add(v.normalizeToNew().scale(1000)));
      if(q&&Math.abs(q.x-cx)<clipW*0.6&&Math.abs(q.y-cy)<clipH*0.6){
        ctx.strokeStyle=HUD_C;ctx.lineWidth=1.5;
        ctx.beginPath();ctx.arc(q.x,q.y,6,0,Math.PI*2);ctx.moveTo(q.x-6,q.y);ctx.lineTo(q.x-16,q.y);ctx.moveTo(q.x+6,q.y);ctx.lineTo(q.x+16,q.y);ctx.moveTo(q.x,q.y-6);ctx.lineTo(q.x,q.y-12);ctx.stroke();
      }
    }
    // Heading tape
    const hdg=((Math.atan2(aimDir.x,aimDir.z)*180/Math.PI)%360+360)%360;
    const ty=H*0.115,tw=Math.min(W*0.32,520),ppd=tw/60;
    ctx.save();ctx.beginPath();ctx.rect(cx-tw/2,ty-2,tw,34);ctx.clip();
    ctx.strokeStyle=HUD_C;ctx.lineWidth=1.2;
    for(let d=Math.ceil((hdg-32)/5)*5;d<=hdg+32;d+=5){
      const x=cx+(d-hdg)*ppd,dd=((d%360)+360)%360;
      ctx.globalAlpha=clamp(1.2-Math.abs(x-cx)/(tw*0.5),0,1);
      const major=dd%10===0;
      ctx.beginPath();ctx.moveTo(x,ty);ctx.lineTo(x,ty+(major?9:5));ctx.stroke();
      if(dd%30===0){const lab={0:"N",90:"E",180:"S",270:"W"}[dd]||String(dd/10).padStart(2,"0");hudText(ctx,lab,x,ty+20,13,HUD_C);}
    }
    ctx.restore();ctx.globalAlpha=1;
    ctx.strokeStyle=HUD_C;ctx.lineWidth=1.2;
    ctx.strokeRect(cx-24,ty-28,48,20);hudText(ctx,String(Math.round(hdg)%360).padStart(3,"0"),cx,ty-18,15,HUD_C,"center",600);
    ctx.beginPath();ctx.moveTo(cx-5,ty-6);ctx.lineTo(cx,ty-1);ctx.lineTo(cx+5,ty-6);ctx.stroke();
    // Speed (left) and altitude + vertical speed (right)
    const spd=shipPhys.vel.length(),alt=Math.max(0,shipRoot.position.y-heightAt(shipRoot.position.x,shipRoot.position.z));
    const bx=cx-clipW/2-20,ax=cx+clipW/2+20,by=cy;
    ctx.strokeStyle=HUD_C;ctx.lineWidth=1.2;
    ctx.strokeRect(bx-66,by-15,66,30);hudText(ctx,"SPD",bx-66,by-26,11,HUD_DIM,"left");
    hudText(ctx,String(Math.round(spd*14)),bx-8,by+1,19,HUD_C,"right",600);hudText(ctx,"KM/H",bx-66,by+27,10,HUD_DIM,"left");
    ctx.strokeRect(ax,by-15,66,30);hudText(ctx,"ALT",ax+66,by-26,11,HUD_DIM,"right");
    hudText(ctx,String(Math.round(alt)),ax+58,by+1,19,HUD_C,"right",600);
    const vs=shipPhys.vel.y;hudText(ctx,`${vs>=0?"▲":"▼"} ${Math.abs(vs).toFixed(1)} M/S`,ax+66,by+27,10,HUD_DIM,"right");
  }
  function drawGunHUD(ctx,W,H,P,focal,view){
    const G=SHIP_GUNS,heat=shipPhys.heat/100,over=shipPhys.overheated;
    const rp=shipPhys.aimPoint?P(shipPhys.aimPoint):null;
    const rx=rp?rp.x:W/2,ry=rp?rp.y:H/2;
    // Reticle: four arcs + centre dot (dashed while the guns are at their gimbal limit)
    const hit=hitFlashT>0;
    ctx.strokeStyle=over?HUD_CRIT:shipPhys.assist?HUD_WARN:HUD_C;ctx.lineWidth=1.5;
    if(shipPhys.gimbaled)ctx.setLineDash([3,4]);
    for(let k=0;k<4;k++){const a0=k*Math.PI/2+0.32,a1=(k+1)*Math.PI/2-0.32;ctx.beginPath();ctx.arc(rx,ry,13,a0,a1);ctx.stroke();}
    ctx.setLineDash([]);
    ctx.fillStyle=over?HUD_CRIT:shipPhys.assist?HUD_WARN:HUD_C;ctx.beginPath();ctx.arc(rx,ry,1.6,0,Math.PI*2);ctx.fill();
    // Heat arc: 270° sweep opening downward
    const a0=Math.PI*0.75,sweep=Math.PI*1.5;
    ctx.lineWidth=2;ctx.strokeStyle="rgba(226,240,245,0.16)";ctx.beginPath();ctx.arc(rx,ry,21,a0,a0+sweep);ctx.stroke();
    if(heat>0.005){
      const blink=over&&Math.sin(time*18)>0;
      ctx.strokeStyle=over?(blink?HUD_CRIT:"rgba(239,122,95,0.45)"):heat>0.65?HUD_WARN:HUD_C;
      ctx.beginPath();ctx.arc(rx,ry,21,a0,a0+sweep*heat);ctx.stroke();
    }
    if(over)hudText(ctx,"OVERHEAT",rx,ry+36,12,HUD_CRIT,"center",600);
    else if(shipPhys.assist)hudText(ctx,shipPhys.tracking?"TRACKING":"AUTO-TRACK",rx,ry+36,10,HUD_WARN,"center",600);
    // Hit ticks
    if(hit){
      ctx.strokeStyle="rgba(255,255,255,0.95)";ctx.lineWidth=2;
      for(let k=0;k<4;k++){const a=Math.PI/4+k*Math.PI/2;ctx.beginPath();ctx.moveTo(rx+Math.cos(a)*6,ry+Math.sin(a)*6);ctx.lineTo(rx+Math.cos(a)*11,ry+Math.sin(a)*11);ctx.stroke();}
    }
    // Target lock brackets + lead pip + off-screen directional pointer
    const m=shipPhys.lock;
    if(m&&!m.dead){
      const mc=monsterCenter(m);
      const dist=Math.round(V3.Distance(mc,shipRoot.position));
      const hard=m===shipPhys.hardLock;
      const col=hard?(shipPhys.tracking?HUD_WARN:HUD_CRIT):HUD_CRIT;
      const c=P(mc);
      const onScreen=c&&c.x>28&&c.x<W-28&&c.y>28&&c.y<H-28;
      if(onScreen){
        const t=shipPhys.lockT,size=clamp(m.radius*2.6*focal/c.z,30,148)*(1+(1-t)*0.55),h=size/2,l=Math.max(8,size*0.24);
        ctx.strokeStyle=col;ctx.lineWidth=hard?2.1:1.6;ctx.globalAlpha=0.35+0.65*t;
        ctx.beginPath();
        for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ctx.moveTo(c.x+sx*h,c.y+sy*(h-l));ctx.lineTo(c.x+sx*h,c.y+sy*h);ctx.lineTo(c.x+sx*(h-l),c.y+sy*h);}
        ctx.stroke();ctx.globalAlpha=1;
        const bw=Math.max(size,72),hp=clamp(m.hp/m.maxHp,0,1);
        const tag=hard?(shipPhys.tracking?"LOCKED · TRACKING":"LOCKED"):m.cfg.name.toUpperCase();
        hudText(ctx,hard?`${m.cfg.name.toUpperCase()}  [${tag}]`:tag,c.x,c.y-h-20,11.5,col,"center",600);
        ctx.fillStyle="rgba(226,240,245,0.2)";ctx.fillRect(c.x-bw/2,c.y-h-9,bw,2.5);
        ctx.fillStyle=col;ctx.fillRect(c.x-bw/2,c.y-h-9,bw*hp,2.5);
        hudText(ctx,`${dist} M`,c.x,c.y+h+12,12,HUD_C,"center");
        const lp=shipPhys.lead?P(shipPhys.lead):null;
        if(lp){
          ctx.strokeStyle=HUD_DIM;ctx.lineWidth=1;ctx.setLineDash([3,4]);
          ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(lp.x,lp.y);ctx.stroke();
          if(shipPhys.assist){ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(lp.x,lp.y);ctx.stroke();}
          ctx.setLineDash([]);
          ctx.beginPath();ctx.moveTo(lp.x,lp.y-7);ctx.lineTo(lp.x+7,lp.y);ctx.lineTo(lp.x,lp.y+7);ctx.lineTo(lp.x-7,lp.y);ctx.closePath();
          if(shipPhys.assist){ctx.fillStyle=col;ctx.fill();}else{ctx.strokeStyle=col;ctx.lineWidth=1.6;ctx.stroke();}
        }
      }else if(view){
        // Off-screen target chevron: guides you straight back to the locked ship even when it's behind you
        const vs=V3.TransformCoordinates(mc,view);
        let dx=vs.x,dy=-vs.y;
        if(Math.hypot(dx,dy)<1e-3){dx=1;dy=0;}
        const ang=Math.atan2(dy,dx);
        const ex=W/2+Math.cos(ang)*(W*0.41),ey=H/2+Math.sin(ang)*(H*0.36);
        ctx.save();ctx.translate(ex,ey);ctx.rotate(ang);
        ctx.fillStyle=col;ctx.strokeStyle="rgba(0,0,0,0.5)";ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(-8,-8);ctx.lineTo(-4,0);ctx.lineTo(-8,8);ctx.closePath();
        ctx.fill();ctx.stroke();ctx.restore();
        const lx=clamp(ex-Math.cos(ang)*38,64,W-64),ly=clamp(ey-Math.sin(ang)*24,46,H-46);
        hudText(ctx,`${m.cfg.name.toUpperCase()}`,lx,ly-7,10,col,"center",600);
        hudText(ctx,`${dist} M · ${shipPhys.tracking?"TRACKING":"HOLD RMB"}`,lx,ly+7,9.5,HUD_C,"center");
      }
    }
  }
  let openPanelType=null;
  function openPanel(type, mapTab=null){
    const wrap=$("panelWrap"),modal=$("modalContent");wrap.classList.remove("hidden");
    unlockPointer(); // free the cursor for the panel (closing it: click the game to re-capture)
    openMapCanvasRef=null;openSystemCanvasRef=null;openGalaxyCanvasRef=null;
    if(type==="map"&&mapTab)activeMapTab=mapTab;
    let html=`<button class="modal-close" id="closeModal">CLOSE ✕</button>`;
    openPanelType=type;
    modal.classList.toggle("modal-wide",type==="inventory"||type==="ship");
    modal.classList.toggle("modal-xl",type==="map"&&activeMapTab==="surface");
    if(type==="inventory"){
      html+=inventoryPanelHTML();
    }else if(type==="craft"){
      html+=`<div class="eyebrow">FABRICATION TERMINAL / 02</div><h2>CRAFTING</h2><p class="sub">Convert gathered materials into field equipment. Fabrication consumes resources.</p>
      ${RECIPES.map((r,i)=>`<div class="modal-row"><div>${r.out}${r.qty>1?` ×${r.qty}`:""}<small>${r.desc} • Cost: ${Object.entries(r.cost).map(([k,v])=>`${v} ${k}`).join(" + ")}</small></div><button data-craft="${i}" ${canCraft(r)?"":"disabled"}>FABRICATE</button></div>`).join("")}`;
    }else if(type==="discoveries"){
      const dir=DIRECTIVES[state.directive];
      const dVal=Math.min(dir.value(),dir.goal);
      const dPct=Math.round((dVal/dir.goal)*100);
      const dStep=`${String(state.directive+1).padStart(2,"0")} / ${String(DIRECTIVES.length).padStart(2,"0")}`;
      const dDone=dVal>=dir.goal?"ALL DIRECTIVES COMPLETE — FREE ROAM":`${dVal} / ${dir.goal} ${dir.label}`;
      const floraLogged=state.discoveries.filter(d=>d.kind==="flora"&&d.planet===currentPlanet.name).length;
      const mineralLeft=resources.filter(x=>x.metadata?.collectible).length;
      html+=`<div class="eyebrow">EXPLORATION DATABASE / 03</div><h2>LOGBOOK</h2>
      <div class="log-card">
        <div class="eyebrow">CURRENT DIRECTIVE <span>${dStep}</span></div>
        <h3>${dir.title.replace("<br>"," ")}</h3>
        <p class="sub" style="margin:6px 0">${dir.text}</p>
        <div class="objective-progress"><span style="width:${dPct}%"></span></div>
        <small class="log-meta">${dDone}</small>
      </div>
      <div class="log-card">
        <div class="eyebrow">PLANETARY SURVEY — ${currentPlanet.name} <span>${String(state.planetIndex+1).padStart(2,"0")} / ${String(PLANETS.length).padStart(2,"0")}</span></div>
        <p class="sub" style="margin:5px 0 8px">${currentPlanet.type} · ${currentPlanet.gravity} · ${currentPlanet.atmosphere} · ${currentPlanet.weather}</p>
        <div class="eyebrow">LOCAL BIOSIGNATURES <span>${state.discoveries.length} LOGGED</span></div>
        <div class="log-bio">
          <div><span class="sig-icon plant">✳</span><b>Flora</b><small>${floraLogged?`${floraLogged} catalogued`:"Uncatalogued"}</small></div>
          <div><span class="sig-icon fauna">⌁</span><b>Fauna</b><small>${fauna.length} traces</small></div>
          <div><span class="sig-icon mineral">◇</span><b>Minerals</b><small>${mineralLeft} nearby</small></div>
        </div>
      </div>
      <p class="sub">Scanned lifeforms and minerals are added to your personal catalogue. Select a record to rename it.</p>`;
      if(!state.discoveries.length)html+=`<div class="modal-row">No discoveries yet.<small>Use E when a target is nearby.</small></div>`;
      state.discoveries.forEach((d,i)=>html+=`<div class="modal-row"><div>${d.customName}<small>${d.kind.toUpperCase()} • ${d.position}</small></div><button data-rename="${i}">RENAME</button></div>`);
      html+=`<div class="name-input"><input id="renameInput" placeholder="New discovery name"><button id="saveName">SAVE NAME</button></div>`;
    }else if(type==="ship"){
      html+=shipPanelHTML();
    }else if(type==="terminal"){
      html+=facTerminalHTML();
    }else if(type==="loot"){
      html+=lootPanelHTML();
    }else{
      const curSys=systemById(currentPlanet.systemId);
      const sysPlanets=PLANETS.map((p,i)=>({p,i})).filter(x=>x.p.systemId===curSys.id);
      const coresAvail=totalItem("Quantum Core");
      const titleTxt=activeMapTab==="surface"?`${currentPlanet.name} SURFACE MAP`:activeMapTab==="galaxy"?"GALAXY MAP":`${curSys.name} SYSTEM`;
      html+=`<div class="eyebrow">CARTOGRAPHY / NAVIGATION · ${curSys.sector}</div><h2>${titleTxt}</h2>
      <div class="map-tabs"><button id="tabSurface" class="${activeMapTab==="surface"?"active":""}">SURFACE MAP</button><button id="tabSystem" class="${activeMapTab==="system"?"active":""}">SYSTEM MAP</button><button id="tabGalaxy" class="${activeMapTab==="galaxy"?"active":""}">GALAXY MAP</button></div>`;
      if(activeMapTab==="surface"){
        html+=surfaceMapHTML();
      }else if(activeMapTab==="galaxy"){
        html+=`<canvas id="galaxyMapCanvas" class="system-map-canvas galaxy-map-canvas" width="520" height="215"></canvas>
        <p class="sub" style="margin-top:0">${travelReadyLine()}<br><b>GPS</b>: tap any world to lock GPS on it, even in another system. <b>FLY THERE</b>: cruise the Ranger yourself (~0.2% fuel per LY). <b>HYPERJUMP</b>: instant, needs <b>${HYPERJUMP_FUEL}% Fuel</b> + <b>${HYPERJUMP_CORES} Quantum Core</b>. Available: <b>${Math.round(shipSys.fuel)}% Fuel</b> · <b>${coresAvail} Quantum Core${coresAvail===1?"":"s"}</b>.</p>`;
        STAR_SYSTEMS.forEach(sys=>{
          const isHere=sys.id===state.systemId;
          const ly=systemDistanceLY(state.systemId,sys.id);
          const worlds=PLANETS.filter(p=>p.systemId===sys.id);
          const canJump=!isHere&&!shipSys.crashed&&shipSys.fuel>=HYPERJUMP_FUEL&&coresAvail>=HYPERJUMP_CORES;
          html+=`<div class="modal-row planet-row galaxy-row${sys.id===selectedGalaxySysId&&!isHere?" selected":""}"><div class="planet-row-info"><div class="star-thumb" style="background:radial-gradient(circle at 35% 35%,${sys.mapGrad[0]},${sys.mapGrad[1]} 55%,rgba(0,0,0,0.9));box-shadow:0 0 14px ${sys.uiColor}88"></div><div>${sys.name} · ${sys.sector}${state.visitedSystems.has(sys.id)?` <span style="color:var(--mint);font-size:8px">• VISITED</span>`:""}<small>${sys.starType}${isHere?" • CURRENT SYSTEM":` • ${ly} LY AWAY`}</small><small>${sys.desc}</small><div class="sys-worlds">${worlds.map(w=>{const wi=PLANETS.indexOf(w),here=wi===state.planetIndex,on=wi===gpsPlanetIndex;return `<button type="button" class="sys-pill${on?" gps":""}${here?" here":""}" data-igps="${wi}" ${here?"disabled":""} title="${here?"You are here":`Set GPS to ${w.name}`}"><i style="background:${w.starColor||w.ground}"></i>${w.name}${on?" ◎ GPS":here?" · HERE":""}</button>`;}).join("")}</div></div></div>${isHere?`<span class="planet-badge">CURRENT</span>`:`<div class="planet-btns"><button class="cruise-btn" data-cruise="${sys.id}" ${shipSys.crashed?"disabled":""} title="Fly the Ranger there yourself">FLY THERE<small>~${cruiseMins(ly).toFixed(1)} MIN · ~${cruiseFuel(ly)}% FUEL</small></button><button class="hyperjump-btn" data-jump="${sys.id}" ${canJump?"":"disabled"} title="Costs ${HYPERJUMP_FUEL}% fuel + ${HYPERJUMP_CORES} Quantum Core">HYPERJUMP<small>${HYPERJUMP_FUEL}% FUEL + ${HYPERJUMP_CORES} CORE</small></button></div>`}</div>`;
        });
      }else{
        html+=`<canvas id="systemMapCanvas" class="system-map-canvas" width="520" height="190"></canvas>
        <p class="sub" style="margin-top:0">${curSys.name} (${curSys.starType}). Use <b>SET GPS</b> + fly / <b>[H] PULSE DRIVE</b> for real travel, <b>WARP</b> within this system, or open <b>GALAXY MAP</b> to hyperjump.</p>`;
        sysPlanets.forEach(({p,i})=>{
          const isCurrent=i===state.planetIndex;
          const isGps=i===gpsPlanetIndex;
          const sp=skyPlanets.find(x=>x.planetIndex===i);
          const distKm=sp?`${(sp.mesh.getAbsolutePosition().length()/100).toFixed(1)} KM AWAY`:"CURRENT ORBIT";
          html+=`<div class="modal-row planet-row"><div class="planet-row-info"><div class="planet-thumb" style="background-image:url('${p.planetTex}')"></div><div>${p.name}${state.visitedPlanets.has(p.id)?` <span style="color:var(--mint);font-size:8px">• VISITED</span>`:""}<small>${p.type} • ${p.gravity} • ${distKm} • CHARTED ${exploredPct(p).toFixed(1)}%</small><small>${p.desc}</small></div></div>${isCurrent?`<span class="planet-badge">CURRENT</span>`:`<div class="planet-btns"><button class="gps-set ${isGps?"active":""}" data-gps="${i}">${isGps?"GPS LOCKED":"SET GPS"}</button><button data-warp="${i}" ${shipSys.fuel<SHIP_SYS.warpCost||shipSys.crashed?"disabled":""} title="Costs ${SHIP_SYS.warpCost}% fuel">WARP · ${SHIP_SYS.warpCost}% FUEL</button></div>`}</div>`;
        });
      }
    }
    modal.innerHTML=html;
    bindExpeditionPanel(modal);bindFacilityPanel(modal);
    if(type==="inventory")bindInventoryPanel(modal);
    $("closeModal").onclick=closePanel;
    const tabS=$("tabSurface");if(tabS)tabS.onclick=()=>openPanel("map","surface");
    const tabSys=$("tabSystem");if(tabSys)tabSys.onclick=()=>openPanel("map","system");
    const tabGal=$("tabGalaxy");if(tabGal)tabGal.onclick=()=>openPanel("map","galaxy");
    const sm=$("surfaceMapCanvas");
    if(sm){openMapCanvasRef=sm;bindSurfaceMap(sm);drawSurfaceMap(sm,true);}
    modal.querySelectorAll("[data-gps]").forEach(btn=>btn.onclick=()=>{
      const idx=Number(btn.dataset.gps);
      gpsPlanetIndex=idx;
      clearWaypoint(true);
      toast(`GPS LOCKED ON ${PLANETS[idx].name} — LOOK FOR STAR OR PRESS [H] IN FLIGHT`);
      openPanel("map","system");
    });
    const sysC=$("systemMapCanvas");
    if(sysC){
      openSystemCanvasRef=sysC;
      drawSystemMap(sysC);
      sysC.onclick=(e)=>{
        const rect=sysC.getBoundingClientRect();
        const sx=(e.clientX-rect.left)*(sysC.width/rect.width);
        const sy=(e.clientY-rect.top)*(sysC.height/rect.height);
        const hit=(sysC._planetNodes||[]).find(n=>Math.hypot(sx-n.x,sy-n.y)<=n.r);
        if(hit&&hit.index!==state.planetIndex){wrap.classList.add("hidden");openSystemCanvasRef=null;openGalaxyCanvasRef=null;tryMapWarp(hit.index);}
      };
    }
    const galC=$("galaxyMapCanvas");
    if(galC){
      openGalaxyCanvasRef=galC;
      drawGalaxyMap(galC);
      galC.onclick=(e)=>{
        const rect=galC.getBoundingClientRect();
        const sx=(e.clientX-rect.left)*(galC.width/rect.width);
        const sy=(e.clientY-rect.top)*(galC.height/rect.height);
        const hit=(galC._sysNodes||[]).find(n=>Math.hypot(sx-n.x,sy-n.y)<=n.r);
        if(hit){selectedGalaxySysId=hit.id;openPanel("map","galaxy");}
      };
    }
    modal.querySelectorAll("[data-igps]").forEach(btn=>btn.onclick=()=>{
      const idx=Number(btn.dataset.igps),p=PLANETS[idx];if(!p||idx===state.planetIndex)return;
      if(gpsPlanetIndex===idx){gpsPlanetIndex=null;toast("GPS CLEARED");openPanel("map","galaxy");return;}
      gpsPlanetIndex=idx;clearWaypoint(true);selectedGalaxySysId=p.systemId;
      if(p.systemId===state.systemId)toast(`GPS LOCKED ON ${p.name} — LOOK FOR ITS STAR OR PRESS [H] IN FLIGHT`);
      else toast(`INTERSTELLAR GPS — ${p.name} · ${systemById(p.systemId).name} (${systemDistanceLY(state.systemId,p.systemId)} LY) · FOLLOW ◎ FROM DEEP SPACE`);
      openPanel("map","galaxy");
    });
    modal.querySelectorAll("[data-cruise]").forEach(btn=>btn.onclick=()=>{if(startCruise(btn.dataset.cruise))closePanel();});
    modal.querySelectorAll("[data-jump]").forEach(btn=>btn.onclick=()=>{
      const sid=btn.dataset.jump;
      if(hyperjumpToSystem(sid)){wrap.classList.add("hidden");openSystemCanvasRef=null;openGalaxyCanvasRef=null;}
    });
    modal.querySelectorAll("[data-warp]").forEach(btn=>btn.onclick=()=>{const idx=Number(btn.dataset.warp);wrap.classList.add("hidden");openSystemCanvasRef=null;openGalaxyCanvasRef=null;tryMapWarp(idx);});
    modal.querySelectorAll("[data-craft]").forEach(btn=>btn.onclick=()=>{craft(Number(btn.dataset.craft));openPanel("craft");});
    modal.querySelectorAll("[data-use]").forEach(btn=>btn.onclick=()=>{useItem(btn.dataset.use);openPanel("inventory");});
    modal.querySelectorAll("[data-rename]").forEach(btn=>btn.onclick=()=>{const d=state.discoveries[Number(btn.dataset.rename)];$("renameInput").value=d.customName;$("renameInput").dataset.index=btn.dataset.rename;});
    const save=$("saveName");if(save)save.onclick=()=>{const input=$("renameInput"),idx=Number(input.dataset.index);if(!input.value.trim()||!Number.isInteger(idx)||!state.discoveries[idx]){toast("SELECT A DISCOVERY AND ENTER A NAME");return;}state.discoveries[idx].customName=input.value.trim();toast("DISCOVERY NAME UPDATED");openPanel("discoveries");};
  }
  $("panelWrap").addEventListener("click",e=>{if(e.target===$("panelWrap")){$("panelWrap").classList.add("hidden");openMapCanvasRef=null;openSystemCanvasRef=null;openGalaxyCanvasRef=null;}});
  document.querySelectorAll(".quick-nav button").forEach(b=>b.addEventListener("click",()=>openPanel(b.dataset.panel)));
  if($("openMapBtn"))$("openMapBtn").addEventListener("click",()=>openPanel("map","system"));
  if($("minimapBtn"))$("minimapBtn").addEventListener("click",()=>openPanel("map","surface"));

  /* ======================================================================
     COMBAT · PROJECTILE PHYSICS · MONSTERS · SURVIVAL
     ----------------------------------------------------------------------
     WORK IN PROGRESS (paused 2026-12-22) — written but NOT yet play-tested:
       TODO 1  Run in a browser (python3 -m http.server 8000) and check the console.
       TODO 2  Tune GRIP (gun pose in the right hand) and each WEAPONS[].flip so
               barrels point forward. Open with ?debug and edit window.__echo.GRIP,
               then call __echo.applyGrip().
       TODO 3  Check monster model facing (cfg.yaw in PLANETS[].monsters) and that
               animation names resolve (findAnim). Fallback blobs show if a GLB fails.
       TODO 4  Balance: damage, O₂/thermal drain (PLANETS[].survival), spawn caps.
       TODO 5  (done) README controls updated for LMB fire / RMB aim / F board / G collect.
     ====================================================================== */
  const V3=BABYLON.Vector3;
  const planetG=()=>(parseFloat(currentPlanet.gravity)||1)*G0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // Four futuristic weapons (CC0 Quaternius Sci-Fi Guns models). Projectiles are simulated with
  // planet gravity, drag, terrain bounces with restitution/friction and momentum transfer on hit.
  // aim: aim-down-sights profile per weapon type (RMB):
  //   fov       camera field of view when fully aimed (radians; hip view is ~0.8 3rd person / 0.96 1st person)
  //   spreadMul multiplier on hip-fire spread while aimed
  //   sens      mouse sensitivity multiplier while aimed (scopes scale with zoom instead)
  //   move      walk speed multiplier while aimed
  //   scope     optional { levels:[fov…], labels:[…] }: full-screen scope, mouse wheel cycles zoom
  const WEAPONS=[
    {id:"pulse",name:"VX-9 PULSE RIFLE",short:"PULSE RIFLE",url:GUN_BASE+"AR_1.glb",length:0.8,flip:false,
     mag:30,cellsPerRound:1,fireRate:0.095,auto:true,speed:150,gravityScale:0.12,drag:0,damage:13,impulse:240,spread:0.010,
     size:0.12,life:2.2,recoil:0.012,kick:0.25,reload:1.4,color:"#4ff0ff",
     fpScale:0.78,fpOffset:{x:0.27,y:-0.20,z:0.82,rx:0,ry:-0.05,rz:0},
     aim:{fov:0.6,spreadMul:0.35,sens:0.8,move:0.65}},
    {id:"plasma",name:"HX-3 PLASMA LAUNCHER",short:"PLASMA LAUNCHER",url:GUN_BASE+"Grenade_1.glb",length:0.85,flip:false,
     mag:5,cellsPerRound:4,fireRate:0.75,auto:false,speed:30,gravityScale:1,drag:0.12,damage:85,blastRadius:8,impulse:2600,
     bounce:0.42,fuse:2.6,spread:0.004,size:0.3,life:7,recoil:0.05,kick:1.6,reload:2.3,color:"#ff8a2a",
     fpScale:0.80,fpOffset:{x:0.29,y:-0.21,z:0.82,rx:0.02,ry:-0.06,rz:0},
     aim:{fov:0.68,spreadMul:0.5,sens:0.85,move:0.6}},
    {id:"rail",name:"RL-1 RAIL LANCE",short:"RAIL LANCE",url:GUN_BASE+"Sniper_1.glb",length:1.15,flip:false,
     mag:4,cellsPerRound:6,fireRate:1.05,auto:false,speed:360,gravityScale:1,drag:0,damage:110,impulse:2400,pierce:3,
     spread:0,size:0.09,life:1.4,recoil:0.09,kick:3,reload:2.6,color:"#c27bff",
     fpScale:0.74,fpOffset:{x:0.26,y:-0.19,z:0.98,rx:0,ry:-0.03,rz:0},
     aim:{fov:0.5,spreadMul:0,sens:0.65,move:0.55}},
    // Scoped marksman rifle: inaccurate from the hip, pin-point through the scope (wheel = 3× / 5× / 8×)
    {id:"longshot",name:"LR-7 LONGSHOT MARKSMAN",short:"LONGSHOT",url:GUN_BASE+"Sniper_2.glb",length:1.25,flip:false,
     mag:6,cellsPerRound:3,fireRate:0.9,auto:false,speed:420,gravityScale:1,drag:0,damage:95,impulse:1800,
     spread:0.035,size:0.08,life:2.2,recoil:0.07,kick:1.4,reload:2.2,color:"#ffd65a",
     fpScale:0.72,fpOffset:{x:0.26,y:-0.19,z:1.0,rx:0,ry:-0.03,rz:0},
     aim:{fov:0.27,spreadMul:0,sens:1,move:0.5,scope:{levels:[0.27,0.16,0.1],labels:["3×","5×","8×"]}}}
  ];
  const HIP_FOV_TP=0.8,HIP_FOV_FP=0.96,AIM_RADIUS=3.4,ADS_OFFSET={x:0,y:-0.14,z:0.62};
  const GRIP={x:0,y:0.08,z:0.03,rx:Math.PI/2,ry:0,rz:0}; // gun pose relative to the explorer's right hand (metres / radians)
  const weaponState={index:0,ammo:WEAPONS.map(w=>w.mag),cooldown:0,reloading:0,recoil:0,latched:false,mouseTrigger:false,
    aimHold:0,mount:null,guns:[],flashT:0,gripScale:1,hudKey:"",
    aimHeld:false,aimT:0,scoped:false,zoomIdx:0,rangeT:0};
  // Aim-down-sights helpers (RMB). aimT eases 0 → 1 while aiming; scoped weapons switch to the scope view near full aim.
  const curWeapon=()=>WEAPONS[weaponState.index];
  const canAimNow=()=>weaponState.aimHeld&&!state.flying&&!state.dead&&!state.paused&&weaponState.reloading<=0&&$("panelWrap").classList.contains("hidden");
  const scopeFov=()=>{const sc=curWeapon().aim?.scope;return sc?sc.levels[weaponState.zoomIdx%sc.levels.length]:HIP_FOV_FP;};
  function lookSensitivity(){
    const ws=weaponState,a=curWeapon().aim;
    if(state.flying)return 1;
    if(gear.binoOn)return Math.max(0.08,binoFov()/HIP_FOV_FP); // smooth aiming even at 12x
    if(!a)return 1;
    if(ws.scoped)return scopeFov()/HIP_FOV_FP; // keep the on-screen speed constant at every zoom level
    return 1+(a.sens-1)*ws.aimT;
  }
  const playerPhys={vy:0,grounded:true,knock:new V3(),sprinting:false};
  const aimDir=new V3(0,0,1),aimOrigin=new V3();
  let camShake=0,spawnTimer=14,hudHidden=false,damageFlash=0,hitFlashT=0;
  const projectiles=[],fxItems=[],pickups=[],monsters=[];
  const projBase={};let debrisBase=null,sparkBase=null,pickupMats=null,hbMats=null;

  /* ---------- weapons ---------- */
  function setGroupRecursive(node, gid){
    if(node.renderingGroupId!==undefined)node.renderingGroupId=gid;
    if(node.getChildMeshes)node.getChildMeshes().forEach(m=>{m.renderingGroupId=gid;m.isPickable=false;});
  }
  function createWeapons(){
    const mount=new BABYLON.TransformNode("gun-mount",scene);
    mount.parent=playerRoot;mount.position.set(0.34,1.05,0.38); // used with the procedural fallback explorer
    weaponState.mount=mount;
    fpWeaponRig=new BABYLON.TransformNode("fp-weapon-rig",scene);
    fpWeaponRig.parent=camera;
    fpWeaponRig.setEnabled(false);
    WEAPONS.forEach((w,i)=>{
      const root=new BABYLON.TransformNode(`gun-${w.id}`,scene);root.parent=mount;
      const fbMat=mat(`gun-fb-${w.id}`,"#2c3a40",w.color,0.4);
      const fb=BABYLON.MeshBuilder.CreateBox(`gun-fallback-${w.id}`,{width:0.08,height:0.12,depth:w.length},scene);
      fb.parent=root;fb.material=fbMat;fb.isPickable=false;
      const muzzle=new BABYLON.TransformNode(`muzzle-${w.id}`,scene);muzzle.parent=root;muzzle.position.set(0,0.03,w.length*0.52);
      const fm=new BABYLON.StandardMaterial(`flashMat-${w.id}`,scene);
      fm.emissiveColor=BABYLON.Color3.FromHexString(w.color);fm.disableLighting=true;fm.alpha=0.9;
      const flash=BABYLON.MeshBuilder.CreateSphere(`flash-${w.id}`,{diameter:0.32,segments:6},scene);
      flash.material=fm;flash.parent=muzzle;flash.isPickable=false;flash.setEnabled(false);
      root.setEnabled(i===weaponState.index);

      // Dedicated First-Person Viewmodel gun (renderingGroupId = 1 so it never clips into terrain/rocks)
      const fpRoot=new BABYLON.TransformNode(`fp-gun-${w.id}`,scene);fpRoot.parent=fpWeaponRig;
      fpRoot.scaling.setAll(w.fpScale||0.74);
      const fpFb=BABYLON.MeshBuilder.CreateBox(`fp-gun-fallback-${w.id}`,{width:0.09,height:0.13,depth:w.length},scene);
      fpFb.parent=fpRoot;fpFb.material=fbMat;fpFb.isPickable=false;fpFb.renderingGroupId=1;
      const fpMuzzle=new BABYLON.TransformNode(`fp-muzzle-${w.id}`,scene);fpMuzzle.parent=fpRoot;fpMuzzle.position.set(0,0.04,w.length*0.54);
      const fpFlash=BABYLON.MeshBuilder.CreateSphere(`fp-flash-${w.id}`,{diameter:0.24,segments:6},scene);
      fpFlash.material=fm;fpFlash.parent=fpMuzzle;fpFlash.isPickable=false;fpFlash.renderingGroupId=1;fpFlash.setEnabled(false);
      fpRoot.setEnabled(i===weaponState.index);

      weaponState.guns.push({root,muzzle,flash,fb,fpRoot,fpMuzzle,fpFlash,fpFb});
      loadContainerWithFallback(w.url).then(c=>{
        const inst=c.instantiateModelsToScene(n=>`${w.id}-${n}`,false);
        const model=normalizeGun(inst,w);model.parent=root;fb.dispose();
        const fpInst=c.instantiateModelsToScene(n=>`fp-${w.id}-${n}`,false);
        const fpModel=normalizeGun(fpInst,w);fpModel.parent=fpRoot;fpModel.rotation.y+=Math.PI;setGroupRecursive(fpModel,1);fpFb.dispose();
      }).catch(err=>console.warn(`Gun model unavailable (${w.id}); using fallback.`,err));
      // projectile template
      const pm=new BABYLON.StandardMaterial(`projMat-${w.id}`,scene);
      pm.emissiveColor=BABYLON.Color3.FromHexString(w.color);pm.disableLighting=true;
      let b;
      if(w.blastRadius){b=BABYLON.MeshBuilder.CreateSphere(`proj-${w.id}`,{diameter:w.size*2,segments:10},scene);}
      else{
        b=BABYLON.MeshBuilder.CreateCylinder(`proj-${w.id}`,{diameter:w.size,height:w.id==="rail"?3.2:1.3,tessellation:6},scene);
        b.rotation.x=Math.PI/2;b.bakeCurrentTransformIntoVertices(); // long axis -> +Z for lookAt
      }
      b.material=pm;b.isPickable=false;b.isVisible=false;projBase[w.id]=b;
    });
    const dm=mat("blast-debris","#3a2a22","#ff6a1a",0.9);
    debrisBase=BABYLON.MeshBuilder.CreateBox("debris-base",{size:0.32},scene);debrisBase.material=dm;debrisBase.isVisible=false;debrisBase.isPickable=false;
    sparkBase=BABYLON.MeshBuilder.CreateSphere("spark-base",{diameter:1,segments:10},scene);sparkBase.isVisible=false;sparkBase.isPickable=false;
  }
  // Scale a gun model to its real length and orient its barrel along +Z.
  function normalizeGun(inst,w){
    const holder=new BABYLON.TransformNode(`gun-model-${w.id}`,scene);
    inst.rootNodes.forEach(n=>{n.parent=holder;});
    holder.computeWorldMatrix(true);
    let mn=new V3(Infinity,Infinity,Infinity),mx=new V3(-Infinity,-Infinity,-Infinity);
    holder.getChildMeshes().forEach(m=>{
      m.isPickable=false;m.computeWorldMatrix(true);
      const bb=m.getBoundingInfo().boundingBox;mn=V3.Minimize(mn,bb.minimumWorld);mx=V3.Maximize(mx,bb.maximumWorld);
    });
    const ext=mx.subtract(mn),ctr=mn.add(mx).scale(0.5);
    const len=Math.max(ext.x,ext.z,1e-4),s=w.length/len;
    holder.scaling.setAll(s);holder.position.copyFrom(ctr.scale(-s));
    const orient=new BABYLON.TransformNode(`gun-orient-${w.id}`,scene);
    holder.parent=orient;
    orient.rotation.y=(ext.x>ext.z?-Math.PI/2:0)+(w.flip?Math.PI:0);
    return orient;
  }
  function attachGunToHand(hand){
    const obs=scene.onAfterRenderObservable.add(()=>{
      if(!playerRoot||!playerRoot.isEnabled())return;
      hand.computeWorldMatrix(true);
      const sc=new V3();hand.getWorldMatrix().decompose(sc);
      const avg=(Math.abs(sc.x)+Math.abs(sc.y)+Math.abs(sc.z))/3;
      if(!Number.isFinite(avg)||avg<=1e-6)return;
      scene.onAfterRenderObservable.remove(obs);
      weaponState.gripScale=1/avg;
      weaponState.mount.parent=hand;applyGrip();
    });
  }
  function applyGrip(){
    const mt=weaponState.mount,k=weaponState.gripScale;
    if(mt.parent===playerRoot)return;
    mt.scaling.setAll(k);mt.position.set(GRIP.x*k,GRIP.y*k,GRIP.z*k);mt.rotation.set(GRIP.rx,GRIP.ry,GRIP.rz);
  }
  function selectWeapon(i){
    const ws=weaponState;if(i===ws.index||!WEAPONS[i])return;
    ws.index=i;ws.reloading=0;ws.cooldown=0.25;ws.aimT=0;
    ws.guns.forEach((g,k)=>{g.root.setEnabled(k===i);if(g.fpRoot)g.fpRoot.setEnabled(k===i);});
    toast(`${WEAPONS[i].name} EQUIPPED`);
  }
  function startReload(){
    const ws=weaponState,w=WEAPONS[ws.index];
    if(ws.reloading>0||ws.ammo[ws.index]>=w.mag)return;
    if(state.inventory["Energy Cells"]<w.cellsPerRound){toast("NO ENERGY CELLS — FABRICATE MORE IN CRAFTING (C)");return;}
    ws.reloading=w.reload;
  }
  function finishReload(){
    const ws=weaponState,w=WEAPONS[ws.index];
    const need=w.mag-ws.ammo[ws.index];
    const rounds=Math.min(need,Math.floor(state.inventory["Energy Cells"]/w.cellsPerRound));
    ws.ammo[ws.index]+=rounds;state.inventory["Energy Cells"]-=rounds*w.cellsPerRound;ws.reloading=0;
  }
  function computeAimPoint(){
    const o=aimOrigin,d=aimDir;let best=fac.inside?facRay(o,d,420).t:420;
    for(const m of monsters){
      if(m.dead)continue;
      const oc=monsterCenter(m).subtract(o),t=V3.Dot(oc,d);
      if(t<0||t>best)continue;
      if(oc.subtract(d.scale(t)).length()<m.radius*1.1)best=t;
    }
    for(let t=camState.fpMode||weaponState.scoped?1.2:(camState.effRadius??camState.radius);t<best;t+=2){
      const p=o.add(d.scale(t));
      if(p.y<heightAt(p.x,p.z)){
        let lo=t-2,hi=t;
        for(let k=0;k<6;k++){const mid=(lo+hi)/2,q=o.add(d.scale(mid));if(q.y<heightAt(q.x,q.z))hi=mid;else lo=mid;}
        best=hi;break;
      }
    }
    return o.add(d.scale(best));
  }
  function tryFire(){
    const ws=weaponState,w=WEAPONS[ws.index];
    if(ws.cooldown>0||ws.reloading>0)return;
    if(ws.ammo[ws.index]<=0){startReload();return;}
    ws.ammo[ws.index]--;ws.cooldown=w.fireRate;ws.aimHold=1.4;
    const yaw=camState.yaw;playerRoot.rotation.y=yaw;
    const g=ws.guns[ws.index];
    let origin;
    if(ws.scoped){
      origin=aimOrigin.add(aimDir.scale(0.8)); // fired from the scope's line of sight
    }else if(camState.fpMode&&g.fpMuzzle){
      origin=g.fpMuzzle.getAbsolutePosition().clone();
    }else{
      const shoulder=new V3(playerRoot.position.x+Math.cos(yaw)*0.35+Math.sin(yaw)*0.6,playerRoot.position.y+1.45,playerRoot.position.z-Math.sin(yaw)*0.35+Math.cos(yaw)*0.6);
      const muzzle=g.muzzle.getAbsolutePosition().clone();
      origin=V3.Distance(muzzle,shoulder)<1.4?muzzle:shoulder;
    }
    let dir=computeAimPoint().subtract(origin);
    if(dir.lengthSquared()<1)dir=aimDir.clone();
    dir.normalize();
    if(V3.Dot(dir,aimDir)<0.3)dir=aimDir.clone();
    const spread=w.spread*(1+((w.aim?.spreadMul??1)-1)*ws.aimT);
    if(spread>0){dir.x+=(Math.random()-.5)*2*spread;dir.y+=(Math.random()-.5)*2*spread;dir.z+=(Math.random()-.5)*2*spread;dir.normalize();}
    spawnProjectile(w,origin,dir.scale(w.speed));
    ws.recoil=Math.min(0.25,ws.recoil+w.recoil);
    fpSway.kick=Math.min(1.5,fpSway.kick+0.55+w.kick*0.22);
    camShake=Math.max(camShake,w.kick*0.05);
    playerPhys.knock.subtractInPlace(new V3(dir.x,0,dir.z).scale(w.kick)); // recoil momentum (Newton's 3rd law)
    const activeFlash=camState.fpMode&&g.fpFlash?g.fpFlash:g.flash;
    activeFlash.setEnabled(true);activeFlash.scaling.setAll(0.7+Math.random()*0.6);ws.flashT=0.05;
    if(ws.ammo[ws.index]===0)setTimeout(startReload,250);
  }
  function updateWeapons(dt){
    const ws=weaponState,w=WEAPONS[ws.index];
    ws.cooldown=Math.max(0,ws.cooldown-dt);
    ws.recoil*=Math.exp(-7*dt);
    ws.aimHold=Math.max(0,ws.aimHold-dt);
    if(ws.reloading>0){ws.reloading-=dt;if(ws.reloading<=0)finishReload();}
    if(ws.flashT>0){ws.flashT-=dt;if(ws.flashT<=0)ws.guns.forEach(g=>{g.flash.setEnabled(false);if(g.fpFlash)g.fpFlash.setEnabled(false);});}
    // Aim down sights (RMB): ease in ~0.15 s, out ~0.1 s
    const aiming=canAimNow();
    ws.aimT=clamp(ws.aimT+(aiming?dt/0.15:-dt/0.1),0,1);
    if(aiming)ws.aimHold=Math.max(ws.aimHold,0.3); // keep the explorer facing the crosshair
    const scoped=!!w.aim?.scope&&aiming&&ws.aimT>0.85;
    if(scoped!==ws.scoped)setScoped(scoped);
    if(ws.scoped){
      ws.rangeT-=dt;
      if(ws.rangeT<=0){ws.rangeT=0.1;$("scopeRange").textContent=`RNG ${Math.round(V3.Distance(aimOrigin,computeAimPoint()))} M`;}
    }
    const panelClosed=$("panelWrap").classList.contains("hidden");
    // Ship: hold LMB (or T) for the twin plasma cannons (their own 0.2 s cooldown paces the fire)
    if(state.flying&&panelClosed&&(ws.mouseTrigger||keys.KeyT))firePlasmaCannons();
    const canFire=!state.flying&&!state.dead&&panelClosed;
    const trigger=canFire&&(ws.mouseTrigger||keys.KeyT);
    if(trigger){if(w.auto||!ws.latched)tryFire();ws.latched=true;ws.aimHold=Math.max(ws.aimHold,0.3);}
    else ws.latched=false;
    updateWeaponHUD();
  }
  function setScoped(on){
    const ws=weaponState;ws.scoped=on;ws.rangeT=0;
    $("game-shell").classList.toggle("scoped",on);
    // In the scope the camera sits at the eye: hide the explorer's body and the 1st-person viewmodel
    setPlayerBodyVisible(!on&&!camState.fpMode);
    if(on)updateScopeLabel();
  }
  function updateScopeLabel(){
    const sc=curWeapon().aim?.scope;if(!sc)return;
    $("scopeZoom").textContent=`${sc.labels[weaponState.zoomIdx%sc.levels.length]} · SCROLL TO ZOOM`;
  }
  function cycleScopeZoom(dir){
    const sc=curWeapon().aim?.scope;if(!sc)return;
    const n=sc.levels.length;
    weaponState.zoomIdx=clamp(weaponState.zoomIdx+dir,0,n-1);
    updateScopeLabel();
  }
  const WPN_SILS={
    pulse:`<path d="M2 11h9l2-2h22l2-2h16l2 2h22v4h-7l-2 2H46l-2 5h-6l1-5H26l-3 8h-5l2-8H12l-3 4H2z"/><rect x="49" y="4" width="12" height="2" rx=".5" opacity=".72"/><rect x="77" y="10" width="9" height="2.2" rx=".5" opacity=".88"/>`,
    plasma:`<path d="M3 10h12l3-3h26l3 2h14v7H49l-3 3H34l-3 6h-6l2-6H14l-4 3H3z"/><circle cx="67" cy="12.5" r="4" opacity=".85"/><rect x="30" y="4" width="14" height="2.4" rx="1" opacity=".7"/>`,
    rail:`<path d="M1 12h12l2-2h28l2-2h14l2 2h25v3H61l-2 2H42l-2 6h-5l1-6H22l-3 5h-5l2-5H1z"/><rect x="48" y="4" width="16" height="2.5" rx=".5" opacity=".78"/>`,
    longshot:`<path d="M1 12h11l2-2h18l2-2h14l2 2h36v2.6H52l-2 2H37l-2 6h-4l1-6H19l-3 5h-4l1.5-5H1z"/><path d="M30 4h22v3H30z" opacity=".82"/><circle cx="54" cy="5.5" r="1.4" opacity=".9"/>`
  };
  function updateWeaponHUD(){
    const ws=weaponState,w=WEAPONS[ws.index],ammo=ws.ammo[ws.index],cells=state.inventory["Energy Cells"];
    const key=`${ws.index}|${ammo}|${cells}|${ws.reloading>0}`;
    if(key===ws.hudKey)return;ws.hudKey=key;
    $("weaponName").textContent=w.short;
    $("ammoMag").textContent=ws.reloading>0?"RELOADING":`${ammo} / ${w.mag}`;
    $("ammoReserve").textContent=`${cells} CELLS`;
    const wm=$("weaponMode");if(wm)wm.textContent=w.auto?"AUTO":w.blastRadius?"BLAST":w.pierce?"RAIL":"SEMI";
    const sil=$("wpnSil");if(sil&&WPN_SILS[w.id])sil.innerHTML=WPN_SILS[w.id];
    const lit=Math.ceil(ammo/w.mag*10);
    document.querySelectorAll(".tool-charge span").forEach((sp,i)=>sp.classList.toggle("off",i>=lit));
    document.querySelectorAll(".weapon-slots b").forEach((b,i)=>b.classList.toggle("active",i===ws.index));
    $("miniWeapon").textContent=`${w.short} ${ws.reloading>0?"RELOADING":ammo+"/"+w.mag} · ${cells}`;
  }

  /* ---------- projectiles & effects ---------- */
  function spawnProjectile(w,pos,vel){
    const mesh=projBase[w.id].clone(`shot-${w.id}`);mesh.isVisible=true;mesh.position.copyFrom(pos);
    if(!w.blastRadius)mesh.lookAt(pos.add(vel));
    projectiles.push({w,mesh,pos:pos.clone(),vel,life:w.life,fuse:w.fuse||0,hits:new Set(),resting:false,
      trail:w.id==="rail"?[pos.clone()]:null,trailMesh:null});
  }
  function segClosest(a,b,c){
    const ab=b.subtract(a);
    const t=clamp(V3.Dot(c.subtract(a),ab)/Math.max(1e-6,ab.lengthSquared()),0,1);
    const p=a.add(ab.scale(t));
    return {d:V3.Distance(p,c),p};
  }
  function updateProjectiles(dt){
    const g=planetG();
    for(let i=projectiles.length-1;i>=0;i--){
      const p=projectiles[i],w=p.w;
      p.life-=dt;if(w.fuse)p.fuse-=dt;
      let done=false,explodeAt=null;
      if(!p.resting){
        p.vel.y-=g*w.gravityScale*dt;
        if(w.drag)p.vel.scaleInPlace(Math.exp(-w.drag*dt));
      }
      const next=p.resting?p.pos.clone():p.pos.add(p.vel.scale(dt));
      const wall=fac.inside&&!p.resting?facSeg(p.pos,next):null;if(wall)next.copyFrom(wall.p);
      for(const m of monsters){
        if(m.dead||p.hits.has(m))continue;
        const hit=segClosest(p.pos,next,monsterCenter(m));
        if(hit.d<m.radius+w.size){
          if(w.blastRadius){explodeAt=hit.p;done=true;break;}
          p.hits.add(m);
          const dir=p.vel.normalizeToNew();if(w.id==="rail")dir.y+=0.25;
          damageMonster(m,w.damage*dmgMul(),dir.scale(w.impulse));
          spawnSpark(hit.p,w.color,w.id==="rail"?1.4:0.7);
          if(!w.pierce||p.hits.size>=w.pierce){done=true;break;}
        }
      }
      if(!done&&wall){
        if(w.bounce)p.vel.subtractInPlace(wall.n.scale((1+w.bounce)*V3.Dot(p.vel,wall.n)));
        else{spawnSpark(next,w.color,w.id==="rail"?1.6:0.6);done=true;}
      }
      if(!done&&!p.resting){
        const gy=heightAt(next.x,next.z)+(w.blastRadius?w.size:0);
        if(next.y<gy){
          if(w.bounce){
            const n=terrainNormalAt(next.x,next.z),vn=V3.Dot(p.vel,n);
            if(vn<0){
              p.vel.subtractInPlace(n.scale((1+w.bounce)*vn)); // reflect with restitution
              const vnn=V3.Dot(p.vel,n);
              p.vel=p.vel.subtract(n.scale(vnn)).scale(0.78).add(n.scale(vnn)); // sliding friction
            }
            next.y=gy+0.01;
            if(p.vel.length()<1.2){p.vel.set(0,0,0);p.resting=true;}
          }else{
            next.y=gy;spawnSpark(next,w.color,w.id==="rail"?1.6:0.6);done=true;
          }
        }
      }
      if(w.blastRadius&&p.fuse<=0&&!done){explodeAt=next;done=true;}
      p.pos.copyFrom(next);p.mesh.position.copyFrom(next);
      if(!w.blastRadius&&!done&&p.vel.lengthSquared()>1)p.mesh.lookAt(next.add(p.vel));
      if(p.trail){
        const prev=p.trail[p.trail.length-1];
        if(V3.DistanceSquared(prev,next)>0.25){
          if(p.trail.length>=28)p.trail.shift();
          p.trail.push(next.clone());
          if(p.trailMesh&&p.trail.length===p.trailCap){
            BABYLON.MeshBuilder.CreateLines("rail-trail",{points:p.trail,instance:p.trailMesh});
          }else{
            if(p.trailMesh)p.trailMesh.dispose();
            p.trailMesh=BABYLON.MeshBuilder.CreateLines("rail-trail",{points:p.trail,updatable:true},scene);
            p.trailMesh.color=new BABYLON.Color3(0.82,0.55,1);p.trailMesh.isPickable=false;
            p.trailCap=p.trail.length;
          }
        }
      }
      if(explodeAt)explode(explodeAt,w);
      if(done||p.life<=0){
        if(!done&&w.blastRadius)explode(p.pos,w);
        p.mesh.dispose();
        if(p.trailMesh)fxItems.push({type:"fade",mesh:p.trailMesh,t:0,dur:0.45});
        projectiles.splice(i,1);
      }
    }
  }
  // One shared unlit material per FX colour; bursts fade per mesh (visibility), so rapid fire allocates no materials.
  const fxMats=new Map();
  function fxMat(color){
    let m=fxMats.get(color);
    if(!m||m.getScene()!==scene||!scene.materials.includes(m)){m=new BABYLON.StandardMaterial("fx-"+color,scene);m.emissiveColor=BABYLON.Color3.FromHexString(color);m.disableLighting=true;fxMats.set(color,m);}
    return m;
  }
  function spawnSpark(pos,color,size=0.6){
    const m=sparkBase.clone("spark");m.isVisible=true;m.position.copyFrom(pos);m.material=fxMat(color);
    fxItems.push({type:"burst",mesh:m,t:0,dur:0.18,from:size*0.3,to:size,alpha:0.9});
  }
  function explode(pos,w){
    const R=w.blastRadius;
    const fire=sparkBase.clone("fireball");fire.isVisible=true;fire.position.copyFrom(pos);
    const fm=new BABYLON.StandardMaterial("fireball-mat",scene);fm.emissiveColor=new BABYLON.Color3(1,0.5,0.12);fm.disableLighting=true;fire.material=fm;
    fxItems.push({type:"burst",mesh:fire,mat:fm,t:0,dur:0.6,from:1,to:R*1.5,alpha:0.75});
    const core=sparkBase.clone("blast-core");core.isVisible=true;core.position.copyFrom(pos);
    const cm=new BABYLON.StandardMaterial("blast-core-mat",scene);cm.emissiveColor=new BABYLON.Color3(1,0.92,0.6);cm.disableLighting=true;core.material=cm;
    fxItems.push({type:"burst",mesh:core,mat:cm,t:0,dur:0.25,from:0.5,to:R*0.7,alpha:1});
    for(let i=0;i<10;i++){
      const d=debrisBase.clone("debris");d.isVisible=true;d.position.copyFrom(pos);d.position.y+=0.3;
      const a=Math.random()*Math.PI*2,sp=4+Math.random()*7;
      fxItems.push({type:"debris",mesh:d,vel:new V3(Math.cos(a)*sp,5+Math.random()*8,Math.sin(a)*sp),
        spin:new V3((Math.random()-.5)*10,(Math.random()-.5)*10,(Math.random()-.5)*10),life:2+Math.random()});
    }
    camShake=Math.max(camShake,Math.max(0,1.1-V3.Distance(camera.position,pos)/45));
    for(const m of monsters){
      if(m.dead)continue;
      const c=monsterCenter(m),d=V3.Distance(c,pos),reach=R+m.radius;
      if(d<reach){
        const f=1-d/reach,dir=c.subtract(pos);dir.y=Math.max(dir.y,0)+1.2;dir.normalize();
        damageMonster(m,w.damage*dmgMul()*(0.35+0.65*f),dir.scale(w.impulse*f));
      }
    }
    if(!state.flying&&!state.dead){
      const pc=playerRoot.position.add(new V3(0,1,0)),d=V3.Distance(pc,pos);
      if(d<R){
        const f=1-d/R,dir=pc.subtract(pos);dir.y=Math.max(dir.y,0)+0.8;dir.normalize();
        damagePlayer(w.damage*0.4*f,"PLASMA BLAST");
        const dv=Math.min(13,w.impulse*f/90); // 90 kg explorer
        playerPhys.knock.addInPlace(new V3(dir.x,0,dir.z).scale(dv));
        playerPhys.vy=Math.max(playerPhys.vy,dir.y*dv);playerPhys.grounded=false;
      }
    }
    resources.filter(r=>r.metadata?.collectible&&!r.isDisposed()&&V3.Distance(r.position,pos)<R*0.7)
      .forEach(r=>mineDeposit(r,"DEPOSIT FRACTURED BY BLAST — +3 FERRITE"));
  }
  function spawnDust(pos,color){
    const m=sparkBase.clone("dust");m.isVisible=true;m.position.copyFrom(pos);m.material=fxMat(color||currentPlanet.rock);
    fxItems.push({type:"burst",mesh:m,t:0,dur:0.7,from:0.6,to:3.2,alpha:0.45});
  }
  function updateFX(dt){
    const g=planetG();
    for(let i=fxItems.length-1;i>=0;i--){
      const f=fxItems[i];let dead=false;
      if(f.type==="burst"){
        f.t+=dt;const k=Math.min(1,f.t/f.dur);
        f.mesh.scaling.setAll(f.from+(f.to-f.from)*(1-(1-k)*(1-k)));
        const a=f.alpha*(1-k);if(f.mat)f.mat.alpha=a;else f.mesh.visibility=a;dead=k>=1;
      }else if(f.type==="debris"){
        f.vel.y-=g*dt;f.mesh.position.addInPlace(f.vel.scale(dt));
        f.mesh.rotation.addInPlace(f.spin.scale(dt));
        const gy=heightAt(f.mesh.position.x,f.mesh.position.z)+0.16;
        if(f.mesh.position.y<gy){
          f.mesh.position.y=gy;
          if(f.vel.y<0)f.vel.y*=-0.35;
          f.vel.x*=0.6;f.vel.z*=0.6;f.spin.scaleInPlace(0.6);
        }
        f.life-=dt;if(f.life<0.5)f.mesh.scaling.setAll(Math.max(0.01,f.life*2));
        dead=f.life<=0;
      }else if(f.type==="fade"){
        f.t+=dt;f.mesh.alpha=Math.max(0,1-f.t/f.dur);dead=f.t>=f.dur;
      }
      if(dead){f.mesh.dispose();if(f.mat)f.mat.dispose();fxItems.splice(i,1);}
    }
  }

  /* ---------- monsters ---------- */
  const monsterCenter=m=>m.root.position.add(new V3(0,m.height*0.5,0));
  function findAnim(groups,name){
    if(!name)return null;
    const n=name.toLowerCase();
    return groups.find(g=>g.name.toLowerCase()===n)
      ||groups.find(g=>{const s=g.name.toLowerCase();return s.endsWith("_"+n)||s.endsWith("|"+n);})
      ||groups.find(g=>g.name.toLowerCase().includes(n))||null;
  }
  function playMonsterAnim(m,key,loop=true,speed=1){
    const ag=m.anims[key];
    if(!ag){return;}
    if(m.curAnim===key&&ag.isPlaying)return;
    (m.allAnims||[]).forEach(o=>{if(o!==ag)o.stop();});
    ag.start(loop,speed,ag.from,ag.to,false);
    m.curAnim=key;
  }
  function setMonsterFlash(m,f){
    m.mats.forEach(mt=>{
      if(!mt.emissiveColor)return;
      if(!mt._baseEmissive)mt._baseEmissive=mt.emissiveColor.clone();
      BABYLON.Color3.LerpToRef(mt._baseEmissive,new BABYLON.Color3(1,0.25,0.12),f,mt.emissiveColor);
    });
  }
  function buildFallbackMonster(m){
    const node=new BABYLON.TransformNode("monster-fallback",scene);node.parent=m.root;
    const s=m.height;
    const bm=mat("monster-fb",m.cfg.tint);const em=mat("monster-fb-eye","#ff4422","#ff2a10");
    m.mats.push(bm,em);
    const body=BABYLON.MeshBuilder.CreateSphere("mfb-body",{diameter:1,segments:10},scene);
    body.scaling.set(s*0.6,s*0.55,s*0.9);body.position.y=s*0.55;
    const head=BABYLON.MeshBuilder.CreateSphere("mfb-head",{diameter:s*0.45,segments:8},scene);head.position.set(0,s*0.75,s*0.45);
    const b=BABYLON.Mesh.MergeMeshes([body,head],true,true);b.parent=node;b.material=bm;b.isPickable=false;
    const eyes=[-1,1].map(k=>{const e=BABYLON.MeshBuilder.CreateSphere("mfb-eye",{diameter:s*0.1,segments:6},scene);e.position.set(k*s*0.1,s*0.82,s*0.64);return e;});
    const e=BABYLON.Mesh.MergeMeshes(eyes,true,true);e.parent=node;e.material=em;e.isPickable=false;
    return node;
  }
  function buildHealthBar(m){
    if(!hbMats){
      const bg=new BABYLON.StandardMaterial("hb-bg",scene);bg.emissiveColor=new BABYLON.Color3(0.05,0.08,0.09);bg.disableLighting=true;bg.alpha=0.75;
      const fill=new BABYLON.StandardMaterial("hb-fill",scene);fill.emissiveColor=new BABYLON.Color3(1,0.32,0.22);fill.disableLighting=true;
      const bgBase=BABYLON.MeshBuilder.CreatePlane("hb-bg-base",{width:1.5,height:0.17,sideOrientation:BABYLON.Mesh.DOUBLESIDE},scene);
      bgBase.material=bg;bgBase.isPickable=false;bgBase.isVisible=false;
      const fillBase=BABYLON.MeshBuilder.CreatePlane("hb-fill-base",{width:1.4,height:0.11,sideOrientation:BABYLON.Mesh.DOUBLESIDE},scene);
      fillBase.material=fill;fillBase.isPickable=false;fillBase.isVisible=false;
      hbMats={bg,fill,bgBase,fillBase};
    }
    const node=new BABYLON.TransformNode("hb",scene);node.parent=m.root;node.position.y=m.height+0.7;
    node.billboardMode=BABYLON.TransformNode.BILLBOARDMODE_ALL;
    const bg=hbMats.bgBase.createInstance("hb-bg");
    bg.parent=node;bg.isPickable=false;
    const fill=hbMats.fillBase.createInstance("hb-fill");
    fill.parent=node;fill.position.z=-0.01;fill.isPickable=false;
    node.setEnabled(false);m.hbar=node;m.hfill=fill;
  }
  function spawnMonster(cfg,x,z){
    const s=0.85+Math.random()*0.35,flyer=cfg.kind==="flyer";
    const root=new BABYLON.TransformNode("monster",scene);root.parent=worldRoot;
    const gy=walkHeight(x,z);
    const m={cfg,root,scale:s,hp:cfg.hp*s,maxHp:cfg.hp*s,radius:cfg.radius*s,height:cfg.height*s,mass:cfg.mass*s*s*s,
      vel:new V3(),grounded:!flyer,state:"emerge",t:0,wanderYaw:Math.random()*Math.PI*2,wanderT:0,idle:false,
      attackCd:1,leapCd:2+Math.random()*2,animLock:0,pendingStrike:null,flash:0,aggro:false,dead:false,deathT:0,
      anims:{},allAnims:[],skeletons:[],curAnim:null,mats:[],hbar:null,hfill:null,hbarT:0,fallback:null,bob:Math.random()*10};
    // Walkers burrow up out of the ground; flyers drop in from above
    root.position.set(x,flyer?gy+cfg.hover+8:gy-m.height*1.1,z);
    root.rotation.y=Math.random()*Math.PI*2;
    root.metadata={kind:"monster",name:cfg.name,scanned:false};
    m.fallback=buildFallbackMonster(m);
    buildHealthBar(m);
    monsters.push(m);
    getContainer(cfg.url).then(c=>{
      if(root.isDisposed())return;
      const inst=c.instantiateModelsToScene(n=>n,true,{doNotInstantiate:true});
      const holder=normalizeAndPlaceInstance(inst,root,m.height);
      holder.rotation.y=cfg.yaw||0;
      const tint=BABYLON.Color3.FromHexString(cfg.tint);
      holder.getChildMeshes().forEach(mesh=>{
        mesh.isPickable=false;
        const mt=mesh.material;
        if(mt&&!m.mats.includes(mt)){
          m.mats.push(mt);
          if(mt.albedoColor)mt.albedoColor=BABYLON.Color3.Lerp(mt.albedoColor,tint,0.4);
          else if(mt.diffuseColor)mt.diffuseColor=BABYLON.Color3.Lerp(mt.diffuseColor,tint,0.4);
        }
      });
      m.allAnims=inst.animationGroups;m.skeletons=inst.skeletons;
      m.allAnims.forEach(ag=>ag.stop());
      for(const [key,name] of Object.entries(cfg.anims))m.anims[key]=findAnim(m.allAnims,name);
      m.fallback.dispose();m.fallback=null;
      m.curAnim=null;
      playMonsterAnim(m,m.dead?"death":"idle",!m.dead);
    }).catch(err=>console.warn(`Monster model unavailable (${cfg.name}); using fallback.`,err));
  }
  function disposeMonster(m){
    m.allAnims.forEach(ag=>ag.dispose());
    m.skeletons.forEach(sk=>sk.dispose());
    m.mats.forEach(mt=>mt.dispose(false,false));
    m.root.dispose(false,false);
  }
  function faceYaw(m,yaw,k){m.root.rotation.y+=angleDelta(m.root.rotation.y,yaw)*Math.min(1,k);}
  function damageMonster(m,dmg,impulse){
    if(m.dead||m.held||(m.fac&&!fac.vis.has(m.room)))return; // sealed specimens and hostiles behind closed doors
    m.hp-=dmg;m.flash=1;m.aggro=true;m.hbarT=4;m.hbar.setEnabled(true);
    const r=Math.max(0.001,m.hp/m.maxHp);m.hfill.scaling.x=r;m.hfill.position.x=-(1-r)*0.7;
    if(impulse){
      m.vel.addInPlace(impulse.scale(1/m.mass)); // Δv = J / m
      if(impulse.y>0.15*impulse.length())m.grounded=false;
    }
    if(m.state==="emerge")m.state="live";
    hitMarker();
    if(m.hp<=0)killMonster(m);
    else if(m.anims.hit&&m.animLock<=0){m.curAnim=null;playMonsterAnim(m,"hit",false);m.animLock=0.35;}
  }
  function killMonster(m){
    m.dead=true;m.deathT=0;m.hbar.setEnabled(false);m.pendingStrike=null;
    state.stats.kills++;
    if(m.cfg.kind==="raider"){raiderDestroyed(m);return;}
    if(m.fac)facKilled(m);
    if(m.cfg.kind==="turret")return;
    m.curAnim=null;playMonsterAnim(m,"death",false);
    toast(`${m.cfg.name.toUpperCase()} ELIMINATED`);
    const c=monsterCenter(m);
    const gel=1+(Math.random()<0.5?1:0);
    for(let i=0;i<gel;i++)spawnPickup("Bio-Gel",c);
    if(Math.random()<0.6)spawnPickup("Energy Cells",c);
    updateObjective();
  }
  function updateMonsters(dt){
    const g=planetG(),pp=playerRoot.position,active=!state.flying&&!state.dead;
    for(let i=monsters.length-1;i>=0;i--){
      const m=monsters[i],r=m.root.position,cfg=m.cfg,flyer=cfg.kind==="flyer";
      if(cfg.kind==="raider")continue; // hostile ships: updateRaiders
      if(m.fac&&!facMonsterActive(m,dt))continue; // facility hostiles only act in rooms the player can see
      m.t+=dt;m.attackCd-=dt;m.leapCd-=dt;m.animLock=Math.max(0,m.animLock-dt);
      if(m.flash>0){m.flash=Math.max(0,m.flash-dt*5);setMonsterFlash(m,m.flash);}
      if(m.hbarT>0){m.hbarT-=dt;if(m.hbarT<=0)m.hbar.setEnabled(false);}
      if(m.dead){
        // Ragdoll-ish: real gravity, ground bounce & friction, then sink away
        m.deathT+=dt;
        if(m.deathT<2.4){
          m.vel.y-=g*dt;r.addInPlace(m.vel.scale(dt));
          const gy=walkHeight(r.x,r.z);
          if(r.y<=gy){r.y=gy;m.vel.y=m.vel.y<-2?-m.vel.y*0.25:0;m.vel.x*=Math.exp(-6*dt);m.vel.z*=Math.exp(-6*dt);}
        }else r.y-=dt*0.9*m.scale;
        if(m.fallback)m.root.rotation.z=Math.min(1.5,m.root.rotation.z+dt*3);
        if(m.deathT>4.4){disposeMonster(m);monsters.splice(i,1);}
        continue;
      }
      const prevX=r.x,prevZ=r.z;
      const gy=walkHeight(r.x,r.z);
      if(m.state==="emerge"){
        if(flyer){r.y-=dt*5;if(r.y<=gy+cfg.hover)m.state="live";}
        else{
          r.y=Math.min(gy,r.y+dt*2.4*m.scale);
          if(Math.random()<dt*6)spawnDust(new V3(r.x+(Math.random()-.5)*2,gy+0.2,r.z+(Math.random()-.5)*2));
          if(r.y>=gy-0.01)m.state="live";
        }
        faceYaw(m,Math.atan2(pp.x-r.x,pp.z-r.z),dt*3);
        playMonsterAnim(m,"idle");
        continue;
      }
      const to=pp.subtract(r);to.y=0;
      const dist=to.length(),dir=dist>0.001?to.scale(1/dist):new V3(0,0,1);
      if(active&&dist<cfg.aggro)m.aggro=true;
      if(!active||dist>cfg.aggro*2.4)m.aggro=false;
      let desired=V3.Zero();
      const special=m.aggro&&cfg.behavior?monsterBehavior(m,dt,dir,dist,pp,active):null;
      if(special){desired=special;}
      else if(m.aggro){
        const reach=m.radius+1.4;
        if(dist>reach)desired=dir.scale(cfg.speed);
        faceYaw(m,Math.atan2(dir.x,dir.z),dt*8);
        const vertOk=!flyer||Math.abs(r.y-(pp.y+0.9))<2.6;
        if(dist<=reach+0.4&&m.attackCd<=0&&vertOk){
          m.attackCd=1.3;m.curAnim=null;playMonsterAnim(m,"attack",false);m.animLock=0.7;m.pendingStrike=0.3;
        }
        if(!flyer&&cfg.leap&&m.leapCd<=0&&m.grounded&&dist>4&&dist<12){
          // Ballistic pounce: solve launch velocity for a 0.55 s arc under this planet's gravity
          const T=0.55;
          m.vel.set(dir.x*dist/T*0.85,g*T/2,dir.z*dist/T*0.85);m.grounded=false;m.leapCd=4+Math.random()*3;
          m.curAnim=null;playMonsterAnim(m,"jump",false);m.animLock=T;
        }
      }else{
        m.wanderT-=dt;
        if(m.wanderT<=0){m.wanderT=3+Math.random()*5;m.wanderYaw=Math.random()*Math.PI*2;m.idle=Math.random()<0.35;}
        if(!m.idle)desired=new V3(Math.sin(m.wanderYaw),0,Math.cos(m.wanderYaw)).scale(cfg.speed*0.3);
      }
      if(m.pendingStrike!==null){
        m.pendingStrike-=dt;
        if(m.pendingStrike<=0){
          m.pendingStrike=null;
          if(active&&V3.Distance(monsterCenter(m),pp.add(new V3(0,1,0)))<m.radius+2.4){
            damagePlayer(cfg.damage,cfg.name.toUpperCase());
            playerPhys.knock.addInPlace(dir.scale(4+m.mass/60));
            playerPhys.vy=Math.max(playerPhys.vy,2.5);playerPhys.grounded=false;
          }
        }
      }
      if(flyer){
        // Hover thrust as a spring-damper toward cruise altitude; gravity takes over on death
        const targetY=(m.aggro?Math.max(gy+1.2,pp.y+0.9):gy+cfg.hover)+Math.sin(m.t*1.7+m.bob)*0.4;
        const k=1-Math.exp(-3*dt);
        m.vel.x+=(desired.x-m.vel.x)*k;m.vel.z+=(desired.z-m.vel.z)*k;
        m.vel.y+=((targetY-r.y)*4-m.vel.y*2.2)*dt;
        r.addInPlace(m.vel.scale(dt));
        if(r.y<gy+0.4){r.y=gy+0.4;m.vel.y=Math.max(0,m.vel.y);}
      }else{
        if(m.grounded){const k=1-Math.exp(-9*dt);m.vel.x+=(desired.x-m.vel.x)*k;m.vel.z+=(desired.z-m.vel.z)*k;}
        m.vel.y-=g*dt;
        r.addInPlace(m.vel.scale(dt));
        const gy2=walkHeight(r.x,r.z);
        if(r.y<=gy2){
          if(!m.grounded&&m.vel.y<-15)damageMonster(m,(-m.vel.y-15)*5,null); // hard landing hurts
          r.y=gy2;m.vel.y=0;m.grounded=true;
        }else if(m.grounded&&r.y-gy2<0.7&&m.vel.y<=0.5){r.y=gy2;m.vel.y=0;}
        else m.grounded=false;
      }
      if(m.fac){
        facConfine(m);
        for(const o of monsters){if(!o||o===m||o.dead||!o.fac||!o.root||o.root.isDisposed?.())continue;resolveCircleXZ(r,o.root.position.x,o.root.position.z,Math.max(m.radius*0.72,0.55)+Math.max(o.radius*0.72,0.55));}
      }else{
        sweepWorldProps(r,prevX,prevZ,Math.max(m.radius*0.72,0.55),m.height,m);
        if(active&&r.y<=pp.y+1.8&&r.y+m.height>=pp.y)resolveCircleXZ(r,pp.x,pp.z,0.45+Math.max(m.radius*0.72,0.55));
        r.x=clamp(r.x,-MAP_HALF+30,MAP_HALF-30);r.z=clamp(r.z,-MAP_HALF+30,MAP_HALF-30);
      }
      const hs=Math.hypot(m.vel.x,m.vel.z);
      if(!m.aggro&&hs>0.3)faceYaw(m,Math.atan2(m.vel.x,m.vel.z),dt*4);
      if(m.animLock<=0&&(m.grounded||flyer))playMonsterAnim(m,hs>cfg.speed*0.55?"run":hs>0.4?"walk":"idle");
      if(dist>340&&!m.aggro){disposeMonster(m);monsters.splice(i,1);}
    }
  }
  function updateSpawner(dt){
    if(state.flying||state.dead||fac.inside)return;
    spawnTimer-=dt;if(spawnTimer>0)return;
    spawnTimer=(4+Math.random()*6)*(1-0.45*env.night); // the wilds wake up at night
    const p=playerRoot.position,fromHome=Math.hypot(p.x,p.z);
    const cap=Math.min(13,4+Math.floor(fromHome/500)+Math.round(env.night*3)); // the wilds get more dangerous the farther you roam
    if(monsters.filter(m=>!m.dead).length>=cap)return;
    const list=currentPlanet.monsters,tot=list.reduce((a,c)=>a+envWeight(c),0);
    let pick=Math.random()*tot,cfg=list[0];
    for(const c of list){pick-=envWeight(c);if(pick<=0){cfg=c;break;}}
    for(let tries=0;tries<10;tries++){
      const a=Math.random()*Math.PI*2,rr=70+Math.random()*70;
      const x=p.x+Math.cos(a)*rr,z=p.z+Math.sin(a)*rr;
      if(Math.abs(x)>MAP_HALF-60||Math.abs(z)>MAP_HALF-60)continue;
      if(Math.hypot(x,z)<55)continue; // landing zone stays safe
      if(shipRoot&&Math.hypot(x-shipRoot.position.x,z-shipRoot.position.z)<45)continue;
      if(currentPlanet.basin==="lava"&&heightAt(x,z)<(currentPlanet.basinLevel??-10.5)+0.5)continue;
      spawnMonster(cfg,x,z);
      for(let k=1;k<(cfg.group||1);k++)spawnMonster(cfg,x+(Math.random()-.5)*8,z+(Math.random()-.5)*8); // swarms
      break;
    }
  }

  /* ---------- loot pickups ---------- */
  function spawnPickup(type,pos,amount,delay=0){
    if(!pickupMats||pickupMats._scene!==scene)pickupMats={_scene:scene};
    if(!pickupMats[type]){ // one glowing material per item, tinted by its category
      const c=type==="Bio-Gel"?"#66ff9a":type==="Energy Cells"?"#5ff2ff":ITEM_CATS[itemDef(type).cat].color;
      pickupMats[type]=mat("pickup-"+type,c,c,0.3);
    }
    const mesh=type==="Bio-Gel"
      ?BABYLON.MeshBuilder.CreateSphere("pickup",{diameter:0.45,segments:8},scene)
      :BABYLON.MeshBuilder.CreateBox("pickup",{width:0.3,height:0.42,depth:0.3},scene);
    mesh.material=pickupMats[type];mesh.parent=fac.inside?fac.root:worldRoot;mesh.isPickable=false;mesh.position.copyFrom(pos);
    pickups.push({type,mesh,vel:new V3((Math.random()-.5)*4,5+Math.random()*3,(Math.random()-.5)*4),life:delay?240:90,delay,
      amount:amount??(type==="Bio-Gel"?1:12)});
  }
  function updatePickups(dt){
    const g=planetG(),pp=playerRoot.position.add(new V3(0,0.9,0));
    for(let i=pickups.length-1;i>=0;i--){
      const k=pickups[i],m=k.mesh;
      k.life-=dt;if(k.delay>0)k.delay-=dt;
      const d=V3.Distance(m.position,pp);
      const canTake=!state.flying&&!state.dead&&k.delay<=0&&roomFor(state.inventory,SUIT_SLOTS,k.type)>0;
      if(canTake&&d<6){
        m.position.addInPlace(pp.subtract(m.position).normalize().scale(Math.min(d,14*dt))); // suit magnet
      }else{
        k.vel.y-=g*dt;m.position.addInPlace(k.vel.scale(dt));
        const gy=walkHeight(m.position.x,m.position.z)+0.25;
        if(m.position.y<gy){m.position.y=gy;k.vel.y=k.vel.y<-1?-k.vel.y*0.45:0;k.vel.x*=0.7;k.vel.z*=0.7;}
      }
      m.rotation.y+=dt*2.2;
      if(canTake&&d<1.4){
        const r=giveItem(k.type,k.amount,{hold:false,quiet:true});
        toast(`+${r.got} ${k.type.toUpperCase()} · ${state.inventory[k.type]} CARRIED`);
        if(r.left>0){k.amount=r.left;k.delay=1.5;}else{m.dispose();pickups.splice(i,1);continue;}
      }
      if(k.life<=0){m.dispose();pickups.splice(i,1);}
    }
  }
  function clearCombatEntities(){
    monsters.forEach(disposeMonster);monsters.length=0;
    projectiles.forEach(p=>{p.mesh.dispose();if(p.trailMesh)p.trailMesh.dispose();});projectiles.length=0;
    fxItems.forEach(f=>{f.mesh.dispose();if(f.mat)f.mat.dispose();});fxItems.length=0;
    pickups.forEach(k=>k.mesh.dispose());pickups.length=0;
  }

  /* ---------- survival ---------- */
  const ITEM_INFO={
    "Ferrite Dust":"Common construction material","Carbon":"Organic compound harvested from flora",
    "Bio-Gel":"Regenerative tissue recovered from hostiles","Energy Cells":"Weapon ammunition — consumed when reloading",
    "Med Injector":"Restores 45 vitals · hotkey Z","O₂ Canister":"Restores 40 oxygen · hotkey X","Thermal Gel":"Restores 45 thermal regulation · hotkey V"
  };
  const CONSUMABLES={
    "Med Injector":()=>{state.health=Math.min(100,state.health+45);},
    "O₂ Canister":()=>{state.oxygen=Math.min(100,state.oxygen+40);},
    "Thermal Gel":()=>{state.thermal=Math.min(100,state.thermal+45);}
  };
  const RECIPES=[
    {out:"Energy Cells",qty:15,cost:{"Ferrite Dust":2},desc:"Weapon ammunition"},
    {out:"O₂ Canister",qty:1,cost:{"Carbon":2},desc:"Emergency oxygen reserve"},
    {out:"Thermal Gel",qty:1,cost:{"Carbon":1,"Ferrite Dust":2},desc:"Suit heating / cooling pack"},
    {out:"Med Injector",qty:1,cost:{"Bio-Gel":1,"Carbon":1},desc:"Field medical injector"}
  ];
  const canCraft=r=>Object.entries(r.cost).every(([k,v])=>(state.inventory[k]||0)>=v);
  function craft(i){
    const r=RECIPES[i];if(!r||!canCraft(r))return;
    Object.entries(r.cost).forEach(([k,v])=>{state.inventory[k]-=v;});
    if(roomFor(state.inventory,SUIT_SLOTS,r.out)<r.qty){
      Object.entries(r.cost).forEach(([k,v])=>{state.inventory[k]+=v;});
      toast("NO FREE SLOT FOR THE FABRICATED ITEM — STORE SOMETHING IN THE RANGER HOLD");invFullFlash();return;
    }
    state.inventory[r.out]=(state.inventory[r.out]||0)+r.qty;
    toast(`${r.out.toUpperCase()} ×${r.qty} FABRICATED`);
  }
  function useItem(name){
    if(state.dead||(state.flying&&!SHIP_USABLE.has(name)))return;
    if((state.inventory[name]||0)<=0){toast(`NO ${name.toUpperCase()} — FABRICATE IN CRAFTING (C)`);return;}
    if(ITEM_GATES[name]&&!ITEM_GATES[name]())return;
    state.inventory[name]--;CONSUMABLES[name]();toast(`${name.toUpperCase()} USED`);
  }
  function damagePlayer(dmg,source,continuous=false){
    if(state.dead||state.flying||dmg<=0)return;
    state.health=Math.max(0,state.health-dmg);state.lastDamageTime=time;
    damageFlash=Math.min(1,damageFlash+(continuous?dmg*0.08:0.25+dmg/40));
    if(!continuous)camShake=Math.max(camShake,0.25);
    if(state.health<=0)die(source);
  }
  function die(cause){
    state.dead=true;state.deathTimer=5;weaponState.mouseTrigger=false;weaponState.aimHeld=false;
    $("deathCause").textContent=cause||"SUIT FAILURE";
    $("deathScreen").classList.remove("hidden");
    setPlayerAnim("idle",true);
    ["Ferrite Dust","Carbon","Bio-Gel"].forEach(k=>{state.inventory[k]=Math.floor(state.inventory[k]/2);});
    state.ferrite=state.inventory["Ferrite Dust"];
    state.carbon=state.inventory["Carbon"];
  }
  function findSafeRespawnNear(cx,cz,baseYaw){
    const deadly=currentPlanet.basin==="lava"||currentPlanet.basin==="acid";
    const inHazard=(x,z)=>deadly&&walkHeight(x,z)<(currentPlanet.basinLevel??(currentPlanet.basin==="acid"?-9.8:-10.5))+0.5;
    for(const r of [5.5,9,14,22]){
      for(let k=0;k<8;k++){
        const a=baseYaw+k*Math.PI/4;
        const tx=clamp(cx+Math.cos(a)*r,-MAP_HALF+30,MAP_HALF-30);
        const tz=clamp(cz-Math.sin(a)*r,-MAP_HALF+30,MAP_HALF-30);
        if(!inHazard(tx,tz))return {x:tx,z:tz,movedToOrigin:false};
      }
    }
    return {x:0,z:0,movedToOrigin:true};
  }
  function respawn(){
    if(fac.inside)facLeave(false);
    if(shipOps.unmanned){resetShipOps();applyGearPose(1,0);shipPhys.gearDeploy=1;parkShip(shipRoot.position.x,shipRoot.position.z,shipRoot.rotation.y);} // autopilot sets the ship down
    state.dead=false;state.health=70;state.oxygen=85;state.thermal=85;env.bodyTemp=37;state.lastDamageTime=time;
    $("deathScreen").classList.add("hidden");
    const yaw=shipRoot.rotation.y;
    const spot=findSafeRespawnNear(shipRoot.position.x,shipRoot.position.z,yaw);
    if(spot.movedToOrigin&&shipRoot)parkShip(13,-12,-.65);
    playerRoot.position.set(spot.x,walkHeight(spot.x,spot.z),spot.z);
    playerPhys.vy=0;playerPhys.knock.set(0,0,0);
    for(let i=monsters.length-1;i>=0;i--){
      if(V3.Distance(monsters[i].root.position,playerRoot.position)<90){disposeMonster(monsters[i]);monsters.splice(i,1);}
    }
    spawnTimer=15;state.warnings={};
    toast(spot.movedToOrigin
      ?`EXOSUIT REBOOTED AT SAFE LANDING ZONE (${currentPlanet.basin==="acid"?"ACID":"LAVA"} HAZARD AVOIDED)`
      :"EXOSUIT REBOOTED AT RANGER — HALF OF YOUR MATERIALS WERE LOST");
  }
  function warnOnce(key,cond,msg){
    if(cond&&!state.warnings[key]){state.warnings[key]=true;toast(msg);}
    else if(!cond)state.warnings[key]=false;
  }
  function updateSurvival(dt){
    if(state.dead){
      state.deathTimer-=dt;$("deathCountdown").textContent=Math.max(0,Math.ceil(state.deathTimer));
      if(state.deathTimer<=0)respawn();
      updateVitalsHUD(null,dt);return;
    }
    const sv=currentPlanet.survival,inShip=state.flying;
    const nearShip=!inShip&&(fac.inside?fac.fs.power:shipRoot&&V3.Distance(playerRoot.position,shipRoot.position)<14); // a powered facility also has life support
    if(inShip||nearShip){
      const k=inShip?1:0.45; // life-support tether near the ship
      state.oxygen=Math.min(100,state.oxygen+18*k*dt);state.thermal=Math.min(100,state.thermal+14*k*dt);
    }else{
      state.oxygen=Math.max(0,state.oxygen-(sv.o2Drain*(playerPhys.sprinting?1.9:1)+envO2Extra())*dt);
      state.thermal=Math.max(0,state.thermal-envThermalDrain(sv)*dt); // load follows ambient temperature (time of day, weather, wind chill, shelter)
    }
    let hazard=null;
    if(!inShip){
      if(currentPlanet.basin==="lava"&&playerRoot.position.y<(currentPlanet.basinLevel??-10.5)+0.15){
        damagePlayer(24*dt,"MOLTEN LAVA",true);state.thermal=Math.max(0,state.thermal-30*dt);hazard="LAVA";
      }else if(currentPlanet.basin==="acid"&&playerRoot.position.y<(currentPlanet.basinLevel??-9.8)+0.2){
        damagePlayer(14*dt,"CORROSIVE ACID",true);hazard="ACID POOL";
      }
      if(state.oxygen<=0){damagePlayer(4*dt,"ASPHYXIATION",true);hazard="O₂ DEPLETED";}
      if(state.thermal<=0)hazard=sv.hazard==="COLD"?"FREEZING":"OVERHEATING"; // body temperature now drifts toward ambient
      const envHz=envHazards(dt);if(envHz)hazard=envHz;
    }
    if(state.oxygen>25&&state.thermal>25&&time-state.lastDamageTime>6&&state.health<100){
      state.health=Math.min(100,state.health+(inShip||nearShip?3:0.7)*dt);
    }
    if(!inShip){
      warnOnce("o2",state.oxygen<30,"OXYGEN LOW — RETURN TO THE RANGER OR USE AN O₂ CANISTER [X]");
      warnOnce("th",state.thermal<30,`${sv.hazard==="COLD"?"SUIT FREEZING":"SUIT OVERHEATING"} — RETURN TO THE RANGER OR USE THERMAL GEL [V]`);
      warnOnce("hp",state.health<30,"VITALS CRITICAL — USE A MED INJECTOR [Z]");
    }
    const bodyHz=updateBodyTemp(dt,inShip||nearShip);if(bodyHz)hazard=bodyHz;
    updateEnvHUD(dt,bodyHz);
    updateVitalsHUD(hazard,dt);
  }
  function updateVitalsHUD(hazard,dt){
    $("healthBar").style.width=state.health+"%";$("oxygenBar").style.width=state.oxygen+"%";$("thermalBar").style.width=state.thermal+"%";
    $("healthValue").textContent=Math.round(state.health);$("oxygenValue").textContent=Math.round(state.oxygen);$("thermalValue").textContent=Math.round(state.thermal);
    const worst=Math.min(state.health,state.oxygen,state.thermal);
    const label=state.dead?"OFFLINE":hazard||(worst<30?"CRITICAL":worst<60?"WARNING":"NOMINAL");
    const sl=$("statusLabel");
    if(sl.textContent!==label){sl.textContent=label;sl.className=worst<30||hazard||state.dead?"status-bad":worst<60?"status-warn":"status-good";}
    $("miniHp").textContent=Math.round(state.health);$("miniO2").textContent=Math.round(state.oxygen);$("miniTh").textContent=Math.round(state.thermal);
    damageFlash*=Math.exp(-3*dt);
    const lowHp=state.health<30&&!state.dead?0.25+Math.sin(time*5)*0.1:0;
    $("damageFlash").style.opacity=Math.min(0.85,Math.max(damageFlash,lowHp)).toFixed(3);
  }
  /* ======================================================================
     EXPEDITION SYSTEMS
       · Ranger hull + shields, crash sequence on hull failure, repair with salvaged parts
       · Fuel: burned by thrust / boost / lift / pulse drive / warp; no fuel = no main engines
       · Points of interest: crashed ships (all planets), abandoned fuel facilities (LYSARA only),
         cargo pods (pre-crashed + falling from the sky), derelict orbital stations (space)
       · Loot panel (G on foot · G in the ship next to a station)
       · Hostile raider ships in orbit / space, ranged + charging aliens, derelict sentinels
       · Space alert (always on while in deep space) and the handheld exploration scanner,
         whose battery only recharges in the Ranger's dock (N docks / undocks while aboard)
     Tuning: SHIP_SYS, SCANNER, LOOT_TABLES, RAIDERS, SENTINEL and PLANETS[].monsters.
     ====================================================================== */
  const SHIP_SYS={fuelIdle:0.04,fuelThrust:0.15,fuelBoost:0.4,fuelLift:0.12,fuelPulse:0.8,pulseMin:6,warpCost:12,
    flyHull:35,shieldRegen:7,shieldDelay:4,refuel:25,repairKit:40,patch:18,impactSafe:10,impactK:3.2};
  const shipSys={hull:100,fuel:80,crashed:false,crashing:false,spin:0,lastHit:-99,lastImpact:-99,smoke:null,smokeEmitter:null};
  const SCANNER={drainFoot:0.42,drainShip:0.3,charge:3.2,rangeFoot:900,rangeShip:2600,identify:0.55,fov:1.25};
  const scanner={battery:100,on:true,docked:false,contacts:[],t:0,uiT:0};
  const POI_KINDS={
    wreck:{label:"CRASHED SHIP",color:"#ff8a5c",verb:"SEARCH",glyph:"△"},
    cargo:{label:"CARGO POD",color:"#f2c14e",verb:"OPEN",glyph:"■"},
    facility:{label:"ABANDONED FACILITY",color:"#8fe39a",verb:"SEARCH",glyph:"⌂"},
    fuel:{label:"FUEL DEPOT",color:"#5fc8ff",verb:"SIPHON",glyph:"●"},
    station:{label:"DERELICT STATION",color:"#c3a6ff",verb:"SALVAGE",glyph:"⬡"},
    mineral:{label:"MINERAL DEPOSIT",color:"#9ff0e6",glyph:"◆"},
    hostile:{label:"HOSTILE SHIP",color:"#ef6a5a",glyph:"▼"},
    unknown:{label:"UNKNOWN SIGNAL",color:"#e8eef0",glyph:"?"}
  };
  const LOOT_TABLES={ // [item, min, max, chance]
    wreck:[["Hull Plating",1,3,0.9],["Ferrite Dust",3,7,0.8],["Energy Cells",10,30,0.7],["Fuel Cell",1,1,0.35],["Repair Kit",1,1,0.25],["Weapon Mod",1,1,0.15],["Med Injector",1,1,0.3]],
    cargo:[["Fuel Cell",1,2,0.75],["Quantum Core",1,1,0.3],["Weapon Mod",1,1,0.4],["Repair Kit",1,1,0.45],["Energy Cells",20,45,0.8],["Hull Plating",1,2,0.5],["Med Injector",1,2,0.5],["O₂ Canister",1,1,0.35]],
    facility:[["Med Injector",1,2,0.7],["O₂ Canister",1,2,0.7],["Thermal Gel",1,2,0.6],["Energy Cells",15,30,0.8],["Repair Kit",1,1,0.4],["Hull Plating",1,2,0.4],["Carbon",2,4,0.5]],
    fuel:[["Fuel Cell",3,4,1]],
    station:[["Fuel Cell",2,3,0.9],["Hull Plating",2,3,0.9],["Repair Kit",1,1,0.6],["Quantum Core",1,1,0.4],["Weapon Mod",1,1,0.35],["Energy Cells",25,50,0.8]]
  };
  const LOOT_FLAVOR={
    wreck:"A downed survey craft, hull torn open on impact. Salvage what the crash left behind.",
    cargo:"Sealed freight pod with an intact manifest lock. Drop pods carry the system's rarest supplies.",
    facility:"Abandoned frontier outpost. Lockers and supply racks are still partly stocked.",
    fuel:"Pressurised fuel tanks feeding a cell-charging pump. The pumps slowly refill after each draw.",
    station:"Derelict orbital station, docking clamps still live. Its stores are open to salvage."
  };
  const RAIDERS=[
    {kind:"raider",name:"Void Raider",url:SPACE_BASE+"Spaceship_RaeTheRedPanda-transformed.glb",size:8,tint:"#7a1f22",hp:110,speed:74,damage:6,radius:3.4,mass:900,burst:3,reload:1.6,weight:0.7,yaw:0},
    {kind:"raider",name:"Corsair Gunship",url:SPACE_BASE+"Spaceship_BarbaraTheBee-transformed.glb",size:12,tint:"#3d2a2a",hp:240,speed:56,damage:8,radius:5,mass:2200,burst:5,reload:2.4,weight:0.3,yaw:0}
  ];
  // Guards crashed ships and facilities (spawned when you approach, never by the random spawner)
  const SENTINEL={kind:"ground",behavior:"gunner",name:"Derelict Sentinel",url:SPACE_BASE+"Mech_FinnTheFrog-transformed.glb",height:2.3,yaw:0,tint:"#6f7c84",
    hp:140,speed:4,damage:4,mass:300,radius:1.2,aggro:46,leap:false,shot:"#ff6a4a",
    anims:{idle:"Idle",walk:"Walk",run:"Run",attack:"Shoot_Small",death:"Death",jump:"Jump"}};
  state.lootState={};state.discoveredPois=new Set();state.weaponMods=0;state.lootPoi=null;
  Object.assign(state.inventory,{"Fuel Cell":1,"Hull Plating":0,"Repair Kit":0,"Weapon Mod":0,"Quantum Core":0});
  Object.assign(ITEM_INFO,{
    "Fuel Cell":"+25% Ranger fuel · load at the ship (K)","Hull Plating":"Salvaged armour plate · field-patch the hull or craft Repair Kits",
    "Repair Kit":"+40% Ranger hull · use at the ship (K)","Weapon Mod":"Permanent +8% weapon damage (max 5)",
    "Quantum Core":"Hyperdrive core · powers interstellar HYPERJUMPs (M → GALAXY MAP) or Fuel synthesis"});
  const dmgMul=()=>1+0.08*(state.weaponMods||0);
  const atShip=()=>state.flying||(!!shipRoot&&!!playerRoot&&V3.Distance(playerRoot.position,shipRoot.position)<14);
  const SHIP_USABLE=new Set(["Fuel Cell","Repair Kit","Weapon Mod"]);
  const ITEM_GATES={
    "Fuel Cell":()=>{if(!atShip()){toast("LOAD FUEL CELLS AT THE RANGER (WITHIN 14 M)");return false;}if(shipSys.fuel>=99.5){toast("FUEL TANKS ALREADY FULL");return false;}return true;},
    "Repair Kit":()=>{if(!atShip()){toast("REPAIR KITS ARE USED AT THE RANGER (WITHIN 14 M)");return false;}if(shipSys.hull>=99.5){toast("HULL ALREADY AT 100%");return false;}return true;},
    "Weapon Mod":()=>{if(state.weaponMods>=5){toast("WEAPON SYSTEMS FULLY MODDED (5/5)");return false;}return true;}
  };
  Object.assign(CONSUMABLES,{
    "Fuel Cell":()=>addFuel(SHIP_SYS.refuel),
    "Repair Kit":()=>repairHull(SHIP_SYS.repairKit),
    "Weapon Mod":()=>{state.weaponMods++;toast(`WEAPON MOD INSTALLED — DAMAGE +${state.weaponMods*8}%`);}
  });
  RECIPES.push(
    {out:"Repair Kit",qty:1,cost:{"Hull Plating":2,"Ferrite Dust":3},desc:"Restores 40% Ranger hull"},
    {out:"Hull Plating",qty:1,cost:{"Ferrite Dust":6,"Carbon":2},desc:"Pressed armour plate"},
    {out:"Fuel Cell",qty:2,cost:{"Quantum Core":1},desc:"Synthesised from a quantum core"}
  );

  let pois=[],poiParticles=[],poiMats=[],enemyShots=[],fallingPods=[],PM=null,smokeTex=null,cityRoot=null;
  let cargoTimer=70,dropSeq=0,raiderTimer=10,alertT=0,lastIdentToast=-99;
  const shotTemplates=new Map();
  const activePos=()=>state.flying&&shipRoot?shipRoot.position:playerRoot.position;
  const shipAlt=()=>shipRoot?shipRoot.position.y-heightAt(shipRoot.position.x,shipRoot.position.z):0;
  const strSeed=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;};
  const isLooted=poi=>{const l=state.lootState[poi.id];return !!l&&l.length===0;};
  const viewYaw=()=>{const f=camera.getDirection(BABYLON.Axis.Z);return Math.atan2(f.x,f.z);};
  const COMPASS=["N","NE","E","SE","S","SW","W","NW"];
  const compassDir=(dx,dz)=>COMPASS[((Math.round(Math.atan2(dx,-dz)/(Math.PI/4))%8)+8)%8]; // map north is -Z
  const fmtDist=d=>d>=1000?`${(d/1000).toFixed(1)} KM`:`${Math.round(d)} M`;

  /* ---------- fuel / hull ---------- */
  function burnFuel(dt,rate){
    if(shipSys.fuel<=0)return;
    shipSys.fuel=Math.max(0,shipSys.fuel-rate*(currentShip().fuelMul||1)*dt);
    if(shipSys.fuel<=0){toast("FUEL DEPLETED — MAIN ENGINES OFFLINE · [F] RESERVE THRUSTERS AUTO-LAND");shipPhys.pulseTarget=null;}
  }
  function addFuel(n){shipSys.fuel=Math.min(100,shipSys.fuel+n);toast(`FUEL CELL LOADED — FUEL ${Math.round(shipSys.fuel)}%`);}
  function repairHull(n){
    shipSys.hull=Math.min(100,shipSys.hull+n);
    if(shipSys.crashed&&shipSys.hull>=SHIP_SYS.flyHull)restoreShip();
    else toast(`HULL REPAIRED — ${Math.round(shipSys.hull)}%${shipSys.crashed?` · ${SHIP_SYS.flyHull}% NEEDED TO FLY`:""}`);
  }
  function restoreShip(){
    shipSys.crashed=false;ensureShipSmoke(false);
    if(!state.flying)parkShip(shipRoot.position.x,shipRoot.position.z,shipRoot.rotation.y);
    toast(`HULL ${Math.round(shipSys.hull)}% — RANGER FLIGHT-READY`);
  }
  function shipTakeDamage(d,src){
    if(!state.flying||shipSys.crashing||d<=0)return;
    shipSys.lastHit=time;
    const sc=currentShip();
    d*=sc.dmgTakenMul||1;
    const absorbed=Math.min(shipPhys.shields,d*0.8);shipPhys.shields-=absorbed;d-=absorbed;
    const before=shipSys.hull;shipSys.hull=Math.max(0,shipSys.hull-d);
    damageFlash=Math.min(1,damageFlash+0.1+d*0.02);camShake=Math.max(camShake,0.1+Math.min(0.6,d*0.02));
    if(before>=50&&shipSys.hull<50&&shipSys.hull>0)toast("HULL INTEGRITY 50% — DISENGAGE OR REPAIR");
    if(before>=25&&shipSys.hull<25&&shipSys.hull>0)toast("⚠ HULL CRITICAL — LAND AND REPAIR [K]");
    if(shipSys.hull<=0)startShipCrash(src);
  }
  // Terrain contact: damage from the speed INTO the ground (along the surface normal), so skimming is safe
  function shipTerrainImpact(){
    const n=terrainNormalAt(shipRoot.position.x,shipRoot.position.z);
    const into=-V3.Dot(shipPhys.vel,n);
    if(into>SHIP_SYS.impactSafe&&time-shipSys.lastImpact>0.4){
      shipSys.lastImpact=time;
      const dmg=(into-SHIP_SYS.impactSafe)*SHIP_SYS.impactK;
      shipTakeDamage(dmg,"TERRAIN IMPACT");
      if(shipSys.hull>0)toast(`IMPACT — HULL −${Math.round(dmg)}% (${Math.round(shipSys.hull)}% LEFT)`);
      spawnDust(new V3(shipRoot.position.x,heightAt(shipRoot.position.x,shipRoot.position.z)+0.3,shipRoot.position.z));
    }
  }
  function ensureShipSmoke(on){
    if(on&&!shipSys.smoke){
      const em=BABYLON.MeshBuilder.CreateBox("ship-smoke-emitter",{size:0.2},scene);
      em.parent=shipRoot;em.position.set(0,0.8,-1.5);em.isVisible=false;em.isPickable=false;
      shipSys.smokeEmitter=em;shipSys.smoke=makeSmoke(em,new V3(0,0,0),1.1,false,true);
    }else if(!on&&shipSys.smoke){shipSys.smoke.dispose(false);shipSys.smoke=null;shipSys.smokeEmitter.dispose();shipSys.smokeEmitter=null;}
  }
  function startShipCrash(src){
    if(shipSys.crashing||shipSys.crashed)return;
    if(shipOps.cabin)toggleSeat();shipOps.parked=false; // thrown back into the seat
    shipSys.crashing=true;shipSys.hull=0;
    shipPhys.pulseTarget=null;shipPhys.autoLanding=false;shipPhys.autoDescent=false;shipPhys.boosting=false;shipPhys.braking=false;
    shipSys.spin=(Math.random()<0.5?-1:1)*(1.1+Math.random()*0.9);
    ensureShipSmoke(true);
    camShake=Math.max(camShake,0.7);
    toast(`HULL FAILURE (${src}) — RANGER GOING DOWN!`);
  }
  // Called from moveShip while crashing: ballistic tumble until the hull hits the ground
  function updateCrashFall(dt){
    const v=shipPhys.vel;
    v.y=Math.max(-75,v.y-planetG()*0.9*dt);v.x*=Math.exp(-0.25*dt);v.z*=Math.exp(-0.25*dt);
    shipRoot.rotation.z+=shipSys.spin*dt;
    shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,0.55,Math.min(1,dt*0.8));
    shipRoot.position.addInPlace(v.scale(dt));
    shipRoot.position.x=clamp(shipRoot.position.x,-FLIGHT_BOUND,FLIGHT_BOUND);
    shipRoot.position.z=clamp(shipRoot.position.z,-FLIGHT_BOUND,FLIGHT_BOUND);
    if(Math.random()<dt*12)spawnSpark(shipRoot.position.add(new V3((Math.random()-.5)*3,(Math.random()-.5)*1.5,(Math.random()-.5)*4)),"#ffa04a",1.4);
    if(shipRoot.position.y<=heightAt(shipRoot.position.x,shipRoot.position.z)+1.3)crashImpact();
  }
  function crashImpact(){
    const p=shipRoot.position.clone();p.y=heightAt(p.x,p.z)+1;
    fxBlast(p,9);camShake=Math.max(camShake,1.3);
    shipSys.crashing=false;shipSys.crashed=true;shipSys.hull=0;shipPhys.shields=0;
    finishDisembark(); // parks the hull and puts the explorer beside it
    shipRoot.position.y-=0.75;shipRoot.rotation.x+=0.16;shipRoot.rotation.z+=0.42; // nose-down, rolled wreck pose
    state.health=Math.max(5,state.health-30);state.lastDamageTime=time;damageFlash=1;
    toast("RANGER DOWN — HULL BREACHED · REPAIR WITH HULL PLATING OR REPAIR KITS [K]");
  }
  function updateShipSystems(dt){
    if(time-shipSys.lastHit>SHIP_SYS.shieldDelay&&!shipSys.crashed&&!shipSys.crashing)shipPhys.shields=Math.min(100,shipPhys.shields+SHIP_SYS.shieldRegen*(currentShip().shieldRegenMul||1)*(0.4+0.6*env.solar)*dt);
    if(state.flying&&!shipSys.crashing)warnOnce("fuel20",shipSys.fuel<20&&shipSys.fuel>0,"FUEL 20% — FIND FUEL CELLS: LYSARA FUEL DEPOTS · CARGO PODS · WRECKS · STATIONS");
    const lbl=$("shipStatusLabel");
    if(lbl){
      const txt=shipSys.crashing?"GOING DOWN":shipSys.crashed?"DISABLED":shipSys.fuel<=0?"NO FUEL":shipSys.hull<35?"DAMAGED":"FLIGHT READY";
      if(lbl.textContent!==txt){lbl.textContent=txt;lbl.className=shipSys.crashed||shipSys.crashing||shipSys.fuel<=0?"status-bad":shipSys.hull<35||shipSys.fuel<20?"status-warn":"status-good";}
      $("hullBar").style.width=shipSys.hull+"%";$("hullValue").textContent=Math.round(shipSys.hull);
      $("fuelBar").style.width=shipSys.fuel+"%";$("fuelValue").textContent=Math.round(shipSys.fuel);
    }
  }
  function totalItem(name){return (state.inventory[name]||0)+(state.cargo[name]||0);}
  function consumeItem(name,qty){
    let need=qty;
    const fromSuit=Math.min(need,state.inventory[name]||0);
    if(fromSuit>0){state.inventory[name]-=fromSuit;need-=fromSuit;}
    const fromHold=Math.min(need,state.cargo[name]||0);
    if(fromHold>0){state.cargo[name]-=fromHold;need-=fromHold;}
    return need===0;
  }
  function hyperjumpToSystem(sysId){return requestHyperjump(sysId);} // deep space only: charge-up → hyperspace tunnel (INTERSTELLAR TRAVEL)
  function tryMapWarp(idx){
    if(fac.inside||fac.busy){toast("NO SIGNAL UNDERGROUND — LEAVE THE FACILITY TO WARP");return;}
    if(shipSys.crashing){toast("HULL FAILURE — WARP DRIVE OFFLINE");return;} // a warp mid-crash would leave the ship stuck "going down"
    if(shipSys.crashed){toast("RANGER DISABLED — REPAIR THE HULL BEFORE WARPING");return;}
    if(PLANETS[idx]?.systemId!==state.systemId){hyperjumpToSystem(PLANETS[idx].systemId);return;}
    if(shipSys.fuel<SHIP_SYS.warpCost){toast(`WARP NEEDS ${SHIP_SYS.warpCost}% FUEL — TANKS AT ${Math.round(shipSys.fuel)}%`);return;}
    shipSys.fuel-=SHIP_SYS.warpCost;
    loadPlanet(idx);
  }

  /* ---------- shared FX ---------- */
  function smokeTexture(){
    if(smokeTex)return smokeTex;
    const t=new BABYLON.DynamicTexture("smoke-tex",{width:64,height:64},scene,false);
    const c=t.getContext(),g=c.createRadialGradient(32,32,1,32,32,31);
    g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(0.45,"rgba(255,255,255,0.5)");g.addColorStop(1,"rgba(255,255,255,0)");
    c.fillStyle=g;c.fillRect(0,0,64,64);t.hasAlpha=true;t.update();
    return smokeTex=t;
  }
  function makeSmoke(emitter,offset,scale=1,fire=false,keep=false){
    const ps=new BABYLON.ParticleSystem(fire?"fire-trail":"smoke",fire?140:80,scene);
    ps.particleTexture=smokeTexture();ps.emitter=emitter;
    ps.minEmitBox=new V3(-0.7*scale,0,-0.7*scale).addInPlace(offset);ps.maxEmitBox=new V3(0.7*scale,0.4,0.7*scale).addInPlace(offset);
    if(fire){
      ps.color1=new BABYLON.Color4(1,0.62,0.22,0.9);ps.color2=new BABYLON.Color4(1,0.35,0.1,0.7);ps.colorDead=new BABYLON.Color4(0.25,0.2,0.18,0);
      ps.minSize=1.2*scale;ps.maxSize=3*scale;ps.minLifeTime=0.25;ps.maxLifeTime=0.7;ps.emitRate=120;
      ps.blendMode=BABYLON.ParticleSystem.BLENDMODE_ADD;ps.direction1=new V3(-0.5,1,-0.5);ps.direction2=new V3(0.5,2,0.5);
      ps.minEmitPower=1;ps.maxEmitPower=3;ps.gravity=new V3(0,0,0);
    }else{
      ps.color1=new BABYLON.Color4(0.26,0.25,0.24,0.5);ps.color2=new BABYLON.Color4(0.16,0.16,0.16,0.4);ps.colorDead=new BABYLON.Color4(0.1,0.1,0.1,0);
      ps.minSize=2*scale;ps.maxSize=5.5*scale;ps.minLifeTime=3;ps.maxLifeTime=6.5;ps.emitRate=12*scale;
      ps.blendMode=BABYLON.ParticleSystem.BLENDMODE_STANDARD;ps.direction1=new V3(-0.35,2.2,-0.35);ps.direction2=new V3(0.35,3.6,0.35);
      ps.minEmitPower=0.6;ps.maxEmitPower=1.2;ps.gravity=new V3(0.4,0.9,0.2);
      ps.minAngularSpeed=-0.4;ps.maxAngularSpeed=0.4;
    }
    ps.updateSpeed=0.016;ps.start();
    if(!keep)poiParticles.push(ps);
    return ps;
  }
  // Explosion visuals only (no damage): fireball, core flash, debris, camera shake by distance
  function fxBlast(pos,R){
    if(!sparkBase||!debrisBase)return;
    const fire=sparkBase.clone("blast");fire.isVisible=true;fire.position.copyFrom(pos);
    const fm=new BABYLON.StandardMaterial("blast-mat",scene);fm.emissiveColor=new BABYLON.Color3(1,0.5,0.14);fm.disableLighting=true;fire.material=fm;
    fxItems.push({type:"burst",mesh:fire,mat:fm,t:0,dur:0.8,from:1,to:R*1.6,alpha:0.8});
    const core=sparkBase.clone("blast-core");core.isVisible=true;core.position.copyFrom(pos);
    const cm=new BABYLON.StandardMaterial("blast-core-mat",scene);cm.emissiveColor=new BABYLON.Color3(1,0.93,0.65);cm.disableLighting=true;core.material=cm;
    fxItems.push({type:"burst",mesh:core,mat:cm,t:0,dur:0.3,from:0.5,to:R*0.8,alpha:1});
    for(let i=0;i<10;i++){
      const d=debrisBase.clone("debris");d.isVisible=true;d.position.copyFrom(pos);
      const a=Math.random()*Math.PI*2,sp=5+Math.random()*R;
      fxItems.push({type:"debris",mesh:d,vel:new V3(Math.cos(a)*sp,4+Math.random()*R,Math.sin(a)*sp),
        spin:new V3((Math.random()-.5)*10,(Math.random()-.5)*10,(Math.random()-.5)*10),life:2+Math.random()*1.5});
    }
    camShake=Math.max(camShake,Math.max(0,1.2-V3.Distance(camera.position,pos)/(R*9)));
  }

  /* ---------- models ---------- */
  // Instantiates a GLB under parent, scaled so its height (or largest side) is `size`, centred and resting on y=0.
  function placeModel(url,parent,size,{byMax=false,tint=null,tintK=0.5,yaw=0,matSink=null}={}){
    return getContainer(url).then(c=>{
      if(parent.isDisposed())return null;
      const inst=c.instantiateModelsToScene(n=>n,true,{doNotInstantiate:true});
      inst.animationGroups.forEach(a=>a.dispose());
      const holder=new BABYLON.TransformNode("poi-model",scene),inner=new BABYLON.TransformNode("poi-model-inner",scene);
      inner.parent=holder;inst.rootNodes.forEach(n=>{n.parent=inner;});
      holder.computeWorldMatrix(true);
      let mn=new V3(Infinity,Infinity,Infinity),mx=new V3(-Infinity,-Infinity,-Infinity);
      holder.getChildMeshes().forEach(m=>{m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;mn=V3.Minimize(mn,b.minimumWorld);mx=V3.Maximize(mx,b.maximumWorld);});
      const ext=mx.subtract(mn),raw=byMax?Math.max(ext.x,ext.y,ext.z):ext.y,s=raw>1e-4?size/raw:1;
      inner.position.set(-(mn.x+mx.x)/2,-mn.y,-(mn.z+mx.z)/2);
      holder.scaling.setAll(s);holder.rotation.y=yaw;holder.parent=parent;
      const sink=matSink||poiMats,tc=tint?BABYLON.Color3.FromHexString(tint):null;
      holder.getChildMeshes().forEach(m=>{
        m.isPickable=false;const mt=m.material;if(!mt||sink.includes(mt))return;sink.push(mt);
        if(mt.albedoColor!==undefined){mt.metallic=0.1;mt.roughness=Math.max(mt.roughness??0.7,0.7);}
        if(tc){if(mt.albedoColor)mt.albedoColor=BABYLON.Color3.Lerp(mt.albedoColor,tc,tintK);else if(mt.diffuseColor)mt.diffuseColor=BABYLON.Color3.Lerp(mt.diffuseColor,tc,tintK);}
      });
      return {holder,ext:ext.scale(s)};
    });
  }
  // Oriented box collider matching a placed GLB model footprint
  function addModelColliders(x,z,yaw,ext,top){
    addBoxCollider(x,z,Math.max(1.2,ext.x*0.9),Math.max(1.2,ext.z*0.9),yaw,top);
  }
  function poiMaterials(){
    const m=(n,c,e,a)=>{const x=mat("poi-"+n+"-"+currentPlanet.id,c,e);if(a!==undefined)x.alpha=a;return x;};
    PM={
      scrap:m("scrap","#3a3632"),metal:m("metal","#76818a"),metal2:m("metal2","#5d676d"),dark:m("dark","#23292d"),
      white:m("white","#d6dcdd"),orange:m("orange","#c46a2a"),cargo:m("cargo","#b8692b"),solar:m("solar","#1c2a46","#0a1426"),
      scorch:m("scorch","#141516"),amber:m("amber","#ffb347","#ff9a2a"),red:m("red","#ff4a3a","#ff2a1a"),
      cyan:m("cyan","#7ff0ff","#3ad8ff"),heat:m("heat","#ff8a3a","#ff6a1a",0.45)
    };
    PM.amber.disableLighting=true;PM.red.disableLighting=true;PM.cyan.disableLighting=true;PM.heat.disableLighting=true;
    const deb=BABYLON.MeshBuilder.CreateBox("debris-base",{size:1},scene);deb.material=PM.scrap;deb.parent=worldRoot;deb.isVisible=false;deb.isPickable=false;
    PM.debris=deb;
  }
  function clearFloraNear(x,z,r){
    flora=flora.filter(f=>{if(!f.isDisposed()&&Math.hypot(f.position.x-x,f.position.z-z)<r){f.dispose();return false;}return true;});
  }
  const basinBelow=(h)=>!!currentPlanet.basin&&h<(currentPlanet.basinLevel??-10)+1.5;
  function findSite(r,minR,maxR,flatTol,clearR,avoid){
    let best=null,bestSpread=Infinity;
    for(let k=0;k<30;k++){
      const a=r()*Math.PI*2,d=minR+r()*(maxR-minR),x=Math.cos(a)*d,z=Math.sin(a)*d;
      if(Math.abs(x)>MAP_HALF-180||Math.abs(z)>MAP_HALF-180)continue;
      if(inCityPad(currentPlanet,x,z,24))continue;
      if(avoid.some(p=>Math.hypot(p.x-x,p.z-z)<260))continue;
      const h0=heightAt(x,z);if(basinBelow(h0))continue;
      let mn=h0,mx=h0;
      for(let i=0;i<8;i++){const aa=i*Math.PI/4,h=heightAt(x+Math.cos(aa)*clearR,z+Math.sin(aa)*clearR);mn=Math.min(mn,h);mx=Math.max(mx,h);}
      if(mx-mn<bestSpread){bestSpread=mx-mn;best={x,z,y:h0};}
      if(bestSpread<flatTol)break;
    }
    return best;
  }
  function addPOI(o){
    const poi={id:o.id,kind:o.kind,name:o.name,pos:o.pos,root:o.root,ir:o.ir||6,seed:strSeed(o.id),
      guards:!!o.guards,guardsSpawned:false,beacon:o.beacon||null,space:!!o.space,restockAt:0,drop:!!o.drop,spin:o.spin||null};
    pois.push(poi);return poi;
  }
  function poiLoot(poi){
    if(!state.lootState[poi.id]){
      const r=seeded(poi.seed),out=[];
      for(const [item,a,b,p] of LOOT_TABLES[poi.kind])if(r()<p)out.push([item,a+Math.floor(r()*(b-a+1))]);
      if(!out.length){const [item,a]=LOOT_TABLES[poi.kind][0];out.push([item,a]);}
      state.lootState[poi.id]=out;
    }
    return state.lootState[poi.id];
  }

  /* ---------- point-of-interest builders ---------- */
  const WRECK_NAMES=["ICARUS-9 FREIGHTER","KESTREL SCOUT","MERIDIAN HAULER","VEGA COURIER","ORPHEUS LANDER","TALON INTERCEPTOR","HALCYON TUG"];
  const WRECK_MODELS=["Spaceship_BarbaraTheBee","Spaceship_FernandoTheFlamingo","Spaceship_FinnTheFrog","Spaceship_RaeTheRedPanda"];
  const FACILITY_NAMES=["HELIOS FUEL ANNEX","VERDANT OUTPOST 3","CANOPY RELAY YARD","MIRE PUMPWORKS"],DEPOT_NAMES=["HELIOS DEPOT","VERDANT FUEL DEPOT","CANOPY FUEL DEPOT","MIRE FUEL DEPOT"];
  const STATION_NAMES=["ORBITAL RELAY KAPPA","HALO DEPOT VII","ARGUS WATCHPOST"];
  function makeWreck(o,r){
    const y=heightAt(o.x,o.z),yaw=r()*Math.PI*2;
    const root=new BABYLON.TransformNode("wreck",scene);root.parent=worldRoot;
    root.position.set(o.x,y-1.3,o.z);root.rotation.set((r()<0.5?-1:1)*(0.2+r()*0.22),yaw,(r()<0.5?-1:1)*(0.22+r()*0.32));
    const fb=BABYLON.MeshBuilder.CreateBox("wreck-fallback",{width:3.4,height:1.5,depth:9.5},scene);
    fb.parent=root;fb.position.y=1;fb.material=PM.scrap;fb.isPickable=false;
    placeModel(SPACE_BASE+o.model+"-transformed.glb",root,11.5,{byMax:true,tint:"#2a2420",tintK:0.72}).then(res=>{
      if(!res)return;fb.dispose();addModelColliders(o.x,o.z,yaw,res.ext,y+res.ext.y);
    }).catch(()=>addCollider(o.x,o.z,4,y+3));
    for(let k=0;k<9;k++){ // torn plating scattered along the skid
      const a=yaw+Math.PI+(r()-0.5)*1.4,d=6+r()*16,x=o.x+Math.sin(a)*d,z=o.z+Math.cos(a)*d;
      const deb=PM.debris.createInstance("wreck-debris");deb.parent=worldRoot;deb.isPickable=false;
      const s=0.35+r()*1.2;deb.scaling.set(s*(1+r()*1.5),s*0.3,s*(1+r()*2));
      deb.position.set(x,heightAt(x,z)+0.08,z);deb.rotation.set((r()-0.5)*0.6,r()*6.28,(r()-0.5)*0.6);
    }
    if(o.smoke){makeSmoke(new V3(o.x,y+1.2,o.z),V3.Zero(),0.9);makeSmoke(new V3(o.x,y+0.6,o.z),V3.Zero(),0.35,true).emitRate=26;}
    clearFloraNear(o.x,o.z,10);
    return addPOI({id:o.id,kind:"wreck",name:o.name,pos:new V3(o.x,y+1.5,o.z),root,ir:9,guards:o.guards});
  }
  function makeFacility(o,r){
    const yaw=r()*Math.PI*2,c=Math.cos(yaw),s=Math.sin(yaw);
    const W=(lx,lz)=>({x:o.x+lx*c+lz*s,z:o.z-lx*s+lz*c}); // local → world (Babylon left-handed yaw)
    const part=(url,lx,lz,size,ry,opt={})=>{
      const p=W(lx,lz),gy=heightAt(p.x,p.z)-0.15;
      const n=new BABYLON.TransformNode("facility-part",scene);n.parent=worldRoot;n.position.set(p.x,gy,p.z);n.rotation.y=yaw+ry;
      placeModel(url,n,size,opt).then(res=>{if(res&&opt.collide)addModelColliders(p.x,p.z,yaw+ry,res.ext,gy+res.ext.y);}).catch(()=>{});
      return n;
    };
    part(SPACE_BASE+"Base_Large-transformed.glb",-4,1,6.5,0,{tint:"#8b948f",tintK:0.2,collide:true});
    part(SPACE_BASE+"GeodesicDome-transformed.glb",7,-6,5,0.4,{collide:true});
    part(SPACE_BASE+"Roof_Antenna-transformed.glb",-11,-7,6,0);
    [-6,-2.5,1].forEach((lx,i)=>{part(SPACE_BASE+"SolarPanel_Ground-transformed.glb",lx,9.5,1.8,Math.PI*0.02*i);const sp=W(lx,9.5);addBoxCollider(sp.x,sp.z,1.8,1.1,yaw+Math.PI*0.02*i,heightAt(sp.x,sp.z)+1.8);});
    // amber beacon on the antenna mast
    const bp=W(-11,-7);
    const beacon=BABYLON.MeshBuilder.CreateSphere("facility-beacon",{diameter:0.5,segments:8},scene);
    beacon.parent=worldRoot;beacon.material=PM.amber;beacon.isPickable=false;beacon.position.set(bp.x,heightAt(bp.x,bp.z)+6.3,bp.z);
    // fuel depot: three pressure tanks, banded, with a feed pipe
    const tl=[[9,5],[11.8,5],[10.4,7.6]];
    tl.forEach(([lx,lz])=>{
      const p=W(lx,lz),gy=heightAt(p.x,p.z)-0.3;
      const t=BABYLON.MeshBuilder.CreateCylinder("fuel-tank",{height:4.6,diameter:2.4,tessellation:20},scene);
      t.parent=worldRoot;t.material=PM.white;t.position.set(p.x,gy+2.3,p.z);t.isPickable=false;
      const band=BABYLON.MeshBuilder.CreateCylinder("fuel-band",{height:0.45,diameter:2.46,tessellation:20},scene);
      band.parent=t;band.position.y=0.9;band.material=PM.orange;band.isPickable=false;
      const cap=BABYLON.MeshBuilder.CreateSphere("fuel-cap",{diameter:2.4,segments:10,slice:0.5},scene);
      cap.parent=t;cap.position.y=2.3;cap.material=PM.white;cap.isPickable=false;
      addCollider(p.x,p.z,1.35,gy+5);
    });
    const pp=W(10.4,3.2),pipe=BABYLON.MeshBuilder.CreateBox("fuel-pipe",{width:0.35,height:0.35,depth:6},scene);
    pipe.parent=worldRoot;pipe.material=PM.metal2;pipe.rotation.y=yaw+Math.PI/2;pipe.position.set(pp.x,heightAt(pp.x,pp.z)+0.5,pp.z);pipe.isPickable=false;
    const pump=W(10.4,2.6),pumpY=heightAt(pump.x,pump.z);
    const pm=BABYLON.MeshBuilder.CreateBox("fuel-pump",{width:1.1,height:1.6,depth:0.8},scene);
    pm.parent=worldRoot;pm.material=PM.orange;pm.rotation.y=yaw;pm.position.set(pump.x,pumpY+0.8,pump.z);pm.isPickable=false;
    addBoxCollider(pump.x,pump.z,1.15,0.85,yaw,pumpY+1.9);
    const pl=BABYLON.MeshBuilder.CreateSphere("fuel-light",{diameter:0.26,segments:6},scene);
    pl.parent=pm;pl.position.set(0,0.95,0);pl.material=PM.cyan;pl.isPickable=false;
    clearFloraNear(o.x,o.z,20);
    const door=W(-4,-3.5);
    addPOI({id:o.id,kind:"facility",name:o.name,pos:new V3(door.x,heightAt(door.x,door.z)+1.2,door.z),root:null,ir:8,guards:o.guards,beacon});
    addPOI({id:o.id+":fuel",kind:"fuel",name:o.depot,pos:new V3(pump.x,pumpY+1,pump.z),root:null,ir:6,beacon:pl});
  }
  function cargoBody(parent){
    const body=BABYLON.MeshBuilder.CreateBox("cargo-body",{width:1.6,height:1.4,depth:2.8},scene);
    body.parent=parent;body.position.y=0.7;body.material=PM.cargo;body.isPickable=false;
    [-1.15,-0.4,0.4,1.15].forEach(z=>{
      const rib=BABYLON.MeshBuilder.CreateBox("cargo-rib",{width:1.7,height:1.5,depth:0.12},scene);
      rib.parent=parent;rib.position.set(0,0.7,z);rib.material=PM.dark;rib.isPickable=false;
    });
    const beacon=BABYLON.MeshBuilder.CreateSphere("cargo-beacon",{diameter:0.3,segments:8},scene);
    beacon.parent=parent;beacon.position.set(0,1.5,0.9);beacon.material=PM.amber;beacon.isPickable=false;
    return beacon;
  }
  function makeCargo(o){
    const y=heightAt(o.x,o.z),n=terrainNormalAt(o.x,o.z);
    const root=new BABYLON.TransformNode("cargo-pod",scene);root.parent=worldRoot;
    root.position.set(o.x,y-0.35,o.z);
    root.rotation.set(Math.atan2(n.z,n.y)*0.8+(o.tilt||0),o.yaw||0,-Math.atan2(n.x,n.y)*0.8+(o.tilt||0)*0.6);
    const beacon=cargoBody(root);
    addBoxCollider(o.x,o.z,1.75,2.95,o.yaw||0,y+1.7);
    clearFloraNear(o.x,o.z,3.5);
    const poi=addPOI({id:o.id,kind:"cargo",name:o.name,pos:new V3(o.x,y+0.8,o.z),root,ir:4.5,beacon,drop:o.drop});
    if(isLooted(poi))beacon.setEnabled(false);
    return poi;
  }
  function makeStation(o,r){
    const root=new BABYLON.TransformNode("station",scene);root.parent=worldRoot;
    root.position.set(o.x,o.y,o.z);root.rotation.set((r()-0.5)*0.24,r()*6.28,(r()-0.5)*0.24);
    const spin=new BABYLON.TransformNode("station-spin",scene);spin.parent=root;
    const add=(mesh,m,px=0,py=0,pz=0)=>{mesh.parent=spin;mesh.material=m;mesh.position.set(px,py,pz);mesh.isPickable=false;return mesh;};
    add(BABYLON.MeshBuilder.CreateCylinder("st-hub",{height:24,diameter:12,tessellation:18},scene),PM.metal);
    add(BABYLON.MeshBuilder.CreateCylinder("st-hub-band",{height:3,diameter:13,tessellation:18},scene),PM.dark,0,4);
    add(BABYLON.MeshBuilder.CreateCylinder("st-mast",{height:62,diameter:2,tessellation:8},scene),PM.metal2);
    add(BABYLON.MeshBuilder.CreateTorus("st-ring",{diameter:58,thickness:4.6,tessellation:44},scene),PM.metal);
    for(let k=0;k<4;k++){
      const sp=add(BABYLON.MeshBuilder.CreateBox("st-spoke",{width:1.6,height:1.6,depth:23},scene),PM.metal2);
      const a=k*Math.PI/2;sp.rotation.y=a;sp.position.set(Math.sin(a)*17.5,0,Math.cos(a)*17.5);
    }
    for(const sy of [-26,26]){
      const w=add(BABYLON.MeshBuilder.CreateBox("st-solar",{width:46,height:0.3,depth:9},scene),PM.solar,0,sy,0);
      w.rotation.y=r()*0.4;
      if(sy>0&&r()<0.7){w.rotation.z=0.35;w.position.x=4;} // one wing torn loose
    }
    const dock=add(BABYLON.MeshBuilder.CreateBox("st-dock",{width:3.2,height:3.2,depth:16},scene),PM.dark,0,-6,10);dock.rotation.x=0.05;
    for(let k=0;k<5;k++){ // scorched hull breaches along the ring
      const a=r()*Math.PI*2,b=add(BABYLON.MeshBuilder.CreateBox("st-breach",{width:5+r()*5,height:5.2,depth:3},scene),PM.scorch,Math.sin(a)*29,0,Math.cos(a)*29);b.rotation.y=a;
    }
    const lights=[];
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4,l=add(BABYLON.MeshBuilder.CreateSphere("st-light",{diameter:1.1,segments:6},scene),k%3===0?PM.amber:PM.red,Math.sin(a)*29,2.8,Math.cos(a)*29);
      if(r()<0.35)l.setEnabled(false);lights.push(l);
    }
    return addPOI({id:o.id,kind:"station",name:o.name,pos:new V3(o.x,o.y,o.z),root,ir:95,space:true,beacon:lights[0],spin});
  }
  function clearPOIs(){
    poiParticles.forEach(ps=>ps.dispose(false));poiParticles=[];
    poiMats.forEach(m=>m.dispose(false,true));poiMats=[];
    enemyShots.forEach(s=>s.mesh.dispose());enemyShots=[];
    if(cityRoot){cityRoot.dispose();cityRoot=null;}
    pois=[];fallingPods=[];state.lootPoi=null;
  }
  function buildPOIs(token){
    clearPOIs();
    const p=currentPlanet,r=seeded(p.seed*31+17),placed=[{x:0,z:0}];
    poiMaterials();
    for(let i=0;i<WRECK_NAMES.length;i++){
      const s=findSite(r,i===0?300:420,2300,3,7,placed);if(!s)continue;placed.push(s);
      makeWreck({id:`${p.id}:wreck:${i}`,name:WRECK_NAMES[i],x:s.x,z:s.z,model:WRECK_MODELS[i%4],smoke:i<3||r()<0.35,guards:i>0&&r()<0.5},r);
    }
    if(p.id==="lysara"){ // abandoned fuel facilities exist only on the green world
      for(let i=0;i<FACILITY_NAMES.length;i++){
        const s=findSite(r,i===0?320:650,2200,1.8,14,placed);if(!s)continue;placed.push(s);
        makeFacility({id:`${p.id}:facility:${i}`,name:FACILITY_NAMES[i],depot:DEPOT_NAMES[i],x:s.x,z:s.z,guards:i>0&&r()<0.55},r);
      }
    }
    for(let i=0;i<3;i++){
      const s=findSite(r,260,2100,4,3,placed);if(!s)continue;placed.push(s);
      makeCargo({id:`${p.id}:cargo:${i}`,name:`CARGO POD ${p.name.split("-")[0].slice(0,3)}-${String(101+i*37)}`,x:s.x,z:s.z,yaw:r()*6.28,tilt:(r()-0.5)*0.5});
    }
    for(let i=0;i<STATION_NAMES.length;i++){
      const a=r()*Math.PI*2,d=520+r()*1300;
      makeStation({id:`${p.id}:station:${i}`,name:STATION_NAMES[i],x:Math.cos(a)*d,z:Math.sin(a)*d,y:440+r()*220},r);
    }
    buildResearchSite(placed);
    buildPlanetaryLandmarks(placed);
    buildAbandonedCity();
    cargoTimer=50+Math.random()*40;raiderTimer=10;
  }

  /* ---------- falling cargo drops ---------- */
  function launchCargoDrop(){
    const c=activePos();
    for(let k=0;k<12;k++){
      const a=Math.random()*Math.PI*2,d=200+Math.random()*450,x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d;
      if(Math.abs(x)>MAP_HALF-150||Math.abs(z)>MAP_HALF-150)continue;
      if(basinBelow(heightAt(x,z)))continue;
      const root=new BABYLON.TransformNode("cargo-drop",scene);root.parent=worldRoot;
      root.position.set(x,heightAt(x,z)+650,z);root.rotation.set(0.3,Math.random()*6.28,0.2);
      cargoBody(root);
      const shield=BABYLON.MeshBuilder.CreateSphere("drop-heat",{diameter:3.6,segments:10},scene);
      shield.parent=root;shield.position.y=0.4;shield.material=PM.heat;shield.isPickable=false;
      const em=BABYLON.MeshBuilder.CreateBox("drop-emitter",{size:0.3},scene);em.parent=root;em.isVisible=false;em.isPickable=false;
      const fire=makeSmoke(em,V3.Zero(),1,true),smoke=makeSmoke(em,V3.Zero(),0.7);
      fallingPods.push({root,fire,smoke,vel:new V3((Math.random()-.5)*14,-60,(Math.random()-.5)*14)});
      toast(`⚠ CARGO POD INBOUND — ${fmtDist(d)} ${compassDir(x-c.x,z-c.z)}`);
      return;
    }
  }
  function updateCargoDrops(dt){
    cargoTimer-=dt;
    if(cargoTimer<=0){cargoTimer=80+Math.random()*70;launchCargoDrop();}
    for(let i=fallingPods.length-1;i>=0;i--){
      const f=fallingPods[i],p=f.root.position;
      f.vel.y=Math.max(-95,f.vel.y-planetG()*0.6*dt);
      p.addInPlace(f.vel.scale(dt));f.root.rotation.y+=dt*0.6;
      const gy=heightAt(p.x,p.z);
      if(p.y>gy+0.4)continue;
      // impact: crater flash, shockwave damage, then the pod becomes a lootable site
      const hit=new V3(p.x,gy+0.6,p.z);
      fxBlast(hit,5);for(let k=0;k<6;k++)spawnDust(hit.add(new V3((Math.random()-.5)*6,0,(Math.random()-.5)*6)));
      [f.fire,f.smoke].forEach(ps=>{ps.stop();setTimeout(()=>{ps.dispose(false);poiParticles=poiParticles.filter(x=>x!==ps);},3000);});
      f.root.dispose();fallingPods.splice(i,1);
      if(!state.flying&&!state.dead&&V3.Distance(playerRoot.position,hit)<6)damagePlayer(35,"CARGO POD IMPACT");
      monsters.forEach(m=>{if(!m.dead&&m.cfg.kind!=="raider"&&V3.Distance(m.root.position,hit)<6)damageMonster(m,80,new V3(0,600,0));});
      const id=`${currentPlanet.id}:drop:${dropSeq++}`;
      const poi=makeCargo({id,name:`DROP POD ${String(dropSeq).padStart(3,"0")}`,x:p.x,z:p.z,yaw:Math.random()*6.28,tilt:(Math.random()-.5)*0.7,drop:true});
      if(scanner.on&&!scanner.docked&&scanner.battery>0)state.discoveredPois.add(id);
      const c=activePos();
      toast(`CARGO POD DOWN — ${fmtDist(Math.hypot(p.x-c.x,p.z-c.z))} ${compassDir(p.x-c.x,p.z-c.z)}`);
      const drops=pois.filter(q=>q.drop);
      if(drops.length>6){const old=drops.find(q=>isLooted(q))||drops[0];if(old.root)old.root.dispose();pois=pois.filter(q=>q!==old);}
    }
  }

  /* ---------- loot ---------- */
  function nearbyLootPoi(){
    if(state.flying||!playerRoot)return null;
    const pp=playerRoot.position;let best=null,bd=Infinity;
    for(const poi of pois){
      if(poi.space||isLooted(poi))continue;
      const d=Math.hypot(pp.x-poi.pos.x,pp.z-poi.pos.z);
      if(d<poi.ir&&d<bd){bd=d;best=poi;}
    }
    return best;
  }
  function openLoot(poi){state.lootPoi=poi;openPanel("loot");}
  function lootPanelHTML(){
    const poi=state.lootPoi;
    if(!poi)return `<div class="eyebrow">SALVAGE</div><h2>NOTHING NEARBY</h2>`;
    const k=POI_KINDS[poi.kind],items=poiLoot(poi);
    let h=`<div class="eyebrow" style="color:${k.color}">${k.label} / SALVAGE</div><h2>${poi.name}</h2><p class="sub">${LOOT_FLAVOR[poi.kind]}</p>`;
    if(!items.length)h+=`<div class="modal-row"><div>Nothing left to salvage.<small>${poi.kind==="fuel"?"Pumps are refilling — check back in a few minutes.":"This site has been stripped."}</small></div></div>`;
    items.forEach(([n,q],i)=>h+=`<div class="modal-row"><div>${n} × ${q}<small>${ITEM_INFO[n]||""}</small></div><button data-take="${i}">TAKE</button></div>`);
    if(items.length)h+=`<button class="primary-btn loot-all" id="takeAll">TAKE ALL</button>`;
    return h;
  }
  function takeLoot(i,quiet=false){
    const poi=state.lootPoi;if(!poi)return null;
    const items=poiLoot(poi),it=items[i];if(!it)return null;
    const res=giveItem(it[0],it[1],{quiet:true,hold:atShip()}),moved=res.got+res.toHold;
    if(!moved){if(!quiet)toast("EXOSUIT STORAGE FULL — STORE ITEMS IN THE RANGER HOLD");invFullFlash();return null;}
    const name=it[0];
    if(res.left>0)it[1]=res.left;else items.splice(i,1);
    if(!quiet)toast(`+${moved} ${name.toUpperCase()}${res.toHold?` (${res.toHold} TO HOLD)`:""}${res.left?` · ${res.left} LEFT — STORAGE FULL`:""}`);
    if(!items.length){
      if(poi.beacon&&poi.kind!=="station"&&poi.kind!=="landmark")poi.beacon.setEnabled(false);
      if(poi.kind==="fuel")poi.restockAt=time+240;
    }
    return [name,moved];
  }
  function takeAllLoot(){
    const items=poiLoot(state.lootPoi),got=[];
    for(let i=items.length-1;i>=0;i--){const it=takeLoot(i,true);if(it)got.unshift(`+${it[1]} ${it[0].toUpperCase()}`);}
    const left=poiLoot(state.lootPoi).length;
    if(left)invFullFlash();
    toast((got.length?got.join(" · "):"NOTHING TAKEN")+(left?" · STORAGE FULL — SOME ITEMS LEFT":""));
  }

  /* ---------- ship panel (K) ---------- */
  // ============================================================
  // HYBRID SPACECRAFT PROPULSION SYSTEM
  // Babylon.js | Layered procedural plasma + particles
  // ============================================================
  let thrusterGroup = null;
  let thrusterPlumes = [];
  let thrusterMats = null;
  let thrusterJets = [];
  let vtolGroup = null;
  let vtolPlumes = [];
  let vtolMats = null;
  let vtolJets = [];

  function makeGlowSpriteTex() {
    const S = 128;
    const tex = new BABYLON.DynamicTexture("thruster-plasma-texture", { width: S, height: S }, scene, false);
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(S / 2, S / 2, 1, S / 2, S / 2, S / 2);
    grad.addColorStop(0.0, "rgba(255,255,255,1)");
    grad.addColorStop(0.18, "rgba(190,240,255,0.95)");
    grad.addColorStop(0.42, "rgba(60,175,255,0.65)");
    grad.addColorStop(0.72, "rgba(20,100,255,0.22)");
    grad.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
    tex.hasAlpha = true;
    tex.update(false);
    return tex;
  }
  function ensureThrusterMats() {
    if (thrusterMats) return thrusterMats;
    const texture = makeGlowSpriteTex();
    function makeMaterial(name, color, alpha) {
      const mat = new BABYLON.StandardMaterial(name, scene);
      mat.diffuseColor = new BABYLON.Color3(0, 0, 0);
      mat.emissiveColor = new BABYLON.Color3(color[0], color[1], color[2]);
      mat.disableLighting = true;
      mat.backFaceCulling = false;
      mat.fogEnabled = false;
      mat.alpha = alpha;
      mat.alphaMode = BABYLON.Engine.ALPHA_ADD;
      mat.needDepthPrePass = false;
      return mat;
    }
    const outer = makeMaterial("thruster-outer-plasma", [0.12, 0.45, 1.0], 0.25);
    const main = makeMaterial("thruster-main-plasma", [0.25, 0.75, 1.0], 0.65);
    const core = makeMaterial("thruster-inner-core", [0.85, 0.96, 1.0], 0.95);
    const glow = new BABYLON.StandardMaterial("thruster-nozzle-glow", scene);
    glow.diffuseTexture = texture;
    glow.emissiveTexture = texture;
    glow.useAlphaFromDiffuseTexture = true;
    glow.diffuseColor = new BABYLON.Color3(0, 0, 0);
    glow.emissiveColor = new BABYLON.Color3(0.35, 0.75, 1);
    glow.disableLighting = true;
    glow.backFaceCulling = false;
    glow.fogEnabled = false;
    glow.alphaMode = BABYLON.Engine.ALPHA_ADD;
    glow.alpha = 0.7;
    thrusterMats = { texture, outer, main, core, glow };
    return thrusterMats;
  }
  function createPlumeLayer(name, parent, material, width) {
    const mesh = BABYLON.MeshBuilder.CreateCylinder(
      name,
      { height: 1, diameterBottom: 0.8, diameterTop: 0.025, tessellation: 16, cap: BABYLON.Mesh.NO_CAP },
      scene
    );
    mesh.parent = parent;
    // Cylinder extends along local Y; rotate so exhaust travels backward along local -Z.
    mesh.rotation.x = -Math.PI / 2;
    mesh.scaling.set(width, 1, width);
    mesh.material = material;
    mesh.isPickable = false;
    mesh.alwaysSelectAsActiveMesh = true;
    return mesh;
  }
  function rebuildThrusters(sc) {
    if (!shipRoot) return;
    thrusterJets.forEach(ps => ps.dispose(false));
    thrusterJets = [];
    if (thrusterGroup) {
      thrusterGroup.dispose(false, false);
      thrusterGroup = null;
    }
    thrusterPlumes = [];
    shipExhaust = [];
    const tm = ensureThrusterMats();
    thrusterGroup = new BABYLON.TransformNode("thruster-group", scene);
    thrusterGroup.parent = shipRoot;
    const nozzles = (sc && sc.nozzles) || [[-1.0, 0.2, -3.0, 0.75], [1.0, 0.2, -3.0, 0.75]];
    nozzles.forEach(([nx, ny, nz, sz], idx) => {
      const root = new BABYLON.TransformNode(`thruster-nozzle-${idx}`, scene);
      root.parent = thrusterGroup;
      root.position.set(nx, ny, nz);
      // A. Nozzle glow
      const halo = BABYLON.MeshBuilder.CreatePlane(`thruster-halo-${idx}`, { size: sz * 1.1 }, scene);
      halo.parent = root;
      halo.position.z = -0.025;
      halo.material = tm.glow;
      halo.isPickable = false;
      // B. Three layered plasma exhaust meshes
      const outer = createPlumeLayer(`thruster-outer-${idx}`, root, tm.outer, sz * 0.55);
      const main = createPlumeLayer(`thruster-main-${idx}`, root, tm.main, sz * 0.39);
      const core = createPlumeLayer(`thruster-core-${idx}`, root, tm.core, sz * 0.19);
      // C. Particle exhaust
      const ps = new BABYLON.ParticleSystem(`thruster-particles-${idx}`, 120, scene);
      ps.particleTexture = tm.texture;
      ps.emitter = root;
      ps.isLocal = true;
      const r = sz * 0.12;
      ps.minEmitBox = new V3(-r, -r, -0.025);
      ps.maxEmitBox = new V3(r, r, 0.025);
      ps.color1 = new BABYLON.Color4(0.8, 0.95, 1, 0.9);
      ps.color2 = new BABYLON.Color4(0.15, 0.65, 1, 0.7);
      ps.colorDead = new BABYLON.Color4(0.05, 0.2, 0.7, 0);
      ps.minSize = sz * 0.035;
      ps.maxSize = sz * 0.10;
      ps.minLifeTime = 0.08;
      ps.maxLifeTime = 0.18;
      ps.direction1 = new V3(-0.2, -0.2, -18);
      ps.direction2 = new V3(0.2, 0.2, -28);
      ps.minEmitPower = 0.35;
      ps.maxEmitPower = 0.75;
      ps.emitRate = 45;
      ps.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;
      ps.start();
      thrusterJets.push(ps);
      thrusterPlumes.push({ root, halo, outer, main, core, ps, sz, idx, curLen: sz * 0.85, curW: 0.75, curHalo: 0.85 });
      shipExhaust.push(halo);
    });
  }
  function updateThrusters(dt, spd) {
    if (!thrusterMats || !thrusterPlumes.length) return;
    const boosting = !!shipPhys.boosting || (cruise.active && cruise.over);
    const braking = !!(shipPhys.braking || shipPhys.autoLanding);
    const idle = (state.flying && shipOps.parked) || (!state.flying && !shipOps.unmanned && shipOps.glow > 0.01), g = shipOps.glow; // g: engine output, 0 = off
    const landed = shipPhys.touchdownTimer >= 0 || (!state.flying && !shipOps.unmanned);
    const k = Math.min(1, Math.max(dt, 0.001) * 7.5); // smooth engine spool-up / spool-down
    const power = landed
      ? 0.12
      : clamp(0.42 + spd / 34 + (keys.KeyW ? 0.6 : 0) + (boosting ? 1.2 : 0) + (cruise.active ? 0.8 : 0), 0.2, 3.0);
    let outerColor, mainColor, coreColor, glowColor;
    if (boosting) {
      outerColor = [0.95, 0.16, 0.035]; // Deep orange-red
      mainColor = [1.0, 0.48, 0.12];    // Hot orange
      coreColor = [0.65, 0.85, 1.0];    // Blue-white
      glowColor = [1.0, 0.32, 0.10];
    } else if (braking) {
      outerColor = [0.65, 0.08, 0.025];
      mainColor = [1.0, 0.30, 0.06];
      coreColor = [1.0, 0.78, 0.48];
      glowColor = [1.0, 0.25, 0.06];
    } else {
      outerColor = [0.35, 0.055, 0.025]; // Dark red
      mainColor = [0.15, 0.48, 0.85];    // Engine blue
      coreColor = [0.80, 0.90, 1.0];     // Hot blue-white
      glowColor = [0.35, 0.48, 0.75];
    }
    const tm = thrusterMats;
    const lerpC3 = (c, t) => c.set(BABYLON.Scalar.Lerp(c.r, t[0], k), BABYLON.Scalar.Lerp(c.g, t[1], k), BABYLON.Scalar.Lerp(c.b, t[2], k));
    lerpC3(tm.outer.emissiveColor, outerColor);
    lerpC3(tm.main.emissiveColor, mainColor);
    lerpC3(tm.core.emissiveColor, coreColor);
    lerpC3(tm.glow.emissiveColor, glowColor);
    const targetGlowA = (landed ? 0.2 : boosting ? 0.85 : 0.6) * Math.min(1, g);
    tm.glow.alpha = BABYLON.Scalar.Lerp(tm.glow.alpha, targetGlowA, k);
    thrusterPlumes.forEach((plume) => {
      const { halo, outer, main, core, ps, sz, idx } = plume;
      // Continuous phase frequency avoids sudden jump when leaving boost
      const fAmp = boosting ? 0.03 : 0.02;
      const flicker = 0.97 + Math.sin(time * 36 + idx * 2.4) * fAmp + Math.sin(time * 17 + idx) * 0.012;
      let targetLen;
      if (landed) targetLen = sz * 0.10;
      else if (idle) targetLen = sz * 0.7;
      else if (boosting) targetLen = sz * (3.0 + power * 1.1);
      else if (braking) targetLen = sz * (1.0 + power * 0.35);
      else targetLen = sz * (0.85 + power * 0.65);
      targetLen = Math.max(0.002, targetLen * g);
      plume.curLen = BABYLON.Scalar.Lerp(plume.curLen ?? targetLen, targetLen, k);
      const length = plume.curLen * flicker;
      const targetW = Math.max(0.002, (landed ? 0.18 : boosting ? 1.18 : braking ? 0.85 : 0.75) * Math.min(1, g * 1.5));
      plume.curW = BABYLON.Scalar.Lerp(plume.curW ?? targetW, targetW, k);
      const baseWidth = plume.curW;
      outer.scaling.set(sz * 0.55 * baseWidth, length, sz * 0.55 * baseWidth);
      main.scaling.set(sz * 0.39 * baseWidth, length * 0.92, sz * 0.39 * baseWidth);
      core.scaling.set(sz * 0.19 * baseWidth, length * 0.78, sz * 0.19 * baseWidth);
      outer.position.z = -length * 0.5;
      main.position.z = -length * 0.46;
      core.position.z = -length * 0.39;
      const targetHalo = Math.max(0.002, (landed ? 0.35 : boosting ? 1.25 : 0.85) * g);
      plume.curHalo = BABYLON.Scalar.Lerp(plume.curHalo ?? targetHalo, targetHalo, k);
      halo.scaling.setAll(plume.curHalo * flicker);
      const targetRate = (landed ? 0 : boosting ? 100 : braking ? 45 : 30) * g;
      ps.emitRate = BABYLON.Scalar.Lerp(ps.emitRate, targetRate, k);
      const targetJet = landed ? 2 : boosting ? 30 : braking ? 16 : 10;
      const jetSpeed = BABYLON.Scalar.Lerp(-ps.direction1.z || targetJet, targetJet, k);
      ps.direction1.set(-0.12, -0.12, -jetSpeed);
      ps.direction2.set(0.12, 0.12, -jetSpeed * 1.15);
      ps.minLifeTime = 0.08;
      ps.maxLifeTime = BABYLON.Scalar.Lerp(ps.maxLifeTime, boosting ? 0.20 : 0.14, k);
      ps.minEmitPower = 0.3;
      ps.maxEmitPower = BABYLON.Scalar.Lerp(ps.maxEmitPower, boosting ? 0.9 : 0.55, k);
      if (boosting) {
        ps.color1.set(1.0, 0.55, 0.22, 0.65);
        ps.color2.set(0.20, 0.48, 0.85, 0.35);
      } else if (braking) {
        ps.color1.set(1.0, 0.45, 0.12, 0.55);
        ps.color2.set(0.65, 0.16, 0.04, 0.25);
      } else {
        ps.color1.set(0.45, 0.65, 0.90, 0.45);
        ps.color2.set(0.85, 0.30, 0.10, 0.20);
      }
    });
  }
  function ensureVtolMats() {
    if (vtolMats) return vtolMats;
    const texture = ensureThrusterMats().texture;
    function makeMaterial(name, color, alpha) {
      const m = new BABYLON.StandardMaterial(name, scene);
      m.diffuseColor = new BABYLON.Color3(0, 0, 0);
      m.emissiveColor = new BABYLON.Color3(color[0], color[1], color[2]);
      m.disableLighting = true;
      m.backFaceCulling = false;
      m.fogEnabled = false;
      m.alpha = alpha;
      m.alphaMode = BABYLON.Engine.ALPHA_ADD;
      m.needDepthPrePass = false;
      return m;
    }
    const outer = makeMaterial("vtol-outer-plasma", [0.95, 0.16, 0.035], 0.25);
    const main = makeMaterial("vtol-main-plasma", [1.0, 0.48, 0.12], 0.65);
    const core = makeMaterial("vtol-inner-core", [0.65, 0.85, 1.0], 0.95);
    const glow = new BABYLON.StandardMaterial("vtol-nozzle-glow", scene);
    glow.diffuseTexture = texture;
    glow.emissiveTexture = texture;
    glow.useAlphaFromDiffuseTexture = true;
    glow.diffuseColor = new BABYLON.Color3(0, 0, 0);
    glow.emissiveColor = new BABYLON.Color3(1.0, 0.32, 0.10);
    glow.disableLighting = true;
    glow.backFaceCulling = false;
    glow.fogEnabled = false;
    glow.alphaMode = BABYLON.Engine.ALPHA_ADD;
    glow.alpha = 0.7;
    vtolMats = { texture, outer, main, core, glow };
    return vtolMats;
  }
  function rebuildVtolThrusters(sc) {
    if (!shipRoot) return;
    vtolJets.forEach(ps => ps.dispose(false));
    vtolJets = [];
    if (vtolGroup) {
      vtolGroup.dispose(false, false);
      vtolGroup = null;
    }
    vtolPlumes = [];
    retroCones = [];
    const vm = ensureVtolMats();
    const g = sc?.gear || DEFAULT_GEAR_CFG;
    const szBase = 0.56 * (g.scale ?? 1.0);
    vtolGroup = new BABYLON.TransformNode("vtol-thruster-group", scene);
    vtolGroup.parent = shipRoot;
    // Align 4 belly hover nozzles inboard of the active ship's gear bays
    const pos = g.positions || [[-1.0, 1.2], [1.0, 1.2], [-1.3, -1.4], [1.3, -1.4]];
    pos.forEach(([px, pz], idx) => {
      const root = new BABYLON.TransformNode(`vtol-nozzle-${idx}`, scene);
      root.parent = vtolGroup;
      root.position.set(px * 0.72, g.bayY - 0.04, pz * 0.88);
      // Rotate so local -Z exhaust fires straight downward along ship -Y.
      root.rotation.x = -Math.PI / 2;
      const halo = BABYLON.MeshBuilder.CreatePlane(`vtol-halo-${idx}`, { size: szBase * 1.1 }, scene);
      halo.parent = root;
      halo.position.z = -0.025;
      halo.material = vm.glow;
      halo.isPickable = false;
      const outer = createPlumeLayer(`vtol-outer-${idx}`, root, vm.outer, szBase * 0.55);
      const main = createPlumeLayer(`vtol-main-${idx}`, root, vm.main, szBase * 0.39);
      const core = createPlumeLayer(`vtol-core-${idx}`, root, vm.core, szBase * 0.19);
      const ps = new BABYLON.ParticleSystem(`vtol-particles-${idx}`, 90, scene);
      ps.particleTexture = vm.texture;
      ps.emitter = root;
      ps.isLocal = true;
      const r = szBase * 0.12;
      ps.minEmitBox = new V3(-r, -r, -0.025);
      ps.maxEmitBox = new V3(r, r, 0.025);
      ps.color1 = new BABYLON.Color4(1.0, 0.55, 0.22, 0.65);
      ps.color2 = new BABYLON.Color4(0.20, 0.48, 0.85, 0.35);
      ps.colorDead = new BABYLON.Color4(0.15, 0.08, 0.04, 0);
      ps.minSize = szBase * 0.04;
      ps.maxSize = szBase * 0.11;
      ps.minLifeTime = 0.08;
      ps.maxLifeTime = 0.18;
      ps.direction1 = new V3(-0.12, -0.12, -14);
      ps.direction2 = new V3(0.12, 0.12, -18);
      ps.minEmitPower = 0.3;
      ps.maxEmitPower = 0.7;
      ps.emitRate = 0;
      ps.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;
      ps.start();
      root.setEnabled(false);
      vtolJets.push(ps);
      vtolPlumes.push({ root, halo, outer, main, core, ps, sz: szBase, idx });
    });
  }
  function updateVtolThrusters(dt, alt) {
    if (!vtolMats || !vtolPlumes.length) return;
    const engOn = shipOps.engine === "RUNNING" || shipOps.engine === "STARTING";
    const climbing = !!(state.flying && !shipOps.parked && engOn && (keys.Space || shipPhys.vel.y > 2.0));
    const landing = !!(state.flying && !shipOps.parked && engOn && (shipPhys.autoLanding || shipPhys.autoDescent || keys.KeyC || keys.ControlLeft || keys.ControlRight || (alt < 12 && shipPhys.vel.length() < 20)));
    const active = (climbing || landing) && shipPhys.touchdownTimer < 0;
    const vm = vtolMats;
    if (!active) {
      vtolPlumes.forEach(({ root, ps }) => {
        if (root.isEnabled()) root.setEnabled(false);
        if (ps.emitRate !== 0) ps.emitRate = 0;
      });
      return;
    }
    // Same industrial rocket color profile as main engines (boost profile for climb, braking profile for landing)
    if (climbing) {
      vm.outer.emissiveColor.set(0.95, 0.16, 0.035);
      vm.main.emissiveColor.set(1.0, 0.48, 0.12);
      vm.core.emissiveColor.set(0.65, 0.85, 1.0);
      vm.glow.emissiveColor.set(1.0, 0.32, 0.10);
      vm.glow.alpha = 0.82;
    } else {
      vm.outer.emissiveColor.set(0.65, 0.08, 0.025);
      vm.main.emissiveColor.set(1.0, 0.30, 0.06);
      vm.core.emissiveColor.set(1.0, 0.78, 0.48);
      vm.glow.emissiveColor.set(1.0, 0.25, 0.06);
      vm.glow.alpha = shipPhys.autoLanding ? 0.76 : 0.62;
    }
    const power = climbing
      ? (keys.Space ? 1.55 : clamp(0.85 + shipPhys.vel.y / 18, 0.75, 1.65))
      : (shipPhys.autoLanding ? 1.35 : shipPhys.autoDescent ? 1.15 : alt < 6 ? 1.05 : 0.85);
    vtolPlumes.forEach(({ root, halo, outer, main, core, ps, sz, idx }) => {
      if (!root.isEnabled()) root.setEnabled(true);
      const flicker = 0.95 + Math.sin(time * (climbing ? 52 : 34) + idx * 2.1) * 0.03 + Math.sin(time * 19 + idx) * 0.02;
      const length = sz * (climbing ? (2.1 + power * 0.85) : (1.5 + power * 0.65)) * flicker;
      const baseWidth = climbing ? 1.02 : 0.88;
      outer.scaling.set(sz * 0.55 * baseWidth, length, sz * 0.55 * baseWidth);
      main.scaling.set(sz * 0.39 * baseWidth, length * 0.92, sz * 0.39 * baseWidth);
      core.scaling.set(sz * 0.19 * baseWidth, length * 0.78, sz * 0.19 * baseWidth);
      outer.position.z = -length * 0.5;
      main.position.z = -length * 0.46;
      core.position.z = -length * 0.39;
      halo.scaling.setAll((climbing ? 1.15 : 0.9) * flicker);
      ps.emitRate = climbing ? 75 : (shipPhys.autoLanding ? 60 : 40);
      const jetSpeed = climbing ? 24 : 16;
      ps.direction1.set(-0.12, -0.12, -jetSpeed);
      ps.direction2.set(0.12, 0.12, -jetSpeed * 1.15);
      ps.minLifeTime = 0.08;
      ps.maxLifeTime = climbing ? 0.18 : 0.14;
      ps.minEmitPower = 0.3;
      ps.maxEmitPower = climbing ? 0.8 : 0.55;
      if (climbing) {
        ps.color1.set(1.0, 0.55, 0.22, 0.65);
        ps.color2.set(0.20, 0.48, 0.85, 0.35);
      } else {
        ps.color1.set(1.0, 0.45, 0.12, 0.55);
        ps.color2.set(0.65, 0.16, 0.04, 0.25);
      }
    });
  }
  function selectShip(id){
    const sc=shipById(id);
    if(!sc||id===state.shipId)return false;
    if(!atShip()){toast("RETURN TO YOUR SHIP TO SWAP MODELS");return false;}
    const used=slotsUsed(state.cargo);
    if(used>sc.hold){toast(`CARGO HOLD TOO FULL (${used}/${sc.hold} SLOTS) — OFFLOAD ITEMS FIRST`);return false;}
    state.shipId=sc.id;
    if(shipRoot)shipRoot.metadata.name=sc.name;
    // Toggle cached 3D model nodes cleanly
    Object.entries(shipModelsById).forEach(([k,node])=>{if(node&&!node.isDisposed?.())node.setEnabled(k===sc.id);});
    if(shipModelsById[sc.id]&&!shipModelsById[sc.id].isDisposed?.()){
      if(shipFallbackNode)shipFallbackNode.setEnabled(false);
      shipModel=shipModelsById[sc.id];
    }else if(sc.url){
      if(shipFallbackNode)shipFallbackNode.setEnabled(true);
      const holder=new BABYLON.TransformNode(`ship-model-${sc.id}`,scene);
      holder.parent=shipRoot;
      shipModelsById[sc.id]=holder;
      shipModel=holder;
      placeModel(sc.url,holder,sc.size,{byMax:true,tint:sc.tint,tintK:sc.tintK??0.15,yaw:sc.yaw||0,matSink:shipModelMats}).then(res=>{
        if(!res||holder.isDisposed?.())return;
        res.holder.position.y=(sc.yLift!==undefined?sc.yLift:-res.ext.y*0.32);
        if(state.shipId===sc.id&&shipFallbackNode)shipFallbackNode.setEnabled(false);
      }).catch(()=>{});
    }
    const sh=document.querySelector(".ship-heading");
    if(sh)sh.innerHTML=`${sc.name.split(" ")[0]} <span id="shipStatusLabel" class="${$("shipStatusLabel")?.className||"status-good"}">${$("shipStatusLabel")?.textContent||"FLIGHT READY"}</span>`;
    rebuildThrusters(sc);
    rebuildVtolThrusters(sc);
    rebuildLandingGear(sc);
    if(!state.flying&&shipRoot)parkShip(shipRoot.position.x,shipRoot.position.z,shipRoot.rotation.y);
    toast(`${sc.name} DEPLOYED — ${sc.role} · HOLD ${sc.hold} SLOTS`);
    return true;
  }
  function shipPanelHTML(){
    const inv=new Proxy({},{get:(_,k)=>(state.inventory[k]||0)+(state.cargo[k]||0)}),near=atShip(),bar=(lbl,v,cls)=>`<div class="meter-row ship-meter"><span>${lbl}</span><div class="meter"><i class="${cls}" style="width:${clamp(v,0,100)}%"></i></div><b>${Math.round(v)}</b></div>`;
    const sc=currentShip();
    const st=shipSys.crashed?`<span class="status-bad">DISABLED — HULL BREACHED</span>`:shipSys.fuel<=0?`<span class="status-bad">NO FUEL</span>`:shipSys.hull<SHIP_SYS.flyHull?`<span class="status-warn">DAMAGED</span>`:`<span class="status-good">FLIGHT READY</span>`;
    const dis=c=>near&&c?"":"disabled";
    const sBar=(lbl,pct,cls="")=>`<div class="hangar-bar"><span>${lbl}</span><div><i class="${cls}" style="width:${pct}%"></i></div></div>`;
    let h=`<div class="eyebrow">${sc.name} / ${sc.role}</div><h2>SHIP SYSTEMS &amp; HANGAR</h2>
      <p class="sub">${st} · ${near?(state.flying?"Aboard":"Docked at the ship"):"Out of range — return to the ship (within 14 m) to service or swap."}</p>
      <div class="ship-bars">${bar("HULL",shipSys.hull,"hullc")}${bar("SHIELD",shipPhys.shields,"oxygen")}${bar("FUEL",shipSys.fuel,"fuelc")}${bar("SCANNER",scanner.battery,"scanc")}${bar("TORCH",gear.torchBatt,"thermal")}${bar("BINOC",gear.binoBatt,"scanc")}</div>
      <div class="eyebrow" style="margin:12px 0 6px">HANGAR · SELECT SHIP (${slotsUsed(state.cargo)}/${sc.hold} CARGO USED)</div>
      <div class="hangar-grid">${PLAYABLE_SHIPS.map(s=>{
        const active=s.id===state.shipId;
        const tooFull=slotsUsed(state.cargo)>s.hold;
        return `<div class="hangar-card${active?" active":""}">
          <div class="hangar-head"><b>${s.name}</b><small>${s.role}</small></div>
          <p>${s.desc}</p>
          <div class="hangar-stats">
            ${sBar(`CAP ${s.hold}`,s.bars.cap,"cap")}
            ${sBar(`SPD`,s.bars.spd,"spd")}
            ${sBar(`ATK`,s.bars.atk,"atk")}
            ${sBar(`DEF`,s.bars.def,"def")}
            ${sBar(`FUEL ${s.fuelLabel}`,s.bars.fuel,"fuel")}
          </div>
          ${active?`<span class="planet-badge">ACTIVE</span>`:`<button type="button" data-select-ship="${s.id}" ${near&&!tooFull?"":"disabled"} title="${tooFull?`Cargo hold uses ${slotsUsed(state.cargo)} slots (max ${s.hold})`:`Deploy ${s.name}`}">${tooFull?`MAX ${s.hold} SLOTS`:"DEPLOY"}</button>`}
        </div>`;
      }).join("")}</div>`;
    if(shipSys.crashed)h+=`<p class="sub warn-note">Repair the hull to ${SHIP_SYS.flyHull}% to restore flight. Salvage Hull Plating from wrecks, stations and cargo pods.</p>`;
    h+=`<div class="modal-row"><div>Load Fuel Cell<small>+${SHIP_SYS.refuel}% fuel · ${inv["Fuel Cell"]||0} carried</small></div><div class="row-actions"><button data-ship="fuel" ${dis(inv["Fuel Cell"]>0&&shipSys.fuel<99.5)}>LOAD 1</button><button data-ship="fuelall" ${dis(inv["Fuel Cell"]>0&&shipSys.fuel<99.5)}>LOAD ALL</button></div></div>
      <div class="modal-row"><div>Repair Kit<small>+${SHIP_SYS.repairKit}% hull · ${inv["Repair Kit"]||0} carried</small></div><button data-ship="kit" ${dis(inv["Repair Kit"]>0&&shipSys.hull<99.5)}>REPAIR</button></div>
      <div class="modal-row"><div>Field Patch<small>+${SHIP_SYS.patch}% hull · 2 Hull Plating + 3 Ferrite Dust (${inv["Hull Plating"]||0} / ${inv["Ferrite Dust"]||0})</small></div><button data-ship="patch" ${dis(inv["Hull Plating"]>=2&&inv["Ferrite Dust"]>=3&&shipSys.hull<99.5)}>PATCH</button></div>
      <div class="modal-row"><div>Scanner Dock<small>${scanner.docked?"Docked — charging":"Undocked"} · battery ${Math.round(scanner.battery)}% · only charges docked inside the ship</small></div><button data-ship="dock" ${state.flying?"":"disabled"}>${scanner.docked?"UNDOCK":"DOCK"}</button></div>
      <p class="sub">Fuel: thrust, boost, lift and the pulse drive burn it (pulse needs ${SHIP_SYS.pulseMin}%, a map warp costs ${SHIP_SYS.warpCost}%). Fuel depots exist only on LYSARA-4; cargo pods, wrecks and stations also carry cells.</p>`;
    return h;
  }
  function shipAction(a){
    const inv=new Proxy({},{get:(_,k)=>(state.inventory[k]||0)+(state.cargo[k]||0),
      set:(_,k,v)=>{let d=(state.inventory[k]||0)+(state.cargo[k]||0)-v;const fromHold=Math.min(d,state.cargo[k]||0);state.cargo[k]=(state.cargo[k]||0)-fromHold;state.inventory[k]=(state.inventory[k]||0)-(d-fromHold);return true;}});
    if(!atShip()){toast("RETURN TO THE RANGER TO SERVICE IT");return;}
    if(a==="fuel"||a==="fuelall"){
      let n=0;while(inv["Fuel Cell"]>0&&shipSys.fuel<99.5){inv["Fuel Cell"]--;shipSys.fuel=Math.min(100,shipSys.fuel+SHIP_SYS.refuel);n++;if(a==="fuel")break;}
      if(n)toast(`${n} FUEL CELL${n>1?"S":""} LOADED — FUEL ${Math.round(shipSys.fuel)}%`);
    }else if(a==="kit"){if(inv["Repair Kit"]>0&&shipSys.hull<99.5){inv["Repair Kit"]--;repairHull(SHIP_SYS.repairKit);}}
    else if(a==="patch"){if(inv["Hull Plating"]>=2&&inv["Ferrite Dust"]>=3&&shipSys.hull<99.5){inv["Hull Plating"]-=2;inv["Ferrite Dust"]-=3;repairHull(SHIP_SYS.patch);}}
    else if(a==="dock")toggleScanner();
  }
  function bindExpeditionPanel(modal){
    modal.querySelectorAll("[data-take]").forEach(b=>b.onclick=()=>{takeLoot(Number(b.dataset.take));openPanel("loot");});
    const ta=$("takeAll");if(ta)ta.onclick=()=>{takeAllLoot();openPanel("loot");};
    modal.querySelectorAll("[data-ship]").forEach(b=>b.onclick=()=>{shipAction(b.dataset.ship);openPanel("ship");});
    modal.querySelectorAll("[data-select-ship]").forEach(b=>b.onclick=()=>{if(selectShip(b.dataset.selectShip))openPanel("ship");});
  }

  /* ---------- POIs per frame: beacons, station spin/visibility, restock, guards, docking ---------- */
  function updatePOIs(dt){
    const pos=activePos(),alt=state.flying?shipAlt():0;
    const showStations=state.flying&&alt>70&&!(cruise.active&&cruise.hiddenDone); // left behind on an interstellar cruise
    for(const poi of pois){
      if(poi.beacon&&!isLooted(poi)&&poi.kind!=="station"&&poi.kind!=="landmark")poi.beacon.setEnabled(Math.sin(time*4+poi.seed%7)>-0.2);
      if(poi.kind==="station"){
        if(poi.root.isEnabled()!==showStations)poi.root.setEnabled(showStations);
        if(showStations)poi.spin.rotation.y+=dt*0.05;
      }
      if(poi.kind==="fuel"&&isLooted(poi)&&time>poi.restockAt&&poi.restockAt>0){
        state.lootState[poi.id]=[["Fuel Cell",2]];poi.restockAt=0;if(poi.beacon)poi.beacon.setEnabled(true);
      }
      if(poi.guards&&!poi.guardsSpawned&&!state.flying&&!isLooted(poi)&&Math.hypot(pos.x-poi.pos.x,pos.z-poi.pos.z)<110){
        poi.guardsSpawned=true;
        const n=1+(poi.seed%2);
        for(let k=0;k<n;k++){const a=Math.random()*Math.PI*2;spawnMonster(SENTINEL,poi.pos.x+Math.cos(a)*9,poi.pos.z+Math.sin(a)*9);}
        toast(`⚠ ${n>1?"SENTINELS":"A SENTINEL"} GUARDING ${poi.name} — ACTIVATING`);
      }
      if(!poi.space&&!state.discoveredPois.has(poi.id)&&Math.hypot(pos.x-poi.pos.x,pos.z-poi.pos.z)<(poi.kind==="landmark"?75:48)){
        state.discoveredPois.add(poi.id);
        mapView.dirty=true;
        if(time-lastIdentToast>2.5){lastIdentToast=time;toast(`DISCOVERED — ${(POI_KINDS[poi.kind]?.label||"SITE")}: ${poi.name}`);}
      }
      if(poi.floatCore){poi.floatCore.position.y=poi.floatBaseY+Math.sin(time*1.9+poi.seed)*0.55;poi.floatCore.rotation.y+=dt*0.85;}
    }
    if(!state.flying||shipSys.crashing)return;
    // stations: hard collision shell + docking prompt
    const spd=shipPhys.vel.length();let dockable=null;
    for(const poi of pois){
      if(poi.kind!=="station")continue;
      const to=shipRoot.position.subtract(poi.pos),d=to.length();
      if(d<34){
        const n=to.scale(1/Math.max(d,0.01));shipRoot.position.copyFrom(poi.pos.add(n.scale(34)));
        const vn=V3.Dot(shipPhys.vel,n);
        if(vn<0){shipPhys.vel.subtractInPlace(n.scale(vn*1.3));if(-vn>18&&time-shipSys.lastImpact>0.5){shipSys.lastImpact=time;shipTakeDamage((-vn-18)*1.4,"STATION COLLISION");}}
      }
      if(d<poi.ir&&!isLooted(poi))dockable=poi;
    }
    const fp=$("flightPrompt");
    if(dockable&&fp){
      fp.innerHTML=spd<30?`<kbd>G</kbd> DOCK &amp; SALVAGE ${dockable.name}`:`${dockable.name} — SLOW BELOW ${Math.round(30*14)} KM/H TO DOCK`;
      fp.classList.add("active");
    }
    state.dockPoi=dockable;
  }
  function tryStationDock(){
    const poi=state.dockPoi;
    if(!poi){toast("NO STATION IN DOCKING RANGE");return;}
    if(shipPhys.vel.length()>=30){toast("REDUCE SPEED TO DOCK");return;}
    shipPhys.vel.scaleInPlace(0.2);
    toast(`DOCKING CLAMPS ENGAGED — ${poi.name}`);
    openLoot(poi);
  }

  /* ---------- enemy projectiles (acid globs, sentinel bolts, raider cannons) ---------- */
  function shotMesh(type,color){
    const key=type+color;let t=shotTemplates.get(key);
    if(!t||t.isDisposed()){
      const m=new BABYLON.StandardMaterial("eshot-"+key,scene);m.emissiveColor=BABYLON.Color3.FromHexString(color);m.disableLighting=true;
      t=type==="acid"?BABYLON.MeshBuilder.CreateSphere("eshot-"+key,{diameter:0.5,segments:6},scene)
        :BABYLON.MeshBuilder.CreateCylinder("eshot-"+key,{height:type==="ship"?4.2:1.3,diameterTop:0.08,diameterBottom:type==="ship"?0.34:0.16,tessellation:6},scene);
      if(type!=="acid"){t.rotation.x=Math.PI/2;t.bakeCurrentTransformIntoVertices();}
      t.material=m;t.isPickable=false;t.position.set(0,-1e5,0);shotTemplates.set(key,t);
    }
    const inst=t.createInstance("eshot");inst.isPickable=false;return inst;
  }
  function addEnemyShot(type,pos,vel,dmg,src,color,target){
    const mesh=shotMesh(type,color);mesh.position.copyFrom(pos);
    if(type!=="acid")mesh.lookAt(pos.add(vel));
    enemyShots.push({type,pos:pos.clone(),vel,dmg,src,color,target,mesh,life:type==="ship"?3:4});
  }
  function spitGlob(m,pp){
    const s=monsterCenter(m).add(new V3(0,m.height*0.25,0)),tgt=pp.add(new V3(0,0.9,0));
    const d=V3.Distance(s,tgt),T=clamp(d/19,0.45,1.5),g=planetG();
    const vel=tgt.subtract(s).scale(1/T);vel.y+=0.5*g*T;
    addEnemyShot("acid",s,vel,m.cfg.damage,m.cfg.name.toUpperCase(),m.cfg.shot||"#b6ff4a","player");
  }
  function sentinelBolt(m,pp){
    const s=monsterCenter(m).add(new V3(0,m.height*0.25,0)),tgt=pp.add(new V3(0,0.95,0));
    const dir=tgt.subtract(s).normalize();
    dir.x+=(Math.random()-.5)*0.1;dir.y+=(Math.random()-.5)*0.05;dir.z+=(Math.random()-.5)*0.1;dir.normalize();
    addEnemyShot("laser",s,dir.scale(40),m.cfg.damage,m.cfg.name.toUpperCase(),m.cfg.shot||"#ff6a4a","player");
  }
  function updateEnemyShots(dt){
    const g=planetG(),pc=playerRoot.position.add(new V3(0,0.9,0));
    for(let i=enemyShots.length-1;i>=0;i--){
      const s=enemyShots[i];s.life-=dt;
      if(s.type==="acid")s.vel.y-=g*dt;
      const next=s.pos.add(s.vel.scale(dt));let done=false;
      const wall=fac.inside?facSeg(s.pos,next):null;if(wall)next.copyFrom(wall.p);
      if(s.target==="ship"){
        if(state.flying&&shipRoot&&segClosest(s.pos,next,shipRoot.position).d<3.6){shipTakeDamage(s.dmg,s.src);spawnSpark(next,"#ff8a6a",1.4);done=true;}
      }else if(!state.flying&&!state.dead&&segClosest(s.pos,next,pc).d<0.85){
        damagePlayer(s.dmg,s.src);spawnSpark(next,s.color,0.9);done=true;
      }
      if(!done&&(wall||next.y<heightAt(next.x,next.z))){
        spawnSpark(next,s.color,s.type==="acid"?1.6:0.8);
        if(s.type==="acid"&&!state.flying&&!state.dead&&V3.Distance(next,pc)<2.6)damagePlayer(s.dmg*0.5,s.src);
        done=true;
      }
      s.pos.copyFrom(next);s.mesh.position.copyFrom(next);
      if(s.type!=="acid"&&!done)s.mesh.lookAt(next.add(s.vel));
      if(done||s.life<=0){s.mesh.dispose();enemyShots.splice(i,1);}
    }
  }

  /* ---------- alien behaviours (called by updateMonsters for aggro'd monsters with cfg.behavior) ----------
     Returns the desired ground velocity, or null to fall back to the default melee chase.
     charger: wind-up, straight-line charge with heavy knockback, then a recovery pause
     spitter: keeps 11–24 m, strafes, lobs ballistic acid globs (gravity-solved arcs)
     gunner:  derelict sentinels hold 16–30 m and fire 3-round plasma bursts
     swarm:   wasps use the default flyer chase but spawn in groups */
  function monsterBehavior(m,dt,dir,dist,pp,active){
    const cfg=m.cfg,b=cfg.behavior,yawTo=Math.atan2(dir.x,dir.z);
    if(b==="charger"){
      if(m.chg==="wind"){
        m.chgT-=dt;faceYaw(m,yawTo,dt*10);
        if(Math.random()<dt*10)spawnDust(m.root.position.add(new V3((Math.random()-.5)*2,0.2,(Math.random()-.5)*2)));
        if(m.chgT<=0){m.chg="run";m.chgT=1.3;m.chgDir=dir.clone();m.animLock=0;}
        return V3.Zero();
      }
      if(m.chg==="run"){
        m.chgT-=dt;faceYaw(m,Math.atan2(m.chgDir.x,m.chgDir.z),dt*6);
        if(active&&!m.chgHit&&V3.Distance(monsterCenter(m),pp.add(new V3(0,1,0)))<m.radius+1.6){
          m.chgHit=true;damagePlayer(cfg.damage*1.35,cfg.name.toUpperCase());
          playerPhys.knock.addInPlace(m.chgDir.scale(12));playerPhys.vy=Math.max(playerPhys.vy,5.5);playerPhys.grounded=false;
          camShake=Math.max(camShake,0.55);
        }
        if(m.chgT<=0||(m.chgHit&&m.chgT<0.8)){m.chg="rest";m.chgT=1.1;}
        if(Math.random()<dt*14)spawnDust(m.root.position.add(new V3(0,0.2,0)));
        return m.chgDir.scale(cfg.speed*2.7);
      }
      if(m.chg==="rest"){m.chgT-=dt;if(m.chgT<=0)m.chg=null;return V3.Zero();}
      if(active&&m.attackCd<=0&&dist>7&&dist<32&&m.grounded){
        m.chg="wind";m.chgT=0.8;m.chgHit=false;m.attackCd=4.5;m.curAnim=null;playMonsterAnim(m,"idle");m.animLock=0.8;
        return V3.Zero();
      }
      return null;
    }
    if(b==="spitter"||b==="gunner"){
      faceYaw(m,yawTo,dt*7);
      const far=b==="gunner"?30:24,near=b==="gunner"?16:11,range=b==="gunner"?40:36;
      if(active&&m.attackCd<=0&&dist<range){
        m.attackCd=b==="gunner"?2.6+Math.random():2.2+Math.random()*0.8;
        m.curAnim=null;playMonsterAnim(m,"attack",false);m.animLock=0.6;
        if(b==="spitter")m.pendingShot=0.35;else{m.burst=3;m.burstT=0.2;}
      }
      if(m.pendingShot!=null){m.pendingShot-=dt;if(m.pendingShot<=0){m.pendingShot=null;if(active)spitGlob(m,pp);}}
      if(m.burst>0){m.burstT-=dt;if(m.burstT<=0){m.burstT=0.16;m.burst--;if(active)sentinelBolt(m,pp);}}
      if(dist<near)return dir.scale(-cfg.speed);
      if(dist>far)return dir.scale(cfg.speed);
      const side=(Math.sin(m.t*0.7+m.bob)>0?1:-1)*cfg.speed*0.45;
      return new V3(dir.z*side,0,-dir.x*side);
    }
    return null;
  }

  /* ---------- hostile ships ---------- */
  function spawnRaider(cfg,pos){
    const root=new BABYLON.TransformNode("raider",scene);root.parent=worldRoot;root.position.copyFrom(pos);
    const m={cfg,root,scale:1,hp:cfg.hp,maxHp:cfg.hp,radius:cfg.radius,height:1.2,mass:cfg.mass,vel:new V3(),grounded:false,state:"live",t:0,
      mode:"attack",modeT:0,evade:new V3(0,0,1),attackCd:2+Math.random()*2,burst:0,burstT:0,leapCd:0,animLock:0,pendingStrike:null,flash:0,aggro:true,
      dead:false,deathT:0,anims:{},allAnims:[],skeletons:[],curAnim:null,mats:[],hbar:null,hfill:null,hbarT:0,fallback:null,bob:Math.random()*10};
    root.metadata={kind:"monster",name:cfg.name,scanned:false};
    const fb=new BABYLON.TransformNode("raider-fallback",scene);fb.parent=root;
    const hm=mat("raider-hull",cfg.tint),gm=mat("raider-glow","#ff5a3a","#ff3a1a");gm.disableLighting=true;m.mats.push(hm,gm);
    const hull=BABYLON.MeshBuilder.CreateBox("raider-fb-hull",{width:cfg.size*0.28,height:cfg.size*0.12,depth:cfg.size*0.7},scene);hull.parent=fb;hull.material=hm;
    const wing=BABYLON.MeshBuilder.CreateBox("raider-fb-wing",{width:cfg.size*0.8,height:cfg.size*0.03,depth:cfg.size*0.25},scene);wing.parent=fb;wing.material=hm;wing.position.z=-cfg.size*0.1;
    [hull,wing].forEach(x=>x.isPickable=false);
    m.fallback=fb;
    for(const sx of [-1,1]){
      const e=BABYLON.MeshBuilder.CreateSphere("raider-engine",{diameter:cfg.size*0.09,segments:6},scene);
      e.parent=root;e.material=gm;e.position.set(sx*cfg.size*0.1,0,-cfg.size*0.42);e.isPickable=false;
    }
    buildHealthBar(m);m.hbar.position.y=cfg.size*0.32;m.hbar.scaling.setAll(2.4);
    monsters.push(m);
    placeModel(cfg.url,root,cfg.size,{byMax:true,tint:cfg.tint,tintK:0.55,yaw:cfg.yaw||0,matSink:m.mats}).then(res=>{
      if(!res||root.isDisposed())return;res.holder.position.y=-res.ext.y*0.5;
      if(m.fallback){m.fallback.dispose();m.fallback=null;}
    }).catch(()=>{});
    return m;
  }
  function raiderDestroyed(m){
    m.dead=true;
    fxBlast(m.root.position.clone(),m.cfg.radius*2.4);
    const loot=[["Energy Cells",8+Math.floor(Math.random()*10)]];
    if(Math.random()<0.55)loot.push(["Hull Plating",1]);
    if(Math.random()<0.3)loot.push(["Fuel Cell",1]);
    loot.forEach(([n,q])=>giveItem(n,q,{quiet:true,hold:true})); // in flight: overflow goes straight to the hold
    toast(`${m.cfg.name.toUpperCase()} DESTROYED — SALVAGE ${loot.map(([n,q])=>`+${q} ${n.toUpperCase()}`).join(" · ")}`);
    updateObjective();
  }
  function fireRaiderBolt(m){
    const fwd=m.vel.lengthSquared()>1?m.vel.normalizeToNew():shipRoot.position.subtract(m.root.position).normalize();
    const muzzle=m.root.position.add(fwd.scale(m.cfg.size*0.5));
    const t=V3.Distance(muzzle,shipRoot.position)/230;
    const aim=shipRoot.position.add(shipPhys.vel.scale(t)),dir=aim.subtract(muzzle).normalize();
    dir.x+=(Math.random()-.5)*0.014;dir.y+=(Math.random()-.5)*0.014;dir.z+=(Math.random()-.5)*0.014;dir.normalize();
    addEnemyShot("ship",muzzle,dir.scale(230).add(m.vel.scale(0.3)),m.cfg.damage,m.cfg.name.toUpperCase()+" FIRE","#ff5a46","ship");
  }
  function updateRaiders(dt){
    if(!shipRoot)return;
    const sp=shipRoot.position,engaged=state.flying&&!shipSys.crashing&&shipAlt()>70;
    for(let i=monsters.length-1;i>=0;i--){
      const m=monsters[i];if(m.cfg.kind!=="raider")continue;
      if(m.dead){disposeMonster(m);monsters.splice(i,1);continue;}
      m.t+=dt;m.attackCd-=dt;
      if(m.flash>0){m.flash=Math.max(0,m.flash-dt*5);setMonsterFlash(m,m.flash);}
      if(m.hbarT>0){m.hbarT-=dt;if(m.hbarT<=0)m.hbar.setEnabled(false);}
      const r=m.root.position,to=sp.subtract(r),dist=to.length(),dir=to.scale(1/Math.max(dist,1e-3));
      if(!engaged)m.mode="leave";
      let desired;
      if(m.mode==="leave"){
        desired=new V3(-dir.x,0.7,-dir.z).normalize().scale(m.cfg.speed);
        if(dist>1500){disposeMonster(m);monsters.splice(i,1);continue;}
        if(engaged)m.mode="attack";
      }else if(m.mode==="evade"){
        m.modeT-=dt;desired=m.evade.scale(m.cfg.speed*1.15);if(m.modeT<=0)m.mode="attack";
      }else{
        const lead=sp.add(shipPhys.vel.scale(Math.min(2,dist/m.cfg.speed)*0.5));
        desired=lead.subtract(r).normalize().scale(m.cfg.speed*(dist>500?1.3:1));
        if(dist<50+m.cfg.radius*4){ // overshoot: break off past the player, then come around again
          m.mode="evade";m.modeT=1.6+Math.random()*1.6;
          const side=V3.Cross(dir,V3.Up()).normalize().scale(Math.random()<0.5?-1:1);
          m.evade=side.add(new V3(0,Math.random()*0.8-0.2,0)).add(dir.scale(0.5)).normalize();
        }
      }
      const gy=heightAt(r.x,r.z);if(r.y<gy+45)desired.y=Math.max(desired.y,m.cfg.speed*0.7);
      const prev=m.vel.clone();
      m.vel.addInPlace(desired.subtract(m.vel).scale(1-Math.exp(-1.7*dt)));
      r.addInPlace(m.vel.scale(dt));
      if(m.vel.lengthSquared()>1){
        const turn=V3.Cross(prev.normalizeToNew(),m.vel.normalizeToNew()).y/Math.max(dt,1e-3);
        m.bank=BABYLON.Scalar.Lerp(m.bank||0,clamp(-turn*0.9,-0.9,0.9),Math.min(1,dt*3));
        m.root.lookAt(r.add(m.vel),0,0,m.bank);
      }
      if(m.mode==="attack"&&engaged&&dist<400&&m.attackCd<=0&&V3.Dot(m.vel.normalizeToNew(),dir)>0.93){
        m.burst=m.cfg.burst;m.burstT=0;m.attackCd=m.cfg.reload+Math.random();
      }
      if(m.burst>0&&engaged){m.burstT-=dt;if(m.burstT<=0){m.burstT=0.11;m.burst--;fireRaiderBolt(m);}}
    }
  }
  function pickRaider(){return Math.random()<RAIDERS[0].weight?RAIDERS[0]:RAIDERS[1];}
  function updateSpaceThreats(dt){
    if(!state.flying||shipSys.crashing||!shipRoot||travelBusy())return; // cruise has its own scripted ambushes
    const alt=shipAlt();if(alt<150)return;
    const sp=shipRoot.position;
    for(const poi of pois){ // stations are defended the first time you close in
      if(poi.kind!=="station"||poi.guardsSpawned||isLooted(poi)||V3.Distance(sp,poi.pos)>650)continue;
      poi.guardsSpawned=true;
      for(let k=0;k<2;k++){const a=Math.random()*Math.PI*2;spawnRaider(pickRaider(),poi.pos.add(new V3(Math.cos(a)*90,(Math.random()-.5)*40,Math.sin(a)*90)));}
      toast(`⚠ ${poi.name} DEFENCE GRID — RAIDERS LAUNCHING`);
    }
    raiderTimer-=dt;
    const live=monsters.filter(m=>!m.dead&&m.cfg.kind==="raider").length;
    if(raiderTimer<=0&&live<(alt>=220?3:1)){
      raiderTimer=28+Math.random()*28;
      const cfg=pickRaider(),a=Math.random()*Math.PI*2,d=600+Math.random()*200;
      spawnRaider(cfg,new V3(sp.x+Math.cos(a)*d,sp.y+(Math.random()*160-40),sp.z+Math.sin(a)*d));
      toast(`⚠ HOSTILE CONTACT — ${cfg.name.toUpperCase()} INBOUND ${compassDir(Math.cos(a),Math.sin(a))}`);
    }
  }

  /* ---------- space alert (always shown in deep space) ---------- */
  function updateSpaceAlert(dt){
    const el=$("spaceAlert");if(!el)return;
    const on=state.flying&&spaceZone==="space";
    el.classList.toggle("show",on);
    if(!on)return;
    alertT-=dt;if(alertT>0)return;alertT=0.25;
    const hs=monsters.filter(m=>!m.dead&&m.cfg.kind==="raider");
    let nd=Infinity;hs.forEach(m=>{nd=Math.min(nd,V3.Distance(m.root.position,shipRoot.position));});
    const stations=scanner.contacts.filter(c=>c.kind==="station").length;
    $("spaceAlertMain").textContent=hs.length?`${hs.length} HOSTILE${hs.length>1?"S":""} · NEAREST ${fmtDist(nd)}`:"DEEP SPACE · NO ATMOSPHERE · HULL EXPOSED";
    $("spaceAlertSub").textContent=`HULL ${Math.round(shipSys.hull)}% · SHIELD ${Math.round(shipPhys.shields)}% · FUEL ${Math.round(shipSys.fuel)}% · ${
      scanner.docked||!scanner.on||scanner.battery<=0?"SCANNER OFFLINE":stations?`${stations} STATION${stations>1?"S":""} ON SCANNER`:"NO STATIONS IN RANGE"}`;
    el.classList.toggle("danger",hs.length>0||shipSys.hull<35);
  }

  /* ---------- exploration scanner ---------- */
  const scanning=()=>scanner.on&&!scanner.docked&&scanner.battery>0&&!state.dead;
  function toggleScanner(){
    if(state.flying){
      scanner.docked=!scanner.docked;
      if(scanner.docked){scanner.contacts=[];toast(`SCANNER DOCKED — CHARGING (${Math.round(scanner.battery)}%)`);}
      else if(scanner.battery<=0){scanner.docked=true;toast("SCANNER EMPTY — LEAVE IT DOCKED TO CHARGE");}
      else{scanner.on=true;toast(`SCANNER UNDOCKED — ACTIVE SCAN · ${Math.round(scanner.battery)}%`);}
      return;
    }
    if(scanner.battery<=0){toast("SCANNER BATTERY EMPTY — RECHARGE IT IN THE RANGER'S DOCK");return;}
    scanner.on=!scanner.on;
    if(!scanner.on)scanner.contacts=[];
    toast(scanner.on?`SCANNER ACTIVE — BATTERY ${Math.round(scanner.battery)}%`:"SCANNER OFF — BATTERY PRESERVED");
  }
  function gatherContacts(){
    const pos=activePos(),R=state.flying?SCANNER.rangeShip:SCANNER.rangeFoot,out=[];
    let newly=null;
    for(const poi of pois){
      const d=V3.Distance(pos,poi.pos);if(d>R)continue;
      let known=state.discoveredPois.has(poi.id);
      if(!known&&d<R*SCANNER.identify){state.discoveredPois.add(poi.id);known=true;newly=poi;}
      out.push({kind:known?poi.kind:"unknown",name:known?poi.name:"UNKNOWN SIGNAL",x:poi.pos.x,z:poi.pos.z,d,looted:isLooted(poi)});
    }
    const mins=[];
    resources.forEach(o=>{if(!o.metadata?.collectible||o.isDisposed())return;const d=V3.Distance(pos,o.position);if(d<320)mins.push({kind:"mineral",name:currentPlanet.mineralName.toUpperCase(),x:o.position.x,z:o.position.z,d,looted:false});});
    mins.sort((a,b)=>a.d-b.d);out.push(...mins.slice(0,5));
    monsters.forEach(m=>{if(m.dead||m.cfg.kind!=="raider")return;const d=V3.Distance(pos,m.root.position);if(d<R)out.push({kind:"hostile",name:m.cfg.name.toUpperCase(),x:m.root.position.x,z:m.root.position.z,d,looted:false});});
    if(newly&&time-lastIdentToast>4){lastIdentToast=time;toast(`SCANNER — ${POI_KINDS[newly.kind].label} IDENTIFIED: ${newly.name}`);}
    return out.sort((a,b)=>a.d-b.d).slice(0,24);
  }
  function updateScanner(dt){
    if(state.flying&&scanner.docked)scanner.battery=Math.min(100,scanner.battery+SCANNER.charge*(0.3+0.7*env.solar)*dt);
    if(scanning()){
      scanner.battery=Math.max(0,scanner.battery-(state.flying?SCANNER.drainShip:SCANNER.drainFoot)*dt);
      warnOnce("scan20",scanner.battery<20,"SCANNER BATTERY 20% — RECHARGE IN THE RANGER'S DOCK");
      if(scanner.battery<=0){scanner.on=false;scanner.contacts=[];toast("SCANNER BATTERY DEPLETED — DETECTION OFFLINE UNTIL RECHARGED IN THE RANGER");}
    }
    scanner.t-=dt;
    if(scanner.t<=0){scanner.t=0.4;scanner.contacts=scanning()?gatherContacts():[];}
    drawScanStrip();
    if(time-scanner.uiT>0.25){scanner.uiT=time;updateScannerPanel();}
  }
  function scannerModeText(){
    if(scanner.docked)return state.flying?(scanner.battery>=99.5?"DOCKED · FULL":"DOCKED · CHARGING"):"DOCKED";
    if(scanner.battery<=0)return "DEPLETED";
    return scanner.on?"ACTIVE":"OFF";
  }
  function drawPoiIcon(ctx,kind,x,y,s,alpha=1){
    const col=(POI_KINDS[kind]||POI_KINDS.unknown).color;
    ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.fillStyle=col;ctx.strokeStyle=col;ctx.lineWidth=Math.max(1.2,s*0.24);ctx.lineJoin="round";
    ctx.beginPath();
    if(kind==="wreck"){ctx.moveTo(0,-s);ctx.lineTo(s*0.85,s*0.75);ctx.lineTo(-s*0.85,s*0.75);ctx.closePath();ctx.stroke();ctx.beginPath();ctx.moveTo(-s,-s*0.3);ctx.lineTo(s,s*0.9);ctx.stroke();}
    else if(kind==="cargo"){ctx.rect(-s*0.72,-s*0.72,s*1.44,s*1.44);ctx.fill();ctx.strokeStyle="rgba(6,16,20,.85)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-s*0.72,0);ctx.lineTo(s*0.72,0);ctx.stroke();}
    else if(kind==="facility"){ctx.moveTo(-s*0.85,s*0.8);ctx.lineTo(-s*0.85,-s*0.1);ctx.lineTo(0,-s*0.9);ctx.lineTo(s*0.85,-s*0.1);ctx.lineTo(s*0.85,s*0.8);ctx.closePath();ctx.stroke();}
    else if(kind==="research"){ctx.moveTo(-s*0.35,-s*0.9);ctx.lineTo(-s*0.35,-s*0.15);ctx.lineTo(-s*0.85,s*0.85);ctx.lineTo(s*0.85,s*0.85);ctx.lineTo(s*0.35,-s*0.15);ctx.lineTo(s*0.35,-s*0.9);ctx.closePath();ctx.stroke();}
    else if(kind==="fuel"){ctx.moveTo(0,-s);ctx.bezierCurveTo(s*0.95,-s*0.05,s*0.75,s*0.9,0,s*0.9);ctx.bezierCurveTo(-s*0.75,s*0.9,-s*0.95,-s*0.05,0,-s);ctx.fill();}
    else if(kind==="ruin"){ctx.moveTo(0,-s);ctx.lineTo(s*0.65,0);ctx.lineTo(0,s);ctx.lineTo(-s*0.65,0);ctx.closePath();ctx.stroke();ctx.beginPath();ctx.arc(0,0,s*0.26,0,Math.PI*2);ctx.fill();}
    else if(kind==="cave"){ctx.arc(0,s*0.25,s*0.82,Math.PI,0,false);ctx.lineTo(s*0.82,s*0.78);ctx.lineTo(-s*0.82,s*0.78);ctx.closePath();ctx.stroke();ctx.beginPath();ctx.arc(0,s*0.35,s*0.34,Math.PI,0,false);ctx.fill();}
    else if(kind==="mining"){ctx.rect(-s*0.75,-s*0.6,s*1.5,s*1.2);ctx.stroke();ctx.beginPath();ctx.moveTo(-s*0.75,-s*0.6);ctx.lineTo(s*0.75,s*0.6);ctx.moveTo(s*0.75,-s*0.6);ctx.lineTo(-s*0.75,s*0.6);ctx.stroke();}
    else if(kind==="settlement"){ctx.arc(0,s*0.25,s*0.78,Math.PI,0,false);ctx.lineTo(s*0.78,s*0.75);ctx.lineTo(-s*0.78,s*0.75);ctx.closePath();ctx.fill();ctx.fillStyle="rgba(6,16,20,.85)";ctx.fillRect(-s*0.18,s*0.25,s*0.36,s*0.5);}
    else if(kind==="landmark"){ctx.moveTo(0,-s);ctx.lineTo(s*0.28,-s*0.28);ctx.lineTo(s,0);ctx.lineTo(s*0.28,s*0.28);ctx.lineTo(0,s);ctx.lineTo(-s*0.28,s*0.28);ctx.lineTo(-s,0);ctx.lineTo(-s*0.28,-s*0.28);ctx.closePath();ctx.fill();}
    else if(kind==="station"){for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;ctx.lineTo(Math.cos(a)*s,Math.sin(a)*s);}ctx.closePath();ctx.stroke();ctx.beginPath();ctx.arc(0,0,s*0.28,0,Math.PI*2);ctx.fill();}
    else if(kind==="mineral"){ctx.moveTo(0,-s*0.7);ctx.lineTo(s*0.55,0);ctx.lineTo(0,s*0.7);ctx.lineTo(-s*0.55,0);ctx.closePath();ctx.fill();}
    else if(kind==="hostile"){ctx.moveTo(-s*0.9,-s*0.6);ctx.lineTo(s*0.9,-s*0.6);ctx.lineTo(0,s*0.85);ctx.closePath();ctx.fill();}
    else{ctx.arc(0,0,s*0.85,0,Math.PI*2);ctx.stroke();ctx.font=`600 ${Math.round(s*1.25)}px 'IBM Plex Mono',monospace`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("?",0,s*0.1);}
    ctx.restore();
  }
  // Discovered sites (and live scanner contacts) on the minimap / cockpit radar. pt(wx,wz,clamp) → [x,y,inside]
  function drawPoisOnRadar(ctx,pt,s){
    const seen=new Set();
    scanner.contacts.forEach(c=>{if(c.kind==="mineral")return;const [x,y,ok]=pt(c.x,c.z,c.kind!=="unknown");if(ok||c.kind!=="unknown")drawPoiIcon(ctx,c.kind,x,y,s,c.looted?0.35:1);seen.add(c.x+","+c.z);});
    pois.forEach(poi=>{
      if(!state.discoveredPois.has(poi.id)||seen.has(poi.pos.x+","+poi.pos.z))return;
      const [x,y,ok]=pt(poi.pos.x,poi.pos.z);if(ok)drawPoiIcon(ctx,poi.kind,x,y,s*0.85,isLooted(poi)?0.3:0.75);
    });
  }
  function drawPoisOnMap(ctx,toPx){
    pois.forEach(poi=>{
      if(poi.space||!state.discoveredPois.has(poi.id))return;
      const [x,y]=toPx(poi.pos.x,poi.pos.z);drawPoiIcon(ctx,poi.kind,x,y,5.5,isLooted(poi)?0.4:1);
    });
  }
  const scanStrip={cv:null,ctx:null};
  function drawScanStrip(){
    const cv=scanStrip.cv||(scanStrip.cv=$("scanStrip"));if(!cv||!camera)return;
    const ctx=scanStrip.ctx||(scanStrip.ctx=cv.getContext("2d"));
    const dpr=Math.min(2,window.devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;
    if(!W||!H)return;
    if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    const bat=scanner.battery,mode=scannerModeText(),live=scanning();
    const batCol=bat<20?"#ef7a5f":bat<40?"#e6b35a":"#9fe8d6";
    // battery block
    ctx.font="500 8px 'IBM Plex Mono',monospace";ctx.textAlign="left";ctx.textBaseline="alphabetic";
    ctx.fillStyle="rgba(214,232,226,0.62)";ctx.fillText("SCANNER",12,15);
    ctx.fillStyle=live?"#9fe8d6":mode==="DEPLETED"?"#ef7a5f":"rgba(214,232,226,0.55)";ctx.fillText(mode,12,47);
    ctx.font="600 17px 'Barlow Condensed',sans-serif";ctx.fillStyle=batCol;ctx.fillText(`${Math.round(bat)}%`,12,35);
    ctx.fillStyle="rgba(255,255,255,0.08)";ctx.fillRect(52,27,56,4);ctx.fillStyle=batCol;ctx.fillRect(52,27,56*bat/100,4);
    ctx.fillStyle="rgba(255,255,255,0.12)";ctx.fillRect(120,8,1,H-16);
    const x0=134,x1=W-12,mid=(x0+x1)/2,half=(x1-x0)/2,fov=SCANNER.fov,vy=viewYaw();
    if(!live){
      ctx.font="500 9px 'IBM Plex Mono',monospace";ctx.textAlign="center";ctx.fillStyle="rgba(214,232,226,0.6)";
      const msg=scanner.docked?(state.flying?"SCANNER DOCKED IN THE RANGER — CHARGING · [N] UNDOCK":"SCANNER DOCKED"):
        bat<=0?"BATTERY DEPLETED — RECHARGE IN THE RANGER'S DOCK":"SCANNER OFF · PRESS [N] TO SCAN";
      ctx.fillText(msg,mid,H/2+3);return;
    }
    // bearing tape
    ctx.strokeStyle="rgba(214,232,226,0.18)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0,30);ctx.lineTo(x1,30);ctx.stroke();
    ctx.font="600 9px 'IBM Plex Mono',monospace";ctx.textAlign="center";
    for(let deg=0;deg<360;deg+=15){
      const b=deg*Math.PI/180,abs=Math.PI-b; // compass bearing (0 = north = -Z) → world yaw
      const rel=angleDelta(vy,abs);if(Math.abs(rel)>fov)continue;
      const x=mid+rel/fov*half,major=deg%45===0;
      ctx.strokeStyle=`rgba(214,232,226,${major?0.4:0.18})`;ctx.beginPath();ctx.moveTo(x,30);ctx.lineTo(x,major?24:27);ctx.stroke();
      if(deg%90===0){ctx.fillStyle="rgba(214,232,226,0.7)";ctx.fillText(COMPASS[deg/45],x,13);}
    }
    ctx.fillStyle="#e9f3ef";ctx.beginPath();ctx.moveTo(mid,31);ctx.lineTo(mid-4,37);ctx.lineTo(mid+4,37);ctx.closePath();ctx.fill();
    // contacts (nearest drawn last = on top); labels for the 6 nearest
    const cs=scanner.contacts,pos=activePos(),labelXs=[];
    cs.slice(0,6).forEach(c=>{const rel=angleDelta(vy,Math.atan2(c.x-pos.x,c.z-pos.z));if(Math.abs(rel)<=fov){const x=mid+rel/fov*half;if(labelXs.every(l=>Math.abs(l-x)>38))labelXs.push(x);}});
    for(let i=cs.length-1;i>=0;i--){
      const c=cs[i],rel=angleDelta(vy,Math.atan2(c.x-pos.x,c.z-pos.z)),edge=Math.abs(rel)>fov;
      const x=edge?(rel<0?x0+6:x1-6):mid+rel/fov*half,a=c.looted?0.35:edge?0.55:1;
      drawPoiIcon(ctx,c.kind,x,22,c.kind==="mineral"?4:5.5,a);
      if(edge){ctx.fillStyle=`rgba(214,232,226,${a})`;ctx.font="600 8px 'IBM Plex Mono',monospace";ctx.fillText(rel<0?"◂":"▸",rel<0?x+9:x-9,25);}
      if(i<6&&!edge&&labelXs.includes(x)){ctx.globalAlpha=a;ctx.fillStyle="rgba(226,240,235,0.85)";ctx.font="500 8px 'IBM Plex Mono',monospace";ctx.fillText(fmtDist(c.d),x,49);ctx.globalAlpha=1;}
    }
  }
  function updateScannerPanel(){
    const list=$("scanList");if(!list)return;
    $("scanBattBar").style.width=scanner.battery+"%";$("scanBattBar").className=scanner.battery<20?"scanc low":"scanc";
    $("scanBattV").textContent=Math.round(scanner.battery);
    $("scanMode").textContent=`${scannerModeText()} · [N] ${state.flying?"DOCK / UNDOCK":"ON / OFF"}`;
    const pos=activePos(),vy=viewYaw();
    const rows=scanner.contacts.filter(c=>c.kind!=="mineral").slice(0,4).map(c=>{
      const k=POI_KINDS[c.kind]||POI_KINDS.unknown,rel=angleDelta(vy,Math.atan2(c.x-pos.x,c.z-pos.z));
      return `<li class="${c.looted?"done":""}"><span class="sg" style="color:${k.color}">${k.glyph}</span><b>${c.name}</b><i style="transform:rotate(${rel.toFixed(2)}rad)">▲</i><em>${fmtDist(c.d)}</em></li>`;
    });
    const html=rows.length?rows.join(""):`<li class="none">${scanning()?"No signals in range":"Scanner offline"}</li>`;
    if(list.innerHTML!==html)list.innerHTML=html;
  }

  /* ---------- frame hook ---------- */
  function updateExpedition(dt){
    if(!playerRoot||!PM)return;
    updateShipSystems(dt);
    updatePOIs(dt);
    updateCargoDrops(dt);
    updateSpaceThreats(dt);
    updateRaiders(dt);
    updateEnemyShots(dt);
    updateScanner(dt);
    updateSpaceAlert(dt);
    updateFacility(dt);
    updateInventoryHUD(dt);
    updateCartography(dt);
    updateEnvironment(dt);
    updateTouch(dt);
    updateTravel(dt);
  }
  window.addEventListener("keydown",e=>{
    if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"))return;
    if(e.repeat||state.paused||state.dead)return;
    if(e.code==="KeyN"&&!gear.binoOn)toggleScanner();
    if(e.code==="KeyK")openPanel("ship");
    if(e.code==="KeyG"&&state.flying)tryStationDock();
  });

  /* ---------- extra alien species: chargers, acid spitters and wasp swarms on every world ---------- */
  const EE_BASE=QS_BASE+"easy_enemies_pack/";
  const SPIDER_ANIMS={idle:"Idle",walk:"Walk",run:"Walk",attack:"Attack",death:"Death",jump:"Jump"};
  const DINO_ANIMS={idle:"Idle",walk:"Walk",run:"Run",attack:"Attack",death:"Death",jump:"Jump"};
  const WASP_ANIMS={idle:"Flying",walk:"Flying",run:"Flying",attack:"Attack",death:"Death"};
  const EXTRA_SPECIES={
    lysara:[
      {kind:"ground",behavior:"charger",name:"Thornhorn Charger",url:DINO_BASE+"Triceratops.glb",height:2.5,yaw:0,tint:"#7d8f4e",hp:220,speed:6.5,damage:22,mass:420,radius:1.7,aggro:48,leap:false,weight:0.14,anims:DINO_ANIMS},
      {kind:"ground",behavior:"spitter",name:"Acid Weaver",url:EE_BASE+"Spider.glb",height:1.2,yaw:0,tint:"#9ad04a",hp:60,speed:6,damage:9,mass:60,radius:1.1,aggro:42,leap:false,weight:0.2,shot:"#b6ff4a",anims:SPIDER_ANIMS},
      {kind:"flyer",behavior:"swarm",group:3,name:"Needle Wasp",url:EE_BASE+"Wasp.glb",height:0.9,yaw:0,tint:"#d8c25a",hp:22,speed:11,damage:5,mass:8,radius:0.6,aggro:55,hover:3,weight:0.14,anims:WASP_ANIMS}
    ],
    ignis:[
      {kind:"ground",behavior:"charger",name:"Pyre Tyrant",url:DINO_BASE+"Trex.glb",height:3.6,yaw:0,tint:"#a2452a",hp:300,speed:6,damage:26,mass:700,radius:2,aggro:52,leap:false,weight:0.12,anims:DINO_ANIMS},
      {kind:"ground",behavior:"spitter",name:"Magma Mite",url:EE_BASE+"Spider.glb",height:1.2,yaw:0,tint:"#ff7a2a",hp:65,speed:6,damage:11,mass:60,radius:1.1,aggro:42,leap:false,weight:0.2,shot:"#ff8a2a",anims:SPIDER_ANIMS},
      {kind:"flyer",behavior:"swarm",group:3,name:"Ember Wasp",url:EE_BASE+"Wasp.glb",height:0.9,yaw:0,tint:"#ff6a3a",hp:24,speed:11.5,damage:6,mass:8,radius:0.6,aggro:55,hover:3,weight:0.14,anims:WASP_ANIMS}
    ],
    glacies:[
      {kind:"ground",behavior:"charger",name:"Rimeback Charger",url:DINO_BASE+"Stegosaurus.glb",height:2.6,yaw:0,tint:"#b9d4e6",hp:240,speed:7,damage:20,mass:450,radius:1.8,aggro:48,leap:false,weight:0.14,anims:DINO_ANIMS},
      {kind:"ground",behavior:"spitter",name:"Frost Weaver",url:EE_BASE+"Spider.glb",height:1.2,yaw:0,tint:"#9fdcff",hp:55,speed:6.5,damage:9,mass:60,radius:1.1,aggro:42,leap:false,weight:0.2,shot:"#9ff0ff",anims:SPIDER_ANIMS},
      {kind:"flyer",behavior:"swarm",group:4,name:"Hail Wasp",url:EE_BASE+"Wasp.glb",height:0.85,yaw:0,tint:"#cfe8ff",hp:20,speed:12,damage:5,mass:8,radius:0.6,aggro:55,hover:3,weight:0.14,anims:WASP_ANIMS}
    ],
    sahar:[
      {kind:"ground",behavior:"charger",name:"Sandhorn Charger",url:DINO_BASE+"Triceratops.glb",height:2.5,yaw:0,tint:"#c49456",hp:235,speed:6.8,damage:23,mass:440,radius:1.7,aggro:50,leap:false,weight:0.14,anims:DINO_ANIMS},
      {kind:"ground",behavior:"spitter",name:"Dune Scorpion",url:EE_BASE+"Spider.glb",height:1.2,yaw:0,tint:"#d9a354",hp:68,speed:6.6,damage:11,mass:62,radius:1.1,aggro:44,leap:false,weight:0.2,shot:"#ffd166",anims:SPIDER_ANIMS}
    ],
    kora:[
      {kind:"ground",behavior:"spitter",name:"Caustic Weaver",url:EE_BASE+"Spider.glb",height:1.25,yaw:0,tint:"#b2d945",hp:78,speed:6.2,damage:13,mass:68,radius:1.1,aggro:46,leap:false,weight:0.24,shot:"#c8ff3d",anims:SPIDER_ANIMS},
      {kind:"flyer",behavior:"swarm",group:3,name:"Sulfur Wasp",url:EE_BASE+"Wasp.glb",height:0.95,yaw:0,tint:"#a6cc3b",hp:28,speed:11.2,damage:7,mass:9,radius:0.6,aggro:55,hover:3,weight:0.16,anims:WASP_ANIMS}
    ],
    vespa:[
      {kind:"ground",behavior:"spitter",name:"Crater Skitter",url:EE_BASE+"Spider.glb",height:1.15,yaw:0,tint:"#8c929e",hp:62,speed:7.2,damage:10,mass:52,radius:1.05,aggro:46,leap:false,weight:0.22,shot:"#a8d5ff",anims:SPIDER_ANIMS}
    ],
    aether:[
      {kind:"ground",behavior:"charger",name:"Amethyst Charger",url:DINO_BASE+"Triceratops.glb",height:2.6,yaw:0,tint:"#9a6bd4",hp:250,speed:7.0,damage:24,mass:430,radius:1.7,aggro:50,leap:false,weight:0.14,anims:DINO_ANIMS},
      {kind:"flyer",behavior:"swarm",group:3,name:"Spore Wasp",url:EE_BASE+"Wasp.glb",height:0.9,yaw:0,tint:"#e39eff",hp:30,speed:11.8,damage:7,mass:8,radius:0.6,aggro:56,hover:3.2,weight:0.16,anims:WASP_ANIMS}
    ],
    boreas:[
      {kind:"ground",behavior:"charger",name:"Cobalt Plateback",url:DINO_BASE+"Stegosaurus.glb",height:2.7,yaw:0,tint:"#7cb1e0",hp:260,speed:6.8,damage:24,mass:470,radius:1.8,aggro:50,leap:false,weight:0.14,anims:DINO_ANIMS},
      {kind:"ground",behavior:"spitter",name:"Glacial Weaver",url:EE_BASE+"Spider.glb",height:1.2,yaw:0,tint:"#8fd9ff",hp:72,speed:6.8,damage:12,mass:60,radius:1.1,aggro:44,leap:false,weight:0.2,shot:"#8cf2ff",anims:SPIDER_ANIMS}
    ],
    obsidian:[
      {kind:"ground",behavior:"charger",name:"Obsidian Tyrant",url:DINO_BASE+"Trex.glb",height:3.7,yaw:0,tint:"#3a4257",hp:340,speed:6.2,damage:28,mass:740,radius:2.0,aggro:54,leap:false,weight:0.14,anims:DINO_ANIMS},
      {kind:"flyer",behavior:"swarm",group:3,name:"Arc Wasp",url:EE_BASE+"Wasp.glb",height:0.95,yaw:0,tint:"#7ac6ff",hp:34,speed:12.4,damage:8,mass:9,radius:0.6,aggro:58,hover:3,weight:0.16,anims:WASP_ANIMS}
    ]
  };
  PLANETS.forEach(p=>{
    p.monsters[0].weight=0.32;p.monsters[1].weight=0.2;
    p.monsters.push(...EXTRA_SPECIES[p.id]);
  });

  /* ======================================================================
     INVENTORY — slot-based exosuit storage + Ranger cargo hold
       · Every item has a definition: category, rarity, stack size, short code, description.
       · The suit has SUIT_SLOTS slots; each slot holds one stack (e.g. 50 Ferrite Dust).
       · The Ranger's hold (HOLD_SLOTS) is reachable at the ship; it is NOT halved on death.
       · giveItem() is the single entry point for anything entering storage: mining, harvesting,
         pickups, crafting, loot and salvage. Overflow goes to the hold when you're at/in the ship,
         otherwise it stays where it was (loot stays in the container, pickups stay on the ground).
     ====================================================================== */
  const SUIT_SLOTS=24,HOLD_SLOTS=40;
  const ITEM_CATS={
    resource:{label:"RESOURCES",color:"#9fd6c8"},consumable:{label:"CONSUMABLES",color:"#e0a6a0"},
    ammo:{label:"AMMUNITION",color:"#7fe3ff"},ship:{label:"SHIP PARTS",color:"#e6c38a"},rare:{label:"RARE",color:"#c6a8ff"}
  };
  const ITEM_DEFS={
    "Ferrite Dust":{cat:"resource",code:"Fe",rarity:"common",stack:50},
    "Carbon":{cat:"resource",code:"C",rarity:"common",stack:50},
    "Bio-Gel":{cat:"resource",code:"Bg",rarity:"uncommon",stack:20},
    "Energy Cells":{cat:"ammo",code:"Ec",rarity:"common",stack:200},
    "Med Injector":{cat:"consumable",code:"Mi",rarity:"common",stack:5,key:"Z"},
    "O₂ Canister":{cat:"consumable",code:"O₂",rarity:"common",stack:5,key:"X"},
    "Thermal Gel":{cat:"consumable",code:"Tg",rarity:"common",stack:5,key:"V"},
    "Fuel Cell":{cat:"ship",code:"Fc",rarity:"uncommon",stack:4},
    "Hull Plating":{cat:"ship",code:"Hp",rarity:"uncommon",stack:10},
    "Repair Kit":{cat:"ship",code:"Rk",rarity:"uncommon",stack:3},
    "Weapon Mod":{cat:"rare",code:"Wm",rarity:"rare",stack:5},
    "Quantum Core":{cat:"rare",code:"Qc",rarity:"exotic",stack:3}
  };
  const CAT_ORDER=["resource","ammo","consumable","ship","rare"];
  const itemDef=n=>ITEM_DEFS[n]||{cat:"resource",code:n.slice(0,2),rarity:"common",stack:99};
  const stackOf=n=>itemDef(n).stack;
  state.cargo={"Quantum Core":1}; // starter hyperdrive core loaded in the Ranger hold
  const invUI={view:"suit",tab:"all",sel:null};

  function slotsUsed(store){let n=0;for(const k in store)if(store[k]>0)n+=Math.ceil(store[k]/stackOf(k));return n;}
  // How many units of `name` still fit (top up the open stack, then fill free slots)
  function roomFor(store,cap,name){
    const st=stackOf(name),have=store[name]||0,partial=have%st?st-have%st:0;
    return partial+Math.max(0,cap-slotsUsed(store))*st;
  }
  function addTo(store,cap,name,qty){const n=Math.max(0,Math.min(qty,roomFor(store,cap,name)));if(n>0)store[name]=(store[name]||0)+n;return n;}
  // Returns {got, toHold, left}. `left` is what did not fit anywhere (caller decides what happens to it).
  function giveItem(name,qty,{quiet=false,hold=atShip()}={}){
    const got=addTo(state.inventory,SUIT_SLOTS,name,qty);
    const toHold=got<qty&&hold?addTo(state.cargo,shipHoldSlots(),name,qty-got):0;
    const left=qty-got-toHold;
    if(!quiet){
      if(got+toHold>0)toast(`+${got+toHold} ${name.toUpperCase()}${toHold?` (${toHold} TO RANGER HOLD)`:""} · ${state.inventory[name]||0} CARRIED`);
      if(left>0)toast(`EXOSUIT STORAGE FULL — ${left} ${name.toUpperCase()} LEFT BEHIND · STORE ITEMS IN THE RANGER HOLD`);
    }
    if(left>0)invFullFlash();
    return {got,toHold,left};
  }
  let invFullT=-99;
  function invFullFlash(){invFullT=time;}
  const suitFull=()=>slotsUsed(state.inventory)>=SUIT_SLOTS;

  /* ---------- actions ---------- */
  function dropItem(name,qty){
    if(state.flying||state.dead){toast("ITEMS CAN ONLY BE DROPPED ON FOOT");return;}
    const n=Math.min(qty,state.inventory[name]||0);if(n<=0)return;
    state.inventory[name]-=n;
    const f=new V3(Math.sin(camState.yaw),0,Math.cos(camState.yaw));
    const p=playerRoot.position.add(f.scale(2.2));p.y=walkHeight(p.x,p.z)+1;
    spawnPickup(name,p,n,8); // 8 s before the suit magnet will re-collect it
    toast(`DROPPED ${n} ${name.toUpperCase()}`);
  }
  function moveStack(name,toHold,qty=Infinity){
    if(!atShip()){toast("THE RANGER HOLD IS ONLY REACHABLE AT THE SHIP");return 0;}
    const from=toHold?state.inventory:state.cargo,to=toHold?state.cargo:state.inventory,cap=toHold?shipHoldSlots():SUIT_SLOTS;
    const n=addTo(to,cap,name,Math.min(qty,from[name]||0));
    from[name]-=n;
    if(n===0)toast(toHold?"RANGER HOLD FULL":"EXOSUIT STORAGE FULL");
    return n;
  }
  function storeAllResources(){
    let moved=0;
    Object.keys(state.inventory).forEach(k=>{if(itemDef(k).cat==="resource"&&state.inventory[k]>0)moved+=moveStack(k,true);});
    toast(moved?`${moved} RESOURCE UNITS STORED IN THE RANGER HOLD`:"NO RESOURCES TO STORE");
  }

  /* ---------- panel ---------- */
  function sortedItems(store){
    return Object.keys(store).filter(k=>store[k]>0)
      .sort((a,b)=>CAT_ORDER.indexOf(itemDef(a).cat)-CAT_ORDER.indexOf(itemDef(b).cat)||a.localeCompare(b));
  }
  function slotTiles(store,cap){
    const tiles=[];
    for(const name of sortedItems(store)){
      const d=itemDef(name);
      if(invUI.tab!=="all"&&d.cat!==invUI.tab)continue;
      let left=store[name];
      while(left>0){const n=Math.min(left,d.stack);left-=n;tiles.push({name,n,d,full:n===d.stack});}
    }
    let html=tiles.map(t=>`<button class="inv-slot c-${t.d.cat} r-${t.d.rarity}${invUI.sel===t.name?" sel":""}" data-inv-sel="${t.name}" title="${t.name}">
        <b>${t.d.code}</b><span class="${t.full?"full":""}">${t.n}</span><small>${t.name}</small>${t.d.key?`<kbd>${t.d.key}</kbd>`:""}</button>`).join("");
    if(invUI.tab==="all")for(let i=slotsUsed(store);i<cap;i++)html+=`<div class="inv-slot empty"></div>`;
    return html||`<div class="inv-none">Nothing in this category.</div>`;
  }
  function detailHTML(){
    const name=invUI.sel,suit=state.inventory[name]||0,hold=state.cargo[name]||0;
    if(!name||(suit+hold)<=0)return `<div class="inv-detail empty"><p class="sub">Select an item to inspect it.</p></div>`;
    const d=itemDef(name),cat=ITEM_CATS[d.cat],near=atShip(),inHold=invUI.view==="hold";
    const usable=!inHold&&!!CONSUMABLES[name]&&suit>0;
    const btn=(act,label,on=true)=>`<button data-inv-act="${act}" ${on?"":"disabled"}>${label}</button>`;
    return `<div class="inv-detail">
      <div class="inv-detail-head"><span class="inv-code c-${d.cat} r-${d.rarity}">${d.code}</span>
        <div><b>${name}</b><small><em class="rar r-${d.rarity}">${d.rarity.toUpperCase()}</em> · <span style="color:${cat.color}">${cat.label}</span> · STACK ${d.stack}</small></div></div>
      <p class="sub">${ITEM_INFO[name]||""}</p>
      <div class="inv-qty"><span>SUIT <b>${suit}</b></span><span>RANGER HOLD <b>${near?hold:"—"}</b></span>${d.key?`<span>QUICK-USE <kbd>${d.key}</kbd></span>`:""}</div>
      <div class="inv-actions">
        ${inHold?`${btn("take1","TAKE 1",hold>0)}${btn("takeall","TAKE ALL",hold>0)}`
          :`${CONSUMABLES[name]?btn("use","USE",usable):""}${btn("drop1","DROP 1",suit>0&&!state.flying)}${btn("dropall","DROP ALL",suit>0&&!state.flying)}${near?btn("store","STORE IN HOLD",suit>0):""}`}
      </div></div>`;
  }
  function inventoryPanelHTML(){
    const near=atShip();
    if(!near&&invUI.view==="hold")invUI.view="suit";
    const hold=invUI.view==="hold",store=hold?state.cargo:state.inventory,cap=hold?shipHoldSlots():SUIT_SLOTS,used=slotsUsed(store);
    if(invUI.sel&&!((state.inventory[invUI.sel]||0)+(state.cargo[invUI.sel]||0)))invUI.sel=null;
    const pct=Math.round(used/cap*100);
    const tabs=["all",...CAT_ORDER].map(t=>`<button data-inv-tab="${t}" class="${invUI.tab===t?"active":""}">${t==="all"?"ALL":ITEM_CATS[t].label}</button>`).join("");
    return `<div class="eyebrow">${hold?"RANGER SURVEYOR / CARGO HOLD":"EXOSUIT STORAGE"} <span>${used} / ${cap} SLOTS</span></div>
      <h2>${hold?"RANGER HOLD":"INVENTORY"}</h2>
      <div class="inv-cap ${pct>=100?"crit":pct>=80?"warn":""}"><i style="width:${Math.min(100,pct)}%"></i></div>
      <div class="inv-views">
        <button data-inv-view="suit" class="${hold?"":"active"}">EXOSUIT · ${slotsUsed(state.inventory)}/${SUIT_SLOTS}</button>
        <button data-inv-view="hold" class="${hold?"active":""}" ${near?"":"disabled"} title="${near?"":"Return to the ship to open its hold"}">CARGO HOLD · ${slotsUsed(state.cargo)}/${shipHoldSlots()}${near?"":" · AT SHIP"}</button>
        ${hold?`<button data-inv-act="storeres" class="inv-bulk">STORE ALL RESOURCES</button>`:""}
      </div>
      <div class="inv-tabs">${tabs}</div>
      <div class="inv-grid">${slotTiles(store,cap)}</div>
      ${detailHTML()}
      <p class="sub inv-foot">Each slot holds one stack. Overflow goes to the Ranger hold while you're at the ship. Hold contents are safe if your exosuit fails; suit resources are halved.</p>`;
  }
  function bindInventoryPanel(modal){
    const re=()=>openPanel("inventory");
    modal.querySelectorAll("[data-inv-sel]").forEach(b=>b.onclick=()=>{invUI.sel=b.dataset.invSel;re();});
    modal.querySelectorAll("[data-inv-tab]").forEach(b=>b.onclick=()=>{invUI.tab=b.dataset.invTab;re();});
    modal.querySelectorAll("[data-inv-view]").forEach(b=>b.onclick=()=>{invUI.view=b.dataset.invView;invUI.sel=null;re();});
    modal.querySelectorAll("[data-inv-act]").forEach(b=>b.onclick=()=>{
      const n=invUI.sel,a=b.dataset.invAct;
      if(a==="use")useItem(n);
      else if(a==="drop1")dropItem(n,1);
      else if(a==="dropall")dropItem(n,state.inventory[n]||0);
      else if(a==="store"){const m=moveStack(n,true);if(m)toast(`${m} ${n.toUpperCase()} STORED IN THE RANGER HOLD`);}
      else if(a==="take1")moveStack(n,false,1);
      else if(a==="takeall"){const m=moveStack(n,false);if(m)toast(`${m} ${n.toUpperCase()} MOVED TO EXOSUIT`);}
      else if(a==="storeres")storeAllResources();
      re();
    });
  }
  // Small HUD readout of suit capacity next to the quick-nav (flashes when something didn't fit)
  let invHudT=0;
  function updateInventoryHUD(dt){
    invHudT-=dt;if(invHudT>0)return;invHudT=0.3;
    const el=$("invCap");if(!el)return;
    const used=slotsUsed(state.inventory);
    const txt=`${used}/${SUIT_SLOTS}`;if(el.textContent!==txt)el.textContent=txt;
    el.parentElement.classList.toggle("full",used>=SUIT_SLOTS||time-invFullT<3);
  }

  /* ======================================================================
     CARTOGRAPHY — the surface map
       · Zoom (wheel / + −) and pan (drag), FIT and FOLLOW modes.
       · Sharp 512 px hillshaded terrain, built a few rows per frame in the background.
       · Region overlay (plains / hills / plateaus / mountains / valleys) with named regions.
       · Fog of war: the map is uncharted until you walk or fly over it (radius grows with altitude).
       · Click = GPS waypoint (snaps to a site, marker or the ship under the cursor),
         right-click = drop / remove a named marker (shown on the radar and GPS too).
       · Breadcrumb trail, scale bar, cursor readout (coords, region, elevation),
         survey progress and a list of every known site with distance and loot status.
     ====================================================================== */
  const CART={hiRes:512,regRes:128,fogRes:128,zoomMax:7,revealFoot:170,revealFly:260,revealMax:720,trailStep:30,trailMax:600,markerMax:12};
  const SECTOR_GRID=8, SECTOR_SIZE=WORLD_SIZE/SECTOR_GRID, SECTOR_COLS="ABCDEFGH";
  const REGION_TINT={plains:"#d7e59a",hills:"#93cf86",plateau:"#e3b466",mountain:"#d4d8e8",valley:"#6cb6e6"};
  const MARKER_COLORS=["#ff6fa8","#ffd36a","#8dff9e","#b59bff","#ff9e5c","#f4f4f4"];
  const MAP_LAYERS=[["regions","REGIONS","#e3b466"],["sectors","SECTORS","#7fd4c8"],["contours","CONTOURS","#d4d8e8"],["sites","SITES","#ff8a5c"],["minerals","MINERALS",null],["life","LIFE","#ffe0a8"],
                    ["trail","TRAIL","#ffffff"],["markers","MARKERS","#ff6fa8"],["grid","GRID","#8fb5ad"]];
  const mapLayers={regions:true,sectors:true,contours:true,sites:true,minerals:true,life:true,trail:true,markers:true,grid:false};
  function sectorCoord(wx,wz){
    const c=clamp(Math.floor((wx+MAP_HALF)/SECTOR_SIZE),0,SECTOR_GRID-1);
    const r=clamp(Math.floor((wz+MAP_HALF)/SECTOR_SIZE),0,SECTOR_GRID-1);
    return {c,r,code:SECTOR_COLS[c]+(r+1)};
  }
  function sectorStats(p,c,r){
    const g=exploredGrid(p),R=CART.fogRes,per=R/SECTOR_GRID;
    let done=0,tot=0;
    const i0=Math.floor(c*per),i1=Math.floor((c+1)*per),j0=Math.floor(r*per),j1=Math.floor((r+1)*per);
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){tot++;if(g[j*R+i])done++;}
    const x0=-MAP_HALF+c*SECTOR_SIZE,z0=-MAP_HALF+r*SECTOR_SIZE,x1=x0+SECTOR_SIZE,z1=z0+SECTOR_SIZE;
    const cx=(x0+x1)/2,cz=(z0+z1)/2;
    let sitesAll=0,sitesKnown=0;
    for(const q of pois){
      if(q.space)continue;
      if(q.pos.x>=x0&&q.pos.x<x1&&q.pos.z>=z0&&q.pos.z<z1){sitesAll++;if(state.discoveredPois.has(q.id))sitesKnown++;}
    }
    return {code:SECTOR_COLS[c]+(r+1),region:REGION_PROFILES[p.id].names[regionAt(p,cx,cz)],pct:tot?done/tot*100:0,sitesAll,sitesKnown};
  }
  const mapView={zoom:2,cx:0,cz:0,follow:true,hover:null,drag:null,dirty:true,lastDraw:0,sideAt:0,planet:null};
  Object.assign(state,{explored:{},exploredCount:{},mapMarkers:{},mapTrail:{},markerSeq:0});
  const mapCache=new Map();
  const navPos=()=>fac.inside?fac.poi.pos:state.flying&&shipRoot?shipRoot.position:playerRoot.position;
  const cellOf=(w,res)=>Math.max(0,Math.min(res-1,Math.floor((w/MAP_HALF+1)*0.5*res)));
  const bearingTo=(dx,dz)=>Math.round((Math.atan2(dx,-dz)*180/Math.PI+360)%360);
  function mapData(p){
    let c=mapCache.get(p.id);
    if(!c){const cnt=document.createElement("canvas");cnt.width=cnt.height=CART.hiRes;c={regIds:new Uint8Array(CART.regRes*CART.regRes),regRow:0,reg:null,labels:[],hi:null,hiImg:null,hiRow:0,cnt,cntImg:cnt.getContext("2d").createImageData(CART.hiRes,CART.hiRes),prev:new Float32Array(CART.hiRes),fog:null,fogImg:null,fogDirty:true};mapCache.set(p.id,c);}
    return c;
  }
  const markersOf=p=>state.mapMarkers[p.id]||(state.mapMarkers[p.id]=[]);
  const trailOf=p=>state.mapTrail[p.id]||(state.mapTrail[p.id]=[]);
  function exploredGrid(p){return state.explored[p.id]||(state.explored[p.id]=new Uint8Array(CART.fogRes*CART.fogRes));}
  function isExplored(x,z,p=currentPlanet){return exploredGrid(p)[cellOf(z,CART.fogRes)*CART.fogRes+cellOf(x,CART.fogRes)]===1;}
  const exploredPct=p=>(state.exploredCount[p.id]||0)/(CART.fogRes*CART.fogRes)*100;

  /* ---------- exploration (fog of war + trail) ---------- */
  function revealAround(x,z,r){
    const p=currentPlanet,g=exploredGrid(p),R=CART.fogRes,cs=MAP_HALF*2/R;
    const c0=cellOf(x-r,R),c1=cellOf(x+r,R),r0=cellOf(z-r,R),r1=cellOf(z+r,R);let n=0;
    for(let j=r0;j<=r1;j++)for(let i=c0;i<=c1;i++){
      const idx=j*R+i;if(g[idx])continue;
      if(Math.hypot((i+0.5)*cs-MAP_HALF-x,(j+0.5)*cs-MAP_HALF-z)<=r){g[idx]=1;n++;}
    }
    if(n){mapData(p).fogDirty=true;state.exploredCount[p.id]=(state.exploredCount[p.id]||0)+n;mapView.dirty=true;}
  }
  let revealT=0;
  function updateCartography(dt){
    if(!playerRoot||!currentPlanet)return;
    mapBuildStep(openMapCanvasRef?9:2.5);
    revealT-=dt;if(revealT>0)return;revealT=0.25;
    const pos=navPos(),alt=Math.max(0,pos.y-heightAt(pos.x,pos.z));
    if(Math.abs(pos.x)<MAP_HALF&&Math.abs(pos.z)<MAP_HALF)
      revealAround(pos.x,pos.z,state.flying?Math.min(CART.revealMax,CART.revealFly+alt*0.9):CART.revealFoot);
    const tr=trailOf(currentPlanet),last=tr[tr.length-1];
    if(!last||Math.hypot(last.x-pos.x,last.z-pos.z)>CART.trailStep){
      // a gap > 400 m means a teleport / warp / crash: start a new segment instead of drawing a line across the map
      tr.push({x:pos.x,z:pos.z,brk:!!last&&Math.hypot(last.x-pos.x,last.z-pos.z)>400});
      if(tr.length>CART.trailMax)tr.shift();
      mapView.dirty=true;
    }
  }

  /* ---------- background layer builds (regions, then hi-res terrain) ---------- */
  function mapBuildStep(ms){
    const p=currentPlanet,c=mapData(p),t0=performance.now(),RR=CART.regRes,HR=CART.hiRes;
    if(c.regRow<RR){
      while(c.regRow<RR&&performance.now()-t0<ms){
        const j=c.regRow++,wz=((j+0.5)/RR*2-1)*MAP_HALF;
        for(let i=0;i<RR;i++){const wx=((i+0.5)/RR*2-1)*MAP_HALF;c.regIds[j*RR+i]=Math.hypot(wx,wz)<190?255:REGION_KEYS.indexOf(regionAt(p,wx,wz));}
      }
      if(c.regRow>=RR)finishRegions(p,c);
      return;
    }
    if(c.hiRow>=HR)return;
    if(!c.hi){c.hi=document.createElement("canvas");c.hi.width=c.hi.height=HR;c.hiImg=c.hi.getContext("2d").createImageData(HR,HR);}
    const base=BABYLON.Color3.FromHexString(p.ground),d=c.hiImg.data,cur=new Float32Array(HR);
    const lava=p.basin==="lava",ice=p.basin==="ice",lvl=p.basinLevel??(lava?-10.5:-9.5);
    while(c.hiRow<HR&&performance.now()-t0<ms){
      const py=c.hiRow++,wz=(py/(HR-1)*2-1)*MAP_HALF;
      for(let px=0;px<HR;px++){
        const wx=(px/(HR-1)*2-1)*MAP_HALF,h=p.heightFn(wx,wz);cur[px]=h;
        const hp=py&&px?c.prev[px-1]:h; // north-west neighbour → hillshade without a second height sample
        const shade=Math.max(0.45,Math.min(1.45,0.92+h*0.006+(hp-h)*0.063));
        let r=base.r*255*shade,g=base.g*255*shade,b=base.b*255*shade;
        if(lava&&h<lvl){r=245;g=88+Math.sin(wx*0.08)*20;b=24;}
        else if(p.basin==="acid"&&h<lvl){r=165;g=218+Math.sin(wx*0.09)*18;b=42;}
        else if(ice&&h<lvl){r=82;g=168;b=222;}
        const o=(py*HR+px)*4;d[o]=Math.min(255,r);d[o+1]=Math.min(255,g);d[o+2]=Math.min(255,b);d[o+3]=255;
        if(c.cntImg&&px>0&&py>0){
          const co=c.cntImg.data,st=12,b0=Math.floor(h/st),bx=Math.floor(hp/st),bz=Math.floor(c.prev[px]/st);
          if(b0!==bx||b0!==bz){co[o]=230;co[o+1]=245;co[o+2]=242;co[o+3]=Math.abs(b0*st)%48===0?140:72;}
        }
      }
      c.prev.set(cur);
    }
    if(c.hiRow>=HR){c.hi.getContext("2d").putImageData(c.hiImg,0,0);if(c.cnt&&c.cntImg){c.cnt.getContext("2d").putImageData(c.cntImg,0,0);c.cntImg=null;}c.hiImg=null;c.prev=null;mapView.dirty=true;}
  }
  function finishRegions(p,c){
    const RR=CART.regRes,ids=c.regIds,cv=document.createElement("canvas");cv.width=cv.height=RR;
    const ctx=cv.getContext("2d"),img=ctx.createImageData(RR,RR);
    const tint=REGION_KEYS.map(k=>BABYLON.Color3.FromHexString(k==="valley"&&p.basin==="lava"?"#ff6a3a":k==="valley"&&p.basin==="acid"?"#b6eb3c":k==="valley"&&p.basin==="ice"?"#9fe0ff":REGION_TINT[k]));
    for(let j=0;j<RR;j++)for(let i=0;i<RR;i++){
      const s=j*RR+i,id=ids[s],o=s*4,col=id===255?new BABYLON.Color3(0.43,0.95,1):tint[id]||tint[0];
      const edge=(i>0&&ids[s-1]!==id)||(j>0&&ids[s-RR]!==id)||(i<RR-1&&ids[s+1]!==id)||(j<RR-1&&ids[s+RR]!==id);
      img.data[o]=col.r*255;img.data[o+1]=col.g*255;img.data[o+2]=col.b*255;img.data[o+3]=edge?190:62;
    }
    ctx.putImageData(img,0,0);c.reg=cv;
    // Name each sizeable connected region at the cell nearest its centroid
    const seen=new Uint8Array(RR*RR),cs=MAP_HALF*2/RR,out=[];
    for(let s0=0;s0<RR*RR;s0++){
      if(seen[s0])continue;
      const id=ids[s0],stack=[s0],cells=[];seen[s0]=1;
      while(stack.length){
        const q=stack.pop();cells.push(q);const qi=q%RR,qj=(q/RR)|0;
        if(qi>0&&!seen[q-1]&&ids[q-1]===id){seen[q-1]=1;stack.push(q-1);}
        if(qi<RR-1&&!seen[q+1]&&ids[q+1]===id){seen[q+1]=1;stack.push(q+1);}
        if(qj>0&&!seen[q-RR]&&ids[q-RR]===id){seen[q-RR]=1;stack.push(q-RR);}
        if(qj<RR-1&&!seen[q+RR]&&ids[q+RR]===id){seen[q+RR]=1;stack.push(q+RR);}
      }
      if(cells.length<60&&id!==255)continue;
      let sx=0,sz=0;cells.forEach(q=>{sx+=q%RR;sz+=(q/RR)|0;});sx/=cells.length;sz/=cells.length;
      let best=cells[0],bd=1e9;cells.forEach(q=>{const dd=(q%RR-sx)**2+(((q/RR)|0)-sz)**2;if(dd<bd){bd=dd;best=q;}});
      out.push({x:(best%RR+0.5)*cs-MAP_HALF,z:(((best/RR)|0)+0.5)*cs-MAP_HALF,size:id===255?1e6:cells.length,
        name:id===255?"LANDING ZONE":REGION_PROFILES[p.id].names[REGION_KEYS[id]]});
    }
    c.labels=out.sort((a,b)=>b.size-a.size);mapView.dirty=true;
  }
  function fogCanvas(p,c){
    if(!c.fog){c.fog=document.createElement("canvas");c.fog.width=c.fog.height=CART.fogRes;c.fogImg=c.fog.getContext("2d").createImageData(CART.fogRes,CART.fogRes);c.fogDirty=true;}
    if(c.fogDirty){
      const g=exploredGrid(p),d=c.fogImg.data;
      for(let i=0;i<g.length;i++){const o=i*4;d[o]=4;d[o+1]=11;d[o+2]=15;d[o+3]=g[i]?0:226;}
      c.fog.getContext("2d").putImageData(c.fogImg,0,0);c.fogDirty=false;
      // soft, feathered edge: upscale with a blur once per change (not per frame)
      if(!c.fogHi){c.fogHi=document.createElement("canvas");c.fogHi.width=c.fogHi.height=512;}
      const fx=c.fogHi.getContext("2d");fx.clearRect(0,0,512,512);fx.filter="blur(6px)";fx.imageSmoothingEnabled=true;
      fx.drawImage(c.fog,-8,-8,528,528);fx.filter="none";
    }
    return c.fogHi||c.fog;
  }

  /* ---------- view ---------- */
  const mapK=S=>S/(MAP_HALF*2)*mapView.zoom;
  function clampView(){const he=MAP_HALF/mapView.zoom;mapView.cx=clamp(mapView.cx,-MAP_HALF+he,MAP_HALF-he);mapView.cz=clamp(mapView.cz,-MAP_HALF+he,MAP_HALF-he);}
  const mapToWorld=(sx,sy,S)=>{const k=mapK(S);return [mapView.cx+(sx-S/2)/k,mapView.cz+(sy-S/2)/k];};
  function zoomMap(f,sx,sy,S){
    const [wx,wz]=mapToWorld(sx,sy,S);
    mapView.zoom=clamp(mapView.zoom*f,1,CART.zoomMax);
    if(!mapView.follow){const k=mapK(S);mapView.cx=wx-(sx-S/2)/k;mapView.cz=wz-(sy-S/2)/k;}
    clampView();mapView.dirty=true;
  }
  function knownSites(){return pois.filter(p=>!p.space&&state.discoveredPois.has(p.id));}
  // What is under the cursor: a site, a marker or the ship (within 10 px)
  function mapHit(sx,sy,S){
    const k=mapK(S),px=(x,z)=>[S/2+(x-mapView.cx)*k,S/2+(z-mapView.cz)*k];let best=null,bd=10;
    const test=(x,z,o)=>{const [a,b]=px(x,z),d=Math.hypot(a-sx,b-sy);if(d<bd){bd=d;best=o;}};
    if(mapLayers.markers)markersOf(currentPlanet).forEach((m,i)=>test(m.x,m.z,{type:"marker",i,x:m.x,z:m.z,label:m.name,color:m.color}));
    if(mapLayers.sites)knownSites().forEach(p=>test(p.pos.x,p.pos.z,{type:"site",poi:p,x:p.pos.x,z:p.pos.z,label:p.name,color:POI_KINDS[p.kind].color}));
    if(shipRoot)test(shipRoot.position.x,shipRoot.position.z,{type:"ship",x:shipRoot.position.x,z:shipRoot.position.z,label:"RANGER SHIP",color:"#ffd26a"});
    return best;
  }

  /* ---------- drawing ---------- */
  function drawSurfaceMap(cv,force=false){
    if(!cv||!playerRoot)return;
    const now=performance.now();
    if(!force&&!mapView.dirty&&now-mapView.lastDraw<80)return; // ~12 fps idle, instant on interaction
    mapView.lastDraw=now;mapView.dirty=false;
    const dpr=Math.min(2,window.devicePixelRatio||1),S=cv.clientWidth||520;
    if(cv.width!==Math.round(S*dpr)){cv.width=cv.height=Math.round(S*dpr);}
    const ctx=cv.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
    const p=currentPlanet,c=mapData(p),pos=navPos(),yaw=state.flying&&shipRoot?shipRoot.rotation.y:camState.yaw;
    if(mapView.follow){mapView.cx=pos.x;mapView.cz=pos.z;}
    clampView();
    const k=mapK(S),Z=mapView.zoom,toPx=(wx,wz)=>[S/2+(wx-mapView.cx)*k,S/2+(wz-mapView.cz)*k];
    const inView=(x,y,m=12)=>x>-m&&y>-m&&x<S+m&&y<S+m;
    const [ox,oy]=toPx(-MAP_HALF,-MAP_HALF),full=MAP_HALF*2*k;
    ctx.fillStyle="#04090c";ctx.fillRect(0,0,S,S);
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(c.hiRow>=CART.hiRes&&c.hi?c.hi:getTerrainMapCanvas(p),ox,oy,full,full);
    if(mapLayers.contours&&c.hiRow>=CART.hiRes&&c.cnt){ctx.globalAlpha=0.55;ctx.drawImage(c.cnt,ox,oy,full,full);ctx.globalAlpha=1;}
    if(mapLayers.regions&&c.reg){ctx.globalAlpha=0.5;ctx.drawImage(c.reg,ox,oy,full,full);ctx.globalAlpha=1;}
    // 8×8 exploration sector grid (A1–H8)
    if(mapLayers.sectors){
      const curSec=sectorCoord(pos.x,pos.z);
      ctx.save();ctx.lineWidth=1;
      for(let i=0;i<=SECTOR_GRID;i++){
        const w=-MAP_HALF+i*SECTOR_SIZE,[gx,gy]=toPx(w,w);
        ctx.strokeStyle=i%4===0?"rgba(127,212,200,0.34)":"rgba(127,212,200,0.16)";
        if(gx>0&&gx<S){ctx.beginPath();ctx.moveTo(gx,Math.max(0,oy));ctx.lineTo(gx,Math.min(S,oy+full));ctx.stroke();}
        if(gy>0&&gy<S){ctx.beginPath();ctx.moveTo(Math.max(0,ox),gy);ctx.lineTo(Math.min(S,ox+full),gy);ctx.stroke();}
      }
      ctx.font=`600 ${Z>=2.5?10:8}px 'IBM Plex Mono',monospace`;ctx.textAlign="left";ctx.textBaseline="top";
      for(let sr=0;sr<SECTOR_GRID;sr++)for(let sc=0;sc<SECTOR_GRID;sc++){
        const wx0=-MAP_HALF+sc*SECTOR_SIZE,wz0=-MAP_HALF+sr*SECTOR_SIZE;
        const [sx0,sy0]=toPx(wx0,wz0),cw=SECTOR_SIZE*k;
        if(sx0+cw<0||sy0+cw<0||sx0>S||sy0>S)continue;
        if(sc===curSec.c&&sr===curSec.r){
          ctx.fillStyle="rgba(127,212,200,0.08)";ctx.fillRect(sx0,sy0,cw,cw);
          ctx.strokeStyle="rgba(127,212,200,0.55)";ctx.strokeRect(sx0+0.5,sy0+0.5,cw-1,cw-1);
        }
        const code=SECTOR_COLS[sc]+(sr+1);
        ctx.fillStyle=sc===curSec.c&&sr===curSec.r?"rgba(165,245,235,0.92)":"rgba(190,230,224,0.48)";
        ctx.fillText(code,sx0+4,sy0+3);
      }
      ctx.restore();
    }
    // grid with coordinate labels
    if(mapLayers.grid){
      const step=Z>=4?250:Z>=2?500:1000;
      ctx.strokeStyle="rgba(220,245,240,0.11)";ctx.lineWidth=1;ctx.font="500 8px 'IBM Plex Mono',monospace";ctx.fillStyle="rgba(220,245,240,0.45)";
      for(let v=Math.ceil(-MAP_HALF/step)*step;v<=MAP_HALF;v+=step){
        const [gx,gy]=toPx(v,v);
        if(gx>0&&gx<S){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,S);ctx.stroke();ctx.textAlign="left";ctx.textBaseline="top";if(gx<S-40)ctx.fillText(v,gx+3,3);}
        if(gy>0&&gy<S){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(S,gy);ctx.stroke();ctx.textAlign="left";ctx.textBaseline="bottom";if(gy>16)ctx.fillText(v,3,gy-2);}
      }
    }
    ctx.drawImage(fogCanvas(p,c),ox,oy,full,full);
    // world border
    ctx.strokeStyle="rgba(239,122,95,0.5)";ctx.setLineDash([6,4]);ctx.strokeRect(ox,oy,full,full);ctx.setLineDash([]);
    // region names (only once that ground is charted)
    if(mapLayers.regions&&c.labels.length){
      ctx.font=`600 ${Z>=3?11:9}px 'Barlow Condensed',sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";
      const placed=[],max=Z>=3?40:Z>=2?18:9;let n=0;
      for(const L of c.labels){
        if(n>=max)break;if(!isExplored(L.x,L.z))continue;
        const [x,y]=toPx(L.x,L.z);if(!inView(x,y,-20))continue;
        const w=ctx.measureText(L.name).width+10,box=[x-w/2,y-8,x+w/2,y+8];
        if(placed.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1]))continue;
        placed.push(box);n++;
        ctx.fillStyle="rgba(4,12,16,0.55)";ctx.fillText(L.name,x+1,y+1);
        ctx.fillStyle="rgba(240,248,244,0.78)";ctx.fillText(L.name,x,y);
      }
    }
    // breadcrumb trail
    const tr=trailOf(p);
    if(mapLayers.trail&&tr.length>1){
      ctx.save();ctx.strokeStyle="rgba(255,255,255,0.42)";ctx.lineWidth=1.4;ctx.setLineDash([2,3]);ctx.beginPath();
      tr.forEach((t,i)=>{const [x,y]=toPx(t.x,t.z);if(i===0||t.brk)ctx.moveTo(x,y);else ctx.lineTo(x,y);});
      ctx.stroke();ctx.restore();
    }
    // flora, fauna, minerals in charted ground
    if(mapLayers.life){
      ctx.fillStyle="rgba(160,235,165,0.75)";
      flora.forEach(o=>{if(o.isDisposed())return;const [x,y]=toPx(o.position.x,o.position.z);if(inView(x,y)&&isExplored(o.position.x,o.position.z)){ctx.beginPath();ctx.arc(x,y,Z>=3?2.2:1.5,0,Math.PI*2);ctx.fill();}});
      ctx.fillStyle="#ffe0a8";
      fauna.forEach(o=>{if(o.isDisposed())return;const [x,y]=toPx(o.position.x,o.position.z);if(inView(x,y)&&isExplored(o.position.x,o.position.z)){ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();}});
      ctx.fillStyle="#ef6a5a";
      monsters.forEach(m=>{if(m.dead||m.cfg.kind==="raider"||!m.root)return;const q=m.root.position;if(V3.Distance(q,pos)>SCANNER.rangeFoot)return;const [x,y]=toPx(q.x,q.z);if(inView(x,y)){ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+3.5,y+3);ctx.lineTo(x-3.5,y+3);ctx.closePath();ctx.fill();}});
    }
    if(mapLayers.minerals){
      ctx.fillStyle=p.crystal;ctx.strokeStyle="#08161a";ctx.lineWidth=1;const r=Z>=3?5:4;
      resources.forEach(o=>{
        if(!o.metadata?.collectible||o.isDisposed())return;
        const [x,y]=toPx(o.position.x,o.position.z);if(!inView(x,y)||!isExplored(o.position.x,o.position.z))return;
        ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();ctx.stroke();
      });
    }
    // known sites (with names when zoomed in)
    if(mapLayers.sites){
      ctx.font="500 8px 'IBM Plex Mono',monospace";ctx.textAlign="left";ctx.textBaseline="middle";
      const boxes=[];
      knownSites().forEach(poi=>{
        const [x,y]=toPx(poi.pos.x,poi.pos.z);if(!inView(x,y))return;
        const looted=isLooted(poi);drawPoiIcon(ctx,poi.kind,x,y,Z>=3?7:5.5,looted?0.4:1);
        if(Z<2.5)return;
        const w=ctx.measureText(poi.name).width;let ly=y;
        for(let t=0;t<4&&boxes.some(b=>x+9<b[2]&&x+9+w>b[0]&&ly-5<b[3]&&ly+5>b[1]);t++)ly+=11; // stack labels of co-located sites
        boxes.push([x+9,ly-5,x+9+w,ly+5]);
        ctx.fillStyle=looted?"rgba(214,232,226,0.45)":"rgba(240,248,244,0.9)";ctx.fillText(poi.name,x+9,ly);
      });
    }
    // custom markers
    if(mapLayers.markers){
      ctx.font="600 8px 'IBM Plex Mono',monospace";ctx.textAlign="center";ctx.textBaseline="bottom";
      markersOf(p).forEach(m=>{
        const [x,y]=toPx(m.x,m.z);if(!inView(x,y))return;
        ctx.fillStyle=m.color;ctx.strokeStyle="#061216";ctx.lineWidth=1.4;
        ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x-6,y-8,x-5,y-15,x,y-15);ctx.bezierCurveTo(x+5,y-15,x+6,y-8,x,y);ctx.fill();ctx.stroke();
        ctx.fillStyle="#061216";ctx.beginPath();ctx.arc(x,y-10.5,1.8,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=m.color;ctx.fillText(m.name,x,y-17);
      });
    }
    // ship
    if(shipRoot){
      const [sx,sy]=toPx(shipRoot.position.x,shipRoot.position.z);
      ctx.fillStyle=shipSys.crashed?"#ef7a5f":"#ffd26a";ctx.strokeStyle="#081418";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(sx,sy-7);ctx.lineTo(sx+6,sy+5);ctx.lineTo(sx-6,sy+5);ctx.closePath();ctx.fill();ctx.stroke();
    }
    // GPS route + waypoint
    const routeTarget=waypoint||(state.flying?null:shipRoot?{x:shipRoot.position.x,z:shipRoot.position.z}:null);
    if(routeTarget){
      const [ax,ay]=toPx(pos.x,pos.z),[bx,by]=toPx(routeTarget.x,routeTarget.z);
      ctx.save();ctx.strokeStyle=waypoint?"#6ef2ff":"#ffd26a";ctx.globalAlpha=0.85;ctx.lineWidth=1.8;ctx.setLineDash([5,4]);ctx.lineDashOffset=-time*14;
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();ctx.restore();
    }
    if(waypoint){
      const [wx,wy]=toPx(waypoint.x,waypoint.z);
      ctx.strokeStyle="#6ef2ff";ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(wx,wy,8+Math.sin(time*5)*2,0,Math.PI*2);ctx.stroke();
      ctx.beginPath();ctx.moveTo(wx-11,wy);ctx.lineTo(wx-4,wy);ctx.moveTo(wx+4,wy);ctx.lineTo(wx+11,wy);ctx.moveTo(wx,wy-11);ctx.lineTo(wx,wy-4);ctx.moveTo(wx,wy+4);ctx.lineTo(wx,wy+11);ctx.stroke();
    }
    // you (with a view cone)
    const [px,py]=toPx(pos.x,pos.z);
    ctx.save();ctx.translate(px,py);ctx.rotate(Math.PI-yaw);
    const cone=ctx.createRadialGradient(0,0,2,0,0,46);cone.addColorStop(0,"rgba(255,255,255,0.28)");cone.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=cone;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,46,-Math.PI/2-0.45,-Math.PI/2+0.45);ctx.closePath();ctx.fill();
    ctx.fillStyle="#ffffff";ctx.strokeStyle="#061216";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5.5,6);ctx.lineTo(0,3);ctx.lineTo(-5.5,6);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.restore();
    // compass, scale bar, zoom
    ctx.font="bold 11px 'IBM Plex Mono',monospace";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="rgba(235,250,246,0.85)";ctx.fillText("N",S/2,12);
    const nice=[25,50,100,250,500,1000,2000].find(L=>L*k>=60)||2000,bw=nice*k;
    ctx.fillStyle="rgba(4,12,16,0.6)";ctx.fillRect(8,S-26,bw+60,18);
    ctx.strokeStyle="#e8f4ef";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(14,S-13);ctx.lineTo(14,S-17);ctx.lineTo(14+bw,S-17);ctx.lineTo(14+bw,S-13);ctx.stroke();
    ctx.font="500 8px 'IBM Plex Mono',monospace";ctx.textAlign="left";ctx.fillStyle="#e8f4ef";ctx.fillText(nice>=1000?`${nice/1000} KM`:`${nice} M`,20+bw,S-16);
    ctx.textAlign="right";ctx.fillStyle="rgba(4,12,16,0.6)";ctx.fillRect(S-58,S-26,50,18);ctx.fillStyle="#e8f4ef";ctx.fillText(`${Z.toFixed(1)}×`,S-14,S-16);
    if(c.hiRow<CART.hiRes){ctx.textAlign="right";ctx.fillStyle="rgba(214,232,226,0.6)";ctx.fillText(`CHARTING ${Math.round((c.regRow+c.hiRow)/(CART.regRes+CART.hiRes)*100)}%`,S-10,12);}
    // hover tooltip
    if(mapView.hover&&!mapView.drag?.moved){
      const h=mapHit(mapView.hover.sx,mapView.hover.sy,S);
      if(h){
        const d=Math.hypot(h.x-pos.x,h.z-pos.z);
        const sub=h.type==="site"?`${POI_KINDS[h.poi.kind].label} · ${isLooted(h.poi)?"SEARCHED":"UNSEARCHED"}`:h.type==="ship"?(shipSys.crashed?"CRASHED — NEEDS REPAIR":`HULL ${Math.round(shipSys.hull)}% · FUEL ${Math.round(shipSys.fuel)}%`):"MARKER · RIGHT-CLICK TO REMOVE";
        ctx.font="600 9px 'IBM Plex Mono',monospace";const t1=`${h.label} · ${fmtDist(d)}`,w=Math.max(ctx.measureText(t1).width,ctx.measureText(sub).width*0.9)+16;
        let tx=mapView.hover.sx+14,ty=mapView.hover.sy-34;if(tx+w>S)tx=mapView.hover.sx-w-14;if(ty<4)ty=mapView.hover.sy+14;
        ctx.fillStyle="rgba(5,15,20,0.9)";ctx.strokeStyle=h.color;ctx.lineWidth=1;ctx.fillRect(tx,ty,w,30);ctx.strokeRect(tx+.5,ty+.5,w-1,29);
        ctx.textAlign="left";ctx.textBaseline="top";ctx.fillStyle="#eef7f3";ctx.fillText(t1,tx+8,ty+5);
        ctx.font="500 7.5px 'IBM Plex Mono',monospace";ctx.fillStyle=h.color;ctx.fillText(sub,tx+8,ty+18);
      }
    }
    if(now-mapView.sideAt>500){mapView.sideAt=now;updateMapSideLive();}
  }

  /* ---------- sidebar ---------- */
  function mapSideHTML(){
    const p=currentPlanet,pos=navPos(),pct=exploredPct(p);
    const all=pois.filter(q=>!q.space),known=knownSites();
    const wp=waypoint?`<b style="color:#6ef2ff">${waypoint.label||"WAYPOINT"}</b><span data-live="wp"></span>`:`<span class="dim">No waypoint. Click the map or a site to set GPS.</span>`;
    const chips=MAP_LAYERS.map(([key,label,col])=>`<button data-map="layer" data-k="${key}" class="${mapLayers[key]?"on":""}"><i style="background:${col||p.crystal}"></i>${label}</button>`).join("");
    const mk=markersOf(p);
    const mkRows=mk.length?mk.map((m,i)=>`<li><i style="background:${m.color}"></i><span>${m.name}<small data-live="d" data-x="${m.x}" data-z="${m.z}"></small></span><button data-map="mk-gps" data-i="${i}">GPS</button><button data-map="mk-del" data-i="${i}" title="Remove">✕</button></li>`).join("")
      :`<li class="dim">${IS_TOUCH?"Long-press":"Right-click"} the map to drop a marker.</li>`;
    const sites=known.map(q=>({q,d:Math.hypot(q.pos.x-pos.x,q.pos.z-pos.z)})).sort((a,b)=>a.d-b.d);
    const siteRows=sites.length?sites.map(({q})=>{const K=POI_KINDS[q.kind],lt=isLooted(q);
      return `<li data-map="site" data-id="${q.id}" class="${lt?"looted":""}${waypoint?.id===q.id?" gps":""}"><i class="glyph" style="color:${K.color}">${K.glyph}</i><span>${q.name}<small><span data-live="d" data-x="${q.pos.x}" data-z="${q.pos.z}"></span> · ${lt?"SEARCHED":K.verb}</small></span></li>`;}).join("")
      :`<li class="dim">No sites charted yet. Explore, or sweep with the scanner [N].</li>`;
    const curSec=sectorCoord(pos.x,pos.z),sec=sectorStats(p,curSec.c,curSec.r);
    return `<section><h4>CURSOR</h4><div id="mapCursor" class="cart-cursor dim">Hover the map</div></section>
      <section><h4>SURVEY <span>${p.name}</span></h4>
        <div class="cart-meter"><i style="width:${pct.toFixed(1)}%"></i></div>
        <p class="cart-stat"><span>CHARTED <b data-live="pct">${pct.toFixed(1)}%</b></span><span>SITES <b>${known.length}/${all.length}</b></span></p>
        <p class="cart-stat" style="margin-top:4px;font-size:8px;opacity:.85"><span>SECTOR <b>${sec.code}</b></span><span><b>${Math.round(sec.pct)}%</b> · ${sec.sitesKnown}/${sec.sitesAll} POI</span></p></section>
      <section><h4>NAVIGATION</h4><p class="cart-wp">${wp}</p>
        <div class="cart-btns"><button data-map="gpsship">GPS → SHIP</button><button data-map="travel" ${waypoint?"":"disabled"}>TRAVEL</button><button data-map="clear" ${waypoint?"":"disabled"}>CLEAR</button></div></section>
      <section><h4>LAYERS</h4><div class="cart-chips">${chips}</div></section>
      <section><h4>MARKERS <span>${mk.length}/${CART.markerMax}</span></h4><ul class="cart-list">${mkRows}</ul></section>
      <section class="grow"><h4>KNOWN SITES <span>${known.length}</span></h4><ul class="cart-list cart-sites">${siteRows}</ul></section>`;
  }
  function refreshMapSide(){const el=$("mapSide");if(el){el.innerHTML=mapSideHTML();updateMapSideLive();}mapView.dirty=true;}
  // Cheap in-place updates (distances, waypoint bearing, charted %) so buttons are never rebuilt under the cursor
  function updateMapSideLive(){
    const el=$("mapSide");if(!el||!playerRoot)return;const pos=navPos();
    el.querySelectorAll('[data-live="d"]').forEach(s=>{const t=fmtDist(Math.hypot(+s.dataset.x-pos.x,+s.dataset.z-pos.z));if(s.textContent!==t)s.textContent=t;});
    const w=el.querySelector('[data-live="wp"]');
    if(w&&waypoint){const dx=waypoint.x-pos.x,dz=waypoint.z-pos.z;w.textContent=` · ${fmtDist(Math.hypot(dx,dz))} · BRG ${String(bearingTo(dx,dz)).padStart(3,"0")}°`;}
    else if(!w&&waypoint||w&&!waypoint){refreshMapSide();return;} // waypoint reached / changed elsewhere
    const pc=el.querySelector('[data-live="pct"]');if(pc){const t=`${exploredPct(currentPlanet).toFixed(1)}%`;if(pc.textContent!==t){pc.textContent=t;const bar=el.querySelector(".cart-meter i");if(bar)bar.style.width=t;}}
  }
  function updateMapCursor(sx,sy,S){
    const el=$("mapCursor");if(!el)return;
    const [wx,wz]=mapToWorld(sx,sy,S);
    if(Math.abs(wx)>MAP_HALF||Math.abs(wz)>MAP_HALF){el.innerHTML=`<span class="dim">OUTSIDE SURVEY AREA</span>`;return;}
    const pos=navPos(),dx=wx-pos.x,dz=wz-pos.z,known=isExplored(wx,wz),sc=sectorCoord(wx,wz);
    el.classList.remove("dim");
    el.innerHTML=`<b>SECTOR ${sc.code} · X ${Math.round(wx)} · Z ${Math.round(wz)}</b>
      <span>${known?regionName(currentPlanet,wx,wz):"UNCHARTED"}</span>
      <span>${known?`ELEV ${Math.round(heightAt(wx,wz))} M · `:""}${fmtDist(Math.hypot(dx,dz))} · BRG ${String(bearingTo(dx,dz)).padStart(3,"0")}°</span>`;
  }

  /* ---------- interaction ---------- */
  function mapClick(sx,sy,S){
    const h=mapHit(sx,sy,S);
    if(h){setWaypoint(h.x,h.z,h.label,h.poi?.id);}
    else{const [wx,wz]=mapToWorld(sx,sy,S);if(Math.abs(wx)>MAP_HALF||Math.abs(wz)>MAP_HALF)return;setWaypoint(wx,wz);}
    refreshMapSide();
  }
  function mapRightClick(sx,sy,S){
    const h=mapHit(sx,sy,S),mk=markersOf(currentPlanet);
    if(h?.type==="marker"){const m=mk.splice(h.i,1)[0];toast(`MARKER REMOVED — ${m.name}`);refreshMapSide();return;}
    if(mk.length>=CART.markerMax){toast(`MARKER LIMIT (${CART.markerMax}) — RIGHT-CLICK A MARKER TO REMOVE IT`);return;}
    const [wx,wz]=mapToWorld(sx,sy,S);if(Math.abs(wx)>MAP_HALF||Math.abs(wz)>MAP_HALF)return;
    state.markerSeq++;
    const m={x:wx,z:wz,name:`MARKER ${String(state.markerSeq).padStart(2,"0")}`,color:MARKER_COLORS[(state.markerSeq-1)%MARKER_COLORS.length]};
    mk.push(m);toast(`${m.name} PLACED — X ${Math.round(wx)} / Z ${Math.round(wz)}`);refreshMapSide();
  }
  function bindSurfaceMap(cv){
    if(mapView.planet!==currentPlanet.id){mapView.planet=currentPlanet.id;mapView.zoom=2;mapView.follow=true;}
    const wrap=cv.closest(".cart"),loc=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top,r.width];};
    cv.onpointerdown=e=>{
      if(e.button!==0)return;cv.setPointerCapture(e.pointerId);const [sx,sy,S]=loc(e);mapView.drag={sx,sy,cx:mapView.cx,cz:mapView.cz,moved:false};
      clearTimeout(mapView.lpT);mapView.lpFired=false;
      if(e.pointerType==="touch")mapView.lpT=setTimeout(()=>{if(mapView.drag&&!mapView.drag.moved){mapView.lpFired=true;mapRightClick(sx,sy,S);}},550); // long-press = marker
    };
    cv.onpointermove=e=>{
      const [sx,sy,S]=loc(e),d=mapView.drag;mapView.hover={sx,sy};
      if(d){
        if(!d.moved&&Math.hypot(sx-d.sx,sy-d.sy)>(e.pointerType==="touch"?9:4)){d.moved=true;clearTimeout(mapView.lpT);mapView.follow=false;cv.classList.add("panning");syncMapButtons();}
        if(d.moved){const k=mapK(S);mapView.cx=d.cx-(sx-d.sx)/k;mapView.cz=d.cz-(sy-d.sy)/k;}
      }
      mapView.dirty=true;updateMapCursor(sx,sy,S);
    };
    cv.onpointerup=e=>{const d=mapView.drag;mapView.drag=null;clearTimeout(mapView.lpT);cv.classList.remove("panning");if(!d||d.moved||e.button!==0||mapView.lpFired)return;const [sx,sy,S]=loc(e);mapClick(sx,sy,S);};
    cv.onpointerleave=()=>{if(!mapView.drag){mapView.hover=null;mapView.dirty=true;}};
    cv.oncontextmenu=e=>{e.preventDefault();const [sx,sy,S]=loc(e);mapRightClick(sx,sy,S);};
    cv.onwheel=e=>{e.preventDefault();e.stopPropagation();const [sx,sy,S]=loc(e);zoomMap(e.deltaY<0?1.25:0.8,sx,sy,S);};
    wrap.onclick=e=>{
      const b=e.target.closest("[data-map]");if(!b)return;
      const a=b.dataset.map,S=cv.clientWidth;
      if(a==="zin")zoomMap(1.4,S/2,S/2,S);
      else if(a==="zout")zoomMap(1/1.4,S/2,S/2,S);
      else if(a==="fit"){mapView.zoom=1;mapView.follow=false;mapView.cx=0;mapView.cz=0;}
      else if(a==="follow"){mapView.follow=!mapView.follow;if(mapView.follow&&mapView.zoom<1.5)mapView.zoom=2;}
      else if(a==="layer"){mapLayers[b.dataset.k]=!mapLayers[b.dataset.k];b.classList.toggle("on",mapLayers[b.dataset.k]);}
      else if(a==="gpsship"){if(shipRoot)setWaypoint(shipRoot.position.x,shipRoot.position.z,"RANGER SHIP");refreshMapSide();}
      else if(a==="clear"){clearWaypoint();refreshMapSide();}
      else if(a==="travel")travelToWaypoint();
      else if(a==="mk-gps"){const m=markersOf(currentPlanet)[+b.dataset.i];if(m){setWaypoint(m.x,m.z,m.name);refreshMapSide();}}
      else if(a==="mk-del"){markersOf(currentPlanet).splice(+b.dataset.i,1);refreshMapSide();}
      else if(a==="site"){
        const q=pois.find(x=>x.id===b.dataset.id);
        if(q){setWaypoint(q.pos.x,q.pos.z,q.name,q.id);mapView.follow=false;mapView.cx=q.pos.x;mapView.cz=q.pos.z;if(mapView.zoom<3)mapView.zoom=3;refreshMapSide();}
      }
      syncMapButtons();mapView.dirty=true;
    };
    syncMapButtons();refreshMapSide();
  }
  function syncMapButtons(){const f=document.querySelector('[data-map="follow"]');if(f)f.classList.toggle("on",mapView.follow);}
  function travelToWaypoint(){
    if(!waypoint)return;
    if(fac.inside||fac.busy){toast("NO SIGNAL UNDERGROUND — LEAVE THE FACILITY FIRST");return;}
    const gY=heightAt(waypoint.x,waypoint.z);
    if(state.flying&&shipOps.parked){toast("TAKE OFF FIRST");return;}
    if(state.flying&&shipRoot){shipRoot.position.set(waypoint.x,gY+14,waypoint.z);shipPhys.vel.set(0,0,0);}
    else playerRoot.position.set(waypoint.x,gY,waypoint.z);
    updateCamera(0);
    $("panelWrap").classList.add("hidden");openMapCanvasRef=null;
    toast(`ARRIVED — ${waypoint.label||"WAYPOINT"}`);
    clearWaypoint(true);
  }
  function surfaceMapHTML(){
    return `<div class="cart">
      <div class="cart-view">
        <canvas id="surfaceMapCanvas" class="cart-canvas"></canvas>
        <div class="cart-zoom"><button data-map="zin" title="Zoom in">+</button><button data-map="zout" title="Zoom out">−</button><button data-map="fit">FIT</button><button data-map="follow">FOLLOW</button></div>
        <div class="cart-hint">${IS_TOUCH?"DRAG · PAN &nbsp; + − · ZOOM &nbsp; TAP · GPS &nbsp; LONG-PRESS · MARKER":"DRAG · PAN &nbsp; WHEEL · ZOOM &nbsp; CLICK · GPS &nbsp; RIGHT-CLICK · MARKER"}</div>
      </div>
      <aside class="cart-side" id="mapSide"></aside>
    </div>`;
  }
  // Custom markers on the minimap / cockpit radar (clamped to the rim when out of range)
  function drawMarkersOnRadar(ctx,pt){
    if(!mapLayers.markers)return;
    markersOf(currentPlanet).forEach(m=>{
      const [x,y]=pt(m.x,m.z,true);
      ctx.fillStyle=m.color;ctx.strokeStyle="#061216";ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(x,y+1);ctx.lineTo(x-3.2,y-4);ctx.lineTo(x+3.2,y-4);ctx.closePath();ctx.fill();ctx.stroke();
    });
  }

  /* ======================================================================
     ENVIRONMENT — day/night cycle, planetary weather, meteors, survival hazards, settings
       · A shared clock drives a local day on every world (each planet has its own time-zone offset):
         sun & moon arc across the sky, sky / fog / ambient light and shadows follow them,
         stars and the Milky Way come out at night, plants glow, nocturnal predators hunt.
       · Each planet runs its own weather state machine (all three are simulated so the settings
         preview is live): warning phase → fade in → active → fade out. Hazardous fronts are
         announced ~25 s ahead.
       · Body temperature model on top of the suit's thermal reserve; acid, toxic gas, ice shards,
         lightning, lava bombs and meteor impacts; suit protection, Hazard Filters and shelter.
       · Settings (pause menu · O): day/night, dynamic weather, weather effects, environmental
         damage, intensity, time speed, shadows. Saved in localStorage.
     ====================================================================== */
  const ENV_KEY="echoverse.settings.v1";
  const settings=Object.assign({dayNight:true,dynWeather:true,weatherFx:true,envDamage:true,intensity:"normal",timeSpeed:1,shadows:true},
    (()=>{try{return JSON.parse(localStorage.getItem(ENV_KEY)||"{}");}catch(e){return {};}})());
  const saveSettings=()=>{try{localStorage.setItem(ENV_KEY,JSON.stringify(settings));}catch(e){}};
  const INTENSITY={low:0.55,normal:1,extreme:1.6};
  const intensityK=()=>INTENSITY[settings.intensity]||1;
  const DAY_LENGTH=720; // game seconds per local day at 1×
  const PLANET_CLIMATE={
    lysara:{base:14,swing:8,phase:0,night:"#081521",sunset:"#ff9a5a",moonLight:"#9fb8d8",glow:2.8,motes:"#7dffd8",motesNight:true},
    ignis:{base:58,swing:12,phase:5,night:"#160704",sunset:"#ff6a2a",moonLight:"#d8a890",glow:1.5,motes:"#ffb070",motesNight:false},
    glacies:{base:-30,swing:10,phase:11,night:"#050f1f",sunset:"#ffb0a0",moonLight:"#c0d8ff",glow:1.7,motes:"#bfe6ff",motesNight:true},
    sahar:{base:40,swing:18,phase:3,night:"#1c1009",sunset:"#ff9a4a",moonLight:"#d9c0a0",glow:1.2,motes:"#ffd090",motesNight:false},
    kora:{base:32,swing:9,phase:7,night:"#101407",sunset:"#c4cc42",moonLight:"#b8c97a",glow:2.1,motes:"#c8f254",motesNight:true},
    vespa:{base:-48,swing:36,phase:14,night:"#040508",sunset:"#ff8e66",moonLight:"#bcc5d4",glow:0.6,motes:"#d0d7e3",motesNight:false},
    aether:{base:11,swing:8,phase:2,night:"#0c071c",sunset:"#d682ff",moonLight:"#c4b0ff",glow:3.0,motes:"#e09eff",motesNight:true},
    boreas:{base:-38,swing:12,phase:9,night:"#040c1f",sunset:"#80c4ff",moonLight:"#a8d0ff",glow:1.8,motes:"#91f2ff",motesNight:true},
    obsidian:{base:44,swing:16,phase:16,night:"#060710",sunset:"#78b4ff",moonLight:"#96b8e8",glow:1.6,motes:"#ff9b4a",motesNight:false}
  };
  // w = base weight · dur = active seconds · fog = fog density multiplier · dark = light loss · temp = °C offset
  const WEATHER={
    lysara:[
      {id:"clear",name:"CLEAR",w:3.2,dur:[130,260],icon:"☀"},
      {id:"storm",name:"LIGHTNING STORM",w:1.1,precip:"rain",rate:0.9,fog:1.8,fogColor:"#36444c",dark:0.6,wind:7,temp:-3,lightning:1,warn:true,icon:"ϟ",advice:"SEEK SHELTER — LIGHTNING STRIKES IN THE OPEN"},
      {id:"acid",name:"ACID RAIN",w:0.9,precip:"acid",rate:0.8,fog:1.5,fogColor:"#5f7236",dark:0.35,wind:3,acid:3,warn:true,icon:"☂",advice:"SUIT CORRODING — SHELTER OR USE A HAZARD FILTER [Y]"},
      {id:"toxic",name:"TOXIC FOG",w:0.8,fog:5,fogColor:"#6f8236",dark:0.2,toxic:1,warn:true,icon:"☣",advice:"TOXIC GAS — FILTER [Y] OR INDOOR SHELTER"},
      {id:"rain",name:"HEAVY RAINFALL",w:1.2,precip:"rain",rate:1.3,fog:2.3,fogColor:"#4a5b60",dark:0.42,wind:4,temp:-5,icon:"☔"},
      {id:"meteor",name:"METEOR SHOWER",w:0.7,meteors:1,dark:0,warn:true,icon:"☄",advice:"METEOR IMPACTS — FRAGMENTS LAND NEARBY"}
    ],
    ignis:[
      {id:"stable",name:"STABLE",w:2.4,dur:[120,240],icon:"◌"},
      {id:"eruption",name:"VOLCANIC ERUPTION",w:1,eruption:1,precip:"ash",rate:0.5,fog:1.7,fogColor:"#4a2a1e",dark:0.3,temp:10,warn:true,icon:"▲",advice:"LAVA BOMBS INCOMING — WATCH THE SKY"},
      {id:"lava",name:"LAVA EXPLOSIONS",w:0.9,lavaBursts:1,temp:6,warn:true,icon:"✸",advice:"STAY AWAY FROM LAVA BASINS"},
      {id:"ash",name:"ASHFALL STORM",w:1,precip:"ash",rate:1.3,fog:3.4,fogColor:"#352b27",dark:0.55,wind:9,toxic:0.45,icon:"≋",advice:"ASH IN THE AIR — OXYGEN DRAINING FASTER"},
      {id:"heat",name:"HEAT WAVE",w:0.9,fog:1.25,fogColor:"#b0603a",sky:"#ff7a30",temp:28,warn:true,icon:"☀",advice:"SUIT OVERHEATING — SHADE OR THERMAL GEL [V]"},
      {id:"sulfur",name:"TOXIC SULFUR FOG",w:0.8,fog:4.6,fogColor:"#9c8a2c",dark:0.2,toxic:1.15,warn:true,icon:"☣",advice:"SULFUR GAS — FILTER [Y] OR INDOOR SHELTER"},
      {id:"meteor",name:"METEOR SHOWER",w:0.6,meteors:1,warn:true,icon:"☄",advice:"METEOR IMPACTS — FRAGMENTS LAND NEARBY"}
    ],
    glacies:[
      {id:"calm",name:"CALM",w:2.2,dur:[120,240],icon:"❄"},
      {id:"whiteout",name:"WHITEOUT BLIZZARD",w:0.9,precip:"snow",rate:1.7,fog:6.5,fogColor:"#dfe8ef",dark:0.25,wind:17,temp:-22,warn:true,icon:"❆",advice:"ZERO VISIBILITY — FOLLOW THE GPS TO SHELTER"},
      {id:"snow",name:"HEAVY SNOWFALL",w:1.2,precip:"snow",rate:1.1,fog:2.2,fogColor:"#c3d1de",dark:0.2,wind:3,temp:-8,icon:"❅"},
      {id:"ice",name:"ICE STORM",w:0.8,precip:"hail",rate:1,fog:1.9,fogColor:"#9fb3c4",dark:0.35,wind:9,temp:-14,shards:1.4,warn:true,icon:"✦",advice:"ICE SHARDS — SHELTER UNDER COVER"},
      {id:"fog",name:"FREEZING FOG",w:0.9,fog:4.8,fogColor:"#e4edf2",temp:-10,icon:"≡"},
      {id:"wind",name:"STRONG ICY WINDS",w:0.9,precip:"drift",rate:0.8,wind:22,temp:-16,warn:true,icon:"➶",advice:"GALE-FORCE WINDS — WIND CHILL & PUSH"},
      {id:"aurora",name:"AURORA BOREALIS",w:1.1,aurora:1,icon:"✧"}
    ],
    sahar:[
      {id:"clear",name:"ARID CLEAR",w:2.8,dur:[120,240],icon:"☀"},
      {id:"dust",name:"DUST STORM",w:1.3,precip:"ash",rate:1.4,fog:4.8,fogColor:"#a8794b",dark:0.45,wind:18,temp:8,warn:true,icon:"≋",advice:"LOW VISIBILITY — FOLLOW GPS TO SHELTER"},
      {id:"heat",name:"HEAT WAVE",w:1.0,fog:1.2,fogColor:"#bd7d42",sky:"#ff9a42",temp:24,warn:true,icon:"☀",advice:"SUIT OVERHEATING — THERMAL GEL [V]"},
      {id:"meteor",name:"METEOR SHOWER",w:0.6,meteors:1,warn:true,icon:"☄",advice:"METEOR IMPACTS — FRAGMENTS LAND NEARBY"}
    ],
    kora:[
      {id:"haze",name:"SULFUR HAZE",w:2.2,dur:[120,220],icon:"◌"},
      {id:"acid",name:"ACID RAIN",w:1.4,precip:"acid",rate:1.0,fog:2.2,fogColor:"#6a7a2c",dark:0.4,wind:5,acid:3.4,warn:true,icon:"☂",advice:"CORROSIVE RAIN — FILTER [Y] OR SHELTER"},
      {id:"sulfur",name:"TOXIC FOG",w:1.2,fog:5.2,fogColor:"#8a9630",dark:0.25,toxic:1.2,warn:true,icon:"☣",advice:"TOXIC GAS — FILTER [Y] OR INDOOR SHELTER"}
    ],
    vespa:[
      {id:"vacuum",name:"VACUUM CALM",w:2.8,dur:[140,260],icon:"◌"},
      {id:"meteor",name:"METEOR SHOWER",w:1.4,meteors:1,warn:true,icon:"☄",advice:"HEAVY IMPACT SHOWER — WATCH THE SKY"}
    ],
    aether:[
      {id:"clear",name:"CLEAR",w:2.5,dur:[130,240],icon:"✧"},
      {id:"aurora",name:"AMETHYST AURORA",w:1.5,aurora:1,icon:"✧"},
      {id:"spore",name:"SPORE MIST",w:1.0,fog:3.8,fogColor:"#6a4294",dark:0.2,toxic:0.55,warn:true,icon:"☣",advice:"SPORE CLOUD — FILTER [Y] IF LOW ON O₂"}
    ],
    boreas:[
      {id:"calm",name:"CALM",w:2.0,dur:[120,220],icon:"❄"},
      {id:"whiteout",name:"WHITEOUT BLIZZARD",w:1.1,precip:"snow",rate:1.7,fog:6.2,fogColor:"#b8d0e8",dark:0.3,wind:19,temp:-24,warn:true,icon:"❆",advice:"ZERO VISIBILITY — FOLLOW GPS"},
      {id:"aurora",name:"CRYO AURORA",w:1.4,aurora:1,icon:"✧"},
      {id:"ice",name:"ICE STORM",w:0.9,precip:"hail",rate:1.0,fog:2.0,fogColor:"#7aa0c4",dark:0.35,wind:11,temp:-16,shards:1.4,warn:true,icon:"✦",advice:"ICE SHARDS — SEEK COVER"}
    ],
    obsidian:[
      {id:"calm",name:"OVERCAST",w:2.0,dur:[120,220],icon:"◌"},
      {id:"storm",name:"PLASMA STORM",w:1.4,precip:"rain",rate:1.0,fog:2.0,fogColor:"#283048",dark:0.55,wind:11,lightning:1.4,warn:true,icon:"ϟ",advice:"SEVERE LIGHTNING — SEEK SHELTER"},
      {id:"ash",name:"ASHFALL",w:1.0,precip:"ash",rate:1.2,fog:3.2,fogColor:"#2c2e38",dark:0.45,wind:9,toxic:0.4,warn:true,icon:"≋",advice:"VOLCANIC ASH — O₂ DRAINING FASTER"},
      {id:"meteor",name:"METEOR SHOWER",w:0.8,meteors:1,warn:true,icon:"☄",advice:"RICH IRIDIUM FRAGMENTS INCOMING"}
    ]
  };
  const env={hour:8,dayK:1,night:0,elev:1,sunset:0,solar:1,amb:20,ambEff:20,s:0,vs:0,w:null,wind:new V3(),windDir:Math.random()*6.28,windSpeed:0,
    shelter:null,filterT:0,flash:0,air:1,bodyTemp:37,clear:null,fog:null,planet:null,hazardDps:0,alertKey:""};
  state.dayClock=7.4;
  const weather={};
  const rr=([a,b])=>a+Math.random()*(b-a);
  const localHour=p=>((state.dayClock+PLANET_CLIMATE[p.id].phase)%24+24)%24;
  const fmtHour=h=>`${String(Math.floor(h)).padStart(2,"0")}:${String(Math.floor((h%1)*60)).padStart(2,"0")}`;
  function wState(pid){
    if(!weather[pid]){const b=WEATHER[pid][0];weather[pid]={cur:b,amt:1,t:70+Math.random()*80,next:null,warnT:0};}
    return weather[pid];
  }
  function pickWeather(pid,exclude){
    const list=WEATHER[pid],I=intensityK();let tot=0;
    const ws=list.map((w,i)=>{const v=(i===0?w.w/I:w.w*I)*(w===exclude?0.15:1);tot+=v;return v;});
    let r=Math.random()*tot;for(let i=0;i<list.length;i++){r-=ws[i];if(r<=0)return list[i];}
    return list[0];
  }
  function stepWeather(pid,dt){
    const W=wState(pid),base=WEATHER[pid][0];
    if(!settings.dynWeather){ // calm the world down and keep it there
      W.next=null;
      if(W.cur!==base){W.amt-=dt/6;if(W.amt<=0){W.cur=base;W.amt=1;W.t=120;}}
      return W;
    }
    if(W.next){
      W.warnT-=dt;W.amt=Math.max(0,W.amt-dt/8);
      if(W.warnT<=0&&W.amt<=0){W.cur=W.next;W.next=null;W.amt=0;W.t=rr(W.cur.dur||[80,170]);}
      return W;
    }
    W.amt=Math.min(1,W.amt+dt/10);W.t-=dt;
    if(W.t<=0){const n=pickWeather(pid,W.cur);if(n===W.cur)W.t=rr([50,110]);else{W.next=n;W.warnT=n.warn?25:6;}}
    return W;
  }
  // Forces a weather (debug / tests): setWeather("acid")
  function setWeather(id,pid=currentPlanet.id){const W=wState(pid),w=WEATHER[pid].find(x=>x.id===id);if(!w)return false;W.cur=w;W.next=null;W.amt=1;W.t=rr(w.dur||[80,170]);return true;}

  /* ---------- sky, light, fog ---------- */
  const C3=h=>BABYLON.Color3.FromHexString(h);
  const lerpC=(a,b,t)=>new BABYLON.Color3(a.r+(b.r-a.r)*t,a.g+(b.g-a.g)*t,a.b+(b.b-a.b)*t);
  const envClearColor=()=>env.clear||C3(currentPlanet.clearColor);
  const envFogMul=()=>env.fogMul||1;
  let moonMesh=null,envT=0;
  function moonTexture(){
    const t=new BABYLON.DynamicTexture("moon-tex",{width:128,height:128},scene,true),c=t.getContext();
    c.fillStyle="#b9bcc0";c.fillRect(0,0,128,128);
    const r=seeded(4242);
    for(let i=0;i<46;i++){const x=r()*128,y=r()*128,s=2+r()*13;c.fillStyle=`rgba(${70+r()*40|0},${72+r()*40|0},${80+r()*40|0},${0.25+r()*0.4})`;c.beginPath();c.arc(x,y,s,0,Math.PI*2);c.fill();}
    t.update();return t;
  }
  function ensureMoon(){
    if(moonMesh&&!moonMesh.isDisposed())return;
    moonMesh=BABYLON.MeshBuilder.CreateSphere("moon",{diameter:420,segments:20},scene);moonMesh.parent=worldRoot;moonMesh.isPickable=false;
    const m=new BABYLON.StandardMaterial("moon-mat",scene);m.disableLighting=true;m.fogEnabled=false;
    m.emissiveTexture=moonTexture();m.emissiveColor=new BABYLON.Color3(0.06,0.07,0.09);m.diffuseColor=new BABYLON.Color3(0,0,0);
    m.alpha=0.999;moonMesh.alphaIndex=12;moonMesh.material=m;
    scene.meshes.forEach(x=>{if(x.name==="space-star")x.alphaIndex=10;});
  }
  const glowBase=new Map();
  function setGlow(m,k){
    if(!m||!m.emissiveColor)return;
    if(!glowBase.has(m))glowBase.set(m,m.emissiveColor.clone());
    const b=glowBase.get(m);m.emissiveColor.set(b.r*k,b.g*k,b.b*k);
  }
  function updateSky(dt){
    const p=currentPlanet,cl=PLANET_CLIMATE[p.id],w=env.w||{};
    const th=(env.hour-6)/12*Math.PI,elev=Math.sin(th);
    env.elev=elev;env.dayK=sstep(-0.1,0.22,elev);env.night=1-env.dayK;
    env.sunset=Math.exp(-(((elev-0.04)/0.13)**2));
    const sunVec=new V3(Math.cos(th),elev,-0.45).normalize(),moonVec=new V3(-Math.cos(th),-elev,-0.3).normalize();
    const dark=(w.dark||0)*env.vs,day=env.dayK;
    // Directional light = sun by day, moon by night (never shining up from below the horizon)
    const lv=elev>-0.06?sunVec:moonVec,dir=lv.scale(-1);dir.y=Math.min(dir.y,-0.14);sun.direction=dir.normalize();
    const sunC=lerpC(C3(p.sunColor),C3(cl.sunset),Math.min(1,env.sunset*0.9));
    sun.diffuse=elev>-0.06?sunC:C3(cl.moonLight);
    sun.intensity=elev>-0.06?p.sunIntensity*day*(1-0.75*dark)+0.04:0.2*(1-0.5*dark)*sstep(-0.02,0.25,-elev);
    hemi.intensity=p.hemiIntensity*(0.2+0.8*day)*(1-0.45*dark)+env.flash*1.5;
    hemi.diffuse=lerpC(new BABYLON.Color3(0.45,0.55,0.85),new BABYLON.Color3(1,1,1),day);
    // Sky dome brightness + sunset / weather tint (the dome's texture is additive with emissiveColor)
    if(atmoMat?.emissiveTexture){
      atmoMat.emissiveTexture.level=(0.09+0.91*day)*(1-0.55*dark)+env.flash*0.7;
      const ss=C3(cl.sunset).scale(env.sunset*0.3*(1-dark));
      const wt=w.sky?C3(w.sky).scale(0.22*env.vs*day):new BABYLON.Color3(0,0,0);
      atmoMat.emissiveColor=ss.add(wt);
    }
    // Clear + fog colours: planet palette → night palette, then towards the weather's fog colour
    const nightC=C3(cl.night),fogMix=w.fogColor?Math.min(0.85,0.62*env.vs):0;
    const tint=(hex)=>{
      let c=lerpC(nightC,C3(hex),0.12+0.88*day).add(C3(cl.sunset).scale(env.sunset*0.16));
      if(fogMix)c=lerpC(c,C3(w.fogColor).scale(0.22+0.78*day),fogMix);
      return c.add(new BABYLON.Color3(env.flash*0.5,env.flash*0.5,env.flash*0.55));
    };
    env.clear=tint(p.clearColor);env.fog=tint(p.fogColor);scene.fogColor=env.fog;
    env.fogMul=1+((w.fog||1)-1)*env.vs+env.night*0.25;
    // Sun & moon discs ride the same arc as the light, around the camera
    const cx=camera.position.x,cz=camera.position.z;
    if(solarGroup)solarGroup.position.set(cx+sunVec.x*7400,sunVec.y*7400,cz+sunVec.z*7400);
    ensureMoon();
    moonMesh.position.set(cx+moonVec.x*7000,moonVec.y*7000,cz+moonVec.z*7000);
    moonMesh.material.emissiveTexture.level=0.55+0.5*env.night;
    // Bioluminescence: flora / blooms / crystals glow at night
    const g=1+env.night*(cl.glow-1);
    setGlow(materials.plant,g);setGlow(materials.flower,g);setGlow(materials.crystal,1+env.night*0.9);
  }

  /* ---------- shadows (player, ship and nearby creatures onto the terrain) ---------- */
  let shadowGen=null,shadowT=0;
  function updateShadows(dt){
    if(!settings.shadows||!sun){if(shadowGen){shadowGen.dispose();shadowGen=null;}return;}
    if(!shadowGen){
      shadowGen=new BABYLON.ShadowGenerator(1024,sun);
      shadowGen.usePercentageCloserFiltering=true;shadowGen.filteringQuality=BABYLON.ShadowGenerator.QUALITY_MEDIUM;
      shadowGen.bias=0.0018;shadowGen.normalBias=0.03;
      sun.autoUpdateExtends=true;sun.shadowMinZ=1;sun.shadowMaxZ=500;shadowT=0;
    }
    if(terrain&&!terrain.receiveShadows)terrain.receiveShadows=true;
    const pos=navPos();sun.position.copyFrom(pos.subtract(sun.direction.scale(220)));
    shadowGen.setDarkness(Math.min(0.94,0.3+0.62*env.night+0.35*env.vs*((env.w?.dark)||0)));
    shadowT-=dt;if(shadowT>0)return;shadowT=0.5;
    const list=[],add=root=>root&&root.getChildMeshes(false).forEach(m=>{
      if(!m.isEnabled()||!m.isVisible||m.renderingGroupId!==0||!m.getTotalVertices())return;
      const mt=m.material;if(mt&&((mt.alpha??1)<0.99||mt.disableLighting))return;list.push(m);
    });
    if(!state.flying)add(playerRoot);
    if(shipRoot&&V3.Distance(shipRoot.position,pos)<160)add(shipRoot);
    monsters.forEach(m=>{if(!m.dead&&m.root&&V3.Distance(m.root.position,pos)<70)add(m.root);});
    shadowGen.getShadowMap().renderList=list;
  }

  /* ---------- precipitation & ambient motes ---------- */
  const PRECIP={
    rain:{tex:"streak",c:[0.72,0.82,0.92,0.5],size:[0.06,0.1],sy:[12,18],pow:[30,38],life:[1.2,1.5],rate:2300,stretch:true},
    acid:{tex:"streak",c:[0.62,0.95,0.3,0.55],size:[0.06,0.1],sy:[12,18],pow:[28,34],life:[1.2,1.5],rate:1900,stretch:true},
    hail:{tex:"streak",c:[0.92,0.96,1,0.85],size:[0.09,0.15],sy:[3,5],pow:[36,44],life:[1,1.3],rate:1500,stretch:true},
    snow:{tex:"dot",c:[0.96,0.98,1,0.9],size:[0.12,0.26],pow:[2.4,4],life:[5,6.5],rate:700},
    ash:{tex:"dot",c:[0.32,0.29,0.27,0.8],size:[0.1,0.24],pow:[1.6,3],life:[5,6.5],rate:520},
    drift:{tex:"dot",c:[0.92,0.96,1,0.55],size:[0.08,0.16],pow:[1,2],life:[2.4,3.2],rate:1300,low:true}
  };
  let precip=null,precipKind=null,precipEmit=new V3(),streakTex=null,motes=null,moteEmit=new V3();
  function streakTexture(){
    if(streakTex)return streakTex;
    const t=new BABYLON.DynamicTexture("streak-tex",{width:8,height:64},scene,false),c=t.getContext(),g=c.createLinearGradient(0,0,0,64);
    g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(0.5,"rgba(255,255,255,1)");g.addColorStop(1,"rgba(255,255,255,0)");
    c.clearRect(0,0,8,64);c.fillStyle=g;c.fillRect(2,0,4,64);t.hasAlpha=true;t.update();return streakTex=t;
  }
  function configurePrecip(kind){
    if(precip){precip.dispose();precip=null;}
    precipKind=kind;if(!kind)return;
    const d=PRECIP[kind],ps=new BABYLON.ParticleSystem("precip-"+kind,6000,scene);
    ps.particleTexture=d.tex==="streak"?streakTexture():smokeTexture();ps.emitter=precipEmit;
    ps.minEmitBox=new V3(-34,d.low?0:0,-34);ps.maxEmitBox=new V3(34,d.low?3:10,34);
    const c=d.c;ps.color1=new BABYLON.Color4(c[0],c[1],c[2],c[3]);ps.color2=new BABYLON.Color4(c[0]*0.9,c[1]*0.9,c[2]*0.9,c[3]*0.8);ps.colorDead=new BABYLON.Color4(c[0],c[1],c[2],0);
    ps.minSize=d.size[0];ps.maxSize=d.size[1];
    if(d.stretch){ps.billboardMode=BABYLON.ParticleSystem.BILLBOARDMODE_STRETCHED;ps.minScaleY=d.sy[0];ps.maxScaleY=d.sy[1];}
    ps.minLifeTime=d.life[0];ps.maxLifeTime=d.life[1];ps.minEmitPower=d.pow[0];ps.maxEmitPower=d.pow[1];
    ps.blendMode=BABYLON.ParticleSystem.BLENDMODE_STANDARD;ps.gravity=new V3(0,0,0);ps.updateSpeed=1/60;ps.emitRate=0;
    ps.start();precip=ps;
  }
  function updatePrecip(dt,alt){
    const w=env.w||{},want=settings.weatherFx&&w.precip&&env.vs>0.02?w.precip:null;
    if(want!==precipKind)configurePrecip(want);
    if(precip){
      const d=PRECIP[precipKind],pw=(d.pow[0]+d.pow[1])/2,wx=env.wind.x/pw,wz=env.wind.z/pw;
      precip.direction1=new V3(wx-0.06,-1,wz-0.06);precip.direction2=new V3(wx+0.06,-1,wz+0.06);
      const lead=env.wind.scale(-(d.low?0.4:1.6));
      precipEmit.set(camera.position.x+lead.x,camera.position.y+(d.low?-2:20),camera.position.z+lead.z);
      if(d.low)precipEmit.y=heightAt(camera.position.x,camera.position.z)+0.4;
      precip.emitRate=d.rate*env.vs*(alt>170?0:1)*(IS_TOUCH?0.45:1);
    }
    // ambient motes: bioluminescent spores at night (Lysara / Glacies), drifting embers on Ignis
    const cl=PLANET_CLIMATE[currentPlanet.id];
    if(!motes){
      motes=new BABYLON.ParticleSystem("motes",500,scene);motes.particleTexture=smokeTexture();motes.emitter=moteEmit;
      motes.minEmitBox=new V3(-26,0,-26);motes.maxEmitBox=new V3(26,5,26);motes.minSize=0.08;motes.maxSize=0.2;
      motes.minLifeTime=4;motes.maxLifeTime=7;motes.direction1=new V3(-0.3,0.15,-0.3);motes.direction2=new V3(0.3,0.5,0.3);
      motes.minEmitPower=0.2;motes.maxEmitPower=0.6;motes.blendMode=BABYLON.ParticleSystem.BLENDMODE_ADD;motes.updateSpeed=1/60;motes.gravity=new V3(0,0,0);
      motes.start();
    }
    const mc=C3(cl.motes);motes.color1=new BABYLON.Color4(mc.r,mc.g,mc.b,0.9);motes.color2=new BABYLON.Color4(mc.r*0.7,mc.g*0.9,mc.b,0.6);motes.colorDead=new BABYLON.Color4(mc.r,mc.g,mc.b,0);
    const pos=navPos();moteEmit.set(pos.x,heightAt(pos.x,pos.z)+0.3,pos.z);
    motes.emitRate=settings.weatherFx&&!state.flying?(cl.motesNight?env.night*env.night*70:18+env.night*20):0;
  }

  /* ---------- lightning ---------- */
  const bolts=[];let boltT=3,boltMat=null,boltGlowMat=null;
  function strikeLightning(near){
    const pos=navPos(),a=Math.random()*Math.PI*2,r=near?3+Math.random()*20:70+Math.random()*420;
    const x=clamp(pos.x+Math.cos(a)*r,-MAP_HALF+10,MAP_HALF-10),z=clamp(pos.z+Math.sin(a)*r,-MAP_HALF+10,MAP_HALF-10),gy=heightAt(x,z);
    env.flash=settings.weatherFx?1:0;
    if(settings.weatherFx){
      if(!boltMat||boltMat.isDisposed?.()){
        boltMat=new BABYLON.StandardMaterial("bolt-mat",scene);boltMat.emissiveColor=new BABYLON.Color3(0.85,0.92,1);boltMat.disableLighting=true;boltMat.fogEnabled=false;
        boltGlowMat=new BABYLON.StandardMaterial("bolt-glow",scene);boltGlowMat.emissiveColor=new BABYLON.Color3(0.5,0.65,1);boltGlowMat.disableLighting=true;boltGlowMat.alpha=0.25;boltGlowMat.fogEnabled=false;
      }
      const pts=[];let px=x+(Math.random()-.5)*60,pz=z+(Math.random()-.5)*60,y=gy+300;pts.push(new V3(px,y,pz));
      while(y>gy+8){y-=14+Math.random()*24;px+=(x-px)*0.28+(Math.random()-.5)*16;pz+=(z-pz)*0.28+(Math.random()-.5)*16;pts.push(new V3(px,Math.max(gy,y),pz));}
      pts.push(new V3(x,gy,z));
      const core=BABYLON.MeshBuilder.CreateTube("bolt",{path:pts,radius:0.45,tessellation:4},scene);core.material=boltMat;core.isPickable=false;
      const glow=BABYLON.MeshBuilder.CreateTube("bolt-g",{path:pts,radius:2.2,tessellation:5},scene);glow.material=boltGlowMat;glow.isPickable=false;
      bolts.push({meshes:[core,glow],t:0.24});
      fxBlast(new V3(x,gy+0.5,z),2.5);
    }
    const d=Math.hypot(pos.x-x,pos.z-z);
    if(settings.envDamage&&!state.flying&&d<10&&!(env.shelter&&env.shelter.precip>0.6))damagePlayer((42-d*3.4)*intensityK(),"LIGHTNING STRIKE");
    if(settings.envDamage&&state.flying&&shipRoot&&V3.Distance(shipRoot.position,new V3(x,shipRoot.position.y,z))<14)shipTakeDamage(14*intensityK(),"lightning");
    if(d<60)camShake=Math.max(camShake,0.5-d/140);
  }
  function updateLightning(dt){
    for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.t-=dt;if(b.t<=0){b.meshes.forEach(m=>m.dispose());bolts.splice(i,1);}}
    env.flash*=Math.exp(-9*dt);
    if(!env.w?.lightning||env.s<0.15)return;
    boltT-=dt;if(boltT>0)return;
    boltT=(1.4+Math.random()*5)/Math.max(0.4,env.s);
    strikeLightning(Math.random()<0.14);
  }

  /* ---------- meteors, craters, meteoric deposits ---------- */
  const meteors=[];let meteorT=8,craterTex=null,meteorMat=null;
  function craterTexture(){
    if(craterTex)return craterTex;
    const t=new BABYLON.DynamicTexture("crater-tex",{width:128,height:128},scene,true),c=t.getContext(),g=c.createRadialGradient(64,64,4,64,64,63);
    g.addColorStop(0,"rgba(30,12,6,0.95)");g.addColorStop(0.35,"rgba(18,14,12,0.92)");g.addColorStop(0.62,"rgba(48,40,34,0.75)");g.addColorStop(0.8,"rgba(70,58,48,0.35)");g.addColorStop(1,"rgba(0,0,0,0)");
    c.clearRect(0,0,128,128);c.fillStyle=g;c.fillRect(0,0,128,128);t.hasAlpha=true;t.update();return craterTex=t;
  }
  function launchMeteor(impact){
    const pos=navPos(),a=Math.random()*Math.PI*2;
    const r=impact==="near"?28+Math.random()*50:impact?110+Math.random()*420:Math.random()*900;
    const tx=clamp(pos.x+Math.cos(a)*r,-MAP_HALF+30,MAP_HALF-30),tz=clamp(pos.z+Math.sin(a)*r,-MAP_HALF+30,MAP_HALF-30),gy=heightAt(tx,tz);
    const h=Math.random()*Math.PI*2,start=new V3(tx-Math.cos(h)*760,gy+(impact?680:560+Math.random()*200),tz-Math.sin(h)*760);
    const end=impact?new V3(tx,gy,tz):new V3(tx+Math.cos(h)*520,gy+280+Math.random()*120,tz+Math.sin(h)*520);
    const mesh=BABYLON.MeshBuilder.CreateSphere("meteor",{diameter:impact?3.4:1.9,segments:6},scene);mesh.isPickable=false;
    if(!meteorMat||meteorMat.isDisposed?.()){meteorMat=new BABYLON.StandardMaterial("meteor-mat",scene);meteorMat.emissiveColor=new BABYLON.Color3(1,0.72,0.4);meteorMat.disableLighting=true;meteorMat.fogEnabled=false;}
    mesh.material=meteorMat;mesh.position.copyFrom(start);
    let ps=null;
    if(settings.weatherFx){
      ps=new BABYLON.ParticleSystem("meteor-trail",260,scene);ps.particleTexture=smokeTexture();ps.emitter=mesh;
      ps.color1=new BABYLON.Color4(1,0.75,0.4,1);ps.color2=new BABYLON.Color4(1,0.4,0.15,0.8);ps.colorDead=new BABYLON.Color4(0.3,0.25,0.25,0);
      ps.minSize=impact?3:1.8;ps.maxSize=impact?6:3.5;ps.minLifeTime=0.5;ps.maxLifeTime=1.1;ps.emitRate=220;ps.blendMode=BABYLON.ParticleSystem.BLENDMODE_ADD;
      ps.minEmitPower=0;ps.maxEmitPower=0.5;ps.updateSpeed=1/60;ps.start();
    }
    meteors.push({mesh,ps,start,end,t:0,dur:impact?3.4:2.3,impact:!!impact});
  }
  function meteorImpact(p){
    fxBlast(p,8);
    const pos=navPos(),d=Math.hypot(pos.x-p.x,pos.z-p.z);
    if(settings.envDamage&&!state.flying&&d<14)damagePlayer(52*(1-d/14)*intensityK(),"METEOR IMPACT");
    camShake=Math.max(camShake,Math.max(0,1.6-d/120));
    if(terrain){
      try{
        const dec=BABYLON.MeshBuilder.CreateDecal("crater",terrain,{position:new V3(p.x,p.y,p.z),normal:terrainNormalAt(p.x,p.z),size:new V3(15,15,15)});
        const m=new BABYLON.StandardMaterial("crater-mat",scene);m.diffuseTexture=craterTexture();m.diffuseTexture.hasAlpha=true;m.useAlphaFromDiffuseTexture=true;
        m.specularColor=new BABYLON.Color3(0,0,0);m.emissiveColor=new BABYLON.Color3(0.16,0.05,0.01);m.zOffset=-2;dec.material=m;dec.parent=worldRoot;dec.isPickable=false;
      }catch(e){}
    }
    // rim boulders, a meteoric iridium deposit and a few loose fragments
    for(let i=0;i<6;i++){
      const a=i/6*Math.PI*2+Math.random()*0.4,x=p.x+Math.cos(a)*6.5,z=p.z+Math.sin(a)*6.5;
      const r=BABYLON.MeshBuilder.CreatePolyhedron("crater-rock",{type:2,size:0.5+Math.random()*0.6},scene);
      r.position.set(x,heightAt(x,z)+0.2,z);r.rotation.set(Math.random()*3,Math.random()*3,0);r.material=materials.ground2;r.parent=worldRoot;r.isPickable=false;
    }
    createCrystal(p.x+1.2,p.z-0.8);
    const dep=resources[resources.length-1];
    if(dep){
      dep.metadata={kind:"mineral",name:"Meteoric Iridium",scanned:false,collectible:true,meteor:true};
      const mm=meteorDepositMat();dep.getChildMeshes().forEach(m=>{m.material=mm;});
    }
    for(let i=0;i<2+Math.floor(Math.random()*2);i++){const a=Math.random()*Math.PI*2;spawnPickup("Meteor Fragment",new V3(p.x+Math.cos(a)*4,p.y+2,p.z+Math.sin(a)*4),1,1.5);}
    if(d<700)toast(`METEOR IMPACT ${Math.round(d)} M ${compassWord(p.x-pos.x,p.z-pos.z)} — METEORIC IRIDIUM DETECTED`);
  }
  let depMat=null;
  function meteorDepositMat(){if(!depMat||depMat.isDisposed?.()){depMat=new BABYLON.StandardMaterial("meteoric-iridium",scene);depMat.diffuseColor=C3("#5b3d8a");depMat.emissiveColor=C3("#7a3cff").scale(0.55);depMat.specularColor=new BABYLON.Color3(0.6,0.5,0.9);}return depMat;}
  const compassWord=(dx,dz)=>["N","NE","E","SE","S","SW","W","NW"][Math.round(bearingTo(dx,dz)/45)%8];
  function updateMeteors(dt){
    for(let i=meteors.length-1;i>=0;i--){
      const m=meteors[i];m.t+=dt;const k=Math.min(1,m.t/m.dur);
      V3.LerpToRef(m.start,m.end,k,m.mesh.position);
      if(k>=1){
        if(m.impact)meteorImpact(m.end);
        if(m.ps){m.ps.stop();const ps=m.ps;setTimeout(()=>ps.dispose(),1500);}
        m.mesh.dispose();meteors.splice(i,1);
      }
    }
    if(env.air<=0)return; // no meteors in space
    meteorT-=dt;if(meteorT>0)return;
    if(env.w?.meteors&&env.s>0.1){
      meteorT=(0.7+Math.random()*2.2)/Math.max(0.4,env.s);
      const roll=Math.random();launchMeteor(roll<0.06?"near":roll<0.32?"far":null);
    }else{meteorT=(150+Math.random()*240)/intensityK();if(settings.dynWeather&&Math.random()<0.5)launchMeteor(Math.random()<0.3?"far":null);} // the odd stray meteor
  }

  /* ---------- volcanic eruptions & lava explosions (IGNIS-7) ---------- */
  const eruption={node:null,ps:[],bombs:[],t:1,dist:0};let lavaT=2,bombMat=null;
  function startEruption(){
    const pos=navPos();let best=null;
    for(let i=0;i<18;i++){const a=Math.random()*Math.PI*2,r=320+Math.random()*360,x=clamp(pos.x+Math.cos(a)*r,-MAP_HALF+60,MAP_HALF-60),z=clamp(pos.z+Math.sin(a)*r,-MAP_HALF+60,MAP_HALF-60),h=heightAt(x,z);if(!best||h>best.h)best={x,z,h};}
    const node=new BABYLON.TransformNode("volcano-vent",scene);node.parent=worldRoot;node.position.set(best.x,best.h,best.z);eruption.node=node;
    if(settings.weatherFx){
      const fire=makeSmoke(node,new V3(0,0,0),6,true,true);fire.emitRate=240;fire.maxLifeTime=1.8;fire.minSize=6;fire.maxSize=14;
      fire.direction1=new V3(-1.5,9,-1.5);fire.direction2=new V3(1.5,16,1.5);fire.minEmitPower=2;fire.maxEmitPower=3.5;
      const smoke=makeSmoke(node,new V3(0,10,0),10,false,true);smoke.emitRate=26;smoke.minSize=26;smoke.maxSize=60;smoke.minLifeTime=8;smoke.maxLifeTime=13;
      smoke.direction1=new V3(-1,6,-1);smoke.direction2=new V3(1,10,1);smoke.color1=new BABYLON.Color4(0.2,0.17,0.16,0.55);
      eruption.ps=[fire,smoke];
    }
    const d=Math.hypot(best.x-pos.x,best.z-pos.z);
    camShake=Math.max(camShake,0.9);
    toast(`VOLCANIC ERUPTION — VENT ${Math.round(d)} M ${compassWord(best.x-pos.x,best.z-pos.z)} · LAVA BOMBS INCOMING`);
  }
  function stopEruption(){
    eruption.ps.forEach(ps=>{ps.stop();setTimeout(()=>ps.dispose(false),9000);});eruption.ps=[];
    const n=eruption.node;eruption.node=null;if(n)setTimeout(()=>{if(!n.isDisposed())n.dispose();},9500);
  }
  function launchBomb(){
    const v=eruption.node.position,pos=navPos(),G=20;
    const start=v.add(new V3(0,6,0)),near=!state.flying&&Math.hypot(pos.x-v.x,pos.z-v.z)<520&&Math.random()<0.22;
    const a=Math.random()*Math.PI*2,r=near?Math.random()*22:30+Math.random()*230;
    const tx=(near?pos.x:v.x)+Math.cos(a)*r,tz=(near?pos.z:v.z)+Math.sin(a)*r,T=near?5.5:3+Math.random()*2.5;
    const target=new V3(tx,heightAt(tx,tz),tz),vel=target.subtract(start).scale(1/T);vel.y+=0.5*G*T;
    if(!bombMat||bombMat.isDisposed?.()){bombMat=new BABYLON.StandardMaterial("lava-bomb",scene);bombMat.emissiveColor=new BABYLON.Color3(1,0.42,0.1);bombMat.disableLighting=true;}
    const mesh=BABYLON.MeshBuilder.CreateSphere("lava-bomb",{diameter:1.8,segments:6},scene);mesh.material=bombMat;mesh.position.copyFrom(start);mesh.isPickable=false;
    const ps=settings.weatherFx?makeSmoke(mesh,new V3(0,0,0),0.8,true,true):null;
    eruption.bombs.push({mesh,ps,vel,G});
  }
  function updateEruption(dt){
    for(let i=eruption.bombs.length-1;i>=0;i--){
      const b=eruption.bombs[i];b.vel.y-=b.G*dt;b.mesh.position.addInPlace(b.vel.scale(dt));
      const p=b.mesh.position;
      if(p.y<=heightAt(p.x,p.z)){
        fxBlast(p.clone(),4.5);const pos=navPos(),d=V3.Distance(pos,p);
        if(settings.envDamage&&!state.flying&&d<8)damagePlayer(34*(1-d/8)*intensityK(),"LAVA BOMB");
        if(b.ps){b.ps.stop();const ps=b.ps;setTimeout(()=>ps.dispose(false),900);}
        b.mesh.dispose();eruption.bombs.splice(i,1);
      }
    }
    const active=!!env.w?.eruption&&env.s>0.2;
    if(active&&!eruption.node)startEruption();
    if(!active&&eruption.node)stopEruption();
    if(eruption.node){eruption.t-=dt;if(eruption.t<=0){eruption.t=(0.45+Math.random()*1.1)/Math.max(0.5,env.s);launchBomb();}}
    // lava explosions: bursts in the lava basins (or vents in the ground) around the player
    if(env.w?.lavaBursts&&env.s>0.2&&!state.flying){
      lavaT-=dt;if(lavaT>0)return;lavaT=(1.2+Math.random()*2.6)/Math.max(0.5,env.s);
      const pos=navPos(),lvl=currentPlanet.basinLevel??-10.5;let pick=null;
      for(let i=0;i<14;i++){const a=Math.random()*Math.PI*2,r=14+Math.random()*150,x=pos.x+Math.cos(a)*r,z=pos.z+Math.sin(a)*r,h=heightAt(x,z);if(h<lvl+1){pick=new V3(x,h,z);break;}if(!pick)pick=new V3(x,h,z);}
      fxBlast(pick,5.5);
      const d=V3.Distance(pos,pick);if(settings.envDamage&&d<9)damagePlayer(28*(1-d/9)*intensityK(),"LAVA EXPLOSION");
    }
  }

  /* ---------- aurora (GLACIES-2) ---------- */
  let aurora=null;
  function buildAurora(){
    const t=new BABYLON.DynamicTexture("aurora-tex",{width:256,height:128},scene,true),c=t.getContext();
    c.clearRect(0,0,256,128);
    for(let x=0;x<256;x+=2){
      const edge=Math.min(1,x/48,(256-x)/48),k=(0.55+0.45*Math.sin(x*0.09)*Math.sin(x*0.023+1.3))*edge*edge,g=c.createLinearGradient(0,128,0,0); // fades out at both ends of each curtain
      g.addColorStop(0,"rgba(80,255,170,0)");g.addColorStop(0.12,`rgba(90,255,170,${0.85*k})`);g.addColorStop(0.55,`rgba(70,210,190,${0.4*k})`);g.addColorStop(1,`rgba(170,90,255,${0.25*k})`);
      c.fillStyle=g;c.fillRect(x,0,2,128);
    }
    t.hasAlpha=true;t.update();t.wrapU=BABYLON.Texture.CLAMP_ADDRESSMODE;
    const root=new BABYLON.TransformNode("aurora",scene),mats=[];
    for(let i=0;i<4;i++){
      const lower=[],upper=[],R=1500+(i%2)*300,h0=130+(i%2)*90,span=1.9,off=i*Math.PI/2-0.6+(i%2)*0.3; // a ring of curtains around the whole sky
      for(let s=0;s<=40;s++){const a=off+(s/40)*span,wob=Math.sin(s*0.45+i)*140;lower.push(new V3(Math.cos(a)*(R+wob),h0,Math.sin(a)*(R+wob)));upper.push(new V3(Math.cos(a)*(R+wob*1.4),h0+520+(i%2)*60,Math.sin(a)*(R+wob*1.4)));}
      const rib=BABYLON.MeshBuilder.CreateRibbon("aurora-band",{pathArray:[lower,upper],sideOrientation:BABYLON.Mesh.DOUBLESIDE},scene);
      const m=new BABYLON.StandardMaterial("aurora-mat-"+i,scene);m.emissiveTexture=t;m.opacityTexture=t;m.disableLighting=true;m.fogEnabled=false;m.backFaceCulling=false;m.alphaMode=BABYLON.Engine.ALPHA_ADD;m.alpha=0;
      rib.material=m;rib.parent=root;rib.isPickable=false;rib.alphaIndex=20;mats.push(m);
    }
    aurora={root,mats,tex:t};
  }
  function updateAurora(dt){
    const vis=settings.weatherFx&&env.w?.aurora?env.vs*(0.15+0.85*env.night):0;
    if(vis<=0.01){if(aurora){aurora.root.dispose(false,true);aurora=null;}return;}
    if(!aurora)buildAurora();
    aurora.root.position.set(camera.position.x,0,camera.position.z);
    aurora.mats.forEach((m,i)=>{m.alpha=vis*(0.6+0.3*Math.sin(time*0.35+i*1.7));});
  }

  /* ---------- wind, shelter, temperature & hazards ---------- */
  function shelterInfo(){
    if(fac.inside)return {name:"RESEARCH FACILITY",precip:1,gas:1,temp:1,wind:1};
    if(state.flying)return {name:"RANGER CABIN",precip:1,gas:1,temp:1,wind:1};
    const p=playerRoot.position;
    if(shipRoot&&!shipSys.crashed&&V3.Distance(p,shipRoot.position)<8)return {name:"UNDER THE RANGER",precip:0.85,gas:0,temp:0.35,wind:0.6};
    for(const q of pois){
      if(q.space)continue;const d=Math.hypot(q.pos.x-p.x,q.pos.z-p.z);
      if(q.kind==="facility"&&d<(q.ir||6)+9)return {name:"FACILITY DOME",precip:1,gas:0.85,temp:0.7,wind:0.95};
      if(q.kind==="wreck"&&d<(q.ir||6)+3)return {name:"WRECK HULL",precip:0.7,gas:0.2,temp:0.3,wind:0.65};
    }
    return null;
  }
  function envThermalDrain(sv){
    const cl=PLANET_CLIMATE[currentPlanet.id],k=clamp(Math.abs(env.ambEff-21)/Math.abs(cl.base-21),0.15,3.2);
    return sv.thermalDrain*k*(1-(env.shelter?.temp||0));
  }
  function envO2Extra(){
    if(!settings.envDamage||state.flying||!env.w?.toxic)return 0;
    return env.w.toxic*env.s*0.9*(1-(env.shelter?.gas||0))*(env.filterT>0?0.1:1);
  }
  // Body temperature on top of the suit's thermal reserve; returns a hazard label or null
  function updateBodyTemp(dt,tethered){
    if(state.flying||tethered||(env.shelter&&env.shelter.temp>=0.7))env.bodyTemp+=(37-env.bodyTemp)*Math.min(1,dt*0.5);
    else if(state.thermal>0)env.bodyTemp+=(37-env.bodyTemp)*Math.min(1,dt*0.25);
    else env.bodyTemp+=clamp((env.ambEff-env.bodyTemp)*0.01,-0.45,0.45)*dt;
    if(state.flying)return null;
    if(env.bodyTemp<35){damagePlayer(Math.min(8,(35-env.bodyTemp)*1.6)*dt,"HYPOTHERMIA",true);return "HYPOTHERMIA";}
    if(env.bodyTemp>39.5){damagePlayer(Math.min(8,(env.bodyTemp-39.5)*1.6)*dt,"HEATSTROKE",true);return "HEATSTROKE";}
    return null;
  }
  function envHazards(dt){
    env.hazardDps=0;
    if(!settings.envDamage||state.flying||state.dead||!env.w)return null;
    const w=env.w,sh=env.shelter||{precip:0,gas:0},prot=env.filterT>0?0.92:0.3;let label=null,dps=0;
    if(w.acid){const d=w.acid*env.s*(1-prot)*(1-sh.precip);if(d>0.02){dps+=d;label="ACID RAIN";}}
    if(w.toxic){const d=w.toxic*env.s*0.9*(1-prot)*(1-sh.gas);if(d>0.02){dps+=d;label=label||"TOXIC GAS";}}
    if(w.shards){const d=w.shards*env.s*(1-prot*0.5)*(1-sh.precip);if(d>0.02){dps+=d;label=label||"ICE SHARDS";}}
    if(dps>0)damagePlayer(dps*dt,label,true);
    env.hazardDps=dps;return label;
  }
  function updateWind(dt){
    env.windDir+=(Math.sin(time*0.05)*0.04+(Math.random()-.5)*0.02)*dt;
    const base=env.w?.wind?env.w.wind*env.s:0;
    env.windSpeed=(1.2+base)*(0.75+0.25*Math.sin(time*0.7)+0.1*Math.sin(time*2.3));
    env.wind.set(Math.cos(env.windDir)*env.windSpeed,0,Math.sin(env.windDir)*env.windSpeed);
    if(!settings.envDamage||env.windSpeed<8)return;
    const push=(env.windSpeed-8)*0.16;
    if(!state.flying&&!state.dead){
      const k=push*(1-(env.shelter?.wind||0))*(playerPhys.grounded?1:1.6);
      playerRoot.position.x+=Math.cos(env.windDir)*k*dt;playerRoot.position.z+=Math.sin(env.windDir)*k*dt;
    }else if(state.flying&&shipRoot&&!shipPhys.autoLanding&&!shipOps.parked)shipPhys.vel.addInPlace(new V3(Math.cos(env.windDir),0,Math.sin(env.windDir)).scale(push*0.9*dt));
  }

  /* ---------- night-active predators ---------- */
  const NIGHT_NAMES={
    lysara:["Lumen Stalker","#3a2a6a","#c38bff"],
    ignis:["Ember Wraith","#3a120a","#ff7a3a"],
    glacies:["Rime Prowler","#24324e","#9fd8ff"],
    sahar:["Dune Phantom","#6e4824","#ffb85c"],
    kora:["Bile Stalker","#425216","#c8ff3d"],
    vespa:["Void Skitter","#363b47","#8cc8ff"],
    aether:["Prism Stalker","#4b2478","#f099ff"],
    boreas:["Squall Prowler","#1d3b66","#7ce0ff"],
    obsidian:["Arc Wraith","#1f263b","#63b8ff"]
  };
  PLANETS.forEach(p=>{
    const base=(EXTRA_SPECIES[p.id]||[]).find(s=>s.behavior==="spitter");if(!base||!NIGHT_NAMES[p.id])return;
    const [name,tint,shot]=NIGHT_NAMES[p.id];
    p.monsters.push({...base,name,tint,shot,hp:Math.round(base.hp*1.5),speed:base.speed*1.3,damage:Math.round(base.damage*1.35),aggro:base.aggro+18,weight:0.55,nocturnal:true});
  });
  function envWeight(c){
    const w=c.weight||0.2,n=env.night;
    if(c.nocturnal)return w*n*n;
    if(c.behavior==="swarm"||c.behavior==="spitter")return w*(0.6+1.4*n);
    return w*(1-0.35*n);
  }
  let duskT=0,wasNight=false;
  function updateNightLife(dt){
    duskT-=dt;if(duskT>0)return;duskT=2;
    const isNight=env.night>0.6;
    if(isNight!==wasNight){wasNight=isNight;if(settings.dayNight&&!state.flying)toast(isNight?"NIGHTFALL — NOCTURNAL PREDATORS ARE HUNTING · FLORA BIOLUMINESCENT":"DAWN — NOCTURNAL SPECIES RETREATING");}
    if(env.dayK>0.8){ // daylight: night hunters slink away once out of sight
      for(let i=monsters.length-1;i>=0;i--){const m=monsters[i];if(m.cfg.nocturnal&&!m.dead&&V3.Distance(m.root.position,playerRoot.position)>55){disposeMonster(m);monsters.splice(i,1);}}
    }
  }

  /* ---------- HUD: clock, readouts, emergency alert ---------- */
  let hudT=0,lastWeatherId=null;
  const hazardous=w=>!!(w&&(w.acid||w.toxic||w.shards||w.lightning||w.eruption||w.lavaBursts||w.meteors||w.wind>=15||(w.temp||0)>=20||(w.temp||0)<=-20));
  function updateEnvHUD(dt,tetherHazard){
    if(!env.w)return; // environment not initialised yet (first frame)
    const inSpace=env.air<=0;
    if(!inSpace&&env.w.id!==lastWeatherId){ // changes made while in space are announced on re-entry
      if(lastWeatherId!==null&&env.amt>0.05&&hazardous(env.w))toast(`WEATHER ALERT — ${env.w.name} · ${env.w.advice||"TAKE CARE"}`);
      lastWeatherId=env.w.id;
    }
    hudT-=dt;if(hudT>0)return;hudT=0.25;
    const day=env.dayK>0.5,W=wState(currentPlanet.id);
    const ck=$("clock");if(ck){const t=`LOCAL ${fmtHour(env.hour)} ${day?"☀":"☾"}`;if(ck.textContent!==t)ck.textContent=t;}
    const er=$("envReadout");if(er){const t=fac.inside?"⌬ INDOORS · SEALED":inSpace?"✦ SPACE · NO WEATHER":`${env.w.icon||""} ${env.w.name} · ${Math.round(env.ambEff)}°C`;if(er.textContent!==t)er.textContent=t;}
    const bt=env.bodyTemp,bb=$("bodyTempBar");
    if(bb){bb.style.width=`${clamp((bt-31)/12,0,1)*100}%`;bb.className=`btemp ${bt<35.5?"cold":bt>39?"hot":""}`;}
    const bv=$("bodyTempValue");if(bv)bv.textContent=`${bt.toFixed(1)}°`;
    const el=$("envLine");
    if(el){
      const sh=env.shelter?env.shelter.name:"OPEN GROUND",f=env.filterT>0?` · FILTER ${Math.ceil(env.filterT)}S`:"";
      el.innerHTML=`<span>AMB <b>${fac.inside?"SEALED":inSpace?"VACUUM":`${Math.round(env.ambEff)}°C`}</b></span><span>SOLAR <b>${Math.round(env.solar*100)}%</b></span><span class="${env.shelter?"ok":""}">${sh}${f}</span>`;
    }
    // Emergency environmental warning banner
    const box=$("envAlert");if(!box)return;
    let main="",sub="",level="";
    const fmtCD=s=>{s=Math.max(0,Math.ceil(s));const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),ss=s%60;return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(ss).padStart(2,"0")}`;};
    if(!inSpace&&W.next&&hazardous(W.next)&&W.warnT>0){
      main=`${W.next.name} Incoming`;sub=fmtCD(W.warnT/settings.timeSpeed);level="warn";
    }else if(hazardous(env.w)&&env.s>0.15){
      const sh=env.shelter;
      main=`${env.w.name}${env.hazardDps>0.05?` · −${env.hazardDps.toFixed(1)} HP/S`:""}`;
      sub=sh&&!state.flying?`SHELTERED — ${sh.name}`:state.flying?"RANGER CABIN SEALED":(env.w.advice||"SEEK SHELTER");
      level=env.hazardDps>0.05?"danger":"warn";
    }
    if(!main&&tetherHazard){main=tetherHazard==="HYPOTHERMIA"?"HYPOTHERMIA — BODY TEMP CRITICAL":"HEATSTROKE — BODY TEMP CRITICAL";sub="RETURN TO THE RANGER OR USE THERMAL GEL [V]";level="danger";}
    if(!settings.envDamage&&level)sub+=" · ENV DAMAGE OFF";
    const key=main+sub+level;
    if(key!==env.alertKey){
      env.alertKey=key;box.classList.toggle("show",!!main);box.classList.toggle("danger",level==="danger");
      if(main){$("envAlertMain").textContent=main;$("envAlertSub").textContent=sub;}
    }
    const vg=$("envVignette");
    if(vg){
      const w=env.w||{},k=settings.weatherFx?env.vs:0;
      let col="",a=0;
      if(w.acid||w.toxic){col="120,160,40";a=0.35*k;}
      else if((w.temp||0)>=20){col="255,110,40";a=0.3*k;}
      else if((w.temp||0)<=-14||env.bodyTemp<35.5){col="190,225,255";a=Math.max(0.3*k,env.bodyTemp<35.5?0.45:0);}
      if(env.bodyTemp>39){col="255,90,40";a=Math.max(a,0.4);}
      vg.style.opacity=state.flying?0:a.toFixed(2);if(col)vg.style.setProperty("--vg",col);
    }
    const fl=$("envFlash");if(fl)fl.style.opacity=(env.flash*0.55).toFixed(2);
  }

  // Removes falling meteors, lava bombs, eruption plumes and lightning flashes at once (new world, or leaving the atmosphere)
  function clearSkyHazards(){
    env.flash=0;
    bolts.forEach(b=>b.meshes.forEach(m=>m.dispose()));bolts.length=0;
    meteors.forEach(m=>{m.mesh.dispose();m.ps&&m.ps.dispose();});meteors.length=0;
    eruption.bombs.forEach(b=>{b.mesh.dispose();b.ps&&b.ps.dispose(false);});eruption.bombs=[];
    eruption.ps.forEach(ps=>ps.dispose(false));eruption.ps=[];
    if(eruption.node){if(!eruption.node.isDisposed())eruption.node.dispose();eruption.node=null;}
  }
  /* ---------- frame hook ---------- */
  function updateEnvironment(dt){
    if(!playerRoot||!currentPlanet||!sun)return;
    const p=currentPlanet;
    if(env.planet!==p.id){ // new world: drop the old world's effects
      env.planet=p.id;clearSkyHazards();
      if(aurora){aurora.root.dispose(false,true);aurora=null;}moonMesh=null;glowBase.clear();lastWeatherId=null;shadowT=0;
    }
    if(settings.dayNight)state.dayClock=(state.dayClock+dt*24/DAY_LENGTH*settings.timeSpeed)%24;
    env.hour=settings.dayNight?localHour(p):13.5;
    PLANETS.forEach(q=>stepWeather(q.id,dt*settings.timeSpeed));
    const W=wState(p.id),base=WEATHER[p.id][0];
    env.w=W.cur;env.amt=W.amt;
    const pos=navPos(),alt=Math.max(0,pos.y-heightAt(pos.x,pos.z)),spaceT=clamp((alt-55)/140,0,1);
    // Weather belongs to the atmosphere: it fades out from 55 M and is gone in low orbit (125 M) and above
    env.air=fac.inside?0:clamp((125-alt)/70,0,1); // none reaches a facility interior either
    if(env.air<=0)clearSkyHazards();
    env.s=W.cur===base?0:W.amt*intensityK()*env.air;
    env.vs=settings.weatherFx?env.s:0;
    env.shelter=shelterInfo();
    const cl=PLANET_CLIMATE[p.id];
    env.amb=cl.base+cl.swing*(env.dayK*2-1)+(settings.envDamage?(W.cur.temp||0)*env.s:0);
    env.ambEff=env.amb-(env.amb<12&&settings.envDamage?Math.max(0,env.windSpeed-4)*0.6:0);
    env.solar=spaceT>0.9?1:env.dayK*(1-0.7*(W.cur.dark||0)*env.s);
    if(env.filterT>0)env.filterT=Math.max(0,env.filterT-dt);
    updateSky(dt);updateShadows(dt);updateWind(dt);updatePrecip(dt,alt);
    updateLightning(dt);updateMeteors(dt);updateEruption(dt);updateAurora(dt);updateNightLife(dt);updateReentry(alt);
  }

  /* ---------- items ---------- */
  Object.assign(ITEM_DEFS,{"Hazard Filter":{cat:"consumable",code:"Hf",rarity:"uncommon",stack:5,key:"Y"},"Meteor Fragment":{cat:"rare",code:"Mf",rarity:"rare",stack:10}});
  Object.assign(ITEM_INFO,{"Hazard Filter":"Seals the suit against acid rain and toxic gas for 150 s · hotkey Y","Meteor Fragment":"Meteoric iridium from impact craters · synthesise Quantum Cores"});
  CONSUMABLES["Hazard Filter"]=()=>{env.filterT=150;};
  RECIPES.push({out:"Hazard Filter",qty:1,cost:{"Carbon":2,"Bio-Gel":1},desc:"Acid & toxic gas protection · 150 s"},
               {out:"Quantum Core",qty:1,cost:{"Meteor Fragment":4,"Ferrite Dust":4},desc:"Synthesised from meteoric iridium"});
  state.inventory["Hazard Filter"]=state.inventory["Hazard Filter"]||1;

  /* ---------- auto-descent (R in flight) ---------- */
  shipPhys.autoDescent=false;let reentryFx=null;
  function toggleAutoDescent(){
    if(!state.flying||!shipRoot||shipSys.crashing||shipSys.crashed)return;
    if(shipPhys.autoDescent){shipPhys.autoDescent=false;toast("AUTO-DESCENT CANCELLED — MANUAL CONTROL");return;}
    if(shipPhys.autoLanding||shipPhys.pulseTarget){toast("AUTOPILOT BUSY — CANCEL LANDING / PULSE DRIVE FIRST");return;}
    const alt=shipRoot.position.y-heightAt(shipRoot.position.x,shipRoot.position.z);
    if(alt<50){toast("ALREADY LOW — HOLD [C] TO DESCEND · [F] TO LAND");return;}
    shipPhys.autoDescent=true;shipPhys.boosting=false;
    toast(`AUTO-DESCENT ENGAGED FROM ${Math.round(alt)} M — LEVELLING OFF AT 40 M · [R] CANCEL · [F] LAND`);
  }
  function autoDescentStep(dt,alt){
    if(!shipPhys.autoDescent)return;
    if(keys.Space||keys.KeyC||keys.ControlLeft||keys.ControlRight){shipPhys.autoDescent=false;toast("AUTO-DESCENT CANCELLED — MANUAL CONTROL");return;}
    shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,0,Math.min(1,dt*2.5));
    shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z,0,Math.min(1,dt*2.5));
    if(alt>46){shipPhys.vel.y=BABYLON.Scalar.Lerp(shipPhys.vel.y,-clamp(alt*0.32,8,95),Math.min(1,dt*2.2));}
    else{shipPhys.vel.y=BABYLON.Scalar.Lerp(shipPhys.vel.y,0,Math.min(1,dt*4));if(Math.abs(shipPhys.vel.y)<1.5){shipPhys.autoDescent=false;toast("DESCENT COMPLETE — HOLDING 40 M · [F] AUTO-LAND · [SPACE] CLIMB");}}
  }
  function updateReentry(alt){
    const hot=state.flying&&shipRoot&&shipPhys.vel.y<-32&&alt>90&&alt<320&&settings.weatherFx;
    if(hot&&!reentryFx){reentryFx=makeSmoke(shipRoot,new V3(0,-1.5,3),2.2,true,true);reentryFx.color1=new BABYLON.Color4(1,0.6,0.3,0.9);}
    if(reentryFx){reentryFx.emitRate=hot?clamp(-shipPhys.vel.y*3,60,300):0;if(!hot&&!state.flying){reentryFx.dispose(false);reentryFx=null;}}
    if(hot)camShake=Math.max(camShake,0.06);
  }

  /* ---------- settings panel (pause menu) ---------- */
  const SETTING_ROWS=[
    ["dayNight","DYNAMIC DAY / NIGHT","Sun & moon cycle, night sky, nocturnal creatures. Off = permanent midday."],
    ["dynWeather","DYNAMIC WEATHER","Storms and planetary events come and go. Off = calm, stable skies."],
    ["weatherFx","WEATHER EFFECTS","Rain, snow, ash, fog, lightning, aurora visuals. Turn off for performance."],
    ["envDamage","ENVIRONMENTAL DAMAGE","Acid, toxic gas, lightning, lava, meteors, wind push & weather temperature."],
    ["shadows","SHADOWS","Real-time sun / moon shadows for the explorer, Ranger and creatures."]
  ];
  let previewRAF=0;const previewFx={};
  function settingsHTML(){
    const seg=(key,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button data-set="${key}" data-v="${v}" class="${String(settings[key])===String(v)?"on":""}">${l}</button>`).join("")}</div>`;
    return `<div class="eyebrow">SYSTEM / SETTINGS</div><h2>ENVIRONMENT</h2>
      <div class="set-grid">
        <div class="set-col">
          ${SETTING_ROWS.map(([k,l,d])=>`<div class="set-row"><div><b>${l}</b><small>${d}</small></div><button class="switch ${settings[k]?"on":""}" data-toggle="${k}" aria-pressed="${settings[k]}"><i></i></button></div>`).join("")}
          <div class="set-row"><div><b>WEATHER INTENSITY</b><small>Storm frequency, density and hazard strength.</small></div>${seg("intensity",[["low","LOW"],["normal","NORMAL"],["extreme","EXTREME"]])}</div>
          <div class="set-row"><div><b>TIME SPEED</b><small>Day length: 12 / 6 / 3 minutes. Weather advances with it.</small></div>${seg("timeSpeed",[[1,"1×"],[2,"2×"],[4,"4×"]])}</div>
        </div>
        <div class="set-col">
          <h4 class="set-h">LIVE PLANET WEATHER</h4>
          ${PLANETS.filter(p=>p.systemId===state.systemId).map(p=>`<div class="wx-card" data-pid="${p.id}"><canvas width="240" height="96"></canvas><div class="wx-info"><b>${p.name}</b><span class="wx-now"></span><small class="wx-meta"></small><small class="wx-next"></small></div></div>`).join("")}
        </div>
      </div>
      <div class="set-actions"><button class="ghost-btn" id="settingsBack">← BACK</button><button class="primary-btn" id="settingsResume">RESUME EXPEDITION</button></div>`;
  }
  function openSettings(){
    if(!state.paused)togglePause();
    $("pauseMain").classList.add("hidden");const box=$("settingsBox");box.classList.remove("hidden");box.innerHTML=settingsHTML();
    box.onclick=e=>{
      const t=e.target.closest("[data-toggle]");
      if(t){settings[t.dataset.toggle]=!settings[t.dataset.toggle];saveSettings();t.classList.toggle("on",settings[t.dataset.toggle]);t.setAttribute("aria-pressed",settings[t.dataset.toggle]);return;}
      const s=e.target.closest("[data-set]");
      if(s){settings[s.dataset.set]=s.dataset.set==="timeSpeed"?Number(s.dataset.v):s.dataset.v;saveSettings();s.parentElement.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b===s));return;}
      if(e.target.id==="settingsBack")showPauseMain();
      if(e.target.id==="settingsResume")togglePause();
    };
    cancelAnimationFrame(previewRAF);let last=performance.now();
    const loop=now=>{const dt=Math.min(0.05,(now-last)/1000);last=now;drawPreviews(dt,now/1000);if(!$("settingsBox").classList.contains("hidden"))previewRAF=requestAnimationFrame(loop);};
    previewRAF=requestAnimationFrame(loop);
  }
  function showPauseMain(){cancelAnimationFrame(previewRAF);$("settingsBox")?.classList.add("hidden");$("pauseMain")?.classList.remove("hidden");}
  function drawPreviews(dt,t){
    document.querySelectorAll(".wx-card").forEach(card=>{
      const p=PLANETS.find(x=>x.id===card.dataset.pid),cv=card.querySelector("canvas"),ctx=cv.getContext("2d"),Wd=cv.width,H=cv.height;
      const W=wState(p.id),w=W.cur,base=WEATHER[p.id][0],cl=PLANET_CLIMATE[p.id];
      const hour=settings.dayNight?localHour(p):13.5,th=(hour-6)/12*Math.PI,el=Math.sin(th),day=sstep(-0.1,0.22,el),sunset=Math.exp(-(((el-0.04)/0.13)**2));
      const s=w===base?0:W.amt*intensityK(),vs=settings.weatherFx?s:0;
      const mixH=(a,b,k)=>lerpC(C3(a),C3(b),clamp(k,0,1)).toHexString();
      const fogK=w.fogColor?Math.min(0.8,0.55*vs):0;
      const skyTop=mixH(mixH(cl.night,p.skyTop,day),w.fogColor||p.skyTop,fogK*0.6);
      const hor=mixH(mixH(cl.night,p.skyHorizon,day),w.fogColor||cl.sunset,w.fogColor?fogK:sunset*0.5);
      const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,skyTop);g.addColorStop(1,hor);ctx.fillStyle=g;ctx.fillRect(0,0,Wd,H);
      const fx=previewFx[p.id]||(previewFx[p.id]={parts:[],flash:0,meteors:[],stars:Array.from({length:40},()=>[Math.random()*Wd,Math.random()*H*0.6,Math.random()])});
      if(day<0.7){ctx.fillStyle=`rgba(230,240,255,${(1-day)*0.8})`;fx.stars.forEach(([x,y,k])=>ctx.fillRect(x,y,k>0.8?1.6:1,k>0.8?1.6:1));}
      // sun / moon
      const sx=Wd*(0.5-Math.cos(th)*0.42),sy=H*0.78-el*H*0.62;
      if(el>-0.15){ctx.fillStyle=`rgba(255,${220-sunset*80|0},${150-sunset*80|0},${clamp(el*4+0.6,0,1)})`;ctx.beginPath();ctx.arc(sx,sy,6,0,Math.PI*2);ctx.fill();}
      const mx=Wd*(0.5+Math.cos(th)*0.42),my=H*0.78+el*H*0.62;
      if(el<0.15){ctx.fillStyle="rgba(220,226,235,0.9)";ctx.beginPath();ctx.arc(mx,my,4.5,0,Math.PI*2);ctx.fill();}
      // aurora
      if(w.aurora&&vs>0){ctx.save();ctx.globalCompositeOperation="lighter";for(let i=0;i<3;i++){const gg=ctx.createLinearGradient(0,10,0,50);gg.addColorStop(0,"rgba(170,90,255,0)");gg.addColorStop(1,`rgba(90,255,170,${0.4*vs*(0.2+0.8*(1-day))})`);ctx.fillStyle=gg;ctx.beginPath();ctx.moveTo(0,46);for(let x=0;x<=Wd;x+=8)ctx.lineTo(x,40+Math.sin(x*0.05+t*0.8+i*2)*8-i*5);ctx.lineTo(Wd,10);ctx.lineTo(0,10);ctx.closePath();ctx.fill();}ctx.restore();}
      // terrain silhouette from the real height function
      ctx.fillStyle=mixH(cl.night,p.ground,0.25+0.6*day);ctx.beginPath();ctx.moveTo(0,H);
      for(let x=0;x<=Wd;x+=4){const h=p.heightFn((x/Wd-0.5)*2400,300);ctx.lineTo(x,H*0.8-h*0.32);}
      ctx.lineTo(Wd,H);ctx.closePath();ctx.fill();
      if(w.eruption&&vs>0){ctx.fillStyle=`rgba(255,110,40,${0.7*vs})`;ctx.beginPath();ctx.arc(Wd*0.72,H*0.42,5+Math.sin(t*6)*1.5,0,Math.PI*2);ctx.fill();}
      // particles
      const P=PRECIP[w.precip],want=P&&vs>0?Math.round((w.precip==="snow"||w.precip==="ash"||w.precip==="drift"?60:90)*Math.min(1.6,vs)):0;
      while(fx.parts.length<want)fx.parts.push({x:Math.random()*Wd,y:Math.random()*H,v:0.6+Math.random()*0.6});
      fx.parts.length=Math.min(fx.parts.length,want);
      const wind=(w.wind||1)*0.6,fall=w.precip==="snow"||w.precip==="ash"?16:w.precip==="drift"?4:140;
      fx.parts.forEach(q=>{
        q.y+=fall*q.v*dt;q.x+=(wind*(w.precip==="drift"?8:2))*q.v*dt;if(q.y>H){q.y=-4;q.x=Math.random()*Wd;}if(q.x>Wd)q.x-=Wd;
        if(P.stretch){ctx.strokeStyle=`rgba(${P.c[0]*255|0},${P.c[1]*255|0},${P.c[2]*255|0},${P.c[3]})`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-wind*0.6,q.y-7);ctx.stroke();}
        else{ctx.fillStyle=`rgba(${P.c[0]*255|0},${P.c[1]*255|0},${P.c[2]*255|0},${P.c[3]})`;ctx.fillRect(q.x,q.y,1.8,1.8);}
      });
      if(w.meteors&&vs>0&&Math.random()<dt*1.6*vs)fx.meteors.push({x:Math.random()*Wd,y:-4,l:0});
      fx.meteors=fx.meteors.filter(m=>{m.x+=90*dt;m.y+=60*dt;m.l+=dt;ctx.strokeStyle="rgba(255,200,140,0.9)";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x-14,m.y-9);ctx.stroke();return m.l<1.2;});
      if(w.lightning&&vs>0&&Math.random()<dt*0.7*vs)fx.flash=1;
      if(fx.flash>0.02){ctx.fillStyle=`rgba(230,240,255,${fx.flash*0.6})`;ctx.fillRect(0,0,Wd,H);fx.flash*=Math.exp(-8*dt);}
      if(w.fog&&w.fog>2&&vs>0){ctx.fillStyle=w.fogColor||"#ccc";ctx.globalAlpha=Math.min(0.6,0.12*w.fog*vs);ctx.fillRect(0,H*0.35,Wd,H);ctx.globalAlpha=1;}
      // text
      const amb=cl.base+cl.swing*(day*2-1)+(settings.envDamage?(w.temp||0)*s:0);
      card.querySelector(".wx-now").textContent=`${w.icon||""} ${w.name}${W.amt<0.95&&w!==base?" (BUILDING)":""}`;
      card.querySelector(".wx-meta").textContent=`${fmtHour(hour)} ${day>0.5?"DAY":"NIGHT"} · ${Math.round(amb)}°C${p.id===currentPlanet.id?" · YOU ARE HERE":""}`;
      card.querySelector(".wx-next").textContent=!settings.dynWeather?"DYNAMIC WEATHER OFF":W.next?`NEXT: ${W.next.name} IN ${Math.ceil(Math.max(W.warnT,0)/settings.timeSpeed)}S`:`CHANGES IN ~${Math.ceil(W.t/settings.timeSpeed)}S`;
      card.classList.toggle("here",p.id===currentPlanet.id);
    });
  }
  // wiring
  $("settingsBtn")?.addEventListener("click",openSettings);
  $("settingsTopBtn")?.addEventListener("click",openSettings);
  window.addEventListener("keydown",e=>{
    if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA")||e.repeat)return;
    if(e.code==="KeyO"){if(!$("settingsBox").classList.contains("hidden"))showPauseMain();else openSettings();}
    if(state.paused||state.dead)return;
    if(e.code==="KeyR"&&state.flying)toggleAutoDescent();
    if(e.code==="KeyY"&&!state.flying)useItem("Hazard Filter");
  });

  /* ======================================================================
     TACTICAL GEAR: Torch (L), Spaceship Headlights (P), & IGI Binoculars (B)
     Battery-powered & automatically recharged aboard / near the Ranger ship.
     ====================================================================== */
  const BINO_ZOOMS = [
    { label: "2X", fov: 0.46 },
    { label: "4X", fov: 0.23 },
    { label: "8X", fov: 0.115 },
    { label: "12X", fov: 0.077 }
  ];
  const gear = {
    torchOn: false, torchBatt: 100,
    headlightsOn: false,
    binoOn: false, binoBatt: 100, binoZoomIdx: 1, binoMode: 0, // 0: OPTIC, 1: NV, 2: THERMAL
    torchLight: null, shipLight: null, beamCones: [],
    binoCv: null, binoCtx: null, binoRange: 0, binoRangeT: 0
  };
  const binoFov = () => BINO_ZOOMS[gear.binoZoomIdx].fov;
  function ensureTacticalLights(){
    if(!scene)return;
    if(!gear.torchLight){
      // Babylon default falloff evaluates pow(cosAngle, exponent) with cutoff at cos(angle/2).
      // pow(cos(1.55/2), 18) ≈ 0.002 -> completely seamless fade into darkness with ZERO hard circle edge!
      const tl=new BABYLON.SpotLight("torch-spot",new BABYLON.Vector3(0,2,0),new BABYLON.Vector3(0,0,1),1.55,18.0,scene);
      tl.diffuse=new BABYLON.Color3(1.0,0.95,0.84);
      tl.specular=new BABYLON.Color3(0.45,0.42,0.38);
      tl.range=130;
      tl.intensity=0;
      gear.torchLight=tl;
    }
    if(shipRoot&&!gear.shipLight){
      // Invisible wide headlight spotlight only (no visible cone meshes!) — pow(cos(1.6/2), 12) ≈ 0.013 smooth edge
      const sl=new BABYLON.SpotLight("ship-headlight",new BABYLON.Vector3(0,1.2,4.8),new BABYLON.Vector3(0,0,1),1.60,12.0,scene);
      sl.diffuse=new BABYLON.Color3(0.96,0.97,1.0);
      sl.specular=new BABYLON.Color3(0.5,0.55,0.62);
      sl.range=300;
      sl.intensity=0;
      sl.parent=shipRoot;
      gear.shipLight=sl;
      gear.beamCones=[];
    }
  }
  function toggleTorch(){
    if(state.flying||state.dead||state.paused)return;
    if(!gear.torchOn&&gear.torchBatt<=1){toast("TORCH BATTERY EMPTY — RECHARGE AT RANGER");return;}
    gear.torchOn=!gear.torchOn;
    toast(gear.torchOn?`TORCH ON · BATTERY ${Math.round(gear.torchBatt)}%`:"TORCH OFF");
  }
  function toggleHeadlights(){
    if(!state.flying||state.dead||state.paused)return;
    if(!gear.headlightsOn&&shipSys.fuel<=0){toast("NO SHIP POWER — LOAD FUEL CELLS [K]");return;}
    gear.headlightsOn=!gear.headlightsOn;
    toast(gear.headlightsOn?"SHIP HEADLIGHTS ON [P]":"SHIP HEADLIGHTS OFF");
  }
  function toggleBinoculars(forceState=null){
    if(state.flying||state.dead||state.paused)return;
    const next=forceState!==null?forceState:!gear.binoOn;
    if(next&&gear.binoBatt<=1){toast("BINOCULARS BATTERY EMPTY — RECHARGE AT RANGER");return;}
    gear.binoOn=next;
    if(!next)gear.binoMode=0;
    else gear.binoRangeT=0;
    setPlayerBodyVisible(!next&&!camState.fpMode&&!weaponState.scoped);
    toast(next?`BINOCULARS · ${BINO_ZOOMS[gear.binoZoomIdx].label} · ${Math.round(gear.binoBatt)}% BATT`:"BINOCULARS STOWED");
    updateCamera(0);
  }
  function toggleBinoMode(m){
    if(!gear.binoOn)return;
    gear.binoMode=gear.binoMode===m?0:m;
    const name=gear.binoMode===1?"NIGHT VISION ON":gear.binoMode===2?"THERMAL VISION ON":"STANDARD OPTICS";
    toast(`BINOCULARS — ${name}`);
  }
  function cycleBinoZoom(dir){
    gear.binoZoomIdx=clamp(gear.binoZoomIdx+dir,0,BINO_ZOOMS.length-1);
    toast(`OPTICAL ZOOM — ${BINO_ZOOMS[gear.binoZoomIdx].label}`);
  }
  function computeBinoRange(){
    const o=aimOrigin,d=aimDir;let best=2500;
    for(const m of monsters){
      if(m.dead||!m.root||m.root.isDisposed?.())continue;
      const oc=monsterCenter(m).subtract(o),t=V3.Dot(oc,d);
      if(t>2&&t<best&&oc.subtract(d.scale(t)).length()<Math.max(m.radius*1.4,1.8))best=t;
    }
    if(shipRoot){
      const oc=shipRoot.position.subtract(o),t=V3.Dot(oc,d);
      if(t>3&&t<best&&oc.subtract(d.scale(t)).length()<7.5)best=t;
    }
    for(const poi of pois){
      const oc=poi.pos.subtract(o),t=V3.Dot(oc,d);
      if(t>5&&t<best&&oc.subtract(d.scale(t)).length()<18)best=t;
    }
    const th=rayTerrain(o,d,best);
    if(th>0&&th<best)best=th;
    return best;
  }
  function drawBinocularsHUD(dt){
    const cv=gear.binoCv||(gear.binoCv=$("binoCanvas"));if(!cv)return;
    const ctx=gear.binoCtx||(gear.binoCtx=cv.getContext("2d"));
    if(!gear.binoOn||state.flying){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);return;}
    const dpr=Math.min(2,window.devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;
    if(!W||!H)return;
    if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);

    // Refresh laser rangefinder ~8 Hz
    gear.binoRangeT-=dt;
    if(gear.binoRangeT<=0){gear.binoRangeT=0.12;gear.binoRange=computeBinoRange();}

    const cx=W/2,cy=H/2;
    const nv=gear.binoMode===1,th=gear.binoMode===2;
    // Muted military sage/olive monochrome (no bright neon bloom)
    const G=th?"rgba(214,228,208,0.88)":nv?"rgba(158,208,136,0.92)":"rgba(152,198,128,0.86)";
    const GD=th?"rgba(182,202,176,0.44)":nv?"rgba(128,176,108,0.50)":"rgba(122,166,102,0.46)";
    const WARN="#d87568";

    // Thermal Vision: line-of-sight heat signatures, contrast against the planet's ambient temperature
    if(th&&camera)drawThermalSignatures(ctx,W,H);

    ctx.strokeStyle=G;ctx.fillStyle=G;ctx.lineWidth=1.1;
    ctx.shadowColor="rgba(0,0,0,0.5)";ctx.shadowBlur=1.5;

    // 1. Center optical reticle: clean simple hairline cross + single dot (no futuristic graphics)
    ctx.beginPath();
    ctx.moveTo(cx-62,cy);ctx.lineTo(cx-8,cy);
    ctx.moveTo(cx+8,cy);ctx.lineTo(cx+62,cy);
    ctx.moveTo(cx,cy-48);ctx.lineTo(cx,cy-8);
    ctx.moveTo(cx,cy+8);ctx.lineTo(cx,cy+48);
    ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy,1.4,0,Math.PI*2);ctx.fill();

    // 2. Upper-edge compass: thin directional rule, small vertical ticks, W / N / E, triangle caret & range/heading
    const hdg=((Math.round((camState.yaw*180/Math.PI)%360)+360)%360);
    const hScaleY=H*0.145,hHalf=Math.min(255,W*0.215),pxPerDeg=5.6;
    ctx.save();
    ctx.beginPath();ctx.rect(cx-hHalf-16,hScaleY-26,hHalf*2+32,48);ctx.clip();
    ctx.strokeStyle=GD;ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(cx-hHalf,hScaleY);ctx.lineTo(cx+hHalf,hScaleY);ctx.stroke();
    const startD=Math.floor((hdg-hHalf/pxPerDeg)/5)*5;
    const endD=Math.ceil((hdg+hHalf/pxPerDeg)/5)*5;
    ctx.textAlign="center";
    for(let deg=startD;deg<=endD;deg+=5){
      const x=cx+(deg-hdg)*pxPerDeg;
      if(x<cx-hHalf||x>cx+hHalf)continue;
      const d360=((deg%360)+360)%360;
      const major=d360%45===0,med=d360%15===0;
      ctx.strokeStyle=major?G:GD;
      ctx.beginPath();ctx.moveTo(x,hScaleY);ctx.lineTo(x,hScaleY+(major?-6:med?-3:3));ctx.stroke();
      if(major){
        ctx.fillStyle=G;ctx.font="500 11px 'IBM Plex Mono',monospace";
        ctx.fillText({0:"N",45:"NE",90:"E",135:"SE",180:"S",225:"SW",270:"W",315:"NW"}[d360],x,hScaleY-10);
      }
    }
    ctx.restore();
    // Subtle end caps & center upward pointer + distance/heading underneath
    ctx.strokeStyle=G;ctx.lineWidth=1;
    ctx.beginPath();
    ctx.moveTo(cx-hHalf,hScaleY-4);ctx.lineTo(cx-hHalf,hScaleY+4);
    ctx.moveTo(cx+hHalf,hScaleY-4);ctx.lineTo(cx+hHalf,hScaleY+4);
    ctx.stroke();
    ctx.fillStyle=G;
    ctx.beginPath();ctx.moveTo(cx,hScaleY+2);ctx.lineTo(cx-3.5,hScaleY+8);ctx.lineTo(cx+3.5,hScaleY+8);ctx.closePath();ctx.fill();
    const rngStr=gear.binoRange>=1000?`${(gear.binoRange/1000).toFixed(1)} KM`:`${Math.round(gear.binoRange)} M`;
    ctx.font="500 10.5px 'IBM Plex Mono',monospace";ctx.textAlign="center";
    ctx.fillText(gear.binoRange>=2450?">2.4 KM":rngStr,cx,hScaleY+22);

    // 3. Left-side Range indicator with thin hairline underline
    const rngX=Math.max(W*0.10,cx-Math.min(480,W*0.39));
    const rngY=cy-H*0.035;
    ctx.textAlign="left";ctx.fillStyle=G;ctx.font="500 11px 'IBM Plex Mono',monospace";
    ctx.fillText(`RANGE  ${gear.binoRange>=2450?">2.4 KM":rngStr}`,rngX,rngY);
    ctx.strokeStyle=GD;ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(rngX,rngY+8);ctx.lineTo(rngX+98,rngY+8);ctx.stroke();

    // 4. Right-side Vertical Magnification / Zoom scale (capped line + bowtie pointer)
    const zX=Math.min(W*0.89,cx+Math.min(470,W*0.38));
    const zTop=cy-H*0.16,zBot=cy+H*0.15,zH=zBot-zTop;
    ctx.strokeStyle=GD;ctx.lineWidth=1.1;
    ctx.beginPath();
    ctx.moveTo(zX,zTop);ctx.lineTo(zX,zBot);
    ctx.moveTo(zX-6,zTop);ctx.lineTo(zX+6,zTop);
    ctx.moveTo(zX-6,zBot);ctx.lineTo(zX+6,zBot);
    ctx.stroke();
    // Minor ticks between caps
    for(let k=1;k<9;k++){
      const ty=zTop+(zH*k)/9;
      ctx.beginPath();ctx.moveTo(zX-3.5,ty);ctx.lineTo(zX+3.5,ty);ctx.stroke();
    }
    // Labels for each magnification stop (top = 12X, bottom = 2X)
    const nZ=BINO_ZOOMS.length;
    ctx.font="500 9.5px 'IBM Plex Mono',monospace";ctx.textAlign="left";
    for(let i=0;i<nZ;i++){
      const frac=1-i/(nZ-1); // 0 -> bottom (2X), 1 -> top (12X)
      const zy=zTop+frac*zH;
      const active=i===gear.binoZoomIdx;
      ctx.fillStyle=active?G:GD;
      ctx.fillText(BINO_ZOOMS[i].label,zX+10,zy+3);
      if(active){
        // Horizontal bowtie / double-triangle pointer hugging the active zoom stop
        ctx.fillStyle=G;
        ctx.beginPath();
        ctx.moveTo(zX-2,zy);ctx.lineTo(zX-8,zy-4);ctx.lineTo(zX-8,zy+4);ctx.closePath();
        ctx.moveTo(zX+2,zy);ctx.lineTo(zX+8,zy-4);ctx.lineTo(zX+8,zy+4);ctx.closePath();
        ctx.fill();
      }
    }

    // 5. Bottom-left: Minimal Scan Mode text
    const modeLabel=th?"THERMAL":nv?"NIGHT VISION":"OPTICS";
    ctx.textAlign="left";ctx.font="500 10.5px 'IBM Plex Mono',monospace";ctx.fillStyle=G;
    ctx.fillText(`MODE : ${modeLabel}`,cx-Math.min(340,W*0.26),H*0.855);

    // 6. Bottom-right: Compact Battery readout + outlined mini battery icon
    const lowB=gear.binoBatt<18;
    const bx=cx+Math.min(340,W*0.26),by=H*0.855;
    ctx.textAlign="right";ctx.fillStyle=lowB?WARN:G;ctx.font="500 10.5px 'IBM Plex Mono',monospace";
    ctx.fillText(`BAT ${Math.round(gear.binoBatt)}%`,bx-24,by);
    const iw=18,ih=9,ix=bx-18,iy=by-6.5;
    ctx.strokeStyle=lowB?WARN:G;ctx.lineWidth=1;
    ctx.strokeRect(ix,iy,iw,ih);
    ctx.fillStyle=lowB?WARN:G;
    ctx.fillRect(ix+iw,iy+2.5,2,4);
    ctx.fillRect(ix+1.5,iy+1.5,(iw-3)*clamp(gear.binoBatt/100,0,1),ih-3);
    ctx.shadowBlur=0;
    drawBinoIntel(ctx,W,H,G,GD);
  }
  function updateTacticalGear(dt){
    ensureTacticalLights();
    const near=atShip();
    // Auto-recharge Torch & Binoculars while inside/near the Ranger ship
    if(near){
      if(!gear.torchOn||state.flying)gear.torchBatt=Math.min(100,gear.torchBatt+14*dt);
      if(!gear.binoOn||state.flying)gear.binoBatt=Math.min(100,gear.binoBatt+12*dt);
    }
    // Torch (flashlight) update
    const torchActive=gear.torchOn&&!state.flying&&!state.dead&&gear.torchBatt>0;
    if(torchActive){
      gear.torchBatt=Math.max(0,gear.torchBatt-1.35*dt);
      if(gear.torchBatt<=0){gear.torchOn=false;toast("TORCH BATTERY DEPLETED — RECHARGE AT RANGER");}
    }
    if(gear.torchLight){
      if(torchActive&&camera){
        // Offset subtly forward & slightly right so the beam sweeps naturally across terrain without a centered ring
        const fwd=aimDir;
        gear.torchLight.position.set(
          camera.position.x+fwd.z*0.28+fwd.x*0.35,
          camera.position.y-0.12,
          camera.position.z-fwd.x*0.28+fwd.z*0.35
        );
        gear.torchLight.direction.copyFrom(fwd);
        const flicker=gear.torchBatt<15?(Math.sin(time*38)>-0.35?1:0.25):1;
        gear.torchLight.intensity=5.0*flicker;
      }else{
        gear.torchLight.intensity=0;
      }
    }
    // Spaceship headlights update (pure invisible spotlight — illuminates ground without any cone meshes)
    const hlActive=gear.headlightsOn&&state.flying&&!state.dead&&shipSys.fuel>0;
    if(hlActive){burnFuel(dt,0.035);}
    else if(gear.headlightsOn&&shipSys.fuel<=0){gear.headlightsOn=false;toast("HEADLIGHTS OFF — NO FUEL");}
    if(gear.shipLight){
      gear.shipLight.intensity=hlActive?6.2:0;
    }
    // Binoculars battery & night/thermal ambient illumination boost
    if(gear.binoOn&&!state.flying&&!state.dead){
      const drain=gear.binoMode===2?1.45:gear.binoMode===1?1.1:0.35;
      gear.binoBatt=Math.max(0,gear.binoBatt-drain*dt);
      if(gear.binoBatt<=0){toggleBinoculars(false);toast("BINOCULARS BATTERY DEPLETED — RECHARGE AT RANGER");}
      else if(hemi){
        if(gear.binoMode===1)hemi.intensity=Math.max(hemi.intensity,1.55); // NV intensifies dark nights!
        else if(gear.binoMode===2)hemi.intensity=Math.max(hemi.intensity,1.05);
      }
    }else if(gear.binoOn&&(state.flying||state.dead)){
      gear.binoOn=false;gear.binoMode=0;
    }
    updateBinoIntel(dt);
    updateBinoTouch();
    drawBinocularsHUD(dt);
    // Sync compact bottom-left active tool icon & highlight
    const tb=$("eqToolBtn"),ti=$("eqToolIcon");
    if(tb&&ti){
      const torchActive=!!gear.torchOn&&!gear.binoOn;
      tb.classList.toggle("active",!!(gear.binoOn||gear.torchOn));
      const mode=torchActive?"torch":"bino";
      if(tb.dataset.mode!==mode){
        tb.dataset.mode=mode;
        ti.innerHTML=mode==="torch"
          ?`<path d="M9 2h6v3l2 3v3h-2v9a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-9H7V8l2-3V2zm3 11a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z"/>`
          :`<path d="M5 6h4l1 4h4l1-4h4l1.5 6.5a4.5 4.5 0 1 1-8.8 1.5h-.4a4.5 4.5 0 1 1-8.8-1.5L5 6zm2 9.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>`;
      }
    }
  }

  /* ======================================================================
     MOBILE / TOUCH — landscape phone play (tuned for ~915×412 CSS px, e.g. realme GT 6T)
       · Left: analog joystick (walk, full push = sprint · ship: thrust / reverse + yaw).
       · Right half of the screen: drag to look / free-look.
       · Right thumb cluster: context buttons that send the same key codes the keyboard does,
         so every existing handler (F board/land, G collect, E scan, R reload / auto-descent …) just works.
       · ☰ menu sheet for panels, scanner, camera, flight systems, fullscreen.
       · Render resolution capped for phone GPUs; shadows off by default; lighter weather particles.
     ====================================================================== */
  const IS_TOUCH=location.search.includes("touch")||matchMedia("(pointer: coarse)").matches||(navigator.maxTouchPoints>0&&/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));
  const touchMove={x:0,y:0,mag:0};
  const touchUI={root:null,stickId:null,lookId:null,lastX:0,lastY:0,flightKeys:new Set(),held:new Map(),aimToggle:false};
  function vKey(code,down){window.dispatchEvent(new KeyboardEvent(down?"keydown":"keyup",{code,key:code,bubbles:true}));}
  // Same camera code as the mouse (see the pointermove handler)
  function applyLook(dx,dy){
    dx=clamp(dx,-60,60);dy=clamp(dy,-60,60);
    if(dx===0&&dy===0)return;
    camState.lastLook=time;
    const sens=MOUSE_SENSITIVITY*lookSensitivity();
    if(state.flying){
      camState.shipYawOffset+=dx*sens;
      camState.shipPitch=Math.max(-0.42,Math.min(0.85,camState.shipPitch+dy*sens));
    }else{
      camState.yaw+=dx*sens;
      const fpLike=camState.fpMode||weaponState.scoped;
      camState.pitch=Math.max(fpLike?-0.9:-0.48,Math.min(fpLike?0.9:1.05,camState.pitch+dy*sens));
      if(camState.fpMode){fpSway.x=clamp(fpSway.x-dx*0.001,-0.045,0.045);fpSway.y=clamp(fpSway.y+dy*0.0008,-0.035,0.035);}
    }
  }
  // [id, label, key code | action, mode: foot|fly|both, hold?]
  const TOUCH_BTNS=[
    ["fire","FIRE","fire","both",true],
    ["aim","AIM","aim","foot"],
    ["jump","JUMP","Space","foot",true],
    ["reload","RLD","KeyR","foot"],
    ["use","USE","KeyG","foot"],
    ["scan","SCAN","KeyE","foot"],
    ["board","BOARD","KeyF","foot"],
    ["wpn","WPN","wpn","foot"],
    ["zoom","ZOOM","zoom","foot"],
    ["climb","▲ UP","Space","fly",true],
    ["desc","▼ DOWN","KeyC","fly",true],
    ["boost","BOOST","ShiftLeft","fly",true],
    ["brake","BRAKE","KeyX","fly",true],
    ["pup","NOSE ▲","ArrowUp","fly",true],
    ["pdn","NOSE ▼","ArrowDown","fly",true],
    ["land","LAND","KeyF","fly"],
    ["auto","AUTO ↓","KeyR","fly"],
    ["dock","DOCK","KeyG","fly"]
  ];
  const ITEM_BTNS=[["Med Injector","MED","KeyZ"],["O₂ Canister","O₂","KeyX"],["Thermal Gel","GEL","KeyV"],["Hazard Filter","FLT","KeyY"]];
  const MENU_ITEMS=[
    ["inventory","▤","INVENTORY",()=>openPanel("inventory")],["craft","⚒","CRAFT",()=>openPanel("craft")],
    ["map","◎","MAPS",()=>openPanel("map")],["ship","⛭","SHIP",()=>openPanel("ship")],["log","✧","LOGBOOK",()=>openPanel("discoveries")],
    ["scanner","⌖","SCANNER","KeyN"],["view","◐","VIEW",()=>vKey(state.flying?"KeyV":"KeyQ",true)],
    ["pulse","➤","PULSE DRIVE","KeyH","fly"],["gear","⊥","GEAR","KeyB","fly"],["stab","≡","STABILIZER","KeyL","fly"],
    ["hatch","▯","HATCH",()=>toggleHatch(),"fly"],["engine","◉","ENGINE",()=>toggleEngine(),"fly"],["seat","⑁","SEAT / CABIN",()=>toggleSeat(),"fly"],["recall","▲","RECALL SHIP",()=>recallShip()],
    ["settings","⚙","SETTINGS",()=>openSettings()],["full","⛶","FULLSCREEN",()=>goFullscreen(true)]
  ];
  function goFullscreen(toggle){
    const d=document,el=d.documentElement;
    if(d.fullscreenElement||d.webkitFullscreenElement){if(toggle)(d.exitFullscreen||d.webkitExitFullscreen).call(d);return;}
    const req=el.requestFullscreen||el.webkitRequestFullscreen;
    if(req)Promise.resolve(req.call(el,{navigationUI:"hide"})).then(()=>screen.orientation?.lock?.("landscape").catch(()=>{})).catch(()=>{});
  }
  function buildTouchUI(){
    const shell=$("game-shell");shell.classList.add("touch");
    const ui=document.createElement("div");ui.id="touchUI";ui.className="touch-ui";
    ui.innerHTML=`<div class="tl-look" id="tLook"></div>
      <div class="t-stick" id="tStick"><div class="t-base"><i></i><i></i><i></i><i></i></div><div class="t-knob" id="tKnob"></div><span class="t-stick-lbl" id="tStickLbl">MOVE</span></div>
      <div class="t-items" id="tItems">${ITEM_BTNS.map(([n,l,k])=>`<button class="t-btn t-item" data-key="${k}" data-item="${n}"><b>${l}</b><em></em></button>`).join("")}</div>
      <div class="t-cluster" id="tCluster">${TOUCH_BTNS.map(([id,l,k,m,h])=>`<button class="t-btn t-${id}" data-id="${id}" data-key="${k}" data-mode="${m}" ${h?'data-hold="1"':""}><b>${l}</b><em></em></button>`).join("")}</div>
      <button class="t-menu-btn" id="tMenuBtn" aria-label="Menu">☰</button>
      <div class="t-sheet hidden" id="tSheet"><div class="t-sheet-box">${MENU_ITEMS.map(([id,ic,l,a,m])=>`<button data-m="${id}" ${m?`data-mode="${m}"`:""}><b>${ic}</b><span>${l}</span></button>`).join("")}</div></div>
      <div class="t-rotate" id="tRotate"><b>⟲</b><span>ROTATE YOUR PHONE</span><small>ECHOVERSE plays in landscape</small></div>
      <div class="t-start" id="tStart"><div><b>ECHOVERSE</b><span>TAP TO START</span><small>Left stick to move · drag right side to look · ☰ for menus</small></div></div>`;
    shell.appendChild(ui);touchUI.root=ui;
    const mb=$("tMenuBtn");mb.className="icon-btn t-menu-btn";$("settingsTopBtn").before(mb); // lives in the top bar, above the look pad
    $("tStart").addEventListener("click",()=>{goFullscreen(false);$("tStart").remove();});
    // --- joystick ---
    const stick=$("tStick"),knob=$("tKnob"),R=52;
    const setStick=(cx,cy,x,y)=>{
      let dx=x-cx,dy=y-cy;const d=Math.hypot(dx,dy);if(d>R){dx=dx/d*R;dy=dy/d*R;}
      knob.style.transform=`translate(${dx}px,${dy}px)`;
      touchMove.x=dx/R;touchMove.y=-dy/R;touchMove.mag=Math.min(1,d/R);
      stick.classList.toggle("sprint",!state.flying&&touchMove.mag>0.92);
    };
    const resetStick=()=>{touchUI.stickId=null;knob.style.transform="";touchMove.x=touchMove.y=touchMove.mag=0;stick.classList.remove("on","sprint");};
    touchUI.resetStick=resetStick;
    stick.addEventListener("pointerdown",e=>{
      e.preventDefault();e.stopPropagation();
      if(touchUI.stickId!==null)return;
      touchUI.stickId=e.pointerId;
      try{stick.setPointerCapture(e.pointerId);}catch(_){}
      const r=stick.querySelector(".t-base").getBoundingClientRect();touchUI.cx=r.left+r.width/2;touchUI.cy=r.top+r.height/2;
      stick.classList.add("on");setStick(touchUI.cx,touchUI.cy,e.clientX,e.clientY);
    });
    stick.addEventListener("pointermove",e=>{if(e.pointerId===touchUI.stickId)setStick(touchUI.cx,touchUI.cy,e.clientX,e.clientY);});
    const endStick=e=>{if(e.pointerId!==touchUI.stickId)return;resetStick();};
    stick.addEventListener("pointerup",endStick);stick.addEventListener("pointercancel",endStick);stick.addEventListener("lostpointercapture",endStick);
    // --- look pad (right side of the screen) ---
    const look=$("tLook");
    look.addEventListener("pointerdown",e=>{
      if(touchUI.lookId!==null)return;
      touchUI.lookId=e.pointerId;
      try{look.setPointerCapture(e.pointerId);}catch(_){}
      touchUI.lastX=e.clientX;touchUI.lastY=e.clientY;
    });
    look.addEventListener("pointermove",e=>{
      if(e.pointerId!==touchUI.lookId||state.paused)return;
      const k=1.55;applyLook((e.clientX-touchUI.lastX)*k,(e.clientY-touchUI.lastY)*k);touchUI.lastX=e.clientX;touchUI.lastY=e.clientY;
    });
    const endLook=e=>{if(e.pointerId===touchUI.lookId)touchUI.lookId=null;};
    look.addEventListener("pointerup",endLook);look.addEventListener("pointercancel",endLook);look.addEventListener("lostpointercapture",endLook);
    document.addEventListener("visibilitychange",()=>{if(document.hidden){resetStick();touchUI.lookId=null;}});
    // --- buttons ---
    const press=(b,down,e)=>{
      const k=b.dataset.key;
      if(down){b.classList.add("down");if(e)try{b.setPointerCapture(e.pointerId);}catch(_){}}else b.classList.remove("down");
      if(k==="fire"){weaponState.mouseTrigger=down;return;}
      if(!down)return b.dataset.hold?vKey(k,false):undefined;
      if(k==="aim"){touchUI.aimToggle=!touchUI.aimToggle;weaponState.aimHeld=touchUI.aimToggle;b.classList.toggle("lit",touchUI.aimToggle);return;}
      if(k==="wpn"){const n=WEAPONS.length;selectWeapon((weaponState.index+1)%n);return;}
      if(k==="zoom"){cycleScopeZoom(weaponState.zoomIdx>=(curWeapon().aim?.scope?.levels.length||1)-1?-9:1);return;}
      vKey(k,true);if(!b.dataset.hold)setTimeout(()=>vKey(k,false),60);
    };
    ui.querySelectorAll(".t-btn").forEach(b=>{
      b.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();press(b,true,e);});
      const up=e=>{if(b.classList.contains("down"))press(b,false,e);};
      b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("lostpointercapture",up);
      b.addEventListener("contextmenu",e=>e.preventDefault());
    });
    // --- menu sheet ---
    const sheet=$("tSheet");
    $("tMenuBtn").addEventListener("click",()=>sheet.classList.toggle("hidden"));
    sheet.addEventListener("click",e=>{
      const b=e.target.closest("[data-m]");
      if(!b){if(e.target===sheet)sheet.classList.add("hidden");return;}
      const it=MENU_ITEMS.find(m=>m[0]===b.dataset.m);sheet.classList.add("hidden");
      if(typeof it[3]==="function")it[3]();else{vKey(it[3],true);setTimeout(()=>vKey(it[3],false),60);}
      if(it[0]==="view")setTimeout(()=>vKey(state.flying?"KeyV":"KeyQ",false),60);
    });
    window.addEventListener("orientationchange",()=>setTimeout(()=>engine.resize(),300));
  }
  let touchHudT=0;
  // Per-frame: flight stick → keys, context buttons, counts, aim state
  function updateTouch(dt){
    if(!touchUI.root)return;
    const fly=!!state.flying,shell=$("game-shell");
    shell.classList.toggle("t-fly",fly);
    // flight: stick up/down = thrust / reverse, left/right = yaw (digital with a dead zone)
    const want=new Set();
    if(fly&&touchMove.mag>0.18){if(touchMove.y>0.35)want.add("KeyW");if(touchMove.y<-0.45)want.add("KeyS");if(touchMove.x>0.35)want.add("KeyD");if(touchMove.x<-0.35)want.add("KeyA");}
    touchUI.flightKeys.forEach(k=>{if(!want.has(k)){keys[k]=false;touchUI.flightKeys.delete(k);}});
    want.forEach(k=>{keys[k]=true;touchUI.flightKeys.add(k);});
    if(!fly&&touchUI.aimToggle&&(state.dead||state.paused)){touchUI.aimToggle=false;weaponState.aimHeld=false;}
    if(!fly&&touchUI.aimToggle)weaponState.aimHeld=true;
    touchHudT-=dt;if(touchHudT>0)return;touchHudT=0.2;
    const q=s=>touchUI.root.querySelector(s);
    $("tStickLbl").textContent=fly&&!shipOps.cabin?"THRUST · YAW":touchMove.mag>0.92?"SPRINT":"MOVE";
    const inter=$("interaction"),useB=q(".t-use");
    useB.classList.toggle("lit",inter.classList.contains("active"));
    useB.querySelector("em").textContent=inter.classList.contains("active")?(inter.querySelector("span")?.textContent||"").split(" ")[0]:"";
    q(".t-scan").classList.toggle("lit",$("scanInteraction").classList.contains("active"));
    q(".t-board").classList.toggle("show",!fly&&$("flightPrompt").classList.contains("active"));
    q(".t-zoom").classList.toggle("show",!fly&&!!curWeapon().aim?.scope);
    q(".t-aim").classList.toggle("lit",touchUI.aimToggle);
    q(".t-fire em").textContent=fly?"":($("ammoMag")?.textContent||"").replace(/\s/g,"");
    q(".t-wpn em").textContent=WEAPONS[weaponState.index]?.name?.split(" ")[0]||"";
    q(".t-auto").classList.toggle("lit",!!shipPhys.autoDescent);q(".t-land").classList.toggle("lit",!!shipPhys.autoLanding);
    q(".t-dock").classList.toggle("show",fly&&/DOCK/i.test($("flightPrompt").textContent||"")&&$("flightPrompt").classList.contains("active"));
    touchUI.root.querySelectorAll(".t-item").forEach(b=>{const n=state.inventory[b.dataset.item]||0;b.querySelector("em").textContent=n;b.classList.toggle("empty",n<=0);});
    touchUI.root.querySelectorAll("[data-m][data-mode]").forEach(b=>b.classList.toggle("off",b.dataset.mode==="fly"&&!fly));
  }
  if(IS_TOUCH){
    // phone GPUs: render at ~1.35× CSS resolution instead of the full 3× device pixel ratio
    engine.setHardwareScalingLevel(1/Math.min(window.devicePixelRatio||1,1.35)); // level = CSS px per render px
    if(!localStorage.getItem(ENV_KEY)){settings.shadows=false;}
    buildTouchUI();
  }

  /* ======================================================================
     INTERSTELLAR TRAVEL — fly the Ranger between star systems
       · CRUISE (M → GALAXY MAP → FLY THERE), from deep space (ALT 220 M+). You fly the whole trip:
         keep the nose on the target star (✦ marker) — progress only counts while on course.
         W / S throttle · Shift overdrive (×1.75 speed, ×1.8 fuel per LY) · X brake · H abort (emergency return).
         42 LY ≈ 2 min at full throttle · fuel ≈ 0.2 % per LY.
         The Ranger stays put and the cruise layer streams past it (stretched dust streaks, asteroid fields,
         nebulae, derelicts to salvage, raider ambushes) while the home system shrinks away behind you and
         the target star swells ahead until its worlds resolve; arrival drops you in orbit over its first world.
       · HYPERJUMP: also only from deep space — 4 s charge-up (X / H cancel, leaving deep space aborts),
         then a hyperspace tunnel; the new system loads mid-tunnel.
     ====================================================================== */
  const CRUISE={lyPerSec:0.35,overdrive:1.75,overFuel:1.8,fuelPerLY:0.2,speed:520,starDist:18000,chargeTime:4,tunnelTime:3.4,minAlt:220};
  const cruise={active:false,sysId:null,ly:0,done:0,throttle:1,over:false,u:0,dir:null,root:null,star:null,halo:null,planets:[],
    mats:[],texs:[],dust:null,dustEm:null,mark:null,nextMark:7,t:0,align:1,onCourse:1,fuelOut:false,offWarn:0,hidden:[],hiddenDone:false};
  const jump={phase:null,t:0,sysId:null,meshes:[],mats:[],tex:null,loaded:false,msg:""};
  const BLACK3=new BABYLON.Color3(0,0,0);
  function travelBusy(){return cruise.active||!!jump.phase;}
  // direction of another star in this system's sky (from the galaxy-map layout, tilted a little above the plane)
  function courseDir(fromId,toId){
    const a=systemById(fromId),b=systemById(toId);
    return new V3(b.mapX-a.mapX,0.16,-(b.mapY-a.mapY)).normalize();
  }
  function inDeepSpace(){return state.flying&&!!shipRoot&&!shipSys.crashing&&!shipSys.crashed&&shipAlt()>=CRUISE.minAlt;}
  function cruiseMins(ly){return ly/CRUISE.lyPerSec/60;}
  function cruiseFuel(ly){return Math.ceil(ly*CRUISE.fuelPerLY);}
  function cruiseFovMul(){
    if(jump.phase==="tunnel")return 1.34;
    if(jump.phase==="charge")return 1-0.07*Math.min(1,jump.t/CRUISE.chargeTime);
    if(cruise.active)return 1+0.1*cruise.throttle*(cruise.over?1.6:1);
    return 1;
  }
  function shipFwd(){
    const p=shipRoot.rotation.x,y=shipRoot.rotation.y;
    return new V3(Math.sin(y)*Math.cos(p),-Math.sin(p),Math.cos(y)*Math.cos(p)).normalize();
  }
  // closest distance from the ship (origin) to a point that moved from a to b this frame (no tunnelling at low FPS)
  function sweptDist(a,b){
    const ab=b.subtract(a),l2=ab.lengthSquared();
    const t=l2>1e-6?clamp(-V3.Dot(a,ab)/l2,0,1):0;
    return a.add(ab.scale(t)).length();
  }
  function travelFlash(ms=520){const f=$("warpFlash");if(!f)return;f.classList.add("active");setTimeout(()=>f.classList.remove("active"),ms);}

  /* ---------- shared textures / materials (created once, never planet-owned) ---------- */
  const travelTex={};
  function dynTex(name,w,h,draw){
    if(travelTex[name])return travelTex[name];
    const t=new BABYLON.DynamicTexture("tt-"+name,{width:w,height:h},scene,true);
    const c=t.getContext();c.clearRect(0,0,w,h);draw(c,w,h);t.update();t.hasAlpha=true;
    return travelTex[name]=t;
  }
  const radial=(c,s,stops)=>{const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);stops.forEach(([o,col])=>g.addColorStop(o,col));c.fillStyle=g;c.fillRect(0,0,s,s);};
  const dotTex=()=>dynTex("dot",64,64,(c,s)=>radial(c,s,[[0,"rgba(255,255,255,1)"],[0.35,"rgba(210,238,255,.6)"],[1,"rgba(0,0,0,0)"]]));
  const glowTex=()=>dynTex("glow",256,256,(c,s)=>radial(c,s,[[0,"rgba(255,255,255,1)"],[0.12,"rgba(255,255,255,.85)"],[0.35,"rgba(255,255,255,.28)"],[1,"rgba(0,0,0,0)"]]));
  const cloudTex=()=>dynTex("cloud",256,256,(c,s)=>{
    for(let i=0;i<16;i++){
      const x=s*(0.22+Math.random()*0.56),y=s*(0.22+Math.random()*0.56),r=s*(0.1+Math.random()*0.24);
      const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(255,255,255,.32)");g.addColorStop(1,"rgba(255,255,255,0)");
      c.fillStyle=g;c.fillRect(0,0,s,s);
    }
  });
  function glowMat(name,tex,color,alpha){
    const m=new BABYLON.StandardMaterial(name,scene);
    m.diffuseColor=BLACK3;m.specularColor=BLACK3;m.emissiveColor=color;
    m.emissiveTexture=tex;m.opacityTexture=tex;m.disableLighting=true;m.fogEnabled=false;
    m.alpha=alpha;m.alphaMode=BABYLON.Engine.ALPHA_ADD;m.backFaceCulling=false;
    return m;
  }
  const travelMats={};
  function sharedMat(name,make){return travelMats[name]&&!travelMats[name].isDisposed?.()?travelMats[name]:(travelMats[name]=make());}
  const rockMat=()=>sharedMat("rock",()=>{const m=new BABYLON.StandardMaterial("cruise-rock",scene);m.diffuseColor=new BABYLON.Color3(0.38,0.35,0.33);m.emissiveColor=new BABYLON.Color3(0.07,0.07,0.08);m.specularColor=new BABYLON.Color3(0.05,0.05,0.05);m.fogEnabled=false;return m;});
  const hulkMat=()=>sharedMat("hulk",()=>{const m=new BABYLON.StandardMaterial("cruise-hulk",scene);m.diffuseColor=new BABYLON.Color3(0.24,0.27,0.29);m.emissiveColor=new BABYLON.Color3(0.05,0.07,0.08);m.specularColor=new BABYLON.Color3(0.25,0.25,0.25);m.fogEnabled=false;return m;});
  const beaconMat=()=>sharedMat("beacon",()=>{const m=new BABYLON.StandardMaterial("cruise-beacon",scene);m.emissiveColor=new BABYLON.Color3(1,0.25,0.15);m.disableLighting=true;m.fogEnabled=false;return m;});
  const NEB_COLS=[[0.55,0.25,0.95],[0.18,0.75,0.8],[0.9,0.32,0.55],[0.35,0.45,1]];
  const nebMat=i=>sharedMat("neb"+i,()=>{const m=glowMat("cruise-neb-"+i,cloudTex(),new BABYLON.Color3(...NEB_COLS[i]).scale(0.85),0.42);m.emissiveTexture=null;return m;});

  /* ---------- HUD ---------- */
  function travelHud(){
    if($("cruiseHud"))return;
    const shell=$("game-shell");
    const d=document.createElement("div");
    d.innerHTML=`<div class="cruise-hud" id="cruiseHud">
        <div class="ch-top"><b id="chTitle">INTERSTELLAR CRUISE</b><span id="chDest"></span></div>
        <div class="ch-bar"><i id="chFill"></i></div>
        <div class="ch-row"><span id="chLy"></span><span id="chSpd"></span><span id="chEta"></span><span id="chThr"></span></div>
        <div class="ch-hint" id="chHint"></div>
      </div>
      <div class="cruise-mark star" id="cruiseStarMark"><i></i><b></b></div>
      <div class="cruise-mark evt" id="cruiseEvtMark"><i></i><b></b></div>
      <div class="cruise-mark igps" id="igpsMark"><i></i><b></b></div>
      <div class="jump-hud" id="jumpHud"><b>HYPERDRIVE CHARGING</b><div class="ch-bar"><i id="jumpFill"></i></div><small id="jumpTxt"></small></div>`;
    while(d.firstChild)shell.appendChild(d.firstChild);
  }
  function placeMark(el,wp,label){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const q=V3.Project(wp,BABYLON.Matrix.IdentityReadOnly,scene.getTransformMatrix(),new BABYLON.Viewport(0,0,w,h));
    const camF=camera.getForwardRay(1).direction,behind=V3.Dot(wp.subtract(camera.position),camF)<0;
    let x=q.x,y=q.y;if(behind){x=w-x;y=h-y;}
    const m=46,off=behind||x<m||x>w-m||y<m||y>h-m;
    if(off){
      const cx=w/2,cy=h/2;let dx=x-cx,dy=y-cy;if(behind&&Math.abs(dx)+Math.abs(dy)<1)dy=1;
      const k=Math.min((cx-m)/Math.max(Math.abs(dx),1e-3),(cy-m)/Math.max(Math.abs(dy),1e-3));x=cx+dx*k;y=cy+dy*k;
    }
    el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    el.classList.toggle("edge",off);el.classList.add("on");
    const b=el.querySelector("b");if(b.textContent!==label)b.textContent=label;
  }
  const fmtClock=s=>{s=Math.max(0,Math.round(s));return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;};
  function updateCruiseHUD(sys,lyRate){
    const hud=$("cruiseHud");hud.classList.add("active");
    const p=cruise.done/cruise.ly;
    $("chDest").textContent=`→ ${sys.name} · ${sys.starType}`;
    $("chFill").style.width=`${(p*100).toFixed(1)}%`;
    $("chLy").textContent=`${cruise.done.toFixed(1)} / ${cruise.ly} LY`;
    $("chSpd").textContent=`${(lyRate*3600).toFixed(0)} LY/H`;
    const fullRate=CRUISE.lyPerSec*Math.max(cruise.throttle,0.05)*(cruise.over?CRUISE.overdrive:1);
    const left=cruise.ly-cruise.done;
    $("chEta").textContent=`ETA ${lyRate>0.001?fmtClock(left/lyRate):fullRate>0.001?`~${fmtClock(left/fullRate)}`:"--:--"}`;
    $("chThr").textContent=`${cruise.over?"OVERDRIVE":"THROTTLE"} ${Math.round(cruise.throttle*100)}%`;
    const touch=typeof IS_TOUCH!=="undefined"&&IS_TOUCH;
    const hint=cruise.fuelOut?"FUEL DEPLETED — DRIFTING · LOAD FUEL CELLS (SHIP PANEL) OR ABORT"
      :cruise.onCourse<0.35?`OFF COURSE — TURN TOWARD ✦ ${sys.name}`
      :touch?"ON COURSE · STICK ▲▼ THROTTLE · BOOST = OVERDRIVE · BRAKE · ☰ PULSE DRIVE = ABORT"
      :"ON COURSE · W/S THROTTLE · SHIFT OVERDRIVE · X BRAKE · H ABORT";
    const hEl=$("chHint");if(hEl.textContent!==hint)hEl.textContent=hint;
    hud.classList.toggle("warn",cruise.onCourse<0.35||cruise.fuelOut);
    placeMark($("cruiseStarMark"),cruise.star.position,`✦ ${sys.name}`);
    const em=$("cruiseEvtMark");
    if(cruise.mark&&cruise.mark.node&&cruise.mark.label)placeMark(em,cruise.mark.node.getAbsolutePosition(),cruise.mark.label);
    else em.classList.remove("on");
  }
  function hideCruiseHUD(){["cruiseHud"].forEach(id=>$(id)?.classList.remove("active"));["cruiseStarMark","cruiseEvtMark"].forEach(id=>$(id)?.classList.remove("on"));$("game-shell").classList.remove("in-nebula","cruising");}

  /* ---------- cruise ---------- */
  function travelBlocked(verb){
    if(!state.flying){toast(`BOARD THE RANGER [F] AND CLIMB TO DEEP SPACE TO ${verb}`);return true;}
    if(shipSys.crashed||shipSys.crashing){toast("RANGER DISABLED — REPAIR THE HULL FIRST");return true;}
    if(shipAlt()<CRUISE.minAlt){toast(`CLIMB TO DEEP SPACE TO ${verb} — ALT ${CRUISE.minAlt} M+ (NOW ${Math.max(0,Math.round(shipAlt()))} M) · HOLD [SPACE]`);return true;}
    if(!hatchSecure()){toast("DRIVE LOCKED — CLOSE THE HATCH FIRST [Y]");return true;}
    return false;
  }
  function startCruise(sysId){
    if(sysId===state.systemId)return false;
    if(travelBusy()){toast("ALREADY UNDER WAY");return false;}
    if(travelBlocked("SET AN INTERSTELLAR COURSE"))return false;
    if(shipSys.fuel<=1){toast("NO FUEL — LOAD FUEL CELLS [K]");return false;}
    if(PLANETS.findIndex(p=>p.systemId===sysId)<0)return false;
    const sys=systemById(sysId);
    const dir=courseDir(state.systemId,sysId);
    shipPhys.pulseTarget=null;shipPhys.autoLanding=false;shipPhys.autoDescent=false;
    Object.assign(cruise,{active:true,sysId,ly:systemDistanceLY(state.systemId,sysId)||40,done:0,throttle:1,over:false,u:0,dir,t:0,
      nextMark:7,mark:null,fuelOut:false,offWarn:3,hidden:[],hiddenDone:false,align:0,onCourse:0});
    travelHud();buildCruiseScene(sys);
    $("flightPrompt")?.classList.remove("active");
    $("game-shell").classList.add("cruising");
    toast(`COURSE SET — ${sys.name} · ${cruise.ly} LY · TURN TOWARD ✦ AND FLY`);
    return true;
  }
  function buildCruiseScene(sys){
    const root=cruise.root=new BABYLON.TransformNode("cruise-root",scene);
    cruise.mats=[];cruise.texs=[];
    const tint=BABYLON.Color3.FromHexString(sys.uiColor);
    const star=BABYLON.MeshBuilder.CreateSphere("cruise-star",{diameter:1,segments:24},scene);
    star.parent=root;star.isPickable=false;
    const sm=new BABYLON.StandardMaterial("cruise-star-mat",scene);
    sm.emissiveColor=BABYLON.Color3.FromHexString(sys.mapGrad[0]);sm.diffuseColor=BLACK3;sm.specularColor=BLACK3;sm.disableLighting=true;sm.fogEnabled=false;
    star.material=sm;
    const halo=BABYLON.MeshBuilder.CreatePlane("cruise-halo",{size:1},scene);
    halo.parent=root;halo.isPickable=false;halo.billboardMode=BABYLON.Mesh.BILLBOARDMODE_ALL;
    halo.material=glowMat("cruise-halo-mat",glowTex(),tint.scale(0.55),0.95);
    cruise.star=star;cruise.halo=halo;cruise.mats.push(sm,halo.material);
    const OFF=[[-0.2,0.05,560],[0.17,-0.04,470],[0.06,0.15,400]];
    cruise.planets=PLANETS.filter(p=>p.systemId===sys.id).map((p,i)=>{
      const g=BABYLON.MeshBuilder.CreateSphere("cruise-world-"+p.id,{diameter:1,segments:32},scene);
      g.parent=root;g.isPickable=false;g.setEnabled(false);
      const m=new BABYLON.StandardMaterial("cruise-world-mat-"+p.id,scene);
      const tx=new BABYLON.Texture(p.planetTex,scene);
      m.diffuseTexture=tx;m.emissiveTexture=tx;m.emissiveColor=BLACK3;m.specularColor=BLACK3;m.fogEnabled=false;
      g.material=m;cruise.mats.push(m);cruise.texs.push(tx);
      const o=OFF[i%OFF.length];return {mesh:g,ox:o[0],oy:o[1],size:o[2]};
    });
    // speed streaks: emitted ahead of the nose, flowing back past the hull, stretched along their motion
    const em=BABYLON.MeshBuilder.CreateBox("cruise-dust-emitter",{size:0.1},scene);
    em.parent=shipRoot;em.isVisible=false;em.isPickable=false;
    const touch=typeof IS_TOUCH!=="undefined"&&IS_TOUCH;
    const ps=new BABYLON.ParticleSystem("cruise-dust",touch?900:1800,scene);
    ps.particleTexture=dotTex();ps.emitter=em;
    ps.createBoxEmitter(new V3(-0.025,-0.025,-1),new V3(0.025,0.025,-1),new V3(-95,-55,60),new V3(95,55,430));
    ps.billboardMode=BABYLON.ParticleSystem.BILLBOARDMODE_STRETCHED;
    ps.minSize=0.16;ps.maxSize=0.4;ps.minScaleX=1;ps.maxScaleX=1;ps.minScaleY=9;ps.maxScaleY=24;
    ps.minLifeTime=0.55;ps.maxLifeTime=0.95;ps.emitRate=touch?480:950;ps.updateSpeed=1/60;
    ps.color1=new BABYLON.Color4(0.8,0.92,1,0.9);ps.color2=new BABYLON.Color4(tint.r,tint.g,tint.b,0.75);ps.colorDead=new BABYLON.Color4(0,0,0,0);
    ps.blendMode=BABYLON.ParticleSystem.BLENDMODE_ADD;ps.minEmitPower=ps.maxEmitPower=CRUISE.speed;
    ps.start();
    cruise.dust=ps;cruise.dustEm=em;
  }
  function endCruise(restore,msg){
    if(!cruise.active)return;
    cruise.active=false;
    if(cruise.dust){cruise.dust.stop();cruise.dust.dispose(false);cruise.dust=null;}
    if(cruise.dustEm){cruise.dustEm.dispose();cruise.dustEm=null;}
    if(cruise.root){cruise.root.dispose(false,false);cruise.root=null;}
    cruise.mats.forEach(m=>{if(!m.isDisposed?.())m.dispose(false,false);});
    cruise.texs.forEach(t=>t.dispose());
    cruise.mats=[];cruise.texs=[];cruise.planets=[];cruise.mark=null;cruise.star=null;cruise.halo=null;
    if(restore)cruise.hidden.forEach(n=>{if(n&&!n.isDisposed?.())n.setEnabled(true);});
    cruise.hidden=[];
    hideCruiseHUD();
    if(msg)toast(msg);
  }
  function abortCruise(){
    if(!cruise.active)return;
    travelFlash(420);
    endCruise(true,`CRUISE ABORTED — EMERGENCY RETURN TO ${systemById(state.systemId).name} SYSTEM`);
  }
  // Ship handling while cruising: full steering, but the hull never translates (the cruise layer moves instead)
  function cruiseShipStep(dt){
    if(jump.phase==="tunnel"){shipPhys.vel.set(0,0,0);state.flightSpeed=0;shipPhys.boosting=true;return;}
    const yawIn=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
    const pitchIn=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0)+(keys.Space?-0.7:0)+(keys.KeyC||keys.ControlLeft?0.7:0);
    shipPhys.yawVel+=yawIn*2.8*dt;shipPhys.pitchVel+=pitchIn*2.3*dt;
    const damp=Math.exp(-4.5*dt);shipPhys.yawVel*=damp;shipPhys.pitchVel*=damp;shipPhys.rollVel*=damp;
    shipRoot.rotation.y+=shipPhys.yawVel*dt;
    shipRoot.rotation.x=clamp(shipRoot.rotation.x+shipPhys.pitchVel*dt,-1.25,1.25);
    shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z,-yawIn*0.42,Math.min(1,dt*3.5));
    if(keys.KeyW)cruise.throttle=Math.min(1,cruise.throttle+0.45*dt);
    if(keys.KeyS)cruise.throttle=Math.max(0,cruise.throttle-0.6*dt);
    if(keys.KeyX)cruise.throttle=Math.max(0,cruise.throttle-1.6*dt);
    cruise.over=!!(keys.ShiftLeft||keys.ShiftRight)&&cruise.throttle>0.4&&shipSys.fuel>0;
    shipPhys.boosting=cruise.over||cruise.throttle>0.6;shipPhys.braking=!!keys.KeyX;
    shipPhys.boostEnergy=Math.min(100,shipPhys.boostEnergy+16*dt);
  }
  // once the home system is well behind: switch off everything of the old world except the sky backdrop,
  // the (shrinking) sun & neighbour planets and live ships — restored if the cruise is aborted
  function hideHomeSystem(){
    if(cruise.hiddenDone||!worldRoot)return;cruise.hiddenDone=true;
    const keep=new Set([solarGroup,homeGlobe,spaceDome,atmoDome,...skyPlanets.map(sp=>sp.mesh),...monsters.map(m=>m.root)]);
    worldRoot.getChildren().forEach(n=>{
      if(keep.has(n)||n.name==="space-star"||n.name==="raider"||!n.isEnabled?.())return;
      n.setEnabled(false);cruise.hidden.push(n);
    });
    if(landingPad&&landingPad.isEnabled()){landingPad.setEnabled(false);cruise.hidden.push(landingPad);}
  }
  // after updateSpaceTransition: the home system shrinks away behind the ship during the first fifth of the trip
  function updateCruiseLate(){
    if(!cruise.active)return;
    const f=clamp(cruise.done/(cruise.ly*0.2),0,1),k=1-f*f*(3-2*f);
    skyPlanets.forEach(sp=>{sp.mesh.scaling.scaleInPlace(Math.max(0.0001,k));sp.mesh.setEnabled(k>0.01);});
    if(solarGroup){solarGroup.scaling.scaleInPlace(0.08+0.92*k);solarCoronaMats.forEach(({mat})=>mat.alpha*=0.25+0.75*k);}
    if(homeGlobe&&homeGlobe.isEnabled()){
      if(homeGlobeMat)homeGlobeMat.alpha*=k;if(homeAtmoMat)homeAtmoMat.alpha*=k;if(homeHaloMat)homeHaloMat.alpha*=k;if(homeRingMat)homeRingMat.alpha*=k;
      homeGlobe.scaling.setAll(0.35+0.65*k);
    }
    if(f>0.1)hideHomeSystem();
  }
  function updateCruise(dt){
    if(!state.flying||shipSys.crashing||shipSys.crashed){endCruise(true,"CRUISE INTERRUPTED — RANGER DISABLED");return;}
    const sys=systemById(cruise.sysId),sp=shipRoot.position,fwd=shipFwd();
    const fuelOk=shipSys.fuel>0,thr=cruise.throttle,mult=cruise.over?CRUISE.overdrive:1;
    if(!fuelOk&&!cruise.fuelOut)toast("FUEL DEPLETED — DRIFTING · LOAD FUEL CELLS OR ABORT [H]");
    cruise.fuelOut=!fuelOk;
    const u=CRUISE.speed*(fuelOk?(0.05+thr*0.95)*mult:0.05);
    cruise.u=u;cruise.t+=dt;
    cruise.align=V3.Dot(fwd,cruise.dir);
    cruise.onCourse=clamp((cruise.align-0.6)/0.34,0,1);
    const lyRate=fuelOk?CRUISE.lyPerSec*thr*mult*cruise.onCourse:0;
    cruise.done=Math.min(cruise.ly,cruise.done+lyRate*dt);
    burnFuel(dt,0.02+lyRate*CRUISE.fuelPerLY*(cruise.over?CRUISE.overFuel:1));
    // treadmill: everything in the cruise layer flows past the stationary hull
    const disp=fwd.scale(u*dt);
    if(cruise.mark)updateMark(dt,disp,fwd);
    // the target star stays pinned to the course direction and swells as you close in
    const p=cruise.done/cruise.ly;
    cruise.star.position.copyFrom(sp.add(cruise.dir.scale(CRUISE.starDist)));
    const sd=50+3800*Math.pow(p,2.3);
    cruise.star.scaling.setAll(sd);cruise.halo.position.copyFrom(cruise.star.position);
    cruise.halo.scaling.setAll(sd*4.2+520*(1-p));
    cruise.halo.material.alpha=0.65+0.3*Math.sin(time*2.1)*0.15+0.25*p;
    const right=V3.Cross(V3.Up(),cruise.dir).normalize(),up=V3.Cross(cruise.dir,right);
    const q=clamp((p-0.55)/0.45,0,1);
    cruise.planets.forEach(pl=>{
      pl.mesh.setEnabled(q>0);if(q<=0)return;
      const d=BABYLON.Scalar.Lerp(15000,6500,q);
      const dirP=cruise.dir.add(right.scale(pl.ox*(0.4+0.6*q))).add(up.scale(pl.oy*(0.4+0.6*q))).normalize();
      pl.mesh.position.copyFrom(sp.add(dirP.scale(d)));
      pl.mesh.scaling.setAll(20+pl.size*q*q);pl.mesh.rotation.y+=dt*0.05;
    });
    // landmarks along the way
    if(!cruise.mark&&p<0.9){
      cruise.nextMark-=dt*(thr>0.15&&cruise.onCourse>0.3?1:0.35);
      if(cruise.nextMark<=0){spawnMark(fwd);cruise.nextMark=20+Math.random()*12;}
    }
    // speed shimmy + dust density follow the throttle
    camShake=Math.max(camShake,0.012+0.045*thr*mult);
    const ps=cruise.dust;
    ps.minEmitPower=ps.maxEmitPower=Math.max(40,u);
    const life=Math.min(5,470/Math.max(u,40));ps.minLifeTime=life*0.6;ps.maxLifeTime=life;
    ps.emitRate=(IS_TOUCH?480:950)*clamp(u/CRUISE.speed,0.15,1.6);
    if(cruise.onCourse<0.35&&thr>0.1&&!cruise.fuelOut){cruise.offWarn-=dt;if(cruise.offWarn<=0){toast(`OFF COURSE — TURN TOWARD ✦ ${sys.name}`);cruise.offWarn=7;}}
    shipPhys.vel.copyFrom(fwd.scale(Math.min(u,95)));state.flightSpeed=u/60;
    updateCruiseHUD(sys,lyRate);
    if(cruise.done>=cruise.ly)arriveSystem(cruise.sysId,"cruise");
  }

  /* ---------- landmarks: asteroid fields, nebulae, derelicts, raider ambushes ---------- */
  function spawnMark(fwd){
    const sp=shipRoot.position,r=Math.random();
    const kind=cruise.t<14?"asteroids":r<0.32?"asteroids":r<0.57?"nebula":r<0.82?"wreck":"raiders";
    const right=V3.Cross(V3.Up(),fwd).normalize(),up=V3.Cross(fwd,right);
    const L=(a,b,c=0)=>right.scale(a).add(up.scale(b)).add(fwd.scale(c));
    if(kind==="raiders"){
      for(let k=0;k<2;k++)spawnRaider(pickRaider(),sp.add(fwd.scale(520+k*90)).add(L((k?1:-1)*(80+Math.random()*80),(Math.random()-.5)*60)));
      toast("⚠ RAIDER AMBUSH — THEY'VE MATCHED YOUR CRUISE SPEED · WEAPONS FREE");
      return;
    }
    const node=new BABYLON.TransformNode("cruise-mark-"+kind,scene);node.parent=cruise.root;
    const m={kind,node,parts:[],label:"",done:false};
    if(kind==="asteroids"){
      node.position.copyFrom(sp.add(fwd.scale(1800)).add(L((Math.random()-.5)*80,(Math.random()-.5)*50)));
      for(let i=0;i<36;i++){
        const s=3+Math.pow(Math.random(),1.6)*11;
        const rock=BABYLON.MeshBuilder.CreatePolyhedron("cruise-rock",{type:Math.random()<0.5?2:3,size:s*0.6},scene);
        rock.parent=node;rock.material=rockMat();rock.isPickable=false;
        rock.scaling.set(0.7+Math.random()*0.6,0.6+Math.random()*0.5,0.7+Math.random()*0.6);
        rock.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6);
        const c=Math.random()<0.6?0.55:1;
        rock.position.copyFrom(L((Math.random()-.5)*330*c,(Math.random()-.5)*210*c,(Math.random()-.5)*420));
        m.parts.push({mesh:rock,r:s*0.75,spin:(Math.random()-.5)*1.4});
      }
      m.label="⚠ ASTEROIDS";
      toast("⚠ ASTEROID FIELD AHEAD — STEER AROUND IT OR THROTTLE DOWN [S]");
    }else if(kind==="nebula"){
      node.position.copyFrom(sp.add(fwd.scale(2300)).add(L((Math.random()-.5)*160,(Math.random()-.5)*90)));
      const ci=Math.floor(Math.random()*NEB_COLS.length);
      for(let i=0;i<10;i++){
        const s=260+Math.random()*420;
        const pl=BABYLON.MeshBuilder.CreatePlane("cruise-neb",{size:s},scene);
        pl.parent=node;pl.billboardMode=BABYLON.Mesh.BILLBOARDMODE_ALL;pl.isPickable=false;
        pl.material=nebMat((ci+(i%3===0?1:0))%NEB_COLS.length);
        pl.position.copyFrom(L((Math.random()-.5)*380,(Math.random()-.5)*240,(Math.random()-.5)*700));
        m.parts.push({mesh:pl,r:s*0.42});
      }
      m.label="☁ NEBULA";
      toast("☁ NEBULA AHEAD — ITS IONISED GAS RECHARGES SHIELDS");
    }else{
      const side=Math.random()<0.5?-1:1;
      node.position.copyFrom(sp.add(fwd.scale(1900)).add(L(side*(30+Math.random()*45),(Math.random()-.5)*40)));
      const hull=BABYLON.MeshBuilder.CreateBox("cruise-hulk",{width:12,height:5,depth:30},scene);
      hull.parent=node;hull.material=hulkMat();hull.rotation.set(0.3,Math.random()*6,0.5);hull.isPickable=false;
      const eng=BABYLON.MeshBuilder.CreateCylinder("cruise-hulk-eng",{diameter:5,height:9},scene);
      eng.parent=hull;eng.material=hulkMat();eng.rotation.x=Math.PI/2;eng.position.set(4,0,-17);
      const eng2=eng.clone("cruise-hulk-eng2");eng2.parent=hull;eng2.position.x=-4;
      for(let i=0;i<10;i++){
        const b=BABYLON.MeshBuilder.CreateBox("cruise-debris",{size:1+Math.random()*2.6},scene);
        b.parent=node;b.material=hulkMat();b.isPickable=false;
        b.position.copyFrom(L((Math.random()-.5)*60,(Math.random()-.5)*40,(Math.random()-.5)*70));
        m.parts.push({mesh:b,r:0,spin:(Math.random()-.5)*2});
      }
      const bl=BABYLON.MeshBuilder.CreateSphere("cruise-hulk-beacon",{diameter:1.6,segments:8},scene);
      bl.parent=hull;bl.material=beaconMat();bl.position.set(0,3,8);
      m.hull=hull;m.blink=bl;m.label="◈ DERELICT";
      toast("◈ DERELICT AHEAD — FLY CLOSE TO SALVAGE IT");
    }
    cruise.mark=m;
  }
  function updateMark(dt,disp,fwd){
    const m=cruise.mark,sp=shipRoot.position,node=m.node;
    node.position.subtractInPlace(disp);
    node.computeWorldMatrix(true);
    if(m.kind==="asteroids"){
      for(const part of m.parts){
        if(part.hit)continue;
        part.mesh.rotation.y+=part.spin*dt;part.mesh.rotation.x+=part.spin*0.6*dt;
        const now=part.mesh.getAbsolutePosition().subtract(sp),before=now.add(disp);
        if(sweptDist(before,now)<part.r+3.4){
          part.hit=true;part.mesh.setEnabled(false);
          shipTakeDamage(4+cruise.u*0.012,"asteroid");camShake=Math.max(camShake,0.7);
          toast(`ASTEROID IMPACT — HULL ${Math.round(shipSys.hull)}%`);
        }
      }
    }else if(m.kind==="nebula"){
      let inside=false;
      for(const part of m.parts){
        const dc=V3.Distance(part.mesh.getAbsolutePosition(),camera.position);
        part.mesh.visibility=clamp((dc-part.r*0.15)/(part.r*0.9),0,1);
        if(V3.Distance(part.mesh.getAbsolutePosition(),sp)<part.r)inside=true;
      }
      $("game-shell").classList.toggle("in-nebula",inside);
      if(inside){shipPhys.shields=Math.min(100,shipPhys.shields+30*dt);if(!m.done){m.done=true;toast("☁ INSIDE THE NEBULA — SHIELDS RECHARGING");}}
    }else{
      m.parts.forEach(pt=>{pt.mesh.rotation.x+=pt.spin*dt;});
      if(m.blink)m.blink.setEnabled(Math.sin(time*6)>0);
      const now=m.hull.getAbsolutePosition().subtract(sp),before=now.add(disp),d=sweptDist(before,now);
      if(d<11&&!m.bumped){m.bumped=true;shipTakeDamage(6+cruise.u*0.01,"wreck");camShake=Math.max(camShake,0.6);}
      if(d<60&&!m.done){
        m.done=true;m.label="";
        const got=[];
        for(const [item,a,b,pr] of LOOT_TABLES.wreck)if(Math.random()<pr){const n=a+Math.floor(Math.random()*(b-a+1));const r=giveItem(item,n,{quiet:true});if(r&&r.got)got.push(`${item} ×${r.got}`);}
        toast(got.length?`◈ DERELICT SALVAGED — ${got.join(", ")}`:"◈ DERELICT SALVAGED — HOLD FULL, NOTHING TAKEN");
      }
    }
    // gone once it is well behind the ship
    const rel=node.position.subtract(sp);
    if(V3.Dot(rel,fwd)<-700||rel.length()>4200){
      if(m.kind==="wreck"&&!m.done)toast("◈ DERELICT MISSED");
      node.dispose(false,false);cruise.mark=null;$("game-shell").classList.remove("in-nebula");
    }
  }

  /* ---------- hyperjump: deep space only, charge-up, hyperspace tunnel ---------- */
  function requestHyperjump(sysId){
    if(sysId===state.systemId)return false;
    if(travelBusy()){toast(cruise.active?"DROP OUT OF CRUISE FIRST — [H] ABORT":"HYPERDRIVE ALREADY ENGAGED");return false;}
    if(travelBlocked("HYPERJUMP"))return false;
    if(shipSys.fuel<HYPERJUMP_FUEL){toast(`HYPERJUMP NEEDS ${HYPERJUMP_FUEL}% FUEL — TANKS AT ${Math.round(shipSys.fuel)}%`);return false;}
    if(totalItem("Quantum Core")<HYPERJUMP_CORES){toast(`HYPERJUMP NEEDS ${HYPERJUMP_CORES} QUANTUM CORE — SALVAGE OR CRAFT [C]`);return false;}
    if(PLANETS.findIndex(p=>p.systemId===sysId)<0)return false;
    shipPhys.pulseTarget=null;shipPhys.autoDescent=false;
    Object.assign(jump,{phase:"charge",t:0,sysId,loaded:false,msg:""});
    travelHud();
    toast(`HYPERDRIVE CHARGING — ${systemById(sysId).name} · STAY IN DEEP SPACE · [X] CANCEL`);
    return true;
  }
  function cancelJump(msg){jump.phase=null;$("jumpHud")?.classList.remove("active");if(msg)toast(msg);}
  function hyperStreakTex(sys){
    const W=256,H=512,t=new BABYLON.DynamicTexture("hyper-streaks",{width:W,height:H},scene,true);
    const c=t.getContext();c.clearRect(0,0,W,H);
    const cols=["#ffffff",sys.mapGrad[0],sys.mapGrad[1],"#86dcff","#ffffff"];
    for(let i=0;i<170;i++){
      const x=Math.random()*W,y=Math.random()*H,len=40+Math.random()*240,w=0.6+Math.random()*2.4;
      const g=c.createLinearGradient(0,y,0,y+len);
      g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(0.5,cols[i%cols.length]);g.addColorStop(1,"rgba(255,255,255,0)");
      c.globalAlpha=0.3+Math.random()*0.7;c.fillStyle=g;c.fillRect(x,y,w,len);
      if(y+len>H){const g2=c.createLinearGradient(0,y-H,0,y-H+len);g2.addColorStop(0,"rgba(255,255,255,0)");g2.addColorStop(0.5,cols[i%cols.length]);g2.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=g2;c.fillRect(x,y-H,w,len);}
    }
    c.globalAlpha=1;t.update();t.hasAlpha=true;
    t.wrapU=t.wrapV=BABYLON.Texture.WRAP_ADDRESSMODE;
    return t;
  }
  function buildTunnel(sys){
    const mk=(name,dia,us,vs,col)=>{
      const tx=hyperStreakTex(sys);tx.uScale=us;tx.vScale=vs; // own texture per layer (a cloned DynamicTexture never becomes ready)
      const cyl=BABYLON.MeshBuilder.CreateCylinder(name,{diameter:dia,height:1100,tessellation:36,cap:BABYLON.Mesh.NO_CAP},scene);
      cyl.rotation.x=Math.PI/2;cyl.bakeCurrentTransformIntoVertices();cyl.isPickable=false;cyl.alwaysSelectAsActiveMesh=true;cyl.alphaIndex=20; // axis along +Z, aimed down the view each frame
      const m=glowMat(name+"-mat",tx,col,0);m.emissiveTexture=tx;m.opacityTexture=tx;
      cyl.material=m;jump.meshes.push(cyl);jump.mats.push(m);return {cyl,m,tx,spin:0};
    };
    jump.layers=[mk("hyper-outer",46,3,2.2,new BABYLON.Color3(0.03,0.08,0.16)),mk("hyper-inner",30,2,3.4,new BABYLON.Color3(0.02,0.03,0.08))];
    // dark backing tube so the normal sky disappears while in hyperspace
    const back=BABYLON.MeshBuilder.CreateCylinder("hyper-back",{diameter:60,height:1100,tessellation:24,cap:BABYLON.Mesh.NO_CAP},scene);
    back.rotation.x=Math.PI/2;back.bakeCurrentTransformIntoVertices();back.isPickable=false;back.alwaysSelectAsActiveMesh=true;back.alphaIndex=10; // drawn before the streak layers
    const bm=new BABYLON.StandardMaterial("hyper-back-mat",scene);
    bm.diffuseColor=BLACK3;bm.specularColor=BLACK3;bm.emissiveColor=new BABYLON.Color3(0.01,0.025,0.06);bm.disableLighting=true;bm.fogEnabled=false;bm.backFaceCulling=false;bm.alpha=0;
    back.material=bm;jump.meshes.push(back);jump.mats.push(bm);jump.back=back;jump.backMat=bm;
    const end=BABYLON.MeshBuilder.CreatePlane("hyper-end",{size:170},scene);
    end.billboardMode=BABYLON.Mesh.BILLBOARDMODE_ALL;end.isPickable=false;end.alwaysSelectAsActiveMesh=true;end.alphaIndex=30;jump.end=end;
    const em=glowMat("hyper-end-mat",glowTex(),BABYLON.Color3.FromHexString(sys.uiColor).scale(0.5),0);
    end.material=em;jump.meshes.push(end);jump.mats.push(em);jump.endMat=em;
    placeTunnel();
  }
  // the tunnel follows the view: centred on the camera, pointing where it looks
  function placeTunnel(){
    const f=camera.getDirection(V3.Forward()),c=camera.position;
    (jump.layers||[]).forEach(l=>{l.cyl.position.copyFrom(c.add(f.scale(380)));l.cyl.lookAt(c.add(f.scale(2000)),0,0,l.spin);});
    if(jump.end)jump.end.position.copyFrom(c.add(f.scale(930)));
    if(jump.back){jump.back.position.copyFrom(c.add(f.scale(380)));jump.back.lookAt(c.add(f.scale(2000)));}
  }
  function disposeTunnel(){
    jump.meshes.forEach(m=>m.dispose(false,false));jump.mats.forEach(m=>m.dispose(false,false));
    (jump.layers||[]).forEach(l=>l.tx.dispose());if(jump.tex)jump.tex.dispose();
    jump.meshes=[];jump.mats=[];jump.layers=null;jump.tex=null;jump.endMat=null;jump.end=null;jump.back=null;jump.backMat=null;
  }
  function updateJump(dt){
    if(state.paused)return;
    jump.t+=dt;
    const hud=$("jumpHud");
    if(jump.phase==="charge"){
      if(!inDeepSpace()){cancelJump("HYPERJUMP ABORTED — LEFT DEEP SPACE");return;}
      if(keys.KeyX){cancelJump("HYPERJUMP CANCELLED");return;}
      const k=Math.min(1,jump.t/CRUISE.chargeTime);
      hud.classList.add("active");
      $("jumpFill").style.width=`${(k*100).toFixed(0)}%`;
      $("jumpTxt").textContent=`${systemById(jump.sysId).name} · JUMP IN ${Math.max(0,CRUISE.chargeTime-jump.t).toFixed(1)} S · ${IS_TOUCH?"BRAKE":"[X]"} CANCEL`;
      camShake=Math.max(camShake,0.03+0.3*k*k);
      if(k>=1){
        if(shipSys.fuel<HYPERJUMP_FUEL||totalItem("Quantum Core")<HYPERJUMP_CORES){cancelJump("HYPERJUMP FAILED — FUEL OR QUANTUM CORE MISSING");return;}
        consumeItem("Quantum Core",HYPERJUMP_CORES);shipSys.fuel-=HYPERJUMP_FUEL;
        hud.classList.remove("active");
        jump.phase="tunnel";jump.t=0;jump.loaded=false;
        buildTunnel(systemById(jump.sysId));travelFlash(380);
        $("game-shell").classList.add("hyperspace");
      }
    }else if(jump.phase==="tunnel"){
      const T=CRUISE.tunnelTime,fadeIn=Math.min(1,jump.t/0.35),fadeOut=Math.min(1,(T-jump.t)/0.5),a=Math.max(0,Math.min(fadeIn,fadeOut));
      (jump.layers||[]).forEach((l,i)=>{l.tx.vOffset-=dt*(i?3.1:2.2)*(0.6+fadeIn);l.spin+=dt*(i?-0.9:0.5);l.m.alpha=a*(i?0.8:0.95);});
      placeTunnel();
      if(jump.endMat)jump.endMat.alpha=a*(0.6+0.4*Math.sin(time*9));
      if(jump.backMat)jump.backMat.alpha=a*0.9;
      camShake=Math.max(camShake,0.16*a);
      if(!jump.loaded&&jump.t>1.3){jump.loaded=true;arriveSystem(jump.sysId,"jump");}
      if(jump.t>=T){disposeTunnel();jump.phase=null;travelFlash(450);$("game-shell").classList.remove("hyperspace");if(jump.msg)toast(jump.msg);}
    }
  }

  /* ---------- arrival (cruise or hyperjump): orbit above the system's first world ---------- */
  function arriveSystem(sysId,how){
    // arrive over the GPS world if one is set in that system, else its first world
    const gpsHere=gpsPlanetIndex!==null&&PLANETS[gpsPlanetIndex]?.systemId===sysId;
    const idx=gpsHere?gpsPlanetIndex:PLANETS.findIndex(p=>p.systemId===sysId);if(idx<0)return;
    const sys=systemById(sysId),ly=systemDistanceLY(state.systemId,sysId);
    if(cruise.active)endCruise(false);
    if(how!=="jump")travelFlash(650);
    loadPlanet(idx,false,true);
    homeGlobeAnchor=null;
    let ax=0,az=12;
    const stations=pois.filter(q=>q.kind==="station");
    for(let i=0;i<24&&stations.some(q=>Math.hypot(q.pos.x-ax,q.pos.z-az)<900);i++){const a=i*2.4,r=300+i*45;ax=Math.cos(a)*r;az=Math.sin(a)*r;}
    shipRoot.position.set(ax,heightAt(ax,az)+380,az);
    shipRoot.rotation.set(0.3,Math.PI,0);
    shipPhys.vel.set(0,-6,-30);shipPhys.pulseTarget=null;shipPhys.autoLanding=false;
    const msg=`${how==="jump"?"HYPERJUMP":"CRUISE"} COMPLETE — ${sys.name} SYSTEM (${ly} LY) · ${PLANETS[idx].name} BELOW · DESCEND [C] / AUTO-DESCENT [R]`;
    if(how==="jump")jump.msg=msg;else toast(msg);
  }

  /* ---------- interstellar GPS: a planet in another star system ---------- */
  function interstellarGPS(){
    if(gpsPlanetIndex===null)return null;
    const p=PLANETS[gpsPlanetIndex];if(!p||p.systemId===state.systemId||!playerRoot)return null;
    const sys=systemById(p.systemId),dir=courseDir(state.systemId,p.systemId);
    const pos=state.flying&&shipRoot?shipRoot.position:playerRoot.position;
    return {label:`${p.name} · ${sys.name}`,x:pos.x+dir.x*1e5,z:pos.z+dir.z*1e5,y:pos.y+dir.y*1e5,isPlanet:false,
      interstellar:true,ly:systemDistanceLY(state.systemId,p.systemId),dir,sys,planet:p,color:sys.uiColor};
  }
  let igpsStar=null;
  function updateInterstellarGPS(){
    const ig=interstellarGPS();
    const el=$("igpsMark");
    const sameAsCruise=cruise.active&&ig&&cruise.sysId===ig.sys.id;
    const show=!!ig&&!jump.phase&&!sameAsCruise&&!state.paused;
    const alt=state.flying?shipAlt():0,spaceT=clamp((alt-55)/140,0,1);
    if(show){
      if(!igpsStar||igpsStar.isDisposed()){
        igpsStar=BABYLON.MeshBuilder.CreatePlane("igps-star",{size:1},scene);
        igpsStar.billboardMode=BABYLON.Mesh.BILLBOARDMODE_ALL;igpsStar.isPickable=false;
        igpsStar.material=glowMat("igps-star-mat",glowTex(),new BABYLON.Color3(1,1,1),0.9);
      }
      // the destination star hangs in the sky in its real direction: faint by day, bright in space
      igpsStar.setEnabled(true);
      igpsStar.position.copyFrom(camera.position.add(ig.dir.scale(14000)));
      igpsStar.scaling.setAll(260+200*spaceT);
      igpsStar.material.emissiveColor=BABYLON.Color3.FromHexString(ig.sys.uiColor).scale(0.55);
      igpsStar.material.alpha=0.25+0.7*Math.max(spaceT,env&&env.night?env.night*0.6:0);
    }else if(igpsStar)igpsStar.setEnabled(false);
    // on-screen ◎ marker while flying (always visible in deep space; clamps to the screen edge)
    if(show&&state.flying){
      travelHud();
      placeMark($("igpsMark"),camera.position.add(ig.dir.scale(14000)),`${ig.planet.name} · ${ig.sys.name} ${ig.ly} LY${alt>=CRUISE.minAlt&&!cruise.active?" · M → FLY THERE":""}`);
    }else el?.classList.remove("on");
  }
  function updateTravel(dt){
    updateInterstellarGPS();
    if(jump.phase)updateJump(dt);
    if(cruise.active&&!state.paused)updateCruise(dt);
  }
  // Galaxy map status line
  function travelReadyLine(){
    return inDeepSpace()
      ?`<b style="color:var(--mint)">✓ IN DEEP SPACE — READY TO CRUISE OR HYPERJUMP</b>`
      :`<b style="color:var(--gold)">✕ BOARD THE RANGER AND CLIMB TO DEEP SPACE (ALT ${CRUISE.minAlt} M+) TO CRUISE OR HYPERJUMP</b>`;
  }
  // H aborts a cruise / cancels a charge; landing & auto-descent are locked out while under way
  window.addEventListener("keydown",e=>{
    if(!travelBusy()||e.repeat||state.paused)return;
    if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"))return;
    if(e.code==="KeyH"){e.stopImmediatePropagation();if(cruise.active)abortCruise();else if(jump.phase==="charge")cancelJump("HYPERJUMP CANCELLED");return;}
    if(e.code==="KeyF"||e.code==="KeyR"){e.stopImmediatePropagation();toast(cruise.active?"CRUISING — [H] ABORTS THE TRIP":"HYPERDRIVE ENGAGED — HOLD ON");}
  },true);
  if(location.search.includes("debug"))setTimeout(()=>{if(window.__echo)Object.assign(window.__echo,{cruise,jump,startCruise,requestHyperjump,abortCruise,shipSys,CRUISE,spawnMark,giveItem,shipFwd});},0);

  /* ======================================================================
     BINOCULARS — SCOUTING (extends TACTICAL GEAR)
       · Hold the reticle on something for ~0.9 s to identify it: scanner UNKNOWN sites are identified
         (added to radar / map), creatures show name, threat and health, flora / fauna / minerals can be
         catalogued from range with [E].
       · [LMB] sets a GPS waypoint at the ranged point · [RMB] drops a named map marker there.
       · Modes are not cosmetic: OPTICS lose range in fog / dust / snow and at night (night predators are
         nearly invisible); NIGHT VISION ignores darkness but glares out in daylight; THERMAL sees warm
         bodies through fog and smoke out to 650 m, only in line of sight, with contrast against the planet's
         ambient temperature (a 39 °C creature glows on GLACIES at night and all but vanishes on IGNIS at noon).
       · Touch: BINO button on foot; while looking: + / − zoom, NV, THM, SCAN, GPS, MARK, ✕.
     ====================================================================== */
  const BINO_INTEL={dwell:0.9,thermalRange:650,thermalHotRange:900,maxRange:2450,refresh:0.1};
  const bino={focus:null,dwell:0,known:new Set(),t:0,los:new Map(),reason:"",terrainT:0};
  function binoActive(){return gear.binoOn&&!state.flying&&!state.dead;}
  // effective identification range for the current mode, weather and light
  function binoRanges(){
    const fog=Math.max(1,envFogMul()),night=env.night||0;
    const optic=Math.max(40,2400/Math.pow(fog,1.15)*(1-0.8*night));
    let nv=Math.max(60,1600/Math.pow(fog,0.8));
    const glare=night<0.3;
    if(glare)nv=Math.min(nv,300);
    return {optic,nv,thermal:BINO_INTEL.thermalRange,fog,night,glare};
  }
  const isWarm=c=>c.kind==="monster"||c.kind==="fauna"||c.kind==="ship"||c.kind==="poi"&&(c.poi.kind==="wreck"||c.poi.kind==="cargo"||c.poi.kind==="station")||c.kind==="mineral"&&c.obj.metadata?.meteor;
  // everything the binoculars can look at
  function binoCandidates(o,maxT){
    const out=[],near=(p)=>V3.DistanceSquared(p,o)<maxT*maxT;
    for(const m of monsters){if(m.dead||!m.root||m.root.isDisposed?.())continue;const p=monsterCenter(m);if(near(p))out.push({kind:"monster",obj:m.root,m,p,r:Math.max(m.radius*1.4,1.6),key:m.root.uniqueId});}
    fauna.forEach(f=>{if(f.isDisposed?.())return;const p=f.position.add(new V3(0,0.8,0));if(near(p))out.push({kind:"fauna",obj:f,p,r:1.4,key:f.uniqueId});});
    resources.forEach(r=>{if(r.isDisposed?.()||!r.metadata?.collectible)return;if(near(r.position))out.push({kind:"mineral",obj:r,p:r.position.add(new V3(0,0.8,0)),r:1.8,key:r.uniqueId});});
    for(const f of flora){if(f.isDisposed?.())continue;if(V3.DistanceSquared(f.position,o)<360*360)out.push({kind:"flora",obj:f,p:f.position.add(new V3(0,1.2,0)),r:1.8,key:f.uniqueId});}
    pois.forEach(poi=>{if(near(poi.pos))out.push({kind:"poi",poi,p:poi.pos,r:Math.max(8,poi.ir||6),key:"poi:"+poi.id});});
    if(shipRoot&&near(shipRoot.position))out.push({kind:"ship",obj:shipRoot,p:shipRoot.position.add(new V3(0,1.2,0)),r:7,key:"ship"});
    return out;
  }
  // what the reticle rests on (nearest candidate inside an angular tolerance that tightens with zoom)
  function binoPick(){
    const o=aimOrigin,d=aimDir,fov=binoFov();
    const terr=rayTerrain(o,d,BINO_INTEL.maxRange);bino.terrainT=terr>0?terr:BINO_INTEL.maxRange;
    let best=null;
    for(const c of binoCandidates(o,BINO_INTEL.maxRange)){
      const oc=c.p.subtract(o),t=V3.Dot(oc,d);if(t<3)continue;
      if(t>bino.terrainT+c.r)continue; // behind a hill
      const perp=oc.subtract(d.scale(t)).length(),tol=Math.max(c.r,t*fov*0.05);
      if(perp>tol)continue;
      const score=t+perp*4;
      if(!best||score<best.score){c.t=t;c.score=score;best=c;}
    }
    return best;
  }
  // can the current mode resolve this target? returns "" if yes, else the reason
  function binoBlocked(c){
    const R=binoRanges(),mode=gear.binoMode;
    if(mode===2){
      if(!isWarm(c))return "NO HEAT SIGNATURE — SWITCH TO OPTICS";
      return c.t<=(c.kind==="poi"||c.kind==="ship"||c.kind==="mineral"?BINO_INTEL.thermalHotRange:R.thermal)?"":"BEYOND THERMAL RANGE (650 M)";
    }
    let range=mode===1?R.nv:R.optic;
    if(mode===0&&c.m&&c.m.cfg.nocturnal)range*=0.25; // dark-camouflaged night hunters
    if(c.t<=range)return "";
    if(mode===1&&R.glare)return "NIGHT VISION GLARE — DAYLIGHT";
    if(mode===0&&R.night>0.45)return "TOO DARK — NIGHT VISION [N] / THERMAL [H]";
    if(R.fog>1.6)return "OBSCURED BY WEATHER — THERMAL [H]";
    return "OUT OF RANGE";
  }
  function binoName(c){
    if(c.kind==="monster")return c.m.cfg.name.toUpperCase();
    if(c.kind==="poi")return state.discoveredPois.has(c.poi.id)||bino.known.has(c.key)?c.poi.name:"UNKNOWN SIGNAL";
    if(c.kind==="ship")return "RANGER SURVEYOR";
    if(c.kind==="mineral")return (c.obj.metadata?.meteor?"METEORIC IRIDIUM":c.obj.metadata?.name||currentPlanet.mineralName||"MINERAL").toUpperCase();
    return (c.obj.metadata?.name||c.kind).toUpperCase();
  }
  function binoIdentify(c){
    if(bino.known.has(c.key))return;
    bino.known.add(c.key);
    if(c.kind==="poi"){
      const fresh=!state.discoveredPois.has(c.poi.id);state.discoveredPois.add(c.poi.id);
      toast(`BINOCULARS — ${POI_KINDS[c.poi.kind]?.label||"SITE"} IDENTIFIED: ${c.poi.name}${fresh?" · ADDED TO RADAR & MAP":""} · ${Math.round(c.t)} M`);
    }else if(c.kind==="monster"){
      toast(`BINOCULARS — ${binoName(c)} · ${threatOf(c.m).label} · ${Math.round(c.t)} M`);
    }
  }
  function threatOf(m){
    if(m.cfg.kind==="raider")return {label:"HOSTILE SHIP",lvl:3};
    const dps=(m.cfg.damage||8)*(m.cfg.speed||5)/6+(m.cfg.hp||60)/40;
    const lvl=m.cfg.nocturnal||dps>28?3:dps>18?2:1;
    return {label:["","LOW THREAT","MODERATE THREAT","HIGH THREAT"][lvl],lvl};
  }
  function updateBinoIntel(dt){
    if(!binoActive()){bino.focus=null;bino.dwell=0;return;}
    bino.t-=dt;
    if(bino.t<=0){
      bino.t=BINO_INTEL.refresh;
      const c=binoPick();
      if(!c||!bino.focus||c.key!==bino.focus.key)bino.dwell=0;
      bino.focus=c;
      bino.reason=c?binoBlocked(c):"";
    }
    const c=bino.focus;
    if(c&&!bino.reason){
      bino.dwell+=dt;
      if(bino.dwell>=BINO_INTEL.dwell)binoIdentify(c);
    }
    // weapons stay holstered while looking through the binoculars
    weaponState.mouseTrigger=false;weaponState.aimHeld=false;
  }
  function binoPoint(){
    const c=bino.focus;
    if(c&&!bino.reason)return {x:c.p.x,z:c.p.z,label:bino.known.has(c.key)?binoName(c):null};
    if(gear.binoRange<BINO_INTEL.maxRange){const p=aimOrigin.add(aimDir.scale(gear.binoRange));return {x:p.x,z:p.z,label:null};}
    return null;
  }
  function binoGps(){
    if(!binoActive())return;
    const p=binoPoint();if(!p){toast("NO RANGE RETURN — AIM AT TERRAIN OR A TARGET");return;}
    setWaypoint(p.x,p.z,p.label||"BINO FIX");
    toast(`GPS WAYPOINT SET — ${p.label||"BINO FIX"} · ${Math.round(Math.hypot(p.x-playerRoot.position.x,p.z-playerRoot.position.z))} M`);
  }
  function binoMark(){
    if(!binoActive())return;
    const p=binoPoint();if(!p){toast("NO RANGE RETURN — AIM AT TERRAIN OR A TARGET");return;}
    if(Math.abs(p.x)>MAP_HALF||Math.abs(p.z)>MAP_HALF){toast("OUTSIDE THE SURVEY AREA");return;}
    const mk=markersOf(currentPlanet);
    if(mk.length>=CART.markerMax){toast(`MARKER LIMIT (${CART.markerMax}) — REMOVE ONE ON THE MAP`);return;}
    state.markerSeq++;
    const m={x:p.x,z:p.z,name:p.label||`MARKER ${String(state.markerSeq).padStart(2,"0")}`,color:MARKER_COLORS[(state.markerSeq-1)%MARKER_COLORS.length]};
    mk.push(m);toast(`${m.name} MARKED ON MAP — ${Math.round(Math.hypot(p.x-playerRoot.position.x,p.z-playerRoot.position.z))} M`);
  }
  function binoScan(){
    const c=bino.focus;
    if(!c){toast("NOTHING IN THE RETICLE");return;}
    if(bino.reason){toast(bino.reason);return;}
    if(!bino.known.has(c.key)){toast("HOLD STEADY — STILL ANALYSING");return;}
    if(c.kind==="poi"||c.kind==="ship"){toast(`${binoName(c)} — NOTHING TO CATALOGUE`);return;}
    scanTarget(c.obj);
  }

  /* ---------- thermal: line-of-sight signatures, contrast against ambient ---------- */
  function heatOf(c){
    if(c.kind==="monster")return c.m.cfg.kind==="raider"?{temp:68,label:"ENGINES"}:{temp:c.m.cfg.nocturnal?33:39,label:"BIO"};
    if(c.kind==="fauna")return {temp:36,label:"FAUNA"};
    if(c.kind==="ship")return {temp:state.flying?95:48,label:"RANGER"};
    if(c.kind==="mineral")return {temp:420,label:"IMPACT"};
    if(c.kind==="poi")return {temp:c.poi.kind==="wreck"?85:c.poi.kind==="station"?40:46,label:c.poi.kind==="wreck"?"REACTOR":"SITE"};
    return null;
  }
  function binoLOS(c,o){
    const e=bino.los.get(c.key);
    if(e&&e.until>time)return e.vis;
    const dv=c.p.subtract(o),dist=dv.length(),dir=dv.scale(1/Math.max(dist,1e-3));
    const th=dist>12?rayTerrain(o,dir,dist-2):-1;
    const vis=!(th>0);
    bino.los.set(c.key,{vis,until:time+0.25+Math.random()*0.15});
    return vis;
  }
  function drawThermalSignatures(ctx,W,H){
    const o=camera.position,amb=Math.round(env.amb??20);
    const view=camera.getViewMatrix(true),vp=view.multiply(camera.getProjectionMatrix(true)),port=new BABYLON.Viewport(0,0,W,H);
    const list=binoCandidates(o,BINO_INTEL.thermalHotRange).filter(c=>c.kind!=="flora"&&(c.kind!=="mineral"||c.obj.metadata?.meteor));
    if(bino.los.size>600)bino.los.clear();
    for(const c of list){
      const h=heatOf(c);if(!h)continue;
      const dist=V3.Distance(o,c.p);
      const lim=c.kind==="monster"||c.kind==="fauna"?BINO_INTEL.thermalRange:BINO_INTEL.thermalHotRange;
      if(dist>lim)continue;
      const v=V3.TransformCoordinates(c.p,view);if(v.z<1)continue;
      const q=V3.Project(c.p,BABYLON.Matrix.IdentityReadOnly,vp,port);
      if(q.x<W*0.06||q.x>W*0.94||q.y<H*0.06||q.y>H*0.94)continue;
      if(!binoLOS(c,o))continue;
      const delta=h.temp-amb,k=clamp(Math.abs(delta)/28,0,1)*(1-0.35*dist/lim);
      if(k<0.1)continue; // blends into the background
      const hotSide=delta>0;
      const col=hotSide?(h.temp>=200?"255,244,190":delta>25?"236,170,92":"232,244,222"):"132,178,255";
      const sz=clamp((c.r*H*0.55)/Math.max(v.z,4),10,58);
      ctx.save();
      const rg=ctx.createRadialGradient(q.x,q.y,1,q.x,q.y,sz*0.9);
      rg.addColorStop(0,`rgba(${col},${(0.25+0.6*k).toFixed(2)})`);rg.addColorStop(1,`rgba(${col},0)`);
      ctx.fillStyle=rg;ctx.beginPath();ctx.arc(q.x,q.y,sz*0.9,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle=`rgba(${col},${(0.35+0.6*k).toFixed(2)})`;ctx.lineWidth=1;
      if(k<0.3)ctx.setLineDash([3,3]);
      ctx.strokeRect(q.x-sz*0.42,q.y-sz*0.42,sz*0.84,sz*0.84);
      ctx.setLineDash([]);
      ctx.font="500 9px 'IBM Plex Mono',monospace";ctx.fillStyle=`rgba(${col},${(0.5+0.5*k).toFixed(2)})`;ctx.textAlign="center";
      const name=bino.known.has(c.key)?binoName(c):h.label;
      ctx.fillText(`${h.temp}°C Δ${delta>0?"+":""}${Math.round(delta)} ${name}`,q.x,q.y-sz*0.42-5);
      ctx.restore();
    }
    ctx.save();ctx.font="500 10px 'IBM Plex Mono',monospace";ctx.fillStyle="rgba(214,228,208,0.85)";ctx.textAlign="left";
    ctx.fillText(`AMBIENT ${amb}°C · RANGE 650 M · SEES THROUGH FOG`,W/2-Math.min(340,W*0.26),H*0.855-18);ctx.restore();
  }

  /* ---------- intel card + identify ring ---------- */
  function drawBinoIntel(ctx,W,H,G,GD){
    const cx=W/2,cy=H/2,c=bino.focus;
    const R=binoRanges();
    // conditions line (bottom-left above MODE)
    ctx.save();ctx.font="500 9.5px 'IBM Plex Mono',monospace";ctx.textAlign="left";ctx.fillStyle=GD;
    const vis=gear.binoMode===2?"":gear.binoMode===1?`NV RANGE ${Math.round(R.nv)} M${R.glare?" · GLARE":""}`:`VISIBILITY ${R.optic>=1000?(R.optic/1000).toFixed(1)+" KM":Math.round(R.optic)+" M"}${R.night>0.45?" · DARK":""}${R.fog>1.6?" · WEATHER":""}`;
    if(vis)ctx.fillText(vis,cx-Math.min(340,W*0.26),H*0.855-18);
    ctx.restore();
    if(!c)return;
    const known=bino.known.has(c.key),blocked=bino.reason;
    // analysing ring around the reticle
    if(!known&&!blocked){
      const k=clamp(bino.dwell/BINO_INTEL.dwell,0,1);
      ctx.save();ctx.strokeStyle=G;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,20,-Math.PI/2,-Math.PI/2+k*Math.PI*2);ctx.stroke();ctx.restore();
    }else if(known){
      ctx.save();ctx.strokeStyle=G;ctx.lineWidth=1.2;const s=16;
      [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(cx+a*s,cy+b*(s-6));ctx.lineTo(cx+a*s,cy+b*s);ctx.lineTo(cx+a*(s-6),cy+b*s);ctx.stroke();});
      ctx.restore();
    }
    // card
    const x=cx+Math.min(70,W*0.06),y=cy+Math.min(60,H*0.07),w=Math.min(270,W*0.3);
    const lines=[];
    const dist=`${c.t>=1000?(c.t/1000).toFixed(2)+" KM":Math.round(c.t)+" M"}`;
    if(blocked){lines.push(["SIGNAL",blocked,true]);lines.push(["RANGE",dist]);}
    else if(!known){lines.push(["TARGET","ANALYSING…"]);lines.push(["RANGE",dist]);}
    else{
      lines.push(["TARGET",binoName(c)]);
      if(c.kind==="monster"){
        const th=threatOf(c.m);lines.push(["THREAT",`${th.label}${c.m.cfg.nocturnal?" · NOCTURNAL":""}`,th.lvl>=3]);
        lines.push(["HEALTH",`${"█".repeat(Math.round(clamp(c.m.hp/c.m.maxHp,0,1)*8)).padEnd(8,"░")} ${Math.round(clamp(c.m.hp/c.m.maxHp,0,1)*100)}%`]);
      }else if(c.kind==="poi"){
        lines.push(["TYPE",`${POI_KINDS[c.poi.kind]?.label||c.poi.kind.toUpperCase()}${isLooted(c.poi)?" · SEARCHED":" · UNSEARCHED"}`]);
      }else if(c.kind==="flora"||c.kind==="fauna"||c.kind==="mineral"){
        lines.push(["LOG",state.scanned.has(c.obj.uniqueId)?"CATALOGUED":`NOT CATALOGUED · ${IS_TOUCH?"SCAN":"[E]"} TO SCAN`,!state.scanned.has(c.obj.uniqueId)]);
      }
      lines.push(["RANGE",dist]);
    }
    lines.push(["",IS_TOUCH?"GPS · MARK":"[LMB] GPS · [RMB] MARK"]);
    const lh=14,hgt=lines.length*lh+12;
    ctx.save();
    ctx.fillStyle="rgba(8,18,10,0.42)";ctx.fillRect(x,y,w,hgt);
    ctx.strokeStyle=GD;ctx.lineWidth=1;ctx.strokeRect(x,y,w,hgt);
    ctx.font="500 9.5px 'IBM Plex Mono',monospace";ctx.textAlign="left";
    lines.forEach(([k,v,warn],i)=>{
      const ly=y+16+i*lh;
      ctx.fillStyle=GD;ctx.fillText(k,x+8,ly);
      ctx.fillStyle=warn?"#e3b36e":G;ctx.fillText(String(v).slice(0,34),x+(k?66:8),ly);
    });
    ctx.restore();
  }
  // thermal optics cut through fog (runs after the sky / fog update each frame)
  function binoAfterSky(){
    if(binoActive()&&gear.binoMode===2)scene.fogDensity*=0.2;
    const shell=$("game-shell");
    shell.classList.toggle("bino-glare",binoActive()&&gear.binoMode===1&&(env.night||0)<0.3);
  }
  // mouse: LMB = GPS, RMB = map marker while looking through the binoculars (never fires the weapon)
  ["mousedown","pointerdown"].forEach(type=>canvas.addEventListener(type,e=>{
    if(!binoActive()||state.paused||panelOpen()||e.pointerType==="touch")return;
    if(!(pointerLocked()||lockFailed))return; // the first click still captures the mouse
    e.stopImmediatePropagation();
    if(type!=="mousedown")return;
    if(e.button===0)binoGps();else if(e.button===2)binoMark();
  },true));
  // touch: BINO button on foot + control bar while looking
  function buildBinoTouch(){
    if(!IS_TOUCH||$("tBinoBar"))return;
    const cl=document.querySelector("#touchUI .t-cluster");
    if(!cl)return;
    {
      const b=document.createElement("button");b.type="button";b.className="t-btn t-bino";b.dataset.mode="foot";b.innerHTML="<b>BINO</b>";
      b.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();toggleBinoculars();});
      cl.appendChild(b);
    }
    const bar=document.createElement("div");bar.className="t-bino-bar";bar.id="tBinoBar";
    const items=[["+",()=>cycleBinoZoom(1)],["−",()=>cycleBinoZoom(-1)],["NV",()=>toggleBinoMode(1)],["THM",()=>toggleBinoMode(2)],["SCAN",binoScan],["GPS",binoGps],["MARK",binoMark],["✕",()=>toggleBinoculars(false)]];
    items.forEach(([l,f])=>{const b=document.createElement("button");b.type="button";b.textContent=l;b.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();b.classList.add("down");f();});["pointerup","pointercancel","pointerleave"].forEach(t=>b.addEventListener(t,()=>b.classList.remove("down")));bar.appendChild(b);});
    $("touchUI").appendChild(bar);
  }
  if(location.search.includes("debug"))setTimeout(()=>{if(window.__echo)Object.assign(window.__echo,{gear,bino,binoPick,binoCandidates,binoActive,binoScan,binoGps,binoMark,binoRanges,aimDir,aimOrigin,markersOf,getFauna:()=>fauna,getResources:()=>resources,camera:()=>camera});},0);
  function updateBinoTouch(){
    if(!IS_TOUCH)return;
    if(!$("tBinoBar"))buildBinoTouch();
    $("game-shell").classList.toggle("bino-touch",binoActive());
    const bar=$("tBinoBar");if(!bar)return;
    const kids=bar.children;
    kids[2].classList.toggle("on",gear.binoMode===1);kids[3].classList.toggle("on",gear.binoMode===2);
  }

  /* ======================================================================
     RESEARCH FACILITIES — one enterable two-level complex per planet
     ----------------------------------------------------------------------
       · The surface only holds a small entrance bunker (POI kind "research"). The interior sits off the
         map at x ≥ FAC.minX, where heightAt() returns facility floors instead of terrain, so weapons,
         creatures, pickups and the camera keep working unchanged.
       · Built on approach (FAC.approach), disposed when you leave the area (FAC.release) or the planet.
         Progress lives in state.facilities[planetId], so a rebuilt facility remembers doors, kills, loot.
       · Rooms and corridors are rows in FAC_ROOMS joined by FAC_DOORS. Everything is assembled from the
         modular_sci_fi kit: one shared mesh per module, thin-instanced per room.
       · Only rooms reachable through currently open doors are enabled (facVisibility); hostiles outside
         those rooms are hidden and frozen. All collision is axis-aligned boxes (facBox).
       · Puzzle: restore power → blue keycard → stairwell → terminal (lockdown) → reactor → containment
         (specimen + red keycard) → vault.
     Lengths in metres. Modules are 4 m wide, so room sizes are multiples of 4; walls between rooms are FAC.gap thick.
     ====================================================================== */
  const FAC={x:9000,y:40,minX:8000,h:4.43,gap:0.8,low:-7,approach:130,release:260,lockT:45,meltT:40,doorR:3.4};
  const FAC_KIT=QS_BASE+"modular_sci_fi/";
  const FAC_ROOMS=[
    {id:"lobby",name:"AIRLOCK LOBBY",x:-6,z:0,w:12,d:12,y:0},
    {id:"corrA",name:"ACCESS CORRIDOR",x:-2,z:12.8,w:4,d:8,y:0,hall:true},
    {id:"hub",name:"SECURITY HUB",x:-10,z:21.6,w:20,d:16,y:0},
    {id:"corrW",name:"WEST CORRIDOR",x:-18.8,z:25.6,w:8,d:4,y:0,hall:true},
    {id:"crew",name:"CREW QUARTERS",x:-35.6,z:21.6,w:16,d:16,y:0},
    {id:"corrE",name:"EAST CORRIDOR",x:10.8,z:25.6,w:8,d:4,y:0,hall:true},
    {id:"power",name:"POWER CONTROL",x:19.6,z:21.6,w:16,d:16,y:0},
    {id:"stairs",name:"STAIRWELL",x:-2,z:38.4,w:4,d:20,y:0,hall:true,ramp:[41.4,55.4]},
    {id:"lab",name:"RESEARCH LAB",x:-10,z:59.2,w:20,d:20,y:FAC.low},
    {id:"corrLW",name:"COOLANT PASSAGE",x:-18.8,z:67.2,w:8,d:4,y:FAC.low,hall:true},
    {id:"reactor",name:"REACTOR ROOM",x:-39.6,z:59.2,w:20,d:20,y:FAC.low},
    {id:"corrLE",name:"QUARANTINE PASSAGE",x:10.8,z:67.2,w:8,d:4,y:FAC.low,hall:true},
    {id:"contain",name:"CONTAINMENT CHAMBER",x:19.6,z:59.2,w:20,d:20,y:FAC.low},
    {id:"corrN",name:"VAULT PASSAGE",x:-2,z:80,w:4,d:8,y:FAC.low,hall:true},
    {id:"vault",name:"SPECIMEN VAULT",x:-6,z:88.8,w:12,d:12,y:FAC.low}
  ];
  // a = the room on the lower-coordinate side. sec = security door (opened once with G when need() is met)
  const FAC_DOORS=[
    {id:"d1",a:"lobby",b:"corrA",ax:"z",x:0,z:12.4},{id:"d2",a:"corrA",b:"hub",ax:"z",x:0,z:21.2},
    {id:"d3",a:"corrW",b:"hub",ax:"x",x:-10.4,z:27.6},{id:"d4",a:"crew",b:"corrW",ax:"x",x:-19.2,z:27.6},
    {id:"d5",a:"hub",b:"corrE",ax:"x",x:10.4,z:27.6},{id:"d6",a:"corrE",b:"power",ax:"x",x:19.2,z:27.6},
    {id:"sStair",a:"hub",b:"stairs",ax:"z",x:0,z:38,sec:"STAIRWELL",need:f=>!f.power?"NO POWER — RESTORE IT IN POWER CONTROL (EAST)":!f.blue?"BLUE KEYCARD REQUIRED — CHECK CREW QUARTERS (WEST)":null},
    {id:"d7",a:"stairs",b:"lab",ax:"z",x:0,z:58.8},
    {id:"d8",a:"corrLW",b:"lab",ax:"x",x:-10.4,z:69.2},{id:"d9",a:"reactor",b:"corrLW",ax:"x",x:-19.2,z:69.2},
    {id:"d10",a:"lab",b:"corrLE",ax:"x",x:10.4,z:69.2},
    {id:"sCont",a:"corrLE",b:"contain",ax:"x",x:19.2,z:69.2,sec:"CONTAINMENT",need:f=>f.reactor?null:"RESTRICTED — STABILISE THE REACTOR FIRST (WEST)"},
    {id:"d11",a:"lab",b:"corrN",ax:"z",x:0,z:79.6},
    {id:"sVault",a:"corrN",b:"vault",ax:"z",x:0,z:88.4,sec:"SPECIMEN VAULT",need:f=>f.red?null:"RED KEYCARD REQUIRED — HELD IN CONTAINMENT"}
  ];
  // Module footprint [min x, max x, min y, max y, min z, max z]: prop colliders, and box stand-ins if a GLB can't load
  const FAC_MODS={
    Wall_1:[-2,2,0,4.43,-0.29,0.1],Wall_2:[-2,2,0,4.43,-0.28,0.1],Wall_5:[-2,2,0,4.43,-0.27,0.1],Wall_Empty:[-2,2,0,4.43,-0.24,0.1],
    DoorDouble_Wall_SideA:[-2,2,0,4.43,-0.3,0.1],DoorDouble_Wall_SideB:[-2,2,0,4.43,-0.28,0.1],Door_Double:[-1.33,1.33,0,2.79,-0.64,-0.19],
    FloorTile_Basic:[-1,1,0,0.09,-1,1],FloorTile_Empty:[-1,1,0,0.07,-1,1],RoofTile_Empty:[-1,1,0,0.07,-1,1],RoofTile_Details:[-1,1,0,0.07,-1,1],
    Column_Slim:[-0.31,0.32,0,4.46,-0.39,0.31],
    Props_Computer:[-0.29,0.29,0,2.08,-0.24,0.4],Props_ComputerSmall:[-0.38,0.38,0,1.53,-0.13,0.32],Props_Capsule:[-0.43,0.43,0,1.62,-0.43,0.43],
    Props_Chest:[-0.64,0.64,0,0.92,-0.41,0.4],Props_Crate:[-0.4,0.4,0,0.8,-0.4,0.4],Props_CrateLong:[-0.61,0.62,0,0.77,-0.39,0.38],
    Props_ContainerFull:[-0.6,0.6,0,0.58,-0.38,0.38],Props_Pod:[-0.9,0.9,0,3.61,-0.91,0.9],Props_Shelf:[-0.89,0.89,0,2.5,-0.41,0.41],
    Props_Shelf_Tall:[-1.03,1.03,0,3.11,-0.41,0.41],Props_Laser:[-1.76,2.08,0,1.27,-0.74,0.73],Props_Base:[-1.2,1.2,0,0.32,-1.2,1.2],
    Props_Teleporter_1:[-0.6,0.6,0,0.9,-0.6,0.6]
  };
  // Static dressing: [room, module, x, z, quarter turns, scale]
  const FAC_PROPS=[
    ["lobby","Props_Shelf",-4.9,11.3,2,1],["lobby","Props_CrateLong",5.1,3,1,1],["lobby","Props_Crate",5.2,4.6,0,1],["lobby","Props_Capsule",-5.2,2.2,0,1],
    ["hub","Column_Slim",-5,25,0,1],["hub","Column_Slim",5,25,0,1],["hub","Column_Slim",-5,33.5,0,1],["hub","Column_Slim",5,33.5,0,1],
    ["hub","Props_CrateLong",-3.6,30.6,0,1.5],["hub","Props_CrateLong",3.6,30.6,0,1.5],["hub","Props_ComputerSmall",-7,22.4,0,1],["hub","Props_ComputerSmall",7,22.4,0,1],
    ["crew","Props_Shelf_Tall",-33.6,22.3,0,1],["crew","Props_Shelf_Tall",-30.8,22.3,0,1],["crew","Props_CrateLong",-28,31,1,1.5],["crew","Props_CrateLong",-28,35,1,1.5],
    ["crew","Props_CrateLong",-32,31,1,1.5],["crew","Props_Capsule",-20.6,36.6,0,1],["crew","Props_Shelf",-23.5,36.9,2,1],
    ["power","Props_Pod",24,33.5,0,1.1],["power","Props_Pod",28,33.5,0,1.1],["power","Props_Pod",32,33.5,0,1.1],["power","Props_Capsule",21,22.9,0,1],["power","Props_Capsule",22.2,22.9,0,1],
    ["power","Props_ContainerFull",27,27.6,1,1.5],
    ["lab","Props_Shelf_Tall",-8.6,60,0,1],["lab","Props_Shelf_Tall",8.6,60,0,1],["lab","Props_CrateLong",-5.5,65,0,1.5],["lab","Props_CrateLong",5.5,65,0,1.5],
    ["lab","Props_ContainerFull",-5.5,74,0,1.5],["lab","Props_ContainerFull",5.5,74,0,1.5],["lab","Props_Pod",-8.8,78,0,1],["lab","Props_Pod",8.8,78,0,1],["lab","Props_Pod",-5.8,78,0,1],["lab","Props_Pod",5.8,78,0,1],
    ["reactor","Column_Slim",-35.5,63.2,0,1],["reactor","Column_Slim",-23.7,63.2,0,1],["reactor","Column_Slim",-35.5,75.2,0,1],["reactor","Column_Slim",-23.7,75.2,0,1],
    ["reactor","Props_Capsule",-38.6,60.2,0,1.2],["reactor","Props_Capsule",-37.2,60.2,0,1.2],["reactor","Props_Capsule",-38.6,78.2,0,1.2],
    ["contain","Props_Pod",21,60.6,0,1],["contain","Props_Pod",38.2,60.6,0,1],["contain","Props_Pod",21,77.8,0,1],["contain","Props_Pod",38.2,77.8,0,1],["contain","Props_ComputerSmall",38.6,69.2,3,1],
    ["vault","Props_Shelf_Tall",-5.4,92,1,1],["vault","Props_Shelf_Tall",5.4,92,3,1],["vault","Props_Pod",-4.8,99.6,0,1],["vault","Props_Pod",4.8,99.6,0,1]
  ];
  const FAC_CRATES=[["crew",-34.8,27.6,1,"fcrate","CREW LOCKER"],["power",34.8,23.4,3,"fcrate","MAINTENANCE CRATE"],["lab",9.2,72.6,3,"fcrate","LAB SUPPLY CASE"],
    ["reactor",-38.8,69.2,1,"fcrate","REACTOR STORES"],["vault",0,98.6,2,"fvault","RESEARCH VAULT CACHE"]];
  // Exactly twelve hostiles. when() gates activation; everything also waits until its room comes into view
  const FAC_SPAWNS=[
    {id:"hubT1",type:"turret",room:"hub",x:-3,z:36.4,when:f=>f.power},{id:"hubT2",type:"turret",room:"hub",x:3,z:36.4,when:f=>f.power},
    {id:"crew1",type:"small",room:"crew",x:-24,z:33},{id:"crew2",type:"small",room:"crew",x:-34,z:35},
    {id:"pow1",type:"small",room:"power",x:33,z:29},{id:"pow2",type:"small",room:"power",x:24,z:30.5},
    {id:"labW1",type:"sentinel",room:"lab",x:-8,z:62.4,when:()=>!!fac.lock},{id:"labW2",type:"sentinel",room:"lab",x:8,z:62.4,when:()=>!!fac.lock},
    {id:"reac1",type:"sentinel",room:"reactor",x:-37,z:73},{id:"reac2",type:"small",room:"reactor",x:-36,z:65.5},
    {id:"boss",type:"boss",room:"contain",x:29.6,z:69.2},
    {id:"vaultT",type:"turret",room:"vault",x:-4.6,z:96}
  ];
  const FAC_NAMES={
    lysara:["MYCELIA RESEARCH STATION","VERDANT BIO-VAULT","SPORELIGHT ANNEX"],
    ignis:["CALDERA DEEP LAB","BASALT CORE FACILITY","ASHEN CONTAINMENT SITE"],
    glacies:["PERMAFROST ARCHIVE","GLACIER DRILL OUTPOST","FROSTLINE VAULT"],
    sahar:["DUNEFALL INSTITUTE","SILICA SURVEY BUNKER","SOLAR CREST LAB"],
    kora:["CAUSTIC BIOLAB","MIRE REFINERY COMPLEX","ACIDVALE RESEARCH HUB"],
    vespa:["CRATER NINE LABORATORY","OCHRE RIDGE BUNKER","IRONFALL STATION"],
    aether:["LUMEN SPORE INSTITUTE","TWILIGHT BIO-ARCHIVE","AETHERIC CORE LAB"],
    boreas:["CRYOSTORM OBSERVATORY","AURORA DEEP STATION","RIMEVALE COMPLEX"],
    obsidian:["BLACKGLASS COMPLEX","SHARDFIELD ARCHIVE","VOIDCORE LABORATORY"]
  };
  const TURRET={kind:"turret",name:"Security Turret",tint:"#7a8086",hp:90,height:1.7,radius:0.75,mass:1e6,damage:5,speed:0,aggro:30,shot:"#ff5a4a",anims:{}};
  Object.assign(POI_KINDS,{
    research:{label:"RESEARCH FACILITY",color:"#7fb4ff",verb:"ENTER",glyph:"⌬"},
    fcrate:{label:"FACILITY STORAGE",color:"#8fe39a",verb:"OPEN",glyph:"■"},
    fvault:{label:"RESEARCH VAULT",color:"#c6a8ff",verb:"OPEN",glyph:"■"}
  });
  Object.assign(LOOT_TABLES,{
    fcrate:[["Energy Cells",20,40,0.95],["Med Injector",1,2,0.8],["O₂ Canister",1,2,0.55],["Repair Kit",1,1,0.35],["Hull Plating",1,2,0.45],["Fuel Cell",1,1,0.4]],
    fvault:[["Quantum Core",1,1,1],["Weapon Mod",1,1,1],["Fuel Cell",2,2,1],["Meteor Fragment",1,2,0.6],["Energy Cells",40,60,1]]
  });
  Object.assign(LOOT_FLAVOR,{fcrate:"Sealed facility storage, still pressurised. The staff left in a hurry.",
    fvault:"The project's most valuable samples, locked behind two levels of security."});
  state.facilities={};
  const fac={token:0,poi:null,fs:null,root:null,shell:null,ready:false,loading:null,inside:false,busy:false,cur:null,rooms:{},doors:[],things:[],spawns:[],
    kit:{},mats:null,lights:[],near:[],vis:new Set(),visKey:"",lock:null,meltT:0,checkT:0,hudT:0,target:null,bodyHid:false,chamber:null,core:null,regLamps:[],cards:{}};

  function facState(pid){
    return state.facilities[pid]||(state.facilities[pid]={power:false,blue:false,red:false,reactor:false,released:false,downloaded:false,complete:false,
      regs:[false,false,false],unlocked:{},killed:new Set(),seen:new Set(),read:new Set()});
  }

  /* ---------- surface entrances (3 independent dungeons per planet) ---------- */
  function buildResearchSite(placed){
    const p=currentPlanet,r=seeded(p.seed*53+7);
    const names=Array.isArray(FAC_NAMES[p.id])?FAC_NAMES[p.id]:[FAC_NAMES[p.id]||"RESEARCH FACILITY"];
    const RINGS=[[240,620,2.4],[680,1260,3.2],[1260,1880,4.2]];
    const sitesPlaced=[];
    for(let idx=0;idx<3;idx++){
      const [minR,maxR,slope]=RINGS[idx];
      let s=null;
      for(let tries=0;tries<6&&!s;tries++){
        const cand=findSite(r,minR,maxR,slope+tries*1.2,9,placed)||findSite(r,300,2100,8,9,placed);
        if(cand&&sitesPlaced.every(prev=>Math.hypot(cand.x-prev.x,cand.z-prev.z)>=380))s=cand;
      }
      if(!s)continue;
      placed.push(s);sitesPlaced.push(s);
      const yaw=Math.atan2(-s.x,-s.z),c=Math.cos(yaw),sn=Math.sin(yaw); // the door faces the landing zone
      const W=(lx,lz)=>({x:s.x+lx*c+lz*sn,z:s.z-lx*sn+lz*c});
      let base=-Infinity;for(const [lx,lz] of [[0,0],[-5,-4],[5,-4],[-5,4],[5,4],[0,6]]){const q=W(lx,lz);base=Math.max(base,heightAt(q.x,q.z));}
      const root=new BABYLON.TransformNode(`research-entrance-${idx}`,scene);root.parent=worldRoot;root.position.set(s.x,base,s.z);root.rotation.y=yaw;
      const box=(w,h,d,x,y,z,m)=>{const b=BABYLON.MeshBuilder.CreateBox("research-part",{width:w,height:h,depth:d},scene);b.parent=root;b.position.set(x,y,z);b.material=m;b.isPickable=false;return b;};
      box(12,8,10,0,-3.95,0,PM.metal2);                                   // foundation, hides the slope
      box(9.6,4.4,6.4,0,2.2,-1,PM.metal);box(10.2,0.5,7,0,4.6,-1,PM.dark); // bunker + roof slab
      box(4.6,3.8,1.2,0,1.9,2.6,PM.dark);box(2.8,2.9,0.3,0,1.5,3.15,PM.metal2);
      for(const k of [-1,1]){box(0.22,3,0.2,k*1.6,1.5,3.25,PM.cyan);box(1.2,4.8,1.2,k*4.9,2.4,2.2,PM.dark);}
      box(3.4,0.2,0.2,0,3.1,3.25,PM.cyan);
      for(let i=0;i<3;i++)box(3.6,0.5,0.8,0,-0.25-i*0.45,5.3+i*0.75,PM.metal2); // steps
      box(0.35,13,0.35,-3.6,6.5,-3,PM.metal2);
      const beacon=BABYLON.MeshBuilder.CreateSphere("research-beacon",{diameter:0.8,segments:8},scene);
      beacon.parent=root;beacon.position.set(-3.6,13.2,-3);beacon.material=PM.cyan;beacon.isPickable=false;
      const dome=new BABYLON.TransformNode("research-dome",scene);dome.parent=root;dome.position.set(2,4.8,-1.6);
      placeModel(SPACE_BASE+"Roof_Radar-transformed.glb",dome,2.6).catch(()=>{});
      const b1=W(0,-1),b2=W(0,2.6);
      addBoxCollider(b1.x,b1.z,9.8,6.6,yaw,base+5.0);
      addBoxCollider(b2.x,b2.z,4.8,1.4,yaw,base+4.2);
      for(const k of [-1,1]){const wp=W(k*4.9,2.2);addBoxCollider(wp.x,wp.z,1.3,1.3,yaw,base+5.0);}
      const mp=W(-3.6,-3);addCollider(mp.x,mp.z,0.45,base+13.5);
      clearFloraNear(s.x,s.z,12);
      const door=W(0,4.4),out=W(0,8.4);
      const name=names[idx]||`${names[0]} ${idx+1}`;
      const id=idx===0?`${p.id}:research`:`${p.id}:research:${idx}`;
      const poi=addPOI({id,kind:"research",name,pos:new V3(door.x,base+1,door.z),root,ir:6.5,beacon});
      poi.exit={x:out.x,z:out.z,yaw};
      state.discoveredPois.add(poi.id); // every facility distress beacon shows on the map from the start
    }
  }

  /* ---------- modular kit ---------- */
  function facMaterials(){
    const acc=BABYLON.Color3.FromHexString(currentPlanet.starColor||"#8CCFC0"),list=[];
    const mk=(n,c,e,a)=>{const m=new BABYLON.StandardMaterial("fac-"+n,scene);m.diffuseColor=c;m.specularColor=new BABYLON.Color3(0.1,0.11,0.12);
      if(e){m.emissiveColor=e;}if(a!==undefined)m.alpha=a;m.maxSimultaneousLights=5;list.push(m);return m;};
    const h=BABYLON.Color3.FromHexString,unlit=(n,c)=>{const m=mk(n,BABYLON.Color3.Black(),c);m.disableLighting=true;return m;};
    fac.mats={list,Main:mk("main",h("#8b949a")),DarkGrey:mk("dark",h("#39434a")),Accent:mk("accent",BABYLON.Color3.Lerp(acc,h("#5a6066"),0.35)),
      DarkAccent:mk("accent2",BABYLON.Color3.Lerp(acc,h("#1b2226"),0.7)),Black:mk("black",h("#11161a")),Pipes:mk("pipes",h("#5d625c")),
      Light:unlit("light",h("#4a3520")),Glass:mk("glass",acc.scale(0.5),acc.scale(0.18),0.28),
      red:unlit("red",h("#ff4a3a")),green:unlit("green",h("#59f0a0")),cyan:unlit("cyan",h("#5fd8ff")),amber:unlit("amber",h("#ffae45")),
      blueCard:unlit("blueCard",h("#4aa0ff")),core:unlit("core",h("#ff7a2a"))};
  }
  function facFallback(name){ // plain boxes with the module's dimensions
    const M=fac.mats,[x0,x1,y0,y1,z0,z1]=FAC_MODS[name];
    const box=(a,b,c,d,e,f,m)=>{const q=BABYLON.MeshBuilder.CreateBox("fac-fb-"+name,{width:b-a,height:d-c,depth:f-e},scene);q.position.set((a+b)/2,(c+d)/2,(e+f)/2);q.bakeCurrentTransformIntoVertices();q.material=m;return q;};
    if(name.startsWith("DoorDouble_Wall"))return [box(-2,-1.33,0,4.43,z0,z1,M.Main),box(1.33,2,0,4.43,z0,z1,M.Main),box(-1.33,1.33,2.8,4.43,z0,z1,M.DarkGrey)];
    if(name==="Door_Double")return [box(-1.33,0,y0,y1,z0,z1,M.Accent),box(0,1.33,y0,y1,z0,z1,M.Accent)];
    return [box(x0,x1,y0,y1,z0,z1,name.startsWith("Props")?M.Accent:name.startsWith("Floor")?M.DarkGrey:M.Main)];
  }
  // One hidden, shared source mesh per module part. Resolves even when a GLB fails (box stand-in).
  function facLoadKit(token,node){
    const bases=(name,meshes)=>{fac.kit[name]=meshes.map(m=>{m.parent=node;m.isVisible=false;m.isPickable=false;return m;});};
    const step=BABYLON.MeshBuilder.CreateBox("fac-step",{size:1},scene);step.material=fac.mats.Main;bases("step",[step]);
    return Promise.all(Object.keys(FAC_MODS).map(name=>getContainer(FAC_KIT+name+".glb").then(c=>{
      if(token!==fac.token)return;
      const inst=c.instantiateModelsToScene(n=>n,false,{doNotInstantiate:true}),holder=new BABYLON.TransformNode("fac-tmp",scene),out=[];
      inst.rootNodes.forEach(n=>{n.parent=holder;});holder.computeWorldMatrix(true);
      holder.getChildMeshes(false).filter(m=>m.getTotalVertices&&m.getTotalVertices()>0).forEach(m=>{
        const wm=m.computeWorldMatrix(true).clone(),mn=(m.material?.name||"Main").split(".")[0];
        m.parent=null;m.makeGeometryUnique();m.bakeTransformIntoVertices(wm);
        m.position.setAll(0);m.rotationQuaternion=null;m.rotation.setAll(0);m.scaling.setAll(1);
        m.material=fac.mats[mn]||fac.mats.Main;out.push(m);
      });
      inst.animationGroups.forEach(a=>a.dispose());holder.dispose();bases(name,out);
    }).catch(err=>{
      if(token!==fac.token)return;
      console.warn(`Facility module unavailable: ${name}; using a box stand-in.`,err);bases(name,facFallback(name));
    })));
  }
  // Movable copies (doors, turrets): cheap instances of the shared meshes
  function facPlace(name,parent,pick){
    return (fac.kit[name]||[]).filter(b=>!pick||pick(b)).map(b=>{const i=b.createInstance("fac-"+name);i.parent=parent;i.isPickable=false;return i;});
  }

  /* ---------- assembly ---------- */
  const facRot=(q)=>q*Math.PI/2;
  function facBox(room,x0,x1,y0,y1,z0,z1,opt={}){
    const b={x0:FAC.x+Math.min(x0,x1),x1:FAC.x+Math.max(x0,x1),y0:FAC.y+y0,y1:FAC.y+y1,z0:Math.min(z0,z1),z1:Math.max(z0,z1),dead:false,soft:!!opt.soft};
    if(room)fac.rooms[room].boxes.push(b);return b;
  }
  function facPropBox(room,mod,x,z,q,s,y){
    const [a,b,c,d,e,f]=FAC_MODS[mod],co=Math.round(Math.cos(facRot(q))),si=Math.round(Math.sin(facRot(q)));
    const X=[a,b].flatMap(u=>[e,f].map(v=>u*co+v*si)),Z=[a,b].flatMap(u=>[e,f].map(v=>-u*si+v*co));
    return facBox(room,x+Math.min(...X)*s,x+Math.max(...X)*s,y+c*s,y+d*s,z+Math.min(...Z)*s,z+Math.max(...Z)*s);
  }
  function facBuild(poi){
    if(fac.poi===poi)return fac.loading;
    facUnload();
    const token=++fac.token,fs=fac.fs=facState(poi.id);
    fac.poi=poi;fac.ready=false;fac.kit={};fac.rooms={};fac.doors=[];fac.things=[];fac.regLamps=[];fac.cards={};fac.visKey="";fac.vis=new Set();fac.lock=null;fac.meltT=0;
    facMaterials();
    fac.root=new BABYLON.TransformNode("facility",scene);fac.root.setEnabled(false);
    fac.shell=new BABYLON.TransformNode("facility-shell",scene);fac.shell.parent=fac.root;fac.shell.position.set(FAC.x,FAC.y,0);
    FAC_ROOMS.forEach(r=>{const node=new BABYLON.TransformNode("fac-room-"+r.id,scene);node.parent=fac.shell;node.setEnabled(false);
      fac.rooms[r.id]={def:r,node,boxes:[],place:new Map()};});
    fac.spawns=FAC_SPAWNS.map(s=>({...s,m:null}));
    fac.cur=fac.rooms.lobby;
    facSpecies().forEach(c=>getContainer(c.url).catch(()=>{})); // warm the creature models while the player walks up
    const kitNode=new BABYLON.TransformNode("fac-kit",scene);kitNode.parent=fac.root;
    return fac.loading=facLoadKit(token,kitNode).then(()=>{
      if(token!==fac.token)return;
      facRoomsBuild();facDoorsBuild(fs);facContents(fs);
      fac.ready=true;
    });
  }
  const facPut=(room,mod,x,y,z,ry,s=1,rx=0)=>{const P=fac.rooms[room].place;if(!P.has(mod))P.set(mod,[]);
    P.get(mod).push(BABYLON.Matrix.Compose(typeof s==="number"?new V3(s,s,s):s,BABYLON.Quaternion.RotationYawPitchRoll(ry,rx,0),new V3(x,y,z)));};
  function facRoomsBuild(){
    const H=FAC.h,G=FAC.gap,walls=["Wall_1","Wall_Empty","Wall_2","Wall_Empty","Wall_5"];
    for(const r of FAC_ROOMS){
      const x1=r.x+r.w,z1=r.z+r.d,bot=r.ramp?FAC.low:r.y,top=r.y+H;let n=r.id.length;
      const sides=[ // [axis, fixed coordinate, run start, run length, yaw facing inward, outward sign]
        ["z",r.z,r.x,r.w,0,-1],["z",z1,r.x,r.w,Math.PI,1],["x",r.x,r.z,r.d,Math.PI/2,-1],["x",x1,r.z,r.d,-Math.PI/2,1]];
      for(const [ax,fix,start,len,ry,sg] of sides){
        const door=FAC_DOORS.find(d=>d.ax===ax&&(d.a===r.id||d.b===r.id)&&Math.abs((ax==="z"?d.z:d.x)-fix)<G);
        const c0=door?(ax==="z"?door.x:door.z):null,at=(u)=>ax==="z"?[u,fix]:[fix,u];
        const doorY=r.ramp&&sg>0?FAC.low:r.y;
        for(let i=0;i<len/4;i++){
          const u=start+2+i*4,[px,pz]=at(u),isDoor=door&&Math.abs(u-c0)<0.1,exit=r.id==="lobby"&&ax==="z"&&sg<0&&Math.abs(u)<0.1;
          if(isDoor||exit){
            facPut(r.id,isDoor&&door.b===r.id?"DoorDouble_Wall_SideB":"DoorDouble_Wall_SideA",px,doorY,pz,ry);
            for(let y=doorY+H;y<top-0.1;y+=H)facPut(r.id,"Wall_Empty",px,y,pz,ry);
            if(exit)facPut(r.id,"Door_Double",px,doorY,pz,ry);
          }else for(let y=top-H;y>bot-(r.ramp?H:0.1);y-=H)facPut(r.id,walls[n++%walls.length],px,y,pz,ry);
        }
        // colliders: solid runs either side of the doorway, filling the wall gap
        const seg=(a,b,y0,y1)=>{if(b-a<0.01)return;const o=fix+sg*G;ax==="z"?facBox(r.id,a,b,y0,y1,fix,o):facBox(r.id,fix,o,y0,y1,a,b);};
        const s0=start-G,s1=start+len+G;
        if(door){seg(s0,c0-1.3,bot,top);seg(c0+1.3,s1,bot,top);seg(c0-1.3,c0+1.3,doorY+2.8,top);}else seg(s0,s1,bot,top);
      }
      facBox(r.id,r.x-G,x1+G,top,top+0.6,r.z-G,z1+G); // ceiling
      for(let i=0;i<r.w/2;i++)for(let j=0;j<r.d/2;j++){
        const px=r.x+1+i*2,pz=r.z+1+j*2;
        facPut(r.id,(i*7+j*5)%11===0?"RoofTile_Details":"RoofTile_Empty",px,top,pz,0,1,Math.PI);
        if(!r.ramp)facPut(r.id,r.hall||(i+j)%4===0?"FloorTile_Basic":"FloorTile_Empty",px,r.y-0.08,pz,0);
      }
      if(r.ramp){
        const [a,b]=r.ramp,N=28,dz=(b-a)/N,dy=FAC.low/N;
        facPut(r.id,"step",0,-0.25,(r.z-0.4+a)/2,0,new V3(4.4,0.5,a-r.z+0.4));facPut(r.id,"step",0,FAC.low-0.25,(b+z1+0.4)/2,0,new V3(4.4,0.5,z1-b+0.4));
        for(let i=0;i<N;i++)facPut(r.id,"step",0,dy*(i+0.5)-0.35,a+dz*(i+0.5),0,new V3(4.4,0.7,dz));
      }
      // ceiling light strips
      const K=r.hall?1:2;
      for(let i=0;i<K;i++)for(let j=0;j<K;j++){
        const s=BABYLON.MeshBuilder.CreateBox("fac-strip",{width:r.w>r.d?2.6:0.35,height:0.08,depth:r.w>r.d?0.35:2.6},scene);
        s.parent=fac.rooms[r.id].node;s.material=fac.mats.Light;s.isPickable=false;s.position.set(r.x+r.w*(i+0.5)/K,top-0.06,r.z+r.d*(j+0.5)/K);
      }
    }
    FAC_PROPS.forEach(([room,mod,x,z,q,s])=>{const y=fac.rooms[room].def.y;facPut(room,mod,x,y,z,facRot(q),s);facPropBox(room,mod,x,z,q,s,y);});
    FAC_CRATES.forEach(([room,x,z,q])=>{const y=fac.rooms[room].def.y;facPut(room,"Props_Chest",x,y,z,facRot(q),1.15);facPropBox(room,"Props_Chest",x,z,q,1.15,y);});
    [["power","Props_ComputerSmall",27.6,22.6,0,1.25],["lab","Props_Computer",0,75.6,2,1.15],["vault","Props_Teleporter_1",0,95,0,1.6],
      ["reactor","Props_Base",-29.6,69.2,0,2],["reactor","Props_Pod",-29.6,69.2,0,1.15],["contain","Props_ComputerSmall",24.2,69.2,3,1.25]]
      .concat(FAC_REGS.map(([x,z,q])=>["reactor","Props_ComputerSmall",x,z,q,1.2]))
      .forEach(([room,mod,x,z,q,s])=>{const y=fac.rooms[room].def.y;facPut(room,mod,x,y,z,facRot(q),s);if(mod!=="Props_Base")facPropBox(room,mod,x,z,q,s,y);});
    facPut("contain","Props_Base",29.6,FAC.low,69.2,0,2.7);
    // one thin-instanced mesh per room × module part
    for(const id in fac.rooms){
      const R=fac.rooms[id];
      R.place.forEach((list,mod)=>{
        const buf=new Float32Array(list.length*16);list.forEach((m,i)=>m.copyToArray(buf,i*16));
        (fac.kit[mod]||[]).forEach(b=>{
          const m=b.clone(`fac-${id}-${mod}`,R.node);m.makeGeometryUnique();m.isVisible=true;m.isPickable=false;
          m.thinInstanceSetBuffer("matrix",buf,16,true);m.thinInstanceRefreshBoundingInfo();m.freezeWorldMatrix();
        });
      });
      R.place.clear();
    }
  }
  const FAC_REGS=[[-29.6,62.4,0],[-34.4,74.4,2],[-24.8,74.4,2]]; // coolant regulators around the core
  function facDoorsBuild(fs){
    for(const d of FAC_DOORS){
      const a=fac.rooms[d.a].def,z=d.ax==="z",low=d.a==="stairs"?FAC.low:a.y;
      const node=new BABYLON.TransformNode("fac-door-"+d.id,scene);node.parent=fac.shell;
      node.position.set(z?d.x:d.x-FAC.gap/2,low,z?d.z-FAC.gap/2:d.z);node.rotation.y=z?Math.PI:-Math.PI/2;
      const cx=m=>m.getBoundingInfo().boundingBox.center.x,L=new BABYLON.TransformNode("L",scene),R=new BABYLON.TransformNode("R",scene);L.parent=R.parent=node;
      facPlace("Door_Double",L,m=>cx(m)<0);facPlace("Door_Double",R,m=>cx(m)>=0);
      const lamps=[0.32,-1.12].map(pz=>{const l=BABYLON.MeshBuilder.CreateBox("fac-door-lamp",{width:1.5,height:0.12,depth:0.06},scene);l.parent=node;l.position.set(0,3.12,pz);l.isPickable=false;return l;});
      const g=FAC.gap/2,box=z?facBox(null,d.x-1.3,d.x+1.3,low,low+2.8,d.z-0.25,d.z+0.25):facBox(null,d.x-0.25,d.x+0.25,low,low+2.8,d.z-1.3,d.z+1.3);
      node.setEnabled(false);
      fac.doors.push({def:d,node,L,R,lamps,box,k:0,y:low,locked:!!d.sec&&!fs.unlocked[d.id],lampMat:null});
    }
  }
  function facThing(room,id,x,z,r,label,use,y=0){const t={id,room,x:FAC.x+x,z,r,label,use};fac.things.push(t);return t;}
  function facContents(fs){
    const M=fac.mats,nodeOf=id=>fac.rooms[id].node,siteId=fac.poi.id;
    const lamp=(room,x,y,z,m,s=0.22)=>{const l=BABYLON.MeshBuilder.CreateSphere("fac-lamp",{diameter:s,segments:8},scene);l.parent=nodeOf(room);l.position.set(x,y,z);l.material=m;l.isPickable=false;return l;};
    facThing("lobby","exit",0,1,2.4,()=>"EXIT TO THE SURFACE",()=>facTransit(()=>facLeave(true)));
    FAC_CRATES.forEach(([room,x,z,q,kind,name],i)=>{
      const poi={id:`${siteId}:crate${i}`,kind,name,pos:new V3(FAC.x+x,0,z),seed:strSeed(`${siteId}:crate${i}`),beacon:lamp(room,x,fac.rooms[room].def.y+1.25,z,M.amber)};
      poi.beacon.setEnabled(!isLooted(poi));
      facThing(room,"crate"+i,x,z,2.6,()=>isLooted(poi)?null:`OPEN ${name}`,()=>{
        openLoot(poi);
        if(kind==="fvault"&&!fs.complete){fs.complete=true;toast(`${fac.poi.name} — RESEARCH SECURED · FACILITY CLEARED`);}
      });
    });
    // --- keycards ---
    const card=(key,room,x,z,m,label,avail)=>{
      const c=BABYLON.MeshBuilder.CreateBox("fac-card",{width:0.5,height:0.32,depth:0.05},scene);c.parent=nodeOf(room);c.position.set(x,fac.rooms[room].def.y+1.3,z);c.material=m;c.isPickable=false;
      c.setEnabled(!fs[key]&&(!avail||avail()));fac.cards[key]=c;
      facThing(room,"card-"+key,x,z,2.6,()=>fs[key]||(avail&&!avail())?null:`TAKE ${label}`,()=>{fs[key]=true;c.setEnabled(false);toast(`${label} ACQUIRED`);});
    };
    card("blue","crew",-32,34.2,M.blueCard,"BLUE KEYCARD");
    card("red","contain",29.6,69.2,M.red,"RED KEYCARD",()=>fs.released);
    // --- power ---
    fac.powerLamp=lamp("power",27.6,FAC.h-2.2,22.5,fs.power?M.green:M.red,0.3);
    facThing("power","power",27.6,23.2,2.8,()=>fs.power?null:"THROW MAIN POWER SWITCH",()=>{
      fs.power=true;fac.powerLamp.material=M.green;camShake=Math.max(camShake,0.35);
      toast("MAIN POWER RESTORED — LIFE SUPPORT ONLINE · ⚠ TURRETS IN THE SECURITY HUB ARE ARMED");
    });
    // --- reactor ---
    fac.core=BABYLON.MeshBuilder.CreateSphere("fac-core",{diameter:1.5,segments:14},scene);fac.core.parent=nodeOf("reactor");fac.core.position.set(-29.6,FAC.low+2.1,69.2);fac.core.scaling.y=1.5;fac.core.material=M.core;fac.core.isPickable=false;
    FAC_REGS.forEach(([x,z],i)=>{
      fac.regLamps[i]=lamp("reactor",x,FAC.low+2.15,z,fs.regs[i]?M.green:M.red,0.3);
      facThing("reactor","reg"+i,x,z,2.6,()=>fs.reactor||fs.regs[i]?null:`ENGAGE COOLANT REGULATOR ${i+1} / 3`,()=>{
        fs.regs[i]=true;fac.regLamps[i].material=M.green;
        const n=fs.regs.filter(Boolean).length;
        if(n===3){fs.reactor=true;fac.meltT=0;toast("REACTOR STABILISED — RESTRICTED AREAS CAN BE UNLOCKED");}
        else{if(n===1)fac.meltT=FAC.meltT;toast(`REGULATOR ${n} / 3 ENGAGED — ENGAGE THE REST BEFORE PRESSURE VENTS`);}
      });
    });
    // --- research terminal ---
    lamp("lab",0,FAC.low+2.75,75.6,M.cyan);
    facThing("lab","terminal",0,74.8,2.8,()=>"ACCESS RESEARCH TERMINAL",()=>openPanel("terminal"));
    // --- containment chamber ---
    if(!fs.released){
      const g=BABYLON.MeshBuilder.CreateCylinder("fac-chamber",{height:FAC.h-0.35,diameter:6.2,tessellation:28,sideOrientation:BABYLON.Mesh.DOUBLESIDE},scene);
      g.parent=nodeOf("contain");g.position.set(29.6,FAC.low+FAC.h/2+0.15,69.2);g.material=M.Glass;g.isPickable=false;
      fac.chamber={mesh:g,box:facBox("contain",26.7,32.5,FAC.low,FAC.low+FAC.h,66.3,72.1)};
    }else fac.chamber=null;
    lamp("contain",24.2,FAC.low+2.25,69.2,fs.released?M.red:M.cyan,0.3);
    facThing("contain","release",23.6,69.2,2.6,()=>fs.released?null:"OVERRIDE CONTAINMENT — RELEASES THE SPECIMEN",()=>{
      fs.released=true;
      if(fac.chamber){fac.chamber.box.dead=true;const p=fac.chamber.mesh.getAbsolutePosition().clone();fac.chamber.mesh.dispose();fac.chamber=null;fxBlast(p,3);}
      fac.cards.red.setEnabled(!fs.red);
      const b=fac.spawns.find(s=>s.id==="boss");if(b.m){b.m.held=false;b.m.aggro=true;}
      toast("⚠ CONTAINMENT BREACH — SPECIMEN LOOSE");
    });
    facThing("vault","lift",0,95,2.4,()=>fs.complete?"SERVICE LIFT TO THE AIRLOCK LOBBY":null,()=>facTransit(()=>facTeleport(0,3,0)));
  }
  function facUnload(){
    if(fac.inside)facLeave(false);
    fac.token++;fac.poi=null;fac.ready=false;fac.loading=null;fac.near=[];fac.vis=new Set();fac.visKey="";fac.target=null;
    if(fac.root){fac.root.dispose(false,false);fac.root=null;}
    fac.lights.forEach(l=>l.dispose());fac.lights=[];
    if(fac.mats){fac.mats.list.forEach(m=>m.dispose());fac.mats=null;}
    fac.kit={};fac.rooms={};fac.doors=[];fac.things=[];fac.spawns=[];fac.chamber=null;fac.core=null;fac.cur=null;
  }

  /* ---------- floors, collision, line of sight ---------- */
  function facRoomAt(x,z){
    const lx=x-FAC.x,e=FAC.gap/2;
    for(const r of FAC_ROOMS)if(lx>=r.x-e&&lx<=r.x+r.w+e&&z>=r.z-e&&z<=r.z+r.d+e)return fac.rooms[r.id]||null;
    return null;
  }
  function facFloor(x,z){
    const r=(facRoomAt(x,z)||fac.cur)?.def;if(!r)return FAC.y;
    if(r.ramp)return FAC.y+FAC.low*clamp((z-r.ramp[0])/(r.ramp[1]-r.ramp[0]),0,1);
    return FAC.y+r.y;
  }
  // Moves a body from (ox,oz) to p in short steps so fast bodies can't tunnel, sliding along every box it meets
  function facSweep(p,ox,oz,rad,h){
    const dx=p.x-ox,dz=p.z-oz,n=Math.min(40,Math.max(1,Math.ceil(Math.hypot(dx,dz)/0.25)));let x=ox,z=oz;
    for(let i=0;i<n;i++){
      x+=dx/n;z+=dz/n;
      for(const b of fac.near){
        if(b.dead||b.y1<=p.y+0.35||b.y0>=p.y+h)continue;
        const cx=clamp(x,b.x0,b.x1),cz=clamp(z,b.z0,b.z1),ex=x-cx,ez=z-cz,d2=ex*ex+ez*ez;
        if(d2>=rad*rad)continue;
        if(d2>1e-8){const d=Math.sqrt(d2);x=cx+ex/d*rad;z=cz+ez/d*rad;}
        else{ // centre is inside the box: leave through the nearest face
          const l=x-b.x0,r=b.x1-x,s=z-b.z0,t=b.z1-z,m=Math.min(l,r,s,t);
          if(m===l)x=b.x0-rad;else if(m===r)x=b.x1+rad;else if(m===s)z=b.z0-rad;else z=b.z1+rad;
        }
      }
    }
    p.x=x;p.z=z;
  }
  function facRay(o,d,max){
    const out={t:max,nx:0,ny:0,nz:0,hit:false};
    for(const b of fac.near){
      if(b.dead||b.soft)continue;
      let t0=-Infinity,t1=Infinity,nx=0,ny=0,nz=0,miss=false;
      for(const a of ["x","y","z"]){
        const lo=b[a+"0"],hi=b[a+"1"],v=d[a],s=o[a];
        if(Math.abs(v)<1e-9){if(s<lo||s>hi){miss=true;break;}continue;}
        let n0=(lo-s)/v,n1=(hi-s)/v,sg=-1;if(n0>n1){const q=n0;n0=n1;n1=q;sg=1;}
        if(n0>t0){t0=n0;nx=a==="x"?sg:0;ny=a==="y"?sg:0;nz=a==="z"?sg:0;}
        if(n1<t1)t1=n1;
        if(t0>t1){miss=true;break;}
      }
      if(miss||t0<0||t0>=out.t)continue; // rays that start inside a box ignore it
      out.t=t0;out.nx=nx;out.ny=ny;out.nz=nz;out.hit=true;
    }
    return out;
  }
  function facSeg(a,b){
    const d=b.subtract(a),L=d.length();if(L<1e-5)return null;d.scaleInPlace(1/L);
    const h=facRay(a,d,L);if(!h.hit)return null;
    return {p:a.add(d.scale(Math.max(0,h.t-0.02))),n:new V3(h.nx,h.ny,h.nz)};
  }
  function facCeiling(){
    const r=(facRoomAt(playerRoot.position.x,playerRoot.position.z)||fac.cur).def,top=FAC.y+r.y+FAC.h-1.9;
    if(playerRoot.position.y>top){playerRoot.position.y=top;playerPhys.vy=Math.min(0,playerPhys.vy);}
  }
  // Third-person camera: keep the shoulder pivot and the boom out of walls, without changing where it looks
  function facCamera(target,cam){
    const head=playerRoot.position.add(new V3(0,1.6,0));
    let d=target.subtract(head),L=d.length();
    if(L>0.01){d.scaleInPlace(1/L);const h=facRay(head,d,L+0.3);if(h.hit){const back=d.scale(Math.max(0,h.t-0.3)-L);target.addInPlace(back);cam.addInPlace(back);}}
    d=cam.subtract(target);L=d.length();
    let dist=L;
    if(L>0.01){d.scaleInPlace(1/L);dist=Math.min(L,4.6);const h=facRay(target,d,dist+0.35);if(h.hit)dist=Math.max(0.15,Math.min(dist,h.t-0.35));cam.copyFrom(target.add(d.scale(dist)));}
    const hide=dist<1.1;if(hide!==fac.bodyHid){fac.bodyHid=hide;setPlayerBodyVisible(!hide);}
  }

  /* ---------- room culling ---------- */
  function facVisibility(){
    const cur=facRoomAt(playerRoot.position.x,playerRoot.position.z)||fac.cur;
    if(cur!==fac.cur){fac.cur=cur;}
    fac.fs.seen.add(cur.def.id);
    const vis=new Set([cur.def.id]),queue=[cur.def.id];
    while(queue.length){const id=queue.pop();for(const d of fac.doors){if(d.k<=0.01)continue;const o=d.def.a===id?d.def.b:d.def.b===id?d.def.a:null;if(o&&!vis.has(o)){vis.add(o);queue.push(o);}}}
    const key=[...vis].sort().join();if(key===fac.visKey)return;
    fac.visKey=key;fac.vis=vis;fac.near=[];
    for(const id in fac.rooms){const R=fac.rooms[id],on=vis.has(id);R.node.setEnabled(on);if(on)fac.near.push(...R.boxes);}
    for(const d of fac.doors){const on=vis.has(d.def.a)||vis.has(d.def.b);d.node.setEnabled(on);if(on)fac.near.push(d.box);}
  }
  function facUpdateDoors(dt){
    const p=playerRoot.position,M=fac.mats;
    for(const d of fac.doors){
      const dist=Math.hypot(p.x-FAC.x-d.def.x,p.z-d.def.z),level=Math.abs(p.y-FAC.y-d.y)<3;
      const open=level&&!d.locked&&(!fac.lock&&dist<FAC.doorR||dist<0.8); // never closes on somebody standing in it
      d.k=clamp(d.k+(open?dt*3.2:-dt*2.6),0,1);d.box.dead=d.k>0.55;
      if(d.k!==d.shown){d.shown=d.k;d.L.position.x=-1.24*d.k;d.R.position.x=1.24*d.k;}
      const m=d.locked||fac.lock?M.red:d.def.sec?M.green:M.cyan;
      if(m!==d.lampMat){d.lampMat=m;d.lamps.forEach(l=>{l.material=m;});}
    }
  }

  /* ---------- hostiles ---------- */
  function facSpecies(){ // [two room-sized natives of this planet, the specimen, sentinel]
    const g=currentPlanet.monsters.filter(c=>c.kind==="ground"&&!c.nocturnal),small=g.filter(c=>c.behavior!=="charger"&&c.height<=2.3);
    const pick=small.length?small:g,big=g.find(c=>c.behavior==="charger")||[...g].sort((a,b)=>b.height-a.height)[0];
    const fit=(c,h,o)=>{const k=Math.min(1,h/c.height);return {...c,height:c.height*k,radius:Math.min(1.5,c.radius*k),nocturnal:false,group:1,...o};};
    return [fit(pick[0],1.7,{aggro:22,speed:Math.min(6,pick[0].speed)}),fit(pick[pick.length-1],1.5,{aggro:22,speed:Math.min(6,pick[pick.length-1].speed)}),
      fit(big,2.7,{name:`Specimen Zero · ${big.name}`,behavior:null,leap:false,aggro:40,hp:460,speed:5.2,damage:22}),
      {...SENTINEL,name:"Security Sentinel",aggro:34,hp:120}];
  }
  function facSpawn(s,i){
    const [a,b,boss,sentinel]=facSpecies(),x=FAC.x+s.x;let m;
    if(s.type==="turret")m=facTurret(x,s.z,s.room);
    else{
      spawnMonster(s.type==="boss"?boss:s.type==="sentinel"?sentinel:i%2?a:b,x,s.z);
      m=monsters[monsters.length-1];m.root.parent=fac.root;m.state="live";m.root.position.y=facFloor(x,s.z);
      if(s.type==="boss"){m.held=!fac.fs.released;}
      if(s.type==="sentinel"&&fac.lock)m.aggro=true;
    }
    m.fac=true;m.facId=s.id;m.room=s.room;m.ox=x;m.oz=s.z;s.m=m;
  }
  function facTurret(x,z,room){
    const cfg=TURRET,root=new BABYLON.TransformNode("turret",scene);root.parent=fac.root;root.position.set(x,facFloor(x,z),z);
    const m={cfg,root,scale:1,hp:cfg.hp,maxHp:cfg.hp,radius:cfg.radius,height:cfg.height,mass:cfg.mass,vel:new V3(),grounded:true,state:"live",t:0,attackCd:1.6,burst:0,burstT:0,
      leapCd:0,animLock:0,pendingStrike:null,flash:0,aggro:false,dead:false,deathT:0,anims:{},allAnims:[],skeletons:[],curAnim:null,mats:[],hbar:null,hfill:null,hbarT:0,fallback:null,bob:0};
    root.metadata={kind:"monster",name:cfg.name,scanned:false};
    const base=new BABYLON.TransformNode("turret-base",scene);base.parent=root;base.scaling.setAll(0.55);facPlace("Props_Base",base);
    const post=new BABYLON.TransformNode("turret-post",scene);post.parent=root;post.scaling.set(0.35,0.9,0.35);post.position.y=0.6;facPlace("step",post);
    const head=m.head=new BABYLON.TransformNode("turret-head",scene);head.parent=root;head.position.y=1.0;
    const gun=new BABYLON.TransformNode("turret-gun",scene);gun.parent=head;gun.scaling.setAll(0.5);gun.rotation.y=-Math.PI/2;facPlace("Props_Laser",gun);
    const eye=BABYLON.MeshBuilder.CreateSphere("turret-eye",{diameter:0.22,segments:8},scene);eye.parent=head;eye.position.set(0,0.72,0.1);eye.material=fac.mats.red;eye.isPickable=false;
    buildHealthBar(m);m.hbar.position.y=2.3;monsters.push(m);
    fac.rooms[room].boxes.push(m.box={x0:x-0.6,x1:x+0.6,y0:root.position.y,y1:root.position.y+1.8,z0:z-0.6,z1:z+0.6,dead:false,soft:true});fac.visKey="";
    return m;
  }
  function facUpdateTurret(m,dt){
    if(m.flash>0)m.flash=Math.max(0,m.flash-dt*5);
    if(m.hbarT>0){m.hbarT-=dt;if(m.hbarT<=0)m.hbar.setEnabled(false);}
    m.attackCd-=dt;
    const pp=playerRoot.position,eye=monsterCenter(m).add(new V3(0,m.height*0.25,0)),chest=pp.add(new V3(0,1,0));
    const sees=!state.dead&&V3.Distance(eye,chest)<m.cfg.aggro&&!facSeg(eye,chest);
    if(!sees){m.head.rotation.y+=Math.sin(time*0.6+m.root.position.x)*dt*0.6;m.attackCd=Math.max(m.attackCd,0.7);m.burst=0;return;}
    const yaw=Math.atan2(pp.x-m.root.position.x,pp.z-m.root.position.z),off=angleDelta(m.head.rotation.y,yaw);
    m.head.rotation.y+=clamp(off,-2.4*dt,2.4*dt); // slow traverse: outrun it or use cover
    if(m.attackCd<=0&&Math.abs(off)<0.15){m.attackCd=2.1;m.burst=3;m.burstT=0;}
    if(m.burst>0){m.burstT-=dt;if(m.burstT<=0){m.burstT=0.15;m.burst--;sentinelBolt(m,pp);}}
  }
  // Called by updateMonsters. false = this hostile is out of view, held, or fully handled here
  function facMonsterActive(m,dt){
    if(!fac.inside)return false;
    const p=m.root.position,R=facRoomAt(p.x,p.z);if(R)m.room=R.def.id;
    const on=fac.vis.has(m.room);if(m.root.isEnabled(false)!==on)m.root.setEnabled(on);
    m.ox=p.x;m.oz=p.z;
    if(m.dead)return true;
    if(!on)return false;
    if(m.cfg.kind==="turret"){facUpdateTurret(m,dt);return false;}
    if(m.held){playMonsterAnim(m,"idle");faceYaw(m,Math.atan2(playerRoot.position.x-p.x,playerRoot.position.z-p.z),dt*2);return false;}
    return true;
  }
  const facConfine=m=>facSweep(m.root.position,m.ox,m.oz,clamp(m.radius*0.8,0.45,1.1),m.height);
  function facKilled(m){
    fac.fs.killed.add(m.facId);
    if(m.box){m.box.dead=true;fxBlast(monsterCenter(m),2);spawnPickup("Energy Cells",monsterCenter(m));toast("SECURITY TURRET DESTROYED");updateObjective();}
  }

  /* ---------- enter / leave ---------- */
  function facEl(id,cls,html=""){let e=$(id);if(!e){e=document.createElement("div");e.id=id;e.className=cls;e.innerHTML=html;$("game-shell").appendChild(e);}return e;}
  function facTransit(fn,wait){ // fade to black, wait for the interior, swap, fade back
    if(fac.busy)return;
    fac.busy=true;Object.keys(keys).forEach(k=>keys[k]=false);
    const fade=facEl("facFade","fac-fade","<span>AIRLOCK CYCLING…</span>"),token=fac.token;fade.classList.add("on");
    Promise.all([wait,new Promise(r=>setTimeout(r,420))]).then(()=>{if(token===fac.token&&!state.dead&&!state.flying)fn();},err=>{console.warn("Facility could not be opened",err);toast("AIRLOCK JAMMED — TRY AGAIN");facUnload();})
      .finally(()=>{fac.busy=false;setTimeout(()=>fade.classList.remove("on"),140);});
  }
  function enterFacility(poi){
    if(fac.busy||fac.inside||state.flying||state.dead)return;
    const wait=facBuild(poi);
    facTransit(facEnter,wait);
  }
  function facClearCombat(){clearCombatEntities();enemyShots.forEach(s=>s.mesh.dispose());enemyShots=[];fac.spawns.forEach(s=>{s.m=null;});
    for(const id in fac.rooms)fac.rooms[id].boxes=fac.rooms[id].boxes.filter(b=>!b.soft);fac.visKey="";}
  function facTeleport(x,z,yaw){
    playerRoot.position.set(FAC.x+x,0,z);fac.cur=facRoomAt(FAC.x+x,z)||fac.cur;playerRoot.position.y=facFloor(FAC.x+x,z);playerPhys.vy=0;playerPhys.grounded=true;playerPhys.knock.set(0,0,0);
    playerRoot.rotation.y=yaw;camState.yaw=yaw;camState.pitch=0.12;fac.visKey="";facVisibility();updateCamera(0);
  }
  function facEnter(){
    if(!fac.ready)return;
    if(gear.binoOn)toggleBinoculars(false);
    facClearCombat();state.target=null;state.lootPoi=null;
    fac.inside=true;
    worldRoot.setEnabled(false);shipRoot.setEnabled(false);sun.setEnabled(false);if(gear.shipLight)gear.shipLight.setEnabled(false);
    fac.root.setEnabled(true);
    if(!fac.lights.length)for(let i=0;i<2;i++){const l=new BABYLON.PointLight("fac-light-"+i,new V3(FAC.x,FAC.y+4,6),scene);l.range=26;l.specular=new BABYLON.Color3(0.25,0.25,0.25);fac.lights.push(l);}
    fac.lights.forEach(l=>l.setEnabled(true));
    $("game-shell").classList.add("in-facility");
    facTeleport(0,2.6,0);
    toast(fac.fs.power?`${fac.poi.name} — WELCOME BACK`:`${fac.poi.name} — MAIN POWER OFFLINE · TORCH [L]`);
  }
  function facLeave(place){
    if(!fac.inside)return;
    facClearCombat();
    fac.inside=false;fac.lock=null;fac.target=null;
    if(fac.meltT>0){fac.meltT=0;facResetRegs();}
    worldRoot.setEnabled(true);shipRoot.setEnabled(true);sun.setEnabled(true);if(gear.shipLight)gear.shipLight.setEnabled(true);
    if(fac.root)fac.root.setEnabled(false);
    fac.lights.forEach(l=>l.setEnabled(false));
    hemi.groundColor=BABYLON.Color3.FromHexString(currentPlanet.hemiGround);
    $("game-shell").classList.remove("in-facility","fac-alarm");
    if(fac.bodyHid){fac.bodyHid=false;setPlayerBodyVisible(!camState.fpMode);}
    if($("sectorReadout"))$("sectorReadout").textContent=currentPlanet.sector;
    $("interaction").classList.remove("active");
    spawnTimer=14;
    if(place&&fac.poi){
      const e=fac.poi.exit;playerRoot.position.set(e.x,walkHeight(e.x,e.z),e.z);playerPhys.vy=0;playerPhys.knock.set(0,0,0);
      playerRoot.rotation.y=e.yaw;camState.yaw=e.yaw;camState.pitch=0.16;updateCamera(0);
    }
  }

  /* ---------- interaction (G) ---------- */
  function facFindTarget(){
    if(!fac.inside||!fac.cur)return null;
    const p=playerRoot.position,room=fac.cur.def.id;let best=null,bd=Infinity;
    for(const t of fac.things){if(t.room!==room)continue;const d=Math.hypot(p.x-t.x,p.z-t.z);if(d<t.r&&d<bd&&t.label()){bd=d;best=t;}}
    if(best)return best;
    const d=fac.doors.find(d=>d.locked&&Math.abs(p.y-FAC.y-d.y)<3&&Math.hypot(p.x-FAC.x-d.def.x,p.z-d.def.z)<3.4);
    if(!d)return null;
    const why=d.def.need(fac.fs);
    return {label:()=>why?`LOCKED · ${why}`:`UNLOCK ${d.def.sec} DOOR`,use:()=>{
      if(why){toast(`${d.def.sec} DOOR — ${why}`);return;}
      if(fac.lock){toast("LOCKDOWN ACTIVE — ALL DOORS SEALED");return;}
      d.locked=false;fac.fs.unlocked[d.def.id]=true;toast(`${d.def.sec} DOOR UNLOCKED`);
    }};
  }
  function facShowTarget(){
    const t=fac.target=facFindTarget(),el=$("interaction");
    el.classList.toggle("active",!!t);$("scanInteraction").classList.remove("active");
    if(t)el.querySelector("span").textContent=t.label();
  }
  function facUse(){const t=facFindTarget();if(!t){toast("NOTHING TO USE HERE");return;}t.use();facShowTarget();}

  /* ---------- research terminal ---------- */
  function facRecords(){
    const p=currentPlanet,[a,b,z]=facSpecies(),boss=z.name.split("· ")[1];
    return [
      ["LOG 014 · SITE SURVEY",`${fac.poi.name} is sunk into bedrock on ${p.name}. ${p.type}. Gravity ${p.gravity}, atmosphere ${p.atmosphere}. The rock hides our emissions, and it hides us from relief crews as well.`],
      ["LOG 087 · FIELD BIOLOGY",`Captured specimens of ${a.name}${b.name!==a.name?` and ${b.name}`:""} adapt to artificial light within days. Two have learned how the automatic doors work.`],
      ["LOG 151 · SPECIMEN ZERO",`The ${boss} in containment has stopped sleeping. It watches the override console. Dr. Imre dropped the red keycard inside the chamber, and nobody has volunteered to fetch it.`],
      ["LOG 203 · FINAL ENTRY","Reactor pressure is drifting and the regulators vent if they are not engaged together. Any bulk copy of this archive will trip the lockdown. If you are reading this: copy it anyway."]
    ];
  }
  function facTerminalHTML(){
    if(!fac.inside)return `<div class="eyebrow">TERMINAL</div><h2>NO CONNECTION</h2>`;
    const fs=fac.fs;
    let h=`<div class="eyebrow" style="color:#7fb4ff">RESEARCH TERMINAL / ${currentPlanet.name}</div><h2>${fac.poi.name}</h2><p class="sub">Scientific records recovered from the site archive.</p>`;
    facRecords().forEach(([t,body],i)=>{h+=fs.read.has(i)?`<div class="log-card fac-log"><b>${t}</b><p class="sub">${body}</p></div>`
      :`<div class="modal-row"><div>${t}<small>Encrypted record</small></div><button data-fac="read${i}">READ</button></div>`;});
    h+=`<div class="modal-row"><div>Full research archive<small>${fs.downloaded?"Copied to your suit.":"⚠ Copying it triggers an emergency lockdown."}</small></div><button data-fac="download" ${fs.downloaded||fac.lock?"disabled":""}>${fs.downloaded?"COPIED":"DOWNLOAD"}</button></div>`;
    return h;
  }
  function bindFacilityPanel(modal){
    modal.querySelectorAll("[data-fac]").forEach(b=>b.onclick=()=>{
      const k=b.dataset.fac,fs=fac.fs;if(!fac.inside)return;
      if(k==="download"){closePanel();facStartLockdown();return;}
      const i=Number(k.slice(4)),rec=facRecords()[i];
      if(!fs.read.has(i)){
        fs.read.add(i);
        state.discoveries.push({kind:"record",name:rec[0],customName:rec[0],planet:currentPlanet.name,position:fac.poi.name,date:new Date().toLocaleDateString()});
        $("scanCount").textContent=`${state.discoveries.length} LOGGED`;toast(`${rec[0]} — ADDED TO LOGBOOK`);
      }
      openPanel("terminal");
    });
  }

  /* ---------- lockdown & reactor ---------- */
  function facStartLockdown(){
    if(fac.lock||fac.fs.downloaded)return;
    fac.lock={t:FAC.lockT};camShake=Math.max(camShake,0.5);
    toast("⚠ EMERGENCY LOCKDOWN — DOORS SEALED · SECURITY SENTINELS DEPLOYED");
  }
  function facEndLockdown(){
    fac.lock=null;fac.fs.downloaded=true;
    spawnPickup("Weapon Mod",playerRoot.position.add(new V3(0,1.5,0)),1);
    toast("LOCKDOWN LIFTED — RESEARCH ARCHIVE COPIED · WEAPON MOD FABRICATED");
  }
  function facResetRegs(){
    fac.fs.regs=[false,false,false];fac.regLamps.forEach(l=>{if(fac.mats&&!l.isDisposed())l.material=fac.mats.red;});
  }
  function facObjective(){
    const f=fac.fs;
    if(fac.lock)return [`SURVIVE THE LOCKDOWN — ${Math.ceil(fac.lock.t)} S OR DESTROY BOTH SENTINELS`,null];
    if(fac.meltT>0)return [`ENGAGE ALL 3 REGULATORS — VENTING IN ${Math.ceil(fac.meltT)} S`,"reactor"];
    if(!f.power)return ["RESTORE MAIN POWER — POWER CONTROL, EAST","power"];
    if(!f.blue)return ["FIND THE BLUE KEYCARD — CREW QUARTERS, WEST","crew"];
    if(!f.unlocked.sStair)return ["UNLOCK THE STAIRWELL — NORTH OF THE SECURITY HUB","stairs"];
    if(!f.downloaded)return ["COPY THE ARCHIVE AT THE RESEARCH TERMINAL — SUBLEVEL","lab"];
    if(!f.reactor)return ["STABILISE THE REACTOR — SUBLEVEL, WEST","reactor"];
    if(!f.red)return [f.released?"RECOVER THE RED KEYCARD FROM THE CHAMBER":"OVERRIDE CONTAINMENT — SUBLEVEL, EAST","contain"];
    if(!f.complete)return ["OPEN THE SPECIMEN VAULT — SUBLEVEL, NORTH","vault"];
    return ["FACILITY CLEARED — LEAVE BY THE AIRLOCK (SERVICE LIFT IN THE VAULT)","lobby"];
  }

  /* ---------- per frame ---------- */
  function updateFacility(dt){
    if(!fac.inside){ // stream the nearest facility interior in and out by distance
      fac.checkT-=dt;if(fac.checkT>0||fac.busy)return;fac.checkT=0.5;
      const sites=pois.filter(q=>q.kind==="research");if(!sites.length)return;
      const p=activePos(),alt=state.flying?shipAlt():0;
      let poi=sites[0],d=Infinity;
      for(const q of sites){const dq=Math.hypot(p.x-q.pos.x,p.z-q.pos.z);if(dq<d){d=dq;poi=q;}}
      if(fac.poi!==poi&&d<FAC.approach&&alt<70)facBuild(poi).catch(()=>{});
      else if(fac.poi&&(fac.poi!==poi?d>FAC.approach:d>FAC.release||alt>160))facUnload();
      return;
    }
    const fs=fac.fs;
    facUpdateDoors(dt);facVisibility();
    fac.spawns.forEach((s,i)=>{if(!s.m&&!fs.killed.has(s.id)&&fac.vis.has(s.room)&&(!s.when||s.when(fs)))facSpawn(s,i);});
    if(fac.lock&&!state.dead){
      fac.lock.t-=dt;
      const wave=fac.spawns.filter(s=>s.id.startsWith("labW"));
      if(fac.lock.t<=0||wave.every(s=>fs.killed.has(s.id)))facEndLockdown();
    }
    if(fac.meltT>0){
      fac.meltT-=dt;
      if(fac.meltT<=0){
        fac.meltT=0;facResetRegs();fxBlast(fac.core.getAbsolutePosition().clone(),5);
        if(fac.cur.def.id==="reactor")damagePlayer(25,"REACTOR VENTING");
        toast("REACTOR VENTED — REGULATORS RESET, TRY AGAIN");
      }
    }
    for(const k in fac.cards){const c=fac.cards[k];c.rotation.y=time*1.4;}
    if(fac.core){const s=1+Math.sin(time*(fs.reactor?1.5:7))*(fs.reactor?0.03:0.09);fac.core.scaling.set(s,s*1.5,s);}
    fac.hudT-=dt;
    if(fac.hudT<=0){
      fac.hudT=0.25;
      const el=facEl("facHud","fac-hud"),r=fac.cur.def,left=fac.spawns.length-fs.killed.size;
      const html=`<b>${fac.poi.name}</b><span>${r.name} · ${playerRoot.position.y<FAC.y-3.5?"SUBLEVEL 2":"LEVEL 1"}</span><p>${facObjective()[0]}</p>
        <small><i class="${fs.power?"ok":"bad"}">POWER</i><i class="${fs.reactor?"ok":"bad"}">REACTOR</i><i class="${fs.blue?"blue":""}">BLUE CARD</i><i class="${fs.red?"red":""}">RED CARD</i><i>HOSTILES ${left}</i></small>`;
      if(html!==fac.hudHtml){fac.hudHtml=html;el.innerHTML=html;}
      if($("sectorReadout"))$("sectorReadout").textContent=`${r.name} / ${currentPlanet.name}`;
      $("game-shell").classList.toggle("fac-alarm",!!fac.lock||fac.meltT>0);
    }
  }
  // Runs after the sky, weather and space passes so interior light and fog win
  function updateFacilityLate(){
    if(!fac.inside)return;
    const fs=fac.fs,M=fac.mats,alarm=fac.lock||fac.meltT>0,pulse=0.5+0.5*Math.sin(time*6),C=(r,g,b)=>new BABYLON.Color3(r,g,b);
    scene.fogDensity=0.014;scene.fogColor=C(0.02,0.03,0.04);scene.clearColor.set(0,0,0,1);
    hemi.diffuse=alarm?C(1,0.55,0.5):C(0.85,0.93,1);hemi.groundColor=C(0.2,0.22,0.25);
    hemi.intensity=gear.binoOn&&gear.binoMode===1?1.5:fs.power?0.5:0.2;
    M.Light.emissiveColor=alarm?C(0.35+0.65*pulse,0.08,0.06):fs.power?C(0.88,0.97,1):C(0.32,0.2,0.08);
    M.core.emissiveColor=fs.reactor?C(0.35,0.85,1):C(1,0.35+0.2*pulse,0.1);
    // two roving lights: this room, and the nearest other room in view
    const cur=fac.cur.def,p=playerRoot.position,mid=r=>[r.x+r.w/2,r.z+r.d/2];
    const other=[...fac.vis].filter(id=>id!==cur.id).map(id=>fac.rooms[id].def).sort((a,b)=>{const A=mid(a),B=mid(b);return Math.hypot(A[0]+FAC.x-p.x,A[1]-p.z)-Math.hypot(B[0]+FAC.x-p.x,B[1]-p.z);})[0];
    [cur,other].forEach((r,i)=>{
      const l=fac.lights[i];if(!l)return;if(!r){l.intensity=0;return;}
      const [x,z]=mid(r),rx=r.id==="reactor";
      l.position.set(FAC.x+x,r.ramp?p.y+3.6:FAC.y+r.y+FAC.h-0.9,r.ramp?p.z:z);
      l.diffuse=alarm?C(1,0.25+0.2*pulse,0.18):rx?(fs.reactor?C(0.55,0.9,1):C(1,0.6,0.3)):fs.power?C(0.92,0.97,1):C(1,0.68,0.38);
      l.intensity=alarm?0.45+0.45*pulse:fs.power?0.85:0.32;
    });
    const c=$("coords");if(c)c.textContent=p.y<FAC.y-3.5?"SUBLEVEL 2":"LEVEL 1";
  }
  // Minimap replacement: rooms you've seen, doors, hostiles in view and the objective, heading-up
  function drawFacilityRadar(ctx,W,H){
    const cx=W/2,cy=H/2,R=W/2-2,p=playerRoot.position,k=R/27,a=camState.yaw,co=Math.cos(a),si=Math.sin(a),fs=fac.fs;
    const pt=(x,z)=>{const dx=x-(p.x-FAC.x),dz=z-p.z;return [cx+(dx*co-dz*si)*k,cy-(dx*si+dz*co)*k];};
    ctx.clearRect(0,0,W,H);ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.clip();
    ctx.fillStyle="#06141a";ctx.fillRect(0,0,W,H);
    const goal=facObjective()[1];
    for(const r of FAC_ROOMS){
      if(!fs.seen.has(r.id)&&r.id!==goal)continue;
      ctx.beginPath();[[r.x,r.z],[r.x+r.w,r.z],[r.x+r.w,r.z+r.d],[r.x,r.z+r.d]].forEach(([x,z])=>ctx.lineTo(...pt(x,z)));ctx.closePath();
      ctx.fillStyle=r.id===goal?"rgba(127,180,255,.3)":r===fac.cur.def?"rgba(140,207,192,.32)":"rgba(140,207,192,.13)";ctx.fill();
      ctx.strokeStyle="rgba(140,207,192,.55)";ctx.lineWidth=1;ctx.stroke();
    }
    fac.doors.forEach(d=>{if(!fs.seen.has(d.def.a)&&!fs.seen.has(d.def.b))return;const [x,y]=pt(d.def.x,d.def.z);ctx.fillStyle=d.locked||fac.lock?"#ef6a5a":"#8CCFC0";ctx.fillRect(x-2.5,y-2.5,5,5);});
    ctx.fillStyle="#ff6a4a";monsters.forEach(m=>{if(m.dead||!m.fac||!fac.vis.has(m.room))return;const [x,y]=pt(m.root.position.x-FAC.x,m.root.position.z);ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();});
    if(goal){const r=fac.rooms[goal].def;let [x,y]=pt(r.x+r.w/2,r.z+r.d/2);const d=Math.hypot(x-cx,y-cy);if(d>R-8){x=cx+(x-cx)/d*(R-8);y=cy+(y-cy)/d*(R-8);}ctx.strokeStyle="#7fb4ff";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.stroke();}
    ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx+4.5,cy+5);ctx.lineTo(cx,cy+2.5);ctx.lineTo(cx-4.5,cy+5);ctx.closePath();ctx.fill();ctx.restore();
  }
  if(location.search.includes("debug"))setTimeout(()=>{if(window.__echo)Object.assign(window.__echo,{fac,FAC,FAC_ROOMS,FAC_DOORS,enterFacility,facUse,facLeave,facUnload,facTeleport,facFindTarget,facObjective,damageMonster,facRay,update});},0);

  function hitMarker(){
    hitFlashT=0.16; // flight reticle hit tick
    const c=document.querySelector(".crosshair");if(!c)return;
    c.classList.add("hit");clearTimeout(hitMarker.t);hitMarker.t=setTimeout(()=>c.classList.remove("hit"),120);
  }
  function toggleHud(){
    hudHidden=!hudHidden;
    $("game-shell").classList.toggle("hud-hidden",hudHidden);
    toast(hudHidden?"HUD HIDDEN — PRESS U TO RESTORE":"HUD RESTORED");
  }
  // Combat input: LMB (or T) fires, RMB aims — see the pointer-lock handlers near updateFPWeaponView
  window.addEventListener("blur",()=>{weaponState.mouseTrigger=false;weaponState.aimHeld=false;Object.keys(keys).forEach(k=>keys[k]=false);if(touchUI.resetStick)touchUI.resetStick();touchUI.lookId=null;});
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  window.addEventListener("keydown",e=>{
    if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"))return;
    if(e.repeat)return;
    if(e.code==="KeyU"){toggleHud();return;}
    if(state.flying||state.dead||state.paused)return;
    if(e.code==="Digit1")selectWeapon(0);
    if(e.code==="Digit2")selectWeapon(1);
    if(e.code==="Digit3")selectWeapon(2);
    if(e.code==="Digit4")selectWeapon(3);
    if(e.code==="KeyR")startReload();
    if(e.code==="KeyZ")useItem("Med Injector");
    if(e.code==="KeyX")useItem("O₂ Canister");
    if(e.code==="KeyV")useItem("Thermal Gel");
  });
  if(location.search.includes("debug"))window.__echo={state,shipOps,toggleEngine,toggleHatch,toggleSeat,exitShip,recallShip,playerPhys,CABIN,weaponState,GRIP,applyGrip,monsters,spawnMonster,PLANETS,
    get currentPlanet(){return currentPlanet;},get playerRoot(){return playerRoot;},get shipRoot(){return shipRoot;},camState,keys,
    loadPlanet,selectWeapon,heightAt,explode,WEAPONS,shipPhys,SHIP_GUNS,plasmaBolts,get scene(){return scene;},
    get propModels(){return propModels;},get coverModels(){return coverModels;},get flora(){return flora;},regionAt,regionWeights,get engine(){return engine;},
    shipSys,scanner,get pois(){return pois;},spawnRaider,RAIDERS,launchCargoDrop,get enemyShots(){return enemyShots;},openPanel,startShipCrash,SENTINEL,get spaceZone(){return spaceZone;},touchMove,IS_TOUCH,env,settings,weather,setWeather,launchMeteor,strikeLightning,openSettings,toggleAutoDescent,shipPhys,mapView,mapLayers,mapData,setWaypoint,get waypoint(){return waypoint;},giveItem,slotsUsed,invUI,spawnPickup,get pickups(){return pickups;}};

  /* ======================================================================
     PLANETARY LANDMARKS & POIS — ruins, caves, mining colonies, settlements,
     and planet-signature natural monuments distributed across the 8×8 grid.
     ====================================================================== */
  Object.assign(POI_KINDS,{
    ruin:{label:"ALIEN RUIN",color:"#b894ff",verb:"INVESTIGATE",glyph:"◈"},
    cave:{label:"CAVE GROTTO",color:"#58d4d4",verb:"EXPLORE",glyph:"∩"},
    mining:{label:"MINING COLONY",color:"#e8a258",verb:"SALVAGE",glyph:"⊠"},
    settlement:{label:"ABANDONED SETTLEMENT",color:"#9ed6a0",verb:"SEARCH",glyph:"⌂"},
    landmark:{label:"NATURAL LANDMARK",color:"#72f2c8",verb:"SAMPLE",glyph:"✦"}
  });
  Object.assign(LOOT_TABLES,{
    ruin:[["Quantum Core",1,1,0.55],["Weapon Mod",1,1,0.45],["Meteor Fragment",1,2,0.8],["Energy Cells",25,45,0.85],["Repair Kit",1,1,0.35]],
    cave:[["Ferrite Dust",5,10,0.95],["Carbon",4,8,0.85],["Meteor Fragment",1,2,0.5],["Energy Cells",15,30,0.75],["Hull Plating",1,2,0.4]],
    mining:[["Fuel Cell",1,2,0.85],["Ferrite Dust",6,12,0.95],["Hull Plating",1,3,0.75],["Repair Kit",1,1,0.5],["Energy Cells",20,35,0.7]],
    settlement:[["Med Injector",1,3,0.85],["O₂ Canister",1,2,0.8],["Thermal Gel",1,2,0.7],["Energy Cells",20,40,0.85],["Repair Kit",1,1,0.45],["Fuel Cell",1,1,0.4]],
    landmark:[["Carbon",2,5,0.9],["Ferrite Dust",2,4,0.7],["Energy Cells",10,20,0.6]]
  });
  Object.assign(LOOT_FLAVOR,{
    ruin:"Weathered alien monoliths humming with residual energy. Ancient data caches still linger at the core.",
    cave:"A sheltered rocky mouth leading into glowing mineral veins. Watch for pockets of raw ore.",
    mining:"Abandoned extraction rig and cargo stacks left behind when the colony shut down.",
    settlement:"Silent habitat domes and emergency beacons. Useful expedition supplies remain inside.",
    landmark:"A striking geological or biological formation unique to this world. Survey it for field samples."
  });
  const RUIN_NAMES=["OBELISK SANCTUM","MONOLITH RING","ARCHIVE PYLON","ECHO TEMPLE"];
  const CAVE_NAMES=["CRYSTAL GROTTO","ECHO CAVERN","SPORE HOLLOW","MINERAL RIFT"];
  const MINING_NAMES=["SHAFT DELTA-4","EXTRACTION SITE 9","QUARRY OUTPOST"];
  const SETTLE_NAMES=["HAVEN DOME-2","FRONTIER SHELTER","WAYSTATION B"];
  const LANDMARK_META={
    lysara:{style:"fungal",cap:"#4be8c2",stem:"#355c50",names:["GIANT SPORE CAP","BIOLUME GROVE","MYCELIUM SPIRE","CANOPY ARCH"]},
    ignis:{style:"vent",cap:"#ff6a2a",stem:"#2b2321",names:["MAGMA VENT","BASALT CHIMNEY","OBSIDIAN FANG","CALDERA SPIRE"]},
    glacies:{style:"arch",cap:"#9ce6ff",stem:"#5a8cb0",names:["GLACIAL ARCH","FROST MONOLITH","RIME SPIRE","CRYO BRIDGE"]},
    sahar:{style:"arch",cap:"#d99b5e",stem:"#9c6234",names:["SANDSTONE ARCH","REDWOOD PILLAR","DUNE GATE","CANYON NEEDLE"]},
    kora:{style:"vent",cap:"#c8f042",stem:"#4a5228",names:["SULFUR GEYSER","ACID CHIMNEY","BILE SPIRE","VERDIGRIS VENT"]},
    vespa:{style:"spire",cap:"#9aa3b2",stem:"#50555e",names:["EJECTA SPIRE","IMPACT MONOLITH","BASALT NEEDLE","RILLE PILLAR"]},
    aether:{style:"crystal",cap:"#d47eff",stem:"#5a3f8a",names:["FLOATING SHARD","AMETHYST MONOLITH","VOID OBELISK","LUMEN CRYSTAL"]},
    boreas:{style:"crystal",cap:"#7cd4ff",stem:"#3d6891",names:["CRYO OBELISK","SQUALL SPIRE","COBALT MONOLITH","FROST PRISM"]},
    obsidian:{style:"spire",cap:"#889cff",stem:"#1e222e",names:["STORM OBELISK","BLACKGLASS SPIRE","ARC PYLON","THUNDER CRAG"]}
  };
  function lmMat(name,hex,emHex,alpha){
    const m=new BABYLON.StandardMaterial(`lm-${name}-${currentPlanet.id}`,scene);
    m.diffuseColor=BABYLON.Color3.FromHexString(hex);
    if(emHex){m.emissiveColor=BABYLON.Color3.FromHexString(emHex);m.disableLighting=alpha!==undefined;}
    m.specularColor=new BABYLON.Color3(0.15,0.18,0.2);
    if(alpha!==undefined)m.alpha=alpha;
    poiMats.push(m);
    return m;
  }
  function makeAlienRuin(o,r){
    const y=heightAt(o.x,o.z),yaw=r()*Math.PI*2;
    const root=new BABYLON.TransformNode("alien-ruin",scene);root.parent=worldRoot;
    root.position.set(o.x,y-0.5,o.z);root.rotation.y=yaw;
    const stone=lmMat("ruin-stone","#4c4a58"),accent=lmMat("ruin-glow","#c69cff","#9d5cff");
    const base=BABYLON.MeshBuilder.CreateCylinder("ruin-base",{height:1.4,diameter:15,tessellation:8},scene);
    base.parent=root;base.position.y=0.6;base.material=stone;base.isPickable=false;
    const count=6;
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2,px=Math.sin(a)*6.2,pz=Math.cos(a)*6.2,h=i===2?6.5:11+r()*5;
      const p=BABYLON.MeshBuilder.CreateBox("ruin-pillar",{width:1.4,height:h,depth:1.1},scene);
      p.parent=root;p.position.set(px,h/2+0.5,pz);p.rotation.y=a;
      if(i===2)p.rotation.z=0.35;
      p.material=stone;p.isPickable=false;
      const glyph=BABYLON.MeshBuilder.CreateBox("ruin-glyph",{width:0.25,height:h*0.62,depth:1.16},scene);
      glyph.parent=p;glyph.material=accent;glyph.isPickable=false;
      const wx=o.x+px*Math.cos(yaw)+pz*Math.sin(yaw),wz=o.z-px*Math.sin(yaw)+pz*Math.cos(yaw);
      addCollider(wx,wz,1.0,y+h);
    }
    const core=BABYLON.MeshBuilder.CreatePolyhedron("ruin-core",{type:1,size:1.4},scene);
    core.parent=root;core.position.set(0,5.2,0);core.material=accent;core.isPickable=false;
    const beacon=BABYLON.MeshBuilder.CreateSphere("ruin-beacon",{diameter:0.75,segments:8},scene);
    beacon.parent=root;beacon.position.set(0,13.5,0);beacon.material=accent;beacon.isPickable=false;
    clearFloraNear(o.x,o.z,14);
    const poi=addPOI({id:o.id,kind:"ruin",name:o.name,pos:new V3(o.x,y+1.8,o.z),root,ir:8.5,guards:o.guards,beacon});
    poi.floatCore=core;poi.floatBaseY=5.2;
    return poi;
  }
  function makeCaveGrotto(o,r){
    const y=heightAt(o.x,o.z),yaw=r()*Math.PI*2;
    const root=new BABYLON.TransformNode("cave-grotto",scene);root.parent=worldRoot;
    root.position.set(o.x,y-0.8,o.z);root.rotation.y=yaw;
    const rock=lmMat("cave-rock",currentPlanet.ground||"#4a4f52"),dark=lmMat("cave-dark","#0b0f12"),glow=lmMat("cave-glow","#6bf0f0","#2ad8d8");
    const arch=BABYLON.MeshBuilder.CreateTorus("cave-arch",{diameter:13,thickness:4.6,tessellation:14},scene);
    arch.parent=root;arch.position.y=1.2;arch.scaling.set(1.2,1.0,1.45);arch.material=rock;arch.isPickable=false;
    const back=BABYLON.MeshBuilder.CreateSphere("cave-mouth",{diameter:9.2,segments:10},scene);
    back.parent=root;back.position.set(0,2.2,-2.2);back.scaling.set(1.05,0.9,0.5);back.material=dark;back.isPickable=false;
    for(let i=0;i<5;i++){
      const a=-1.1+i*0.55,cx=Math.sin(a)*4.6,cy=1.1+r()*1.8;
      const cr=BABYLON.MeshBuilder.CreateCylinder("cave-crystal",{height:1.8+r()*1.6,diameterTop:0.08,diameterBottom:0.65,tessellation:5},scene);
      cr.parent=root;cr.position.set(cx,cy,1.8-r()*1.2);cr.rotation.set((r()-0.5)*0.5,r()*3,a*0.5);cr.material=glow;cr.isPickable=false;
    }
    const beacon=BABYLON.MeshBuilder.CreateSphere("cave-beacon",{diameter:0.55,segments:8},scene);
    beacon.parent=root;beacon.position.set(0,8.2,0);beacon.material=glow;beacon.isPickable=false;
    addCollider(o.x+Math.cos(yaw)*5.8,o.z-Math.sin(yaw)*5.8,2.4,y+6);
    addCollider(o.x-Math.cos(yaw)*5.8,o.z+Math.sin(yaw)*5.8,2.4,y+6);
    addBoxCollider(o.x-Math.sin(yaw)*2.2,o.z-Math.cos(yaw)*2.2,9.2,4.2,yaw,y+6.5);
    clearFloraNear(o.x,o.z,11);
    return addPOI({id:o.id,kind:"cave",name:o.name,pos:new V3(o.x+Math.sin(yaw)*3.2,y+1.4,o.z+Math.cos(yaw)*3.2),root,ir:8.5,beacon});
  }
  function makeMiningColony(o,r){
    const y=heightAt(o.x,o.z),yaw=r()*Math.PI*2;
    const root=new BABYLON.TransformNode("mining-colony",scene);root.parent=worldRoot;
    root.position.set(o.x,y-0.4,o.z);root.rotation.y=yaw;
    const steel=lmMat("mine-steel","#596268"),rust=lmMat("mine-rust","#b36736"),dark=lmMat("mine-dark","#242a2e"),amb=lmMat("mine-amb","#ffb44c","#ff8c24");
    const tower=BABYLON.MeshBuilder.CreateCylinder("mine-tower",{height:15,diameterTop:1.6,diameterBottom:4.8,tessellation:4},scene);
    tower.parent=root;tower.position.set(-2.5,7.5,0);tower.material=steel;tower.isPickable=false;
    const bit=BABYLON.MeshBuilder.CreateCylinder("mine-bit",{height:4.2,diameterTop:1.4,diameterBottom:0.2,tessellation:8},scene);
    bit.parent=root;bit.position.set(-2.5,1.8,0);bit.material=dark;bit.isPickable=false;
    const silo=BABYLON.MeshBuilder.CreateCylinder("mine-silo",{height:7.5,diameter:4.2,tessellation:14},scene);
    silo.parent=root;silo.position.set(4.5,3.7,-2.2);silo.material=rust;silo.isPickable=false;
    [[-6,3.8],[1.2,4.5],[3.4,4.2]].forEach(([cx,cz])=>{
      const b=BABYLON.MeshBuilder.CreateBox("mine-crate",{width:2.0,height:1.4,depth:2.6},scene);
      const ry=(r()-0.5)*0.4;
      b.parent=root;b.position.set(cx,0.7,cz);b.rotation.y=ry;b.material=rust;b.isPickable=false;
      const wx=o.x+cx*Math.cos(yaw)+cz*Math.sin(yaw),wz=o.z-cx*Math.sin(yaw)+cz*Math.cos(yaw);
      addBoxCollider(wx,wz,2.0,2.6,yaw+ry,y+1.6);
    });
    const beacon=BABYLON.MeshBuilder.CreateSphere("mine-beacon",{diameter:0.6,segments:8},scene);
    beacon.parent=root;beacon.position.set(-2.5,15.6,0);beacon.material=amb;beacon.isPickable=false;
    addCollider(o.x-Math.cos(yaw)*2.5,o.z+Math.sin(yaw)*2.5,2.6,y+15);
    addCollider(o.x+Math.cos(yaw)*4.5,o.z-Math.sin(yaw)*4.5,2.4,y+8);
    clearFloraNear(o.x,o.z,14);
    return addPOI({id:o.id,kind:"mining",name:o.name,pos:new V3(o.x,y+1.4,o.z),root,ir:9,guards:o.guards,beacon});
  }
  function makeSettlement(o,r){
    const y=heightAt(o.x,o.z),yaw=r()*Math.PI*2;
    const root=new BABYLON.TransformNode("settlement",scene);root.parent=worldRoot;
    root.position.set(o.x,y-0.5,o.z);root.rotation.y=yaw;
    const hull=lmMat("set-hull","#cfd9d6"),trim=lmMat("set-trim","#435259"),mint=lmMat("set-glow","#8fe8b8","#4ad496");
    [[0,0,8.2],[8.5,-4.5,5.6]].forEach(([dx,dz,sz])=>{
      const d=BABYLON.MeshBuilder.CreateSphere("set-dome",{diameter:sz,segments:12,slice:0.55},scene);
      d.parent=root;d.position.set(dx,0.2,dz);d.material=hull;d.isPickable=false;
      const ring=BABYLON.MeshBuilder.CreateTorus("set-ring",{diameter:sz*0.98,thickness:0.45,tessellation:18},scene);
      ring.parent=root;ring.position.set(dx,0.35,dz);ring.material=trim;ring.isPickable=false;
    });
    const mast=BABYLON.MeshBuilder.CreateCylinder("set-mast",{height:16,diameterTop:0.25,diameterBottom:0.75,tessellation:6},scene);
    mast.parent=root;mast.position.set(-6.5,8,4);mast.material=trim;mast.isPickable=false;
    const beacon=BABYLON.MeshBuilder.CreateSphere("set-beacon",{diameter:0.65,segments:8},scene);
    beacon.parent=root;beacon.position.set(-6.5,16.4,4);beacon.material=mint;beacon.isPickable=false;
    addCollider(o.x,o.z,4.2,y+4.5);
    addCollider(o.x+Math.cos(yaw)*8.5-Math.sin(yaw)*4.5,o.z-Math.sin(yaw)*8.5-Math.cos(yaw)*4.5,2.9,y+3.2);
    addCollider(o.x-Math.cos(yaw)*6.5+Math.sin(yaw)*4,o.z+Math.sin(yaw)*6.5+Math.cos(yaw)*4,0.55,y+16.5);
    clearFloraNear(o.x,o.z,15);
    return addPOI({id:o.id,kind:"settlement",name:o.name,pos:new V3(o.x,y+1.4,o.z),root,ir:9.5,beacon});
  }
  function makeNaturalLandmark(o,r){
    const meta=LANDMARK_META[currentPlanet.id]||LANDMARK_META.lysara;
    const y=heightAt(o.x,o.z),yaw=r()*Math.PI*2;
    const root=new BABYLON.TransformNode("natural-landmark",scene);root.parent=worldRoot;
    root.position.set(o.x,y-0.5,o.z);root.rotation.y=yaw;
    const stemM=lmMat("lm-stem",meta.stem),capM=lmMat("lm-cap",meta.cap,meta.cap);
    let beacon=null,floatCore=null,floatBaseY=0;
    if(meta.style==="fungal"){
      const s=BABYLON.MeshBuilder.CreateCylinder("lm-f-stem",{height:16+r()*7,diameterTop:1.6,diameterBottom:3.2,tessellation:10},scene);
      s.parent=root;s.position.y=9;s.material=stemM;s.isPickable=false;
      const c=BABYLON.MeshBuilder.CreateSphere("lm-f-cap",{diameter:14+r()*5,segments:12,slice:0.55},scene);
      c.parent=root;c.position.y=16.5;c.material=capM;c.isPickable=false;
      beacon=c;addCollider(o.x,o.z,1.9,y+16);
    }else if(meta.style==="arch"){
      const arch=BABYLON.MeshBuilder.CreateTorus("lm-arch",{diameter:22,thickness:4.2,tessellation:18},scene);
      arch.parent=root;arch.position.y=1.8;arch.scaling.set(1.1,1.15,0.8);arch.material=stemM;arch.isPickable=false;
      const b=BABYLON.MeshBuilder.CreateSphere("lm-a-glow",{diameter:1.4,segments:8},scene);
      b.parent=root;b.position.y=12.6;b.material=capM;b.isPickable=false;beacon=b;
      addCollider(o.x+Math.cos(yaw)*10,o.z-Math.sin(yaw)*10,2.4,y+8);
      addCollider(o.x-Math.cos(yaw)*10,o.z+Math.sin(yaw)*10,2.4,y+8);
    }else if(meta.style==="crystal"){
      const base=BABYLON.MeshBuilder.CreateCylinder("lm-c-base",{height:12,diameterTop:0.6,diameterBottom:4.2,tessellation:5},scene);
      base.parent=root;base.position.y=6;base.material=stemM;base.isPickable=false;
      const shard=BABYLON.MeshBuilder.CreatePolyhedron("lm-c-float",{type:1,size:3.2},scene);
      shard.parent=root;shard.position.y=17.5;shard.scaling.set(0.85,1.8,0.85);shard.material=capM;shard.isPickable=false;
      floatCore=shard;floatBaseY=17.5;beacon=shard;addCollider(o.x,o.z,2.3,y+12);
    }else if(meta.style==="vent"){
      const cone=BABYLON.MeshBuilder.CreateCylinder("lm-v-cone",{height:13+r()*5,diameterTop:2.4,diameterBottom:7.5,tessellation:9},scene);
      cone.parent=root;cone.position.y=6.5;cone.material=stemM;cone.isPickable=false;
      const rim=BABYLON.MeshBuilder.CreateCylinder("lm-v-rim",{height:1.2,diameter:2.6,tessellation:9},scene);
      rim.parent=root;rim.position.y=13.2;rim.material=capM;rim.isPickable=false;
      makeSmoke(new V3(o.x,y+13,o.z),V3.Zero(),1.1);
      beacon=rim;addCollider(o.x,o.z,3.6,y+13);
    }else{
      const sp=BABYLON.MeshBuilder.CreateCylinder("lm-s-spire",{height:20+r()*8,diameterTop:0.35,diameterBottom:4.6,tessellation:6},scene);
      sp.parent=root;sp.position.y=10;sp.material=stemM;sp.isPickable=false;
      const tip=BABYLON.MeshBuilder.CreateSphere("lm-s-tip",{diameter:1.4,segments:8},scene);
      tip.parent=root;tip.position.y=21.2;tip.material=capM;tip.isPickable=false;
      beacon=tip;addCollider(o.x,o.z,2.4,y+20);
    }
    clearFloraNear(o.x,o.z,10);
    const poi=addPOI({id:o.id,kind:"landmark",name:o.name,pos:new V3(o.x,y+2,o.z),root,ir:8,beacon});
    if(floatCore){poi.floatCore=floatCore;poi.floatBaseY=floatBaseY;}
    return poi;
  }
  function buildPlanetaryLandmarks(placed){
    const p=currentPlanet,r=seeded(p.seed*97+41);
    const meta=LANDMARK_META[p.id]||LANDMARK_META.lysara;
    const first=findSite(r,220,420,5,10,placed);
    if(first){
      placed.push(first);
      makeNaturalLandmark({id:`${p.id}:landmark:0`,name:meta.names[0],x:first.x,z:first.z},r);
    }
    for(let i=1;i<8;i++){
      const s=findSite(r,480,2250,6,10,placed);if(!s)continue;placed.push(s);
      makeNaturalLandmark({id:`${p.id}:landmark:${i}`,name:`${meta.names[i%meta.names.length]} ${i>meta.names.length-1?"II":""}`.trim(),x:s.x,z:s.z},r);
    }
    for(let i=0;i<3;i++){
      const s=findSite(r,380,2150,3.2,12,placed);if(!s)continue;placed.push(s);
      makeAlienRuin({id:`${p.id}:ruin:${i}`,name:RUIN_NAMES[i%RUIN_NAMES.length],x:s.x,z:s.z,guards:i>0&&r()<0.6},r);
    }
    for(let i=0;i<4;i++){
      const s=findSite(r,340,2100,4.5,10,placed);if(!s)continue;placed.push(s);
      makeCaveGrotto({id:`${p.id}:cave:${i}`,name:CAVE_NAMES[i%CAVE_NAMES.length],x:s.x,z:s.z},r);
    }
    for(let i=0;i<2;i++){
      const s=findSite(r,460,2150,2.8,12,placed);if(!s)continue;placed.push(s);
      makeMiningColony({id:`${p.id}:mining:${i}`,name:MINING_NAMES[i%MINING_NAMES.length],x:s.x,z:s.z,guards:r()<0.55},r);
    }
    for(let i=0;i<2;i++){
      const s=findSite(r,420,2050,2.4,12,placed);if(!s)continue;placed.push(s);
      makeSettlement({id:`${p.id}:settlement:${i}`,name:SETTLE_NAMES[i%SETTLE_NAMES.length],x:s.x,z:s.z},r);
    }
  }

  /* ======================================================================
     ABANDONED CITY — OLD METROPOLIS (LYSARA-4)
     Cracked street grid, procedural broken-window towers, leaning ruins,
     street props, and 3 seamless walk-in ground-floor interiors with doors.
     ====================================================================== */
  function cityFacadeTex(name, kind){
    const W=256,H=256,t=new BABYLON.DynamicTexture(`city-tex-${name}`,{width:W,height:H},scene,true);
    const ctx=t.getContext(),r=seeded(strSeed("city:"+name));
    if(kind==="road"){
      ctx.fillStyle="#22272b";ctx.fillRect(0,0,W,H);
      // Grime, cracks & moss patches
      for(let i=0;i<260;i++){
        ctx.fillStyle=r()<0.25?"rgba(52,72,46,0.38)":r()<0.5?"rgba(18,22,24,0.45)":"rgba(68,72,70,0.22)";
        ctx.fillRect(r()*W,r()*H,4+r()*18,4+r()*18);
      }
      // Sidewalk borders
      ctx.fillStyle="#454a4d";ctx.fillRect(0,0,28,H);ctx.fillRect(W-28,0,28,H);
      ctx.fillRect(0,0,W,28);ctx.fillRect(0,H-28,W,28);
      // Faded road markings
      ctx.fillStyle="rgba(218,194,110,0.52)";
      for(let y=34;y<H-34;y+=24){ctx.fillRect(W/2-3,y,2,12);ctx.fillRect(W/2+2,y,2,12);}
      for(let x=34;x<W-34;x+=24){ctx.fillRect(x,H/2-3,12,2);ctx.fillRect(x,H/2+2,12,2);}
      // Crosswalks
      ctx.fillStyle="rgba(220,224,220,0.38)";
      for(let i=0;i<5;i++){
        const o=W/2-34+i*15;
        ctx.fillRect(o,32,8,18);ctx.fillRect(o,H-50,8,18);
        ctx.fillRect(32,o,18,8);ctx.fillRect(W-50,o,18,8);
      }
      t.uScale=4;t.vScale=4;
    }else if(kind==="glass"){
      ctx.fillStyle="#2b333a";ctx.fillRect(0,0,W,H);
      const cols=8,rows=12,cw=W/cols,ch=H/rows;
      for(let ry=0;ry<rows;ry++)for(let cx=0;cx<cols;cx++){
        const x=cx*cw+3,y=ry*ch+3,w=cw-6,h=ch-6,roll=r();
        if(roll<0.30){
          // Shattered / missing window void + jagged glass edge
          ctx.fillStyle="#070a0d";ctx.fillRect(x,y,w,h);
          ctx.fillStyle="rgba(165,205,220,0.55)";
          ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x+w*0.45,y+h);ctx.lineTo(x+w*0.18,y+h*0.45);ctx.closePath();ctx.fill();
          if(r()<0.6){ctx.beginPath();ctx.moveTo(x+w,y);ctx.lineTo(x+w*0.55,y);ctx.lineTo(x+w*0.8,y+h*0.42);ctx.closePath();ctx.fill();}
        }else if(roll<0.37){
          // Dim emergency glow still alive inside
          ctx.fillStyle=r()<0.5?"#4d787a":"#7c6b48";ctx.fillRect(x,y,w,h);
        }else{
          // Dusty reflective slate glass
          const g=ctx.createLinearGradient(x,y,x+w,y+h);
          g.addColorStop(0,"#394b59");g.addColorStop(1,"#202c36");
          ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
        }
        // Concrete grime streak
        if(r()<0.25){ctx.fillStyle="rgba(22,26,20,0.35)";ctx.fillRect(x-1,y+h,w+2,4+r()*10);}
      }
    }else{
      // Weathered concrete office / apartment facade
      ctx.fillStyle="#6c6f6d";ctx.fillRect(0,0,W,H);
      for(let i=0;i<180;i++){ctx.fillStyle=r()<0.5?"rgba(38,42,36,0.22)":"rgba(130,126,118,0.16)";ctx.fillRect(r()*W,r()*H,8+r()*26,6+r()*20);}
      const cols=6,rows=8,cw=W/cols,ch=H/rows;
      for(let ry=0;ry<rows;ry++){
        ctx.fillStyle="rgba(45,48,46,0.5)";ctx.fillRect(0,ry*ch,W,3);
        for(let cx=0;cx<cols;cx++){
          const x=cx*cw+6,y=ry*ch+7,w=cw-12,h=ch-13,roll=r();
          if(roll<0.35){ctx.fillStyle="#0a0d10";ctx.fillRect(x,y,w,h);}
          else if(roll<0.55){ctx.fillStyle="#4e3d2d";ctx.fillRect(x,y,w,h);ctx.fillStyle="#3a2c20";ctx.fillRect(x,y+h*0.3,w,3);ctx.fillRect(x,y+h*0.65,w,3);}
          else{ctx.fillStyle="#35444d";ctx.fillRect(x,y,w,h);}
          if(r()<0.35){ctx.fillStyle="rgba(78,52,32,0.32)";ctx.fillRect(x+2,y+h,w-4,8+r()*14);}
        }
      }
    }
    t.update(false);
    poiMats.push(t);
    return t;
  }
  function buildWalkInBuilding(parent, o, mats, r){
    const cx=o.x,cz=o.z,w=o.w,d=o.d,h=o.h,doorW=3.4,wallT=0.7;
    const g=new BABYLON.TransformNode(`city-walkin-${o.id}`,scene);g.parent=parent;g.position.set(cx,CITY_SITE.y,cz);
    const box=(bw,bh,bd,px,py,pz,m,col=true)=>{
      const b=BABYLON.MeshBuilder.CreateBox("city-part",{width:bw,height:bh,depth:bd},scene);
      b.parent=g;b.position.set(px,py,pz);b.material=m;b.isPickable=false;
      if(col)addBoxCollider(cx+px,cz+pz,bw,bd,0,CITY_SITE.y+py+bh/2+0.5,CITY_SITE.y+py-bh/2);
      return b;
    };
    // Floor slab + ceiling
    box(w,0.3,d,0,0.08,0,mats.conc,false);
    box(w+0.6,0.6,d+0.6,0,h,0,mats.dark,false);
    // Optional upper facade storeys above walk-in ground floor
    if(o.extraH>0){
      const up=BABYLON.MeshBuilder.CreateBox("city-upper",{width:w-0.4,height:o.extraH,depth:d-0.4},scene);
      up.parent=g;up.position.set(0,h+o.extraH/2,0);up.material=o.upperMat||mats.glass;up.isPickable=false;
    }
    // Back, left, right walls (exact solid box colliders, zero gaps!)
    box(w,h,wallT,0,h/2,-d/2,mats.conc,true);
    box(wallT,h,d,-w/2,h/2,0,mats.conc,true);
    box(wallT,h,d,w/2,h/2,0,mats.conc,true);
    // Front wall split for doorway (+Z facing plaza/street)
    const segW=(w-doorW)/2;
    box(segW,h,wallT,-(doorW/2+segW/2),h/2,d/2,mats.conc,true);
    box(segW,h,wallT,(doorW/2+segW/2),h/2,d/2,mats.conc,true);
    // Transom lintel above doorway + ajar broken door panel
    box(doorW+0.4,h-3.1,wallT,0,3.1+(h-3.1)/2,d/2,mats.conc,false);
    const door=BABYLON.MeshBuilder.CreateBox("city-door",{width:1.6,height:2.9,depth:0.16},scene);
    door.parent=g;door.position.set(-doorW/2+0.45,1.45,d/2-0.6);door.rotation.y=-1.05;door.material=mats.rust;door.isPickable=false;
    // Interior pillars, desk, glowing strip & loot crate
    box(0.8,h,0.8,-w/4,h/2,-d/6,mats.dark,true);
    box(0.8,h,0.8,w/4,h/2,-d/6,mats.dark,true);
    box(3.8,0.9,1.2,0,0.45,-d/2+2.6,mats.rust,true);
    const strip=BABYLON.MeshBuilder.CreateBox("city-strip",{width:3.6,height:0.15,depth:0.35},scene);
    strip.parent=g;strip.position.set(0,h-0.45,0);strip.material=o.lightMat||mats.amber;strip.isPickable=false;
    const crate=BABYLON.MeshBuilder.CreateBox("city-crate",{width:1.6,height:1.1,depth:1.6},scene);
    crate.parent=g;crate.position.set(2.8,0.55,-d/2+3.6);crate.material=mats.rust;crate.isPickable=false;
    addBoxCollider(cx+2.8,cz-d/2+3.6,1.65,1.65,0,CITY_SITE.y+1.3);
    const beacon=BABYLON.MeshBuilder.CreateSphere("city-beacon",{diameter:0.55,segments:8},scene);
    beacon.parent=g;beacon.position.set(0,h+0.9,d/2+0.4);beacon.material=o.lightMat||mats.amber;beacon.isPickable=false;
    const poi=addPOI({id:`lysara:city:${o.id}`,kind:o.kind||"settlement",name:o.name,pos:new V3(cx+2.8,CITY_SITE.y+1.2,cz-d/2+3.6),root:g,ir:7.5,beacon});
    state.discoveredPois.add(poi.id);
    return poi;
  }
  function buildAbandonedCity(){
    if(currentPlanet.id!==CITY_SITE.planet)return;
    const r=seeded(strSeed("old-metropolis-v1"));
    cityRoot=new BABYLON.TransformNode("abandoned-city",scene);cityRoot.parent=worldRoot;
    cityRoot.position.set(0,0,0);
    const mkM=(n,hex,em,tex)=>{
      const m=new BABYLON.StandardMaterial(`city-${n}`,scene);
      if(tex){m.diffuseTexture=tex;m.diffuseColor=new BABYLON.Color3(1,1,1);}
      else m.diffuseColor=BABYLON.Color3.FromHexString(hex);
      if(em){m.emissiveColor=BABYLON.Color3.FromHexString(em);m.disableLighting=true;}
      m.specularColor=new BABYLON.Color3(0.08,0.1,0.12);
      poiMats.push(m);return m;
    };
    const mats={
      road:mkM("road",null,null,cityFacadeTex("road","road")),
      glass:mkM("glass",null,null,cityFacadeTex("glass","glass")),
      concTex:mkM("conctex",null,null,cityFacadeTex("conc","concrete")),
      conc:mkM("conc","#5c605e"),
      dark:mkM("dark","#252a2e"),
      rust:mkM("rust","#7a4a32"),
      amber:mkM("amber","#ffae42","#ff9424"),
      mint:mkM("mint","#7ef0c4","#3ad89c"),
      red:mkM("red","#ff4a3a","#ff2a1a")
    };
    // Ground asphalt & street grid pad
    const pad=BABYLON.MeshBuilder.CreateGround("city-ground",{width:CITY_SITE.half*2,height:CITY_SITE.half*2,subdivisions:1},scene);
    pad.parent=cityRoot;pad.position.set(CITY_SITE.x,CITY_SITE.y+0.12,CITY_SITE.z);pad.material=mats.road;pad.isPickable=false;
    // Central overgrown plaza monument
    const pz=BABYLON.MeshBuilder.CreateCylinder("city-fountain",{height:1.1,diameter:16,tessellation:14},scene);
    pz.parent=cityRoot;pz.position.set(CITY_SITE.x,CITY_SITE.y+0.55,CITY_SITE.z);pz.material=mats.conc;pz.isPickable=false;
    const ob=BABYLON.MeshBuilder.CreateBox("city-obelisk",{width:2.1,height:13,depth:2.1},scene);
    ob.parent=cityRoot;ob.position.set(CITY_SITE.x,CITY_SITE.y+6.2,CITY_SITE.z);ob.rotation.z=0.18;ob.material=mats.dark;ob.isPickable=false;
    addCollider(CITY_SITE.x,CITY_SITE.z,8.0,CITY_SITE.y+1.15);
    addCollider(CITY_SITE.x,CITY_SITE.z,2.4,CITY_SITE.y+13);
    // 3 Seamless Walk-In Hero Buildings around the central plaza
    buildWalkInBuilding(cityRoot,{id:"lobby",name:"APEX TOWER LOBBY",x:CITY_SITE.x-48,z:CITY_SITE.z-52,w:18,d:16,h:5.2,extraH:34,upperMat:mats.glass,lightMat:mats.amber,kind:"settlement"},mats,r);
    buildWalkInBuilding(cityRoot,{id:"clinic",name:"OLD MEDICAL CLINIC",x:CITY_SITE.x+50,z:CITY_SITE.z-50,w:16,d:14,h:4.8,extraH:12,upperMat:mats.concTex,lightMat:mats.mint,kind:"settlement"},mats,r);
    buildWalkInBuilding(cityRoot,{id:"sec",name:"CIVIC SECURITY POST",x:CITY_SITE.x-50,z:CITY_SITE.z+48,w:15,d:13,h:4.6,extraH:0,lightMat:mats.amber,kind:"mining"},mats,r);
    // Surrounding broken skyscrapers, mid-rises & leaning ruins
    const slots=[
      [-105,-105],[-52,-105],[52,-105],[105,-105],
      [-105,-50],[105,-50],[-105,50],[105,50],
      [-105,105],[-52,105],[52,105],[105,105],
      [48,50],[-12,-105],[12,105],[-105,4],[105,-6]
    ];
    slots.forEach(([ox,oz],i)=>{
      const bx=CITY_SITE.x+ox,bz=CITY_SITE.z+oz;
      const bw=18+r()*14,bd=18+r()*14,bh=18+r()*44;
      const isGlass=i%2===0;
      const t=BABYLON.MeshBuilder.CreateBox(`city-tower-${i}`,{width:bw,height:bh,depth:bd},scene);
      t.parent=cityRoot;t.position.set(bx,CITY_SITE.y+bh/2-0.4,bz);
      t.material=isGlass?mats.glass:mats.concTex;t.isPickable=false;
      // Give 2 towers a dramatic leaning/collapsed look
      if(i===3||i===10){t.rotation.z=i===3?0.12:-0.1;t.rotation.x=0.05;}
      addBoxCollider(bx,bz,bw,bd,0,CITY_SITE.y+bh);
      // Setback rooftop + antenna + red aviation light on taller towers
      if(bh>36){
        const top=BABYLON.MeshBuilder.CreateBox("city-top",{width:bw*0.58,height:8,depth:bd*0.58},scene);
        top.parent=t;top.position.y=bh/2+4;top.material=mats.dark;top.isPickable=false;
        const ant=BABYLON.MeshBuilder.CreateCylinder("city-ant",{height:10,diameterTop:0.18,diameterBottom:0.45,tessellation:6},scene);
        ant.parent=top;ant.position.y=9;ant.material=mats.rust;ant.isPickable=false;
        const lt=BABYLON.MeshBuilder.CreateSphere("city-av",{diameter:0.75,segments:6},scene);
        lt.parent=ant;lt.position.y=5.2;lt.material=mats.red;lt.isPickable=false;
      }
      // Concrete rubble skirt at base
      for(let k=0;k<3;k++){
        const rx=bx+(r()-0.5)*(bw+8),rz=bz+(r()-0.5)*(bd+8),rs=1.2+r()*2.4;
        const rb=BABYLON.MeshBuilder.CreateBox("city-rubble",{width:rs*1.4,height:rs*0.7,depth:rs},scene);
        const ry=r()*3.1;
        rb.parent=cityRoot;rb.position.set(rx,CITY_SITE.y+rs*0.25,rz);rb.rotation.set(r()*0.4,ry,r()*0.4);rb.material=mats.conc;rb.isPickable=false;
        if(rs>1.3)addBoxCollider(rx,rz,rs*1.3,rs*0.95,ry,CITY_SITE.y+rs*0.8);
      }
    });
    // Leaning streetlamps along the main avenues
    for(let s=-120;s<=120;s+=30){
      if(Math.abs(s)<20)continue;
      [[s,-14],[s,14],[-14,s],[14,s]].forEach(([lx,lz],idx)=>{
        const p=BABYLON.MeshBuilder.CreateCylinder("city-lamp",{height:6.5,diameterTop:0.14,diameterBottom:0.24,tessellation:6},scene);
        p.parent=cityRoot;p.position.set(CITY_SITE.x+lx,CITY_SITE.y+3.1,CITY_SITE.z+lz);
        if((idx+s)%3===0)p.rotation.z=(r()-0.5)*0.32;
        p.material=mats.dark;p.isPickable=false;
        addCollider(CITY_SITE.x+lx,CITY_SITE.z+lz,0.22,CITY_SITE.y+6.5);
        if(r()<0.35){
          const bulb=BABYLON.MeshBuilder.CreateSphere("city-bulb",{diameter:0.42,segments:6},scene);
          bulb.parent=p;bulb.position.y=3.3;bulb.material=mats.amber;bulb.isPickable=false;
        }
      });
    }
    // Concrete road barriers & abandoned vehicle hulls
    for(let i=0;i<14;i++){
      const alongX=i%2===0,bx=CITY_SITE.x+(alongX?(r()-0.5)*210:(r()<0.5?-10:10)),bz=CITY_SITE.z+(alongX?(r()<0.5?-10:10):(r()-0.5)*210);
      const isCar=i%3===0;
      const bw=isCar?2.3:3.4,bd=isCar?4.6:0.75,ry=(alongX?0:Math.PI/2)+(r()-0.5)*0.35;
      const m=BABYLON.MeshBuilder.CreateBox("city-prop",{width:bw,height:isCar?1.4:1.0,depth:bd},scene);
      m.parent=cityRoot;m.position.set(bx,CITY_SITE.y+(isCar?0.7:0.5),bz);
      m.rotation.y=ry;
      m.material=isCar?mats.rust:mats.conc;m.isPickable=false;
      addBoxCollider(bx,bz,bw,bd,ry,CITY_SITE.y+1.8);
    }
    // Two distant smoke plumes over the ruined skyline
    makeSmoke(new V3(CITY_SITE.x+52,CITY_SITE.y+28,CITY_SITE.z-105),V3.Zero(),1.8);
    makeSmoke(new V3(CITY_SITE.x-105,CITY_SITE.y+20,CITY_SITE.z+105),V3.Zero(),1.5);
    clearFloraNear(CITY_SITE.x,CITY_SITE.z,CITY_SITE.half+10);
  }

  // Wire compact equipment bar, bag popover, and clickable 1-4 weapon slots
  if($("eqToolBtn"))$("eqToolBtn").addEventListener("click",e=>{e.stopPropagation();if(gear.torchOn&&!gear.binoOn)toggleTorch();else toggleBinoculars();});
  if($("eqBagBtn")&&$("eqMenu")){
    const menu=$("eqMenu");
    $("eqBagBtn").addEventListener("click",e=>{e.stopPropagation();menu.classList.toggle("hidden");});
    menu.querySelectorAll("[data-eq]").forEach(btn=>btn.addEventListener("click",e=>{
      e.stopPropagation();menu.classList.add("hidden");
      const k=btn.dataset.eq;
      if(k==="bino")toggleBinoculars();
      else if(k==="torch")toggleTorch();
      else if(k==="scanner")toggleScanner();
      else if(k==="med")useItem("Med Injector");
      else if(k==="o2")useItem("O₂ Canister");
      else if(k==="therm")useItem("Thermal Gel");
      else if(k==="filter")useItem("Hazard Filter");
    }));
    menu.querySelectorAll("[data-panel]").forEach(btn=>btn.addEventListener("click",e=>{
      e.stopPropagation();menu.classList.add("hidden");openPanel(btn.dataset.panel);
    }));
    window.addEventListener("click",()=>menu.classList.add("hidden"));
  }
  document.querySelectorAll(".weapon-slots b[data-slot]").forEach(b=>b.addEventListener("click",e=>{
    e.stopPropagation();if(!state.flying&&!state.dead)selectWeapon(Number(b.dataset.slot));
  }));
  $("game-shell").classList.add("mouse-free"); // until the first click captures the mouse
  makeScene();
  updateObjective();
  engine.runRenderLoop(()=>{if(scene)scene.render();});
  window.addEventListener("resize",()=>engine.resize());
  setTimeout(()=>{$("bootScreen").classList.add("done");setTimeout(()=>$("bootScreen").remove(),900);toast("LANDING COMPLETE — SURVEY THE SURFACE");},1900);
})();