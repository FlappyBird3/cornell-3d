import * as THREE from 'three';

/**
 * Street View Point 087 — Hollister Drive / Bard–Hollister–Snee Service Drive
 * GPS: 42.443775, -76.484353 | Local: (x=20.3, z=470.3)
 * Modeled from 6-angle Google Street View visual diff (0°, 60°, 120°, 180°, 240°, 300°).
 */

export const BUILDING_OVERRIDES = {
  'Bard Hall': {
    wallColor: '#e4e2da',
    trimColor: '#c8c5bc',
    roofColor: '#52565c',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 4,
  },
  'Snee Hall': {
    wallColor: '#b39a76',
    trimColor: '#d0c6b3',
    roofColor: '#4a4e54',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 4,
  },
  'Hollister Hall;DeFrees Laboratory': {
    wallColor: '#a64d3c',
    trimColor: '#dcd8ce',
    roofColor: '#4e5258',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 4,
  },
};

function makeCoursedStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6f706b';
  g.fillRect(0, 0, 256, 256);
  const tones = ['#7c7d77', '#686a65', '#87877f', '#5d5f5b', '#76756e'];
  let y = 0;
  let row = 0;
  while (y < 256) {
    const h = 10 + (row % 3) * 4;
    let x = (row % 2) * -18;
    let col = 0;
    while (x < 256) {
      const w = 32 + ((row * 7 + col * 13) % 28);
      g.fillStyle = tones[(row * 3 + col * 5) % tones.length];
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
      x += w;
      col++;
    }
    y += h;
    row++;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SV087_RIBBONS = [
  { w: 5, yOff: 0.28, pts: [[48.32, 493.2], [35.32, 498.38], [22.57, 504.37], [9.26, 510.23], [4.07, 511.82], [-0.39, 512.47]] },
  { w: 5, yOff: 0.28, pts: [[66.76, 476.95], [65.15, 477.59], [64.17, 478.74], [63.33, 480.42], [61.91, 484.01], [60.19, 487.05], [58.11, 489.22], [55.81, 490.54], [48.32, 493.2]] },
  { w: 5, yOff: 0.28, pts: [[22.57, 504.37], [21.74, 493.22], [21.07, 476.29], [20.87, 473.29], [20.31, 470.3], [19.11, 467.85], [17.98, 466.24], [8.22, 460.29]] },
  { w: 2.4, yOff: 0.2, pts: [[35.82, 514.43], [38.37, 508.29]] },
  { w: 2.4, yOff: 0.2, pts: [[27.43, 492.94], [21.74, 493.22], [18.17, 493.25]] },
  { w: 2.4, yOff: 0.2, pts: [[35.85, 501.52], [35.32, 498.38], [34.47, 494.6]] },
  { w: 2.4, yOff: 0.2, pts: [[38.37, 508.29], [37.02, 507.8], [36.13, 507.08], [35.79, 506.37], [35.85, 501.52]] },
  { w: 2.4, yOff: 0.2, pts: [[58.5, 511.64], [38.37, 508.29]] },
];

function makeSurfaceSampler(getHeight, ribbons) {
  return function sampleSurface(x, z) {
    let best = getHeight(x, z);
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
  const { getHeight, makeSignTexture } = ctx;
  const sampleSurface = makeSurfaceSampler(getHeight, SV087_RIBBONS);
  const group = new THREE.Group();
  group.name = 'sector_sv_087';

  // Shared materials
  const stoneTex = makeCoursedStoneTexture();
  const llenrocStoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.92,
    metalness: 0.04,
  });
  const offWhiteConcreteMat = new THREE.MeshStandardMaterial({ color: '#e6e4dc', roughness: 0.78 });
  const lightConcreteMat = new THREE.MeshStandardMaterial({ color: '#cfccc3', roughness: 0.86 });
  const curbConcreteMat = new THREE.MeshStandardMaterial({ color: '#c4c1b8', roughness: 0.88 });
  const tanBrickMat = new THREE.MeshStandardMaterial({ color: '#b59c77', roughness: 0.86 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#272a2e', roughness: 0.48, metalness: 0.65 });
  const galvSteelMat = new THREE.MeshStandardMaterial({ color: '#b8bec4', roughness: 0.38, metalness: 0.72 });
  const darkGlassMat = new THREE.MeshStandardMaterial({ color: '#192b36', roughness: 0.15, metalness: 0.28 });
  const tyreMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9, metalness: 0.05 });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#5c4330', roughness: 0.96 });
  const ivyMat = new THREE.MeshStandardMaterial({ color: '#2f5228', roughness: 0.92 });
  const shrubMatA = new THREE.MeshStandardMaterial({ color: '#3b642c', roughness: 0.88 });
  const shrubMatB = new THREE.MeshStandardMaterial({ color: '#4d7330', roughness: 0.88 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4a3c30', roughness: 0.94 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: '#365e29', roughness: 0.86, flatShading: true });
  const leafMidMat = new THREE.MeshStandardMaterial({ color: '#4a7532', roughness: 0.84, flatShading: true });
  const leafGoldMat = new THREE.MeshStandardMaterial({ color: '#6b7d31', roughness: 0.84, flatShading: true });
  const pineMat = new THREE.MeshStandardMaterial({ color: '#254426', roughness: 0.9, flatShading: true });
  const whitePaintMat = new THREE.MeshStandardMaterial({
    color: '#ecebe6',
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const whiteTankMat = new THREE.MeshStandardMaterial({ color: '#eef0f2', roughness: 0.36, metalness: 0.2 });
  const blueGlowMat = new THREE.MeshStandardMaterial({
    color: '#2d7cff',
    emissive: '#1e6bff',
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const blueHaloMat = new THREE.MeshBasicMaterial({
    color: 0x2b7cff,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff2d0',
    emissive: '#ffd580',
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const yellowBoxMat = new THREE.MeshStandardMaterial({ color: '#e2b824', roughness: 0.45, metalness: 0.25 });

  // Helper: place an oriented box anchored to terrain with foundation sink
  function addGroundedBox(x, z, w, h, d, mat, rotY = 0, sink = 2.0, extraY = 0) {
    const y = getHeight(x, z);
    const totalH = h + sink;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), mat);
    mesh.position.set(x, y + extraY + (h - sink) / 2, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Helper: place a curb/walkway segment along a polyline, hugging slope cleanly
  function addPolylineStrip(pts, width, heightAbove, sink, mat) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const y1 = getHeight(x1, z1);
      const y2 = getHeight(x2, z2);
      const mx = (x1 + x2) / 2;
      const mz = (z1 + z2) / 2;
      const my = (y1 + y2) / 2;
      const totalH = heightAbove + sink;
      const yOff = (heightAbove - sink) / 2;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, len + 0.12), mat);
      seg.position.set(mx, my + yOff, mz);
      seg.lookAt(x2, y2 + yOff, z2);
      seg.receiveShadow = true;
      group.add(seg);
    }
  }

  // Helper: mature multi-stem or single-stem deciduous tree
  function addDeciduousTree(x, z, height = 10.5, canopyR = 3.8, leafMat = leafMidMat, multiStem = false) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = height * 0.56;
    const stems = multiStem ? [[-0.22, 0.08, 0.06], [0.22, -0.06, -0.07]] : [[0, 0, 0]];
    for (const [ox, rx, rz] of stems) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.26, trunkH + 1.8, 7),
        trunkMat
      );
      trunk.position.set(ox, (trunkH - 1.8) / 2, 0);
      trunk.rotation.set(rx, 0, rz);
      trunk.castShadow = true;
      tree.add(trunk);
    }

    const puffs = [
      [0, trunkH + canopyR * 0.45, 0, canopyR * 0.95],
      [canopyR * 0.52, trunkH + canopyR * 0.15, canopyR * 0.28, canopyR * 0.72],
      [-canopyR * 0.5, trunkH + canopyR * 0.2, -canopyR * 0.25, canopyR * 0.74],
      [canopyR * 0.15, trunkH + canopyR * 0.85, -canopyR * 0.2, canopyR * 0.68],
      [-canopyR * 0.25, trunkH + canopyR * 0.35, canopyR * 0.48, canopyR * 0.65],
    ];
    for (const [px, py, pz, r] of puffs) {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
      crown.position.set(px, py, pz);
      crown.scale.set(1.08, 0.82, 1.04);
      crown.castShadow = true;
      crown.receiveShadow = true;
      tree.add(crown);
    }
    group.add(tree);
  }

  // Helper: spruce/evergreen conifer tree (like the one beside Bard Hall SE corner in sv_0/sv_60)
  function addConiferTree(x, z, height = 9.5, baseR = 2.4) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, height * 0.45 + 1.8, 6), trunkMat);
    trunk.position.y = (height * 0.45 - 1.8) / 2;
    trunk.castShadow = true;
    tree.add(trunk);
    for (let i = 0; i < 4; i++) {
      const frac = i / 4;
      const coneR = baseR * (1 - frac * 0.58);
      const coneH = height * 0.34;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(coneR, coneH, 8), pineMat);
      cone.position.y = height * 0.28 + i * (height * 0.17);
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
    group.add(tree);
  }

  // Helper: shrub/ivy cluster
  function addShrubCluster(x, z, rx = 1.6, ry = 0.85, rz = 1.5, mat = shrubMatA) {
    const y = getHeight(x, z);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), mat);
    bush.scale.set(rx, ry, rz);
    bush.position.set(x, y + ry * 0.35 - 0.15, z);
    bush.castShadow = true;
    bush.receiveShadow = true;
    group.add(bush);
  }

  // =========================================================================
  // 1. BARD HALL BESPOKE ARCHITECTURE (East of point: x=32.7..58.7, z=431.4..484.4)
  //    Matched to sv_0 & sv_60: tall coursed gray Llenroc stone ground-floor
  //    podium, crisp off-white vertical precast concrete fins, west colonnade
  //    overhang, and SE white Liquid Nitrogen Cryo Tank in chain-link cage.
  // =========================================================================
  {
    const southAngle = Math.atan2(58.7 - 34.7, 483.5 - 484.4); // ~+1.608 rad (east-slightly-north)
    const westAngle = Math.atan2(34.7 - 32.7, 484.4 - 432.2);  // ~+0.038 rad (south-slightly-east)

    // South facade coursed gray Llenroc stone podium (height ~4.7m, sunk 2.5m)
    const sx = (34.7 + 58.7) / 2;
    const sz = (484.4 + 483.5) / 2 + 0.35;
    addGroundedBox(sx, sz, 1.1, 4.7, 24.6, llenrocStoneMat, southAngle, 2.5);

    // West facade coursed gray stone base along walkway (z=446..484.5)
    const wx = 33.8;
    const wz = 465.5;
    addGroundedBox(wx - 0.35, wz, 1.1, 4.5, 38.8, llenrocStoneMat, westAngle, 2.5);

    // West ground-floor recessed colonnade overhang & dark piers along Bard Hall walkway
    const overhangY = getHeight(33.5, 470) + 4.55;
    const overhang = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 38.5), offWhiteConcreteMat);
    overhang.position.set(32.9, overhangY, 465.5);
    overhang.rotation.y = westAngle;
    overhang.castShadow = true;
    group.add(overhang);

    for (let z = 449; z <= 482; z += 5.5) {
      const t = (z - 432.2) / (484.4 - 432.2);
      const px = 32.7 + t * (34.7 - 32.7) - 1.05;
      addGroundedBox(px, z, 0.45, 4.6, 0.45, darkMetalMat, westAngle, 2.0);
    }

    // 5 crisp off-white vertical precast concrete fins across Bard Hall south facade (above stone podium)
    const baseSouthY = Math.min(getHeight(34.7, 484.4), getHeight(58.7, 483.5));
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const fx = 34.9 + t * (58.4 - 34.9);
      const fz = 484.5 + t * (483.6 - 484.5) + 0.45;
      const finH = 9.8;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.65, finH, 0.95), offWhiteConcreteMat);
      fin.position.set(fx, baseSouthY + 4.4 + finH / 2, fz);
      fin.rotation.y = westAngle;
      fin.castShadow = true;
      fin.receiveShadow = true;
      group.add(fin);
    }

    // Horizontal off-white concrete spandrel trim bands on south facade
    for (const bandY of [4.6, 7.8, 11.0, 14.0]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 24.4), offWhiteConcreteMat);
      band.position.set(sx, baseSouthY + bandY, sz + 0.05);
      band.rotation.y = southAngle;
      band.castShadow = true;
      group.add(band);
    }

    // Bard Hall SE corner white Liquid Nitrogen Cryo Tank + chain-link fence enclosure (sv_0, sv_60)
    const tx = 55.4, tz = 484.1;
    const ty = getHeight(tx, tz);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 3.6), lightConcreteMat);
    pad.position.set(tx, ty - 0.95, tz);
    pad.receiveShadow = true;
    group.add(pad);

    const tankBody = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 4.8, 16), whiteTankMat);
    tankBody.position.set(tx, ty + 2.55, tz);
    tankBody.castShadow = true;
    group.add(tankBody);

    const tankDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      whiteTankMat
    );
    tankDome.position.set(tx, ty + 4.95, tz);
    group.add(tankDome);

    // Chain-link fence posts & rails around tank
    const fenceOffsets = [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]];
    for (const [ox, oz] of fenceOffsets) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), galvSteelMat);
      post.position.set(tx + ox, ty + 1.2, tz + oz);
      group.add(post);
    }
    const fenceMeshMat = new THREE.MeshStandardMaterial({
      color: '#aeb4ba',
      roughness: 0.6,
      metalness: 0.55,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    });
    const cage = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 3.4), fenceMeshMat);
    cage.position.set(tx, ty + 1.15, tz);
    group.add(cage);

    // Two dark steel bollards along Hollister Dr curb by Bard Hall SE corner
    for (const [bx, bz] of [[50.5, 489.6], [53.2, 488.8]]) {
      addGroundedBox(bx, bz, 0.24, 1.05, 0.24, darkMetalMat, 0, 1.2);
    }
  }

  // =========================================================================
  // 2. HOLLISTER HALL SOUTH PODIUM, ENTRY CANOPY & STEPS (z ≈ 454.5, x = -2..24)
  //    Facing our service driveway northwards (sim_0 / sv_0 / sv_300)
  // =========================================================================
  {
    const hAngle = Math.atan2(24.9 - (-25.1), 454.1 - 455.5); // ~1.599 rad
    // Light gray concrete ground-floor podium along the south face near our driveway
    addGroundedBox(11.5, 455.1, 1.1, 3.6, 26.5, lightConcreteMat, hAngle, 2.2);

    // Cantilevered concrete entry canopy + dark glazed vestibule doors at x=16, z=455.6
    const ex = 16.0, ez = 455.7;
    const ey = getHeight(ex, ez);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.42, 2.8), offWhiteConcreteMat);
    canopy.position.set(ex, ey + 3.45, ez + 0.8);
    canopy.castShadow = true;
    group.add(canopy);

    for (const ox of [-3.1, 3.1]) {
      addGroundedBox(ex + ox, ez + 1.9, 0.28, 3.5, 0.28, darkMetalMat, 0, 1.6);
    }
    addGroundedBox(ex, ez - 0.1, 5.2, 3.1, 0.35, darkGlassMat, 0, 1.0);

    // Concrete entry steps
    for (let s = 0; s < 3; s++) {
      addGroundedBox(ex, ez + 1.6 + s * 0.42, 5.8, 0.22 * (3 - s), 0.44, curbConcreteMat, 0, 1.2);
    }
  }

  // =========================================================================
  // 3. SNEE HALL SE ANGULAR CORNER WING WALL & EAST WALKWAY RETAINING WALL
  //    Matched to sv_240 & sv_300: iconic warm tan/buff cantilevered corner fin
  // =========================================================================
  {
    // Angular corner tower/wing wall at Snee Hall SE corner (x=1.4, z=501.2)
    const sx = 1.6, sz = 500.8;
    const sy = getHeight(sx, sz);
    const wingWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 15.8, 10.6), tanBrickMat);
    wingWall.position.set(sx, sy + 5.9, sz);
    wingWall.rotation.y = 0.08;
    wingWall.castShadow = true;
    wingWall.receiveShadow = true;
    group.add(wingWall);

    // Sloped limestone parapet cap on the angular corner wing
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.48, 10.9), lightConcreteMat);
    cap.position.set(sx, sy + 13.9, sz);
    cap.rotation.y = 0.08;
    cap.rotation.x = 0.06;
    group.add(cap);

    // Recessed glazed entry & overhead concrete lintel at Snee Hall east doorway (-4.2, 493.0)
    addGroundedBox(-3.6, 493.0, 1.2, 3.5, 4.6, darkGlassMat, 0.04, 1.5);
    const lintelY = getHeight(-3.6, 493.0) + 3.65;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 5.4), lightConcreteMat);
    lintel.position.set(-3.1, lintelY, 493.0);
    lintel.castShadow = true;
    group.add(lintel);

    // Low stone retaining wall along the north side of Snee Hall entry walkway
    addPolylineStrip([[12.5, 491.3], [4.5, 491.3], [-3.2, 491.1]], 0.48, 0.72, 1.6, llenrocStoneMat);
  }

  // =========================================================================
  // 4. SIDEWALKS, RAISED CURBS, CROSSWALKS & MULCH PLANTING ISLANDS
  //    Strictly aligned to OSM road/path centerlines so nothing clips roads.
  // =========================================================================
  // Bard Hall west concrete pedestrian sidewalk (x ≈ 27.6, z = 444..494 -> Hollister Dr)
  addPolylineStrip(
    [[27.6, 444.0], [28.0, 456.0], [27.8, 472.0], [27.5, 492.8], [30.2, 494.6], [34.6, 494.6]],
    2.3, 0.14, 1.5, lightConcreteMat
  );

  // Snee Hall entry concrete walkway from crosswalk west to Snee Hall door
  addPolylineStrip(
    [[18.4, 493.2], [11.0, 493.1], [3.0, 493.1], [-3.8, 493.0]],
    2.2, 0.14, 1.5, lightConcreteMat
  );

  // Raised concrete curbs on BOTH sides of our service driveway (w=5.0 => offset ±2.65m)
  addPolylineStrip(
    [[25.2, 502.8], [24.4, 493.2], [23.8, 476.3], [23.5, 472.8], [22.8, 469.5], [20.8, 465.2], [10.4, 458.5]],
    0.26, 0.22, 1.5, curbConcreteMat
  );
  addPolylineStrip(
    [[19.8, 504.2], [19.0, 493.2], [18.4, 476.3], [18.2, 473.2], [17.7, 470.8], [16.0, 468.0], [6.2, 462.4]],
    0.26, 0.22, 1.5, curbConcreteMat
  );

  // Raised concrete curbs along Hollister Drive (north & south edges near junction)
  addPolylineStrip(
    [[54.0, 488.2], [46.5, 491.2], [35.0, 495.8], [26.0, 500.2]],
    0.28, 0.22, 1.5, curbConcreteMat
  );
  addPolylineStrip(
    [[18.0, 504.0], [9.0, 507.6], [3.8, 509.2], [-2.0, 510.2]],
    0.28, 0.22, 1.5, curbConcreteMat
  );
  addPolylineStrip(
    [[31.0, 503.4], [22.6, 507.2], [10.0, 512.8], [4.0, 514.4], [-2.0, 515.0]],
    0.28, 0.22, 1.5, curbConcreteMat
  );

  // Zebra crosswalk across service driveway mouth (sv_240, sv_300)
  for (let i = -3; i <= 3; i++) {
    const cx = 21.7 + i * 0.62;
    const cz = 493.2;
    const yMid = sampleSurface(cx, cz);
    const yFront = sampleSurface(cx, cz + 1.15);
    const yBack = sampleSurface(cx, cz - 1.15);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 2.3), whitePaintMat);
    stripe.position.set(cx, yMid + 0.015, cz);
    stripe.rotation.x = -Math.atan2(yFront - yBack, 2.3);
    stripe.receiveShadow = true;
    group.add(stripe);
  }

  // Triangular wood-chip mulch planting island between driveway & Bard Hall sidewalk (sv_0, sv_300)
  {
    const mx = 25.4, mz = 489.2;
    const my = getHeight(mx, mz);
    const mulchGeo = new THREE.CylinderGeometry(2.3, 2.6, 1.8, 7);
    const mulch = new THREE.Mesh(mulchGeo, mulchMat);
    mulch.scale.set(0.78, 1, 2.65);
    mulch.position.set(mx, my - 0.78, mz);
    mulch.rotation.y = 0.06;
    mulch.receiveShadow = true;
    group.add(mulch);
  }

  // Curved concrete curb & shrub planter island on SE side of Hollister Dr (sv_120, sv_180)
  {
    const ix = 39.2, iz = 502.4;
    const iy = getHeight(ix, iz);
    const islandCurb = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 1.9, 14), curbConcreteMat);
    islandCurb.scale.set(1.25, 1, 0.85);
    islandCurb.position.set(ix, iy - 0.72, iz);
    islandCurb.receiveShadow = true;
    group.add(islandCurb);

    const islandSoil = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.15, 0.25, 14), mulchMat);
    islandSoil.scale.set(1.22, 1, 0.82);
    islandSoil.position.set(ix, iy + 0.14, iz);
    group.add(islandSoil);

    addDeciduousTree(ix + 0.4, iz - 0.2, 7.6, 2.9, leafGoldMat, false);
    addShrubCluster(ix - 1.6, iz + 0.5, 1.6, 0.9, 1.4, shrubMatB);
    addShrubCluster(ix + 1.8, iz + 0.6, 1.5, 0.85, 1.3, shrubMatA);
    addShrubCluster(ix - 0.2, iz - 1.1, 1.5, 0.8, 1.2, shrubMatA);
  }

  // =========================================================================
  // 5. TROLLEY FOOT BRIDGE NORTH PLAZA & GALVANIZED STEEL RAILINGS (sv_120, sv_180)
  //    Located at x=33..39, z=504..513 (~38-42m SE of point)
  // =========================================================================
  {
    const deckPts = [[35.3, 498.5], [35.8, 506.4], [36.8, 511.8]];
    for (let i = 0; i < deckPts.length - 1; i++) {
      const [x1, z1] = deckPts[i];
      const [x2, z2] = deckPts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      const y1 = sampleSurface(x1, z1);
      const y2 = sampleSurface(x2, z2);
      const mx = (x1 + x2) / 2;
      const mz = (z1 + z2) / 2;
      const my = (y1 + y2) / 2;
      const heightAbove = 0.03;
      const sink = 1.8;
      const totalH = heightAbove + sink;
      const yOff = (heightAbove - sink) / 2;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(3.8, totalH, len + 0.12), lightConcreteMat);
      seg.position.set(mx, my + yOff, mz);
      seg.lookAt(x2, y2 + yOff, z2);
      seg.receiveShadow = true;
      group.add(seg);
    }

    // Silver galvanized steel tubular railings flanking the bridge plaza
    const railRuns = [
      [[38.4, 505.8], [39.2, 511.6]],
      [[33.6, 506.4], [34.4, 512.2]],
      [[39.2, 511.6], [44.2, 511.2]],
    ];
    for (const [p1, p2] of railRuns) {
      const dx = p2[0] - p1[0];
      const dz = p2[1] - p1[1];
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const posts = Math.max(3, Math.ceil(len / 1.5) + 1);
      for (let i = 0; i < posts; i++) {
        const t = i / (posts - 1);
        const px = p1[0] + t * dx;
        const pz = p1[1] + t * dz;
        const py = getHeight(px, pz);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), galvSteelMat);
        post.position.set(px, py + 0.45, pz);
        post.castShadow = true;
        group.add(post);
      }
      const mx = (p1[0] + p2[0]) / 2;
      const mz = (p1[1] + p2[1]) / 2;
      const my = (getHeight(p1[0], p1[1]) + getHeight(p2[0], p2[1])) / 2;
      for (const ry of [0.35, 1.12]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 6), galvSteelMat);
        rail.position.set(mx, my + ry, mz);
        rail.rotation.z = Math.PI / 2;
        rail.rotation.y = Math.PI / 2 - ang;
        group.add(rail);
      }
    }

    // Campus metal park bench at bridge entrance (sv_180, sv_240)
    const bx = 33.4, bz = 507.6;
    const by = getHeight(bx, bz);
    const bench = new THREE.Group();
    bench.position.set(bx, by, bz);
    bench.rotation.y = 0.4;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.52), darkMetalMat);
    seat.position.y = 0.48;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.46, 0.07), darkMetalMat);
    back.position.set(0, 0.78, -0.22);
    back.rotation.x = -0.18;
    bench.add(back);
    for (const lx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.46), darkMetalMat);
      leg.position.set(lx, 0.05, 0);
      bench.add(leg);
    }
    group.add(bench);
  }

  // =========================================================================
  // 6. CORNELL BLUE LIGHT EMERGENCY PHONE, CAMPUS LAMPS, SIGNS & GUARDRAIL
  // =========================================================================
  // Arched dark streetlamp + Cornell Blue Light beacon + yellow call box + NO PARKING sign (sv_0, sv_60)
  {
    const lx = 30.2, lz = 489.8;
    const ly = getHeight(lx, lz);
    const bl = new THREE.Group();
    bl.position.set(lx, ly, lz);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.2, 8), darkMetalMat);
    pole.position.y = 1.9;
    pole.castShadow = true;
    bl.add(pole);

    // Arched gooseneck top
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 6, 12, Math.PI), darkMetalMat);
    arch.position.set(-0.45, 4.45, 0);
    bl.add(arch);

    // Glowing Cornell Blue Light dome
    const blueBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.28, 10), blueGlowMat);
    blueBeacon.position.set(-0.9, 4.28, 0);
    bl.add(blueBeacon);

    const beaconHalo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), blueHaloMat);
    beaconHalo.position.set(-0.9, 4.28, 0);
    beaconHalo.castShadow = false;
    beaconHalo.receiveShadow = false;
    bl.add(beaconHalo);

    // Yellow emergency call box
    const callBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.18), yellowBoxMat);
    callBox.position.set(0, 1.35, 0.12);
    bl.add(callBox);

    // Red/white NO PARKING FIRE LANE sign
    if (typeof makeSignTexture === 'function') {
      const signTex = makeSignTexture('NO PARKING', 'FIRE LANE', '#b31b1b', '#f4f2ec');
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 });
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.04), signMat);
      signBoard.position.set(0, 2.35, 0.1);
      bl.add(signBoard);
    }
    group.add(bl);
  }

  // Modern dark-bronze square-post cantilevered campus walkway lights (sv_0, sv_240, sv_300)
  const walkwayLamps = [
    [18.6, 488.2, 0.15, true],
    [24.4, 469.0, -0.35, false],
    [13.4, 489.6, 0.0, false],
    [30.2, 463.5, 0.05, false],
    [29.8, 449.5, 0.05, false],
  ];
  for (const [lx, lz, rotY, withWayfinding] of walkwayLamps) {
    const ly = getHeight(lx, lz);
    const lamp = new THREE.Group();
    lamp.position.set(lx, ly, lz);
    lamp.rotation.y = rotY;

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.2, 0.14), darkMetalMat);
    post.position.y = 1.4;
    post.castShadow = true;
    lamp.add(post);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.11, 0.24), darkMetalMat);
    arm.position.set(0.35, 3.48, 0);
    lamp.add(arm);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.18), warmGlowMat);
    lens.position.set(0.42, 3.41, 0);
    lamp.add(lens);

    if (withWayfinding && typeof makeSignTexture === 'function') {
      const sTex = makeSignTexture('HOLLISTER DR', 'BARD · SNEE HALL', '#1e4b8a', '#f7d84a');
      const sMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.5 });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.05), sMat);
      sign.position.set(0, 1.72, 0.09);
      lamp.add(sign);
    }
    group.add(lamp);
  }

  // Gorge-side guardrail along south edge of Hollister Drive curving west (sv_240, sv_300)
  const guardPts = [[26.5, 506.2], [19.0, 509.4], [11.0, 513.0], [4.0, 514.8], [-3.0, 515.4]];
  for (let i = 0; i < guardPts.length - 1; i++) {
    const [x1, z1] = guardPts[i];
    const [x2, z2] = guardPts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ang = Math.atan2(dx, dz);
    const steps = Math.max(2, Math.ceil(len / 2.2));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      addGroundedBox(x1 + t * dx, z1 + t * dz, 0.14, 0.88, 0.14, trunkMat, ang, 1.2);
    }
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    const my = (getHeight(x1, z1) + getHeight(x2, z2)) / 2;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, len + 0.1), darkMetalMat);
    beam.position.set(mx, my + 0.68, mz);
    beam.rotation.y = ang;
    group.add(beam);
  }

  // =========================================================================
  // 7. LUSH TREES, IVY GROUNDCOVER BANKS & SHRUBS (Matched to all 6 SV angles)
  // =========================================================================
  // Iconic row of 3 tall slender multi-stem deciduous trees in the mulch island (sv_0, sv_300)
  addDeciduousTree(24.9, 492.4, 11.4, 3.6, leafDarkMat, true);
  addDeciduousTree(25.3, 488.2, 12.0, 3.8, leafMidMat, true);
  addDeciduousTree(25.7, 483.4, 10.8, 3.5, leafDarkMat, true);

  // Conifer & deciduous framing Bard Hall south lawn (sv_0, sv_60)
  addConiferTree(44.2, 487.2, 9.2, 2.3);
  addDeciduousTree(32.0, 486.0, 9.4, 3.1, leafMidMat, false);

  // Lush trees on Snee Hall east lawn & between driveway and Snee Hall (sv_240, sv_300)
  addDeciduousTree(10.8, 484.5, 10.6, 3.8, leafMidMat, false);
  addDeciduousTree(4.6, 486.8, 9.8, 3.5, leafDarkMat, false);
  addDeciduousTree(12.2, 474.8, 10.2, 3.6, leafGoldMat, false);
  addDeciduousTree(3.5, 475.5, 11.0, 3.9, leafDarkMat, false);
  addDeciduousTree(4.8, 499.5, 8.2, 2.6, leafGoldMat, false); // slender tree in front of Snee angular fin

  // Cascadilla Gorge wooded rim south of Hollister Drive (sv_120, sv_180, sv_240)
  addDeciduousTree(29.0, 509.5, 12.2, 4.4, leafDarkMat, false);
  addDeciduousTree(21.5, 512.5, 13.0, 4.6, leafMidMat, false);
  addDeciduousTree(14.0, 515.5, 12.5, 4.4, leafDarkMat, false);
  addDeciduousTree(42.5, 508.5, 11.8, 4.2, leafGoldMat, false);
  addDeciduousTree(48.0, 504.5, 11.2, 4.0, leafMidMat, false);

  // Dense dark-green ivy/pachysandra groundcover & low shrubs on sloped banks
  const shrubSpots = [
    // East bank up to Bard Hall stone podium (sv_0, sv_60)
    [32.2, 488.8, 2.4, 0.65, 2.0, ivyMat],
    [36.5, 487.8, 2.8, 0.7, 2.1, ivyMat],
    [40.8, 487.0, 2.6, 0.65, 1.9, ivyMat],
    [31.0, 479.0, 1.8, 0.9, 2.4, shrubMatA],
    [31.2, 471.0, 1.7, 0.85, 2.2, shrubMatB],
    // West bank between driveway & Snee Hall (sv_240, sv_300)
    [15.6, 484.5, 2.4, 0.65, 2.8, ivyMat],
    [14.8, 479.0, 2.3, 0.7, 2.6, ivyMat],
    [10.2, 496.5, 2.6, 0.7, 2.0, ivyMat],
    [5.8, 496.8, 2.4, 0.75, 2.0, shrubMatA],
    // Trolley Foot Bridge approach bank (sv_180, sv_240)
    [31.2, 506.0, 2.5, 1.15, 2.2, shrubMatB],
    [27.2, 507.2, 2.4, 0.9, 2.0, ivyMat],
  ];
  for (const [sx, sz, rx, ry, rz, mat] of shrubSpots) {
    addShrubCluster(sx, sz, rx, ry, rz, mat);
  }

  // =========================================================================
  // 8. PARKED SERVICE VEHICLES IN HOLLISTER HALL BAY (sv_0, sv_300)
  //    Tucked off the main road centerline at z ≈ 458..461, x = 4..16
  // =========================================================================
  function addParkedVehicle(x, z, rotY, bodyColor, isVan = false) {
    const car = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.35 });
    const bodyL = isVan ? 4.8 : 4.2;
    const bodyW = isVan ? 1.95 : 1.78;
    const bodyH = isVan ? 1.55 : 0.76;

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyL), bodyMat);
    chassis.position.y = 0.38 + bodyH / 2;
    chassis.castShadow = true;
    car.add(chassis);

    if (!isVan) {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.86, 0.62, bodyL * 0.52), darkGlassMat);
      cabin.position.set(0, 0.38 + bodyH + 0.28, -0.15);
      cabin.castShadow = true;
      car.add(cabin);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.84, 0.08, bodyL * 0.46), bodyMat);
      roof.position.set(0, 0.38 + bodyH + 0.6, -0.15);
      car.add(roof);
    } else {
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.9, 0.65, 0.12), darkGlassMat);
      windshield.position.set(0, 1.45, bodyL * 0.48);
      car.add(windshield);
    }

    for (const wx of [-bodyW * 0.46, bodyW * 0.46]) {
      for (const wz of [-bodyL * 0.3, bodyL * 0.3]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10), tyreMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.34, wz);
        car.add(wheel);
      }
    }
    seatFourWheelGroup(car, x, z, rotY, bodyW * 0.46, bodyL * 0.3, sampleSurface, 0);
    group.add(car);
  }

  addParkedVehicle(7.2, 457.8, 0.06, '#9e2323', false);  // Red sedan (sv_0, sv_300), shifted clear of 5m road
  addParkedVehicle(13.6, 458.0, 0.04, '#262b33', false); // Dark SUV (sv_0, sv_300)
  addParkedVehicle(3.2, 458.4, 0.08, '#eceee8', true);   // White Cornell service van (sv_0)

  if (Array.isArray(ctx?.animatables)) {
    ctx.animatables.push({
      update(_t, dt, state) {
        const isNight = Boolean(state?.isNight);
        const isSunset = !isNight && state?.timePreset === 'sunset';
        const blend = Math.min(1, (dt || 0.016) * 3.5);
        const blueHaloTarget = isNight ? 0.34 : (isSunset ? 0.2 : 0.08);
        const blueGlowTarget = isNight ? 2.7 : (isSunset ? 2.0 : 1.2);
        blueHaloMat.opacity += (blueHaloTarget - blueHaloMat.opacity) * blend;
        blueHaloMat.visible = blueHaloMat.opacity > 0.003;
        blueGlowMat.emissiveIntensity += (blueGlowTarget - blueGlowMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
