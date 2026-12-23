import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Delta Tau Delta': {
    wallColor: '#8a4738',
    trimColor: '#d8d2c4',
    roofColor: '#3e4146',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    stories: 3,
    hasDormers: false,
    hasPortico: false,
  },
  'Kappa Alpha Theta Sorority': {
    wallColor: '#cbb896',
    trimColor: '#e6dfd1',
    roofColor: '#6e4135',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    stories: 3,
    hasDormers: true,
    hasPortico: true,
  },
};

function makeBluestoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#38342e';
  g.fillRect(0, 0, 256, 128);
  const shades = ['#59534a', '#4e4840', '#635c52', '#443f38', '#6b6358', '#524b42'];
  let y = 0;
  let row = 0;
  while (y < 128) {
    const h = 7 + ((row * 5) % 6);
    let x = -((row * 29) % 36);
    let col = 0;
    while (x < 256) {
      const w = 22 + (((row * 7 + col * 13) % 4) * 10);
      g.fillStyle = shades[(row * 3 + col * 5) % shades.length];
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle = 'rgba(255,250,240,0.08)';
      g.fillRect(x + 1, y + 1, w - 2, 1.5);
      x += w;
      col++;
    }
    y += h;
    row++;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeConcreteTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c8c4bc';
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 420; i++) {
    const px = (i * 53) % 128;
    const py = (i * 97) % 256;
    g.fillStyle = i % 2 === 0 ? 'rgba(90,88,82,0.09)' : 'rgba(255,255,250,0.09)';
    g.fillRect(px, py, 3, 3);
  }
  g.fillStyle = 'rgba(70,68,62,0.45)';
  g.fillRect(0, 0, 128, 3);
  g.fillRect(0, 128, 128, 3);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNoParkingTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f2';
  g.fillRect(0, 0, 128, 192);
  g.strokeStyle = '#c02020';
  g.lineWidth = 6;
  g.strokeRect(6, 6, 116, 180);
  g.fillStyle = '#c02020';
  g.textAlign = 'center';
  g.font = 'bold 30px sans-serif';
  g.fillText('NO', 64, 46);
  g.font = 'bold 22px sans-serif';
  g.fillText('PARKING', 64, 80);
  g.font = 'bold 18px sans-serif';
  g.fillText('ANY', 64, 118);
  g.fillText('TIME', 64, 144);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addRibbonSidewalk(group, pts, width, getHeight, mat, curbMat, curbOffset = width * 0.5 + 0.06) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.2) continue;
    const steps = Math.max(1, Math.ceil(segLen / 3.0));
    const yaw = Math.atan2(dx, dz);

    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const mx = x1 + dx * ((t0 + t1) * 0.5);
      const mz = z1 + dz * ((t0 + t1) * 0.5);
      const subLen = segLen / steps + 0.12;
      const y0 = getHeight(x1 + dx * t0, z1 + dz * t0);
      const y1 = getHeight(x1 + dx * t1, z1 + dz * t1);
      const my = (y0 + y1) * 0.5;
      const pitch = Math.atan2(y1 - y0, segLen / steps);

      const slabH = 0.65;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(width, slabH, subLen), mat);
      slab.position.set(mx, my + 0.14 - slabH * 0.5, mz);
      slab.rotation.order = 'YXZ';
      slab.rotation.y = yaw;
      slab.rotation.x = -pitch;
      slab.receiveShadow = true;
      group.add(slab);

      if (curbMat) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, slabH + 0.04, subLen), curbMat);
        const nx = Math.cos(yaw);
        const nz = -Math.sin(yaw);
        curb.position.set(mx - nx * curbOffset, my + 0.16 - slabH * 0.5, mz - nz * curbOffset);
        curb.rotation.order = 'YXZ';
        curb.rotation.y = yaw;
        curb.rotation.x = -pitch;
        curb.receiveShadow = true;
        group.add(curb);
      }
    }
  }
}

function addRetainingWall(group, pts, heightAboveGrade, thickness, getHeight, wallMat, capMat) {
  const sink = 1.9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.2) continue;
    const steps = Math.max(1, Math.ceil(segLen / 2.6));
    const yaw = Math.atan2(dx, dz);

    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const mx = x1 + dx * ((t0 + t1) * 0.5);
      const mz = z1 + dz * ((t0 + t1) * 0.5);
      const subLen = segLen / steps + 0.15;
      const y0 = getHeight(x1 + dx * t0, z1 + dz * t0);
      const y1 = getHeight(x1 + dx * t1, z1 + dz * t1);
      const my = (y0 + y1) * 0.5;
      const pitch = Math.atan2(y1 - y0, segLen / steps);

      const totalH = heightAboveGrade + sink;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(thickness, totalH, subLen), wallMat);
      wall.position.set(mx, my + heightAboveGrade - totalH * 0.5, mz);
      wall.rotation.order = 'YXZ';
      wall.rotation.y = yaw;
      wall.rotation.x = -pitch;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(thickness + 0.14, 0.14, subLen + 0.04), capMat);
      cap.position.set(mx, my + heightAboveGrade + 0.06, mz);
      cap.rotation.order = 'YXZ';
      cap.rotation.y = yaw;
      cap.rotation.x = -pitch;
      cap.castShadow = true;
      cap.receiveShadow = true;
      group.add(cap);
    }
  }
}

function addDeciduousTree(group, x, z, getHeight, height, crownRadius, seed, trunkMat, leafMats) {
  const y = getHeight(x, z);
  const sink = 2.2;
  const trunkH = height * 0.58 + sink;
  const trunkR = Math.max(0.22, height * 0.024);

  const tree = new THREE.Group();
  tree.position.set(x, y, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(trunkR * 0.72, trunkR * 1.15, trunkH, 7),
    trunkMat
  );
  trunk.position.y = trunkH * 0.5 - sink;
  trunk.rotation.z = ((seed % 7) - 3) * 0.015;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const canopyBaseY = height * 0.48;
  const clusterCount = 6;
  for (let i = 0; i < clusterCount; i++) {
    const a = (i / (clusterCount - 1)) * Math.PI * 2 + seed * 1.3;
    const isTop = i === clusterCount - 1;
    const r = crownRadius * (isTop ? 0.78 : 0.58 + ((seed + i * 3) % 4) * 0.08);
    const ox = isTop ? 0 : Math.cos(a) * crownRadius * 0.48;
    const oz = isTop ? 0 : Math.sin(a) * crownRadius * 0.48;
    const oy = canopyBaseY + (isTop ? crownRadius * 0.65 : ((i % 3) * 0.32 * crownRadius));
    const mat = leafMats[(seed + i) % leafMats.length];
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    puff.scale.set(1.12, 0.88, 1.08);
    puff.position.set(ox, oy, oz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    tree.add(puff);
  }
  group.add(tree);
}

function addConicalSapling(group, x, z, getHeight, height, trunkMat, leafMat) {
  const y = getHeight(x, z);
  const sink = 1.6;
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, height * 0.45 + sink, 6), trunkMat);
  trunk.position.y = (height * 0.45 + sink) * 0.5 - sink;
  trunk.castShadow = true;
  g.add(trunk);

  const tiers = [
    { r: height * 0.34, h: height * 0.44, y: height * 0.34 },
    { r: height * 0.27, h: height * 0.40, y: height * 0.56 },
    { r: height * 0.18, h: height * 0.32, y: height * 0.76 },
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 8), leafMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  }
  group.add(g);
}

function addShrubCluster(group, x, z, getHeight, radius, height, seed, leafMats) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + seed;
    const r = radius * (0.55 + ((seed + i) % 3) * 0.15);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMats[(seed + i) % leafMats.length]);
    m.scale.set(1.15, height / Math.max(0.6, r * 1.4), 1.15);
    m.position.set(Math.cos(a) * radius * 0.35, height * 0.32 - 0.3, Math.sin(a) * radius * 0.35);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  group.add(g);
}

// Seat a vehicle on the DEM plane under its four wheels; `lift` is the paving height above grade
function seatVehicle(getHeight, vehicle, x, z, yaw, halfTrack, halfBase, lift) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const wheelY = (lx, lz) => getHeight(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
  const fl = wheelY(-halfTrack, halfBase);
  const fr = wheelY(halfTrack, halfBase);
  const rl = wheelY(-halfTrack, -halfBase);
  const rr = wheelY(halfTrack, -halfBase);
  vehicle.position.set(x, (fl + fr + rl + rr) / 4 + lift, z);
  vehicle.rotation.order = 'YXZ';
  vehicle.rotation.set(
    -Math.atan((fl + fr - rl - rr) / (4 * halfBase)),
    yaw,
    Math.atan((fr + rr - fl - rl) / (4 * halfTrack))
  );
}

function addParkedCar(group, x, z, yaw, bodyHex, isSuv, getHeight) {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.32, metalness: 0.38 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1f2833', roughness: 0.15, metalness: 0.55 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#191a1d', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#c8cdd4', roughness: 0.3, metalness: 0.75 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#b51e1e', roughness: 0.3 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#eef3f8', roughness: 0.25 });

  const len = isSuv ? 4.55 : 4.35;
  const wid = isSuv ? 1.88 : 1.78;
  const lowerH = isSuv ? 0.82 : 0.68;
  const cabinH = isSuv ? 0.68 : 0.56;
  const cabinLen = isSuv ? 2.55 : 2.15;
  seatVehicle(getHeight, car, x, z, yaw, wid * 0.48, len * 0.31, 0.31);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(wid, lowerH, len), bodyMat);
  lower.position.y = 0.34 + lowerH * 0.5;
  lower.castShadow = true;
  lower.receiveShadow = true;
  car.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, cabinH, cabinLen), bodyMat);
  cabin.position.set(0, 0.34 + lowerH + cabinH * 0.45, isSuv ? -0.22 : -0.1);
  cabin.castShadow = true;
  car.add(cabin);

  const winBand = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, cabinH * 0.66, cabinLen * 0.94), glassMat);
  winBand.position.copy(cabin.position);
  car.add(winBand);

  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 8);
  rimGeo.rotateZ(Math.PI / 2);
  for (const wx of [-wid * 0.48, wid * 0.48]) {
    for (const wz of [-len * 0.31, len * 0.31]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.35, wz);
      car.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.position.set(wx, 0.35, wz);
      car.add(r);
    }
  }

  for (const lx of [-wid * 0.34, wid * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headMat);
    hl.position.set(lx, 0.34 + lowerH * 0.68, len * 0.5);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), tailMat);
    tl.position.set(lx, 0.34 + lowerH * 0.68, -len * 0.5);
    car.add(tl);
  }

  group.add(car);
}

function addUtilityPole(group, x, z, yaw, getHeight, woodMat, metalMat, hasBox = false, hasGuyGuard = false) {
  const y = getHeight(x, z);
  const sink = 2.0;
  const h = 11.4;
  const pole = new THREE.Group();
  pole.position.set(x, y, z);
  pole.rotation.y = yaw;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, h + sink, 8), woodMat);
  shaft.position.y = (h + sink) * 0.5 - sink;
  shaft.castShadow = true;
  pole.add(shaft);

  for (const armY of [h - 0.6, h - 1.5]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.14), woodMat);
    arm.position.y = armY;
    arm.castShadow = true;
    pole.add(arm);
    for (const ix of [-0.9, -0.3, 0.3, 0.9]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 6), metalMat);
      ins.position.set(ix, armY + 0.12, 0);
      pole.add(ins);
    }
  }

  if (hasBox) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 0.24), metalMat);
    box.position.set(0.2, 0.65, 0.1);
    box.castShadow = true;
    pole.add(box);
  }

  if (hasGuyGuard) {
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#e6c229', roughness: 0.45 });
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 6), yellowMat);
    guard.position.set(0.0, 1.2, 2.2);
    guard.rotation.x = -0.22;
    pole.add(guard);
  }

  group.add(pole);
  return new THREE.Vector3(x, y + h - 0.5, z);
}

function addPowerWire(group, p1, p2, sag, mat) {
  const segs = 10;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const v = new THREE.Vector3().lerpVectors(p1, p2, t);
    v.y -= Math.sin(t * Math.PI) * sag;
    pts.push(v);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 12, 0.025, 4, false);
  const mesh = new THREE.Mesh(geo, mat);
  group.add(mesh);
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_014_stewart_ave';

  const concreteTex = makeConcreteTexture();
  concreteTex.repeat.set(1, 2);
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: concreteTex, color: '#d4d1c9', roughness: 0.88 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#aba79e', roughness: 0.9 });

  const bluestoneTex = makeBluestoneTexture();
  bluestoneTex.repeat.set(1.5, 1.0);
  const bluestoneMat = new THREE.MeshStandardMaterial({ map: bluestoneTex, roughness: 0.92 });
  const wallCapMat = new THREE.MeshStandardMaterial({ color: '#6b665d', roughness: 0.88 });

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3e32', roughness: 0.95 });
  const poleWoodMat = new THREE.MeshStandardMaterial({ color: '#7a7064', roughness: 0.92 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#8a8e94', roughness: 0.45, metalness: 0.55 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: '#22252a', roughness: 0.42, metalness: 0.72 });
  const wireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.6 });

  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#2f6b29', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#3b7e30', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#275923', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#4c8f38', roughness: 0.82 }),
  ];

  // 1. Concrete sidewalks & raised curbs along both sides of Stewart Ave
  // East sidewalk follows the OSM footpath line around the Stewart Ave / South Ave corner; its curb stands
  // in the narrow verge between footpath (w=2.4m) and road (w=8m)
  const eastSidewalkPts = [
    [-421.8, 291.1],
    [-413.8, 303.3],
    [-405.8, 315.5],
    [-400.1, 324.2],
    [-395.9, 327.0],
    [-391.0, 328.5],
    [-386.6, 328.8],
    [-382.3, 329.1],
    [-376.0, 327.0],
  ];
  addRibbonSidewalk(group, eastSidewalkPts, 1.75, getHeight, sidewalkMat, curbMat, 1.34);

  // West sidewalk along Stewart Ave (separated from curb by narrow grass verge)
  const westSidewalkPts = [
    [-433.6, 294.8],
    [-424.5, 308.6],
    [-415.5, 322.2],
    [-409.5, 331.4],
    [-404.6, 339.8],
    [-400.8, 348.2],
    [-398.9, 356.5],
    [-398.4, 365.5],
  ];
  addRibbonSidewalk(group, westSidewalkPts, 1.65, getHeight, sidewalkMat, null);

  // 2. Dry-stacked Ithaca bluestone retaining wall supporting Delta Tau Delta east lawn
  const retainingWallPts = [
    [-419.6, 291.0],
    [-411.5, 303.2],
    [-403.8, 314.8],
    [-398.4, 322.8],
    [-395.1, 325.2],
    [-390.6, 326.5],
    [-382.6, 327.1],
    [-374.0, 324.3],
  ];
  addRetainingWall(group, retainingWallPts, 1.35, 0.58, getHeight, bluestoneMat, wallCapMat);

  // 3. Parked cars along the east curb of Stewart Ave, standing on its raised asphalt (Angles 0°, 60°, 300°)
  const roadYawNNW = Math.atan2(-22.5, -34.7);
  addParkedCar(group, -407.2, 319.05, roadYawNNW, '#eef0f2', true, getHeight);  // White SUV
  addParkedCar(group, -410.8, 313.45, roadYawNNW, '#4a1e24', true, getHeight);  // Dark maroon SUV
  addParkedCar(group, -416.4, 304.85, roadYawNNW, '#8c2328', false, getHeight); // Red sedan

  // 4. East lawn mature trees, sapling & corner shrub behind bluestone wall (Angles 0°, 60°, 120°)
  const eastTrees = [
    [-412.5, 296.0, 17.5, 5.2, 11],
    [-404.5, 307.5, 19.0, 5.8, 12],
    [-397.8, 316.0, 18.5, 5.5, 13],
    [-387.8, 321.5, 19.5, 6.0, 14],
    [-382.5, 313.5, 17.0, 5.2, 15],
    [-392.5, 307.0, 16.0, 4.8, 16],
    [-376.0, 319.0, 16.5, 5.0, 17],
  ];
  for (const [tx, tz, th, tr, sd] of eastTrees) {
    addDeciduousTree(group, tx, tz, getHeight, th, tr, sd, trunkMat, leafMats);
  }
  // Conical young tree right behind the stone wall in 60° view
  addConicalSapling(group, -393.5, 322.2, getHeight, 7.6, trunkMat, leafMats[0]);
  // Dense shrub at curved retaining wall corner (60° & 120°)
  addShrubCluster(group, -384.0, 323.6, getHeight, 2.4, 2.8, 21, leafMats);

  // 5. Dense wooded west embankment / ravine forest (Angles 180°, 240°, 300°, 0°)
  const westTrees = [
    [-439.5, 294.0, 18.5, 5.0, 31],
    [-435.5, 303.0, 17.0, 4.8, 32],
    [-430.0, 311.5, 19.5, 5.4, 33],
    [-424.5, 319.5, 18.0, 5.0, 34],
    [-419.5, 326.5, 20.5, 5.6, 35],
    [-415.5, 333.0, 19.0, 5.2, 36],
    [-411.5, 339.5, 17.5, 4.9, 37],
    [-407.5, 346.5, 18.5, 5.0, 38],
    [-406.5, 354.5, 17.0, 4.6, 39],
    // Deeper slope second row so zero bare ground peeks through in 240° & 300°
    [-443.0, 305.0, 21.0, 5.8, 41],
    [-436.0, 316.0, 22.0, 6.0, 42],
    [-429.0, 325.0, 21.5, 5.8, 43],
    [-424.0, 333.5, 22.0, 6.2, 44],
    [-419.5, 341.0, 20.5, 5.6, 45],
    [-415.0, 348.0, 19.5, 5.2, 46],
    [-434.0, 334.0, 22.5, 6.2, 47],
    [-428.0, 343.0, 21.5, 5.8, 48],
    [-422.0, 349.5, 19.0, 5.2, 49],
  ];
  for (const [tx, tz, th, tr, sd] of westTrees) {
    addDeciduousTree(group, tx, tz, getHeight, th, tr, sd, trunkMat, leafMats);
  }

  // Lush understory shrubs along the west embankment
  const westShrubs = [
    [-435.0, 299.0], [-428.5, 309.5], [-422.0, 319.5], [-417.0, 328.0],
    [-413.5, 334.5], [-410.0, 341.0], [-407.5, 348.0], [-405.5, 353.5],
    [-427.0, 324.0], [-421.0, 333.0], [-416.5, 341.0], [-413.0, 347.5],
  ];
  westShrubs.forEach(([sx, sz], idx) => {
    addShrubCluster(group, sx, sz, getHeight, 2.3 + (idx % 3) * 0.5, 2.4 + (idx % 2) * 0.8, 60 + idx, leafMats);
  });

  // 6. Wooden utility poles + overhead power lines along the west side of Stewart Ave
  const poleTop1 = addUtilityPole(group, -401.0, 344.2, 0.25, getHeight, poleWoodMat, metalMat, true, true);
  const poleTop2 = addUtilityPole(group, -416.5, 319.0, 0.55, getHeight, poleWoodMat, metalMat, false, false);
  const poleTop3 = addUtilityPole(group, -432.5, 294.5, 0.55, getHeight, poleWoodMat, metalMat, false, false);

  for (const off of [-0.7, 0.0, 0.7]) {
    const o1 = new THREE.Vector3(off * 0.6, 0, off * 0.3);
    addPowerWire(group, poleTop1.clone().add(o1), poleTop2.clone().add(o1), 0.75, wireMat);
    addPowerWire(group, poleTop2.clone().add(o1), poleTop3.clone().add(o1), 0.75, wireMat);
  }

  // 7. Roadside signage, campus streetlamp & fire hydrant
  // "NO PARKING" sign on the lawn just behind the bluestone wall (0° & 60°)
  {
    const sx = -397.9, sz = 322.1;
    const sy = getHeight(sx, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 6), metalMat);
    post.position.set(sx, sy + 1.0, sz);
    group.add(post);
    const signTex = makeNoParkingTexture();
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.62, 0.03),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
    );
    plate.position.set(sx - 0.04, sy + 2.05, sz + 0.03);
    plate.rotation.y = -0.95;
    group.add(plate);
  }

  // Corner street / yield sign post at South Ave bend (60° & 120°)
  {
    const sx = -391.5, sz = 330.6;
    const sy = getHeight(sx, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 6), metalMat);
    post.position.set(sx, sy + 1.1, sz);
    group.add(post);
    const tri = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.05, 3),
      new THREE.MeshStandardMaterial({ color: '#c8c6be', roughness: 0.5 })
    );
    tri.rotation.x = Math.PI / 2;
    tri.position.set(sx, sy + 2.25, sz);
    tri.rotation.z = 0.25;
    group.add(tri);
  }

  // Black campus streetlamp on east lawn near retaining wall (0° & 60°)
  {
    const lx = -404.8, lz = 313.2;
    const ly = getHeight(lx, lz);
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 6.2, 8), darkIronMat);
    lampPole.position.set(lx, ly + 2.5, lz);
    lampPole.castShadow = true;
    group.add(lampPole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.07), darkIronMat);
    arm.position.set(lx - 0.4, ly + 5.45, lz + 0.2);
    arm.rotation.y = 0.55;
    group.add(arm);
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#fff4d8',
      emissive: new THREE.Color('#ffd080'),
      emissiveIntensity: 1.3,
      roughness: 0.2,
    });
    const warmHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffcf80,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), glowMat);
    globe.position.set(lx - 0.75, ly + 5.32, lz + 0.42);
    group.add(globe);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.78, 10, 8), warmHaloMat);
    halo.position.set(lx - 0.75, ly + 5.32, lz + 0.42);
    halo.castShadow = false;
    halo.receiveShadow = false;
    group.add(halo);
    // Smooth day / sunset / night fade for lamp lenses & additive halos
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
          glowMat.emissiveIntensity += (glowTarget - glowMat.emissiveIntensity) * blend;
        },
      });
    }
  }

  // Fire hydrant on SW sidewalk verge (120° & 180°)
  {
    const hx = -397.4, hz = 355.0;
    const hy = getHeight(hx, hz);
    const hydMat = new THREE.MeshStandardMaterial({ color: '#b82520', roughness: 0.48, metalness: 0.25 });
    const hydCapMat = new THREE.MeshStandardMaterial({ color: '#d8d4c8', roughness: 0.4, metalness: 0.35 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.78, 8), hydMat);
    body.position.set(hx, hy + 0.32, hz);
    body.castShadow = true;
    group.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), hydCapMat);
    cap.position.set(hx, hy + 0.72, hz);
    group.add(cap);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 6), hydCapMat);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(hx, hy + 0.52, hz);
    group.add(nozzle);
  }

  // 8. Dense roadside hedge & evergreen backdrop across SE intersection (Angles 120° & 180°)
  const hedgePts = [
    [-380.0, 368.0],
    [-377.4, 363.4],
    [-375.0, 359.4],
    [-371.5, 357.0],
    [-366.8, 356.6],
  ];
  hedgePts.forEach(([hx, hz], idx) => {
    addShrubCluster(group, hx, hz, getHeight, 2.5, 2.5, 80 + idx, leafMats);
  });
  addConicalSapling(group, -374.5, 357.5, getHeight, 13.5, trunkMat, leafMats[2]);
  addDeciduousTree(group, -381.0, 365.0, getHeight, 14.5, 4.4, 88, trunkMat, leafMats);

  // 9. Victorian front porch, railing & dark gable accent on SW house at (-417.5, 359.8) (Angles 180° & 240°)
  {
    const px = -410.4, pz = 359.8;
    const py = getHeight(px, pz);
    const porchSink = 3.6;
    const darkSidingMat = new THREE.MeshStandardMaterial({ color: '#4d463e', roughness: 0.88 });
    const trimWhiteMat = new THREE.MeshStandardMaterial({ color: '#e8e4da', roughness: 0.72 });
    const roofDarkMat = new THREE.MeshStandardMaterial({ color: '#33363b', roughness: 0.85 });

    // Porch foundation & deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0 + porchSink, 9.6), darkSidingMat);
    deck.position.set(px, py + 0.6 - (1.0 + porchSink) * 0.5, pz);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    // Porch roof overhang
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.25, 10.0), roofDarkMat);
    roof.position.set(px + 0.1, py + 3.55, pz);
    roof.rotation.z = -0.14;
    roof.castShadow = true;
    group.add(roof);

    // Porch posts & white railing
    for (const dz of [-4.4, -1.5, 1.5, 4.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.95, 0.18), trimWhiteMat);
      col.position.set(px + 1.0, py + 2.05, pz + dz);
      col.castShadow = true;
      group.add(col);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.82, 8.8), trimWhiteMat);
    rail.position.set(px + 1.0, py + 1.05, pz);
    group.add(rail);
  }

  return { group };
}
