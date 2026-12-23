import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Cornell Health': {
    wallColor: '#b9c0c8',
    trimColor: '#d0d6dc',
    roofColor: '#7b828a',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 4,
    hasPortico: false,
    hasDormers: false,
  },
  'Anabel Taylor Hall': {
    wallColor: '#8d8476',
    trimColor: '#d8d0be',
    roofColor: '#565a62',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    stories: 3,
  },
};

function createBluestoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#5a5b58';
  g.fillRect(0, 0, 256, 256);

  const palette = ['#6f726e', '#7e7c74', '#5c6063', '#8a8274', '#65696c', '#767166', '#525558'];
  let y = 0;
  let row = 0;
  while (y < 256) {
    const rh = 10 + ((row * 7) % 9);
    let x = -((row * 29) % 48);
    let col = 0;
    while (x < 256) {
      const rw = 36 + (((row * 13 + col * 19) % 5) * 14);
      g.fillStyle = palette[(row * 5 + col * 3) % palette.length];
      g.fillRect(x + 1, y + 1, rw - 2, rh - 2);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(x + 1, y + 1, rw - 2, 2);
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.fillRect(x + 1, y + rh - 2, rw - 2, 1.5);
      x += rw;
      col++;
    }
    y += rh;
    row++;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 1.5);
  return tex;
}

function createPedSignTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#e8ef24';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#181818';
  g.lineWidth = 7;
  g.strokeRect(7, 7, 114, 114);
  // Stick figure pedestrian
  g.fillStyle = '#181818';
  g.beginPath();
  g.arc(64, 34, 9, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 8;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(64, 45);
  g.lineTo(62, 74);
  g.moveTo(62, 52);
  g.lineTo(44, 68);
  g.moveTo(62, 52);
  g.lineTo(82, 64);
  g.moveTo(62, 74);
  g.lineTo(46, 104);
  g.moveTo(62, 74);
  g.lineTo(80, 102);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createArrowPlaqueTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#e8ef24';
  g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#181818';
  g.lineWidth = 5;
  g.strokeRect(5, 5, 118, 54);
  g.fillStyle = '#181818';
  g.beginPath();
  g.moveTo(42, 16);
  g.lineTo(86, 48);
  g.lineTo(68, 48);
  g.lineTo(36, 24);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(92, 50);
  g.lineTo(68, 50);
  g.lineTo(86, 30);
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_066_campus_road_cornell_health';
  const getH = (x, z) => ctx.getHeight(x, z);

  // Shared materials
  const bluestoneTex = createBluestoneTexture();
  const bluestoneMat = new THREE.MeshStandardMaterial({
    map: bluestoneTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const pierBluestoneTex = createBluestoneTexture();
  pierBluestoneTex.repeat.set(0.85, 3.2);
  const pierBluestoneMat = new THREE.MeshStandardMaterial({
    map: pierBluestoneTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const capstoneMat = new THREE.MeshStandardMaterial({ color: '#c4bfb4', roughness: 0.82 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#d7d1c3', roughness: 0.78 });
  const aluminumMat = new THREE.MeshStandardMaterial({ color: '#cfd6de', roughness: 0.34, metalness: 0.68 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#333940', roughness: 0.45, metalness: 0.65 });
  const soffitMat = new THREE.MeshStandardMaterial({ color: '#dcd9d2', roughness: 0.85 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#c7c3b8', roughness: 0.88 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#45484d', roughness: 0.92 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#9c9a95', roughness: 0.86 });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: '#eceee9', roughness: 0.75 });
  const solarMat = new THREE.MeshStandardMaterial({ color: '#1b2b48', roughness: 0.25, metalness: 0.55 });
  const stainlessMat = new THREE.MeshStandardMaterial({ color: '#bfc6ce', roughness: 0.28, metalness: 0.82 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#395f2c', roughness: 0.9 });
  const shrubLightMat = new THREE.MeshStandardMaterial({ color: '#4b7a36', roughness: 0.88 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4c3b2c', roughness: 0.94 });

  // Helper to place a box aligned between two world XZ points with outward normal offset
  function buildFacadeWallSegment(p0, p1, opts) {
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz);
    const tx = dx / len;
    const tz = dz / len;
    // Outward normal (SW toward Campus Road)
    const nx = opts.nx;
    const nz = opts.nz;
    const angle = Math.atan2(-dz, dx);

    const mx = (p0[0] + p1[0]) * 0.5 + nx * (opts.offset || 0);
    const mz = (p0[1] + p1[1]) * 0.5 + nz * (opts.offset || 0);
    const y0 = getH(p0[0] + nx * (opts.offset || 0), p0[1] + nz * (opts.offset || 0));
    const y1 = getH(p1[0] + nx * (opts.offset || 0), p1[1] + nz * (opts.offset || 0));
    const baseY = opts.fixedY !== undefined ? opts.fixedY : Math.min(y0, y1) - (opts.sink || 0);
    const topY = opts.topY !== undefined ? opts.topY : Math.max(y0, y1) + (opts.height || 1);
    const h = Math.max(0.15, topY - baseY);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, h, opts.depth || 0.4), opts.mat);
    mesh.position.set(mx, baseY + h * 0.5, mz);
    mesh.rotation.y = angle;
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = true;
    group.add(mesh);
    return { mesh, tx, tz, len, angle };
  }

  // =========================================================================
  // 1. CORNELL HEALTH ARCHITECTURAL RELIEF (SW FACADE FACING CAMPUS ROAD)
  // =========================================================================
  // Segment A: v11 (-102.78, 272.83) -> v10 (-81.55, 292.20), outward SW normal (-0.674, 0.739)
  // Segment B: v12 (-116.74, 254.52) -> v11 (-102.78, 272.83), outward SW normal (-0.795, 0.606)
  // Segment C: v00 (-122.85, 244.71) -> v12 (-116.74, 254.52), outward SW normal (-0.849, 0.529)
  const v00 = [-122.85, 244.71];
  const v12 = [-116.74, 254.52];
  const v11 = [-102.78, 272.83];
  const v10 = [-81.55, 292.20];

  // Compute approximate Cornell Health floor datum from building corner heights
  const chHeights = [v00, v12, v11, v10].map(([x, z]) => getH(x, z));
  const chBaseRef = Math.min(...chHeights);
  const chTopRef = Math.max(...chHeights) + 12.5;

  function addBriseSoleil(pStart, pEnd, nx, nz) {
    const dx = pEnd[0] - pStart[0];
    const dz = pEnd[1] - pStart[1];
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(-dz, dx);
    const mx = (pStart[0] + pEnd[0]) * 0.5;
    const mz = (pStart[1] + pEnd[1]) * 0.5;

    // 3 horizontal louvered sunshade tiers (levels 2, 3, 4) projecting 1.15m from glass facade
    const tierY = [chTopRef - 8.4, chTopRef - 4.9, chTopRef - 1.4];
    for (const y of tierY) {
      // 4 parallel slender aluminum louver blades per sunshade rack
      for (let b = 0; b < 4; b++) {
        const dist = 0.28 + b * 0.27;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(len - 0.8, 0.06, 0.16), aluminumMat);
        blade.position.set(mx + nx * dist, y, mz + nz * dist);
        blade.rotation.y = angle;
        blade.castShadow = true;
        group.add(blade);
      }
      // Front aluminum fascia edge bar
      const edge = new THREE.Mesh(new THREE.BoxGeometry(len - 0.6, 0.11, 0.08), aluminumMat);
      edge.position.set(mx + nx * 1.18, y, mz + nz * 1.18);
      edge.rotation.y = angle;
      group.add(edge);

      // Outrigger support struts every ~4.5m
      const numBrackets = Math.max(3, Math.floor(len / 4.5));
      for (let i = 0; i <= numBrackets; i++) {
        const t = 0.04 + (i / numBrackets) * 0.92;
        const bx = pStart[0] + dx * t + nx * 0.6;
        const bz = pStart[1] + dz * t + nz * 0.6;
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 1.2), aluminumMat);
        strut.position.set(bx, y - 0.04, bz);
        strut.rotation.y = angle;
        group.add(strut);
      }
    }

    // Crisp silver roof parapet trim & horizontal spandrel accents
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(len + 0.3, 0.35, 0.45), aluminumMat);
    parapet.position.set(mx + nx * 0.12, chTopRef + 0.1, mz + nz * 0.12);
    parapet.rotation.y = angle;
    group.add(parapet);
  }

  addBriseSoleil(v11, v10, -0.674, 0.739);
  addBriseSoleil(v12, v11, -0.795, 0.606);
  addBriseSoleil(v00, v12, -0.849, 0.529);

  // Light limestone vertical corner stair towers framing NW (v00) and SE (v10) ends
  for (const [cx, cz, ang] of [
    [v00[0] - 0.4, v00[1] + 0.3, Math.atan2(-(v12[1] - v00[1]), v12[0] - v00[0])],
    [v10[0] - 0.3, v10[1] + 0.3, Math.atan2(-(v10[1] - v11[1]), v10[0] - v11[0])],
  ]) {
    const gy = getH(cx, cz);
    const towerH = (chTopRef + 0.9) - (gy - 2.5);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, towerH, 2.2), limestoneMat);
    tower.position.set(cx, gy - 2.5 + towerH * 0.5, cz);
    tower.rotation.y = ang;
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);
  }

  // Stacked Ithaca Bluestone Ground-Floor Piers & Porte-Cochère Drop-Off Overhang
  // Piers along Segment B (porte-cochère & NW arcade) and Segment A (entry arcade)
  const pierCoords = [
    // Segment B piers flanking the covered vehicular drop-off
    [-117.2, 255.8, -0.795, 0.606],
    [-114.2, 259.7, -0.795, 0.606],
    [-108.4, 267.3, -0.795, 0.606],
    [-104.0, 273.1, -0.795, 0.606],
    // Segment A piers framing recessed entry and glazed lobby
    [-98.6, 277.6, -0.674, 0.739],
    [-93.2, 282.5, -0.674, 0.739],
    [-87.2, 288.0, -0.674, 0.739],
  ];
  for (const [px, pz, nx, nz] of pierCoords) {
    const x = px + nx * 0.55;
    const z = pz + nz * 0.55;
    const gy = getH(x, z);
    const topY = chTopRef - 8.55;
    const h = Math.max(3.6, topY - (gy - 2.2));
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.35, h, 1.35), pierBluestoneMat);
    pier.position.set(x, gy - 2.2 + h * 0.5, z);
    pier.rotation.y = Math.atan2(nx, nz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);
  }

  // Curved / cantilevered porte-cochère soffit ceiling over NW drop-off lane
  {
    const px = -111.5;
    const pz = 263.8;
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.42, 4.8), soffitMat);
    soffit.position.set(px, chTopRef - 8.55, pz);
    soffit.rotation.y = Math.atan2(-(v11[1] - v12[1]), v11[0] - v12[0]);
    soffit.castShadow = true;
    soffit.receiveShadow = true;
    group.add(soffit);
  }

  // Main Entrance Cantilevered Metal Canopy + "Cornell Health / 110 Ho Plaza" Bluestone Entry Wall
  {
    const tEntry = 0.56;
    const ex = v11[0] + (v10[0] - v11[0]) * tEntry - 0.674 * 1.45;
    const ez = v11[1] + (v10[1] - v11[1]) * tEntry + 0.739 * 1.45;
    const angA = Math.atan2(-(v10[1] - v11[1]), v10[0] - v11[0]);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 2.5), aluminumMat);
    canopy.position.set(ex, chTopRef - 8.75, ez);
    canopy.rotation.y = angA;
    canopy.castShadow = true;
    group.add(canopy);

    // Bluestone accent entry wall with Cornell Health sign plaque
    const sx = v11[0] + (v10[0] - v11[0]) * 0.72 - 0.674 * 0.45;
    const sz = v11[1] + (v10[1] - v11[1]) * 0.72 + 0.739 * 0.45;
    const sgy = getH(sx, sz);
    const entryWallH = Math.max(3.6, (chTopRef - 8.6) - (sgy - 2.0));
    const entryWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, entryWallH, 0.7), bluestoneMat);
    entryWall.position.set(sx, sgy - 2.0 + entryWallH * 0.5, sz);
    entryWall.rotation.y = angA;
    entryWall.receiveShadow = true;
    group.add(entryWall);

    if (typeof ctx.makeSignTexture === 'function') {
      const signTex = ctx.makeSignTexture('CORNELL HEALTH · 110 HO PLAZA', '#484d52', '#f0f2f4', 512, 128);
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 0.78),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
      );
      signMesh.position.set(sx - 0.674 * 0.4, sgy + 2.35, sz + 0.739 * 0.4);
      signMesh.rotation.y = angA + Math.PI;
      group.add(signMesh);
    }
  }

  // Two-Tier Stacked Bluestone Planter Retaining Walls + Low Spreading Juniper Shrubs (along Segment A)
  {
    const pA0 = [-103.5, 274.2];
    const pA1 = [-93.5, 283.4];
    const pA2 = [-84.5, 291.5];
    // Lower front stone retaining wall (tier 1)
    buildFacadeWallSegment(pA0, pA1, { nx: -0.674, nz: 0.739, offset: 2.3, sink: 1.8, height: 1.05, depth: 0.55, mat: bluestoneMat });
    buildFacadeWallSegment(pA0, pA1, { nx: -0.674, nz: 0.739, offset: 2.3, sink: -0.95, height: 0.14, depth: 0.64, mat: capstoneMat });
    // Upper stepped stone retaining wall (tier 2)
    buildFacadeWallSegment(pA1, pA2, { nx: -0.674, nz: 0.739, offset: 1.9, sink: 1.8, height: 1.35, depth: 0.55, mat: bluestoneMat });
    buildFacadeWallSegment(pA1, pA2, { nx: -0.674, nz: 0.739, offset: 1.9, sink: -1.25, height: 0.14, depth: 0.64, mat: capstoneMat });

    // Dense spreading juniper evergreen foliage cushions inside the stone planters
    for (let i = 0; i < 16; i++) {
      const t = (i + 0.5) / 16;
      const jx = pA0[0] + (pA2[0] - pA0[0]) * t - 0.674 * 1.4;
      const jz = pA0[1] + (pA2[1] - pA0[1]) * t + 0.739 * 1.4;
      const jy = getH(jx, jz) + (t < 0.5 ? 1.05 : 1.32);
      const rad = 0.72 + ((i * 17) % 5) * 0.12;
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rad, 1),
        i % 3 === 0 ? shrubLightMat : shrubMat
      );
      bush.scale.set(1.35, 0.48, 1.15);
      bush.position.set(jx, jy, jz);
      bush.castShadow = true;
      bush.receiveShadow = true;
      group.add(bush);
    }

    // Stainless steel ADA handrail along the recessed entry walkway
    const angA = Math.atan2(-(pA1[1] - pA0[1]), pA1[0] - pA0[0]);
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const rx = pA0[0] + (pA1[0] - pA0[0]) * t - 0.674 * 0.9;
      const rz = pA0[1] + (pA1[1] - pA0[1]) * t + 0.739 * 0.9;
      const ry = getH(rx, rz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8), stainlessMat);
      post.position.set(rx, ry + 0.85, rz);
      group.add(post);
    }
    const railMidX = (pA0[0] + pA1[0]) * 0.5 - 0.674 * 0.9;
    const railMidZ = (pA0[1] + pA1[1]) * 0.5 + 0.739 * 0.9;
    const railLen = Math.hypot(pA1[0] - pA0[0], pA1[1] - pA0[1]);
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, railLen, 8), stainlessMat);
    topRail.position.set(railMidX, getH(railMidX, railMidZ) + 1.38, railMidZ);
    topRail.rotation.z = Math.PI / 2;
    topRail.rotation.y = angA;
    group.add(topRail);

    // Dark metal bench tucked beneath the Cornell Health overhang (visible in real_120)
    const bx = -99.8 - 0.674 * 0.9;
    const bz = 276.0 + 0.739 * 0.9;
    const by = getH(bx, bz);
    const bench = new THREE.Group();
    bench.position.set(bx, by + 0.45, bz);
    bench.rotation.y = angA;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.52), darkMetalMat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.46, 0.07), darkMetalMat);
    back.position.set(0, 0.25, -0.22);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.46), darkMetalMat);
    legL.position.set(-0.72, -0.22, 0);
    const legR = legL.clone();
    legR.position.x = 0.72;
    bench.add(seat, back, legL, legR);
    group.add(bench);
  }

  // Stainless steel protective bollards flanking the NW Cornell Health drop-off driveway
  for (const [bx, bz] of [
    [-108.5, 270.6],
    [-107.1, 269.0],
    [-115.6, 262.6],
    [-115.2, 262.1],
  ]) {
    const by = getH(bx, bz);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 10), stainlessMat);
    bollard.position.set(bx, by + 0.42, bz);
    bollard.castShadow = true;
    group.add(bollard);
  }

  // =========================================================================
  // 2. CAMPUS ROAD CROSSWALKS, SOLAR RRFB BEACON POLES, HYDRANT & STREETLIGHTS
  // =========================================================================
  // Crosswalk #1 across Campus Road at (-113.2, 276.6)
  {
    const x0 = -115.6, z0 = 279.1;
    const x1 = -110.2, z1 = 273.7;
    const dx = x1 - x0, dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const nx = -dz / len, nz = dx / len;
    const ang = Math.atan2(-dz, dx);
    const stripes = 6;
    for (let i = 0; i < stripes; i++) {
      const t = (i + 0.5) / stripes;
      const sx = x0 + dx * t;
      const sz = z0 + dz * t;
      const hA = getH(sx - nx * 1.2, sz - nz * 1.2);
      const hB = getH(sx + nx * 1.2, sz + nz * 1.2);
      const sy = Math.max(getH(sx, sz), (hA + hB) * 0.5) + 0.21;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.025, 2.5), whitePaintMat);
      bar.position.set(sx, sy, sz);
      bar.rotation.y = ang;
      bar.receiveShadow = true;
      group.add(bar);
    }
  }

  // Crosswalk #2 across SW parking lot driveway entrance
  {
    const x0 = -121.3, z0 = 275.8;
    const x1 = -124.8, z1 = 271.5;
    const dx = x1 - x0, dz = z1 - z0;
    const ang = Math.atan2(-dz, dx);
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5;
      const sx = x0 + dx * t;
      const sz = z0 + dz * t;
      const sy = getH(sx, sz) + 0.21;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.025, 2.0), whitePaintMat);
      bar.position.set(sx, sy, sz);
      bar.rotation.y = ang;
      group.add(bar);
    }
  }

  // Solar RRFB Pedestrian Crossing Poles (NE Cornell Health side & SW island)
  const pedTex = createPedSignTexture();
  const arrowTex = createArrowPlaqueTexture();
  const pedMat = new THREE.MeshStandardMaterial({ map: pedTex, roughness: 0.45 });
  const arrowMat = new THREE.MeshStandardMaterial({ map: arrowTex, roughness: 0.45 });

  function addSolarCrosswalkPole(x, z, faceYaw) {
    const gy = getH(x, z);
    const poleGrp = new THREE.Group();
    poleGrp.position.set(x, gy, z);
    poleGrp.rotation.y = faceYaw;

    // Concrete pedestal base (sunk 0.8m)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.15, 10), concreteMat);
    base.position.y = -0.22;
    poleGrp.add(base);

    // Galvanized steel post
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 3.65, 10), aluminumMat);
    post.position.y = 2.0;
    post.castShadow = true;
    poleGrp.add(post);

    // Fluorescent yellow diamond pedestrian sign (double-sided)
    const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.03), pedMat);
    diamond.position.set(0, 2.75, 0.05);
    diamond.rotation.z = Math.PI / 4;
    poleGrp.add(diamond);

    // Arrow plaque below diamond
    const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.28, 0.03), arrowMat);
    arrow.position.set(0, 2.08, 0.05);
    poleGrp.add(arrow);

    // RRFB amber LED flasher bar + push button box
    const rrfbBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.09), darkMetalMat);
    rrfbBar.position.set(0, 2.34, 0.06);
    poleGrp.add(rrfbBar);

    const pushBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.12), aluminumMat);
    pushBox.position.set(0, 1.18, 0.06);
    poleGrp.add(pushBox);

    // Angled top solar panel + control cabinet
    const ctrlBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.18), aluminumMat);
    ctrlBox.position.set(0, 3.45, -0.06);
    poleGrp.add(ctrlBox);

    const solarFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.44), aluminumMat);
    solarFrame.position.set(0, 3.88, 0);
    solarFrame.rotation.x = 0.35;
    poleGrp.add(solarFrame);

    const solarPanel = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.02, 0.40), solarMat);
    solarPanel.position.set(0, 3.91, 0);
    solarPanel.rotation.x = 0.35;
    poleGrp.add(solarPanel);

    group.add(poleGrp);
  }

  // NE side solar pole (visible in real_0 and real_60)
  addSolarCrosswalkPole(-107.6, 274.2, -0.82);
  // SW side solar pole on parking island (visible in real_240 and real_300)
  addSolarCrosswalkPole(-119.5, 282.2, 2.32);

  // Red & Silver Fire Hydrant on NE grass verge (prominent in real_60)
  {
    const hx = -107.0, hz = 275.6;
    const hy = getH(hx, hz);
    const hydrantGrp = new THREE.Group();
    hydrantGrp.position.set(hx, hy, hz);
    const redMat = new THREE.MeshStandardMaterial({ color: '#c42420', roughness: 0.42, metalness: 0.25 });
    const whiteCapMat = new THREE.MeshStandardMaterial({ color: '#e2e5e8', roughness: 0.38, metalness: 0.35 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.72, 12), redMat);
    body.position.y = 0.32;
    body.castShadow = true;
    const bonnet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.18, 12), whiteCapMat);
    bonnet.position.y = 0.76;
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 6), whiteCapMat);
    nut.position.y = 0.88;
    const nozzleL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.36, 10), redMat);
    nozzleL.rotation.z = Math.PI / 2;
    nozzleL.position.y = 0.56;
    hydrantGrp.add(body, bonnet, nut, nozzleL);
    group.add(hydrantGrp);
  }

  // Dark Bronze Cobra-Head Campus Road Streetlights (real_120, real_180, real_300)
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff3d6',
    emissive: '#ffd88a',
    emissiveIntensity: 0.35,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffdca0,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  function addStreetLight(x, z, armYaw) {
    const gy = getH(x, z);
    const lg = new THREE.Group();
    lg.position.set(x, gy, z);
    lg.rotation.y = armYaw;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 8.6, 10), darkMetalMat);
    pole.position.y = 3.8;
    pole.castShadow = true;
    lg.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.85), darkMetalMat);
    arm.position.set(0, 8.05, 0.88);
    lg.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.65), darkMetalMat);
    head.position.set(0, 8.02, 1.75);
    lg.add(head);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.45), lampGlowMat);
    lens.position.set(0, 7.95, 1.75);
    lg.add(lens);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), warmHaloMat);
    halo.position.set(0, 7.88, 1.75);
    halo.scale.set(1.2, 0.72, 1.2);
    halo.castShadow = false;
    halo.receiveShadow = false;
    lg.add(halo);

    group.add(lg);
  }

  addStreetLight(-103.5, 293.8, 2.38);  // SE SW-side streetlight (real_120, real_180)
  addStreetLight(-127.8, 266.8, 0.95);  // NW SW-side streetlight (real_300)
  addStreetLight(-84.5, 305.5, 2.55);   // Further SE SW-side streetlight (real_120)

  // Concrete Sidewalk Curbs along NE & SW edges of Campus Road
  function addCurbRibbon(points) {
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, z0] = points[i];
      const [x1, z1] = points[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const my = getH(mx, mz);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(len + 0.15, 0.28, 0.22), curbMat);
      curb.position.set(mx, my - 0.02, mz);
      curb.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
      curb.receiveShadow = true;
      group.add(curb);
    }
  }

  // NE granite curb (in front of Cornell Health)
  addCurbRibbon([
    [-112.0, 268.2],
    [-106.5, 274.0],
    [-101.2, 279.5],
    [-95.0, 285.0],
    [-87.5, 290.5],
  ]);
  // SW granite curb (along parking island & toward Anabel Taylor)
  addCurbRibbon([
    [-118.2, 280.8],
    [-112.8, 285.5],
    [-106.5, 290.8],
    [-99.5, 295.6],
    [-91.5, 300.5],
  ]);

  // =========================================================================
  // 3. SOUTHWEST PARKING LOT & PARKED VEHICLES (real_180, real_240, real_300)
  // =========================================================================
  // Sloped asphalt parking apron (conforming to terrain elevation via displaced plane)
  {
    const lotW = 24;
    const lotD = 26;
    const lotCx = -134.5;
    const lotCz = 294.0;
    const lotGeo = new THREE.PlaneGeometry(lotW, lotD, 8, 8);
    lotGeo.rotateX(-Math.PI / 2);
    const pos = lotGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = lotCx + pos.getX(i);
      const wz = lotCz + pos.getZ(i);
      pos.setY(i, getH(wx, wz) + 0.09);
    }
    lotGeo.computeVertexNormals();
    const lotMesh = new THREE.Mesh(lotGeo, asphaltMat);
    lotMesh.position.set(lotCx, 0, lotCz);
    lotMesh.receiveShadow = true;
    group.add(lotMesh);
  }

  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#273440', roughness: 0.18, metalness: 0.65 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: '#d85518', roughness: 0.55 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: '#eef3f8', emissive: '#ffffff', emissiveIntensity: 0.15 });
  const taillightMat = new THREE.MeshStandardMaterial({ color: '#a81c1c', emissive: '#660808', emissiveIntensity: 0.25 });

  // Pitch, roll and seat a vehicle on the plane through its four wheel contacts
  function seatVehicle(vehicle, x, z, yaw, halfTrack, zFront, zRear) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wheelY = (lx, lz) => getH(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
    const fl = wheelY(-halfTrack, zFront);
    const fr = wheelY(halfTrack, zFront);
    const rl = wheelY(-halfTrack, zRear);
    const rr = wheelY(halfTrack, zRear);
    const pitchSlope = (fl + fr - rl - rr) / (2 * (zFront - zRear));
    const rollSlope = (fr + rr - fl - rl) / (4 * halfTrack);
    const originY = (fl + fr + rl + rr) / 4 - pitchSlope * (zFront + zRear) * 0.5;
    vehicle.position.set(x, originY + 0.08, z);
    vehicle.rotation.order = 'YXZ';
    vehicle.rotation.set(-Math.atan(pitchSlope), yaw, Math.atan(rollSlope));
  }

  function addParkedCar(x, z, yaw, bodyHex, isSuv = false) {
    const car = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.36, metalness: 0.42 });
    const L = isSuv ? 4.45 : 4.25;
    const W = 1.82;
    const bodyH = isSuv ? 0.78 : 0.64;
    seatVehicle(car, x, z, yaw, W * 0.46, L * 0.3, -L * 0.3);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(W, bodyH, L), bodyMat);
    lower.position.y = 0.36 + bodyH * 0.5;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    const cabL = isSuv ? 2.55 : 2.05;
    const cabH = isSuv ? 0.68 : 0.54;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, cabH, cabL), glassMat);
    cabin.position.set(0, 0.36 + bodyH + cabH * 0.45, isSuv ? -0.18 : -0.1);
    cabin.castShadow = true;
    car.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(W - 0.22, 0.07, cabL - 0.12), bodyMat);
    roof.position.set(0, 0.36 + bodyH + cabH * 0.92, isSuv ? -0.18 : -0.1);
    car.add(roof);

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-W * 0.46, L * 0.3],
      [W * 0.46, L * 0.3],
      [-W * 0.46, -L * 0.3],
      [W * 0.46, -L * 0.3],
    ]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.32, wz);
      car.add(w);
    }

    // Headlights & taillights
    for (const sx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.06), headlightMat);
      hl.position.set(sx, 0.74, L * 0.5);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.06), taillightMat);
      tl.position.set(sx, 0.76, -L * 0.5);
      car.add(hl, tl);
    }

    group.add(car);
  }

  // Prominent White Utility Service Van with Orange Roof Ladder (real_180 & real_240!)
  {
    const vx = -124.8, vz = 290.8;
    const van = new THREE.Group();
    seatVehicle(van, vx, vz, -0.78, 0.95, 1.85, -1.65);

    const whiteMat = new THREE.MeshStandardMaterial({ color: '#eceef0', roughness: 0.38, metalness: 0.22 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.95, 5.4), whiteMat);
    body.position.set(0, 1.32, -0.15);
    body.castShadow = true;
    body.receiveShadow = true;
    van.add(body);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.92, 1.15), whiteMat);
    hood.position.set(0, 0.82, 2.75);
    hood.castShadow = true;
    van.add(hood);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.82, 0.12), glassMat);
    windshield.position.set(0, 1.72, 2.48);
    windshield.rotation.x = -0.35;
    van.add(windshield);

    // Side window panel
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.58, 1.35), glassMat);
    sideWin.position.set(0, 1.72, 1.35);
    van.add(sideWin);

    // Orange roof ladder rack (signature detail in real_180 & real_240)
    const ladderL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 4.9), orangeMat);
    ladderL.position.set(-0.55, 2.42, -0.05);
    const ladderR = ladderL.clone();
    ladderR.position.x = 0.05;
    van.add(ladderL, ladderR);
    for (let r = -2.1; r <= 2.1; r += 0.42) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.05), orangeMat);
      rung.position.set(-0.25, 2.42, r);
      van.add(rung);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.95, 1.85], [0.95, 1.85], [-0.95, -1.65], [0.95, -1.65]]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.36, wz);
      van.add(w);
    }
    group.add(van);
  }

  // Row of parked sedans & SUVs in the SW parking lot (real_240, real_300)
  const parkedCars = [
    [-136.2, 281.3, 1.25, '#e8ebee', true],   // white SUV near entrance
    [-137.0, 284.6, 1.25, '#2b2e33', false],  // dark charcoal hatchback
    [-138.4, 287.8, 1.25, '#8c939b', true],   // silver SUV
    [-139.8, 291.0, 1.25, '#30343a', true],   // black SUV
    [-141.1, 294.3, 1.25, '#b62b26', false],  // red sedan
    [-142.3, 297.6, 1.25, '#686e75', false],  // gray sedan
    [-138.0, 300.5, 0.95, '#3b4858', false],  // dark blue sedan
    [-127.4, 305.8, 0.95, '#c8ccd0', false],  // light silver sedan
  ];
  for (const [cx, cz, yaw, col, suv] of parkedCars) {
    addParkedCar(cx, cz, yaw, col, suv);
  }

  // =========================================================================
  // 4. LUSH MATURE DECIDUOUS TREE SCREEN & ORNAMENTAL LAWN TREES
  // =========================================================================
  const leafPalette = ['#3b6e28', '#467d30', '#336124', '#508936', '#2e5820'];
  const leafMats = leafPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 }));

  function addOrganicTree(x, z, totalH, crownR, seed = 0) {
    const gy = getH(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, gy, z);

    const trunkH = totalH * 0.48;
    const trunkR = Math.max(0.18, crownR * 0.085);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(trunkR * 0.68, trunkR * 1.15, trunkH + 1.5, 8), barkMat);
    trunk.position.y = (trunkH - 1.5) * 0.5;
    trunk.castShadow = true;
    tree.add(trunk);

    // Multi-cluster organic deciduous crown (5 overlapping lobes)
    const offsets = [
      [0, trunkH + crownR * 0.55, 0, 1.0],
      [crownR * 0.52, trunkH + crownR * 0.25, crownR * 0.35, 0.78],
      [-crownR * 0.5, trunkH + crownR * 0.3, crownR * 0.28, 0.8],
      [crownR * 0.22, trunkH + crownR * 0.32, -crownR * 0.52, 0.76],
      [-crownR * 0.35, trunkH + crownR * 0.65, -crownR * 0.32, 0.72],
    ];
    offsets.forEach(([ox, oy, oz, sc], idx) => {
      const lobe = new THREE.Mesh(
        new THREE.IcosahedronGeometry(crownR * sc, 1),
        leafMats[(seed + idx) % leafMats.length]
      );
      lobe.position.set(ox, oy, oz);
      lobe.scale.set(1.12, 0.88, 1.08);
      lobe.castShadow = true;
      lobe.receiveShadow = true;
      tree.add(lobe);
    });

    group.add(tree);
  }

  // Dense mature woodland wall behind the SW parking lot & NW side of Campus Road (real_0, real_240, real_300)
  const woodlandTrees = [
    [-136.0, 263.5, 13.5, 4.6, 0],
    [-141.5, 256.0, 15.0, 5.2, 1],
    [-145.5, 267.5, 16.0, 5.5, 2],
    [-146.5, 277.0, 15.5, 5.2, 3],
    [-149.0, 286.5, 16.5, 5.6, 4],
    [-150.5, 296.5, 15.0, 5.2, 1],
    [-147.0, 306.5, 14.5, 5.0, 2],
    [-138.0, 312.0, 13.0, 4.6, 3],
    [-139.0, 246.5, 14.0, 4.8, 4],
  ];
  for (const [tx, tz, th, cr, sd] of woodlandTrees) {
    addOrganicTree(tx, tz, th, cr, sd);
  }

  // Row of ornamental flowering/deciduous trees on the south lawn between Campus Road & Anabel Taylor (real_120, real_180)
  const lawnTrees = [
    [-113.5, 304.5, 7.6, 3.6, 1],
    [-106.0, 308.5, 8.2, 3.9, 3],
    [-98.5, 311.5, 7.8, 3.7, 0],
    [-90.5, 314.0, 8.5, 4.0, 2],
    [-82.0, 315.0, 9.2, 4.2, 4],
  ];
  for (const [tx, tz, th, cr, sd] of lawnTrees) {
    addOrganicTree(tx, tz, th, cr, sd);
  }

  if (Array.isArray(ctx?.animatables)) {
    ctx.animatables.push({
      update(_t, dt, state) {
        const isNight = Boolean(state?.isNight);
        const isSunset = !isNight && state?.timePreset === 'sunset';
        const blend = Math.min(1, (dt || 0.016) * 3.5);
        const haloTarget = isNight ? 0.22 : (isSunset ? 0.12 : 0);
        const glowTarget = isNight ? 1.85 : (isSunset ? 1.15 : 0.3);
        warmHaloMat.opacity += (haloTarget - warmHaloMat.opacity) * blend;
        warmHaloMat.visible = warmHaloMat.opacity > 0.003;
        lampGlowMat.emissiveIntensity += (glowTarget - lampGlowMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
