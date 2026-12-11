import * as THREE from 'three';

function createSignCanvas(lines, bg = '#121316', accent = '#B31B1B', textColor = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillRect(0, 236, 512, 20);
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    ctx.font = i === 0 ? 'bold 40px "JetBrains Mono", monospace' : '600 26px "JetBrains Mono", monospace';
    ctx.fillText(line, 256, 94 + i * 44);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildStreetscape(ctx) {
  const { getHeight, nightLights } = ctx;
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.45, metalness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7a5233', roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#9c978d', roughness: 0.88 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#96473b', roughness: 0.9 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#B31B1B', roughness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#edeae2', roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#8ab4d0', roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.55 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff3d6',
    emissive: new THREE.Color('#ffcf78'),
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const blueLightMat = new THREE.MeshStandardMaterial({
    color: '#2998ff',
    emissive: new THREE.Color('#1488ff'),
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  // 1. HO PLAZA (exact real-world heart of Cornell between Willard Straight, Cornell Store & Uris/Olin!)
  // Coordinates: Ho Plaza runs along x ≈ -40..-10, z ≈ 60..210
  {
    const hoGroup = new THREE.Group();
    const hoY = getHeight(-32, 138);

    // Street View-accurate dark charcoal cobblestone Ho Plaza pavers with light concrete curb border
    const paverCanvas = document.createElement('canvas');
    paverCanvas.width = 256;
    paverCanvas.height = 256;
    const pctx = paverCanvas.getContext('2d');
    pctx.fillStyle = '#383b40';
    pctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 24) {
        pctx.fillStyle = ((x + y) % 48 === 0) ? '#2f3237' : '#43464c';
        pctx.fillRect(x + ((y / 16) % 2) * 12, y, 21, 13);
      }
    }
    const paverTex = new THREE.CanvasTexture(paverCanvas);
    paverTex.wrapS = THREE.RepeatWrapping;
    paverTex.wrapT = THREE.RepeatWrapping;
    paverTex.repeat.set(18, 30);
    paverTex.colorSpace = THREE.SRGBColorSpace;
    const paverMat = new THREE.MeshStandardMaterial({ map: paverTex, roughness: 0.88 });

    const plazaGeo = new THREE.PlaneGeometry(34, 92, 16, 32);
    plazaGeo.rotateX(-Math.PI / 2);
    const pPos = plazaGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const wx = pPos.getX(i) - 28;
      const wz = pPos.getZ(i) + 138;
      pPos.setXYZ(i, wx, getHeight(wx, wz) + 0.12, wz);
    }
    plazaGeo.computeVertexNormals();
    const plaza = new THREE.Mesh(plazaGeo, paverMat);
    plaza.receiveShadow = true;
    hoGroup.add(plaza);

    // Low Llenroc stone retaining wall & bike rack terrace along Willard Straight (from Street View)
    for (let rz = 122; rz <= 166; rz += 6) {
      const rx = -52;
      const ry = getHeight(rx, rz);
      const wallSeg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 6.2), stoneMat);
      wallSeg.position.set(rx, ry + 0.65, rz);
      wallSeg.castShadow = true;
      hoGroup.add(wallSeg);
    }

    // Iconic Ho Plaza Sundial Monument
    const dialX = -26, dialZ = 128;
    const dialY = getHeight(dialX, dialZ);
    const dialBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.5, 16), stoneMat);
    dialBase.position.set(dialX, dialY + 0.35, dialZ);
    hoGroup.add(dialBase);
    const dialPed = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.4, 12), stoneMat);
    dialPed.position.set(dialX, dialY + 1.2, dialZ);
    hoGroup.add(dialPed);
    const dialPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 16), ironMat);
    dialPlate.position.set(dialX, dialY + 1.95, dialZ);
    hoGroup.add(dialPlate);
    const gnomon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.75), ironMat);
    gnomon.position.set(dialX, dialY + 2.3, dialZ);
    gnomon.rotation.x = 0.45;
    hoGroup.add(gnomon);

    // Student Organization Quarter-Carding Tables on Ho Plaza (signature Cornell Street View sight!)
    const clubNames = [
      ['CORNELL', 'DRAGON DAY', 'SIGN-UPS'],
      ['BIG RED', 'MARCHING BAND', 'JOIN TODAY'],
      ['CU RACING', 'FSAE TEAM', 'HO PLAZA'],
      ['CORNELL', 'DAILY SUN', 'FREE ISSUE'],
    ];
    clubNames.forEach((lines, idx) => {
      const tx = -42 + idx * 7.5;
      const tz = 112 + (idx % 2) * 3.5;
      const ty = getHeight(tx, tz);
      const tGroup = new THREE.Group();
      tGroup.position.set(tx, ty + 0.25, tz);
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 1.0), idx % 2 === 0 ? redMat : whiteMat);
      cloth.position.y = 0.42;
      cloth.castShadow = true;
      tGroup.add(cloth);
      // Table banner sign
      const bannerTex = createSignCanvas(lines, '#111114', '#B31B1B');
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 0.7),
        new THREE.MeshBasicMaterial({ map: bannerTex })
      );
      banner.position.set(0, 0.48, 0.52);
      tGroup.add(banner);
      // Canopy pop-up tent on every other club table
      if (idx % 2 === 0) {
        for (const [px, pz] of [[-1.15, -0.55], [1.15, -0.55], [-1.15, 0.55], [1.15, 0.55]]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6), ironMat);
          pole.position.set(px, 1.25, pz);
          tGroup.add(pole);
        }
        const tentTop = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.75, 4), redMat);
        tentTop.position.y = 2.85;
        tentTop.rotation.y = Math.PI / 4;
        tentTop.castShadow = true;
        tGroup.add(tentTop);
      }
      hoGroup.add(tGroup);
    });

    // Cornell Store Glass Entrance Canopy (Ho Plaza East side)
    const storeX = -6, storeZ = 142;
    const storeY = getHeight(storeX, storeZ);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(10, 0.35, 5.5), glassMat);
    canopy.position.set(storeX, storeY + 3.6, storeZ);
    hoGroup.add(canopy);
    const storeSignTex = createSignCanvas(['THE CORNELL STORE', 'HO PLAZA · BOOKS & GEAR'], '#141519', '#B31B1B');
    const storeSign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.5, 0.25), new THREE.MeshBasicMaterial({ map: storeSignTex }));
    storeSign.position.set(storeX, storeY + 4.4, storeZ + 2.8);
    hoGroup.add(storeSign);

    group.add(hoGroup);
  }

  // Helper: Outdoor Picnic Table + optional Cornell Red Umbrella
  function addPicnicTable(x, z, rotY = 0, withUmbrella = false) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y + 0.08, z);
    g.rotation.y = rotY;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.05), woodMat);
    top.position.y = 0.78;
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);
    for (const bz of [-0.82, 0.82]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.34), woodMat);
      bench.position.set(0, 0.45, bz);
      bench.castShadow = true;
      g.add(bench);
    }
    for (const lx of [-0.78, 0.78]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 1.7), ironMat);
      leg.position.set(lx, 0.39, 0);
      g.add(leg);
    }
    if (withUmbrella) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6), ironMat);
      pole.position.y = 1.3;
      g.add(pole);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.6, 8), redMat);
      umb.position.y = 2.65;
      umb.castShadow = true;
      g.add(umb);
    }
    group.add(g);
  }

  // Helper: Wooden & Cast-Iron Cornell Park Bench
  function addBench(x, z, rotY = 0) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y + 0.08, z);
    g.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.55), woodMat);
    seat.position.y = 0.48;
    seat.castShadow = true;
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 0.08), woodMat);
    back.position.set(0, 0.78, -0.25);
    back.rotation.x = -0.15;
    back.castShadow = true;
    g.add(back);
    for (const lx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.55), ironMat);
      leg.position.set(lx, 0.26, 0);
      g.add(leg);
    }
    group.add(g);
  }

  // Helper: Black Cast-Iron Cornell Acorn Streetlamp
  function addStreetLamp(x, z, addPointLight = false) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.8, 8), ironMat);
    base.position.y = 0.4;
    g.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.8, 8), ironMat);
    pole.position.y = 2.4;
    pole.castShadow = true;
    g.add(pole);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampGlowMat);
    globe.position.y = 4.45;
    g.add(globe);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.25, 8), ironMat);
    cap.position.y = 4.72;
    g.add(cap);
    if (addPointLight && nightLights) {
      const pl = new THREE.PointLight('#ffd28c', 0.9, 24, 1.8);
      pl.position.set(0, 4.4, 0);
      g.add(pl);
      nightLights.push(pl);
    }
    group.add(g);
  }

  // Helper: Cornell Blue Light Emergency Phone Pole
  function addBlueLight(x, z) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.9, 0.32), ironMat);
    post.position.y = 1.45;
    post.castShadow = true;
    g.add(post);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.6, 0.34), redMat);
    stripe.position.y = 2.05;
    g.add(stripe);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.32, 10), blueLightMat);
    beacon.position.y = 3.06;
    g.add(beacon);
    group.add(g);
  }

  // Helper: Bike Rack with Parked Bikes
  function addBikeRack(x, z, rotY = 0) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y + 0.05, z);
    g.rotation.y = rotY;
    for (let i = 0; i < 5; i++) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 12, Math.PI), ironMat);
      hoop.position.set(-1.6 + i * 0.8, 0.05, 0);
      hoop.rotation.y = Math.PI / 2;
      g.add(hoop);
      if (i % 2 === 0) {
        // Simple parked bicycle silhouette
        const wheel1 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 12), ironMat);
        wheel1.position.set(-1.6 + i * 0.8 + 0.12, 0.32, 0.45);
        wheel1.rotation.y = Math.PI / 2;
        g.add(wheel1);
        const wheel2 = wheel1.clone();
        wheel2.position.z = -0.45;
        g.add(wheel2);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.95), i === 0 ? redMat : whiteMat);
        frame.position.set(-1.6 + i * 0.8 + 0.12, 0.56, 0);
        g.add(frame);
      }
    }
    group.add(g);
  }

  // Helper: Cornell Red & Black Wayfinding Monolith Sign
  function addWayfindingSign(x, z, rotY, lines) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.35, 0.42), stoneMat);
    base.position.y = 0.18;
    g.add(base);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.3, 0.28), ironMat);
    body.position.y = 1.45;
    body.castShadow = true;
    g.add(body);
    const tex = createSignCanvas(lines, '#111216', '#B31B1B');
    const faceMat = new THREE.MeshBasicMaterial({ map: tex });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.8), faceMat);
    front.position.set(0, 1.55, 0.15);
    g.add(front);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.8), faceMat);
    back.position.set(0, 1.55, -0.15);
    back.rotation.y = Math.PI;
    g.add(back);
    group.add(g);
  }

  // Helper: TCAT Bus Shelter
  function addTcatShelter(x, z, rotY = 0) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 0.1), glassMat);
    backWall.position.set(0, 1.25, -0.8);
    g.add(backWall);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 2.1), ironMat);
    roof.position.set(0, 2.52, 0);
    roof.castShadow = true;
    g.add(roof);
    const redStripe = new THREE.Mesh(new THREE.BoxGeometry(4.82, 0.14, 2.12), redMat);
    redStripe.position.set(0, 2.66, 0);
    g.add(redStripe);
    for (const px of [-2.1, 2.1]) {
      for (const pz of [-0.8, 0.8]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), ironMat);
        p.position.set(px, 1.25, pz);
        g.add(p);
      }
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.48), woodMat);
    bench.position.set(0, 0.5, -0.45);
    g.add(bench);
    const tcatTex = createSignCanvas(['TCAT BUS STOP', 'ROUTE 30 · 81 · 82'], '#101218', '#B31B1B');
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ map: tcatTex }));
    sign.position.set(2.15, 2.0, 0.82);
    g.add(sign);
    group.add(g);
  }

  // --- POPULATE REAL CORNELL QUADS & STREETS ---

  // Ho Plaza outdoor dining tables & umbrellas (outside Willard Straight & Cornell Store)
  const hoTables = [
    [-22, 118], [-22, 126], [-22, 136], [-22, 146], [-22, 156],
    [-38, 124], [-38, 134], [-38, 144], [-38, 154],
    [-16, 162], [-28, 166], [-40, 166],
  ];
  hoTables.forEach(([x, z], i) => addPicnicTable(x, z, (i % 3) * 0.2, i % 2 === 0));

  // Arts Quad benches & tables along the diagonal paths & Goldwin Smith / Stone Row edges
  for (let z = -230; z <= -35; z += 26) {
    addBench(-24, z, Math.PI / 2);
    addBench(52, z, -Math.PI / 2);
    addStreetLamp(-28, z, z % 52 === 0);
    addStreetLamp(56, z, z % 52 === 0);
  }
  addPicnicTable(44, -108, 0.1, true);
  addPicnicTable(44, -130, -0.1, true);
  addPicnicTable(-18, -120, 0.15, false);

  // Ho Plaza & Central Ave streetlamps + benches
  for (let z = 65; z <= 220; z += 22) {
    addStreetLamp(-45, z, z % 44 === 0);
    addStreetLamp(-12, z, false);
    if (z % 44 === 0) addBench(-42, z + 6, Math.PI / 2);
  }

  // Engineering Quad (outside Duffield, Gates, Upson, Carpenter, Hollister)
  const engTables = [
    [125, 360], [135, 360], [125, 378], [135, 378],
    [248, 342], [258, 342], [248, 355], [95, 345],
  ];
  engTables.forEach(([x, z], i) => addPicnicTable(x, z, 0, i % 2 === 0));
  for (let x = 55; x <= 260; x += 34) {
    addStreetLamp(x, 335, x % 68 === 0);
    addBench(x + 8, 340, 0);
  }

  // Ag Quad (between Mann Library, Warren, Plant Science, Kennedy, Bailey)
  const agTables = [
    [540, -68], [552, -68], [540, -52], [585, -80], [500, -78],
  ];
  agTables.forEach(([x, z], i) => addPicnicTable(x, z, 0.1, i % 2 === 0));
  for (let x = 470; x <= 640; x += 34) {
    addStreetLamp(x, -95, false);
    addBench(x + 6, -90, 0);
  }

  // North Campus — Louie's Lunch tables, Risley, RPCC, Appel, Balch
  const northTables = [
    [255, -506], [262, -506], [255, -514], [262, -514], // Louie's Lunch late-night tables!
    [565, -850], [575, -850], [660, -610], [670, -610],
  ];
  northTables.forEach(([x, z], i) => addPicnicTable(x, z, 0.2, i < 4));
  for (let x = 230; x <= 680; x += 48) {
    addStreetLamp(x, -560, false);
  }

  // West Campus — Libe Slope overlook benches & gothic courtyards
  for (let z = -30; z <= 130; z += 28) {
    addBench(-120, z, -Math.PI / 2);
    addStreetLamp(-116, z, false);
  }
  addPicnicTable(-340, 45, 0.3, true);
  addPicnicTable(-352, 45, -0.2, true);

  // Blue Light Emergency Phones across campus
  const blueLights = [
    [-32, 85], [-32, 175], [14, -40], [14, -225], [60, -118],
    [135, 335], [250, 325], [530, -82], [252, -522], [580, -760],
    [-115, 45], [-330, 50], [-85, 580],
  ];
  blueLights.forEach(([x, z]) => addBlueLight(x, z));

  // Bike Racks outside major academic & dining halls
  const bikeRacks = [
    [52, -110, Math.PI / 2], [20, 48, 0], [-42, 45, 0], [-48, 140, Math.PI / 2],
    [132, 372, Math.PI / 2], [252, 332, 0], [630, -75, Math.PI / 2], [238, -545, 0],
    [455, -830, 0], [-300, 95, Math.PI / 2],
  ];
  bikeRacks.forEach(([x, z, r]) => addBikeRack(x, z, r));

  // TCAT Bus Shelters at real Cornell bus stops
  addTcatShelter(145, 195, Math.PI / 2);    // Statler Hall / East Ave
  addTcatShelter(148, -115, Math.PI / 2);   // Goldwin Smith / East Ave
  addTcatShelter(242, -525, 0);             // Risley / Thurston Ave
  addTcatShelter(-92, 650, Math.PI / 2);    // Collegetown / College Ave
  addTcatShelter(-255, 65, 0);              // West Campus / Baker Flagpole

  // Cornell Red & Black Wayfinding Monoliths
  addWayfindingSign(16, -55, 0, ['ARTS QUAD', 'GOLDWIN SMITH · MCGRAW', 'SIBLEY · OLIN LIBRARY']);
  addWayfindingSign(-28, 92, 0, ['HO PLAZA', 'WILLARD STRAIGHT HALL', 'THE CORNELL STORE']);
  addWayfindingSign(140, 332, 0, ['ENGINEERING QUAD', 'DUFFIELD · GATES HALL', 'UPSON · HOLLISTER']);
  addWayfindingSign(535, -75, 0, ['AG QUAD', 'MANN LIBRARY · WARREN', 'PLANT SCIENCE · BAILEY']);
  addWayfindingSign(260, -528, 0, ['NORTH CAMPUS', "LOUIE'S LUNCH · RISLEY", 'BALCH · MORRISON']);
  addWayfindingSign(-112, 30, Math.PI / 2, ['LIBE SLOPE', 'WEST CAMPUS HOUSES', 'BAKER TOWER']);

  // Statler Terrace Red-Umbrella Cafe Tables along Feeney Way / East Ave (matched to Street View!)
  for (let tz = 176; tz <= 204; tz += 7) {
    addPicnicTable(182, tz, 0, true);
  }

  // Collegetown Bagels (CTB) Outdoor Patio Cafe Tables & College Ave Streetlamps (matched to 449 College Ave Street View!)
  for (let cz = 625; cz <= 670; cz += 9) {
    addPicnicTable(-78, cz, 0.15, cz % 18 === 0);
    addStreetLamp(-64, cz, false);
  }

  // Cornell Red Fire Hydrants at quad & road intersections (matched to Ag Quad & Campus Rd Street View)
  const hydrants = [
    [595, -75], [168, 195], [278, 330], [250, -520], [-20, 88], [52, -45], [-92, 620],
  ];
  hydrants.forEach(([hx, hz]) => {
    const hy = getHeight(hx, hz);
    const hg = new THREE.Group();
    hg.position.set(hx, hy, hz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.72, 8), redMat);
    body.position.y = 0.36;
    hg.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), whiteMat);
    dome.position.y = 0.74;
    hg.add(dome);
    group.add(hg);
  });

  // McGraw Hall's iconic French Second Empire Central Pavilion Tower on Stone Row (matched to Arts Quad Street View!)
  {
    const mx = -58, mz = -124;
    const my = getHeight(mx, mz);
    const mcgrawTower = new THREE.Group();
    mcgrawTower.position.set(mx, my + 14.5, mz);
    const pavBody = new THREE.Mesh(new THREE.BoxGeometry(11.5, 6.2, 11.5), stoneMat);
    pavBody.position.y = 3.1;
    pavBody.castShadow = true;
    mcgrawTower.add(pavBody);
    const pavRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 6.6, 8.2, 4),
      new THREE.MeshStandardMaterial({ color: '#3b424d', roughness: 0.72 })
    );
    pavRoof.position.y = 10.2;
    pavRoof.rotation.y = Math.PI / 4;
    pavRoof.castShadow = true;
    mcgrawTower.add(pavRoof);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.1, 4.6), ironMat);
    crest.position.y = 14.6;
    mcgrawTower.add(crest);
    group.add(mcgrawTower);
  }

  // White Zebra Crosswalk Stripes at key Cornell road intersections (matched to Garden Ave & Campus Rd Street View!)
  const crosswalks = [
    [432, 232, 0], [168, 200, Math.PI / 2], [285, 315, 0], [250, -525, 0], [-85, 625, Math.PI / 2],
  ];
  crosswalks.forEach(([cx, cz, rot]) => {
    const cy = getHeight(cx, cz) + 0.24;
    const cw = new THREE.Group();
    cw.position.set(cx, cy, cz);
    cw.rotation.y = rot;
    for (let s = -3.2; s <= 3.2; s += 1.25) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 2.6), whiteMat);
      stripe.position.set(s, 0, 0);
      cw.add(stripe);
    }
    group.add(cw);
  });

  // Cornell Foundation Shrubs & Hedges + Brown-Wood Double Trash/Recycling Bins (matched to Day Hall & Central Ave Street View!)
  const shrubMat1 = new THREE.MeshStandardMaterial({ color: '#3b6434', roughness: 0.92, flatShading: true });
  const shrubMat2 = new THREE.MeshStandardMaterial({ color: '#4c773c', roughness: 0.92, flatShading: true });
  const shrubGeo = new THREE.IcosahedronGeometry(1.0, 1);
  const shrubClusters = [
    [65, 118], [72, 115], [58, 122],     // Day Hall & Sage Chapel entrance
    [-55, 140], [-42, 145], [-68, 125],  // Willard Straight & Ho Plaza
    [-46, -120], [-46, -60], [60, -100], // Arts Quad Stone Row & Goldwin Smith
    [195, 185], [195, 200],              // Statler Hotel terrace
    [255, 290], [275, 290],              // Gates & Duffield
    [265, -515], [405, -595],            // Risley & Balch North Campus
    [-255, 45], [-255, -25],             // West Campus Baker Tower
  ];
  shrubClusters.forEach(([sx, sz], idx) => {
    const sy = getHeight(sx, sz);
    for (let k = 0; k < 4; k++) {
      const ox = ((k * 1.9) - 2.8) + Math.sin(idx + k) * 0.6;
      const oz = Math.cos(idx * 2 + k) * 1.1;
      const sc = 0.85 + ((idx + k) % 3) * 0.35;
      const bush = new THREE.Mesh(shrubGeo, (k % 2 === 0) ? shrubMat1 : shrubMat2);
      bush.scale.set(sc * 1.25, sc * 0.72, sc * 1.15);
      bush.position.set(sx + ox, sy + sc * 0.35, sz + oz);
      bush.castShadow = true;
      bush.receiveShadow = true;
      group.add(bush);
    }
  });

  // Cornell Double Trash & Recycling Stations (matched to Day Hall / Ho Plaza Street View)
  const binWoodMat = new THREE.MeshStandardMaterial({ color: '#5c4636', roughness: 0.85 });
  const binTopMat = new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.65 });
  const binSpots = [
    [62, 124], [-38, 152], [-18, 120], [18, -80], [192, 195], [260, 295], [420, -25], [-78, 635],
  ];
  binSpots.forEach(([bx, bz]) => {
    const by = getHeight(bx, bz);
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    for (const dx of [-0.42, 0.42]) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.05, 0.68), binWoodMat);
      body.position.set(dx, 0.52, 0);
      body.castShadow = true;
      bg.add(body);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.74), binTopMat);
      lid.position.set(dx, 1.12, 0);
      bg.add(lid);
    }
    group.add(bg);
  });

  // Distant Cayuga Lake shimmering blue valley vista visible from Libe Slope & Johnson Museum (matched to Johnson Museum Street View!)
  {
    const lakeMat = new THREE.MeshStandardMaterial({
      color: '#2e6396',
      roughness: 0.22,
      metalness: 0.38,
    });
    const cayugaLake = new THREE.Mesh(new THREE.PlaneGeometry(1800, 3200), lakeMat);
    cayugaLake.rotation.x = -Math.PI / 2;
    cayugaLake.position.set(-1550, -18, -1450);
    group.add(cayugaLake);
  }

  // Beebe Lake Dam Waterfall & Triphammer Footbridge (matched to Beebe Dam Street View!)
  {
    const bx = 434, bz = -432;
    const by = getHeight(bx, bz);
    const damGroup = new THREE.Group();
    damGroup.position.set(bx, by, bz);
    damGroup.rotation.y = 0.25;
    // Concrete dam wall & cascading white-water veil
    const damWall = new THREE.Mesh(new THREE.BoxGeometry(30, 5.5, 2.4), new THREE.MeshStandardMaterial({ color: '#787d82', roughness: 0.9 }));
    damWall.position.set(0, -1.5, 0);
    damGroup.add(damWall);
    const foamMat = new THREE.MeshStandardMaterial({ color: '#dcebf7', roughness: 0.35, transparent: true, opacity: 0.88 });
    const cascade = new THREE.Mesh(new THREE.BoxGeometry(27, 4.8, 0.8), foamMat);
    cascade.position.set(0, -1.3, 1.35);
    damGroup.add(cascade);
    const splashPool = new THREE.Mesh(new THREE.BoxGeometry(29, 0.35, 6.5), foamMat);
    splashPool.position.set(0, -3.6, 4.2);
    damGroup.add(splashPool);
    // Triphammer pedestrian footbridge deck & steel railings
    const steelMat = new THREE.MeshStandardMaterial({ color: '#aeb5bc', roughness: 0.45, metalness: 0.55 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(34, 0.5, 3.6), new THREE.MeshStandardMaterial({ color: '#6b6f75', roughness: 0.88 }));
    deck.position.set(0, 1.6, -5.0);
    damGroup.add(deck);
    for (const rz of [-6.6, -3.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(34, 0.14, 0.14), steelMat);
      rail.position.set(0, 2.85, rz);
      damGroup.add(rail);
      for (let rx = -16; rx <= 16; rx += 3.2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), steelMat);
        post.position.set(rx, 2.25, rz);
        damGroup.add(post);
      }
    }
    group.add(damGroup);
  }

  // Libe Slope Evergreen White Pine Trees (matched to Libe Slope Street View!)
  const pineMat = new THREE.MeshStandardMaterial({ color: '#2b4d2e', roughness: 0.9, flatShading: true });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3826', roughness: 0.95 });
  const pineSpots = [
    [-215, 25], [-200, 58], [-185, 85], [-225, 78], [-170, 42], [-210, -15],
    [-195, -55], [390, -455], [465, -445], [350, -420],
  ];
  pineSpots.forEach(([px, pz], idx) => {
    const py = getHeight(px, pz);
    const pg = new THREE.Group();
    pg.position.set(px, py, pz);
    const sc = 0.85 + (idx % 3) * 0.28;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * sc, 0.42 * sc, 3.2 * sc, 6), trunkMat);
    tr.position.y = 1.6 * sc;
    pg.add(tr);
    for (let t = 0; t < 3; t++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((2.9 - t * 0.65) * sc, (4.2 - t * 0.4) * sc, 7), pineMat);
      cone.position.y = (4.2 + t * 2.5) * sc;
      cone.castShadow = true;
      pg.add(cone);
    }
    group.add(pg);
  });

  // White Pedestrian Safety Bollards along Bartels Hall / Campus Rd & Engineering Quad (matched to Bartels Street View!)
  const bollardSpots = [
    [652, 265], [656, 268], [660, 271], [664, 274], [668, 277],
    [146, 372], [150, 375], [154, 378],
  ];
  bollardSpots.forEach(([bx, bz]) => {
    const by = getHeight(bx, bz);
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 8), whiteMat);
    bol.position.set(bx, by + 0.48, bz);
    bol.castShadow = true;
    group.add(bol);
  });

  // Engineering Quad White Praxair Liquid Nitrogen Cryo Tank behind Kimball/Bard Hall (matched to Street View!)
  {
    const tx = 148, tz = 382;
    const ty = getHeight(tx, tz);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 7.6, 14), whiteMat);
    tank.position.set(tx, ty + 3.8, tz);
    tank.castShadow = true;
    group.add(tank);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), whiteMat);
    dome.position.set(tx, ty + 7.6, tz);
    group.add(dome);
  }

  // Cascadilla Gorge Stepped Ithaca Shale Ledges & Waterfall Cascade by College Ave Bridge (matched to Street View!)
  {
    const gx = -56, gz = 548;
    const gy = getHeight(gx, gz);
    const shaleMat = new THREE.MeshStandardMaterial({ color: '#5b5850', roughness: 0.94, flatShading: true });
    const foamMat = new THREE.MeshStandardMaterial({ color: '#d8e9f6', roughness: 0.35, transparent: true, opacity: 0.86 });
    const cg = new THREE.Group();
    cg.position.set(gx, gy, gz);
    for (let s = 0; s < 4; s++) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(16 - s * 1.2, 1.3, 4.2), shaleMat);
      ledge.position.set(s * 2.8, -s * 1.1, 0);
      cg.add(ledge);
      const waterStep = new THREE.Mesh(new THREE.BoxGeometry(11 - s * 0.8, 1.2, 0.55), foamMat);
      waterStep.position.set(s * 2.8 - 1.5, -s * 1.1 - 0.1, 2.2);
      cg.add(waterStep);
    }
    group.add(cg);
  }

  // North Campus Glacial Landscape Boulders around RPCC & Appel Commons (matched to Street View!)
  const boulderMat = new THREE.MeshStandardMaterial({ color: '#8d8c86', roughness: 0.92, flatShading: true });
  const boulderGeo = new THREE.DodecahedronGeometry(1.0, 0);
  [[650, -885], [655, -882], [646, -878], [520, -760], [525, -756]].forEach(([bx, bz], i) => {
    const by = getHeight(bx, bz);
    const b = new THREE.Mesh(boulderGeo, boulderMat);
    b.scale.set(1.3 + (i % 2) * 0.5, 0.65, 1.1);
    b.position.set(bx, by + 0.3, bz);
    b.castShadow = true;
    group.add(b);
  });

  // Parked Campus Cars & Cornell Facilities Vehicles along Collegetown, Tower Rd & Campus Rd (matched to Street View!)
  const carColors = ['#e8ebef', '#b31b1b', '#2b394d', '#585f69', '#8c949e', '#1e2229'];
  const parkedCars = [
    [-76, 608, 0], [-76, 616, 0], [-76, 624, 0],     // College Ave Collegetown
    [162, 378, 0.4], [168, 381, 0.4],                // Engineering Quad service lot
    [438, 224, Math.PI / 2], [446, 224, Math.PI / 2],// Garden Ave / Campus Rd
    [872, 18, 0.2], [878, 20, 0.2], [884, 22, 0.2],  // Tower Rd / Dairy Bar lot
  ];
  parkedCars.forEach(([cx, cz, rot], i) => {
    const cy = getHeight(cx, cz) + 0.15;
    const car = new THREE.Group();
    car.position.set(cx, cy, cz);
    car.rotation.y = rot;
    const bodyMat = new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.35, metalness: 0.45 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.3), bodyMat);
    body.position.y = 0.62;
    body.castShadow = true;
    car.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.58, 2.2), glassMat);
    cabin.position.set(0, 1.22, -0.15);
    car.add(cabin);
    for (const wx of [-0.88, 0.88]) {
      for (const wz of [-1.3, 1.3]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 8), ironMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.32, wz);
        car.add(w);
      }
    }
    group.add(car);
  });

  // Schwartz Center for the Performing Arts (430 College Ave): Teal-Green Steel Pavilion Loggia, Red Banners & Yellow-Umbrella Plaza (matched to Street View!)
  {
    const sx = -94, sz = 602;
    const sy = getHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    const tealMat = new THREE.MeshStandardMaterial({ color: '#3b8b7c', roughness: 0.45, metalness: 0.4 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#e6c242', roughness: 0.72, side: THREE.DoubleSide });
    // Iconic James Stirling open pavilion loggia on tall limestone piers
    for (const [px, pz] of [[-4, -6], [4, -6], [-4, -12], [4, -12]]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 7.6, 10), stoneMat);
      col.position.set(px, 3.8, pz);
      col.castShadow = true;
      sg.add(col);
    }
    const loggiaRoof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.5, 8.2), tealMat);
    loggiaRoof.position.set(0, 7.8, -9);
    sg.add(loggiaRoof);
    // Two tall vertical Cornell-red theater banners on front marble gable
    for (const bz of [3.5, -2.5]) {
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 1.3), redMat);
      banner.position.set(6.5, 6.2, bz);
      sg.add(banner);
    }
    // Yellow-umbrella Collegetown plaza tables
    for (const [tx, tz] of [[10, 2], [10, -2]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6), ironMat);
      pole.position.set(tx, 1.15, tz);
      sg.add(pole);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.55, 8), yellowMat);
      umb.position.set(tx, 2.45, tz);
      sg.add(umb);
    }
    group.add(sg);
  }

  // Klarman Hall (232 Feeney Way): Cantilevered White Steel Trellis Overhang, Glass Vestibule & Limestone Terrace Wall (matched to Street View!)
  {
    const kx = 148, kz = -124;
    const ky = getHeight(kx, kz);
    const kg = new THREE.Group();
    kg.position.set(kx, ky, kz);
    const trellis = new THREE.Mesh(new THREE.BoxGeometry(12, 0.35, 38), whiteMat);
    trellis.position.set(6.5, 11.4, 0);
    trellis.castShadow = true;
    kg.add(trellis);
    const vestibule = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.2, 8.5), glassMat);
    vestibule.position.set(11.5, 2.1, 8);
    kg.add(vestibule);
    const terraceWall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 34), stoneMat);
    terraceWall.position.set(16.2, 0.45, -4);
    kg.add(terraceWall);
    group.add(kg);
  }

  // Blue-and-White TCAT Bus Stop Signs along Campus Rd, Feeney Way, Hoy Rd & College Ave (matched to Street View!)
  const tcatBlueMat = new THREE.MeshStandardMaterial({ color: '#1b5da8', roughness: 0.5 });
  const tcatSignSpots = [
    [248, 398], [-82, 345], [176, 175], [176, -120], [-74, 622], [256, -520],
  ];
  tcatSignSpots.forEach(([sx, sz]) => {
    const sy = getHeight(sx, sz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), ironMat);
    pole.position.set(sx, sy + 1.2, sz);
    group.add(pole);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.05), tcatBlueMat);
    plate.position.set(sx, sy + 2.25, sz);
    group.add(plate);
  });

  // Cornell Campus Students in Hoodies & Backpacks along Ho Plaza, Arts Quad, Central Ave & Eng Quad (matched to Street View!)
  const hoodieColors = ['#b31b1b', '#1e242e', '#d9dde3', '#2e5585', '#426b47', '#732929'];
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d8a682', roughness: 0.78 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: '#2b3545', roughness: 0.88 });
  const packMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.85 });
  const studentSpots = [
    [-26, 128, 0.4], [-24, 130, -0.3], [-32, 146, 1.2], [-14, 118, 2.1], // Ho Plaza
    [-16, 42, 0.8], [-22, 36, -0.5], [14, -78, 1.7], [8, -110, 0.2],     // Central Ave & Arts Quad
    [62, 120, 2.4], [190, 192, -1.1], [244, 392, 0.5], [246, 394, 0.7],  // Day Hall, Statler & Hoy Rd
    [-82, 608, 1.4], [-80, 610, 1.2], [262, -522, -0.6],                 // Collegetown & Risley
  ];
  studentSpots.forEach(([px, pz, rot], i) => {
    const py = getHeight(px, pz);
    const st = new THREE.Group();
    st.position.set(px, py, pz);
    st.rotation.y = rot;
    const hMat = new THREE.MeshStandardMaterial({ color: hoodieColors[i % hoodieColors.length], roughness: 0.85 });
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.82, 0.24), jeansMat);
    legs.position.y = 0.41;
    st.add(legs);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.28), hMat);
    torso.position.y = 1.12;
    torso.castShadow = true;
    st.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), skinMat);
    head.position.y = 1.58;
    st.add(head);
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.16), packMat);
    backpack.position.set(0, 1.15, -0.2);
    st.add(backpack);
    group.add(st);
  });

  // Sage Chapel Ivy-Draped West Gable + Barnes Hall Tall Victorian Brick Bell Tower (matched to Ho Plaza Street View!)
  {
    const ivyMat = new THREE.MeshStandardMaterial({ color: '#2b5426', roughness: 0.94, flatShading: true });
    const sx = 32, sz = 78;
    const sy = getHeight(sx, sz);
    const ivyWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 8.8), ivyMat);
    ivyWall.position.set(sx - 12.2, sy + 2.8, sz);
    group.add(ivyWall);

    // Barnes Hall square red-brick Victorian bell tower rising above Ho Plaza
    const bx = 46, bz = 148;
    const by = getHeight(bx, bz);
    const bTower = new THREE.Group();
    bTower.position.set(bx, by + 11.5, bz);
    const brickMat = new THREE.MeshStandardMaterial({ color: '#8f3f32', roughness: 0.86 });
    const slateMat = new THREE.MeshStandardMaterial({ color: '#3b424d', roughness: 0.76 });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.5, 5.6), brickMat);
    shaft.position.y = 4.25;
    shaft.castShadow = true;
    bTower.add(shaft);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 5.2, 4), slateMat);
    roof.position.y = 11.1;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    bTower.add(roof);
    group.add(bTower);
  }

  // Schoellkopf Field Tall Steel Stadium Floodlight Towers visible above Campus Rd (matched to Street View!)
  {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#8e959c', roughness: 0.5, metalness: 0.6 });
    const lampBankMat = new THREE.MeshStandardMaterial({ color: '#eef4ff', emissive: '#dbe8ff', emissiveIntensity: 0.4 });
    [[540, 330], [540, 415], [635, 330], [635, 415]].forEach(([fx, fz]) => {
      const fy = getHeight(fx, fz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 34, 6), poleMat);
      pole.position.set(fx, fy + 17, fz);
      group.add(pole);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.6, 0.8), lampBankMat);
      bank.position.set(fx, fy + 34.5, fz);
      group.add(bank);
    });
  }

  // Tower Road Glass-Roofed Plant Science Greenhouses across from Weill Hall (matched to 253 Tower Rd Street View!)
  {
    const ghX = 595, ghZ = 62;
    const ghY = getHeight(ghX, ghZ);
    const ghGlass = new THREE.MeshStandardMaterial({ color: '#c4dce8', roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.78 });
    const alumMat = new THREE.MeshStandardMaterial({ color: '#cfd5dc', roughness: 0.4, metalness: 0.55 });
    const gh = new THREE.Group();
    gh.position.set(ghX, ghY, ghZ);
    for (let i = 0; i < 3; i++) {
      const bay = new THREE.Group();
      bay.position.set(i * 11.5, 0, 0);
      const base = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.1, 16), stoneMat);
      base.position.y = 0.55;
      bay.add(base);
      const walls = new THREE.Mesh(new THREE.BoxGeometry(10.3, 2.6, 15.8), ghGlass);
      walls.position.y = 2.4;
      bay.add(walls);
      const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 7.2, 2.6, 4), ghGlass);
      peak.position.y = 4.9;
      peak.rotation.y = Math.PI / 4;
      peak.scale.set(1.0, 1.0, 1.5);
      bay.add(peak);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 16), alumMat);
      ridge.position.y = 6.2;
      bay.add(ridge);
      gh.add(bay);
    }
    group.add(gh);
  }

  // Red Octagonal STOP Signs & Orange Cornell Road Cones at key intersections (matched to West Ave & Tower Rd Street View!)
  const stopSpots = [
    [-218, -145, 0.4], [176, 195, Math.PI / 2], [435, 222, 0], [-78, 595, Math.PI], [255, -518, 0.2],
  ];
  stopSpots.forEach(([sx, sz, rot]) => {
    const sy = getHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = rot;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.45, 6), ironMat);
    pole.position.y = 1.22;
    sg.add(pole);
    const oct = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 8), redMat);
    oct.rotation.x = Math.PI / 2;
    oct.position.y = 2.28;
    sg.add(oct);
    group.add(sg);
  });

  const coneMat = new THREE.MeshStandardMaterial({ color: '#ff5514', roughness: 0.65 });
  [[645, 85], [648, 86], [-28, 134], [244, 388]].forEach(([cx, cz]) => {
    const cy = getHeight(cx, cz);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.68, 8), coneMat);
    cone.position.set(cx, cy + 0.34, cz);
    group.add(cone);
  });

  // Vertical Carnelian-Red Cornell Streetlamp Banners along Tower Rd, Feeney Way & Campus Rd (matched to Street View!)
  [[580, 88], [520, 88], [460, 88], [178, 40], [178, -40], [178, -110]].forEach(([bx, bz]) => {
    const by = getHeight(bx, bz);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.06), redMat);
    banner.position.set(bx + 0.42, by + 3.8, bz);
    group.add(banner);
  });

  // Risley Hall Brick Entrance Gate Pillars with White Limestone Caps on Wait Ave (matched to Street View!)
  {
    const brickPillarMat = new THREE.MeshStandardMaterial({ color: '#7c3e32', roughness: 0.86 });
    [[218, -608], [228, -608]].forEach(([px, pz]) => {
      const py = getHeight(px, pz);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.3, 0.85), brickPillarMat);
      pillar.position.set(px, py + 1.15, pz);
      pillar.castShadow = true;
      group.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 1.05), stoneMat);
      cap.position.set(px, py + 2.4, pz);
      group.add(cap);
    });
  }

  // Collegetown Black U-Loop Bike Racks & Sidewalk A-Frame Storefront Signs on College Ave & Dryden Rd (matched to Street View!)
  [[-66, 618], [-66, 622], [-66, 626], [-56, 638], [-52, 638]].forEach(([rx, rz]) => {
    const ry = getHeight(rx, rz);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 6, 12, Math.PI), ironMat);
    hoop.position.set(rx, ry + 0.45, rz);
    group.add(hoop);
  });

  // North Campus Bowl Curved Pale Limestone Seating Wall (matched to Court-Kay-Bauer / Mews Street View!)
  {
    const cx = 610, cz = -675, radius = 38;
    for (let i = 0; i < 16; i++) {
      const a = -0.7 + (i / 16) * 1.6;
      const wx = cx + Math.cos(a) * radius;
      const wz = cz + Math.sin(a) * radius;
      const wy = getHeight(wx, wz);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 4.1), stoneMat);
      seg.position.set(wx, wy + 0.36, wz);
      seg.rotation.y = -a;
      seg.castShadow = true;
      group.add(seg);
    }
  }

  // Deep Burgundy Flowering Ornamental Shrubs along Tower Rd & North Campus (matched to Tower Rd Street View!)
  const plumMat = new THREE.MeshStandardMaterial({ color: '#5c2432', roughness: 0.9, flatShading: true });
  [[950, 72], [935, 72], [920, 72], [620, -640], [590, -630], [-36, 158]].forEach(([px, pz]) => {
    const py = getHeight(px, pz);
    const bush = new THREE.Mesh(shrubGeo, plumMat);
    bush.scale.set(1.6, 1.0, 1.5);
    bush.position.set(px, py + 0.45, pz);
    bush.castShadow = true;
    group.add(bush);
  });

  // Physical Sciences Building Courtyard Raised Limestone Planters & Japanese Maples (matched to Street View!)
  [[204, -184], [204, -198], [218, -192]].forEach(([px, pz]) => {
    const py = getHeight(px, pz);
    const planter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.85, 4.4), stoneMat);
    planter.position.set(px, py + 0.42, pz);
    planter.castShadow = true;
    group.add(planter);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.6, 5), trunkMat);
    trunk.position.set(px, py + 1.5, pz);
    group.add(trunk);
    const maple = new THREE.Mesh(shrubGeo, plumMat);
    maple.scale.set(1.7, 1.35, 1.7);
    maple.position.set(px, py + 2.5, pz);
    maple.castShadow = true;
    group.add(maple);
  });

  // Collegetown Side-Street Wooden Utility Poles along Dryden Rd & Oak Ave (matched to 117 Oak Ave Street View!)
  const poleWoodMat = new THREE.MeshStandardMaterial({ color: '#6b5e50', roughness: 0.94 });
  [[-42, 620], [-12, 622], [18, 616], [48, 608], [78, 598]].forEach(([ux, uz]) => {
    const uy = getHeight(ux, uz);
    const upole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 9.5, 6), poleWoodMat);
    upole.position.set(ux, uy + 4.75, uz);
    upole.castShadow = true;
    group.add(upole);
    const xarm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.14), poleWoodMat);
    xarm.position.set(ux, uy + 8.9, uz);
    group.add(xarm);
  });

  return { group };
}
