import * as THREE from 'three';

function createSignMaterial(ctx, text, bg, fg, w = 512, h = 128, emissiveIntensity = 0.35) {
  let tex = null;
  if (ctx && typeof ctx.makeSignTexture === 'function') {
    tex = ctx.makeSignTexture(text, bg, fg, w, h);
  }
  if (tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({
    map: tex || null,
    color: tex ? 0xffffff : bg,
    emissive: new THREE.Color(tex ? 0xffffff : fg),
    emissiveMap: tex || null,
    emissiveIntensity,
    roughness: 0.45,
    metalness: 0.05,
  });
}

function placeMesh(parent, geometry, material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (shadow) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  parent.add(mesh);
  return mesh;
}

function makeWindowGrid(parent, mat, countX, countY, spanX, spanY, winW, winH, depth, x, y, z, rotY = 0) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = rotY;
  const geo = new THREE.BoxGeometry(winW, winH, depth);
  const stepX = countX > 1 ? spanX / (countX - 1) : 0;
  const stepY = countY > 1 ? spanY / (countY - 1) : 0;
  for (let ix = 0; ix < countX; ix++) {
    const ox = countX > 1 ? -spanX / 2 + ix * stepX : 0;
    for (let iy = 0; iy < countY; iy++) {
      const oy = countY > 1 ? -spanY / 2 + iy * stepY : 0;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(ox, oy, 0);
      holder.add(m);
    }
  }
  parent.add(holder);
  return holder;
}

export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'agQuadAthletics';
  const anchors = {};

  const getH = (x, z) => (ctx && typeof ctx.getHeight === 'function' ? ctx.getHeight(x, z) : 0);

  // Shared palette & architectural materials
  const mats = {
    carnelian: new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.55, metalness: 0.08 }),
    jetBlack: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.45, metalness: 0.35 }),
    crispWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.04 }),
    creamStone: new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.78, metalness: 0.02 }),
    limestone: new THREE.MeshStandardMaterial({ color: 0xd4ccbe, roughness: 0.84, metalness: 0.02 }),
    warmStone: new THREE.MeshStandardMaterial({ color: 0xc2b7a3, roughness: 0.86, metalness: 0.02 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xb4b0a8, roughness: 0.88, metalness: 0.03 }),
    darkConcrete: new THREE.MeshStandardMaterial({ color: 0x67645f, roughness: 0.92, metalness: 0.04 }),
    bradfieldBrick: new THREE.MeshStandardMaterial({ color: 0x9b6e52, roughness: 0.86, metalness: 0.02 }),
    redBrick: new THREE.MeshStandardMaterial({ color: 0x8f3a2b, roughness: 0.84, metalness: 0.02 }),
    tanBrick: new THREE.MeshStandardMaterial({ color: 0xc49c74, roughness: 0.82, metalness: 0.02 }),
    slateRoof: new THREE.MeshStandardMaterial({ color: 0x2c3239, roughness: 0.72, metalness: 0.15 }),
    barrelMetal: new THREE.MeshStandardMaterial({ color: 0x8e969e, roughness: 0.42, metalness: 0.38 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.45, metalness: 0.55 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.38, metalness: 0.65 }),
    turfLight: new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.92, metalness: 0.0 }),
    turfDark: new THREE.MeshStandardMaterial({ color: 0x246928, roughness: 0.92, metalness: 0.0 }),
    endzoneRed: new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.88, metalness: 0.0 }),
    goalpostYellow: new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.32, metalness: 0.25 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x383a3e, roughness: 0.94, metalness: 0.02 }),
    waffleCone: new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.78, metalness: 0.02 }),
    vanillaSwirl: new THREE.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.35, metalness: 0.02 }),
    berrySwirl: new THREE.MeshStandardMaterial({ color: 0xd9485b, roughness: 0.35, metalness: 0.04 }),
    nightWindow: new THREE.MeshStandardMaterial({
      color: 0x32465a,
      emissive: 0xffd27d,
      emissiveIntensity: 0.18,
      roughness: 0.2,
      metalness: 0.25,
    }),
    ledBank: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff5dc,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    }),
  };

  const nightSignMaterials = [];
  const registerSign = (text, bg, fg, w, h, baseIntensity = 0.25) => {
    const mat = createSignMaterial(ctx, text, bg, fg, w, h, baseIntensity);
    nightSignMaterials.push({ mat, day: baseIntensity, night: Math.min(1.15, baseIntensity + 0.7) });
    return mat;
  };

  // =========================================================================
  // 1. BRADFIELD HALL ("THE CORNELL WEATHER MACHINE") — x = 726.4, z = 18.0
  // =========================================================================
  const bradfieldX = 726.4;
  const bradfieldZ = 18.0;
  const bradfieldY = getH(bradfieldX, bradfieldZ);
  const bradfield = new THREE.Group();
  bradfield.name = 'bradfieldHall';
  bradfield.position.set(bradfieldX, bradfieldY, bradfieldZ);
  group.add(bradfield);

  // Deeply grounded brutalist plinth (sunk 4m below terrain)
  placeMesh(bradfield, new THREE.BoxGeometry(28, 5.2, 22), mats.darkConcrete, 0, -1.4, 0);
  // Entrance podium & canopy on West face
  placeMesh(bradfield, new THREE.BoxGeometry(6, 3.8, 12), mats.concrete, -14.5, 1.9, 0);
  placeMesh(bradfield, new THREE.BoxGeometry(6.6, 0.45, 12.6), mats.carnelian, -14.5, 4.0, 0);
  const bradfieldSignMat = registerSign('BRADFIELD HALL', '#111111', '#FFFFFF', 512, 96, 0.25);
  placeMesh(bradfield, new THREE.BoxGeometry(0.15, 1.0, 7.6), bradfieldSignMat, -17.6, 2.9, 0, false);

  // Main 11-story windowless warm-brick brutalist tower shaft (y + 1.2 to y + 40.5)
  placeMesh(bradfield, new THREE.BoxGeometry(23, 39.5, 17), mats.bradfieldBrick, 0, 20.95, 0);

  // Subtle horizontal concrete band ledges across the windowless shaft
  for (const bandY of [11, 21, 31, 40.3]) {
    placeMesh(bradfield, new THREE.BoxGeometry(23.8, 0.75, 17.8), mats.concrete, 0, bandY, 0);
  }

  // Vertical brutalist structural ribs along all 4 faces
  const ribNSGeo = new THREE.BoxGeometry(0.9, 39.8, 0.7);
  for (let i = -3; i <= 3; i++) {
    const rx = i * 3.5;
    placeMesh(bradfield, ribNSGeo, mats.concrete, rx, 21.0, 8.7);
    placeMesh(bradfield, ribNSGeo, mats.concrete, rx, 21.0, -8.7);
  }
  const ribEWGeo = new THREE.BoxGeometry(0.7, 39.8, 0.9);
  for (let i = -2; i <= 2; i++) {
    const rz = i * 3.8;
    placeMesh(bradfield, ribEWGeo, mats.concrete, 11.7, 21.0, rz);
    placeMesh(bradfield, ribEWGeo, mats.concrete, -11.7, 21.0, rz);
  }

  // Stark cantilevered top parapet & mechanical penthouse (up to y + 44m)
  placeMesh(bradfield, new THREE.BoxGeometry(24.6, 1.1, 18.6), mats.concrete, 0, 41.0, 0);
  placeMesh(bradfield, new THREE.BoxGeometry(19.0, 3.2, 13.0), mats.darkConcrete, 0, 42.4, 0);
  // Narrow penthouse slit windows (glow at night)
  placeMesh(bradfield, new THREE.BoxGeometry(19.2, 0.55, 13.2), mats.nightWindow, 0, 42.9, 0, false);
  // Roof slab cap at y + 44m
  placeMesh(bradfield, new THREE.BoxGeometry(19.8, 0.45, 13.8), mats.concrete, 0, 44.0, 0);

  // r/Cornell Easter Egg: THE CORNELL WEATHER MACHINE on roof (y + 44m)
  const weatherMachine = new THREE.Group();
  weatherMachine.position.set(0, 44.2, 0);
  bradfield.add(weatherMachine);

  // Heavy octagonal dark-steel turret & Carnelian hazard collar
  placeMesh(weatherMachine, new THREE.CylinderGeometry(3.4, 4.1, 1.4, 8), mats.jetBlack, 0, 0.7, 0);
  placeMesh(weatherMachine, new THREE.CylinderGeometry(3.55, 3.55, 0.28, 8), mats.carnelian, 0, 1.1, 0);

  // Weather-reactive emissive material for the Tesla spire, orb, and dish emitter
  const weatherGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xffb830,
    emissiveIntensity: 1.6,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Rotating parabolic dish assembly (offset slightly West on turret deck)
  const dishYaw = new THREE.Group();
  dishYaw.position.set(-2.6, 1.4, 0);
  weatherMachine.add(dishYaw);

  placeMesh(dishYaw, new THREE.CylinderGeometry(0.65, 0.85, 1.8, 8), mats.steel, 0, 0.9, 0);
  const dishTilt = new THREE.Group();
  dishTilt.position.set(0, 2.0, 0);
  dishTilt.rotation.x = -0.5;
  dishYaw.add(dishTilt);

  // Procedural parabolic dish using LatheGeometry
  const dishPoints = [];
  for (let i = 0; i <= 8; i++) {
    const r = (i / 8) * 4.2;
    const dy = 0.14 * r * r;
    dishPoints.push(new THREE.Vector2(r, dy));
  }
  const dishGeo = new THREE.LatheGeometry(dishPoints, 18);
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    roughness: 0.35,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });
  placeMesh(dishTilt, dishGeo, dishMat, 0, 0, 0);
  // Carnelian accent rim around dish
  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.14, 8, 24), mats.carnelian);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.14 * 4.2 * 4.2;
  dishTilt.add(rimTorus);

  // 3 feed-horn tripod struts + glowing focal emitter
  const strutGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.8, 6);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const strut = new THREE.Mesh(strutGeo, mats.jetBlack);
    strut.position.set(Math.cos(a) * 1.4, 2.6, Math.sin(a) * 1.4);
    strut.rotation.z = Math.cos(a) * 0.48;
    strut.rotation.x = -Math.sin(a) * 0.48;
    dishTilt.add(strut);
  }
  placeMesh(dishTilt, new THREE.SphereGeometry(0.55, 12, 10), weatherGlowMat, 0, 4.1, 0, false);

  // Glowing Tesla-coil spire on East half of roof deck
  const teslaGroup = new THREE.Group();
  teslaGroup.position.set(3.2, 1.2, 0);
  weatherMachine.add(teslaGroup);

  placeMesh(teslaGroup, new THREE.CylinderGeometry(0.28, 0.65, 8.6, 10), mats.jetBlack, 0, 4.3, 0);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(1.4 - i * 0.25, 0.22, 8, 20), mats.copper);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 2.6 + i * 2.1;
    coil.castShadow = true;
    teslaGroup.add(coil);
  }
  const plasmaOrb = placeMesh(teslaGroup, new THREE.IcosahedronGeometry(1.15, 1), weatherGlowMat, 0, 9.2, 0, false);
  const energyRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 8, 24), weatherGlowMat);
  energyRing1.position.y = 9.2;
  teslaGroup.add(energyRing1);
  const energyRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.08, 8, 24), weatherGlowMat);
  energyRing2.position.y = 9.2;
  energyRing2.rotation.x = Math.PI / 2;
  teslaGroup.add(energyRing2);

  anchors.weatherMachine = new THREE.Vector3(bradfieldX, bradfieldY + 46, bradfieldZ);
  anchors.bradfield = new THREE.Vector3(bradfieldX, bradfieldY, bradfieldZ);

  // =========================================================================
  // 2. SCHOELLKOPF FIELD & CRESCENT — x = 505, z = 431
  // =========================================================================
  const fieldX = 505;
  const fieldZ = 431;
  const fieldY = getH(fieldX, fieldZ);
  const stadium = new THREE.Group();
  stadium.name = 'schoellkopfStadium';
  stadium.position.set(fieldX, fieldY, fieldZ);
  group.add(stadium);

  // Broad sunken terrace foundation (6m deep so nothing floats on East Hill slope)
  placeMesh(stadium, new THREE.BoxGeometry(156, 6.2, 138), mats.darkConcrete, 0, -2.95, 0);
  // Track / sideline apron
  placeMesh(stadium, new THREE.BoxGeometry(72, 0.22, 114), mats.asphalt, 0, 0.16, 0);

  // Full 100m x 50m football turf (runs N-S along Z: z = -50..+50, x = -25..+25)
  // 8m Carnelian Red endzones at North (z = -46) and South (z = +46), 84m striped green field (10 bands of 8.4m)
  const stripeLen = 8.4;
  for (let i = 0; i < 10; i++) {
    const sz = -42 + stripeLen * (i + 0.5);
    placeMesh(
      stadium,
      new THREE.BoxGeometry(50, 0.14, stripeLen),
      i % 2 === 0 ? mats.turfLight : mats.turfDark,
      0,
      0.3,
      sz
    );
  }
  // North & South Carnelian Red endzones
  placeMesh(stadium, new THREE.BoxGeometry(50, 0.14, 8), mats.endzoneRed, 0, 0.3, -46);
  placeMesh(stadium, new THREE.BoxGeometry(50, 0.14, 8), mats.endzoneRed, 0, 0.3, 46);

  // Endzone "CORNELL" & "BIG RED" white signage flush on turf
  const endzoneCornellMat = createSignMaterial(ctx, 'CORNELL', '#B31B1B', '#FFFFFF', 512, 128, 0.08);
  const ezNorth = new THREE.Mesh(new THREE.PlaneGeometry(34, 6.2), endzoneCornellMat);
  ezNorth.rotation.x = -Math.PI / 2;
  ezNorth.position.set(0, 0.39, -46);
  stadium.add(ezNorth);

  const endzoneBigRedMat = createSignMaterial(ctx, 'BIG RED', '#B31B1B', '#FFFFFF', 512, 128, 0.08);
  const ezSouth = new THREE.Mesh(new THREE.PlaneGeometry(34, 6.2), endzoneBigRedMat);
  ezSouth.rotation.x = -Math.PI / 2;
  ezSouth.rotation.z = Math.PI;
  ezSouth.position.set(0, 0.39, 46);
  stadium.add(ezSouth);

  // White yard lines & sideline borders
  const lineMat = mats.crispWhite;
  placeMesh(stadium, new THREE.BoxGeometry(0.45, 0.04, 100.4), lineMat, -25, 0.38, 0, false);
  placeMesh(stadium, new THREE.BoxGeometry(0.45, 0.04, 100.4), lineMat, 25, 0.38, 0, false);
  placeMesh(stadium, new THREE.BoxGeometry(50.4, 0.04, 0.45), lineMat, 0, 0.38, -50, false);
  placeMesh(stadium, new THREE.BoxGeometry(50.4, 0.04, 0.45), lineMat, 0, 0.38, 50, false);
  const yardLineGeo = new THREE.BoxGeometry(50, 0.04, 0.32);
  for (let i = 0; i <= 10; i++) {
    const lz = -42 + i * stripeLen;
    placeMesh(stadium, yardLineGeo, lineMat, 0, 0.38, lz, false);
  }
  // Midfield Carnelian Red accent square
  placeMesh(stadium, new THREE.BoxGeometry(9, 0.05, 5.5), mats.carnelian, 0, 0.39, 0, false);
  const midfieldSignMat = createSignMaterial(ctx, 'C', '#B31B1B', '#FFFFFF', 128, 128, 0.08);
  const midfieldLogo = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), midfieldSignMat);
  midfieldLogo.rotation.x = -Math.PI / 2;
  midfieldLogo.position.set(0, 0.425, 0);
  stadium.add(midfieldLogo);

  // Bright yellow H-shaped goalposts at both ends
  function buildGoalpost(zPos, dir) {
    const gp = new THREE.Group();
    gp.position.set(0, 0.35, zPos);
    // Base post & gooseneck
    placeMesh(gp, new THREE.CylinderGeometry(0.14, 0.16, 3.1, 8), mats.goalpostYellow, 0, 1.55, dir * 1.1);
    const neck = placeMesh(gp, new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8), mats.goalpostYellow, 0, 3.1, dir * 0.55);
    neck.rotation.x = Math.PI / 2;
    // Crossbar
    const crossbar = placeMesh(gp, new THREE.CylinderGeometry(0.11, 0.11, 5.8, 8), mats.goalpostYellow, 0, 3.1, 0);
    crossbar.rotation.z = Math.PI / 2;
    // Left & right uprights
    placeMesh(gp, new THREE.CylinderGeometry(0.09, 0.1, 6.8, 8), mats.goalpostYellow, -2.85, 6.5, 0);
    placeMesh(gp, new THREE.CylinderGeometry(0.09, 0.1, 6.8, 8), mats.goalpostYellow, 2.85, 6.5, 0);
    // Tiny Carnelian Red wind ribbons
    placeMesh(gp, new THREE.BoxGeometry(0.12, 0.7, 0.25), mats.carnelian, -2.85, 10.1, 0, false);
    placeMesh(gp, new THREE.BoxGeometry(0.12, 0.7, 0.25), mats.carnelian, 2.85, 10.1, 0, false);
    stadium.add(gp);
  }
  buildGoalpost(-49.2, -1);
  buildGoalpost(49.2, 1);

  // Massive curved stone-and-concrete SCHOELLKOPF CRESCENT along East side (centered around world x = 566, z = 431 -> local x = +61, z = 0)
  const crescent = new THREE.Group();
  // Arc center sits West of the Crescent so the curve embraces the field gracefully
  const arcCenterX = -44;
  const baseRadius = 86;
  const arcSegments = 14;
  const arcSpan = 1.08; // ~62 degrees
  const wavingFlags = [];

  for (let s = 0; s < arcSegments; s++) {
    const theta = -arcSpan / 2 + ((s + 0.5) / arcSegments) * arcSpan;
    const segAngle = arcSpan / arcSegments;
    const segGroup = new THREE.Group();
    segGroup.position.set(arcCenterX + Math.cos(theta) * baseRadius, 0, Math.sin(theta) * baseRadius);
    segGroup.rotation.y = -theta;

    // 9 stepped concrete seating tiers rising outward (+X in local seg coords)
    const tiers = 9;
    for (let t = 0; t < tiers; t++) {
      const r = baseRadius + t * 2.55;
      const chordW = r * segAngle + 0.45;
      const tierH = 1.55 + t * 1.95;
      placeMesh(
        segGroup,
        new THREE.BoxGeometry(2.7, tierH, chordW),
        t % 2 === 0 ? mats.concrete : mats.limestone,
        t * 2.55,
        tierH / 2 - 0.1,
        0
      );
      // Carnelian Red bench accent on alternating tiers
      if (t % 2 === 1) {
        placeMesh(segGroup, new THREE.BoxGeometry(0.55, 0.22, chordW * 0.94), mats.carnelian, t * 2.55 - 0.8, tierH + 0.02, 0, false);
      }
    }

    // Outer classical limestone arcade wall along the back of the Crescent
    const outerR = baseRadius + tiers * 2.55;
    const outerW = outerR * segAngle + 0.5;
    placeMesh(segGroup, new THREE.BoxGeometry(2.2, 20.5, outerW), mats.limestone, tiers * 2.55 + 0.8, 10.1, 0);
    // Vertical stone buttress pier
    placeMesh(segGroup, new THREE.BoxGeometry(2.9, 21.4, 1.3), mats.warmStone, tiers * 2.55 + 1.0, 10.5, outerW / 2 - 0.4);
    // Upper Carnelian Red frieze band facing the field
    placeMesh(segGroup, new THREE.BoxGeometry(0.4, 1.5, outerW), mats.carnelian, tiers * 2.55 - 0.35, 19.3, 0, false);

    // Waving Big Red pennants along top rim (every 3rd segment)
    if (s % 3 === 1) {
      placeMesh(segGroup, new THREE.CylinderGeometry(0.08, 0.1, 5.2, 6), mats.crispWhite, tiers * 2.55 + 0.8, 22.8, 0, false);
      const flag = placeMesh(segGroup, new THREE.BoxGeometry(0.1, 1.4, 2.8), mats.carnelian, tiers * 2.55 + 0.8, 24.4, 1.4, false);
      wavingFlags.push({ mesh: flag, phase: s * 0.9 });
    }

    crescent.add(segGroup);
  }
  stadium.add(crescent);

  // Crescent main banner facing the field
  const crescentBannerMat = registerSign('SCHOELLKOPF CRESCENT · BIG RED', '#B31B1B', '#FFFFFF', 1024, 128, 0.3);
  placeMesh(stadium, new THREE.BoxGeometry(0.28, 2.4, 28), crescentBannerMat, 64.25, 19.3, 0, false);

  // West Press Box & Bleachers (world x = 434, z = 436 -> local x = -71, z = +5)
  const westStand = new THREE.Group();
  westStand.position.set(-54, 0, 5);
  stadium.add(westStand);

  // Lower West bleachers (4 tiers rising westward)
  for (let t = 0; t < 4; t++) {
    const h = 1.6 + t * 1.6;
    placeMesh(westStand, new THREE.BoxGeometry(2.6, h, 56), mats.concrete, -t * 2.6 + 15, h / 2, 0);
  }
  // Elevated Press Box at local x = -17 (world x = 434, z = 436)
  const pressX = -17;
  // Support piers
  for (const pz of [-16, -5.5, 5.5, 16]) {
    placeMesh(westStand, new THREE.BoxGeometry(3.2, 11.5, 2.2), mats.darkConcrete, pressX, 5.6, pz);
  }
  // Multi-level broadcast box
  placeMesh(westStand, new THREE.BoxGeometry(11, 7.2, 40), mats.concrete, pressX, 14.5, 0);
  placeMesh(westStand, new THREE.BoxGeometry(11.6, 0.9, 40.6), mats.carnelian, pressX, 18.4, 0);
  placeMesh(westStand, new THREE.BoxGeometry(10.2, 0.6, 39.2), mats.slateRoof, pressX, 19.1, 0);
  // Panoramic broadcast windows facing East toward field
  placeMesh(westStand, new THREE.BoxGeometry(0.3, 3.2, 35), mats.nightWindow, pressX + 5.55, 14.8, 0, false);
  const pressSignMat = registerSign('SCHOELLKOPF FIELD', '#111111', '#FFFFFF', 512, 96, 0.35);
  placeMesh(westStand, new THREE.BoxGeometry(0.2, 1.5, 18), pressSignMat, pressX + 5.65, 11.8, 0, false);

  // 4 Tall Stadium Floodlight Towers (using all 4 allowed PointLights in ctx.nightLights)
  const towerPositions = [
    [-39, -55],
    [39, -55],
    [-39, 55],
    [39, 55],
  ];
  for (const [tx, tz] of towerPositions) {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);
    // Concrete footing
    placeMesh(tower, new THREE.BoxGeometry(2.6, 2.5, 2.6), mats.darkConcrete, 0, 1.0, 0);
    // 32m tapered steel mast
    placeMesh(tower, new THREE.CylinderGeometry(0.32, 0.72, 32, 8), mats.steel, 0, 17, 0);
    // Angled LED floodlight bank facing field center (0, 0)
    const head = new THREE.Group();
    head.position.set(0, 33, 0);
    head.lookAt(0, 2, 0);
    placeMesh(head, new THREE.BoxGeometry(7.2, 3.8, 0.8), mats.jetBlack, 0, 0, 0);
    placeMesh(head, new THREE.BoxGeometry(6.6, 3.2, 0.25), mats.ledBank, 0, 0, 0.45, false);
    tower.add(head);

    // 1 PointLight per tower (4 total for the entire region)
    const light = new THREE.PointLight(0xfff4dd, 0, 145, 1.4);
    light.position.set(fieldX + tx * 0.85, fieldY + 32, fieldZ + tz * 0.85);
    group.add(light);
    if (ctx && Array.isArray(ctx.nightLights)) {
      ctx.nightLights.push(light);
    }

    stadium.add(tower);
  }

  anchors.schoellkopf = new THREE.Vector3(fieldX, fieldY + 1.5, fieldZ);

  // =========================================================================
  // 3. LYNAH RINK + GIANT GLOWING RUBBER FISH EASTER EGG — x = 573.3, z = 264.4
  // =========================================================================
  const lynahX = 573.3;
  const lynahZ = 264.4;
  const lynahY = getH(lynahX, lynahZ);
  const lynah = new THREE.Group();
  lynah.name = 'lynahRink';
  lynah.position.set(lynahX, lynahY, lynahZ);
  group.add(lynah);

  // Sunken foundation plinth
  placeMesh(lynah, new THREE.BoxGeometry(58, 4.2, 38), mats.darkConcrete, 0, -1.7, 0);
  // Brick arena body
  placeMesh(lynah, new THREE.BoxGeometry(54, 9.2, 34), mats.redBrick, 0, 5.0, 0);
  // Concrete structural pilasters along North & South walls
  const lynahPilasterGeo = new THREE.BoxGeometry(1.1, 9.4, 0.8);
  for (let i = -3; i <= 3; i++) {
    placeMesh(lynah, lynahPilasterGeo, mats.concrete, i * 8, 5.0, 17.2);
    placeMesh(lynah, lynahPilasterGeo, mats.concrete, i * 8, 5.0, -17.2);
  }
  // Curved barrel roof spanning the 34m width along the 54m length
  const barrelRadius = 19.5;
  const barrelArc = Math.PI * 0.68;
  const barrelGeo = new THREE.CylinderGeometry(
    barrelRadius,
    barrelRadius,
    55,
    18,
    1,
    false,
    -barrelArc / 2,
    barrelArc
  );
  barrelGeo.rotateZ(Math.PI / 2);
  const barrelRoof = placeMesh(lynah, barrelGeo, mats.barrelMetal, 0, 9.5 - Math.cos(barrelArc / 2) * barrelRadius + 0.2, 0);
  barrelRoof.receiveShadow = true;

  // Carnelian Red fascia trim along roof eaves
  placeMesh(lynah, new THREE.BoxGeometry(55.2, 0.9, 0.6), mats.carnelian, 0, 9.5, 17.2);
  placeMesh(lynah, new THREE.BoxGeometry(55.2, 0.9, 0.6), mats.carnelian, 0, 9.5, -17.2);

  // West entrance lobby & glass facade
  placeMesh(lynah, new THREE.BoxGeometry(6.5, 6.6, 22), mats.concrete, -29.5, 3.6, 0);
  placeMesh(lynah, new THREE.BoxGeometry(0.4, 4.4, 18), mats.nightWindow, -32.8, 2.8, 0, false);
  placeMesh(lynah, new THREE.BoxGeometry(7.2, 0.65, 22.8), mats.carnelian, -29.5, 7.1, 0);

  // Glowing "LYNAH RINK · BIG RED HOCKEY" banner on West entrance
  const lynahBannerMat = registerSign('LYNAH RINK · BIG RED HOCKEY', '#B31B1B', '#FFFFFF', 1024, 144, 0.4);
  placeMesh(lynah, new THREE.BoxGeometry(0.25, 2.2, 18.5), lynahBannerMat, -33.0, 8.6, 0, false);

  // Playful GIANT GLOWING RUBBER FISH Easter Egg pedestal out front (Cornell vs. Harvard tradition!)
  const fishX = lynahX - 38;
  const fishZ = lynahZ + 4;
  const fishY = getH(fishX, fishZ);
  const fishMonument = new THREE.Group();
  fishMonument.name = 'lynahRubberFish';
  fishMonument.position.set(fishX, fishY, fishZ);
  group.add(fishMonument);

  // Stepped trophy pedestal (sunk 2.5m below terrain)
  placeMesh(fishMonument, new THREE.CylinderGeometry(2.8, 3.2, 3.1, 12), mats.limestone, 0, -0.95, 0);
  placeMesh(fishMonument, new THREE.CylinderGeometry(2.1, 2.4, 1.3, 12), mats.carnelian, 0, 1.2, 0);
  placeMesh(fishMonument, new THREE.CylinderGeometry(2.25, 2.25, 0.25, 12), mats.crispWhite, 0, 1.95, 0);
  const fishPlaqueMat = registerSign('FISH ON THE ICE!', '#111111', '#FFFFFF', 384, 96, 0.35);
  placeMesh(fishMonument, new THREE.BoxGeometry(0.15, 0.65, 2.2), fishPlaqueMat, -2.25, 1.2, 0, false);

  // Glowing 3D Rubber Fish sculpture floating/mounted above pedestal
  const fishPivot = new THREE.Group();
  fishPivot.position.set(0, 3.5, 0);
  fishMonument.add(fishPivot);

  const fishGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3ce8c8,
    emissive: 0x1fd1b8,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.15,
  });
  const fishFinMat = new THREE.MeshStandardMaterial({
    color: 0xff6b57,
    emissive: 0xe04838,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });

  // Streamlined fish body
  const fishBody = placeMesh(fishPivot, new THREE.SphereGeometry(1.0, 16, 12), fishGlowMat, 0, 0, 0);
  fishBody.scale.set(1.85, 0.72, 0.48);
  // Forked tail fin
  const tailUpper = placeMesh(fishPivot, new THREE.BoxGeometry(1.1, 0.55, 0.12), fishFinMat, -2.05, 0.38, 0);
  tailUpper.rotation.z = 0.45;
  const tailLower = placeMesh(fishPivot, new THREE.BoxGeometry(1.1, 0.55, 0.12), fishFinMat, -2.05, -0.38, 0);
  tailLower.rotation.z = -0.45;
  // Dorsal fin
  const dorsal = placeMesh(fishPivot, new THREE.ConeGeometry(0.55, 0.95, 4), fishFinMat, 0.05, 0.85, 0);
  dorsal.rotation.z = 0.35;
  dorsal.scale.set(1.2, 1.0, 0.28);
  // Pectoral fins
  const pecL = placeMesh(fishPivot, new THREE.BoxGeometry(0.75, 0.12, 0.55), fishFinMat, 0.35, -0.25, 0.55);
  pecL.rotation.x = 0.4;
  const pecR = placeMesh(fishPivot, new THREE.BoxGeometry(0.75, 0.12, 0.55), fishFinMat, 0.35, -0.25, -0.55);
  pecR.rotation.x = -0.4;
  // Googly cartoon eyes
  placeMesh(fishPivot, new THREE.SphereGeometry(0.18, 8, 8), mats.crispWhite, 1.25, 0.22, 0.34, false);
  placeMesh(fishPivot, new THREE.SphereGeometry(0.09, 8, 8), mats.jetBlack, 1.36, 0.24, 0.44, false);
  placeMesh(fishPivot, new THREE.SphereGeometry(0.18, 8, 8), mats.crispWhite, 1.25, 0.22, -0.34, false);
  placeMesh(fishPivot, new THREE.SphereGeometry(0.09, 8, 8), mats.jetBlack, 1.36, 0.24, -0.44, false);

  anchors.lynahRink = new THREE.Vector3(lynahX, lynahY, lynahZ);

  // =========================================================================
  // 4. BARTON HALL — OSM center (317.1, 229.2), real 127m x 76m drill hall armory
  // =========================================================================
  const bartonX = 317.1;
  const bartonZ = 229.2;
  const bartonY = getH(bartonX, bartonZ);
  const barton = new THREE.Group();
  barton.name = 'bartonHall';
  barton.position.set(bartonX, bartonY, bartonZ);
  group.add(barton);

  // Sunken heavy stone foundation (extends 5m deep for slope grounding)
  placeMesh(barton, new THREE.BoxGeometry(118, 5.6, 70), mats.darkConcrete, 0, -2.4, 0);
  // Fortress-like Ithaca Llenroc stone perimeter walls
  placeMesh(barton, new THREE.BoxGeometry(114, 12.0, 66), mats.warmStone, 0, 6.2, 0);

  // Corner armory turrets / buttresses
  const turretGeo = new THREE.BoxGeometry(8.2, 16.5, 8.2);
  for (const [cx, cz] of [
    [-54.0, -30.0],
    [54.0, -30.0],
    [-54.0, 30.0],
    [54.0, 30.0],
  ]) {
    placeMesh(barton, turretGeo, mats.limestone, cx, 8.4, cz);
    placeMesh(barton, new THREE.BoxGeometry(8.8, 1.1, 8.8), mats.concrete, cx, 17.0, cz);
  }

  // Massive vaulted arched drill hall roof (spans 66m N-S, runs 110m E-W)
  const bartonR = 39.0;
  const bartonArc = Math.PI * 0.64;
  const bartonVaultGeo = new THREE.CylinderGeometry(
    bartonR,
    bartonR,
    110,
    20,
    1,
    false,
    -bartonArc / 2,
    bartonArc
  );
  bartonVaultGeo.rotateZ(Math.PI / 2);
  const bartonVaultY = 12.2 - Math.cos(bartonArc / 2) * bartonR;
  placeMesh(barton, bartonVaultGeo, mats.slateRoof, 0, bartonVaultY, 0);

  // Exterior arched steel structural ribs along the vaulted roof
  const ribArcGeo = new THREE.TorusGeometry(bartonR + 0.22, 0.36, 6, 20, bartonArc);
  for (let i = -4; i <= 4; i++) {
    const rib = new THREE.Mesh(ribArcGeo, mats.steel);
    rib.position.set(i * 12.5, bartonVaultY, 0);
    rib.rotation.y = Math.PI / 2;
    rib.rotation.z = (Math.PI - bartonArc) / 2;
    barton.add(rib);
  }

  // Raised clerestory window monitor along the ridge of the vaulted roof
  placeMesh(barton, new THREE.BoxGeometry(92, 3.4, 9.6), mats.slateRoof, 0, bartonVaultY + bartonR + 1.2, 0);
  placeMesh(barton, new THREE.BoxGeometry(88, 1.8, 10.0), mats.nightWindow, 0, bartonVaultY + bartonR + 0.9, 0, false);
  // Lower arched facade windows along North & South stone walls
  makeWindowGrid(barton, mats.nightWindow, 13, 1, 90, 0, 3.2, 5.2, 0.35, 0, 6.6, 33.1, 0);
  makeWindowGrid(barton, mats.nightWindow, 13, 1, 90, 0, 3.2, 5.2, 0.35, 0, 6.6, -33.1, 0);

  // Grand stone entrance portal on North facade
  placeMesh(barton, new THREE.BoxGeometry(16, 10.5, 4.0), mats.limestone, 0, 5.4, -34.6);
  placeMesh(barton, new THREE.BoxGeometry(16.8, 0.9, 4.4), mats.carnelian, 0, 11.0, -34.6);
  const bartonSignMat = registerSign('BARTON HALL', '#111111', '#FFFFFF', 512, 96, 0.25);
  placeMesh(barton, new THREE.BoxGeometry(11.0, 1.6, 0.2), bartonSignMat, 0, 9.0, -36.7, false);

  anchors.bartonHall = new THREE.Vector3(bartonX, bartonY, bartonZ);

  // =========================================================================
  // 5. STOCKING HALL & CORNELL DAIRY BAR — x = 815, z = -35
  // =========================================================================
  const stockingX = 815;
  const stockingZ = -35;
  const stockingY = getH(stockingX, stockingZ);
  const stocking = new THREE.Group();
  stocking.name = 'stockingHallDairyBar';
  stocking.position.set(stockingX, stockingY, stockingZ);
  group.add(stocking);

  // Sunken foundation
  placeMesh(stocking, new THREE.BoxGeometry(48, 4.2, 28), mats.darkConcrete, 0, -1.7, 0);
  // Main collegiate food-science building
  placeMesh(stocking, new THREE.BoxGeometry(44, 13.0, 24), mats.redBrick, 0, 6.8, 0);
  placeMesh(stocking, new THREE.BoxGeometry(45.2, 1.0, 25.2), mats.limestone, 0, 13.6, 0);
  // Modern glass atrium facade facing West
  placeMesh(stocking, new THREE.BoxGeometry(0.45, 9.5, 16), mats.nightWindow, -22.1, 6.2, 0, false);
  makeWindowGrid(stocking, mats.nightWindow, 7, 2, 34, 5.2, 2.6, 2.4, 0.35, 0, 7.2, 12.1, 0);
  makeWindowGrid(stocking, mats.nightWindow, 7, 2, 34, 5.2, 2.6, 2.4, 0.35, 0, 7.2, -12.1, 0);

  // Cornell Dairy Bar Pavilion projecting on West/SW corner
  const dairyPavilion = new THREE.Group();
  dairyPavilion.position.set(-24.5, 0, 4);
  stocking.add(dairyPavilion);
  placeMesh(dairyPavilion, new THREE.BoxGeometry(8.5, 5.4, 14.5), mats.creamStone, 0, 2.9, 0);
  placeMesh(dairyPavilion, new THREE.BoxGeometry(0.35, 3.2, 11.5), mats.nightWindow, -4.3, 2.3, 0, false);

  // Crisp red-and-white striped Dairy Bar awning (12 alternating angled slats)
  const stripeCount = 12;
  const awningLen = 14.0;
  const slatW = awningLen / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const az = -awningLen / 2 + (i + 0.5) * slatW;
    const mat = i % 2 === 0 ? mats.carnelian : mats.crispWhite;
    const slat = placeMesh(dairyPavilion, new THREE.BoxGeometry(3.4, 0.16, slatW), mat, -5.8, 4.4, az);
    slat.rotation.z = 0.28;
    // Vertical valance flap
    placeMesh(dairyPavilion, new THREE.BoxGeometry(0.14, 0.65, slatW), mat, -7.4, 3.65, az, false);
  }

  // Glowing "CORNELL DAIRY BAR" marquee sign
  const dairySignMat = registerSign('CORNELL DAIRY BAR', '#B31B1B', '#FFFFFF', 768, 128, 0.55);
  placeMesh(dairyPavilion, new THREE.BoxGeometry(0.35, 1.75, 12.2), dairySignMat, -4.45, 5.95, 0, false);

  // Whimsical GIANT 3D SWIRL ICE CREAM CONE sculpture out front
  const coneX = stockingX - 36;
  const coneZ = stockingZ + 4;
  const coneY = getH(coneX, coneZ);
  const coneMonument = new THREE.Group();
  coneMonument.name = 'dairyBarIceCreamCone';
  coneMonument.position.set(coneX, coneY, coneZ);
  group.add(coneMonument);

  // Grounded circular plaza plinth
  placeMesh(coneMonument, new THREE.CylinderGeometry(2.6, 3.0, 3.0, 14), mats.limestone, 0, -1.0, 0);
  placeMesh(coneMonument, new THREE.CylinderGeometry(2.0, 2.2, 0.7, 14), mats.carnelian, 0, 0.85, 0);

  const iceCreamPivot = new THREE.Group();
  iceCreamPivot.position.set(0, 1.2, 0);
  coneMonument.add(iceCreamPivot);

  // Inverted waffle cone
  const coneMesh = placeMesh(iceCreamPivot, new THREE.ConeGeometry(1.25, 3.2, 14), mats.waffleCone, 0, 1.65, 0);
  coneMesh.rotation.x = Math.PI;
  // Crisp white paper cone collar
  placeMesh(iceCreamPivot, new THREE.CylinderGeometry(1.18, 0.85, 0.9, 14, 1, true), mats.crispWhite, 0, 2.1, 0, false);

  // 4 stacked soft-serve swirl tiers (vanilla + berry-carnelian swirl)
  const swirlSpecs = [
    { r: 1.15, tube: 0.42, y: 3.35, mat: mats.vanillaSwirl },
    { r: 0.92, tube: 0.38, y: 3.92, mat: mats.berrySwirl },
    { r: 0.68, tube: 0.33, y: 4.45, mat: mats.vanillaSwirl },
    { r: 0.42, tube: 0.26, y: 4.92, mat: mats.berrySwirl },
  ];
  for (const s of swirlSpecs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(s.r, s.tube, 10, 18), s.mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = s.y;
    ring.castShadow = true;
    iceCreamPivot.add(ring);
  }
  // Curly soft-serve tip + shiny Carnelian Red cherry on top
  const tip = placeMesh(iceCreamPivot, new THREE.ConeGeometry(0.48, 0.95, 12), mats.vanillaSwirl, 0, 5.45, 0);
  tip.rotation.z = 0.22;
  placeMesh(iceCreamPivot, new THREE.SphereGeometry(0.32, 10, 10), mats.carnelian, 0.28, 5.75, 0.15);

  anchors.dairyBar = new THREE.Vector3(stockingX - 24, stockingY + 1, stockingZ + 4);

  // =========================================================================
  // 6. BAILEY HALL — x = 368.7, z = -135.7
  // =========================================================================
  const baileyX = 368.7;
  const baileyZ = -135.7;
  const baileyY = getH(baileyX, baileyZ);
  const bailey = new THREE.Group();
  bailey.name = 'baileyHall';
  bailey.position.set(baileyX, baileyY, baileyZ);
  group.add(bailey);

  // Paved Bailey Plaza terrace & grounded plinth
  placeMesh(bailey, new THREE.BoxGeometry(44, 4.0, 54), mats.limestone, 0, -1.7, 6);
  // Wide neoclassical entry steps on South plaza face
  for (let i = 0; i < 4; i++) {
    placeMesh(bailey, new THREE.BoxGeometry(24 + i * 1.4, 0.4, 1.5), mats.creamStone, 0, 0.4 + (3 - i) * 0.35, 19.5 + i * 1.3);
  }
  // Main classical auditorium body + curved rear semi-circular apse
  placeMesh(bailey, new THREE.BoxGeometry(32, 13.5, 28), mats.creamStone, 0, 7.0, 0);
  placeMesh(bailey, new THREE.CylinderGeometry(15.5, 15.5, 13.0, 18, 1, false, Math.PI / 2, Math.PI), mats.creamStone, 0, 6.8, -14);
  // Roof parapet & slate crown
  placeMesh(bailey, new THREE.BoxGeometry(33.4, 1.1, 29.4), mats.limestone, 0, 14.1, 0);
  placeMesh(bailey, new THREE.BoxGeometry(28, 2.2, 24), mats.slateRoof, 0, 15.5, -2);

  // Grand front portico with 6 classical white Ionic columns (facing South, z = +17.8)
  for (let i = 0; i < 6; i++) {
    const cx = -11.5 + i * 4.6;
    // Column base
    placeMesh(bailey, new THREE.BoxGeometry(1.5, 0.7, 1.5), mats.crispWhite, cx, 2.0, 17.8);
    // Fluted-look crisp white column shaft
    placeMesh(bailey, new THREE.CylinderGeometry(0.52, 0.6, 10.0, 12), mats.crispWhite, cx, 7.3, 17.8);
    // Ionic capital with twin volute scrolls
    placeMesh(bailey, new THREE.BoxGeometry(1.45, 0.45, 1.3), mats.crispWhite, cx, 12.5, 17.8);
    const volL = placeMesh(bailey, new THREE.CylinderGeometry(0.24, 0.24, 1.1, 8), mats.crispWhite, cx - 0.65, 12.35, 17.8, false);
    volL.rotation.x = Math.PI / 2;
    const volR = placeMesh(bailey, new THREE.CylinderGeometry(0.24, 0.24, 1.1, 8), mats.crispWhite, cx + 0.65, 12.35, 17.8, false);
    volR.rotation.x = Math.PI / 2;
  }

  // Entablature & triangular classical pediment above columns
  placeMesh(bailey, new THREE.BoxGeometry(27.5, 1.8, 5.2), mats.crispWhite, 0, 13.7, 16.5);
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-14.2, 0);
  pedimentShape.lineTo(14.2, 0);
  pedimentShape.lineTo(0, 4.2);
  pedimentShape.closePath();
  const pedimentGeo = new THREE.ExtrudeGeometry(pedimentShape, { depth: 5.0, bevelEnabled: false });
  placeMesh(bailey, pedimentGeo, mats.crispWhite, 0, 14.6, 14.0);

  // "BAILEY HALL" frieze sign & warm lobby windows behind colonnade
  const baileySignMat = registerSign('BAILEY HALL', '#FFFFFF', '#B31B1B', 512, 96, 0.25);
  placeMesh(bailey, new THREE.BoxGeometry(11, 1.15, 0.2), baileySignMat, 0, 13.7, 19.2, false);
  makeWindowGrid(bailey, mats.nightWindow, 5, 1, 19, 0, 2.2, 6.5, 0.35, 0, 6.5, 14.1, 0);

  anchors.baileyHall = new THREE.Vector3(baileyX, baileyY, baileyZ);

  // =========================================================================
  // 7. MANN LIBRARY — x = 683.3, z = -83.0
  // =========================================================================
  const mannX = 683.3;
  const mannZ = -83.0;
  const mannY = getH(mannX, mannZ);
  const mann = new THREE.Group();
  mann.name = 'mannLibrary';
  mann.position.set(mannX, mannY, mannZ);
  group.add(mann);

  // Sunken foundation & Ag Quad entrance terrace
  placeMesh(mann, new THREE.BoxGeometry(30, 4.2, 52), mats.darkConcrete, 0, -1.7, 0);
  // Main 4-story limestone & brick library volume (oriented N-S overlooking Ag Quad to the West)
  placeMesh(mann, new THREE.BoxGeometry(24, 15.2, 46), mats.limestone, 0, 7.9, 0);
  // Recessed glass top reading-room penthouse
  placeMesh(mann, new THREE.BoxGeometry(19, 3.8, 38), mats.nightWindow, 0, 17.3, 0);
  placeMesh(mann, new THREE.BoxGeometry(20.6, 0.8, 39.6), mats.slateRoof, 0, 19.5, 0);

  // Horizontal mid-century limestone spandrel bands
  for (const hy of [4.6, 9.2, 13.8]) {
    placeMesh(mann, new THREE.BoxGeometry(24.8, 0.7, 46.8), mats.creamStone, 0, hy, 0);
  }
  // Tall reading-room curtain-wall windows on West (Ag Quad) & East faces
  makeWindowGrid(mann, mats.nightWindow, 9, 3, 38, 9.0, 2.8, 2.7, 0.35, -12.1, 8.0, 0, Math.PI / 2);
  makeWindowGrid(mann, mats.nightWindow, 9, 3, 38, 9.0, 2.8, 2.7, 0.35, 12.1, 8.0, 0, Math.PI / 2);

  // West entrance canopy, steps, & "MANN LIBRARY" sign
  placeMesh(mann, new THREE.BoxGeometry(5.5, 0.6, 16), mats.carnelian, -14.5, 4.4, 0);
  placeMesh(mann, new THREE.CylinderGeometry(0.25, 0.25, 4.4, 8), mats.crispWhite, -16.6, 2.2, -6.5);
  placeMesh(mann, new THREE.CylinderGeometry(0.25, 0.25, 4.4, 8), mats.crispWhite, -16.6, 2.2, 6.5);
  const mannSignMat = registerSign('MANN LIBRARY', '#111111', '#FFFFFF', 512, 96, 0.3);
  placeMesh(mann, new THREE.BoxGeometry(0.2, 1.35, 10.5), mannSignMat, -17.35, 4.9, 0, false);

  anchors.mannLibrary = new THREE.Vector3(mannX, mannY, mannZ);

  // =========================================================================
  // 8. THE STATLER HOTEL — OSM center (194.3, 183.6) (East side of Feeney Way / East Ave)
  // =========================================================================
  const statlerX = 194.3;
  const statlerZ = 183.6;
  const statlerY = getH(statlerX, statlerZ);
  const statler = new THREE.Group();
  statler.name = 'statlerHotel';
  statler.position.set(statlerX, statlerY, statlerZ);
  group.add(statler);

  // Sunken limestone foundation & stepped terrace podium
  placeMesh(statler, new THREE.BoxGeometry(36, 4.6, 38), mats.darkConcrete, 2, -2.1, 0);
  placeMesh(statler, new THREE.BoxGeometry(28, 7.2, 34), mats.limestone, -6, 3.6, 0);

  // Main 9-story cream limestone hotel tower (matched to Street View!)
  placeMesh(statler, new THREE.BoxGeometry(22, 29.0, 22), mats.limestone, 3, 14.5, 0);
  placeMesh(statler, new THREE.BoxGeometry(23.2, 1.2, 23.2), mats.creamStone, 3, 29.4, 0);
  placeMesh(statler, new THREE.BoxGeometry(14, 3.2, 12), mats.concrete, 3, 31.2, 0);

  // Crisp recessed sky-reflective hotel room windows with architectural mullions (matched to Street View)
  const sgCanvas = document.createElement('canvas');
  sgCanvas.width = 128;
  sgCanvas.height = 128;
  const sgCtx = sgCanvas.getContext('2d');
  const sgGrad = sgCtx.createLinearGradient(0, 0, 0, 128);
  sgGrad.addColorStop(0, '#6b8fb0');
  sgGrad.addColorStop(0.6, '#324a61');
  sgGrad.addColorStop(1, '#203040');
  sgCtx.fillStyle = sgGrad;
  sgCtx.fillRect(0, 0, 128, 128);
  sgCtx.fillStyle = 'rgba(220,240,255,0.22)';
  sgCtx.beginPath();
  sgCtx.moveTo(16, 0); sgCtx.lineTo(54, 0); sgCtx.lineTo(22, 128); sgCtx.lineTo(0, 128); sgCtx.closePath();
  sgCtx.fill();
  sgCtx.strokeStyle = '#dfd9cc';
  sgCtx.lineWidth = 6;
  sgCtx.strokeRect(3, 3, 122, 122);
  sgCtx.fillStyle = '#dfd9cc';
  sgCtx.fillRect(62, 0, 4, 128);
  sgCtx.fillRect(0, 62, 128, 4);
  const sgTex = new THREE.CanvasTexture(sgCanvas);
  sgTex.colorSpace = THREE.SRGBColorSpace;
  const statlerGlassMat = new THREE.MeshStandardMaterial({ map: sgTex, roughness: 0.26, metalness: 0.35 });
  makeWindowGrid(statler, statlerGlassMat, 6, 7, 17, 20.0, 1.6, 1.8, 0.3, 3, 17.5, 11.1, 0);
  makeWindowGrid(statler, statlerGlassMat, 6, 7, 17, 20.0, 1.6, 1.8, 0.3, 3, 17.5, -11.1, 0);
  makeWindowGrid(statler, statlerGlassMat, 6, 7, 17, 20.0, 1.6, 1.8, 0.3, -8.1, 17.5, 0, Math.PI / 2);

  // Lower 3-story Statler Hall / banquet wing to the East
  placeMesh(statler, new THREE.BoxGeometry(20, 11.2, 24), mats.limestone, 18, 5.9, 2);
  makeWindowGrid(statler, mats.nightWindow, 5, 2, 15, 4.4, 2.0, 2.2, 0.35, 18, 6.2, 14.1, 0);

  // Red-awning hotel entrance & porte-cochère on West arrival side
  const porte = new THREE.Group();
  porte.position.set(-18.5, 0, 0);
  statler.add(porte);

  // Porte-cochère roof deck supported by 4 crisp white columns
  placeMesh(porte, new THREE.BoxGeometry(9.5, 1.1, 13.5), mats.creamStone, 0, 5.6, 0);
  for (const [px, pz] of [
    [-3.8, -5.8],
    [-3.8, 5.8],
    [3.8, -5.8],
    [3.8, 5.8],
  ]) {
    placeMesh(porte, new THREE.CylinderGeometry(0.4, 0.45, 5.4, 10), mats.crispWhite, px, 2.7, pz);
  }
  // Signature Carnelian Red hotel awning extending from lobby under porte-cochère
  const awning = placeMesh(porte, new THREE.BoxGeometry(5.6, 0.35, 7.6), mats.carnelian, 1.6, 4.1, 0);
  awning.rotation.z = 0.16;
  placeMesh(porte, new THREE.BoxGeometry(0.22, 0.85, 7.6), mats.carnelian, -1.2, 3.4, 0, false);

  // Glowing "THE STATLER HOTEL" fascia sign
  const statlerSignMat = registerSign('THE STATLER HOTEL', '#B31B1B', '#FFFFFF', 640, 112, 0.4);
  placeMesh(porte, new THREE.BoxGeometry(0.22, 1.25, 10.6), statlerSignMat, -4.85, 5.6, 0, false);
  // Warm glass revolving lobby doors
  placeMesh(porte, new THREE.BoxGeometry(0.35, 3.2, 6.4), mats.nightWindow, 4.5, 1.8, 0, false);

  anchors.statlerHotel = new THREE.Vector3(statlerX, statlerY, statlerZ);

  // =========================================================================
  // ANIMATIONS & WEATHER / NIGHT REACTIVITY
  // =========================================================================
  const WEATHER_COLORS = {
    clear: new THREE.Color(0xffb830),  // warm gold
    rain: new THREE.Color(0x00e5ff),   // electric cyan
    winter: new THREE.Color(0xcfefff), // icy white-blue
  };
  const currentWeatherColor = WEATHER_COLORS.clear.clone();
  const whiteColor = new THREE.Color(0xffffff);

  if (ctx && Array.isArray(ctx.animatables)) {
    ctx.animatables.push({
      update(t, dt, state) {
        const weather = state && state.weather ? state.weather : 'clear';
        const isNight = Boolean(state && state.isNight);
        const targetColor = WEATHER_COLORS[weather] || WEATHER_COLORS.clear;

        // Smoothly transition Weather Machine emissive color
        const lerpRate = Math.min(1, (dt || 0.016) * 3.5);
        currentWeatherColor.lerp(targetColor, lerpRate);
        weatherGlowMat.emissive.copy(currentWeatherColor);
        weatherGlowMat.color.copy(currentWeatherColor).lerp(whiteColor, 0.35);

        const pulse = 0.85 + 0.3 * Math.sin(t * 3.4);
        weatherGlowMat.emissiveIntensity = (isNight ? 2.6 : 1.35) * pulse;

        // Rotate Weather Machine parabolic dish & Tesla energy rings
        dishYaw.rotation.y = t * 0.55;
        dishTilt.rotation.x = -0.5 + Math.sin(t * 0.75) * 0.14;
        plasmaOrb.rotation.y = t * 1.4;
        plasmaOrb.rotation.x = t * 0.9;
        const orbScale = 0.96 + 0.08 * Math.sin(t * 4.2);
        plasmaOrb.scale.setScalar(orbScale);
        energyRing1.rotation.z = t * 1.6;
        energyRing1.rotation.y = t * 0.8;
        energyRing2.rotation.x = Math.PI / 2 + t * 1.3;
        energyRing2.rotation.z = -t * 1.1;

        // Playful bobbing & gentle showcase spin for Lynah Rink's glowing rubber fish
        fishPivot.position.y = 3.5 + Math.sin(t * 2.1) * 0.22;
        fishPivot.rotation.y = t * 0.65;
        fishPivot.rotation.z = Math.sin(t * 3.2) * 0.08;
        fishGlowMat.emissiveIntensity = (isNight ? 1.45 : 0.65) + 0.15 * Math.sin(t * 2.6);

        // Slow playful spin for the Dairy Bar giant swirl ice cream cone
        iceCreamPivot.rotation.y = t * 0.4;

        // Waving Carnelian Red pennants atop Schoellkopf Crescent
        for (const f of wavingFlags) {
          f.mesh.rotation.y = Math.sin(t * 3.6 + f.phase) * 0.25;
        }

        // Nighttime glow for windows, LED floodlight banks, and backlit signs
        mats.nightWindow.emissiveIntensity = isNight ? 1.15 : 0.14;
        mats.ledBank.emissiveIntensity = isNight ? 2.8 : 0.25;
        for (const entry of nightSignMaterials) {
          entry.mat.emissiveIntensity = isNight ? entry.night : entry.day;
        }
      },
    });
  }

  if (ctx && ctx.scene) {
    ctx.scene.add(group);
  }

  return { group, anchors };
}
