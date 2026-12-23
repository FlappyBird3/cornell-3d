import * as THREE from 'three';

// Street View Point 027 — Edgemoor Lane & Driveway Junction (x=-338.9, z=437.2)
// Visual-diff calibrated against 6 Google Street View angles (0°, 60°, 120°, 180°, 240°, 300°).

export const BUILDING_OVERRIDES = {
  '112 Edgemoor Lane': {
    wallColor: '#ebe6d4',      // Warm cream-ivory clapboard siding
    trimColor: '#4e6274',      // Distinctive slate blue-gray window trim
    roofColor: '#4c5158',      // Weathered slate hip roof
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    stories: 3,
    hasPortico: false,         // Replaced with accurate 1-story south veranda + bay window
    hasDormers: false,
  },
  'Chi Phi Fraternity': {
    wallColor: '#f0ece2',      // Crisp white/ivory Tudor stucco (was drab gray)
    trimColor: '#221d19',      // Dark espresso-black half-timbering
    roofColor: '#4e3c33',      // Steep warm brown shingle roof
    roofStyle: 'gothic_steep',
    windowStyle: 'brick_punched',
    stories: 3,
    hasPortico: false,
    hasDormers: false,
  },
};

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_027';
  const getH = ctx.getHeight;

  // Shared materials
  const matCream = new THREE.MeshStandardMaterial({ color: 0xebe6d4, roughness: 0.82 });
  const matWhiteTrim = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.72 });
  const matSlateBlue = new THREE.MeshStandardMaterial({ color: 0x4e6274, roughness: 0.65 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x243340, roughness: 0.18, metalness: 0.35 });
  const matStone = new THREE.MeshStandardMaterial({ color: 0x727069, roughness: 0.92 });
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0xbcb8ae, roughness: 0.9 });
  const matCurb = new THREE.MeshStandardMaterial({ color: 0xc8c4ba, roughness: 0.88 });
  const matRoofSlate = new THREE.MeshStandardMaterial({ color: 0x4b5058, roughness: 0.82 });
  const matRoofBrown = new THREE.MeshStandardMaterial({ color: 0x4e3c33, roughness: 0.86 });
  const matStucco = new THREE.MeshStandardMaterial({ color: 0xf0ece2, roughness: 0.84 });
  const matTimber = new THREE.MeshStandardMaterial({ color: 0x1e1916, roughness: 0.82 });
  const matWoodDoor = new THREE.MeshStandardMaterial({ color: 0x6b4024, roughness: 0.72 });
  const matTerracotta = new THREE.MeshStandardMaterial({ color: 0x9c3b33, roughness: 0.75 });
  const matCopperGreen = new THREE.MeshStandardMaterial({ color: 0x4a7c68, roughness: 0.55, metalness: 0.25 });
  const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.45, metalness: 0.6 });
  const matPoleWood = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92 });
  const matBronzePole = new THREE.MeshStandardMaterial({ color: 0x5a4332, roughness: 0.55, metalness: 0.45 });
  const matWire = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.7 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x8f949a, roughness: 0.4, metalness: 0.7 });
  const matBark = new THREE.MeshStandardMaterial({ color: 0x4f3e30, roughness: 0.94 });
  const matLeaf1 = new THREE.MeshStandardMaterial({ color: 0x3f7a32, roughness: 0.86 });
  const matLeaf2 = new THREE.MeshStandardMaterial({ color: 0x4d8c3a, roughness: 0.86 });
  const matLeaf3 = new THREE.MeshStandardMaterial({ color: 0x2f6327, roughness: 0.88 });
  const matPine = new THREE.MeshStandardMaterial({ color: 0x254d2b, roughness: 0.9 });
  const matShrubDark = new THREE.MeshStandardMaterial({ color: 0x2d5928, roughness: 0.9 });
  const matBlueBeacon = new THREE.MeshStandardMaterial({
    color: 0x2b7bff,
    emissive: 0x1a66ff,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const matLampGlow = new THREE.MeshStandardMaterial({
    color: 0xfff2cc,
    emissive: 0xffd27a,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd68a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const blueHaloMat = new THREE.MeshBasicMaterial({
    color: 0x2b7bff,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const matDumpster = new THREE.MeshStandardMaterial({ color: 0x232629, roughness: 0.72, metalness: 0.25 });

  function addBox(parent, w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function addDeciduousTree(x, z, height = 14, crownR = 4.2, seed = 1) {
    const y = getH(x, z);
    const t = new THREE.Group();
    t.position.set(x, y, z);
    const trunkH = height * 0.46;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.38, trunkH + 1.5, 7),
      matBark
    );
    trunk.position.y = (trunkH - 1.5) * 0.5;
    trunk.castShadow = true;
    t.add(trunk);

    const leafMats = [matLeaf1, matLeaf2, matLeaf3];
    const blobs = [
      [0, trunkH + crownR * 0.45, 0, crownR],
      [crownR * 0.52, trunkH + crownR * 0.15, crownR * 0.28, crownR * 0.72],
      [-crownR * 0.5, trunkH + crownR * 0.2, -crownR * 0.25, crownR * 0.74],
      [crownR * 0.18, trunkH + crownR * 0.82, -crownR * 0.22, crownR * 0.65],
      [-crownR * 0.28, trunkH + crownR * 0.6, crownR * 0.42, crownR * 0.62],
    ];
    blobs.forEach(([bx, by, bz, r], i) => {
      const mat = leafMats[(i + seed) % leafMats.length];
      const sphere = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      sphere.position.set(bx, by, bz);
      sphere.scale.set(1.06, 0.86, 1.02);
      sphere.castShadow = true;
      sphere.receiveShadow = true;
      t.add(sphere);
    });
    group.add(t);
  }

  function addPineTree(x, z, height = 16, baseR = 3.0) {
    const y = getH(x, z);
    const t = new THREE.Group();
    t.position.set(x, y, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, height * 0.45 + 1.5, 7), matBark);
    trunk.position.y = height * 0.22 - 0.75;
    t.add(trunk);
    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const frac = i / tiers;
      const r = baseR * (1 - frac * 0.72);
      const h = height * 0.32 * (1 - frac * 0.25);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), matPine);
      cone.position.y = height * 0.28 + frac * height * 0.62;
      cone.castShadow = true;
      t.add(cone);
    }
    group.add(t);
  }

  function addShrubCluster(x, z, rx = 1.6, ry = 1.2, rz = 1.6, dark = false) {
    const y = getH(x, z);
    const mat = dark ? matShrubDark : matLeaf2;
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), mat);
    m.scale.set(rx, ry, rz);
    m.position.set(x, y + ry * 0.45 - 0.15, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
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

  function addParkedCar(x, z, rotY, bodyColor, isSuv = false, lift = 0) {
    const car = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.45 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.9 });
    const len = isSuv ? 4.5 : 4.35;
    const wid = isSuv ? 1.88 : 1.78;
    const lowerH = isSuv ? 0.82 : 0.66;
    const cabinH = isSuv ? 0.72 : 0.58;
    const cabinLen = isSuv ? 2.85 : 2.15;
    seatVehicle(car, x, z, rotY, wid * 0.48, len * 0.31, lift);
    addBox(car, wid, lowerH, len, 0, 0.34 + lowerH * 0.5, 0, bodyMat);
    addBox(car, wid * 0.86, cabinH, cabinLen, 0, 0.34 + lowerH + cabinH * 0.45, isSuv ? -0.25 : -0.15, bodyMat);
    addBox(car, wid * 0.88, cabinH * 0.72, cabinLen * 0.84, 0, 0.34 + lowerH + cabinH * 0.45, isSuv ? -0.25 : -0.15, matGlass);
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-wid * 0.48, wid * 0.48]) {
      for (const wz of [-len * 0.31, len * 0.31]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.34, wz);
        car.add(w);
      }
    }
    group.add(car);
  }

  function addParkingMeter(x, z, rotY = 0) {
    const y = getH(x, z);
    const pm = new THREE.Group();
    pm.position.set(x, y, z);
    pm.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.55, 6), matSteel);
    post.position.y = 0.52;
    pm.add(post);
    // Double meter heads
    for (const dx of [-0.11, 0.11]) {
      addBox(pm, 0.14, 0.28, 0.12, dx, 1.38, 0, matSteel);
      addBox(pm, 0.09, 0.1, 0.13, dx, 1.43, 0, matGlass);
    }
    group.add(pm);
  }

  function addSlopedCurb(x1, z1, x2, z2, width = 0.24, height = 0.55) {
    const y1 = getH(x1, z1);
    const y2 = getH(x2, z2);
    const p1 = new THREE.Vector3(x1, y1 - height * 0.32, z1);
    const p2 = new THREE.Vector3(x2, y2 - height * 0.32, z2);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    const m = new THREE.Mesh(new THREE.BoxGeometry(width, height, len + 0.12), matCurb);
    m.position.copy(mid);
    m.lookAt(p2);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  function addOverheadWire(p1, p2) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 4), matWire);
    cyl.position.copy(mid);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    group.add(cyl);
  }

  // =========================================================================
  // 1. 112 EDGEMOOR LANE — Bespoke West Sunroom Bay, South Veranda, 2nd-Floor
  //    Slate-Blue Bay + Iron Balcony, Cornice, Curbs, Blue Light & Dumpster
  //    Footprint: x[-325.36, -305.39], z[421.59, 440.38], rot ≈ 0.054 rad
  // =========================================================================
  {
    const cx = -315.38;
    const cz = 430.99;
    const rotY = 0.054; // Aligns local +X along south facade (SW->SE), +Z outward south
    const baseY = getH(cx, cz);

    const h112 = new THREE.Group();
    h112.position.set(cx, baseY, cz);
    h112.rotation.y = rotY;

    // 1a. South Full-Width 1-Story Covered Veranda / Porch (z = +8.8 to +12.4)
    const porchW = 16.4;
    const porchD = 3.6;
    const porchZ = 10.6;
    // Sunk stone/concrete porch foundation deck
    addBox(h112, porchW, 3.0, porchD, 0.4, -0.7, porchZ, matStone);
    addBox(h112, porchW + 0.25, 0.22, porchD + 0.2, 0.4, 0.85, porchZ, matConcrete);

    // 5 Tuscan white square porch columns
    const colXs = [-7.4, -3.5, 0.4, 4.3, 8.2];
    for (const lx of colXs) {
      addBox(h112, 0.42, 3.2, 0.42, lx, 2.55, porchZ + porchD * 0.5 - 0.28, matWhiteTrim);
      addBox(h112, 0.54, 0.22, 0.54, lx, 1.05, porchZ + porchD * 0.5 - 0.28, matWhiteTrim);
      addBox(h112, 0.56, 0.2, 0.56, lx, 4.12, porchZ + porchD * 0.5 - 0.28, matWhiteTrim);
    }
    // White balustrade between columns
    for (let i = 0; i < colXs.length - 1; i++) {
      const mx = (colXs[i] + colXs[i + 1]) * 0.5;
      const span = colXs[i + 1] - colXs[i] - 0.44;
      const rz = porchZ + porchD * 0.5 - 0.28;
      addBox(h112, span, 0.12, 0.14, mx, 1.92, rz, matWhiteTrim);
      addBox(h112, span, 0.1, 0.12, mx, 1.15, rz, matWhiteTrim);
      const nBal = 7;
      for (let b = 0; b < nBal; b++) {
        const bx = colXs[i] + 0.42 + (b + 0.5) * (span / nBal);
        addBox(h112, 0.07, 0.72, 0.07, bx, 1.54, rz, matWhiteTrim);
      }
    }
    // Porch entablature & overhanging hipped slate porch roof
    addBox(h112, porchW + 0.4, 0.42, porchD + 0.35, 0.4, 4.38, porchZ, matWhiteTrim);
    addBox(h112, porchW + 0.8, 0.18, porchD + 0.75, 0.4, 4.65, porchZ, matRoofSlate);
    addBox(h112, porchW - 0.4, 0.55, porchD - 0.6, 0.4, 4.95, porchZ - 0.25, matRoofSlate);

    // 1b. 2nd-Story Projecting Slate-Blue Bay Window + Black Iron Balcony above Porch
    addBox(h112, 3.8, 3.2, 1.45, 0.6, 6.7, 9.55, matSlateBlue);
    addBox(h112, 1.0, 2.0, 0.12, -0.5, 6.8, 10.28, matGlass);
    addBox(h112, 1.0, 2.0, 0.12, 0.6, 6.8, 10.28, matGlass);
    addBox(h112, 1.0, 2.0, 0.12, 1.7, 6.8, 10.28, matGlass);
    addBox(h112, 4.1, 0.2, 1.7, 0.6, 8.38, 9.6, matWhiteTrim);
    // Wrought-iron balcony railing atop the bay
    const balY = 8.95;
    addBox(h112, 4.0, 0.07, 0.07, 0.6, balY + 0.42, 10.35, matDarkMetal);
    addBox(h112, 0.07, 0.07, 1.5, -1.38, balY + 0.42, 9.6, matDarkMetal);
    addBox(h112, 0.07, 0.07, 1.5, 2.58, balY + 0.42, 9.6, matDarkMetal);
    for (let bx = -1.2; bx <= 2.41; bx += 0.45) {
      addBox(h112, 0.05, 0.9, 0.05, bx, balY, 10.35, matDarkMetal);
    }

    // 1c. West 1-Story Sunroom / Bay-Window Wing (x = -9.5 to -13.2, z = -4.0 to +6.0)
    const sunX = -11.35;
    const sunZ = 1.0;
    const sunW = 3.8;
    const sunD = 10.2;
    // Sunk stone foundation base
    addBox(h112, sunW, 3.2, sunD, sunX, -0.9, sunZ, matStone);
    // Cream clapboard upper wall
    addBox(h112, sunW, 3.3, sunD, sunX, 2.3, sunZ, matCream);
    // Slate-blue framed sunroom windows along west & south faces
    for (const wz of [-2.4, 0.4, 3.2]) {
      addBox(h112, 0.14, 1.95, 1.75, sunX - sunW * 0.5 - 0.03, 2.45, wz, matSlateBlue);
      addBox(h112, 0.18, 1.65, 1.42, sunX - sunW * 0.5 - 0.04, 2.45, wz, matGlass);
    }
    // South bay end of sunroom
    addBox(h112, 1.8, 1.95, 0.14, sunX, 2.45, sunZ + sunD * 0.5 + 0.03, matSlateBlue);
    addBox(h112, 1.45, 1.65, 0.18, sunX, 2.45, sunZ + sunD * 0.5 + 0.04, matGlass);
    // Ground-level west recessed entry door + concrete steps
    addBox(h112, 0.2, 2.1, 1.15, sunX - sunW * 0.5 - 0.03, 0.25, 4.6, matSlateBlue);
    addBox(h112, 0.24, 1.85, 0.85, sunX - sunW * 0.5 - 0.05, 0.25, 4.6, matWhiteTrim);
    addBox(h112, 1.3, 0.6, 1.6, sunX - sunW * 0.5 - 0.6, -0.65, 4.6, matConcrete);
    // Sunroom cornice & low roof
    addBox(h112, sunW + 0.45, 0.28, sunD + 0.45, sunX, 4.05, sunZ, matWhiteTrim);
    addBox(h112, sunW + 0.2, 0.42, sunD + 0.2, sunX, 4.35, sunZ, matRoofSlate);

    // 1d. Wide White Bracketed Eave Cornice around main 3-story roof line
    addBox(h112, 19.8, 0.42, 18.6, 0, 10.95, 0, matWhiteTrim);

    group.add(h112);

    // 1e. Front Lawn Foundation Shrubs & Hedges for 112 Edgemoor Lane
    addShrubCluster(-322.2, 444.8, 2.4, 2.1, 2.0, true);
    addShrubCluster(-318.8, 445.3, 2.2, 1.8, 1.8, false);
    addShrubCluster(-314.0, 445.0, 1.8, 1.2, 1.4, true);
    addShrubCluster(-309.5, 444.6, 2.0, 1.3, 1.4, true);
    addShrubCluster(-326.2, 442.8, 1.5, 1.1, 1.3, false);

    // 1f. Cornell Blue Light Emergency Pole on SW lawn corner (-327.6, 447.8)
    {
      const bx = -327.6;
      const bz = 447.8;
      const by = getH(bx, bz);
      const bl = new THREE.Group();
      bl.position.set(bx, by, bz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 4.2, 8), matBronzePole);
      shaft.position.y = 1.8;
      bl.add(shaft);
      // Shepherd's hook top arm
      addBox(bl, 0.08, 0.08, 0.55, 0, 3.92, 0.22, matBronzePole);
      addBox(bl, 0.08, 0.26, 0.08, 0, 3.78, 0.46, matBronzePole);
      // Glowing blue globe
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), matBlueBeacon);
      globe.position.set(0, 3.58, 0.46);
      bl.add(globe);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), blueHaloMat);
      halo.position.set(0, 3.58, 0.46);
      halo.castShadow = false;
      halo.receiveShadow = false;
      bl.add(halo);
      // White "NO PARKING" sign on shaft
      addBox(bl, 0.42, 0.55, 0.04, 0, 2.05, 0.08, matWhiteTrim);
      // Yellow call box lower on shaft
      addBox(bl, 0.22, 0.34, 0.16, 0, 1.25, 0.1, new THREE.MeshStandardMaterial({ color: 0xd4a428, roughness: 0.5 }));
      group.add(bl);
    }

    // 1g. Black Commercial Dumpster at NW driveway behind 112 Edgemoor Lane
    {
      const dx = -333.2;
      const dz = 421.2;
      const dy = getH(dx, dz);
      const dump = new THREE.Group();
      dump.position.set(dx, dy, dz);
      dump.rotation.y = 0.06;
      addBox(dump, 3.4, 1.65, 1.8, 0, 0.65, 0, matDumpster);
      addBox(dump, 3.55, 0.14, 1.92, 0, 1.52, 0, matDarkMetal);
      group.add(dump);
    }

    // 1h. Concrete retaining wall along east parking edge of 112 Edgemoor
    {
      const wx = -302.5;
      const wz = 446.5;
      const wy = getH(wx, wz);
      addBox(group, 1.0, 3.2, 10.5, wx, wy + 0.4, wz, matConcrete, 0, 0.04, 0);
    }
  }

  // =========================================================================
  // 2. CHI PHI FRATERNITY ("Craigielea", 107 Edgemoor Lane)
  //    Tudor Revival Half-Timbering, Stone Base, Steep Twin Front Gables,
  //    Terracotta-Capped Oriel Bay, Green Copper Conical Turret Spire,
  //    Timber Entry Porch, Stone Retaining Walls & Steps
  // =========================================================================
  {
    const chi = new THREE.Group();
    // 2a. East Projecting Wing: x[-346.18, -332.51], north face z ≈ 469.1
    const eCx = -341.4;
    const eCz = 469.1;
    const eY = getH(eCx, eCz);
    const eaveH = 10.8;

    // Rough gray Llenroc stone base skirt along east projecting wing
    addBox(chi, 9.6, 4.4, 0.55, -341.5, eY + 0.6, 469.05, matStone);
    addBox(chi, 4.6, 4.4, 0.55, -334.6, eY + 0.6, 469.95, matStone);

    // Half-timbering grid on East Wing North Facade (z = 468.88, proud of wall)
    const eastWallZ = 468.88;
    // Horizontal dark-timber beams across floors
    for (const hOff of [3.0, 5.4, 7.7, 10.3]) {
      addBox(chi, 9.5, 0.24, 0.16, -341.5, eY + hOff, eastWallZ, matTimber);
    }
    // Vertical dark-timber posts
    for (const px of [-346.05, -344.2, -342.4, -340.6, -338.8, -337.0]) {
      addBox(chi, 0.24, 7.6, 0.16, px, eY + 6.6, eastWallZ, matTimber);
    }
    // Multi-pane dark-framed main Tudor window bay on 2nd floor
    addBox(chi, 4.6, 2.2, 0.2, -341.5, eY + 6.55, eastWallZ - 0.04, matTimber);
    addBox(chi, 4.2, 1.85, 0.22, -341.5, eY + 6.55, eastWallZ - 0.05, matGlass);
    for (const mx of [-342.6, -341.5, -340.4]) {
      addBox(chi, 0.12, 1.9, 0.26, mx, eY + 6.55, eastWallZ - 0.06, matTimber);
    }

    // East Step Extension (x[-336.8, -332.5], z=469.9)
    for (const hOff of [3.0, 5.4, 7.7, 10.3]) {
      addBox(chi, 4.5, 0.22, 0.16, -334.65, eY + hOff, 469.85, matTimber);
    }
    for (const px of [-336.7, -334.65, -332.6]) {
      addBox(chi, 0.22, 7.6, 0.16, px, eY + 6.6, 469.85, matTimber);
    }

    // Dominant Steep Front-Facing Tudor Gable on East Wing!
    const gableW = 9.4;
    const gableH = 5.4;
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-gableW * 0.5, 0);
    gableShape.lineTo(gableW * 0.5, 0);
    gableShape.lineTo(0, gableH);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 7.4, bevelEnabled: false });
    const gableMesh = new THREE.Mesh(gableGeo, matStucco);
    gableMesh.position.set(-341.5, eY + eaveH, 468.9);
    gableMesh.castShadow = true;
    chi.add(gableMesh);

    // Steep brown shingle roof slopes on East Gable
    const slopeLen = Math.hypot(gableW * 0.5 + 0.7, gableH + 0.5);
    const slopeAng = Math.atan2(gableH, gableW * 0.5);
    addBox(chi, slopeLen, 0.28, 8.2, -341.5 - gableW * 0.26, eY + eaveH + gableH * 0.5 + 0.1, 472.7, matRoofBrown, 0, 0, slopeAng);
    addBox(chi, slopeLen, 0.28, 8.2, -341.5 + gableW * 0.26, eY + eaveH + gableH * 0.5 + 0.1, 472.7, matRoofBrown, 0, 0, -slopeAng);
    // Heavy dark-timber bargeboards on front edge of gable
    addBox(chi, slopeLen + 0.2, 0.36, 0.38, -341.5 - gableW * 0.26, eY + eaveH + gableH * 0.5 + 0.02, 468.72, matTimber, 0, 0, slopeAng);
    addBox(chi, slopeLen + 0.2, 0.36, 0.38, -341.5 + gableW * 0.26, eY + eaveH + gableH * 0.5 + 0.02, 468.72, matTimber, 0, 0, -slopeAng);
    // Vertical half-timber stripes in gable peak
    for (let gx = -3.6; gx <= 3.61; gx += 0.9) {
      const peakH = gableH * (1 - Math.abs(gx) / (gableW * 0.5));
      if (peakH > 0.4) {
        addBox(chi, 0.18, peakH, 0.14, -341.5 + gx, eY + eaveH + peakH * 0.5, 468.82, matTimber);
      }
    }
    // Small attic window in gable peak
    addBox(chi, 0.9, 1.05, 0.22, -341.5, eY + eaveH + 2.4, 468.78, matTimber);
    addBox(chi, 0.68, 0.82, 0.25, -341.5, eY + eaveH + 2.4, 468.76, matGlass);

    // 2b. West Recessed Wing: x[-366.5, -346.0], north face z ≈ 477.2
    const wY = getH(-354.0, 477.2);
    const westWallZ = 476.95;
    addBox(chi, 20.6, 4.2, 0.55, -356.2, wY + 0.4, 477.1, matStone);
    // Half-timbering grid across west wing north facade
    for (const hOff of [3.0, 5.4, 7.7, 10.2]) {
      addBox(chi, 20.4, 0.22, 0.16, -356.2, wY + hOff, westWallZ, matTimber);
    }
    for (let px = -366.0; px <= -346.5; px += 2.15) {
      addBox(chi, 0.22, 7.5, 0.16, px, wY + 6.5, westWallZ, matTimber);
    }

    // Secondary West Tudor Gable (centered at x = -352.0)
    const wgW = 7.6;
    const wgH = 4.3;
    const wgShape = new THREE.Shape();
    wgShape.moveTo(-wgW * 0.5, 0);
    wgShape.lineTo(wgW * 0.5, 0);
    wgShape.lineTo(0, wgH);
    wgShape.closePath();
    const wgMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(wgShape, { depth: 6.0, bevelEnabled: false }), matStucco);
    wgMesh.position.set(-352.0, wY + 10.4, 477.0);
    chi.add(wgMesh);
    const wgSlope = Math.hypot(wgW * 0.5 + 0.5, wgH + 0.4);
    const wgAng = Math.atan2(wgH, wgW * 0.5);
    addBox(chi, wgSlope, 0.26, 6.6, -352.0 - wgW * 0.26, wY + 10.4 + wgH * 0.5, 480.0, matRoofBrown, 0, 0, wgAng);
    addBox(chi, wgSlope, 0.26, 6.6, -352.0 + wgW * 0.26, wY + 10.4 + wgH * 0.5, 480.0, matRoofBrown, 0, 0, -wgAng);
    addBox(chi, wgSlope + 0.15, 0.3, 0.32, -352.0 - wgW * 0.26, wY + 10.4 + wgH * 0.5, 476.86, matTimber, 0, 0, wgAng);
    addBox(chi, wgSlope + 0.15, 0.3, 0.32, -352.0 + wgW * 0.26, wY + 10.4 + wgH * 0.5, 476.86, matTimber, 0, 0, -wgAng);
    for (let gx = -2.7; gx <= 2.71; gx += 0.9) {
      const peakH = wgH * (1 - Math.abs(gx) / (wgW * 0.5));
      if (peakH > 0.35) {
        addBox(chi, 0.16, peakH, 0.14, -352.0 + gx, wY + 10.4 + peakH * 0.5, 476.92, matTimber);
      }
    }

    // Projecting 2nd-Floor Oriel Bay Window with Terracotta-Red Roof Cap (x = -352.0, z = 476.0)
    addBox(chi, 3.0, 2.3, 1.35, -352.0, wY + 6.5, 476.2, matTimber);
    addBox(chi, 2.6, 1.75, 1.4, -352.0, wY + 6.5, 476.16, matGlass);
    const orielCap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.15, 4), matTerracotta);
    orielCap.position.set(-352.0, wY + 8.2, 476.2);
    orielCap.rotation.y = Math.PI / 4;
    chi.add(orielCap);

    // 2c. Iconic Oxidized-Copper Green Conical Turret Spire (x = -358.8, z = 476.0)
    const turX = -358.8;
    const turZ = 476.1;
    const turY = getH(turX, turZ);
    const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.15, 11.2, 8), matStucco);
    turretBase.position.set(turX, turY + 4.8, turZ);
    turretBase.castShadow = true;
    chi.add(turretBase);
    // Horizontal timber bands on turret
    for (const hOff of [3.2, 5.6, 7.9, 10.2]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.14, 0.22, 8), matTimber);
      band.position.set(turX, turY + hOff, turZ);
      chi.add(band);
    }
    // Conical oxidized-copper green spire!
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.35, 5.4, 8), matCopperGreen);
    spire.position.set(turX, turY + 13.0, turZ);
    spire.castShadow = true;
    chi.add(spire);
    // Finial atop spire
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.9, 6), matCopperGreen);
    finial.position.set(turX, turY + 16.0, turZ);
    chi.add(finial);

    // 2d. Timber-Framed Covered Entry Porch, Wooden Double Door & Stone Entry Steps
    const epX = -351.8;
    const epZ = 474.3;
    const epY = getH(epX, epZ);
    // Stone foundation piers
    addBox(chi, 0.65, 2.8, 0.65, epX - 2.3, epY + 0.1, epZ - 1.3, matStone);
    addBox(chi, 0.65, 2.8, 0.65, epX + 2.3, epY + 0.1, epZ - 1.3, matStone);
    addBox(chi, 5.4, 1.8, 3.2, epX, epY - 0.6, epZ, matStone);
    // Timber posts + porch beams + shallow timber canopy roof
    addBox(chi, 0.26, 2.2, 0.26, epX - 2.3, epY + 2.5, epZ - 1.3, matTimber);
    addBox(chi, 0.26, 2.2, 0.26, epX + 2.3, epY + 2.5, epZ - 1.3, matTimber);
    addBox(chi, 5.8, 0.34, 3.6, epX, epY + 3.65, epZ, matTimber);
    addBox(chi, 6.2, 0.28, 4.0, epX, epY + 3.92, epZ, matRoofBrown);
    // Warm wooden double front door
    addBox(chi, 1.9, 2.35, 0.22, epX, epY + 1.5, 476.82, matWoodDoor);
    // Low stone terrace walls & stone steps leading down to Edgemoor Lane sidewalk
    addBox(chi, 6.4, 1.5, 0.55, epX + 0.2, epY - 0.5, 466.6, matStone);
    addBox(chi, 0.55, 1.5, 4.8, epX - 3.2, epY - 0.5, 469.0, matStone);
    for (let s = 0; s < 5; s++) {
      addBox(chi, 2.6, 0.24, 0.48, epX - 4.4, epY - 0.85 + s * 0.22, 466.5 + s * 0.45, matStone);
    }
    // Dark metal handrails along steps
    addBox(chi, 0.06, 0.06, 2.4, epX - 5.6, epY + 0.2, 467.4, matDarkMetal, -0.42, 0, 0);
    addBox(chi, 0.06, 0.06, 2.4, epX - 3.2, epY + 0.2, 467.4, matDarkMetal, -0.42, 0, 0);

    // 2e. Chi Phi Foundation Landscaping (hedges, arborvitae, ornamental tree)
    addShrubCluster(-341.0, 466.4, 2.8, 1.2, 1.4, true);
    addShrubCluster(-345.0, 466.6, 1.3, 1.6, 1.2, true);
    addShrubCluster(-359.5, 470.0, 3.4, 1.8, 1.8, true);
    addShrubCluster(-363.8, 470.5, 2.4, 1.6, 1.6, true);
    // Pyramidal evergreen cypress at east corner of Chi Phi
    addPineTree(-333.2, 466.8, 5.2, 1.15);
    // Ornamental leafy tree in front of east gable
    addDeciduousTree(-337.2, 466.5, 6.2, 2.1, 2);

    // 2f. Concrete Retaining Wall + Terraced Steps East of Chi Phi (x = -331 to -323)
    {
      const rY = getH(-327.0, 465.2);
      addBox(chi, 0.55, 2.6, 6.4, -330.8, rY + 0.35, 467.5, matConcrete);
      for (let s = 0; s < 7; s++) {
        addBox(chi, 1.6, 0.22, 0.52, -329.6, rY - 0.35 + s * 0.26, 464.5 + s * 0.52, matConcrete);
      }
      // Silver SUV parked on the upper pad east of Chi Phi (matches real_120 & real_180!)
      addParkedCar(-326.8, 470.6, Math.PI * 0.52, 0xc7ccd1, true);
    }

    group.add(chi);
  }

  // =========================================================================
  // 3. EDGEMOOR LANE & DRIVEWAY STREETSCAPE
  //    Sidewalks, Granite Curbs, Wooden Utility Poles + Streetlight + Wires,
  //    Ithaca Parking Meters, Parked Cars, Lush West Shrub Bank & Mature Trees
  // =========================================================================
  {
    // 3a. Concrete Sidewalk & Granite Curb along south side of Edgemoor Lane (in front of Chi Phi)
    // following the lane's slight diagonal
    const walkSlope = (462.7 - 464.2) / (-314 - -366);
    const walkZ = (x) => 464.2 + (x + 366) * walkSlope;
    const walkYaw = -Math.atan(walkSlope);
    for (let sx = -366; sx <= -314; sx += 4.0) {
      const sz = walkZ(sx);
      const sy = getH(sx, sz);
      const grade = Math.atan((getH(sx + 2, walkZ(sx + 2)) - getH(sx - 2, walkZ(sx - 2))) / 4);
      addBox(group, 4.1, 0.65, 2.1, sx, sy - 0.22, sz, matConcrete, 0, walkYaw, grade);
      addBox(group, 4.1, 0.72, 0.22, sx, sy - 0.19, sz - 1.08, matCurb, 0, walkYaw, grade);
    }

    // 3b. Sloped Granite Curb along SW lawn edge of 112 Edgemoor Lane
    const swLawnCurb = [
      [-333.2, 441.5],
      [-332.4, 445.5],
      [-331.5, 449.5],
      [-330.6, 453.2],
      [-326.5, 453.4],
      [-322.0, 453.2],
      [-317.5, 453.0],
      [-313.0, 452.8],
    ];
    for (let i = 0; i < swLawnCurb.length - 1; i++) {
      addSlopedCurb(swLawnCurb[i][0], swLawnCurb[i][1], swLawnCurb[i + 1][0], swLawnCurb[i + 1][1]);
    }

    // 3c. Curved Sloped Granite Curb on west verge of driveway entrance
    const westCurbPts = [
      [-344.4, 454.4],
      [-342.8, 453.8],
      [-342.3, 450.8],
      [-342.5, 447.6],
      [-342.8, 444.4],
      [-343.0, 441.2],
    ];
    for (let i = 0; i < westCurbPts.length - 1; i++) {
      addSlopedCurb(westCurbPts[i][0], westCurbPts[i][1], westCurbPts[i + 1][0], westCurbPts[i + 1][1]);
    }

    // 3d. Wooden Utility Poles + Cobra-Head Streetlight + Overhead Power Lines
    // Pole 1: West grass verge of driveway entrance (prominent in real_000 & real_300!)
    const p1x = -343.6;
    const p1z = 448.6;
    const p1y = getH(p1x, p1z);
    const pole1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 11.2, 8), matPoleWood);
    pole1.position.set(p1x, p1y + 4.4, p1z);
    pole1.castShadow = true;
    group.add(pole1);
    addBox(group, 1.8, 0.14, 0.14, p1x, p1y + 9.4, p1z, matPoleWood, 0, 0.3, 0);
    // Diagonal guy wire descending to west embankment
    const guyTop = new THREE.Vector3(p1x, p1y + 8.6, p1z);
    const guyBot = new THREE.Vector3(p1x - 3.6, getH(p1x - 3.6, p1z - 2.2) - 0.2, p1z - 2.2);
    addOverheadWire(guyTop, guyBot);

    // Pole 2: SE corner of 112 Edgemoor lawn along Edgemoor Lane (real_060 & real_120!)
    const p2x = -319.5;
    const p2z = 452.6;
    const p2y = getH(p2x, p2z);
    const pole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 11.2, 8), matPoleWood);
    pole2.position.set(p2x, p2y + 4.4, p2z);
    pole2.castShadow = true;
    group.add(pole2);
    addBox(group, 1.8, 0.14, 0.14, p2x, p2y + 9.4, p2z, matPoleWood);
    // Curved aluminum streetlight arm extending over Edgemoor Lane
    addBox(group, 0.08, 0.08, 2.8, p2x, p2y + 8.6, p2z + 1.4, matSteel, -0.18, 0, 0);
    addBox(group, 0.28, 0.14, 0.62, p2x, p2y + 8.85, p2z + 2.75, matSteel);
    const lampBulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.36), matLampGlow);
    lampBulb.position.set(p2x, p2y + 8.75, p2z + 2.78);
    group.add(lampBulb);
    const lampHalo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), warmHaloMat);
    lampHalo.position.set(p2x, p2y + 8.65, p2z + 2.78);
    lampHalo.scale.set(1.25, 0.72, 1.25);
    lampHalo.castShadow = false;
    lampHalo.receiveShadow = false;
    group.add(lampHalo);

    // Overhead power lines spanning Pole 1 <-> Pole 2 and extending west/east
    const p1TopA = new THREE.Vector3(p1x, p1y + 9.4, p1z);
    const p2TopA = new THREE.Vector3(p2x, p2y + 9.4, p2z);
    const p1TopB = new THREE.Vector3(p1x, p1y + 8.7, p1z);
    const p2TopB = new THREE.Vector3(p2x, p2y + 8.7, p2z);
    addOverheadWire(p1TopA, p2TopA);
    addOverheadWire(p1TopB, p2TopB);
    addOverheadWire(p1TopA, new THREE.Vector3(-368, getH(-368, 456) + 9.5, 456));
    addOverheadWire(p2TopA, new THREE.Vector3(-296, getH(-296, 452) + 9.5, 452));

    // 3e. Double-Head Ithaca Parking Meters along Edgemoor Lane south sidewalk
    addParkingMeter(-341.0, 462.1, 0);
    addParkingMeter(-330.2, 462.0, 0);
    addParkingMeter(-318.0, 461.9, 0);

    // 3f. Parked Vehicles (matching Street View)
    // Dark blue sedan parked on south curb of Edgemoor Lane, whose level asphalt sits ~0.49m above the DEM here (real_060, real_120)
    addParkedCar(-314.8, 460.0, Math.PI * 0.5, 0x263f63, false, 0.49);
    // Cars parked in the north/west driveway lot (real_000, real_060, real_300)
    addParkedCar(-347.2, 422.8, Math.PI * 0.48, 0x9e2a2b, false);
    addParkedCar(-355.5, 424.2, Math.PI * 0.5, 0x3b424c, true);

    // 3g. Lush Dense West Embankment Shrub Bank & Mature Deciduous/Pine Canopy Trees
    // Kept clear of driveway & 3rd-person camera radius while framing 0°, 240°, 300°
    const westShrubs = [
      [-348.2, 447.2, 2.3, 1.7, 2.4, false],
      [-349.0, 443.2, 2.4, 1.8, 2.5, true],
      [-349.2, 439.0, 2.3, 1.7, 2.4, false],
      [-348.8, 436.2, 2.2, 1.6, 2.3, true],
      [-351.2, 449.2, 2.6, 1.9, 2.7, true],
      [-354.5, 450.0, 2.8, 2.0, 2.7, false],
      [-358.2, 450.6, 2.7, 1.9, 2.6, true],
      [-362.5, 451.2, 2.6, 1.9, 2.6, false],
      [-352.5, 441.5, 2.8, 2.0, 2.9, false],
      [-353.0, 436.7, 2.6, 1.8, 2.6, true],
    ];
    for (const [sx, sz, rx, ry, rz, dark] of westShrubs) {
      addShrubCluster(sx, sz, rx, ry, rz, dark);
    }

    // Towering mature canopy trees lining west embankment, north of 112 Edgemoor, and flanking Chi Phi
    addDeciduousTree(-353.5, 447.8, 16.5, 5.2, 1);   // Giant maple overhanging west Edgemoor Ln (real_240 & real_300)
    addDeciduousTree(-363.0, 450.0, 14.5, 4.6, 2);   // West hillside tree
    addDeciduousTree(-349.5, 436.0, 13.5, 4.2, 3);   // North-west driveway canopy
    addPineTree(-329.0, 417.0, 17.5, 3.2);           // Tall spruce behind NW corner of 112 Edgemoor (real_000 & real_060!)
    addDeciduousTree(-321.5, 416.5, 15.0, 4.8, 1);   // Mature tree behind 112 Edgemoor
    addDeciduousTree(-310.5, 417.5, 14.0, 4.4, 2);   // Tree behind NE of 112 Edgemoor
    addDeciduousTree(-369.5, 471.0, 15.5, 4.8, 3);   // Mature tree west of Chi Phi (real_180 & real_240)
    addDeciduousTree(-321.0, 469.5, 14.5, 4.6, 1);   // Mature tree east of Chi Phi (real_120)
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
        matLampGlow.emissiveIntensity += (glowTarget - matLampGlow.emissiveIntensity) * blend;
        const blueHaloTarget = isNight ? 0.34 : (isSunset ? 0.2 : 0.08);
        const blueGlowTarget = isNight ? 2.7 : (isSunset ? 2.0 : 1.2);
        blueHaloMat.opacity += (blueHaloTarget - blueHaloMat.opacity) * blend;
        matBlueBeacon.emissiveIntensity += (blueGlowTarget - matBlueBeacon.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
