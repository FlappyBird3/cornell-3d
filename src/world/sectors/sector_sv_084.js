import * as THREE from 'three';

// Street View Point 084 — Wait Avenue (x = 16.9, z = -691.2)
// Cornell Heights Historic District: Wait Ave streetscape, Undergraduate Admissions Office
// (410 Thurston Ave) detailing, NW Wait Ave residential porches & yards, and mature canopy.

export const BUILDING_OVERRIDES = {
  'Undergraduate Admissions Office, Cornell University': {
    wallColor: '#e4e7e2',
    trimColor: '#4d555d',
    roofColor: '#565a60',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    stories: 2.8,
    hasPortico: false,
    hasDormers: true,
  },
  'Mott House of Christian Union': {
    wallColor: '#34322e',
    trimColor: '#edeae2',
    roofColor: '#3f4248',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    stories: 3,
    hasPortico: true,
    hasDormers: true,
  },
};

// Wait Avenue centerline points within ~40m of Point 084 (16.9, -691.2)
const WAIT_AVE_PTS = [
  [0.4, -669.8],
  [3.4, -673.5],
  [16.9, -691.2],
  [27.1, -702.9],
  [34.8, -709.6],
  [44.5, -716.2],
];

function samplePolyline(pts, step = 1.5) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 1e-4) continue;
    const tx = dx / len;
    const tz = dz / len;
    // Right-hand (SE) normal when moving SW -> NE along Wait Ave
    const nx = -tz;
    const nz = tx;
    const n = Math.max(1, Math.round(len / step));
    for (let j = 0; j < n; j++) {
      const f = j / n;
      out.push({
        x: x0 + dx * f,
        z: z0 + dz * f,
        tx,
        tz,
        nx,
        nz,
        yaw: Math.atan2(tx, tz),
      });
    }
  }
  const last = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  const ldx = last[0] - prev[0];
  const ldz = last[1] - prev[1];
  const llen = Math.hypot(ldx, ldz) || 1;
  out.push({
    x: last[0],
    z: last[1],
    tx: ldx / llen,
    tz: ldz / llen,
    nx: -ldz / llen,
    nz: ldx / llen,
    yaw: Math.atan2(ldx / llen, ldz / llen),
  });
  return out;
}

function makeRoadSignTexture(lines, bg = '#f4f4f0', fg = '#b31b1b', border = '#b31b1b') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 320);
  g.strokeStyle = border;
  g.lineWidth = 14;
  g.strokeRect(12, 12, 232, 296);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const step = 250 / Math.max(1, lines.length);
  lines.forEach((line, idx) => {
    const size = idx === 0 ? 54 : 36;
    g.font = `800 ${size}px sans-serif`;
    g.fillText(line, 128, 45 + step * (idx + 0.5));
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStreetBladeTexture(label) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#1b5e36';
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 6;
  g.strokeRect(6, 6, 500, 116);
  g.fillStyle = '#ffffff';
  g.font = '700 54px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_084_wait_ave';
  const { getHeight, nightLights, makeSignTexture } = ctx;

  // Shared materials
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0xc9c6be, roughness: 0.9 });
  const matCurb = new THREE.MeshStandardMaterial({ color: 0xb7b4ab, roughness: 0.92 });
  const matStone = new THREE.MeshStandardMaterial({ color: 0x7c786e, roughness: 0.92 });
  const matStoneCap = new THREE.MeshStandardMaterial({ color: 0x9b968a, roughness: 0.88 });
  const matMulch = new THREE.MeshStandardMaterial({ color: 0x563e2c, roughness: 0.96 });
  const matWoodPole = new THREE.MeshStandardMaterial({ color: 0x5a4332, roughness: 0.92 });
  const matWoodPorch = new THREE.MeshStandardMaterial({ color: 0x6f5a47, roughness: 0.88 });
  const matWhiteTrim = new THREE.MeshStandardMaterial({ color: 0xeeece6, roughness: 0.84 });
  const matSlateTrim = new THREE.MeshStandardMaterial({ color: 0x4b535b, roughness: 0.85 });
  const matPorchRoof = new THREE.MeshStandardMaterial({ color: 0x45494f, roughness: 0.87 });
  const matBrick = new THREE.MeshStandardMaterial({ color: 0x8d483b, roughness: 0.90 });
  const matWhiteBrick = new THREE.MeshStandardMaterial({ color: 0xe6e4dd, roughness: 0.87 });
  const matDarkIron = new THREE.MeshStandardMaterial({ color: 0x262a2e, roughness: 0.45, metalness: 0.65 });
  const matGalv = new THREE.MeshStandardMaterial({ color: 0x8e959c, roughness: 0.42, metalness: 0.72 });
  const matWire = new THREE.MeshBasicMaterial({ color: 0x1b1d20 });
  const matBark = new THREE.MeshStandardMaterial({ color: 0x4c3c2e, roughness: 0.95 });
  const matPineBark = new THREE.MeshStandardMaterial({ color: 0x5c4232, roughness: 0.94 });
  const matHydrantRed = new THREE.MeshStandardMaterial({ color: 0xb8241e, roughness: 0.45, metalness: 0.25 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x253545, roughness: 0.15, metalness: 0.6 });
  const matTire = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.9 });
  const matLampBulb = new THREE.MeshStandardMaterial({
    color: 0xfff2d6,
    emissive: 0xffd28a,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  if (nightLights) nightLights.push(matLampBulb);

  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x3b6e2c, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: 0x4a7d31, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x2f5e24, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x5a8c38, roughness: 0.84 }),
  ];
  const matCopperBeech = new THREE.MeshStandardMaterial({ color: 0x572d2d, roughness: 0.85 });
  const matSpruce = new THREE.MeshStandardMaterial({ color: 0x24462a, roughness: 0.88 });
  const matHedge = new THREE.MeshStandardMaterial({ color: 0x355f28, roughness: 0.88 });
  const matShrubLight = new THREE.MeshStandardMaterial({ color: 0x4d7d34, roughness: 0.86 });

  // Deterministic pseudo-random helper for organic foliage variation
  let seed = 84017;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // --- Helper: Mature Deciduous Tree (multi-lobed canopy, trunk sunk 1.6m) ---
  function addDeciduousTree(x, z, height = 11.5, crownR = 4.2, isCopper = false) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = height * 0.44;
    const trunkR = Math.max(0.18, height * 0.025);
    const sink = 1.6;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.68, trunkR * 1.15, trunkH + sink, 8),
      matBark
    );
    trunk.position.y = (trunkH - sink) * 0.5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    // 2-3 angled main limbs
    for (let b = 0; b < 3; b++) {
      const ang = (b * Math.PI * 2) / 3 + rand() * 0.6;
      const limbLen = height * 0.24;
      const limb = new THREE.Mesh(
        new THREE.CylinderGeometry(trunkR * 0.35, trunkR * 0.58, limbLen, 6),
        matBark
      );
      limb.position.set(
        Math.cos(ang) * limbLen * 0.28,
        trunkH + limbLen * 0.26,
        Math.sin(ang) * limbLen * 0.28
      );
      limb.rotation.z = -Math.cos(ang) * 0.48;
      limb.rotation.x = Math.sin(ang) * 0.48;
      tree.add(limb);
    }

    const baseLeaf = isCopper ? matCopperBeech : leafMats[Math.floor(rand() * leafMats.length)];
    const crownBaseY = trunkH + height * 0.12;
    // Main upper canopy + 5 surrounding organic lobes
    const mainBlob = new THREE.Mesh(new THREE.IcosahedronGeometry(crownR * 0.72, 1), baseLeaf);
    mainBlob.position.set(0, crownBaseY + crownR * 0.36, 0);
    mainBlob.scale.set(1.12, 0.92, 1.08);
    mainBlob.castShadow = true;
    mainBlob.receiveShadow = true;
    tree.add(mainBlob);

    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5 + rand() * 0.5;
      const r = crownR * (0.48 + rand() * 0.22);
      const blobMat = isCopper ? matCopperBeech : leafMats[Math.floor(rand() * leafMats.length)];
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), blobMat);
      blob.position.set(
        Math.cos(a) * crownR * 0.52,
        crownBaseY + (rand() - 0.25) * crownR * 0.45,
        Math.sin(a) * crownR * 0.52
      );
      blob.scale.set(1.0 + rand() * 0.25, 0.78 + rand() * 0.22, 1.0 + rand() * 0.25);
      blob.castShadow = true;
      blob.receiveShadow = true;
      tree.add(blob);
    }
    group.add(tree);
  }

  // --- Helper: Tall Evergreen Spruce / Pine (tiered whorls, sunk 1.6m) ---
  function addEvergreenTree(x, z, height = 14.5, baseR = 3.2) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const sink = 1.6;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.34, height * 0.75 + sink, 7),
      matPineBark
    );
    trunk.position.y = (height * 0.75 - sink) * 0.5;
    trunk.castShadow = true;
    tree.add(trunk);

    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const r = baseR * (1 - t * 0.68);
      const h = height * (0.30 - t * 0.03);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), matSpruce);
      cone.position.y = height * 0.24 + t * height * 0.64;
      cone.rotation.y = i * 0.45;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
    group.add(tree);
  }

  // --- Helper: Foundation Shrub / Hedge cluster (sunk 0.5m) ---
  function addShrubCluster(x, z, rx = 1.4, h = 1.1, rz = 1.1, count = 3) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    for (let i = 0; i < count; i++) {
      const ox = (i - (count - 1) / 2) * (rx * 0.65);
      const oz = (rand() - 0.5) * 0.3;
      const mat = i % 2 === 0 ? matHedge : matShrubLight;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(h * 0.62, 1), mat);
      m.position.set(ox, h * 0.35 - 0.15, oz);
      m.scale.set(1.15, 0.85, rz / Math.max(0.6, h));
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
    group.add(g);
  }

  // --- Helper: Parked Car (realistic proportions, 4-wheel DEM pitch/roll seating + 0.28m road lift) ---
  function addParkedCar(x, z, yaw, bodyColor, lift = 0.28) {
    const halfTrack = 0.9;
    const halfBase = 1.35;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const wheelY = (lx, lz) => getHeight(x + lx * cosY + lz * sinY, z - lx * sinY + lz * cosY);
    const fl = wheelY(-halfTrack, halfBase);
    const fr = wheelY(halfTrack, halfBase);
    const rl = wheelY(-halfTrack, -halfBase);
    const rr = wheelY(halfTrack, -halfBase);
    const car = new THREE.Group();
    car.position.set(x, (fl + fr + rl + rr) * 0.25 + lift, z);
    car.rotation.order = 'YXZ';
    car.rotation.y = yaw;
    car.rotation.x = -Math.atan((fl + fr - rl - rr) / (4 * halfBase));
    car.rotation.z = Math.atan((fr + rr - fl - rl) / (4 * halfTrack));

    const matBody = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.45 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.68, 4.35), matBody);
    chassis.position.y = 0.64;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.58, 2.25), matBody);
    cabin.position.set(0, 1.22, -0.15);
    cabin.castShadow = true;
    car.add(cabin);

    const windshields = new THREE.Mesh(new THREE.BoxGeometry(1.61, 0.44, 1.98), matGlass);
    windshields.position.set(0, 1.22, -0.15);
    car.add(windshields);

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.9, 1.35], [0.9, 1.35], [-0.9, -1.35], [0.9, -1.35]]) {
      const w = new THREE.Mesh(wheelGeo, matTire);
      w.position.set(wx, 0.32, wz);
      car.add(w);
    }
    group.add(car);
  }

  // =========================================================================
  // 1. WAIT AVENUE CURBS & SE CONCRETE SIDEWALK
  // =========================================================================
  const samples = samplePolyline(WAIT_AVE_PTS, 1.8);
  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z) + 0.08;
    const mx = (a.x + b.x) * 0.5;
    const mz = (a.z + b.z) * 0.5;
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);

    // Skip Wait Ave curb/sidewalk segments crossing Lodge Way intersection (-2.0..10.0, -672.7..-688.3)
    const crossesLodgeWay = (px, pz) => px >= -4.5 && px <= 10.5 && pz >= -688.5 && pz <= -666.0
      && Math.hypot(px - 0.4, pz + 669.8) < 9.5;

    // Both road-edge curbs (±3.68m from centerline)
    for (const side of [-1, 1]) {
      const cx = mx + a.nx * (3.68 * side);
      const cz = mz + a.nz * (3.68 * side);
      if (side === -1 && crossesLodgeWay(cx, cz)) continue;
      if (side === 1 && cx >= -2.5 && cx <= 10.0 && cz >= -678.5 && cz <= -666.5) continue;
      const cy = getHeight(cx, cz);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, segLen), matCurb);
      curb.position.set(cx, cy - 0.22, cz);
      curb.rotation.y = yaw;
      curb.receiveShadow = true;
      group.add(curb);
    }

    // SE concrete sidewalk (+5.55m SE of centerline, 1.55m wide, behind grass verge)
    const sx = mx + a.nx * 5.55;
    const sz = mz + a.nz * 5.55;
    if (!(sx >= -2.5 && sx <= 10.0 && sz >= -678.5 && sz <= -666.5)) {
      const sy = getHeight(sx, sz);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.62, segLen - 0.04), matConcrete);
      slab.position.set(sx, sy - 0.25, sz);
      slab.rotation.y = yaw;
      slab.receiveShadow = true;
      group.add(slab);
    }
  }

  // =========================================================================
  // 2. WOODEN UTILITY POLES, COBRA-HEAD STREET LAMPS & OVERHEAD POWER LINES
  // =========================================================================
  const poleSpecs = [
    { x: 5.8, z: -671.0, yaw: 0.65 },
    { x: 19.8, z: -688.0, yaw: 0.72 },
    { x: 31.0, z: -699.8, yaw: 0.85 },
    { x: 43.2, z: -709.6, yaw: 0.95 },
  ];
  const wireAnchors = [[], [], []];

  for (const p of poleSpecs) {
    const py = getHeight(p.x, p.z);
    const poleGrp = new THREE.Group();
    poleGrp.position.set(p.x, py, p.z);
    poleGrp.rotation.y = p.yaw;

    const poleH = 9.8;
    const sink = 1.8;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.17, poleH + sink, 8),
      matWoodPole
    );
    shaft.position.y = (poleH - sink) * 0.5;
    shaft.castShadow = true;
    poleGrp.add(shaft);

    // Wooden crossarm + insulators
    const crossarm = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.14), matWoodPole);
    crossarm.position.set(0, poleH - 0.6, 0);
    poleGrp.add(crossarm);

    for (const ix of [-0.95, 0, 0.95]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 6), matGalv);
      ins.position.set(ix, poleH - 0.48, 0);
      poleGrp.add(ins);
    }

    // Cobra-head streetlamp arm extending over Wait Ave (-X in local frame)
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.3, 6), matGalv);
    arm.rotation.z = Math.PI / 2 - 0.14;
    arm.position.set(-1.1, poleH - 1.35, 0);
    poleGrp.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.28), matGalv);
    head.position.set(-2.2, poleH - 1.18, 0);
    poleGrp.add(head);

    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.2), matLampBulb);
    bulb.position.set(-2.2, poleH - 1.27, 0);
    poleGrp.add(bulb);

    group.add(poleGrp);

    // Record world positions of the 3 wire attachment points
    const cosY = Math.cos(p.yaw);
    const sinY = Math.sin(p.yaw);
    [-0.95, 0, 0.95].forEach((ix, idx) => {
      wireAnchors[idx].push(
        new THREE.Vector3(p.x + ix * cosY, py + poleH - 0.44, p.z - ix * sinY)
      );
    });
  }

  // Overhead catenary wires between consecutive utility poles
  for (let w = 0; w < 3; w++) {
    const pts = wireAnchors[w];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const mid = p0.clone().lerp(p1, 0.5);
      mid.y -= 0.48;
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.022, 4, false), matWire);
      group.add(tube);
    }
  }

  // =========================================================================
  // 3. STREET SIGNAGE, FIRE HYDRANT & CURBSIDE PARKED CARS
  // =========================================================================
  // "NO PARKING ANY TIME" sign on Wait Ave SE verge
  {
    const sx = 22.8;
    const sz = -692.2;
    const sy = getHeight(sx, sz);
    const signGrp = new THREE.Group();
    signGrp.position.set(sx, sy, sz);
    signGrp.rotation.y = 0.72;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.7, 0.06), matDarkIron);
    post.position.set(0, 1.05, -0.045);
    signGrp.add(post);
    const tex = makeRoadSignTexture(['NO', 'PARKING', 'ANY', 'TIME']);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.58, 0.03),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 })
    );
    plate.position.set(0, 2.2, 0.01);
    signGrp.add(plate);
    group.add(signGrp);
  }

  // Green "WAIT AVE" / "LODGE WAY" street blade sign near intersection
  {
    const sx = 4.5;
    const sz = -667.8;
    const sy = getHeight(sx, sz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 8), matGalv);
    pole.position.set(sx, sy + 1.3, sz);
    group.add(pole);

    const blade1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.22, 0.04),
      new THREE.MeshStandardMaterial({ map: makeStreetBladeTexture('WAIT AVE'), roughness: 0.4 })
    );
    blade1.position.set(sx, sy + 2.95, sz);
    blade1.rotation.y = 0.65;
    group.add(blade1);

    const blade2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.22, 0.04),
      new THREE.MeshStandardMaterial({ map: makeStreetBladeTexture('LODGE WAY'), roughness: 0.4 })
    );
    blade2.position.set(sx, sy + 2.7, sz);
    blade2.rotation.y = 0.65 + Math.PI / 2;
    group.add(blade2);
  }

  // Red Fire Hydrant on SE verge
  {
    const hx = 14.2;
    const hz = -680.8;
    const hy = getHeight(hx, hz);
    const hyd = new THREE.Group();
    hyd.position.set(hx, hy, hz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.05, 10), matHydrantRed);
    body.position.y = 0.35;
    hyd.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), matHydrantRed);
    cap.position.y = 0.88;
    hyd.add(cap);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.38, 8), matHydrantRed);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.y = 0.64;
    hyd.add(nozzle);
    group.add(hyd);
  }

  // Parked cars in 410 Thurston Ave parking lot (SE of Wait Ave) + along curb
  addParkedCar(38.2, -681.5, -0.52, 0xe8b923); // Signature yellow coupe (visible in Street View)
  addParkedCar(43.0, -686.0, -0.52, 0x263242); // Dark navy sedan
  addParkedCar(44.2, -692.2, -0.25, 0xb8bec4); // Silver crossover

  // =========================================================================
  // 4. UNDERGRADUATE ADMISSIONS OFFICE (410 THURSTON AVE) ARCHITECTURAL DETAIL
  // =========================================================================
  {
    // Prominent white brick chimney rising above the roofline (sunk 1.6m into DEM, attached slate cap)
    const chX = 24.4;
    const chZ = -662.4;
    const chY = getHeight(chX, chZ);
    const chim = new THREE.Mesh(new THREE.BoxGeometry(1.35, 16.0, 1.05), matWhiteBrick);
    chim.position.set(chX, chY + 6.4, chZ);
    chim.rotation.y = 0.78;
    chim.castShadow = true;
    group.add(chim);

    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.24, 1.28), matSlateTrim);
    chimCap.position.set(chX, chY + 14.52, chZ);
    chimCap.rotation.y = 0.78;
    group.add(chimCap);

    // Wait-Ave-facing rear/side covered entry porch tucked in the NW courtyard notch
    const px = 22.8;
    const pz = -671.8;
    const py = getHeight(px, pz);
    const porch = new THREE.Group();
    porch.position.set(px, py, pz);
    porch.rotation.y = -0.78;

    // Stone plinth sunk 2.0m
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.55, 2.7), matStone);
    base.position.y = -0.72;
    base.receiveShadow = true;
    porch.add(base);

    // Porch deck & wide entry steps
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 2.85), matStoneCap);
    deck.position.y = 0.56;
    deck.receiveShadow = true;
    porch.add(deck);

    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 0.36), matConcrete);
      step.position.set(0, 0.42 - s * 0.18, 1.58 + s * 0.34);
      step.receiveShadow = true;
      porch.add(step);
    }

    // 4 white columns & slate fascia canopy roof
    for (const cx of [-2.55, -1.25, 1.25, 2.55]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.1, 0.24), matWhiteTrim);
      col.position.set(cx, 2.15, 1.22);
      col.castShadow = true;
      porch.add(col);
    }
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.32, 3.15), matSlateTrim);
    fascia.position.y = 3.78;
    fascia.castShadow = true;
    porch.add(fascia);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(6.25, 0.22, 3.25), matPorchRoof);
    roofCap.position.y = 4.02;
    porch.add(roofCap);

    // Dark iron railings flanking steps
    for (const rx of [-1.9, 1.9]) {
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.06), matDarkIron);
      railTop.position.set(rx, 1.48, 1.22);
      porch.add(railTop);
      for (let b = -2; b <= 2; b++) {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.86, 0.04), matDarkIron);
        bal.position.set(rx + b * 0.24, 1.05, 1.22);
        porch.add(bal);
      }
    }

    // Warm porch ceiling light
    const pLight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), matLampBulb);
    pLight.position.set(0, 3.55, 0.5);
    porch.add(pLight);

    group.add(porch);

    // Concrete walkway from Admissions porch to Wait Ave SE sidewalk
    const walkPts = [
      [22.4, -673.2],
      [19.2, -677.2],
      [16.2, -681.4],
    ];
    for (let i = 0; i < walkPts.length - 1; i++) {
      const [x0, z0] = walkPts[i];
      const [x1, z1] = walkPts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const my = getHeight(mx, mz);
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, len + 0.2), matConcrete);
      wMesh.position.set(mx, my - 0.22, mz);
      wMesh.rotation.y = Math.atan2(x1 - x0, z1 - z0);
      wMesh.receiveShadow = true;
      group.add(wMesh);
    }

    // Low Ithaca bluestone retaining wall along the sloped Admissions lawn edge
    // Split cleanly on either side of the Admissions walkway entrance
    const wallSegments = [
      [[10.2, -671.5], [15.8, -678.2]],
      [[19.2, -682.2], [27.8, -691.5]],
    ];
    for (const [[x0, z0], [x1, z1]] of wallSegments) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const my = getHeight(mx, mz);
      const yaw = Math.atan2(x1 - x0, z1 - z0);

      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.35, len + 0.1), matStone);
      wall.position.set(mx, my - 0.55, mz);
      wall.rotation.y = yaw;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, len + 0.14), matStoneCap);
      cap.position.set(mx, my + 0.66, mz);
      cap.rotation.y = yaw;
      cap.receiveShadow = true;
      group.add(cap);
    }

    // Cornell Undergraduate Admissions monument sign near walkway
    if (makeSignTexture) {
      const msx = 20.4;
      const msz = -682.0;
      const msy = getHeight(msx, msz);
      const signGrp = new THREE.Group();
      signGrp.position.set(msx, msy, msz);
      signGrp.rotation.y = -0.68;

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 0.42), matStone);
      plinth.position.y = -0.3;
      signGrp.add(plinth);

      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.72, 0.12),
        new THREE.MeshStandardMaterial({
          map: makeSignTexture('ADMISSIONS · 410', '#B31B1B', '#FFFFFF'),
          roughness: 0.45,
        })
      );
      board.position.y = 0.88;
      board.castShadow = true;
      signGrp.add(board);

      for (const pxOff of [-0.96, 0.96]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.18), matDarkIron);
        post.position.set(pxOff, 0.65, 0);
        signGrp.add(post);
      }
      group.add(signGrp);
    }

    // Wood-slat campus bench & black-iron bike rack near Admissions walkway
    {
      const bx = 17.5;
      const bz = -675.2;
      const by = getHeight(bx, bz);
      const bench = new THREE.Group();
      bench.position.set(bx, by, bz);
      bench.rotation.y = -0.75;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.48), matWoodPorch);
      seat.position.y = 0.46;
      seat.castShadow = true;
      bench.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.36, 0.07), matWoodPorch);
      back.position.set(0, 0.72, -0.2);
      back.rotation.x = -0.15;
      bench.add(back);
      for (const lx of [-0.68, 0.68]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.44), matDarkIron);
        leg.position.set(lx, 0.12, 0);
        bench.add(leg);
      }
      group.add(bench);
    }

    // Foundation shrubs along Admissions Office Wait-Ave facade
    addShrubCluster(15.6, -668.2, 1.8, 1.25, 1.2, 3);
    addShrubCluster(29.8, -673.2, 2.0, 1.3, 1.2, 4);
    addShrubCluster(36.2, -671.5, 1.6, 1.15, 1.1, 3);
  }

  // =========================================================================
  // 5. NW WAIT AVE RESIDENTIAL HOUSES (B693, B694, B695) PORCHES & CHIMNEYS
  // =========================================================================
  function addResidentialPorch(cx, cz, yaw, width = 5.4, depth = 2.4, chimX = 0, chimZ = 0) {
    const y = getHeight(cx, cz);
    const p = new THREE.Group();
    p.position.set(cx, y, cz);
    p.rotation.y = yaw;

    // Stone/brick foundation skirt sunk 2.2m
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(width, 2.8, depth), matStone);
    skirt.position.y = -0.82;
    skirt.receiveShadow = true;
    p.add(skirt);

    // Timber porch deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(width + 0.18, 0.16, depth + 0.18), matWoodPorch);
    deck.position.y = 0.64;
    deck.receiveShadow = true;
    p.add(deck);

    // Front entry steps (+Z in local porch frame)
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 0.34), matWoodPorch);
      step.position.set(0, 0.48 - s * 0.2, depth * 0.5 + 0.22 + s * 0.32);
      step.receiveShadow = true;
      p.add(step);
    }

    // White porch columns
    const colXs = [-width * 0.44, -1.05, 1.05, width * 0.44];
    for (const colX of colXs) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.95, 0.2), matWhiteTrim);
      col.position.set(colX, 2.18, depth * 0.44);
      col.castShadow = true;
      p.add(col);
    }

    // White horizontal porch railings
    for (const side of [-1, 1]) {
      const rLen = width * 0.44 - 1.05;
      const rMid = side * (1.05 + rLen * 0.5);
      const topR = new THREE.Mesh(new THREE.BoxGeometry(rLen, 0.08, 0.08), matWhiteTrim);
      topR.position.set(rMid, 1.52, depth * 0.44);
      p.add(topR);
      const botR = new THREE.Mesh(new THREE.BoxGeometry(rLen, 0.07, 0.07), matWhiteTrim);
      botR.position.set(rMid, 0.84, depth * 0.44);
      p.add(botR);
    }

    // Sloped porch roof & white cornice
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.22, depth + 0.35), matWhiteTrim);
    cornice.position.y = 3.74;
    cornice.castShadow = true;
    p.add(cornice);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.45, 0.2, depth + 0.5), matPorchRoof);
    roof.position.set(0, 3.98, 0.06);
    roof.rotation.x = 0.18;
    roof.castShadow = true;
    p.add(roof);

    // Warm porch sconce light
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.2), matLampBulb);
    light.position.set(0, 3.42, 0.2);
    p.add(light);

    // Concrete front walkway to Wait Ave NW sidewalk
    const walk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 3.6), matConcrete);
    walk.position.set(0, -0.22, depth * 0.5 + 2.6);
    walk.receiveShadow = true;
    p.add(walk);

    group.add(p);

    // Brick residential chimney (sunk 1.6m into DEM with attached slate cap)
    if (chimX !== 0 || chimZ !== 0) {
      const chy = getHeight(chimX, chimZ);
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 16.4, 0.95), matBrick);
      chim.position.set(chimX, chy + 6.6, chimZ);
      chim.rotation.y = yaw;
      chim.castShadow = true;
      group.add(chim);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.20, 1.14), matSlateTrim);
      cap.position.set(chimX, chy + 14.90, chimZ);
      cap.rotation.y = yaw;
      group.add(cap);
    }
  }

  // B693 (10.7m NW of Point 084) — SE face (-3.5,-688.8) -> (6.6,-693.9), normal (+0.45, +0.89)
  addResidentialPorch(2.2, -690.1, Math.atan2(0.45, 0.89), 5.6, 2.3, -1.2, -696.5);
  addShrubCluster(-2.2, -687.8, 1.5, 1.15, 1.0, 3);
  addShrubCluster(6.8, -692.8, 1.4, 1.1, 1.0, 3);

  // B694 (17.6m NNW of Point 084) — SE face (9.7,-707.3) -> (19.7,-713.8), normal (+0.55, +0.84)
  addResidentialPorch(15.4, -709.5, Math.atan2(0.55, 0.84), 5.4, 2.3, 10.8, -715.2);
  addShrubCluster(10.8, -706.5, 1.5, 1.15, 1.0, 3);
  addShrubCluster(19.8, -712.2, 1.4, 1.1, 1.0, 3);

  // B695 (29.2m NNE of Point 084) — SE face (21.0,-720.1) -> (30.6,-727.3), normal (+0.60, +0.80)
  addResidentialPorch(26.5, -722.7, Math.atan2(0.60, 0.80), 5.0, 2.2, 22.4, -727.2);
  addShrubCluster(22.2, -719.6, 1.4, 1.1, 1.0, 3);

  // =========================================================================
  // 6. WOODED MULCH BED & LUSH CORNELL HEIGHTS URBAN TREE CANOPY
  // =========================================================================
  // Wood-chip mulch bed strip along SE side of Wait Ave between road & parking lot
  const mulchPatches = [
    { x: 26.8, z: -693.8, w: 6.5, l: 10.0, yaw: 0.75 },
    { x: 34.2, z: -700.5, w: 6.8, l: 10.5, yaw: 0.88 },
    { x: 42.0, z: -706.8, w: 6.5, l: 9.5, yaw: 0.96 },
  ];
  for (const mp of mulchPatches) {
    const my = getHeight(mp.x, mp.z);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(mp.w, 0.55, mp.l), matMulch);
    bed.position.set(mp.x, my - 0.24, mp.z);
    bed.rotation.y = mp.yaw;
    bed.receiveShadow = true;
    group.add(bed);
  }

  // Mature deciduous trees — SE side of Wait Ave (Admissions lawn + wooded parking screen)
  addDeciduousTree(8.5, -665.0, 13.0, 4.8, true);   // Deep-burgundy Copper Beech on west lawn of 410 Thurston!
  addDeciduousTree(13.5, -673.2, 11.5, 4.2, false); // Lawn maple near Admissions walkway
  addDeciduousTree(25.2, -685.5, 12.8, 4.6, false); // Mature oak on Admissions lawn edge
  addDeciduousTree(27.5, -693.5, 11.2, 3.8, false); // Wooded screen maple
  addDeciduousTree(31.8, -697.8, 12.4, 4.1, false); // Wooded screen oak
  addDeciduousTree(35.8, -701.8, 10.8, 3.6, false); // Wooded screen maple
  addDeciduousTree(39.5, -705.2, 13.2, 4.4, false); // Tall canopy oak
  addDeciduousTree(43.8, -708.5, 11.8, 4.0, false); // Wooded screen maple
  addDeciduousTree(32.5, -677.5, 10.2, 3.5, false); // Shade tree beside parking entry
  addDeciduousTree(41.5, -674.0, 12.0, 4.2, false); // Shade tree east of Admissions Office

  // Tall evergreen spruces/pines (matching Street View silhouette)
  addEvergreenTree(10.8, -660.5, 13.5, 3.0);
  addEvergreenTree(29.6, -689.2, 15.2, 3.4);
  addEvergreenTree(45.5, -701.5, 15.8, 3.5);
  addEvergreenTree(6.4, -701.2, 13.8, 3.1);

  // Mature deciduous trees — NW side of Wait Ave (between residential houses & yards)
  addDeciduousTree(-4.8, -682.5, 12.2, 4.4, false); // Corner tree near Lodge Way & B693
  addDeciduousTree(8.2, -699.0, 11.4, 4.0, false);  // Side-yard maple between B693 & B694
  addDeciduousTree(20.6, -714.8, 11.8, 4.1, false); // Side-yard maple between B694 & B695
  addDeciduousTree(32.8, -722.5, 12.5, 4.3, false); // Shade tree NE of B695
  addDeciduousTree(-1.8, -710.5, 13.0, 4.5, false); // Rear yard oak behind B693

  // Additional low shrubs along wooded screen edge
  addShrubCluster(25.8, -691.8, 1.8, 1.1, 1.2, 3);
  addShrubCluster(33.5, -699.2, 2.0, 1.2, 1.3, 4);
  addShrubCluster(40.8, -705.8, 1.8, 1.15, 1.2, 3);

  return { group };
}
