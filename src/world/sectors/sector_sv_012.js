import * as THREE from 'three';

// Street View Point #012 — Mary Ann Wood Drive (west end / Stewart Ave hillside stairs)
// GPS: 42.44624, -76.489646 | Local: x = -414.5, z = 195.9
// Nearby: William T Keeton House (N), Phi Kappa Psi (S), Stewart Ave stairway & crosswalk (W)

export const BUILDING_OVERRIDES = {
  'William T Keeton House': {
    wallColor: '#6d5a50',
    trimColor: '#3f444c',
    roofColor: '#434952',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    stories: 5,
    hasDormers: false,
    hasPortico: false,
  },
  'Phi Kappa Psi': {
    wallColor: '#8d4f3f',
    trimColor: '#353230',
    roofColor: '#3a3e46',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
    stories: 3,
    hasDormers: false,
    hasPortico: false,
  },
};

function makeSeededRandom(seed = 12012) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeStoneTexture(base = '#6f6a62', mortar = '#4e4a44') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = mortar;
  g.fillRect(0, 0, 256, 256);
  const rand = makeSeededRandom(44624);
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -18;
    while (x < 256) {
      const w = 34 + Math.floor(rand() * 34);
      const shade = Math.floor((rand() - 0.5) * 28);
      const col = new THREE.Color(base);
      col.offsetHSL(0, (rand() - 0.5) * 0.04, shade / 255);
      g.fillStyle = `#${col.getHexString()}`;
      g.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      x += w;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeZincTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#5c646e';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    g.fillStyle = 'rgba(30,34,40,0.45)';
    g.fillRect(0, y, 256, 2);
    g.fillStyle = 'rgba(180,192,206,0.12)';
    g.fillRect(0, y + 2, 256, 2);
  }
  for (let x = 0; x < 256; x += 64) {
    g.fillStyle = 'rgba(25,29,34,0.38)';
    g.fillRect(x, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_012_mary_ann_wood_dr';
  const getH = ctx.getHeight;
  const rand = makeSeededRandom(1244624);

  // Shared materials
  const stoneTex = makeStoneTexture('#6e685f', '#4a4640');
  stoneTex.repeat.set(3, 1.5);
  const llenrocMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9, metalness: 0.04 });

  const podiumBrickTex = makeStoneTexture('#5a483f', '#3d312b');
  podiumBrickTex.repeat.set(6, 2);
  const podiumBrickMat = new THREE.MeshStandardMaterial({ map: podiumBrickTex, roughness: 0.88, metalness: 0.05 });

  const zincTex = makeZincTexture();
  zincTex.repeat.set(2, 3);
  const zincMat = new THREE.MeshStandardMaterial({ map: zincTex, roughness: 0.45, metalness: 0.42 });

  const concreteMat = new THREE.MeshStandardMaterial({ color: '#b7b3aa', roughness: 0.9, metalness: 0.02 });
  const weatheredConcreteMat = new THREE.MeshStandardMaterial({ color: '#9c988e', roughness: 0.92, metalness: 0.02 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#c4c0b6', roughness: 0.86 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#3b3e44', roughness: 0.92 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#272b30', roughness: 0.45, metalness: 0.65 });
  const steelPipeMat = new THREE.MeshStandardMaterial({ color: '#7a8088', roughness: 0.42, metalness: 0.72 });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.75 });
  const yellowPaintMat = new THREE.MeshStandardMaterial({ color: '#e2b626', roughness: 0.55 });
  const tactileMat = new THREE.MeshStandardMaterial({ color: '#a84b36', roughness: 0.85 });
  const woodBenchMat = new THREE.MeshStandardMaterial({ color: '#7c5534', roughness: 0.82 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4d3c2e', roughness: 0.95 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#3d3129', roughness: 0.8 });

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#3b6f34', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#4c843c', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#2f5e2c', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#5d9243', roughness: 0.82 }),
  ];

  // Helper: place a grounded box sunk below slope
  function addGroundedBox(x, z, w, h, d, mat, rotY = 0, sink = 2.0, topOffset = 0) {
    const y = getH(x, z);
    const totalH = h + sink;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), mat);
    mesh.position.set(x, y + topOffset + h - totalH * 0.5, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Helper: build a continuous sloped wall/curb/sidewalk along a polyline
  function addPolylineStrip(pts, width, heightAbove, sink, mat) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      const steps = Math.max(1, Math.ceil(len / 2.2));
      const yaw = Math.atan2(dx, dz);
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        const tm = (t0 + t1) * 0.5;
        const sx = x1 + dx * tm;
        const sz = z1 + dz * tm;
        const segLen = len / steps + 0.12;
        const y0 = getH(x1 + dx * t0, z1 + dz * t0);
        const y1 = getH(x1 + dx * t1, z1 + dz * t1);
        const ym = (y0 + y1) * 0.5;
        const pitch = Math.atan2(y1 - y0, len / steps);
        const totalH = heightAbove + sink;
        const m = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, segLen), mat);
        m.position.set(sx, ym + heightAbove - totalH * 0.5, sz);
        m.rotation.order = 'YXZ';
        m.rotation.y = yaw;
        m.rotation.x = -pitch;
        m.receiveShadow = true;
        m.castShadow = heightAbove > 0.3;
        group.add(m);
      }
    }
  }

  // Helper: lush layered deciduous tree (anchored deep into terrain)
  function addTree(x, z, scale = 1.0, tall = false) {
    const y = getH(x, z);
    const tGroup = new THREE.Group();
    tGroup.position.set(x, y - 0.8, z);

    const trunkH = (tall ? 5.2 : 3.2) * scale;
    const trunkR = (tall ? 0.28 : 0.2) * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.65, trunkR * 1.15, trunkH, 7),
      barkMat
    );
    trunk.position.y = trunkH * 0.5;
    trunk.castShadow = true;
    tGroup.add(trunk);

    const crownCount = tall ? 5 : 4;
    for (let i = 0; i < crownCount; i++) {
      const r = (tall ? 2.4 : 1.8) * scale * (0.78 + rand() * 0.35);
      const mat = foliageMats[Math.floor(rand() * foliageMats.length)];
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
      const ang = (i / crownCount) * Math.PI * 2 + rand() * 0.7;
      const dist = i === 0 ? 0 : r * 0.45;
      blob.position.set(
        Math.cos(ang) * dist,
        trunkH + (i === 0 ? r * 0.45 : r * 0.15 + rand() * 0.7 * scale),
        Math.sin(ang) * dist
      );
      blob.scale.set(1.0 + rand() * 0.2, 0.82 + rand() * 0.18, 1.0 + rand() * 0.2);
      blob.castShadow = true;
      blob.receiveShadow = true;
      tGroup.add(blob);
    }
    group.add(tGroup);
  }

  // Helper: low embankment shrub / bush cluster
  function addShrub(x, z, scale = 1.0) {
    const y = getH(x, z);
    const sGroup = new THREE.Group();
    sGroup.position.set(x, y - 0.35, z);
    for (let i = 0; i < 3; i++) {
      const r = (0.75 + rand() * 0.45) * scale;
      const m = new THREE.Mesh(
        new THREE.IcosahedronGeometry(r, 1),
        foliageMats[Math.floor(rand() * foliageMats.length)]
      );
      m.position.set((rand() - 0.5) * 0.9 * scale, r * 0.62, (rand() - 0.5) * 0.9 * scale);
      m.scale.set(1.15, 0.75, 1.15);
      m.castShadow = true;
      m.receiveShadow = true;
      sGroup.add(m);
    }
    group.add(sGroup);
  }

  const diffuserMat = new THREE.MeshStandardMaterial({
    color: '#fff4dc',
    emissive: '#ffcf78',
    emissiveIntensity: 0.7,
    roughness: 0.3,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffdca0,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Helper: contemporary dark Cornell West Campus pedestrian pole lamp
  function addCampusLamp(x, z, height = 4.2, _withLight = false) {
    const y = getH(x, z);
    const lGroup = new THREE.Group();
    lGroup.position.set(x, y - 0.6, z);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, height + 0.6, 8), darkMetalMat);
    pole.position.y = (height + 0.6) * 0.5;
    pole.castShadow = true;
    lGroup.add(pole);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 8), darkMetalMat);
    base.position.y = 0.8;
    lGroup.add(base);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.09, 12), darkMetalMat);
    cap.position.y = height + 0.62;
    lGroup.add(cap);

    const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.24, 10), diffuserMat);
    diffuser.position.y = height + 0.46;
    lGroup.add(diffuser);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.66, 10, 8), warmHaloMat);
    halo.position.y = height + 0.46;
    halo.castShadow = false;
    halo.receiveShadow = false;
    lGroup.add(halo);
    group.add(lGroup);
  }

  // Helper: 4-wheel plane-fitting vehicle DEM seating
  function seatVehicle(vehicle, x, z, yaw, halfTrack, zFront, zRear) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wheelY = (lx, lz) => getH(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
    const fl = wheelY(-halfTrack, zFront);
    const fr = wheelY(halfTrack, zFront);
    const rl = wheelY(-halfTrack, zRear);
    const rr = wheelY(halfTrack, zRear);
    const pitchSlope = (fl + fr - rl - rr) / (2 * (zFront - zRear));
    const rollSlope = (fr + rr - fl - rl) / (4 * halfTrack);
    const originY = (fl + fr + rl + rr) / 4 - pitchSlope * (zFront + zRear) * 0.5;
    vehicle.position.set(x, originY, z);
    vehicle.rotation.order = 'YXZ';
    vehicle.rotation.set(-Math.atan(pitchSlope), yaw, Math.atan(rollSlope));
  }

  // Helper: parked car
  function addParkedCar(x, z, yaw, bodyHex, isSUV = false) {
    const car = new THREE.Group();
    seatVehicle(car, x, z, yaw, 0.86, 1.32, -1.32);

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.35, metalness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#1f2833', roughness: 0.18, metalness: 0.7 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });

    const len = isSUV ? 4.4 : 4.2;
    const wid = 1.82;
    const bodyH = isSUV ? 0.78 : 0.62;

    const lower = new THREE.Mesh(new THREE.BoxGeometry(wid, bodyH, len), bodyMat);
    lower.position.y = 0.34 + bodyH * 0.5;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    const cabLen = isSUV ? 2.55 : 2.05;
    const cabH = isSUV ? 0.66 : 0.52;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, cabH, cabLen), bodyMat);
    cab.position.set(0, 0.34 + bodyH + cabH * 0.48, isSUV ? -0.25 : -0.18);
    cab.castShadow = true;
    car.add(cab);

    const win = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, cabH * 0.76, cabLen * 0.86), glassMat);
    win.position.copy(cab.position);
    car.add(win);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
    wheelGeo.rotateZ(Math.PI * 0.5);
    for (const [wx, wz] of [[-0.86, 1.32], [0.86, 1.32], [-0.86, -1.32], [0.86, -1.32]]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.32, wz);
      car.add(w);
    }
    group.add(car);
  }

  // =========================================================================
  // 1. MARY ANN WOOD DRIVE WEST TURNAROUND, CURBS, SIDEWALKS & GUARDRAIL
  // =========================================================================
  // Cap the abrupt rectangular road end at (-414.5, 195.9) with a rounded asphalt turnaround & concrete curb
  const turnX = -414.5;
  const turnZ = 195.95;
  const turnY = getH(turnX, turnZ);

  const turnaroundPad = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 2.2, 20), asphaltMat);
  turnaroundPad.position.set(turnX - 0.6, turnY + 0.04 - 1.1, turnZ + 0.15);
  turnaroundPad.receiveShadow = true;
  group.add(turnaroundPad);

  const turnaroundCurb = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.18, 8, 22, Math.PI * 1.15), curbMat);
  turnaroundCurb.rotation.x = Math.PI * 0.5;
  turnaroundCurb.rotation.z = Math.PI * 0.42;
  turnaroundCurb.position.set(turnX - 0.6, turnY + 0.14, turnZ + 0.15);
  turnaroundCurb.receiveShadow = true;
  group.add(turnaroundCurb);

  // North & south concrete curbs + sidewalks along Mary Ann Wood Drive from x=-414 to x=-378
  addPolylineStrip(
    [[-414.0, 192.1], [-400.9, 188.3], [-390.9, 185.9], [-381.0, 188.3]],
    0.26, 0.18, 1.2, curbMat
  );
  addPolylineStrip(
    [[-414.0, 191.0], [-400.9, 187.2], [-390.9, 184.8], [-381.0, 187.2]],
    1.8, 0.14, 1.4, concreteMat
  );
  addPolylineStrip(
    [[-413.5, 199.7], [-400.9, 195.9], [-390.9, 193.5], [-381.0, 195.9]],
    0.26, 0.18, 1.2, curbMat
  );
  addPolylineStrip(
    [[-413.5, 200.7], [-400.9, 196.9], [-390.9, 194.5], [-381.0, 196.9]],
    1.5, 0.14, 1.4, concreteMat
  );

  // Dead-end reflective bollards & low steel-and-timber guardrail at west end of turnaround
  // (leaving a 2.5m pedestrian opening on the north side leading to the stairway)
  const bollardPts = [
    [-419.1, 196.4],
    [-419.3, 198.2],
    [-418.7, 199.9],
    [-417.3, 201.0],
  ];
  for (const [bx, bz] of bollardPts) {
    const by = getH(bx, bz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.8, 10), darkMetalMat);
    post.position.set(bx, by + 0.35, bz);
    post.castShadow = true;
    group.add(post);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.106, 0.2, 10), yellowPaintMat);
    band.position.set(bx, by + 1.0, bz);
    group.add(band);
  }
  // Connecting horizontal steel guardrail beam between dead-end bollards
  for (let i = 0; i < bollardPts.length - 1; i++) {
    const [x1, z1] = bollardPts[i];
    const [x2, z2] = bollardPts[i + 1];
    const y1 = getH(x1, z1) + 0.82;
    const y2 = getH(x2, z2) + 0.82;
    const len = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, len + 0.08), darkMetalMat);
    beam.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
    beam.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    beam.castShadow = true;
    group.add(beam);
  }

  // Pedestrian paved connector from turnaround north side to top of hillside stairs
  addPolylineStrip(
    [[-418.2, 192.6], [-421.0, 192.7], [-423.8, 192.7]],
    2.2, 0.1, 1.6, concreteMat
  );
  // Walkway north from top of stairs along Keeton House south flank
  addPolylineStrip(
    [[-423.8, 192.7], [-423.4, 186.7], [-407.5, 182.1], [-391.4, 177.4]],
    2.5, 0.1, 1.8, concreteMat
  );

  // =========================================================================
  // 2. ICONIC HILLSIDE STONE/CONCRETE STAIRWAY TO STEWART AVE (sv_60 / sv_120)
  //    Path: (-423.83, 192.72) down to (-447.83, 198.92) + bottom landing & crosswalk
  // =========================================================================
  const stTopX = -423.83, stTopZ = 192.72;
  const stBotX = -447.83, stBotZ = 198.92;
  const stDx = stBotX - stTopX;
  const stDz = stBotZ - stTopZ;
  const stLen = Math.hypot(stDx, stDz); // ~24.8m
  const stYaw = Math.atan2(stDx, stDz);
  const stPerpX = -stDz / stLen;
  const stPerpZ = stDx / stLen;

  const numSteps = 46;
  const stairW = 2.85;
  for (let i = 0; i < numSteps; i++) {
    const t = (i + 0.5) / numSteps;
    const sx = stTopX + stDx * t;
    const sz = stTopZ + stDz * t;
    const sy = getH(sx, sz);
    const treadDepth = stLen / numSteps + 0.08;

    // Deep sunk stair tread so it never floats on the steep slope
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(stairW, 2.2, treadDepth),
      i % 2 === 0 ? weatheredConcreteMat : concreteMat
    );
    tread.position.set(sx, sy + 0.14 - 1.1, sz);
    tread.rotation.y = stYaw;
    tread.castShadow = true;
    tread.receiveShadow = true;
    group.add(tread);
  }

  // Side cheek-walls + metal pipe handrails along both edges of the stairway
  for (const side of [-1, 1]) {
    const offset = side * (stairW * 0.5 + 0.14);
    const wallPts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      wallPts.push([stTopX + stDx * t + stPerpX * offset, stTopZ + stDz * t + stPerpZ * offset]);
    }
    addPolylineStrip(wallPts, 0.28, 0.36, 2.2, weatheredConcreteMat);

    // Handrail posts & sloped top rail
    const railOffset = side * (stairW * 0.5 + 0.06);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const px = stTopX + stDx * t + stPerpX * railOffset;
      const pz = stTopZ + stDz * t + stPerpZ * railOffset;
      const py = getH(px, pz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 6), steelPipeMat);
      post.position.set(px, py + 0.62, pz);
      post.castShadow = true;
      group.add(post);
    }
    for (let i = 0; i < 8; i++) {
      const t0 = i / 8;
      const t1 = (i + 1) / 8;
      const x0 = stTopX + stDx * t0 + stPerpX * railOffset;
      const z0 = stTopZ + stDz * t0 + stPerpZ * railOffset;
      const y0 = getH(x0, z0) + 1.1;
      const x1 = stTopX + stDx * t1 + stPerpX * railOffset;
      const z1 = stTopZ + stDz * t1 + stPerpZ * railOffset;
      const y1 = getH(x1, z1) + 1.1;
      const segL = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, segL + 0.04, 6), steelPipeMat);
      rail.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
      rail.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0).normalize()
      );
      group.add(rail);
    }
  }

  // Bottom concrete landing pad + ADA red tactile pad + white striped crosswalk at Stewart Ave (sv_60)
  addGroundedBox(-449.2, 199.3, 4.2, 0.16, 3.6, concreteMat, stYaw, 1.8);
  addGroundedBox(-450.5, 199.7, 2.8, 0.18, 0.65, tactileMat, stYaw, 0.6);

  // Crosswalk zebra stripes across Stewart Ave
  for (let i = 0; i < 6; i++) {
    const frac = -2.2 + i * 0.88;
    const cx = -454.8 + stPerpX * frac;
    const cz = 201.3 + stPerpZ * frac;
    addGroundedBox(cx, cz, 0.45, 0.06, 6.2, whitePaintMat, stYaw + Math.PI * 0.5, 0.4);
  }

  // =========================================================================
  // 3. WILLIAM T KEETON HOUSE — GROUND PODIUM, TERRACE RAILING & ZINC WING (sv_0 / sv_60)
  //    West facade: (-443.61, 177.15) -> (-439.42, 191.14)
  //    South facade: (-439.42, 191.14) -> (-390.03, 175.51)
  // =========================================================================
  // West end wall vector
  const kwX1 = -443.61, kwZ1 = 177.15;
  const kwX2 = -439.42, kwZ2 = 191.14;
  const kwYaw = Math.atan2(kwX2 - kwX1, kwZ2 - kwZ1);
  const kwLen = Math.hypot(kwX2 - kwX1, kwZ2 - kwZ1); // ~14.6m
  const kwMidX = (kwX1 + kwX2) * 0.5;
  const kwMidZ = (kwZ1 + kwZ2) * 0.5;

  // Wide projecting dark-brick ground-floor podium on west end (seen clearly in sv_0 & sv_60)
  addGroundedBox(kwMidX - 1.3, kwMidZ + 0.4, 3.6, 5.2, kwLen + 2.8, podiumBrickMat, kwYaw, 3.2);
  // Concrete coping cap along top of west podium
  addGroundedBox(kwMidX - 1.3, kwMidZ + 0.4, 3.85, 0.25, kwLen + 3.0, weatheredConcreteMat, kwYaw, 0.0, 5.2);

  // Slate-gray zinc panel upper cladding accent on Keeton west wing (sv_0 / sv_60)
  const kwY = getH(kwMidX, kwMidZ);
  const zincWing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10.5, kwLen * 0.72), zincMat);
  zincWing.position.set(kwMidX - 0.35, kwY + 5.2 + 5.25, kwMidZ - 1.2);
  zincWing.rotation.y = kwYaw;
  zincWing.castShadow = true;
  zincWing.receiveShadow = true;
  group.add(zincWing);

  // South facade podium base along (-439.42, 191.14) -> (-390.03, 175.51)
  const ksX1 = -439.42, ksZ1 = 191.14;
  const ksX2 = -390.03, ksZ2 = 175.51;
  const ksDx = ksX2 - ksX1, ksDz = ksZ2 - ksZ1;
  const ksLen = Math.hypot(ksDx, ksDz); // ~51.8m
  const ksYaw = Math.atan2(ksDx, ksDz);
  const ksOutX = -ksDz / ksLen; // outward south-ish normal
  const ksOutZ = ksDx / ksLen;

  // Build south podium in 4 stepped segments to hug the slope cleanly with zero gaps
  for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4;
    const segL = ksLen / 4 + 0.35;
    const px = ksX1 + ksDx * t + ksOutX * 1.1;
    const pz = ksZ1 + ksDz * t + ksOutZ * 1.1;
    const podH = 4.6 - i * 0.55; // taller on west downhill end, stepping into slope going east
    addGroundedBox(px, pz, 2.8, podH, segL, podiumBrickMat, ksYaw, 3.0);
    addGroundedBox(px, pz, 3.05, 0.22, segL + 0.1, weatheredConcreteMat, ksYaw, 0.0, podH);

    // Metal terrace railing along top of podium (visible in sv_0 & sv_60)
    const railY = getH(px, pz) + podH + 0.95;
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, segL), darkMetalMat);
    topRail.position.set(px + ksOutX * 1.32, railY, pz + ksOutZ * 1.32);
    topRail.rotation.y = ksYaw;
    group.add(topRail);

    const picketCount = 8;
    for (let p = 0; p < picketCount; p++) {
      const pt = ((p + 0.5) / picketCount - 0.5) * segL;
      const pk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), darkMetalMat);
      pk.position.set(
        px + ksOutX * 1.32 + (ksDx / ksLen) * pt,
        railY - 0.45,
        pz + ksOutZ * 1.32 + (ksDz / ksLen) * pt
      );
      group.add(pk);
    }
  }

  // Llenroc stone retaining wall along the Keeton House footpath (-423.4, 187.0 -> -391.4, 177.5)
  addPolylineStrip(
    [[-423.4, 187.0], [-407.5, 182.2], [-391.4, 177.5]],
    0.55, 1.05, 1.8, llenrocMat
  );

  // =========================================================================
  // 4. PHI KAPPA PSI — NORTH PODIUM, RETAINING WALL, ENTRY PORTICO & DRIVEWAY
  //    North face facing Mary Ann Wood Dr: (-400.07, 204.28) -> (-420.10, 213.60)
  // =========================================================================
  const pkX1 = -400.07, pkZ1 = 204.28;
  const pkX2 = -420.10, pkZ2 = 213.60;
  const pkDx = pkX2 - pkX1, pkDz = pkZ2 - pkZ1;
  const pkLen = Math.hypot(pkDx, pkDz); // ~22.1m
  const pkYaw = Math.atan2(pkDx, pkDz);
  // Outward north-northwest normal toward Mary Ann Wood Dr
  const pkOutX = -pkDz / pkLen;
  const pkOutZ = pkDx / pkLen;

  // Deep Llenroc stone foundation plinth along north & west facade so no slope gap shows (fixes sim_before_180)
  const pkMidX = (pkX1 + pkX2) * 0.5;
  const pkMidZ = (pkZ1 + pkZ2) * 0.5;
  addGroundedBox(pkMidX + pkOutX * 0.65, pkMidZ + pkOutZ * 0.65, 1.8, 1.65, pkLen + 1.2, llenrocMat, pkYaw, 3.0);
  addGroundedBox(pkMidX + pkOutX * 0.65, pkMidZ + pkOutZ * 0.65, 2.0, 0.18, pkLen + 1.4, concreteMat, pkYaw, 0.0, 1.65);

  // West wing stone foundation plinth (-420.10, 213.60 -> -414.79, 224.89)
  const pkwMidX = (-420.10 + -414.79) * 0.5;
  const pkwMidZ = (213.60 + 224.89) * 0.5;
  const pkwYaw = Math.atan2(-414.79 - (-420.10), 224.89 - 213.60);
  addGroundedBox(pkwMidX - 0.6, pkwMidZ - 0.2, 1.6, 1.8, 12.8, llenrocMat, pkwYaw, 3.0);

  // Mid-century Modernist cantilevered entry portico overhang + glass vestibule + stone steps
  const entX = pkMidX + pkOutX * 2.1;
  const entZ = pkMidZ + pkOutZ * 2.1;
  const entY = getH(entX, entZ);

  // Stone entry terrace & 4 wide concrete steps down toward Mary Ann Wood Dr
  addGroundedBox(entX, entZ, 3.4, 0.9, 5.4, concreteMat, pkYaw, 2.2);
  for (let s = 0; s < 4; s++) {
    const sx = entX + pkOutX * (1.9 + s * 0.42);
    const sz = entZ + pkOutZ * (1.9 + s * 0.42);
    addGroundedBox(sx, sz, 0.45, Math.max(0.15, 0.72 - s * 0.18), 3.6, concreteMat, pkYaw, 1.8);
  }
  // Flat cantilevered dark-wood & steel canopy roof
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 5.8), darkWoodMat);
  canopy.position.set(entX, entY + 3.7, entZ);
  canopy.rotation.y = pkYaw;
  canopy.castShadow = true;
  group.add(canopy);

  // Twin slender dark steel support columns
  for (const colOff of [-2.2, 2.2]) {
    const cx = entX + pkOutX * 1.2 + (pkDx / pkLen) * colOff;
    const cz = entZ + pkOutZ * 1.2 + (pkDz / pkLen) * colOff;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.0, 0.16), darkMetalMat);
    col.position.set(cx, entY + 2.2, cz);
    col.castShadow = true;
    group.add(col);
  }

  // Low landscaped stone planter + trimmed hedge along Phi Kappa Psi north frontage
  addPolylineStrip(
    [[-400.5, 201.8], [-410.0, 206.1], [-418.8, 210.2]],
    0.55, 0.55, 1.4, llenrocMat
  );
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    if (i === 2 || i === 3) continue; // leave opening for entry steps
    const hx = -401.0 + (-418.2 - (-401.0)) * t;
    const hz = 202.8 + (210.8 - 202.8) * t;
    addShrub(hx, hz, 0.72);
  }

  // Short paved driveway apron connecting Mary Ann Wood Dr to Phi Kappa Psi east side
  addPolylineStrip(
    [[-395.0, 195.0], [-396.5, 202.5], [-398.0, 208.0]],
    4.2, 0.08, 1.6, asphaltMat
  );

  // =========================================================================
  // 5. CAMPUS LAMPS, SIGNAGE, BENCHES, BIKE RACK, HYDRANT & PARKED CARS
  // =========================================================================
  // Dark contemporary campus pole lamps flanking the stairway (seen in sv_60 & sv_120) and Mary Ann Wood Dr
  addCampusLamp(-425.2, 190.8, 4.0, true);
  addCampusLamp(-436.5, 198.2, 4.0, false);
  addCampusLamp(-445.8, 196.6, 4.2, true);
  addCampusLamp(-446.2, 201.0, 4.2, false);
  addCampusLamp(-413.0, 191.2, 4.4, true);
  addCampusLamp(-399.5, 187.5, 4.4, false);
  addCampusLamp(-388.0, 185.2, 4.4, true);

  // Street sign: "MARY ANN WOOD DR" + yellow "DEAD END" diamond near turnaround
  if (typeof ctx.makeSignTexture === 'function') {
    const sx = -416.8, sz = 191.6;
    const sy = getH(sx, sz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.2, 6), steelPipeMat);
    pole.position.set(sx, sy + 1.3, sz);
    pole.castShadow = true;
    group.add(pole);

    const streetTex = ctx.makeSignTexture('MARY ANN WOOD DR', '#1c6b3a', '#ffffff', 512, 112);
    const streetMat = new THREE.MeshStandardMaterial({ map: streetTex, roughness: 0.45 });
    const streetBlade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 0.04), streetMat);
    streetBlade.position.set(sx, sy + 2.75, sz + 0.07);
    streetBlade.rotation.y = 0.25;
    group.add(streetBlade);

    const deadTex = ctx.makeSignTexture('DEAD END', '#e5b818', '#151515', 256, 160);
    const deadMat = new THREE.MeshStandardMaterial({ map: deadTex, roughness: 0.45 });
    const deadPlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.04), deadMat);
    deadPlate.position.set(sx, sy + 2.22, sz + 0.07);
    deadPlate.rotation.y = 0.25;
    group.add(deadPlate);

    // Phi Kappa Psi lawn plaque sign near entry
    const px = -405.8, pz = 201.2;
    const py = getH(px, pz);
    const plaqueTex = ctx.makeSignTexture('PHI KAPPA PSI · 1964', '#38251e', '#ece4d4', 512, 128);
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.48, 0.1),
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.5 })
    );
    plaque.position.set(px, py + 0.85, pz);
    plaque.rotation.y = pkYaw + Math.PI * 0.5;
    plaque.castShadow = true;
    group.add(plaque);
    for (const dxOff of [-0.6, 0.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 0.08), darkMetalMat);
      leg.position.set(px + dxOff * Math.cos(pkYaw + Math.PI * 0.5), py + 0.35, pz - dxOff * Math.sin(pkYaw + Math.PI * 0.5));
      group.add(leg);
    }
  }

  // Cornell Blue-Light Emergency Phone Pillar at top of stairway
  {
    const bx = -422.4, bz = 190.4;
    const by = getH(bx, bz);
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 2.6, 0.28),
      new THREE.MeshStandardMaterial({ color: '#264473', roughness: 0.5, metalness: 0.3 })
    );
    pillar.position.set(bx, by + 1.1, bz);
    pillar.castShadow = true;
    group.add(pillar);

    const blueGlobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#3b9eff', emissive: '#1e88ff', emissiveIntensity: 1.4, roughness: 0.2 })
    );
    blueGlobe.position.set(bx, by + 2.52, bz);
    group.add(blueGlobe);
  }

  // Park benches & trash bin along Keeton House south walkway
  for (const [bx, bz, byaw] of [[-416.5, 185.6, -0.28], [-404.5, 182.2, -0.28]]) {
    const by = getH(bx, bz);
    const bench = new THREE.Group();
    bench.position.set(bx, by, bz);
    bench.rotation.y = byaw;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.48), woodBenchMat);
    seat.position.y = 0.46;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.07), woodBenchMat);
    back.position.set(0, 0.78, -0.2);
    back.rotation.x = -0.15;
    back.castShadow = true;
    bench.add(back);
    for (const lx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.44), darkMetalMat);
      leg.position.set(lx, 0.22, 0);
      bench.add(leg);
    }
    group.add(bench);
  }

  // Red fire hydrant near turnaround curb
  {
    const hx = -410.5, hz = 199.4;
    const hy = getH(hx, hz);
    const hydMat = new THREE.MeshStandardMaterial({ color: '#b82822', roughness: 0.45, metalness: 0.35 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.78, 10), hydMat);
    body.position.set(hx, hy + 0.36, hz);
    body.castShadow = true;
    group.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), hydMat);
    cap.position.set(hx, hy + 0.76, hz);
    group.add(cap);
  }

  // Bike rack near Keeton south walkway (grounded concrete base rail + vertical hoop legs)
  {
    const rx = -419.8, rz = 187.0;
    addPolylineStrip(
      [[rx - 0.3, rz + 0.09], [rx + 3 * 0.55 + 0.3, rz - 3 * 0.16 - 0.09]],
      0.85, 0.08, 0.6, concreteMat
    );
    const legGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.65, 6);
    for (let i = 0; i < 4; i++) {
      const hx = rx + i * 0.55;
      const hz = rz - i * 0.16;
      const hy = getH(hx, hz);
      const hoopGroup = new THREE.Group();
      hoopGroup.position.set(hx, hy, hz);
      hoopGroup.rotation.y = 1.25;
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.03, 6, 12, Math.PI), steelPipeMat);
      hoop.position.y = 0.35;
      hoop.castShadow = true;
      hoopGroup.add(hoop);
      for (const lx of [-0.35, 0.35]) {
        const leg = new THREE.Mesh(legGeo, steelPipeMat);
        leg.position.set(lx, 0.025, 0);
        leg.castShadow = true;
        hoopGroup.add(leg);
      }
      group.add(hoopGroup);
    }
  }

  // Parked cars along Mary Ann Wood Dr south curb & Stewart Ave east curb (matching sv_120 & sv_180!)
  addParkedCar(-402.5, 197.8, -1.32, '#c8ccd2', true);   // Silver SUV on Mary Ann Wood Dr
  addParkedCar(-392.5, 195.2, -1.36, '#2e405c', false);  // Dark blue sedan on Mary Ann Wood Dr
  addParkedCar(-448.8, 207.5, -0.24, '#c7ccd1', true);   // Silver crossover on Stewart Ave (sv_120)
  addParkedCar(-447.2, 214.5, -0.24, '#243554', true);   // Dark blue SUV on Stewart Ave (sv_120)
  addParkedCar(-445.6, 221.2, -0.24, '#a6332e', false);  // Red sedan on Stewart Ave (sv_120/180)

  // =========================================================================
  // 6. LUSH HILLSIDE TREES & EMBANKMENT SHRUBS (sv_0 / sv_60 / sv_120)
  // =========================================================================
  // Low ornamental trees & dense green shrubs along the grassy slope west/south of Keeton House (sv_0, sv_60)
  const keetonSlopeShrubs = [
    [-443.5, 193.5, 1.35], [-439.8, 194.0, 1.5], [-435.5, 192.6, 1.4],
    [-431.2, 191.5, 1.3],  [-427.8, 190.2, 1.2], [-446.5, 187.2, 1.45],
    [-447.5, 181.5, 1.4],  [-446.8, 175.0, 1.5], [-434.5, 190.8, 1.25],
  ];
  for (const [x, z, s] of keetonSlopeShrubs) addShrub(x, z, s);

  const keetonSlopeTrees = [
    [-445.2, 191.8, 0.95, false],
    [-438.0, 192.8, 0.9, false],
    [-446.5, 184.0, 1.0, false],
    [-430.5, 188.8, 0.85, false],
    [-411.0, 184.2, 0.95, true],
    [-396.5, 180.5, 1.0, true],
  ];
  for (const [x, z, s, tall] of keetonSlopeTrees) addTree(x, z, s, tall);

  // Dense mature deciduous woodland cloaking the hillside south of the stairway & west of Phi Kappa Psi (sv_60, sv_120)
  const southHillsideTrees = [
    [-426.5, 198.8, 1.15, true],
    [-432.0, 200.5, 1.25, true],
    [-438.5, 202.2, 1.2, true],
    [-443.5, 204.0, 1.1, true],
    [-423.5, 204.5, 1.15, true],
    [-429.5, 207.0, 1.3, true],
    [-436.0, 209.5, 1.25, true],
    [-442.0, 212.5, 1.2, true],
    [-426.0, 214.5, 1.2, true],
    [-433.5, 218.0, 1.3, true],
    [-439.5, 221.0, 1.15, true],
    [-422.5, 221.5, 1.05, true],
    [-412.5, 202.8, 0.85, false],
    [-388.5, 198.5, 1.05, true],
    [-382.0, 184.0, 1.05, true],
  ];
  for (const [x, z, s, tall] of southHillsideTrees) addTree(x, z, s, tall);

  // Understory shrubs along the south side of the stairway
  for (const [x, z, s] of [
    [-428.0, 196.8, 1.1], [-434.5, 198.4, 1.2], [-441.0, 200.4, 1.15],
    [-421.8, 201.5, 1.0], [-425.0, 209.0, 1.2],
  ]) {
    addShrub(x, z, s);
  }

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
        diffuserMat.emissiveIntensity += (glowTarget - diffuserMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
