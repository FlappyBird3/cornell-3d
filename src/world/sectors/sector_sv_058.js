import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Alpha Zeta': {
    wallColor: '#9a4e40',
    trimColor: '#f2efe8',
    roofColor: '#3a3e46',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
    hasDormers: true,
    hasPortico: false,
    stories: 3,
  },
  'Alpha Epsilon Pi': {
    wallColor: '#92473a',
    trimColor: '#dedad0',
    roofColor: '#45484f',
    roofStyle: 'hip',
    windowStyle: 'brick_punched',
    hasDormers: false,
    hasPortico: false,
    stories: 3,
  },
  'Alpha Chi Omega': {
    wallColor: '#c8bda8',
    trimColor: '#f2efe8',
    roofColor: '#40454d',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    hasDormers: false,
    hasPortico: false,
    stories: 3,
  },
};

function makeSeededRandom(seed = 58058) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeConcreteSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c4c1b8';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    g.fillStyle = i % 2 === 0 ? 'rgba(90,88,82,0.08)' : 'rgba(255,255,250,0.08)';
    g.fillRect(x, y, 3, 3);
  }
  g.strokeStyle = 'rgba(72,70,65,0.45)';
  g.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWeatheredPoleTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#5a4a3c');
  grad.addColorStop(0.65, '#6e5e4e');
  grad.addColorStop(0.82, '#8b7b6a');
  grad.addColorStop(1, '#584839');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 256);
  for (let x = 0; x < 64; x += 4) {
    g.fillStyle = x % 8 === 0 ? 'rgba(35,28,22,0.22)' : 'rgba(205,195,180,0.14)';
    g.fillRect(x, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNoParkingSignTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#f2f2ef';
  g.fillRect(0, 0, 128, 192);
  g.strokeStyle = '#b31b1b';
  g.lineWidth = 6;
  g.strokeRect(6, 6, 116, 180);
  g.fillStyle = '#b31b1b';
  g.font = 'bold 28px sans-serif';
  g.textAlign = 'center';
  g.fillText('NO', 64, 48);
  g.font = 'bold 22px sans-serif';
  g.fillText('PARKING', 64, 82);
  g.fillText('HERE TO', 64, 114);
  g.fillText('CORNER', 64, 146);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRibbonStrip(points, width, yOffset, skirtDepth, getHeight, mat, uvScale = 0.25) {
  const n = points.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  const leftPts = [];
  const rightPts = [];
  let accumLen = 0;
  const lens = [0];

  for (let i = 0; i < n; i++) {
    const p = points[i];
    if (i > 0) {
      accumLen += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]);
      lens.push(accumLen);
    }
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(n - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    // Right perpendicular in XZ: (-dz, dx)
    const rx = -dz;
    const rz = dx;
    const hw = width * 0.5;
    leftPts.push([p[0] - rx * hw, p[1] - rz * hw]);
    rightPts.push([p[0] + rx * hw, p[1] + rz * hw]);
  }

  // Top face vertices: 2 per sample (0..2n-1)
  for (let i = 0; i < n; i++) {
    const [lx, lz] = leftPts[i];
    const [rx, rz] = rightPts[i];
    const ly = getHeight(lx, lz) + yOffset;
    const ry = getHeight(rx, rz) + yOffset;
    positions.push(lx, ly, lz);
    uvs.push(0, lens[i] * uvScale);
    positions.push(rx, ry, rz);
    uvs.push(1, lens[i] * uvScale);
  }

  for (let i = 0; i < n - 1; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, c, b, b, c, d);
  }

  // Side skirts sunk into terrain so edges never float on slopes
  if (skirtDepth > 0) {
    const baseL = positions.length / 3;
    for (let i = 0; i < n; i++) {
      const [lx, lz] = leftPts[i];
      const ly = getHeight(lx, lz) + yOffset;
      positions.push(lx, ly, lz);
      uvs.push(0, lens[i] * uvScale);
      positions.push(lx, ly - skirtDepth, lz);
      uvs.push(0.2, lens[i] * uvScale);
    }
    for (let i = 0; i < n - 1; i++) {
      const a = baseL + i * 2;
      const b = baseL + i * 2 + 1;
      const c = baseL + (i + 1) * 2;
      const d = baseL + (i + 1) * 2 + 1;
      indices.push(a, b, c, b, d, c);
    }

    const baseR = positions.length / 3;
    for (let i = 0; i < n; i++) {
      const [rx, rz] = rightPts[i];
      const ry = getHeight(rx, rz) + yOffset;
      positions.push(rx, ry, rz);
      uvs.push(1, lens[i] * uvScale);
      positions.push(rx, ry - skirtDepth, rz);
      uvs.push(0.8, lens[i] * uvScale);
    }
    for (let i = 0; i < n - 1; i++) {
      const a = baseR + i * 2;
      const b = baseR + i * 2 + 1;
      const c = baseR + (i + 1) * 2;
      const d = baseR + (i + 1) * 2 + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

function offsetPolyline(points, offset) {
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(n - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    // Right perpendicular in XZ: (-dz, dx)
    out.push([points[i][0] + (-dz) * offset, points[i][1] + dx * offset]);
  }
  return out;
}

function resampleCurve(rawPts, spacing = 2.6) {
  const vecs = rawPts.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(vecs, false, 'centripetal', 0.5);
  const totalLen = curve.getLength();
  const steps = Math.max(8, Math.round(totalLen / spacing));
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const v = curve.getPoint(i / steps);
    pts.push([v.x, v.z]);
  }
  return pts;
}

export function buildSector(ctx) {
  const { getHeight, nightLights } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_058_highland_ave';
  const rand = makeSeededRandom(58058);

  // Shared materials
  const curbMat = new THREE.MeshStandardMaterial({ color: '#9c9990', roughness: 0.9, metalness: 0.04 });
  const sidewalkTex = makeConcreteSidewalkTexture();
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.88, metalness: 0.03 });
  const vergeGrassMat = new THREE.MeshStandardMaterial({ color: '#3b6829', roughness: 0.94, metalness: 0.0 });
  const embankmentMat = new THREE.MeshStandardMaterial({ color: '#314f23', roughness: 0.96, metalness: 0.0 });
  const leafLitterMat = new THREE.MeshStandardMaterial({ color: '#4c3e2c', roughness: 0.96, metalness: 0.0 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#45484d', roughness: 0.92, metalness: 0.03 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4a3b2e', roughness: 0.94 });
  const pineBarkMat = new THREE.MeshStandardMaterial({ color: '#43352a', roughness: 0.95 });
  const poleMat = new THREE.MeshStandardMaterial({ map: makeWeatheredPoleTexture(), roughness: 0.9 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#5b6169', roughness: 0.45, metalness: 0.65 });
  const wireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.65, metalness: 0.25 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff1d0',
    emissive: new THREE.Color('#ffcb70'),
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#28521f', roughness: 0.88, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#336326', roughness: 0.87, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#3f732c', roughness: 0.86, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#4b8233', roughness: 0.85, flatShading: true }),
  ];
  const pineFoliageMats = [
    new THREE.MeshStandardMaterial({ color: '#1e4223', roughness: 0.9, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#244d28', roughness: 0.9, flatShading: true }),
  ];
  const shrubMats = [
    new THREE.MeshStandardMaterial({ color: '#2b5921', roughness: 0.9, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#386b28', roughness: 0.89, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#457b2f', roughness: 0.88, flatShading: true }),
  ];
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#f4f5ee', roughness: 0.8 });

  // ---------------------------------------------------------------------------
  // 1. HIGHLAND AVENUE CURBS, GRASS VERGES & CONCRETE SIDEWALKS (~40m radius)
  // Centerline from OSM running S -> N/NE through (-164.0, -714.0)
  // Left of S->NE direction = West/NW side; Right = East/SE side
  // ---------------------------------------------------------------------------
  const roadControlPts = [
    [-165.8, -677.5],
    [-167.7, -686.5],
    [-168.6, -695.9],
    [-168.3, -703.0],
    [-166.8, -709.0],
    [-164.0, -714.0],
    [-154.0, -725.4],
    [-144.0, -736.8],
    [-135.5, -746.5],
  ];
  const roadPts = resampleCurve(roadControlPts, 2.4);

  // Road width is 7.0m (half = 3.5m). Place curbs at ±3.68m, grass verge at ±4.45m, sidewalk at ±5.85m
  // Left = West/NW (-offset), Right = East/SE (+offset)
  for (const side of [-1, 1]) {
    const curbPts = offsetPolyline(roadPts, side * 3.68);
    const vergePts = offsetPolyline(roadPts, side * 4.5);
    const walkPts = offsetPolyline(roadPts, side * 5.95);

    group.add(buildRibbonStrip(curbPts, 0.24, 0.24, 1.8, getHeight, curbMat, 0.4));
    group.add(buildRibbonStrip(vergePts, 1.45, 0.14, 1.6, getHeight, vergeGrassMat, 0.3));
    group.add(buildRibbonStrip(walkPts, 1.55, 0.17, 1.8, getHeight, sidewalkMat, 0.55));
  }

  // Asphalt driveway apron on West/SW side crossing the NW sidewalk (visible in sv_240 & sv_300)
  {
    const drivePts = [
      [-170.5, -708.5],
      [-175.5, -706.5],
      [-182.5, -703.8],
      [-190.5, -701.2],
    ];
    group.add(buildRibbonStrip(drivePts, 3.6, 0.19, 1.6, getHeight, asphaltMat, 0.25));
  }

  // ---------------------------------------------------------------------------
  // 2. EAST / SE WOODED EMBANKMENT & LAWN (Angles 60°, 120°, 180°)
  // Steep wooded hillside rising directly behind the SE sidewalk toward east houses
  // ---------------------------------------------------------------------------
  {
    const moundGeo = new THREE.SphereGeometry(1, 14, 10);
    const bankSpots = [
      [-150.2, -714.5, 5.2, 2.5, 6.2, embankmentMat],
      [-146.2, -721.0, 5.5, 2.7, 6.0, embankmentMat],
      [-140.8, -728.0, 5.8, 2.6, 6.2, embankmentMat],
      [-135.5, -734.5, 5.5, 2.3, 5.8, embankmentMat],
      [-153.2, -706.0, 4.8, 2.1, 5.5, embankmentMat],
      [-148.5, -708.0, 4.8, 2.5, 5.2, leafLitterMat],
      [-144.2, -716.0, 4.6, 2.6, 5.0, leafLitterMat],
      [-154.2, -698.5, 4.2, 1.5, 4.6, embankmentMat],
    ];
    for (const [bx, bz, sx, sy, sz, mat] of bankSpots) {
      const m = new THREE.Mesh(moundGeo, mat);
      const y = getHeight(bx, bz);
      m.position.set(bx, y - 0.6, bz);
      m.scale.set(sx, sy, sz);
      m.receiveShadow = true;
      group.add(m);
    }

    // Manicured green lawn curve on SE side south of embankment (sv_180 left)
    const lawnPts = [
      [-159.0, -695.0],
      [-159.5, -688.0],
      [-158.0, -680.5],
    ];
    group.add(buildRibbonStrip(lawnPts, 7.0, 0.08, 1.6, getHeight, vergeGrassMat, 0.2));
  }

  // ---------------------------------------------------------------------------
  // 3. WEATHERED TIMBER UTILITY POLES, OVERHEAD WIRES & STREETLAMPS
  // ---------------------------------------------------------------------------
  const poleDefs = [
    // [id, x, z, height, leanX, leanZ, hasLamp, lampYaw]
    // Positioned cleanly behind the sidewalks (>4m from Highland Ave road & >2m from path centerlines)
    ['W1', -171.2, -717.8, 10.6, 0.018, -0.012, false, 0],
    ['E1', -153.6, -714.4, 10.9, -0.015, 0.01, true, Math.PI * 0.75],
    ['E2', -139.6, -730.2, 10.6, -0.01, 0.01, false, 0],
    ['E3', -160.2, -691.2, 10.6, 0.01, -0.01, true, -Math.PI * 0.45],
    ['W2', -176.8, -692.5, 10.2, 0.012, 0.01, false, 0],
  ];

  const poleTops = {};
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.165, 1, 8);
  const crossArmGeo = new THREE.BoxGeometry(1.9, 0.11, 0.11);
  const insulatorGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.11, 6);

  for (const [id, px, pz, h, leanX, leanZ, hasLamp, lampYaw] of poleDefs) {
    const py = getHeight(px, pz);
    const poleGrp = new THREE.Group();
    poleGrp.position.set(px, py, pz);
    poleGrp.rotation.set(leanZ, 0, leanX);

    // Sink 2.0m into ground
    const shaft = new THREE.Mesh(poleGeo, poleMat);
    shaft.scale.set(1, h + 2.0, 1);
    shaft.position.y = (h - 2.0) * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    poleGrp.add(shaft);

    // Cross-arm near top
    const arm = new THREE.Mesh(crossArmGeo, barkMat);
    arm.position.y = h - 0.55;
    arm.rotation.y = Math.PI * 0.25;
    poleGrp.add(arm);

    for (const off of [-0.75, 0, 0.75]) {
      const ins = new THREE.Mesh(insulatorGeo, steelMat);
      ins.position.set(Math.cos(Math.PI * 0.25) * off, h - 0.45, -Math.sin(Math.PI * 0.25) * off);
      poleGrp.add(ins);
    }

    // Galvanized steel sign/conduit post right beside W1 (prominent in sv_0 & sv_300)
    if (id === 'W1') {
      const conduit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 0.05), steelMat);
      conduit.position.set(-0.22, 0.9, 0.18);
      poleGrp.add(conduit);
    }

    // Cobra-head streetlamp on E1 and E3
    if (hasLamp) {
      const lampGrp = new THREE.Group();
      lampGrp.position.set(0, h - 1.7, 0);
      lampGrp.rotation.y = lampYaw;
      const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.2, 6), steelMat);
      bracket.rotation.z = Math.PI * 0.44;
      bracket.position.set(1.0, 0.22, 0);
      lampGrp.add(bracket);

      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.28), steelMat);
      hood.position.set(2.05, 0.38, 0);
      lampGrp.add(hood);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.22), lampGlowMat);
      bulb.position.set(2.05, 0.30, 0);
      lampGrp.add(bulb);
      if (Array.isArray(nightLights)) {
        nightLights.push(bulb);
      }
      poleGrp.add(lampGrp);
    }

    group.add(poleGrp);
    poleTops[id] = new THREE.Vector3(px, py + h - 0.5, pz);
  }

  // Small "NO PARKING HERE TO CORNER" sign near W2 (behind NW sidewalk, clear of roadway/path)
  {
    const sx = -176.2;
    const sz = -688.8;
    const sy = getHeight(sx, sz);
    const signGrp = new THREE.Group();
    signGrp.position.set(sx, sy, sz);
    signGrp.rotation.y = Math.PI * 0.35;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.6, 0.05), steelMat);
    post.position.y = 0.8; // sunk 1.0m
    signGrp.add(post);
    const plateMat = new THREE.MeshStandardMaterial({ map: makeNoParkingSignTexture(), roughness: 0.5 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.03), plateMat);
    plate.position.y = 2.35;
    signGrp.add(plate);
    group.add(signGrp);
  }

  // Overhead sagging catenary power & telecom cables
  function addWireSpan(pA, pB, yOffset, sag) {
    const a = pA.clone().add(new THREE.Vector3(0, yOffset, 0));
    const b = pB.clone().add(new THREE.Vector3(0, yOffset, 0));
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const tubeGeo = new THREE.TubeGeometry(curve, 12, 0.024, 4, false);
    const wire = new THREE.Mesh(tubeGeo, wireMat);
    group.add(wire);
  }

  const wirePairs = [
    ['E2', 'E1', 0.0, 0.55],
    ['E2', 'E1', -0.45, 0.65],
    ['E2', 'E1', -1.15, 0.8],
    ['E1', 'E3', 0.0, 0.65],
    ['E1', 'E3', -0.48, 0.78],
    ['E1', 'E3', -1.2, 0.92],
    ['E1', 'W1', -0.95, 0.45],
    ['E3', 'W2', -0.95, 0.5],
    ['W1', 'W2', -0.8, 0.75],
  ];
  for (const [a, b, yo, sag] of wirePairs) {
    if (poleTops[a] && poleTops[b]) {
      addWireSpan(poleTops[a], poleTops[b], yo, sag);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. DENSE MATURE DECIDUOUS TREES, TALL EASTERN WHITE PINES & UNDERSTORY
  // ---------------------------------------------------------------------------
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 1, 7);
  const branchGeo = new THREE.CylinderGeometry(0.07, 0.14, 1, 5);
  const canopyGeo = new THREE.DodecahedronGeometry(1, 1);
  const pineConeGeo = new THREE.ConeGeometry(1, 1, 7);

  function addDeciduousTree(x, z, height, canopyR, leanX = 0, leanZ = 0) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = height * 0.58;
    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.scale.set(canopyR * 0.22, trunkH + 2.2, canopyR * 0.22);
    trunk.position.set(leanX * 0.4, (trunkH - 2.2) * 0.5, leanZ * 0.4);
    trunk.rotation.set(leanZ * 0.08, rand() * Math.PI, -leanX * 0.08);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    // 2-3 main limbs reaching into crown
    for (let b = 0; b < 3; b++) {
      const ang = (b / 3) * Math.PI * 2 + rand() * 0.7;
      const br = new THREE.Mesh(branchGeo, barkMat);
      const bLen = canopyR * 0.95;
      br.scale.set(1, bLen, 1);
      br.position.set(
        leanX * 0.7 + Math.cos(ang) * bLen * 0.3,
        trunkH * 0.85 + bLen * 0.25,
        leanZ * 0.7 + Math.sin(ang) * bLen * 0.3
      );
      br.rotation.set(Math.sin(ang) * 0.55, 0, -Math.cos(ang) * 0.55);
      tree.add(br);
    }

    // Layered multi-blob summer foliage crown
    const mat = foliageMats[Math.floor(rand() * foliageMats.length)];
    const crownBaseY = trunkH + canopyR * 0.25;
    const puffs = [
      [0, 0.4, 0, 1.0, 0.78, 1.0],
      [0.62, 0.05, 0.35, 0.74, 0.62, 0.72],
      [-0.58, 0.1, 0.42, 0.72, 0.6, 0.74],
      [0.2, 0.12, -0.64, 0.76, 0.62, 0.7],
      [-0.45, -0.1, -0.45, 0.68, 0.56, 0.68],
    ];
    for (const [ox, oy, oz, sx, sy, sz] of puffs) {
      const puff = new THREE.Mesh(canopyGeo, mat);
      puff.position.set(
        leanX + ox * canopyR,
        crownBaseY + oy * canopyR,
        leanZ + oz * canopyR
      );
      puff.scale.set(sx * canopyR, sy * canopyR, sz * canopyR);
      puff.rotation.set(rand() * 0.4, rand() * Math.PI, rand() * 0.4);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    }

    group.add(tree);
  }

  function addWhitePine(x, z, height, radius) {
    const y = getHeight(x, z);
    const pine = new THREE.Group();
    pine.position.set(x, y, z);

    const trunk = new THREE.Mesh(trunkGeo, pineBarkMat);
    trunk.scale.set(0.95, height * 0.88 + 2.2, 0.95);
    trunk.position.y = (height * 0.88 - 2.2) * 0.5;
    trunk.castShadow = true;
    pine.add(trunk);

    const pMat = pineFoliageMats[Math.floor(rand() * pineFoliageMats.length)];
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const tierY = height * (0.42 + frac * 0.52);
      const tierR = radius * (1.05 - frac * 0.62);
      const tierH = height * (0.22 - frac * 0.04);
      const cone = new THREE.Mesh(pineConeGeo, pMat);
      cone.position.y = tierY;
      cone.scale.set(tierR, tierH, tierR);
      cone.rotation.y = rand() * Math.PI;
      cone.castShadow = true;
      pine.add(cone);
    }
    group.add(pine);
  }

  function addShrubCluster(x, z, radius, height) {
    const y = getHeight(x, z);
    const mat = shrubMats[Math.floor(rand() * shrubMats.length)];
    const lobes = [
      [0, 0, 1.0, 1.0],
      [radius * 0.45, radius * 0.25, 0.72, 0.78],
      [-radius * 0.4, -radius * 0.22, 0.68, 0.72],
    ];
    for (const [ox, oz, rScale, hScale] of lobes) {
      const m = new THREE.Mesh(canopyGeo, mat);
      m.position.set(x + ox, y + height * hScale * 0.28 - 0.4, z + oz);
      m.scale.set(radius * rScale, height * hScale, radius * rScale * (0.85 + rand() * 0.25));
      m.rotation.set(rand() * 0.2, rand() * Math.PI, rand() * 0.2);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // NW / West side mature deciduous trees (leaning slightly SE toward Highland Ave canopy)
  const nwDeciduousTrees = [
    // [x, z, height, canopyR, leanX, leanZ]
    [-172.5, -722.0, 14.5, 4.6, 1.4, 0.8],
    [-166.5, -728.5, 15.0, 4.8, 1.5, 0.9],
    [-160.0, -735.5, 14.2, 4.5, 1.4, 0.8],
    [-153.0, -742.5, 13.8, 4.4, 1.3, 0.7],
    [-146.5, -748.5, 13.5, 4.2, 1.2, 0.6],
    [-175.8, -714.0, 13.8, 4.4, 1.2, 0.4],
    [-178.5, -726.0, 15.2, 4.8, 0.6, 0.3],
    [-184.0, -719.0, 14.5, 4.7, 0.4, 0.2],
    [-171.5, -736.5, 15.0, 4.8, 0.5, 0.4],
    [-177.0, -742.0, 14.0, 4.5, 0.3, 0.3],
    [-181.0, -694.5, 13.6, 4.5, 1.0, -0.3],
    [-180.5, -685.0, 14.2, 4.7, 1.2, -0.2],
    [-188.5, -689.0, 14.8, 4.8, 0.4, 0.0],
    [-193.0, -711.0, 14.5, 4.6, 0.2, 0.2],
    [-192.5, -726.5, 15.0, 4.8, 0.3, 0.3],
  ];
  for (const [tx, tz, th, cr, lx, lz] of nwDeciduousTrees) {
    addDeciduousTree(tx, tz, th, cr, lx, lz);
  }

  // Tall Eastern White Pines on West / SW slope (very prominent in sv_240 & sv_300)
  const westPines = [
    [-179.5, -711.5, 18.5, 3.2],
    [-183.5, -708.0, 19.2, 3.4],
    [-187.0, -714.5, 18.0, 3.1],
    [-179.0, -700.5, 17.8, 3.0],
    [-186.5, -698.5, 19.0, 3.3],
    [-192.5, -703.5, 18.5, 3.2],
    [-190.5, -719.5, 17.5, 3.1],
    [-174.5, -729.5, 17.2, 3.0],
  ];
  for (const [px, pz, ph, pr] of westPines) {
    addWhitePine(px, pz, ph, pr);
  }

  // East / SE hillside mature deciduous canopy (arching over Highland Ave & screening east houses)
  const seDeciduousTrees = [
    [-154.5, -712.5, 14.5, 4.6, -1.4, -0.5],
    [-150.5, -719.5, 15.2, 4.8, -1.5, -0.6],
    [-144.8, -726.0, 14.8, 4.7, -1.4, -0.7],
    [-139.0, -733.0, 14.4, 4.6, -1.3, -0.6],
    [-133.5, -739.5, 13.8, 4.4, -1.2, -0.5],
    [-156.5, -704.0, 14.0, 4.5, -1.3, -0.2],
    [-157.5, -696.5, 13.2, 4.2, -1.0, 0.2],
    // Second row up the east embankment (avoiding building footprints x=[-136.3,-132.3] & x=[-140.9,-114.3])
    [-146.5, -709.5, 15.5, 5.0, -0.6, -0.3],
    [-143.5, -718.5, 15.8, 5.1, -0.5, -0.4],
    [-138.0, -724.5, 15.0, 4.8, -0.4, -0.4],
    [-147.0, -698.5, 14.8, 4.7, -0.5, 0.1],
    [-149.5, -691.5, 13.8, 4.4, -0.3, 0.2],
  ];
  for (const [tx, tz, th, cr, lx, lz] of seDeciduousTrees) {
    addDeciduousTree(tx, tz, th, cr, lx, lz);
  }

  // Dense understory shrubs right behind NW sidewalk (pulled clear of roadway & sidewalk)
  const nwShrubs = [
    [-174.2, -719.2, 2.2, 1.8],
    [-171.8, -723.2, 2.5, 2.1],
    [-167.4, -727.8, 2.4, 1.9],
    [-162.8, -732.8, 2.3, 1.8],
    [-157.8, -738.2, 2.4, 1.9],
    [-152.8, -743.8, 2.2, 1.7],
    [-176.2, -714.8, 2.3, 2.0],
    [-178.0, -720.2, 2.6, 2.2],
    [-178.2, -702.0, 2.4, 2.0],
    [-178.0, -696.5, 2.3, 1.9],
    [-177.8, -691.0, 2.5, 2.1],
    [-177.0, -685.5, 2.4, 2.0],
    [-181.5, -708.5, 2.6, 2.3],
    [-182.5, -715.0, 2.8, 2.4],
  ];
  for (const [sx, sz, sr, sh] of nwShrubs) {
    addShrubCluster(sx, sz, sr, sh);
  }

  // Dense embankment shrubs & saplings behind SE sidewalk (sv_60, sv_120, sv_180)
  const seShrubs = [
    [-154.0, -713.0, 2.2, 1.9],
    [-151.0, -717.0, 2.4, 2.1],
    [-147.2, -721.5, 2.3, 2.0],
    [-143.2, -726.2, 2.2, 1.9],
    [-139.0, -731.2, 2.2, 1.9],
    [-134.8, -736.5, 2.0, 1.7],
    [-155.5, -708.0, 2.1, 1.8],
    [-156.2, -703.0, 2.2, 1.9],
    [-156.8, -698.0, 1.9, 1.6],
    [-149.5, -711.0, 2.5, 2.3],
    [-145.5, -716.0, 2.6, 2.4],
    [-150.5, -704.0, 2.3, 2.1],
  ];
  for (const [sx, sz, sr, sh] of seShrubs) {
    addShrubCluster(sx, sz, sr, sh);
  }

  // Delicate wildflower/grass tufts along the NW verge (sv_0 & sv_300 foreground)
  const flowerGeo = new THREE.DodecahedronGeometry(0.045, 0);
  const tuftGeo = new THREE.ConeGeometry(0.18, 0.32, 5);
  const flowerSpots = [
    [-168.0, -716.8], [-167.5, -717.5], [-166.9, -718.2],
    [-169.1, -714.6], [-169.4, -713.6],
  ];
  for (const [fx, fz] of flowerSpots) {
    const fy = getHeight(fx, fz);
    const tuft = new THREE.Mesh(tuftGeo, vergeGrassMat);
    tuft.position.set(fx, fy + 0.08, fz);
    group.add(tuft);
    for (let k = 0; k < 3; k++) {
      const fl = new THREE.Mesh(flowerGeo, flowerMat);
      fl.position.set(fx + (k - 1) * 0.08, fy + 0.22 + (k % 2) * 0.05, fz + (k % 2 - 0.5) * 0.08);
      group.add(fl);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. PARALLEL-PARKED CARS ALONG NW CURB HEADING NE (sv_0.png & sv_60.png)
  // ---------------------------------------------------------------------------
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#24303c', roughness: 0.18, metalness: 0.45 });
  const headLightMat = new THREE.MeshStandardMaterial({ color: '#f3f1e4', roughness: 0.2 });
  const tailLightMat = new THREE.MeshStandardMaterial({ color: '#b52020', roughness: 0.35 });

  function addParkedCar(x, z, yaw, bodyColor, isSuv = false) {
    const halfTrack = 0.84;
    const halfBase = 1.3;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const wheelY = (lx, lz) => getHeight(x + lx * cosY + lz * sinY, z - lx * sinY + lz * cosY);
    const fl = wheelY(-halfTrack, halfBase);
    const fr = wheelY(halfTrack, halfBase);
    const rl = wheelY(-halfTrack, -halfBase);
    const rr = wheelY(halfTrack, -halfBase);
    const car = new THREE.Group();
    car.position.set(x, (fl + fr + rl + rr) * 0.25 + 0.28, z);
    car.rotation.order = 'YXZ';
    car.rotation.y = yaw;
    car.rotation.x = -Math.atan((fl + fr - rl - rr) / (4 * halfBase));
    car.rotation.z = Math.atan((fr + rr - fl - rl) / (4 * halfTrack));

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.42 });

    // Lower body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 4.25), bodyMat);
    lower.position.y = 0.56;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    // Cabin
    const cabLen = isSuv ? 2.55 : 2.1;
    const cabH = isSuv ? 0.64 : 0.54;
    const cabZ = isSuv ? -0.25 : -0.15;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, cabH, cabLen), bodyMat);
    cabin.position.set(0, 0.87 + cabH * 0.5, cabZ);
    cabin.castShadow = true;
    car.add(cabin);

    // Windows band
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(1.59, cabH * 0.72, cabLen * 0.86), glassMat);
    winBand.position.set(0, 0.87 + cabH * 0.48, cabZ);
    car.add(winBand);

    // 4 wheels
    for (const [wx, wz] of [[-0.84, 1.3], [0.84, 1.3], [-0.84, -1.3], [0.84, -1.3]]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.32, wz);
      car.add(w);
    }

    // Headlights & taillights
    for (const lx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), headLightMat);
      hl.position.set(lx, 0.62, 2.13);
      car.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.15, 0.06), tailLightMat);
      tl.position.set(lx, 0.64, -2.13);
      car.add(tl);
    }

    group.add(car);
  }

  // Road heading from (-164, -714) to (-134.1, -748.1) is dx=+29.9, dz=-34.1 -> atan2(dx, dz)
  // Parked along NW curb (~2.45m left of centerline, facing SW toward camera as in sv_0 & sv_60)
  const roadDirX = 29.9 / Math.hypot(29.9, -34.1); // +0.659
  const roadDirZ = -34.1 / Math.hypot(29.9, -34.1); // -0.752
  // Left perpendicular: (roadDirZ, -roadDirX) = (-0.752, -0.659)
  const nwPerpX = roadDirZ;
  const nwPerpZ = -roadDirX;
  const carYawSW = Math.atan2(-roadDirX, -roadDirZ);

  const parkedCars = [
    [19.5, '#3b423c', false], // dark olive-charcoal sedan (front in sv_0 & sv_60)
    [25.8, '#a6acb3', false], // silver sedan
    [32.0, '#72262b', false], // maroon/red sedan
    [38.2, '#2d3745', true],  // dark slate SUV
  ];
  for (const [distAlong, color, isSuv] of parkedCars) {
    const cx = -164.0 + roadDirX * distAlong + nwPerpX * 2.45;
    const cz = -714.0 + roadDirZ * distAlong + nwPerpZ * 2.45;
    addParkedCar(cx, cz, carYawSW, color, isSuv);
  }

  return { group };
}
