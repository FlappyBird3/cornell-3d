import * as THREE from 'three';

// Street View Point 069 — Central Avenue between McGraw Hall & White Hall
// GPS: 42.449724, -76.485815 | Local: x = -99.8, z = -191.9

export const BUILDING_OVERRIDES = {
  'McGraw Hall': {
    wallColor: '#666057',
    trimColor: '#cfc6b4',
    roofColor: '#454850',
    roofStyle: 'mansard',
    windowStyle: 'roman_arched',
    hasDormers: true,
    stories: 4,
  },
  'White Hall': {
    wallColor: '#7a7367',
    trimColor: '#d4cbb9',
    roofColor: '#4d525c',
    roofStyle: 'mansard',
    windowStyle: 'roman_arched',
    hasDormers: true,
    stories: 4,
  },
  'Morrill Hall': {
    wallColor: '#6c665c',
    trimColor: '#d4cbb9',
    roofColor: '#4a4f58',
    roofStyle: 'mansard',
    windowStyle: 'roman_arched',
    hasDormers: true,
    stories: 4,
  },
  'Olive Tjaden Hall': {
    wallColor: '#8d463a',
    trimColor: '#c8b69e',
    roofColor: '#464b54',
    roofStyle: 'mansard',
    windowStyle: 'roman_arched',
    hasDormers: true,
    stories: 4,
  },
};

// Central Avenue centerline spline near point 069 (z in [-232, -152])
const ROAD_PTS = [
  [-98.55, -154.06],
  [-100.50, -165.98],
  [-100.91, -173.45],
  [-100.93, -180.91],
  [-99.83, -191.95],
  [-93.27, -250.17],
];

function getRoadCenter(z) {
  for (let i = 0; i < ROAD_PTS.length - 1; i++) {
    const [x0, z0] = ROAD_PTS[i];
    const [x1, z1] = ROAD_PTS[i + 1];
    if ((z <= z0 && z >= z1) || i === ROAD_PTS.length - 2) {
      const t = (z - z0) / (z1 - z0);
      const cx = x0 + (x1 - x0) * t;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      // Tangent pointing north (-Z); right normal points east (+X)
      const tx = dx / len;
      const tz = dz / len;
      const nx = -tz;
      const nz = tx;
      return { cx, tx, tz, nx, nz, yaw: Math.atan2(dx, dz) };
    }
  }
  return { cx: -99.83, tx: 0.11, tz: -0.99, nx: 0.99, nz: 0.11, yaw: 0 };
}

function makePermitSignTexture(title, sub, accent = '#1d4f91') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#f2f2ee';
  g.fillRect(0, 0, 128, 192);
  g.strokeStyle = accent;
  g.lineWidth = 8;
  g.strokeRect(6, 6, 116, 180);
  g.fillStyle = accent;
  g.fillRect(10, 10, 108, 42);
  g.fillStyle = '#ffffff';
  g.font = 'bold 20px sans-serif';
  g.textAlign = 'center';
  g.fillText(title, 64, 38);
  g.fillStyle = '#1b1f26';
  g.font = 'bold 16px sans-serif';
  sub.forEach((line, idx) => g.fillText(line, 64, 82 + idx * 24));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltRibbon(pts, width, yOffset, mat, getHeight) {
  const positions = [];
  const uvs = [];
  const indices = [];
  let dist = 0;

  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    if (i > 0) dist += Math.hypot(x - prev[0], z - prev[1]);
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const rx = -dz;
    const rz = dx;
    const hw = width * 0.5;
    const lx = x - rx * hw;
    const lz = z - rz * hw;
    const rpx = x + rx * hw;
    const rpz = z + rz * hw;
    positions.push(lx, getHeight(lx, lz) + yOffset, lz);
    positions.push(rpx, getHeight(rpx, rpz) + yOffset, rpz);
    uvs.push(0, dist * 0.25, 1, dist * 0.25);

    if (i < pts.length - 1) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function makeTerrainPatch(cx, cz, width, length, yaw, yOffset, mat, getHeight, segW = 4, segL = 12) {
  const geo = new THREE.PlaneGeometry(width, length, segW, segL);
  geo.rotateX(-Math.PI / 2);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const wx = cx + lx * cos - lz * sin;
    const wz = cz + lx * sin + lz * cos;
    pos.setXYZ(i, wx, getHeight(wx, wz) + yOffset, wz);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function buildRealisticTree(x, z, scale, getHeight, trunkMat, leafMats, isPine = false) {
  const g = new THREE.Group();
  const y = getHeight(x, z);
  g.position.set(x, y, z);

  if (isPine) {
    const trunkH = 12.5 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14 * scale, 0.30 * scale, trunkH + 2.0, 8),
      trunkMat
    );
    trunk.position.y = trunkH * 0.5 - 1.0;
    trunk.castShadow = true;
    g.add(trunk);

    const tiers = [
      { y: 5.5, r: 2.3, h: 2.4 },
      { y: 7.4, r: 2.0, h: 2.2 },
      { y: 9.2, r: 1.6, h: 2.0 },
      { y: 10.9, r: 1.25, h: 1.8 },
      { y: 12.3, r: 0.85, h: 1.6 },
    ];
    tiers.forEach((t, idx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(t.r * scale, t.h * scale, 9),
        leafMats[idx % leafMats.length]
      );
      cone.position.y = t.y * scale;
      cone.castShadow = true;
      cone.receiveShadow = true;
      g.add(cone);
    });
    return g;
  }

  const trunkH = 3.8 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.32 * scale, trunkH + 2.0, 8),
    trunkMat
  );
  trunk.position.y = trunkH * 0.5 - 1.0;
  trunk.castShadow = true;
  g.add(trunk);

  // Primary branches
  const branchOffsets = [
    [0.5, 3.6, 0.3, 0.45, 0.2],
    [-0.5, 3.8, -0.25, -0.42, -0.2],
    [0.15, 4.0, -0.5, 0.2, -0.45],
  ];
  for (const [bx, by, bz, rx, rz] of branchOffsets) {
    const br = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 2.0 * scale, 6),
      trunkMat
    );
    br.position.set(bx * scale, by * scale, bz * scale);
    br.rotation.set(rx, 0, rz);
    g.add(br);
  }

  // Multi-lobe organic deciduous crown
  const lobes = [
    [0, 6.2, 0, 2.6, 2.3, 2.5],
    [1.6, 5.4, 0.9, 2.0, 1.8, 2.0],
    [-1.5, 5.6, 0.8, 2.1, 1.7, 1.9],
    [0.9, 5.3, -1.5, 2.0, 1.8, 2.0],
    [-1.3, 5.5, -1.2, 1.9, 1.7, 1.9],
    [0.2, 7.6, 0.2, 1.9, 1.6, 1.8],
  ];
  lobes.forEach(([lx, ly, lz, sx, sy, sz], i) => {
    const blob = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1, 1),
      leafMats[i % leafMats.length]
    );
    blob.position.set(lx * scale, ly * scale, lz * scale);
    blob.scale.set(sx * scale, sy * scale, sz * scale);
    blob.rotation.set(i * 0.7, i * 1.1, i * 0.5);
    blob.castShadow = true;
    blob.receiveShadow = true;
    g.add(blob);
  });

  return g;
}

function buildCornellLamppost(x, z, getHeight, ironMat, glowMat, haloMat, signTex = null) {
  const g = new THREE.Group();
  const y = getHeight(x, z);
  g.position.set(x, y, z);

  // Sunk foundation plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.4, 8), ironMat);
  plinth.position.y = -0.8;
  g.add(plinth);

  // Fluted post
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 3.85, 10), ironMat);
  pole.position.y = 2.05;
  pole.castShadow = true;
  g.add(pole);

  // Decorative collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.16, 10), ironMat);
  collar.position.y = 3.92;
  g.add(collar);

  // Lantern globe
  const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.44, 6), glowMat);
  globe.position.y = 4.22;
  g.add(globe);

  // Lantern cap + finial
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.24, 6), ironMat);
  cap.position.y = 4.56;
  g.add(cap);

  if (signTex) {
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.46, 0.03),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })
    );
    signBoard.position.set(0.12, 2.35, 0);
    signBoard.rotation.y = Math.PI * 0.35;
    g.add(signBoard);
  }

  if (haloMat) {
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), haloMat);
    halo.position.y = 4.22;
    halo.castShadow = false;
    halo.receiveShadow = false;
    g.add(halo);
  }
  return g;
}

function buildParkedVehicle(x, z, yaw, kind, colorHex, getHeight, glassMat, tireMat, bumperMat) {
  const g = new THREE.Group();
  const halfTrack = 0.90;
  const halfBase = 1.40;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const fl = getHeight(x - halfTrack * cosY + halfBase * sinY, z + halfTrack * sinY + halfBase * cosY);
  const fr = getHeight(x + halfTrack * cosY + halfBase * sinY, z - halfTrack * sinY + halfBase * cosY);
  const rl = getHeight(x - halfTrack * cosY - halfBase * sinY, z + halfTrack * sinY - halfBase * cosY);
  const rr = getHeight(x + halfTrack * cosY - halfBase * sinY, z - halfTrack * sinY - halfBase * cosY);
  g.position.set(x, (fl + fr + rl + rr) * 0.25 + 0.06, z);
  g.rotation.order = 'YXZ';
  g.rotation.y = yaw;
  g.rotation.x = -Math.atan((fl + fr - rl - rr) / (4 * halfBase));
  g.rotation.z = Math.atan((fr + rr - fl - rl) / (4 * halfTrack));

  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.35 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#b52020', roughness: 0.3 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#eef2f5', roughness: 0.2 });

  const specs = {
    sedan: { l: 4.35, w: 1.78, h: 0.72, cabL: 2.15, cabH: 0.56, cabZ: -0.15 },
    hatch: { l: 3.85, w: 1.72, h: 0.72, cabL: 2.05, cabH: 0.60, cabZ: -0.25 },
    suv:   { l: 4.65, w: 1.88, h: 0.86, cabL: 2.85, cabH: 0.72, cabZ: -0.35 },
    van:   { l: 5.35, w: 1.98, h: 0.96, cabL: 3.75, cabH: 0.92, cabZ: -0.45 },
  };
  const s = specs[kind] || specs.sedan;

  // Lower chassis
  const lower = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.l), bodyMat);
  lower.position.y = 0.36 + s.h * 0.5;
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  // Cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(s.w * 0.88, s.cabH, s.cabL), bodyMat);
  cabin.position.set(0, 0.36 + s.h + s.cabH * 0.48, s.cabZ);
  cabin.castShadow = true;
  g.add(cabin);

  // Windows band
  const win = new THREE.Mesh(new THREE.BoxGeometry(s.w * 0.90, s.cabH * 0.74, s.cabL * 0.90), glassMat);
  win.position.set(0, 0.36 + s.h + s.cabH * 0.50, s.cabZ);
  g.add(win);

  // Bumpers & lights
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(s.w * 1.02, 0.22, 0.14), bumperMat);
  frontBumper.position.set(0, 0.44, s.l * 0.5);
  g.add(frontBumper);
  const rearBumper = frontBumper.clone();
  rearBumper.position.z = -s.l * 0.5;
  g.add(rearBumper);

  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), headMat);
    hl.position.set(sx * s.w * 0.34, 0.72, s.l * 0.5 + 0.02);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), tailMat);
    tl.position.set(sx * s.w * 0.34, 0.72, -s.l * 0.5 - 0.02);
    g.add(tl);
  }

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(sx * (s.w * 0.48), 0.33, sz * (s.l * 0.31));
      w.castShadow = true;
      g.add(w);
    }
  }

  return g;
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_069';

  // Shared materials
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#474b52', roughness: 0.92 });
  const darkAsphaltMat = new THREE.MeshStandardMaterial({ color: '#3b3f46', roughness: 0.94 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#b7b3a8', roughness: 0.88 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#9c988e', roughness: 0.86 });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: '#ecebe4', roughness: 0.75 });
  const yellowPaintMat = new THREE.MeshStandardMaterial({ color: '#d8ab2b', roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#24262b', roughness: 0.48, metalness: 0.68 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c5c42', roughness: 0.85 });
  const llenrocStoneMat = new THREE.MeshStandardMaterial({ color: '#645e55', roughness: 0.92 });
  const sandstoneTrimMat = new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.84 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: '#454850', roughness: 0.78 });
  const windowArchMat = new THREE.MeshStandardMaterial({ color: '#252930', roughness: 0.25, metalness: 0.35 });
  const carGlassMat = new THREE.MeshStandardMaterial({ color: '#2b3845', roughness: 0.18, metalness: 0.55 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
  const bumperMat = new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.7 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: new THREE.Color('#ffcf78'),
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd284,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4e3c2e', roughness: 0.94 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#3d6833', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#4c793b', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#33592a', roughness: 0.90 }),
  ];
  const pineMats = [
    new THREE.MeshStandardMaterial({ color: '#274628', roughness: 0.90 }),
    new THREE.MeshStandardMaterial({ color: '#315430', roughness: 0.90 }),
  ];

  // =========================================================================
  // 1. EAST-SIDE ANGLED PARKING APRON, STRIPING, CROSSWALK & YELLOW HATCH BOX
  // =========================================================================
  {
    // Paved asphalt parking bay widening Central Ave on its east side (z = -228 to -156)
    const bayPts = [];
    for (let z = -156; z >= -228; z -= 4) {
      const r = getRoadCenter(z);
      bayPts.push([r.cx + r.nx * 6.3, z + r.nz * 6.3]);
    }
    group.add(makeAsphaltRibbon(bayPts, 6.2, 0.06, asphaltMat, getHeight));

    // Granite curb along the east outer edge of the parking bay & west road edge
    for (let z = -156; z >= -228; z -= 3.5) {
      const r = getRoadCenter(z);
      // Skip east curb across the pedestrian walkway opening (z in [-194.2, -190.0])
      if (z > -190.0 || z < -194.2) {
        const ex = r.cx + r.nx * 9.45;
        const ez = z + r.nz * 9.45;
        const ey = getHeight(ex, ez);
        const eCurb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.8, 3.6), curbMat);
        eCurb.position.set(ex, ey - 0.72, ez);
        eCurb.rotation.y = r.yaw;
        eCurb.receiveShadow = true;
        group.add(eCurb);
      }
      // West curb along Central Ave
      const wx = r.cx - r.nx * 3.65;
      const wz = z - r.nz * 3.65;
      const wy = getHeight(wx, wz);
      const wCurb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.8, 3.6), curbMat);
      wCurb.position.set(wx, wy - 0.72, wz);
      wCurb.rotation.y = r.yaw;
      wCurb.receiveShadow = true;
      group.add(wCurb);
    }

    // Yellow edge line inside the west curb (distinctive in SV 0° and 180°)
    const yLinePts = [];
    for (let z = -155; z >= -230; z -= 3) {
      const r = getRoadCenter(z);
      yLinePts.push([r.cx - r.nx * 3.25, z - r.nz * 3.25]);
    }
    group.add(makeAsphaltRibbon(yLinePts, 0.14, 0.38, yellowPaintMat, getHeight));

    // White zebra crosswalk at z = -191.6 (crossing Central Ave toward the east path)
    const cwCenter = getRoadCenter(-191.6);
    for (let s = -2; s <= 2; s++) {
      const barZ = -191.6 + s * 0.72;
      const barX = cwCenter.cx + 0.15;
      const bar = makeTerrainPatch(barX, barZ, 5.4, 0.36, cwCenter.yaw, 0.39, whitePaintMat, getHeight, 3, 1);
      group.add(bar);
    }

    // Yellow diagonal-hatched no-parking box at the east walkway apron (z = -192.0)
    const hz = -192.0;
    const hr = getRoadCenter(hz);
    const hx = hr.cx + hr.nx * 6.5;
    const hzc = hz + hr.nz * 6.5;
    // White outer border lines of hatch box
    for (const side of [-1.9, 1.9]) {
      const border = makeTerrainPatch(
        hx, hzc + side, 5.2, 0.12, hr.yaw, 0.11, whitePaintMat, getHeight, 2, 1
      );
      group.add(border);
    }
    // Yellow perimeter + diagonal stripes
    for (const side of [-1.65, 1.65]) {
      group.add(makeTerrainPatch(hx, hzc + side, 4.9, 0.10, hr.yaw, 0.11, yellowPaintMat, getHeight, 2, 1));
    }
    for (let d = -1.6; d <= 1.6; d += 0.65) {
      group.add(makeTerrainPatch(
        hx + d * 0.75, hzc, 4.2, 0.11, hr.yaw + 0.58, 0.11, yellowPaintMat, getHeight, 2, 1
      ));
    }

    // Angled white parking stall lines (north & south of hatch box)
    const stallZs = [
      -196.0, -199.1, -202.2, -205.3, -208.4, -211.5, -214.6, -217.7, -220.8, -223.9,
      -188.2, -185.0, -181.8, -178.5, -175.2, -171.8, -168.4, -165.0, -161.6,
    ];
    for (const sz of stallZs) {
      const sr = getRoadCenter(sz);
      const sx = sr.cx + sr.nx * 6.55;
      const szc = sz + sr.nz * 6.55;
      group.add(makeTerrainPatch(sx, szc, 5.1, 0.11, sr.yaw - 0.34, 0.10, whitePaintMat, getHeight, 2, 1));
    }

    // Campus recycling/waste dumpster in the first stall south of the hatch box (SV 60°, 120°, 180°)
    {
      const dr = getRoadCenter(-186.6);
      const dx = dr.cx + dr.nx * 6.8;
      const dz = -186.6 + dr.nz * 6.8;
      const dy = getHeight(dx, dz);
      const dump = new THREE.Group();
      dump.position.set(dx, dy, dz);
      dump.rotation.y = dr.yaw - 0.32;

      const brownBinMat = new THREE.MeshStandardMaterial({ color: '#5c4132', roughness: 0.78, metalness: 0.25 });
      const blueBinMat = new THREE.MeshStandardMaterial({ color: '#24476e', roughness: 0.75, metalness: 0.25 });
      const lidMat = new THREE.MeshStandardMaterial({ color: '#222428', roughness: 0.8 });

      const mainBin = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.45, 1.65), brownBinMat);
      mainBin.position.y = 0.75;
      mainBin.castShadow = true;
      mainBin.receiveShadow = true;
      dump.add(mainBin);

      // Blue recycling front panel
      const bluePanel = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.38, 1.68), blueBinMat);
      bluePanel.position.set(-0.82, 0.75, 0);
      dump.add(bluePanel);

      // Slanted dark ribbed lid
      const lid = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.16, 1.72), lidMat);
      lid.position.set(0, 1.54, 0);
      lid.rotation.x = 0.12;
      lid.castShadow = true;
      dump.add(lid);

      // Sunk base skid so it never floats
      const skid = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 1.5), lidMat);
      skid.position.y = -0.65;
      dump.add(skid);

      group.add(dump);
    }

    // Parked vehicles matching Street View (angled nose-in toward east curb)
    const parkedCars = [
      // North of crosswalk (SV 0°, 60°)
      { z: -197.6, kind: 'suv',   color: '#eaecef' }, // White SUV
      { z: -200.7, kind: 'hatch', color: '#e6d872' }, // Pale yellow hatchback
      { z: -203.8, kind: 'sedan', color: '#8ea08e' }, // Sage green sedan
      { z: -206.9, kind: 'sedan', color: '#c8cdd2' }, // Silver sedan
      { z: -210.0, kind: 'sedan', color: '#39414d' }, // Dark charcoal sedan
      { z: -213.1, kind: 'suv',   color: '#e2e5e8' }, // White wagon
      { z: -216.2, kind: 'sedan', color: '#7a2e32' }, // Maroon sedan
      { z: -219.3, kind: 'sedan', color: '#b6bbc2' }, // Silver sedan
      // South of dumpster (SV 120°, 180°)
      { z: -183.3, kind: 'suv',   color: '#c4c9cf' }, // Silver minivan
      { z: -180.0, kind: 'sedan', color: '#26354d' }, // Dark navy sedan
      { z: -176.7, kind: 'sedan', color: '#c9ced4' }, // Silver sedan
      { z: -172.6, kind: 'van',   color: '#f1f2f0' }, // White commercial service van
      { z: -166.8, kind: 'sedan', color: '#9c2c31' }, // Red sedan
      { z: -163.4, kind: 'sedan', color: '#4d535c' }, // Gray sedan
    ];
    for (const car of parkedCars) {
      const r = getRoadCenter(car.z);
      const cx = r.cx + r.nx * 7.05;
      const cz = car.z + r.nz * 7.05;
      // Angled ~55° east-northeast
      const carYaw = r.yaw + Math.PI * 0.5 - 0.34;
      group.add(buildParkedVehicle(cx, cz, carYaw, car.kind, car.color, getHeight, carGlassMat, tireMat, bumperMat));
    }

    // Two blue/white Permit Parking signs flanking the east walkway (SV 60°, 120°)
    const permitTex = makePermitSignTexture('PARKING', ['PERMIT', 'REQUIRED', 'AT ALL', 'TIMES'], '#1d4f91');
    const permitSignMat = new THREE.MeshStandardMaterial({ map: permitTex, roughness: 0.45 });
    for (const pz of [-195.2, -189.4]) {
      const pr = getRoadCenter(pz);
      const px = pr.cx + pr.nx * 10.1;
      const pzc = pz + pr.nz * 10.1;
      const py = getHeight(px, pzc);
      const sg = new THREE.Group();
      sg.position.set(px, py, pzc);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.6, 0.06), ironMat);
      post.position.y = 0.6;
      post.castShadow = true;
      sg.add(post);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.03), permitSignMat);
      board.position.set(0, 2.15, 0);
      board.rotation.y = -Math.PI * 0.5 + pr.yaw;
      board.castShadow = true;
      sg.add(board);
      group.add(sg);
    }
  }

  // =========================================================================
  // 2. EAST WALKWAY, MCGRAW HALL CENTRAL STONE TOWER, ENTRY STOOP & BENCH
  // =========================================================================
  {
    // Asphalt walkway heading east between McGraw Hall & White Hall (SV 60°, 120°)
    const eastPathPts = [
      [-90.4, -192.2],
      [-82.0, -193.0],
      [-72.0, -193.8],
      [-62.0, -194.4],
    ];
    group.add(makeAsphaltRibbon(eastPathPts, 2.35, 0.15, darkAsphaltMat, getHeight));

    // Wooden campus bench on McGraw Hall's north-west lawn (visible in SV 60°, 120°)
    {
      const bx = -84.2;
      const bz = -187.4;
      const by = getHeight(bx, bz);
      const bench = new THREE.Group();
      bench.position.set(bx, by, bz);
      bench.rotation.y = -Math.PI * 0.46;

      // Sunk concrete footing pad
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.4, 0.85), concreteMat);
      pad.position.y = -0.66;
      bench.add(pad);

      for (const sx of [-0.72, 0.72]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.52), ironMat);
        leg.position.set(sx, 0.24, 0);
        bench.add(leg);
        const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.54, 0.07), ironMat);
        backPost.position.set(sx, 0.68, -0.22);
        backPost.rotation.x = -0.18;
        bench.add(backPost);
      }
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.07, 0.46), woodMat);
      seat.position.set(0, 0.48, 0.02);
      seat.castShadow = true;
      bench.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.34, 0.06), woodMat);
      back.position.set(0, 0.78, -0.22);
      back.rotation.x = -0.18;
      back.castShadow = true;
      bench.add(back);
      group.add(bench);
    }

    // McGraw Hall iconic central square stone tower with steep pyramidal slate roof (SV 120°, 180°)
    // Centered on McGraw Hall's west-central pavilion: x ≈ -75.8, z ≈ -162.0, roof ridge at h ≈ 20.5m
    {
      const tx = -75.8;
      const tz = -162.0;
      const ty = getHeight(tx, tz);
      const tower = new THREE.Group();
      tower.position.set(tx, ty, tz);
      tower.rotation.y = -0.032; // Align with McGraw Hall's Stone Row axis

      // Tower shaft rising from inside building mass up to 31.5m
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(8.8, 17.0, 9.2), llenrocStoneMat);
      shaft.position.y = 23.0;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      tower.add(shaft);

      // Buff sandstone corner quoins along upper tower corners
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          for (let qy = 19.5; qy <= 30.8; qy += 1.15) {
            const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.68), sandstoneTrimMat);
            quoin.position.set(sx * 4.25, qy, sz * 4.45);
            tower.add(quoin);
          }
        }
      }

      // Sandstone belt courses & cornice
      const belt = new THREE.Mesh(new THREE.BoxGeometry(9.25, 0.55, 9.65), sandstoneTrimMat);
      belt.position.y = 26.2;
      tower.add(belt);

      const cornice = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.75, 10.0), sandstoneTrimMat);
      cornice.position.y = 31.4;
      cornice.castShadow = true;
      tower.add(cornice);

      // Tall arched belfry windows on all 4 faces of the tower
      for (const side of [0, 1, 2, 3]) {
        const wg = new THREE.Group();
        wg.rotation.y = side * (Math.PI / 2);
        const faceDist = (side % 2 === 0) ? 4.62 : 4.42;
        for (const ox of [-1.7, 1.7]) {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 3.6, 0.22), sandstoneTrimMat);
          frame.position.set(ox, 28.6, faceDist);
          wg.add(frame);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.1, 0.26), windowArchMat);
          pane.position.set(ox, 28.55, faceDist);
          wg.add(pane);
        }
        tower.add(wg);
      }

      // Steep pyramidal slate roof + cresting finial
      const roof = new THREE.Mesh(new THREE.ConeGeometry(6.95, 9.4, 4), slateRoofMat);
      roof.position.y = 36.4;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      tower.add(roof);

      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.9), ironMat);
      crest.position.y = 41.2;
      tower.add(crest);

      group.add(tower);
    }

    // McGraw Hall west entry stone stoop, granite stairs & iron handrails (x ≈ -84.2, z ≈ -162.0)
    {
      const ex = -84.2;
      const ez = -162.0;
      const ey = getHeight(ex, ez);
      const entry = new THREE.Group();
      entry.position.set(ex, ey, ez);
      entry.rotation.y = -0.032;

      // Raised stone landing with sunk foundation
      const landing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 5.4), sandstoneTrimMat);
      landing.position.set(0.6, -0.35, 0);
      landing.castShadow = true;
      landing.receiveShadow = true;
      entry.add(landing);

      // Wide granite steps descending west toward Central Ave
      for (let i = 0; i < 6; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 4.4), curbMat);
        step.position.set(-0.85 - i * 0.36, 1.05 - i * 0.19, 0);
        step.receiveShadow = true;
        entry.add(step);
      }

      // Stone cheek walls + iron handrails
      for (const sz of [-2.4, 2.4]) {
        const cheek = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 0.42), llenrocStoneMat);
        cheek.position.set(-1.6, -0.25, sz);
        cheek.castShadow = true;
        entry.add(cheek);
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 6), ironMat);
        rail.position.set(-1.65, 1.15, sz * 0.85);
        rail.rotation.z = 1.08;
        entry.add(rail);
      }

      // Arched sandstone doorway surround on the west pavilion wall
      const surround = new THREE.Mesh(new THREE.BoxGeometry(0.48, 3.8, 3.2), sandstoneTrimMat);
      surround.position.set(0.95, 3.0, 0);
      entry.add(surround);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.52, 3.2, 2.3), woodMat);
      door.position.set(0.92, 2.75, 0);
      entry.add(door);

      group.add(entry);
    }
  }

  // =========================================================================
  // 3. WEST-SIDE CONCRETE SIDEWALK, RECTANGULAR PAD, HYDRANT & SLOPE PATHS
  // =========================================================================
  {
    // Wide concrete sidewalk following west side of Central Avenue (SV 0°, 180°, 240°, 300°)
    const swPts = [];
    for (let z = -152; z >= -232; z -= 4) {
      const r = getRoadCenter(z);
      // Grassy verge widens gradually going north (from ~1.4m south to ~3.4m north)
      const verge = z > -188 ? 5.2 : 5.2 + ((-188 - z) / 44) * 2.2;
      swPts.push([r.cx - r.nx * verge, z - r.nz * verge]);
    }
    group.add(makeAsphaltRibbon(swPts, 2.65, 0.09, concreteMat, getHeight));

    // Concrete sidewalk expansion joints every ~3.5m for crisp Street View detail
    for (let z = -156; z >= -228; z -= 3.5) {
      const r = getRoadCenter(z);
      const verge = z > -188 ? 5.2 : 5.2 + ((-188 - z) / 44) * 2.2;
      const sx = r.cx - r.nx * verge;
      const sz = z - r.nz * verge;
      group.add(makeTerrainPatch(sx, sz, 2.65, 0.05, r.yaw, 0.11, curbMat, getHeight, 2, 1));
    }

    // Rectangular concrete/gravel pad off the west edge of the sidewalk (SV 0°, 300°)
    {
      const pr = getRoadCenter(-210.5);
      const px = pr.cx - pr.nx * 10.6;
      const pz = -210.5 - pr.nz * 10.6;
      const padMat = new THREE.MeshStandardMaterial({ color: '#8f9398', roughness: 0.92 });
      group.add(makeTerrainPatch(px, pz, 3.6, 9.2, pr.yaw, 0.08, padMat, getHeight, 3, 6));
      // Light concrete border around pad
      for (const side of [-1.85, 1.85]) {
        const bx = px + pr.nx * side;
        const bz = pz + pr.nz * side;
        group.add(makeTerrainPatch(bx, bz, 0.22, 9.4, pr.yaw, 0.10, concreteMat, getHeight, 1, 5));
      }
    }

    // West-southwest asphalt path branching down Libe Slope (SV 240°, 300°)
    const slopePathPts = [
      [-106.2, -190.6],
      [-113.5, -190.3],
      [-122.8, -189.9],
      [-130.0, -199.5],
      [-135.5, -208.5],
    ];
    group.add(makeAsphaltRibbon(slopePathPts, 2.2, 0.16, darkAsphaltMat, getHeight));

    // Secondary rim path curving south along Libe Slope crest (SV 180°, 240°)
    const rimPathPts = [
      [-122.8, -189.9],
      [-115.5, -180.0],
      [-111.5, -169.5],
      [-109.5, -158.0],
    ];
    group.add(makeAsphaltRibbon(rimPathPts, 1.85, 0.15, darkAsphaltMat, getHeight));

    // Dark green fire hydrant with white dome cap in west grassy verge (SV 0°, 300°)
    {
      const hx = -103.6;
      const hz = -197.4;
      const hy = getHeight(hx, hz);
      const hyd = new THREE.Group();
      hyd.position.set(hx, hy, hz);

      const hydGreenMat = new THREE.MeshStandardMaterial({ color: '#1f4a2e', roughness: 0.45, metalness: 0.4 });
      const hydWhiteMat = new THREE.MeshStandardMaterial({ color: '#ecece6', roughness: 0.4, metalness: 0.2 });

      // Sunk footing
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.6, 10), hydGreenMat);
      base.position.y = -0.68;
      hyd.add(base);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.72, 10), hydGreenMat);
      body.position.y = 0.36;
      body.castShadow = true;
      hyd.add(body);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hydWhiteMat);
      cap.position.y = 0.72;
      cap.castShadow = true;
      hyd.add(cap);

      const topNut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 6), hydWhiteMat);
      topNut.position.y = 0.89;
      hyd.add(topNut);

      // Side nozzles
      for (const rot of [0, Math.PI / 2]) {
        const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.38, 8), hydGreenMat);
        noz.position.y = 0.52;
        noz.rotation.z = Math.PI / 2;
        noz.rotation.y = rot;
        hyd.add(noz);
      }

      group.add(hyd);
    }
  }

  // =========================================================================
  // 4. VINTAGE CORNELL LAMPPOSTS (WEST SIDEWALK & EAST LAWN)
  // =========================================================================
  {
    const noParkTex = makePermitSignTexture('NO', ['PARKING', 'ANY', 'TIME'], '#b52a35');
    // Prominent west sidewalk lamppost with pink/white No Parking sign (SV 180°, 240°)
    group.add(buildCornellLamppost(-108.4, -181.5, getHeight, ironMat, lampGlowMat, warmHaloMat, noParkTex));
    // North west-verge lamppost (SV 0°)
    group.add(buildCornellLamppost(-101.6, -217.5, getHeight, ironMat, lampGlowMat, warmHaloMat));
    // South west-sidewalk lamppost (SV 180°)
    group.add(buildCornellLamppost(-107.2, -160.5, getHeight, ironMat, lampGlowMat, warmHaloMat));
    // East walkway lamppost north of path (SV 60°, 120°)
    group.add(buildCornellLamppost(-89.8, -196.4, getHeight, ironMat, lampGlowMat, warmHaloMat));
    // East McGraw Hall lawn lamppost (SV 180°)
    group.add(buildCornellLamppost(-89.4, -165.0, getHeight, ironMat, lampGlowMat, warmHaloMat));
  }

  // =========================================================================
  // 5. MATURE DECIDUOUS TREES & LIBE SLOPE WHITE PINE (ALL 6 ANGLES)
  // =========================================================================
  {
    const trees = [
      // West verge young slender tree right beside hydrant (SV 0°, 300°)
      { x: -103.5, z: -200.2, s: 0.72, pine: false },
      // West lawn medium upright tree framing slope (SV 300°)
      { x: -117.5, z: -196.5, s: 0.96, pine: false },
      // West slope rim mature deciduous trees (SV 240°, 300°)
      { x: -118.2, z: -183.5, s: 1.05, pine: false },
      { x: -125.0, z: -191.0, s: 1.15, pine: false },
      { x: -115.0, z: -215.5, s: 1.08, pine: false },
      { x: -126.5, z: -208.0, s: 1.12, pine: false },
      // Iconic tall slender white pine on southwest slope (SV 180°, 240°)
      { x: -123.5, z: -164.5, s: 1.05, pine: true },
      // Medium tree beside the white pine (SV 180°, 240°)
      { x: -119.0, z: -167.5, s: 0.85, pine: false },
      // East lawn mature oaks/elms shading McGraw Hall west facade (SV 60°, 120°, 180°)
      { x: -84.8,  z: -185.8, s: 1.28, pine: false },
      { x: -86.2,  z: -172.5, s: 1.22, pine: false },
      { x: -86.5,  z: -155.0, s: 1.15, pine: false },
      // Medium maple north of the east asphalt path (SV 60°, 120°)
      { x: -85.2,  z: -200.5, s: 1.02, pine: false },
      // Small ornamental tree on White Hall south lawn (SV 0°, 60°)
      { x: -79.5,  z: -217.0, s: 0.68, pine: false },
    ];
    for (const t of trees) {
      group.add(buildRealisticTree(t.x, t.z, t.s, getHeight, trunkMat, t.pine ? pineMats : leafMats, t.pine));
    }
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
