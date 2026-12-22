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
  const DINO_BASE = QS_BASE + "dinosaurs_pack/";
  const WORLD_SIZE = 5200;
  const MAP_HALF = WORLD_SIZE / 2;
  const FLIGHT_BOUND = MAP_HALF - 120;
  const TERRAIN_RES = 220; // grid cells per side (~23.6 m spacing, smooth + fast load)
  const G0 = 9.81;
  const PLANETS = [
    {
      id: "lysara", name: "LYSARA-4", sector: "SECTOR 07 / LYSARA",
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
      treeUrl: NATURE_BASE + "CommonTree_1.glb", treeHeight: 9.5,
      rockUrl: NATURE_BASE + "Rock_1.glb", rockHeight: 3.6,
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
      id: "ignis", name: "IGNIS-7", sector: "SECTOR 07 / IGNIS",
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
      treeUrl: NATURE_BASE + "CommonTree_Dead_1.glb", treeHeight: 9.0,
      rockUrl: NATURE_BASE + "Rock_1.glb", rockHeight: 4.2,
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
      id: "glacies", name: "GLACIES-2", sector: "SECTOR 07 / GLACIES",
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
      treeUrl: NATURE_BASE + "PineTree_Snow_1.glb", treeHeight: 11.2,
      rockUrl: NATURE_BASE + "Rock_Snow_1.glb", rockHeight: 4.0,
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
    }
  ];

  const state = {
    health: 100, oxygen: 100, thermal: 100, ferrite: 0, carbon: 0,
    inventory: { "Ferrite Dust": 0, "Carbon": 0, "Bio-Gel": 0, "Energy Cells": 90, "Med Injector": 1, "O₂ Canister": 1, "Thermal Gel": 1 },
    stats: { ferrite: 0, carbon: 0, kills: 0 }, directive: 0,
    dead: false, deathTimer: 0, lastDamageTime: -99, warnings: {},
    discoveries: [], scanned: new Set(), target: null, paused: false,
    playerSpeed: 0.12, scanCooldown: 0, collectCooldown: 0,
    flying: false, flightSpeed: 0, flightMaxSpeed: 0.72,
    planetIndex: 0, visitedPlanets: new Set(["lysara"])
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
    dragging: false, lastX: 0, lastY: 0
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
    shields: 100
  };
  const SHIP_CAM_NAMES = ["CHASE", "COCKPIT", "NOSE", "WIDE"];
  const plasmaBolts = [];
  let landingStruts = [], retroCones = [], landingPad = null, landingPadMat = null, dustRing = null, dustMat = null;
  let atmoDome = null, atmoMat = null, spaceDome = null, spaceStarMat = null, solarGroup = null, solarCoronaMats = [], orbitalAsteroids = [], spaceZone = "surface";
  let waypoint = null, waypointMesh = null, gpsPlanetIndex = null, activeMapTab = "surface", openMapCanvasRef = null, openSystemCanvasRef = null, terrainMapCache = new Map();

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
    if(state.flying&&shipRoot){
      const shipPitch=shipRoot.rotation.x, shipYaw=shipRoot.rotation.y;
      const fwd=new BABYLON.Vector3(Math.sin(shipYaw)*Math.cos(shipPitch),-Math.sin(shipPitch),Math.cos(shipYaw)*Math.cos(shipPitch));
      const speedRatio=Math.min(1,shipPhys.vel.length()/(state.flightMaxSpeed*1.65*60));
      targetFov=shipPhys.pulseTarget?1.12:shipPhys.boosting?1.04:0.8+speedRatio*0.14;
      if(shipPhys.camMode===1||shipPhys.camMode===2){
        // First-person Cockpit (with interior overlay) or unobstructed Nose view
        const lookYaw=shipYaw+(camState.dragging?camState.shipYawOffset*0.6:0);
        const lookPitch=shipPitch+(camState.dragging?(camState.shipPitch-0.16)*0.5:0);
        const lookFwd=new BABYLON.Vector3(Math.sin(lookYaw)*Math.cos(lookPitch),-Math.sin(lookPitch),Math.cos(lookYaw)*Math.cos(lookPitch));
        camPos=shipRoot.position.add(fwd.scale(3.8));
        camPos.y+=1.55;
        target=camPos.add(lookFwd.scale(48));
        targetFov=shipPhys.pulseTarget?1.16:shipPhys.boosting?1.08:shipPhys.camMode===1?0.96:0.86;
      }else{
        if(!camState.dragging){
          camState.shipYawOffset=BABYLON.Scalar.Lerp(camState.shipYawOffset,0,Math.min(1,dt*4.5));
        }
        const yaw=shipYaw+camState.shipYawOffset;
        const pitch=shipPhys.camMode===3?Math.max(0.24,camState.shipPitch):camState.shipPitch;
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
    }else if(camState.fpMode){
      const yaw=camState.yaw;
      const lookPitch=clamp(-camState.pitch+weaponState.recoil,-1.05,1.05);
      const fwd=new BABYLON.Vector3(Math.sin(yaw)*Math.cos(lookPitch),Math.sin(lookPitch),Math.cos(yaw)*Math.cos(lookPitch));
      const moving=keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight;
      if(moving&&playerPhys.grounded)fpSway.bobT+=dt*(playerPhys.sprinting?12:8.2);
      const bobY=moving&&playerPhys.grounded?Math.sin(fpSway.bobT*2)*(playerPhys.sprinting?0.055:0.032):Math.sin(time*1.8)*0.008;
      camPos=new BABYLON.Vector3(playerRoot.position.x,playerRoot.position.y+1.65+bobY,playerRoot.position.z);
      target=camPos.add(fwd.scale(24));
      playerRoot.rotation.y=yaw;
      targetFov=playerPhys.sprinting&&moving?1.04:0.96;
    }else{
      const yaw=camState.yaw;
      const pitch=Math.max(-0.7,camState.pitch-weaponState.recoil); // recoil kicks the view up
      const r=camState.radius;
      const hDist=Math.cos(pitch)*r;
      // Over-the-shoulder framing: the crosshair sits beside the explorer, not on their back
      const shoulder=0.85;
      target=new BABYLON.Vector3(
        playerRoot.position.x+Math.cos(yaw)*shoulder,
        playerRoot.position.y+1.8,
        playerRoot.position.z-Math.sin(yaw)*shoulder);
      camPos=new BABYLON.Vector3(
        target.x-Math.sin(yaw)*hDist,
        target.y+Math.sin(pitch)*r,
        target.z-Math.cos(yaw)*hDist
      );
    }
    const minCamY=heightAt(camPos.x,camPos.z)+(camState.fpMode&&!state.flying?0.9:1.0);
    if(camPos.y<minCamY)camPos.y=minCamY;
    if(camShake>0.001){
      camPos.x+=(Math.random()-.5)*camShake;camPos.y+=(Math.random()-.5)*camShake;camPos.z+=(Math.random()-.5)*camShake;
      camShake*=Math.exp(-7*Math.max(dt,0.016));
    }
    camera.position.copyFrom(camPos);
    camera.setTarget(target);
    aimOrigin.copyFrom(camPos);
    target.subtractToRef(camPos,aimDir);aimDir.normalize();
    camera.fov=BABYLON.Scalar.Lerp(camera.fov,targetFov,dt>0?Math.min(1,dt*6):1);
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
    setPlayerBodyVisible(!camState.fpMode);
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
    const active=camState.fpMode&&!state.flying&&!state.dead;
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
    g.fpRoot.position.set(o.x+bx+fpSway.x,o.y-by+fpSway.y-reloadT*0.18,o.z-fpSway.kick*0.10);
    g.fpRoot.rotation.set(o.rx-fpSway.kick*0.16-reloadT*0.65,o.ry+fpSway.x*0.9,o.rz+reloadT*0.22);
  }
  canvas.addEventListener("pointerdown",e=>{
    if(state.paused||e.button!==0)return;
    camState.dragging=true;camState.lastX=e.clientX;camState.lastY=e.clientY;
  });
  window.addEventListener("pointermove",e=>{
    if(!camState.dragging||state.paused)return;
    const dx=Math.max(-60,Math.min(60,e.clientX-camState.lastX));
    const dy=Math.max(-60,Math.min(60,e.clientY-camState.lastY));
    camState.lastX=e.clientX;camState.lastY=e.clientY;
    if(state.flying){
      camState.shipYawOffset+=dx*MOUSE_SENSITIVITY;
      camState.shipPitch=Math.max(-0.42,Math.min(0.85,camState.shipPitch+dy*MOUSE_SENSITIVITY));
    }else{
      camState.yaw+=dx*MOUSE_SENSITIVITY;
      camState.pitch=Math.max(camState.fpMode?-0.9:-0.48,Math.min(camState.fpMode?0.9:1.05,camState.pitch+dy*MOUSE_SENSITIVITY));
      if(camState.fpMode){fpSway.x=clamp(fpSway.x-dx*0.001,-0.045,0.045);fpSway.y=clamp(fpSway.y+dy*0.0008,-0.035,0.035);}
    }
  });
  window.addEventListener("pointerup",()=>{camState.dragging=false;});
  window.addEventListener("pointercancel",()=>{camState.dragging=false;});
  canvas.addEventListener("wheel",e=>{
    if(state.paused)return;
    e.preventDefault();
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
    const others = PLANETS.map((p, idx) => ({ p, idx })).filter(x => x.p.id !== currentPlanet.id);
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
    if(shipPhys.pulseTarget&&shipPhys.pulseTarget.sp===sp){
      shipPhys.pulseTarget=null;
      toast("PULSE DRIVE DISENGAGED");
      return;
    }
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
    const show=state.flying&&!state.paused&&shipRoot;
    if(!show){
      skyPlanets.forEach(sp=>{if(sp.beacon)sp.beacon.style.display="none";if(sp.haloMat)sp.haloMat.alpha=0.14;});
      lockedPlanetTarget=null;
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
        let r=200,g=200,b=200,h=n1*0.65+n2*0.25+grain*0.1;
        if(planet.id==="lysara"){
          // Mossy emerald grass tufts, dappled soil flecks, subtle clover variation
          const tuft=Math.pow(n2,1.4);
          const soil=Math.max(0,0.44-n1)*2.4;
          r=148+tuft*58+grain*18-soil*18;
          g=168+tuft*62+grain*18-soil*42;
          b=140+tuft*36+grain*14-soil*32;
          h=n1*0.45+n2*0.4+grain*0.15;
        }else if(planet.id==="ignis"){
          // Fractured volcanic basalt slabs with fine ash grit and warm mineral specks
          const crack=Math.abs(n1*2-1);
          const seam=Math.max(0,0.14-crack)/0.14;
          const ash=Math.max(0,n2-0.55)*1.8;
          r=146+n1*62+ash*32+grain*20-seam*70;
          g=130+n1*54+ash*24+grain*18-seam*66;
          b=122+n1*48+ash*20+grain*16-seam*60;
          h=n1*0.5+n2*0.3+grain*0.2-seam*0.42;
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
    const bumpStrength=planet.id==="ignis"?4.6:planet.id==="lysara"?3.0:2.2;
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
    tex.uScale=tex.vScale=kind==="lava"?42:34;
    tex.anisotropicFilteringLevel=4;
    const bump=kind==="ice"?buildNormalFromHeight(hArr,S,3.2,`basinBump-${kind}`):null;
    if(bump){bump.uScale=bump.vScale=34;}
    return {tex,bump};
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
    BABYLON.VertexData.ComputeNormals(positions,indices,normals);
    // Bake height & slope vertex colors so valleys, cliffs, peaks and shorelines blend seamlessly in 1 draw call
    const p=currentPlanet, mix=(a,b,t)=>a+(b-a)*t;
    const palette=p.id==="lysara"
      ? {low:[0.30,0.44,0.34], mid:[0.44,0.62,0.42], alt:[0.62,0.67,0.43], cliff:[0.48,0.47,0.40], peak:[0.58,0.63,0.60]}
      : p.id==="ignis"
      ? {low:[0.28,0.16,0.12], mid:[0.34,0.22,0.17], alt:[0.48,0.29,0.21], cliff:[0.22,0.16,0.15], peak:[0.54,0.38,0.30]}
      : {low:[0.56,0.72,0.84], mid:[0.74,0.84,0.92], alt:[0.64,0.76,0.88], cliff:[0.42,0.55,0.69], peak:[0.90,0.95,0.99]};
    for(let i=0;i<(n+1)*(n+1);i++){
      const x=positions[i*3], h=positions[i*3+1], z=positions[i*3+2];
      const ny=Math.abs(normals[i*3+1]);
      const slope=clamp((1-ny)*4.2,0,1);
      const macro=clamp(0.5+0.32*Math.sin(x*0.0042+z*0.0029)+0.18*Math.cos(x*0.0085-z*0.0071),0,1);
      let r=mix(palette.mid[0],palette.alt[0],macro);
      let g=mix(palette.mid[1],palette.alt[1],macro);
      let b=mix(palette.mid[2],palette.alt[2],macro);
      const lowT=clamp((0-h)/16,0,1);
      r=mix(r,palette.low[0],lowT*0.72);g=mix(g,palette.low[1],lowT*0.72);b=mix(b,palette.low[2],lowT*0.72);
      const peakT=clamp((h-20)/30,0,1);
      r=mix(r,palette.peak[0],peakT*0.75);g=mix(g,palette.peak[1],peakT*0.75);b=mix(b,palette.peak[2],peakT*0.75);
      const cliffT=clamp((slope-0.18)/0.5,0,1);
      r=mix(r,palette.cliff[0],cliffT*0.88);g=mix(g,palette.cliff[1],cliffT*0.88);b=mix(b,palette.cliff[2],cliffT*0.88);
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
    materials.ground.bumpTexture.level=p.id==="ignis"?0.95:p.id==="lysara"?0.72:0.55;
    materials.ground.specularColor=p.id==="glacies"?new BABYLON.Color3(0.32,0.38,0.44):p.id==="ignis"?new BABYLON.Color3(0.18,0.12,0.10):new BABYLON.Color3(0.06,0.08,0.06);
    terrain.material=materials.ground;
    terrain.material.backFaceCulling=false;
    terrain.checkCollisions=true;terrain.isPickable=true;
    terrain.freezeWorldMatrix();

    basinMat=null;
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
    }

    // Scattered rock placements across the giant planet (swapped for real Quaternius GLB rocks)
    const rockSpots=[];
    for(let i=0;i<200;i++){
      const x=(rand()-.5)*(WORLD_SIZE-240),z=(rand()-.5)*(WORLD_SIZE-240);
      if(Math.hypot(x,z)<16)continue;
      const scale=0.8+rand()*1.4, rad=1.4+rand()*2.6;
      const root=new BABYLON.TransformNode("rock-spot",scene);
      root.parent=worldRoot;
      // Seat on the lowest point of the footprint and tilt with the slope, then bed it in slightly
      root.position.set(x,footprintMin(x,z,rad*0.8)-0.12*currentPlanet.rockHeight*scale,z);
      alignToGround(root,x,z,0.85,rand()*Math.PI*2);
      const fb=BABYLON.MeshBuilder.CreateIcoSphere("weathered boulder",{radius:rad, subdivisions:1},scene);
      fb.parent=root;fb.position.y=.6;fb.scaling.y=.45+rand()*.55;fb.material=materials.ground2;fb.isPickable=false;
      rockSpots.push({root,fb,scale});
    }
    return rockSpots;
  }
  function loadPlanet(index, initial=false, keepFlying=false){
    const p=PLANETS[index];if(!p)return;
    const token=++planetLoadToken;
    currentPlanet=p;state.planetIndex=index;state.visitedPlanets.add(p.id);
    rand=seeded(p.seed);
    lockedPlanetTarget=null;
    if(!keepFlying&&state.flying){
      state.flying=false;state.flightSpeed=0;
      $("flightHud").classList.remove("active");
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

    // Blazing central Sun framed far behind the colossal planets
    solarGroup=new BABYLON.TransformNode("central-sun",scene);
    solarGroup.parent=worldRoot;
    solarGroup.position.set(0,1450,-7200);
    const sunSphere=BABYLON.MeshBuilder.CreateSphere("sun-core",{diameter:920,segments:36},scene);
    sunSphere.parent=solarGroup;sunSphere.isPickable=false;
    const sunCoreMat=new BABYLON.StandardMaterial("sunCoreMat-"+p.id,scene);
    const sunTex=new BABYLON.Texture(TEX_BASE+"2k_sun.jpg",scene);
    sunCoreMat.emissiveTexture=sunTex;sunCoreMat.diffuseTexture=sunTex;
    sunCoreMat.emissiveColor=new BABYLON.Color3(0.32,0.18,0.04);
    sunCoreMat.disableLighting=true;sunCoreMat.fogEnabled=false;
    sunSphere.material=sunCoreMat;
    solarCoronaMats=[];
    [{d:1200,c:[1.0,0.72,0.28],a:0.38},{d:1680,c:[1.0,0.48,0.14],a:0.2},{d:2320,c:[1.0,0.36,0.1],a:0.09}].forEach((layer,idx)=>{
      const shell=BABYLON.MeshBuilder.CreateSphere(`sun-corona-${idx}`,{diameter:layer.d,segments:20},scene);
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

    createSkyPlanets();
    const rockSpots=createTerrain();
    const floraEntries=createEnvironment();
    // Everything created synchronously above belongs to this planet and is disposed on the next load.
    planetOwnedMaterials=scene.materials.filter(m=>!materialsBefore.has(m));

    // Load real CC0 Quaternius GLB trees & rocks from internet (cached)
    getContainer(p.treeUrl).then(container=>{
      if(token!==planetLoadToken)return;
      floraEntries.forEach(({root,fb,scale},i)=>{
        if(root.isDisposed())return;
        const inst=container.instantiateModelsToScene(name=>`${p.id}-tree-${i}-${name}`,false);
        normalizeAndPlaceInstance(inst,root,p.treeHeight*scale);
        fb.dispose();
      });
    }).catch(err=>console.warn(`Tree GLB unavailable for ${p.name}:`,err));

    getContainer(p.rockUrl).then(container=>{
      if(token!==planetLoadToken)return;
      rockSpots.forEach(({root,fb,scale},i)=>{
        if(root.isDisposed())return;
        const inst=container.instantiateModelsToScene(name=>`${p.id}-rock-${i}-${name}`,false);
        normalizeAndPlaceInstance(inst,root,p.rockHeight*scale);
        fb.dispose();
      });
    }).catch(err=>console.warn(`Rock GLB unavailable for ${p.name}:`,err));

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
      $("scannerHint").textContent=`Orbital entry into ${p.name}. Descend or press G to land.`;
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
    if(gpsPlanetIndex===index)gpsPlanetIndex=null;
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
  function createPlant(x,z){
    const root=new BABYLON.TransformNode("biome-flora",scene);
    root.parent=worldRoot;
    // Trunk base sits at the lowest ground around it and slightly buried, so slopes never expose it
    root.position.set(x,footprintMin(x,z,0.9)-0.35,z);
    alignToGround(root,x,z,0.12,rand()*Math.PI*2);
    const fb=new BABYLON.TransformNode("flora-fallback",scene);fb.parent=root;
    const stem=BABYLON.MeshBuilder.CreateCylinder("stem",{height:2.4,diameterTop:.08,diameterBottom:.18,tessellation:7},scene);
    stem.parent=fb;stem.position.y=1.2;stem.material=materials.bark;
    const canopy=BABYLON.MeshBuilder.CreateSphere("fern canopy",{diameter:1.3,segments:6},scene);
    canopy.parent=fb;canopy.scaling.set(1,.7,1);canopy.position.y=1.9;canopy.material=materials.plant;
    root.metadata={kind:"flora",name:currentPlanet.floraName,scanned:false,harvestable:true};
    flora.push(root);
    return {root,fb,scale:0.75+rand()*0.6};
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
  function createEnvironment(){
    const floraEntries=[];
    const R=MAP_HALF-160;
    for(let i=0;i<214;i++){let a=rand()*Math.PI*2,r=20+Math.sqrt(rand())*R;floraEntries.push(createPlant(Math.cos(a)*r,Math.sin(a)*r));}
    // Guarantee scenic nearby landmarks around landing zone
    for(let i=0;i<6;i++){let a=rand()*Math.PI*2,r=18+rand()*34;floraEntries.push(createPlant(Math.cos(a)*r,Math.sin(a)*r));}
    for(let i=0;i<116;i++){let a=rand()*Math.PI*2,r=12+Math.sqrt(rand())*R;createCrystal(Math.cos(a)*r,Math.sin(a)*r);}
    for(let i=0;i<4;i++){let a=rand()*Math.PI*2,r=12+rand()*26;createCrystal(Math.cos(a)*r,Math.sin(a)*r);}
    for(let i=0;i<36;i++){let a=rand()*Math.PI*2,r=30+Math.sqrt(rand())*1500;createCreature(Math.cos(a)*r,Math.sin(a)*r);}
    return floraEntries;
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

    // CC0 Sci-Fi Cargo Freighter GLB. If the CDN is unavailable, the fallback ship is retained.
    const assetUrl="https://cdn.mint.gg/owned-artifacts/e062d14f2d8201565b02c5db08b4eaf67fa17b6bf49521b1a9c71d39409877b9";
    BABYLON.SceneLoader.ImportMeshAsync(null,"",assetUrl,scene,undefined,".glb").then(result=>{
      const modelRoot=new BABYLON.TransformNode("ranger imported GLB",scene);
      modelRoot.parent=shipRoot;
      result.meshes.forEach(mesh=>{
        if(!mesh.parent) mesh.parent=modelRoot;
      });
      modelRoot.scaling.setAll(4.6);
      modelRoot.rotation.y=0;
      fallback.setEnabled(false);
      shipModel=modelRoot;
      toast("RANGER SURVEYOR 3D ASSET ONLINE");
    }).catch(err=>{
      console.warn("Remote ship GLB unavailable; using procedural fallback.",err);
    });

    // Exhaust glow is visible on both the fallback and imported model.
    for(const side of [-1,1]){
      const exhaust=BABYLON.MeshBuilder.CreateSphere("engine exhaust",{diameter:.55,segments:8},scene);
      exhaust.parent=shipRoot;exhaust.position.set(side*.8,-.05,-3.0);
      const em=new BABYLON.StandardMaterial("engine exhaust material",scene);
      em.emissiveColor=new BABYLON.Color3(.1,.65,.72);em.diffuseColor=new BABYLON.Color3(.03,.2,.22);
      exhaust.material=em;shipExhaust.push(exhaust);
    }

    // 4 articulated hydraulic landing struts + foot pads
    const strutMat=mat("landing-strut","#3a4a4e",null,0.5);
    const padMat=mat("landing-pad","#62787d",null,0.6);
    [[-1.65,1.3],[1.65,1.3],[-1.65,-1.55],[1.65,-1.55]].forEach(([sx,sz],idx)=>{
      const pivot=new BABYLON.TransformNode(`gear-pivot-${idx}`,scene);
      pivot.parent=shipRoot;pivot.position.set(sx,-0.25,sz);
      const leg=BABYLON.MeshBuilder.CreateCylinder(`gear-leg-${idx}`,{height:1.25,diameterTop:0.18,diameterBottom:0.13,tessellation:8},scene);
      leg.parent=pivot;leg.position.y=-0.62;leg.material=strutMat;
      const piston=BABYLON.MeshBuilder.CreateCylinder(`gear-piston-${idx}`,{height:0.55,diameter:0.09,tessellation:6},scene);
      piston.parent=pivot;piston.position.y=-0.95;piston.material=padMat;
      const foot=BABYLON.MeshBuilder.CreateBox(`gear-foot-${idx}`,{width:0.62,height:0.12,depth:0.82},scene);
      foot.parent=pivot;foot.position.y=-1.24;foot.material=padMat;
      landingStruts.push({pivot,side:Math.sign(sx)});
    });

    // 4 belly retro / VTOL hover thruster cones
    const retroMat=new BABYLON.StandardMaterial("retro-cone-mat",scene);
    retroMat.emissiveColor=new BABYLON.Color3(1.0,0.62,0.22);
    retroMat.diffuseColor=new BABYLON.Color3(1.0,0.7,0.35);
    retroMat.alpha=0;retroMat.disableLighting=true;
    [[-1.35,1.1],[1.35,1.1],[-1.35,-1.3],[1.35,-1.3]].forEach(([rx,rz],idx)=>{
      const cone=BABYLON.MeshBuilder.CreateCylinder(`retro-cone-${idx}`,{height:2.4,diameterTop:0.35,diameterBottom:0.05,tessellation:8},scene);
      cone.parent=shipRoot;cone.position.set(rx,-1.45,rz);cone.material=retroMat;cone.isPickable=false;
      retroCones.push(cone);
    });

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
  // Landed attitude from the 4 landing-gear feet: height + pitch/roll so the hull follows the slope.
  function shipGroundPose(x,z,yaw){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const at=(lx,lz)=>heightAt(x+lx*c+lz*s,z-lx*s+lz*c);
    const FL=at(-1.65,1.3),FR=at(1.65,1.3),BL=at(-1.65,-1.55),BR=at(1.65,-1.55);
    return {
      y:Math.max((FL+FR+BL+BR)/4,heightAt(x,z))+1.45,
      pitch:-Math.atan2((FL+FR)/2-(BL+BR)/2,2.85),
      roll:Math.atan2((FR+BR)/2-(FL+BL)/2,3.3)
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
    const wantDeploy=shipPhys.autoLanding||shipPhys.manualGear||alt<16||!state.flying;
    shipPhys.landingGear=wantDeploy;
    const targetDeploy=wantDeploy?1:0;
    shipPhys.gearDeploy=BABYLON.Scalar.Lerp(shipPhys.gearDeploy,targetDeploy,Math.min(1,dt*3.2));
    if(Math.abs(shipPhys.gearDeploy-targetDeploy)<0.01)shipPhys.gearDeploy=targetDeploy;
    shipPhys.gearCompression=BABYLON.Scalar.Lerp(shipPhys.gearCompression,0,Math.min(1,dt*6.0));
    landingStruts.forEach(({pivot,side})=>{
      const d=shipPhys.gearDeploy;
      pivot.rotation.z=side*(1-d)*1.38;
      pivot.scaling.y=0.35+d*(0.65-shipPhys.gearCompression);
      pivot.position.y=-0.25+shipPhys.gearCompression*0.32;
    });

    const showRetro=state.flying&&(shipPhys.autoLanding||keys.ControlLeft||keys.ControlRight||keys.Space||shipPhys.braking||(alt<9&&shipPhys.vel.length()<18));
    retroCones.forEach((cone,i)=>{
      const flicker=0.8+Math.sin(time*38+i*1.7)*0.22;
      const intensity=shipPhys.autoLanding?1.0:(keys.Space?0.9:alt<6?0.65:0.45);
      cone.scaling.set(0.75,intensity*flicker,0.75);
      if(cone.material)cone.material.alpha=showRetro?0.62*intensity*flicker:0;
    });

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
        dustMat.emissiveColor=currentPlanet.id==="ignis"
          ?new BABYLON.Color3(0.95,0.48,0.22)
          :currentPlanet.id==="glacies"
            ?new BABYLON.Color3(0.82,0.92,1.0)
            :new BABYLON.Color3(0.62,0.75,0.65);
        dustMat.alpha=(1-phase)*0.55*prox*(shipPhys.autoLanding?1.25:0.9);
      }
    }
  }

  const keys={};
  window.addEventListener("keydown",e=>{
    if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"))return;
    keys[e.code]=true;
    if(["Space","ArrowUp","ArrowDown"].includes(e.code))e.preventDefault();
    if(e.repeat)return;
    if(state.dead&&e.code!=="Escape")return;
    if(e.code==="KeyE"&&!state.flying)scanTarget();
    if(e.code==="KeyQ"&&!state.flying)toggleFirstPerson();
    if(e.code==="KeyF"){if(state.flying)firePlasmaCannons();else collectTarget();}
    if(e.code==="KeyG")toggleFlight();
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
    if(e.code==="KeyI")openPanel("inventory");
    if(e.code==="KeyC")openPanel("craft");
    if(e.code==="KeyJ")openPanel("discoveries");
    if(e.code==="KeyM")openPanel("map");
    if(e.code==="Escape")togglePause();
  });
  window.addEventListener("keyup",e=>keys[e.code]=false);
  function finishDisembark(){
    state.flying=false;state.flightSpeed=0;
    shipPhys.autoLanding=false;shipPhys.touchdownTimer=-1;
    shipPhys.vel.set(0,0,0);shipPhys.yawVel=0;shipPhys.pitchVel=0;shipPhys.rollVel=0;
    shipPhys.boosting=false;shipPhys.braking=false;
    parkShip(shipRoot.position.x,shipRoot.position.z,shipRoot.rotation.y);
    playerRoot.setEnabled(true);
    setPlayerBodyVisible(!camState.fpMode);
    if(fpWeaponRig)fpWeaponRig.setEnabled(camState.fpMode&&!state.dead);
    playerPhys.vy=0;playerPhys.knock.set(0,0,0);
    const sideX=Math.cos(shipRoot.rotation.y)*5.5,sideZ=-Math.sin(shipRoot.rotation.y)*5.5;
    playerRoot.position.set(shipRoot.position.x+sideX,0,shipRoot.position.z+sideZ);
    playerRoot.position.y=walkHeight(playerRoot.position.x,playerRoot.position.z);
    playerRoot.rotation.y=shipRoot.rotation.y;
    camState.yaw=shipRoot.rotation.y;camState.pitch=0.16;camState.radius=8.5;
    setPlayerAnim("idle",true);
    if(landingPad)landingPad.setEnabled(false);
    if(dustRing)dustRing.setEnabled(false);
    updateCamera(0);
    $("flightHud").classList.remove("active");
    toast("TOUCHDOWN COMPLETE — EXOSUIT CONTROL RESTORED");
  }
  function toggleFlight(){
    if(!shipRoot)return;
    if(!state.flying){
      const distance=BABYLON.Vector3.Distance(playerRoot.position,shipRoot.position);
      if(distance>23){toast("RANGER OUT OF RANGE — APPROACH THE SHIP");return;}
      state.flying=true;state.flightSpeed=0;
      shipPhys.vel.set(0,0,0);
      shipPhys.yawVel=0;shipPhys.pitchVel=0;shipPhys.rollVel=0;
      shipPhys.boosting=false;shipPhys.braking=false;
      shipPhys.autoLanding=false;shipPhys.touchdownTimer=-1;
      shipPhys.manualGear=false;
      shipRoot.position.copyFrom(playerRoot.position);
      shipRoot.position.y+=1.6;
      shipRoot.rotation.set(0,playerRoot.rotation.y,0);
      playerRoot.setEnabled(false);
      if(fpWeaponRig)fpWeaponRig.setEnabled(false);
      camState.shipYawOffset=0;camState.shipPitch=0.16;camState.shipRadius=15.5;
      updateCamera(0);
      $("flightHud").classList.add("active");
      $("flightPrompt").classList.remove("active");
      $("scannerHint").textContent="Flight online. Hold Space to lift off · G to auto-land anywhere.";
      toast("RANGER CONTROL LINK — ENGINES WARMING");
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
        finishDisembark();
      }else{
        shipPhys.autoLanding=true;
        shipPhys.touchdownTimer=-1;
        shipPhys.boosting=false;
        shipPhys.braking=false;
        shipPhys.manualGear=true;
        shipPhys.autoLevel=true;
        toast("AUTO-LANDING SEQUENCE ENGAGED — [G] TO ABORT");
      }
    }
  }
  function firePlasmaCannons(){
    if(!shipRoot||shipPhys.fireCooldown>0)return;
    shipPhys.fireCooldown=0.2;
    const pitch=shipRoot.rotation.x,yaw=shipRoot.rotation.y;
    const fwd=new BABYLON.Vector3(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize();
    const right=new BABYLON.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    if(!materials.plasmaBolt){
      materials.plasmaBolt=new BABYLON.StandardMaterial("plasma-bolt-mat",scene);
      materials.plasmaBolt.emissiveColor=new BABYLON.Color3(0.35,0.95,1.0);
      materials.plasmaBolt.disableLighting=true;
    }
    const boltMat=materials.plasmaBolt;
    [-1.8,1.8].forEach(offset=>{
      const bolt=BABYLON.MeshBuilder.CreateCylinder("plasma-bolt",{height:2.4,diameter:0.22,tessellation:6},scene);
      bolt.material=boltMat;
      bolt.position.copyFrom(shipRoot.position.add(fwd.scale(5.4)).add(right.scale(offset)));
      bolt.position.y+=0.85;
      bolt.rotation.x=pitch+Math.PI/2;
      bolt.rotation.y=yaw;
      bolt.isPickable=false;
      plasmaBolts.push({mesh:bolt,vel:fwd.scale(130),life:2.0});
    });
  }
  function updatePlasmaBolts(dt){
    for(let i=plasmaBolts.length-1;i>=0;i--){
      const b=plasmaBolts[i];
      b.life-=dt;
      b.mesh.position.addInPlace(b.vel.scale(dt));
      let hit=false;
      for(const m of monsters){
        if(m.dead)continue;
        if(BABYLON.Vector3.Distance(b.mesh.position,monsterCenter(m))<m.radius+1.2){
          damageMonster(m,45,b.vel.normalizeToNew().scale(1400));
          spawnSpark(b.mesh.position,"#4ff0ff");hit=true;break;
        }
      }
      if(!hit)for(let j=resources.length-1;j>=0;j--){
        const r=resources[j];
        if(!r.metadata?.collectible||r.isDisposed())continue;
        if(BABYLON.Vector3.Distance(b.mesh.position,r.position)<3.6){
          mineDeposit(r,"MINERAL MINED BY SHIP CANNON — +3 FERRITE DUST");
          hit=true;break;
        }
      }
      if(hit||b.life<=0){b.mesh.dispose();plasmaBolts.splice(i,1);}
    }
  }
  function moveShip(dt){
    if(!state.flying||state.paused)return;
    if(shipPhys.fireCooldown>0)shipPhys.fireCooldown=Math.max(0,shipPhys.fireCooldown-dt);
    const gravFactor=parseFloat(currentPlanet.gravity)||0.82;
    const gNow=heightAt(shipRoot.position.x,shipRoot.position.z);
    const nNow=terrainNormalAt(shipRoot.position.x,shipRoot.position.z);
    const slopeAngle=Math.acos(Math.max(-1,Math.min(1,nNow.y)));
    let alt=Math.max(0,shipRoot.position.y-gNow);

    if(shipPhys.pulseTarget){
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
        const targetVy=distY>6?-8.5:distY>2.2?-3.8:-1.4;
        shipPhys.vel.y=BABYLON.Scalar.Lerp(shipPhys.vel.y,targetVy,Math.min(1,dt*4.5));
        shipRoot.position.addInPlace(shipPhys.vel.scale(dt));
        if(shipRoot.position.y<=flareY){
          shipRoot.position.y=flareY;
          shipPhys.vel.set(0,0,0);
          shipPhys.gearCompression=0.22;
          shipPhys.touchdownTimer=0.45;
          toast("TOUCHDOWN CONFIRMED — OPENING HATCH");
        }
      }else{
        shipRoot.position.y=flareY;
        shipPhys.vel.set(0,0,0);
        if(shipPhys.touchdownTimer<0)shipPhys.touchdownTimer=0.45;
        shipPhys.touchdownTimer-=dt;
        if(shipPhys.touchdownTimer<=0){
          finishDisembark();
          return;
        }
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
      if(shipPhys.autoLevel){
        shipRoot.rotation.x=Math.max(-0.85,Math.min(0.85,shipRoot.rotation.x+shipPhys.pitchVel*dt));
        const targetBank=-yawInput*0.42;
        shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z+shipPhys.rollVel*dt,targetBank,Math.min(1,dt*3.5));
        if(pitchInput===0)shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,0,Math.min(1,dt*1.8));
      }else{
        shipRoot.rotation.x+=shipPhys.pitchVel*dt;
        shipRoot.rotation.z+=shipPhys.rollVel*dt;
      }

      // Thrust, afterburner boost capacitor & airbrake
      const wantsBoost=!!(keys.ShiftLeft||keys.ShiftRight)&&!!keys.KeyW&&shipPhys.boostEnergy>2;
      shipPhys.boosting=wantsBoost;
      shipPhys.braking=!!keys.KeyX;
      if(shipPhys.boosting){
        shipPhys.boostEnergy=Math.max(0,shipPhys.boostEnergy-28*dt);
      }else{
        shipPhys.boostEnergy=Math.min(100,shipPhys.boostEnergy+16*dt);
      }

      const pitch=shipRoot.rotation.x,yaw=shipRoot.rotation.y;
      const forward=new BABYLON.Vector3(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).normalize();
      const thrustPower=shipPhys.boosting?68:36;
      if(keys.KeyW)shipPhys.vel.addInPlace(forward.scale(thrustPower*dt));
      if(keys.KeyS)shipPhys.vel.addInPlace(forward.scale(-24*dt));
      // Smooth extra rocket lift above ALT 45 M so climbing vertically to space feels brisk and exciting!
      const spaceLiftBoost=alt>45?1+Math.min(1.6,(alt-45)/140):1;
      if(keys.Space)shipPhys.vel.y+=(32*spaceLiftBoost)*dt/Math.max(0.65,gravFactor);
      if(keys.ControlLeft||keys.ControlRight)shipPhys.vel.y-=30*dt;

      // Gentle hover lift counters gravity automatically unless braking/descending
      if(!keys.ControlLeft&&!keys.ControlRight&&!keys.KeyS){
        shipPhys.vel.y+=Math.sin(time*1.8)*0.15*dt;
      }

      // Atmospheric drag (thins out in space!) & airbrake stabilizer
      const spaceDragT=Math.max(0,Math.min(1,(alt-75)/160));
      const baseDrag=BABYLON.Scalar.Lerp(0.92,0.28,spaceDragT);
      const drag=shipPhys.braking?Math.exp(-5.8*dt):Math.exp(-baseDrag*dt);
      shipPhys.vel.scaleInPlace(drag);
      if(shipPhys.braking){
        shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,0,Math.min(1,dt*4.5));
        shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z,0,Math.min(1,dt*4.5));
      }

      // Clamp max velocity (higher speed cap in upper orbit / space vacuum!)
      const maxSpeed=(shipPhys.boosting?88:52)+spaceDragT*42;
      const spdNow=shipPhys.vel.length();
      if(spdNow>maxSpeed)shipPhys.vel.scaleInPlace(maxSpeed/spdNow);
      state.flightSpeed=shipPhys.vel.length()/60;

      shipRoot.position.addInPlace(shipPhys.vel.scale(dt));

      // Keep ship within safe playable terrain perimeter (unless flying out to a distant star planet above ALT 120 M)
      if(alt<120){
        if(Math.abs(shipRoot.position.x)>FLIGHT_BOUND){shipRoot.position.x=Math.sign(shipRoot.position.x)*FLIGHT_BOUND;shipPhys.vel.x*=0.2;}
        if(Math.abs(shipRoot.position.z)>FLIGHT_BOUND){shipRoot.position.z=Math.sign(shipRoot.position.z)*FLIGHT_BOUND;shipPhys.vel.z*=0.2;}
      }

      // Terrain collision with gear compression & hard-impact feedback
      const groundY=heightAt(shipRoot.position.x,shipRoot.position.z);
      const minY=groundY+1.45;
      if(shipRoot.position.y<minY){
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
      }
    }

    const groundY=heightAt(shipRoot.position.x,shipRoot.position.z);
    alt=Math.max(0,shipRoot.position.y-groundY);
    const spd=shipPhys.vel.length();
    const vSpeed=shipPhys.vel.y;
    const yaw=shipRoot.rotation.y;
    updateGearAndGroundFX(dt,alt,groundY,vSpeed,slopeAngle);

    // Dynamic exhaust glow & flare
    shipExhaust.forEach((mesh,i)=>{
      const pulse=0.8+Math.sin(time*(shipPhys.boosting?32:18)+i)*0.22;
      const throttleScale=shipPhys.touchdownTimer>=0?0.25:0.55+Math.min(1.6,spd/26)+(shipPhys.boosting?0.9:0);
      mesh.scaling.set(0.75+(shipPhys.boosting?0.3:0),pulse*throttleScale*0.65,throttleScale*1.5);
      if(mesh.material){
        mesh.material.emissiveColor=shipPhys.boosting
          ?new BABYLON.Color3(0.45,0.95,1.0)
          :shipPhys.braking||shipPhys.autoLanding
            ?new BABYLON.Color3(0.95,0.48,0.22)
            :new BABYLON.Color3(0.1,0.65,0.72);
      }
    });

    // Update Flight Telemetry HUD
    const hdg=(((yaw*180/Math.PI)%360)+360)%360;
    const vsSign=vSpeed>=0?"+":"";
    const gearLabel=shipPhys.autoLanding?"AUTOLAND":shipPhys.gearDeploy>0.85?"GEAR":shipPhys.gearDeploy>0.1?"DEPLOY":"UP";
    $("flightSpeed").textContent=`${Math.round(spd*14)} KM/H`;
    $("flightAltitude").textContent=`ALT ${alt.toFixed(0)} M`;
    if($("flightVS"))$("flightVS").textContent=`${vsSign}${vSpeed.toFixed(1)} M/S`;
    if($("flightHeading"))$("flightHeading").textContent=`HDG ${String(Math.round(hdg)).padStart(3,"0")}°`;
    if($("boostBar"))$("boostBar").style.width=`${shipPhys.boostEnergy}%`;
    if($("flightMode"))$("flightMode").textContent=`${shipPhys.autoLevel?"STAB":"FREE"} · ${SHIP_CAM_NAMES[shipPhys.camMode]} · ${gearLabel}`;
    if($("miniVel"))$("miniVel").textContent=`${Math.round(spd*14)} KM/H`;
    if($("miniAlt"))$("miniAlt").textContent=`${alt.toFixed(0)} M`;
    if($("miniVS"))$("miniVS").textContent=`${vsSign}${vSpeed.toFixed(1)}`;
    if($("miniHdg"))$("miniHdg").textContent=`${String(Math.round(hdg)).padStart(3,"0")}°`;
    if($("miniBoost"))$("miniBoost").textContent=`${Math.round(shipPhys.boostEnergy)}%`;
    if($("miniMode"))$("miniMode").textContent=`${shipPhys.autoLevel?"STAB":"FREE"} · ${gearLabel}`;
    updateCockpitUI(spd,alt,vSpeed,hdg,gearLabel);
  }

  function movePlayer(dt){
    if(state.paused||state.dead)return;
    const forward = new BABYLON.Vector3(Math.sin(camState.yaw), 0, Math.cos(camState.yaw));
    const right = new BABYLON.Vector3(forward.z, 0, -forward.x);
    let move=BABYLON.Vector3.Zero();
    if(keys.KeyW||keys.ArrowUp)move.addInPlace(forward);
    if(keys.KeyS||keys.ArrowDown)move.subtractInPlace(forward);
    if(keys.KeyD||keys.ArrowRight)move.addInPlace(right);
    if(keys.KeyA||keys.ArrowLeft)move.subtractInPlace(right);
    if(move.lengthSquared()>0){
      move.normalize();const sprint=keys.ShiftLeft||keys.ShiftRight?1.7:1;
      const airControl=playerPhys.grounded?1:0.55;
      const step=state.playerSpeed*sprint*dt*60*airControl;
      const nextX = playerRoot.position.x + move.x * step;
      const nextZ = playerRoot.position.z + move.z * step;
      if (Number.isFinite(nextX) && Number.isFinite(nextZ)) {
        playerRoot.position.x = nextX;
        playerRoot.position.z = nextZ;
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
    // Vertical physics with this planet's gravity: jump height really differs per world
    const g=planetG();
    const ground=walkHeight(playerRoot.position.x,playerRoot.position.z);
    if(keys.Space&&playerPhys.grounded){playerPhys.vy=5.4;playerPhys.grounded=false;}
    playerPhys.vy-=g*dt;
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
  }
  function nearestTarget(){
    let all=[...resources.filter(o=>o.metadata?.kind!=="ship"),...flora,...fauna,...monsters.filter(m=>!m.dead).map(m=>m.root)];
    let best=null,dist=12;
    for(const o of all){if(o.isDisposed())continue;const d=BABYLON.Vector3.Distance(playerRoot.position,o.position);if(d<dist){dist=d;best=o;}}
    return best;
  }
  function updateTarget(){
    if(state.flying){state.target=null;$("interaction").classList.remove("active");$("scanInteraction").classList.remove("active");return;}
    state.target=nearestTarget();
    const t=state.target, collect=$("interaction"),scan=$("scanInteraction");
    const canCollect=!!t&&(t.metadata?.collectible||t.metadata?.harvestable);
    collect.classList.toggle("active",canCollect);
    if(canCollect)collect.querySelector("span").textContent=t.metadata.harvestable?"HARVEST CARBON":"COLLECT RESOURCE";
    scan.classList.toggle("active",!!t);
    $("scannerHint").textContent=t?`${t.metadata?.name||"Unknown"} detected. Press E to analyse.`:"Aim at a nearby lifeform or mineral and press E to analyse.";
    $("scannerState").textContent=t?"TARGET LOCK":"STANDBY";
  }
  function scanTarget(){
    const t=state.target;if(!t){toast("NO VALID TARGET IN RANGE");return;}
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
    const t=state.target;
    if(t&&t.metadata?.harvestable&&!t.isDisposed()){
      state.inventory["Carbon"]+=2;state.carbon+=2;state.stats.carbon+=2;
      t.dispose();flora=flora.filter(x=>x!==t);
      updateObjective();toast("+2 CARBON HARVESTED");updateTarget();return;
    }
    if(!t||!t.metadata?.collectible){toast("NO COLLECTIBLE RESOURCE IN RANGE");return;}
    mineDeposit(t,"+3 FERRITE DUST ACQUIRED");
  }
  function mineDeposit(t,msg){
    state.inventory["Ferrite Dust"]+=3;state.ferrite+=3;state.stats.ferrite+=3;
    t.dispose();resources=resources.filter(x=>x!==t);
    $("mineralCount").textContent=`${resources.filter(x=>x.metadata?.collectible).length} deposits nearby`;
    updateObjective();if(msg)toast(msg);
  }
  const DIRECTIVES=[
    {title:"THE QUIET<br>FRONTIER",text:"Survey the surface. Recover ferrite (F at mineral deposits) to restore your scanner relay.",goal:3,label:"FERRITE COLLECTED",value:()=>state.stats.ferrite},
    {title:"ORGANIC<br>RESERVES",text:"Harvest flora (F near plants) for carbon. Carbon feeds O₂ canisters and med injectors.",goal:4,label:"CARBON HARVESTED",value:()=>state.stats.carbon},
    {title:"HOSTILE<br>BIOME",text:"Predators emerge from the wilds. Eliminate 5 hostiles (RMB / T to fire).",goal:5,label:"HOSTILES ELIMINATED",value:()=>state.stats.kills},
    {title:"SYSTEM<br>SURVEYOR",text:"Fly the Ranger to every world of the Lysara system.",goal:3,label:"WORLDS VISITED",value:()=>state.visitedPlanets.size}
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
    updateWeapons(dt);
    updateCamera(dt);
    updateProjectiles(dt);
    updateMonsters(dt);
    updateSpawner(dt);
    updatePickups(dt);
    updateFX(dt);
    updateSurvival(dt);
    const shell=$("game-shell");
    shell.classList.toggle("flying",!!state.flying);
    shell.classList.toggle("cam-cockpit",!!state.flying&&shipPhys.camMode===1);
    shell.classList.toggle("fp-mode",!!camState.fpMode&&!state.flying);
    const pos=state.flying&&shipRoot?shipRoot.position:playerRoot.position;
    $("coords").textContent=`X ${pos.x>=0?"+":""}${pos.x.toFixed(1)} / Z ${pos.z>=0?"+":""}${pos.z.toFixed(1)}`;
    skyPlanets.forEach((sp,i)=>{sp.mesh.rotation.y+=dt*(0.03+i*0.012);});
    updateFlightBeacons(dt);
    updatePlasmaBolts(dt);
    updateWaypointFX(dt);
    updateSpaceTransition(dt);
    updateGPSBar();
    drawMinimap();
    if(!$("panelWrap").classList.contains("hidden")){
      if(openMapCanvasRef)drawSurfaceMap(openMapCanvasRef);
      if(openSystemCanvasRef)drawSystemMap(openSystemCanvasRef);
    }
    if(basinMat&&currentPlanet.basin==="lava"){
      const glow=0.72+Math.sin(time*1.6)*0.28;
      basinMat.emissiveColor.set(0.08*glow,0.015*glow,0);
      if(basinMat.emissiveTexture){basinMat.emissiveTexture.uOffset=(time*0.012)%1;basinMat.emissiveTexture.vOffset=(time*0.007)%1;}
    }
    fauna.forEach((o,i)=>{o.position.x+=Math.sin(time*.25+i)*dt*.08;o.position.z+=Math.cos(time*.2+i)*dt*.08;o.position.y=walkHeight(o.position.x,o.position.z);});
    targetScanTimer-=dt;
    if(!state.flying&&!state.dead&&targetScanTimer<=0){
      targetScanTimer=0.2; // ~5 Hz target/prompt refresh instead of every frame
      updateTarget();
      const nearShip=BABYLON.Vector3.Distance(playerRoot.position,shipRoot.position)<23;
      const fp=$("flightPrompt");
      fp.innerHTML=`<kbd>G</kbd> BOARD RANGER SURVEYOR`;
      fp.classList.toggle("active",nearShip);
    }
  }
  function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2300);}
  function togglePause(){state.paused=!state.paused;camState.dragging=false;$("pauseScreen").classList.toggle("hidden",!state.paused);}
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
      const shade=Math.max(0.45,Math.min(1.45,0.88+h*0.095));
      let r=base.r*255*shade,g=base.g*255*shade,b=base.b*255*shade;
      if(planet.basin==="lava"&&h<(planet.basinLevel??-10.5)){r=245;g=88+Math.sin(wx*0.08)*20;b=24;}
      else if(planet.basin==="ice"&&h<(planet.basinLevel??-9.5)){r=82;g=168;b=222;}
      const i=(py*size+px)*4;
      img.data[i]=Math.min(255,r);img.data[i+1]=Math.min(255,g);img.data[i+2]=Math.min(255,b);img.data[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    terrainMapCache.set(planet.id,c);
    return c;
  }
  function setWaypoint(x,z){
    const wx=Math.max(-MAP_HALF+4,Math.min(MAP_HALF-4,x));
    const wz=Math.max(-MAP_HALF+4,Math.min(MAP_HALF-4,z));
    waypoint={x:wx,z:wz};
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
    toast(`WAYPOINT SET — X ${Math.round(wx)} / Z ${Math.round(wz)}`);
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
      clearWaypoint(true);
      toast("WAYPOINT REACHED");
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
    atmoMat.alpha=Math.max(0,1-spaceT);
    if(atmoDome)atmoDome.isVisible=spaceT<0.94;
    // Keep sky domes centered around camera so space feels infinite
    if(spaceDome)spaceDome.position.copyFrom(camera.position);
    if(atmoDome)atmoDome.position.set(camera.position.x,0,camera.position.z);

    // Blend clearColor from planet horizon to pitch-black deep space
    const pc=BABYLON.Color3.FromHexString(currentPlanet.clearColor);
    const sc=new BABYLON.Color3(0.004,0.008,0.018);
    scene.clearColor=new BABYLON.Color4(
      BABYLON.Scalar.Lerp(pc.r,sc.r,spaceT),
      BABYLON.Scalar.Lerp(pc.g,sc.g,spaceT),
      BABYLON.Scalar.Lerp(pc.b,sc.b,spaceT),
      1
    );
    // Fade fog out to crystal-clear space vacuum
    scene.fogDensity=currentPlanet.fogDensity*(1-spaceT);
    // Brighten twinkling stars in space
    if(spaceStarMat)spaceStarMat.alpha=0.14+spaceT*0.86;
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
          ?"DEEP SPACE / LYSARA SYSTEM"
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
    if(waypoint)return {label:`WAYPOINT`,x:waypoint.x,z:waypoint.z,isPlanet:false,color:"#6ef2ff"};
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
    if($("gpsDist"))$("gpsDist").textContent=dist>=1000?`${(dist/100).toFixed(1)} KM`:`${Math.round(dist)} M`;
    if($("gpsHeading"))$("gpsHeading").textContent=`HDG ${String(Math.round(hdg)).padStart(3,"0")}°`;
  }
  function drawMinimap(){
    const c=$("minimapCanvas");if(!c||!playerRoot)return;
    const ctx=c.getContext("2d"),W=c.width,H=c.height,cx=W/2,cy=H/2,R=W/2-2;
    const pos=state.flying&&shipRoot?shipRoot.position:playerRoot.position;
    const yaw=state.flying&&shipRoot?shipRoot.rotation.y:camState.yaw;
    const range=state.flying?420:170;

    ctx.clearRect(0,0,W,H);
    ctx.save();
    ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.clip();

    // Tinted base
    ctx.fillStyle="#06141a";ctx.fillRect(0,0,W,H);

    // Draw terrain heatmap centered on player/ship (world north-up or heading-up)
    const tm=getTerrainMapCanvas(currentPlanet);
    const pxPerWorld=R/range;
    const rotAngle=yaw-Math.PI;
    ctx.save();
    ctx.translate(cx,cy);
    ctx.rotate(rotAngle); // heading-up radar aligned with forward!
    ctx.globalAlpha=0.52;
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

    const toRadar=(wx,wz,clamp=false)=>{
      const dx=wx-pos.x,dz=wz-pos.z;
      const cos=Math.cos(rotAngle),sin=Math.sin(rotAngle);
      let rx=(dx*cos-dz*sin)*pxPerWorld;
      let ry=(dx*sin+dz*cos)*pxPerWorld;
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
    // North indicator
    const [nx,ny]=toRadar(pos.x,pos.z-range*0.92,true);
    ctx.fillStyle="#9de6d3";ctx.font="bold 9px 'IBM Plex Mono'";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText("N",nx,ny);

    // Center heading arrow (player or ship)
    ctx.fillStyle="#ffffff";
    ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx+4.5,cy+5);ctx.lineTo(cx,cy+2.5);ctx.lineTo(cx-4.5,cy+5);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  function drawSurfaceMap(canvasEl){
    if(!canvasEl||!playerRoot)return;
    const ctx=canvasEl.getContext("2d"),W=canvasEl.width,H=canvasEl.height;
    const toPx=(wx,wz)=>[(wx/MAP_HALF+1)*0.5*W,(wz/MAP_HALF+1)*0.5*H];
    ctx.drawImage(getTerrainMapCanvas(currentPlanet),0,0,W,H);

    // Grid overlay
    ctx.strokeStyle="rgba(220,245,240,0.16)";ctx.lineWidth=1;
    [-2000,-1000,0,1000,2000].forEach(v=>{
      const [gx]=toPx(v,0);const [,gy]=toPx(0,v);
      ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,H);ctx.moveTo(0,gy);ctx.lineTo(W,gy);ctx.stroke();
    });
    // Compass labels
    ctx.fillStyle="rgba(235,250,246,0.8)";ctx.font="bold 11px 'IBM Plex Mono'";ctx.textAlign="center";
    ctx.fillText("N",W/2,14);ctx.fillText("S",W/2,H-6);ctx.fillText("W",10,H/2+4);ctx.fillText("E",W-10,H/2+4);

    // Flora
    ctx.fillStyle="rgba(160,235,165,0.8)";
    flora.forEach(o=>{if(o.isDisposed())return;const [x,y]=toPx(o.position.x,o.position.z);ctx.beginPath();ctx.arc(x,y,2.8,0,Math.PI*2);ctx.fill();});
    // Fauna
    ctx.fillStyle="#ffe0a8";
    fauna.forEach(o=>{if(o.isDisposed())return;const [x,y]=toPx(o.position.x,o.position.z);ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fill();});
    // Minerals
    ctx.fillStyle=currentPlanet.crystal;ctx.strokeStyle="#08161a";ctx.lineWidth=1;
    resources.forEach(o=>{
      if(!o.metadata?.collectible||o.isDisposed())return;
      const [x,y]=toPx(o.position.x,o.position.z);
      ctx.beginPath();ctx.moveTo(x,y-4.5);ctx.lineTo(x+4.5,y);ctx.lineTo(x,y+4.5);ctx.lineTo(x-4.5,y);ctx.closePath();ctx.fill();ctx.stroke();
    });
    // Ship
    if(shipRoot){
      const [sx,sy]=toPx(shipRoot.position.x,shipRoot.position.z);
      ctx.fillStyle="#ffd26a";ctx.strokeStyle="#081418";ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(sx,sy-7);ctx.lineTo(sx+6,sy+5);ctx.lineTo(sx-6,sy+5);ctx.closePath();ctx.fill();ctx.stroke();
    }
    // Waypoint
    if(waypoint){
      const [wx,wy]=toPx(waypoint.x,waypoint.z);
      ctx.strokeStyle="#6ef2ff";ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(wx,wy,8+Math.sin(time*5)*2,0,Math.PI*2);ctx.stroke();
      ctx.beginPath();ctx.moveTo(wx-10,wy);ctx.lineTo(wx+10,wy);ctx.moveTo(wx,wy-10);ctx.lineTo(wx,wy+10);ctx.stroke();
    }
    // Dashed GPS route line from player/ship to active waypoint or ship
    const activeGpsPos=state.flying&&shipRoot?shipRoot.position:playerRoot.position;
    const routeTarget=waypoint||(state.flying?null:shipRoot?{x:shipRoot.position.x,z:shipRoot.position.z}:null);
    if(routeTarget){
      const [ax,ay]=toPx(activeGpsPos.x,activeGpsPos.z);
      const [bx,by]=toPx(routeTarget.x,routeTarget.z);
      ctx.save();ctx.strokeStyle=waypoint?"#6ef2ff":"#ffd26a";ctx.lineWidth=1.8;ctx.setLineDash([5,4]);
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
      ctx.restore();
    }
    // Active player/ship position
    const pos=state.flying&&shipRoot?shipRoot.position:playerRoot.position;
    const yaw=state.flying&&shipRoot?shipRoot.rotation.y:camState.yaw;
    const [px,py]=toPx(pos.x,pos.z);
    ctx.save();ctx.translate(px,py);ctx.rotate(Math.PI-yaw);
    ctx.fillStyle="#ffffff";ctx.strokeStyle="#061216";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5.5,6);ctx.lineTo(0,3);ctx.lineTo(-5.5,6);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.restore();
  }
  function drawSystemMap(canvasEl){
    if(!canvasEl)return;
    const ctx=canvasEl.getContext("2d"),W=canvasEl.width,H=canvasEl.height,cx=W/2,cy=H/2;
    ctx.clearRect(0,0,W,H);
    // Background stars
    ctx.fillStyle="rgba(220,245,250,0.45)";
    for(let i=0;i<36;i++){const sx=((i*137.5)%W),sy=((i*93.7)%H);ctx.fillRect(sx,sy,1.4,1.4);}
    // Central Lysara star
    const sg=ctx.createRadialGradient(cx,cy,3,cx,cy,34);
    sg.addColorStop(0,"#fff7d6");sg.addColorStop(0.35,"#ffd27a");sg.addColorStop(1,"rgba(255,150,50,0)");
    ctx.fillStyle=sg;ctx.beginPath();ctx.arc(cx,cy,34,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#fff2c2";ctx.beginPath();ctx.arc(cx,cy,12,0,Math.PI*2);ctx.fill();
    const orbits=[
      {rx:86,ry:32,speed:0.24,offset:0.6,r:10,color:"#5ca88e"},
      {rx:148,ry:52,speed:0.16,offset:2.4,r:12,color:"#d96a3a"},
      {rx:212,ry:74,speed:0.11,offset:4.3,r:13,color:"#70b8f0",ring:true}
    ];
    canvasEl._planetNodes=[];
    const nodePos=[];
    orbits.forEach((o,i)=>{
      const p=PLANETS[i];
      ctx.strokeStyle=i===state.planetIndex?"rgba(155,235,215,0.5)":"rgba(180,220,215,0.18)";
      ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(cx,cy,o.rx,o.ry,0,0,Math.PI*2);ctx.stroke();
      const ang=o.offset+time*o.speed;
      const px=cx+Math.cos(ang)*o.rx,py=cy+Math.sin(ang)*o.ry;
      nodePos.push({x:px,y:py,r:o.r,index:i});
    });
    // Dashed GPS route line between current planet and GPS-selected planet
    const routeIdx=gpsPlanetIndex!==null&&gpsPlanetIndex!==state.planetIndex?gpsPlanetIndex:null;
    if(routeIdx!==null&&nodePos[state.planetIndex]&&nodePos[routeIdx]){
      const a=nodePos[state.planetIndex],b=nodePos[routeIdx];
      ctx.save();ctx.strokeStyle="#6ef2ff";ctx.lineWidth=1.8;ctx.setLineDash([5,4]);
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();
    }
    nodePos.forEach((np,i)=>{
      const o=orbits[i],p=PLANETS[i];
      if(o.ring){
        ctx.strokeStyle="rgba(165,220,255,0.65)";ctx.lineWidth=2;
        ctx.beginPath();ctx.ellipse(np.x,np.y,o.r*1.85,o.r*0.55,-0.35,0,Math.PI*2);ctx.stroke();
      }
      ctx.fillStyle=o.color;ctx.beginPath();ctx.arc(np.x,np.y,o.r,0,Math.PI*2);ctx.fill();
      if(i===state.planetIndex){
        ctx.strokeStyle="#9ff5dc";ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(np.x,np.y,o.r+5+Math.sin(time*4)*1.5,0,Math.PI*2);ctx.stroke();
      }else if(i===gpsPlanetIndex){
        ctx.strokeStyle="#6ef2ff";ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(np.x,np.y,o.r+5+Math.sin(time*5)*1.5,0,Math.PI*2);ctx.stroke();
      }
      const sp=skyPlanets.find(x=>x.planetIndex===i);
      const kmLabel=sp?` (${(sp.mesh.getAbsolutePosition().length()/100).toFixed(0)} KM)`:"";
      ctx.fillStyle="#e2f2ec";ctx.font="bold 9px 'IBM Plex Mono'";ctx.textAlign="center";
      ctx.fillText(p.name+kmLabel,np.x,np.y-o.r-8);
      canvasEl._planetNodes.push({x:np.x,y:np.y,r:o.r+12,index:i});
    });
  }
  function updateCockpitUI(spd,alt,vSpeed,hdg,gearLabel){
    if(shipPhys.camMode!==1)return;
    const elVel=$("cpVel"),elAlt=$("cpAlt"),elHdg=$("cpHdg"),elVS=$("cpVS"),elNeedle=$("cpVSNeedle");
    if(elVel)elVel.textContent=`${Math.round(spd*14)} KM/H`;
    if(elAlt)elAlt.textContent=`${alt.toFixed(0)} M`;
    if(elHdg)elHdg.textContent=`HDG ${String(Math.round(hdg)).padStart(3,"0")}°`;
    if(elVS)elVS.textContent=`${vSpeed>=0?"+":""}${vSpeed.toFixed(1)}`;
    if(elNeedle)elNeedle.style.bottom=`${clamp(50+vSpeed*1.6,6,94)}%`;
    if($("cpBoostBar"))$("cpBoostBar").style.width=`${shipPhys.boostEnergy}%`;
    if($("cpBoostPct"))$("cpBoostPct").textContent=`${Math.round(shipPhys.boostEnergy)}%`;
    if($("cpShieldBar"))$("cpShieldBar").style.width=`${shipPhys.shields}%`;
    if($("cpLifeBar"))$("cpLifeBar").style.width=`${state.oxygen}%`;
    if($("cpEngineBar"))$("cpEngineBar").style.width=`${clamp(35+spd*0.9+(shipPhys.boosting?25:0),20,100)}%`;

    // Overhead Attitude / Horizon sphere + Power Distribution pod + Sub-screens
    const pitchDeg=Math.round(-shipRoot.rotation.x*180/Math.PI);
    const rollDeg=Math.round(-shipRoot.rotation.z*180/Math.PI);
    if($("cpPitchDeg"))$("cpPitchDeg").textContent=`${pitchDeg>=0?"+":""}${pitchDeg}°`;
    if($("cpRollDeg"))$("cpRollDeg").textContent=`${rollDeg}°`;
    if($("cpHorizon"))$("cpHorizon").style.transform=`rotate(${rollDeg}deg) translateY(${clamp(pitchDeg*0.8,-22,22)}px)`;
    if($("cpPwrReac"))$("cpPwrReac").style.width=`${clamp(82+Math.sin(time*1.3)*8,60,100)}%`;
    if($("cpPwrThr"))$("cpPwrThr").style.width=`${clamp(28+spd*0.95+(shipPhys.boosting?35:0),20,100)}%`;
    if($("cpPwrSys"))$("cpPwrSys").style.width=`${clamp(70+state.oxygen*0.25,20,100)}%`;
    if($("cpPwrShd"))$("cpPwrShd").style.width=`${shipPhys.shields}%`;
    if($("cpSubO2"))$("cpSubO2").textContent=Math.round(state.oxygen);
    if($("cpSubTh"))$("cpSubTh").textContent=Math.round(state.thermal);
    if($("cpSubHp"))$("cpSubHp").textContent=Math.round(state.health);
    if($("cpSubGear"))$("cpSubGear").textContent=gearLabel;
    if($("cpSubMode"))$("cpSubMode").textContent=shipPhys.autoLevel?"STAB":"FREE";
    if($("cpSubPlanet"))$("cpSubPlanet").textContent=currentPlanet.name;

    // Compass ribbon text
    const dirs=["N","NE","E","SE","S","SW","W","NW"];
    const step=Math.round(hdg/45)%8;
    const tape=[];
    for(let k=-2;k<=2;k++)tape.push(dirs[(step+k+8)%8]);
    if($("cpCompassTape"))$("cpCompassTape").textContent=tape.join(" · · ");

    // GPS target screen
    const tgt=getActiveGPSTarget();
    if(tgt&&$("cpTarget")&&$("cpDist")){
      const pos=shipRoot.position;
      const d=tgt.isPlanet?Math.hypot(tgt.x-pos.x,(tgt.y||0)-pos.y,tgt.z-pos.z):Math.hypot(tgt.x-pos.x,tgt.z-pos.z);
      $("cpTarget").textContent=tgt.label;
      $("cpDist").textContent=d>=1000?`${(d/100).toFixed(1)} KM`:`${Math.round(d)} M`;
    }

    // Animated steering yoke (rotates with yaw/roll, dips/lifts with pitch)
    const yoke=$("cpYoke");
    if(yoke){
      const rollDeg=clamp(-shipRoot.rotation.z*58-shipPhys.yawVel*22,-42,42);
      const pitchPx=clamp(shipRoot.rotation.x*26,-16,18);
      yoke.style.transform=`translateY(${pitchPx.toFixed(1)}px) rotate(${rollDeg.toFixed(1)}deg)`;
    }
    // Animated throttle lever (slides forward on W/boost, pulls back on S/brake)
    const th=$("cpThrottle");
    if(th){
      const thr=shipPhys.braking?14:keys.KeyS?22:clamp(36+(spd/78)*50+(shipPhys.boosting?12:0),18,86);
      th.style.bottom=`${thr.toFixed(1)}%`;
    }
    // Subtle inertia sway on the whole cockpit rig
    const rig=$("cpRig");
    if(rig){
      const sx=clamp(-shipPhys.yawVel*6,-10,10);
      const sy=clamp(-vSpeed*0.25,-8,8)+(camShake>0.01?(Math.random()-.5)*camShake*22:0);
      rig.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;
    }
    // Live LED states on clickable cockpit buttons
    if($("cpBtnGear"))$("cpBtnGear").classList.toggle("active",shipPhys.gearDeploy>0.5);
    if($("cpBtnStab"))$("cpBtnStab").classList.toggle("active",shipPhys.autoLevel);
    if($("cpBtnLand"))$("cpBtnLand").classList.toggle("active",shipPhys.autoLanding);

    // Center MFD live heading-up radar
    const rc=$("cockpitRadar");
    if(rc&&shipRoot){
      const ctx=rc.getContext("2d"),W=rc.width,H=rc.height,cx=W/2,cy=H*0.56,rx=W*0.45,ry=H*0.4;
      const pos=shipRoot.position,yaw=shipRoot.rotation.y,range=520;
      ctx.clearRect(0,0,W,H);
      ctx.strokeStyle="rgba(180,198,194,0.28)";ctx.lineWidth=1;
      [0.35,0.7,1].forEach(k=>{ctx.beginPath();ctx.ellipse(cx,cy,rx*k,ry*k,0,0,Math.PI*2);ctx.stroke();});
      ctx.beginPath();ctx.moveTo(cx-rx,cy);ctx.lineTo(cx+rx,cy);ctx.moveTo(cx,cy-ry);ctx.lineTo(cx,cy+ry);ctx.stroke();
      // Sweep ray
      const sa=(time*1.6)%(Math.PI*2);
      ctx.strokeStyle="rgba(220,232,228,0.4)";ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(sa)*rx,cy+Math.sin(sa)*ry);ctx.stroke();
      const rot=yaw-Math.PI,cos=Math.cos(rot),sin=Math.sin(rot);
      const mapPt=(wx,wz,clampEdge=false)=>{
        const dx=wx-pos.x,dz=wz-pos.z;
        let px=(dx*cos-dz*sin)/range,py=(dx*sin+dz*cos)/range;
        const d=Math.hypot(px,py);
        if(clampEdge&&d>0.94){px=px/d*0.94;py=py/d*0.94;}
        return [cx+px*rx,cy+py*ry,d<=1];
      };
      // Minerals
      ctx.fillStyle="#cfd9d6";
      resources.forEach(o=>{if(!o.metadata?.collectible||o.isDisposed())return;const [x,y,ok]=mapPt(o.position.x,o.position.z);if(ok)ctx.fillRect(x-1.5,y-1.5,3,3);});
      // Active GPS route line (warm dashed amber matching the industrial theme)
      if(tgt){
        const [gx,gy]=mapPt(tgt.x,tgt.z,true);
        ctx.save();ctx.strokeStyle="#e09b4e";ctx.setLineDash([4,3]);ctx.lineWidth=1.5;
        ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(gx,gy);ctx.stroke();ctx.restore();
        ctx.fillStyle="#e0703b";ctx.beginPath();ctx.arc(gx,gy,3.8,0,Math.PI*2);ctx.fill();
      }
      // Ship triangle
      ctx.fillStyle="#f0f5f3";
      ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx+5,cy+5);ctx.lineTo(cx,cy+2.5);ctx.lineTo(cx-5,cy+5);ctx.closePath();ctx.fill();
    }
  }
  if($("cpBtnGear"))$("cpBtnGear").addEventListener("click",()=>{shipPhys.manualGear=!shipPhys.manualGear;toast(shipPhys.manualGear?"LANDING GEAR DEPLOYED":"LANDING GEAR AUTO / RETRACT");});
  if($("cpBtnStab"))$("cpBtnStab").addEventListener("click",()=>{shipPhys.autoLevel=!shipPhys.autoLevel;toast(shipPhys.autoLevel?"AUTO-LEVEL STABILIZER ON":"FREE STUNT FLIGHT MODE");});
  if($("cpBtnLand"))$("cpBtnLand").addEventListener("click",()=>{if(state.flying)toggleFlight();});
  if($("cpBtnFire"))$("cpBtnFire").addEventListener("click",()=>{if(state.flying)firePlasmaCannons();});
  if($("cpBtnMap"))$("cpBtnMap").addEventListener("click",()=>openPanel("map","surface"));
  if($("cpBtnCam"))$("cpBtnCam").addEventListener("click",()=>{shipPhys.camMode=(shipPhys.camMode+1)%SHIP_CAM_NAMES.length;toast(`FLIGHT CAMERA — ${SHIP_CAM_NAMES[shipPhys.camMode]}`);});
  function openPanel(type, mapTab=null){
    const wrap=$("panelWrap"),modal=$("modalContent");wrap.classList.remove("hidden");
    openMapCanvasRef=null;openSystemCanvasRef=null;
    if(type==="map"&&mapTab)activeMapTab=mapTab;
    let html=`<button class="modal-close" id="closeModal">CLOSE ✕</button>`;
    if(type==="inventory"){
      html+=`<div class="eyebrow">EXOSUIT STORAGE / 24 SLOTS</div><h2>INVENTORY</h2><p class="sub">Field supplies and recovered materials. Items are stored locally for this expedition.</p>`;
      Object.entries(state.inventory).forEach(([name,count])=>html+=`<div class="modal-row"><div>${name}<small>${ITEM_INFO[name]||""}</small></div><div class="row-actions"><b>× ${count}</b>${CONSUMABLES[name]?`<button data-use="${name}" ${count<=0?"disabled":""}>USE</button>`:""}</div></div>`);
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
    }else{
      html+=`<div class="eyebrow">CARTOGRAPHY / NAVIGATION</div><h2>${activeMapTab==="surface"?`${currentPlanet.name} SURFACE MAP`:"LYSARA SYSTEM"}</h2>
      <div class="map-tabs"><button id="tabSurface" class="${activeMapTab==="surface"?"active":""}">SURFACE MAP</button><button id="tabSystem" class="${activeMapTab==="system"?"active":""}">SYSTEM MAP</button></div>`;
      if(activeMapTab==="surface"){
        const dist=waypoint?Math.hypot((state.flying&&shipRoot?shipRoot.position.x:playerRoot.position.x)-waypoint.x,(state.flying&&shipRoot?shipRoot.position.z:playerRoot.position.z)-waypoint.z):0;
        html+=`<div class="surface-map-wrap">
          <canvas id="surfaceMapCanvas" class="surface-map-canvas" width="320" height="320"></canvas>
          <div class="map-legend">
            <span><i style="background:#fff"></i>YOU</span>
            <span><i style="background:#ffd26a"></i>SHIP</span>
            <span><i style="background:${currentPlanet.crystal}"></i>MINERAL</span>
            <span><i style="background:#a0eba5"></i>FLORA</span>
            <span><i style="background:#ffe0a8"></i>FAUNA</span>
            <span><i style="background:#6ef2ff"></i>WAYPOINT</span>
          </div>
          <div class="map-actions">
            <span>${waypoint?`WP: X ${Math.round(waypoint.x)} / Z ${Math.round(waypoint.z)} (${Math.round(dist)}M)`:"Click map to drop a 3D GPS waypoint"}</span>
            <button id="gpsShipBtn">GPS → SHIP</button>
            <button id="tpWaypointBtn" ${waypoint?"":"disabled"}>TRAVEL</button>
            <button id="clearWaypointBtn" ${waypoint?"":"disabled"}>CLEAR</button>
          </div>
        </div>`;
      }else{
        html+=`<canvas id="systemMapCanvas" class="system-map-canvas" width="520" height="190"></canvas>
        <p class="sub" style="margin-top:0">Planets are far apart across deep space. Use <b>SET GPS</b> + fly / <b>[H] PULSE DRIVE</b> for real travel, or <b>WARP</b> instantly.</p>`;
        PLANETS.forEach((p,i)=>{
          const isCurrent=i===state.planetIndex;
          const isGps=i===gpsPlanetIndex;
          const sp=skyPlanets.find(x=>x.planetIndex===i);
          const distKm=sp?`${(sp.mesh.getAbsolutePosition().length()/100).toFixed(1)} KM AWAY`:"CURRENT ORBIT";
          html+=`<div class="modal-row planet-row"><div class="planet-row-info"><div class="planet-thumb" style="background-image:url('${p.planetTex}')"></div><div>${p.name}${state.visitedPlanets.has(p.id)?` <span style="color:var(--mint);font-size:8px">• VISITED</span>`:""}<small>${p.type} • ${p.gravity} • ${distKm}</small><small>${p.desc}</small></div></div>${isCurrent?`<span class="planet-badge">CURRENT</span>`:`<div class="planet-btns"><button class="gps-set ${isGps?"active":""}" data-gps="${i}">${isGps?"GPS LOCKED":"SET GPS"}</button><button data-warp="${i}">WARP</button></div>`}</div>`;
        });
      }
    }
    modal.innerHTML=html;
    $("closeModal").onclick=()=>{wrap.classList.add("hidden");openMapCanvasRef=null;openSystemCanvasRef=null;};
    const tabS=$("tabSurface");if(tabS)tabS.onclick=()=>openPanel("map","surface");
    const tabSys=$("tabSystem");if(tabSys)tabSys.onclick=()=>openPanel("map","system");
    const sm=$("surfaceMapCanvas");
    if(sm){
      openMapCanvasRef=sm;
      drawSurfaceMap(sm);
      sm.onclick=(e)=>{
        const rect=sm.getBoundingClientRect();
        const wx=((e.clientX-rect.left)/rect.width*2-1)*MAP_HALF;
        const wz=((e.clientY-rect.top)/rect.height*2-1)*MAP_HALF;
        setWaypoint(wx,wz);
        openPanel("map","surface");
      };
    }
    const tp=$("tpWaypointBtn");
    if(tp)tp.onclick=()=>{
      if(!waypoint)return;
      const gY=heightAt(waypoint.x,waypoint.z);
      if(state.flying&&shipRoot){shipRoot.position.set(waypoint.x,gY+14,waypoint.z);shipPhys.vel.set(0,0,0);}
      else{playerRoot.position.set(waypoint.x,gY,waypoint.z);}
      updateCamera(0);
      wrap.classList.add("hidden");openMapCanvasRef=null;
      toast("ARRIVED AT WAYPOINT");
      clearWaypoint(true);
    };
    const clr=$("clearWaypointBtn");if(clr)clr.onclick=()=>{clearWaypoint();openPanel("map","surface");};
    const gpsShip=$("gpsShipBtn");if(gpsShip)gpsShip.onclick=()=>{if(shipRoot){setWaypoint(shipRoot.position.x,shipRoot.position.z);openPanel("map","surface");}};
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
        if(hit&&hit.index!==state.planetIndex){wrap.classList.add("hidden");openSystemCanvasRef=null;loadPlanet(hit.index);}
      };
    }
    modal.querySelectorAll("[data-warp]").forEach(btn=>btn.onclick=()=>{const idx=Number(btn.dataset.warp);wrap.classList.add("hidden");openSystemCanvasRef=null;loadPlanet(idx);});
    modal.querySelectorAll("[data-craft]").forEach(btn=>btn.onclick=()=>{craft(Number(btn.dataset.craft));openPanel("craft");});
    modal.querySelectorAll("[data-use]").forEach(btn=>btn.onclick=()=>{useItem(btn.dataset.use);openPanel("inventory");});
    modal.querySelectorAll("[data-rename]").forEach(btn=>btn.onclick=()=>{const d=state.discoveries[Number(btn.dataset.rename)];$("renameInput").value=d.customName;$("renameInput").dataset.index=btn.dataset.rename;});
    const save=$("saveName");if(save)save.onclick=()=>{const input=$("renameInput"),idx=Number(input.dataset.index);if(!input.value.trim()||!Number.isInteger(idx)||!state.discoveries[idx]){toast("SELECT A DISCOVERY AND ENTER A NAME");return;}state.discoveries[idx].customName=input.value.trim();toast("DISCOVERY NAME UPDATED");openPanel("discoveries");};
  }
  $("panelWrap").addEventListener("click",e=>{if(e.target===$("panelWrap")){$("panelWrap").classList.add("hidden");openMapCanvasRef=null;openSystemCanvasRef=null;}});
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
       TODO 5  Update README controls (1-3, R, RMB/T, Z/X/V, U).
     ====================================================================== */
  const V3=BABYLON.Vector3;
  const planetG=()=>(parseFloat(currentPlanet.gravity)||1)*G0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // Three futuristic weapons (CC0 Quaternius Sci-Fi Guns models). Projectiles are simulated with
  // planet gravity, drag, terrain bounces with restitution/friction and momentum transfer on hit.
  const WEAPONS=[
    {id:"pulse",name:"VX-9 PULSE RIFLE",short:"PULSE RIFLE",url:GUN_BASE+"AR_1.glb",length:0.8,flip:false,
     mag:30,cellsPerRound:1,fireRate:0.095,auto:true,speed:150,gravityScale:0.12,drag:0,damage:13,impulse:240,spread:0.010,
     size:0.12,life:2.2,recoil:0.012,kick:0.25,reload:1.4,color:"#4ff0ff",
     fpScale:0.78,fpOffset:{x:0.27,y:-0.20,z:0.82,rx:0,ry:-0.05,rz:0}},
    {id:"plasma",name:"HX-3 PLASMA LAUNCHER",short:"PLASMA LAUNCHER",url:GUN_BASE+"Grenade_1.glb",length:0.85,flip:false,
     mag:5,cellsPerRound:4,fireRate:0.75,auto:false,speed:30,gravityScale:1,drag:0.12,damage:85,blastRadius:8,impulse:2600,
     bounce:0.42,fuse:2.6,spread:0.004,size:0.3,life:7,recoil:0.05,kick:1.6,reload:2.3,color:"#ff8a2a",
     fpScale:0.80,fpOffset:{x:0.29,y:-0.21,z:0.82,rx:0.02,ry:-0.06,rz:0}},
    {id:"rail",name:"RL-1 RAIL LANCE",short:"RAIL LANCE",url:GUN_BASE+"Sniper_1.glb",length:1.15,flip:false,
     mag:4,cellsPerRound:6,fireRate:1.05,auto:false,speed:360,gravityScale:1,drag:0,damage:110,impulse:2400,pierce:3,
     spread:0,size:0.09,life:1.4,recoil:0.09,kick:3,reload:2.6,color:"#c27bff",
     fpScale:0.74,fpOffset:{x:0.26,y:-0.19,z:0.98,rx:0,ry:-0.03,rz:0}}
  ];
  const GRIP={x:0,y:0.08,z:0.03,rx:Math.PI/2,ry:0,rz:0}; // gun pose relative to the explorer's right hand (metres / radians)
  const weaponState={index:0,ammo:WEAPONS.map(w=>w.mag),cooldown:0,reloading:0,recoil:0,latched:false,mouseTrigger:false,
    aimHold:0,mount:null,guns:[],flashT:0,gripScale:1,hudKey:""};
  const playerPhys={vy:0,grounded:true,knock:new V3(),sprinting:false};
  const aimDir=new V3(0,0,1),aimOrigin=new V3();
  let camShake=0,spawnTimer=14,hudHidden=false,damageFlash=0;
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
    ws.index=i;ws.reloading=0;ws.cooldown=0.25;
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
    const o=aimOrigin,d=aimDir;let best=420;
    for(const m of monsters){
      if(m.dead)continue;
      const oc=monsterCenter(m).subtract(o),t=V3.Dot(oc,d);
      if(t<0||t>best)continue;
      if(oc.subtract(d.scale(t)).length()<m.radius*1.1)best=t;
    }
    for(let t=camState.fpMode?1.2:camState.radius;t<best;t+=2){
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
    if(camState.fpMode&&g.fpMuzzle){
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
    if(w.spread){dir.x+=(Math.random()-.5)*2*w.spread;dir.y+=(Math.random()-.5)*2*w.spread;dir.z+=(Math.random()-.5)*2*w.spread;dir.normalize();}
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
    const canFire=!state.flying&&!state.dead&&$("panelWrap").classList.contains("hidden");
    const trigger=canFire&&(ws.mouseTrigger||keys.KeyT);
    if(trigger){if(w.auto||!ws.latched)tryFire();ws.latched=true;ws.aimHold=Math.max(ws.aimHold,0.3);}
    else ws.latched=false;
    updateWeaponHUD();
  }
  function updateWeaponHUD(){
    const ws=weaponState,w=WEAPONS[ws.index],ammo=ws.ammo[ws.index],cells=state.inventory["Energy Cells"];
    const key=`${ws.index}|${ammo}|${cells}|${ws.reloading>0}`;
    if(key===ws.hudKey)return;ws.hudKey=key;
    $("weaponName").textContent=w.short;
    $("ammoMag").textContent=ws.reloading>0?"RELOADING":`${ammo} / ${w.mag}`;
    $("ammoReserve").textContent=`${cells} CELLS`;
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
      for(const m of monsters){
        if(m.dead||p.hits.has(m))continue;
        const hit=segClosest(p.pos,next,monsterCenter(m));
        if(hit.d<m.radius+w.size){
          if(w.blastRadius){explodeAt=hit.p;done=true;break;}
          p.hits.add(m);
          const dir=p.vel.normalizeToNew();if(w.id==="rail")dir.y+=0.25;
          damageMonster(m,w.damage,dir.scale(w.impulse));
          spawnSpark(hit.p,w.color,w.id==="rail"?1.4:0.7);
          if(!w.pierce||p.hits.size>=w.pierce){done=true;break;}
        }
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
  function spawnSpark(pos,color,size=0.6){
    const m=sparkBase.clone("spark");m.isVisible=true;m.position.copyFrom(pos);
    const mt=new BABYLON.StandardMaterial("spark-mat",scene);
    mt.emissiveColor=BABYLON.Color3.FromHexString(color);mt.disableLighting=true;m.material=mt;
    fxItems.push({type:"burst",mesh:m,mat:mt,t:0,dur:0.18,from:size*0.3,to:size,alpha:0.9});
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
        damageMonster(m,w.damage*(0.35+0.65*f),dir.scale(w.impulse*f));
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
    const m=sparkBase.clone("dust");m.isVisible=true;m.position.copyFrom(pos);
    const mt=new BABYLON.StandardMaterial("dust-mat",scene);mt.emissiveColor=BABYLON.Color3.FromHexString(color||currentPlanet.rock);mt.disableLighting=true;m.material=mt;
    fxItems.push({type:"burst",mesh:m,mat:mt,t:0,dur:0.7,from:0.6,to:3.2,alpha:0.45});
  }
  function updateFX(dt){
    const g=planetG();
    for(let i=fxItems.length-1;i>=0;i--){
      const f=fxItems[i];let dead=false;
      if(f.type==="burst"){
        f.t+=dt;const k=Math.min(1,f.t/f.dur);
        f.mesh.scaling.setAll(f.from+(f.to-f.from)*(1-(1-k)*(1-k)));
        f.mat.alpha=f.alpha*(1-k);dead=k>=1;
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
    if(m.dead)return;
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
      if(m.aggro){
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
      r.x=clamp(r.x,-MAP_HALF+30,MAP_HALF-30);r.z=clamp(r.z,-MAP_HALF+30,MAP_HALF-30);
      const hs=Math.hypot(m.vel.x,m.vel.z);
      if(!m.aggro&&hs>0.3)faceYaw(m,Math.atan2(m.vel.x,m.vel.z),dt*4);
      if(m.animLock<=0&&(m.grounded||flyer))playMonsterAnim(m,hs>cfg.speed*0.55?"run":hs>0.4?"walk":"idle");
      if(dist>340&&!m.aggro){disposeMonster(m);monsters.splice(i,1);}
    }
  }
  function updateSpawner(dt){
    if(state.flying||state.dead)return;
    spawnTimer-=dt;if(spawnTimer>0)return;
    spawnTimer=4+Math.random()*6;
    const p=playerRoot.position,fromHome=Math.hypot(p.x,p.z);
    const cap=Math.min(11,4+Math.floor(fromHome/500)); // the wilds get more dangerous the farther you roam
    if(monsters.filter(m=>!m.dead).length>=cap)return;
    const list=currentPlanet.monsters;
    const cfg=Math.random()<0.35?list[1]:list[0];
    for(let tries=0;tries<10;tries++){
      const a=Math.random()*Math.PI*2,rr=70+Math.random()*70;
      const x=p.x+Math.cos(a)*rr,z=p.z+Math.sin(a)*rr;
      if(Math.abs(x)>MAP_HALF-60||Math.abs(z)>MAP_HALF-60)continue;
      if(Math.hypot(x,z)<55)continue; // landing zone stays safe
      if(shipRoot&&Math.hypot(x-shipRoot.position.x,z-shipRoot.position.z)<45)continue;
      if(currentPlanet.basin==="lava"&&heightAt(x,z)<(currentPlanet.basinLevel??-10.5)+0.5)continue;
      spawnMonster(cfg,x,z);break;
    }
  }

  /* ---------- loot pickups ---------- */
  function spawnPickup(type,pos){
    if(!pickupMats){
      pickupMats={
        "Bio-Gel":mat("pickup-gel","#66ff9a","#22c45a",0.3),
        "Energy Cells":mat("pickup-cells","#5ff2ff","#1aa6c4",0.3)
      };
    }
    const mesh=type==="Bio-Gel"
      ?BABYLON.MeshBuilder.CreateSphere("pickup",{diameter:0.45,segments:8},scene)
      :BABYLON.MeshBuilder.CreateBox("pickup",{width:0.3,height:0.42,depth:0.3},scene);
    mesh.material=pickupMats[type];mesh.parent=worldRoot;mesh.isPickable=false;mesh.position.copyFrom(pos);
    pickups.push({type,mesh,vel:new V3((Math.random()-.5)*4,5+Math.random()*3,(Math.random()-.5)*4),life:90,
      amount:type==="Bio-Gel"?1:12});
  }
  function updatePickups(dt){
    const g=planetG(),pp=playerRoot.position.add(new V3(0,0.9,0));
    for(let i=pickups.length-1;i>=0;i--){
      const k=pickups[i],m=k.mesh;
      k.life-=dt;
      const d=V3.Distance(m.position,pp);
      if(!state.flying&&!state.dead&&d<6){
        m.position.addInPlace(pp.subtract(m.position).normalize().scale(Math.min(d,14*dt))); // suit magnet
      }else{
        k.vel.y-=g*dt;m.position.addInPlace(k.vel.scale(dt));
        const gy=walkHeight(m.position.x,m.position.z)+0.25;
        if(m.position.y<gy){m.position.y=gy;k.vel.y=k.vel.y<-1?-k.vel.y*0.45:0;k.vel.x*=0.7;k.vel.z*=0.7;}
      }
      m.rotation.y+=dt*2.2;
      if(!state.flying&&!state.dead&&d<1.4){
        state.inventory[k.type]=(state.inventory[k.type]||0)+k.amount;
        toast(`+${k.amount} ${k.type.toUpperCase()}`);
        m.dispose();pickups.splice(i,1);continue;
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
    state.inventory[r.out]=(state.inventory[r.out]||0)+r.qty;
    toast(`${r.out.toUpperCase()} ×${r.qty} FABRICATED`);
  }
  function useItem(name){
    if(state.dead||state.flying)return;
    if((state.inventory[name]||0)<=0){toast(`NO ${name.toUpperCase()} — FABRICATE IN CRAFTING (C)`);return;}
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
    state.dead=true;state.deathTimer=5;weaponState.mouseTrigger=false;
    $("deathCause").textContent=cause||"SUIT FAILURE";
    $("deathScreen").classList.remove("hidden");
    setPlayerAnim("idle",true);
    ["Ferrite Dust","Carbon","Bio-Gel"].forEach(k=>{state.inventory[k]=Math.floor(state.inventory[k]/2);});
    state.ferrite=state.inventory["Ferrite Dust"];
    state.carbon=state.inventory["Carbon"];
  }
  function findSafeRespawnNear(cx,cz,baseYaw){
    const isLava=(x,z)=>currentPlanet.basin==="lava"&&walkHeight(x,z)<(currentPlanet.basinLevel??-10.5)+0.5;
    for(const r of [5.5,9,14,22]){
      for(let k=0;k<8;k++){
        const a=baseYaw+k*Math.PI/4;
        const tx=clamp(cx+Math.cos(a)*r,-MAP_HALF+30,MAP_HALF-30);
        const tz=clamp(cz-Math.sin(a)*r,-MAP_HALF+30,MAP_HALF-30);
        if(!isLava(tx,tz))return {x:tx,z:tz,movedToOrigin:false};
      }
    }
    return {x:0,z:0,movedToOrigin:true};
  }
  function respawn(){
    state.dead=false;state.health=70;state.oxygen=85;state.thermal=85;state.lastDamageTime=time;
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
      ?"EXOSUIT REBOOTED AT SAFE LANDING ZONE (LAVA HAZARD AVOIDED)"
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
    const nearShip=!inShip&&shipRoot&&V3.Distance(playerRoot.position,shipRoot.position)<14;
    const cycle=0.7+0.6*Math.max(0,Math.sin(time*0.05)); // day/night swing of the thermal load
    if(inShip||nearShip){
      const k=inShip?1:0.45; // life-support tether near the ship
      state.oxygen=Math.min(100,state.oxygen+18*k*dt);state.thermal=Math.min(100,state.thermal+14*k*dt);
    }else{
      state.oxygen=Math.max(0,state.oxygen-sv.o2Drain*(playerPhys.sprinting?1.9:1)*dt);
      state.thermal=Math.max(0,state.thermal-sv.thermalDrain*cycle*dt);
    }
    let hazard=null;
    if(!inShip){
      if(currentPlanet.basin==="lava"&&playerRoot.position.y<(currentPlanet.basinLevel??-10.5)+0.15){
        damagePlayer(24*dt,"MOLTEN LAVA",true);state.thermal=Math.max(0,state.thermal-30*dt);hazard="LAVA";
      }
      if(state.oxygen<=0){damagePlayer(4*dt,"ASPHYXIATION",true);hazard="O₂ DEPLETED";}
      if(state.thermal<=0){damagePlayer(3*dt,sv.hazard==="COLD"?"HYPOTHERMIA":"HEATSTROKE",true);hazard=sv.hazard==="COLD"?"FREEZING":"OVERHEATING";}
    }
    if(state.oxygen>25&&state.thermal>25&&time-state.lastDamageTime>6&&state.health<100){
      state.health=Math.min(100,state.health+(inShip||nearShip?3:0.7)*dt);
    }
    if(!inShip){
      warnOnce("o2",state.oxygen<30,"OXYGEN LOW — RETURN TO THE RANGER OR USE AN O₂ CANISTER [X]");
      warnOnce("th",state.thermal<30,`${sv.hazard==="COLD"?"SUIT FREEZING":"SUIT OVERHEATING"} — RETURN TO THE RANGER OR USE THERMAL GEL [V]`);
      warnOnce("hp",state.health<30,"VITALS CRITICAL — USE A MED INJECTOR [Z]");
    }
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
  function hitMarker(){
    const c=document.querySelector(".crosshair");if(!c)return;
    c.classList.add("hit");clearTimeout(hitMarker.t);hitMarker.t=setTimeout(()=>c.classList.remove("hit"),120);
  }
  function toggleHud(){
    hudHidden=!hudHidden;
    $("game-shell").classList.toggle("hud-hidden",hudHidden);
    toast(hudHidden?"HUD HIDDEN — PRESS U TO RESTORE":"HUD RESTORED");
  }
  // Combat input: hold right mouse button (or T) to fire
  canvas.addEventListener("pointerdown",e=>{if(e.button===2&&!state.paused)weaponState.mouseTrigger=true;});
  window.addEventListener("pointerup",e=>{if(e.button===2)weaponState.mouseTrigger=false;});
  window.addEventListener("blur",()=>{weaponState.mouseTrigger=false;Object.keys(keys).forEach(k=>keys[k]=false);});
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  window.addEventListener("keydown",e=>{
    if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"))return;
    if(e.repeat)return;
    if(e.code==="KeyU"){toggleHud();return;}
    if(state.flying||state.dead||state.paused)return;
    if(e.code==="Digit1")selectWeapon(0);
    if(e.code==="Digit2")selectWeapon(1);
    if(e.code==="Digit3")selectWeapon(2);
    if(e.code==="KeyR")startReload();
    if(e.code==="KeyZ")useItem("Med Injector");
    if(e.code==="KeyX")useItem("O₂ Canister");
    if(e.code==="KeyV")useItem("Thermal Gel");
  });
  if(location.search.includes("debug"))window.__echo={state,weaponState,GRIP,applyGrip,monsters,spawnMonster,PLANETS,
    get currentPlanet(){return currentPlanet;},get playerRoot(){return playerRoot;},get shipRoot(){return shipRoot;},camState,keys,
    loadPlanet,selectWeapon,heightAt,explode,WEAPONS,get scene(){return scene;}};

  makeScene();
  updateObjective();
  engine.runRenderLoop(()=>{if(scene)scene.render();});
  window.addEventListener("resize",()=>engine.resize());
  setTimeout(()=>{$("bootScreen").classList.add("done");setTimeout(()=>$("bootScreen").remove(),900);toast("LANDING COMPLETE — SURVEY THE SURFACE");},1900);
})();