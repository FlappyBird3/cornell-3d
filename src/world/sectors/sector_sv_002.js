import * as THREE from 'three';

// Street View Point #002: Campus Hill Apartments driveway & 709 Stewart Ave / University Ave slope
// Assigned GPS: 42.450105, -76.490035 | Local Coords: x = -446.4, z = -234.3
export const BUILDING_OVERRIDES = {
  'Campus Hill Apartments': {
    wallColor: '#5b6e7b',
    trimColor: '#dce2e6',
    roofColor: '#363c42',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
    stories: 3,
  },
  'Phi Sigma Kappa Fraternity': {
    wallColor: '#f2f1ec',
    trimColor: '#ffffff',
    roofColor: '#383d45',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    hasPortico: true,
    hasDormers: true,
  },
  'Bellayre Apartments': {
    wallColor: '#9c5645',
    trimColor: '#ddd7ca',
    roofColor: '#484b52',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
  },
};

function makeSidingCanvasTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4c5d69';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = (x % 16 === 0) ? 'rgba(20,28,34,0.28)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMulchTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4e3b2c';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#3d2d21', '#5f4836', '#69513d', '#34261c', '#574333'];
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = tones[i % tones.length];
    ctx.fillRect(x, y, 5 + (i % 6), 3 + (i % 4));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4a4d52';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const x = (i * 59) % 256;
    const y = (i * 97) % 256;
    const v = 64 + (i % 34);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_002';

  // Shared materials
  const sidingMat = new THREE.MeshStandardMaterial({
    map: makeSidingCanvasTexture(),
    color: '#607482',
    roughness: 0.84,
  });
  const darkSidingMat = new THREE.MeshStandardMaterial({ color: '#445562', roughness: 0.86 });
  const recessMat = new THREE.MeshStandardMaterial({ color: '#1b2228', roughness: 0.92 });
  const trimWhiteMat = new THREE.MeshStandardMaterial({ color: '#dfe4e8', roughness: 0.65 });
  const metalCapMat = new THREE.MeshStandardMaterial({ color: '#8e969e', roughness: 0.45, metalness: 0.6 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#c2c0b8', roughness: 0.88 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#aba89f', roughness: 0.9 });
  const mulchMat = new THREE.MeshStandardMaterial({ map: makeMulchTexture(), roughness: 0.95 });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: makeAsphaltTexture(), roughness: 0.92 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1a1d21', roughness: 0.45, metalness: 0.72 });
  const woodPoleMat = new THREE.MeshStandardMaterial({ color: '#5c4632', roughness: 0.92 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4c3c2e', roughness: 0.94 });
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: '#423328', roughness: 0.95 });
  const dumpsterMat = new THREE.MeshStandardMaterial({ color: '#24292e', roughness: 0.7, metalness: 0.35 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: new THREE.Color('#ffcf78'),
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

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#2d5726', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#396b2c', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#457a31', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#264b21', roughness: 0.9 }),
  ];
  const pineMats = [
    new THREE.MeshStandardMaterial({ color: '#1f4224', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#28522c', roughness: 0.88 }),
  ];
  const groundcoverMat = new THREE.MeshStandardMaterial({ color: '#38632a', roughness: 0.92 });

  // Helper: Terrain-conforming quad patch (sunk slightly at edges so it never floats)
  function addTerrainPatch(cx, cz, w, d, rotY, mat, yOffset = 0.08, segs = 6) {
    const geo = new THREE.PlaneGeometry(w, d, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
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
    group.add(mesh);
    return mesh;
  }

  // Helper: Concrete curb polyline
  function addCurbLine(pts, width = 0.24, height = 0.22) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const y1 = getHeight(x1, z1);
      const y2 = getHeight(x2, z2);
      const my = (y1 + y2) * 0.5;
      const slopeAngle = Math.atan2(y2 - y1, len);
      const yaw = Math.atan2(dx, dz);

      const seg = new THREE.Mesh(new THREE.BoxGeometry(width, height + 0.35, len + 0.08), curbMat);
      seg.position.set(mx, my + height * 0.5 - 0.16, mz);
      seg.rotation.order = 'YXZ';
      seg.rotation.y = yaw;
      seg.rotation.x = -slopeAngle;
      seg.receiveShadow = true;
      seg.castShadow = true;
      group.add(seg);
    }
  }

  // Helper: Multi-layered realistic deciduous tree (sunk trunk on slopes)
  function addDeciduousTree(x, z, height = 14, radius = 4.6, seed = 1) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = height * 0.48;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.075, radius * 0.13, trunkH + 2.0, 7),
      trunkMat
    );
    trunk.position.y = trunkH * 0.5 - 1.0;
    trunk.castShadow = true;
    tree.add(trunk);

    const crownY = trunkH + radius * 0.42;
    const lobeOffsets = [
      [0, 0.35, 0, 1.0],
      [0.58, -0.05, 0.32, 0.78],
      [-0.56, 0.02, 0.38, 0.76],
      [0.24, -0.1, -0.58, 0.75],
      [-0.38, 0.15, -0.45, 0.72],
      [0.08, 0.72, -0.1, 0.68],
    ];
    lobeOffsets.forEach(([ox, oy, oz, sc], idx) => {
      const ang = seed * 1.37;
      const rx = ox * Math.cos(ang) - oz * Math.sin(ang);
      const rz = ox * Math.sin(ang) + oz * Math.cos(ang);
      const lobe = new THREE.Mesh(
        new THREE.DodecahedronGeometry(radius * sc, 1),
        foliageMats[(seed + idx) % foliageMats.length]
      );
      lobe.position.set(rx * radius, crownY + oy * radius, rz * radius);
      lobe.scale.set(1.05, 0.84, 1.05);
      lobe.castShadow = true;
      lobe.receiveShadow = true;
      tree.add(lobe);
    });

    group.add(tree);
  }

  // Helper: Tall Eastern White Pine / Conifer (iconic SW corner of Campus Hill East Wing)
  function addPineTree(x, z, height = 18.5, baseRadius = 4.4) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.42, height * 0.85 + 2.2, 8),
      pineTrunkMat
    );
    trunk.position.y = height * 0.42 - 1.1;
    trunk.castShadow = true;
    tree.add(trunk);

    const tiers = 7;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const r = baseRadius * (1.0 - t * 0.74);
      const coneH = (height * 0.84) / tiers * 2.05;
      const tier = new THREE.Mesh(
        new THREE.ConeGeometry(r, coneH, 9),
        pineMats[i % pineMats.length]
      );
      tier.position.y = height * 0.20 + t * (height * 0.72);
      tier.rotation.y = i * 0.55;
      tier.castShadow = true;
      tier.receiveShadow = true;
      tree.add(tier);
    }

    group.add(tree);
  }

  // Helper: Ornamental shrub / groundcover cluster
  function addShrubCluster(x, z, r = 1.4, h = 1.1, seed = 0) {
    const y = getHeight(x, z);
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      foliageMats[seed % foliageMats.length]
    );
    bush.position.set(x, y + h * 0.35 - 0.15, z);
    bush.scale.set(1.2, h / r, 1.15);
    bush.castShadow = true;
    bush.receiveShadow = true;
    group.add(bush);
  }

  // Helper: Slender pyramidal arborvitae (seen near Phi Sigma Kappa lot)
  function addArborvitae(x, z, h = 3.4, r = 0.75) {
    const y = getHeight(x, z);
    const g = new THREE.Mesh(new THREE.ConeGeometry(r, h + 0.6, 8), pineMats[1]);
    g.position.set(x, y + h * 0.5 - 0.3, z);
    g.castShadow = true;
    group.add(g);
  }

  // Helper: Slatted wooden balcony stack + recessed alcove + chimney chase for Campus Hill Apartments
  function addApartmentBalconyBay(x, z, rotY, stories = 2, bayWidth = 4.6, bayDepth = 1.65, addChimney = true) {
    const y = getHeight(x, z);
    const bay = new THREE.Group();
    bay.position.set(x, y, z);
    bay.rotation.y = rotY;

    // Grounded dark base skirt (sunk 2.5m for steep hill)
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(bayWidth + 0.2, 4.2, bayDepth + 0.4), darkSidingMat);
    skirt.position.set(0, 0.5, -0.2);
    bay.add(skirt);

    // Side wing walls framing the balconies
    const wallH = 11.4;
    for (const sx of [-bayWidth * 0.5, bayWidth * 0.5]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH, bayDepth + 0.3), sidingMat);
      sideWall.position.set(sx, wallH * 0.5 + 0.6, bayDepth * 0.4);
      sideWall.castShadow = true;
      sideWall.receiveShadow = true;
      bay.add(sideWall);
    }

    // Balcony decks + slatted railings on 2nd and 3rd floors
    for (let fl = 0; fl < stories; fl++) {
      const fy = 4.1 + fl * 3.55;
      // Dark recessed door/window shadow behind balcony
      const recess = new THREE.Mesh(new THREE.BoxGeometry(bayWidth - 0.4, 2.6, 0.35), recessMat);
      recess.position.set(0, fy + 1.35, -0.05);
      bay.add(recess);

      // Balcony deck slab
      const slab = new THREE.Mesh(new THREE.BoxGeometry(bayWidth + 0.1, 0.24, bayDepth), darkSidingMat);
      slab.position.set(0, fy, bayDepth * 0.5);
      slab.castShadow = true;
      slab.receiveShadow = true;
      bay.add(slab);

      // Slatted front railing (matching Campus Hill's solid horizontal wood guardrails)
      const railPanel = new THREE.Mesh(new THREE.BoxGeometry(bayWidth + 0.12, 1.05, 0.14), sidingMat);
      railPanel.position.set(0, fy + 0.62, bayDepth - 0.06);
      railPanel.castShadow = true;
      bay.add(railPanel);

      const railCap = new THREE.Mesh(new THREE.BoxGeometry(bayWidth + 0.18, 0.12, 0.22), darkSidingMat);
      railCap.position.set(0, fy + 1.18, bayDepth - 0.06);
      bay.add(railCap);
    }

    // Overhanging gable/shed balcony roof cap
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(bayWidth + 0.5, 0.35, bayDepth + 0.65), darkSidingMat);
    roofCap.position.set(0, 11.9, bayDepth * 0.45);
    roofCap.rotation.x = 0.14;
    roofCap.castShadow = true;
    bay.add(roofCap);

    // Distinctive paired wood-sided chimney chase rising above roofline (SV 0° & 60°)
    if (addChimney) {
      const chase = new THREE.Mesh(new THREE.BoxGeometry(1.65, 3.4, 1.15), sidingMat);
      chase.position.set(0, 13.5, -0.55);
      chase.castShadow = true;
      bay.add(chase);

      const capTrim = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.18, 1.32), trimWhiteMat);
      capTrim.position.set(0, 15.22, -0.55);
      bay.add(capTrim);

      for (const fx of [-0.38, 0.38]) {
        const flue = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 8), metalCapMat);
        flue.position.set(fx, 15.5, -0.55);
        bay.add(flue);
      }
    }

    group.add(bay);
  }

  // Helper: 4-wheel plane-fitting vehicle DEM seating
  function seatVehicle(vehicle, x, z, yaw, halfTrack, zFront, zRear) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wheelY = (lx, lz) => getHeight(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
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

  // Helper: Realistic parked car (SUV / hatchback / sedan)
  function addParkedCar(x, z, rotY, bodyColor, isSUV = false) {
    const car = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.48 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#1f2b36', roughness: 0.15, metalness: 0.6 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });

    const len = isSUV ? 4.5 : 4.2;
    seatVehicle(car, x, z, rotY, 0.92, len * 0.31, -len * 0.31);
    const hBody = isSUV ? 0.82 : 0.68;
    const cabinH = isSUV ? 0.72 : 0.58;
    const cabinLen = isSUV ? 2.7 : 2.15;

    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.85, hBody, len), bodyMat);
    lower.position.y = 0.34 + hBody * 0.5;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.64, cabinH, cabinLen), glassMat);
    cabin.position.set(0, 0.34 + hBody + cabinH * 0.45, isSUV ? -0.25 : -0.15);
    cabin.castShadow = true;
    car.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.1, cabinLen * 0.85), bodyMat);
    roof.position.set(0, 0.34 + hBody + cabinH * 0.92, isSUV ? -0.25 : -0.15);
    car.add(roof);

    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.92, 0.92]) {
      for (const wz of [-len * 0.31, len * 0.31]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.34, wz);
        car.add(w);
      }
    }

    group.add(car);
  }

  // Helper: Pickup truck (iconic yellow-orange pickup at Campus Hill south end, SV 60° & 120°)
  function addPickupTruck(x, z, rotY, bodyColor) {
    const truck = new THREE.Group();
    seatVehicle(truck, x, z, rotY, 0.96, 1.65, -1.55);

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.42 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#1f2b36', roughness: 0.15, metalness: 0.6 });
    const bedMat = new THREE.MeshStandardMaterial({ color: '#242629', roughness: 0.88 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.78, 5.15), bodyMat);
    chassis.position.y = 0.78;
    chassis.castShadow = true;
    truck.add(chassis);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.82, 1.85), glassMat);
    cab.position.set(0, 1.54, 0.45);
    cab.castShadow = true;
    truck.add(cab);

    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 1.72), bodyMat);
    cabRoof.position.set(0, 1.96, 0.45);
    truck.add(cabRoof);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 2.05), bedMat);
    bed.position.set(0, 1.14, -1.42);
    truck.add(bed);

    const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.26, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.96, 0.96]) {
      for (const wz of [-1.55, 1.65]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.4, wz);
        truck.add(w);
      }
    }

    group.add(truck);
  }

  // Helper: Black colonial pedestrian post lamp (SV 0° & 60°)
  function addPostLamp(x, z) {
    const y = getHeight(x, z);
    const lamp = new THREE.Group();
    lamp.position.set(x, y, z);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 3.6, 8), ironMat);
    post.position.y = 1.4; // sunk 0.4m
    post.castShadow = true;
    lamp.add(post);

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.44, 6), lampGlowMat);
    lantern.position.y = 3.35;
    lamp.add(lantern);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 6), ironMat);
    cap.position.y = 3.66;
    lamp.add(cap);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), warmHaloMat);
    halo.position.y = 3.35;
    halo.castShadow = false;
    halo.receiveShadow = false;
    lamp.add(halo);

    group.add(lamp);
  }

  // =========================================================================
  // 1. CAMPUS HILL APARTMENTS — EAST WING (#136) ARCHITECTURAL MASSING
  //    West facade runs from (-435.25, -227.73) to (-433.99, -255.12), facing West (-X)
  // =========================================================================
  {
    const westFacingRot = -Math.PI / 2 + 0.046; // perpendicular to west wall
    addApartmentBalconyBay(-434.85, -234.5, westFacingRot, 2, 4.8, 1.75, true);
    addApartmentBalconyBay(-434.45, -242.5, westFacingRot, 2, 4.8, 1.75, true);
    addApartmentBalconyBay(-434.10, -250.0, westFacingRot, 2, 4.5, 1.65, false);

    // Grounded foundation skirt along entire west & south faces of East Wing (prevents slope gaps)
    const westMidY = getHeight(-434.6, -241.4);
    const westSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.5, 27.6), darkSidingMat);
    westSkirt.position.set(-434.5, westMidY - 0.6, -241.4);
    westSkirt.rotation.y = 0.046;
    group.add(westSkirt);
  }

  // =========================================================================
  // 2. CAMPUS HILL APARTMENTS — NW WING (#135) ARCHITECTURAL MASSING (SE HALF)
  //    SW facade runs from (-447.80, -249.35) toward (-498.09, -288.52)
  // =========================================================================
  {
    // Facade vector: (-50.29, -39.17); outward normal facing SW (+Z, -X): rotY = Math.PI + 0.66
    const swFacingRot = -0.66 + Math.PI; // points toward (-0.61, +0.79)
    //Wait: local +Z rotated by rotY points to (sin(rotY), cos(rotY)).
    // We want outward normal = (-0.615, +0.788), so sin(rotY) = -0.615, cos(rotY) = +0.788 => rotY = -0.662 rad!
    const nwBayRot = -0.662;
    addApartmentBalconyBay(-453.5, -253.8, nwBayRot, 2, 4.6, 1.55, true);
    addApartmentBalconyBay(-462.5, -260.8, nwBayRot, 2, 4.6, 1.55, true);
    addApartmentBalconyBay(-471.5, -267.8, nwBayRot, 2, 4.6, 1.55, false);
  }

  // =========================================================================
  // 3. MULCH EMBANKMENTS, CONCRETE CURBS & UPPER/SOUTH ASPHALT APRONS
  // =========================================================================
  // East sloped mulch embankment between Road #949 and East Wing (SV 0° & 60°)
  addTerrainPatch(-439.2, -238.5, 8.2, 27.0, 0.04, mulchMat, 0.09, 8);
  // Corner mulch island under iconic Eastern White Pine (SV 60° & 120°)
  addTerrainPatch(-438.2, -223.8, 9.0, 7.0, 0.08, mulchMat, 0.09, 5);
  // Central/West wooded earth & mulch berm inside the driveway curve (SV 0° & 300°)
  addTerrainPatch(-457.5, -228.8, 15.5, 13.0, 0.25, mulchMat, 0.09, 6);

  // Upper parking lot asphalt apron (front of NW wing, SV 0° & 60°)
  addTerrainPatch(-457.0, -248.5, 18.0, 11.5, -0.66, asphaltMat, 0.06, 6);
  // South parking apron toward Phi Sigma Kappa (SV 120° & 180°)
  addTerrainPatch(-441.5, -204.5, 25.0, 14.5, 0.06, asphaltMat, 0.06, 6);

  // Concrete curbing along East embankment & wrapping onto east road (SV 0°, 60°, 120°)
  addCurbLine([
    [-443.1, -246.0],
    [-443.4, -235.5],
    [-443.4, -226.5],
    [-442.8, -222.2],
    [-441.2, -220.6],
    [-435.5, -220.0],
    [-424.0, -219.0],
    [-414.0, -218.2],
  ]);

  // Concrete curb along inner west berm edge
  addCurbLine([
    [-449.5, -233.5],
    [-449.4, -226.0],
    [-449.8, -221.6],
    [-454.5, -220.6],
    [-463.5, -220.5],
  ]);

  // =========================================================================
  // 4. SIGNATURE TREES & SHRUBBERY (ALL 6 ANGLES)
  // =========================================================================
  // Iconic towering Eastern White Pine on East Wing SW corner island (SV 60° & 120°)
  addPineTree(-435.8, -224.8, 19.5, 4.4);
  // Secondary evergreens flanking East Wing & NW Wing (SV 0° & 60°)
  addPineTree(-438.2, -248.5, 15.5, 3.6);
  addPineTree(-444.0, -249.5, 14.0, 3.3);
  addPineTree(-431.5, -223.0, 13.5, 3.4);

  // Dense mature deciduous canopy on West/NW berm (SV 0°, 240°, 300°)
  addDeciduousTree(-456.8, -228.5, 15.5, 5.2, 1);
  addDeciduousTree(-463.5, -231.5, 16.5, 5.4, 2);
  addDeciduousTree(-469.0, -226.0, 15.0, 4.8, 3);
  addDeciduousTree(-460.5, -237.5, 14.5, 4.6, 4);
  addDeciduousTree(-468.5, -238.5, 16.0, 5.0, 5);

  // Massive SW deciduous clump between driveway entrance & Phi Sigma Kappa lot (SV 120°, 180°, 240°)
  addDeciduousTree(-457.5, -208.5, 17.5, 5.8, 6);
  addDeciduousTree(-464.0, -206.5, 15.5, 5.2, 7);
  addDeciduousTree(-468.5, -210.5, 13.5, 4.4, 8);
  addDeciduousTree(-452.5, -202.5, 14.0, 4.5, 9);

  // East hillside foliage along east driveway (SV 60° & 120°)
  addDeciduousTree(-420.5, -220.5, 13.5, 4.2, 10);
  addDeciduousTree(-412.5, -219.5, 14.5, 4.5, 11);
  addDeciduousTree(-422.5, -206.0, 14.0, 4.6, 12);

  // Low shrubs & groundcover along East Wing mulch embankment (SV 0° & 60°)
  const eastShrubs = [
    [-440.5, -238.5, 1.5, 0.9],
    [-439.8, -234.5, 1.7, 1.0],
    [-440.2, -230.2, 1.6, 0.95],
    [-439.5, -226.8, 1.5, 0.85],
    [-438.8, -242.5, 1.6, 1.0],
    [-441.0, -245.5, 1.4, 0.8],
    [-435.0, -222.5, 1.4, 0.9],
  ];
  eastShrubs.forEach(([sx, sz, sr, sh], idx) => addShrubCluster(sx, sz, sr, sh, idx));

  // Overhanging leafy shrubs on central West berm & SW clump (SV 0°, 180°, 240°, 300°)
  const westShrubs = [
    [-451.8, -231.0, 1.5, 0.95],
    [-454.5, -226.5, 1.8, 1.35],
    [-458.5, -224.2, 2.0, 1.55],
    [-464.5, -223.8, 1.9, 1.45],
    [-452.5, -235.2, 1.4, 0.85],
    [-455.5, -212.5, 1.9, 1.6],
    [-460.5, -212.0, 2.1, 1.7],
    [-465.5, -212.8, 1.8, 1.4],
  ];
  westShrubs.forEach(([sx, sz, sr, sh], idx) => addShrubCluster(sx, sz, sr, sh, idx + 3));

  // Two slender pyramidal arborvitae at south parking apron edge (SV 120° & 180°)
  addArborvitae(-444.0, -197.8, 3.6, 0.72);
  addArborvitae(-441.8, -197.6, 3.5, 0.7);

  // =========================================================================
  // 5. PARKED VEHICLES (EXACT STREET VIEW MATCHES!)
  // =========================================================================
  // Upper parking lot trio in front of NW wing (SV 0° & 60°):
  // White crossover SUV, metallic gray hatchback, silver SUV
  addParkedCar(-451.2, -245.4, 2.48, '#e8ebee', true);
  addParkedCar(-454.4, -247.9, 2.48, '#7d858d', false);
  addParkedCar(-457.8, -250.6, 2.48, '#b8bfc5', true);
  // Additional dark sedan further left in lot (SV 0° & 300°)
  addParkedCar(-463.8, -255.2, 2.48, '#26292e', false);

  // Iconic yellow-orange pickup truck + white pickup on east driveway (SV 60° & 120°)
  addPickupTruck(-429.5, -220.6, 1.62, '#e89620');
  addPickupTruck(-423.8, -220.0, 1.60, '#e3e6ea');

  // =========================================================================
  // 6. STREET FURNITURE: POST LAMPS, DUMPSTER, WHEEL STOPS, HOOP & UTILITY POLES
  // =========================================================================
  // Black colonial post lamps (SV 0° & 60°)
  addPostLamp(-450.0, -233.6);
  addPostLamp(-440.6, -222.8);

  // Dark charcoal commercial dumpster tucked against SW shrubs (SV 120° & 180°)
  {
    const dx = -453.2;
    const dz = -212.2;
    const dy = getHeight(dx, dz);
    const dump = new THREE.Group();
    dump.position.set(dx, dy, dz);
    dump.rotation.y = 0.22;

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.55, 1.45), dumpsterMat);
    body.position.y = 0.72;
    body.castShadow = true;
    body.receiveShadow = true;
    dump.add(body);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.14, 1.52), ironMat);
    lid.position.y = 1.54;
    dump.add(lid);

    // Subtle white label plate on front
    const label = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.04), trimWhiteMat);
    label.position.set(0, 1.12, 0.74);
    dump.add(label);

    group.add(dump);
  }

  // Narrow grassy divider strip + 4 concrete wheel stops + small parking sign (SV 120° & 180°)
  addTerrainPatch(-441.5, -210.8, 12.0, 1.2, 0.08, groundcoverMat, 0.1, 4);
  for (let i = 0; i < 4; i++) {
    const wx = -445.5 + i * 2.8;
    const wz = -211.0 + i * 0.22;
    const wy = getHeight(wx, wz);
    const stop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 0.26), concreteMat);
    stop.position.set(wx, wy + 0.08, wz);
    stop.rotation.y = 0.08;
    stop.castShadow = true;
    group.add(stop);
  }
  {
    const sx = -446.6;
    const sz = -210.6;
    const sy = getHeight(sx, sz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 6), ironMat);
    pole.position.set(sx, sy + 1.0, sz);
    group.add(pole);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.04), trimWhiteMat);
    sign.position.set(sx, sy + 1.95, sz);
    sign.rotation.y = 0.35;
    group.add(sign);
  }

  // Basketball hoop at south edge of Phi Sigma Kappa apron (SV 120° & 180°)
  {
    const hx = -435.5;
    const hz = -197.2;
    const hy = getHeight(hx, hz);
    const hoop = new THREE.Group();
    hoop.position.set(hx, hy, hz);
    hoop.rotation.y = -0.35;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.8, 8), ironMat);
    pole.position.y = 1.65;
    pole.castShadow = true;
    hoop.add(pole);

    const board = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 0.06), trimWhiteMat);
    board.position.set(0, 3.35, 0.35);
    hoop.add(board);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.025, 6, 14),
      new THREE.MeshStandardMaterial({ color: '#d9531e', roughness: 0.4 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 3.05, 0.65);
    hoop.add(rim);

    group.add(hoop);
  }

  // Wooden utility poles & overhead power lines along Stewart Ave (SV 180°, 240°, 300°)
  const poleCoords = [
    [-467.8, -205.5],
    [-472.4, -220.5],
    [-480.2, -234.5],
  ];
  const poleTops = [];
  for (const [px, pz] of poleCoords) {
    const py = getHeight(px, pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.19, 12.2, 8), woodPoleMat);
    pole.position.set(px, py + 5.1, pz); // sunk 1.0m
    pole.castShadow = true;
    group.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.14), woodPoleMat);
    arm.position.set(px, py + 10.6, pz);
    arm.rotation.y = 0.25;
    group.add(arm);

    poleTops.push(new THREE.Vector3(px, py + 10.6, pz));
  }
  const wireMat = new THREE.LineBasicMaterial({ color: '#1b1d20' });
  for (let i = 0; i < poleTops.length - 1; i++) {
    const a = poleTops[i];
    const b = poleTops[i + 1];
    for (const offset of [-0.7, 0.7]) {
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.45;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(a.x + offset * 0.3, a.y, a.z),
        new THREE.Vector3(mid.x + offset * 0.3, mid.y, mid.z),
        new THREE.Vector3(b.x + offset * 0.3, b.y, b.z)
      );
      const wireGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(10));
      group.add(new THREE.Line(wireGeo, wireMat));
    }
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
        lampGlowMat.emissiveIntensity += (glowTarget - lampGlowMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
