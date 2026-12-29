import * as THREE from 'three';

/**
 * Street View Point 080 — Oak Avenue & College Avenue Y-Intersection (100 Oak Ave)
 * Local simulator coords: x = -38.9, z = 605.1
 * Visually modeled from 6-angle Google Street View captures (0°, 60°, 120°, 180°, 240°, 300°).
 */

export const BUILDING_OVERRIDES = {
  'The Student Agencies Building': {
    wallColor: '#474c54',
    trimColor: '#2a2e34',
    roofColor: '#34383e',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    stories: 6.5,
    hasPortico: false,
    hasDormers: false,
  },
  'Judith Eissner Pavilion': {
    wallColor: '#d6d2c8',
    trimColor: '#c0bbb0',
    roofColor: '#a39f96',
    roofStyle: 'flat_parapet',
    windowStyle: 'roman_arched',
    stories: 2,
    hasPortico: false,
    hasDormers: false,
  },
  'Schwartz Center for the Performing Arts': {
    wallColor: '#d5d0c5',
    trimColor: '#bbb6aa',
    roofColor: '#8d8980',
    roofStyle: 'flat_parapet',
    windowStyle: 'windowless',
    stories: 3.4,
    hasPortico: false,
    hasDormers: false,
  },
  'St. Luke Lutheran Church': {
    wallColor: '#6e6b65',
    trimColor: '#cbc5b8',
    roofColor: '#3e434a',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    stories: 2.2,
    hasPortico: false,
    hasDormers: false,
  },
  'Sheldon Court': {
    wallColor: '#8f4236',
    trimColor: '#ded8cc',
    roofColor: '#3c3f44',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    stories: 5,
    hasPortico: false,
    hasDormers: false,
  },
};

function makeCanvasTex(drawFn, w = 256, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  drawFn(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStopSignTex() {
  return makeCanvasTex((g, w, h) => {
    g.clearRect(0, 0, w, h);
    const pad = 10;
    const s = w - pad * 2;
    const cut = s * 0.29;
    g.beginPath();
    g.moveTo(pad + cut, pad);
    g.lineTo(pad + s - cut, pad);
    g.lineTo(pad + s, pad + cut);
    g.lineTo(pad + s, pad + s - cut);
    g.lineTo(pad + s - cut, pad + s);
    g.lineTo(pad + cut, pad + s);
    g.lineTo(pad, pad + s - cut);
    g.lineTo(pad, pad + cut);
    g.closePath();
    g.fillStyle = '#c81d25';
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = '#ffffff';
    g.stroke();
    g.fillStyle = '#ffffff';
    g.font = 'bold 72px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('STOP', w / 2, h / 2 + 4);
  }, 256, 256);
}

function makeKeepRightTex() {
  return makeCanvasTex((g, w, h) => {
    g.fillStyle = '#f4f4f0';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#181818';
    g.lineWidth = 10;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#141414';
    g.font = 'bold 50px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('KEEP', w / 2, h * 0.24);
    // Right arrow
    g.beginPath();
    g.moveTo(w * 0.25, h * 0.50);
    g.lineTo(w * 0.62, h * 0.50);
    g.lineTo(w * 0.62, h * 0.40);
    g.lineTo(w * 0.80, h * 0.52);
    g.lineTo(w * 0.62, h * 0.64);
    g.lineTo(w * 0.62, h * 0.54);
    g.lineTo(w * 0.25, h * 0.54);
    g.closePath();
    g.fill();
    g.fillText('RIGHT', w / 2, h * 0.80);
  }, 256, 320);
}

function makeBannerTex() {
  return makeCanvasTex((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#e36414');
    grad.addColorStop(0.35, '#fb8b24');
    grad.addColorStop(0.68, '#9a031e');
    grad.addColorStop(1, '#264653');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4d35e';
    g.beginPath();
    g.arc(w * 0.5, h * 0.36, w * 0.28, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1d3557';
    g.fillRect(0, h * 0.78, w, h * 0.22);
    g.fillStyle = '#ffffff';
    g.font = 'bold 20px sans-serif';
    g.textAlign = 'center';
    g.fillText('COLLEGETOWN', w / 2, h * 0.88);
    g.font = '14px sans-serif';
    g.fillText('ITHACA NY', w / 2, h * 0.95);
  }, 160, 384);
}

function makeSchwartzBannerTex(title, sub) {
  return makeCanvasTex((g, w, h) => {
    g.fillStyle = '#b72830';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e89030';
    g.fillRect(10, 14, w - 20, h * 0.16);
    g.fillStyle = '#1b1d22';
    g.beginPath();
    g.arc(w * 0.52, h * 0.48, w * 0.24, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = 'bold 20px sans-serif';
    g.textAlign = 'center';
    g.fillText(title, w / 2, h * 0.78);
    g.font = '15px sans-serif';
    g.fillText(sub, w / 2, h * 0.88);
  }, 160, 420);
}

function makeReflectiveBlueGlassTex() {
  return makeCanvasTex((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w * 0.3, h);
    grad.addColorStop(0, '#1862ab');
    grad.addColorStop(0.32, '#3a90dc');
    grad.addColorStop(0.55, '#6cb4ef');
    grad.addColorStop(0.76, '#1e69b2');
    grad.addColorStop(1, '#103f70');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // Soft reflected cloud bands
    g.fillStyle = 'rgba(235, 246, 255, 0.24)';
    g.beginPath();
    g.ellipse(w * 0.28, h * 0.38, w * 0.24, h * 0.11, -0.15, 0, Math.PI * 2);
    g.ellipse(w * 0.72, h * 0.52, w * 0.28, h * 0.13, 0.1, 0, Math.PI * 2);
    g.fill();
    // Crisp dark aluminum curtain-wall grid
    g.strokeStyle = '#14202c';
    g.lineWidth = 4;
    const cols = 6;
    const rows = 4;
    for (let i = 0; i <= cols; i++) {
      const x = (i / cols) * w;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      const y = (j / rows) * h;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  }, 512, 256);
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_080_oak_ave';
  const getH = (x, z) => ctx.getHeight(x, z);

  // Shared materials
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0xc8c5bd, roughness: 0.90, metalness: 0.02 });
  const matCurb = new THREE.MeshStandardMaterial({ color: 0xd2cfc7, roughness: 0.88, metalness: 0.02 });
  const matBrickPaver = new THREE.MeshStandardMaterial({ color: 0xb09488, roughness: 0.92, metalness: 0.02 });
  const matFieldstone = new THREE.MeshStandardMaterial({ color: 0x6f6e68, roughness: 0.94, metalness: 0.03 });
  const matBluestone = new THREE.MeshStandardMaterial({ color: 0x898c8f, roughness: 0.88, metalness: 0.03 });
  const matGraniteBollard = new THREE.MeshStandardMaterial({ color: 0x9b9e9c, roughness: 0.89, metalness: 0.03 });
  const matMulch = new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.96, metalness: 0.0 });
  const matAsphaltTrail = new THREE.MeshStandardMaterial({ color: 0x5c5e61, roughness: 0.93, metalness: 0.02 });
  const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.48, metalness: 0.65 });
  const matSteelPost = new THREE.MeshStandardMaterial({ color: 0x9ca2a8, roughness: 0.42, metalness: 0.70 });
  const matCharcoalWall = new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.84, metalness: 0.10 });
  const matDarkGlass = new THREE.MeshStandardMaterial({ color: 0x16222c, roughness: 0.18, metalness: 0.65 });
  const matBlueGlass = new THREE.MeshStandardMaterial({
    map: makeReflectiveBlueGlassTex(),
    emissive: new THREE.Color(0x1b62ad),
    emissiveIntensity: 0.38,
    roughness: 0.14,
    metalness: 0.48,
  });
  const matMarble = new THREE.MeshStandardMaterial({ color: 0xd6d2c8, roughness: 0.86, metalness: 0.03 });
  const matMarbleDrum = new THREE.MeshStandardMaterial({ color: 0xb8b2a4, roughness: 0.9, metalness: 0.02 });
  const matTealSteel = new THREE.MeshStandardMaterial({ color: 0x2c665b, roughness: 0.45, metalness: 0.55 });
  const matWoodPole = new THREE.MeshStandardMaterial({ color: 0x6b5a49, roughness: 0.92, metalness: 0.02 });
  const matTimber = new THREE.MeshStandardMaterial({ color: 0x5e4332, roughness: 0.86, metalness: 0.05 });
  const matOrangeUmbrella = new THREE.MeshStandardMaterial({ color: 0xe66b24, roughness: 0.75, metalness: 0.02, side: THREE.DoubleSide });
  const matTactilePad = new THREE.MeshStandardMaterial({ color: 0xb65d3d, roughness: 0.9, metalness: 0.02 });
  const matBark = new THREE.MeshStandardMaterial({ color: 0x4a3b2e, roughness: 0.95, metalness: 0.0 });
  const matLeafDark = new THREE.MeshStandardMaterial({ color: 0x2d5a27, roughness: 0.88, metalness: 0.0 });
  const matLeafMid = new THREE.MeshStandardMaterial({ color: 0x3f7531, roughness: 0.86, metalness: 0.0 });
  const matLeafBright = new THREE.MeshStandardMaterial({ color: 0x588c38, roughness: 0.84, metalness: 0.0 });
  const matShrub = new THREE.MeshStandardMaterial({ color: 0x43702c, roughness: 0.9, metalness: 0.0 });

  // Helper: place a sunk box anchored at terrain height
  function addGroundedBox(x, z, w, h, d, mat, rotY = 0, sink = 1.8, yOff = 0) {
    const y = getH(x, z);
    const totalH = h + sink;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), mat);
    mesh.position.set(x, y + yOff + h - totalH * 0.5, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Helper: lush multi-tiered deciduous tree (never floating, sunk root flare)
  function addDeciduousTree(x, z, scale = 1.0, seed = 1) {
    const y = getH(x, z);
    const tGroup = new THREE.Group();
    tGroup.position.set(x, y - 0.8, z);

    const trunkH = 3.8 * scale;
    const trunkR = 0.24 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.68, trunkR * 1.15, trunkH + 1.0, 8),
      matBark
    );
    trunk.position.y = (trunkH + 1.0) * 0.5;
    trunk.castShadow = true;
    tGroup.add(trunk);

    const leafMats = [matLeafDark, matLeafMid, matLeafBright];
    const blobs = [
      [0, trunkH + 2.2 * scale, 0, 2.5 * scale],
      [1.3 * scale, trunkH + 1.6 * scale, 0.9 * scale, 1.9 * scale],
      [-1.4 * scale, trunkH + 1.8 * scale, -0.7 * scale, 2.0 * scale],
      [0.6 * scale, trunkH + 1.5 * scale, -1.3 * scale, 1.8 * scale],
      [-0.9 * scale, trunkH + 2.9 * scale, 0.8 * scale, 1.85 * scale],
    ];
    blobs.forEach(([bx, by, bz, br], idx) => {
      const a = seed * 1.7 + idx * 1.1;
      const rx = bx * Math.cos(a) - bz * Math.sin(a);
      const rz = bx * Math.sin(a) + bz * Math.cos(a);
      const blob = new THREE.Mesh(
        new THREE.DodecahedronGeometry(br, 1),
        leafMats[(idx + seed) % leafMats.length]
      );
      blob.position.set(rx, by, rz);
      blob.scale.set(1.12, 0.86, 1.05);
      blob.castShadow = true;
      blob.receiveShadow = true;
      tGroup.add(blob);
    });
    group.add(tGroup);
  }

  // Helper: rounded shrub cluster
  function addShrubCluster(x, z, r = 1.0, h = 0.9, mat = matShrub) {
    const y = getH(x, z);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    m.position.set(x, y + h * 0.35, z);
    m.scale.set(1.15, h / r, 1.05);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // Helper: sign post with flat board
  function addSign(x, z, tex, w, h, poleH = 2.4, rotY = 0, poleMat = matSteelPost, doubleSided = true) {
    const y = getH(x, z);
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, poleH + 1.2, 8), poleMat);
    pole.position.y = (poleH - 1.2) * 0.5;
    pole.castShadow = true;
    sg.add(pole);

    const boardMat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      roughness: 0.45,
      metalness: 0.1,
      side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), boardMat);
    board.position.set(0, poleH - h * 0.35, 0.06);
    sg.add(board);
    group.add(sg);
    return sg;
  }

  const stopTex = makeStopSignTex();
  const keepRightTex = makeKeepRightTex();
  const bannerTex = makeBannerTex();

  // =========================================================================
  // 1. CENTER Y-INTERSECTION LANDSCAPED TRAFFIC ISLAND
  //    Strictly inside the triangle formed by Oak Ave N/S arms & College Ave
  //    Clear of all road centerlines by >= 4.5m!
  // =========================================================================
  {
    const islandPts = [
      [-43.3, 601.7],
      [-45.8, 597.8],
      [-49.5, 594.8],
      [-51.3, 598.8],
      [-51.5, 605.8],
      [-49.6, 607.6],
      [-46.2, 606.2],
    ];
    let minIY = Infinity;
    let maxIY = -Infinity;
    for (const [ix, iz] of islandPts) {
      const h = getH(ix, iz);
      if (h < minIY) minIY = h;
      if (h > maxIY) maxIY = h;
    }
    const iShape = new THREE.Shape();
    iShape.moveTo(islandPts[0][0], -islandPts[0][1]);
    for (let i = 1; i < islandPts.length; i++) iShape.lineTo(islandPts[i][0], -islandPts[i][1]);
    iShape.closePath();

    const curbH = (maxIY - minIY) + 2.2;
    const curbGeo = new THREE.ExtrudeGeometry(iShape, { depth: curbH, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.06, bevelSegments: 1 });
    curbGeo.rotateX(-Math.PI / 2);
    const curbMesh = new THREE.Mesh(curbGeo, matCurb);
    curbMesh.position.y = maxIY + 0.16 - curbH;
    curbMesh.receiveShadow = true;
    group.add(curbMesh);

    // Mounded greenery inside the island (kept cleanly clear of College Ave road & sidewalk)
    const shrubSpots = [
      [-45.5, 601.5, 1.35, 0.95],
      [-47.3, 599.2, 1.45, 1.10],
      [-47.8, 598.2, 1.35, 1.00],
      [-47.9, 601.2, 1.50, 1.20],
      [-48.0, 604.2, 1.45, 1.10],
      [-46.8, 603.8, 1.40, 1.05],
      [-47.2, 601.6, 1.65, 1.30],
    ];
    shrubSpots.forEach(([sx, sz, sr, sh], idx) => {
      addShrubCluster(sx, sz, sr, sh, idx % 2 === 0 ? matShrub : matLeafBright);
    });

    // 6 Iconic rectangular cut-granite perimeter bollards (inside traffic island margins)
    const bollardPts = [
      [-44.5, 600.2],
      [-46.6, 597.6],
      [-47.8, 597.0],
      [-48.4, 601.2],
      [-48.0, 605.6],
      [-46.0, 604.8],
    ];
    for (const [bx, bz] of bollardPts) {
      addGroundedBox(bx, bz, 0.40, 1.15, 0.40, matGraniteBollard, 0.25, 1.8);
    }

    // "KEEP RIGHT ->" sign at east tip facing east/SE
    addSign(-43.9, 601.7, keepRightTex, 0.62, 0.78, 2.15, Math.PI * 0.45, matSteelPost);

    // Red STOP sign + green COLLEGE AVE street blade at NW tip (clear of College Ave path)
    addSign(-48.2, 596.4, stopTex, 0.76, 0.76, 2.35, Math.PI * 0.28, matSteelPost);
    if (ctx.makeSignTexture) {
      const stTex = ctx.makeSignTexture('COLLEGE AVE', '#1c6b42', '#ffffff', 256, 64);
      addSign(-48.5, 596.8, stTex, 0.95, 0.24, 3.05, Math.PI * 0.5, matSteelPost);
    }
  }

  // =========================================================================
  // 2. NORTHEAST CURVED BLUESTONE SEATING PLAZA & CASCADILLA GORGE TRAILHEAD
  //    North of Oak Ave (x in [-44, -24], z in [584, 596])
  // =========================================================================
  {
    // Curved pale concrete plaza deck + brick-paver curb edging (deep retaining skirts for sloped DEM)
    const plazaBlocks = [
      [-41.2, 588.8, 4.2, 0.14, 3.2, -0.58],
      [-37.5, 591.4, 5.2, 0.14, 3.8, -0.35],
      [-33.0, 593.6, 5.8, 0.14, 4.0, -0.10],
      [-27.5, 594.4, 6.0, 0.14, 3.2, 0.0],
      [-21.0, 595.0, 8.0, 0.14, 2.6, 0.0],
      [-13.0, 595.2, 8.0, 0.14, 2.6, 0.0],
    ];
    for (const [px, pz, pw, ph, pd, prot] of plazaBlocks) {
      addGroundedBox(px, pz, pw, ph, pd, matConcrete, prot, 2.4);
    }

    // Warm brick-paver curb border along north edge of Oak Ave (>3.6m clear of Oak Ave centerline)
    const paverStrips = [
      [-41.6, 589.6, 4.4, 0.16, 0.85, -0.62],
      [-37.8, 592.6, 5.0, 0.16, 0.85, -0.38],
      [-33.8, 595.4, 5.4, 0.16, 0.85, -0.10],
      [-28.2, 596.2, 6.0, 0.16, 0.85, 0.0],
    ];
    for (const [px, pz, pw, ph, pd, prot] of paverStrips) {
      addGroundedBox(px, pz, pw, ph, pd, matBrickPaver, prot, 2.4);
    }

    // Low rough-cut Llenroc fieldstone seat walls with overhanging bluestone cap slabs (deep retaining skirts)
    const seatWalls = [
      { x: -38.0, z: 590.4, len: 3.6, rot: -0.42 },
      { x: -35.8, z: 587.4, len: 3.4, rot: 0.12 },
      { x: -30.8, z: 592.0, len: 3.8, rot: 0.58 },
      { x: -29.2, z: 590.0, len: 3.0, rot: 1.18 },
    ];
    for (const sw of seatWalls) {
      addGroundedBox(sw.x, sw.z, sw.len, 0.58, 0.72, matFieldstone, sw.rot, 2.4);
      addGroundedBox(sw.x, sw.z, sw.len + 0.16, 0.14, 0.84, matBluestone, sw.rot, 0.75, 0.56);
    }

    // Dark brown mulch bed & curving Cascadilla Gorge asphalt trail heading NE
    addGroundedBox(-32.5, 587.5, 11.0, 0.08, 6.5, matMulch, -0.15, 2.0);
    const trailSegs = [
      [-33.5, 589.6, 3.8, 0.12, 2.0, 0.55],
      [-30.5, 587.2, 4.2, 0.12, 2.0, 0.58],
      [-27.2, 584.8, 4.2, 0.12, 2.0, 0.45],
      [-23.5, 582.8, 4.5, 0.12, 2.0, 0.35],
    ];
    for (const [tx, tz, tw, th, td, trot] of trailSegs) {
      addGroundedBox(tx, tz, tw, th, td, matAsphaltTrail, trot, 2.0);
    }

    // 3 Black steel U-shaped bike racks / guard rails on plaza margin (clear of Oak Ave road & sidewalk)
    const rackCoords = [
      [-40.4, 586.8, -0.55],
      [-39.2, 587.6, -0.55],
      [-38.0, 588.4, -0.55],
    ];
    for (const [rx, rz, rrot] of rackCoords) {
      const ry = getH(rx, rz);
      const rg = new THREE.Group();
      rg.position.set(rx, ry, rz);
      rg.rotation.y = rrot;
      const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), matDarkMetal);
      lPost.position.set(-0.42, 0.15, 0);
      const rPost = lPost.clone();
      rPost.position.x = 0.42;
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.88, 8), matDarkMetal);
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(0, 0.9, 0);
      rg.add(lPost, rPost, topBar);
      group.add(rg);
    }

    // Tall dark corner pole with STOP sign + colorful Collegetown vertical banner at NW corner (>4m from Oak Ave)
    const poleX = -44.0;
    const poleZ = 587.2;
    const poleY = getH(poleX, poleZ);
    const tallPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 7.6, 10), matDarkMetal);
    tallPole.position.set(poleX, poleY + 2.8, poleZ);
    tallPole.castShadow = true;
    group.add(tallPole);

    const stopBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.78),
      new THREE.MeshStandardMaterial({ map: stopTex, transparent: true, side: THREE.DoubleSide })
    );
    stopBoard.position.set(poleX + 0.08, poleY + 2.35, poleZ + 0.12);
    stopBoard.rotation.y = 0.35;
    group.add(stopBoard);

    const bannerMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 1.55),
      new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide, roughness: 0.65 })
    );
    bannerMesh.position.set(poleX - 0.38, poleY + 4.3, poleZ - 0.05);
    bannerMesh.rotation.y = 0.25;
    group.add(bannerMesh);

    // Silver "NO PARKING" sign next to corner pole (>4m from Oak Ave)
    if (ctx.makeSignTexture) {
      const npTex = ctx.makeSignTexture('NO PARKING', '#f2f2ee', '#b81d24', 192, 256);
      addSign(-42.2, 588.2, npTex, 0.34, 0.46, 2.0, 0.35, matSteelPost);
    }

    // Dense lush mature deciduous trees & gorge-rim foliage canopy north of Oak Ave
    const northTrees = [
      [-39.5, 582.5, 1.25, 1],
      [-35.0, 583.0, 1.35, 2],
      [-30.0, 585.5, 1.20, 3],
      [-26.5, 588.5, 1.35, 4],
      [-22.0, 589.0, 1.30, 5],
      [-16.5, 590.5, 1.25, 6],
      [-10.5, 591.0, 1.20, 7],
      [-4.5, 591.5, 1.15, 8],
      [-37.0, 576.0, 1.45, 9],
      [-29.0, 578.0, 1.40, 10],
      [-20.0, 581.0, 1.35, 11],
      [-43.5, 577.5, 1.15, 12],
    ];
    for (const [tx, tz, ts, seed] of northTrees) {
      addDeciduousTree(tx, tz, ts, seed);
    }
    const northShrubs = [
      [-41.0, 585.5, 1.2, 1.1],
      [-37.5, 585.2, 1.3, 1.2],
      [-32.5, 586.0, 1.3, 1.0],
      [-27.5, 591.0, 1.2, 1.1],
      [-23.5, 592.2, 1.1, 0.9],
      [-18.0, 592.8, 1.2, 1.0],
    ];
    for (const [sx, sz, sr, sh] of northShrubs) addShrubCluster(sx, sz, sr, sh);
  }

  // =========================================================================
  // 3. THE STUDENT AGENCIES BUILDING — CANTILEVERED BLUE REFLECTIVE GLASS BOX,
  //    RECESSED COLONNADE, FACADE LETTERING, FIELDSTONE PLANTERS & SIDEWALK
  //    Footprint: x in [-46.52, -17.77], z in [616.51, 639.0]
  // =========================================================================
  {
    const sabMinX = -46.52;
    const sabMaxX = -17.77;
    const sabNorthZ = 616.7;
    const sabCenterX = (sabMinX + sabMaxX) * 0.5; // -32.15
    const sabWidth = sabMaxX - sabMinX;           // 28.75

    // Sample building base height along north face (matches CampusBuilder maxH logic)
    let sabMaxH = -Infinity;
    let sabMinH = Infinity;
    for (const [px, pz] of [[-46.52, 617.53], [-46.03, 639.0], [-17.77, 638.33], [-18.91, 616.51]]) {
      const h = getH(px, pz);
      if (h > sabMaxH) sabMaxH = h;
      if (h < sabMinH) sabMinH = h;
    }
    const groundY = getH(-36.0, 616.5);

    // 3a. Recessed dark charcoal ground-floor storefront & colonnade overhang
    const storefront = new THREE.Mesh(
      new THREE.BoxGeometry(sabWidth + 0.6, 4.6, 1.2),
      matDarkGlass
    );
    storefront.position.set(sabCenterX, groundY + 2.1, sabNorthZ - 0.15);
    group.add(storefront);

    // Sleek dark cylindrical/square structural columns supporting the cantilevered blue glass box
    const colXs = [-46.9, -43.5, -39.5, -35.0, -30.5, -26.0, -21.5, -18.2];
    for (const cx of colXs) {
      const cy = getH(cx, sabNorthZ - 1.0);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 6.2, 10), matDarkMetal);
      col.position.set(cx, cy + 1.9, sabNorthZ - 1.05);
      col.castShadow = true;
      group.add(col);
    }

    // 3b. Dramatic 2-story CANTILEVERED REFLECTIVE BLUE GLASS CURTAIN WALL BOX
    //     Wraps the north facade (z ~ 615.2..616.9) and west facade (x ~ -47.6..-46.4)
    const boxBottomY = groundY + 4.35;
    const boxH = 7.3;
    const boxCenterY = boxBottomY + boxH * 0.5;

    // North cantilevered blue glass volume (projects ~1.4m north over sidewalk colonnade)
    const blueNorth = new THREE.Mesh(
      new THREE.BoxGeometry(sabWidth + 2.0, boxH, 1.8),
      matBlueGlass
    );
    blueNorth.position.set(sabCenterX - 0.2, boxCenterY, sabNorthZ - 0.75);
    blueNorth.castShadow = true;
    blueNorth.receiveShadow = true;
    group.add(blueNorth);

    // West cantilevered blue glass return along College Ave
    const blueWest = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, boxH, 16.5),
      matBlueGlass
    );
    blueWest.position.set(sabMinX - 0.55, boxCenterY, 624.2);
    blueWest.castShadow = true;
    blueWest.receiveShadow = true;
    group.add(blueWest);

    // Dark soffit slab under the cantilever + top dark coping trim
    const soffit = new THREE.Mesh(
      new THREE.BoxGeometry(sabWidth + 2.1, 0.26, 1.9),
      matCharcoalWall
    );
    soffit.position.set(sabCenterX - 0.2, boxBottomY - 0.1, sabNorthZ - 0.75);
    group.add(soffit);

    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(sabWidth + 2.15, 0.28, 1.95),
      matDarkMetal
    );
    coping.position.set(sabCenterX - 0.2, boxBottomY + boxH + 0.1, sabNorthZ - 0.75);
    group.add(coping);

    // Crisp dark vertical aluminum mullions along the blue glass face
    for (let mx = sabMinX - 1.0; mx <= sabMaxX + 0.8; mx += 2.4) {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.09, boxH + 0.1, 0.12), matDarkMetal);
      mul.position.set(mx, boxCenterY, sabNorthZ - 1.66);
      group.add(mul);
    }
    for (const fy of [0, 0.5, 1.0]) {
      const hMul = new THREE.Mesh(new THREE.BoxGeometry(sabWidth + 2.1, 0.11, 0.12), matDarkMetal);
      hMul.position.set(sabCenterX - 0.2, boxBottomY + fy * boxH, sabNorthZ - 1.66);
      group.add(hMul);
    }

    // 3c. Bold white architectural lettering "THE STUDENT AGENCIES BUILDING" on upper north facade
    if (ctx.makeSignTexture) {
      const sabSignTex = ctx.makeSignTexture('THE STUDENT AGENCIES BUILDING', '#474c54', '#f4f4f0', 1024, 96);
      const sabSign = new THREE.Mesh(
        new THREE.PlaneGeometry(14.5, 1.35),
        new THREE.MeshStandardMaterial({ map: sabSignTex, roughness: 0.6, metalness: 0.1 })
      );
      sabSign.position.set(-37.2, boxBottomY + boxH + 2.1, sabNorthZ - 0.12);
      sabSign.rotation.y = Math.PI; // facing north (-z) toward Oak Ave!
      group.add(sabSign);
    }

    // 3d. Front landscaped fieldstone retaining border, recessed stairwell railing & shrubs
    const boulderBlocks = [
      [-44.2, 615.6, 2.8, 0.55, 0.65, 0.14],
      [-40.8, 615.0, 3.2, 0.55, 0.65, 0.10],
      [-37.2, 614.6, 2.6, 0.55, 0.65, 0.05],
      [-31.2, 614.4, 3.4, 0.55, 0.65, -0.05],
      [-27.2, 614.6, 3.2, 0.55, 0.65, -0.08],
      [-23.2, 614.8, 3.2, 0.55, 0.65, -0.04],
    ];
    for (const [bx, bz, bw, bh, bd, brot] of boulderBlocks) {
      addGroundedBox(bx, bz, bw, bh, bd, matFieldstone, brot, 1.6);
    }

    // Recessed stairwell black iron railing at (-34.2, 614.5)
    addGroundedBox(-34.2, 614.5, 2.4, 0.95, 0.08, matDarkMetal, 0.0, 1.0);
    addGroundedBox(-35.4, 615.2, 0.08, 0.95, 1.4, matDarkMetal, 0.0, 1.0);
    addGroundedBox(-33.0, 615.2, 0.08, 0.95, 1.4, matDarkMetal, 0.0, 1.0);

    // Lush shrubs & ornamental small trees in front planter beds
    const sabShrubs = [
      [-43.2, 615.8, 1.1, 1.3],
      [-40.0, 615.4, 1.2, 1.5],
      [-36.5, 615.0, 0.95, 1.2],
      [-31.5, 615.0, 1.15, 1.4],
      [-28.0, 615.2, 1.2, 1.6],
      [-24.2, 615.2, 1.0, 1.2],
    ];
    for (const [sx, sz, sr, sh] of sabShrubs) addShrubCluster(sx, sz, sr, sh, matLeafMid);

    // Curving south sidewalk along Oak Ave in front of Student Agencies Building
    const southWalk = [
      [-46.2, 616.5, 4.5, 0.14, 2.2, 0.25],
      [-41.5, 615.2, 5.2, 0.14, 2.2, 0.22],
      [-36.5, 613.2, 5.5, 0.14, 2.2, 0.18],
      [-31.2, 610.8, 5.8, 0.14, 2.2, 0.12],
      [-25.5, 608.8, 6.5, 0.14, 2.2, 0.02],
      [-18.5, 608.2, 8.0, 0.14, 2.2, 0.0],
    ];
    for (const [wx, wz, ww, wh, wd, wrot] of southWalk) {
      addGroundedBox(wx, wz, ww, wh, wd, matConcrete, wrot, 1.6);
    }

    // Terracotta ADA tactile ramp pad + 2 silver No Parking signs + Fire Hydrant
    addGroundedBox(-33.8, 612.2, 1.6, 0.16, 0.9, matTactilePad, 0.15, 0.5);
    if (ctx.makeSignTexture) {
      const npTex = ctx.makeSignTexture('NO PARKING', '#f4f4f0', '#b81d24', 192, 256);
      addSign(-35.2, 612.5, npTex, 0.34, 0.48, 2.0, Math.PI, matSteelPost);
      addSign(-28.5, 609.6, npTex, 0.34, 0.48, 2.0, Math.PI, matSteelPost);
    }

    // Orange-red fire hydrant near SW corner of Student Agencies Building (-47.6, 616.6)
    const hyX = -47.6;
    const hyZ = 616.6;
    const hyY = getH(hyX, hyZ);
    const matHydrant = new THREE.MeshStandardMaterial({ color: 0xd94b1e, roughness: 0.45, metalness: 0.35 });
    const hydBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.9, 10), matHydrant);
    hydBody.position.set(hyX, hyY + 0.42, hyZ);
    hydBody.castShadow = true;
    const hydCap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), matHydrant);
    hydCap.position.set(hyX, hyY + 0.88, hyZ);
    group.add(hydBody, hydCap);
  }

  // =========================================================================
  // 4. OAK AVENUE EAST STREETSCAPE & ST. LUKE LUTHERAN CHURCH FRONTAGE
  //    (Parking pay station, storm drain, manhole, parked vehicles, utility pole,
  //     church stone gable entry, cross finial, and lush front hedges)
  // =========================================================================
  {
    // Parking pay station + blue "P" sign on north sidewalk (-29.2, 597.2)
    addGroundedBox(-29.2, 597.2, 0.34, 1.38, 0.30, matDarkMetal, 0, 1.2);
    if (ctx.makeSignTexture) {
      const pTex = ctx.makeSignTexture('PAY HERE', '#1d5fa7', '#ffffff', 192, 256);
      addSign(-29.2, 596.9, pTex, 0.32, 0.44, 2.25, -Math.PI * 0.5, matSteelPost);
    }

    // Gutter storm drain grate & cast-iron roadway manhole cover
    addGroundedBox(-31.2, 598.3, 0.85, 0.06, 0.55, matDarkMetal, 0, 0.4);
    const mhY = getH(-33.5, 602.4);
    const manhole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 16), matWoodPole);
    manhole.position.set(-33.5, mhY + 0.04, 602.4);
    group.add(manhole);

    // Parked vehicle with 4-wheel DEM pitch/roll seating (local length along X, track along Z) + 0.28m road lift
    function addParkedVehicle(x, z, rotY, colorHex, isVan = false) {
      const vg = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.38, metalness: 0.42 });
      const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.9, metalness: 0.05 });

      const len = isVan ? 5.2 : 5.1;
      const wid = 1.98;
      const wx = 1.55;
      const wz = wid * 0.48;
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);
      const wheelY = (lx, lz) => getH(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
      const nn = wheelY(-wx, -wz);
      const np = wheelY(-wx, wz);
      const pn = wheelY(wx, -wz);
      const pp = wheelY(wx, wz);
      vg.position.set(x, (nn + np + pn + pp) * 0.25 + 0.28, z);
      vg.rotation.order = 'YXZ';
      vg.rotation.set(
        -Math.atan((np + pp - nn - pn) / (4 * wz)),
        rotY,
        Math.atan((pn + pp - nn - np) / (4 * wx))
      );

      const lowerH = isVan ? 1.15 : 0.92;
      const lower = new THREE.Mesh(new THREE.BoxGeometry(len, lowerH, wid), bodyMat);
      lower.position.y = 0.38 + lowerH * 0.5;
      lower.castShadow = true;
      vg.add(lower);

      const cabLen = isVan ? 3.8 : 2.3;
      const cabX = isVan ? 0.45 : 0.15;
      const cabH = isVan ? 0.95 : 0.72;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(cabLen, cabH, wid * 0.92), bodyMat);
      cab.position.set(cabX, 0.38 + lowerH + cabH * 0.5 - 0.04, 0);
      cab.castShadow = true;
      vg.add(cab);

      // Windshield / side windows
      const glass = new THREE.Mesh(new THREE.BoxGeometry(cabLen * 0.92, cabH * 0.72, wid * 0.95), matDarkGlass);
      glass.position.set(cabX, 0.38 + lowerH + cabH * 0.48, 0);
      vg.add(glass);

      // 4 wheels
      for (const sx of [-wx, wx]) {
        for (const sz of [-wz, wz]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 12), tireMat);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(sx, 0.38, sz);
          vg.add(wheel);
        }
      }
      group.add(vg);
    }

    addParkedVehicle(-21.8, 599.2, 0.0, 0x262a30, false); // Dark pickup on north curb
    addParkedVehicle(-16.2, 604.6, 0.0, 0xeaece8, true);  // White service van on south curb

    // Wooden utility pole with dual crossarms & 3 pole-mounted transformers (-9.5, 609.0)
    const upX = -9.5;
    const upZ = 609.0;
    const upY = getH(upX, upZ);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 13.5, 10), matWoodPole);
    pole.position.set(upX, upY + 5.2, upZ);
    pole.castShadow = true;
    group.add(pole);

    for (const cy of [9.6, 10.7]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 2.6), matWoodPole);
      arm.position.set(upX, upY + cy, upZ);
      group.add(arm);
    }
    const matTransf = new THREE.MeshStandardMaterial({ color: 0x8e959c, roughness: 0.55, metalness: 0.35 });
    for (const tz of [-0.65, 0, 0.65]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.92, 10), matTransf);
      tr.position.set(upX + 0.32, upY + 8.3, upZ + tz);
      group.add(tr);
    }

    // St. Luke Lutheran Church front stone gable entry portico & stone cross finial
    const chX = -1.0;
    const chZ = 612.2;
    const chY = getH(chX, 613.5);
    addGroundedBox(chX, chZ, 5.4, 4.2, 2.4, matFieldstone, 0, 2.0);
    // Triangular stone gable pediment over church portico
    const gShape = new THREE.Shape();
    gShape.moveTo(-2.9, 0);
    gShape.lineTo(2.9, 0);
    gShape.lineTo(0, 2.4);
    gShape.closePath();
    const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 2.6, bevelEnabled: false });
    const gMesh = new THREE.Mesh(gGeo, matFieldstone);
    gMesh.position.set(chX, chY + 4.15, chZ - 1.3);
    gMesh.castShadow = true;
    group.add(gMesh);

    // Stone cross finial anchored solidly atop St. Luke's north gable pediment
    const crossBaseY = chY + 6.45;
    const crossPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.7, 0.42), matFieldstone);
    crossPedestal.position.set(chX, crossBaseY - 0.15, chZ);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.35, 0.20), matBluestone);
    crossV.position.set(chX, crossBaseY + 0.65, chZ);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.20, 0.20), matBluestone);
    crossH.position.set(chX, crossBaseY + 0.92, chZ);
    group.add(crossPedestal, crossV, crossH);

    // Lush green hedges along St. Luke Lutheran Church Oak Ave frontage
    for (let hx = -11.5; hx <= 10.5; hx += 3.2) {
      addShrubCluster(hx, 610.8, 1.45, 1.35, hx % 2 === 0 ? matLeafDark : matLeafMid);
    }
  }

  // =========================================================================
  // 5. JUDITH EISSNER PAVILION (CYLINDRICAL CLERESTORY DRUM) &
  //    SCHWARTZ CENTER EAST FACADE (VERMONT MARBLE GABLE, ARCHED BAY,
  //    CRIMSON BANNERS, BELL SPIRE, TEAL STEEL LOGGIA & ORANGE CAFE UMBRELLAS)
  // =========================================================================
  {
    // 5a. Judith Eissner Pavilion upper cylindrical drum at (-67.38, 585.29)
    //     Pavilion stories=2 => wallH = 7.3m above maxH
    const pavX = -67.38;
    const pavZ = 585.29;
    let pavMaxH = -Infinity;
    for (const [px, pz] of [[-69.45, 590.2], [-62.4, 587.24], [-65.33, 580.38], [-72.34, 583.3]]) {
      const h = getH(px, pz);
      if (h > pavMaxH) pavMaxH = h;
    }
    const pavRoofY = pavMaxH + 7.3 + 0.55;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.42, 3.6, 24), matMarbleDrum);
    drum.position.set(pavX, pavRoofY + 1.8, pavZ);
    drum.castShadow = true;
    drum.receiveShadow = true;
    group.add(drum);

    const drumCap = new THREE.Mesh(new THREE.CylinderGeometry(3.52, 3.52, 0.22, 24), matMarble);
    drumCap.position.set(pavX, pavRoofY + 3.65, pavZ);
    group.add(drumCap);

    // Circular oculus windows around the upper octagon of Judith Eissner Pavilion
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const ox = pavX + Math.cos(ang) * 4.92;
      const oz = pavZ + Math.sin(ang) * 4.92;
      const oc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.24, 14), matDarkGlass);
      oc.rotation.z = Math.PI / 2;
      oc.rotation.y = -ang;
      oc.position.set(ox, pavRoofY - 1.55, oz);
      group.add(oc);
    }

    // 5b. Schwartz Center East Marble Gable Facade (x ~ -67.2, z in [599, 622])
    let schMaxH = -Infinity;
    for (const [px, pz] of [[-70.15, 589.73], [-67.13, 622.06], [-67.93, 595.05], [-88.0, 623.0]]) {
      const h = getH(px, pz);
      if (h > schMaxH) schMaxH = h;
    }
    const schEaveY = schMaxH + 3.4 * 3.65; // ~12.4m above maxH
    const schFaceX = -67.1;
    const schCenterZ = 611.2;

    // Triangular Vermont marble gable parapet rising above east face
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-10.2, 0);
    gableShape.lineTo(10.2, 0);
    gableShape.lineTo(0, 4.4);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.4, bevelEnabled: false });
    gableGeo.rotateY(Math.PI / 2);
    const gableMesh = new THREE.Mesh(gableGeo, matMarble);
    gableMesh.position.set(schFaceX - 1.3, schEaveY + 0.3, schCenterZ);
    gableMesh.castShadow = true;
    group.add(gableMesh);

    // Square limestone bell/lantern spire rising behind gable peak
    const spire = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5.2, 2.4), matMarble);
    spire.position.set(schFaceX - 2.2, schEaveY + 5.2, schCenterZ - 1.4);
    spire.castShadow = true;
    group.add(spire);
    const spireArch = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.8, 1.0), matDarkGlass);
    spireArch.position.set(schFaceX - 2.2, schEaveY + 5.6, schCenterZ - 1.4);
    group.add(spireArch);

    // Recessed semicircular arch + cantilevered teal-framed glass bay window
    const archDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.6, 0.35, 24, 1, false, 0, Math.PI),
      matMarbleDrum
    );
    archDisc.rotation.z = Math.PI / 2;
    archDisc.position.set(schFaceX + 0.12, schEaveY - 2.8, schCenterZ);
    group.add(archDisc);

    const bayBox = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.3, 4.4), matDarkGlass);
    bayBox.position.set(schFaceX + 0.75, schEaveY - 2.6, schCenterZ);
    bayBox.castShadow = true;
    group.add(bayBox);
    const bayTrim = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.24, 4.6), matTealSteel);
    bayTrim.position.set(schFaceX + 0.75, schEaveY - 3.75, schCenterZ);
    group.add(bayTrim);

    // Two tall vertical crimson Performing Arts banners flanking the arch
    const banLeft = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 6.2),
      new THREE.MeshStandardMaterial({ map: makeSchwartzBannerTex('PERFORMING', 'ARTS'), side: THREE.DoubleSide, roughness: 0.7 })
    );
    banLeft.rotation.y = Math.PI / 2;
    banLeft.position.set(schFaceX + 0.22, schEaveY - 2.4, schCenterZ + 6.4);
    group.add(banLeft);

    const banRight = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 6.2),
      new THREE.MeshStandardMaterial({ map: makeSchwartzBannerTex('SCHWARTZ', 'CENTER'), side: THREE.DoubleSide, roughness: 0.7 })
    );
    banRight.rotation.y = Math.PI / 2;
    banRight.position.set(schFaceX + 0.22, schEaveY - 2.4, schCenterZ - 6.4);
    group.add(banRight);

    // 5c. Tall Teal-Framed Open-Truss Steel Loggia Canopy between Schwartz & Eissner Pavilion (aligned flush to exterior)
    const logX = -65.2;
    const logZ = 594.8;
    const logY = getH(logX, logZ);
    const logRoofY = logY + 8.6;
    const logRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 8.2), matTealSteel);
    logRoof.position.set(logX, logRoofY, logZ);
    logRoof.castShadow = true;
    group.add(logRoof);

    // Open truss side beams
    for (const lz of [-3.9, 3.9]) {
      const trussTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 0.22), matTealSteel);
      trussTop.position.set(logX, logRoofY - 1.35, logZ + lz);
      group.add(trussTop);
    }
    // Tall pale stone loggia columns (outside Schwartz Center OSM east wall at x = -67.1)
    for (const [lx, lz] of [[-63.5, 591.2], [-63.5, 598.4], [-66.8, 591.2], [-66.8, 598.4]]) {
      const cy = getH(lx, lz);
      const colH = logRoofY - cy + 1.8;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, colH, 10), matMarble);
      col.position.set(lx, logRoofY - colH * 0.5, lz);
      col.castShadow = true;
      group.add(col);
    }

    // 5d. Schwartz Center East Plaza Terrace — Timber Pergola Beams & 4 Bright Orange Patio Umbrellas
    const plazaY = getH(-64.2, 611.0);
    const pergBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 18.0), matTimber);
    pergBeam.position.set(-64.2, plazaY + 3.6, 611.2);
    group.add(pergBeam);
    for (let pz = 603; pz <= 619; pz += 4) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 4.6, 0.26), matTimber);
      post.position.set(-64.2, plazaY + 1.4, pz);
      group.add(post);
    }

    const umbrellaCoords = [
      [-64.5, 603.5],
      [-64.2, 608.2],
      [-64.2, 613.0],
      [-64.5, 618.2],
    ];
    for (const [ux, uz] of umbrellaCoords) {
      const uy = getH(ux, uz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 8), matDarkMetal);
      pole.position.set(ux, uy + 1.25, uz);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.55, 8), matOrangeUmbrella);
      canopy.position.set(ux, uy + 2.45, uz);
      canopy.castShadow = true;
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 12), matDarkMetal);
      table.position.set(ux, uy + 0.78, uz);
      group.add(pole, canopy, table);
    }
  }

  // =========================================================================
  // 6. COLLEGE AVENUE BRIDGE STONE PARAPET WALLS & BLACK IRON RAILING (NORTH)
  // =========================================================================
  {
    const eastParapet = [
      [-45.2, 581.5, 0.55, 1.05, 7.2, 0.14],
      [-44.6, 574.5, 0.55, 1.05, 7.2, 0.08],
      [-44.4, 567.5, 0.55, 1.05, 7.2, 0.02],
    ];
    for (const [px, pz, pw, ph, pd, prot] of eastParapet) {
      addGroundedBox(px, pz, pw, ph, pd, matFieldstone, prot, 2.0);
      addGroundedBox(px, pz, pw + 0.12, 0.12, pd, matBluestone, prot, 0.1, ph);
    }

    const westParapet = [
      [-56.8, 581.5, 0.55, 1.05, 7.2, 0.18],
      [-55.6, 574.5, 0.55, 1.05, 7.2, 0.12],
      [-54.8, 567.5, 0.55, 1.05, 7.2, 0.06],
    ];
    for (const [px, pz, pw, ph, pd, prot] of westParapet) {
      addGroundedBox(px, pz, pw, ph, pd, matFieldstone, prot, 2.0);
      addGroundedBox(px, pz, pw + 0.12, 0.12, pd, matBluestone, prot, 0.1, ph);
    }
  }

  return { group };
}
