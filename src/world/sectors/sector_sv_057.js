import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Delta Upsilon Fraternity': {
    wallColor: '#dcd0b2',
    trimColor: '#4c3a2d',
    roofColor: '#8c4438',
    roofStyle: 'hip',
    windowStyle: 'brick_punched',
    hasDormers: false,
    stories: 3,
  },
};

function makeSignTex(lines, bg = '#2b3036', border = '#8b929a', textColor = '#f2f0ea') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 148);
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    ctx.font = i === 0 ? 'bold 26px sans-serif' : '600 18px sans-serif';
    ctx.fillText(line, 128, 62 + i * 34);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3c3f45';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const v = 48 + ((i * 29) % 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_057';

  // Shared materials
  const brickMat = new THREE.MeshStandardMaterial({ color: '#7d4338', roughness: 0.9 });
  const stoneTrimMat = new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.85 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#473629', roughness: 0.85 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: '#8a4236', roughness: 0.82 });
  const whiteFrameMat = new THREE.MeshStandardMaterial({ color: '#f2efe8', roughness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#263544', roughness: 0.18, metalness: 0.35 });
  const canopyRoofMat = new THREE.MeshStandardMaterial({ color: '#393d44', roughness: 0.82 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#b4aea2', roughness: 0.9 });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: makeAsphaltTex(), roughness: 0.93 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#e5e3dc', roughness: 0.85 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4b3b2e', roughness: 0.95 });
  const postMetalMat = new THREE.MeshStandardMaterial({ color: '#2e3a32', roughness: 0.6, metalness: 0.5 });
  const utilityPoleMat = new THREE.MeshStandardMaterial({ color: '#6b5a49', roughness: 0.94 });
  const wireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.8 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d6',
    emissive: '#ffcf78',
    emissiveIntensity: 0.3,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf78,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const hedgeMats = [
    new THREE.MeshStandardMaterial({ color: '#2b4f23', roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: '#345d2a', roughness: 0.9 }),
  ];
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#2c5925', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#386a2d', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#477a35', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#234a1f', roughness: 0.9 }),
  ];

  // Helper: multi-pane Craftsman window
  function addWindow(x, y, z, w, h, rotY, cols = 4, rows = 3) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), glassMat);
    wg.add(pane);

    const frameT = 0.09;
    const topF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, frameT, 0.14), whiteFrameMat);
    topF.position.y = h * 0.5;
    wg.add(topF);
    const botF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, frameT + 0.04, 0.2), stoneTrimMat);
    botF.position.y = -h * 0.5 - 0.02;
    wg.add(botF);
    const leftF = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, 0.14), whiteFrameMat);
    leftF.position.x = -w * 0.5;
    wg.add(leftF);
    const rightF = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, 0.14), whiteFrameMat);
    rightF.position.x = w * 0.5;
    wg.add(rightF);

    for (let c = 1; c < cols; c++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, 0.11), whiteFrameMat);
      m.position.x = -w * 0.5 + (w * c) / cols;
      wg.add(m);
    }
    for (let r = 1; r < rows; r++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, 0.11), whiteFrameMat);
      m.position.y = -h * 0.5 + (h * r) / rows;
      wg.add(m);
    }
    group.add(wg);
  }

  // Helper: mature deciduous tree with multi-lobe canopy (sunk 1.8m for slopes)
  function addDeciduousTree(x, z, height = 13, radius = 4.6, seed = 1, multiStem = false) {
    const gy = getHeight(x, z);
    const tg = new THREE.Group();
    tg.position.set(x, gy, z);

    const trunkH = height * 0.56;
    const trunkR = Math.max(0.18, radius * 0.075);
    const stems = multiStem ? 3 : 1;
    for (let s = 0; s < stems; s++) {
      const tGeo = new THREE.CylinderGeometry(trunkR * 0.65, trunkR * 1.15, trunkH + 2.0, 7);
      const tMesh = new THREE.Mesh(tGeo, barkMat);
      const ang = s * 2.1 + seed;
      tMesh.position.set(
        multiStem ? Math.cos(ang) * 0.35 : 0,
        trunkH * 0.5 - 1.0,
        multiStem ? Math.sin(ang) * 0.35 : 0
      );
      if (multiStem) {
        tMesh.rotation.z = Math.cos(ang) * 0.14;
        tMesh.rotation.x = Math.sin(ang) * 0.14;
      }
      tMesh.castShadow = true;
      tg.add(tMesh);
    }

    const clusters = [
      [0, height * 0.72, 0, radius * 0.92, radius * 0.68],
      [radius * 0.45, height * 0.64, radius * 0.25, radius * 0.68, radius * 0.55],
      [-radius * 0.42, height * 0.66, -radius * 0.28, radius * 0.66, radius * 0.54],
      [radius * 0.2, height * 0.62, -radius * 0.45, radius * 0.62, radius * 0.5],
      [-radius * 0.25, height * 0.82, radius * 0.22, radius * 0.58, radius * 0.48],
    ];
    clusters.forEach(([ox, oy, oz, rx, ry], idx) => {
      const mat = leafMats[(seed + idx) % leafMats.length];
      const lobe = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), mat);
      const rot = (seed * 1.3 + idx * 0.9) % (Math.PI * 2);
      lobe.position.set(
        ox * Math.cos(rot) - oz * Math.sin(rot),
        oy,
        ox * Math.sin(rot) + oz * Math.cos(rot)
      );
      lobe.scale.set(rx, ry, rx * 0.92);
      lobe.castShadow = true;
      lobe.receiveShadow = true;
      tg.add(lobe);
    });
    group.add(tg);
  }

  // Helper: understory shrub / ivy clump on slope
  function addShrub(x, z, sx = 2.0, sy = 1.4, sz = 1.8, seed = 0) {
    const gy = getHeight(x, z);
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1, 1),
      hedgeMats[seed % hedgeMats.length]
    );
    m.position.set(x, gy + sy * 0.35, z);
    m.scale.set(sx * 0.55, sy * 0.6, sz * 0.55);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // Helper: parked car (SUV or sedan) with 4-wheel DEM seating
  function addParkedCar(x, z, rotY, colorHex, isSuv = true) {
    const halfTrack = 0.90;
    const halfBase = 1.40;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const fl = getHeight(x - halfTrack * cosY + halfBase * sinY, z + halfTrack * sinY + halfBase * cosY);
    const fr = getHeight(x + halfTrack * cosY + halfBase * sinY, z - halfTrack * sinY + halfBase * cosY);
    const rl = getHeight(x - halfTrack * cosY - halfBase * sinY, z + halfTrack * sinY - halfBase * cosY);
    const rr = getHeight(x + halfTrack * cosY - halfBase * sinY, z - halfTrack * sinY - halfBase * cosY);
    const cg = new THREE.Group();
    cg.position.set(x, (fl + fr + rl + rr) * 0.25 + 0.07, z);
    cg.rotation.order = 'YXZ';
    cg.rotation.y = rotY;
    cg.rotation.x = -Math.atan((fl + fr - rl - rr) / (4 * halfBase));
    cg.rotation.z = Math.atan((fr + rr - fl - rl) / (4 * halfTrack));

    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.45 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
    const hubMat = new THREE.MeshStandardMaterial({ color: '#b6bcc4', roughness: 0.35, metalness: 0.7 });
    const winMat = new THREE.MeshStandardMaterial({ color: '#1e2b38', roughness: 0.15, metalness: 0.5 });

    const len = isSuv ? 4.4 : 4.5;
    const wid = 1.85;
    const bodyH = isSuv ? 0.78 : 0.62;
    const cabinH = isSuv ? 0.68 : 0.52;
    const cabinLen = isSuv ? 2.65 : 2.15;

    const lower = new THREE.Mesh(new THREE.BoxGeometry(wid, bodyH, len), bodyMat);
    lower.position.y = 0.36 + bodyH * 0.5;
    lower.castShadow = true;
    cg.add(lower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, cabinH, cabinLen), bodyMat);
    cabin.position.set(0, 0.36 + bodyH + cabinH * 0.46, isSuv ? -0.35 : -0.15);
    cabin.castShadow = true;
    cg.add(cabin);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.9, cabinH * 0.68, cabinLen * 0.88), winMat);
    sideWin.position.copy(cabin.position);
    cg.add(sideWin);

    const frontWin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.82, cabinH * 0.68, cabinLen * 1.02), winMat);
    frontWin.position.copy(cabin.position);
    cg.add(frontWin);

    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.26, 10);
    hubGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.86, 1.32], [0.86, 1.32], [-0.86, -1.32], [0.86, -1.32]]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.35, wz);
      cg.add(w);
      const h = new THREE.Mesh(hubGeo, hubMat);
      h.position.set(wx, 0.35, wz);
      cg.add(h);
    }

    // Simple headlights & taillights
    const headMat = new THREE.MeshStandardMaterial({ color: '#f3f1e2', roughness: 0.2 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#a81e1e', roughness: 0.3 });
    for (const lx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), headMat);
      hl.position.set(lx, 0.78, len * 0.5 + 0.01);
      cg.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.06), tailMat);
      tl.position.set(lx, 0.8, -len * 0.5 - 0.01);
      cg.add(tl);
    }
    group.add(cg);
  }

  // =========================================================================
  // 1. DELTA UPSILON FRATERNITY (6 South Ave) — Two-Tone Brick Base,
  //    Stone Belt Course, Craftsman Windows, Entry Portico & Deep Eaves
  // =========================================================================
  {
    const duBaseY = getHeight(-184.2, 310.0);
    const brickTopY = duBaseY + 4.15;
    const brickBotY = duBaseY - 2.6;
    const brickH = brickTopY - brickBotY;
    const brickMidY = (brickTopY + brickBotY) * 0.5;

    // 1st-story red-brown brick cladding panels proud of the cream stucco upper walls
    const brickPanels = [
      // South wing east face (x = -183.9, z = 313.2..322.4)
      { x: -183.82, z: 317.8, w: 0.42, d: 9.3 },
      // South wing south face (x = -191.1..-183.8, z = 322.45)
      { x: -187.45, z: 322.45, w: 7.5, d: 0.42 },
      // Recessed courtyard back wall (x = -187.72, z = 305.8..313.4)
      { x: -187.68, z: 309.6, w: 0.42, d: 7.7 },
      // Courtyard south return wall (x = -187.8..-183.9, z = 313.3)
      { x: -185.85, z: 313.25, w: 4.1, d: 0.42 },
      // Courtyard north return wall (x = -187.8..-184.2, z = 305.9)
      { x: -186.05, z: 305.95, w: 3.9, d: 0.42 },
      // North wing east face (x = -184.25, z = 296.9..305.9)
      { x: -184.22, z: 301.4, w: 0.42, d: 9.1 },
    ];
    for (const p of brickPanels) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(p.w, brickH, p.d), brickMat);
      wall.position.set(p.x, brickMidY, p.z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);

      // Crisp limestone belt course separating brick 1st floor from cream stucco 2nd floor
      const belt = new THREE.Mesh(
        new THREE.BoxGeometry(p.w + 0.16, 0.24, p.d + 0.16),
        stoneTrimMat
      );
      belt.position.set(p.x, brickTopY + 0.08, p.z);
      belt.castShadow = true;
      group.add(belt);
    }

    // Prominent multi-pane white Craftsman ground-floor windows on east & SE facades
    addWindow(-183.58, duBaseY + 2.35, 317.8, 3.0, 1.9, Math.PI / 2, 6, 3);
    addWindow(-183.98, duBaseY + 2.35, 300.6, 2.3, 1.85, Math.PI / 2, 4, 3);
    addWindow(-183.98, duBaseY + 2.35, 304.6, 1.3, 1.75, Math.PI / 2, 3, 3);
    addWindow(-187.5, duBaseY + 2.35, 322.68, 2.4, 1.8, 0, 4, 3);

    // Recessed East Entry Portico Canopy (seen in sv_0 & sv_300)
    const porchY = getHeight(-186.2, 309.6);
    const porchSlab = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.6, 6.2), stoneTrimMat);
    porchSlab.position.set(-186.1, porchY - 0.55, 309.6);
    porchSlab.receiveShadow = true;
    group.add(porchSlab);

    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 6.8), canopyRoofMat);
    canopyRoof.position.set(-185.95, porchY + 3.45, 309.6);
    canopyRoof.rotation.z = -0.09;
    canopyRoof.castShadow = true;
    group.add(canopyRoof);

    const canopyFascia = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.18, 6.95), darkWoodMat);
    canopyFascia.position.set(-185.95, porchY + 3.28, 309.6);
    group.add(canopyFascia);

    for (const pz of [306.8, 308.6, 310.6, 312.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.3, 0.24), darkWoodMat);
      col.position.set(-184.55, porchY + 1.68, pz);
      col.castShadow = true;
      group.add(col);
    }

    // Entry double wood door + transom
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 1.9), darkWoodMat);
    door.position.set(-187.45, porchY + 1.45, 309.6);
    group.add(door);
    addWindow(-187.42, porchY + 2.9, 309.6, 1.85, 0.55, Math.PI / 2, 5, 1);

    // Warm porch ceiling lamp
    const porchBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampGlowMat);
    porchBulb.position.set(-185.6, porchY + 3.1, 309.6);
    group.add(porchBulb);
    const porchHalo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), warmHaloMat);
    porchHalo.position.set(-185.6, porchY + 3.05, 309.6);
    porchHalo.castShadow = false;
    porchHalo.receiveShadow = false;
    group.add(porchHalo);

    // Deep overhanging Craftsman eaves + terracotta tile fascia along east wings
    const eaveApproxY = duBaseY + 11.0;
    for (const [ex, ez, ew, ed] of [
      [-183.4, 317.8, 1.25, 10.2],
      [-183.8, 301.4, 1.25, 9.9],
      [-187.5, 322.9, 8.2, 1.2],
    ]) {
      const soffit = new THREE.Mesh(new THREE.BoxGeometry(ew, 0.22, ed), darkWoodMat);
      soffit.position.set(ex, eaveApproxY, ez);
      soffit.castShadow = true;
      group.add(soffit);
      const tileEdge = new THREE.Mesh(new THREE.BoxGeometry(ew + 0.14, 0.26, ed + 0.14), terracottaMat);
      tileEdge.position.set(ex, eaveApproxY + 0.22, ez);
      group.add(tileEdge);
    }
  }

  // =========================================================================
  // 2. TRIMMED EVERGREEN FOUNDATION HEDGES & SOUTH ASPHALT WALKWAY
  // =========================================================================
  function addTrimmedHedge(x, zStart, zEnd, width = 1.5, height = 1.45) {
    const segs = Math.max(4, Math.round(Math.abs(zEnd - zStart) / 1.1));
    for (let i = 0; i < segs; i++) {
      const t = (i + 0.5) / segs;
      const hz = zStart + (zEnd - zStart) * t;
      const hy = getHeight(x, hz);
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(width, height + 1.2, Math.abs(zEnd - zStart) / segs + 0.15),
        hedgeMats[i % 2]
      );
      box.position.set(x, hy + height * 0.5 - 0.6, hz);
      box.castShadow = true;
      box.receiveShadow = true;
      group.add(box);

      // Soft organic top rounding
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(width * 0.46, 1), hedgeMats[(i + 1) % 2]);
      cap.position.set(x + ((i % 2) - 0.5) * 0.14, hy + height * 0.85, hz);
      cap.scale.set(1.0, 0.48, 1.1);
      group.add(cap);
    }
  }
  addTrimmedHedge(-182.85, 313.6, 322.2, 1.55, 1.45); // South wing hedge
  addTrimmedHedge(-183.85, 297.3, 305.4, 1.5, 1.35);  // North wing hedge
  addShrub(-183.25, 323.2, 1.3, 1.1, 1.3, 1);         // SE corner bush

  // Narrow asphalt footpath along south side of Delta Upsilon (seen in sv_240)
  {
    const pathGeo = new THREE.PlaneGeometry(20, 1.6, 14, 2);
    pathGeo.rotateX(-Math.PI / 2);
    const pos = pathGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = -193.0 + pos.getX(i);
      const wz = 324.2 + pos.getZ(i);
      pos.setXYZ(i, wx, getHeight(wx, wz) + 0.08, wz);
    }
    pathGeo.computeVertexNormals();
    const pathMesh = new THREE.Mesh(pathGeo, asphaltMat);
    pathMesh.receiveShadow = true;
    group.add(pathMesh);
  }

  // =========================================================================
  // 3. PARKING LOT APRON, WHITE PAINTED STALL LINES & 5 PARKED CARS
  // =========================================================================
  {
    // Main east parking apron alongside driveway (x = -175..-168, z = 297..334)
    const lotGeo = new THREE.PlaneGeometry(8.5, 36, 8, 22);
    lotGeo.rotateX(-Math.PI / 2);
    const p1 = lotGeo.attributes.position;
    for (let i = 0; i < p1.count; i++) {
      const lx = p1.getX(i);
      const lz = p1.getZ(i);
      const t = (lz + 18) / 36; // 0 at north, 1 at south
      const centerX = -176.5 + t * 5.8;
      const wx = centerX + lx;
      const wz = 315.5 + lz;
      p1.setXYZ(i, wx, getHeight(wx, wz) + 0.07, wz);
    }
    lotGeo.computeVertexNormals();
    const lotMesh = new THREE.Mesh(lotGeo, asphaltMat);
    lotMesh.receiveShadow = true;
    group.add(lotMesh);

    // Wider SE turnaround / parking bay (x = -174..-159, z = 330..346)
    const bayGeo = new THREE.PlaneGeometry(15, 16, 10, 10);
    bayGeo.rotateX(-Math.PI / 2);
    const p2 = bayGeo.attributes.position;
    for (let i = 0; i < p2.count; i++) {
      const wx = -166.5 + p2.getX(i);
      const wz = 338.0 + p2.getZ(i);
      p2.setXYZ(i, wx, getHeight(wx, wz) + 0.07, wz);
    }
    bayGeo.computeVertexNormals();
    const bayMesh = new THREE.Mesh(bayGeo, asphaltMat);
    bayMesh.receiveShadow = true;
    group.add(bayMesh);

    // White painted parking stall lines along east side (tilted to local DEM slope)
    const eastCos = Math.cos(0.22);
    const eastSin = Math.sin(0.22);
    for (let i = 0; i < 11; i++) {
      const sz = 299.5 + i * 3.2;
      const t = (sz - 297.5) / 36;
      const sx = -173.6 + t * 5.2;
      const yL = getHeight(sx - 2.2 * eastCos, sz + 2.2 * eastSin);
      const yR = getHeight(sx + 2.2 * eastCos, sz - 2.2 * eastSin);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.03, 0.11), stripeMat);
      stripe.position.set(sx, (yL + yR) * 0.5 + 0.09, sz);
      stripe.rotation.order = 'YXZ';
      stripe.rotation.y = 0.22;
      stripe.rotation.z = Math.atan2(yR - yL, 4.4);
      group.add(stripe);
    }

    // White painted stall lines along south-east bay edge (clear of South Ave & road#466)
    const seCos = Math.cos(0.12);
    const seSin = Math.sin(0.12);
    for (let i = 0; i < 2; i++) {
      const sx = -163.3 + i * 3.1;
      const sz = 339.2;
      const yB = getHeight(sx - 2.1 * seSin, sz - 2.1 * seCos);
      const yF = getHeight(sx + 2.1 * seSin, sz + 2.1 * seCos);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 4.2), stripeMat);
      stripe.position.set(sx, (yB + yF) * 0.5 + 0.09, sz);
      stripe.rotation.order = 'YXZ';
      stripe.rotation.y = 0.12;
      stripe.rotation.x = -Math.atan2(yF - yB, 4.2);
      group.add(stripe);
    }
  }

  // 5 Parked vehicles matching Street View positions & colors (clear of driving lane)
  addParkedCar(-172.8, 301.2, 1.35, '#b8bec6', true);   // Silver SUV (north, sv_0 & sv_300)
  addParkedCar(-167.8, 329.8, 1.25, '#a8afb8', true);   // Silver station wagon/SUV (sv_120 & sv_180)
  addParkedCar(-166.6, 333.2, 1.25, '#a62626', true);   // Red SUV next to it (sv_120 & sv_180)
  addParkedCar(-161.2, 339.8, 0.95, '#22262b', false);  // Dark black sedan (SE corner, sv_120 & sv_180)
  addParkedCar(-163.5, 338.2, 0.15, '#b9c0c8', false);  // Silver sedan (south edge, sv_120 & sv_180)

  // =========================================================================
  // 4. CURBED GRASSY ISLAND, SIGNAGE, UTILITY POLES, DUMPSTERS & LAMP
  // =========================================================================
  // Curved granite/concrete curb bordering the SW grassy island (seen in sv_180 & sv_240)
  {
    const curbPts = [
      [-182.2, 330.8],
      [-179.5, 331.4],
      [-177.2, 332.8],
      [-175.4, 334.8],
      [-174.6, 337.2],
      [-174.9, 339.6],
      [-176.4, 341.8],
      [-178.8, 343.3],
      [-181.6, 344.2],
    ];
    for (let i = 0; i < curbPts.length - 1; i++) {
      const [x1, z1] = curbPts[i];
      const [x2, z2] = curbPts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const my = getHeight(mx, mz);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(len + 0.12, 0.85, 0.26), curbMat);
      seg.position.set(mx, my - 0.22, mz);
      seg.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      seg.receiveShadow = true;
      group.add(seg);
    }
  }

  // Two-post dark charcoal Cornell fraternity sign on SW island (seen in sv_180 & sv_240)
  {
    const sx = -178.5, sz = 335.4;
    const sy = getHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = 0.35;

    for (const px of [-0.62, 0.62]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.3, 0.11), darkWoodMat);
      post.position.set(px, 0.45, 0);
      post.castShadow = true;
      sg.add(post);
    }
    const signTex = makeSignTex(['DELTA UPSILON', '6 SOUTH AVE'], '#262b30', '#7e8690', '#f0ede6');
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.88, 0.08),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 })
    );
    board.position.set(0, 1.15, 0);
    board.castShadow = true;
    sg.add(board);
    group.add(sg);
  }

  // Small white Cornell permit/parking sign on east grassy embankment (seen in sv_0 & sv_60)
  {
    const sx = -167.2, sz = 318.2;
    const sy = getHeight(sx, sz);
    const pg = new THREE.Group();
    pg.position.set(sx, sy, sz);
    pg.rotation.y = -1.3;

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.06), postMetalMat);
    post.position.y = 0.35;
    pg.add(post);

    const permitTex = makeSignTex(['PERMIT', 'PARKING ONLY'], '#f4f3ee', '#b31b1b', '#1c1f24');
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.56, 0.04),
      new THREE.MeshStandardMaterial({ map: permitTex, roughness: 0.55 })
    );
    plate.position.y = 1.25;
    plate.castShadow = true;
    pg.add(plate);
    group.add(pg);
  }

  // Wooden utility poles & overhead wires on east hillside (seen in sv_0 & sv_60)
  {
    const poles = [
      [-164.8, 314.0],
      [-167.8, 303.5],
      [-170.5, 293.0],
    ];
    const poleTops = [];
    for (const [px, pz] of poles) {
      const py = getHeight(px, pz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 10.5, 8), utilityPoleMat);
      pole.position.set(px, py + 3.8, pz);
      pole.castShadow = true;
      group.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.12), utilityPoleMat);
      arm.position.set(px, py + 8.4, pz);
      arm.rotation.y = 0.3;
      group.add(arm);
      poleTops.push(new THREE.Vector3(px, py + 8.45, pz));
    }
    for (let i = 0; i < poleTops.length - 1; i++) {
      const a = poleTops[i];
      const b = poleTops[i + 1];
      const dist = a.distanceTo(b);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, dist, 5), wireMat);
      wire.position.copy(mid);
      wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      group.add(wire);
    }
  }

  // Street lamp pole on South Avenue median (seen in sv_180 & sv_240)
  {
    const lx = -167.5, lz = 349.8;
    const ly = getHeight(lx, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 8.6, 8), utilityPoleMat);
    pole.position.set(lx, ly + 3.3, lz);
    pole.castShadow = true;
    group.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.08), postMetalMat);
    arm.position.set(lx - 0.6, ly + 7.3, lz);
    group.add(arm);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lampGlowMat);
    lamp.position.set(lx - 1.15, ly + 7.15, lz);
    group.add(lamp);
    const lampHalo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), warmHaloMat);
    lampHalo.position.set(lx - 1.15, ly + 7.12, lz);
    lampHalo.castShadow = false;
    lampHalo.receiveShadow = false;
    group.add(lampHalo);
  }

  // Blue recycling bin & brown steel dumpster at north end of driveway (seen in sv_0 & sv_300)
  {
    const bx = -184.4, bz = 290.6;
    const by = getHeight(bx, bz);
    const blueBin = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.25, 1.75),
      new THREE.MeshStandardMaterial({ color: '#2b5ea8', roughness: 0.65 })
    );
    blueBin.position.set(bx, by + 0.35, bz);
    blueBin.castShadow = true;
    group.add(blueBin);

    const dx = -184.6, dz = 288.2;
    const dy = getHeight(dx, dz);
    const dumpster = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.55, 2.0),
      new THREE.MeshStandardMaterial({ color: '#4d3b32', roughness: 0.78 })
    );
    dumpster.position.set(dx, dy + 0.45, dz);
    dumpster.castShadow = true;
    group.add(dumpster);
  }

  // Low stone bollard / post on SW sloping lawn (seen in sv_240)
  {
    const bx = -191.5, bz = 335.0;
    const by = getHeight(bx, bz);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.0, 8), stoneTrimMat);
    bollard.position.set(bx, by + 0.2, bz);
    bollard.castShadow = true;
    group.add(bollard);
  }

  // =========================================================================
  // 5. DENSE MATURE DECIDUOUS WOODLAND CANOPY (East Hillside, SW Verge, North)
  // =========================================================================
  // East wooded embankment (headings 0, 60, 120, 180)
  const eastTrees = [
    [-165.0, 323.0, 15.5, 5.4, 1, false],
    [-162.5, 316.5, 16.5, 5.8, 2, false],
    [-164.0, 309.0, 15.0, 5.2, 3, false],
    [-167.2, 302.0, 14.5, 4.9, 4, false],
    [-169.5, 294.5, 15.0, 5.0, 5, false],
    [-163.5, 329.5, 14.8, 5.3, 6, false],
    [-159.0, 335.0, 15.5, 5.5, 7, false],
    [-156.0, 342.0, 16.0, 5.6, 8, false],
    [-155.5, 324.5, 17.0, 6.0, 9, false],
    [-154.0, 315.0, 16.8, 5.8, 10, false],
    [-156.5, 305.5, 16.2, 5.5, 11, false],
    [-159.0, 296.0, 15.5, 5.3, 12, false],
    [-148.5, 328.0, 17.5, 6.0, 13, false],
    [-147.0, 318.5, 17.0, 5.9, 14, false],
    [-149.5, 308.5, 16.5, 5.6, 15, false],
    [-151.0, 338.5, 16.2, 5.7, 16, false],
    [-162.0, 346.5, 14.5, 4.9, 17, false],
  ];
  for (const [tx, tz, th, tr, ts, ms] of eastTrees) {
    addDeciduousTree(tx, tz, th, tr, ts, ms);
  }

  // Dense understory brush & ivy shrubs along the east embankment slope
  const eastShrubs = [
    [-166.0, 325.5, 3.6, 2.8, 3.4, 0],
    [-163.8, 320.0, 3.8, 3.0, 3.6, 1],
    [-164.5, 312.5, 3.6, 2.8, 3.4, 2],
    [-166.5, 305.5, 3.4, 2.6, 3.2, 3],
    [-163.0, 332.5, 4.0, 3.2, 3.8, 0],
    [-159.0, 338.5, 4.2, 3.3, 3.8, 1],
    [-162.0, 343.5, 3.8, 3.0, 3.6, 2],
    [-160.5, 316.0, 4.4, 4.2, 4.2, 3],
    [-161.0, 324.0, 4.4, 4.0, 4.2, 1],
    [-162.5, 308.0, 4.0, 3.8, 4.0, 0],
  ];
  for (const [sx, sz, w, h, d, seed] of eastShrubs) {
    addShrub(sx, sz, w, h, d, seed);
  }

  // SW lawn & driveway verge mature shade trees (seen in sv_180 & sv_240)
  const swTrees = [
    [-182.8, 331.5, 14.2, 5.2, 21, true],   // Prominent multi-stem overhanging tree
    [-180.5, 339.2, 11.5, 4.2, 22, false],  // Curbed island young shade tree
    [-186.5, 338.8, 12.8, 4.6, 23, false],
    [-192.5, 341.0, 14.5, 5.1, 24, false],
    [-197.5, 335.5, 15.0, 5.0, 25, false],
    [-190.5, 329.5, 13.5, 4.6, 26, false],
  ];
  for (const [tx, tz, th, tr, ts, ms] of swTrees) {
    addDeciduousTree(tx, tz, th, tr, ts, ms);
  }

  // North driveway backdrop shade trees (seen in sv_0 & sv_300)
  const northTrees = [
    [-176.5, 286.0, 15.0, 5.2, 31, false],
    [-184.0, 283.5, 14.2, 4.9, 32, false],
    [-172.0, 288.5, 14.8, 5.0, 33, false],
  ];
  for (const [tx, tz, th, tr, ts, ms] of northTrees) {
    addDeciduousTree(tx, tz, th, tr, ts, ms);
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
