import * as THREE from 'three';

// Street View Point 072 — 201 Fall Creek Drive (x = -83.7, z = -500.3)
// Covers ~40m radius along Fall Creek Drive, north residential yards/driveways,
// south concrete sidewalk, Fall Creek Gorge overlook parking pullout, chain-link
// gorge safety fence, ONE WAY signage, wooden utility poles, and mature tree canopy.

export const BUILDING_OVERRIDES = {
  'Seal & Serpent Society': {
    wallColor: '#e2dac8',
    trimColor: '#3d2d22',
    roofColor: '#3f454d',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    hasDormers: true,
    hasPortico: false,
  },
};

function makeConcreteSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c8c6be';
  g.fillRect(0, 0, 256, 256);
  // Subtle aggregate speckle
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    g.fillStyle = i % 2 === 0 ? 'rgba(110,108,102,0.14)' : 'rgba(245,243,238,0.16)';
    g.fillRect(x, y, 2, 2);
  }
  // Slab expansion joints
  g.strokeStyle = 'rgba(72,70,66,0.48)';
  g.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
  }
  // Curb edge line
  g.fillStyle = 'rgba(90,88,82,0.28)';
  g.fillRect(0, 0, 10, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChainLinkTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(22, 24, 26, 0.78)';
  g.lineWidth = 2.2;
  const step = 16;
  for (let i = -128; i < 256; i += step) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 128, 128);
    g.stroke();
    g.beginPath();
    g.moveTo(i + 128, 0);
    g.lineTo(i, 128);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOneWaySignTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#111214';
  g.fillRect(0, 0, 512, 192);
  g.strokeStyle = '#f2f3f0';
  g.lineWidth = 10;
  g.strokeRect(8, 8, 496, 176);

  // White right-pointing arrow body
  g.fillStyle = '#f2f3f0';
  g.beginPath();
  g.moveTo(36, 60);
  g.lineTo(355, 60);
  g.lineTo(355, 28);
  g.lineTo(476, 96);
  g.lineTo(355, 164);
  g.lineTo(355, 132);
  g.lineTo(36, 132);
  g.closePath();
  g.fill();

  // "ONE WAY" text inside arrow
  g.fillStyle = '#111214';
  g.font = 'bold 58px Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('ONE WAY', 218, 98);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSmallWarningSignTexture(topLine, bottomLine) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#edece6';
  g.fillRect(0, 0, 256, 320);
  g.strokeStyle = '#222426';
  g.lineWidth = 10;
  g.strokeRect(8, 8, 240, 304);
  g.fillStyle = '#b31b1b';
  g.fillRect(18, 22, 220, 74);
  g.fillStyle = '#ffffff';
  g.font = 'bold 34px Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(topLine, 128, 59);
  g.fillStyle = '#1b1d20';
  g.font = 'bold 30px Arial, sans-serif';
  g.fillText(bottomLine, 128, 175);
  g.font = '600 22px Arial, sans-serif';
  g.fillText('FALL CREEK GORGE', 128, 245);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Interpolate along a polyline at regular spacing
function samplePolyline(pts, step = 1.6) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Offset a polyline by normal distance (positive = right of travel direction)
function offsetPolyline(pts, dist) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const pPrev = pts[Math.max(0, i - 1)];
    const pNext = pts[Math.min(pts.length - 1, i + 1)];
    const dx = pNext[0] - pPrev[0];
    const dz = pNext[1] - pPrev[1];
    const len = Math.hypot(dx, dz) || 1;
    // Right normal in XZ plane: (-dz, dx)
    const nx = -dz / len;
    const nz = dx / len;
    out.push([pts[i][0] + nx * dist, pts[i][1] + nz * dist]);
  }
  return out;
}

// Build a solid terrain-hugging sidewalk strip with deep sunk side skirts so it never floats
function buildSolidRibbon(centerPts, width, yOff, skirtDepth, topMat, sideMat, getHeight) {
  const g = new THREE.Group();
  const half = width * 0.5;
  const leftPts = offsetPolyline(centerPts, -half);
  const rightPts = offsetPolyline(centerPts, half);

  const topPos = [];
  const topUvs = [];
  const sidePos = [];
  let accLen = 0;

  for (let i = 0; i < centerPts.length - 1; i++) {
    const l0 = leftPts[i], r0 = rightPts[i];
    const l1 = leftPts[i + 1], r1 = rightPts[i + 1];
    const segLen = Math.hypot(centerPts[i + 1][0] - centerPts[i][0], centerPts[i + 1][1] - centerPts[i][1]);

    const yl0 = getHeight(l0[0], l0[1]) + yOff;
    const yr0 = getHeight(r0[0], r0[1]) + yOff;
    const yl1 = getHeight(l1[0], l1[1]) + yOff;
    const yr1 = getHeight(r1[0], r1[1]) + yOff;

    // Top quad (CCW facing +Y)
    topPos.push(
      l0[0], yl0, l0[1],
      r0[0], yr0, r0[1],
      r1[0], yr1, r1[1],
      l0[0], yl0, l0[1],
      r1[0], yr1, r1[1],
      l1[0], yl1, l1[1]
    );
    const v0 = accLen / 2.2;
    const v1 = (accLen + segLen) / 2.2;
    topUvs.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);

    // Outer skirts on both sides sunk below ground
    sidePos.push(
      r0[0], yr0, r0[1],
      r0[0], yr0 - skirtDepth, r0[1],
      r1[0], yr1 - skirtDepth, r1[1],
      r0[0], yr0, r0[1],
      r1[0], yr1 - skirtDepth, r1[1],
      r1[0], yr1, r1[1],

      l1[0], yl1, l1[1],
      l1[0], yl1 - skirtDepth, l1[1],
      l0[0], yl0 - skirtDepth, l0[1],
      l1[0], yl1, l1[1],
      l0[0], yl0 - skirtDepth, l0[1],
      l0[0], yl0, l0[1]
    );
    accLen += segLen;
  }

  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
  topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUvs, 2));
  topGeo.computeVertexNormals();
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.receiveShadow = true;
  g.add(topMesh);

  const sideGeo = new THREE.BufferGeometry();
  sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
  sideGeo.computeVertexNormals();
  const sideMesh = new THREE.Mesh(sideGeo, sideMat);
  sideMesh.receiveShadow = true;
  g.add(sideMesh);

  return g;
}

// Build a realistic mature Eastern White Pine (layered feathery pine boughs)
function buildWhitePine(x, z, height, getHeight, barkMat, pineMatA, pineMatB) {
  const g = new THREE.Group();
  const y0 = getHeight(x, z);
  const sink = 2.0;

  const trunkH = height * 0.92;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.42, trunkH + sink, 8),
    barkMat
  );
  trunk.position.set(0, (trunkH - sink) * 0.5, 0);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Tiered irregular pine bough whorls starting ~38% up the trunk
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const ty = height * (0.38 + t * 0.58);
    const rad = (1 - t * 0.65) * (height * 0.24) + 0.9;
    const mat = i % 2 === 0 ? pineMatA : pineMatB;
    const count = i < tiers - 2 ? 4 : 3;
    for (let k = 0; k < count; k++) {
      const ang = (k / count) * Math.PI * 2 + i * 0.9;
      const bough = new THREE.Mesh(new THREE.DodecahedronGeometry(rad * 0.68, 1), mat);
      bough.scale.set(1.35, 0.44, 1.15);
      bough.position.set(Math.cos(ang) * rad * 0.45, ty + (k % 2) * 0.35, Math.sin(ang) * rad * 0.45);
      bough.rotation.y = ang;
      bough.castShadow = true;
      bough.receiveShadow = true;
      g.add(bough);
    }
  }
  const crown = new THREE.Mesh(new THREE.ConeGeometry(height * 0.12, height * 0.18, 7), pineMatA);
  crown.position.y = height * 0.98;
  crown.castShadow = true;
  g.add(crown);

  g.position.set(x, y0, z);
  return g;
}

// Build a lush mature deciduous maple/oak tree with organic multi-cluster crown
function buildDeciduousTree(x, z, height, spread, getHeight, barkMat, leafMatA, leafMatB, multiTrunk = false) {
  const g = new THREE.Group();
  const y0 = getHeight(x, z);
  const sink = 2.2;

  const trunkH = height * 0.52;
  const trunkCount = multiTrunk ? 2 : 1;
  for (let t = 0; t < trunkCount; t++) {
    const lean = multiTrunk ? (t === 0 ? -0.08 : 0.09) : 0;
    const tr = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.36, trunkH + sink, 7),
      barkMat
    );
    tr.position.set(multiTrunk ? (t === 0 ? -0.35 : 0.35) : 0, (trunkH - sink) * 0.5, 0);
    tr.rotation.z = lean;
    tr.castShadow = true;
    tr.receiveShadow = true;
    g.add(tr);
  }

  // Main upper limbs
  for (let b = 0; b < 3; b++) {
    const ang = b * 2.1 + (x * 0.3);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, height * 0.28, 5), barkMat);
    limb.position.set(Math.cos(ang) * 0.7, trunkH + height * 0.08, Math.sin(ang) * 0.7);
    limb.rotation.z = -Math.cos(ang) * 0.45;
    limb.rotation.x = Math.sin(ang) * 0.45;
    g.add(limb);
  }

  // Layered organic canopy puffs
  const puffs = [
    [0, height * 0.76, 0, spread * 0.62, 0.85],
    [spread * 0.38, height * 0.68, spread * 0.22, spread * 0.48, 0.82],
    [-spread * 0.36, height * 0.70, spread * 0.24, spread * 0.46, 0.80],
    [spread * 0.18, height * 0.66, -spread * 0.38, spread * 0.47, 0.82],
    [-spread * 0.24, height * 0.74, -spread * 0.28, spread * 0.44, 0.86],
    [0, height * 0.88, 0.1, spread * 0.42, 0.78],
  ];
  puffs.forEach(([px, py, pz, r, sy], idx) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), idx % 2 === 0 ? leafMatA : leafMatB);
    m.scale.set(1.05, sy, 1.0);
    m.position.set(px, py, pz);
    m.rotation.set(idx * 0.4, idx * 1.1, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });

  g.position.set(x, y0, z);
  return g;
}

// Build a tall sparse-crowned snag / ash tree (distinctive in sv_120 & sv_180 behind the pullout)
function buildTallSparseTree(x, z, height, getHeight, barkMat, leafMat) {
  const g = new THREE.Group();
  const y0 = getHeight(x, z);
  const sink = 2.5;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.30, height + sink, 7), barkMat);
  trunk.position.y = (height - sink) * 0.5;
  trunk.castShadow = true;
  g.add(trunk);

  const branches = [
    [0.6, height * 0.62, 0.2, 0.45, 0.2, 3.8],
    [-0.7, height * 0.70, -0.3, -0.5, -0.25, 4.2],
    [0.3, height * 0.82, -0.5, 0.35, -0.4, 3.2],
    [-0.4, height * 0.88, 0.4, -0.32, 0.35, 2.8],
  ];
  for (const [bx, by, bz, rz, rx, blen] of branches) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, blen, 5), barkMat);
    br.position.set(bx, by, bz);
    br.rotation.set(rx, 0, rz);
    g.add(br);
  }
  // Light mid-canopy foliage tuft
  const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), leafMat);
  tuft.position.set(0.2, height * 0.48, 0);
  tuft.scale.set(1.2, 0.85, 1.1);
  g.add(tuft);

  g.position.set(x, y0, z);
  return g;
}

// Build a parked sedan (silver-beige Toyota Corolla at overlook pullout, or dark SUV in driveway)
function buildParkedCar(bodyHex, isSUV = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.34, metalness: 0.48 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1e2730', roughness: 0.15, metalness: 0.55 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#bfc4c9', roughness: 0.3, metalness: 0.7 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#b52218', roughness: 0.25, emissive: '#3a0604', emissiveIntensity: 0.4 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#eef2f5', roughness: 0.2, metalness: 0.3 });
  const bumperMat = new THREE.MeshStandardMaterial({ color: '#2b2d30', roughness: 0.7 });

  const len = isSUV ? 4.45 : 4.52;
  const wid = isSUV ? 1.84 : 1.76;
  const lowerH = isSUV ? 0.86 : 0.72;
  const cabinH = isSUV ? 0.68 : 0.56;
  const cabinLen = isSUV ? 2.65 : 2.15;

  // Lower chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(wid, lowerH, len), bodyMat);
  chassis.position.set(0, 0.34 + lowerH * 0.5, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  // Upper cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, cabinH, cabinLen), bodyMat);
  cabin.position.set(0, 0.34 + lowerH + cabinH * 0.46, isSUV ? -0.25 : -0.15);
  cabin.castShadow = true;
  g.add(cabin);

  // Windshield & rear window + side windows
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.875, cabinH * 0.74, cabinLen * 0.84), glassMat);
  sideWin.position.copy(cabin.position);
  g.add(sideWin);

  const frontBackWin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.78, cabinH * 0.74, cabinLen * 1.01), glassMat);
  frontBackWin.position.copy(cabin.position);
  g.add(frontBackWin);

  // Bumpers
  const fBump = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.96, 0.22, 0.14), bumperMat);
  fBump.position.set(0, 0.42, len * 0.5 + 0.02);
  g.add(fBump);
  const rBump = fBump.clone();
  rBump.position.z = -len * 0.5 - 0.02;
  g.add(rBump);

  // Taillights (-Z rear) & headlights (+Z front)
  for (const sx of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), tailMat);
    tail.position.set(sx * (wid * 0.36), 0.34 + lowerH * 0.68, -len * 0.5 - 0.01);
    g.add(tail);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), headMat);
    head.position.set(sx * (wid * 0.36), 0.34 + lowerH * 0.65, len * 0.5 + 0.01);
    g.add(head);
  }

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.235, 10);
  rimGeo.rotateZ(Math.PI / 2);
  for (const sx of [-1, 1]) {
    for (const sz of [-1.32, 1.32]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(sx * (wid * 0.48), 0.34, sz);
      w.castShadow = true;
      g.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.position.copy(w.position);
      g.add(r);
    }
  }

  return g;
}

export function buildSector(ctx) {
  const { getHeight, nightLights } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_072_fall_creek_drive';

  // Shared materials
  const concreteTex = makeConcreteSidewalkTexture();
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.88, metalness: 0.03 });
  const concreteSideMat = new THREE.MeshStandardMaterial({ color: '#9c9a92', roughness: 0.92 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#393c40', roughness: 0.93, metalness: 0.03 });
  const stoneWallMat = new THREE.MeshStandardMaterial({ color: '#837f76', roughness: 0.93 });
  const curbBlockMat = new THREE.MeshStandardMaterial({ color: '#d4d2ca', roughness: 0.88 });
  const woodPoleMat = new THREE.MeshStandardMaterial({ color: '#5c4635', roughness: 0.92 });
  const metalGalvMat = new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: 0.45, metalness: 0.68 });
  const blackIronMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.5, metalness: 0.65 });
  const wireMat = new THREE.MeshStandardMaterial({ color: '#161719', roughness: 0.8 });
  const boxBrownMat = new THREE.MeshStandardMaterial({ color: '#473a30', roughness: 0.82, metalness: 0.25 });
  const barkDarkMat = new THREE.MeshStandardMaterial({ color: '#46382c', roughness: 0.95 });
  const barkGrayMat = new THREE.MeshStandardMaterial({ color: '#5c554b', roughness: 0.94 });
  const pineMatA = new THREE.MeshStandardMaterial({ color: '#2b4a2b', roughness: 0.9 });
  const pineMatB = new THREE.MeshStandardMaterial({ color: '#355931', roughness: 0.9 });
  const leafBrightMat = new THREE.MeshStandardMaterial({ color: '#4c7c32', roughness: 0.88 });
  const leafMidMat = new THREE.MeshStandardMaterial({ color: '#3c6b29', roughness: 0.9 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: '#2e5722', roughness: 0.92 });
  const shrubMatA = new THREE.MeshStandardMaterial({ color: '#3f6e2a', roughness: 0.92 });
  const shrubMatB = new THREE.MeshStandardMaterial({ color: '#528233', roughness: 0.9 });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#4a3525', roughness: 0.96 });

  // Exact OSM Fall Creek Drive centerline within ~42m of (-83.7, -500.3), ordered West -> East
  // Travelling West -> East (+X): right normal (-dz, dx) points South (+Z), left normal points North (-Z)
  const roadCenterRaw = [
    [-118.12, -514.21],
    [-112.78, -510.77],
    [-97.50, -503.54],
    [-92.82, -502.10],
    [-83.70, -500.32],
    [-74.58, -499.43],
    [-68.75, -500.10],
    [-63.50, -500.10],
    [-48.71, -501.88],
  ];
  const roadSamples = samplePolyline(roadCenterRaw, 1.8);

  // -------------------------------------------------------------------------
  // 1. SOUTH CONCRETE SIDEWALK (signature light-gray curved sidewalk on gorge side)
  // Road half-width = 3.5m -> offset +4.45m (width 1.65m => spans +3.62m to +5.28m)
  // -------------------------------------------------------------------------
  const southWalkPts = offsetPolyline(roadSamples, 4.45);
  group.add(buildSolidRibbon(southWalkPts, 1.65, 0.16, 2.2, sidewalkMat, concreteSideMat, getHeight));

  // -------------------------------------------------------------------------
  // 2. NORTH CONCRETE SIDEWALK (narrower residential sidewalk, with driveway gaps)
  // Road half-width = 3.5m -> offset -4.50m (width 1.25m => spans -3.88m to -5.12m)
  // -------------------------------------------------------------------------
  const northWalkWestRaw = [
    [-116.0, -512.8],
    [-112.78, -510.77],
    [-97.50, -503.54],
    [-92.82, -502.10],
    [-83.70, -500.32],
    [-75.50, -499.52],
  ];
  const northWalkWestPts = offsetPolyline(samplePolyline(northWalkWestRaw, 1.8), -4.55);
  group.add(buildSolidRibbon(northWalkWestPts, 1.22, 0.16, 1.8, sidewalkMat, concreteSideMat, getHeight));

  // -------------------------------------------------------------------------
  // 3. SOUTH OVERLOOK PARKING PULLOUT PAD + RETAINING BASE + WHEEL STOPS + PARKED CAR
  // Positioned immediately south of the south sidewalk at x = -90.5..-75.5, z = -494.6..-487.8
  // Anchored to the south sidewalk elevation so it forms a flat overlook terrace over the gorge!
  // -------------------------------------------------------------------------
  {
    const padAnchorY = getHeight(-83.7, -495.6) + 0.12;
    const padW = 14.5;
    const padD = 7.4;
    const padCx = -83.2;
    const padCz = -491.3;

    // Thick concrete/stone retaining foundation sunk 6.0m into steep gorge slope
    const padBase = new THREE.Mesh(new THREE.BoxGeometry(padW, 6.0, padD), stoneWallMat);
    padBase.position.set(padCx, padAnchorY - 3.02, padCz);
    padBase.rotation.y = -0.10;
    padBase.receiveShadow = true;
    padBase.castShadow = true;
    group.add(padBase);

    // Asphalt top deck
    const padTop = new THREE.Mesh(new THREE.BoxGeometry(padW - 0.12, 0.12, padD - 0.12), asphaltMat);
    padTop.position.set(padCx, padAnchorY - 0.01, padCz);
    padTop.rotation.y = -0.10;
    padTop.receiveShadow = true;
    group.add(padTop);

    // Concrete transition apron on west/south edge with deep retaining skirt into gorge slope
    const apronH = 3.4;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(6.8, apronH, 1.4), curbBlockMat);
    apron.position.set(-87.2, padAnchorY + 0.08 - apronH * 0.5, -488.3);
    apron.rotation.y = -0.10;
    apron.receiveShadow = true;
    apron.castShadow = true;
    group.add(apron);

    // 4 precast concrete parking wheel stops along the south edge of the pullout (aligned with -0.10 yaw)
    const stopXs = [-88.8, -86.0, -83.1, -80.2];
    for (const sx of stopXs) {
      const sz = -488.35 + (sx - padCx) * 0.10;
      const stop = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.20, 0.24), curbBlockMat);
      stop.position.set(sx, padAnchorY + 0.10, sz);
      stop.rotation.y = -0.10;
      stop.castShadow = true;
      stop.receiveShadow = true;
      group.add(stop);
    }

    // Parked silver-beige Toyota Corolla sedan in center stall (flush on flat overlook deck)
    const corolla = buildParkedCar('#a8a795', false);
    corolla.position.set(-84.0, padAnchorY + 0.05, -490.9);
    corolla.rotation.order = 'YXZ';
    corolla.rotation.y = -0.06; // Facing south toward Fall Creek Gorge
    group.add(corolla);

    // Small dark rectangular regulatory sign on slim metal post at west edge of pullout (sunk into DEM)
    const pSignX = -90.4, pSignZ = -491.3;
    const pSignDemY = getHeight(pSignX, pSignZ);
    const pSignTopY = padAnchorY + 1.95;
    const pSignBotY = Math.min(padAnchorY, pSignDemY) - 1.2;
    const pPostH = pSignTopY - pSignBotY;
    const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, pPostH, 6), blackIronMat);
    pPost.position.set(pSignX, pSignBotY + pPostH * 0.5, pSignZ);
    group.add(pPost);
    const pBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.44, 0.03),
      new THREE.MeshStandardMaterial({ color: '#45484c', roughness: 0.7 })
    );
    pBoard.position.set(pSignX, padAnchorY + 1.65, pSignZ);
    pBoard.rotation.y = 0.25;
    group.add(pBoard);
  }

  // -------------------------------------------------------------------------
  // 4. BLACK VINYL-COATED CHAIN-LINK GORGE SAFETY FENCE + WARNING SIGNS
  // Runs along the entire Fall Creek Gorge rim from WSW to ESE
  // -------------------------------------------------------------------------
  {
    const chainTex = makeChainLinkTexture();
    const fencePts = [
      [-113.0, -504.2],
      [-105.0, -499.5],
      [-98.0, -495.4],
      [-91.5, -489.2],
      [-88.5, -487.5],
      [-83.0, -487.0],
      [-77.5, -487.6],
      [-72.0, -489.2],
      [-65.0, -491.6],
    ];
    const padAnchorY = getHeight(-83.7, -495.6) + 0.12;
    const fenceY = (x, z) => {
      // Keep fence level with parking pad along the pullout edge
      if (x >= -90.8 && x <= -76.0) return padAnchorY;
      return getHeight(x, z);
    };

    const fenceH = 1.38;
    for (let i = 0; i < fencePts.length - 1; i++) {
      const [x0, z0] = fencePts[i];
      const [x1, z1] = fencePts[i + 1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const y0 = fenceY(x0, z0);
      const y1 = fenceY(x1, z1);
      const ym = (y0 + y1) * 0.5;

      // Fence posts every ~2.6m, sunk well below local DEM and pad elevation
      const nPosts = Math.max(1, Math.round(len / 2.6));
      for (let p = 0; p <= nPosts; p++) {
        if (i > 0 && p === 0) continue;
        const t = p / nPosts;
        const px = x0 + dx * t;
        const pz = z0 + dz * t;
        const py = fenceY(px, pz);
        const demY = getHeight(px, pz);
        const postTop = py + fenceH;
        const postBot = Math.min(py, demY) - 2.0;
        const postH = postTop - postBot;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, postH, 6), blackIronMat);
        post.position.set(px, postBot + postH * 0.5, pz);
        post.castShadow = true;
        group.add(post);
      }

      // Low stone/concrete retaining curb under gorge-rim fence panels so panels never float over slope
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const minGround = Math.min(y0, y1, getHeight(x0, z0), getHeight(x1, z1), getHeight(mx, mz));
      const skirtTop = ym + 0.06;
      const skirtBot = minGround - 1.6;
      const skirtH = Math.max(0.5, skirtTop - skirtBot);
      const curbSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.24, skirtH, len + 0.08), stoneWallMat);
      curbSkirt.position.set(mx, skirtBot + skirtH * 0.5, mz);
      curbSkirt.rotation.y = ang;
      curbSkirt.receiveShadow = true;
      group.add(curbSkirt);

      // Top horizontal rail
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 6), blackIronMat);
      rail.position.set(mx, ym + fenceH - 0.04, mz);
      rail.rotation.order = 'YXZ';
      rail.rotation.y = ang;
      rail.rotation.x = Math.PI / 2 - Math.atan2(y1 - y0, len);
      group.add(rail);

      // Translucent black chain-link mesh panel (extended slightly into retaining curb)
      const segTex = chainTex.clone();
      segTex.needsUpdate = true;
      segTex.repeat.set(Math.max(1, len * 1.4), 1.8);
      const meshMat = new THREE.MeshStandardMaterial({
        map: segTex,
        transparent: true,
        alphaTest: 0.15,
        side: THREE.DoubleSide,
        roughness: 0.7,
      });
      const panelH = fenceH + Math.abs(y1 - y0) * 0.5 + 0.12;
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, panelH), meshMat);
      panel.position.set(mx, ym + fenceH - panelH * 0.5, mz);
      panel.rotation.y = ang + Math.PI / 2;
      group.add(panel);
    }

    // Gorge safety warning signs mounted along the chain-link fence (visible in sv_120 & sv_180)
    const warnTex = makeSmallWarningSignTexture('DANGER', 'KEEP OUT');
    const warnMat = new THREE.MeshStandardMaterial({ map: warnTex, roughness: 0.55 });
    const warnCoords = [
      [-79.6, -487.5, Math.PI - 0.1],
      [-86.4, -487.3, Math.PI - 0.05],
    ];
    for (const [wx, wz, wry] of warnCoords) {
      const wy = fenceY(wx, wz);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.025), warnMat);
      sign.position.set(wx, wy + 1.05, wz + 0.05);
      sign.rotation.y = wry;
      group.add(sign);
    }
  }

  // -------------------------------------------------------------------------
  // 5. SIGNATURE "ONE WAY ->" SIGN AT NORTH ROADSIDE (prominent in sv_0 & sv_60!)
  // -------------------------------------------------------------------------
  {
    const sx = -80.4, sz = -504.4;
    const sy = getHeight(sx, sz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 3.6, 0.055), metalGalvMat);
    post.position.set(sx, sy + 0.9, sz); // sunk 0.9m below ground, top at +2.7m
    post.castShadow = true;
    group.add(post);

    const owTex = makeOneWaySignTexture();
    const owFront = new THREE.MeshStandardMaterial({ map: owTex, roughness: 0.45, metalness: 0.15 });
    const owBack = new THREE.MeshStandardMaterial({ color: '#b5b8bc', roughness: 0.5, metalness: 0.55 });
    const owMats = [owBack, owBack, owBack, owBack, owFront, owBack];
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.36, 0.025), owMats);
    plate.position.set(sx, sy + 2.28, sz + 0.04);
    plate.rotation.y = 0.08; // Facing south toward Fall Creek Drive, arrow pointing East (+X)
    plate.castShadow = true;
    group.add(plate);
  }

  // -------------------------------------------------------------------------
  // 6. WOODEN UTILITY POLES, OVERHEAD POWER LINES, COBRA STREETLAMP & TRANSFORMER BOX
  // -------------------------------------------------------------------------
  {
    const poleCoords = [
      [-74.4, -494.2, 10.6, true],   // East pole with streetlight arm (seen in sv_60 & sv_120)
      [-107.8, -503.8, 10.4, false], // West pole along curve (seen in sv_240 & sv_300)
    ];
    const poleTops = [];
    for (const [px, pz, ph, hasLamp] of poleCoords) {
      const py = getHeight(px, pz);
      const sink = 2.0;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, ph + sink, 8), woodPoleMat);
      pole.position.set(px, py + (ph - sink) * 0.5, pz);
      pole.rotation.z = 0.045; // Slight realistic tilt visible in sv_60
      pole.castShadow = true;
      group.add(pole);

      // Wooden crossarm near top
      const xarm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.5), woodPoleMat);
      xarm.position.set(px - 0.35, py + ph - 0.6, pz);
      group.add(xarm);

      poleTops.push(new THREE.Vector3(px - 0.35, py + ph - 0.55, pz));

      if (hasLamp) {
        // Curved cobra-head streetlight mast arm reaching north over Fall Creek Drive
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 3.2, 6), metalGalvMat);
        arm.position.set(px - 0.2, py + ph - 2.2, pz - 1.45);
        arm.rotation.x = Math.PI / 2 - 0.18;
        group.add(arm);

        const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.56), metalGalvMat);
        head.position.set(px - 0.2, py + ph - 1.92, pz - 2.95);
        group.add(head);

        const glowMat = new THREE.MeshStandardMaterial({
          color: '#fff4d4',
          emissive: new THREE.Color('#ffcf78'),
          emissiveIntensity: 1.2,
          roughness: 0.2,
        });
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.42), glowMat);
        bulb.position.set(px - 0.2, py + ph - 1.99, pz - 2.95);
        group.add(bulb);
        if (nightLights) nightLights.push(glowMat);
      }
    }

    // Overhead sagged power cables between the two utility poles (visible in sv_60, sv_120, sv_240, sv_300)
    for (const zOff of [-0.45, 0.0, 0.45]) {
      const p0 = poleTops[0].clone().add(new THREE.Vector3(0, 0, zOff));
      const p1 = poleTops[1].clone().add(new THREE.Vector3(0, 0, zOff));
      const mid = p0.clone().lerp(p1, 0.5);
      mid.y -= 1.05; // Realistic catenary sag
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.024, 5, false), wireMat);
      group.add(tube);
    }

    // Dark brown utility/electrical cabinet at base of twin trees (seen in sv_60 & sv_120)
    const bx = -76.2, bz = -492.4;
    const by = getHeight(bx, bz);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.72), boxBrownMat);
    box.position.set(bx, by + 0.45, bz);
    box.rotation.y = 0.25;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);
  }

  // -------------------------------------------------------------------------
  // 7. PEDESTRIAN METAL GUARDRAILS (east of driveway on north side & east south sidewalk)
  //    + STORM DRAIN GRATE & MANHOLE COVER
  // -------------------------------------------------------------------------
  {
    const addMetalRail = (pts) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i];
        const [x1, z1] = pts[i + 1];
        const dx = x1 - x0, dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        const ang = Math.atan2(dx, dz);
        const y0 = getHeight(x0, z0), y1 = getHeight(x1, z1);
        const nP = Math.max(1, Math.round(len / 2.2));
        for (let p = 0; p <= nP; p++) {
          if (i > 0 && p === 0) continue;
          const t = p / nP;
          const px = x0 + dx * t, pz = z0 + dz * t;
          const py = getHeight(px, pz);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.9, 6), metalGalvMat);
          post.position.set(px, py + 0.15, pz); // top ~1.1m, sunk 0.8m
          group.add(post);
        }
        for (const rh of [0.55, 1.02]) {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, len, 6), metalGalvMat);
          bar.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + rh, (z0 + z1) * 0.5);
          bar.rotation.order = 'YXZ';
          bar.rotation.y = ang;
          bar.rotation.x = Math.PI / 2 - Math.atan2(y1 - y0, len);
          group.add(bar);
        }
      }
    };
    // North roadside guardrail east of 205 Fall Creek Dr driveway (visible in sv_60 & sv_120)
    addMetalRail([[-67.5, -504.2], [-61.5, -504.4], [-54.5, -505.2]]);
    // South sidewalk guardrail further east (visible in sv_60 & sv_120)
    addMetalRail([[-63.5, -494.8], [-56.0, -495.7], [-49.0, -496.6]]);

    // Roadside storm drain grate (south curb, seen in sv_60 & sv_120)
    const gx = -77.2, gz = -496.3;
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.52), blackIronMat);
    grate.position.set(gx, getHeight(gx, gz) + 0.19, gz);
    group.add(grate);

    // Road manhole cover west of point (seen in sv_300)
    const mx = -89.8, mz = -501.4;
    const manhole = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 14), blackIronMat);
    manhole.position.set(mx, getHeight(mx, mz) + 0.18, mz);
    group.add(manhole);
  }

  // -------------------------------------------------------------------------
  // 8. NORTH DRIVEWAY, FIELDSTONE RETAINING WALL, PARKED SUV & RESIDENTIAL PORCH DETAILS
  //    for 201 Fall Creek Dr (c = -99.9, -527.7) and 205 Fall Creek Dr (c = -57.3, -517.8)
  // -------------------------------------------------------------------------
  {
    // Driveway curving from Fall Creek Dr up toward 201 Fall Creek Dr
    const drivePts = samplePolyline([
      [-94.5, -504.5],
      [-94.2, -510.5],
      [-94.6, -516.8],
      [-96.2, -521.8],
    ], 1.6);
    group.add(buildSolidRibbon(drivePts, 3.2, 0.14, 1.8, asphaltMat, stoneWallMat, getHeight));

    // Low dry-stacked fieldstone retaining wall along east edge of driveway (seen in sv_0)
    const wallPts = [[-92.4, -507.2], [-92.0, -511.2], [-92.1, -515.5]];
    for (let i = 0; i < wallPts.length - 1; i++) {
      const [x0, z0] = wallPts[i];
      const [x1, z1] = wallPts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
      const cy = getHeight(cx, cz);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, len + 0.2), stoneWallMat);
      seg.position.set(cx, cy - 0.35, cz); // top ~+0.75m, sunk 1.45m
      seg.rotation.y = Math.atan2(x1 - x0, z1 - z0);
      seg.castShadow = true;
      seg.receiveShadow = true;
      group.add(seg);
    }

    // Dark-gray SUV tucked at bottom of 201 Fall Creek Dr driveway with 4-wheel DEM slope seating
    const suv = buildParkedCar('#3d4240', true);
    const suvX = -93.6, suvZ = -512.2, suvYaw = 0.08;
    const suvHalfTrack = 1.84 * 0.48;
    const suvHalfBase = 1.32;
    const suvCos = Math.cos(suvYaw), suvSin = Math.sin(suvYaw);
    const suvWY = (lx, lz) => getHeight(suvX + lx * suvCos + lz * suvSin, suvZ - lx * suvSin + lz * suvCos);
    const sfl = suvWY(-suvHalfTrack, suvHalfBase);
    const sfr = suvWY(suvHalfTrack, suvHalfBase);
    const srl = suvWY(-suvHalfTrack, -suvHalfBase);
    const srr = suvWY(suvHalfTrack, -suvHalfBase);
    suv.position.set(suvX, (sfl + sfr + srl + srr) * 0.25 + 0.14, suvZ);
    suv.rotation.order = 'YXZ';
    suv.rotation.y = suvYaw;
    suv.rotation.x = -Math.atan((sfl + sfr - srl - srr) / (4 * suvHalfBase));
    suv.rotation.z = Math.atan((sfr + srr - sfl - srl) / (4 * suvHalfTrack));
    group.add(suv);

    // 201 Fall Creek Dr (x: -106.8..-93.6, z: -534..-522.5) — cream stucco front porch & stone steps
    const p201x = -99.8, p201z = -521.6;
    const p201y = getHeight(p201x, p201z);
    const creamMat = new THREE.MeshStandardMaterial({ color: '#ddd4be', roughness: 0.88 });
    const slateMat = new THREE.MeshStandardMaterial({ color: '#4c5158', roughness: 0.87 });
    const porch201Base = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.2, 2.6), stoneWallMat);
    porch201Base.position.set(p201x, p201y - 0.7, p201z); // top at +0.9m, sunk 2.3m
    porch201Base.castShadow = true;
    group.add(porch201Base);
    const porch201Roof = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.35, 3.0), slateMat);
    porch201Roof.position.set(p201x, p201y + 3.85, p201z);
    porch201Roof.castShadow = true;
    group.add(porch201Roof);
    for (const cx of [-3.4, -1.2, 1.2, 3.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.95, 0.26), creamMat);
      col.position.set(p201x + cx, p201y + 2.35, p201z + 1.05);
      col.castShadow = true;
      group.add(col);
    }

    // 205 Fall Creek Dr (x: -68.9..-45.2, z: -525.8..-511.0) — dark timber porch with columns
    const p205x = -65.5, p205z = -511.2;
    const p205y = getHeight(p205x, p205z);
    const timberMat = new THREE.MeshStandardMaterial({ color: '#4e3c2e', roughness: 0.88 });
    const porch205 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.4, 2.8), timberMat);
    porch205.position.set(p205x, p205y - 0.8, p205z + 1.0); // top at +0.9m, sunk 2.5m
    porch205.castShadow = true;
    group.add(porch205);
    const porch205Roof = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.34, 3.2), slateMat);
    porch205Roof.position.set(p205x, p205y + 3.85, p205z + 1.0);
    porch205Roof.castShadow = true;
    group.add(porch205Roof);
    for (const cx of [-2.6, -0.9, 0.9, 2.6]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 0.24), timberMat);
      col.position.set(p205x + cx, p205y + 2.35, p205z + 2.2);
      col.castShadow = true;
      group.add(col);
    }
  }

  // -------------------------------------------------------------------------
  // 9. MATURE TREES, EASTERN WHITE PINES, YOUNG HEMLOCK SAPLING & DENSE HEDGEROWS
  //    Matching all 6 Street View angles while keeping Fall Creek Drive completely clear!
  // -------------------------------------------------------------------------
  // A. Towering Eastern White Pines on North side (prominent in sv_0 & sv_300!)
  const whitePines = [
    [-87.8, -510.2, 21.0],
    [-90.6, -513.8, 19.5],
    [-95.8, -510.8, 17.5],
  ];
  for (const [tx, tz, th] of whitePines) {
    group.add(buildWhitePine(tx, tz, th, getHeight, barkDarkMat, pineMatA, pineMatB));
  }

  // B. Mature Deciduous Trees on North side (sv_0, sv_60, sv_300)
  const northDeciduous = [
    [-77.8, -509.4, 15.5, 5.2, false], // Big maple right behind ONE WAY sign
    [-72.8, -511.6, 16.0, 5.4, false],
    [-83.2, -514.8, 15.0, 5.0, false],
    [-64.5, -508.8, 14.5, 4.8, false],
    [-56.5, -509.2, 15.0, 5.0, false],
    [-103.5, -512.5, 14.5, 4.8, false],
    [-110.5, -516.8, 14.0, 4.6, false],
  ];
  for (const [tx, tz, th, sp, mt] of northDeciduous) {
    group.add(buildDeciduousTree(tx, tz, th, sp, getHeight, barkGrayMat, leafBrightMat, leafMidMat, mt));
  }

  // C. Mature Deciduous Trees & Gorge Canopy along South Side (sv_60, sv_120, sv_180, sv_240, sv_300)
  const southDeciduous = [
    [-75.2, -491.6, 17.5, 5.5, true],  // Twin-trunk maple beside utility pole & brown box (sv_60, sv_120)
    [-70.2, -490.8, 16.0, 5.2, false],
    [-64.5, -492.4, 15.0, 4.8, false],
    [-58.0, -493.8, 14.5, 4.6, false],
    [-77.2, -485.0, 13.5, 4.6, false], // Behind east edge of parking pullout
    [-88.2, -484.8, 15.0, 5.2, false], // Behind west side of parking pullout (sv_180, sv_240)
    [-92.8, -486.8, 16.5, 5.5, false],
    [-97.2, -496.8, 16.0, 5.4, false], // Tall shade trees on west grassy lawn (sv_240, sv_300)
    [-102.5, -500.2, 15.5, 5.0, false],
    [-108.5, -503.0, 15.0, 4.8, false],
    [-114.2, -506.2, 14.5, 4.6, false],
  ];
  for (const [tx, tz, th, sp, mt] of southDeciduous) {
    group.add(buildDeciduousTree(tx, tz, th, sp, getHeight, barkGrayMat, leafBrightMat, leafDarkMat, mt));
  }

  // Tall sparse-crowned ash snag right behind the parking pullout (distinctive in sv_120 & sv_180)
  group.add(buildTallSparseTree(-82.8, -484.2, 18.5, getHeight, barkGrayMat, leafBrightMat));

  // D. Small young conical evergreen/hemlock sapling with mulch ring on west grassy strip (sv_240 & sv_300!)
  {
    const sx = -93.8, sz = -496.6;
    const sy = getHeight(sx, sz);
    const mulch = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.14, 12), mulchMat);
    mulch.position.set(sx, sy + 0.05, sz);
    group.add(mulch);

    const sapTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 3.6, 6), barkDarkMat);
    sapTrunk.position.set(sx, sy + 1.5, sz);
    group.add(sapTrunk);

    for (let k = 0; k < 4; k++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.15 - k * 0.22, 1.1, 7),
        k % 2 === 0 ? leafBrightMat : pineMatB
      );
      cone.position.set(sx, sy + 1.25 + k * 0.68, sz);
      cone.castShadow = true;
      group.add(cone);
    }
  }

  // E. Dense roadside hedgerow / understory shrubs (north sidewalk verge & behind south gorge fence)
  const addShrubCluster = (x, z, r, h, mat) => {
    const y = getHeight(x, z);
    const subOffsets = [
      [0, 0, 1.0, 1.0],
      [r * 0.45, r * 0.2, 0.72, 0.78],
      [-r * 0.42, -r * 0.18, 0.68, 0.72],
    ];
    for (const [ox, oz, sr, sh] of subOffsets) {
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(r * sr, 1), mat);
      mesh.scale.set(1.15, (h * sh) / (r * sr), 1.05);
      mesh.position.set(x + ox, y + (h * sh) * 0.38, z + oz);
      mesh.rotation.y = (x + ox) * 0.9 + (z + oz) * 0.4;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  };

  // North roadside dense green hedge/understory (set back past z=-508.8 so south-facing 3rd-person camera is clear!)
  const northShrubs = [
    [-90.8, -509.2, 1.25, 1.15],
    [-88.4, -509.0, 1.35, 1.25],
    [-85.8, -509.2, 1.30, 1.15],
    [-83.2, -509.4, 1.25, 1.10],
    [-80.6, -509.2, 1.30, 1.20],
    [-77.8, -508.8, 1.35, 1.25],
    [-75.2, -508.8, 1.20, 1.10],
    [-67.8, -507.2, 1.30, 1.25],
    [-64.5, -507.3, 1.40, 1.30],
    [-61.0, -507.5, 1.25, 1.15],
  ];
  northShrubs.forEach(([x, z, r, h], idx) =>
    addShrubCluster(x, z, r, h, idx % 2 === 0 ? shrubMatA : shrubMatB)
  );

  // South gorge-rim dense green saplings & shrubs right behind the chain-link fence (sv_120, sv_180, sv_240)
  const southShrubs = [
    [-74.5, -487.8, 2.4, 2.6],
    [-78.0, -485.8, 2.6, 2.8],
    [-81.2, -485.4, 2.5, 2.7],
    [-84.5, -485.2, 2.7, 3.0],
    [-87.8, -485.6, 2.5, 2.8],
    [-91.0, -487.2, 2.4, 2.6],
    [-95.2, -491.5, 2.2, 2.3],
    [-100.5, -497.0, 2.0, 2.0],
    [-105.5, -500.2, 1.9, 1.8],
  ];
  southShrubs.forEach(([x, z, r, h], idx) =>
    addShrubCluster(x, z, r, h, idx % 2 === 0 ? leafBrightMat : shrubMatA)
  );

  return { group };
}
