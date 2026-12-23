import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Kappa Alpha Theta Sorority': {
    wallColor: '#ddd5be',
    trimColor: '#f1ede2',
    roofColor: '#5c463c',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    hasDormers: false,
    hasPortico: false,
  },
  'Pi Kappa Alpha': {
    wallColor: '#7a3f34',
    trimColor: '#dfd7c6',
    roofColor: '#3a3d44',
    roofStyle: 'gothic_steep',
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: false,
  },
};

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_026';
  const getH = (x, z) => ctx.getHeight(x, z);

  // Shared materials
  const matCurb = new THREE.MeshStandardMaterial({ color: 0xb7b4ac, roughness: 0.88 });
  const matSidewalk = new THREE.MeshStandardMaterial({ color: 0xc2bfb7, roughness: 0.92 });
  const matPathAsphalt = new THREE.MeshStandardMaterial({ color: 0x56595e, roughness: 0.94 });
  const matStoneDark = new THREE.MeshStandardMaterial({ color: 0x676258, roughness: 0.95 });
  const matStoneMid = new THREE.MeshStandardMaterial({ color: 0x7c7568, roughness: 0.94 });
  const matStoneCap = new THREE.MeshStandardMaterial({ color: 0x8d8577, roughness: 0.9 });
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0x8b8a84, roughness: 0.93 });
  const matMulch = new THREE.MeshStandardMaterial({ color: 0x4a3829, roughness: 0.98 });
  const matLawn = new THREE.MeshStandardMaterial({ color: 0x5c8c38, roughness: 0.95 });
  const matYellowStripe = new THREE.MeshStandardMaterial({ color: 0xd9a832, roughness: 0.85 });
  const matWhiteStripe = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.85 });
  const matWoodPole = new THREE.MeshStandardMaterial({ color: 0x5a4635, roughness: 0.92 });
  const matBarkDark = new THREE.MeshStandardMaterial({ color: 0x453528, roughness: 0.96 });
  const matBarkLight = new THREE.MeshStandardMaterial({ color: 0x5e4c3b, roughness: 0.95 });
  const matWire = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.7 });
  const matMetalDark = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.55, metalness: 0.5 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x273642, roughness: 0.22, metalness: 0.45 });
  const matTire = new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.9 });
  const matChrome = new THREE.MeshStandardMaterial({ color: 0xd0d4da, roughness: 0.3, metalness: 0.75 });
  const matCreamTrim = new THREE.MeshStandardMaterial({ color: 0xeee9dc, roughness: 0.78 });
  const matFoundationStone = new THREE.MeshStandardMaterial({ color: 0x59534c, roughness: 0.94 });
  const matBrickChimney = new THREE.MeshStandardMaterial({ color: 0x763e34, roughness: 0.9 });
  const matTudorStucco = new THREE.MeshStandardMaterial({ color: 0xe0d8c6, roughness: 0.88 });
  const matTudorTimber = new THREE.MeshStandardMaterial({ color: 0x433024, roughness: 0.9 });

  const leafPalette = [
    new THREE.MeshStandardMaterial({ color: 0x4c7e2c, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x5c9134, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x3b6724, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x6aa13d, roughness: 0.86 }),
  ];
  const pinePalette = [
    new THREE.MeshStandardMaterial({ color: 0x2e4e2a, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0x385c31, roughness: 0.92 }),
  ];
  const hedgePalette = [
    new THREE.MeshStandardMaterial({ color: 0x3d6e23, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0x4c822c, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x2f5a1b, roughness: 0.94 }),
  ];

  // Deterministic pseudo-random helper so geometry is reproducible
  let seed = 26026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // South Avenue centerline interpolation helper (x in [-380.6, -310])
  // Polyline: (-380.6, 346.4) -> (-374.0, 348.4) -> (-356.4, 351.0) -> (-342.5, 353.1) -> (-318.6, 357.5) -> (-302.0, 360.5)
  const southAvePts = [
    [-380.6, 346.4],
    [-374.0, 348.4],
    [-356.4, 351.0],
    [-342.5, 353.1],
    [-318.6, 357.5],
    [-302.0, 360.5],
  ];

  function southAveAtX(x) {
    for (let i = 0; i < southAvePts.length - 1; i++) {
      const [x0, z0] = southAvePts[i];
      const [x1, z1] = southAvePts[i + 1];
      if (x <= x1 || i === southAvePts.length - 2) {
        const t = Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
        const z = z0 + (z1 - z0) * t;
        const dx = x1 - x0;
        const dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        return {
          x,
          z,
          tx: dx / len,
          tz: dz / len,
          nx: dz / len, // North normal (pointing to -z / slightly +x)
          nz: -dx / len,
          yaw: Math.atan2(dx, dz),
        };
      }
    }
    return { x, z: 353.1, tx: 0.985, tz: 0.17, nx: 0.17, nz: -0.985, yaw: 1.4 };
  }

  // Helper: place a segmented ribbon/wall along a 2D polyline, sunk into terrain
  function addSegmentedStrip(pts, width, heightAbove, sinkDepth, mat) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[i + 1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      const cx = (x0 + x1) * 0.5;
      const cz = (z0 + z1) * 0.5;
      const y0 = getH(x0, z0);
      const y1 = getH(x1, z1);
      const yMid = (y0 + y1) * 0.5;
      const totalH = heightAbove + sinkDepth;

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, len + 0.08), mat);
      mesh.position.set(cx, yMid + heightAbove - totalH * 0.5, cz);
      mesh.rotation.y = Math.atan2(dx, dz);
      mesh.castShadow = heightAbove > 0.25;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  // Helper: dry-stacked Llenroc bluestone retaining wall (layered stone courses + capstones)
  function addStoneWallSegment(xStart, xEnd, offsetNorth = 6.25, wallH = 0.95) {
    const steps = Math.max(2, Math.round(Math.abs(xEnd - xStart) / 2.2));
    for (let i = 0; i < steps; i++) {
      const xa = xStart + ((xEnd - xStart) * i) / steps;
      const xb = xStart + ((xEnd - xStart) * (i + 1)) / steps;
      const a = southAveAtX(xa);
      const b = southAveAtX(xb);
      const ax = a.x + a.nx * offsetNorth;
      const az = a.z + a.nz * offsetNorth;
      const bx = b.x + b.nx * offsetNorth;
      const bz = b.z + b.nz * offsetNorth;
      const dx = bx - ax;
      const dz = bz - az;
      const len = Math.hypot(dx, dz);
      const cx = (ax + bx) * 0.5;
      const cz = (az + bz) * 0.5;
      const groundY = Math.min(getH(ax, az), getH(bx, bz), getH(cx, cz));
      const topY = (getH(ax, az) + getH(bx, bz)) * 0.5 + wallH;
      const yaw = Math.atan2(dx, dz);

      // Deep foundation core sunk 1.8m into slope
      const sink = 1.8;
      const coreH = Math.max(0.5, topY - (groundY - sink));
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, coreH, len + 0.06),
        i % 2 === 0 ? matStoneDark : matStoneMid
      );
      core.position.set(cx, groundY - sink + coreH * 0.5, cz);
      core.rotation.y = yaw;
      core.castShadow = true;
      core.receiveShadow = true;
      group.add(core);

      // Layered dry-stone relief slabs on front face
      for (let c = 0; c < 3; c++) {
        const courseY = topY - 0.18 - c * 0.27;
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(0.64 + (rand() - 0.5) * 0.06, 0.16, len * 0.94),
          (i + c) % 2 === 0 ? matStoneMid : matStoneDark
        );
        slab.position.set(cx, courseY, cz);
        slab.rotation.y = yaw;
        slab.castShadow = true;
        slab.receiveShadow = true;
        group.add(slab);
      }

      // Flat Llenroc capstone slab
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.11, len + 0.04),
        matStoneCap
      );
      cap.position.set(cx, topY + 0.04, cz);
      cap.rotation.y = yaw;
      cap.castShadow = true;
      cap.receiveShadow = true;
      group.add(cap);
    }
  }

  // Helper: realistic multi-cluster deciduous tree
  function addDeciduousTree(x, z, scale = 1.0, multiStem = false, shadeIdx = 0) {
    const y = getH(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = 4.2 * scale;
    const trunkR = 0.22 * scale;

    if (multiStem) {
      for (let s = 0; s < 3; s++) {
        const ang = (s * Math.PI * 2) / 3 + rand() * 0.5;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(trunkR * 0.52, trunkR * 0.85, trunkH + 1.5, 7),
          matBarkLight
        );
        stem.position.set(Math.cos(ang) * 0.35 * scale, (trunkH - 1.5) * 0.5, Math.sin(ang) * 0.35 * scale);
        stem.rotation.z = Math.cos(ang) * 0.14;
        stem.rotation.x = Math.sin(ang) * 0.14;
        stem.castShadow = true;
        tree.add(stem);
      }
    } else {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(trunkR * 0.68, trunkR * 1.15, trunkH + 1.8, 8),
        matBarkDark
      );
      trunk.position.y = (trunkH - 1.8) * 0.5;
      trunk.castShadow = true;
      tree.add(trunk);

      // Major diverging boughs for large trees
      if (scale >= 1.25) {
        for (let b = 0; b < 3; b++) {
          const bang = b * 2.1 + 0.4;
          const bough = new THREE.Mesh(
            new THREE.CylinderGeometry(trunkR * 0.28, trunkR * 0.52, 3.2 * scale, 6),
            matBarkDark
          );
          bough.position.set(Math.cos(bang) * 0.9 * scale, trunkH * 0.86, Math.sin(bang) * 0.9 * scale);
          bough.rotation.z = -Math.cos(bang) * 0.55;
          bough.rotation.x = Math.sin(bang) * 0.55;
          bough.castShadow = true;
          tree.add(bough);
        }
      }
    }

    // Layered organic foliage clusters
    const clusters = [
      [0, trunkH + 1.8 * scale, 0, 2.7 * scale],
      [1.45 * scale, trunkH + 1.1 * scale, 0.9 * scale, 2.0 * scale],
      [-1.5 * scale, trunkH + 1.25 * scale, 0.7 * scale, 2.1 * scale],
      [0.4 * scale, trunkH + 1.0 * scale, -1.55 * scale, 2.05 * scale],
      [-0.8 * scale, trunkH + 2.5 * scale, -0.7 * scale, 1.9 * scale],
      [1.1 * scale, trunkH + 2.3 * scale, -0.6 * scale, 1.75 * scale],
    ];
    clusters.forEach(([cx, cy, cz, r], idx) => {
      const mat = leafPalette[(shadeIdx + idx) % leafPalette.length];
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      puff.position.set(cx, cy, cz);
      puff.scale.set(1.08, 0.82, 1.05);
      puff.rotation.set(rand(), rand(), rand());
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    });

    group.add(tree);
  }

  // Helper: tall evergreen pine tree
  function addPineTree(x, z, scale = 1.0) {
    const y = getH(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 8.5 * scale, 7),
      matBarkDark
    );
    trunk.position.y = 3.2 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    for (let t = 0; t < 4; t++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry((2.9 - t * 0.5) * scale, (3.6 - t * 0.3) * scale, 8),
        pinePalette[t % pinePalette.length]
      );
      cone.position.y = (3.4 + t * 2.1) * scale;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
    group.add(tree);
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

  // Helper: parked vehicle (sedan, minivan, suv, pickup)
  function addVehicle(x, z, yaw, type = 'sedan', bodyHex = 0x9aa0a6) {
    const car = new THREE.Group();

    const matBody = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.36, metalness: 0.35 });
    const dims =
      type === 'pickup'
        ? { w: 1.92, len: 5.15, lowerH: 0.78, cabLen: 2.1, cabZ: 0.45, cabH: 0.72 }
        : type === 'minivan'
          ? { w: 1.92, len: 4.9, lowerH: 0.76, cabLen: 3.3, cabZ: -0.2, cabH: 0.76 }
          : type === 'suv'
            ? { w: 1.88, len: 4.55, lowerH: 0.74, cabLen: 2.65, cabZ: -0.25, cabH: 0.68 }
            : { w: 1.8, len: 4.45, lowerH: 0.62, cabLen: 2.15, cabZ: -0.15, cabH: 0.56 };

    seatVehicle(car, x, z, yaw, dims.w * 0.46, dims.len * 0.31, -dims.len * 0.31);

    // Lower body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(dims.w, dims.lowerH, dims.len), matBody);
    lower.position.y = 0.36 + dims.lowerH * 0.5;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    // Cabin / greenhouse
    const cab = new THREE.Mesh(new THREE.BoxGeometry(dims.w * 0.88, dims.cabH, dims.cabLen), matBody);
    cab.position.set(0, 0.36 + dims.lowerH + dims.cabH * 0.45, dims.cabZ);
    cab.castShadow = true;
    car.add(cab);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(dims.w * 0.9, dims.cabH * 0.68, dims.cabLen * 0.86),
      matGlass
    );
    glass.position.set(0, 0.36 + dims.lowerH + dims.cabH * 0.48, dims.cabZ);
    car.add(glass);

    // Pickup dark bed liner
    if (type === 'pickup') {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(dims.w * 0.84, 0.14, 1.75), matTire);
      bed.position.set(0, 0.36 + dims.lowerH + 0.02, -1.52);
      car.add(bed);
    }

    // Grille & headlights
    const grille = new THREE.Mesh(new THREE.BoxGeometry(dims.w * 0.52, 0.32, 0.06), matMetalDark);
    grille.position.set(0, 0.36 + dims.lowerH * 0.46, dims.len * 0.5 + 0.01);
    car.add(grille);

    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), matChrome);
      hl.position.set(sx * dims.w * 0.34, 0.36 + dims.lowerH * 0.58, dims.len * 0.5 + 0.01);
      car.add(hl);
      const tl = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.16, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x9e1b1b, roughness: 0.4 })
      );
      tl.position.set(sx * dims.w * 0.34, 0.36 + dims.lowerH * 0.58, -dims.len * 0.5 - 0.01);
      car.add(tl);
    }

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const wheel = new THREE.Mesh(wheelGeo, matTire);
        wheel.position.set(sx * (dims.w * 0.46), 0.35, sz * (dims.len * 0.31));
        wheel.castShadow = true;
        car.add(wheel);
      }
    }

    group.add(car);
  }

  // Helper: wooden utility pole with crossarm and insulators
  function addUtilityPole(x, z, yaw = 0) {
    const y = getH(x, z);
    const poleH = 10.6;
    const poleGroup = new THREE.Group();
    poleGroup.position.set(x, y, z);
    poleGroup.rotation.y = yaw;

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.17, poleH + 1.8, 8),
      matWoodPole
    );
    shaft.position.y = (poleH - 1.8) * 0.5;
    shaft.castShadow = true;
    poleGroup.add(shaft);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.14), matWoodPole);
    arm.position.y = poleH - 0.5;
    arm.castShadow = true;
    poleGroup.add(arm);

    for (const ox of [-0.95, -0.35, 0.35, 0.95]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.16, 6), matMetalDark);
      ins.position.set(ox, poleH - 0.36, 0);
      poleGroup.add(ins);
    }

    group.add(poleGroup);
    return new THREE.Vector3(x, y + poleH - 0.35, z);
  }

  // Helper: sagging overhead cable between two world points
  function addWireSpan(p1, p2, sag = 0.55) {
    const mid = p1.clone().lerp(p2, 0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.024, 5, false), matWire);
    group.add(tube);
  }

  // =========================================================================
  // 1. NORTH SIDE OF SOUTH AVENUE: GRANITE CURB, SIDEWALK, LLENROC STONE WALL
  // =========================================================================
  const northCurbPts = [];
  const northWalkPts = [];
  for (let x = -376; x <= -306; x += 4) {
    const s = southAveAtX(x);
    northCurbPts.push([s.x + s.nx * 3.75, s.z + s.nz * 3.75]);
    northWalkPts.push([s.x + s.nx * 4.95, s.z + s.nz * 4.95]);
  }
  addSegmentedStrip(northCurbPts, 0.24, 0.17, 0.45, matCurb);
  addSegmentedStrip(northWalkPts, 2.15, 0.06, 0.5, matSidewalk);

  // Continuous dry-stacked Llenroc stone retaining wall with pedestrian path gap around x = -341.8
  addStoneWallSegment(-375.5, -343.1, 6.25, 0.92);
  addStoneWallSegment(-340.2, -306.5, 6.25, 0.96);

  // Asphalt footpath entering through the stone wall opening and climbing north-northeast
  const hillsidePathPts = [
    [-341.7, 348.2],
    [-341.5, 345.2],
    [-340.8, 341.5],
    [-339.6, 337.2],
    [-338.1, 332.5],
    [-336.4, 327.5],
    [-334.6, 322.5],
  ];
  addSegmentedStrip(hillsidePathPts, 2.05, 0.05, 0.55, matPathAsphalt);

  // Mature deciduous trees & hillside grove on north lawn
  addDeciduousTree(-350.8, 338.8, 1.18, true, 1);  // Spreading bright-green multi-stem tree NW
  addDeciduousTree(-344.2, 340.5, 1.05, true, 0);  // Left of footpath entry
  addDeciduousTree(-342.4, 341.8, 0.92, false, 3); // Paired tree right by footpath
  addDeciduousTree(-328.5, 346.8, 1.52, false, 2); // Hero giant oak right behind stone wall (60°/120°)
  addDeciduousTree(-334.5, 338.2, 1.18, false, 0); // Northeast lawn tree
  addDeciduousTree(-322.5, 342.5, 1.24, false, 1); // East grove behind wall
  addDeciduousTree(-314.8, 345.0, 1.15, false, 2); // Further east along wall
  addDeciduousTree(-337.5, 330.0, 1.12, false, 0); // Upper slope east of path
  addDeciduousTree(-358.2, 336.0, 1.08, false, 1); // Northwest slope tree

  // Low shrubs tucked near the stone wall east of footpath
  for (const [sx, sz, sr] of [
    [-338.5, 344.8, 0.85],
    [-325.2, 347.5, 0.95],
    [-320.0, 349.0, 0.9],
  ]) {
    const sy = getH(sx, sz);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(sr, 1), hedgePalette[0]);
    bush.position.set(sx, sy + sr * 0.45, sz);
    bush.scale.set(1.3, 0.78, 1.1);
    bush.castShadow = true;
    group.add(bush);
  }

  // Cornell campus lamppost along upper NW slope path (seen left side of 0° Street View)
  {
    const lx = -360.8;
    const lz = 337.5;
    const ly = getH(lx, lz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 4.6, 8), matMetalDark);
    post.position.set(lx, ly + 1.8, lz);
    post.castShadow = true;
    group.add(post);
    const globeMat = new THREE.MeshStandardMaterial({
      color: 0xf6f0dc,
      emissive: 0xffd28a,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    });
    const warmHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffcf87,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), globeMat);
    globe.position.set(lx, ly + 4.15, lz);
    group.add(globe);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), warmHaloMat);
    halo.position.set(lx, ly + 4.15, lz);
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
          globeMat.emissiveIntensity += (glowTarget - globeMat.emissiveIntensity) * blend;
        },
      });
    }
  }

  // Parallel-parked cars along the north curb of South Ave east of our point (seen in 60° & 120°)
  const northParked = [
    { x: -329.5, type: 'minivan', color: 0x9b998e },
    { x: -323.3, type: 'sedan', color: 0xb0a96b },
    { x: -317.2, type: 'sedan', color: 0xb7bcc2 },
    { x: -311.2, type: 'sedan', color: 0x767d85 },
  ];
  for (const c of northParked) {
    const s = southAveAtX(c.x);
    // Sit neatly right next to the north curb (offset ~3.55m north)
    addVehicle(s.x + s.nx * 3.55, s.z + s.nz * 3.55, s.yaw, c.type, c.color);
  }

  // =========================================================================
  // 2. SOUTH SIDE WEST OF DRIVEWAY: KAPPA ALPHA THETA FRONTAGE & TALL HEDGE
  // =========================================================================
  // Curved granite curb wrapping South Ave south edge into west edge of driveway
  const swCurbPts = [];
  for (let x = -372; x <= -348; x += 4) {
    const s = southAveAtX(x);
    swCurbPts.push([s.x - s.nx * 3.75, s.z - s.nz * 3.75]);
  }
  swCurbPts.push([-346.6, 356.7], [-345.8, 358.2], [-345.4, 360.8], [-345.1, 366.5], [-344.8, 373.0]);
  addSegmentedStrip(swCurbPts, 0.24, 0.17, 0.45, matCurb);

  // Subtle yellow curb stripe along SW corner parking zone
  const yellowCurbPts = [
    [-359.5, 354.5],
    [-353.5, 355.4],
    [-348.2, 356.3],
    [-346.6, 357.1],
  ];
  addSegmentedStrip(yellowCurbPts, 0.16, 0.04, 0.25, matYellowStripe);

  // Silver Toyota Tacoma pickup truck parallel-parked along south curb (240° & 300° Street View)
  {
    const s = southAveAtX(-354.5);
    addVehicle(s.x - s.nx * 3.55, s.z - s.nz * 3.55, s.yaw + Math.PI, 'pickup', 0xa6adb5);
  }

  // Tall manicured privet hedge along north yard of Kappa Alpha Theta (180° & 240° Street View)
  const hedgeStart = [-366.0, 357.9];
  const hedgeEnd = [-346.8, 361.9];
  const hedgeSegs = 16;
  for (let i = 0; i <= hedgeSegs; i++) {
    const t = i / hedgeSegs;
    const hx = hedgeStart[0] + (hedgeEnd[0] - hedgeStart[0]) * t;
    const hz = hedgeStart[1] + (hedgeEnd[1] - hedgeStart[1]) * t;
    const hy = getH(hx, hz);
    const hedgeYaw = Math.atan2(hedgeEnd[0] - hedgeStart[0], hedgeEnd[1] - hedgeStart[1]);

    // Dense rectangular-rounded hedge core sunk 1.5m
    const coreH = 2.25 + 1.5;
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, coreH, 1.45),
      hedgePalette[i % 2]
    );
    core.position.set(hx, hy + 2.25 - coreH * 0.5, hz);
    core.rotation.y = hedgeYaw;
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    // Organic leafy crown lumps along top & front face
    for (let k = 0; k < 2; k++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.78 + rand() * 0.18, 1),
        hedgePalette[(i + k) % hedgePalette.length]
      );
      puff.position.set(
        hx + (rand() - 0.5) * 0.45,
        hy + 1.65 + k * 0.52 + (rand() - 0.5) * 0.15,
        hz + (rand() - 0.5) * 0.45
      );
      puff.scale.set(1.15, 0.88, 1.15);
      puff.castShadow = true;
      puff.receiveShadow = true;
      group.add(puff);
    }
  }

  // Concrete crosswalk / apron across driveway entrance & black metal post
  {
    const ax = -342.1;
    const az = 367.2;
    const ay = getH(ax, az);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.4, 2.0), matSidewalk);
    apron.position.set(ax, ay + 0.08, az);
    apron.receiveShadow = true;
    group.add(apron);

    const postX = -345.5;
    const postZ = 366.8;
    const postY = getH(postX, postZ);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), matMetalDark);
    bollard.position.set(postX, postY + 0.85, postZ);
    bollard.castShadow = true;
    group.add(bollard);
  }

  // Kappa Alpha Theta Sorority grounded classical north terrace / balustrade & stone basement podium
  // Building footprint: x=[-365.7, -343.6], z=[372.5, 392.5]
  {
    const baseY = getH(-354.5, 372.5);
    // Rusticated dark stone basement podium along north & east corner
    const podium = new THREE.Mesh(new THREE.BoxGeometry(22.6, 4.4, 3.2), matFoundationStone);
    podium.position.set(-354.6, baseY + 0.1, 373.4);
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    // Classical north porch / balustraded terrace (visible above hedge in 180° & 240°)
    const terraceW = 10.6;
    const terraceD = 3.2;
    const deckY = baseY + 3.6;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(terraceW, 0.38, terraceD), matCreamTrim);
    deck.position.set(-354.8, deckY, 371.4);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    // Porch columns grounding terrace into slope
    for (const cx of [-359.6, -356.4, -353.2, -350.0]) {
      const cy = getH(cx, 370.1);
      const colH = deckY - (cy - 1.5);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, colH, 10), matCreamTrim);
      col.position.set(cx, cy - 1.5 + colH * 0.5, 370.1);
      col.castShadow = true;
      group.add(col);
    }

    // White classical balustrade railing on top of the terrace
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(terraceW, 0.14, 0.22), matCreamTrim);
    railTop.position.set(-354.8, deckY + 1.05, 369.95);
    railTop.castShadow = true;
    group.add(railTop);
    for (let bx = -359.8; bx <= -349.8; bx += 0.65) {
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.9, 6), matCreamTrim);
      baluster.position.set(bx, deckY + 0.58, 369.95);
      group.add(baluster);
    }
    // Corner balustrade piers
    for (const px of [-359.95, -349.65]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.18, 0.42), matCreamTrim);
      pier.position.set(px, deckY + 0.62, 369.95);
      pier.castShadow = true;
      group.add(pier);
    }

    // Ornamental tree & corner shrubs in Kappa Alpha Theta yard
    addDeciduousTree(-349.5, 366.8, 0.88, true, 3);
    const cornerBush = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), hedgePalette[1]);
    cornerBush.position.set(-344.2, getH(-344.2, 370.5) + 0.7, 370.5);
    cornerBush.scale.set(1.2, 0.9, 1.2);
    cornerBush.castShadow = true;
    group.add(cornerBush);
  }

  // Tall evergreen pine trees behind the west end of the hedge (240° & 300° Street View)
  addPineTree(-368.5, 361.5, 1.35);
  addPineTree(-372.0, 367.5, 1.25);
  addDeciduousTree(-366.5, 369.5, 1.05, false, 0);

  // =========================================================================
  // 3. SOUTH SIDE EAST OF DRIVEWAY: CORNER ISLAND, RETAINING WALL & PI KAPPA ALPHA
  // =========================================================================
  // Rounded curbed grassy corner island between South Ave & driveway (60° & 120° Street View)
  {
    const islandCurbPts = [
      [-337.2, 365.4],
      [-335.5, 362.5],
      [-332.8, 360.2],
      [-328.5, 359.3],
      [-323.5, 360.0],
      [-319.5, 361.2],
      [-321.5, 363.8],
      [-327.0, 365.0],
      [-333.5, 365.8],
      [-337.2, 365.4],
    ];
    addSegmentedStrip(islandCurbPts, 0.22, 0.16, 0.45, matCurb);

    // Grassy pad inside island
    const ix = -328.0;
    const iz = 362.5;
    const iy = getH(ix, iz);
    const turf = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.1, 0.45, 14), matLawn);
    turf.position.set(ix, iy - 0.12, iz);
    turf.scale.set(1.26, 1.0, 0.48);
    turf.rotation.y = -0.18;
    turf.receiveShadow = true;
    group.add(turf);

    // Diagonal concrete sidewalk cutting across the corner island
    addSegmentedStrip(
      [
        [-334.2, 365.5],
        [-329.0, 363.4],
        [-322.5, 361.6],
      ],
      1.65,
      0.08,
      0.4,
      matSidewalk
    );

    // Mulched bed & ornamental tree on west tip of corner island
    const mx = -332.8;
    const mz = 363.4;
    const mulch = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 0.35, 10), matMulch);
    mulch.position.set(mx, getH(mx, mz) - 0.08, mz);
    mulch.scale.set(1.25, 1.0, 0.85);
    group.add(mulch);
    addDeciduousTree(-332.6, 363.5, 0.78, true, 0);
  }

  // Weathered concrete retaining wall & dense hillside shrubs east of driveway parking bay (120° & 180°)
  const eastWallPts = [
    [-329.5, 367.5],
    [-328.5, 372.5],
    [-327.5, 377.5],
    [-326.5, 382.5],
  ];
  addSegmentedStrip(eastWallPts, 0.42, 1.25, 2.0, matConcrete);

  for (const [bx, bz, br] of [
    [-327.2, 369.5, 1.4],
    [-326.5, 373.5, 1.55],
    [-325.8, 377.5, 1.45],
    [-324.8, 381.0, 1.35],
    [-320.5, 366.8, 1.3],
    [-315.5, 368.0, 1.4],
  ]) {
    const by = getH(bx, bz);
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), hedgePalette[Math.floor(rand() * 3)]);
    shrub.position.set(bx, by + br * 0.65, bz);
    shrub.scale.set(1.25, 0.9, 1.25);
    shrub.castShadow = true;
    shrub.receiveShadow = true;
    group.add(shrub);
  }

  // Trees framing Pi Kappa Alpha on east side of driveway
  addDeciduousTree(-329.5, 386.5, 1.15, false, 2);
  addDeciduousTree(-322.0, 373.5, 1.1, false, 1);

  // Dark gray SUV parked in driveway parking bay (120° & 180° Street View)
  addVehicle(-332.5, 376.8, 1.45, 'suv', 0x3b4047);

  // Dark pickup truck parked on south curb east of island (60° & 120° Street View)
  {
    const s = southAveAtX(-314.5);
    addVehicle(s.x - s.nx * 3.55, s.z - s.nz * 3.55, s.yaw, 'pickup', 0x26282c);
  }

  // Pi Kappa Alpha rooftop brick chimneys
  // Footprint: x=[-322.0, -302.2], z=[381.6, 399.0], h=16.7
  {
    const pkaBaseY = getH(-312.5, 388.5);
    for (const [cx, cz, ch] of [
      [-316.5, 386.5, 21.2],
      [-308.5, 391.5, 20.6],
    ]) {
      const chim = new THREE.Mesh(new THREE.BoxGeometry(1.1, ch, 1.1), matBrickChimney);
      chim.position.set(cx, pkaBaseY + ch * 0.5 - 1.5, cz);
      chim.castShadow = true;
      group.add(chim);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.24, 1.32), matCreamTrim);
      cap.position.set(cx, pkaBaseY + ch - 1.45, cz);
      group.add(cap);
    }
  }

  // =========================================================================
  // 4. UTILITY POLES, OVERHEAD WIRES & WEST INTERSECTION SIGNAGE
  // =========================================================================
  const poleWest = addUtilityPole(-363.2, 355.6, 0.16);
  const poleEast = addUtilityPole(-320.2, 364.2, 0.18);

  // 3 parallel overhead power lines spanning along South Ave
  for (const offset of [-0.75, 0.0, 0.75]) {
    const p1 = poleWest.clone().add(new THREE.Vector3(0, 0, offset));
    const p2 = poleEast.clone().add(new THREE.Vector3(0, 0, offset));
    addWireSpan(p1, p2, 0.62);
  }

  // Stewart Ave / South Ave western crosswalk stripes & Stop sign (~34m west of point)
  {
    const s = southAveAtX(-375.5);
    for (let k = -2; k <= 2; k++) {
      const sx = s.x + s.nx * (k * 1.15);
      const sz = s.z + s.nz * (k * 1.15);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 2.2), matWhiteStripe);
      stripe.position.set(sx, getH(sx, sz) + 0.31, sz);
      stripe.rotation.y = s.yaw;
      group.add(stripe);
    }

    // Octagonal red Stop sign at SW corner of South Ave & Stewart Ave
    const sx = -376.8;
    const sz = 353.2;
    const sy = getH(sx, sz);
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 6), matMetalDark);
    signPost.position.set(sx, sy + 1.1, sz);
    group.add(signPost);

    const stopOct = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.04, 8),
      new THREE.MeshStandardMaterial({ color: 0xb81d18, roughness: 0.55 })
    );
    stopOct.rotation.z = Math.PI / 2;
    stopOct.rotation.y = 0.2;
    stopOct.position.set(sx, sy + 2.35, sz);
    stopOct.castShadow = true;
    group.add(stopOct);
  }

  return { group };
}
