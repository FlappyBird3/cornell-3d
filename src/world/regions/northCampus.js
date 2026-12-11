import * as THREE from 'three';

/**
 * CORNELL SIMULATOR — North Campus & Fall Creek Gorge Region
 * Coordinates in meters relative to Arts Quad origin (lat 42.4480, lon -76.4846).
 * +X = East, -Z = North, +Y = Up.
 */
export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'Region_NorthCampus';

  const anchors = {};
  const nightLights = Array.isArray(ctx.nightLights) ? ctx.nightLights : [];
  const animatables = Array.isArray(ctx.animatables) ? ctx.animatables : [];
  const getH = (x, z) => (typeof ctx.getHeight === 'function' ? ctx.getHeight(x, z) : 0);

  // ---------------------------------------------------------------------------
  // Shared Material Palette (Carnelian Red #B31B1B, Jet Black #111111, Crisp White #FFFFFF + authentic materials)
  // ---------------------------------------------------------------------------
  const mat = {
    carnelian: new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.45, metalness: 0.08 }),
    carnelianDark: new THREE.MeshStandardMaterial({ color: 0x821212, roughness: 0.55, metalness: 0.08 }),
    jetBlack: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5, metalness: 0.25 }),
    charcoal: new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.55, metalness: 0.35 }),
    crispWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.05 }),
    offWhite: new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.65, metalness: 0.04 }),
    brickRed: new THREE.MeshStandardMaterial({ color: 0x9b3930, roughness: 0.84, metalness: 0.03 }),
    brickWarm: new THREE.MeshStandardMaterial({ color: 0xa94a3c, roughness: 0.82, metalness: 0.03 }),
    limestone: new THREE.MeshStandardMaterial({ color: 0xd9d1c2, roughness: 0.78, metalness: 0.02 }),
    gorgeStone: new THREE.MeshStandardMaterial({ color: 0x5c6168, roughness: 0.92, metalness: 0.04 }),
    slateRoof: new THREE.MeshStandardMaterial({ color: 0x343a44, roughness: 0.68, metalness: 0.14 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xc5c3bc, roughness: 0.84, metalness: 0.04 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xd4dae0, roughness: 0.24, metalness: 0.86 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.8, metalness: 0.04 }),
    timberWarm: new THREE.MeshStandardMaterial({ color: 0xa87648, roughness: 0.72, metalness: 0.04 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x2b2d32, roughness: 0.92, metalness: 0.05 }),
    glassDay: new THREE.MeshStandardMaterial({
      color: 0x7ab0d1,
      roughness: 0.15,
      metalness: 0.38,
      transparent: true,
      opacity: 0.78,
    }),
    warmWindow: new THREE.MeshStandardMaterial({
      color: 0xffe4a3,
      emissive: 0xffb347,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.1,
    }),
    atriumGlass: new THREE.MeshStandardMaterial({
      color: 0xd6ecff,
      emissive: 0xffc96b,
      emissiveIntensity: 0.45,
      roughness: 0.16,
      metalness: 0.22,
      transparent: true,
      opacity: 0.84,
    }),
    lampGlobe: new THREE.MeshStandardMaterial({
      color: 0xfff6de,
      emissive: 0xffd27a,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    }),
    interiorGlow: new THREE.MeshStandardMaterial({
      color: 0xffdf9e,
      emissive: 0xffb340,
      emissiveIntensity: 1.15,
      roughness: 0.4,
    }),
    pineGreen: new THREE.MeshStandardMaterial({ color: 0x224d34, roughness: 0.88 }),
    pineDark: new THREE.MeshStandardMaterial({ color: 0x183825, roughness: 0.9 }),
    lakeWater: new THREE.MeshStandardMaterial({
      color: 0x2c83a6,
      emissive: 0x0d3647,
      emissiveIntensity: 0.2,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.86,
    }),
    waterSheet: new THREE.MeshStandardMaterial({
      color: 0xd8f8ff,
      emissive: 0x56c8e8,
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    }),
    foamMat: new THREE.MeshStandardMaterial({
      color: 0xf4fcff,
      emissive: 0x9be6fa,
      emissiveIntensity: 0.2,
      roughness: 0.6,
      transparent: true,
      opacity: 0.72,
    }),
    mistMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
    skinTone: new THREE.MeshStandardMaterial({ color: 0xd9a78b, roughness: 0.75 }),
    mustard: new THREE.MeshStandardMaterial({ color: 0xe6b822, roughness: 0.45 }),
  };

  const signMaterials = [];
  const waterfallSheets = [];
  const mistPuffs = [];
  const truckSteamPuffs = [];
  const studentNodes = [];

  // ---------------------------------------------------------------------------
  // Geometry & Placement Helpers
  // ---------------------------------------------------------------------------
  function addBox(parent, w, h, d, material, x, y, z, shadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }

  function addCyl(parent, rt, rb, h, segs, material, x, y, z, shadow = true) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }

  function addGableRoof(parent, width, height, depth, material, x, y, z, alongZ = true) {
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2, 0);
    shape.lineTo(width / 2, 0);
    shape.lineTo(0, height);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geo.translate(0, 0, -depth / 2);

    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    if (!alongZ) mesh.rotation.y = Math.PI / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function makeSignPanel(w, h, text, bg, fg, texW = 512, texH = 96, frameMat = mat.jetBlack) {
    const holder = new THREE.Group();
    const depth = 0.14;
    addBox(holder, w + 0.16, h + 0.16, depth, frameMat, 0, 0, 0, true);

    let signMat;
    if (typeof ctx.makeSignTexture === 'function') {
      const tex = ctx.makeSignTexture(text, bg, fg, texW, texH);
      signMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.45,
        roughness: 0.32,
      });
    } else {
      signMat = new THREE.MeshStandardMaterial({
        color: bg,
        emissive: bg,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      });
    }
    signMaterials.push(signMat);

    const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat);
    front.position.set(0, 0, depth / 2 + 0.01);
    holder.add(front);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat);
    back.position.set(0, 0, -depth / 2 - 0.01);
    back.rotation.y = Math.PI;
    holder.add(back);

    return holder;
  }

  function addWindowGrid(parent, cols, rows, spanW, spanH, winW, winH, x, y, z, rotY, material = mat.warmWindow) {
    const panelGroup = new THREE.Group();
    panelGroup.position.set(x, y, z);
    panelGroup.rotation.y = rotY;
    for (let c = 0; c < cols; c++) {
      const px = cols === 1 ? 0 : -spanW / 2 + (c / (cols - 1)) * spanW;
      for (let r = 0; r < rows; r++) {
        const py = rows === 1 ? 0 : -spanH / 2 + (r / (rows - 1)) * spanH;
        const win = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.14), material);
        win.position.set(px, py, 0);
        panelGroup.add(win);
      }
    }
    parent.add(panelGroup);
    return panelGroup;
  }

  function addLampPost(parent, x, y, z, height = 4.4) {
    const lp = new THREE.Group();
    lp.position.set(x, y, z);
    addCyl(lp, 0.18, 0.24, 0.7, 8, mat.jetBlack, 0, 0.35, 0, true);
    addCyl(lp, 0.07, 0.1, height, 8, mat.jetBlack, 0, height / 2, 0, true);
    addCyl(lp, 0.12, 0.12, 0.14, 8, mat.carnelian, 0, height - 0.55, 0, false);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat.lampGlobe);
    globe.position.set(0, height + 0.14, 0);
    lp.add(globe);
    addCyl(lp, 0.04, 0.24, 0.18, 8, mat.jetBlack, 0, height + 0.38, 0, false);
    parent.add(lp);
    return lp;
  }

  function addPineTree(parent, x, y, z, scale = 1.0) {
    const tree = new THREE.Group();
    tree.position.set(x, y, z);
    // Sink trunk 1.6m below y so it stays grounded on slopes
    addCyl(tree, 0.22 * scale, 0.34 * scale, 4.2 * scale, 7, mat.timber, 0, 0.5 * scale, 0, true);
    const tiers = [
      { r: 2.35, h: 3.6, ty: 3.1, m: mat.pineDark },
      { r: 1.85, h: 3.2, ty: 5.1, m: mat.pineGreen },
      { r: 1.25, h: 2.7, ty: 6.9, m: mat.pineGreen },
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r * scale, t.h * scale, 7), t.m);
      cone.position.y = t.ty * scale;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
    parent.add(tree);
    return tree;
  }

  // ---------------------------------------------------------------------------
  // 1. LOUIE'S LUNCH FOOD TRUCK (x = 248, z = -515 — Wait Ave & Thurston Ave)
  // ---------------------------------------------------------------------------
  function buildLouiesLunch() {
    const x = 248;
    const z = -515;
    const y = getH(x, z);

    const site = new THREE.Group();
    site.name = 'LouiesLunch';
    site.position.set(x, y, z);
    site.rotation.y = 0.22;

    // Grounded asphalt/concrete pull-off pad sunk 3m below terrain
    addBox(site, 13.0, 3.1, 8.2, mat.asphalt, 0, -1.48, 0.6, true);
    addBox(site, 13.3, 0.16, 0.32, mat.crispWhite, 0, 0.1, 4.6, false);
    addBox(site, 13.3, 0.16, 0.32, mat.crispWhite, 0, 0.1, -3.4, false);

    const truck = new THREE.Group();
    truck.position.set(0, 0.08, -0.35);
    site.add(truck);

    // Chassis rail
    addBox(truck, 7.4, 0.28, 2.35, mat.jetBlack, 0, 0.56, 0, true);

    // Main 1985 repurposed fire rescue truck box (~7.5m total length, 2.6m wide, 3.2m tall)
    // Lower Carnelian Red body (rear cargo/kitchen section)
    addBox(truck, 5.45, 1.35, 2.6, mat.carnelian, -0.95, 1.32, 0, true);
    // Crisp White upper stripe & roof section
    addBox(truck, 5.45, 1.15, 2.6, mat.crispWhite, -0.95, 2.57, 0, true);
    // Bold Carnelian roof trim & jet-black rescue beltline
    addBox(truck, 5.52, 0.12, 2.66, mat.jetBlack, -0.95, 1.98, 0, false);
    addBox(truck, 5.5, 0.16, 2.64, mat.carnelian, -0.95, 3.18, 0, true);

    // Front cab (x = +1.78 to +3.72)
    addBox(truck, 1.95, 1.35, 2.52, mat.carnelian, 2.75, 1.32, 0, true);
    addBox(truck, 1.65, 1.05, 2.48, mat.crispWhite, 2.6, 2.52, 0, true);
    addBox(truck, 1.7, 0.14, 2.52, mat.carnelian, 2.6, 3.1, 0, true);

    // Cab windshield & side windows
    addBox(truck, 0.12, 0.82, 2.18, mat.glassDay, 3.43, 2.48, 0, false);
    addBox(truck, 0.95, 0.72, 2.54, mat.glassDay, 2.48, 2.48, 0, false);
    // Front grille & chrome bumpers
    addBox(truck, 0.16, 0.58, 1.45, mat.steel, 3.74, 1.24, 0, false);
    addBox(truck, 0.34, 0.28, 2.74, mat.steel, 3.84, 0.72, 0, true); // Front chrome bumper
    addBox(truck, 0.28, 0.26, 2.72, mat.steel, -3.76, 0.72, 0, true); // Rear chrome bumper

    // Headlights & emergency-style roof marker beacons
    for (const sz of [-0.95, 0.95]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), mat.lampGlobe);
      hl.rotation.z = Math.PI / 2;
      hl.position.set(3.75, 1.22, sz);
      truck.add(hl);

      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 8), mat.carnelian);
      beacon.position.set(2.95, 3.26, sz * 0.75);
      truck.add(beacon);
    }

    // 4 rubber tires with whitewall hubs
    const wheelCoords = [
      [-2.15, 0.48, 1.28],
      [-2.15, 0.48, -1.28],
      [2.55, 0.48, 1.28],
      [2.55, 0.48, -1.28],
    ];
    for (const [wx, wy, wz] of wheelCoords) {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.34, 14), mat.jetBlack);
      tire.rotation.x = Math.PI / 2;
      tire.castShadow = true;
      wheelGroup.add(tire);

      const whitewall = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.36, 14), mat.crispWhite);
      whitewall.rotation.x = Math.PI / 2;
      wheelGroup.add(whitewall);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.38, 10), mat.steel);
      hub.rotation.x = Math.PI / 2;
      wheelGroup.add(hub);

      truck.add(wheelGroup);
    }

    // Open side serving window (+Z side) with warm golden interior glow
    addBox(truck, 2.7, 1.05, 0.26, mat.jetBlack, -0.35, 2.15, 1.25, false);
    addBox(truck, 2.48, 0.88, 0.18, mat.interiorGlow, -0.35, 2.15, 1.29, false);

    // Stainless serving counter & condiments
    addBox(truck, 2.85, 0.1, 0.48, mat.steel, -0.35, 1.63, 1.5, true);
    addCyl(truck, 0.04, 0.045, 0.22, 8, mat.carnelian, 0.65, 1.79, 1.56, false); // Ketchup
    addCyl(truck, 0.04, 0.045, 0.22, 8, mat.mustard, 0.8, 1.79, 1.56, false); // Mustard

    // Warm golden PointLight for serving window (Night Light #1 of 4)
    const servingLight = new THREE.PointLight(0xffc966, 2.8, 18, 1.5);
    servingLight.position.set(-0.35, 2.25, 2.05);
    truck.add(servingLight);
    nightLights.push(servingLight);

    // Striped red-and-white awning over the serving window
    const awning = new THREE.Group();
    awning.position.set(-0.35, 2.82, 1.32);
    awning.rotation.x = 0.34;
    const stripeCount = 7;
    const stripeW = 3.15 / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      const sx = -3.15 / 2 + stripeW * (i + 0.5);
      addBox(awning, stripeW - 0.01, 0.07, 1.15, i % 2 === 0 ? mat.carnelian : mat.crispWhite, sx, 0, 0.55, true);
    }
    truck.add(awning);

    // Glowing overhead signboard ("LOUIE'S LUNCH · SINCE 1918")
    const overheadSign = makeSignPanel(
      5.2,
      0.95,
      "LOUIE'S LUNCH · SINCE 1918",
      '#B31B1B',
      '#FFFFFF',
      512,
      96,
      mat.crispWhite
    );
    overheadSign.position.set(-0.75, 3.82, 1.08);
    truck.add(overheadSign);
    // Support struts
    addBox(truck, 0.12, 0.65, 0.12, mat.jetBlack, -2.85, 3.45, 1.08, false);
    addBox(truck, 0.12, 0.65, 0.12, mat.jetBlack, 1.35, 3.45, 1.08, false);

    // Side menu board ("CAJUN FRIES · MILKSHAKES · SUBS")
    const menuSign = makeSignPanel(
      1.75,
      0.86,
      'CAJUN FRIES · MILKSHAKES · SUBS',
      '#111111',
      '#FFFFFF',
      512,
      96,
      mat.carnelian
    );
    menuSign.position.set(-2.72, 2.15, 1.34);
    truck.add(menuSign);

    // Roof exhaust vent + animated grill steam puffs
    addBox(truck, 0.9, 0.32, 0.8, mat.steel, -1.5, 3.38, -0.35, true);
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mat.mistMat);
      puff.position.set(-1.5, 3.7 + i * 0.45, -0.35);
      truck.add(puff);
      truckSteamPuffs.push({ mesh: puff, baseX: -1.5, baseY: 3.65, baseZ: -0.35, phase: i * 1.55 });
    }

    // 3 stylized late-night Cornell student silhouettes in red / black / white hoodies waiting in line
    const studentsSpec = [
      { x: -0.25, z: 2.35, rotY: Math.PI, hoodie: mat.carnelian, pants: mat.jetBlack, phase: 0.0 },
      { x: -1.35, z: 2.65, rotY: Math.PI * 0.85, hoodie: mat.jetBlack, pants: mat.charcoal, phase: 2.1 },
      { x: -2.45, z: 2.85, rotY: Math.PI * 0.78, hoodie: mat.crispWhite, pants: mat.jetBlack, phase: 4.2 },
    ];
    for (const s of studentsSpec) {
      const st = new THREE.Group();
      st.position.set(s.x, 0.08, s.z);
      st.rotation.y = s.rotY;
      // Legs
      addBox(st, 0.18, 0.76, 0.18, s.pants, -0.11, 0.38, 0, true);
      addBox(st, 0.18, 0.76, 0.18, s.pants, 0.11, 0.38, 0, true);
      // Hoodie torso
      addBox(st, 0.48, 0.68, 0.28, s.hoodie, 0, 1.06, 0, true);
      // Hood collar & sleeves
      addCyl(st, 0.22, 0.24, 0.14, 8, s.hoodie, 0, 1.42, -0.02, false);
      addBox(st, 0.14, 0.56, 0.15, s.hoodie, -0.31, 1.04, 0.04, true);
      addBox(st, 0.14, 0.56, 0.15, s.hoodie, 0.31, 1.04, 0.04, true);
      // Head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat.skinTone);
      head.position.set(0, 1.56, 0);
      head.castShadow = true;
      st.add(head);
      // Backpack
      addBox(st, 0.34, 0.44, 0.16, s.hoodie === mat.jetBlack ? mat.carnelian : mat.jetBlack, 0, 1.08, -0.2, true);
      site.add(st);
      studentNodes.push({ group: st, baseY: 0.08, baseRotY: s.rotY, phase: s.phase });
    }

    // Street lamp beside the pull-off
    addLampPost(site, 5.2, 0.08, 3.2, 4.4);

    group.add(site);
    anchors.louiesLunch = new THREE.Vector3(x, y + 1.5, z);
  }

  // ---------------------------------------------------------------------------
  // 2. RISLEY HALL ("HOGWARTS") (x = 219.4, z = -560.3)
  // ---------------------------------------------------------------------------
  function buildRisleyHall() {
    const x = 219.4;
    const z = -560.3;
    const y = getH(x, z);

    const risley = new THREE.Group();
    risley.name = 'RisleyHall';
    risley.position.set(x, y, z);

    // Sunk limestone foundation plinth (extends 3.5m below terrain)
    addBox(risley, 38, 4.2, 24, mat.limestone, 0, -1.4, 0, true);

    // Main Tudor Gothic Great Hall block (red brick + limestone trim)
    addBox(risley, 34, 13.5, 16, mat.brickRed, 0, 7.4, -2.5, true);
    addBox(risley, 34.4, 0.65, 16.4, mat.limestone, 0, 14.1, -2.5, true);
    addGableRoof(risley, 16.6, 6.2, 34.4, mat.slateRoof, 0, 14.4, -2.5, false);

    // Projecting East & West Tudor wings forming a shallow courtyard
    for (const sx of [-13.5, 13.5]) {
      addBox(risley, 9.5, 12.2, 11, mat.brickRed, sx, 6.8, 5.8, true);
      addBox(risley, 9.9, 0.55, 11.4, mat.limestone, sx, 12.9, 5.8, true);
      addGableRoof(risley, 9.9, 5.0, 11.4, mat.slateRoof, sx, 13.15, 5.8, true);
    }

    // Battlements (crenellations) along the central parapet above the Great Hall
    for (let i = -7; i <= 7; i++) {
      addBox(risley, 1.15, 1.05, 0.7, mat.limestone, i * 2.15, 14.85, 5.45, true);
    }

    // Corner octagonal Gothic turret (southeast corner facing Thurston Ave / Louie's)
    const turretX = 16.8;
    const turretZ = 9.8;
    addCyl(risley, 3.2, 3.45, 22.5, 8, mat.brickRed, turretX, 9.8, turretZ, true);
    addCyl(risley, 3.45, 3.45, 0.65, 8, mat.limestone, turretX, 14.0, turretZ, true);
    addCyl(risley, 3.65, 3.45, 1.1, 8, mat.limestone, turretX, 20.6, turretZ, true);
    // Turret battlements (8 merlons around octagon)
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const mx = turretX + Math.cos(ang) * 3.15;
      const mz = turretZ + Math.sin(ang) * 3.15;
      const merlon = addBox(risley, 1.15, 1.25, 0.65, mat.limestone, mx, 21.7, mz, true);
      merlon.rotation.y = -ang + Math.PI / 2;
    }
    // Conical slate turret spire cap inset slightly behind battlements
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.5, 5.2, 8), mat.slateRoof);
    spire.position.set(turretX, 23.6, turretZ);
    spire.castShadow = true;
    risley.add(spire);

    // Pointed-arch Gothic entrance portal (center front)
    const portal = new THREE.Group();
    portal.position.set(0, 0.7, 5.7);
    addBox(portal, 7.6, 8.8, 2.2, mat.limestone, 0, 4.4, 0, true);
    addGableRoof(portal, 7.8, 3.6, 2.4, mat.limestone, 0, 8.8, 0, true);
    // Pointed Gothic door recess
    addBox(portal, 3.4, 4.4, 0.6, mat.timber, 0, 2.2, 0.95, false);
    const archPeak = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.3, 4), mat.timber);
    archPeak.rotation.y = Math.PI / 4;
    archPeak.scale.set(1, 1, 0.25);
    archPeak.position.set(0, 5.1, 0.95);
    portal.add(archPeak);
    risley.add(portal);

    // Tall warm glowing Great Hall Gothic lancet windows
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const wx = i * 3.4;
      addBox(risley, 1.45, 5.6, 0.25, mat.limestone, wx, 8.6, 5.52, false);
      addBox(risley, 1.12, 5.1, 0.3, mat.warmWindow, wx, 8.6, 5.56, false);
      addBox(risley, 1.12, 5.1, 0.3, mat.warmWindow, wx, 8.6, -10.52, false);
    }
    // Wing windows
    addWindowGrid(risley, 3, 3, 6.2, 7.2, 1.1, 1.8, -13.5, 6.8, 11.35, 0, mat.warmWindow);
    addWindowGrid(risley, 3, 3, 6.2, 7.2, 1.1, 1.8, 13.5, 6.8, 11.35, 0, mat.warmWindow);

    // Tall Tudor brick chimneys
    addBox(risley, 1.8, 5.4, 1.8, mat.brickRed, -8.5, 19.2, -2.5, true);
    addBox(risley, 2.1, 0.45, 2.1, mat.limestone, -8.5, 22.0, -2.5, true);
    addBox(risley, 1.8, 5.4, 1.8, mat.brickRed, 8.5, 19.2, -2.5, true);
    addBox(risley, 2.1, 0.45, 2.1, mat.limestone, 8.5, 22.0, -2.5, true);

    // Sign plaque
    const sign = makeSignPanel(4.2, 0.78, 'RISLEY HALL', '#B31B1B', '#FFFFFF', 320, 64, mat.limestone);
    sign.position.set(0, 8.1, 6.95);
    risley.add(sign);

    // Warm Great Hall / Entrance PointLight (Night Light #2 of 4)
    const risleyLight = new THREE.PointLight(0xffb85c, 2.4, 24, 1.5);
    risleyLight.position.set(0, 6.5, 9.0);
    risley.add(risleyLight);
    nightLights.push(risleyLight);

    group.add(risley);
    anchors.risleyHall = new THREE.Vector3(x, y + 12, z);
  }

  // ---------------------------------------------------------------------------
  // 3. BALCH HALL & BALCH ARCH (x = 409.9, z = -595.4)
  // ---------------------------------------------------------------------------
  function buildBalchHall() {
    const x = 409.9;
    const z = -595.4;
    const y = getH(x, z);

    const balch = new THREE.Group();
    balch.name = 'BalchHall';
    balch.position.set(x, y, z);

    // Sunk stone foundation under both wings (leaving central arch passageway clear)
    addBox(balch, 19, 4.0, 14, mat.limestone, -14.2, -1.4, 0, true);
    addBox(balch, 19, 4.0, 14, mat.limestone, 14.2, -1.4, 0, true);
    // Courtyard stone paving through Balch Arch
    addBox(balch, 11, 3.2, 16, mat.concrete, 0, -1.52, 0, true);

    // Central Balch Arch Gatehouse (two massive stone piers + upper bridge gallery)
    addBox(balch, 4.2, 13.5, 11.2, mat.limestone, -5.0, 6.9, 0, true);
    addBox(balch, 4.2, 13.5, 11.2, mat.limestone, 5.0, 6.9, 0, true);
    // Upper arch bridge spanning z = -5.6 to +5.6 above y = 6.6
    addBox(balch, 14.2, 7.2, 11.2, mat.limestone, 0, 10.2, 0, true);
    // Gothic pointed arch soffit blocks (angled corbels inside arch opening)
    for (const sx of [-2.3, 2.3]) {
      const corbel = addBox(balch, 1.9, 2.1, 11.1, mat.limestone, sx, 6.0, 0, true);
      corbel.rotation.z = sx < 0 ? -0.45 : 0.45;
    }
    // Peaked central gatehouse gable
    addGableRoof(balch, 14.4, 5.8, 11.4, mat.slateRoof, 0, 13.8, 0, true);
    // Ornamental limestone front gable pediment
    addGableRoof(balch, 10.6, 5.2, 0.8, mat.limestone, 0, 13.6, 5.4, true);

    // Symmetrical East & West Collegiate Gothic Wings (red brick + limestone quoins)
    for (const sx of [-15.2, 15.2]) {
      addBox(balch, 16.4, 12.0, 12.6, mat.brickWarm, sx, 6.6, 0, true);
      addBox(balch, 16.8, 0.55, 13.0, mat.limestone, sx, 12.6, 0, true);
      addGableRoof(balch, 13.0, 4.8, 16.8, mat.slateRoof, sx, 12.85, 0, false);

      // Forward-facing peaked cross-gable on each wing
      addBox(balch, 7.2, 12.2, 2.4, mat.limestone, sx, 6.7, 6.8, true);
      addGableRoof(balch, 7.6, 4.2, 2.8, mat.slateRoof, sx, 12.8, 6.8, true);

      // Mullioned glowing windows
      addWindowGrid(balch, 4, 3, 12.0, 7.4, 1.2, 1.9, sx, 6.8, 6.38, 0, mat.warmWindow);
      addWindowGrid(balch, 4, 3, 12.0, 7.4, 1.2, 1.9, sx, 6.8, -6.38, Math.PI, mat.warmWindow);
    }

    // Upper gatehouse windows above the arch
    addWindowGrid(balch, 3, 1, 5.8, 1, 1.2, 2.3, 0, 10.4, 5.65, 0, mat.warmWindow);
    addWindowGrid(balch, 3, 1, 5.8, 1, 1.2, 2.3, 0, 10.4, -5.65, Math.PI, mat.warmWindow);

    // Central hanging courtyard lantern inside Balch Arch
    addCyl(balch, 0.05, 0.05, 1.8, 6, mat.jetBlack, 0, 5.9, 0, false);
    addCyl(balch, 0.42, 0.32, 0.72, 8, mat.lampGlobe, 0, 4.7, 0, false);
    addCyl(balch, 0.1, 0.52, 0.35, 8, mat.jetBlack, 0, 5.2, 0, false);
    addCyl(balch, 0.45, 0.45, 0.1, 8, mat.jetBlack, 0, 4.3, 0, false);

    // Balch Arch Courtyard Lantern PointLight (Night Light #3 of 4)
    const balchLight = new THREE.PointLight(0xffc970, 2.6, 22, 1.5);
    balchLight.position.set(0, 4.5, 0);
    balch.add(balchLight);
    nightLights.push(balchLight);

    // Sign plaque
    const sign = makeSignPanel(4.4, 0.76, 'BALCH HALL', '#B31B1B', '#FFFFFF', 320, 64, mat.limestone);
    sign.position.set(0, 7.8, 5.72);
    balch.add(sign);

    group.add(balch);
    anchors.balchHall = new THREE.Vector3(x, y + 9, z);
  }

  // ---------------------------------------------------------------------------
  // 4A. MARY DONLON HALL (x = 564.3, z = -777.1 — Iconic Y-Wing Tower)
  // ---------------------------------------------------------------------------
  function buildDonlonHall() {
    const x = 564.3;
    const z = -777.1;
    const y = getH(x, z);

    const donlon = new THREE.Group();
    donlon.name = 'MaryDonlonHall';
    donlon.position.set(x, y, z);

    // Central cylindrical/hexagonal core tower (sunk 3.5m below terrain)
    addCyl(donlon, 6.2, 6.5, 25.5, 12, mat.brickRed, 0, 9.25, 0, true);
    addCyl(donlon, 6.55, 6.55, 0.6, 12, mat.crispWhite, 0, 22.0, 0, true);
    // Penthouse mechanical cap with Carnelian Red accent band
    addCyl(donlon, 4.4, 4.4, 2.8, 12, mat.crispWhite, 0, 23.6, 0, true);
    addCyl(donlon, 4.6, 4.6, 0.65, 12, mat.carnelian, 0, 24.8, 0, true);

    // 3 radiating Y-wings at 120-degree intervals
    const wingAngles = [Math.PI / 6, Math.PI / 6 + (2 * Math.PI) / 3, Math.PI / 6 + (4 * Math.PI) / 3];
    for (const ang of wingAngles) {
      const wing = new THREE.Group();
      wing.rotation.y = ang;

      // Sunk foundation & 6-story red-brick wing mass
      addBox(wing, 19.5, 22.8, 8.8, mat.brickRed, 12.2, 8.0, 0, true);
      // Crisp white horizontal floor trim bands (signature Donlon look)
      for (let floor = 0; floor < 6; floor++) {
        const fy = 2.6 + floor * 3.15;
        addBox(wing, 19.75, 0.34, 9.05, mat.crispWhite, 12.2, fy, 0, false);
      }
      // Carnelian Red accent stair-tower end cap
      addBox(wing, 1.3, 20.6, 4.6, mat.carnelian, 22.1, 9.5, 0, true);
      addBox(wing, 0.4, 18.8, 1.2, mat.warmWindow, 22.7, 9.6, 0, false);

      // Glowing dorm windows on both faces of the wing
      addWindowGrid(wing, 5, 5, 14.5, 13.2, 1.65, 1.25, 12.2, 10.6, 4.46, 0, mat.warmWindow);
      addWindowGrid(wing, 5, 5, 14.5, 13.2, 1.65, 1.25, 12.2, 10.6, -4.46, Math.PI, mat.warmWindow);

      donlon.add(wing);
    }

    // Crisp White entrance canopy & "DONLON" sign facing South (+Z)
    addBox(donlon, 8.6, 0.45, 4.2, mat.crispWhite, 0, 3.8, 7.6, true);
    addCyl(donlon, 0.18, 0.18, 4.2, 8, mat.jetBlack, -3.6, 1.7, 9.1, true);
    addCyl(donlon, 0.18, 0.18, 4.2, 8, mat.jetBlack, 3.6, 1.7, 9.1, true);

    const sign = makeSignPanel(4.2, 0.9, 'DONLON', '#B31B1B', '#FFFFFF', 256, 64, mat.crispWhite);
    sign.position.set(0, 4.55, 9.55);
    donlon.add(sign);

    group.add(donlon);
    anchors.donlonHall = new THREE.Vector3(x, y + 14, z);
  }

  // ---------------------------------------------------------------------------
  // 4B. TONI MORRISON HALL & MORRISON DINING (x = 435, z = -855)
  // ---------------------------------------------------------------------------
  function buildMorrisonHall() {
    const x = 435;
    const z = -855;
    const y = getH(x, z);

    const morrison = new THREE.Group();
    morrison.name = 'ToniMorrisonHall';
    morrison.position.set(x, y, z);

    // Grounded concrete plaza base (sunk 3.5m below terrain)
    addBox(morrison, 40, 4.0, 32, mat.concrete, 0, -1.5, 0, true);

    // Modern 2-story glowing glass Morrison Dining Atrium (front/south wing)
    addBox(morrison, 26, 8.6, 15, mat.atriumGlass, -5.5, 4.8, 6.2, true);
    // Warm interior glowing floor & soffit slab visible through atrium glass
    addBox(morrison, 24.4, 0.5, 13.4, mat.interiorGlow, -5.5, 4.6, 6.2, false);
    // Jet-black structural mullions wrapping the glass atrium
    for (let i = -3; i <= 3; i++) {
      addBox(morrison, 0.32, 8.8, 0.32, mat.jetBlack, -5.5 + i * 4.0, 4.8, 13.75, false);
    }
    // Cantilevered warm timber soffit & charcoal roof canopy
    addBox(morrison, 29.5, 0.45, 18.2, mat.timberWarm, -5.5, 9.25, 6.2, true);
    addBox(morrison, 29.8, 0.75, 18.5, mat.charcoal, -5.5, 9.85, 6.2, true);
    // Carnelian Red architectural fascia stripe
    addBox(morrison, 29.9, 0.28, 0.25, mat.carnelian, -5.5, 9.6, 15.45, false);

    // Connected 5-story modern brick & crisp white residential wing (rear/north & east)
    addBox(morrison, 30, 17.5, 13.5, mat.brickWarm, 3.0, 9.2, -7.8, true);
    addBox(morrison, 30.6, 0.75, 14.0, mat.crispWhite, 3.0, 18.1, -7.8, true);
    addBox(morrison, 30.8, 0.38, 14.2, mat.jetBlack, 3.0, 18.65, -7.8, true);
    addWindowGrid(morrison, 7, 4, 24.5, 11.5, 1.9, 1.8, 3.0, 10.6, -0.98, 0, mat.warmWindow);
    addWindowGrid(morrison, 7, 4, 24.5, 11.5, 1.9, 1.8, 3.0, 10.6, -14.62, Math.PI, mat.warmWindow);

    // Glowing Atrium PointLight (Night Light #4 of 4)
    const atriumLight = new THREE.PointLight(0xffd285, 2.8, 28, 1.5);
    atriumLight.position.set(-5.5, 5.2, 11.2);
    morrison.add(atriumLight);
    nightLights.push(atriumLight);

    // "MORRISON DINING" sign
    const sign = makeSignPanel(5.4, 0.9, 'MORRISON DINING', '#111111', '#FFFFFF', 384, 64, mat.carnelian);
    sign.position.set(-5.5, 10.75, 15.1);
    morrison.add(sign);

    group.add(morrison);
    anchors.morrisonHall = new THREE.Vector3(x, y + 10, z);
  }

  // ---------------------------------------------------------------------------
  // 4C. ROBERT PURCELL COMMUNITY CENTER (RPCC) (x = 585.2, z = -879.0)
  // ---------------------------------------------------------------------------
  function buildRPCC() {
    const x = 585.2;
    const z = -879.0;
    const y = getH(x, z);

    const rpcc = new THREE.Group();
    rpcc.name = 'RPCC';
    rpcc.position.set(x, y, z);

    // Sunk stone/concrete base (extends 3.5m below terrain)
    addBox(rpcc, 34, 4.0, 24, mat.concrete, 0, -1.5, 0, true);

    // Main multi-level brick & glass community center volume
    addBox(rpcc, 30, 10.8, 18.5, mat.brickRed, 0, 5.8, -1.0, true);
    addBox(rpcc, 30.5, 0.55, 19.0, mat.crispWhite, 0, 11.3, -1.0, true);
    addGableRoof(rpcc, 19.2, 4.6, 30.6, mat.slateRoof, 0, 11.55, -1.0, false);

    // Projecting glazed dining/entrance pavilion
    addBox(rpcc, 14.5, 7.6, 6.2, mat.atriumGlass, 0, 4.2, 9.6, true);
    addBox(rpcc, 15.2, 0.55, 6.8, mat.carnelian, 0, 8.2, 9.6, true);
    addGableRoof(rpcc, 15.0, 3.2, 6.8, mat.slateRoof, 0, 8.48, 9.6, true);

    // Upper clerestory & side windows
    addWindowGrid(rpcc, 6, 2, 23.0, 4.8, 2.2, 1.8, 0, 6.4, 8.32, 0, mat.warmWindow);
    addWindowGrid(rpcc, 6, 2, 23.0, 4.8, 2.2, 1.8, 0, 6.4, -10.32, Math.PI, mat.warmWindow);

    // "RPCC" sign
    const sign = makeSignPanel(3.8, 0.85, 'RPCC', '#B31B1B', '#FFFFFF', 256, 64, mat.crispWhite);
    sign.position.set(0, 9.2, 13.05);
    rpcc.add(sign);

    group.add(rpcc);
    anchors.rpcc = new THREE.Vector3(x, y + 8, z);
  }

  // ---------------------------------------------------------------------------
  // 4D. APPEL COMMONS (x = 685.0, z = -621.0)
  // ---------------------------------------------------------------------------
  function buildAppelCommons() {
    const x = 685.0;
    const z = -621.0;
    const y = getH(x, z);

    const appel = new THREE.Group();
    appel.name = 'AppelCommons';
    appel.position.set(x, y, z);

    // Sunk limestone base (3.5m below terrain)
    addBox(appel, 32, 4.0, 24, mat.limestone, 0, -1.5, 0, true);

    // Main red-brick & limestone commons block
    addBox(appel, 28, 9.6, 19, mat.brickWarm, 0, 5.2, 0, true);
    addBox(appel, 28.6, 0.65, 19.6, mat.limestone, 0, 10.1, 0, true);
    addGableRoof(appel, 19.8, 4.2, 28.6, mat.slateRoof, 0, 10.4, 0, false);

    // Signature central glazed octagonal rotunda / clerestory pavilion
    addCyl(appel, 6.4, 6.6, 3.4, 8, mat.atriumGlass, 0, 12.2, 1.2, true);
    addCyl(appel, 6.75, 6.75, 0.45, 8, mat.crispWhite, 0, 14.0, 1.2, true);
    const rotundaRoof = new THREE.Mesh(new THREE.ConeGeometry(7.0, 3.6, 8), mat.slateRoof);
    rotundaRoof.position.set(0, 16.0, 1.2);
    rotundaRoof.castShadow = true;
    appel.add(rotundaRoof);

    // Limestone entrance portico (+Z face)
    addBox(appel, 10.4, 0.65, 4.4, mat.limestone, 0, 5.4, 11.4, true);
    for (const cx of [-4.2, -1.4, 1.4, 4.2]) {
      addCyl(appel, 0.3, 0.34, 5.2, 10, mat.crispWhite, cx, 2.7, 13.1, true);
    }

    // Glowing commons windows
    addWindowGrid(appel, 6, 2, 22.0, 4.4, 2.0, 1.8, 0, 5.4, 9.58, 0, mat.warmWindow);
    addWindowGrid(appel, 6, 2, 22.0, 4.4, 2.0, 1.8, 0, 5.4, -9.58, Math.PI, mat.warmWindow);

    // "APPEL COMMONS" sign
    const sign = makeSignPanel(5.2, 0.85, 'APPEL COMMONS', '#B31B1B', '#FFFFFF', 384, 64, mat.limestone);
    sign.position.set(0, 6.25, 13.6);
    appel.add(sign);

    group.add(appel);
    anchors.appelCommons = new THREE.Vector3(x, y + 8, z);
  }

  // ---------------------------------------------------------------------------
  // 5A. THURSTON AVENUE BRIDGE (x = 195, z = -425 — Spanning Fall Creek Gorge)
  // ---------------------------------------------------------------------------
  function buildThurstonBridge() {
    const x = 195;
    const z = -425;
    const span = 56;
    const halfSpan = span / 2;

    const yN = getH(x, z - halfSpan);
    const yS = getH(x, z + halfSpan);
    const yMid = getH(x, z);
    const deckY = Math.max(yN, yS, yMid + 11);
    const gorgeFloorY = Math.min(yN, yS, yMid) - 6;
    const pierH = Math.max(10, deckY - gorgeFloorY);

    const bridge = new THREE.Group();
    bridge.name = 'ThurstonAveBridge';
    bridge.position.set(x, deckY, z);

    // Massive concrete gorge abutments sunk deep into both rims
    addBox(bridge, 13.2, pierH, 8.0, mat.concrete, 0, -pierH / 2, -halfSpan + 2.5, true);
    addBox(bridge, 13.2, pierH, 8.0, mat.concrete, 0, -pierH / 2, halfSpan - 2.5, true);

    // Roadway deck + sidewalks + crisp white lane dashes
    addBox(bridge, 12.2, 1.1, span, mat.concrete, 0, -0.55, 0, true);
    addBox(bridge, 8.4, 0.14, span + 0.4, mat.asphalt, 0, 0.05, 0, false);
    for (let dz = -halfSpan + 4; dz <= halfSpan - 4; dz += 6) {
      addBox(bridge, 0.22, 0.05, 2.6, mat.crispWhite, 0, 0.14, dz, false);
    }
    // Raised sidewalks & Carnelian Red accent curb strips
    for (const sx of [-5.1, 5.1]) {
      addBox(bridge, 2.0, 0.28, span, mat.limestone, sx, 0.14, 0, true);
      addBox(bridge, 0.16, 0.22, span, mat.carnelian, sx < 0 ? sx + 1.0 : sx - 1.0, 0.15, 0, false);
    }

    // Twin concrete arch ribs & spandrel columns beneath the deck
    const archSpan = span - 12;
    const archRise = Math.min(11.5, Math.max(6.5, deckY - yMid - 1.5));
    const archSegs = 12;
    for (const rx of [-4.2, 4.2]) {
      for (let i = 0; i < archSegs; i++) {
        const t0 = i / archSegs;
        const t1 = (i + 1) / archSegs;
        const z0 = -archSpan / 2 + t0 * archSpan;
        const z1 = -archSpan / 2 + t1 * archSpan;
        const y0 = -1.2 - archRise * Math.pow(2 * t0 - 1, 2);
        const y1 = -1.2 - archRise * Math.pow(2 * t1 - 1, 2);

        const dz = z1 - z0;
        const dy = y1 - y0;
        const segLen = Math.hypot(dz, dy) + 0.25;
        const seg = addBox(bridge, 1.45, 1.25, segLen, mat.concrete, rx, (y0 + y1) / 2, (z0 + z1) / 2, true);
        seg.rotation.x = -Math.atan2(dy, dz);

        // Vertical spandrel column from arch up to deck
        if (i > 0 && i < archSegs) {
          const colH = Math.max(0.4, -0.8 - y0);
          addBox(bridge, 0.65, colH, 0.65, mat.concrete, rx, y0 + colH / 2, z0, true);
        }
      }
    }

    // Safety railings & 6 period Cornell lamp posts
    for (const sx of [-5.95, 5.95]) {
      addBox(bridge, 0.16, 0.16, span, mat.jetBlack, sx, 1.28, 0, false);
      addBox(bridge, 0.12, 0.12, span, mat.jetBlack, sx, 0.72, 0, false);
      for (let dz = -halfSpan + 1; dz <= halfSpan - 1; dz += 3.5) {
        addBox(bridge, 0.12, 1.15, 0.12, mat.jetBlack, sx, 0.72, dz, false);
      }
      for (const lz of [-18, 0, 18]) {
        addLampPost(bridge, sx, 0.28, lz, 4.2);
      }
    }

    group.add(bridge);
    anchors.thurstonBridge = new THREE.Vector3(x, deckY + 2.5, z);
    return { yMid, deckY };
  }

  // ---------------------------------------------------------------------------
  // 5B. CORNELL SUSPENSION BRIDGE (x = -25, z = -435 — Iconic Pedestrian Span)
  // ---------------------------------------------------------------------------
  function buildSuspensionBridge() {
    const x = -25;
    const z = -435;
    const span = 46;
    const halfSpan = span / 2;
    const towerZ = 15.5;
    const towerH = 11.2;

    const yN = getH(x, z - halfSpan);
    const yS = getH(x, z + halfSpan);
    const yMid = getH(x, z);
    const deckY = Math.max(yN, yS, yMid + 12);
    const gorgeFloorY = Math.min(yN, yS, yMid) - 6;
    const pierH = Math.max(10, deckY - gorgeFloorY);

    const bridge = new THREE.Group();
    bridge.name = 'CornellSuspensionBridge';
    bridge.position.set(x, deckY, z);

    // Stone anchorage piers at both gorge rims
    addBox(bridge, 5.6, pierH, 5.2, mat.gorgeStone, 0, -pierH / 2, -halfSpan, true);
    addBox(bridge, 5.6, pierH, 5.2, mat.gorgeStone, 0, -pierH / 2, halfSpan, true);

    // Wooden pedestrian deck + dark steel stringers + safety railings
    addBox(bridge, 3.2, 0.24, span, mat.timber, 0, 0, 0, true);
    for (const sx of [-1.62, 1.62]) {
      addBox(bridge, 0.22, 0.42, span, mat.charcoal, sx, -0.15, 0, true);
      // Safety rail top, mid, and vertical posts
      addBox(bridge, 0.1, 0.1, span, mat.jetBlack, sx, 1.32, 0, false);
      addBox(bridge, 0.08, 0.08, span, mat.jetBlack, sx, 0.72, 0, false);
      for (let dz = -halfSpan + 1; dz <= halfSpan - 1; dz += 2.6) {
        addBox(bridge, 0.08, 1.32, 0.08, mat.jetBlack, sx, 0.66, dz, false);
      }
    }

    // Twin iconic steel H-frame towers
    for (const tz of [-towerZ, towerZ]) {
      // Concrete footing under each tower
      addBox(bridge, 4.8, pierH * 0.65, 2.2, mat.concrete, 0, -pierH * 0.325 - 0.2, tz, true);
      for (const sx of [-1.85, 1.85]) {
        addBox(bridge, 0.46, towerH, 0.46, mat.charcoal, sx, towerH / 2 - 0.3, tz, true);
        // Saddle cap at top of tower leg
        addBox(bridge, 0.68, 0.35, 0.75, mat.carnelian, sx, towerH - 0.2, tz, true);
      }
      // Horizontal portal cross-beams
      addBox(bridge, 4.1, 0.44, 0.38, mat.charcoal, 0, towerH - 0.9, tz, true);
      addBox(bridge, 4.1, 0.36, 0.34, mat.charcoal, 0, towerH - 4.2, tz, true);
      // Diagonal X-bracing between upper cross-beams
      for (const dir of [-1, 1]) {
        const brace = addBox(bridge, 4.3, 0.16, 0.16, mat.jetBlack, 0, towerH - 2.55, tz, false);
        brace.rotation.z = dir * 0.72;
      }
      // Crisp white & carnelian Cornell bridge crest
      addBox(bridge, 1.4, 0.65, 0.44, mat.crispWhite, 0, towerH - 0.9, tz, false);
      addBox(bridge, 1.0, 0.35, 0.48, mat.carnelian, 0, towerH - 0.9, tz, false);
    }

    // Sweeping catenary suspension cables & vertical suspender rods
    const cableSag = 7.4;
    const saddleY = towerH - 0.15;
    const catenaryY = (pz) => {
      if (Math.abs(pz) <= towerZ) {
        const u = pz / towerZ;
        return saddleY - cableSag * (1 - u * u);
      }
      const u = (Math.abs(pz) - towerZ) / (halfSpan - towerZ);
      return saddleY * (1 - u) + 0.5 * u;
    };

    for (const sx of [-1.85, 1.85]) {
      const pts = [];
      const samples = 24;
      for (let i = 0; i <= samples; i++) {
        const pz = -halfSpan + (i / samples) * span;
        pts.push(new THREE.Vector3(sx, catenaryY(pz), pz));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const cableGeo = new THREE.TubeGeometry(curve, 36, 0.11, 7, false);
      const cableMesh = new THREE.Mesh(cableGeo, mat.steel);
      cableMesh.castShadow = true;
      bridge.add(cableMesh);

      // Vertical suspender rods from main cable to deck
      for (let pz = -towerZ + 2.5; pz <= towerZ - 2.5; pz += 2.5) {
        const cy = catenaryY(pz);
        const rodH = Math.max(0.4, cy - 0.1);
        addCyl(bridge, 0.035, 0.035, rodH, 6, mat.steel, sx, 0.1 + rodH / 2, pz, false);
      }
    }

    group.add(bridge);
    anchors.suspensionBridge = new THREE.Vector3(x, deckY + 3, z);
    return { yMid, deckY };
  }

  // ---------------------------------------------------------------------------
  // 5C. FALL CREEK WATERFALLS (Animated shimmering sheets & rising mist)
  // ---------------------------------------------------------------------------
  function buildFallCreekWaterfalls(thurstonInfo, suspensionInfo) {
    const fallsGroup = new THREE.Group();
    fallsGroup.name = 'FallCreekWaterfalls';

    function addCascade(cx, cz, baseY, dropH, width, facingRotY, sheetCount, mistCount) {
      const cascade = new THREE.Group();
      cascade.position.set(cx, baseY, cz);
      cascade.rotation.y = facingRotY;

      // Stepped Ithaca shale gorge ledges (sunk 4m into gorge floor)
      addBox(cascade, width + 5.5, dropH + 4.0, 6.0, mat.gorgeStone, 0, (dropH - 4.0) / 2, -3.2, true);
      addBox(cascade, width + 3.2, dropH * 0.55 + 3.0, 4.4, mat.gorgeStone, 0, (dropH * 0.55 - 3.0) / 2, -1.0, true);

      // Shimmering white-cyan waterfall sheets
      for (let i = 0; i < sheetCount; i++) {
        const offsetX = sheetCount === 1 ? 0 : -width / 2 + (i / (sheetCount - 1)) * width;
        const w = (width / sheetCount) * 1.15;
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, dropH + 0.6), mat.waterSheet);
        sheet.position.set(offsetX, dropH / 2, 1.35 + (i % 2) * 0.16);
        sheet.rotation.x = -0.1;
        cascade.add(sheet);
        waterfallSheets.push({ mesh: sheet, baseY: dropH / 2, phase: i * 1.3 + cx * 0.1 });
      }

      // Plunge pool water & frothy foam
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.68, width * 0.72, 0.35, 12), mat.lakeWater);
      pool.position.set(0, -0.1, 3.6);
      cascade.add(pool);

      for (let i = 0; i < 4; i++) {
        const fx = -width * 0.38 + (i / 3) * (width * 0.76);
        const foam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.28, 8), mat.foamMat);
        foam.position.set(fx, 0.12, 2.2);
        cascade.add(foam);
      }

      // Rising mist puffs
      for (let i = 0; i < mistCount; i++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), mat.mistMat);
        const mx = -width * 0.42 + ((i + 0.5) / mistCount) * (width * 0.84);
        const mz = 2.4 + (i % 3) * 0.7;
        puff.position.set(mx, 0.8, mz);
        cascade.add(puff);
        mistPuffs.push({
          mesh: puff,
          baseX: mx,
          baseY: 0.6,
          baseZ: mz,
          riseH: Math.min(6.5, dropH * 0.65),
          phase: (i / mistCount) * Math.PI * 2 + cx * 0.05,
        });
      }

      fallsGroup.add(cascade);
    }

    // Cascade 1: Gorge falls just west of Thurston Ave Bridge (Triphammer / Fall Creek ledges)
    const f1Y = Math.min(getH(176, -426), thurstonInfo.yMid);
    const f1Drop = Math.max(7.5, Math.min(14, thurstonInfo.deckY - f1Y - 2.5));
    addCascade(176, -426, f1Y, f1Drop, 11.5, -Math.PI / 2, 4, 8);

    // Cascade 2: Gorge falls below Cornell Suspension Bridge
    const f2Y = Math.min(getH(-10, -435), suspensionInfo.yMid);
    const f2Drop = Math.max(8.0, Math.min(14, suspensionInfo.deckY - f2Y - 3.0));
    addCascade(-10, -435, f2Y, f2Drop, 9.5, -Math.PI / 2, 3, 6);

    group.add(fallsGroup);
    anchors.fallCreekGorge = new THREE.Vector3(176, f1Y + f1Drop * 0.5, -426);
  }

  // ---------------------------------------------------------------------------
  // 6. BEEBE LAKE & SACKETT FOOTBRIDGE (x = 600, z = -410)
  // ---------------------------------------------------------------------------
  function buildBeebeLakeAndSackettBridge() {
    const x = 600;
    const z = -410;
    const yMid = getH(x, z);
    const yN = getH(x, z - 14);
    const yS = getH(x, z + 14);
    const deckY = Math.max(yN, yS, yMid + 3.2);
    const waterY = Math.min(yMid + 0.4, deckY - 2.6);

    const beebe = new THREE.Group();
    beebe.name = 'BeebeLakeAndSackettBridge';
    beebe.position.set(x, 0, z);

    // Beebe Lake shimmering water plane extending east of the spillway
    const lake = new THREE.Mesh(new THREE.BoxGeometry(52, 0.5, 42), mat.lakeWater);
    lake.position.set(27, waterY - 0.25, 0);
    lake.receiveShadow = true;
    beebe.add(lake);

    // Stone spillway dam wall at x = 0 (local) with animated water sheets
    addBox(beebe, 3.2, 6.5, 22, mat.gorgeStone, 0.4, waterY - 3.0, 0, true);
    for (let i = 0; i < 4; i++) {
      const sz = -7.5 + i * 5.0;
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4), mat.waterSheet);
      sheet.position.set(-1.35, waterY - 1.5, sz);
      sheet.rotation.y = -Math.PI / 2;
      sheet.rotation.x = 0.14;
      beebe.add(sheet);
      waterfallSheets.push({ mesh: sheet, baseY: waterY - 1.5, phase: i * 1.1 });

      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), mat.mistMat);
      puff.position.set(-2.2, waterY - 2.4, sz);
      beebe.add(puff);
      mistPuffs.push({
        mesh: puff,
        baseX: -2.2,
        baseY: waterY - 2.4,
        baseZ: sz,
        riseH: 2.8,
        phase: i * 1.6,
      });
    }

    // Sackett Footbridge: scenic arched stone & timber pedestrian bridge spanning Z (-13 to +13)
    const bridge = new THREE.Group();
    bridge.position.set(-2.2, deckY, 0);
    const span = 26;
    const archH = 1.6;
    const segs = 10;

    // Stone abutments sunk deep into banks
    addBox(bridge, 4.6, 8.0, 4.0, mat.gorgeStone, 0, -4.0, -span / 2 - 0.5, true);
    addBox(bridge, 4.6, 8.0, 4.0, mat.gorgeStone, 0, -4.0, span / 2 + 0.5, true);

    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const z0 = -span / 2 + t0 * span;
      const z1 = -span / 2 + t1 * span;
      const y0 = archH * (1 - Math.pow(2 * t0 - 1, 2));
      const y1 = archH * (1 - Math.pow(2 * t1 - 1, 2));
      const dz = z1 - z0;
      const dy = y1 - y0;
      const len = Math.hypot(dz, dy) + 0.16;
      const tilt = -Math.atan2(dy, dz);

      // Timber plank deck segment
      const plank = addBox(bridge, 3.5, 0.28, len, mat.timber, 0, (y0 + y1) / 2, (z0 + z1) / 2, true);
      plank.rotation.x = tilt;

      // Stone arch support rib underneath
      const rib = addBox(bridge, 2.8, 0.75, len, mat.limestone, 0, (y0 + y1) / 2 - 0.52, (z0 + z1) / 2, true);
      rib.rotation.x = tilt;

      // Timber & jet-black railing segments
      for (const sx of [-1.62, 1.62]) {
        const rail = addBox(bridge, 0.12, 0.14, len, mat.timberWarm, sx, (y0 + y1) / 2 + 1.05, (z0 + z1) / 2, false);
        rail.rotation.x = tilt;
        addBox(bridge, 0.1, 1.05, 0.1, mat.jetBlack, sx, y0 + 0.52, z0, false);
      }
    }
    // Bridge entrance lanterns
    addLampPost(bridge, -1.9, 0, -span / 2 + 0.5, 3.6);
    addLampPost(bridge, 1.9, 0, span / 2 - 0.5, 3.6);
    beebe.add(bridge);

    // Lakeside Red-Roofed Octagonal Gazebo on the south-east shore
    const gx = 24;
    const gz = 24;
    const gy = Math.max(getH(x + gx, z + gz), waterY + 1.0);
    const gazebo = new THREE.Group();
    gazebo.position.set(gx, gy, gz);

    // Grounded stone octagonal platform sunk 3m into shore
    addCyl(gazebo, 4.4, 4.7, 3.4, 8, mat.limestone, 0, -1.5, 0, true);
    addCyl(gazebo, 4.2, 4.2, 0.22, 8, mat.timber, 0, 0.28, 0, true);
    // 8 crisp white columns + low railing segments
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const cx = Math.cos(ang) * 3.7;
      const cz = Math.sin(ang) * 3.7;
      addCyl(gazebo, 0.15, 0.17, 3.3, 8, mat.crispWhite, cx, 1.95, cz, true);
    }
    // Bold Carnelian Red octagonal roof + crisp white finial + warm pendant orb
    const gRoof = new THREE.Mesh(new THREE.ConeGeometry(4.85, 2.7, 8), mat.carnelian);
    gRoof.position.y = 4.95;
    gRoof.castShadow = true;
    gRoof.receiveShadow = true;
    gazebo.add(gRoof);
    addCyl(gazebo, 0.06, 0.16, 0.75, 8, mat.crispWhite, 0, 6.55, 0, false);
    const gOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat.lampGlobe);
    gOrb.position.y = 3.35;
    gazebo.add(gOrb);
    beebe.add(gazebo);

    // Pine trees & boulders lining Beebe Lake shore
    const treeOffsets = [
      [-12, -20, 1.15],
      [-6, -24, 0.95],
      [8, -25, 1.25],
      [20, -24, 1.05],
      [34, -24, 1.3],
      [46, -22, 1.1],
      [-11, 20, 1.0],
      [-4, 24, 1.2],
      [10, 25, 0.92],
      [36, 25, 1.18],
      [48, 22, 1.05],
      [54, 4, 1.25],
    ];
    for (const [tx, tz, sc] of treeOffsets) {
      const ty = getH(x + tx, z + tz);
      addPineTree(beebe, tx, ty, tz, sc);
    }

    // Shoreline boulders
    const boulderOffsets = [
      [-5, -15, 1.4],
      [6, -21, 1.1],
      [16, 21, 1.3],
      [32, 21, 1.2],
    ];
    for (const [bx, bz, br] of boulderOffsets) {
      const by = getH(x + bx, z + bz);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 0), mat.gorgeStone);
      rock.position.set(bx, by + br * 0.25, bz);
      rock.scale.set(1.3, 0.75, 1.1);
      rock.castShadow = true;
      rock.receiveShadow = true;
      beebe.add(rock);
    }

    group.add(beebe);
    anchors.sackettBridge = new THREE.Vector3(x - 2.2, deckY + 2.2, z);
    anchors.beebeLake = new THREE.Vector3(x + gx, gy + 2.5, z + gz);
  }

  // ---------------------------------------------------------------------------
  // Assemble All Landmarks
  // ---------------------------------------------------------------------------
  buildLouiesLunch();
  buildRisleyHall();
  buildBalchHall();
  buildDonlonHall();
  buildMorrisonHall();
  buildRPCC();
  buildAppelCommons();
  const thurstonInfo = buildThurstonBridge();
  const suspensionInfo = buildSuspensionBridge();
  buildFallCreekWaterfalls(thurstonInfo, suspensionInfo);
  buildBeebeLakeAndSackettBridge();

  // ---------------------------------------------------------------------------
  // Animations: Waterfalls, Mist, Louie's Steam & Students, Day/Night Emissives
  // ---------------------------------------------------------------------------
  animatables.push({
    update(t, _dt, state = {}) {
      const isNight = Boolean(state.isNight);
      const isRain = state.weather === 'rain' || state.weather === 'storm';
      const flowSpeed = isRain ? 4.8 : 3.2;

      // 1. Waterfall sheet shimmer
      for (const s of waterfallSheets) {
        const wave = Math.sin(t * flowSpeed + s.phase);
        s.mesh.position.y = s.baseY + wave * 0.14;
        s.mesh.scale.x = 0.96 + 0.06 * Math.cos(t * (flowSpeed * 0.8) + s.phase);
      }

      // 2. Rising gorge & spillway mist puffs
      for (const p of mistPuffs) {
        const cycle = ((t * (isRain ? 0.55 : 0.36) + p.phase) % 1 + 1) % 1;
        p.mesh.position.y = p.baseY + cycle * p.riseH;
        p.mesh.position.x = p.baseX + Math.sin(t * 1.1 + p.phase) * 0.45;
        const sc = 0.55 + Math.sin(cycle * Math.PI) * 1.15;
        p.mesh.scale.setScalar(sc);
      }

      // 3. Louie's Lunch grill exhaust steam puffs
      for (const p of truckSteamPuffs) {
        const cycle = ((t * 0.48 + p.phase) % 1 + 1) % 1;
        p.mesh.position.y = p.baseY + cycle * 2.1;
        p.mesh.position.x = p.baseX + Math.sin(t * 1.6 + p.phase) * 0.22;
        const sc = 0.45 + Math.sin(cycle * Math.PI) * 0.95;
        p.mesh.scale.setScalar(sc);
      }

      // 4. Subtle idle bob/sway for late-night students waiting at Louie's Lunch
      for (const st of studentNodes) {
        st.group.position.y = st.baseY + Math.abs(Math.sin(t * 1.8 + st.phase)) * 0.04;
        st.group.rotation.y = st.baseRotY + Math.sin(t * 0.9 + st.phase) * 0.08;
      }

      // 5. Night-responsive window, lantern, and sign glow
      mat.warmWindow.emissiveIntensity = isNight ? 1.55 : 0.32;
      mat.atriumGlass.emissiveIntensity = isNight ? 1.15 : 0.24;
      mat.lampGlobe.emissiveIntensity = isNight ? 1.85 : 0.45;
      mat.interiorGlow.emissiveIntensity = isNight ? 1.75 : 0.7;
      const signGlow = isNight ? 1.05 : 0.32;
      for (const sm of signMaterials) {
        sm.emissiveIntensity = signGlow;
      }
    },
  });

  if (ctx.scene && typeof ctx.scene.add === 'function') {
    ctx.scene.add(group);
  }

  return { group, anchors };
}
