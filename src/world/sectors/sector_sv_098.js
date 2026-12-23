import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Ward Center': {
    wallColor: '#9e5c42',
    trimColor: '#cfc8bc',
    roofColor: '#564d47',
    roofStyle: 'flat_parapet',
    windowStyle: 'windowless',
    stories: 3,
  },
  'Kimball Hall': {
    wallColor: '#8d5848',
    trimColor: '#c9c4ba',
    roofColor: '#52565c',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 4,
  },
  'Martin Y. and Margaret Lee Tang Hall': {
    wallColor: '#8d9399',
    trimColor: '#3a4048',
    roofColor: '#5c6066',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 4,
  },
  'Bard Hall': {
    wallColor: '#b4afa2',
    trimColor: '#4c6d66',
    roofColor: '#52565c',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 4,
  },
};

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5a5d62';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle aggregate speckle & weathered patches
  for (let i = 0; i < 6500; i++) {
    const x = (i * 73) % 512;
    const y = ((i * 197) + Math.floor(i / 7) * 31) % 512;
    const v = 78 + ((i * 29) % 36);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Subtle patched seams like the real Hollister/Ward lot
  ctx.strokeStyle = 'rgba(42, 44, 48, 0.35)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    ctx.beginPath();
    ctx.moveTo((k * 97) % 512, 0);
    ctx.lineTo(((k * 97) + 40) % 512, 240);
    ctx.lineTo(((k * 97) - 18 + 512) % 512, 512);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLlenrocStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6c685e';
  ctx.fillRect(0, 0, 256, 256);

  const tones = ['#8f8776', '#7a7467', '#9b917d', '#6e6a60', '#a69d88'];
  let idx = 0;
  for (let y = 0; y < 256; y += 16) {
    let x = ((y / 16) % 2) * -18;
    while (x < 256) {
      const w = 28 + ((idx * 17) % 26);
      ctx.fillStyle = tones[idx % tones.length];
      ctx.fillRect(x + 1, y + 1, w - 2, 14);
      x += w;
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildTerrainConformingPlane(xMin, xMax, zMin, zMax, segX, segZ, yOff, getHeight, material) {
  const w = xMax - xMin;
  const d = zMax - zMin;
  const cx = (xMin + xMax) * 0.5;
  const cz = (zMin + zMax) * 0.5;
  const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + cx;
    const wz = pos.getZ(i) + cz;
    pos.setY(i, getHeight(wx, wz) + yOff);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, 0, cz);
  mesh.receiveShadow = true;
  return mesh;
}

function buildTree(x, z, height, crownRadius, palette, getHeight, rootSink = 1.8) {
  const g = new THREE.Group();
  const y = getHeight(x, z);
  g.position.set(x, y, z);

  const trunkH = height * 0.44;
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4b3d32', roughness: 0.94 });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.34, trunkH + rootSink, 7),
    trunkMat
  );
  trunk.position.y = (trunkH - rootSink) * 0.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Secondary limbs
  for (let b = 0; b < 3; b++) {
    const ang = (b * Math.PI * 2) / 3 + (x * 0.37);
    const limb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.14, trunkH * 0.55, 5),
      trunkMat
    );
    limb.position.set(Math.cos(ang) * 0.55, trunkH * 0.85, Math.sin(ang) * 0.55);
    limb.rotation.z = -Math.cos(ang) * 0.48;
    limb.rotation.x = Math.sin(ang) * 0.48;
    g.add(limb);
  }

  // Multi-lobe organic deciduous crown
  const lobes = [
    [0, trunkH + crownRadius * 0.58, 0, crownRadius * 0.92],
    [crownRadius * 0.45, trunkH + crownRadius * 0.35, crownRadius * 0.2, crownRadius * 0.72],
    [-crownRadius * 0.44, trunkH + crownRadius * 0.38, -crownRadius * 0.18, crownRadius * 0.74],
    [crownRadius * 0.12, trunkH + crownRadius * 0.32, -crownRadius * 0.45, crownRadius * 0.68],
    [-crownRadius * 0.18, trunkH + crownRadius * 0.3, crownRadius * 0.44, crownRadius * 0.66],
    [0, trunkH + crownRadius * 0.98, 0, crownRadius * 0.62],
  ];
  lobes.forEach(([lx, ly, lz, r], idx) => {
    const col = palette[idx % palette.length];
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.88, flatShading: true });
    const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    mesh.position.set(lx, ly, lz);
    mesh.scale.set(1.06, 0.84, 1.04);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  });

  return g;
}

function buildShrub(x, z, rx, ry, rz, color, getHeight) {
  const y = getHeight(x, z);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true });
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), mat);
  m.scale.set(rx, ry, rz);
  m.position.set(x, y + ry * 0.45, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function buildParkedCar(x, z, rotY, colorHex, isSUV, getHeight) {
  const g = new THREE.Group();
  const y = getHeight(x, z) + 0.30;
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const bodyL = isSUV ? 4.45 : 4.35;
  const bodyW = isSUV ? 1.88 : 1.78;
  const bodyH = isSUV ? 0.82 : 0.64;
  const cabH = isSUV ? 0.72 : 0.56;
  const cabL = isSUV ? 2.65 : 2.15;

  const paintMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.34, metalness: 0.42 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1b222c', roughness: 0.16, metalness: 0.65 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#b6bcc4', roughness: 0.3, metalness: 0.7 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#f3f1dc', roughness: 0.25 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#b82525', roughness: 0.3 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyL), paintMat);
  lower.position.y = 0.34 + bodyH * 0.5;
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.86, cabH, cabL), paintMat);
  cabin.position.set(0, 0.34 + bodyH + cabH * 0.48, isSUV ? -0.15 : -0.1);
  cabin.castShadow = true;
  g.add(cabin);

  const windshields = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.875, cabH * 0.72, cabL * 0.92), glassMat);
  windshields.position.set(0, 0.34 + bodyH + cabH * 0.46, isSUV ? -0.15 : -0.1);
  g.add(windshields);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 8);
  rimGeo.rotateZ(Math.PI / 2);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wx = sx * (bodyW * 0.48);
      const wz = sz * (bodyL * 0.3);
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.33, wz);
      g.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.position.set(wx, 0.33, wz);
      g.add(r);
    }
  }

  // Headlights (+Z) & Taillights (-Z)
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headMat);
    hl.position.set(sx * (bodyW * 0.32), 0.34 + bodyH * 0.62, bodyL * 0.5 + 0.02);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), tailMat);
    tl.position.set(sx * (bodyW * 0.32), 0.34 + bodyH * 0.62, -bodyL * 0.5 - 0.02);
    g.add(tl);
  }

  return g;
}

function buildLampPost(x, z, getHeight, lampMats) {
  const g = new THREE.Group();
  const y = getHeight(x, z);
  g.position.set(x, y, z);

  const { poleMat, headMat, bulbMat, haloMat } = lampMats;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.4, 8), poleMat);
  base.position.y = -0.35;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 6.2, 8), poleMat);
  pole.position.y = 3.1;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.9), headMat);
  arm.position.set(0, 6.18, -0.38);
  g.add(arm);

  const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.58), headMat);
  fixture.position.set(0, 6.14, -0.78);
  g.add(fixture);

  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.44), bulbMat);
  lens.position.set(0, 6.07, -0.78);
  g.add(lens);

  if (haloMat) {
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), haloMat);
    halo.position.set(0, 6.0, -0.78);
    halo.scale.set(1.2, 0.72, 1.2);
    halo.castShadow = false;
    halo.receiveShadow = false;
    g.add(halo);
  }
  return g;
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_098';

  const lampPoleMat = new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: 0.42, metalness: 0.65 });
  const lampHeadMat = new THREE.MeshStandardMaterial({ color: '#3b4046', roughness: 0.45, metalness: 0.55 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: '#fff4d6',
    emissive: '#ffdf9e',
    emissiveIntensity: 0.3,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffdf9e,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lampMats = {
    poleMat: lampPoleMat,
    headMat: lampHeadMat,
    bulbMat: lampBulbMat,
    haloMat: warmHaloMat,
  };

  const concreteMat = new THREE.MeshStandardMaterial({ color: '#aba79e', roughness: 0.88 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#9c9890', roughness: 0.9 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#272c30', roughness: 0.45, metalness: 0.68 });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: '#e5e7eb',
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const grassIslandMat = new THREE.MeshStandardMaterial({ color: '#5c723e', roughness: 0.94 });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: makeLlenrocStoneTexture(),
    roughness: 0.9,
  });

  // =========================================================================
  // 1. WEATHERED ASPHALT PARKING LOT (Hollister Dr / Kimball-Bard-Ward Lot)
  // =========================================================================
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: makeAsphaltTexture(),
    roughness: 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  // Main lot spanning x=[52..106], z=[474.5..508.2]
  const lotMesh = buildTerrainConformingPlane(52, 106, 474.5, 508.2, 24, 16, 0.30, getHeight, asphaltMat);
  group.add(lotMesh);

  // Helper for painted white stall divider stripes conforming to terrain
  const addStripe = (x, z0, z1, width = 0.13) => {
    const stripe = buildTerrainConformingPlane(x - width * 0.5, x + width * 0.5, z0, z1, 1, 3, 0.33, getHeight, stripeMat);
    group.add(stripe);
  };

  // South row parking stalls (along gorge rim, z=503.0..507.6)
  for (let x = 62.5; x <= 101.5; x += 3.25) {
    addStripe(x, 503.0, 507.6);
  }
  // Central-south row parking stalls (south of grassy median, z=492.7..497.2)
  for (let x = 63.5; x <= 95.5; x += 3.2) {
    addStripe(x, 492.7, 497.2);
  }
  // Central-north row parking stalls (north of grassy median, z=483.8..488.3)
  for (let x = 63.5; x <= 95.5; x += 3.2) {
    addStripe(x, 483.8, 488.3);
  }

  // =========================================================================
  // 2. CENTRAL GRASSY MEDIAN ISLAND WITH CONCRETE CURBS & MATURE TREES
  // =========================================================================
  const medianX0 = 62.5;
  const medianX1 = 96.0;
  const medianZ0 = 488.5;
  const medianZ1 = 492.4;

  // Raised grass strip
  const medianGrass = buildTerrainConformingPlane(
    medianX0, medianX1, medianZ0, medianZ1, 12, 2, 0.48, getHeight, grassIslandMat
  );
  group.add(medianGrass);

  // Perimeter concrete curbs (sunk 0.9m below terrain so nothing floats)
  const addCurbSegment = (x0, z0, x1, z1, thickness = 0.24, heightAbove = 0.44) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const y0 = getHeight(x0, z0);
    const y1 = getHeight(x1, z1);
    const my = (y0 + y1) * 0.5;
    const sink = 0.9;
    const totalH = heightAbove + sink;
    const curb = new THREE.Mesh(new THREE.BoxGeometry(len, totalH, thickness), curbMat);
    curb.position.set(mx, my + (heightAbove - sink) * 0.5, mz);
    curb.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);
  };

  addCurbSegment(medianX0, medianZ0, medianX1, medianZ0);
  addCurbSegment(medianX0, medianZ1, medianX1, medianZ1);
  // Rounded end-caps on median
  for (const ex of [medianX0, medianX1]) {
    const ey = getHeight(ex, (medianZ0 + medianZ1) * 0.5);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.98, 1.34, 12), curbMat);
    cap.position.set(ex, ey - 0.23, (medianZ0 + medianZ1) * 0.5);
    cap.receiveShadow = true;
    group.add(cap);
    const capGrass = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.08, 12), grassIslandMat);
    capGrass.position.set(ex, ey + 0.43, (medianZ0 + medianZ1) * 0.5);
    group.add(capGrass);
  }

  // Prominent mature deciduous trees in central median (directly seen in SV 0°, 60°, 300°)
  const earlyFallPalette = ['#5d7a36', '#748a38', '#8c963a', '#4d6a2e', '#a39d3f'];
  const summerGreenPalette = ['#3f662d', '#4c7534', '#5c823b', '#365926'];

  group.add(buildTree(74.2, 490.4, 10.8, 4.1, earlyFallPalette, getHeight, 1.8));
  group.add(buildTree(89.2, 490.4, 11.4, 4.3, earlyFallPalette, getHeight, 1.8));
  group.add(buildTree(63.8, 490.4, 8.6, 3.2, earlyFallPalette, getHeight, 1.8));

  // Small metal sign post on median (seen in SV 0° & 300°)
  const addSignPost = (x, z, faceYaw = 0, w = 0.45, h = 0.6) => {
    const sy = getHeight(x, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), darkMetalMat);
    post.position.set(x, sy + 1.0, z);
    group.add(post);
    const plateMat = new THREE.MeshStandardMaterial({ color: '#eceef0', roughness: 0.5 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), plateMat);
    plate.position.set(x, sy + 2.05, z);
    plate.rotation.y = faceYaw;
    group.add(plate);
  };
  addSignPost(68.2, 490.4, 0.15);

  // =========================================================================
  // 3. PARKED CARS (Matched to SV 0°, 60°, 120°, 180°, 240°, 300°)
  // =========================================================================
  // South row facing south (rotY = 0 means +Z/headlights south)
  const southCars = [
    [99.6, 505.4, -0.05, '#262b30', false],
    [96.3, 505.4, 0.02, '#b6bcc4', false],
    [93.1, 505.4, -0.02, '#e6e8ec', false],
    [89.8, 505.4, 0.03, '#dfe2e6', false],
    [86.5, 505.4, 0.0, '#1e2126', true],
    [83.3, 505.4, -0.02, '#8b929a', true],
    [80.0, 505.4, 0.01, '#23272c', false],
    [76.8, 505.4, -0.03, '#4c7ea3', false],
    [73.5, 505.4, 0.02, '#9c262b', true],
    [70.3, 505.4, -0.02, '#2d3f6b', false],
    [67.0, 505.4, 0.03, '#3c4046', true],
  ];
  for (const [cx, cz, ry, col, suv] of southCars) {
    group.add(buildParkedCar(cx, cz, ry, col, suv, getHeight));
  }

  // Central-south row parked against south side of median (facing north: rotY = Math.PI)
  const midSouthCars = [
    [93.8, 494.7, Math.PI, '#2f3d4d', true],
    [90.6, 494.7, Math.PI, '#aeb4bc', true],
    [84.2, 494.7, Math.PI + 0.04, '#b8ae96', false], // champagne sedan in SV 0° & 60°
    [71.4, 494.7, Math.PI - 0.03, '#222b3a', false], // dark navy sedan in SV 0° & 300°
    [68.2, 494.7, Math.PI, '#25282c', false],
    [65.0, 494.7, Math.PI + 0.03, '#c85a24', true],  // orange crossover in SV 240° & 300°
  ];
  for (const [cx, cz, ry, col, suv] of midSouthCars) {
    group.add(buildParkedCar(cx, cz, ry, col, suv, getHeight));
  }

  // Central-north row parked against north side of median (facing south: rotY = 0)
  const midNorthCars = [
    [93.8, 486.0, 0.02, '#e3e6ea', false],
    [90.4, 486.0, -0.04, '#3d242a', true],  // dark maroon SUV in SV 0° & 60°
    [82.6, 486.0, 0.0, '#96242b', false],   // crimson sedan center of SV 0°
    [75.4, 486.0, 0.04, '#2c2f34', true],   // dark SUV left-center of SV 0°
  ];
  for (const [cx, cz, ry, col, suv] of midNorthCars) {
    group.add(buildParkedCar(cx, cz, ry, col, suv, getHeight));
  }

  // =========================================================================
  // 4. SOUTHERN GORGE RIM CURB, BLACK METAL RAILING, LAMPS & FOREST WALL
  // =========================================================================
  // Continuous gorge rim concrete curb (x=52..106, z=508.2)
  addCurbSegment(52, 508.2, 106, 508.2, 0.34, 0.42);

  // Dark tubular steel safety railing along Cascadilla Gorge rim (z=508.6, x=52..105)
  const railZ = 508.65;
  const railStep = 2.65;
  for (let x = 52; x <= 105; x += railStep) {
    const ry = getHeight(x, railZ);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.3, 0.07), darkMetalMat);
    post.position.set(x, ry + 0.25, railZ);
    post.castShadow = true;
    group.add(post);

    if (x + railStep <= 105.1) {
      const ny = getHeight(x + railStep, railZ);
      const my = (ry + ny) * 0.5;
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(railStep + 0.05, 0.06, 0.06), darkMetalMat);
      topRail.position.set(x + railStep * 0.5, my + 1.35, railZ);
      group.add(topRail);

      const midRail = new THREE.Mesh(new THREE.BoxGeometry(railStep + 0.05, 0.045, 0.045), darkMetalMat);
      midRail.position.set(x + railStep * 0.5, my + 0.68, railZ);
      group.add(midRail);
    }
  }

  // Campus light poles & parking signs along the gorge rim (SV 120°, 180°, 240°)
  group.add(buildLampPost(63.5, 508.8, getHeight, lampMats));
  group.add(buildLampPost(82.0, 508.8, getHeight, lampMats));
  group.add(buildLampPost(98.5, 508.8, getHeight, lampMats));
  addSignPost(74.0, 508.5, Math.PI);
  addSignPost(94.5, 508.5, Math.PI);

  // East-end Cascadilla Gorge Trailhead picnic table & bike rack (SV 120°, 180°)
  {
    const tx = 104.2, tz = 510.2;
    const ty = getHeight(tx, tz);
    const woodMat = new THREE.MeshStandardMaterial({ color: '#8a6b4e', roughness: 0.9 });
    const tableGroup = new THREE.Group();
    tableGroup.position.set(tx, ty + 0.1, tz);
    tableGroup.rotation.y = 0.25;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.8), woodMat);
    top.position.y = 0.78;
    tableGroup.add(top);
    for (const sz of [-0.62, 0.62]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.07, 0.32), woodMat);
      bench.position.set(0, 0.44, sz);
      tableGroup.add(bench);
    }
    for (const sx of [-0.65, 0.65]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.3, 1.3), woodMat);
      leg.position.set(sx, 0.15, 0);
      tableGroup.add(leg);
    }
    group.add(tableGroup);

    // Bike rack loops near trailhead
    for (let i = 0; i < 4; i++) {
      const bx = 101.8 + i * 0.65;
      const bz = 509.2;
      const by = getHeight(bx, bz);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 12, Math.PI), darkMetalMat);
      hoop.position.set(bx, by + 0.55, bz);
      group.add(hoop);
    }
  }

  // Dense Cascadilla Gorge Forest Wall screening the gorge drop-off (z=510.5..524, x=45..116)
  const gorgeTrees = [
    [47, 511.8, 14.5, 4.8], [52, 513.5, 16.0, 5.2], [57, 511.6, 13.5, 4.5],
    [62, 514.2, 16.5, 5.4], [67, 511.5, 14.0, 4.6], [72, 513.8, 17.0, 5.5],
    [77, 511.6, 13.8, 4.5], [82, 514.5, 16.2, 5.2], [87, 511.8, 15.0, 4.9],
    [92, 513.6, 16.8, 5.3], [97, 511.8, 14.2, 4.6], [102, 514.5, 15.8, 5.0],
    [107, 512.5, 14.5, 4.7], [112, 515.0, 15.2, 4.9],
    // Second deeper row down the gorge slope for full canopy screen
    [50, 519.5, 18.0, 5.6], [59, 520.0, 17.5, 5.5], [69, 519.8, 18.2, 5.8],
    [79, 520.2, 17.8, 5.6], [89, 519.5, 18.5, 5.8], [99, 520.0, 17.5, 5.5],
    [109, 520.5, 17.0, 5.4],
  ];
  gorgeTrees.forEach(([tx, tz, th, cr], idx) => {
    const pal = idx % 3 === 0 ? earlyFallPalette : summerGreenPalette;
    group.add(buildTree(tx, tz, th, cr, pal, getHeight, 2.5));
  });

  // Understory gorge edge shrubs right behind the railing (z=509.6..512.0)
  for (let x = 48; x <= 112; x += 4.0) {
    const sz = 509.8 + ((x * 13) % 15) * 0.1;
    const col = x % 8 === 0 ? '#4d6f30' : '#3a5926';
    group.add(buildShrub(x, sz, 2.4, 1.9, 1.8, col, getHeight));
  }

  // =========================================================================
  // 5. WARD CENTER HILLSIDE RETAINING WALL, CONCRETE STAIRS, HANDRAILS & PODIUM
  //    (Directly matched to SV 60° and SV 120°)
  // =========================================================================
  // Lower Llenroc stone retaining wall along east end of lot (x=106.5..112.2, z=492..507.5)
  {
    const wallPts = [
      [106.5, 492.5, 108.5, 498.5, 2.3],
      [108.5, 498.5, 111.0, 506.8, 2.6],
    ];
    for (const [x0, z0, x1, z1, h] of wallPts) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const my = getHeight(mx, mz);
      const sink = 2.0;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(len, h + sink, 0.85), stoneMat);
      wall.position.set(mx, my + (h - sink) * 0.5, mz);
      wall.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.12, 0.18, 0.98), concreteMat);
      cap.position.set(mx, my + h + 0.06, mz);
      cap.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      group.add(cap);
    }

    // Exterior concrete stairs climbing up from lot toward Ward Center (x=105.5..109.2, z=492.0..497.0)
    const stairGroup = new THREE.Group();
    const stepCount = 11;
    for (let i = 0; i < stepCount; i++) {
      const t = i / (stepCount - 1);
      const sx = 105.8 + t * 3.4;
      const sz = 496.5 - t * 4.2;
      const sy = getHeight(sx, sz) + 0.25 + i * 0.21;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.36 + 1.4, 0.42), concreteMat);
      step.position.set(sx, sy - 0.7, sz);
      step.rotation.y = -0.68;
      step.castShadow = true;
      step.receiveShadow = true;
      stairGroup.add(step);
    }
    // Black metal stair handrails
    for (const side of [-0.9, 0.9]) {
      const x0 = 105.8 + side * 0.78;
      const z0 = 496.5 + side * 0.62;
      const x1 = 109.2 + side * 0.78;
      const z1 = 492.3 + side * 0.62;
      const y0 = getHeight(x0, z0) + 1.18;
      const y1 = getHeight(x1, z1) + 3.25;
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
      const railLen = Math.hypot(dx, dy, dz);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, railLen, 6), darkMetalMat);
      rail.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
      rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
      stairGroup.add(rail);

      for (const f of [0, 0.5, 1]) {
        const px = x0 + dx * f;
        const pz = z0 + dz * f;
        const py = y0 + dy * f;
        const stPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), darkMetalMat);
        stPost.position.set(px, py - 0.52, pz);
        stairGroup.add(stPost);
      }
    }
    group.add(stairGroup);

    // Lamp post & sign at foot of Ward Center stairs (seen in SV 60° & 120°)
    group.add(buildLampPost(105.2, 495.8, getHeight, lampMats));
    addSignPost(105.0, 496.6, -Math.PI * 0.5);

    // Ward Center coursed Llenroc stone lower podium & white-framed horizontal ribbon windows
    // (wrapping west face x=112.1..114.2, z=501.8..516.8)
    const podY = getHeight(112.7, 509.0);
    const podium = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6.2, 15.2), stoneMat);
    podium.position.set(113.0, podY + 1.0, 509.3);
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    // White-framed clerestory/ribbon window band on Ward Center west podium (SV 60° & 120°)
    const winFrameMat = new THREE.MeshStandardMaterial({ color: '#e8e6e0', roughness: 0.4 });
    const winGlassMat = new THREE.MeshStandardMaterial({ color: '#263442', roughness: 0.18, metalness: 0.5 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.55, 8.8), winFrameMat);
    frame.position.set(111.72, podY + 3.05, 505.8);
    group.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.25, 8.3), winGlassMat);
    glass.position.set(111.7, podY + 3.05, 505.8);
    group.add(glass);

    // Lush hillside shrubs & ornamental trees along Ward Center retaining wall (SV 60°, 120°)
    const hillShrubs = [
      [107.8, 499.5, 2.2, 1.7, 2.1, '#4c6d31'],
      [109.2, 502.8, 2.5, 2.1, 2.4, '#3f622a'],
      [110.5, 506.0, 2.8, 2.4, 2.5, '#547335'],
      [108.5, 491.5, 2.4, 2.0, 2.2, '#4a6b2f'],
      [105.5, 488.5, 2.6, 2.2, 2.4, '#5a7836'],
    ];
    for (const [sx, sz, rx, ry, rz, col] of hillShrubs) {
      group.add(buildShrub(sx, sz, rx, ry, rz, col, getHeight));
    }
    group.add(buildTree(104.5, 484.5, 11.5, 4.0, earlyFallPalette, getHeight, 1.8));
    group.add(buildTree(109.5, 487.5, 12.2, 4.2, summerGreenPalette, getHeight, 1.8));
  }

  // =========================================================================
  // 6. NORTH BUILDING EDGES (Tang Hall / Kimball Hall / Bard Hall Service Details)
  // =========================================================================
  // Kimball Hall south utility enclosure + yellow steel safety bollards (SV 0° & 60°)
  {
    const ux = 96.5, uz = 471.4;
    const uy = getHeight(ux, uz);
    const utilMat = new THREE.MeshStandardMaterial({ color: '#4c5258', roughness: 0.72, metalness: 0.35 });
    const utilBox = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 2.2), utilMat);
    utilBox.position.set(ux, uy + 0.85, uz);
    utilBox.castShadow = true;
    utilBox.receiveShadow = true;
    group.add(utilBox);

    const bollardMat = new THREE.MeshStandardMaterial({ color: '#e6b800', roughness: 0.45, metalness: 0.25 });
    for (let i = 0; i < 6; i++) {
      const bx = 94.0 + i * 1.05;
      const bz = 472.8;
      const by = getHeight(bx, bz);
      const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.25, 8), bollardMat);
      bol.position.set(bx, by + 0.55, bz);
      bol.castShadow = true;
      group.add(bol);
    }

    // Stacked blue conduit pipes near south bay (distinctive detail in SV 0° & 60°)
    const pipeMat = new THREE.MeshStandardMaterial({ color: '#2b78b8', roughness: 0.48 });
    for (let r = 0; r < 3; r++) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.6, 8), pipeMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(88.2, getHeight(88.2, 474.6) + 0.42 + r * 0.26, 474.6 + (r % 2) * 0.18);
      group.add(pipe);
    }
  }

  // Concrete sidewalk/curb apron along north edge of lot (x=54..104, z=472..474.8)
  addCurbSegment(54, 474.6, 104, 474.6, 0.28, 0.42);

  // West-end framing trees along Bard Hall / Hollister Drive edge (SV 240° & 300°)
  group.add(buildTree(56.5, 485.8, 10.5, 3.8, earlyFallPalette, getHeight, 1.8));
  group.add(buildTree(54.5, 495.5, 11.2, 4.0, summerGreenPalette, getHeight, 1.8));
  group.add(buildShrub(56.0, 484.2, 2.2, 1.5, 1.9, '#4c6d31', getHeight));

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
        lampBulbMat.emissiveIntensity += (glowTarget - lampBulbMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
