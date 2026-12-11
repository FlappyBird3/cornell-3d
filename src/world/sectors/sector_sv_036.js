import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Sigma Alpha Mu Fraternity': {
    wallColor: '#cfc3ae',
    trimColor: '#4e3727',
    roofColor: '#3a3e45',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
  },
  'Delta Tau Delta': {
    wallColor: '#8c4435',
    trimColor: '#d4cec2',
    roofColor: '#484b50',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
  },
};

function makeCurveSignTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2c119';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#181818';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 232, 232);
  // Right-turn curve arrow
  ctx.fillStyle = '#181818';
  ctx.strokeStyle = '#181818';
  ctx.lineWidth = 26;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(106, 206);
  ctx.lineTo(106, 128);
  ctx.quadraticCurveTo(106, 90, 146, 90);
  ctx.lineTo(176, 90);
  ctx.stroke();
  // Arrowhead pointing right
  ctx.beginPath();
  ctx.moveTo(206, 90);
  ctx.lineTo(156, 54);
  ctx.lineTo(156, 126);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpeedPlaqueTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2c119';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#181818';
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.fillStyle = '#181818';
  ctx.font = 'bold 110px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('15', 128, 102);
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('MPH', 128, 186);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCampusSignTexture(title, subtitle, bg = '#272421', fg = '#ece6db', border = '#8b7e6d') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 240);
  ctx.fillStyle = '#b31b1b';
  ctx.fillRect(28, 28, 456, 10);
  ctx.fillStyle = fg;
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 34, 106);
  ctx.font = '28px sans-serif';
  ctx.fillStyle = '#d3cbbd';
  ctx.fillText(subtitle, 34, 166);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDeciduousTree(getHeight, x, z, opts = {}) {
  const {
    height = 12.5,
    trunkRadius = 0.28,
    crownRadius = 4.2,
    colors = ['#3c6e29', '#4a7f32', '#2f5c20'],
    seed = 1,
    spread = 1.0,
  } = opts;

  const g = new THREE.Group();
  const baseY = getHeight(x, z);
  g.position.set(x, baseY, z);

  const barkMat = new THREE.MeshStandardMaterial({ color: '#4d3b2c', roughness: 0.94, metalness: 0.02 });
  const sink = 1.6;
  const trunkH = height * 0.44;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(trunkRadius * 0.68, trunkRadius * 1.18, trunkH + sink, 9),
    barkMat
  );
  trunk.position.y = (trunkH - sink) * 0.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Subtle upper branches visible under tall canopies
  const branchCount = 4;
  for (let i = 0; i < branchCount; i++) {
    const ang = seed * 1.7 + (i / branchCount) * Math.PI * 2;
    const bLen = crownRadius * 0.62 * spread;
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkRadius * 0.22, trunkRadius * 0.46, bLen, 6),
      barkMat
    );
    branch.position.set(
      Math.cos(ang) * bLen * 0.32,
      trunkH * 0.92 + bLen * 0.28,
      Math.sin(ang) * bLen * 0.32
    );
    branch.rotation.z = -Math.cos(ang) * 0.62;
    branch.rotation.x = Math.sin(ang) * 0.62;
    branch.castShadow = true;
    g.add(branch);
  }

  const mats = colors.map((col) => new THREE.MeshStandardMaterial({
    color: col,
    roughness: 0.88,
    metalness: 0.02,
    flatShading: true,
  }));

  const crownBaseY = trunkH + crownRadius * 0.42;
  const clusters = [
    [0, crownBaseY + crownRadius * 0.32, 0, crownRadius * 0.88, 0.86],
    [crownRadius * 0.52 * spread, crownBaseY + 0.1, crownRadius * 0.22 * spread, crownRadius * 0.68, 0.78],
    [-crownRadius * 0.48 * spread, crownBaseY + 0.2, crownRadius * 0.34 * spread, crownRadius * 0.7, 0.8],
    [crownRadius * 0.18 * spread, crownBaseY + 0.05, -crownRadius * 0.54 * spread, crownRadius * 0.66, 0.78],
    [-crownRadius * 0.34 * spread, crownBaseY - 0.15, -crownRadius * 0.42 * spread, crownRadius * 0.62, 0.75],
    [0.2, crownBaseY + crownRadius * 0.68, -0.15, crownRadius * 0.62, 0.8],
  ];

  clusters.forEach(([cx, cy, cz, r, sy], idx) => {
    const rot = seed * 0.9 + idx * 1.1;
    const rx = cx * Math.cos(rot) - cz * Math.sin(rot);
    const rz = cx * Math.sin(rot) + cz * Math.cos(rot);
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      mats[idx % mats.length]
    );
    mesh.scale.set(1.06, sy, 1.02);
    mesh.position.set(rx, cy, rz);
    mesh.rotation.set(idx * 0.4, rot, idx * 0.3);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  });

  return g;
}

function buildPineTree(getHeight, x, z, height = 16.5, radius = 3.2, seed = 1) {
  const g = new THREE.Group();
  const baseY = getHeight(x, z);
  g.position.set(x, baseY, z);

  const sink = 1.6;
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#473628', roughness: 0.95 });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.34, height * 0.78 + sink, 8),
    trunkMat
  );
  trunk.position.y = (height * 0.78 - sink) * 0.5;
  trunk.castShadow = true;
  g.add(trunk);

  const pineCols = ['#244723', '#2d5529', '#1f3e1e'];
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const tierR = radius * (1.0 - t * 0.58);
    const tierH = height * (0.24 - t * 0.03);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(tierR, tierH, 8),
      new THREE.MeshStandardMaterial({
        color: pineCols[i % pineCols.length],
        roughness: 0.9,
        flatShading: true,
      })
    );
    cone.position.y = height * (0.34 + t * 0.56);
    cone.rotation.y = seed + i * 0.7;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  }
  return g;
}

function buildShrubCluster(getHeight, x, z, rx = 2.0, ry = 1.6, rz = 1.8, color = '#336625', seed = 1) {
  const g = new THREE.Group();
  const baseY = getHeight(x, z);
  g.position.set(x, baseY, z);

  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.92, flatShading: true });
  const puffs = [
    [0, ry * 0.35, 0, 1.0],
    [rx * 0.42, ry * 0.25, rz * 0.2, 0.76],
    [-rx * 0.38, ry * 0.28, -rz * 0.22, 0.78],
  ];
  puffs.forEach(([px, py, pz, sc], i) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), mat);
    m.scale.set(rx * sc, ry * sc * 0.78, rz * sc);
    m.position.set(px, py - 0.35, pz);
    m.rotation.set(seed + i, seed * 0.5 + i, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  return g;
}

function buildStreetLamp(getHeight, nightLights, x, z, armYaw = 0, height = 7.4) {
  const g = new THREE.Group();
  const baseY = getHeight(x, z);
  g.position.set(x, baseY, z);

  const poleMat = new THREE.MeshStandardMaterial({ color: '#2b2e32', roughness: 0.52, metalness: 0.58 });
  const sink = 1.2;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.13, height + sink, 10),
    poleMat
  );
  pole.position.y = (height - sink) * 0.5;
  pole.castShadow = true;
  g.add(pole);

  // Cast base collar
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.5, 10), poleMat);
  base.position.y = 0.2;
  g.add(base);

  const armGroup = new THREE.Group();
  armGroup.position.y = height - 0.15;
  armGroup.rotation.y = armYaw;

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.45, 8), poleMat);
  arm.rotation.z = Math.PI / 2 - 0.14;
  arm.position.set(0.7, 0.1, 0);
  armGroup.add(arm);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.28), poleMat);
  hood.position.set(1.42, 0.18, 0);
  armGroup.add(hood);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff6dc',
    emissive: '#ffdd99',
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.22), bulbMat);
  lens.position.set(1.42, 0.11, 0);
  armGroup.add(lens);

  if (Array.isArray(nightLights)) {
    nightLights.push(bulbMat);
  }
  g.add(armGroup);
  return g;
}

function buildParkedCar(getHeight, x, z, yaw, bodyColor = '#a82222', isSuv = false) {
  const g = new THREE.Group();
  const baseY = getHeight(x, z);
  g.position.set(x, baseY, z);
  g.rotation.y = yaw;

  // Match subtle local slope pitch
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const hFwd = getHeight(x + fwdX * 1.8, z + fwdZ * 1.8);
  const hBack = getHeight(x - fwdX * 1.8, z - fwdZ * 1.8);
  g.rotation.x = Math.atan2(hFwd - hBack, 3.6);

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.36, metalness: 0.42 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1f2b36', roughness: 0.18, metalness: 0.6 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#bfc5cc', roughness: 0.35, metalness: 0.7 });

  const len = isSuv ? 4.75 : 4.35;
  const wid = isSuv ? 1.92 : 1.78;
  const lowerH = isSuv ? 0.82 : 0.66;

  const lower = new THREE.Mesh(new THREE.BoxGeometry(wid, lowerH, len), bodyMat);
  lower.position.y = 0.32 + lowerH * 0.5;
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  const cabinLen = isSuv ? 2.85 : 2.15;
  const cabinH = isSuv ? 0.68 : 0.56;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, cabinH, cabinLen), bodyMat);
  cabin.position.set(0, 0.32 + lowerH + cabinH * 0.46, isSuv ? 0.25 : 0.15);
  cabin.castShadow = true;
  g.add(cabin);

  const windows = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, cabinH * 0.72, cabinLen * 0.92), glassMat);
  windows.position.set(0, 0.32 + lowerH + cabinH * 0.48, isSuv ? 0.25 : 0.15);
  g.add(windows);

  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.26, 10);
  rimGeo.rotateZ(Math.PI / 2);

  const wheelCoords = [
    [-wid * 0.48, 0.34, -len * 0.32],
    [wid * 0.48, 0.34, -len * 0.32],
    [-wid * 0.48, 0.34, len * 0.32],
    [wid * 0.48, 0.34, len * 0.32],
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, wy, wz);
    g.add(w);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.position.set(wx, wy, wz);
    g.add(r);
  }

  return g;
}

function buildRoadRibbonSegments(group, getHeight, centerline, offsetDist, width, topAboveGround, sinkDepth, mat, skipPredicate = null) {
  // Build clean terrain-hugging rectangular segments along an offset polyline
  const offsetPts = [];
  for (let i = 0; i < centerline.length; i++) {
    const pPrev = centerline[Math.max(0, i - 1)];
    const pNext = centerline[Math.min(centerline.length - 1, i + 1)];
    const dx = pNext[0] - pPrev[0];
    const dz = pNext[1] - pPrev[1];
    const len = Math.hypot(dx, dz) || 1;
    // Right-hand normal when moving from pPrev -> pNext
    const nx = -dz / len;
    const nz = dx / len;
    offsetPts.push([centerline[i][0] + nx * offsetDist, centerline[i][1] + nz * offsetDist]);
  }

  for (let i = 0; i < offsetPts.length - 1; i++) {
    const [x1, z1] = offsetPts[i];
    const [x2, z2] = offsetPts[i + 1];
    const segLen = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(1, Math.ceil(segLen / 4.2));
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const ax = x1 + (x2 - x1) * t0;
      const az = z1 + (z2 - z1) * t0;
      const bx = x1 + (x2 - x1) * t1;
      const bz = z1 + (z2 - z1) * t1;
      const mx = (ax + bx) * 0.5;
      const mz = (az + bz) * 0.5;
      if (skipPredicate && skipPredicate(mx, mz)) continue;

      const subLen = Math.hypot(bx - ax, bz - az) + 0.14;
      const hA = getHeight(ax, az);
      const hB = getHeight(bx, bz);
      const hM = (hA + hB) * 0.5;
      const totalH = topAboveGround + sinkDepth;

      const box = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, subLen), mat);
      box.position.set(mx, hM + topAboveGround - totalH * 0.5, mz);
      const yaw = Math.atan2(bx - ax, bz - az);
      box.rotation.order = 'YXZ';
      box.rotation.y = yaw;
      box.rotation.x = -Math.atan2(hB - hA, Math.hypot(bx - ax, bz - az));
      box.receiveShadow = true;
      group.add(box);
    }
  }
}

export function buildSector(ctx) {
  const { getHeight, nightLights } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_036_campus_road';

  // ---------------------------------------------------------------------------
  // 1. CONCRETE SIDEWALKS & RAISED CURBS ALONG BOTH SIDES OF CAMPUS ROAD
  // ---------------------------------------------------------------------------
  // Campus Road centerline from NE to SW within ~42m of (-297.1, 286.6)
  const campusRdPts = [
    [-268.9, 253.1],
    [-272.0, 258.1],
    [-274.3, 261.2],
    [-287.3, 277.4],
    [-297.1, 286.6],
    [-312.2, 298.0],
    [-327.8, 308.2],
  ];

  const curbMat = new THREE.MeshStandardMaterial({ color: '#c4bfb5', roughness: 0.82, metalness: 0.04 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#9c9e9f', roughness: 0.9, metalness: 0.03 });

  // Skip NW curb/sidewalk across Mary Ann Wood Drive junction around (-312.2, 298.0)
  const skipMaryAnnJunction = (mx, mz) => Math.hypot(mx - (-314.0), mz - 294.2) < 6.8;

  // NW side (offsetDist = +4.14 curb, +5.25 sidewalk when moving NE->SW: right-hand normal points NW)
  buildRoadRibbonSegments(group, getHeight, campusRdPts, 4.14, 0.24, 0.22, 0.55, curbMat, skipMaryAnnJunction);
  buildRoadRibbonSegments(group, getHeight, campusRdPts, 5.22, 1.95, 0.14, 0.65, sidewalkMat, skipMaryAnnJunction);

  // SE side (offsetDist = -4.14 curb, -5.22 sidewalk -> SE side of Campus Road)
  buildRoadRibbonSegments(group, getHeight, campusRdPts, -4.14, 0.24, 0.22, 0.55, curbMat);
  buildRoadRibbonSegments(group, getHeight, campusRdPts, -5.22, 1.95, 0.14, 0.65, sidewalkMat);

  // Return curb along NE edge of Mary Ann Wood Drive (framing the NW triangular lawn)
  const maryAnnPts = [
    [-310.0, 290.8],
    [-314.2, 284.2],
    [-320.2, 273.8],
  ];
  buildRoadRibbonSegments(group, getHeight, maryAnnPts, 0.0, 0.22, 0.20, 0.55, curbMat);

  // Cast-iron storm drain grate at NW curb corner near Mary Ann Wood Dr
  {
    const gx = -307.2, gz = 289.2;
    const gy = getHeight(gx, gz);
    const grate = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.06, 0.45),
      new THREE.MeshStandardMaterial({ color: '#3b3e42', roughness: 0.72, metalness: 0.55 })
    );
    grate.position.set(gx, gy + 0.08, gz);
    grate.rotation.y = 0.65;
    group.add(grate);
  }

  // ---------------------------------------------------------------------------
  // 2. NW GRASSY LAWN: DARK MULCH BED, COPPER BEECH, MASSIVE OAK, TREES & STONE WALL
  // ---------------------------------------------------------------------------
  // Dark bark mulch bed under the Copper Beech and ornamental trees (sv_000, sv_300)
  {
    const mulchMat = new THREE.MeshStandardMaterial({ color: '#3b281c', roughness: 0.98 });
    const mulchSpots = [
      [-294.5, 265.0, 5.2, 3.6],
      [-299.2, 266.8, 4.4, 2.8],
      [-303.5, 268.6, 3.6, 2.5],
    ];
    for (const [mx, mz, rx, rz] of mulchSpots) {
      const my = getHeight(mx, mz);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(rx, rx * 1.06, 0.55, 14), mulchMat);
      disc.scale.set(1, 1, rz / rx);
      disc.position.set(mx, my - 0.16, mz);
      disc.receiveShadow = true;
      group.add(disc);
    }
  }

  // Signature Copper Beech tree (deep burgundy-purple foliage, dead-center in sv_000!)
  group.add(buildDeciduousTree(getHeight, -294.5, 265.0, {
    height: 11.2,
    trunkRadius: 0.34,
    crownRadius: 4.3,
    colors: ['#561f28', '#46171f', '#6b2833'],
    seed: 11,
    spread: 1.05,
  }));

  // Massive mature spreading oak/elm tree on NW lawn (foreground left in sv_000, center in sv_300!)
  group.add(buildDeciduousTree(getHeight, -310.2, 276.0, {
    height: 15.8,
    trunkRadius: 0.48,
    crownRadius: 6.2,
    colors: ['#467a2d', '#588f38', '#386823'],
    seed: 23,
    spread: 1.18,
  }));

  // Two smaller ornamental green trees between the oak and Copper Beech on the mulch bed
  group.add(buildDeciduousTree(getHeight, -301.8, 267.8, {
    height: 7.4,
    trunkRadius: 0.18,
    crownRadius: 2.8,
    colors: ['#4b8232', '#5b943c', '#3c6d27'],
    seed: 31,
  }));
  group.add(buildDeciduousTree(getHeight, -298.2, 264.2, {
    height: 6.8,
    trunkRadius: 0.16,
    crownRadius: 2.5,
    colors: ['#4d8534', '#3f7129', '#5d963e'],
    seed: 37,
  }));

  // Row of mature green trees along Mary Ann Wood Drive (framing parked cars in sv_240, sv_300)
  const maryAnnTrees = [
    [-316.2, 279.8, 13.0, 0.34, 4.6, 41],
    [-319.8, 271.5, 13.8, 0.36, 4.8, 47],
    [-324.2, 263.5, 12.6, 0.32, 4.4, 53],
    [-323.0, 294.5, 11.8, 0.30, 4.2, 59],
  ];
  for (const [tx, tz, th, tr, cr, sd] of maryAnnTrees) {
    group.add(buildDeciduousTree(getHeight, tx, tz, {
      height: th,
      trunkRadius: tr,
      crownRadius: cr,
      colors: ['#43782c', '#538a36', '#356321'],
      seed: sd,
      spread: 1.08,
    }));
  }

  // Medium bright green trees further NNE along the NW lawn (sv_000, sv_060)
  group.add(buildDeciduousTree(getHeight, -285.5, 255.2, {
    height: 9.8,
    trunkRadius: 0.25,
    crownRadius: 3.6,
    colors: ['#548e37', '#457b2d', '#639e42'],
    seed: 61,
  }));
  group.add(buildDeciduousTree(getHeight, -280.5, 250.2, {
    height: 10.6,
    trunkRadius: 0.27,
    crownRadius: 3.9,
    colors: ['#4d8633', '#5c963d', '#3e7028'],
    seed: 67,
  }));

  // Low Ithaca bluestone retaining wall & stone gate pier by the NW parking lot (sv_000 left)
  {
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#7a756c', roughness: 0.92, metalness: 0.04 });
    const capMat = new THREE.MeshStandardMaterial({ color: '#9c968b', roughness: 0.85 });
    const wx = -310.5, wz = 259.5;
    const wy = getHeight(wx, wz);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.6, 0.55), stoneMat);
    wall.position.set(wx, wy + 0.1, wz);
    wall.rotation.y = 0.62;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.14, 0.68), capMat);
    cap.position.set(wx, wy + 1.42, wz);
    cap.rotation.y = 0.62;
    group.add(cap);

    // Stone gate pier at the west end of the low wall
    const px = -314.0, pz = 262.0;
    const py = getHeight(px, pz);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.1, 0.95), stoneMat);
    pier.position.set(px, py + 0.3, pz);
    pier.rotation.y = 0.62;
    pier.castShadow = true;
    group.add(pier);
    const pierCap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 1.12), capMat);
    pierCap.position.set(px, py + 1.9, pz);
    pierCap.rotation.y = 0.62;
    group.add(pierCap);
  }

  // Parked cars along Mary Ann Wood Drive / fraternity parking lot (sv_240, sv_300, sv_000)
  // Positioned off the 7m-wide Mary Ann Wood Dr travel lane so zero road clipping
  group.add(buildParkedCar(getHeight, -321.2, 285.6, 0.52, '#b82525', false)); // Red sedan near corner
  group.add(buildParkedCar(getHeight, -317.8, 272.2, 2.10, '#1e2024', true));  // Dark black pickup/SUV
  group.add(buildParkedCar(getHeight, -327.5, 282.5, 0.52, '#b9c0c7', false)); // Silver sedan
  group.add(buildParkedCar(getHeight, -330.5, 276.8, 0.52, '#e6e8eb', false)); // White sedan
  group.add(buildParkedCar(getHeight, -324.8, 268.2, 0.52, '#2d4663', false)); // Navy sedan

  // ---------------------------------------------------------------------------
  // 3. SE EMBANKMENT: DENSE SHRUB HEDGEROW, EASTERN WHITE PINES & WOODED CANOPY
  // ---------------------------------------------------------------------------
  // Continuous dense green shrub/bush hedgerow right behind the SE sidewalk (sv_120, sv_180)
  const shrubCols = ['#2f5e22', '#3a7029', '#457f31', '#28521d'];
  const shrubPositions = [
    [-282.5, 285.8, 2.2, 1.7, 1.9],
    [-285.0, 288.2, 2.5, 2.1, 2.1],
    [-287.6, 290.4, 2.6, 2.3, 2.2],
    [-290.2, 292.6, 2.8, 2.4, 2.3],
    [-292.8, 294.7, 2.7, 2.5, 2.2],
    [-295.4, 296.8, 2.6, 2.2, 2.2],
    [-298.2, 298.8, 2.5, 2.1, 2.1],
    [-301.0, 300.7, 2.4, 1.9, 2.0],
    [-303.8, 302.6, 2.3, 1.8, 1.9],
    [-306.8, 304.6, 2.2, 1.7, 1.8],
    [-309.5, 306.4, 2.0, 1.5, 1.7],
    // Second deeper row behind the sidewalk shrubs for lush thickness
    [-287.0, 293.5, 2.8, 2.5, 2.4],
    [-291.5, 297.2, 2.9, 2.6, 2.5],
    [-296.2, 300.6, 2.8, 2.4, 2.4],
    [-301.5, 304.2, 2.6, 2.2, 2.3],
  ];
  shrubPositions.forEach(([sx, sz, rx, ry, rz], idx) => {
    group.add(buildShrubCluster(getHeight, sx, sz, rx, ry, rz, shrubCols[idx % shrubCols.length], idx * 3 + 7));
  });

  // Tall Eastern White Pines on the SE bank (sv_060 right, sv_120 left)
  const sePines = [
    [-277.8, 281.5, 17.5, 3.4, 1],
    [-281.2, 286.2, 18.8, 3.6, 2],
    [-284.5, 290.8, 16.5, 3.3, 3],
    [-274.2, 277.2, 15.8, 3.1, 4],
  ];
  for (const [px, pz, ph, pr, sd] of sePines) {
    group.add(buildPineTree(getHeight, px, pz, ph, pr, sd));
  }

  // Mature deciduous woodland canopy screening Sigma Alpha Mu along the SE bank (sv_120, sv_180, sv_240)
  const seCanopyTrees = [
    [-288.2, 294.5, 15.2, 0.36, 5.2, 71],
    [-293.5, 298.8, 16.0, 0.38, 5.4, 73],
    [-299.0, 302.8, 15.4, 0.36, 5.2, 79],
    [-304.8, 306.6, 14.8, 0.34, 5.0, 83],
    [-310.8, 310.4, 14.5, 0.34, 4.8, 89],
    [-317.2, 314.2, 15.2, 0.36, 5.1, 97],
    [-323.5, 317.8, 14.4, 0.34, 4.9, 101],
    // Back row closer to Sigma Alpha Mu for full wooded depth
    [-286.0, 302.5, 15.8, 0.38, 5.4, 103],
    [-293.0, 306.8, 16.2, 0.38, 5.5, 107],
    [-300.5, 310.8, 15.5, 0.36, 5.2, 109],
    [-307.5, 315.2, 14.8, 0.34, 5.0, 113],
    // Ornamental bright-green tree on the grassy SE hillside further NE (sv_000, sv_060)
    [-263.5, 261.2, 8.8, 0.22, 3.6, 127],
  ];
  for (const [tx, tz, th, tr, cr, sd] of seCanopyTrees) {
    group.add(buildDeciduousTree(getHeight, tx, tz, {
      height: th,
      trunkRadius: tr,
      crownRadius: cr,
      colors: ['#3b6e27', '#4c8233', '#2e5c1f'],
      seed: sd,
      spread: 1.12,
    }));
  }

  // ---------------------------------------------------------------------------
  // 4. STREETLAMPS, TRAFFIC SIGNS & CORNELL WAYFINDING SIGNAGE
  // ---------------------------------------------------------------------------
  // Streetlamp #1: Corner of Campus Rd & Mary Ann Wood Dr (sv_240, sv_300)
  group.add(buildStreetLamp(getHeight, nightLights, -309.2, 290.8, -0.78, 7.6));

  // Small white regulatory sign post right beside corner streetlamp (sv_240, sv_300)
  {
    const sx = -308.6, sz = 291.9;
    const sy = getHeight(sx, sz);
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: '#555a60', metalness: 0.5, roughness: 0.5 })
    );
    post.position.set(sx, sy + 0.5, sz);
    group.add(post);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.48, 0.03),
      new THREE.MeshStandardMaterial({ color: '#ecece8', roughness: 0.6 })
    );
    plate.position.set(sx, sy + 1.35, sz);
    plate.rotation.y = 0.62;
    group.add(plate);
  }

  // Streetlamp #2 + Yellow Diamond Right-Curve Sign & 15 MPH Plaque on SE side (sv_060, sv_120!)
  {
    const lx = -281.4, lz = 279.6;
    group.add(buildStreetLamp(getHeight, nightLights, lx, lz, 2.32, 7.6));

    const ly = getHeight(lx, lz);
    const signGroup = new THREE.Group();
    signGroup.position.set(lx, ly, lz);
    // Face SW oncoming traffic along Campus Road
    signGroup.rotation.y = -0.82;

    const curveMat = new THREE.MeshStandardMaterial({ map: makeCurveSignTexture(), roughness: 0.45 });
    const backMat = new THREE.MeshStandardMaterial({ color: '#8a8d91', roughness: 0.6, metalness: 0.4 });
    const diamond = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.68, 0.035),
      [backMat, backMat, backMat, backMat, curveMat, backMat]
    );
    diamond.position.set(0, 2.55, 0.14);
    diamond.rotation.z = Math.PI / 4;
    signGroup.add(diamond);

    const speedMat = new THREE.MeshStandardMaterial({ map: makeSpeedPlaqueTexture(), roughness: 0.45 });
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.46, 0.035),
      [backMat, backMat, backMat, backMat, speedMat, backMat]
    );
    plaque.position.set(0, 1.78, 0.14);
    signGroup.add(plaque);

    group.add(signGroup);
  }

  // Streetlamp #3 further NE on the SE side of Campus Road (sv_000, sv_060)
  group.add(buildStreetLamp(getHeight, nightLights, -269.6, 265.2, 2.38, 7.6));

  // Dark Cornell campus wayfinding sign on two posts on SE bank SW of our point (sv_180, sv_240)
  {
    const sx = -312.6, sz = 307.6;
    const sy = getHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = -0.58;

    const postMat = new THREE.MeshStandardMaterial({ color: '#242220', roughness: 0.7 });
    for (const px of [-0.62, 0.62]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.8, 0.1), postMat);
      p.position.set(px, 0.55, 0);
      p.castShadow = true;
      sg.add(p);
    }
    const faceMat = new THREE.MeshStandardMaterial({
      map: makeCampusSignTexture('CAMPUS ROAD', 'West Campus · South Ave'),
      roughness: 0.55,
    });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.85, 0.08),
      [postMat, postMat, postMat, postMat, faceMat, faceMat]
    );
    board.position.set(0, 1.48, 0);
    board.castShadow = true;
    sg.add(board);
    group.add(sg);
  }

  // Wooden Cornell area sign on two posts on SE grassy hill NE of our point (sv_000, sv_060)
  {
    const sx = -266.2, sz = 263.8;
    const sy = getHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = -2.25;

    const woodMat = new THREE.MeshStandardMaterial({ color: '#5c402c', roughness: 0.86 });
    for (const px of [-0.72, 0.72]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.9, 0.11), woodMat);
      p.position.set(px, 0.55, 0);
      p.castShadow = true;
      sg.add(p);
    }
    const faceMat = new THREE.MeshStandardMaterial({
      map: makeCampusSignTexture('WEST CAMPUS', 'Forest Park · Campus Rd', '#4f3624', '#f2e8d5', '#8f7254'),
      roughness: 0.72,
    });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.9, 0.09),
      [woodMat, woodMat, woodMat, woodMat, faceMat, faceMat]
    );
    board.position.set(0, 1.55, 0);
    board.castShadow = true;
    sg.add(board);
    group.add(sg);
  }

  // Small orange utility marker stake by the SE shrub edge (sv_120 bottom right)
  {
    const ux = -295.6, uz = 295.8;
    const uy = getHeight(ux, uz);
    const stake = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6),
      new THREE.MeshStandardMaterial({ color: '#d9531e', roughness: 0.5 })
    );
    stake.position.set(ux, uy + 0.15, uz);
    group.add(stake);
  }

  // ---------------------------------------------------------------------------
  // 5. SIGMA ALPHA MU FRATERNITY (14 SOUTH AVE) SWISS CHALET ARCHITECTURAL DETAIL
  // ---------------------------------------------------------------------------
  // NW-facing facade runs from (-292.9, 324.3) to (-261.0, 307.6); midpoint (-277.0, 316.0)
  {
    const mx = -277.0, mz = 316.0;
    const my = getHeight(mx, mz);
    const facadeYaw = Math.atan2(-261.0 - (-292.9), 307.6 - 324.3); // along wall
    const chalet = new THREE.Group();
    chalet.position.set(mx, my, mz);
    chalet.rotation.y = facadeYaw - Math.PI / 2;

    const stoneMat = new THREE.MeshStandardMaterial({ color: '#7d7870', roughness: 0.9 });
    const timberMat = new THREE.MeshStandardMaterial({ color: '#4a3323', roughness: 0.82 });

    // Ground-level stone terrace / entry podium sunk 2.4m into slope
    const podium = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.6, 3.8), stoneMat);
    podium.position.set(0, -0.6, 1.6);
    podium.castShadow = true;
    podium.receiveShadow = true;
    chalet.add(podium);

    // Timber balcony rail & chalet overhang canopy
    const deckRail = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.95, 0.18), timberMat);
    deckRail.position.set(0, 1.65, 3.35);
    chalet.add(deckRail);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.32, 3.2), timberMat);
    canopy.position.set(0, 4.5, 1.5);
    canopy.castShadow = true;
    chalet.add(canopy);

    for (const px of [-5.2, -1.8, 1.8, 5.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.4, 0.26), timberMat);
      col.position.set(px, 2.8, 3.0);
      col.castShadow = true;
      chalet.add(col);
    }

    group.add(chalet);
  }

  return { group };
}
