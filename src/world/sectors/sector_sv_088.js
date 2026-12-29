import * as THREE from 'three';

// Street View Point 088 — Heights Court (Cornell Heights Historic District)
// Local coords: (x = 30.7, z = -786.2), GPS: (42.455063, -76.484227)
// All geometry anchored via ctx.getHeight(x, z) with deep foundations so nothing floats.

export const BUILDING_OVERRIDES = {
  'Mott House of Christian Union': {
    wallColor: '#edeae2',
    trimColor: '#f7f5f0',
    roofColor: '#3f434a',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: true,
  },
  'Alpha Gamma Rho Fraternity': {
    wallColor: '#96463a',
    trimColor: '#edeae2',
    roofColor: '#3b3e44',
    roofStyle: 'hip',
    windowStyle: 'brick_punched',
  },
};

function makeStreetSignTex(text, bg = '#166534', fg = '#ffffff', w = 256, h = 64) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = fg;
  g.lineWidth = 4;
  g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = fg;
  g.font = `700 ${Math.round(h * 0.44)}px "JetBrains Mono", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStopSignTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#c81e1e';
  g.beginPath();
  const r = 58;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = 64 + Math.cos(a) * r;
    const py = 64 + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = '#ffffff';
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = '#ffffff';
  g.font = '700 32px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('STOP', 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Heights Court road centerline: runs from Wyckoff Ave (61.2, -787.6) to (-30.4, -783.5)
function heightsCtZ(x) {
  return -787.6 + (x - 61.2) * -0.04476;
}

const SV088_RIBBONS = [
  { w: 7, yOff: 0.28, pts: [[61.2, -787.6], [-30.39, -783.49]] },
  { w: 7, yOff: 0.28, pts: [[65.29, -737.21], [61.2, -787.6]] },
  { w: 7, yOff: 0.28, pts: [[61.2, -787.6], [60.13, -793.04], [58.4, -798.49], [56.18, -803.49], [53.47, -808.49]] },
  { w: 2.4, yOff: 0.2, pts: [[-56.77, -778.83], [54.98, -783.24], [56.59, -781.96]] },
  { w: 2.4, yOff: 0.2, pts: [[58.87, -749.02], [56.59, -781.96]] },
];

function makeSurfaceSampler(getHeight, ribbons) {
  return function sampleSurface(x, z) {
    let best = getHeight(x, z);
    // Residential asphalt driveway patch (x=34.65..37.75, z=-805..-790) sits at getHeight + 0.06
    if (x >= 34.6 && x <= 37.8 && z >= -806 && z <= -790) {
      best = Math.max(best, getHeight(x, z) + 0.06);
    }
    for (let r = 0; r < ribbons.length; r++) {
      const rib = ribbons[r];
      const pts = rib.pts;
      const halfW = rib.w * 0.5;
      const yOff = rib.yOff;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], az = pts[i][1];
        const bx = pts[i + 1][0], bz = pts[i + 1][1];
        const dx = bx - ax, dz = bz - az;
        const totalLen = Math.hypot(dx, dz);
        if (totalLen < 0.4) continue;
        const t = ((x - ax) * dx + (z - az) * dz) / (totalLen * totalLen);
        if (t < -0.001 || t > 1.001) continue;
        const tc = t < 0 ? 0 : (t > 1 ? 1 : t);
        const px = ax + dx * tc;
        const pz = az + dz * tc;
        if (Math.hypot(x - px, z - pz) > halfW + 0.02) continue;
        const segs = Math.max(1, Math.ceil(totalLen / 6.0));
        const ux = -dz / totalLen;
        const uz = dx / totalLen;
        const nx = ux * halfW;
        const nz = uz * halfW;
        const f = tc * segs;
        const s = Math.min(segs - 1, Math.floor(f));
        const localT = f - s;
        const t0 = s / segs;
        const t1 = (s + 1) / segs;
        const x0 = ax + dx * t0, z0 = az + dz * t0;
        const x1 = ax + dx * t1, z1 = az + dz * t1;
        const y0 = Math.max(getHeight(x0, z0), getHeight(x0 - nx, z0 - nz), getHeight(x0 + nx, z0 + nz)) + yOff;
        const y1 = Math.max(getHeight(x1, z1), getHeight(x1 - nx, z1 - nz), getHeight(x1 + nx, z1 + nz)) + yOff;
        const y = y0 + (y1 - y0) * localT;
        if (y > best) best = y;
      }
    }
    return best;
  };
}

function seatFourWheelGroup(car, x, z, yaw, halfTrack, halfWB, sampleSurface, tyreBottomY = 0) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const wPt = (lx, lz) => {
    const wx = x + lx * c + lz * s;
    const wz = z - lx * s + lz * c;
    return [wx, sampleSurface(wx, wz), wz];
  };
  const fl = wPt(-halfTrack, halfWB);
  const fr = wPt(halfTrack, halfWB);
  const rl = wPt(-halfTrack, -halfWB);
  const rr = wPt(halfTrack, -halfWB);

  const zAxis = new THREE.Vector3(
    (fl[0] + fr[0] - rl[0] - rr[0]) * 0.5,
    (fl[1] + fr[1] - rl[1] - rr[1]) * 0.5,
    (fl[2] + fr[2] - rl[2] - rr[2]) * 0.5
  ).normalize();
  const xRaw = new THREE.Vector3(
    (fr[0] + rr[0] - fl[0] - rl[0]) * 0.5,
    (fr[1] + rr[1] - fl[1] - rl[1]) * 0.5,
    (fr[2] + rr[2] - fl[2] - rl[2]) * 0.5
  ).normalize();
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xRaw).normalize();
  if (yAxis.y < 0) yAxis.negate();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();

  const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  car.quaternion.setFromRotationMatrix(basis);

  const locals = [
    new THREE.Vector3(-halfTrack, tyreBottomY, halfWB),
    new THREE.Vector3(halfTrack, tyreBottomY, halfWB),
    new THREE.Vector3(-halfTrack, tyreBottomY, -halfWB),
    new THREE.Vector3(halfTrack, tyreBottomY, -halfWB),
  ];
  const surfs = [fl[1], fr[1], rl[1], rr[1]];
  let ySum = 0;
  for (let i = 0; i < 4; i++) {
    locals[i].applyQuaternion(car.quaternion);
    ySum += surfs[i] - locals[i].y;
  }
  car.position.set(x, ySum * 0.25, z);
}

export function buildSector(ctx) {
  const { getHeight, nightLights } = ctx;
  const sampleSurface = makeSurfaceSampler(getHeight, SV088_RIBBONS);
  const group = new THREE.Group();
  group.name = 'sector_sv_088_heights_court';

  // Shared materials matching Cornell Heights Historic District palette
  const mats = {
    concrete: new THREE.MeshStandardMaterial({ color: '#b8b4aa', roughness: 0.9 }),
    curb: new THREE.MeshStandardMaterial({ color: '#c4c0b6', roughness: 0.88 }),
    asphalt: new THREE.MeshStandardMaterial({ color: '#45484e', roughness: 0.92 }),
    stone: new THREE.MeshStandardMaterial({ color: '#837f76', roughness: 0.9 }),
    brick: new THREE.MeshStandardMaterial({ color: '#8f4739', roughness: 0.88 }),
    whiteWood: new THREE.MeshStandardMaterial({ color: '#f1eee6', roughness: 0.72 }),
    creamWood: new THREE.MeshStandardMaterial({ color: '#e6dec8', roughness: 0.76 }),
    sageTrim: new THREE.MeshStandardMaterial({ color: '#5f6b57', roughness: 0.8 }),
    ochreTrim: new THREE.MeshStandardMaterial({ color: '#b59d5e', roughness: 0.78 }),
    darkTrim: new THREE.MeshStandardMaterial({ color: '#3b332c', roughness: 0.75 }),
    porchDeck: new THREE.MeshStandardMaterial({ color: '#6b5e51', roughness: 0.85 }),
    roofSlate: new THREE.MeshStandardMaterial({ color: '#41464d', roughness: 0.82 }),
    woodPole: new THREE.MeshStandardMaterial({ color: '#6e5842', roughness: 0.92 }),
    splitRail: new THREE.MeshStandardMaterial({ color: '#6c563f', roughness: 0.9 }),
    metalPost: new THREE.MeshStandardMaterial({ color: '#7d838a', roughness: 0.45, metalness: 0.65 }),
    darkIron: new THREE.MeshStandardMaterial({ color: '#22252a', roughness: 0.45, metalness: 0.7 }),
    wire: new THREE.MeshStandardMaterial({ color: '#1a1c20', roughness: 0.6 }),
    guyYellow: new THREE.MeshStandardMaterial({ color: '#e5b822', roughness: 0.5 }),
    hydrantRed: new THREE.MeshStandardMaterial({ color: '#b92b27', roughness: 0.45, metalness: 0.25 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#594230', roughness: 0.92 }),
    mulch: new THREE.MeshStandardMaterial({ color: '#4b3828', roughness: 0.95 }),
    spruceDark: new THREE.MeshStandardMaterial({ color: '#26462b', roughness: 0.88 }),
    spruceMid: new THREE.MeshStandardMaterial({ color: '#2f5633', roughness: 0.86 }),
    leafBright: new THREE.MeshStandardMaterial({ color: '#4d8236', roughness: 0.82 }),
    leafDeep: new THREE.MeshStandardMaterial({ color: '#376828', roughness: 0.84 }),
    leafSpring: new THREE.MeshStandardMaterial({ color: '#63963c', roughness: 0.8 }),
    mapleRed: new THREE.MeshStandardMaterial({ color: '#7a2c24', roughness: 0.82 }),
    hedge: new THREE.MeshStandardMaterial({ color: '#3a662b', roughness: 0.88 }),
    rhodoBloom: new THREE.MeshStandardMaterial({ color: '#9c5aa8', roughness: 0.78 }),
    windowGlass: new THREE.MeshStandardMaterial({ color: '#1c2d3a', roughness: 0.16, metalness: 0.28 }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: '#fff4d8',
      emissive: new THREE.Color('#ffcf7a'),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
    tire: new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9, metalness: 0.05 }),
    carGlass: new THREE.MeshStandardMaterial({ color: '#1a2c38', roughness: 0.15, metalness: 0.28 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#cfd4da', roughness: 0.25, metalness: 0.8 }),
    headlight: new THREE.MeshStandardMaterial({ color: '#f7f5e8', emissive: '#fff4d2', emissiveIntensity: 0.35 }),
    taillight: new THREE.MeshStandardMaterial({ color: '#a81c1c', emissive: '#8a1414', emissiveIntensity: 0.3 }),
  };

  function addBox(w, h, d, mat, x, y, z, ry = 0, parent = group) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ---------------------------------------------------------------------------
  // 1. HEIGHTS COURT CONCRETE CURBS & SIDEWALKS (North & South edges, x=-12..55)
  // ---------------------------------------------------------------------------
  {
    const segLen = 4.2;
    for (let x = -12; x <= 53; x += segLen) {
      const xc = x + segLen * 0.5;
      const zc = heightsCtZ(xc);
      const yaw = Math.atan(0.04476); // aligns with road tangent

      // North curb + sidewalk (top at surface + 0.12 for curb, +0.04 for walk)
      const nCurbZ = zc - 3.65;
      const nCurbY = sampleSurface(xc, nCurbZ);
      addBox(segLen + 0.08, 0.72, 0.26, mats.curb, xc, nCurbY + 0.12 - 0.36, nCurbZ, yaw);

      const nWalkZ = zc - 5.35;
      const nWalkY = sampleSurface(xc, nWalkZ);
      addBox(segLen + 0.08, 0.6, 1.45, mats.concrete, xc, nWalkY + 0.04 - 0.3, nWalkZ, yaw);

      // South curb raised onto real road/path surface (south sidewalk already drawn by OSM path)
      const sCurbZ = zc + 3.65;
      const sCurbY = sampleSurface(xc, sCurbZ);
      addBox(segLen + 0.08, 0.72, 0.26, mats.curb, xc, sCurbY + 0.12 - 0.36, sCurbZ, yaw);
    }

    // Wyckoff Ave west-side north sidewalk return (south return already drawn by OSM path)
    const wyckoffNorthX = (z) => 61.2 + (z - (-787.6)) * 0.34;
    for (let dz = -14; dz <= -4.5; dz += 3.5) {
      const sz = -787.4 + dz;
      const sx = wyckoffNorthX(sz) - 4.45;
      const sy = sampleSurface(sx, sz);
      addBox(1.45, 0.65, 3.6, mats.concrete, sx, sy + 0.04 - 0.325, sz, -0.32);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. HISTORIC RESIDENTIAL FRONT PORCHES, PORTICOS, STEPS & WALKWAYS
  //    Transforms the bare OSM building boxes flanking Heights Court into
  //    authentic Cornell Heights houses with porches, railings, trim & walkways.
  // ---------------------------------------------------------------------------
  function buildHousePorch({
    x,
    zFront,
    facingDir, // +1 faces south (+z, north-side houses), -1 faces north (-z, south-side houses)
    width = 6.8,
    depth = 3.0,
    trimMat = mats.whiteWood,
    colMat = mats.whiteWood,
    roofMat = mats.roofSlate,
    addChimney = false,
    chimneyOffset = [0, 0],
    walkToZ = null,
  }) {
    const pGroup = new THREE.Group();
    const cz = zFront + facingDir * (depth * 0.5);
    const groundY = getHeight(x, cz);
    const deckY = groundY + 1.15;

    // Deep stone foundation plinth sunk 2.2m below terrain and tucked into facade
    const plinthH = 3.35;
    addBox(width + 0.2, plinthH, depth + 0.65, mats.stone, x, deckY - plinthH * 0.5, cz - facingDir * 0.22, 0, pGroup);

    // Timber porch deck slab
    addBox(width + 0.35, 0.18, depth + 0.75, mats.porchDeck, x, deckY + 0.09, cz - facingDir * 0.22, 0, pGroup);

    // Porch columns along the front edge — always clear of the center stair opening
    const frontZ = zFront + facingDir * (depth - 0.18);
    const colH = 2.85;
    const stairHalf = 0.92;
    const colOffsets = width >= 7.2
      ? [-width * 0.46, -(stairHalf + 0.14), stairHalf + 0.14, width * 0.46]
      : [-width * 0.46, -(stairHalf + 0.12), stairHalf + 0.12, width * 0.46];
    for (const dx of colOffsets) {
      const cx = x + dx;
      // Stone pedestal pier
      addBox(0.4, 0.85, 0.4, mats.stone, cx, deckY + 0.48, frontZ, 0, pGroup);
      // Square wood column
      addBox(0.22, colH - 0.65, 0.22, colMat, cx, deckY + 0.85 + (colH - 0.65) * 0.5, frontZ, 0, pGroup);
      // Column capital
      addBox(0.34, 0.14, 0.34, trimMat, cx, deckY + colH + 0.12, frontZ, 0, pGroup);
    }

    // Porch railings (leaving center stair opening clear)
    const railY = deckY + 0.92;
    const sideLen = Math.max(0.6, width * 0.46 - stairHalf);
    for (const s of [-1, 1]) {
      const rx = x + s * (stairHalf + sideLen * 0.5);
      addBox(sideLen, 0.09, 0.11, trimMat, rx, railY, frontZ, 0, pGroup);
      addBox(sideLen, 0.07, 0.09, trimMat, rx, deckY + 0.28, frontZ, 0, pGroup);
      // Balusters
      const nBal = Math.max(2, Math.floor(sideLen / 0.38));
      for (let b = 0; b < nBal; b++) {
        const bx = x + s * (stairHalf + 0.2 + (b / Math.max(1, nBal - 1)) * (sideLen - 0.4));
        addBox(0.06, 0.62, 0.06, trimMat, bx, deckY + 0.58, frontZ, 0, pGroup);
      }
      // Side return railing
      const sideX = x + s * (width * 0.46);
      addBox(0.1, 0.09, depth - 0.3, trimMat, sideX, railY, cz, 0, pGroup);
      addBox(0.08, 0.07, depth - 0.3, trimMat, sideX, deckY + 0.28, cz, 0, pGroup);
    }

    // Fascia beam & sloped shingled porch roof (tucked 0.45m into house wall so zero gap)
    const beamY = deckY + colH + 0.24;
    const roofCz = cz - facingDir * 0.22;
    addBox(width + 0.5, 0.26, depth + 0.95, trimMat, x, beamY, roofCz, 0, pGroup);
    const roofMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.7, 0.22, depth + 1.2),
      roofMat,
    );
    roofMesh.position.set(x, beamY + 0.38, roofCz);
    roofMesh.rotation.x = facingDir * 0.18;
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    pGroup.add(roofMesh);

    // Gable pediment accent over entry stairs
    const pedGeo = new THREE.ConeGeometry(1.45, 0.85, 3);
    const ped = new THREE.Mesh(pedGeo, trimMat);
    ped.position.set(x, beamY + 0.72, frontZ + facingDir * 0.12);
    ped.rotation.y = facingDir > 0 ? 0 : Math.PI;
    ped.scale.set(1.1, 1.0, 0.35);
    ped.castShadow = true;
    pGroup.add(ped);

    // Entry door frame against the house facade
    addBox(1.25, 2.35, 0.18, mats.darkTrim, x, deckY + 1.25, zFront + facingDir * 0.08, 0, pGroup);
    addBox(0.92, 2.15, 0.22, mats.woodPole, x, deckY + 1.18, zFront + facingDir * 0.1, 0, pGroup);
    // Warm porch lantern
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mats.lampGlow);
    lantern.position.set(x + 0.9, deckY + 2.15, zFront + facingDir * 0.28);
    pGroup.add(lantern);
    if (nightLights) nightLights.push(lantern);

    // Concrete front steps descending to front lawn
    const numSteps = 5;
    for (let i = 0; i < numSteps; i++) {
      const stepZ = frontZ + facingDir * (0.35 + i * 0.34);
      const stepTop = deckY - (i + 1) * 0.22;
      const stepH = 1.4;
      addBox(1.75, stepH, 0.38, mats.concrete, x, stepTop - stepH * 0.5, stepZ, 0, pGroup);
    }
    // Concrete cheek walls beside steps
    for (const s of [-1, 1]) {
      const cheekZ = frontZ + facingDir * 1.05;
      addBox(0.18, 1.5, 1.75, mats.concrete, x + s * 0.96, deckY - 0.72, cheekZ, 0, pGroup);
    }

    // Front-yard concrete walkway from steps to sidewalk
    if (walkToZ !== null) {
      const startZ = frontZ + facingDir * 1.85;
      const dist = Math.abs(walkToZ - startZ);
      const stepsN = Math.max(2, Math.ceil(dist / 1.5));
      for (let i = 0; i < stepsN; i++) {
        const t = (i + 0.5) / stepsN;
        const wz = startZ + (walkToZ - startZ) * t;
        const wy = getHeight(x, wz);
        addBox(1.35, 0.55, dist / stepsN + 0.1, mats.concrete, x, wy - 0.22, wz, 0, pGroup);
      }
    }

    // Optional brick chimney rising on house flank
    if (addChimney) {
      const chX = x + chimneyOffset[0];
      const chZ = zFront + chimneyOffset[1];
      const chY = getHeight(chX, chZ);
      addBox(1.15, 15.2, 0.85, mats.brick, chX, chY + 6.4, chZ, 0, pGroup);
      addBox(1.35, 0.24, 1.05, mats.stone, chX, chY + 14.05, chZ, 0, pGroup);
    }

    // Foundation shrubs flanking porch
    for (const s of [-1, 1]) {
      const shX = x + s * (width * 0.36);
      const shZ = frontZ + facingDir * 0.85;
      const shY = getHeight(shX, shZ);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), mats.hedge);
      bush.position.set(shX, shY + 0.45, shZ);
      bush.scale.set(1.2, 0.85, 1.0);
      bush.castShadow = true;
      bush.receiveShadow = true;
      pGroup.add(bush);
    }

    group.add(pGroup);
  }

  // North-side Heights Court houses (facing south, +z)
  buildHousePorch({
    x: 28.4,
    zFront: -798.7,
    facingDir: 1,
    width: 7.8,
    depth: 3.1,
    trimMat: mats.creamWood,
    colMat: mats.whiteWood,
    addChimney: true,
    chimneyOffset: [-6.6, -4.5],
    walkToZ: heightsCtZ(28.4) - 5.2,
  });

  buildHousePorch({
    x: 16.8,
    zFront: -798.7,
    facingDir: 1,
    width: 5.4,
    depth: 2.8,
    trimMat: mats.whiteWood,
    colMat: mats.whiteWood,
    walkToZ: heightsCtZ(16.8) - 5.2,
  });

  buildHousePorch({
    x: -1.8,
    zFront: -795.1,
    facingDir: 1,
    width: 8.0,
    depth: 3.0,
    trimMat: mats.sageTrim,
    colMat: mats.creamWood,
    addChimney: true,
    chimneyOffset: [6.5, -5.0],
    walkToZ: heightsCtZ(-1.8) - 5.2,
  });

  // South-side Heights Court houses (facing north, -z)
  buildHousePorch({
    x: 44.2,
    zFront: -767.8,
    facingDir: -1,
    width: 8.6,
    depth: 3.2,
    trimMat: mats.ochreTrim,
    colMat: mats.darkTrim,
    addChimney: true,
    chimneyOffset: [7.4, 3.2],
    walkToZ: heightsCtZ(44.2) + 5.2,
  });

  buildHousePorch({
    x: 30.3,
    zFront: -770.6,
    facingDir: -1,
    width: 5.8,
    depth: 3.0,
    trimMat: mats.whiteWood,
    colMat: mats.whiteWood,
    walkToZ: heightsCtZ(30.3) + 5.2,
  });

  buildHousePorch({
    x: 17.5,
    zFront: -770.1,
    facingDir: -1,
    width: 6.8,
    depth: 2.9,
    trimMat: mats.creamWood,
    colMat: mats.whiteWood,
    addChimney: true,
    chimneyOffset: [-5.6, 3.5],
    walkToZ: heightsCtZ(17.5) + 5.2,
  });

  buildHousePorch({
    x: 2.2,
    zFront: -768.6,
    facingDir: -1,
    width: 6.4,
    depth: 2.8,
    trimMat: mats.whiteWood,
    colMat: mats.whiteWood,
    walkToZ: heightsCtZ(2.2) + 5.2,
  });

  // Residential asphalt driveway between House N1 and the NW Wyckoff corner
  for (let dz = 0; dz < 14; dz += 2.2) {
    const dx = 36.2;
    const zPos = heightsCtZ(dx) - 4.8 - dz;
    const yPos = getHeight(dx, zPos);
    addBox(3.1, 0.5, 2.3, mats.asphalt, dx, yPos - 0.19, zPos);
  }

  // ---------------------------------------------------------------------------
  // 3. HISTORIC FENCES & HEDGES (from Street View sv_180, sv_240, sv_300)
  // ---------------------------------------------------------------------------
  // White picket fence wrapping the NW corner of Heights Ct & Wyckoff Ave
  function buildPicketSegment(x1, z1, x2, z2) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const count = Math.max(2, Math.floor(dist / 0.28));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const px = x1 + (x2 - x1) * t;
      const pz = z1 + (z2 - z1) * t;
      const py = getHeight(px, pz);
      addBox(0.07, 1.35, 0.04, mats.whiteWood, px, py + 0.42, pz, angle);
    }
    // Horizontal rails & posts
    const nPosts = Math.max(2, Math.ceil(dist / 2.2));
    for (let i = 0; i < nPosts; i++) {
      const t1 = i / nPosts;
      const t2 = (i + 1) / nPosts;
      const mx = x1 + (x2 - x1) * ((t1 + t2) * 0.5);
      const mz = z1 + (z2 - z1) * ((t1 + t2) * 0.5);
      const my = getHeight(mx, mz);
      const seg = dist / nPosts;
      addBox(0.06, 0.07, seg, mats.whiteWood, mx, my + 0.82, mz, angle);
      addBox(0.06, 0.07, seg, mats.whiteWood, mx, my + 0.32, mz, angle);
      const px = x1 + (x2 - x1) * t1;
      const pz = z1 + (z2 - z1) * t1;
      const py = getHeight(px, pz);
      addBox(0.11, 1.55, 0.11, mats.whiteWood, px, py + 0.48, pz, angle);
    }
  }
  buildPicketSegment(38.5, -794.0, 52.8, -794.6);
  buildPicketSegment(52.8, -794.6, 51.0, -805.5);

  // Split-rail wooden fence + trimmed green privet hedge along SW corner (sv_180 & sv_240)
  function buildSplitRailAndHedge(x1, z1, x2, z2, withHedge = true) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const nSpan = Math.max(2, Math.ceil(dist / 2.6));
    for (let i = 0; i <= nSpan; i++) {
      const t = i / nSpan;
      const px = x1 + (x2 - x1) * t;
      const pz = z1 + (z2 - z1) * t;
      const py = getHeight(px, pz);
      addBox(0.14, 1.55, 0.14, mats.splitRail, px, py + 0.42, pz, angle);
      if (i < nSpan) {
        const tm = (i + 0.5) / nSpan;
        const mx = x1 + (x2 - x1) * tm;
        const mz = z1 + (z2 - z1) * tm;
        const my = getHeight(mx, mz);
        const seg = dist / nSpan;
        addBox(0.09, 0.1, seg, mats.splitRail, mx, my + 0.92, mz, angle);
        addBox(0.09, 0.1, seg, mats.splitRail, mx, my + 0.48, mz, angle);
        if (withHedge) {
          // Trimmed privet hedge just inside the split-rail fence
          const nx = Math.cos(angle) * 0.55;
          const nz = -Math.sin(angle) * 0.55;
          addBox(0.95, 1.45, seg + 0.15, mats.hedge, mx + nx, my + 0.45, mz + nz, angle);
        }
      }
    }
  }
  buildSplitRailAndHedge(34.5, -779.6, 53.5, -780.4, true);
  buildSplitRailAndHedge(53.5, -780.4, 54.8, -766.5, true);

  // Flowering purple rhododendron cluster at SW corner (distinctive in sv_180 & sv_240)
  for (const [rx, rz, rad] of [
    [51.4, -778.6, 1.15],
    [52.6, -777.8, 0.95],
    [50.2, -778.2, 0.85],
  ]) {
    const ry = getHeight(rx, rz);
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), mats.hedge);
    shrub.position.set(rx, ry + rad * 0.7, rz);
    shrub.castShadow = true;
    group.add(shrub);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.25;
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 6), mats.rhodoBloom);
      bloom.position.set(rx + Math.cos(a) * rad * 0.68, ry + rad * 0.95 + (k % 2) * 0.25, rz + Math.sin(a) * rad * 0.68);
      group.add(bloom);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. TREES & LANDSCAPING (Mature Norway Spruces, Street Maples, Japanese Maple)
  // ---------------------------------------------------------------------------
  function buildNorwaySpruce(x, z, height = 17.5, radius = 3.2) {
    const y = getHeight(x, z);
    const tGroup = new THREE.Group();
    // Trunk sunk 2.0m below grade
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.42, height * 0.65 + 2.0, 8),
      mats.trunk,
    );
    trunk.position.set(x, y + height * 0.32 - 1.0, z);
    trunk.castShadow = true;
    tGroup.add(trunk);

    // Layered evergreen tiers
    const tiers = 6;
    for (let i = 0; i < tiers; i++) {
      const frac = i / (tiers - 1);
      const tierR = radius * (1.0 - frac * 0.68);
      const tierH = height * 0.28;
      const tierY = y + 2.8 + frac * (height - 4.2);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(tierR, tierH, 9),
        i % 2 === 0 ? mats.spruceDark : mats.spruceMid,
      );
      cone.position.set(x, tierY, z);
      cone.rotation.y = i * 0.55;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tGroup.add(cone);
    }
    group.add(tGroup);
  }

  function buildDeciduousTree(x, z, height = 11.0, crownR = 3.6, foliageMat = mats.leafBright) {
    const y = getHeight(x, z);
    const tGroup = new THREE.Group();
    // Mulch bed ring
    const mulch = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.45, 10), mats.mulch);
    mulch.position.set(x, y - 0.12, z);
    mulch.receiveShadow = true;
    tGroup.add(mulch);

    // Tapered trunk sunk 1.8m
    const trunkH = height * 0.52;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.34, trunkH + 1.8, 8),
      mats.trunk,
    );
    trunk.position.set(x, y + trunkH * 0.5 - 0.9, z);
    trunk.castShadow = true;
    tGroup.add(trunk);

    // Organic multi-lobe canopy
    const baseY = y + trunkH + crownR * 0.45;
    const lobes = [
      [0, 0.5, 0, 1.0],
      [crownR * 0.48, 0.05, crownR * 0.25, 0.76],
      [-crownR * 0.45, 0.1, -crownR * 0.28, 0.74],
      [crownR * 0.18, 0.2, -crownR * 0.48, 0.72],
      [-crownR * 0.25, -0.05, crownR * 0.45, 0.7],
    ];
    for (const [ox, oy, oz, sc] of lobes) {
      const lobe = new THREE.Mesh(new THREE.DodecahedronGeometry(crownR * sc, 1), foliageMat);
      lobe.position.set(x + ox, baseY + oy, z + oz);
      lobe.scale.set(1.0, 0.85, 1.0);
      lobe.castShadow = true;
      lobe.receiveShadow = true;
      tGroup.add(lobe);
    }
    group.add(tGroup);
  }

  // Towering Norway spruce cluster on NW corner of Heights Ct & Wyckoff Ave (sv_0 & sv_300)
  buildNorwaySpruce(48.8, -797.5, 19.0, 3.4);
  buildNorwaySpruce(51.2, -801.8, 17.5, 3.1);
  buildNorwaySpruce(45.6, -800.6, 16.0, 2.9);
  buildNorwaySpruce(49.5, -805.2, 18.2, 3.2);

  // Ornamental bright-green tree inside the white picket corner (sv_240 & sv_300)
  buildDeciduousTree(43.2, -795.8, 7.2, 2.7, mats.leafSpring);

  // Distinctive crimson Japanese maple at SW corner (sv_180 & sv_240)
  buildDeciduousTree(52.2, -774.2, 8.2, 3.1, mats.mapleRed);

  // Mature deciduous street trees lining both sides of Heights Court (strictly off road!)
  buildDeciduousTree(49.0, -780.8, 11.5, 3.4, mats.leafSpring);
  buildDeciduousTree(38.0, -778.8, 11.0, 3.5, mats.leafBright);
  buildDeciduousTree(23.5, -778.0, 12.0, 3.6, mats.leafDeep);
  buildDeciduousTree(9.5, -777.5, 11.2, 3.4, mats.leafBright);
  buildDeciduousTree(-5.5, -777.2, 10.8, 3.3, mats.leafDeep);

  buildDeciduousTree(33.5, -793.5, 10.5, 3.3, mats.leafBright);
  buildDeciduousTree(22.2, -793.8, 11.8, 3.5, mats.leafDeep);
  buildDeciduousTree(8.5, -792.8, 11.5, 3.6, mats.leafBright);
  buildDeciduousTree(-7.5, -792.0, 10.6, 3.2, mats.leafSpring);

  // ---------------------------------------------------------------------------
  // 5. UTILITY POLES, OVERHEAD POWER LINES, STREET SIGNS, HYDRANT & MAILBOXES
  // ---------------------------------------------------------------------------
  const poleCoords = [
    [52.6, -792.4], // NW corner of Heights Ct & Wyckoff Ave (sv_0, sv_300)
    [54.2, -781.2], // SW corner of Heights Ct & Wyckoff Ave (sv_180, sv_240)
    [25.5, -791.2], // Mid-block north side Heights Ct
    [-1.5, -790.1], // West end north side Heights Ct
  ];

  const poleTops = [];
  for (let i = 0; i < poleCoords.length; i++) {
    const [px, pz] = poleCoords[i];
    const py = getHeight(px, pz);
    const poleH = 9.8;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.19, poleH + 2.0, 8),
      mats.woodPole,
    );
    pole.position.set(px, py + poleH * 0.5 - 1.0, pz);
    pole.castShadow = true;
    group.add(pole);

    // Crossarm & ceramic insulators
    const topY = py + poleH - 0.55;
    addBox(2.1, 0.14, 0.14, mats.woodPole, px, topY, pz, i === 1 ? Math.PI * 0.5 : 0);
    poleTops.push(new THREE.Vector3(px, topY + 0.08, pz));

    // Pole-mounted streetlight cobra arm on poles 0 and 2
    if (i === 0 || i === 2) {
      addBox(0.08, 0.08, 2.2, mats.metalPost, px, py + 7.2, pz + 1.05);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.55), mats.lampGlow);
      lamp.position.set(px, py + 7.12, pz + 2.05);
      group.add(lamp);
      if (nightLights) nightLights.push(lamp);
    }

    // Yellow guy-wire guard on pole 0 (visible in sv_0 & sv_60)
    if (i === 0) {
      const gx = px - 1.8;
      const gz = pz - 2.2;
      const gy = getHeight(gx, gz);
      const p1 = new THREE.Vector3(px, py + 7.6, pz);
      const p2 = new THREE.Vector3(gx, gy - 0.3, gz);
      const dir = p2.clone().sub(p1);
      const len = dir.length();
      const guy = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 6), mats.guyYellow);
      guy.position.copy(p1).addScaledVector(dir, 0.5);
      guy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      group.add(guy);
    }
  }

  // Overhead power cables spanning between utility poles
  const wirePairs = [
    [0, 1],
    [0, 2],
    [2, 3],
  ];
  for (const [a, b] of wirePairs) {
    const pA = poleTops[a];
    const pB = poleTops[b];
    for (const off of [-0.65, 0.65]) {
      const start = pA.clone().add(new THREE.Vector3(0, 0, off * 0.4));
      const end = pB.clone().add(new THREE.Vector3(0, 0, off * 0.4));
      const mid = start.clone().lerp(end, 0.5);
      mid.y -= 0.55; // realistic catenary sag
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.022, 5, false), mats.wire);
      group.add(tube);
    }
  }

  // Green street-name sign ("HEIGHTS CT" / "WYCKOFF AVE") at SW corner
  {
    const sx = 53.2;
    const sz = -781.9;
    const sy = getHeight(sx, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.1, 8), mats.metalPost);
    post.position.set(sx, sy + 1.35, sz);
    group.add(post);

    const hctTex = makeStreetSignTex('HEIGHTS CT');
    const hctBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.22, 0.04),
      new THREE.MeshStandardMaterial({ map: hctTex, roughness: 0.4 }),
    );
    hctBlade.position.set(sx, sy + 3.25, sz);
    group.add(hctBlade);

    const wycTex = makeStreetSignTex('WYCKOFF AVE');
    const wycBlade = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.22, 0.04),
      new THREE.MeshStandardMaterial({ map: wycTex, roughness: 0.4 }),
    );
    wycBlade.position.set(sx, sy + 3.0, sz);
    wycBlade.rotation.y = Math.PI * 0.5;
    group.add(wycBlade);
  }

  // Red STOP sign on NW corner facing eastbound traffic approaching Wyckoff Ave
  {
    const sx = 54.0;
    const sz = -791.4;
    const sy = getHeight(sx, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.6, 8), mats.metalPost);
    post.position.set(sx, sy + 1.1, sz);
    group.add(post);

    const stopTex = makeStopSignTex();
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.72, 0.04),
      new THREE.MeshStandardMaterial({ map: stopTex, transparent: true, roughness: 0.4 }),
    );
    sign.position.set(sx, sy + 2.55, sz);
    sign.rotation.y = -Math.PI * 0.5;
    group.add(sign);
  }

  // Red Ithaca fire hydrant near SE curb
  {
    const hx = 51.2;
    const hz = heightsCtZ(hx) + 4.2;
    const hy = getHeight(hx, hz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 1.15, 10), mats.hydrantRed);
    body.position.set(hx, hy + 0.35, hz);
    body.castShadow = true;
    group.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), mats.chrome);
    cap.position.set(hx, hy + 0.92, hz);
    group.add(cap);
    addBox(0.42, 0.14, 0.14, mats.chrome, hx, hy + 0.68, hz);
  }

  // Residential curbside mailboxes along Heights Court
  for (const [mx, side] of [
    [32.5, -1],
    [19.5, -1],
    [34.2, 1],
    [20.2, 1],
  ]) {
    const mz = heightsCtZ(mx) + side * 4.35;
    const my = getHeight(mx, mz);
    addBox(0.1, 1.65, 0.1, mats.woodPole, mx, my + 0.45, mz);
    addBox(0.24, 0.24, 0.52, mats.darkIron, mx, my + 1.25, mz);
  }

  // ---------------------------------------------------------------------------
  // 6. PARKED RESIDENTIAL CARS (from sv_240, sv_300 & sv_120)
  // ---------------------------------------------------------------------------
  function buildParkedCar(x, z, yaw, bodyHex, isSUV = false) {
    const cGroup = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.34, metalness: 0.35 });
    const len = isSUV ? 4.45 : 4.25;
    const wid = 1.78;
    const lowerH = isSUV ? 0.82 : 0.66;
    const cabinH = isSUV ? 0.72 : 0.56;
    const cabinLen = isSUV ? 2.65 : 2.15;

    // Lower chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(wid, lowerH, len), bodyMat);
    chassis.position.set(0, 0.34 + lowerH * 0.5, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    cGroup.add(chassis);

    // Upper cabin + tinted glass band
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid - 0.16, cabinH, cabinLen), bodyMat);
    cabin.position.set(0, 0.34 + lowerH + cabinH * 0.45, -0.18);
    cabin.castShadow = true;
    cGroup.add(cabin);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(wid - 0.1, cabinH * 0.72, cabinLen + 0.04),
      mats.carGlass,
    );
    glass.position.set(0, 0.34 + lowerH + cabinH * 0.42, -0.18);
    cGroup.add(glass);

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
    wheelGeo.rotateZ(Math.PI * 0.5);
    for (const sx of [-wid * 0.48, wid * 0.48]) {
      for (const sz of [-len * 0.3, len * 0.3]) {
        const w = new THREE.Mesh(wheelGeo, mats.tire);
        w.position.set(sx, 0.34, sz);
        cGroup.add(w);
      }
    }

    // Headlights & taillights
    for (const sx of [-0.56, 0.56]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), mats.headlight);
      hl.position.set(sx, 0.34 + lowerH * 0.6, len * 0.5 + 0.01);
      cGroup.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.06), mats.taillight);
      tl.position.set(sx, 0.34 + lowerH * 0.6, -len * 0.5 - 0.01);
      cGroup.add(tl);
    }

    seatFourWheelGroup(cGroup, x, z, yaw, wid * 0.48, len * 0.3, sampleSurface, 0);
    group.add(cGroup);
  }

  // Cars parked along south curb of Heights Court (offset 2.4m so all 4 wheels stay inside 3.5m half-width)
  const roadYawWest = -Math.PI * 0.5 + Math.atan(0.04476);
  buildParkedCar(22.6, heightsCtZ(22.6) + 2.4, roadYawWest, '#7c292b', true); // burgundy SUV
  buildParkedCar(14.5, heightsCtZ(14.5) + 2.4, roadYawWest, '#3e444c', false); // charcoal sedan
  buildParkedCar(6.2, heightsCtZ(6.2) + 2.4, roadYawWest, '#aeb5bc', false); // silver sedan
  // Car parked in House N1 driveway
  buildParkedCar(36.2, -798.2, Math.PI, '#2c3d52', false);

  return { group };
}
