(() => {
  "use strict";
  const canvas = document.getElementById("renderCanvas");
  const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, adaptToDeviceRatio: true });
  const $ = (id) => document.getElementById(id);
  const NATURE_BASE = "https://cdn.jsdelivr.net/gh/trebeljahr/quaternius-showcase@e47a86cdc6a7c57ea8c8e515602953da2e24c50e/public/glb/nature_pack/";
  const TEX_BASE = "https://cdn.jsdelivr.net/gh/themrboyd/solar-system-threejs@d3a8583af9915037c7de45d30ea1bfdb1cff3f4e/public/textures/";
  const WORLD_SIZE = 2200;
  const MAP_HALF = 1100;
  const FLIGHT_BOUND = 980;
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
        return hills * (0.2 + flat * 0.8);
      },
      thermalBase: 96, thermalDrain: 8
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
        return ridge * (0.2 + flat * 0.8);
      },
      thermalBase: 64, thermalDrain: 16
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
        return peaks * (0.2 + flat * 0.8);
      },
      thermalBase: 72, thermalDrain: 14
    }
  ];

  const state = {
    health: 100, oxygen: 100, thermal: 100, ferrite: 0, carbon: 0,
    inventory: { "Ferrite Dust": 0, "Carbon": 0, "Ion Battery": 1 },
    discoveries: [], scanned: new Set(), target: null, paused: false,
    playerSpeed: 0.12, scanCooldown: 0, collectCooldown: 0,
    flying: false, flightSpeed: 0, flightMaxSpeed: 0.72,
    planetIndex: 0, visitedPlanets: new Set(["lysara"])
  };
  let currentPlanet = PLANETS[0];
  let scene, camera, hemi, player, playerRoot, playerAnims = {}, currentAnim = null, terrain, sun, shipRoot, shipModel, shipExhaust = [], worldRoot, skyPlanets = [], lockedPlanetTarget = null, warpCooldown = 0, basinMat = null, materials = {}, resources = [], flora = [], fauna = [], time = 0;
  let planetLoadToken = 0;
  const assetCache = new Map();
  const MOUSE_SENSITIVITY = 0.0022;
  const camState = {
    yaw: Math.PI, pitch: 0.16, radius: 8.5,
    shipYawOffset: 0, shipPitch: 0.16, shipRadius: 15.5,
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
  const SHIP_CAM_NAMES = ["CHASE", "COCKPIT", "WIDE"];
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
    scene.collisionsEnabled = true;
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
    camera.minZ = 0.2;
    camera.maxZ = 20000;
    scene.activeCamera = camera;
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
      if(shipPhys.camMode===1){
        // First-person cockpit camera looking right past the nose
        camPos=shipRoot.position.add(fwd.scale(3.6));
        camPos.y+=1.4;
        target=camPos.add(fwd.scale(45));
      }else{
        if(!camState.dragging){
          camState.shipYawOffset=BABYLON.Scalar.Lerp(camState.shipYawOffset,0,Math.min(1,dt*4.5));
        }
        const yaw=shipYaw+camState.shipYawOffset;
        const pitch=shipPhys.camMode===2?Math.max(0.24,camState.shipPitch):camState.shipPitch;
        const r=shipPhys.camMode===2?25:camState.shipRadius;
        const hDist=Math.cos(pitch)*r;
        target=shipRoot.position.add(fwd.scale(4.5));
        target.y+=0.8;
        camPos=new BABYLON.Vector3(
          shipRoot.position.x-Math.sin(yaw)*hDist,
          shipRoot.position.y+Math.sin(pitch)*r+1.0,
          shipRoot.position.z-Math.cos(yaw)*hDist
        );
      }
    }else{
      const yaw=camState.yaw;
      const pitch=camState.pitch;
      const r=camState.radius;
      const hDist=Math.cos(pitch)*r;
      target=new BABYLON.Vector3(playerRoot.position.x,playerRoot.position.y+1.8,playerRoot.position.z);
      camPos=new BABYLON.Vector3(
        target.x-Math.sin(yaw)*hDist,
        target.y+Math.sin(pitch)*r,
        target.z-Math.cos(yaw)*hDist
      );
    }
    const minCamY=heightAt(camPos.x,camPos.z)+1.0;
    if(camPos.y<minCamY)camPos.y=minCamY;
    camera.position.copyFrom(camPos);
    camera.setTarget(target);
    camera.fov=BABYLON.Scalar.Lerp(camera.fov,targetFov,dt>0?Math.min(1,dt*6):1);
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
      camState.pitch=Math.max(-0.48,Math.min(1.05,camState.pitch+dy*MOUSE_SENSITIVITY));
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
  function heightAt(x,z){ return currentPlanet.heightFn(x,z); }
  function getContainer(url){
    if(!assetCache.has(url)){
      assetCache.set(url, BABYLON.SceneLoader.LoadAssetContainerAsync("", url, scene, undefined, ".glb"));
    }
    return assetCache.get(url);
  }
  function normalizeAndPlaceInstance(entries, parent, targetHeight){
    const holder = new BABYLON.TransformNode("glb-instance", scene);
    holder.parent = parent;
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
    // Placed VERY far away so they shine like bright colored navigation stars from the planet surface
    const placements = [
      { pos: new BABYLON.Vector3(-2300, 1550, -3400), diameter: 48 },
      { pos: new BABYLON.Vector3(2450, 1280, -3850), diameter: 42 }
    ];
    others.forEach(({ p, idx: planetIndex }, idx) => {
      const cfg = placements[idx];
      const globe = BABYLON.MeshBuilder.CreateSphere(`skyPlanet-${p.id}`, { diameter: cfg.diameter, segments: 28 }, scene);
      globe.parent = worldRoot;
      globe.position.copyFrom(cfg.pos);
      globe.isPickable = false;
      const pm = new BABYLON.StandardMaterial(`planetMat-${p.id}`, scene);
      pm.diffuseTexture = new BABYLON.Texture(p.planetTex, scene);
      pm.emissiveTexture = new BABYLON.Texture(p.planetTex, scene);
      pm.emissiveColor = new BABYLON.Color3(0.95, 0.95, 0.95);
      pm.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
      pm.fogEnabled = false;
      globe.material = pm;
      // Glowing star halo so it twinkles unmistakably like a colored star from afar
      const halo = BABYLON.MeshBuilder.CreateSphere(`starHalo-${p.id}`, { diameter: cfg.diameter * 2.25, segments: 12 }, scene);
      halo.parent = globe; halo.isPickable = false;
      const hm = new BABYLON.StandardMaterial(`haloMat-${p.id}`, scene);
      hm.emissiveColor = BABYLON.Color3.FromHexString(p.starColor || "#a8f0ff");
      hm.disableLighting = true; hm.fogEnabled = false; hm.alpha = 0.65;
      halo.material = hm;
      if (p.ring) {
        const ring = BABYLON.MeshBuilder.CreateTorus(`ring-${p.id}`, { diameter: cfg.diameter * 1.8, thickness: 3.4, tessellation: 48 }, scene);
        ring.parent = globe;
        ring.scaling.y = 0.06;
        ring.rotation.x = 0.25;
        ring.rotation.z = 0.22;
        ring.isPickable = false;
        const rm = new BABYLON.StandardMaterial(`ringMat-${p.id}`, scene);
        rm.diffuseColor = new BABYLON.Color3(0.65, 0.85, 1.0);
        rm.emissiveColor = new BABYLON.Color3(0.45, 0.72, 0.95);
        rm.alpha = 0.65; rm.fogEnabled = false;
        ring.material = rm;
      }
      skyPlanets.push({ mesh: globe, halo, haloMat: hm, planetIndex, planet: p, radius: cfg.diameter * 0.5 });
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
      skyPlanets.forEach(sp=>{if(sp.beacon)sp.beacon.style.display="none";if(sp.haloMat)sp.haloMat.alpha=0.72;});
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
      // Fade star halo away as the player gets close so the 2K planet surface shines cleanly
      if(sp.haloMat)sp.haloMat.alpha=Math.max(0,Math.min(0.75,(dist-550)/2200));
      if(warpCooldown<=0&&dist<300){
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
          sp.beacon.querySelector("small").textContent=isPulse?`${km} KM · ETA ${Math.ceil(dist/440)}S`:isLocked?`${km} KM · [H] PULSE`:`${km} KM`;
        }else{
          sp.beacon.style.display="none";
        }
      }
    }
    lockedPlanetTarget=best&&(best.align>0.55||best.sp.planetIndex===gpsPlanetIndex)?best:null;
    const fp=$("flightPrompt");
    if(fp){
      if(shipPhys.pulseTarget){
        const d=BABYLON.Vector3.Distance(shipRoot.position,shipPhys.pulseTarget.sp.mesh.getAbsolutePosition());
        fp.innerHTML=`PULSE DRIVE → ${shipPhys.pulseTarget.sp.planet.name} (${(d/100).toFixed(1)} KM · ETA ${Math.ceil(d/440)}S) · <kbd>H</kbd> CANCEL`;
        fp.classList.add("active");
      }else if(lockedPlanetTarget){
        fp.innerHTML=`<kbd>H</kbd> PULSE DRIVE TO ${lockedPlanetTarget.sp.planet.name} (${(lockedPlanetTarget.dist/100).toFixed(1)} KM)`;
        fp.classList.add("active");
      }else{
        fp.classList.remove("active");
      }
    }
  }
  function createTerrain(){
    const size=WORLD_SIZE, n=140, positions=[], indices=[], normals=[], uvs=[];
    for(let iz=0;iz<=n;iz++) for(let ix=0;ix<=n;ix++){
      const x=(ix/n-.5)*size, z=(iz/n-.5)*size;
      positions.push(x,heightAt(x,z),z); uvs.push(ix/n*48,iz/n*48);
      if(ix<n&&iz<n){const a=iz*(n+1)+ix,b=a+1,c=a+n+1,d=c+1;indices.push(a,b,c,b,d,c);}
    }
    BABYLON.VertexData.ComputeNormals(positions,indices,normals);
    const vd=new BABYLON.VertexData(); vd.positions=positions;vd.indices=indices;vd.normals=normals;vd.uvs=uvs;
    terrain=new BABYLON.Mesh("planet-terrain",scene);vd.applyToMesh(terrain);
    terrain.parent=worldRoot;
    terrain.material=materials.ground;
    terrain.material.backFaceCulling=false;
    terrain.checkCollisions=true;terrain.isPickable=true;

    basinMat=null;
    if(currentPlanet.basin==="lava"){
      const lava=BABYLON.MeshBuilder.CreateGround("lava-basin",{width:size,height:size},scene);
      lava.parent=worldRoot;lava.position.y=currentPlanet.basinLevel??-10.5;lava.isPickable=false;
      basinMat=new BABYLON.StandardMaterial("lavaMat",scene);
      basinMat.diffuseColor=BABYLON.Color3.FromHexString("#ff4814");
      basinMat.emissiveColor=BABYLON.Color3.FromHexString("#d9320a");
      basinMat.specularColor=new BABYLON.Color3(0.4,0.2,0.1);
      lava.material=basinMat;
    }else if(currentPlanet.basin==="ice"){
      const ice=BABYLON.MeshBuilder.CreateGround("ice-basin",{width:size,height:size},scene);
      ice.parent=worldRoot;ice.position.y=currentPlanet.basinLevel??-9.5;ice.isPickable=false;
      basinMat=new BABYLON.StandardMaterial("iceMat",scene);
      basinMat.diffuseColor=BABYLON.Color3.FromHexString("#7cc8ed");
      basinMat.emissiveColor=BABYLON.Color3.FromHexString("#205c80");
      basinMat.specularColor=new BABYLON.Color3(0.8,0.9,1);
      basinMat.alpha=0.82;
      ice.material=basinMat;
    }

    // Scattered rock placements across the giant planet (swapped for real Quaternius GLB rocks)
    const rockSpots=[];
    for(let i=0;i<90;i++){
      const x=(rand()-.5)*(WORLD_SIZE-240),z=(rand()-.5)*(WORLD_SIZE-240);
      if(Math.hypot(x,z)<16)continue;
      const root=new BABYLON.TransformNode("rock-spot",scene);
      root.parent=worldRoot;root.position.set(x,heightAt(x,z),z);
      root.rotation.y=rand()*Math.PI*2;
      const fb=BABYLON.MeshBuilder.CreateIcoSphere("weathered boulder",{radius:1.4+rand()*2.6, subdivisions:1},scene);
      fb.parent=root;fb.position.y=.6;fb.scaling.y=.45+rand()*.55;fb.material=materials.ground2;fb.isPickable=false;
      rockSpots.push({root,fb,scale:0.8+rand()*1.4});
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
    if(worldRoot){worldRoot.dispose(false,true);}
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
    spaceDome=BABYLON.MeshBuilder.CreateSphere("milkyway-space",{diameter:16000,segments:28},scene);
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
    atmoDome=BABYLON.MeshBuilder.CreateSphere("atmosphere",{diameter:13500,segments:24},scene);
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

    // Blazing central Sun framed cleanly in the center of the deep-space view
    solarGroup=new BABYLON.TransformNode("central-sun",scene);
    solarGroup.parent=worldRoot;
    solarGroup.position.set(0,950,-4500);
    const sunSphere=BABYLON.MeshBuilder.CreateSphere("sun-core",{diameter:560,segments:32},scene);
    sunSphere.parent=solarGroup;sunSphere.isPickable=false;
    const sunCoreMat=new BABYLON.StandardMaterial("sunCoreMat-"+p.id,scene);
    const sunTex=new BABYLON.Texture(TEX_BASE+"2k_sun.jpg",scene);
    sunCoreMat.emissiveTexture=sunTex;sunCoreMat.diffuseTexture=sunTex;
    sunCoreMat.emissiveColor=new BABYLON.Color3(0.32,0.18,0.04);
    sunCoreMat.disableLighting=true;sunCoreMat.fogEnabled=false;
    sunSphere.material=sunCoreMat;
    solarCoronaMats=[];
    [{d:740,c:[1.0,0.72,0.28],a:0.42},{d:1050,c:[1.0,0.48,0.14],a:0.22},{d:1480,c:[1.0,0.36,0.1],a:0.1}].forEach((layer,idx)=>{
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

    // Load real CC0 Quaternius GLB trees & rocks from internet (cached)
    getContainer(p.treeUrl).then(container=>{
      if(token!==planetLoadToken)return;
      floraEntries.forEach(({root,fb,scale},i)=>{
        const inst=container.instantiateModelsToScene(name=>`${p.id}-tree-${i}-${name}`,false);
        normalizeAndPlaceInstance(inst,root,p.treeHeight*scale);
        fb.dispose();
      });
    }).catch(err=>console.warn(`Tree GLB unavailable for ${p.name}:`,err));

    getContainer(p.rockUrl).then(container=>{
      if(token!==planetLoadToken)return;
      rockSpots.forEach(({root,fb,scale},i)=>{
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
        playerRoot.position.set(0,heightAt(0,0),0);
        playerRoot.rotation.y=Math.PI;
        camState.yaw=Math.PI;camState.pitch=0.16;camState.radius=8.5;
        setPlayerAnim("idle",true);
      }
      if(shipRoot){
        shipRoot.position.set(13,heightAt(13,-12)+.25,-12);
        shipRoot.rotation.set(0,-.65,0);
      }
    }
    state.thermal=p.thermalBase;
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
      setPlayerAnim("idle",true);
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
    root.parent=worldRoot;root.position.set(x,heightAt(x,z),z);
    root.rotation.y=rand()*Math.PI*2;
    const fb=new BABYLON.TransformNode("flora-fallback",scene);fb.parent=root;
    const stem=BABYLON.MeshBuilder.CreateCylinder("stem",{height:2.4,diameterTop:.08,diameterBottom:.18,tessellation:7},scene);
    stem.parent=fb;stem.position.y=1.2;stem.material=materials.bark;
    for(let j=0;j<5;j++){
      const leaf=BABYLON.MeshBuilder.CreateSphere("fern frond",{diameter:1,segments:6},scene);
      leaf.parent=fb;leaf.scaling.set(.24,.75,.2);leaf.position.set(Math.sin(j*1.25)*.55,1+j*.2,Math.cos(j*1.25)*.5);leaf.rotation.z=(j-2)*.4;leaf.material=materials.plant;
    }
    const bloom=BABYLON.MeshBuilder.CreateSphere("spore bloom",{diameter:.52,segments:8},scene);
    bloom.parent=fb;bloom.position.y=2.45;bloom.material=materials.flower;
    root.metadata={kind:"flora",name:currentPlanet.floraName,scanned:false};
    flora.push(root);
    return {root,fb,scale:0.75+rand()*0.6};
  }
  function createCrystal(x,z){
    const root=new BABYLON.TransformNode("mineral-deposit",scene);
    root.parent=worldRoot;root.position.set(x,heightAt(x,z),z);
    for(let j=0;j<3;j++){
      const c=BABYLON.MeshBuilder.CreatePolyhedron("mineral shard",{type:1,size:1},scene);
      c.parent=root;c.scaling.set(.35+rand()*.35,1+rand()*1.2,.35+rand()*.35);
      c.position.set((rand()-.5)*.8,c.scaling.y*.55,(rand()-.5)*.8);c.rotation.z=(rand()-.5)*.35;c.material=materials.crystal;
    }
    root.metadata={kind:"mineral",name:currentPlanet.mineralName,scanned:false,collectible:true};
    resources.push(root);
  }
  function createCreature(x,z){
    const root=new BABYLON.TransformNode("planet-fauna",scene);
    root.parent=worldRoot;root.position.set(x,heightAt(x,z),z);
    const body=BABYLON.MeshBuilder.CreateSphere("grazer body",{diameter:1.2,segments:10},scene);
    body.parent=root;body.scaling.set(1.1,.7,.8);body.position.y=.85;body.material=materials.creature;
    const head=BABYLON.MeshBuilder.CreateSphere("grazer head",{diameter:.58,segments:8},scene);
    head.parent=root;head.position.set(0,1.1,.65);head.material=materials.creature;
    for(let k of [-1,1]){
      const eye=BABYLON.MeshBuilder.CreateSphere("eye",{diameter:.12,segments:6},scene);eye.parent=root;eye.position.set(k*.2,1.2,.9);eye.material=materials.eye;
      for(let j=0;j<2;j++){const leg=BABYLON.MeshBuilder.CreateCylinder("limb",{height:.65,diameter:.12},scene);leg.parent=root;leg.position.set(k*.36,.36,(j-.5)*.6);leg.rotation.z=k*.12;leg.material=materials.creature;}
    }
    root.metadata={kind:"fauna",name:currentPlanet.faunaName,scanned:false};fauna.push(root);
  }
  function createEnvironment(){
    const floraEntries=[];
    for(let i=0;i<95;i++){let a=rand()*Math.PI*2,r=20+rand()*860;floraEntries.push(createPlant(Math.cos(a)*r,Math.sin(a)*r));}
    // Guarantee scenic nearby landmarks around landing zone
    for(let i=0;i<6;i++){let a=rand()*Math.PI*2,r=18+rand()*34;floraEntries.push(createPlant(Math.cos(a)*r,Math.sin(a)*r));}
    for(let i=0;i<50;i++){let a=rand()*Math.PI*2,r=12+rand()*820;createCrystal(Math.cos(a)*r,Math.sin(a)*r);}
    for(let i=0;i<4;i++){let a=rand()*Math.PI*2,r=12+rand()*26;createCrystal(Math.cos(a)*r,Math.sin(a)*r);}
    for(let i=0;i<20;i++){let a=rand()*Math.PI*2,r=30+rand()*450;createCreature(Math.cos(a)*r,Math.sin(a)*r);}
    return floraEntries;
  }
  function createShip(){
    shipRoot=new BABYLON.TransformNode("ranger ship",scene);
    shipRoot.position.set(13,heightAt(13,-12)+.25,-12);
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
    if(e.code==="KeyE"&&!state.flying)scanTarget();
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
    const groundY=heightAt(shipRoot.position.x,shipRoot.position.z);
    shipRoot.position.y=groundY+1.45;
    const n=terrainNormalAt(shipRoot.position.x,shipRoot.position.z);
    shipRoot.rotation.x=Math.atan2(n.z,n.y)*0.5;
    shipRoot.rotation.z=-Math.atan2(n.x,n.y)*0.5;
    playerRoot.setEnabled(true);
    const sideX=Math.cos(shipRoot.rotation.y)*5.5,sideZ=-Math.sin(shipRoot.rotation.y)*5.5;
    playerRoot.position.set(shipRoot.position.x+sideX,0,shipRoot.position.z+sideZ);
    playerRoot.position.y=heightAt(playerRoot.position.x,playerRoot.position.z);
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
      bolt.position.copyFrom(shipRoot.position.add(fwd.scale(3.4)).add(right.scale(offset)));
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
      for(let j=resources.length-1;j>=0;j--){
        const r=resources[j];
        if(!r.metadata?.collectible||r.isDisposed())continue;
        if(BABYLON.Vector3.Distance(b.mesh.position,r.position)<3.6){
          state.inventory["Ferrite Dust"]+=3;state.ferrite+=3;
          r.dispose();resources.splice(j,1);
          updateObjective();
          $("mineralCount").textContent=`${resources.filter(x=>x.metadata?.collectible).length} deposits nearby`;
          toast("MINERAL MINED BY SHIP CANNON — +3 FERRITE DUST");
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
      shipRoot.rotation.y=BABYLON.Scalar.Lerp(shipRoot.rotation.y,targetYaw,Math.min(1,dt*4.5));
      shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,targetPitch,Math.min(1,dt*4.5));
      shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z,0,Math.min(1,dt*4.0));
      shipPhys.boosting=true;shipPhys.braking=false;
      const pulseSpeed=440;
      shipPhys.vel.copyFrom(dir.scale(pulseSpeed));
      shipRoot.position.addInPlace(shipPhys.vel.scale(dt));
      state.flightSpeed=pulseSpeed/60;
      if(keys.KeyX){shipPhys.pulseTarget=null;toast("PULSE DRIVE DISENGAGED");}
      if(dist<300){warpByShip(sp.planetIndex);return;}
    }else if(shipPhys.autoLanding){
      // Autonomous precision vertical landing sequence with terrain slope alignment
      shipPhys.boosting=false;shipPhys.braking=true;
      shipPhys.vel.x*=Math.exp(-4.2*dt);
      shipPhys.vel.z*=Math.exp(-4.2*dt);
      // Keep inside safe terrain perimeter during autoland
      shipRoot.position.x=Math.max(-FLIGHT_BOUND,Math.min(FLIGHT_BOUND,shipRoot.position.x));
      shipRoot.position.z=Math.max(-FLIGHT_BOUND,Math.min(FLIGHT_BOUND,shipRoot.position.z));
      const targetPitch=Math.atan2(nNow.z,nNow.y)*0.5;
      const targetRoll=-Math.atan2(nNow.x,nNow.y)*0.5;
      shipRoot.rotation.x=BABYLON.Scalar.Lerp(shipRoot.rotation.x,targetPitch,Math.min(1,dt*3.5));
      shipRoot.rotation.z=BABYLON.Scalar.Lerp(shipRoot.rotation.z,targetRoll,Math.min(1,dt*3.5));

      const flareY=gNow+1.45;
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
  }

  function movePlayer(dt){
    if(state.paused)return;
    const forward = new BABYLON.Vector3(Math.sin(camState.yaw), 0, Math.cos(camState.yaw));
    const right = new BABYLON.Vector3(forward.z, 0, -forward.x);
    let move=BABYLON.Vector3.Zero();
    if(keys.KeyW||keys.ArrowUp)move.addInPlace(forward);
    if(keys.KeyS||keys.ArrowDown)move.subtractInPlace(forward);
    if(keys.KeyD||keys.ArrowRight)move.addInPlace(right);
    if(keys.KeyA||keys.ArrowLeft)move.subtractInPlace(right);
    if(move.lengthSquared()>0){
      move.normalize();const sprint=keys.ShiftLeft||keys.ShiftRight?1.7:1;
      const nextX = playerRoot.position.x + move.x * state.playerSpeed * sprint * dt * 60;
      const nextZ = playerRoot.position.z + move.z * state.playerSpeed * sprint * dt * 60;
      if (Number.isFinite(nextX) && Number.isFinite(nextZ)) {
        playerRoot.position.x = nextX;
        playerRoot.position.z = nextZ;
        playerRoot.rotation.y=Math.atan2(move.x,move.z);
      }
      if(keys.ShiftLeft||keys.ShiftRight)state.oxygen=Math.max(0,state.oxygen-.015*dt);
      setPlayerAnim(keys.ShiftLeft||keys.ShiftRight?"run":"walk");
    }else{
      setPlayerAnim("idle");
    }
    const ground=heightAt(playerRoot.position.x,playerRoot.position.z);
    playerRoot.position.y=BABYLON.Scalar.Lerp(playerRoot.position.y,ground,.25);
    if(keys.Space&&Math.abs(playerRoot.position.y-ground)<.1)playerRoot.position.y+=.12;
  }
  function nearestTarget(){
    let all=[...resources.filter(o=>o.metadata?.kind!=="ship"),...flora,...fauna];
    let best=null,dist=12;
    for(const o of all){if(o.isDisposed())continue;const d=BABYLON.Vector3.Distance(playerRoot.position,o.position);if(d<dist){dist=d;best=o;}}
    return best;
  }
  function updateTarget(){
    if(state.flying){state.target=null;$("interaction").classList.remove("active");$("scanInteraction").classList.remove("active");return;}
    state.target=nearestTarget();
    const t=state.target, collect=$("interaction"),scan=$("scanInteraction");
    collect.classList.toggle("active",!!t&&t.metadata?.collectible);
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
    const t=state.target;if(!t||!t.metadata?.collectible){toast("NO COLLECTIBLE RESOURCE IN RANGE");return;}
    state.inventory["Ferrite Dust"]+=3;state.ferrite+=3;
    t.dispose();resources=resources.filter(x=>x!==t);
    $("mineralCount").textContent=`${resources.filter(x=>x.metadata?.collectible).length} deposits nearby`;
    updateObjective();toast("+3 FERRITE DUST ACQUIRED");
  }
  function updateObjective(){
    const n=Math.min(state.ferrite,3);$("objectiveFill").style.width=`${n/3*100}%`;
    $("objectiveText").textContent=`${n} / 3 FERRITE COLLECTED`;
    if(n>=3){$("objectiveText").textContent="RELAY REPAIR MATERIALS SECURED";$("scannerHint").textContent="Directive complete. Open Craft to fabricate an Ion Battery.";}
  }
  function update(){
    if(state.paused)return;
    const dt=Math.min(Math.max(engine.getDeltaTime()/1000,0),0.1);
    time+=dt;if(state.flying)moveShip(dt);else movePlayer(dt);
    updateCamera(dt);
    // Mild environmental drain keeps survival visible without punishing the first minute.
    state.oxygen=Math.max(0,state.oxygen-.018*dt);
    state.thermal=Math.max(35,currentPlanet.thermalBase-Math.max(0,Math.sin(time*.08))*currentPlanet.thermalDrain);
    $("healthBar").style.width=state.health+"%";$("oxygenBar").style.width=state.oxygen+"%";$("thermalBar").style.width=state.thermal+"%";
    $("healthValue").textContent=Math.round(state.health);$("oxygenValue").textContent=Math.round(state.oxygen);$("thermalValue").textContent=Math.round(state.thermal);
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
    if(basinMat&&currentPlanet.basin==="lava"){const glow=0.72+Math.sin(time*1.6)*0.15;basinMat.emissiveColor.set(0.85*glow,0.22*glow,0.04*glow);}
    resources.forEach(o=>{if(o.metadata?.kind==="mineral")o.rotation.y+=dt*.15;});
    flora.forEach((o,i)=>{o.rotation.z=Math.sin(time*.6+i)*.015;});
    fauna.forEach((o,i)=>{o.position.x+=Math.sin(time*.25+i)*dt*.08;o.position.z+=Math.cos(time*.2+i)*dt*.08;o.position.y=heightAt(o.position.x,o.position.z);});
    if(!state.flying&&Math.floor(time*2)%2===0){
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
    const size=160,c=document.createElement("canvas");c.width=size;c.height=size;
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
    // Rotate blazing central sun & gently pulse corona
    if(solarGroup){
      solarGroup.rotation.y+=dt*0.04;
      solarCoronaMats.forEach(({mat:cm,base},i)=>{
        cm.alpha=base*(0.35+spaceT*0.85)*(0.9+Math.sin(time*(1.4+i*0.5))*0.1);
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
    [-1000,-500,0,500,1000].forEach(v=>{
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
  function openPanel(type, mapTab=null){
    const wrap=$("panelWrap"),modal=$("modalContent");wrap.classList.remove("hidden");
    openMapCanvasRef=null;openSystemCanvasRef=null;
    if(type==="map"&&mapTab)activeMapTab=mapTab;
    let html=`<button class="modal-close" id="closeModal">CLOSE ✕</button>`;
    if(type==="inventory"){
      html+=`<div class="eyebrow">EXOSUIT STORAGE / 24 SLOTS</div><h2>INVENTORY</h2><p class="sub">Field supplies and recovered materials. Items are stored locally for this expedition.</p>`;
      Object.entries(state.inventory).forEach(([name,count])=>html+=`<div class="modal-row"><div>${name}<small>${name==="Ferrite Dust"?"Common construction material":name==="Carbon"?"Organic fuel source":"Rechargeable power cell"}</small></div><b>× ${count}</b></div>`);
    }else if(type==="craft"){
      html+=`<div class="eyebrow">FABRICATION TERMINAL / 02</div><h2>CRAFTING</h2><p class="sub">Convert gathered materials into field equipment. Fabrication consumes resources.</p>
      <div class="modal-row"><div>Ion Battery<small>Recharge scanner and life-support systems • Cost: 3 Ferrite Dust</small></div><button id="craftBattery" ${state.inventory["Ferrite Dust"]<3?"disabled":""}>FABRICATE</button></div>
      <div class="modal-row"><div>Carbon Canister<small>Emergency oxygen reserve • Cost: 2 Carbon</small></div><button id="craftCarbon" ${state.inventory["Carbon"]<2?"disabled":""}>FABRICATE</button></div>
      <div class="modal-row"><div>Relay Repair Kit<small>Restore the planetary survey relay • Cost: 6 Ferrite Dust</small></div><button id="craftRelay" ${state.inventory["Ferrite Dust"]<6?"disabled":""}>FABRICATE</button></div>`;
    }else if(type==="discoveries"){
      html+=`<div class="eyebrow">EXPLORATION DATABASE / 03</div><h2>DISCOVERY LOG</h2><p class="sub">Scanned lifeforms and minerals are added to your personal catalogue. Select a record to rename it.</p>`;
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
    const battery=$("craftBattery");if(battery)battery.onclick=()=>{state.inventory["Ferrite Dust"]-=3;state.inventory["Ion Battery"]++;toast("ION BATTERY FABRICATED");openPanel("craft");};
    const carbon=$("craftCarbon");if(carbon)carbon.onclick=()=>{state.inventory["Carbon"]-=2;state.oxygen=Math.min(100,state.oxygen+25);toast("OXYGEN RESERVE RESTORED");openPanel("craft");};
    const relay=$("craftRelay");if(relay)relay.onclick=()=>{state.inventory["Ferrite Dust"]-=6;toast("RELAY REPAIR KIT FABRICATED — DIRECTIVE UPDATED");openPanel("craft");};
    modal.querySelectorAll("[data-rename]").forEach(btn=>btn.onclick=()=>{const d=state.discoveries[Number(btn.dataset.rename)];$("renameInput").value=d.customName;$("renameInput").dataset.index=btn.dataset.rename;});
    const save=$("saveName");if(save)save.onclick=()=>{const input=$("renameInput"),idx=Number(input.dataset.index);if(!input.value.trim()||!Number.isInteger(idx)||!state.discoveries[idx]){toast("SELECT A DISCOVERY AND ENTER A NAME");return;}state.discoveries[idx].customName=input.value.trim();toast("DISCOVERY NAME UPDATED");openPanel("discoveries");};
  }
  $("panelWrap").addEventListener("click",e=>{if(e.target===$("panelWrap")){$("panelWrap").classList.add("hidden");openMapCanvasRef=null;openSystemCanvasRef=null;}});
  document.querySelectorAll(".quick-nav button").forEach(b=>b.addEventListener("click",()=>openPanel(b.dataset.panel)));
  if($("openMapBtn"))$("openMapBtn").addEventListener("click",()=>openPanel("map","system"));
  if($("minimapBtn"))$("minimapBtn").addEventListener("click",()=>openPanel("map","surface"));

  makeScene();
  engine.runRenderLoop(()=>{if(scene)scene.render();});
  window.addEventListener("resize",()=>engine.resize());
  setTimeout(()=>{$("bootScreen").classList.add("done");setTimeout(()=>$("bootScreen").remove(),900);toast("LANDING COMPLETE — SURVEY THE SURFACE");},1900);
})();