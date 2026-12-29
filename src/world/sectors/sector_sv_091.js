import * as THREE from 'three';

// Street View Point #091: Sage Avenue between Sage Hall (E) and Olin Hall (W/SW)
// GPS: 42.445908, -76.483993 | Local: (x=49.9, z=232.9)

export const BUILDING_OVERRIDES = {
  'Sage Hall': {
    wallColor: '#a44333',
    trimColor: '#cbb89b',
    roofColor: '#3a404a',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    hasDormers: true,
    hasPortico: false,
    stories: 4,
  },
  'Olin Hall': {
    wallColor: '#98634d',
    trimColor: '#cfc6b6',
    roofColor: '#484540',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    hasDormers: false,
    hasPortico: false,
    stories: 3,
  },
  'Barnes Hall': {
    wallColor: '#8d3f35',
    trimColor: '#b0a493',
    roofColor: '#434954',
    roofStyle: 'gothic_steep',
    windowStyle: 'roman_arched',
    hasDormers: true,
    stories: 3,
  },
};

function createTerrainConformingPatch(getHeight, x0, x1, z0, z1, segX, segZ, yOffset, mat) {
  const w = x1 - x0;
  const d = z1 - z0;
  const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const wx = cx + pos.getX(i);
    const wz = cz + pos.getZ(i);
    pos.setY(i, getHeight(wx, wz) + yOffset);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx, 0, cz);
  mesh.receiveShadow = true;
  return mesh;
}

function addCurbRibbon(group, getHeight, pts, width, height, sink, mat) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const y1 = getHeight(x1, z1);
    const y2 = getHeight(x2, z2);
    const my = (y1 + y2) * 0.5;
    const totalH = height + sink;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, len + 0.06), mat);
    mesh.position.set(mx, my + height - totalH * 0.5, mz);
    mesh.rotation.y = Math.atan2(dx, dz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}

function addDeciduousTree(group, getHeight, x, z, scale = 1.0, seed = 1, trunkMat, leafMats) {
  const y = getHeight(x, z);
  const tree = new THREE.Group();
  tree.position.set(x, y, z);

  const trunkH = 3.2 * scale;
  const trunkR = 0.24 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(trunkR * 0.65, trunkR * 1.15, trunkH + 1.5, 8),
    trunkMat
  );
  trunk.position.y = (trunkH - 1.5) * 0.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Branching limbs
  for (let b = 0; b < 3; b++) {
    const ang = (b * 2.094) + seed * 0.7;
    const limb = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.3, trunkR * 0.55, 2.2 * scale, 6),
      trunkMat
    );
    limb.position.set(Math.cos(ang) * 0.55 * scale, trunkH + 0.45 * scale, Math.sin(ang) * 0.55 * scale);
    limb.rotation.z = -Math.cos(ang) * 0.55;
    limb.rotation.x = Math.sin(ang) * 0.55;
    limb.castShadow = true;
    tree.add(limb);
  }

  // Multi-cluster lush canopy
  const offsets = [
    [0, 1.8, 0, 2.5],
    [1.35, 1.1, 0.75, 1.95],
    [-1.3, 1.25, 0.85, 1.9],
    [0.55, 1.2, -1.4, 1.85],
    [-1.05, 1.0, -1.15, 1.75],
    [0.2, 2.85, 0.25, 1.8],
  ];
  offsets.forEach(([ox, oy, oz, r], idx) => {
    const rot = seed * 1.3 + idx * 0.9;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const rx = (ox * cos - oz * sin) * scale;
    const rz = (ox * sin + oz * cos) * scale;
    const mat = leafMats[(idx + Math.floor(seed * 3)) % leafMats.length];
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mat);
    puff.scale.set(1.08, 0.86, 1.05);
    puff.position.set(rx, trunkH + oy * scale, rz);
    puff.rotation.set(idx * 0.4, rot, idx * 0.3);
    puff.castShadow = true;
    puff.receiveShadow = true;
    tree.add(puff);
  });

  group.add(tree);
}

function addShrubCluster(group, getHeight, x, z, radius = 1.4, height = 1.3, leafMats, seed = 1) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y - 0.35, z);
  for (let i = 0; i < 4; i++) {
    const a = seed + i * 1.57;
    const r = radius * (0.55 + (i % 2) * 0.22);
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      leafMats[(i + Math.floor(seed)) % leafMats.length]
    );
    m.scale.set(1.15, (height / radius) * 0.85, 1.1);
    m.position.set(Math.cos(a) * radius * 0.42, height * 0.45, Math.sin(a) * radius * 0.42);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  group.add(g);
}

const SV091_RIBBONS = [
  { w: 5, yOff: 0.28, pts: [[50.13, 180.8], [49.84, 220.6], [49.89, 232.87], [50.11, 251.49], [51.17, 256.94], [52.65, 261.94], [56.02, 268.94]] },
  { w: 2.4, yOff: 0.2, pts: [[74.67, 260.16], [73.64, 258.45], [72.78, 256.31], [72.57, 253.26], [71.67, 232.33], [58.62, 232.76], [49.89, 232.87]] },
  { w: 2.4, yOff: 0.2, pts: [[27.84, 212.33], [41.05, 217.82], [44.5, 219.21], [47.37, 219.98], [49.84, 220.6]] },
];

function makeSurfaceSampler(getHeight, ribbons) {
  return function sampleSurface(x, z) {
    let best = getHeight(x, z);
    // Sector 091 conforming asphalt parking aprons & sidewalks
    if (x >= 52.35 && x <= 57.65 && z >= 198 && z <= 256) best = Math.max(best, getHeight(x, z) + 0.045);
    if (x >= 41.55 && x <= 47.45 && z >= 204 && z <= 252) best = Math.max(best, getHeight(x, z) + 0.045);
    if (x >= 57.7 && x <= 59.5 && z >= 198 && z <= 260) best = Math.max(best, getHeight(x, z) + 0.14);
    if (x >= 59.4 && x <= 62.6 && z >= 231.2 && z <= 238.5) best = Math.max(best, getHeight(x, z) + 0.12);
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

function addParkedVehicle(group, sampleSurface, sharedCarMats, { x, z, yaw, color, type = 'sedan', roofRack = false }) {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.35 });
  const { glassMat, trimMat, wheelMat, rimMat, headMat, tailMat } = sharedCarMats;

  const dims = {
    sedan:       { w: 1.78, l: 4.5, bodyH: 0.62, cabL: 2.25, cabH: 0.56, cabZ: -0.15 },
    coupe:       { w: 1.76, l: 4.25, bodyH: 0.58, cabL: 1.9,  cabH: 0.5,  cabZ: -0.2 },
    suv:         { w: 1.92, l: 4.65, bodyH: 0.76, cabL: 2.95, cabH: 0.68, cabZ: -0.35 },
    minivan:     { w: 1.92, l: 4.85, bodyH: 0.74, cabL: 3.35, cabH: 0.7,  cabZ: -0.25 },
    van:         { w: 2.02, l: 5.3,  bodyH: 0.84, cabL: 3.9,  cabH: 0.92, cabZ: -0.3 },
    pickup:      { w: 1.96, l: 5.35, bodyH: 0.76, cabL: 1.95, cabH: 0.68, cabZ: 0.65 },
    convertible: { w: 1.74, l: 4.2,  bodyH: 0.6,  cabL: 1.75, cabH: 0.48, cabZ: -0.2 },
  }[type] || { w: 1.78, l: 4.5, bodyH: 0.62, cabL: 2.25, cabH: 0.56, cabZ: -0.15 };

  const wheelR = type === 'pickup' || type === 'suv' || type === 'van' ? 0.38 : 0.32;
  const clearance = wheelR * 0.72;

  // Lower chassis
  const body = new THREE.Mesh(new THREE.BoxGeometry(dims.w, dims.bodyH, dims.l), bodyMat);
  body.position.y = clearance + dims.bodyH * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Cabin
  const cabMat = type === 'convertible' ? trimMat : bodyMat;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(dims.w * 0.86, dims.cabH, dims.cabL), cabMat);
  cab.position.set(0, clearance + dims.bodyH + dims.cabH * 0.46, dims.cabZ);
  cab.castShadow = true;
  car.add(cab);

  // Windows band
  const win = new THREE.Mesh(
    new THREE.BoxGeometry(dims.w * 0.88, dims.cabH * 0.72, dims.cabL * 0.9),
    glassMat
  );
  win.position.set(0, clearance + dims.bodyH + dims.cabH * 0.48, dims.cabZ);
  car.add(win);

  // Pickup bed interior
  if (type === 'pickup') {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(dims.w * 0.84, 0.25, 2.05), trimMat);
    bed.position.set(0, clearance + dims.bodyH - 0.08, -1.45);
    car.add(bed);
  }

  // Optional roof rack
  if (roofRack) {
    for (const rz of [-0.55, 0.35]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(dims.w * 0.76, 0.06, 0.08), trimMat);
      bar.position.set(0, clearance + dims.bodyH + dims.cabH + 0.03, dims.cabZ + rz);
      car.add(bar);
    }
  }

  // Bumpers + lights
  for (const dir of [-1, 1]) {
    const bump = new THREE.Mesh(new THREE.BoxGeometry(dims.w * 1.02, 0.22, 0.16), trimMat);
    bump.position.set(0, clearance + 0.14, dir * (dims.l * 0.5 + 0.04));
    car.add(bump);

    const lightMat = dir > 0 ? headMat : tailMat;
    for (const sx of [-1, 1]) {
      const lt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), lightMat);
      lt.position.set(sx * (dims.w * 0.36), clearance + dims.bodyH * 0.65, dir * (dims.l * 0.5 + 0.02));
      car.add(lt);
    }
  }

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.55, wheelR * 0.55, 0.26, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const wx = dims.w * 0.48;
  const wz = dims.l * 0.32;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wMesh = new THREE.Mesh(wheelGeo, wheelMat);
      wMesh.position.set(sx * wx, wheelR, sz * wz);
      wMesh.castShadow = true;
      car.add(wMesh);
      const rMesh = new THREE.Mesh(rimGeo, rimMat);
      rMesh.position.set(sx * wx, wheelR, sz * wz);
      car.add(rMesh);
    }
  }

  seatFourWheelGroup(car, x, z, yaw, wx, wz, sampleSurface, 0);
  group.add(car);
}

function addCampusLamp(group, getHeight, lampMats, x, z) {
  const y = getHeight(x, z);
  const lamp = new THREE.Group();
  lamp.position.set(x, y, z);

  const { ironMat, glassMat, haloMat } = lampMats;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.5, 8), ironMat);
  base.position.y = -0.35;
  base.castShadow = true;
  lamp.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 3.6, 8), ironMat);
  post.position.y = 2.1;
  post.castShadow = true;
  lamp.add(post);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.5, 6), glassMat);
  lantern.position.y = 4.1;
  lamp.add(lantern);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.26, 6), ironMat);
  cap.position.y = 4.46;
  lamp.add(cap);

  if (haloMat) {
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), haloMat);
    halo.position.y = 4.1;
    halo.castShadow = false;
    halo.receiveShadow = false;
    lamp.add(halo);
  }

  group.add(lamp);
}

function addParkingSign(group, getHeight, postMat, x, z, yaw = 0, label = 'PERMIT\nONLY', bg = '#f2f2ee', fg = '#8c1d1d', makeSignTexture) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.7, 0.055), postMat);
  post.position.y = 0.75;
  post.castShadow = true;
  g.add(post);

  const signTex = makeSignTexture ? makeSignTexture(label.replace('\n', ' '), bg, fg, 256, 192) : null;
  const plateMat = signTex
    ? new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })
    : new THREE.MeshStandardMaterial({ color: bg, roughness: 0.5 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.03), plateMat);
  plate.position.y = 1.9;
  plate.castShadow = true;
  g.add(plate);

  group.add(g);
}

function buildSageHallWestDetails(group, getHeight) {
  const brickMat = new THREE.MeshStandardMaterial({ color: '#a44333', roughness: 0.85 });
  const darkBrickMat = new THREE.MeshStandardMaterial({ color: '#873326', roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#cbb89b', roughness: 0.8 });
  const brownstoneMat = new THREE.MeshStandardMaterial({ color: '#9c6852', roughness: 0.84 });
  const stepMat = new THREE.MeshStandardMaterial({ color: '#a86954', roughness: 0.86 });
  const slateMat = new THREE.MeshStandardMaterial({ color: '#39404b', roughness: 0.75, metalness: 0.12 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#232629', roughness: 0.5, metalness: 0.75 });
  const darkGlassMat = new THREE.MeshStandardMaterial({ color: '#192834', roughness: 0.18, metalness: 0.28 });
  const warmDoorMat = new THREE.MeshStandardMaterial({ color: '#3c2a1e', roughness: 0.6 });

  // 1. Grand West Entry Stairway rising from sidewalk (x=61.6) to Sage Hall west portal (x=78.4) at z=234.85
  const stairZ = 234.85;
  const botX = 62.2;
  const topX = 76.4;
  const botY = getHeight(botX, stairZ);
  const topY = getHeight(78.4, stairZ) + 1.45;
  const numSteps = 14;
  const stairW = 4.8;
  const stepRun = (topX - botX) / numSteps;
  const stepRise = (topY - botY) / numSteps;

  // Solid foundation wedge beneath stairs so nothing ever floats
  for (let i = 0; i < numSteps; i++) {
    const sx = botX + (i + 0.5) * stepRun;
    const sy = botY + (i + 1) * stepRise;
    const h = (sy - botY) + 1.8;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(stepRun + 0.12, h, stairW), stepMat);
    tread.position.set(sx, sy - h * 0.5, stairZ);
    tread.castShadow = true;
    tread.receiveShadow = true;
    group.add(tread);
  }

  // Upper landing patio into Sage Hall doorway
  const landingLen = 2.6;
  const landingH = (topY - botY) + 2.2;
  const landing = new THREE.Mesh(new THREE.BoxGeometry(landingLen, landingH, stairW + 1.2), stepMat);
  landing.position.set(topX + landingLen * 0.5 - 0.1, topY - landingH * 0.5, stairZ);
  landing.castShadow = true;
  landing.receiveShadow = true;
  group.add(landing);

  // Flanking stepped brownstone/brick cheek walls + buff stone coping + rounded bottom piers
  for (const side of [-1, 1]) {
    const cz = stairZ + side * (stairW * 0.5 + 0.34);
    for (let seg = 0; seg < 7; seg++) {
      const t = (seg + 0.5) / 7;
      const wx = botX + t * (topX - botX);
      const wy = botY + t * (topY - botY) + 0.95;
      const wh = (wy - botY) + 2.0;
      const segLen = (topX - botX) / 7 + 0.18;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(segLen, wh, 0.62), brownstoneMat);
      wall.position.set(wx, wy - wh * 0.5, cz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.06, 0.14, 0.72), stoneMat);
      cap.position.set(wx, wy + 0.07, cz);
      cap.castShadow = true;
      group.add(cap);
    }

    // Iconic curved/rounded sandstone end-bastions flanking the bottom of the stairs
    const pierX = botX - 0.35;
    const pierZ = stairZ + side * (stairW * 0.5 + 0.72);
    const pierBaseY = getHeight(pierX, pierZ);
    const pierH = 2.8;
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.88, pierH, 14), brownstoneMat);
    pier.position.set(pierX, pierBaseY + 1.1 - pierH * 0.5, pierZ);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);

    const pierCap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.88, 0.16, 14), stoneMat);
    pierCap.position.set(pierX, pierBaseY + 1.18, pierZ);
    pierCap.castShadow = true;
    group.add(pierCap);
  }

  // Center black iron handrail running up the middle of the stairway
  const railLen = Math.hypot(topX - botX, topY - botY);
  const railSlope = Math.atan2(topY - botY, topX - botX);
  const centerRail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, railLen, 8), ironMat);
  centerRail.rotation.z = Math.PI * 0.5 - railSlope;
  centerRail.position.set((botX + topX) * 0.5, (botY + topY) * 0.5 + 0.92, stairZ);
  centerRail.castShadow = true;
  group.add(centerRail);

  for (let p = 0; p <= 4; p++) {
    const t = p / 4;
    const px = botX + t * (topX - botX);
    const py = botY + t * (topY - botY);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.95, 6), ironMat);
    post.position.set(px, py + 0.47, stairZ);
    group.add(post);
  }

  // 2. Sage Hall Central Gothic Entrance Portal + Tall Belfry Tower & Steep Slate Spire
  const towerX = 80.6;
  const towerZ = 234.85;
  const towerBaseY = getHeight(towerX, towerZ);
  const towerW = 7.2; // Z span
  const towerD = 5.4; // X span (west face at x = 77.9)
  const towerH = 21.5;

  // Main tower shaft (sunk 2.5m into ground)
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(towerD, towerH + 2.5, towerW), brickMat);
  shaft.position.set(towerX, towerBaseY + (towerH - 2.5) * 0.5, towerZ);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  // Buff sandstone horizontal belt courses / stringcourses
  for (const bh of [4.8, 9.2, 13.8, 17.2, 21.2]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(towerD + 0.35, 0.38, towerW + 0.35), stoneMat);
    band.position.set(towerX, towerBaseY + bh, towerZ);
    band.castShadow = true;
    group.add(band);
  }

  // Pointed Gothic West Entrance Archway Surround at top of stairs
  const portalX = towerX - towerD * 0.5 - 0.18;
  const portalBaseY = topY;
  // Flanking stone piers
  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.6, 0.65), stoneMat);
    jamb.position.set(portalX, portalBaseY + 1.8, towerZ + side * 1.45);
    jamb.castShadow = true;
    group.add(jamb);
  }
  // Recessed dark Gothic doorway + double doors
  const recess = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.5, 2.3), darkGlassMat);
  recess.position.set(portalX + 0.15, portalBaseY + 1.75, towerZ);
  group.add(recess);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 1.8), warmDoorMat);
  doorFrame.position.set(portalX + 0.02, portalBaseY + 1.25, towerZ);
  group.add(doorFrame);
  // Pointed gable pediment & stone arch above portal
  const archGable = new THREE.Mesh(new THREE.ConeGeometry(2.25, 2.2, 4), stoneMat);
  archGable.rotation.y = Math.PI * 0.25;
  archGable.scale.set(0.28, 1.0, 1.28);
  archGable.position.set(portalX - 0.06, portalBaseY + 4.45, towerZ);
  archGable.castShadow = true;
  group.add(archGable);
  const archInner = new THREE.Mesh(new THREE.ConeGeometry(1.72, 1.75, 4), darkBrickMat);
  archInner.rotation.y = Math.PI * 0.25;
  archInner.scale.set(0.3, 1.0, 1.25);
  archInner.position.set(portalX - 0.12, portalBaseY + 4.25, towerZ);
  group.add(archInner);

  // Upper Gothic arched windows & belfry louvers on the west face of tower
  for (const wh of [7.1, 11.4, 15.6, 19.0]) {
    const count = wh > 16 ? 2 : 3;
    const spacing = count === 2 ? 2.1 : 1.7;
    for (let i = 0; i < count; i++) {
      const wz = towerZ + (i - (count - 1) * 0.5) * spacing;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.24, wh > 16 ? 2.5 : 2.1, 0.95), darkGlassMat);
      win.position.set(towerX - towerD * 0.5 - 0.04, towerBaseY + wh, wz);
      group.add(win);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 1.12), stoneMat);
      sill.position.set(towerX - towerD * 0.5 - 0.06, towerBaseY + wh - (wh > 16 ? 1.3 : 1.1), wz);
      group.add(sill);
    }
  }

  // Steep pyramidal slate spire atop the central tower
  const spireH = 9.5;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.8, spireH, 4), slateMat);
  spire.rotation.y = Math.PI * 0.25;
  spire.scale.set(towerD / 6.2, 1.0, towerW / 6.2);
  spire.position.set(towerX, towerBaseY + towerH + spireH * 0.5 - 0.2, towerZ);
  spire.castShadow = true;
  group.add(spire);

  // Iron spire finial
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 2.2, 6), ironMat);
  finial.position.set(towerX, towerBaseY + towerH + spireH + 0.7, towerZ);
  group.add(finial);

  // 3. NW and SW Corner Pavilion Steep Gothic Turret Roofs & Finials
  const pavilions = [
    { x: 79.8, z: 211.9, w: 6.8, d: 5.2 },
    { x: 82.2, z: 256.8, w: 6.8, d: 5.2 },
  ];
  for (const pav of pavilions) {
    const py = getHeight(pav.x, pav.z);
    const eaveY = py + 14.8;
    const turretH = 6.2;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, turretH, 4), slateMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(pav.d / 5.8, 1.0, pav.w / 5.8);
    roof.position.set(pav.x, eaveY + turretH * 0.5, pav.z);
    roof.castShadow = true;
    group.add(roof);

    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 1.6, 6), ironMat);
    crest.position.set(pav.x, eaveY + turretH + 0.65, pav.z);
    group.add(crest);
  }

  // 4. Steep Pointed Gothic Dormer Gables along Sage Hall West Roofline
  const dormerZs = [219.5, 226.2, 243.5, 249.5];
  for (const dz of dormerZs) {
    const dx = 80.5;
    const dy = getHeight(dx, dz) + 14.7;
    const gable = new THREE.Mesh(new THREE.ConeGeometry(1.65, 2.6, 4), brickMat);
    gable.rotation.y = Math.PI * 0.25;
    gable.scale.set(0.55, 1.0, 1.0);
    gable.position.set(dx, dy + 1.15, dz);
    gable.castShadow = true;
    group.add(gable);

    const dRoof = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.75, 4), slateMat);
    dRoof.rotation.y = Math.PI * 0.25;
    dRoof.scale.set(0.65, 1.0, 1.04);
    dRoof.position.set(dx + 0.35, dy + 1.3, dz);
    dRoof.castShadow = true;
    group.add(dRoof);

    const dWin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.15, 0.8), darkGlassMat);
    dWin.position.set(dx - 0.52, dy + 0.72, dz);
    group.add(dWin);
  }
}

function buildOlinHallEastDetails(group, getHeight) {
  const brickMat = new THREE.MeshStandardMaterial({ color: '#9a644e', roughness: 0.84 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#5b5147', roughness: 0.88 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#d4ccbc', roughness: 0.78 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1c2d3a', roughness: 0.16, metalness: 0.28 });
  const mullionMat = new THREE.MeshStandardMaterial({ color: '#c4c9ce', roughness: 0.4, metalness: 0.65 });

  // 1. Olin Hall Inner-Corner Brick Stair/Elevator Tower at (14.2, 272.5)
  const tx = 14.2;
  const tz = 272.5;
  const ty = getHeight(tx, tz);
  const towerH = 15.4;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(6.8, towerH + 2.5, 6.4), brickMat);
  tower.position.set(tx, ty + (towerH - 2.5) * 0.5, tz);
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  const towerCap = new THREE.Mesh(new THREE.BoxGeometry(7.05, 0.32, 6.65), limestoneMat);
  towerCap.position.set(tx, ty + towerH + 0.12, tz);
  group.add(towerCap);

  // 2. Olin South Wing North-Facing Modern Stone/Brick & Ribbon Glazing Facade (x=18..49, z=274.5)
  const swY = getHeight(34, 274.5);
  // Dark stone base & piers
  const stoneFacade = new THREE.Mesh(new THREE.BoxGeometry(31.0, 9.6, 0.65), darkStoneMat);
  stoneFacade.position.set(34.0, swY + 3.6, 274.6);
  stoneFacade.castShadow = true;
  stoneFacade.receiveShadow = true;
  group.add(stoneFacade);

  // Horizontal recessed ribbon window bands on south wing
  for (const bandY of [2.4, 5.8]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(27.5, 1.85, 0.35), glassMat);
    band.position.set(34.0, swY + bandY, 274.32);
    group.add(band);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.2, 0.45), limestoneMat);
    sill.position.set(34.0, swY + bandY - 1.0, 274.3);
    group.add(sill);
  }
  // Vertical stone piers subdividing the glazing
  for (let px = 22; px <= 46; px += 4.8) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.75, 8.8, 0.5), darkStoneMat);
    pier.position.set(px, swY + 4.0, 274.28);
    group.add(pier);
  }
  // Rooftop mechanical screen / louvers visible above south wing in real_180 & real_240
  const mechScreen = new THREE.Mesh(new THREE.BoxGeometry(22.0, 1.8, 0.4), mullionMat);
  mechScreen.position.set(34.0, swY + 11.8, 277.0);
  group.add(mechScreen);

  // 3. Olin East Wing Horizontal Aluminum Ribbon Windows along x=11.35, z=215..268
  const ewY = getHeight(11.3, 240);
  for (const bandY of [3.2, 7.2]) {
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.65, 50.0), glassMat);
    ribbon.position.set(11.32, ewY + bandY, 241.5);
    group.add(ribbon);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 50.4), limestoneMat);
    sill.position.set(11.36, ewY + bandY - 0.9, 241.5);
    group.add(sill);
    for (let mz = 217; mz <= 266; mz += 2.6) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.65, 0.1), mullionMat);
      mullion.position.set(11.35, ewY + bandY, mz);
      group.add(mullion);
    }
  }
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_091_sage_ave';
  const { getHeight, makeSignTexture } = ctx;
  const sampleSurface = makeSurfaceSampler(getHeight, SV091_RIBBONS);

  // Shared materials
  const lampIronMat = new THREE.MeshStandardMaterial({ color: '#242724', roughness: 0.55, metalness: 0.65 });
  const lampGlassMat = new THREE.MeshStandardMaterial({
    color: '#fff2cf',
    emissive: '#ffcf7d',
    emissiveIntensity: 0.3,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf84,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lampMats = { ironMat: lampIronMat, glassMat: lampGlassMat, haloMat: warmHaloMat };
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#585c62', roughness: 0.92 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#b4b2aa', roughness: 0.88 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#c4c0b6', roughness: 0.85 });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: '#d8d5c5',
    roughness: 0.8,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const sharedCarMats = {
    glassMat: new THREE.MeshStandardMaterial({ color: '#192a36', roughness: 0.15, metalness: 0.28 }),
    trimMat: new THREE.MeshStandardMaterial({ color: '#222428', roughness: 0.8, metalness: 0.1 }),
    wheelMat: new THREE.MeshStandardMaterial({ color: '#18191c', roughness: 0.9, metalness: 0.05 }),
    rimMat: new THREE.MeshStandardMaterial({ color: '#b7bcc4', roughness: 0.35, metalness: 0.7 }),
    headMat: new THREE.MeshStandardMaterial({ color: '#f3f1e4', roughness: 0.2 }),
    tailMat: new THREE.MeshStandardMaterial({ color: '#a81e1e', roughness: 0.3 }),
  };
  const signPostMat = new THREE.MeshStandardMaterial({ color: '#3b3f44', roughness: 0.65, metalness: 0.5 });
  const grassEastMat = new THREE.MeshStandardMaterial({ color: '#4d7a36', roughness: 0.95 });
  const grassWestMat = new THREE.MeshStandardMaterial({ color: '#4f7c38', roughness: 0.95 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.92 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#3b6c29', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#4c7f33', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#2f5c22', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#5a8c3c', roughness: 0.85 }),
  ];

  // 1. Widened Sage Avenue Parking Aprons (flanking the 5m road without overlapping its centerline)
  group.add(createTerrainConformingPatch(getHeight, 52.35, 57.65, 198, 256, 4, 16, 0.045, asphaltMat));
  group.add(createTerrainConformingPatch(getHeight, 41.55, 47.45, 204, 252, 4, 14, 0.045, asphaltMat));

  // East Sidewalk & Sage Hall Stair Apron
  group.add(createTerrainConformingPatch(getHeight, 57.7, 59.5, 198, 260, 2, 16, 0.14, concreteMat));
  group.add(createTerrainConformingPatch(getHeight, 59.4, 62.6, 231.2, 238.5, 2, 4, 0.12, concreteMat));

  // Lush Green Lawns flanking Sage Avenue (replaces low-res ground texture locally)
  group.add(createTerrainConformingPatch(getHeight, 59.5, 78.2, 202, 262, 8, 18, 0.06, grassEastMat));
  group.add(createTerrainConformingPatch(getHeight, 12.0, 41.3, 212, 273, 10, 18, 0.05, grassWestMat));

  // 2. Concrete Curbs on East and West sides of Sage Avenue
  addCurbRibbon(
    group,
    getHeight,
    [
      [57.65, 198],
      [57.65, 228],
      [57.65, 248],
      [58.4, 256],
      [61.2, 264],
      [64.8, 271],
    ],
    0.26,
    0.18,
    0.45,
    curbMat
  );
  addCurbRibbon(
    group,
    getHeight,
    [
      [41.5, 252],
      [41.5, 224],
      [41.5, 212],
      [43.4, 206],
      [46.8, 203],
    ],
    0.26,
    0.18,
    0.45,
    curbMat
  );

  // 3. Painted Angled Parking Stall Lines (East & West bays)
  const addStallLine = (x, z, yaw, len = 4.6) => {
    const y = getHeight(x, z) + 0.065;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, len), stripeMat);
    stripe.position.set(x, y, z);
    stripe.rotation.y = yaw;
    group.add(stripe);
  };
  for (let z = 206; z <= 228; z += 3.2) addStallLine(55.0, z, 1.15, 4.4);
  for (let z = 238; z <= 251; z += 3.2) addStallLine(55.2, z, 1.15, 4.4);
  for (let z = 212; z <= 246; z += 3.3) addStallLine(44.3, z, -1.2, 4.4);

  // 4. Parked Vehicles matching all 6 Street View angles (road centerline x=47.5..52.5 stays clear)
  const parkedCars = [
    // East side, north of Sage Hall stairs
    { x: 55.1, z: 225.4, yaw: -1.12, color: '#a82224', type: 'suv' },
    { x: 55.1, z: 221.2, yaw: -1.12, color: '#273a6e', type: 'coupe' },
    { x: 55.1, z: 208.5, yaw: -1.12, color: '#393c45', type: 'suv' },
    // East side, south of Sage Hall stairs
    { x: 55.3, z: 239.2, yaw: -1.12, color: '#b6bcc2', type: 'sedan', roofRack: true },
    { x: 55.4, z: 243.0, yaw: -1.12, color: '#ece7d5', type: 'convertible' },
    { x: 55.2, z: 250.0, yaw: -1.05, color: '#6b6257', type: 'pickup' },
    // West side (sedan moved south to z=226.5 to clear the OSM path at z≈219.2)
    { x: 44.2, z: 226.5, yaw: 1.18, color: '#3f4c45', type: 'sedan' },
    { x: 44.3, z: 215.2, yaw: 1.18, color: '#9c282b', type: 'minivan' },
    { x: 46.1, z: 201.5, yaw: 0.08, color: '#eef0f2', type: 'van' },
    { x: 44.2, z: 234.0, yaw: 1.18, color: '#b8ad94', type: 'sedan' },
    { x: 44.2, z: 238.2, yaw: 1.18, color: '#1f6a70', type: 'pickup' },
    { x: 44.2, z: 242.4, yaw: 1.18, color: '#8f242c', type: 'sedan' },
  ];
  for (const c of parkedCars) addParkedVehicle(group, sampleSurface, sharedCarMats, c);

  // 5. Sage Hall West Gothic Tower, Spire, Portal, Turrets, Dormers & Grand Stairway
  buildSageHallWestDetails(group, getHeight);

  // 6. Olin Hall East Courtyard Facade, Ribbon Windows & Inner Corner Stair Tower
  buildOlinHallEastDetails(group, getHeight);

  // 7. Mature Deciduous Trees & Embankment Shrubs
  const trees = [
    // East lawn framing Sage Hall
    [64.5, 225.8, 1.32, 1.1],
    [62.5, 239.8, 1.65, 2.3],
    [66.8, 244.5, 1.72, 3.7],
    [67.5, 254.5, 1.55, 4.2],
    [71.5, 260.2, 1.45, 5.1],
    [63.5, 214.5, 1.05, 6.4],
    [64.0, 206.5, 0.98, 7.2],
    [61.5, 198.5, 1.12, 8.0],
    // Massive signature mature tree in Olin Hall east courtyard + ornamental tree
    [28.5, 238.5, 2.35, 9.5],
    [31.8, 226.5, 1.08, 10.3],
    // Lush wooded embankment NW of parking lot screening Barnes Hall
    [37.2, 213.5, 1.35, 11.1],
    [36.2, 206.5, 1.55, 12.4],
    [38.8, 200.5, 1.25, 13.2],
    [34.5, 195.5, 1.68, 14.0],
  ];
  for (const [tx, tz, sc, sd] of trees) {
    addDeciduousTree(group, getHeight, tx, tz, sc, sd, trunkMat, leafMats);
  }

  const shrubs = [
    [39.8, 216.0, 1.6, 1.5, 1],
    [39.4, 212.2, 1.8, 1.8, 2],
    [39.8, 208.5, 1.7, 1.6, 3],
    [40.6, 204.8, 1.5, 1.4, 4],
    [42.2, 201.5, 1.4, 1.3, 5],
  ];
  for (const [sx, sz, sr, sh, sd] of shrubs) {
    addShrubCluster(group, getHeight, sx, sz, sr, sh, leafMats, sd);
  }

  // 8. Cornell Heritage Campus Street Lamps
  addCampusLamp(group, getHeight, lampMats, 42.4, 209.5);
  addCampusLamp(group, getHeight, lampMats, 58.6, 221.0);
  addCampusLamp(group, getHeight, lampMats, 63.4, 260.2);

  // 9. Campus Parking & No-Parking Signage
  addParkingSign(group, getHeight, signPostMat, 58.2, 227.5, -Math.PI * 0.5, 'PERMIT ONLY', '#f4f3ee', '#8c1d1d', makeSignTexture);
  addParkingSign(group, getHeight, signPostMat, 58.2, 230.2, -Math.PI * 0.5, 'NO PARKING', '#f4f3ee', '#b31b1b', makeSignTexture);
  addParkingSign(group, getHeight, signPostMat, 58.2, 238.8, -Math.PI * 0.5, 'PERMIT ONLY', '#f4f3ee', '#8c1d1d', makeSignTexture);
  addParkingSign(group, getHeight, signPostMat, 58.5, 246.5, -Math.PI * 0.5, 'RESERVED', '#f4f3ee', '#1d3b6b', makeSignTexture);
  addParkingSign(group, getHeight, signPostMat, 42.0, 210.5, Math.PI * 0.5, 'NO PARKING', '#f4f3ee', '#b31b1b', makeSignTexture);
  addParkingSign(group, getHeight, signPostMat, 41.8, 244.0, Math.PI * 0.5, 'PERMIT ONLY', '#f4f3ee', '#8c1d1d', makeSignTexture);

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
        lampGlassMat.emissiveIntensity += (glowTarget - lampGlassMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
