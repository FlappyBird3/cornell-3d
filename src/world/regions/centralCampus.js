import * as THREE from 'three';

/**
 * Central Campus & Arts Quad region for CORNELL SIMULATOR.
 * Coordinates are in meters relative to Arts Quad origin (+X East, -Z North, +Y Up).
 */

function enableShadows(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function addBox(parent, w, h, d, mat, x, y, z, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  enableShadows(mesh, cast, receive);
  parent.add(mesh);
  return mesh;
}

function addCyl(parent, rt, rb, h, segs, mat, x, y, z, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  mesh.position.set(x, y, z);
  enableShadows(mesh, cast, receive);
  parent.add(mesh);
  return mesh;
}

function makeGableRoof(spanX, lengthZ, peakH, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(-spanX / 2, 0);
  shape.lineTo(0, peakH);
  shape.lineTo(spanX / 2, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: lengthZ,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -lengthZ / 2);
  const mesh = new THREE.Mesh(geo, mat);
  enableShadows(mesh, true, true);
  return mesh;
}

function makeClockFaceTexture(ctx) {
  if (typeof document !== 'undefined') {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const c = canvas.getContext('2d');
    if (c) {
      const cx = size / 2;
      const cy = size / 2;
      const r = size * 0.46;

      c.fillStyle = '#111111';
      c.fillRect(0, 0, size, size);

      // Warm illuminated dial
      const grad = c.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      grad.addColorStop(0, '#fff9e6');
      grad.addColorStop(0.82, '#f7e5b7');
      grad.addColorStop(1, '#d9bc7a');
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fillStyle = grad;
      c.fill();

      // Carnelian red & black border rings
      c.lineWidth = 10;
      c.strokeStyle = '#B31B1B';
      c.stroke();
      c.lineWidth = 4;
      c.strokeStyle = '#111111';
      c.beginPath();
      c.arc(cx, cy, r - 8, 0, Math.PI * 2);
      c.stroke();

      // Minute ticks
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const inner = i % 5 === 0 ? r - 20 : r - 14;
        c.lineWidth = i % 5 === 0 ? 3 : 1.5;
        c.strokeStyle = '#111111';
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        c.lineTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10));
        c.stroke();
      }

      // Roman numerals
      const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      c.fillStyle = '#111111';
      c.font = 'bold 22px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const nr = r - 36;
        c.fillText(numerals[i], cx + Math.cos(a) * nr, cy + Math.sin(a) * nr);
      }

      // Center rosette
      c.beginPath();
      c.arc(cx, cy, 8, 0, Math.PI * 2);
      c.fillStyle = '#B31B1B';
      c.fill();

      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      return tex;
    }
  }
  return ctx.makeSignTexture ? ctx.makeSignTexture('XII', '#fff6dc', '#111111', 256, 256) : null;
}

function makeRoseWindowTexture(ctx) {
  if (typeof document !== 'undefined') {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const c = canvas.getContext('2d');
    if (c) {
      const cx = size / 2;
      const cy = size / 2;
      const r = size * 0.46;

      c.fillStyle = '#141418';
      c.fillRect(0, 0, size, size);

      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fillStyle = '#24182a';
      c.fill();

      const petals = 12;
      const colors = ['#B31B1B', '#e09a2b', '#2b5ca8', '#c93b2b'];
      for (let i = 0; i < petals; i++) {
        const a0 = (i / petals) * Math.PI * 2;
        const a1 = ((i + 0.8) / petals) * Math.PI * 2;
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, r * 0.88, a0, a1);
        c.closePath();
        c.fillStyle = colors[i % colors.length];
        c.fill();
        c.lineWidth = 4;
        c.strokeStyle = '#111111';
        c.stroke();
      }

      c.beginPath();
      c.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
      c.fillStyle = '#f5c24c';
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = '#111111';
      c.stroke();

      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.lineWidth = 8;
      c.strokeStyle = '#8b8378';
      c.stroke();

      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      return tex;
    }
  }
  return ctx.makeSignTexture ? ctx.makeSignTexture('*', '#B31B1B', '#ffd26b', 256, 256) : null;
}

function makeSignMaterial(ctx, text, bg, fg, w = 512, h = 128) {
  const tex = ctx.makeSignTexture ? ctx.makeSignTexture(text, bg, fg, w, h) : null;
  return new THREE.MeshStandardMaterial({
    map: tex || undefined,
    color: tex ? 0xffffff : bg,
    emissive: new THREE.Color(bg),
    emissiveMap: tex || undefined,
    emissiveIntensity: 0.28,
    roughness: 0.55,
    metalness: 0.05,
  });
}

function makeArchGlassTexture(topHex = '#6288ac', botHex = '#2a4158', mullionHex = '#cfd6de', cols = 4, rows = 2) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, botHex);
  grad.addColorStop(1, '#1d2d3d');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  // Diagonal sky reflection sheen
  g.fillStyle = 'rgba(218, 238, 255, 0.18)';
  g.beginPath();
  g.moveTo(28, 0);
  g.lineTo(106, 0);
  g.lineTo(44, 256);
  g.lineTo(0, 256);
  g.closePath();
  g.fill();
  // Crisp architectural mullions & transom
  g.fillStyle = mullionHex;
  for (let i = 0; i <= cols; i++) g.fillRect(Math.round((256 / cols) * i) - 2, 0, 4, 256);
  for (let j = 0; j <= rows; j++) g.fillRect(0, Math.round((256 / rows) * j) - 2, 256, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'centralCampus';

  const anchors = {};
  const nightEmissiveMats = [];

  // Shared palette & architectural materials
  const mats = {
    carnelian: new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.58, metalness: 0.08 }),
    jetBlack: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.52, metalness: 0.25 }),
    crispWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.05 }),
    stoneBuff: new THREE.MeshStandardMaterial({ color: 0x9c9382, roughness: 0.88, metalness: 0.04 }),
    stoneTrim: new THREE.MeshStandardMaterial({ color: 0xb8b0a0, roughness: 0.82, metalness: 0.04 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x6c665d, roughness: 0.92, metalness: 0.05 }),
    limestone: new THREE.MeshStandardMaterial({ color: 0xd7d0c3, roughness: 0.8, metalness: 0.04 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xb6b3aa, roughness: 0.9, metalness: 0.04 }),
    brickRed: new THREE.MeshStandardMaterial({ color: 0x8c3128, roughness: 0.88, metalness: 0.04 }),
    roofTerracotta: new THREE.MeshStandardMaterial({ color: 0x9c2820, roughness: 0.72, metalness: 0.08 }),
    roofSlate: new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.78, metalness: 0.12 }),
    copperPatina: new THREE.MeshStandardMaterial({ color: 0x4c8d79, roughness: 0.52, metalness: 0.35 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x4f3e2d, roughness: 0.4, metalness: 0.72 }),
    granite: new THREE.MeshStandardMaterial({ color: 0x7e7a73, roughness: 0.84, metalness: 0.05 }),
    glassDark: new THREE.MeshStandardMaterial({
      map: makeArchGlassTexture('#6085a8', '#2a4056', '#c8c3b6', 3, 2),
      roughness: 0.24,
      metalness: 0.35,
    }),
    woodBark: new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92, metalness: 0.02 }),
    foliageMain: new THREE.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.85, metalness: 0.02 }),
    foliageAccent: new THREE.MeshStandardMaterial({ color: 0x3f824a, roughness: 0.85, metalness: 0.02 }),
    dragonGreen: new THREE.MeshStandardMaterial({ color: 0x169c52, roughness: 0.52, metalness: 0.08 }),
    dragonGreenDark: new THREE.MeshStandardMaterial({ color: 0x0d6b38, roughness: 0.6, metalness: 0.08 }),
    dragonGold: new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0xff9900,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.4,
    }),
    warmWindow: new THREE.MeshStandardMaterial({
      color: 0xffd996,
      emissive: 0xffa63b,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.1,
    }),
    amberBay: new THREE.MeshStandardMaterial({
      color: 0xffc466,
      emissive: 0xff911e,
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.1,
    }),
    stainedGlass: new THREE.MeshStandardMaterial({
      color: 0xd96b43,
      emissive: 0xb8352a,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.1,
    }),
    footprintWhite: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.12,
      roughness: 0.65,
    }),
  };

  nightEmissiveMats.push(
    { mat: mats.warmWindow, day: 0.35, night: 1.35 },
    { mat: mats.amberBay, day: 0.75, night: 1.85 },
    { mat: mats.stainedGlass, day: 0.35, night: 1.25 },
    { mat: mats.footprintWhite, day: 0.08, night: 0.42 }
  );

  // =========================================================================
  // 1. McGRAW TOWER (x = -36.35, z = 47.79, height ~52.5m, spire tip +53.0m)
  // =========================================================================
  const mcgrawClockHands = [];
  const chimesBells = [];
  {
    const x = -36.35;
    const z = 47.79;
    const y = ctx.getHeight(x, z);
    const tower = new THREE.Group();
    tower.name = 'McGrawTower';
    tower.position.set(x, y, z);

    // Sunk foundation plinth (-4m below terrain for Libe Slope)
    addBox(tower, 9.6, 6.2, 9.6, mats.stoneDark, 0, -0.9, 0);
    addBox(tower, 8.8, 1.0, 8.8, mats.stoneTrim, 0, 2.5, 0);

    // Main Romanesque stone shaft (y + 2.5m to y + 34m)
    addBox(tower, 7.6, 31.5, 7.6, mats.stoneBuff, 0, 18.25, 0);

    // Stepped corner buttresses
    const buttressOffsets = [
      [-3.9, -3.9],
      [3.9, -3.9],
      [-3.9, 3.9],
      [3.9, 3.9],
    ];
    for (const [bx, bz] of buttressOffsets) {
      addBox(tower, 1.35, 14.0, 1.35, mats.stoneBuff, bx, 9.0, bz);
      addBox(tower, 1.05, 22.0, 1.05, mats.stoneBuff, bx * 0.96, 22.0, bz * 0.96);
    }

    // Horizontal stone stringcourses & cornice
    for (const sy of [11.0, 22.0, 33.6, 39.8]) {
      addBox(tower, 8.3, 0.55, 8.3, mats.stoneTrim, 0, sy, 0);
    }

    // Narrow Romanesque slit windows along the shaft
    for (const wy of [9.0, 16.5, 24.5, 29.5]) {
      addBox(tower, 0.7, 2.6, 0.25, mats.warmWindow, 0, wy, 3.82, false, false);
      addBox(tower, 0.7, 2.6, 0.25, mats.warmWindow, 0, wy, -3.82, false, false);
      addBox(tower, 0.25, 2.6, 0.7, mats.warmWindow, 3.82, wy, 0, false, false);
      addBox(tower, 0.25, 2.6, 0.7, mats.warmWindow, -3.82, wy, 0, false, false);
    }

    // Upper clock level (34m - 40m)
    addBox(tower, 7.8, 6.0, 7.8, mats.stoneBuff, 0, 37.0, 0);

    const clockTex = makeClockFaceTexture(ctx);
    const clockMat = new THREE.MeshStandardMaterial({
      map: clockTex || undefined,
      color: 0xffffff,
      emissive: 0xffe4a8,
      emissiveMap: clockTex || undefined,
      emissiveIntensity: 0.75,
      roughness: 0.35,
    });
    nightEmissiveMats.push({ mat: clockMat, day: 0.5, night: 1.5 });

    const clockFaces = [
      { pos: [0, 37.0, 3.98], rotY: 0 },
      { pos: [0, 37.0, -3.98], rotY: Math.PI },
      { pos: [3.98, 37.0, 0], rotY: Math.PI / 2 },
      { pos: [-3.98, 37.0, 0], rotY: -Math.PI / 2 },
    ];
    const clockGeo = new THREE.CircleGeometry(2.35, 24);
    for (const cf of clockFaces) {
      const faceGroup = new THREE.Group();
      faceGroup.position.set(cf.pos[0], cf.pos[1], cf.pos[2]);
      faceGroup.rotation.y = cf.rotY;

      const dial = new THREE.Mesh(clockGeo, clockMat);
      faceGroup.add(dial);

      // Animated 3D hour & minute hands
      const hourPivot = new THREE.Group();
      hourPivot.position.z = 0.08;
      const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.06), mats.jetBlack);
      hourHand.position.y = 0.5;
      hourPivot.add(hourHand);
      faceGroup.add(hourPivot);

      const minPivot = new THREE.Group();
      minPivot.position.z = 0.12;
      const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.75, 0.06), mats.jetBlack);
      minHand.position.y = 0.75;
      minPivot.add(minHand);
      faceGroup.add(minPivot);

      mcgrawClockHands.push({ hourPivot, minPivot });
      tower.add(faceGroup);
    }

    // Open arched belfry (40m - 45m)
    const belfryBaseY = 40.0;
    // Stone balustrade
    addBox(tower, 7.6, 0.9, 0.45, mats.stoneTrim, 0, belfryBaseY + 0.45, 3.55);
    addBox(tower, 7.6, 0.9, 0.45, mats.stoneTrim, 0, belfryBaseY + 0.45, -3.55);
    addBox(tower, 0.45, 0.9, 7.6, mats.stoneTrim, 3.55, belfryBaseY + 0.45, 0);
    addBox(tower, 0.45, 0.9, 7.6, mats.stoneTrim, -3.55, belfryBaseY + 0.45, 0);

    // 4 open corner piers & upper arch lintels
    for (const [px, pz] of [
      [-3.1, -3.1],
      [3.1, -3.1],
      [-3.1, 3.1],
      [3.1, 3.1],
    ]) {
      addBox(tower, 1.35, 5.1, 1.35, mats.stoneBuff, px, belfryBaseY + 2.55, pz);
    }
    // Central slender mullions on each belfry opening
    for (const [mx, mz] of [
      [0, 3.25],
      [0, -3.25],
      [3.25, 0],
      [-3.25, 0],
    ]) {
      addCyl(tower, 0.22, 0.25, 4.4, 8, mats.stoneTrim, mx, belfryBaseY + 2.4, mz);
    }
    // Belfry upper cornice ring
    addBox(tower, 8.2, 0.9, 8.2, mats.stoneTrim, 0, 45.2, 0);

    // Hanging bronze Cornell Chimes bells inside open belfry
    addBox(tower, 5.4, 0.28, 0.28, mats.jetBlack, 0, 44.3, 0);
    addBox(tower, 0.28, 0.28, 5.4, mats.jetBlack, 0, 44.3, 0);
    const bellSpecs = [
      { x: 0, z: 0, r: 0.72, h: 1.15, phase: 0 },
      { x: -1.45, z: -0.9, r: 0.52, h: 0.85, phase: 1.2 },
      { x: 1.45, z: -0.9, r: 0.48, h: 0.8, phase: 2.4 },
      { x: -1.35, z: 1.05, r: 0.44, h: 0.72, phase: 3.5 },
      { x: 1.35, z: 1.05, r: 0.56, h: 0.9, phase: 4.7 },
    ];
    for (const b of bellSpecs) {
      const pivot = new THREE.Group();
      pivot.position.set(b.x, 44.2, b.z);
      const bellBody = new THREE.Mesh(
        new THREE.CylinderGeometry(b.r * 0.45, b.r, b.h, 12),
        mats.bronze
      );
      bellBody.position.y = -b.h * 0.55;
      enableShadows(bellBody, true, false);
      pivot.add(bellBody);

      const clapper = new THREE.Mesh(new THREE.SphereGeometry(b.r * 0.24, 8, 8), mats.jetBlack);
      clapper.position.y = -b.h * 1.05;
      pivot.add(clapper);

      tower.add(pivot);
      chimesBells.push({ pivot, phase: b.phase });
    }

    // Steep authentic Ithaca dark-slate pyramid spire rising to y + 52.5m (matched to Street View)
    const spire = new THREE.Mesh(new THREE.ConeGeometry(5.65, 8.8, 4), mats.roofSlate);
    spire.position.set(0, 45.2 + 8.8 / 2, 0);
    spire.rotation.y = Math.PI / 4;
    enableShadows(spire, true, true);
    tower.add(spire);

    // Finial tip rising to y + 53.0m
    addCyl(tower, 0.04, 0.14, 1.1, 8, mats.jetBlack, 0, 52.45, 0);

    // PointLight #1: Belfry & clock warm night glow
    const towerLight = new THREE.PointLight(0xffcf7a, 2.2, 48, 1.5);
    towerLight.position.set(x, y + 42.6, z);
    group.add(towerLight);
    if (ctx.nightLights) ctx.nightLights.push(towerLight);

    group.add(tower);
    anchors.mcgrawSpire = new THREE.Vector3(x, y + 53.0, z);
  }

  // =========================================================================
  // 2. URIS LIBRARY & A.D. WHITE "HARRY POTTER LIBRARY" (x = -52.8, z = 24.9)
  // =========================================================================
  {
    const x = -52.8;
    const z = 24.9;
    const y = ctx.getHeight(x, z);
    const uris = new THREE.Group();
    uris.name = 'UrisLibrary';
    uris.position.set(x, y, z);

    // Deep sunk foundation (-4m) for Libe Slope edge
    addBox(uris, 20.0, 5.5, 30.0, mats.stoneDark, 0, -1.25, 0);

    // Main Romanesque stone hall (authentic slate-gray gabled roofs matched to Street View)
    addBox(uris, 18.0, 10.5, 28.0, mats.stoneBuff, 0, 6.75, 0);
    const mainRoof = makeGableRoof(19.2, 29.0, 6.4, mats.roofSlate);
    mainRoof.position.set(0, 12.0, 0);
    uris.add(mainRoof);

    // Connecting wing linking Uris south-east toward McGraw Tower (-36.35, 47.79)
    addBox(uris, 16.0, 8.8, 12.0, mats.stoneBuff, 9.5, 5.4, 14.5);
    addBox(uris, 17.0, 5.0, 13.0, mats.stoneDark, 9.5, -1.5, 14.5);
    const wingRoof = makeGableRoof(13.2, 17.0, 4.6, mats.roofSlate);
    wingRoof.rotation.y = Math.PI / 2;
    wingRoof.position.set(9.5, 9.8, 14.5);
    uris.add(wingRoof);

    // Iconic curved underground Uris Cocktail Lounge built into Libe Slope hillside!
    const cocktail = new THREE.Group();
    cocktail.position.set(-16.5, -4.5, 16.5);
    const cockRoof = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.8, 0.85, 20, 1, false, Math.PI * 0.75, Math.PI * 1.15), mats.stoneTrim);
    cockRoof.position.y = 3.2;
    cockRoof.castShadow = true;
    cocktail.add(cockRoof);
    const cockGlass = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 2.7, 20, 1, true, Math.PI * 0.78, Math.PI * 1.08), mats.warmWindow);
    cockGlass.position.y = 1.6;
    cocktail.add(cockGlass);
    const cockRail = new THREE.Mesh(new THREE.TorusGeometry(8.4, 0.1, 6, 20, Math.PI * 1.15), mats.jetBlack);
    cockRail.rotation.x = Math.PI / 2;
    cockRail.rotation.z = Math.PI * 0.75;
    cockRail.position.y = 4.0;
    cocktail.add(cockRail);
    uris.add(cocktail);

    // Arched clerestory windows & Romanesque stone pilasters on east & west facades
    for (let i = -2; i <= 2; i++) {
      const wz = i * 4.8;
      // East side
      addBox(uris, 0.35, 4.2, 2.2, mats.warmWindow, 9.05, 7.6, wz, false, false);
      addBox(uris, 0.7, 10.6, 0.85, mats.stoneTrim, 9.15, 6.75, wz + 2.4);
      // West side (skipping center where A.D. White bay projects)
      if (Math.abs(i) >= 1) {
        addBox(uris, 0.35, 4.2, 2.2, mats.warmWindow, -9.05, 7.6, wz, false, false);
      }
      addBox(uris, 0.7, 10.6, 0.85, mats.stoneTrim, -9.15, 6.75, wz + 2.4);
    }

    // Famous west-facing A.D. White "Harry Potter Library" glowing bay window
    const bay = new THREE.Group();
    bay.position.set(-10.6, 0, -1.5);
    // Sunk octagonal stone base
    addCyl(bay, 4.5, 4.9, 6.5, 8, mats.stoneDark, 0, -0.75, 0);
    // Glowing tall golden-amber bay glass drum
    addCyl(bay, 4.15, 4.15, 7.6, 8, mats.amberBay, 0, 6.3, 0, false, false);
    // Romanesque stone mullions framing the bay
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addBox(bay, 0.55, 8.2, 0.55, mats.stoneBuff, Math.cos(a) * 4.2, 6.3, Math.sin(a) * 4.2);
    }
    // Horizontal stone transoms & conical terracotta bay roof
    addCyl(bay, 4.45, 4.45, 0.55, 8, mats.stoneTrim, 0, 2.6, 0);
    addCyl(bay, 4.45, 4.45, 0.55, 8, mats.stoneTrim, 0, 6.3, 0);
    addCyl(bay, 4.55, 4.55, 0.65, 8, mats.stoneTrim, 0, 10.2, 0);
    const bayRoof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 4.8, 8), mats.roofSlate);
    bayRoof.position.set(0, 12.9, 0);
    enableShadows(bayRoof, true, true);
    bay.add(bayRoof);
    uris.add(bay);

    // PointLight #2: Warm golden-amber glow from A.D. White Library bay window
    const adWhiteLight = new THREE.PointLight(0xff9c33, 2.4, 34, 1.6);
    adWhiteLight.position.set(x - 12.5, y + 6.5, z - 1.5);
    group.add(adWhiteLight);
    if (ctx.nightLights) ctx.nightLights.push(adWhiteLight);

    group.add(uris);
    anchors.urisLibrary = new THREE.Vector3(x, y + 12.0, z);
    anchors.adWhiteBay = new THREE.Vector3(x - 10.6, y + 6.5, z - 1.5);
  }

  // =========================================================================
  // 3. OLIN LIBRARY (x = 26.5, z = 5.8)
  // =========================================================================
  {
    const x = 26.5;
    const z = 5.8;
    const y = ctx.getHeight(x, z);
    const olin = new THREE.Group();
    olin.name = 'OlinLibrary';
    olin.position.set(x, y, z);

    // Wide stepped lower podium / ground-floor base (Olin's broad 1st-floor terrace, Libe Cafe & entrance steps extend well past the upper stack block!)
    addBox(olin, 54.0, 5.0, 38.0, mats.stoneDark, 0, -1.6, 0);
    addBox(olin, 52.0, 1.1, 36.0, mats.stoneBuff, 0, 1.3, 0);
    // Broad west/Central Ave granite entrance steps
    addBox(olin, 18.0, 0.5, 4.2, mats.stoneTrim, -27.5, 0.45, 0);
    addBox(olin, 16.0, 0.5, 2.8, mats.stoneTrim, -26.5, 0.95, 0);

    // Wide ground-floor reading room, lobby & Libe Cafe sky-reflective bronze-slate glass pavilion
    const olinGlassTex = makeArchGlassTexture('#6a8fb0', '#2e4459', '#9ea6ae', 6, 2);
    olinGlassTex.repeat.set(3, 1);
    const olinGlass = new THREE.MeshStandardMaterial({ map: olinGlassTex, roughness: 0.24, metalness: 0.38 });
    addBox(olin, 46.5, 4.8, 30.5, olinGlass, 0, 4.1, 0, false, true);
    addBox(olin, 47.0, 0.45, 31.0, mats.jetBlack, 0, 4.1, 0);

    // Wide perimeter colonnade piers in warm Llenroc stone around the expanded base
    for (let cx = -24; cx <= 24; cx += 4.8) {
      addBox(olin, 1.05, 5.2, 1.05, mats.stoneBuff, cx, 4.3, 16.8);
      addBox(olin, 1.05, 5.2, 1.05, mats.stoneBuff, cx, 4.3, -16.8);
    }
    for (let cz = -12; cz <= 12; cz += 4.8) {
      addBox(olin, 1.05, 5.2, 1.05, mats.stoneBuff, -24.5, 4.3, cz);
      addBox(olin, 1.05, 5.2, 1.05, mats.stoneBuff, 24.5, 4.3, cz);
    }
    // Broad cantilevered 1st-floor podium roof slab & fascia overhang
    addBox(olin, 51.4, 1.1, 35.6, mats.stoneBuff, 0, 7.1, 0);
    addBox(olin, 52.0, 0.35, 36.2, mats.stoneTrim, 0, 7.75, 0);

    // Main set-back upper modernist Indiana limestone book-stack volume (floors 2-6)
    addBox(olin, 38.0, 15.0, 26.2, mats.stoneBuff, 0, 15.2, 0);

    // Authentic dark reflective bronze-gray ribbon windows wrapped around upper floors (matched to Street View!)
    for (const wy of [10.3, 13.8, 17.3, 20.5]) {
      addBox(olin, 38.2, 1.65, 24.4, olinGlass, 0, wy, 0, false, false);
      addBox(olin, 36.2, 1.65, 26.4, olinGlass, 0, wy, 0, false, false);
    }

    // Iconic vertical limestone sun-shade fins (brise-soleil) on all 4 facades
    for (let fx = -17.5; fx <= 17.5; fx += 2.2) {
      addBox(olin, 0.34, 14.8, 0.85, mats.stoneTrim, fx, 15.2, 13.35, true, false);
      addBox(olin, 0.34, 14.8, 0.85, mats.stoneTrim, fx, 15.2, -13.35, true, false);
    }
    for (let fz = -11.5; fz <= 11.5; fz += 2.2) {
      addBox(olin, 0.85, 14.8, 0.34, mats.stoneTrim, -19.25, 15.2, fz, true, false);
      addBox(olin, 0.85, 14.8, 0.34, mats.stoneTrim, 19.25, 15.2, fz, true, false);
    }

    // Low Llenroc stone retaining wall along Olin's Central Ave lawn (matched to Street View!)
    addBox(olin, 1.1, 1.25, 28.0, mats.stoneBuff, -23.5, 0.4, 0);

    // Roof cornice & modernist mechanical penthouse
    addBox(olin, 38.8, 0.8, 27.0, mats.stoneTrim, 0, 21.5, 0);
    addBox(olin, 22.0, 3.2, 13.0, mats.limestone, 0, 23.4, 0);

    // PointLight #3: Late-night Libe Cafe & entrance colonnade glow
    const olinLight = new THREE.PointLight(0xffcf82, 2.0, 34, 1.6);
    olinLight.position.set(x - 16.5, y + 4.2, z - 6.0);
    group.add(olinLight);
    if (ctx.nightLights) ctx.nightLights.push(olinLight);

    group.add(olin);
    anchors.olinLibrary = new THREE.Vector3(x, y + 21.5, z);
  }

  // =========================================================================
  // 4. EZRA CORNELL & A.D. WHITE STATUES + LEGENDARY PAINTED FOOTPRINTS
  // =========================================================================
  {
    const quadZ = -145;

    // 4a. Ezra Cornell Standing Statue at x = -12, z = -145 (facing East +X)
    const ex = -12;
    const ey = ctx.getHeight(ex, quadZ);
    const ezra = new THREE.Group();
    ezra.name = 'EzraCornellStatue';
    ezra.position.set(ex, ey, quadZ);
    ezra.rotation.y = Math.PI / 2;

    // Tiered granite pedestal (sunk 2.5m)
    addBox(ezra, 4.4, 3.0, 4.4, mats.granite, 0, -1.0, 0);
    addBox(ezra, 3.3, 0.7, 3.3, mats.granite, 0, 0.85, 0);
    addBox(ezra, 2.2, 2.2, 2.2, mats.stoneTrim, 0, 2.3, 0);
    addBox(ezra, 2.5, 0.3, 2.5, mats.granite, 0, 3.55, 0);
    // Bronze plaque
    addBox(ezra, 1.3, 0.7, 0.12, mats.bronze, 0, 2.3, 1.12, false, false);

    // Standing bronze figure in frock coat
    addBox(ezra, 0.75, 0.2, 0.75, mats.bronze, 0, 3.8, 0);
    addCyl(ezra, 0.16, 0.18, 1.25, 8, mats.bronze, -0.2, 4.5, 0);
    addCyl(ezra, 0.16, 0.18, 1.25, 8, mats.bronze, 0.2, 4.5, 0.08);
    // Long coat torso
    addCyl(ezra, 0.38, 0.52, 1.45, 10, mats.bronze, 0, 5.45, 0);
    // Head & beard
    const eHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), mats.bronze);
    eHead.position.set(0, 6.45, 0.04);
    enableShadows(eHead);
    ezra.add(eHead);
    // Arms holding a scroll/book
    addCyl(ezra, 0.11, 0.12, 0.95, 8, mats.bronze, -0.46, 5.6, 0.12).rotation.z = 0.25;
    addCyl(ezra, 0.11, 0.12, 0.95, 8, mats.bronze, 0.46, 5.6, 0.18).rotation.x = -0.45;
    addBox(ezra, 0.36, 0.46, 0.14, mats.bronze, 0.38, 5.45, 0.46);

    group.add(ezra);
    anchors.ezraCornellStatue = new THREE.Vector3(ex, ey + 6.7, quadZ);

    // 4b. A.D. White Seated Statue at x = 42, z = -145 (facing West -X)
    const ax = 42;
    const ay = ctx.getHeight(ax, quadZ);
    const adw = new THREE.Group();
    adw.name = 'ADWhiteStatue';
    adw.position.set(ax, ay, quadZ);
    adw.rotation.y = -Math.PI / 2;

    // Carved stone throne pedestal (sunk 2.5m)
    addBox(adw, 4.6, 3.0, 4.6, mats.granite, 0, -1.0, 0);
    addBox(adw, 3.6, 0.7, 3.6, mats.granite, 0, 0.85, 0);
    addBox(adw, 2.6, 1.9, 2.6, mats.stoneTrim, 0, 2.15, 0);
    // Stone throne chair (high back + armrests)
    addBox(adw, 1.85, 0.9, 1.55, mats.stoneTrim, 0, 3.55, -0.1);
    addBox(adw, 1.85, 2.1, 0.35, mats.stoneTrim, 0, 4.75, -0.72);
    addBox(adw, 0.3, 0.8, 1.35, mats.stoneTrim, -0.82, 4.35, -0.05);
    addBox(adw, 0.3, 0.8, 1.35, mats.stoneTrim, 0.82, 4.35, -0.05);

    // Seated bronze scholar figure
    addBox(adw, 0.95, 1.25, 0.72, mats.bronze, 0, 4.6, -0.12);
    // Seated lap & lower legs
    addBox(adw, 0.9, 0.38, 0.85, mats.bronze, 0, 4.12, 0.45);
    addCyl(adw, 0.16, 0.16, 0.95, 8, mats.bronze, -0.24, 3.62, 0.72);
    addCyl(adw, 0.16, 0.16, 0.95, 8, mats.bronze, 0.24, 3.62, 0.72);
    // Head
    const aHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), mats.bronze);
    aHead.position.set(0, 5.55, -0.05);
    enableShadows(aHead);
    adw.add(aHead);

    group.add(adw);
    anchors.adWhiteStatue = new THREE.Vector3(ax, ay + 5.8, quadZ);

    // 4c. Legendary White Painted Footprints meeting at Arts Quad center (15, -145)
    const footprints = new THREE.Group();
    footprints.name = 'ArtsQuadFootprints';
    const footGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.05, 8);
    footGeo.scale(1.85, 1.0, 0.95);

    const placeFootprint = (fx, fz, dirSign) => {
      const fy = ctx.getHeight(fx, fz);
      const fp = new THREE.Mesh(footGeo, mats.footprintWhite);
      fp.position.set(fx, fy + 0.06, fz);
      fp.rotation.y = dirSign > 0 ? 0 : Math.PI;
      fp.receiveShadow = true;
      footprints.add(fp);
    };

    // From Ezra (-9 -> 14.3)
    let step = 0;
    for (let fx = -9.0; fx <= 14.3; fx += 1.35) {
      const fz = quadZ + (step % 2 === 0 ? -0.26 : 0.26);
      placeFootprint(fx, fz, 1);
      step++;
    }
    // From A.D. White (39 -> 15.7)
    step = 0;
    for (let fx = 39.0; fx >= 15.7; fx -= 1.35) {
      const fz = quadZ + (step % 2 === 0 ? 0.26 : -0.26);
      placeFootprint(fx, fz, -1);
      step++;
    }

    // Center handshake meeting ring at (15, -145)
    const cy = ctx.getHeight(15, quadZ);
    const meetRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 24), mats.footprintWhite);
    meetRing.rotation.x = -Math.PI / 2;
    meetRing.position.set(15, cy + 0.08, quadZ);
    footprints.add(meetRing);

    group.add(footprints);
    anchors.artsQuadCenter = new THREE.Vector3(15, cy + 0.5, quadZ);
  }

  // =========================================================================
  // 5. SIBLEY DOME (x = 46.4, z = -324.9) & DRAGON DAY DRAGON (x = 15, z = -260)
  // =========================================================================
  {
    // 5a. Sibley Hall & Neoclassical Sibley Dome
    const x = 46.4;
    const z = -324.9;
    const y = ctx.getHeight(x, z);
    const sibley = new THREE.Group();
    sibley.name = 'SibleyDome';
    sibley.position.set(x, y, z);

    // Sunk foundation (-3.5m)
    addBox(sibley, 49.0, 4.5, 19.5, mats.stoneDark, 0, -1.25, 0);

    // East & West Ithaca stone wings + limestone belt courses (matched to Street View)
    addBox(sibley, 47.0, 11.2, 17.5, mats.stoneBuff, 0, 6.6, 0);
    addBox(sibley, 47.6, 0.55, 18.0, mats.stoneTrim, 0, 7.2, 0);
    addBox(sibley, 47.6, 0.75, 18.2, mats.stoneTrim, 0, 12.1, 0);
    addBox(sibley, 16.5, 12.6, 19.2, mats.stoneBuff, 0, 7.3, 0);

    // Wing roofs
    const wingRoofL = makeGableRoof(18.2, 16.5, 4.0, mats.roofSlate);
    wingRoofL.rotation.y = Math.PI / 2;
    wingRoofL.position.set(-15.5, 12.2, 0);
    sibley.add(wingRoofL);
    const wingRoofR = makeGableRoof(18.2, 16.5, 4.0, mats.roofSlate);
    wingRoofR.rotation.y = Math.PI / 2;
    wingRoofR.position.set(15.5, 12.2, 0);
    sibley.add(wingRoofR);

    // South-facing neoclassical columned portico & pediment
    addBox(sibley, 12.0, 1.0, 4.2, mats.stoneTrim, 0, 1.5, 11.2);
    for (const cx of [-4.5, -1.5, 1.5, 4.5]) {
      addCyl(sibley, 0.42, 0.48, 9.2, 10, mats.stoneTrim, cx, 6.6, 12.5);
    }
    addBox(sibley, 12.4, 1.0, 4.4, mats.stoneTrim, 0, 11.6, 11.2);
    const porticoPediment = makeGableRoof(12.6, 4.4, 2.8, mats.stoneTrim);
    porticoPediment.position.set(0, 12.1, 11.2);
    sibley.add(porticoPediment);

    // Authentic dark mullioned arched windows & limestone pilasters along Sibley facade (matched to Street View)
    const sibleyGlass = new THREE.MeshStandardMaterial({ color: 0x1d232c, roughness: 0.28, metalness: 0.35 });
    for (let wx = -20; wx <= 20; wx += 4.0) {
      if (Math.abs(wx) < 6.5) continue;
      addBox(sibley, 1.9, 2.9, 0.3, mats.stoneTrim, wx, 5.2, 8.8, false, false);
      addBox(sibley, 1.45, 2.45, 0.34, sibleyGlass, wx, 5.2, 8.84, false, false);
      addBox(sibley, 1.9, 2.7, 0.3, mats.stoneTrim, wx, 9.2, 8.8, false, false);
      addBox(sibley, 1.45, 2.25, 0.34, sibleyGlass, wx, 9.2, 8.84, false, false);
      addBox(sibley, 0.42, 11.0, 0.38, mats.stoneTrim, wx + 2.0, 6.6, 8.82);
    }

    // Classic white neoclassical drum & dome
    addCyl(sibley, 6.4, 6.6, 1.2, 20, mats.crispWhite, 0, 14.2, 0);
    addCyl(sibley, 5.9, 6.1, 5.2, 20, mats.crispWhite, 0, 17.4, 0);
    // Drum windows & pilasters
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addBox(sibley, 0.45, 5.0, 0.45, mats.crispWhite, Math.cos(a) * 6.05, 17.4, Math.sin(a) * 6.05);
      const wa = a + Math.PI / 12;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.3), mats.warmWindow);
      win.position.set(Math.cos(wa) * 5.95, 17.4, Math.sin(wa) * 5.95);
      win.rotation.y = -wa + Math.PI / 2;
      sibley.add(win);
    }
    // White hemispherical dome
    const domeGeo = new THREE.SphereGeometry(5.95, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const dome = new THREE.Mesh(domeGeo, mats.crispWhite);
    dome.position.set(0, 20.0, 0);
    enableShadows(dome, true, true);
    sibley.add(dome);

    // Oxidized copper cupola lantern + finial
    addCyl(sibley, 1.55, 1.75, 0.7, 12, mats.copperPatina, 0, 26.0, 0);
    addCyl(sibley, 1.25, 1.25, 2.2, 12, mats.warmWindow, 0, 27.4, 0, false, false);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addCyl(sibley, 0.14, 0.14, 2.3, 6, mats.copperPatina, Math.cos(a) * 1.32, 27.4, Math.sin(a) * 1.32);
    }
    const cupolaCap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.4, 12), mats.copperPatina);
    cupolaCap.position.set(0, 29.7, 0);
    enableShadows(cupolaCap);
    sibley.add(cupolaCap);
    addCyl(sibley, 0.04, 0.12, 1.4, 8, mats.copperPatina, 0, 31.5, 0);

    group.add(sibley);
    anchors.sibleyDome = new THREE.Vector3(x, y + 32.0, z);
  }

  // 5b. Dragon Day Papier-Mâché Dragon at x = 15, z = -260
  const dragonSegments = [];
  let dragonHeadGroup = null;
  let dragonBanner = null;
  {
    const x = 15;
    const z = -260;
    const y = ctx.getHeight(x, z);
    const dragon = new THREE.Group();
    dragon.name = 'DragonDayDragon';
    dragon.position.set(x, y, z);

    // Articulated emerald-green & Carnelian-red dragon body (9 segments marching West-to-East)
    const segCount = 9;
    for (let i = 0; i < segCount; i++) {
      const seg = new THREE.Group();
      const sx = 5.5 - i * 1.65;
      const t = i / (segCount - 1);
      const radius = 1.25 * (1 - t * 0.58);
      const baseY = 2.4 + Math.sin(i * 0.8) * 0.35;
      seg.position.set(sx, baseY, 0);

      // Emerald torso segment
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 10, 8),
        i % 2 === 0 ? mats.dragonGreen : mats.dragonGreenDark
      );
      body.scale.set(1.25, 0.95, 0.95);
      enableShadows(body);
      seg.add(body);

      // Carnelian-red dorsal spine fin
      const fin = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.42, radius * 1.15, 4), mats.carnelian);
      fin.position.set(0, radius * 1.05, 0);
      enableShadows(fin, true, false);
      seg.add(fin);

      // Parade carrier pole reaching into the ground
      if (i % 2 === 0) {
        addCyl(seg, 0.08, 0.08, 4.2, 6, mats.jetBlack, 0, -1.9, 0, false, false);
      }

      dragon.add(seg);
      dragonSegments.push({ group: seg, baseY, index: i });
    }

    // Sculpted horned dragon head leading at +X
    dragonHeadGroup = new THREE.Group();
    dragonHeadGroup.position.set(7.6, 3.25, 0);

    // Cranium & snout
    addBox(dragonHeadGroup, 2.2, 1.65, 1.85, mats.dragonGreen, 0, 0.15, 0);
    addBox(dragonHeadGroup, 1.65, 0.95, 1.35, mats.dragonGreen, 1.45, 0.1, 0);
    // Open lower jaw + white fangs
    const jaw = addBox(dragonHeadGroup, 1.5, 0.42, 1.2, mats.dragonGreenDark, 1.35, -0.58, 0);
    jaw.rotation.z = -0.22;
    for (const fz of [-0.42, 0.42]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), mats.crispWhite);
      fang.position.set(1.95, -0.32, fz);
      fang.rotation.z = Math.PI;
      dragonHeadGroup.add(fang);
    }

    // Glowing golden-red dragon eyes
    const eyeMat = mats.dragonGold;
    for (const ez of [-0.94, 0.94]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), eyeMat);
      eye.position.set(0.55, 0.48, ez);
      dragonHeadGroup.add(eye);
    }

    // Twin horns & Carnelian-red mane crest
    for (const hz of [-0.62, 0.62]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.45, 6), mats.crispWhite);
      horn.position.set(-0.45, 1.35, hz);
      horn.rotation.z = 0.45;
      horn.rotation.x = hz > 0 ? 0.25 : -0.25;
      enableShadows(horn);
      dragonHeadGroup.add(horn);
    }
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 4), mats.carnelian);
    crest.position.set(-0.55, 1.15, 0);
    crest.rotation.z = 0.35;
    dragonHeadGroup.add(crest);

    // Front parade pole under head
    addCyl(dragonHeadGroup, 0.09, 0.09, 4.8, 6, mats.jetBlack, 0, -2.2, 0, false, false);
    dragon.add(dragonHeadGroup);

    // Red "DRAGON DAY" parade banner alongside the dragon
    const bannerGroup = new THREE.Group();
    bannerGroup.position.set(0.5, 0, 3.6);
    addCyl(bannerGroup, 0.1, 0.1, 5.8, 8, mats.jetBlack, -3.2, 1.8, 0);
    addCyl(bannerGroup, 0.1, 0.1, 5.8, 8, mats.jetBlack, 3.2, 1.8, 0);
    const bannerMat = makeSignMaterial(ctx, 'DRAGON DAY', '#B31B1B', '#FFFFFF', 512, 128);
    dragonBanner = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.55, 0.12), bannerMat);
    dragonBanner.position.set(0, 3.7, 0);
    enableShadows(dragonBanner);
    bannerGroup.add(dragonBanner);
    dragon.add(bannerGroup);

    group.add(dragon);
    anchors.dragonDay = new THREE.Vector3(x + 2, y + 3.5, z);
  }

  // =========================================================================
  // 6. HERBERT F. JOHNSON MUSEUM OF ART ("THE SEWING MACHINE") (-105, -295)
  // =========================================================================
  {
    const x = -105;
    const z = -295;
    const y = ctx.getHeight(x, z);
    const johnson = new THREE.Group();
    johnson.name = 'JohnsonMuseum';
    johnson.position.set(x, y, z);

    // Deep sunk brutalist podium (-4m for slope overlooking Cayuga Lake)
    addBox(johnson, 24.0, 5.2, 34.0, mats.stoneDark, 0, -1.6, 0);
    addBox(johnson, 22.0, 1.0, 32.0, mats.concrete, 0, 1.5, 0);

    const peiGlass = new THREE.MeshStandardMaterial({ color: 0x1e2833, roughness: 0.22, metalness: 0.45 });

    // Tall vertical south/east core tower ("sewing machine" column)
    addBox(johnson, 14.0, 26.0, 12.0, mats.concrete, 2.0, 14.5, 9.5);
    // Recessed vertical glass stair slit on east face (dark bronze-gray architectural glass)
    addBox(johnson, 0.35, 22.0, 2.4, peiGlass, 9.08, 14.2, 9.5, false, false);

    // Lower sculpture court base under the open sky-frame cutout
    addBox(johnson, 12.0, 4.2, 14.0, mats.concrete, 1.5, 3.8, -3.5);

    // Slender north support pier framing the open sky-frame cutout
    addBox(johnson, 4.2, 19.0, 4.2, mats.concrete, 3.5, 11.5, -12.5);

    // Iconic cantilevered upper gallery bar extending north & west over the open cutout
    // (Leaves an unmistakable open sky-frame void ~14m x 13m beneath it!)
    addBox(johnson, 16.5, 7.2, 31.0, mats.concrete, -1.5, 24.2, -0.5);

    // 5th-floor panoramic gallery ribbon windows overlooking Cayuga Lake (dark architectural glass)
    addBox(johnson, 0.4, 2.8, 28.0, peiGlass, -9.8, 24.6, -0.5, false, false);
    addBox(johnson, 14.2, 2.8, 0.4, peiGlass, -1.5, 24.6, -16.05, false, false);
    addBox(johnson, 0.4, 2.8, 16.0, peiGlass, 6.8, 24.6, -6.5, false, false);

    // Brutalist roof parapet & skylight monitor
    addBox(johnson, 17.0, 0.7, 31.6, mats.stoneDark, -1.5, 28.0, -0.5);
    addBox(johnson, 8.0, 1.6, 12.0, mats.concrete, 0, 28.8, 4.0);

    group.add(johnson);
    anchors.johnsonMuseum = new THREE.Vector3(x, y + 28.0, z);
  }

  // =========================================================================
  // 7a. WILLARD STRAIGHT HALL & HO PLAZA (x = -85.6, z = 145.1)
  // =========================================================================
  let hoPlazaFlag = null;
  {
    const x = -85.6;
    const z = 145.1;
    const y = ctx.getHeight(x, z);
    const wsh = new THREE.Group();
    wsh.name = 'WillardStraightHall';
    wsh.position.set(x, y, z);

    // Deep sunk foundation (-4m for Libe Slope on west side)
    addBox(wsh, 24.0, 6.0, 38.0, mats.stoneDark, -2.0, -2.0, 0);

    // Main Collegiate Gothic stone body
    addBox(wsh, 20.0, 12.0, 35.0, mats.stoneDark, -2.0, 6.5, 0);
    const mainRoof = makeGableRoof(21.0, 36.0, 6.5, mats.roofSlate);
    mainRoof.position.set(-2.0, 12.5, 0);
    wsh.add(mainRoof);

    // Central Gothic crenellated tower bay facing Ho Plaza (+X)
    addBox(wsh, 7.5, 16.5, 10.0, mats.stoneBuff, 6.5, 8.25, 0);
    for (let mz = -4.2; mz <= 4.2; mz += 2.1) {
      addBox(wsh, 0.9, 1.0, 1.1, mats.stoneTrim, 9.9, 17.0, mz);
    }

    // North & South projecting Gothic gables
    for (const gz of [-12.5, 12.5]) {
      addBox(wsh, 10.0, 11.5, 9.0, mats.stoneBuff, 5.5, 5.75, gz);
      const gRoof = makeGableRoof(9.6, 10.6, 4.5, mats.roofSlate);
      gRoof.rotation.y = Math.PI / 2;
      gRoof.position.set(5.5, 11.5, gz);
      wsh.add(gRoof);
    }

    // Street View-accurate Collegiate Gothic Mullioned Tracery Windows facing Ho Plaza (+X)
    const darkGlassMat = new THREE.MeshStandardMaterial({ color: 0x1b212b, roughness: 0.25, metalness: 0.35 });
    for (const wz of [-12.5, 0, 12.5]) {
      const isMain = wz === 0;
      const wH = isMain ? 7.6 : 4.8;
      const wW = isMain ? 4.2 : 2.6;
      const wY = isMain ? 9.4 : 7.6;
      const fx = isMain ? 10.3 : 10.52;
      // Limestone Gothic frame & stepped corner buttresses
      addBox(wsh, 0.55, wH + 0.7, wW + 0.7, mats.stoneTrim, fx - 0.1, wY, wz);
      addBox(wsh, 0.35, wH, wW, darkGlassMat, fx + 0.12, wY, wz, false, false);
      // Gothic vertical stone mullions & horizontal transoms
      for (const mo of [-wW * 0.26, 0, wW * 0.26]) {
        addBox(wsh, 0.42, wH, 0.16, mats.stoneTrim, fx + 0.16, wY, wz + mo, false, false);
      }
      addBox(wsh, 0.42, 0.18, wW, mats.stoneTrim, fx + 0.16, wY + wH * 0.15, wz, false, false);
      addBox(wsh, 0.42, 0.18, wW, mats.stoneTrim, fx + 0.16, wY - wH * 0.18, wz, false, false);
      // Stepped stone buttresses flanking each gable
      addBox(wsh, 1.4, 12.0, 1.1, mats.stoneBuff, fx - 0.3, 6.0, wz - wW * 0.75);
      addBox(wsh, 1.4, 12.0, 1.1, mats.stoneBuff, fx - 0.3, 6.0, wz + wW * 0.75);
    }

    // Carved Limestone Main Entrance Archway & Steps on central Ho Plaza gable (matched to Street View)
    addBox(wsh, 1.4, 4.4, 5.2, mats.stoneTrim, 10.4, 2.2, 0);
    addBox(wsh, 0.6, 3.2, 3.4, darkGlassMat, 10.9, 1.6, 0, false, false);
    addBox(wsh, 2.4, 0.45, 7.2, mats.stoneTrim, 11.8, 0.25, 0);
    addBox(wsh, 1.8, 0.45, 7.2, mats.stoneTrim, 11.4, 0.68, 0);

    // Angled US Flag mounted on Willard Straight Hall Ho Plaza gable (seen in Street View)
    const usPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.2, 6), mats.jetBlack);
    usPole.position.set(11.6, 8.2, -3.2);
    usPole.rotation.z = -0.65;
    wsh.add(usPole);
    const usFlag = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.06), mats.carnelian);
    usFlag.position.set(12.6, 8.8, -3.2);
    usFlag.rotation.z = -0.35;
    wsh.add(usFlag);

    // East-facing Collegiate Gothic stone terrace & Ho Plaza forecourt
    addBox(wsh, 13.0, 3.8, 34.0, mats.stoneTrim, 15.5, -1.1, 0);
    // Terrace stone balustrade
    addBox(wsh, 0.6, 1.1, 12.0, mats.stoneTrim, 10.8, 1.35, -11.0);
    addBox(wsh, 0.6, 1.1, 12.0, mats.stoneTrim, 10.8, 1.35, 11.0);

    // Okenshields dining entrance archway & sign on south-east wing
    addBox(wsh, 2.6, 4.2, 5.6, mats.stoneTrim, 10.8, 2.6, 12.5);
    addBox(wsh, 0.4, 3.2, 3.6, mats.warmWindow, 12.15, 2.2, 12.5, false, false);
    const okenSignMat = makeSignMaterial(ctx, 'OKENSHIELDS', '#111111', '#FFFFFF', 512, 128);
    const okenSign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 4.4), okenSignMat);
    okenSign.position.set(12.2, 4.45, 12.5);
    wsh.add(okenSign);

    // "HO PLAZA" monument sign on the plaza forecourt
    const hoSignGroup = new THREE.Group();
    hoSignGroup.position.set(18.5, 0.8, -5.5);
    addBox(hoSignGroup, 0.7, 2.2, 5.2, mats.stoneDark, 0, 0.5, 0);
    const hoSignMat = makeSignMaterial(ctx, 'HO PLAZA', '#B31B1B', '#FFFFFF', 512, 128);
    const hoBoard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, 4.8), hoSignMat);
    hoBoard.position.set(0, 2.1, 0);
    enableShadows(hoBoard);
    hoSignGroup.add(hoBoard);
    wsh.add(hoSignGroup);

    // Tall flagpole with animated Carnelian-red banner
    addCyl(wsh, 0.09, 0.14, 10.5, 8, mats.jetBlack, 18.5, 6.0, 4.5);
    hoPlazaFlag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 2.6), mats.carnelian);
    hoPlazaFlag.position.set(18.5, 10.2, 5.85);
    wsh.add(hoPlazaFlag);

    // PointLight #4: Ho Plaza & Willard Straight Hall warm entrance glow
    const hoLight = new THREE.PointLight(0xffd088, 2.0, 34, 1.6);
    hoLight.position.set(x + 15.0, y + 5.5, z + 2.0);
    group.add(hoLight);
    if (ctx.nightLights) ctx.nightLights.push(hoLight);

    group.add(wsh);
    anchors.willardStraightHall = new THREE.Vector3(x, y + 14.0, z);
    anchors.hoPlaza = new THREE.Vector3(x + 17.5, y + 1.5, z);
  }

  // =========================================================================
  // 7b. SAGE CHAPEL (x = 85, z = 115)
  // =========================================================================
  {
    const x = 85;
    const z = 115;
    const y = ctx.getHeight(x, z);
    const sage = new THREE.Group();
    sage.name = 'SageChapel';
    sage.position.set(x, y, z);

    // Sunk stone foundation (-3.5m)
    addBox(sage, 30.0, 4.5, 17.5, mats.stoneDark, 0, -1.25, 0);
    addBox(sage, 14.5, 4.5, 26.5, mats.stoneDark, 1.5, -1.25, 0);

    // Red-brick Victorian Gothic nave (east-west) & transept (north-south)
    addBox(sage, 28.0, 10.5, 15.0, mats.brickRed, 0, 6.25, 0);
    addBox(sage, 12.5, 10.5, 24.5, mats.brickRed, 1.5, 6.25, 0);

    // Steep dark-slate pitched roofs
    const naveRoof = makeGableRoof(16.0, 29.0, 7.2, mats.roofSlate);
    naveRoof.rotation.y = Math.PI / 2;
    naveRoof.position.set(0, 11.5, 0);
    sage.add(naveRoof);

    const transeptRoof = makeGableRoof(13.5, 25.5, 6.8, mats.roofSlate);
    transeptRoof.position.set(1.5, 11.5, 0);
    sage.add(transeptRoof);

    // Buttresses & lancet stained-glass windows along the nave
    for (const bx of [-10.5, -5.5, 8.5, 12.0]) {
      addBox(sage, 0.9, 10.0, 1.2, mats.stoneTrim, bx, 5.8, 7.7);
      addBox(sage, 0.9, 10.0, 1.2, mats.stoneTrim, bx, 5.8, -7.7);
    }
    for (const wx of [-8.0, 10.2]) {
      addBox(sage, 1.5, 4.6, 0.25, mats.stainedGlass, wx, 6.5, 7.56, false, false);
      addBox(sage, 1.5, 4.6, 0.25, mats.stainedGlass, wx, 6.5, -7.56, false, false);
    }

    // Prominent west-facing stained-glass Rose Window
    const roseTex = makeRoseWindowTexture(ctx);
    const roseMat = new THREE.MeshStandardMaterial({
      map: roseTex || undefined,
      color: 0xffffff,
      emissive: 0xffaa66,
      emissiveMap: roseTex || undefined,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    nightEmissiveMats.push({ mat: roseMat, day: 0.45, night: 1.4 });
    const roseMesh = new THREE.Mesh(new THREE.CircleGeometry(3.1, 24), roseMat);
    roseMesh.position.set(-14.12, 9.2, 0);
    roseMesh.rotation.y = -Math.PI / 2;
    sage.add(roseMesh);
    // Gothic stone entrance porch below rose window
    addBox(sage, 2.2, 4.8, 4.8, mats.stoneTrim, -14.8, 3.2, 0);
    addBox(sage, 0.3, 3.4, 2.4, mats.jetBlack, -15.95, 2.6, 0);

    // Slender Gothic steeple rising from the crossing
    addBox(sage, 4.6, 17.5, 4.6, mats.brickRed, -4.5, 9.5, -8.5);
    addBox(sage, 5.0, 0.6, 5.0, mats.stoneTrim, -4.5, 18.2, -8.5);
    const steeple = new THREE.Mesh(new THREE.ConeGeometry(2.65, 11.5, 8), mats.roofSlate);
    steeple.position.set(-4.5, 24.2, -8.5);
    enableShadows(steeple);
    sage.add(steeple);
    addCyl(sage, 0.04, 0.08, 1.6, 6, mats.bronze, -4.5, 30.6, -8.5);

    group.add(sage);
    anchors.sageChapel = new THREE.Vector3(x - 4.5, y + 31.0, z - 8.5);
  }

  // =========================================================================
  // 8. ARTS QUAD HAMMOCKS (4 colorful red/white/black hammocks, x=0..30, z=-110..-70)
  // =========================================================================
  const hammockSwings = [];
  {
    const hammocksGroup = new THREE.Group();
    hammocksGroup.name = 'ArtsQuadHammocks';

    const hammockConfigs = [
      { ax: 2.0, az: -106.0, bx: 8.5, bz: -102.5, mat: mats.carnelian, trim: mats.crispWhite, phase: 0.0 },
      { ax: 20.5, az: -102.0, bx: 27.5, bz: -98.5, mat: mats.crispWhite, trim: mats.carnelian, phase: 1.4 },
      { ax: 4.5, az: -84.0, bx: 11.5, bz: -80.5, mat: mats.jetBlack, trim: mats.crispWhite, phase: 2.7 },
      { ax: 21.0, az: -78.0, bx: 28.0, bz: -73.5, mat: mats.carnelian, trim: mats.jetBlack, phase: 4.1 },
    ];

    const addQuadTree = (tx, tz) => {
      const ty = ctx.getHeight(tx, tz);
      const tree = new THREE.Group();
      tree.position.set(tx, ty, tz);
      // Trunk sunk 1.5m below terrain
      addCyl(tree, 0.24, 0.36, 6.2, 7, mats.woodBark, 0, 1.6, 0);
      // Stylized low-poly canopy clusters
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.35, 0), mats.foliageMain);
      c1.position.set(0, 5.4, 0);
      enableShadows(c1);
      tree.add(c1);
      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), mats.foliageAccent);
      c2.position.set(1.1, 4.6, 0.7);
      enableShadows(c2);
      tree.add(c2);
      const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 0), mats.foliageMain);
      c3.position.set(-1.0, 4.8, -0.6);
      enableShadows(c3);
      tree.add(c3);
      hammocksGroup.add(tree);
      return ty;
    };

    for (const h of hammockConfigs) {
      const ya = addQuadTree(h.ax, h.az);
      const yb = addQuadTree(h.bx, h.bz);

      const dx = h.bx - h.ax;
      const dz = h.bz - h.az;
      const dist = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);

      const pivot = new THREE.Group();
      pivot.position.set((h.ax + h.bx) / 2, (ya + yb) / 2 + 1.85, (h.az + h.bz) / 2);
      pivot.rotation.y = angle;

      // Suspension ropes to each tree trunk
      const ropeLen = dist * 0.24;
      const ropeA = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, ropeLen, 5), mats.crispWhite);
      ropeA.rotation.x = Math.PI / 2 - 0.32;
      ropeA.position.set(0, -0.18, -dist / 2 + ropeLen * 0.45);
      pivot.add(ropeA);

      const ropeB = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, ropeLen, 5), mats.crispWhite);
      ropeB.rotation.x = Math.PI / 2 + 0.32;
      ropeB.position.set(0, -0.18, dist / 2 - ropeLen * 0.45);
      pivot.add(ropeB);

      // Curved catenary hammock sling built from 5 angled low-poly panels
      const slingSegs = 5;
      const slingSpan = dist * 0.56;
      const segLen = slingSpan / slingSegs;
      for (let s = 0; s < slingSegs; s++) {
        const u = (s + 0.5) / slingSegs - 0.5; // -0.5 .. 0.5
        const sagY = -0.78 + u * u * 2.1;
        const slope = u * 2.1 * (1 / slingSpan);
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.08, segLen * 1.06),
          s === 0 || s === slingSegs - 1 ? h.trim : h.mat
        );
        panel.position.set(0, sagY, u * slingSpan);
        panel.rotation.x = -Math.atan(slope);
        enableShadows(panel, true, true);
        pivot.add(panel);
      }

      hammocksGroup.add(pivot);
      hammockSwings.push({ pivot, phase: h.phase });
    }

    group.add(hammocksGroup);
    anchors.artsQuadHammocks = new THREE.Vector3(15, ctx.getHeight(15, -90) + 2.0, -90);
  }

  // =========================================================================
  // ANIMATABLES (Clock hands, Chimes bells, Dragon Day, Hammocks, Flag, Night glow)
  // =========================================================================
  if (ctx.animatables) {
    ctx.animatables.push({
      update(t, dt, state) {
        const isNight = Boolean(state && state.isNight);
        const timeOfDay = state && typeof state.timeOfDay === 'number' ? state.timeOfDay : 12 + t * 0.02;
        const weather = state && state.weather ? String(state.weather).toLowerCase() : 'clear';
        const windBoost = weather.includes('wind') || weather.includes('storm') || weather.includes('snow') ? 2.1 : 1.0;

        // 1. McGraw Tower clock hands synced to timeOfDay
        const hours = timeOfDay % 12;
        const minutes = (timeOfDay * 60) % 60;
        const hourAngle = -(hours / 12) * Math.PI * 2;
        const minAngle = -(minutes / 60) * Math.PI * 2;
        for (const ch of mcgrawClockHands) {
          ch.hourPivot.rotation.z = hourAngle;
          ch.minPivot.rotation.z = minAngle;
        }

        // 2. Subtle swinging of hanging Cornell Chimes bells
        for (const b of chimesBells) {
          b.pivot.rotation.z = Math.sin(t * 2.2 + b.phase) * 0.14;
        }

        // 3. Dragon Day Dragon undulating parade bob & sway
        for (const seg of dragonSegments) {
          const wave = Math.sin(t * 2.6 - seg.index * 0.55);
          seg.group.position.y = seg.baseY + wave * 0.24;
          seg.group.position.z = Math.cos(t * 1.9 - seg.index * 0.45) * 0.35;
          seg.group.rotation.z = wave * 0.08;
        }
        if (dragonHeadGroup) {
          dragonHeadGroup.position.y = 3.25 + Math.sin(t * 2.6 + 0.4) * 0.28;
          dragonHeadGroup.rotation.y = Math.sin(t * 1.4) * 0.16;
          dragonHeadGroup.rotation.z = Math.sin(t * 2.6) * 0.09;
        }
        if (dragonBanner) {
          dragonBanner.rotation.y = Math.sin(t * 2.8) * 0.08 * windBoost;
        }

        // 4. Arts Quad Hammocks gentle breeze sway
        for (const hs of hammockSwings) {
          hs.pivot.rotation.z = Math.sin(t * 1.45 + hs.phase) * 0.09 * windBoost;
        }

        // 5. Ho Plaza Carnelian flag wave
        if (hoPlazaFlag) {
          hoPlazaFlag.rotation.y = Math.sin(t * 3.8) * 0.22 * windBoost;
        }

        // 6. Night emissive glow boost
        for (const item of nightEmissiveMats) {
          const target = isNight ? item.night : item.day;
          item.mat.emissiveIntensity += (target - item.mat.emissiveIntensity) * Math.min(1, (dt || 0.016) * 4.0);
        }
      },
    });
  }

  ctx.scene.add(group);
  return { group, anchors };
}
