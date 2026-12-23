import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Phi Gamma Delta Fraternity': {
    wallColor: '#d5cec0',
    trimColor: '#4a3e35',
    roofColor: '#868c94',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    hasDormers: true,
    hasPortico: false,
    stories: 3,
  },
  'Sigma Alpha Epsilon Fraternity': {
    wallColor: '#bcb4a4',
    trimColor: '#43382f',
    roofColor: '#396a50',
    roofStyle: 'gothic_steep',
    windowStyle: 'brick_punched',
    hasDormers: true,
    stories: 3,
  },
  'Goat House': {
    wallColor: '#c9af7d',
    trimColor: '#e2dccb',
    roofColor: '#6aa495',
    roofStyle: 'gothic_steep',
    windowStyle: 'windowless',
  },
};

// McGraw Place centerline segments within ~40m of (-421.7, -370.7)
const MCGRAW_CENTERLINE = [
  [-456.0, -365.8],
  [-440.0, -368.1],
  [-421.7, -370.7],
  [-408.4, -370.8],
  [-397.2, -368.1],
  [-387.0, -361.7],
];

function sampleRoadPoint(xTarget) {
  for (let i = 0; i < MCGRAW_CENTERLINE.length - 1; i++) {
    const [x0, z0] = MCGRAW_CENTERLINE[i];
    const [x1, z1] = MCGRAW_CENTERLINE[i + 1];
    if ((xTarget >= x0 && xTarget <= x1) || (xTarget <= x0 && xTarget >= x1)) {
      const t = (xTarget - x0) / (x1 - x0 || 1);
      const z = z0 + t * (z1 - z0);
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      // Right-hand normal pointing south (+z) when heading east (+x)
      return { x: xTarget, z, tx: dx / len, tz: dz / len, nx: -dz / len, nz: dx / len };
    }
  }
  return { x: xTarget, z: -370.7, tx: 1, tz: 0, nx: 0, nz: 1 };
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_010_mcgraw_place';

  const getH = (x, z) => (typeof ctx?.getHeight === 'function' ? ctx.getHeight(x, z) : 0);

  // Shared materials
  const mats = {
    llenroc: new THREE.MeshStandardMaterial({ color: 0x7b7870, roughness: 0.92, metalness: 0.04 }),
    limestone: new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.86, metalness: 0.03 }),
    stucco: new THREE.MeshStandardMaterial({ color: 0xd6cfc0, roughness: 0.88, metalness: 0.02 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x46392f, roughness: 0.82, metalness: 0.05 }),
    slate: new THREE.MeshStandardMaterial({ color: 0x7f868f, roughness: 0.78, metalness: 0.08 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xb7b4ab, roughness: 0.9, metalness: 0.02 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.94, metalness: 0.03 }),
    stripe: new THREE.MeshStandardMaterial({ color: 0xe9e7df, roughness: 0.7 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.48, metalness: 0.72 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x8e959c, roughness: 0.4, metalness: 0.75 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x7a5638, roughness: 0.85, metalness: 0.04 }),
    doorOak: new THREE.MeshStandardMaterial({ color: 0x4f3220, roughness: 0.75, metalness: 0.06 }),
    glassDark: new THREE.MeshStandardMaterial({ color: 0x25323d, roughness: 0.18, metalness: 0.65 }),
    hydrantRed: new THREE.MeshStandardMaterial({ color: 0xb92522, roughness: 0.45, metalness: 0.3 }),
    bark: new THREE.MeshStandardMaterial({ color: 0x4e3c2d, roughness: 0.94 }),
    pineBark: new THREE.MeshStandardMaterial({ color: 0x423025, roughness: 0.95 }),
    foliage1: new THREE.MeshStandardMaterial({ color: 0x3d6b35, roughness: 0.88 }),
    foliage2: new THREE.MeshStandardMaterial({ color: 0x4b7c3c, roughness: 0.88 }),
    foliage3: new THREE.MeshStandardMaterial({ color: 0x2f5a2d, roughness: 0.9 }),
    pineNeedle: new THREE.MeshStandardMaterial({ color: 0x274c33, roughness: 0.9 }),
    shrub: new THREE.MeshStandardMaterial({ color: 0x376430, roughness: 0.9 }),
    grassIsland: new THREE.MeshStandardMaterial({ color: 0x4c7c39, roughness: 0.94 }),
    brickWarm: new THREE.MeshStandardMaterial({ color: 0x9b5a46, roughness: 0.88 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.85 }),
    headlight: new THREE.MeshStandardMaterial({ color: 0xf4f0d8, emissive: 0x332d18, roughness: 0.2 }),
    taillight: new THREE.MeshStandardMaterial({ color: 0xc22222, emissive: 0x380808, roughness: 0.3 }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffd78a,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    }),
  };
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  function addBox(w, h, d, mat, x, y, z, ry = 0, parent = group) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // Helper: place a grounded box whose top is `topAboveGround` above terrain and bottom is sunk `sink` meters
  function addGroundedBox(w, topAboveGround, d, mat, x, z, ry = 0, sink = 2.0, parent = group) {
    const gy = getH(x, z);
    const totalH = topAboveGround + sink;
    return addBox(w, totalH, d, mat, x, gy + topAboveGround - totalH * 0.5, z, ry, parent);
  }

  // ---------------------------------------------------------------------------
  // 1. Phi Gamma Delta ("The Oaks") Entry Portico, Terrace, Steps & SW Bay
  //    South facade runs (-405.89, -373.75) -> (-387.68, -376.4), angle ~ 8.3 deg
  // ---------------------------------------------------------------------------
  {
    const porchGroup = new THREE.Group();
    const px = -396.8;
    const pz = -375.0;
    const py = getH(px, pz);
    // Align with south facade vector (+18.21, -2.65)
    const facadeAngle = Math.atan2(2.65, 18.21);
    porchGroup.position.set(px, py, pz);
    porchGroup.rotation.y = facadeAngle;

    // Stone terrace podium (sunk 2.5m so hillside never exposes bottom)
    addBox(11.4, 3.3, 4.2, mats.llenroc, 0, 0.8 - 1.65, 1.5, 0, porchGroup);
    addBox(11.7, 0.18, 4.5, mats.limestone, 0, 0.89, 1.5, 0, porchGroup);

    // Wide stone entry steps facing McGraw Place (+z in local space)
    for (let i = 0; i < 4; i++) {
      const stepH = 0.8 - i * 0.2;
      addBox(4.8, stepH + 1.4, 0.48, mats.limestone, 0, stepH - (stepH + 1.4) * 0.5, 3.6 + i * 0.44, 0, porchGroup);
    }
    // Wrought-iron step handrails
    for (const sx of [-2.2, 2.2]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.1), mats.iron);
      rail.position.set(sx, 1.25, 4.35);
      rail.rotation.x = 0.4;
      porchGroup.add(rail);
      addBox(0.06, 0.95, 0.06, mats.iron, sx, 1.32, 3.45, 0, porchGroup);
      addBox(0.06, 0.95, 0.06, mats.iron, sx, 0.58, 5.2, 0, porchGroup);
    }

    // 4 Timber-and-stone portico columns
    for (const cx of [-4.6, -1.9, 1.9, 4.6]) {
      addBox(0.54, 1.15, 0.54, mats.llenroc, cx, 1.48, 3.15, 0, porchGroup);
      addBox(0.6, 0.12, 0.6, mats.limestone, cx, 2.1, 3.15, 0, porchGroup);
      addBox(0.3, 2.4, 0.3, mats.timber, cx, 3.35, 3.15, 0, porchGroup);
    }

    // Portico beam & pitched Tudor slate canopy
    addBox(11.2, 0.38, 3.9, mats.timber, 0, 4.65, 1.65, 0, porchGroup);
    const roofGeo = new THREE.ConeGeometry(4.2, 1.85, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, mats.slate);
    roof.scale.set(1.9, 1, 0.72);
    roof.position.set(0, 5.75, 1.65);
    roof.castShadow = true;
    porchGroup.add(roof);

    // Double oak entry doors + arched transom + carriage lanterns
    addBox(2.2, 2.75, 0.25, mats.limestone, 0, 2.35, -0.05, 0, porchGroup);
    addBox(1.75, 2.45, 0.28, mats.doorOak, 0, 2.2, 0.02, 0, porchGroup);
    for (const lx of [-1.45, 1.45]) {
      addBox(0.22, 0.34, 0.22, mats.iron, lx, 2.75, 0.2, 0, porchGroup);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), mats.lampGlow);
      glow.position.set(lx, 2.75, 0.2);
      porchGroup.add(glow);
    }

    group.add(porchGroup);

    // SW Bay Window Wing & Stone Foundation Plinth on Phi Gamma Delta west facade
    const bx = -407.9;
    const bz = -384.2;
    const by = getH(bx, bz);
    const bayGroup = new THREE.Group();
    bayGroup.position.set(bx, by, bz);
    bayGroup.rotation.y = facadeAngle;
    addBox(2.6, 3.2, 6.4, mats.llenroc, 0, 0.9 - 1.6, 0, 0, bayGroup);
    addBox(2.4, 5.6, 6.0, mats.stucco, 0, 3.7, 0, 0, bayGroup);
    // Tudor half-timber beams
    for (const tz of [-2.85, -0.95, 0.95, 2.85]) {
      addBox(2.48, 5.6, 0.16, mats.timber, 0, 3.7, tz, 0, bayGroup);
    }
    addBox(2.5, 0.22, 6.2, mats.timber, 0, 3.5, 0, 0, bayGroup);
    addBox(2.5, 0.22, 6.2, mats.timber, 0, 6.45, 0, 0, bayGroup);
    // Dark mullioned bay glass
    for (const wz of [-1.9, 0, 1.9]) {
      addBox(2.52, 1.85, 1.35, mats.glassDark, 0, 2.2, wz, 0, bayGroup);
      addBox(2.52, 1.65, 1.35, mats.glassDark, 0, 5.0, wz, 0, bayGroup);
    }
    // Sloped slate bay roof
    addBox(3.0, 0.35, 6.6, mats.slate, 0, 6.72, 0, 0, bayGroup);
    // Brick/stone chimney rising above west wing
    addBox(1.3, 14.5, 1.6, mats.llenroc, 0.7, 6.5, -4.5, 0, bayGroup);
    addBox(1.5, 0.25, 1.8, mats.limestone, 0.7, 13.8, -4.5, 0, bayGroup);
    group.add(bayGroup);
  }

  // ---------------------------------------------------------------------------
  // 2. Concrete Curbs Along Both Sides of McGraw Place
  // ---------------------------------------------------------------------------
  for (let i = 0; i < MCGRAW_CENTERLINE.length - 1; i++) {
    const [x0, z0] = MCGRAW_CENTERLINE[i];
    const [x1, z1] = MCGRAW_CENTERLINE[i + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(2, Math.ceil(segLen / 5.5));
    const dx = (x1 - x0) / segLen;
    const dz = (z1 - z0) / segLen;
    const nx = -dz;
    const nz = dx;
    const yaw = Math.atan2(-dz, dx);

    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const mx = x0 + (x1 - x0) * t;
      const mz = z0 + (z1 - z0) * t;
      const pieceLen = segLen / steps + 0.15;
      // North curb (-normal) & South curb (+normal), clear of 7m road (3.5m half-width) incl. its inside bends
      for (const side of [-1, 1]) {
        // Leave opening on south side for the parking lot entrance (-448..-428)
        if (side === 1 && mx > -449 && mx < -427) continue;
        const cx = mx + nx * side * 3.84;
        const cz = mz + nz * side * 3.84;
        // Phi Gamma Delta's SW corner stands right at the road edge here
        if (side === -1 && cx > -407 && cx < -403) continue;
        addGroundedBox(pieceLen, 0.22, 0.28, mats.concrete, cx, cz, yaw, 1.5);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Llenroc Bluestone Retaining Wall & Entrance Piers (North Side of McGraw Pl)
  // ---------------------------------------------------------------------------
  {
    const wallXs = [];
    for (let x = -444; x <= -408; x += 3.6) wallXs.push(x);
    for (let i = 0; i < wallXs.length - 1; i++) {
      const p0 = sampleRoadPoint(wallXs[i]);
      const p1 = sampleRoadPoint(wallXs[i + 1]);
      const x0 = p0.x - p0.nx * 4.45;
      const z0 = p0.z - p0.nz * 4.45;
      const x1 = p1.x - p1.nx * 4.45;
      const z1 = p1.z - p1.nz * 4.45;
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const len = Math.hypot(x1 - x0, z1 - z0) + 0.12;
      const yaw = Math.atan2(-(z1 - z0), x1 - x0);
      addGroundedBox(len, 0.95, 0.58, mats.llenroc, mx, mz, yaw, 2.2);
      const gy = getH(mx, mz);
      addBox(len + 0.04, 0.12, 0.68, mats.limestone, mx, gy + 1.01, mz, yaw);
    }

    // Two square stone entrance piers flanking the lawn / Phi Gamma Delta approach
    for (const pierX of [-428.0, -408.5]) {
      const rp = sampleRoadPoint(pierX);
      const px = rp.x - rp.nx * 4.45;
      const pz = rp.z - rp.nz * 4.45;
      const gy = getH(px, pz);
      addGroundedBox(0.95, 1.65, 0.95, mats.llenroc, px, pz, 0, 2.3);
      addBox(1.12, 0.18, 1.12, mats.limestone, px, gy + 1.72, pz, 0);
      // Bronze pier cap lantern
      addBox(0.28, 0.36, 0.28, mats.iron, px, gy + 2.0, pz, 0);
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), mats.lampGlow);
      lantern.position.set(px, gy + 2.0, pz);
      group.add(lantern);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Landscaped Teardrop Island in McGraw Place Fork (East-Southeast, ~34m)
  // ---------------------------------------------------------------------------
  {
    const ix = -392.5;
    const iz = -356.5;
    const iy = getH(ix, iz);
    const curbCyl = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 2.2, 18), mats.concrete);
    curbCyl.scale.set(1.25, 1, 0.82);
    curbCyl.position.set(ix, iy + 0.24 - 1.1, iz);
    curbCyl.rotation.y = -0.6;
    curbCyl.receiveShadow = true;
    group.add(curbCyl);

    const grassCap = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.25, 0.16, 18), mats.grassIsland);
    grassCap.scale.set(1.25, 1, 0.82);
    grassCap.position.set(ix, iy + 0.3, iz);
    grassCap.rotation.y = -0.6;
    grassCap.receiveShadow = true;
    group.add(grassCap);
  }

  // ---------------------------------------------------------------------------
  // 5. Fraternity Paved Parking Lot (South-Southwest of McGraw Place) + 4 Parked Cars
  //    x = -451..-426, z = -363.5..-350.5 (strictly south of road)
  // ---------------------------------------------------------------------------
  {
    const lotYaw = 0.13; // aligns roughly with McGraw Pl slope here
    // Split into 3 terrain-conforming asphalt bays with deep concrete retaining aprons
    const bays = [
      { x: -446.5, z: -357.05, w: 9.0, d: 12.1 },
      { x: -437.8, z: -358.35, w: 9.0, d: 12.1 },
      { x: -429.2, z: -359.55, w: 8.6, d: 11.3 },
    ];
    for (const b of bays) {
      // Concrete foundation skirt sunk 2.6m so downslope edge never floats
      const skirt = addGroundedBox(b.w + 0.3, 0.08, b.d + 0.3, mats.concrete, b.x, b.z, lotYaw, 2.6);
      // Asphalt deck
      const deck = addGroundedBox(b.w, 0.14, b.d, mats.asphalt, b.x, b.z, lotYaw, 0.3);
      seatVehicle(skirt, b.x, b.z, lotYaw, b.w * 0.5, b.d * 0.5, 0.08 - 1.34);
      seatVehicle(deck, b.x, b.z, lotYaw, b.w * 0.5, b.d * 0.5, 0.14 - 0.22);
    }

    // White parking stall lines & concrete wheel stops along north and south rows
    for (let i = 0; i < 8; i++) {
      const sx = -449.5 + i * 3.1;
      const szNorth = -361.25 + (sx + 450) * -0.13;
      // North stripes stop at the wheel stops, short of McGraw Place
      seatVehicle(addBox(0.12, 0.04, 3.8, mats.stripe, 0, 0, 0), sx, szNorth + 0.3, lotYaw, 0.5, 1.9, 0.17);
      if (i < 7) {
        const wsX = sx + 1.55;
        const wsZ = szNorth - 1.5;
        addGroundedBox(1.85, 0.28, 0.22, mats.concrete, wsX, wsZ, lotYaw, 0.4);
      }

      const szSouth = -352.8 + (sx + 450) * -0.13;
      seatVehicle(addBox(0.12, 0.04, 4.4, mats.stripe, 0, 0, 0), sx, szSouth, lotYaw, 0.5, 2.2, 0.17);
      if (i < 7) {
        const wsX = sx + 1.55;
        const wsZ = szSouth + 1.6;
        addGroundedBox(1.85, 0.28, 0.22, mats.concrete, wsX, wsZ, lotYaw, 0.4);
      }
    }

    // Seat a vehicle on the DEM plane under its four wheels; `lift` is the paving height above grade
    function seatVehicle(vehicle, x, z, yaw, halfTrack, halfBase, lift) {
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      const wheelY = (lx, lz) => getH(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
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

    // Helper: realistic parked car
    function addParkedCar(x, z, yaw, bodyHex, isSuv = false) {
      const car = new THREE.Group();
      seatVehicle(car, x, z, yaw, 0.9, 1.32, 0.14);

      const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.34, metalness: 0.48 });
      const bodyH = isSuv ? 0.82 : 0.66;
      const cabinH = isSuv ? 0.62 : 0.52;
      const cabinLen = isSuv ? 2.85 : 2.15;

      // Lower chassis
      addBox(1.86, bodyH, 4.35, bodyMat, 0, 0.34 + bodyH * 0.5, 0, 0, car);
      // Cabin
      addBox(1.64, cabinH, cabinLen, bodyMat, 0, 0.34 + bodyH + cabinH * 0.48, isSuv ? -0.15 : -0.18, 0, car);
      // Windshield & rear/side glass
      addBox(1.68, cabinH * 0.72, cabinLen * 0.88, mats.glassDark, 0, 0.34 + bodyH + cabinH * 0.48, isSuv ? -0.15 : -0.18, 0, car);
      // Bumpers
      addBox(1.88, 0.22, 0.2, mats.iron, 0, 0.38, 2.15, 0, car);
      addBox(1.88, 0.22, 0.2, mats.iron, 0, 0.38, -2.15, 0, car);
      // Headlights & taillights
      for (const lx of [-0.62, 0.62]) {
        addBox(0.36, 0.16, 0.08, mats.headlight, lx, 0.68, 2.18, 0, car);
        addBox(0.38, 0.16, 0.08, mats.taillight, lx, 0.68, -2.18, 0, car);
      }
      // 4 wheels
      const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      for (const wx of [-0.9, 0.9]) {
        for (const wz of [-1.32, 1.32]) {
          const w = new THREE.Mesh(wheelGeo, mats.tire);
          w.position.set(wx, 0.34, wz);
          w.castShadow = true;
          car.add(w);
        }
      }
      group.add(car);
    }

    addParkedCar(-447.8, -360.4, lotYaw + Math.PI, 0x263952, false); // dark navy sedan
    addParkedCar(-441.5, -361.1, lotYaw + Math.PI, 0xbec4cb, true);  // silver SUV
    addParkedCar(-432.4, -362.2, lotYaw + Math.PI, 0x8f2226, false); // Cornell red sedan
    addParkedCar(-438.4, -353.3, lotYaw, 0x3b4047, true);            // charcoal SUV
  }

  // ---------------------------------------------------------------------------
  // 6. Curved North Lawn Flagstone Walkway, Campus Benches, Picnic Table & Bike Rack
  // ---------------------------------------------------------------------------
  {
    const pathPts = [
      [-448.0, -377.5],
      [-443.5, -381.8],
      [-438.0, -385.5],
      [-431.5, -387.2],
      [-424.5, -386.5],
      [-417.5, -384.5],
      [-411.5, -382.0],
    ];
    for (let i = 0; i < pathPts.length - 1; i++) {
      const [x0, z0] = pathPts[i];
      const [x1, z1] = pathPts[i + 1];
      const dist = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(2, Math.ceil(dist / 1.8));
      const yaw = Math.atan2(-(z1 - z0), x1 - x0);
      for (let s = 0; s < steps; s++) {
        const t = (s + 0.5) / steps;
        const fx = x0 + (x1 - x0) * t;
        const fz = z0 + (z1 - z0) * t;
        addGroundedBox(1.55, 0.08, 1.35, mats.limestone, fx, fz, yaw, 0.5);
      }
    }

    function addBench(x, z, yaw) {
      const b = new THREE.Group();
      const gy = getH(x, z);
      b.position.set(x, gy, z);
      b.rotation.y = yaw;
      // Legs sunk slightly for slope stability
      for (const lx of [-0.72, 0.72]) {
        addBox(0.1, 0.85, 0.52, mats.iron, lx, 0.12, 0, 0, b);
      }
      // Seat slats & backrest
      addBox(1.75, 0.07, 0.46, mats.wood, 0, 0.48, 0.02, 0, b);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.4, 0.07), mats.wood);
      back.position.set(0, 0.78, -0.2);
      back.rotation.x = -0.18;
      back.castShadow = true;
      b.add(back);
      group.add(b);
    }

    addBench(-422.5, -376.8, 0.08);
    addBench(-435.5, -375.8, -0.1);

    // Cedar picnic table on the north lawn overlook
    {
      const tx = -431.0;
      const tz = -384.5;
      const ty = getH(tx, tz);
      const tbl = new THREE.Group();
      tbl.position.set(tx, ty, tz);
      tbl.rotation.y = 0.25;
      addBox(2.1, 0.08, 0.92, mats.wood, 0, 0.76, 0, 0, tbl);
      addBox(2.1, 0.07, 0.34, mats.wood, 0, 0.46, 0.72, 0, tbl);
      addBox(2.1, 0.07, 0.34, mats.wood, 0, 0.46, -0.72, 0, tbl);
      for (const lx of [-0.75, 0.75]) {
        addBox(0.1, 1.1, 1.5, mats.timber, lx, 0.22, 0, 0, tbl);
      }
      group.add(tbl);
    }

    // Steel bike rack near Phi Gamma Delta west approach
    {
      const rx = -407.8;
      const rz = -376.8;
      const ry = getH(rx, rz);
      const rack = new THREE.Group();
      rack.position.set(rx, ry, rz);
      rack.rotation.y = 0.14;
      addBox(2.4, 0.64, 0.65, mats.concrete, 0, 0.04 - 0.32, 0, 0, rack);
      for (let i = -2; i <= 2; i++) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 8, 14, Math.PI), mats.iron);
        hoop.position.set(i * 0.46, 0.48, 0);
        hoop.rotation.y = Math.PI / 2;
        rack.add(hoop);
        addBox(0.06, 0.5, 0.06, mats.iron, i * 0.46, 0.25, -0.32, 0, rack);
        addBox(0.06, 0.5, 0.06, mats.iron, i * 0.46, 0.25, 0.32, 0, rack);
      }
      group.add(rack);
    }
  }

  // ---------------------------------------------------------------------------
  // 7. Historic Cornell Streetlamps, McGraw Place Signage & Fire Hydrant
  // ---------------------------------------------------------------------------
  {
    function addCampusLamp(x, z) {
      const gy = getH(x, z);
      const lamp = new THREE.Group();
      lamp.position.set(x, gy, z);
      // Cast-iron base sunk 1.2m
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.8, 10), mats.iron);
      base.position.y = -0.3;
      lamp.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 3.8, 10), mats.iron);
      pole.position.y = 2.4;
      pole.castShadow = true;
      lamp.add(pole);
      // Lantern head
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.44, 6), mats.lampGlow);
      glass.position.y = 4.52;
      lamp.add(glass);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.22, 6), mats.iron);
      cap.position.y = 4.84;
      lamp.add(cap);
      group.add(lamp);

      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), warmHaloMat);
      halo.position.y = 4.52;
      halo.castShadow = false;
      halo.receiveShadow = false;
      lamp.add(halo);
    }

    const lampSpecs = [
      { x: -446.0, side: -1 },
      { x: -431.5, side: -1 },
      { x: -416.0, side: -1 },
      { x: -400.5, side: 1 },
      { x: -426.0, side: 1 },
    ];
    for (const ls of lampSpecs) {
      const rp = sampleRoadPoint(ls.x);
      addCampusLamp(rp.x + rp.nx * ls.side * 4.15, rp.z + rp.nz * ls.side * 4.15);
    }

    // McGraw Place street sign post
    {
      const rp = sampleRoadPoint(-414.5);
      const sx = rp.x - rp.nx * 4.1;
      const sz = rp.z - rp.nz * 4.1;
      const sy = getH(sx, sz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.4, 8), mats.steel);
      post.position.set(sx, sy + 1.2, sz);
      post.castShadow = true;
      group.add(post);

      const signTex =
        typeof ctx?.makeSignTexture === 'function'
          ? ctx.makeSignTexture('McGRAW PLACE', '#145a32', '#ffffff', 256, 64)
          : null;
      const signMat = signTex
        ? new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
        : new THREE.MeshStandardMaterial({ color: 0x145a32, roughness: 0.5 });
      addBox(1.15, 0.26, 0.05, signMat, sx, sy + 2.75, sz, 0.15);

      const noParkTex =
        typeof ctx?.makeSignTexture === 'function'
          ? ctx.makeSignTexture('PRIVATE LANE · PERMIT ONLY', '#f4f2ec', '#9e1c1c', 256, 96)
          : null;
      const noParkMat = noParkTex
        ? new THREE.MeshStandardMaterial({ map: noParkTex, roughness: 0.5 })
        : new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.5 });
      addBox(0.68, 0.42, 0.04, noParkMat, sx, sy + 2.15, sz, 0.15);
    }

    // Red cast-iron fire hydrant on south curb
    {
      const rp = sampleRoadPoint(-413.0);
      const hx = rp.x + rp.nx * 4.15;
      const hz = rp.z + rp.nz * 4.15;
      const hy = getH(hx, hz);
      const hyd = new THREE.Group();
      hyd.position.set(hx, hy, hz);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 1.35, 10), mats.hydrantRed);
      body.position.y = 0.12;
      body.castShadow = true;
      hyd.add(body);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mats.hydrantRed);
      dome.position.y = 0.8;
      hyd.add(dome);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), mats.hydrantRed);
      nozzle.rotation.z = Math.PI / 2;
      nozzle.position.y = 0.62;
      hyd.add(nozzle);
      group.add(hyd);
    }
  }

  // ---------------------------------------------------------------------------
  // 8. Mature Deciduous Oaks/Maples, Gorge-Rim Pines & Foundation Shrubs
  // ---------------------------------------------------------------------------
  function addDeciduousTree(x, z, scale = 1.0, seed = 0) {
    const gy = getH(x, z);
    const t = new THREE.Group();
    t.position.set(x, gy, z);
    const trunkH = 4.2 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2 * scale, 0.34 * scale, trunkH + 1.4, 8),
      mats.bark
    );
    trunk.position.y = trunkH * 0.5 - 0.7;
    trunk.castShadow = true;
    t.add(trunk);

    // Multi-lobe organic crown (4 overlapping clusters)
    const fMats = [mats.foliage1, mats.foliage2, mats.foliage3];
    const crownMat = fMats[Math.abs(Math.floor(seed)) % fMats.length];
    const lobes = [
      [0, trunkH + 1.8 * scale, 0, 2.75 * scale],
      [1.35 * scale, trunkH + 1.1 * scale, 0.8 * scale, 2.0 * scale],
      [-1.3 * scale, trunkH + 1.2 * scale, -0.7 * scale, 2.1 * scale],
      [0.3 * scale, trunkH + 2.7 * scale, -0.9 * scale, 1.85 * scale],
    ];
    for (const [lx, ly, lz, r] of lobes) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), crownMat);
      m.position.set(lx, ly, lz);
      m.scale.set(1.08, 0.86, 1.04);
      m.rotation.set(seed * 0.7, seed * 1.1, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      t.add(m);
    }
    group.add(t);
  }

  function addPineTree(x, z, scale = 1.0) {
    const gy = getH(x, z);
    const t = new THREE.Group();
    t.position.set(x, gy, z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 4.0 * scale + 1.4, 7),
      mats.pineBark
    );
    trunk.position.y = 2.0 * scale - 0.7;
    trunk.castShadow = true;
    t.add(trunk);

    const tiers = [
      [2.8 * scale, 3.0 * scale, 3.6 * scale],
      [4.7 * scale, 2.35 * scale, 3.2 * scale],
      [6.4 * scale, 1.65 * scale, 2.8 * scale],
      [7.8 * scale, 0.95 * scale, 2.1 * scale],
    ];
    for (const [ty, rad, h] of tiers) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 9), mats.pineNeedle);
      c.position.y = ty;
      c.castShadow = true;
      c.receiveShadow = true;
      t.add(c);
    }
    group.add(t);
  }

  function addShrubCluster(x, z, count = 3, radius = 0.85) {
    const gy = getH(x, z);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const ox = count > 1 ? Math.cos(ang) * radius * 0.65 : 0;
      const oz = count > 1 ? Math.sin(ang) * radius * 0.65 : 0;
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * (0.85 + (i % 2) * 0.2), 1), mats.shrub);
      s.position.set(x + ox, gy + radius * 0.42, z + oz);
      s.scale.set(1.15, 0.78, 1.1);
      s.castShadow = true;
      s.receiveShadow = true;
      group.add(s);
    }
  }

  // Northern Fall Creek Gorge bluff woodland (fixes bare north hill in 0° view)
  const northDeciduous = [
    [-449, -402, 1.35, 1],
    [-441, -404, 1.45, 2],
    [-432, -405, 1.4, 3],
    [-423, -403, 1.5, 4],
    [-415, -404, 1.35, 5],
    [-407, -405, 1.25, 6],
    [-437, -396, 1.1, 7],
    [-419, -397, 1.15, 8],
  ];
  for (const [x, z, sc, sd] of northDeciduous) addDeciduousTree(x, z, sc, sd);

  const northPines = [
    [-445, -407, 1.35],
    [-428, -408, 1.45],
    [-411, -407, 1.3],
  ];
  for (const [x, z, sc] of northPines) addPineTree(x, z, sc);

  // Southern wooded slope between McGraw Place and Alpha Delta Phi (120° / 180° views)
  const southDeciduous = [
    [-420, -361, 1.25, 9],
    [-412, -358, 1.35, 10],
    [-404, -356, 1.4, 11],
    [-397, -352, 1.3, 12],
    [-416, -349, 1.3, 13],
    [-407, -346, 1.45, 14],
    [-398.0, -338.5, 1.25, 15],
    [-392.5, -356.5, 0.72, 16], // centerpiece tree on teardrop island
  ];
  for (const [x, z, sc, sd] of southDeciduous) addDeciduousTree(x, z, sc, sd);

  const southPines = [
    [-422, -352, 1.2],
    [-401, -361, 1.15],
  ];
  for (const [x, z, sc] of southPines) addPineTree(x, z, sc);

  // Southwest parking lot southern border trees (240° view)
  const swTrees = [
    [-451, -347, 1.3, 17],
    [-443, -346, 1.35, 18],
    [-435, -347, 1.25, 19],
    [-427, -348, 1.3, 20],
  ];
  for (const [x, z, sc, sd] of swTrees) addDeciduousTree(x, z, sc, sd);

  // Foundation hedges along Phi Gamma Delta & north retaining wall
  const shrubSpots = [
    [-385.8, -374.0, 3, 0.78],
    [-389.2, -374.4, 3, 0.78],
    [-409.5, -379.5, 3, 0.8],
    [-409.5, -388.5, 3, 0.8],
    [-425.0, -376.2, 2, 0.72],
    [-412.5, -376.2, 2, 0.72],
    [-440.5, -374.5, 2, 0.72],
    [-391.0, -356.0, 3, 0.62], // teardrop island shrubs
    [-418.0, -364.2, 3, 0.85], // south slope understory
    [-409.0, -363.0, 3, 0.85],
  ];
  for (const [x, z, cnt, rad] of shrubSpots) addShrubCluster(x, z, cnt, rad);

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
        mats.lampGlow.emissiveIntensity += (glowTarget - mats.lampGlow.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
