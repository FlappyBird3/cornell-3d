import * as THREE from 'three';

// Street View Point 030 (42.449798, -76.488533 | local x = -323.1, z = -200.1)
// Spur driveway & parking turnaround beside Sigma Pi Fraternity (730 University Ave),
// Watermargin Cooperative, Theta Delta Chi, and the West Campus / University Ave hillside.

export const BUILDING_OVERRIDES = {
  'Sigma Pi Fraternity': {
    wallColor: '#f0eee8',
    trimColor: '#2c3038',
    roofColor: '#3c414a',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: true,
    stories: 3,
  },
  'Watermargin Cooperative': {
    wallColor: '#e2dcd0',
    trimColor: '#3f3730',
    roofColor: '#464b52',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: false,
    stories: 4,
  },
  'Theta Delta Chi Fraternity': {
    wallColor: '#a6977e',
    trimColor: '#4b3b2d',
    roofColor: '#525760',
    roofStyle: 'gothic_steep',
    windowStyle: 'brick_punched',
    hasDormers: true,
    hasPortico: false,
    stories: 3,
  },
};

// Build a terrain-hugging sloped quad (asphalt apron or sidewalk segment) with sunken skirt
function makeSlopedPad(getHeight, corners, thickness, offsetY, mat, skirtMat) {
  const grp = new THREE.Group();
  const [c0, c1, c2, c3] = corners;
  const h0 = getHeight(c0[0], c0[1]) + offsetY;
  const h1 = getHeight(c1[0], c1[1]) + offsetY;
  const h2 = getHeight(c2[0], c2[1]) + offsetY;
  const h3 = getHeight(c3[0], c3[1]) + offsetY;

  const topVerts = new Float32Array([
    c0[0], h0, c0[1],
    c2[0], h2, c2[1],
    c1[0], h1, c1[1],
    c0[0], h0, c0[1],
    c3[0], h3, c3[1],
    c2[0], h2, c2[1],
  ]);
  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.BufferAttribute(topVerts, 3));
  topGeo.computeVertexNormals();
  // Ensure normals always point upward regardless of corner ordering
  const nAttr = topGeo.getAttribute('normal');
  if (nAttr && nAttr.getY(0) < 0) {
    const flipped = new Float32Array([
      c0[0], h0, c0[1],
      c1[0], h1, c1[1],
      c2[0], h2, c2[1],
      c0[0], h0, c0[1],
      c2[0], h2, c2[1],
      c3[0], h3, c3[1],
    ]);
    topGeo.setAttribute('position', new THREE.BufferAttribute(flipped, 3));
    topGeo.computeVertexNormals();
  }
  const topMesh = new THREE.Mesh(topGeo, mat);
  topMesh.receiveShadow = true;
  grp.add(topMesh);

  // Sunken skirt around all 4 edges so pad never floats on slopes
  const ring = [
    [c0[0], h0, c0[1]],
    [c1[0], h1, c1[1]],
    [c2[0], h2, c2[1]],
    [c3[0], h3, c3[1]],
  ];
  const skirtVerts = [];
  for (let i = 0; i < 4; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % 4];
    skirtVerts.push(
      a[0], a[1], a[2],
      b[0], b[1], b[2],
      b[0], b[1] - thickness, b[2],
      a[0], a[1], a[2],
      b[0], b[1] - thickness, b[2],
      a[0], a[1] - thickness, a[2]
    );
  }
  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtVerts, 3));
  skirtGeo.computeVertexNormals();
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat || mat);
  skirtMesh.receiveShadow = true;
  skirtMesh.castShadow = true;
  grp.add(skirtMesh);
  return grp;
}

// Build a terrain-following stone retaining wall or concrete curb strip along polyline points
function addWallStrip(parent, getHeight, pts, width, aboveH, sinkH, mat, capMat = null) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const h1 = getHeight(x1, z1);
    const h2 = getHeight(x2, z2);
    const topY = Math.max(h1, h2) + aboveH;
    const botY = Math.min(h1, h2) - sinkH;
    const totalH = topY - botY;

    const wall = new THREE.Mesh(new THREE.BoxGeometry(len + 0.08, totalH, width), mat);
    wall.position.set(mx, botY + totalH * 0.5, mz);
    wall.rotation.y = -Math.atan2(dz, dx);
    wall.castShadow = true;
    wall.receiveShadow = true;
    parent.add(wall);

    if (capMat) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.14, 0.14, width + 0.12), capMat);
      cap.position.set(mx, topY + 0.07, mz);
      cap.rotation.y = -Math.atan2(dz, dx);
      cap.castShadow = true;
      cap.receiveShadow = true;
      parent.add(cap);
    }
  }
}

// Multi-canopy mature deciduous tree (grounded with sunk trunk base)
function addDeciduousTree(parent, getHeight, x, z, scale = 1.0, foliageColor = 0x3f6b32, trunkMat) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const trunkH = 4.6 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.34 * scale, trunkH + 1.4, 7),
    trunkMat
  );
  trunk.position.y = (trunkH - 1.4) * 0.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.86 });
  const leafMatAlt = new THREE.MeshStandardMaterial({
    color: new THREE.Color(foliageColor).offsetHSL(0.015, -0.04, 0.05),
    roughness: 0.88,
  });

  const lobes = [
    [0, trunkH + 1.4 * scale, 0, 2.7 * scale, leafMat],
    [-1.4 * scale, trunkH + 0.8 * scale, 0.9 * scale, 2.0 * scale, leafMatAlt],
    [1.5 * scale, trunkH + 0.9 * scale, -0.8 * scale, 2.1 * scale, leafMat],
    [0.5 * scale, trunkH + 0.6 * scale, 1.5 * scale, 1.8 * scale, leafMatAlt],
    [-0.9 * scale, trunkH + 2.3 * scale, -0.7 * scale, 1.9 * scale, leafMat],
  ];
  for (const [lx, ly, lz, r, mat] of lobes) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    m.position.set(lx, ly, lz);
    m.scale.set(1.05, 0.86, 1.0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  parent.add(g);
}

// Evergreen pine/spruce tree
function addPineTree(parent, getHeight, x, z, scale = 1.0, trunkMat, pineMat) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.26 * scale, 3.2 * scale + 1.2, 6), trunkMat);
  trunk.position.y = (3.2 * scale - 1.2) * 0.5;
  trunk.castShadow = true;
  g.add(trunk);

  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry((2.1 - i * 0.42) * scale, (2.6 - i * 0.25) * scale, 7),
      pineMat
    );
    cone.position.y = (2.4 + i * 1.45) * scale;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  }
  parent.add(g);
}

// Parked vehicle (SUV / Jeep / Sedan) grounded to terrain pitch
function addParkedCar(parent, getHeight, x, z, yaw, bodyColor, isSUV = false) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  // Approximate local slope pitch along vehicle axis
  const fx = x - Math.sin(yaw) * 1.8;
  const fz = z - Math.cos(yaw) * 1.8;
  const bx = x + Math.sin(yaw) * 1.8;
  const bz = z + Math.cos(yaw) * 1.8;
  const pitch = Math.atan2(getHeight(fx, fz) - getHeight(bx, bz), 3.6);
  g.rotation.x = pitch;

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1d2633, roughness: 0.15, metalness: 0.6 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.3, metalness: 0.7 });

  const bodyH = isSUV ? 0.82 : 0.65;
  const bodyLen = isSUV ? 4.4 : 4.3;
  const bodyW = isSUV ? 1.88 : 1.8;

  const lower = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyLen), bodyMat);
  lower.position.y = 0.38 + bodyH * 0.5;
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  const cabinH = isSUV ? 0.68 : 0.52;
  const cabinLen = isSUV ? 2.55 : 2.1;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.14, cabinH, cabinLen), glassMat);
  cabin.position.set(0, 0.38 + bodyH + cabinH * 0.48, isSUV ? 0.18 : 0.1);
  cabin.castShadow = true;
  g.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.18, 0.1, cabinLen - 0.1), bodyMat);
  roof.position.set(0, 0.38 + bodyH + cabinH + 0.02, isSUV ? 0.18 : 0.1);
  g.add(roof);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);
  wheelGeo.rotateZ(Math.PI * 0.5);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10);
  rimGeo.rotateZ(Math.PI * 0.5);
  for (const wx of [-bodyW * 0.48, bodyW * 0.48]) {
    for (const wz of [-1.32, 1.32]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.36, wz);
      w.castShadow = true;
      g.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.position.set(wx, 0.36, wz);
      g.add(r);
    }
  }
  parent.add(g);
}

// Rustic wooden picnic table (matching Sigma Pi front lawn in Street View)
function addPicnicTable(parent, getHeight, x, z, yaw, woodMat) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.85), woodMat);
  top.position.y = 0.76;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  for (const bz of [-0.68, 0.68]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.28), woodMat);
    bench.position.set(0, 0.44, bz);
    bench.castShadow = true;
    g.add(bench);
  }
  for (const lx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 1.45), woodMat);
    leg.position.set(lx, 0.16, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  parent.add(g);
}

// Campus pedestrian post-top lantern
function addCampusLamp(parent, getHeight, nightLights, x, z, poleMat, globeMat) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.4, 8), poleMat);
  base.position.y = 0.1;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 3.8, 8), poleMat);
  pole.position.y = 2.0;
  pole.castShadow = true;
  g.add(pole);

  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), globeMat);
  globe.position.y = 4.02;
  g.add(globe);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 8), poleMat);
  cap.position.y = 4.26;
  g.add(cap);

  if (Array.isArray(nightLights)) {
    nightLights.push(globeMat);
  }
  parent.add(g);
}

// Wooden utility pole with transformer, crossarm, and cobra-head street light
function addUtilityPole(parent, getHeight, x, z, yaw, hasTransformer, woodMat, metalMat) {
  const y = getHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 11.2, 8), woodMat);
  pole.position.y = 4.6;
  pole.castShadow = true;
  g.add(pole);

  const crossarm = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.12), woodMat);
  crossarm.position.set(0, 9.6, 0);
  g.add(crossarm);

  if (hasTransformer) {
    const xfmr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.95, 10), metalMat);
    xfmr.position.set(0.32, 8.75, 0);
    xfmr.castShadow = true;
    g.add(xfmr);
  }

  // Streetlight mast arm
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), metalMat);
  arm.rotation.z = Math.PI * 0.42;
  arm.position.set(-1.05, 8.6, 0);
  g.add(arm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.24), metalMat);
  head.position.set(-2.15, 8.85, 0);
  g.add(head);

  parent.add(g);
  return new THREE.Vector3(x, y + 9.6, z);
}

export function buildSector(ctx) {
  const { getHeight, makeSignTexture, nightLights } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_030';

  // Shared materials
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.92, side: THREE.DoubleSide });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xc5c1b8, roughness: 0.88, side: THREE.DoubleSide });
  const stoneWallMat = new THREE.MeshStandardMaterial({ color: 0x7e7a70, roughness: 0.92 });
  const stoneCapMat = new THREE.MeshStandardMaterial({ color: 0xb9b2a2, roughness: 0.82 });
  const whiteWallMat = new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.72 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.65 });
  const glassWinMat = new THREE.MeshStandardMaterial({ color: 0x233042, roughness: 0.2, metalness: 0.45 });
  const woodPoleMat = new THREE.MeshStandardMaterial({ color: 0x6f5a44, roughness: 0.9 });
  const picnicWoodMat = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 0.88 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x564434, roughness: 0.95 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2d5426, roughness: 0.92 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x244624, roughness: 0.9 });
  const metalPoleMat = new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.45, metalness: 0.6 });
  const galvMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.45, metalness: 0.65 });
  const lampGlobeMat = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: 0xffd28a,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });

  // ---------------------------------------------------------------------------
  // 1. PARKING TURNAROUND APRON AT NORTH END OF SPUR (-323.1, -200.1)
  // Smoothly caps the abrupt road termination and gives Sigma Pi / hillside lot
  // ---------------------------------------------------------------------------
  // Subdivide parking apron into a 4x4 terrain-hugging mesh so it follows the hillside cleanly
  const [a0, a1, a2, a3] = [
    [-332.2, -214.0],
    [-315.4, -212.6],
    [-316.2, -198.2],
    [-330.8, -199.4],
  ];
  const bilerp = (u, v) => [
    (1 - u) * (1 - v) * a0[0] + u * (1 - v) * a1[0] + u * v * a2[0] + (1 - u) * v * a3[0],
    (1 - u) * (1 - v) * a0[1] + u * (1 - v) * a1[1] + u * v * a2[1] + (1 - u) * v * a3[1],
  ];
  const N = 4;
  for (let iu = 0; iu < N; iu++) {
    for (let iv = 0; iv < N; iv++) {
      const cell = [
        bilerp(iu / N, iv / N),
        bilerp((iu + 1) / N, iv / N),
        bilerp((iu + 1) / N, (iv + 1) / N),
        bilerp(iu / N, (iv + 1) / N),
      ];
      group.add(makeSlopedPad(getHeight, cell, 0.9, 0.08, asphaltMat, concreteMat));
    }
  }

  // Painted parking stall stripes & concrete wheel stops
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.8 });
  const wheelStopPositions = [
    [-318.2, -206.5, -Math.PI * 0.48],
    [-318.8, -211.0, -Math.PI * 0.48],
    [-329.0, -207.5, Math.PI * 0.52],
    [-329.6, -211.8, Math.PI * 0.52],
  ];
  for (const [wx, wz, wyaw] of wheelStopPositions) {
    const sy = getHeight(wx, wz) + 0.14;
    const stop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.22), concreteMat);
    stop.position.set(wx + Math.sin(wyaw) * 1.9, sy, wz + Math.cos(wyaw) * 1.9);
    stop.rotation.y = wyaw;
    stop.castShadow = true;
    stop.receiveShadow = true;
    group.add(stop);
  }

  // 4 parked vehicles (matching Street View black Jeep Wrangler + SUVs/sedans)
  addParkedCar(group, getHeight, -318.2, -206.5, -Math.PI * 0.48, 0x1e2024, true);  // Black Jeep/SUV
  addParkedCar(group, getHeight, -318.8, -211.0, -Math.PI * 0.48, 0xc8ccd0, true);  // Silver SUV
  addParkedCar(group, getHeight, -329.0, -207.5, Math.PI * 0.52, 0x263954, false);  // Navy sedan
  addParkedCar(group, getHeight, -329.6, -211.8, Math.PI * 0.52, 0x6f757d, false);  // Slate gray sedan

  // ---------------------------------------------------------------------------
  // 2. CONCRETE CURBS & EAST PEDESTRIAN SIDEWALK ALONG THE SPUR
  // Road centerline: (-316.7, -152.8) -> (-323.1, -200.1), width = 5.0m (±2.5m)
  // ---------------------------------------------------------------------------
  const roadEdgePt = (t, lateralOffset) => {
    const cx = -316.7 + (-323.1 - (-316.7)) * t;
    const cz = -152.8 + (-200.1 - (-152.8)) * t;
    // Right-hand (east) normal = (0.991, -0.134)
    return [cx + 0.991 * lateralOffset, cz - 0.134 * lateralOffset];
  };

  // East & West road curbs from t=0.20 (z≈-162) to t=0.98 (z≈-199)
  const eastCurbPts = [];
  const westCurbPts = [];
  for (let i = 0; i <= 8; i++) {
    const t = 0.20 + (0.78 * i) / 8;
    eastCurbPts.push(roadEdgePt(t, 2.68));
    westCurbPts.push(roadEdgePt(t, -2.68));
  }
  addWallStrip(group, getHeight, eastCurbPts, 0.24, 0.16, 0.65, concreteMat);
  addWallStrip(group, getHeight, westCurbPts, 0.24, 0.16, 0.65, concreteMat);

  // Parking apron perimeter curbs subdivided into short segments so they follow the slope cleanly
  const subdivideEdge = (pA, pB, steps) => {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      out.push([pA[0] + (pB[0] - pA[0]) * f, pA[1] + (pB[1] - pA[1]) * f]);
    }
    return out;
  };
  addWallStrip(group, getHeight, subdivideEdge([-330.8, -199.4], [-332.2, -214.0], 6), 0.24, 0.16, 0.7, concreteMat);
  addWallStrip(group, getHeight, subdivideEdge([-332.2, -214.0], [-315.4, -212.6], 7), 0.24, 0.16, 0.7, concreteMat);
  addWallStrip(group, getHeight, subdivideEdge([-315.4, -212.6], [-316.2, -198.2], 6), 0.24, 0.16, 0.7, concreteMat);

  // Concrete pedestrian sidewalk along east verge of spur (t=0.22..0.96, lateral +3.2..+4.7m)
  for (let i = 0; i < 6; i++) {
    const t0 = 0.22 + (0.74 * i) / 6;
    const t1 = 0.22 + (0.74 * (i + 1)) / 6;
    const seg = [
      roadEdgePt(t0, 3.15),
      roadEdgePt(t0, 4.65),
      roadEdgePt(t1, 4.65),
      roadEdgePt(t1, 3.15),
    ];
    group.add(makeSlopedPad(getHeight, seg, 0.85, 0.08, concreteMat));
  }

  // Branch walkway & steps from sidewalk up to Sigma Pi west entry (-315.5,-195) -> (-308.5,-195.5)
  group.add(makeSlopedPad(getHeight, [
    [-316.0, -196.4], [-308.2, -196.8], [-308.0, -194.6], [-315.8, -194.2],
  ], 1.1, 0.08, concreteMat));

  // Storm drain grates along east curb
  const grateMat = new THREE.MeshStandardMaterial({ color: 0x45494e, roughness: 0.7, metalness: 0.5 });
  for (const t of [0.35, 0.72]) {
    const [gx, gz] = roadEdgePt(t, 2.35);
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.75), grateMat);
    grate.position.set(gx, getHeight(gx, gz) + 0.04, gz);
    group.add(grate);
  }

  // ---------------------------------------------------------------------------
  // 3. SIGMA PI FRATERNITY (730 UNIVERSITY AVE) BESPOKE MASSING & GROUNDS
  // White parapeted west terrace wing with rooftop balustrade, entry porch/ramp,
  // dark green manicured hedge, fraternity sign, and front lawn picnic tables.
  // ---------------------------------------------------------------------------
  const spAngle = -Math.atan2(-191.3 - (-180.4), -309.5 - (-305.4)); // aligns with west wing

  // White parapeted sunroom / terrace wing on Sigma Pi's west courtyard notch
  {
    const wx = -304.2;
    const wz = -195.6;
    const wy = getHeight(wx, wz);
    const wing = new THREE.Group();
    wing.position.set(wx, wy, wz);
    wing.rotation.y = spAngle;

    // Main white stucco volume sunk 2.4m for slope grounding
    const wH = 4.2;
    const sink = 2.4;
    const body = new THREE.Mesh(new THREE.BoxGeometry(7.6, wH + sink, 6.2), whiteWallMat);
    body.position.y = (wH - sink) * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    wing.add(body);

    // Parapet cornice trim
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.22, 6.5), whiteWallMat);
    cornice.position.y = wH + 0.08;
    cornice.castShadow = true;
    wing.add(cornice);

    // White rooftop balustrade piers & rails (distinctive feature in Street View!)
    for (const px of [-3.6, -1.8, 0, 1.8, 3.6]) {
      for (const pz of [-2.95, 2.95]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.32), whiteWallMat);
        pier.position.set(px, wH + 0.62, pz);
        pier.castShadow = true;
        wing.add(pier);
      }
    }
    for (const pz of [-2.95, 2.95]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.1, 0.14), whiteWallMat);
      rail.position.set(0, wH + 0.98, pz);
      wing.add(rail);
    }
    for (const px of [-3.6, 3.6]) {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 6.1), whiteWallMat);
      sideRail.position.set(px, wH + 0.98, 0);
      wing.add(sideRail);
    }

    // Multi-pane windows with black shutters facing the lawn & road
    for (const xOff of [-2.2, 0, 2.2]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.75, 0.14), glassWinMat);
      win.position.set(xOff, 2.1, -3.12);
      wing.add(win);
      for (const sx of [-0.74, 0.74]) {
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.78, 0.16), darkTrimMat);
        shutter.position.set(xOff + sx, 2.1, -3.12);
        wing.add(shutter);
      }
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.24), whiteWallMat);
      sill.position.set(xOff, 1.18, -3.16);
      wing.add(sill);
    }

    // Side accessibility ramp & black iron handrail
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 4.6), concreteMat);
    ramp.position.set(-4.35, 0.25, -0.4);
    ramp.rotation.x = 0.16;
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    wing.add(ramp);

    const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 4.6), metalPoleMat);
    handrail.position.set(-5.0, 1.85, -0.4);
    handrail.rotation.x = 0.16;
    wing.add(handrail);
    for (const rz of [-2.4, -0.4, 1.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.06), metalPoleMat);
      post.position.set(-5.0, 1.35 + rz * -0.14, rz);
      wing.add(post);
    }

    group.add(wing);
  }

  // Dark green manicured privet/cedar hedge bordering Sigma Pi driveway & lawn
  addWallStrip(group, getHeight, [
    [-304.8, -203.2],
    [-296.0, -206.4],
    [-287.0, -209.2],
  ], 1.35, 2.35, 1.5, hedgeMat);

  addWallStrip(group, getHeight, [
    [-311.2, -190.8],
    [-308.6, -184.2],
    [-305.5, -178.6],
  ], 1.1, 1.45, 1.2, hedgeMat);

  // Dark green Sigma Pi / 730 University Ave sign plaque near front lawn corner
  if (typeof makeSignTexture === 'function') {
    const signTex = makeSignTexture('SIGMA PI  730 UNIV AVE', '#1d4628', '#f2efe8', 512, 160);
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 });
    const sx = -311.6;
    const sz = -194.2;
    const sy = getHeight(sx, sz);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.72, 0.12), signMat);
    signBoard.position.set(sx, sy + 1.15, sz);
    signBoard.rotation.y = -0.35;
    signBoard.castShadow = true;
    group.add(signBoard);
    for (const px of [-0.65, 0.65]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.0, 0.1), darkTrimMat);
      post.position.set(sx + px * Math.cos(-0.35), sy + 0.35, sz - px * Math.sin(-0.35));
      group.add(post);
    }
  }

  // Two rustic wooden picnic tables on Sigma Pi sloped front lawn
  addPicnicTable(group, getHeight, -313.8, -187.2, 0.32, picnicWoodMat);
  addPicnicTable(group, getHeight, -312.4, -179.4, -0.22, picnicWoodMat);

  // ---------------------------------------------------------------------------
  // 4. STONE RETAINING WALLS & HILLSIDE PERIMETER FENCE
  // ---------------------------------------------------------------------------
  // West hillside stone retaining wall between spur and SW red-brick dorm
  addWallStrip(group, getHeight, [
    [-327.6, -169.5],
    [-328.8, -179.5],
    [-330.2, -190.5],
    [-331.4, -198.2],
  ], 0.55, 1.15, 2.2, stoneWallMat, stoneCapMat);

  // North hillside retaining wall behind parking turnaround
  addWallStrip(group, getHeight, [
    [-332.8, -215.0],
    [-324.0, -214.4],
    [-314.8, -213.6],
  ], 0.55, 1.35, 2.2, stoneWallMat, stoneCapMat);

  // Upper northeast hillside chain-link / metal perimeter fence (seen in Street View 0° & 60°)
  const fencePts = [
    [-309.0, -214.5],
    [-301.0, -216.2],
    [-292.5, -217.5],
  ];
  for (let i = 0; i < fencePts.length; i++) {
    const [fx, fz] = fencePts[i];
    const fy = getHeight(fx, fz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), galvMat);
    post.position.set(fx, fy + 0.8, fz);
    group.add(post);
    if (i < fencePts.length - 1) {
      const [nx, nz] = fencePts[i + 1];
      const len = Math.hypot(nx - fx, nz - fz);
      const mx = (fx + nx) * 0.5;
      const mz = (fz + nz) * 0.5;
      const my = getHeight(mx, mz);
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 6), galvMat);
      topBar.rotation.z = Math.PI * 0.5;
      topBar.rotation.y = -Math.atan2(nz - fz, nx - fx);
      topBar.position.set(mx, my + 1.85, mz);
      group.add(topBar);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. UTILITY POLES, OVERHEAD WIRES, CAMPUS LAMPS, SIGNS, HYDRANT & BIKE RACK
  // ---------------------------------------------------------------------------
  const poleTop1 = addUtilityPole(group, getHeight, -314.8, -190.5, 0.14, true, woodPoleMat, galvMat);
  const poleTop2 = addUtilityPole(group, getHeight, -313.8, -165.5, 0.14, false, woodPoleMat, galvMat);

  // Overhead power lines between the two poles
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1b1e22 });
  for (const offset of [-0.85, 0, 0.85]) {
    const pA = poleTop1.clone().add(new THREE.Vector3(offset, 0, 0));
    const pB = poleTop2.clone().add(new THREE.Vector3(offset, 0, 0));
    const mid = pA.clone().lerp(pB, 0.5);
    mid.y -= 0.75; // realistic catenary sag
    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(12));
    group.add(new THREE.Line(lineGeo, wireMat));
  }

  // Campus pedestrian post-top lamps
  addCampusLamp(group, getHeight, nightLights, -315.4, -200.4, metalPoleMat, lampGlobeMat);
  addCampusLamp(group, getHeight, nightLights, -327.6, -199.0, metalPoleMat, lampGlobeMat);
  addCampusLamp(group, getHeight, nightLights, -315.4, -178.0, metalPoleMat, lampGlobeMat);
  addCampusLamp(group, getHeight, nightLights, -312.6, -196.4, metalPoleMat, lampGlobeMat);

  // Parking permit sign at entrance to turnaround
  if (typeof makeSignTexture === 'function') {
    const parkTex = makeSignTexture('PERMIT PARKING', '#B31B1B', '#FFFFFF', 512, 160);
    const parkMat = new THREE.MeshStandardMaterial({ map: parkTex, roughness: 0.5 });
    const px = -326.8;
    const pz = -199.8;
    const py = getHeight(px, pz);
    const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 6), galvMat);
    pPost.position.set(px, py + 1.0, pz);
    group.add(pPost);
    const pPlate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 0.04), parkMat);
    pPlate.position.set(px, py + 2.15, pz);
    pPlate.rotation.y = 0.2;
    group.add(pPlate);
  }

  // Red octagonal STOP sign & fire hydrant near southern approach toward University Ave
  {
    const sx = -313.6;
    const sz = -163.8;
    const sy = getHeight(sx, sz);
    const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.0, 6), galvMat);
    sPost.position.set(sx, sy + 1.1, sz);
    group.add(sPost);
    const stopMat = new THREE.MeshStandardMaterial({ color: 0xc22026, roughness: 0.45 });
    const oct = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 8), stopMat);
    oct.rotation.x = Math.PI * 0.5;
    oct.position.set(sx, sy + 2.35, sz);
    group.add(oct);

    // Fire hydrant on west verge
    const hx = -322.0;
    const hz = -165.4;
    const hy = getHeight(hx, hz);
    const hydMat = new THREE.MeshStandardMaterial({ color: 0xb82424, roughness: 0.4, metalness: 0.3 });
    const hBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 1.05, 8), hydMat);
    hBody.position.set(hx, hy + 0.32, hz);
    hBody.castShadow = true;
    group.add(hBody);
    const hCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), hydMat);
    hCap.position.set(hx, hy + 0.84, hz);
    group.add(hCap);
  }

  // Black U-loop bike rack near Sigma Pi walkway
  {
    const rx = -313.6;
    const rz = -203.4;
    const ry = getHeight(rx, rz);
    const rack = new THREE.Group();
    rack.position.set(rx, ry, rz);
    rack.rotation.y = 0.12;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 1.1), concreteMat);
    pad.position.y = -0.08;
    rack.add(pad);
    for (let i = -2; i <= 2; i++) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 12, Math.PI), metalPoleMat);
      hoop.position.set(i * 0.58, 0.35, 0);
      hoop.rotation.y = Math.PI * 0.5;
      hoop.castShadow = true;
      rack.add(hoop);
    }
    group.add(rack);
  }

  // ---------------------------------------------------------------------------
  // 6. MATURE CAMPUS TREES & FOUNDATION SHRUBS (HUGE STREET VIEW MATCH)
  // Carefully positioned clear of road spur, parking apron, and all footprints
  // ---------------------------------------------------------------------------
  // Massive signature spreading oak/maple towering over Sigma Pi front lawn (real_0 & real_300)
  addDeciduousTree(group, getHeight, -311.4, -183.4, 1.55, 0x3b6c2c, trunkMat);

  // Lush hillside trees around the turnaround, north slope, and west/east lawns
  const trees = [
    // Northeast slope toward Watermargin & Theta Delta Chi
    [-310.2, -217.5, 1.25, 0x456e32],
    [-301.8, -221.0, 1.32, 0x527435],
    [-317.8, -222.5, 1.18, 0x4c7336],
    [-293.0, -214.2, 1.22, 0x6c7432], // subtle Oct warm olive-green
    [-324.5, -219.5, 1.05, 0x3f6830],
    // Northwest embankment toward unnamed academic building
    [-336.5, -208.5, 1.24, 0x3e6a2f],
    [-339.8, -196.2, 1.28, 0x4c7134],
    [-334.2, -188.0, 1.12, 0x5c7334],
    // West lawn beside SW brick dorm
    [-331.2, -181.5, 1.08, 0x426a30],
    [-331.8, -169.0, 1.15, 0x7a6c30], // Oct golden-amber accent seen in real_240/300
    [-326.8, -162.5, 1.05, 0x466d32],
    // East / South verge toward University Ave
    [-311.5, -171.2, 1.18, 0x3d692e],
    [-306.8, -163.5, 1.22, 0x4b7034],
    [-314.8, -209.5, 0.92, 0x487032],
  ];
  for (const [tx, tz, sc, col] of trees) {
    addDeciduousTree(group, getHeight, tx, tz, sc, col, trunkMat);
  }

  // Evergreen spruces tucked into hillside corners
  addPineTree(group, getHeight, -306.5, -219.5, 1.15, trunkMat, pineMat);
  addPineTree(group, getHeight, -335.5, -215.5, 1.05, trunkMat, pineMat);
  addPineTree(group, getHeight, -329.5, -193.5, 0.95, trunkMat, pineMat);

  // Ornamental shrubs & foundation bushes along retaining walls and lawns
  const shrubSpots = [
    [-313.0, -192.5, 0.85], [-312.2, -189.0, 0.78], [-310.8, -196.8, 0.9],
    [-327.2, -195.8, 0.82], [-328.4, -186.2, 0.88], [-326.5, -174.5, 0.8],
    [-315.2, -214.2, 0.95], [-321.5, -215.2, 0.85], [-328.8, -215.6, 0.9],
    [-313.8, -174.5, 0.76], [-312.5, -167.2, 0.82],
  ];
  for (const [bx, bz, r] of shrubSpots) {
    const by = getHeight(bx, bz);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), hedgeMat);
    bush.position.set(bx, by + r * 0.42, bz);
    bush.scale.set(1.2, 0.78, 1.15);
    bush.castShadow = true;
    bush.receiveShadow = true;
    group.add(bush);
  }

  return { group };
}
