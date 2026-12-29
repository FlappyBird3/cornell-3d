import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Seal & Serpent Society': {
    wallColor: '#dfd7c6',
    trimColor: '#45352b',
    roofColor: '#3f444c',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    hasDormers: true,
  },
  'Alpha Phi': {
    wallColor: '#ece9e0',
    trimColor: '#323a35',
    roofColor: '#3e434b',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: true,
  },
  'Undergraduate Admissions Office, Cornell University': {
    wallColor: '#edeae1',
    trimColor: '#f6f4ef',
    roofColor: '#3c4046',
    roofStyle: 'gable',
    hasDormers: true,
    hasPortico: true,
  },
};

// Roberts Place centerline points near SV point 082 (-36.8, -549.7)
const ROBERTS_PL_PTS = [
  [-68.0, -547.6],
  [-58.24, -547.22],
  [-47.48, -548.0],
  [-36.8, -549.66],
  [-26.45, -552.33],
  [-19.63, -555.0],
  [-14.54, -560.0],
  [-10.68, -566.11],
  [-8.21, -573.22],
  [-7.15, -580.67],
];

function distToRoad(x, z) {
  let minD = Infinity;
  for (let i = 0; i < ROBERTS_PL_PTS.length - 1; i++) {
    const [ax, az] = ROBERTS_PL_PTS[i];
    const [bx, bz] = ROBERTS_PL_PTS[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz;
    let t = len2 > 0 ? ((x - ax) * dx + (z - az) * dz) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    const px = ax + t * dx;
    const pz = az + t * dz;
    const d = Math.hypot(x - px, z - pz);
    if (d < minD) minD = d;
  }
  return minD;
}

function makeStreetSignTex(text, bg = '#1a5e34', fg = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = fg;
  g.lineWidth = 4;
  g.strokeRect(4, 4, 248, 56);
  g.fillStyle = fg;
  g.font = 'bold 28px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_082_roberts_place';

  // Shared materials
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#7d7a72', roughness: 0.92 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#5c5a54', roughness: 0.94 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#c4c2ba', roughness: 0.88 });
  const gravelMat = new THREE.MeshStandardMaterial({ color: '#8f8b82', roughness: 0.96 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#8e4a3b', roughness: 0.88 });
  const stuccoMat = new THREE.MeshStandardMaterial({ color: '#d8ceb8', roughness: 0.86 });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: '#3b2c22', roughness: 0.85 });
  const woodPorchMat = new THREE.MeshStandardMaterial({ color: '#705844', roughness: 0.86 });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: '#ece9e1', roughness: 0.68 });
  const blueTrimMat = new THREE.MeshStandardMaterial({ color: '#566b7a', roughness: 0.72 });
  const roofSlateMat = new THREE.MeshStandardMaterial({ color: '#3a3f46', roughness: 0.82 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1f2226', roughness: 0.48, metalness: 0.68 });
  const galvMat = new THREE.MeshStandardMaterial({ color: '#8e959c', roughness: 0.42, metalness: 0.65 });
  const poleWoodMat = new THREE.MeshStandardMaterial({ color: '#6b5744', roughness: 0.92 });
  const yellowGuyMat = new THREE.MeshStandardMaterial({ color: '#e6c229', roughness: 0.45 });
  const hydrantRedMat = new THREE.MeshStandardMaterial({ color: '#b82520', roughness: 0.45, metalness: 0.25 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#544132', roughness: 0.95 });
  const barkDarkMat = new THREE.MeshStandardMaterial({ color: '#423328', roughness: 0.96 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#2e5d27', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#3b6e2d', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#4b7e34', roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: '#264d21', roughness: 0.87 }),
  ];
  const shrubMats = [
    new THREE.MeshStandardMaterial({ color: '#346328', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#447531', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#2a5221', roughness: 0.9 }),
  ];
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d6',
    emissive: new THREE.Color('#ffcb70'),
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf78,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#2a3946',
    roughness: 0.18,
    metalness: 0.45,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.85 });
  const hubMat = new THREE.MeshStandardMaterial({ color: '#b8bec4', roughness: 0.35, metalness: 0.7 });

  const addMesh = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true, recv = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    m.castShadow = cast;
    m.receiveShadow = recv;
    group.add(m);
    return m;
  };

  // =========================================================================
  // 1. ROBERTS PLACE CURBS & CONCRETE SIDEWALK STRIP (within 40m of point 082)
  // =========================================================================
  for (let i = 0; i < ROBERTS_PL_PTS.length - 1; i++) {
    const [ax, az] = ROBERTS_PL_PTS[i];
    const [bx, bz] = ROBERTS_PL_PTS[i + 1];
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    if (Math.hypot(mx - (-36.8), mz - (-549.7)) > 41) continue;

    const dx = bx - ax;
    const dz = bz - az;
    const segLen = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    // Normal vector pointing right (south/outer side of curve)
    const nx = -dz / segLen;
    const nz = dx / segLen;

    // Both sides concrete curb, sunk 1.4m into terrain
    for (const side of [-1, 1]) {
      const cx = mx + nx * side * 3.72;
      const cz = mz + nz * side * 3.72;
      const cy = Math.min(
        getHeight(ax + nx * side * 3.72, az + nz * side * 3.72),
        getHeight(bx + nx * side * 3.72, bz + nz * side * 3.72),
        getHeight(cx, cz)
      );
      const topY = getHeight(cx, cz) + 0.16;
      const h = Math.max(1.5, topY - (cy - 1.4));
      addMesh(
        new THREE.BoxGeometry(0.24, h, segLen + 0.25),
        concreteMat,
        cx,
        topY - h * 0.5,
        cz,
        0,
        yaw,
        0,
        false,
        true
      );
    }

    // Concrete residential sidewalk along south/outer edge (matching Fall Creek Dr / Heights style)
    const sx = mx + nx * 4.55;
    const sz = mz + nz * 4.55;
    const sTop = getHeight(sx, sz) + 0.12;
    const sMin = Math.min(
      getHeight(ax + nx * 4.55, az + nz * 4.55),
      getHeight(bx + nx * 4.55, bz + nz * 4.55)
    );
    const sh = Math.max(1.4, sTop - (sMin - 1.3));
    addMesh(
      new THREE.BoxGeometry(1.38, sh, segLen + 0.35),
      concreteMat,
      sx,
      sTop - sh * 0.5,
      sz,
      0,
      yaw,
      0,
      false,
      true
    );
  }

  // =========================================================================
  // 2. ARCHITECTURAL ADDITIONS ON NEARBY CORNELL HEIGHTS HOUSES
  // =========================================================================

  // Helper: Covered residential entry portico with columns, balustrade, roof, steps
  function addPortico(cx, cz, width, depth, yaw, colMat = whiteTrimMat) {
    const pGroup = new THREE.Group();
    const baseY = getHeight(cx, cz);
    pGroup.position.set(cx, baseY, cz);
    pGroup.rotation.y = yaw;

    // Sunk stone foundation deck (sunk 3.2m so zero floating on steep slopes)
    const deckH = 3.75;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(width, deckH, depth), stoneMat);
    deck.position.set(0, 0.55 - deckH * 0.5, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    pGroup.add(deck);

    // Timber porch floor cap
    const floor = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, 0.12, depth + 0.16), woodPorchMat);
    floor.position.set(0, 0.61, 0);
    floor.receiveShadow = true;
    pGroup.add(floor);

    // Front & side columns
    const colH = 2.85;
    const colXs = [-width * 0.44, -width * 0.18, width * 0.18, width * 0.44];
    for (const lx of colXs) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, colH, 10), colMat);
      col.position.set(lx, 0.65 + colH * 0.5, depth * 0.42);
      col.castShadow = true;
      pGroup.add(col);
      // Base plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.32), colMat);
      plinth.position.set(lx, 0.77, depth * 0.42);
      pGroup.add(plinth);
    }

    // Porch railings on left/right of central entry opening
    for (const side of [-1, 1]) {
      const rx = side * width * 0.31;
      const rw = width * 0.26;
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.08, 0.1), colMat);
      topRail.position.set(rx, 1.52, depth * 0.42);
      pGroup.add(topRail);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.06, 0.08), colMat);
      botRail.position.set(rx, 0.84, depth * 0.42);
      pGroup.add(botRail);
      for (let b = -2; b <= 2; b++) {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.66, 0.05), colMat);
        bal.position.set(rx + b * (rw * 0.19), 1.18, depth * 0.42);
        pGroup.add(bal);
      }
      // Side railings
      const sRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, depth * 0.85), colMat);
      sRail.position.set(side * width * 0.44, 1.52, 0);
      pGroup.add(sRail);
    }

    // Entablature beam + pitched roof overhang
    const beam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.28, depth + 0.25), colMat);
    beam.position.set(0, 3.6, 0);
    beam.castShadow = true;
    pGroup.add(beam);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.55, 0.18, depth + 0.55), roofSlateMat);
    roof.position.set(0, 3.92, 0.08);
    roof.rotation.x = 0.22;
    roof.castShadow = true;
    pGroup.add(roof);

    // Front entry steps (4 risers descending toward street)
    for (let s = 0; s < 4; s++) {
      const stepH = 1.6;
      const stepTop = 0.5 - s * 0.18;
      const step = new THREE.Mesh(new THREE.BoxGeometry(width * 0.34, stepH, 0.36), stoneMat);
      step.position.set(0, stepTop - stepH * 0.5, depth * 0.5 + 0.18 + s * 0.34);
      step.castShadow = true;
      step.receiveShadow = true;
      pGroup.add(step);
    }

    // Warm porch ceiling lantern
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), warmGlowMat);
    lantern.position.set(0, 3.34, depth * 0.2);
    pGroup.add(lantern);
    const porchHalo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), warmHaloMat);
    porchHalo.position.set(0, 3.32, depth * 0.2);
    porchHalo.castShadow = false;
    porchHalo.receiveShadow = false;
    pGroup.add(porchHalo);

    group.add(pGroup);
  }

  // Helper: Tall exterior Cornell Heights red-brown brick chimney with stepped shoulder & flues
  function addBrickChimney(x, z, totalH, yaw = 0) {
    const g = new THREE.Group();
    const y0 = getHeight(x, z);
    g.position.set(x, y0, z);
    g.rotation.y = yaw;

    // Wide lower hearth stack (sunk 2.0m into slope)
    const lowerH = totalH * 0.52 + 2.0;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.65, lowerH, 1.05), brickMat);
    lower.position.set(0, lowerH * 0.5 - 2.0, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    g.add(lower);

    // Stone shoulder cap
    const shoulderY = totalH * 0.52;
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 1.15), stoneMat);
    shoulder.position.set(0, shoulderY, 0);
    g.add(shoulder);

    // Upper narrower brick shaft
    const upperH = totalH * 0.48;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.18, upperH, 0.85), brickMat);
    upper.position.set(0, shoulderY + upperH * 0.5, 0);
    upper.castShadow = true;
    g.add(upper);

    // Recessed vertical accent window slot (matching 316 Fall Creek Dr chimney in Street View)
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.1, 0.08), darkTimberMat);
    slot.position.set(0, shoulderY - 1.1, 0.52);
    g.add(slot);

    // Corbeled brick crown + stone cap + 2 terracotta flues
    const topY = totalH;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.28, 1.02), brickMat);
    crown.position.set(0, topY, 0);
    g.add(crown);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.12, 1.08), stoneMat);
    cap.position.set(0, topY + 0.18, 0);
    g.add(cap);
    for (const fx of [-0.28, 0.28]) {
      const flue = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.42, 8), darkStoneMat);
      flue.position.set(fx, topY + 0.42, 0);
      g.add(flue);
    }

    group.add(g);
  }

  // 2a. North-Northwest Residence (-43.4, -565.9) — visible in 0° and 300°
  addPortico(-43.4, -558.5, 5.8, 2.5, 0.04, whiteTrimMat);
  addBrickChimney(-38.2, -565.8, 14.0, Math.PI * 0.5);

  // Llenroc stone retaining wall along the front yard of North-Northwest Residence
  for (let x = -48.5; x <= -38.0; x += 2.6) {
    if (Math.abs(x - (-43.4)) < 1.35) continue; // gap for front walk steps
    const z = -554.4;
    const yTop = getHeight(x, z) + 0.95;
    addMesh(new THREE.BoxGeometry(2.68, 3.1, 0.65), stoneMat, x, yTop - 1.55, z, 0, -0.1, 0);
    addMesh(new THREE.BoxGeometry(2.74, 0.12, 0.74), darkStoneMat, x, yTop + 0.04, z, 0, -0.1, 0);
  }
  // Stone garden steps through the retaining wall
  for (let s = 0; s < 5; s++) {
    const sx = -43.4;
    const sz = -554.2 - s * 0.42;
    const sy = getHeight(sx, sz) + 0.15 + s * 0.16;
    addMesh(new THREE.BoxGeometry(2.2, 1.6, 0.45), concreteMat, sx, sy - 0.8, sz, 0, 0, 0);
  }
  // Iron handrails beside the stone steps (posts sunk deep into DEM)
  for (const side of [-1.05, 1.05]) {
    const hx = -43.4 + side;
    const y1 = getHeight(hx, -554.2) + 0.95;
    const y2 = getHeight(hx, -555.9) + 1.65;
    addMesh(new THREE.CylinderGeometry(0.03, 0.03, 2.0, 6), ironMat, hx, (y1 + y2) * 0.5, -555.05, -0.35, 0, 0);
    addMesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6), ironMat, hx, y1 - 1.05, -554.2);
    addMesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6), ironMat, hx, y2 - 1.05, -555.9);
  }

  // 2b. Southwest Carriage House / Garage (-50.5, -540.6) — visible in 240°
  {
    const gx = -50.5;
    const gz = -540.6;
    const gy = getHeight(gx, gz);
    // Warm Tudor stucco & dark half-timber ground-floor plinth wrap (sunk 2.2m)
    const plinthH = 5.4;
    addMesh(new THREE.BoxGeometry(4.45, plinthH, 6.15), stuccoMat, gx, gy + 3.2 - plinthH * 0.5, gz);
    // Dark timber horizontal belt beam & vertical corner pilasters
    addMesh(new THREE.BoxGeometry(4.56, 0.22, 6.26), darkTimberMat, gx, gy + 3.15, gz);
    for (const dx of [-2.18, 2.18]) {
      for (const dz of [-3.02, 3.02]) {
        addMesh(new THREE.BoxGeometry(0.2, 5.2, 0.2), darkTimberMat, gx + dx, gy + 0.65, gz + dz);
      }
    }
    // Recessed wooden carriage garage door facing Roberts Place (north face, z = -543.7)
    addMesh(new THREE.BoxGeometry(2.85, 2.45, 0.16), darkTimberMat, gx, gy + 1.32, gz - 3.06);
    addMesh(new THREE.BoxGeometry(2.6, 2.2, 0.12), woodPorchMat, gx, gy + 1.32, gz - 3.12);
    // Bracketed pitched wooden awning over garage door
    addMesh(new THREE.BoxGeometry(3.8, 0.16, 1.05), roofSlateMat, gx, gy + 2.95, gz - 3.45, -0.32, 0, 0);
    // Gravel parking apron between Roberts Place and garage
    const apY = getHeight(gx, -544.5);
    addMesh(new THREE.BoxGeometry(5.2, 1.2, 3.8), gravelMat, gx, apY - 0.55, -544.6, 0, 0.08, 0, false, true);
  }

  // 2c. Southeast Residence (-13.9, -534.2) — visible in 120° and 180°
  addPortico(-21.2, -543.1, 8.6, 2.7, Math.PI - 0.22, whiteTrimMat);
  addBrickChimney(-26.1, -535.2, 13.8, -Math.PI * 0.5);
  // Gravel driveway pad on west side of SE residence
  {
    const dx = -29.8;
    const dz = -544.5;
    const dy = getHeight(dx, dz);
    addMesh(new THREE.BoxGeometry(5.6, 2.2, 5.8), gravelMat, dx, dy - 1.15, dz, 0, -0.25, 0, false, true);
  }

  // 2d. Northeast Curve Residence (-17.7, -580.4) — visible in 0° and 60°
  addPortico(-20.8, -572.4, 6.2, 2.5, 0.18, whiteTrimMat);
  // Low stone garden wall along inside of Roberts Place curve
  const curveWallPts = [
    [-27.5, -562.5],
    [-24.0, -564.8],
    [-20.5, -567.2],
    [-17.2, -570.0],
  ];
  for (let i = 0; i < curveWallPts.length - 1; i++) {
    const [ax, az] = curveWallPts[i];
    const [bx, bz] = curveWallPts[i + 1];
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    const len = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(bx - ax, bz - az);
    const yTop = getHeight(mx, mz) + 0.72;
    addMesh(new THREE.BoxGeometry(0.55, 3.4, len + 0.2), stoneMat, mx, yTop - 1.7, mz, 0, yaw, 0);
    addMesh(new THREE.BoxGeometry(0.64, 0.12, len + 0.24), darkStoneMat, mx, yTop + 0.04, mz, 0, yaw, 0);
  }

  // 2e. 316 Fall Creek Dr Tudor Hillside House (-57.4, -517.8, 38m SSW — directly in real_240 & real_300!)
  addBrickChimney(-46.5, -518.4, 15.2, Math.PI * 0.42);
  {
    // Blue-gray trim bay window projection flush against east OSM wall (x = -45.2)
    const bx = -44.9;
    const bz = -513.5;
    const by = getHeight(bx, bz);
    addMesh(new THREE.BoxGeometry(1.4, 5.2, 2.6), blueTrimMat, bx, by + 1.1, bz, 0, 0.2, 0);
    addMesh(new THREE.BoxGeometry(0.12, 1.4, 2.1), glassMat, bx + 0.68, by + 2.3, bz - 0.1, 0, 0.2, 0);
    // Gravel pull-off pad in front of 316 Fall Creek Dr (matching real_0/real_300)
    const px = -43.0;
    const pz = -521.0;
    const py = getHeight(px, pz);
    addMesh(new THREE.BoxGeometry(7.2, 1.6, 5.4), gravelMat, px, py - 0.76, pz, 0, 0.18, 0, false, true);
  }

  // =========================================================================
  // 3. PARKED CARS, TRASH BIN, MAILBOXES & STREET SIGNS (matching Street View)
  // =========================================================================
  function addParkedCar(x, z, yaw, bodyHex, isSUV = false, lift = 0.04) {
    const car = new THREE.Group();
    const len = isSUV ? 4.45 : 4.35;
    const w = isSUV ? 1.88 : 1.78;
    const halfTrack = w * 0.48;
    const halfBase = len * 0.31;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const wheelY = (lx, lz) => getHeight(x + lx * cosY + lz * sinY, z - lx * sinY + lz * cosY);
    const fl = wheelY(-halfTrack, halfBase);
    const fr = wheelY(halfTrack, halfBase);
    const rl = wheelY(-halfTrack, -halfBase);
    const rr = wheelY(halfTrack, -halfBase);
    car.position.set(x, (fl + fr + rl + rr) * 0.25 + lift, z);
    car.rotation.order = 'YXZ';
    car.rotation.y = yaw;
    car.rotation.x = -Math.atan((fl + fr - rl - rr) / (4 * halfBase));
    car.rotation.z = Math.atan((fr + rr - fl - rl) / (4 * halfTrack));

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.32, metalness: 0.55 });
    const lowerH = isSUV ? 0.78 : 0.64;
    const cabinH = isSUV ? 0.68 : 0.54;
    const cabinLen = isSUV ? 2.65 : 2.15;
    const cabinZ = isSUV ? -0.25 : -0.15;

    // Lower body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, len), bodyMat);
    lower.position.set(0, 0.34 + lowerH * 0.5, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    // Cabin greenhouse
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, cabinH, cabinLen), bodyMat);
    cabin.position.set(0, 0.34 + lowerH + cabinH * 0.46, cabinZ);
    cabin.castShadow = true;
    car.add(cabin);

    // Windshield & side windows
    const wind = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, cabinH * 0.78, cabinLen + 0.06), glassMat);
    wind.position.set(0, 0.34 + lowerH + cabinH * 0.46, cabinZ);
    car.add(wind);

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14);
    wheelGeo.rotateZ(Math.PI * 0.5);
    const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.26, 10);
    hubGeo.rotateZ(Math.PI * 0.5);
    for (const wx of [-w * 0.48, w * 0.48]) {
      for (const wz of [-len * 0.31, len * 0.31]) {
        const wh = new THREE.Mesh(wheelGeo, wheelMat);
        wh.position.set(wx, 0.34, wz);
        car.add(wh);
        const hb = new THREE.Mesh(hubGeo, hubMat);
        hb.position.set(wx, 0.34, wz);
        car.add(hb);
      }
    }

    // Taillights & headlights
    const tailMat = new THREE.MeshStandardMaterial({ color: '#b52222', roughness: 0.25 });
    const headMat = new THREE.MeshStandardMaterial({ color: '#eef2f5', roughness: 0.2 });
    for (const lx of [-w * 0.34, w * 0.34]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.06), tailMat);
      tl.position.set(lx, 0.34 + lowerH * 0.65, -len * 0.5 - 0.01);
      car.add(tl);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.06), headMat);
      hl.position.set(lx, 0.34 + lowerH * 0.65, len * 0.5 + 0.01);
      car.add(hl);
    }

    group.add(car);
  }

  // Dark gray SUV parked in SW carriage-house apron (clear of road edge, matching real_0/real_300)
  addParkedCar(-50.4, -543.9, Math.PI * 0.5 + 0.08, '#4f5256', true);
  // Maroon coupe parked in SE house driveway (matching real_240/real_300)
  addParkedCar(-29.8, -544.6, -0.35, '#7e2228', false);
  // Olive-silver sedan parked in NNW house driveway
  addParkedCar(-35.4, -558.8, 0.12, '#9ca396', false);
  // Two cars at 316 Fall Creek Dr pull-off (matching real_0/real_300)
  addParkedCar(-44.6, -520.6, 0.42, '#a4ab9e', false);
  addParkedCar(-41.5, -521.5, 0.38, '#53565a', true);

  // Curbside gray rolling trash bin (matching real_240/real_300)
  {
    const bx = -47.4;
    const bz = -544.0;
    const by = getHeight(bx, bz);
    addMesh(new THREE.BoxGeometry(0.58, 0.95, 0.62), darkStoneMat, bx, by + 0.45, bz, 0, 0.15, 0);
    addMesh(new THREE.BoxGeometry(0.62, 0.08, 0.66), ironMat, bx, by + 0.95, bz, 0, 0.15, 0);
  }

  // ROBERTS PL street sign at the curve (-24.2, -557.8)
  {
    const sx = -24.2;
    const sz = -557.8;
    const sy = getHeight(sx, sz);
    addMesh(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 8), galvMat, sx, sy + 1.4, sz);
    const signMat = new THREE.MeshStandardMaterial({
      map: makeStreetSignTex('ROBERTS PL'),
      roughness: 0.45,
    });
    addMesh(new THREE.BoxGeometry(0.95, 0.24, 0.04), signMat, sx, sy + 3.05, sz, 0, -0.35, 0);
    const signMat2 = new THREE.MeshStandardMaterial({
      map: makeStreetSignTex('CORNELL HTS', '#1b2b4b'),
      roughness: 0.45,
    });
    addMesh(new THREE.BoxGeometry(0.95, 0.22, 0.04), signMat2, sx, sy + 2.8, sz, 0, 1.22, 0);
  }

  // Small diamond road-edge warning sign on south sidewalk (matching real_180/real_240)
  {
    const wx = -38.8;
    const wz = -544.9;
    const wy = getHeight(wx, wz);
    addMesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6), galvMat, wx, wy + 0.9, wz);
    addMesh(new THREE.BoxGeometry(0.45, 0.45, 0.03), whiteTrimMat, wx, wy + 1.95, wz, 0, 0.2, Math.PI * 0.25);
  }

  // Red fire hydrant near curve (-31.6, -554.6)
  {
    const hx = -31.6;
    const hz = -554.6;
    const hy = getHeight(hx, hz);
    addMesh(new THREE.CylinderGeometry(0.14, 0.16, 0.72, 10), hydrantRedMat, hx, hy + 0.32, hz);
    addMesh(new THREE.SphereGeometry(0.15, 10, 8), hydrantRedMat, hx, hy + 0.68, hz);
    addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), hydrantRedMat, hx, hy + 0.48, hz, 0, 0, Math.PI * 0.5);
  }

  // Residential mailboxes on wooden posts
  const mailboxCoords = [
    [-42.2, -553.2, 0.1],
    [-26.2, -547.8, Math.PI - 0.2],
    [-16.4, -563.8, -0.8],
  ];
  for (const [mx, mz, myaw] of mailboxCoords) {
    const my = getHeight(mx, mz);
    addMesh(new THREE.BoxGeometry(0.1, 1.6, 0.1), poleWoodMat, mx, my + 0.5, mz, 0, myaw, 0);
    addMesh(new THREE.BoxGeometry(0.24, 0.24, 0.46), ironMat, mx, my + 1.28, mz, 0, myaw, 0);
  }

  // =========================================================================
  // 4. WOODEN UTILITY POLES, GUY WIRES & CORNELL HEIGHTS STREETLAMPS
  // =========================================================================
  const utilityPoles = [
    [-55.8, -542.6, 0.05],
    [-34.5, -544.5, -0.22],
    [-16.8, -551.8, -0.78],
  ];
  for (const [px, pz, pyaw] of utilityPoles) {
    const py = getHeight(px, pz);
    // Tall weathered wooden utility pole (sunk 1.8m)
    addMesh(new THREE.CylinderGeometry(0.12, 0.17, 11.4, 10), poleWoodMat, px, py + 3.9, pz);
    // Upper wooden crossarm
    addMesh(new THREE.BoxGeometry(2.1, 0.14, 0.14), poleWoodMat, px, py + 8.8, pz, 0, pyaw, 0);
    // Streetlamp arm & warm glowing fixture
    const armX = px - Math.sin(pyaw) * 1.1;
    const armZ = pz - Math.cos(pyaw) * 1.1;
    addMesh(new THREE.CylinderGeometry(0.035, 0.04, 2.2, 6), galvMat, (px + armX) * 0.5, py + 7.2, (pz + armZ) * 0.5, 0, pyaw, Math.PI * 0.46);
    addMesh(new THREE.BoxGeometry(0.32, 0.14, 0.52), galvMat, armX, py + 7.28, armZ, 0, pyaw, 0);
    addMesh(new THREE.SphereGeometry(0.14, 8, 8), warmGlowMat, armX, py + 7.18, armZ);
    const poleHalo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), warmHaloMat);
    poleHalo.position.set(armX, py + 7.12, armZ);
    poleHalo.scale.set(1.2, 0.72, 1.2);
    poleHalo.castShadow = false;
    poleHalo.receiveShadow = false;
    group.add(poleHalo);
    // Yellow safety guy-wire sleeve (matching real_120/real_180/real_240!)
    const gx = px + Math.cos(pyaw) * 1.4;
    const gz = pz - Math.sin(pyaw) * 1.4;
    const gy = getHeight(gx, gz);
    addMesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 6), yellowGuyMat, gx, gy + 1.1, gz, 0.25, pyaw, 0.28);
  }

  // Two classic black-iron Cornell Heights pedestrian lamps on north side
  const pedLamps = [
    [-46.2, -553.0],
    [-20.8, -561.2],
  ];
  for (const [lx, lz] of pedLamps) {
    const ly = getHeight(lx, lz);
    addMesh(new THREE.CylinderGeometry(0.06, 0.11, 4.6, 8), ironMat, lx, ly + 1.7, lz);
    addMesh(new THREE.SphereGeometry(0.22, 10, 8), warmGlowMat, lx, ly + 4.1, lz);
    addMesh(new THREE.ConeGeometry(0.28, 0.18, 8), ironMat, lx, ly + 4.35, lz);
    const pedHalo = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), warmHaloMat);
    pedHalo.position.set(lx, ly + 4.1, lz);
    pedHalo.castShadow = false;
    pedHalo.receiveShadow = false;
    group.add(pedHalo);
  }

  // =========================================================================
  // 5. GORGE-RIM METAL SAFETY RAILING & WOODED HILLSIDE STEPS
  // =========================================================================
  // Black metal safety fence along the southern slope toward Fall Creek Gorge (matching real_120/real_180/real_240)
  const fencePts = [
    [-45.0, -537.5],
    [-39.5, -536.2],
    [-34.0, -535.6],
    [-29.0, -535.4],
  ];
  for (let i = 0; i < fencePts.length - 1; i++) {
    const [ax, az] = fencePts[i];
    const [bx, bz] = fencePts[i + 1];
    const segLen = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(bx - ax, bz - az);
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    const yA = getHeight(ax, az);
    const yB = getHeight(bx, bz);
    const yM = (yA + yB) * 0.5;
    const pitch = -Math.atan2(yB - yA, segLen);
    // Top & mid rails
    addMesh(new THREE.CylinderGeometry(0.035, 0.035, segLen, 6), ironMat, mx, yM + 1.05, mz, Math.PI * 0.5 + pitch, yaw, 0, false, false);
    addMesh(new THREE.CylinderGeometry(0.025, 0.025, segLen, 6), ironMat, mx, yM + 0.55, mz, Math.PI * 0.5 + pitch, yaw, 0, false, false);
    // Fence posts
    addMesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), ironMat, ax, yA + 0.15, az);
  }
  {
    const [lx, lz] = fencePts[fencePts.length - 1];
    addMesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), ironMat, lx, getHeight(lx, lz) + 0.15, lz);
  }

  // Timber hillside steps descending south into the wooded embankment (matching real_0)
  for (let s = 0; s < 7; s++) {
    const tx = -36.5;
    const tz = -541.5 + s * 0.85;
    const ty = getHeight(tx, tz);
    addMesh(new THREE.BoxGeometry(1.45, 0.35, 0.36), darkTimberMat, tx, ty - 0.06, tz, 0, 0.08, 0);
  }

  // =========================================================================
  // 6. LUSH MATURE CORNELL HEIGHTS DECIDUOUS CANOPY & UNDERSTORY SHRUBS
  // =========================================================================
  const rand = seededRand(82082);

  function addMatureTree(x, z, h, crownR) {
    // Safety check: never clip into Roberts Place road
    if (distToRoad(x, z) < 4.8) return;
    const y = getHeight(x, z);
    const tGroup = new THREE.Group();
    tGroup.position.set(x, y, z);

    const trunkH = h * 0.52;
    const rBot = Math.max(0.2, crownR * 0.095);
    const rTop = rBot * 0.62;
    const leanX = (rand() - 0.5) * 0.08;
    const leanZ = (rand() - 0.5) * 0.08;
    const bMat = rand() > 0.5 ? barkMat : barkDarkMat;

    // Main trunk (sunk 1.6m into slope so never floats)
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, trunkH + 1.6, 8), bMat);
    trunk.position.set(0, trunkH * 0.5 - 0.8, 0);
    trunk.rotation.set(leanX, 0, leanZ);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tGroup.add(trunk);

    // 2-3 forked upper boughs
    const boughCount = 2 + Math.floor(rand() * 2);
    for (let b = 0; b < boughCount; b++) {
      const ang = (b / boughCount) * Math.PI * 2 + rand() * 0.9;
      const bLen = h * 0.28;
      const bough = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 0.45, rTop * 0.82, bLen, 6), bMat);
      bough.position.set(Math.cos(ang) * bLen * 0.28, trunkH + bLen * 0.28, Math.sin(ang) * bLen * 0.28);
      bough.rotation.z = -Math.cos(ang) * 0.42;
      bough.rotation.x = Math.sin(ang) * 0.42;
      bough.castShadow = true;
      tGroup.add(bough);
    }

    // Multi-lobed organic deciduous foliage crown
    const lobes = 5;
    for (let i = 0; i < lobes; i++) {
      const mat = leafMats[Math.floor(rand() * leafMats.length)];
      const lr = crownR * (i === 0 ? 0.72 : 0.48 + rand() * 0.24);
      const ang = (i / (lobes - 1)) * Math.PI * 2 + rand() * 0.6;
      const rad = i === 0 ? 0 : crownR * (0.42 + rand() * 0.22);
      const ly = trunkH + crownR * (i === 0 ? 0.68 : 0.28 + rand() * 0.45);
      const lobe = new THREE.Mesh(new THREE.DodecahedronGeometry(lr, 1), mat);
      lobe.scale.set(1.0 + rand() * 0.2, 0.78 + rand() * 0.2, 1.0 + rand() * 0.2);
      lobe.position.set(Math.cos(ang) * rad, ly, Math.sin(ang) * rad);
      lobe.castShadow = true;
      lobe.receiveShadow = true;
      tGroup.add(lobe);
    }

    group.add(tGroup);
  }

  function addShrubCluster(x, z, count, spread) {
    if (distToRoad(x, z) < 4.5) return;
    for (let i = 0; i < count; i++) {
      const sx = x + (rand() - 0.5) * spread;
      const sz = z + (rand() - 0.5) * spread;
      if (distToRoad(sx, sz) < 4.5) continue;
      const sy = getHeight(sx, sz);
      const r = 0.65 + rand() * 0.75;
      const mat = shrubMats[Math.floor(rand() * shrubMats.length)];
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      m.scale.set(1.2, 0.72, 1.15);
      m.position.set(sx, sy + r * 0.38, sz);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // Mature deciduous trees carefully placed around SV point 082 (all within 40m, clear of road & buildings)
  const treeSpecs = [
    // South / gorge-rim hillside (120°, 180°, 240° — dense green canopy matching real_120/180/240!)
    [-44.5, -541.5, 15.5, 4.4],
    [-41.5, -538.5, 14.2, 4.0],
    [-33.2, -539.2, 16.0, 4.5],
    [-42.0, -534.5, 16.8, 4.8],
    [-35.8, -533.2, 15.2, 4.4],
    [-30.5, -533.8, 14.8, 4.2],
    [-39.2, -526.8, 17.5, 5.0],
    [-32.4, -525.5, 16.2, 4.6],
    [-26.8, -523.5, 15.8, 4.5],
    [-45.8, -528.2, 14.5, 4.0],
    [-55.5, -538.5, 15.0, 4.3],
    [-59.2, -541.5, 16.2, 4.6],
    [-56.0, -531.0, 14.8, 4.1],
    [-23.5, -547.0, 13.8, 3.8],
    [-16.2, -548.5, 14.6, 4.2],
    [-9.5, -546.8, 15.4, 4.4],
    [-3.5, -552.5, 15.8, 4.5],
    [-2.5, -561.0, 14.5, 4.1],
    // North / west residential yards (0°, 60°, 300° — framing the Cornell Heights houses!)
    [-51.8, -553.8, 15.2, 4.3],
    [-58.5, -554.5, 16.5, 4.6],
    [-62.5, -556.8, 14.2, 3.9],
    [-51.2, -562.0, 13.6, 3.8],
    [-35.2, -555.2, 14.4, 4.0],
    [-33.8, -564.5, 15.8, 4.5],
    [-32.5, -573.0, 16.4, 4.6],
    [-28.2, -560.5, 14.0, 3.9],
    [-25.5, -568.5, 13.5, 3.7],
    [-16.2, -566.5, 12.8, 3.6],
    [-12.0, -574.5, 14.2, 4.0],
    [-2.5, -571.5, 15.0, 4.3],
    [-42.5, -576.5, 15.6, 4.4],
    [-48.5, -577.5, 14.8, 4.1],
  ];
  for (const [tx, tz, th, tr] of treeSpecs) {
    addMatureTree(tx, tz, th, tr);
  }

  // Dense understory shrubs, ferns & yard hedges along embankments and house fronts
  const shrubSpots = [
    [-45.8, -543.2, 4, 3.2],
    [-40.5, -543.4, 5, 3.6],
    [-35.5, -543.6, 4, 3.4],
    [-39.0, -536.5, 6, 5.0],
    [-33.0, -536.0, 6, 4.8],
    [-44.0, -531.0, 5, 4.5],
    [-36.5, -528.5, 6, 5.2],
    [-55.2, -541.5, 4, 3.2],
    [-47.2, -555.8, 4, 3.0],
    [-39.8, -555.8, 4, 3.0],
    [-32.5, -557.2, 4, 3.2],
    [-26.5, -562.2, 4, 3.0],
    [-20.5, -567.8, 4, 3.2],
    [-14.8, -550.2, 4, 3.0],
    [-6.2, -554.5, 5, 3.8],
  ];
  for (const [sx, sz, cnt, spr] of shrubSpots) {
    addShrubCluster(sx, sz, cnt, spr);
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
        warmGlowMat.emissiveIntensity += (glowTarget - warmGlowMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
