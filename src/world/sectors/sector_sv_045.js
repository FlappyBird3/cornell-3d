import * as THREE from 'three';

// Street View Point 045 — West Avenue (lat 42.448483, lon -76.48765, x = -250.6, z = -53.7)
// Visual-diff modeling from 6 panoramic Google Street View angles (0°, 60°, 120°, 180°, 240°, 300°).

export const BUILDING_OVERRIDES = {
  'Founders Hall': {
    wallColor: '#867e6d',
    trimColor: '#d8d0be',
    roofColor: '#484e53',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    stories: 3,
    hasDormers: true,
  },
  'Baker Tower': {
    wallColor: '#847e71',
    trimColor: '#d6cfc0',
    roofColor: '#464b52',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    stories: 5,
    hasDormers: true,
  },
  'South Baker Hall': {
    wallColor: '#8a8272',
    trimColor: '#dcd5c5',
    roofColor: '#464b52',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    stories: 4,
    hasDormers: true,
  },
  'Mennen Hall': {
    wallColor: '#827e73',
    trimColor: '#d9d3c6',
    roofColor: '#474c54',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    stories: 3,
    hasDormers: true,
  },
  'North Baker Hall': {
    wallColor: '#8a8272',
    trimColor: '#dcd5c5',
    roofColor: '#464b52',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    stories: 3,
    hasDormers: true,
  },
};

// Exact West Avenue centerline x(z) between (-252.02, -124.52) and (-249.83, -18.34)
function westAveCenterX(z) {
  return -252.02 + 0.020625 * (z + 124.52);
}

// Founders Hall east facade x(z) between (-271.4, -61.4) and (-269.8, -28.2)
function foundersEastX(z) {
  const t = (z - -61.4) / (-28.2 - -61.4);
  return -271.4 + Math.max(-0.35, Math.min(1.15, t)) * 1.6;
}

function makePermitSignTexture(bg, line1, line2, fg = '#152010') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 192);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 116, 180);
  ctx.fillStyle = fg;
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 64, 68);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(line2, 64, 122);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Builds a terrain-conforming slab strip with a deep vertical skirt so nothing ever floats on slopes
function addTerrainStrip(group, getHeight, zStart, zEnd, step, getCenterX, width, yOffset, skirtDepth, mat) {
  const count = Math.max(1, Math.round((zEnd - zStart) / step));
  const dz = (zEnd - zStart) / count;
  const geom = new THREE.BoxGeometry(width, skirtDepth, dz + 0.06);

  for (let i = 0; i < count; i++) {
    const z0 = zStart + i * dz;
    const z1 = z0 + dz;
    const zm = 0.5 * (z0 + z1);
    const xm = getCenterX(zm);
    const h0 = getHeight(getCenterX(z0), z0);
    const h1 = getHeight(getCenterX(z1), z1);
    const hL = getHeight(xm - width * 0.45, zm);
    const hR = getHeight(xm + width * 0.45, zm);
    const hm = Math.max(getHeight(xm, zm), 0.5 * (h0 + h1));

    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(xm, hm + yOffset - skirtDepth * 0.5, zm);
    // Tilt slightly along Z and X to hug the local terrain grade
    const pitchX = -Math.atan2(h1 - h0, dz);
    const rollZ = Math.atan2(hR - hL, width * 0.9);
    mesh.rotation.set(pitchX, 0, rollZ);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}

// Detailed parked car aligned to local terrain slope
function addParkedCar(group, getHeight, x, z, yaw, bodyColor, style = 'sedan') {
  const car = new THREE.Group();
  const hC = getHeight(x, z);
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);

  const hFront = getHeight(x + fx * 1.8, z + fz * 1.8);
  const hBack = getHeight(x - fx * 1.8, z - fz * 1.8);
  const hRight = getHeight(x + rx * 0.9, z + rz * 0.9);
  const hLeft = getHeight(x - rx * 0.9, z - rz * 0.9);

  const baseY = 0.5 * (hFront + hBack) + 0.02;
  car.position.set(x, baseY, z);
  car.rotation.order = 'YXZ';
  car.rotation.y = yaw;
  car.rotation.x = -Math.atan2(hFront - hBack, 3.6);
  car.rotation.z = Math.atan2(hLeft - hRight, 1.8);

  const isSUV = style === 'suv' || style === 'minivan';
  const isHatch = style === 'hatch';
  const len = style === 'minivan' ? 4.65 : isSUV ? 4.4 : isHatch ? 4.05 : 4.45;
  const wid = isSUV ? 1.86 : 1.78;
  const lowerH = isSUV ? 0.68 : 0.56;
  const cabinH = isSUV ? 0.66 : 0.54;
  const wheelR = isSUV ? 0.35 : 0.31;

  const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1b242c', roughness: 0.14, metalness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#222428', roughness: 0.85 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#181a1d', roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#c8cdd4', roughness: 0.35, metalness: 0.7 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#b51c1c', roughness: 0.3, emissive: '#380505' });
  const headMat = new THREE.MeshStandardMaterial({ color: '#ecefe8', roughness: 0.25 });
  const plateMat = new THREE.MeshStandardMaterial({ color: '#e6b832', roughness: 0.55 }); // NY gold plate

  // Lower body
  const body = new THREE.Mesh(new THREE.BoxGeometry(wid, lowerH, len), paintMat);
  body.position.y = wheelR + lowerH * 0.42;
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Dark rocker bumpers
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(wid + 0.03, 0.22, len + 0.05), trimMat);
  bumper.position.y = wheelR + 0.06;
  car.add(bumper);

  // Cabin greenhouse
  const cabinLen = style === 'minivan' ? len * 0.66 : isSUV ? len * 0.58 : isHatch ? len * 0.56 : len * 0.46;
  const cabinZ = isSUV || isHatch ? -0.35 : -0.18;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, cabinH, cabinLen), paintMat);
  cabin.position.set(0, wheelR + lowerH * 0.82 + cabinH * 0.45, cabinZ);
  cabin.castShadow = true;
  car.add(cabin);

  // Side & front/rear windows
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, cabinH * 0.72, cabinLen * 0.84), glassMat);
  sideGlass.position.set(0, wheelR + lowerH * 0.82 + cabinH * 0.48, cabinZ);
  car.add(sideGlass);

  const windGlass = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.78, cabinH * 0.74, cabinLen + 0.04), glassMat);
  windGlass.position.set(0, wheelR + lowerH * 0.82 + cabinH * 0.46, cabinZ);
  car.add(windGlass);

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.23, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.58, wheelR * 0.58, 0.25, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const axZ = len * 0.31;
  const axX = wid * 0.48;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.position.set(sx * axX, wheelR, sz * axZ);
      tire.castShadow = true;
      car.add(tire);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.set(sx * axX, wheelR, sz * axZ);
      car.add(rim);
    }
  }

  // Headlights (+Z front) & Taillights (-Z rear)
  const lightY = wheelR + lowerH * 0.52;
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), headMat);
    hl.position.set(sx * (wid * 0.34), lightY, len * 0.5 + 0.01);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.06), tailMat);
    tl.position.set(sx * (wid * 0.34), lightY + 0.03, -len * 0.5 - 0.01);
    car.add(tl);
  }
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.04), plateMat);
  plate.position.set(0, wheelR + lowerH * 0.32, -len * 0.5 - 0.02);
  car.add(plate);

  group.add(car);
}

// Mature spreading deciduous street tree (London plane / oak) with multi-branch crown
function addMatureStreetTree(group, getHeight, x, z, scale = 1.0, seed = 1) {
  const y = getHeight(x, z);
  const tree = new THREE.Group();
  tree.position.set(x, y, z);

  const barkMat = new THREE.MeshStandardMaterial({ color: '#5b5143', roughness: 0.94 });
  const leafColors = ['#536933', '#667937', '#455a2b', '#77833e'];

  // Main trunk sunk 1.6m into ground
  const trunkH = 5.0 * scale;
  const trunkR = 0.42 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(trunkR * 0.78, trunkR * 1.25, trunkH + 1.6, 10),
    barkMat
  );
  trunk.position.y = trunkH * 0.5 - 0.8;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // 4 spreading boughs
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI * 0.5) + seed * 0.7;
    const bLen = (3.4 + (i % 2) * 0.9) * scale;
    const bough = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.25, trunkR * 0.52, bLen, 7),
      barkMat
    );
    bough.position.set(
      Math.cos(ang) * bLen * 0.32,
      trunkH * 0.86 + bLen * 0.32,
      Math.sin(ang) * bLen * 0.32
    );
    bough.rotation.z = -Math.cos(ang) * 0.65;
    bough.rotation.x = Math.sin(ang) * 0.65;
    bough.castShadow = true;
    tree.add(bough);
  }

  // Layered organic canopy clusters
  const clusters = [
    [0, 8.2, 0, 3.6],
    [-2.4, 7.2, 1.5, 2.9],
    [2.5, 7.1, -1.3, 3.0],
    [1.8, 7.6, 2.2, 2.7],
    [-2.1, 7.4, -2.0, 2.8],
    [0.4, 9.5, -0.5, 2.6],
    [-1.2, 6.2, 2.7, 2.2],
    [2.8, 6.4, 0.8, 2.3],
  ];
  clusters.forEach(([cx, cy, cz, r], idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: leafColors[(idx + seed) % leafColors.length],
      roughness: 0.88,
    });
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mat);
    puff.position.set(cx * scale, cy * scale, cz * scale);
    puff.scale.set(1.12, 0.78, 1.08);
    puff.rotation.set(idx * 0.5, seed + idx * 0.8, 0);
    puff.castShadow = true;
    puff.receiveShadow = true;
    tree.add(puff);
  });

  group.add(tree);
}

// Ornamental mulched shrub on Libe Slope (burgundy / plum / deep green)
function addSlopeShrub(group, getHeight, x, z, radius = 1.35, colorHex = '#5f3034', seed = 1) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Mulch bed ring sunk into slope
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.96 });
  const mulch = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.18, radius * 1.38, 1.2, 12), mulchMat);
  mulch.position.y = -0.52;
  mulch.receiveShadow = true;
  g.add(mulch);

  const mainMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#3f522f', roughness: 0.9 });
  const puffs = [
    [0, radius * 0.62, 0, radius * 0.85, mainMat],
    [radius * 0.45, radius * 0.42, radius * 0.3, radius * 0.58, mainMat],
    [-radius * 0.42, radius * 0.45, -radius * 0.28, radius * 0.6, accentMat],
    [radius * 0.15, radius * 0.92, -radius * 0.12, radius * 0.52, mainMat],
  ];
  puffs.forEach(([px, py, pz, r, mat], idx) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    m.position.set(px, py, pz);
    m.scale.set(1.08, 0.88, 1.05);
    m.rotation.y = seed + idx * 1.1;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });

  group.add(g);
}

// Conifer / spruce tree for lower Libe Slope north edge
function addSlopeConifer(group, getHeight, x, z, height = 11.5) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4c3e32', roughness: 0.95 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, height * 0.45 + 1.8, 8), trunkMat);
  trunk.position.y = height * 0.22 - 0.9;
  g.add(trunk);

  const foliageColors = ['#2f4928', '#38552d', '#294022'];
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const r = (2.8 - t * 1.65) * (height / 11.5);
    const h = (3.4 - t * 0.7) * (height / 11.5);
    const mat = new THREE.MeshStandardMaterial({ color: foliageColors[i % foliageColors.length], roughness: 0.9 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), mat);
    cone.position.y = 2.0 + i * (height * 0.165);
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  }
  group.add(g);
}

// Modern dark-bronze West Avenue cobra/shoebox LED streetlight pole
function addWestAveLightPole(group, getHeight, nightLights, x, z, withDiamondSign = false) {
  const y = getHeight(x, z);
  const pole = new THREE.Group();
  pole.position.set(x, y, z);

  const poleMat = new THREE.MeshStandardMaterial({ color: '#2f3234', roughness: 0.55, metalness: 0.55 });
  const concMat = new THREE.MeshStandardMaterial({ color: '#9c9a92', roughness: 0.9 });

  // Sunk concrete footing
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.8, 10), concMat);
  base.position.y = -0.78;
  pole.add(base);

  // Tapered vertical shaft (8.6m tall)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.13, 8.6, 10), poleMat);
  shaft.position.y = 4.3;
  shaft.castShadow = true;
  pole.add(shaft);

  // East-facing horizontal arm over West Avenue (+X)
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.08), poleMat);
  arm.position.set(0.72, 8.5, 0);
  arm.castShadow = true;
  pole.add(arm);

  // Shoebox LED luminaire head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.13, 0.34), poleMat);
  head.position.set(1.38, 8.48, 0);
  pole.add(head);

  // Emissive lens
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#fff3d6',
    emissive: '#ffcf7a',
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.26), lensMat);
  lens.position.set(1.38, 8.40, 0);
  pole.add(lens);

  if (Array.isArray(nightLights)) {
    nightLights.push(lensMat);
  }

  // Optional small gray regulatory diamond sign visible on the NW pole in SV 0° & 300°
  if (withDiamondSign) {
    const signMat = new THREE.MeshStandardMaterial({ color: '#8e9296', roughness: 0.5, metalness: 0.25 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.04), signMat);
    sign.position.set(0.05, 2.25, 0.16);
    sign.rotation.z = Math.PI / 4;
    pole.add(sign);
  }

  group.add(pole);
}

// Parking permit sign post along east curb of West Ave
function addPermitSign(group, getHeight, x, z, bg, line1, line2, fg) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const postMat = new THREE.MeshStandardMaterial({ color: '#3b3e3f', roughness: 0.65, metalness: 0.5 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 3.6, 8), postMat);
  post.position.y = 0.65; // Sunk 1.15m into ground, top at +2.45m
  post.castShadow = true;
  g.add(post);

  const tex = makePermitSignTexture(bg, line1, line2, fg);
  const signMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const backMat = new THREE.MeshStandardMaterial({ color: '#8a8e92', roughness: 0.6, metalness: 0.3 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.52, 0.36), [
    backMat, signMat, backMat, backMat, backMat, backMat,
  ]);
  plate.position.set(-0.02, 2.2, 0);
  g.add(plate);

  group.add(g);
}

// Founders Hall east facade Collegiate Gothic stone detailing + continuous ivy foundation hedge
function addFoundersHallDetails(group, getHeight) {
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#7d7564', roughness: 0.92 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#d6cebc', roughness: 0.8 });
  const darkGlassMat = new THREE.MeshStandardMaterial({ color: '#262d34', roughness: 0.25, metalness: 0.35 });
  const hedgeDark = new THREE.MeshStandardMaterial({ color: '#2f4926', roughness: 0.94 });
  const hedgeMid = new THREE.MeshStandardMaterial({ color: '#3b572c', roughness: 0.92 });

  // 1. Stone water-table plinth sunk 2.2m along the east base of Founders Hall
  addTerrainStrip(
    group,
    getHeight,
    -73.0,
    -26.0,
    3.0,
    (z) => foundersEastX(z) + 0.15,
    1.1,
    0.45,
    2.6,
    stoneMat
  );

  // 2. Gothic stone buttresses with sloped limestone caps along east wall
  const buttressZs = [-68.0, -59.5, -51.5, -43.5, -35.5, -28.5];
  for (const bz of buttressZs) {
    const bx = foundersEastX(bz) + 0.55;
    const by = getHeight(bx, bz);

    // Lower wider buttress pier (sunk 2m)
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.2, 0.85), stoneMat);
    lower.position.set(bx, by + 1.1, bz);
    lower.castShadow = true;
    lower.receiveShadow = true;
    group.add(lower);

    // Sloped limestone weathering cap at mid-height
    const capMid = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 0.95), limestoneMat);
    capMid.position.set(bx, by + 4.25, bz);
    group.add(capMid);

    // Upper narrower buttress shaft
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.62, 5.2, 0.68), stoneMat);
    upper.position.set(bx - 0.16, by + 6.9, bz);
    upper.castShadow = true;
    group.add(upper);

    // Top limestone cap below cornice
    const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.78), limestoneMat);
    capTop.position.set(bx - 0.16, by + 9.55, bz);
    group.add(capTop);
  }

  // 3. Limestone-framed mullioned casement window bays on the ground floor (matching SV 240° & 300°)
  const bayZs = [-64.0, -55.5, -47.5, -39.5, -32.0];
  for (const wz of bayZs) {
    const wx = foundersEastX(wz) + 0.42;
    const wy = getHeight(wx, wz);

    // Limestone outer frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.85, 3.2), limestoneMat);
    frame.position.set(wx, wy + 2.35, wz);
    group.add(frame);

    // Recessed dark casement glass
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.48, 2.75), darkGlassMat);
    glass.position.set(wx + 0.02, wy + 2.35, wz);
    group.add(glass);

    // Vertical limestone mullions (3-light Gothic casement)
    for (const dm of [-0.68, 0.68]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.56, 0.14), limestoneMat);
      mullion.position.set(wx + 0.02, wy + 2.35, wz + dm);
      group.add(mullion);
    }
  }

  // 4. Two Collegiate Gothic stone chimney stacks rising above Founders Hall roof
  for (const cz of [-62.5, -36.5]) {
    const cx = foundersEastX(cz) - 2.6;
    const cy = getHeight(cx, cz);
    const stack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 4.2, 1.95), stoneMat);
    stack.position.set(cx, cy + 14.8, cz);
    stack.castShadow = true;
    group.add(stack);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.38, 2.25), limestoneMat);
    crown.position.set(cx, cy + 16.95, cz);
    group.add(crown);
  }

  // 5. Continuous lush ivy/privet foundation hedge along east wall of Founders Hall
  for (let z = -72.0; z <= -31.5; z += 1.85) {
    const hx = foundersEastX(z) + 1.55;
    const hy = getHeight(hx, z);
    const mat = Math.round(z) % 2 === 0 ? hedgeDark : hedgeMid;
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(1.22, 1), mat);
    bush.position.set(hx, hy + 0.72, z);
    bush.scale.set(0.92, 0.85, 1.25);
    bush.rotation.y = z * 0.43;
    bush.castShadow = true;
    bush.receiveShadow = true;
    group.add(bush);
  }

  // Brighter ornamental corner shrub at SE end of Founders Hall (visible in SV 180° & 240°)
  addSlopeShrub(group, getHeight, foundersEastX(-28.0) + 2.1, -28.0, 1.35, '#687a30', 9);
}

export function buildSector(ctx) {
  const { getHeight, nightLights } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_045_west_ave';

  // Shared materials
  const parkingAsphaltMat = new THREE.MeshStandardMaterial({ color: '#464a50', roughness: 0.92 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#b4b0a6', roughness: 0.88 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#bdbab1', roughness: 0.9 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#ecece6', roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#404448', roughness: 0.75, metalness: 0.55 });

  // =========================================================================
  // 1. EAST SIDE OF WEST AVE: ANGLED PARKING BAY, CURB, STRIPES & PARKED CARS
  // =========================================================================

  // Paved angled parking bay extending east of West Ave asphalt (+4.0m to +9.2m)
  addTerrainStrip(
    group,
    getHeight,
    -88.0,
    -19.0,
    2.5,
    (z) => westAveCenterX(z) + 6.55,
    5.4,
    0.05,
    2.2,
    parkingAsphaltMat
  );

  // Eastern concrete curb backing the angled parking stalls along foot of Libe Slope
  addTerrainStrip(
    group,
    getHeight,
    -88.5,
    -18.5,
    2.5,
    (z) => westAveCenterX(z) + 9.3,
    0.26,
    0.22,
    2.2,
    curbMat
  );

  // Angled double-white parking stall stripes (~60° nose-in toward Libe Slope)
  const stripeGeo = new THREE.BoxGeometry(4.8, 0.03, 0.11);
  for (let z = -86.0; z <= -20.5; z += 3.25) {
    const sx = westAveCenterX(z) + 6.6;
    const h0 = getHeight(sx - 1.8, z - 0.9);
    const h1 = getHeight(sx + 1.8, z + 0.9);
    const sy = Math.max(getHeight(sx, z), 0.5 * (h0 + h1)) + 0.08;

    for (const pairOff of [-0.14, 0.14]) {
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.set(sx, sy, z + pairOff);
      stripe.rotation.y = 0.48; // ~27° angled stalls facing NE into the curb
      stripe.rotation.z = Math.atan2(h1 - h0, 4.0);
      group.add(stripe);
    }
  }

  // Row of parked cars matching exact Google Street View lineup (SV 0°, 60°, 120°, 180°)
  // Yaw ~2.05 rad (+X East, -Z North) aligns nose ENE parallel to the angled stall stripes
  const parkYaw = 2.05;
  const parkedCars = [
    { z: -84.2, color: '#e6e8ec', style: 'minivan' }, // White minivan (far north)
    { z: -79.2, color: '#d8dce2', style: 'hatch' },   // White compact SUV
    { z: -75.8, color: '#f0f2f4', style: 'hatch' },   // White boxy hatchback
    { z: -71.8, color: '#244b9e', style: 'hatch' },   // Royal blue Honda Fit
    { z: -67.2, color: '#6b7078', style: 'sedan' },   // Dark silver/gray sedan
    { z: -62.5, color: '#1b1d22', style: 'sedan' },   // Glossy black Subaru sedan
    { z: -56.0, color: '#1e2026', style: 'suv' },     // Black Honda CR-V SUV
    { z: -51.4, color: '#787d84', style: 'sedan' },   // Metallic gray Honda Civic
    // z = -46.5 intentionally left empty (visible empty stall in SV 120°)
    { z: -41.5, color: '#4b4f56', style: 'hatch' },   // Charcoal VW Golf hatchback
    { z: -37.8, color: '#5b6068', style: 'hatch' },   // Dark gray hatchback
    { z: -34.2, color: '#536882', style: 'sedan' },   // Slate blue sedan
    { z: -30.5, color: '#c4c8ce', style: 'sedan' },   // Silver sedan
    { z: -26.4, color: '#262c36', style: 'suv' },     // Dark navy SUV
  ];
  for (const c of parkedCars) {
    addParkedCar(group, getHeight, westAveCenterX(c.z) + 6.65, c.z, parkYaw, c.color, c.style);
  }

  // Cornell parking permit signs behind east curb (visible in SV 60° & 120°)
  addPermitSign(group, getHeight, westAveCenterX(-75.0) + 9.9, -75.0, '#62b832', 'PERMIT', 'ONLY', '#102008');
  addPermitSign(group, getHeight, westAveCenterX(-57.5) + 9.9, -57.5, '#1d2d44', 'RESERV', 'PERMIT', '#f2f4f8');
  addPermitSign(group, getHeight, westAveCenterX(-52.5) + 9.9, -52.5, '#62b832', 'CORNELL', 'PERMIT', '#102008');
  addPermitSign(group, getHeight, westAveCenterX(-34.0) + 9.9, -34.0, '#62b832', 'PERMIT', 'ONLY', '#102008');
  addPermitSign(group, getHeight, westAveCenterX(-26.0) + 9.9, -26.0, '#2c3540', 'NO PARK', 'TOW', '#f0f0f0');

  // Ornamental reddish-burgundy & green shrubs in mulch beds on lower Libe Slope
  addSlopeShrub(group, getHeight, westAveCenterX(-77.5) + 11.8, -77.5, 1.3, '#3b522c', 1);
  addSlopeShrub(group, getHeight, westAveCenterX(-69.5) + 11.8, -69.5, 1.45, '#3b502c', 2);
  addSlopeShrub(group, getHeight, westAveCenterX(-60.2) + 11.8, -60.2, 1.55, '#642f34', 3);
  addSlopeShrub(group, getHeight, westAveCenterX(-51.0) + 11.8, -51.0, 1.55, '#592b30', 4);
  addSlopeShrub(group, getHeight, westAveCenterX(-41.2) + 11.8, -41.2, 1.4, '#623134', 5);
  addSlopeShrub(group, getHeight, westAveCenterX(-31.5) + 11.8, -31.5, 1.45, '#583032', 6);
  addSlopeShrub(group, getHeight, westAveCenterX(-23.0) + 11.8, -23.0, 1.35, '#3c522d', 7);

  // Lower Libe Slope conifer cluster (NNE) & deciduous trees (within ~35m)
  addSlopeConifer(group, getHeight, -233.5, -83.5, 12.5);
  addSlopeConifer(group, getHeight, -229.0, -88.0, 14.0);
  addMatureStreetTree(group, getHeight, -224.5, -74.5, 1.05, 11);
  addMatureStreetTree(group, getHeight, -230.5, -27.5, 0.95, 12);

  // =========================================================================
  // 2. ROAD SURFACE DETAILS: STORM DRAINS & MANHOLE COVER
  // =========================================================================
  for (const [dx, dz] of [[3.55, -42.5], [-3.65, -43.5]]) {
    const gx = westAveCenterX(dz) + dx;
    const gy = getHeight(gx, dz) + 0.06;
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.85), ironMat);
    grate.position.set(gx, gy, dz);
    group.add(grate);
  }
  {
    const mx = westAveCenterX(-48.5) - 2.3;
    const my = getHeight(mx, -48.5) + 0.06;
    const manhole = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 16), ironMat);
    manhole.position.set(mx, my, -48.5);
    group.add(manhole);
  }

  // =========================================================================
  // 3. WEST SIDE OF WEST AVE: CURB, CONCRETE SIDEWALK, LIGHT POLES & TREES
  // =========================================================================

  // West concrete curb along road edge
  addTerrainStrip(
    group,
    getHeight,
    -91.0,
    -16.0,
    2.5,
    (z) => westAveCenterX(z) - 4.1,
    0.24,
    0.20,
    1.8,
    curbMat
  );

  // Continuous concrete sidewalk west of the grass verge (x = center - 6.3, width 1.85m)
  addTerrainStrip(
    group,
    getHeight,
    -91.0,
    -16.0,
    2.5,
    (z) => westAveCenterX(z) - 6.3,
    1.85,
    0.16,
    1.8,
    sidewalkMat
  );

  // Two tall dark-bronze modern streetlight poles in the grass verge (SV 0°, 180°, 240°, 300°)
  addWestAveLightPole(group, getHeight, nightLights, westAveCenterX(-68.5) - 4.75, -68.5, true);
  addWestAveLightPole(group, getHeight, nightLights, westAveCenterX(-25.5) - 4.75, -25.5, false);

  // Grand mature London plane / oak street trees along west side of sidewalk (SV 0°, 180°, 240°, 300°)
  addMatureStreetTree(group, getHeight, westAveCenterX(-85.5) - 8.6, -85.5, 1.15, 1);
  addMatureStreetTree(group, getHeight, westAveCenterX(-75.0) - 8.6, -75.0, 1.12, 2);
  addMatureStreetTree(group, getHeight, westAveCenterX(-64.5) - 8.2, -64.5, 0.78, 3); // Slender young tree by NW pole
  addMatureStreetTree(group, getHeight, westAveCenterX(-47.5) - 8.8, -47.5, 1.24, 4); // Large iconic oak in SV 240°
  addMatureStreetTree(group, getHeight, westAveCenterX(-31.5) - 8.8, -31.5, 1.14, 5);
  addMatureStreetTree(group, getHeight, westAveCenterX(-18.5) - 8.6, -18.5, 1.02, 6);

  // Small lawn details visible in SV 240° & 300°: red snow/hydrant marker stake, bollard light, bench
  {
    const rx = westAveCenterX(-55.5) - 8.9;
    const ry = getHeight(rx, -55.5);
    const redMat = new THREE.MeshStandardMaterial({ color: '#c4261d', roughness: 0.45 });
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6), redMat);
    stake.position.set(rx, ry + 0.55, -55.5);
    group.add(stake);
  }
  {
    const bx = -265.4;
    const bz = -52.5;
    const by = getHeight(bx, bz);
    const bolMat = new THREE.MeshStandardMaterial({ color: '#2b2e32', roughness: 0.6, metalness: 0.5 });
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.5, 10), bolMat);
    bol.position.set(bx, by + 0.35, bz);
    group.add(bol);
    const glowMat = new THREE.MeshStandardMaterial({ color: '#fff2cc', emissive: '#ffcf70', emissiveIntensity: 0.3 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 10), glowMat);
    cap.position.set(bx, by + 1.02, bz);
    group.add(cap);
    if (Array.isArray(nightLights)) nightLights.push(glowMat);
  }
  {
    // Campus bench tucked near Founders Hall SE lawn (clear of Baker Flagpole at -265, -35)
    const bx = -267.4;
    const bz = -39.5;
    const by = getHeight(bx, bz);
    const bench = new THREE.Group();
    bench.position.set(bx, by, bz);
    bench.rotation.y = Math.PI / 2;
    const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4c33', roughness: 0.85 });
    const legMat = new THREE.MeshStandardMaterial({ color: '#222428', roughness: 0.6, metalness: 0.6 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.48), woodMat);
    seat.position.y = 0.46;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.07), woodMat);
    back.position.set(0, 0.78, -0.22);
    back.rotation.x = -0.15;
    bench.add(back);
    for (const sx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.48), legMat);
      leg.position.set(sx, 0.05, 0);
      bench.add(leg);
    }
    group.add(bench);
  }

  // =========================================================================
  // 4. FOUNDERS HALL COLLEGIATE GOTHIC FACADE & FOUNDATION HEDGE
  // =========================================================================
  addFoundersHallDetails(group, getHeight);

  return { group };
}
