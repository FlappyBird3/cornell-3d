import * as THREE from 'three';

// Street View Point 008 — West Campus Service Drive / Stewart Ave Embankment / William T Keeton House
// Reference point: lat 42.447184, lon -76.48984 -> local (x = -430.4, z = 90.8)
// Focus radius: ~40m around (-430.4, 90.8)

export const BUILDING_OVERRIDES = {
  'William T Keeton House': {
    wallColor: '#69574e',
    trimColor: '#9c968b',
    roofColor: '#3a3f47',
    roofStyle: 'flat_parapet',
    windowStyle: 'double_hung',
    stories: 5,
    hasDormers: false,
    hasPortico: false,
  },
  'Hans Bethe House': {
    wallColor: '#756358',
    trimColor: '#a6a095',
    roofColor: '#40454e',
    windowStyle: 'double_hung',
    stories: 6,
  },
};

export function buildSector(ctx) {
  const { getHeight, makeSignTexture } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_008';

  const hAt = (x, z) => (typeof getHeight === 'function' ? getHeight(x, z) : 0);

  // Shared materials matching May 2024 Street View palette
  const darkBrickMat = new THREE.MeshStandardMaterial({ color: 0x5c4b43, roughness: 0.9, metalness: 0.04 });
  const llenrocStoneMat = new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.92, metalness: 0.04 });
  const stoneCapMat = new THREE.MeshStandardMaterial({ color: 0xb0aba1, roughness: 0.82, metalness: 0.05 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xc2beb6, roughness: 0.88, metalness: 0.03 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x9c9890, roughness: 0.86, metalness: 0.04 });
  const darkZincMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.48, metalness: 0.55 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.42, metalness: 0.72 });
  const poleGrayMat = new THREE.MeshStandardMaterial({ color: 0x6e737a, roughness: 0.45, metalness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x2a3b4c, roughness: 0.18, metalness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.82, metalness: 0.04 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x554233, roughness: 0.94, metalness: 0.02 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: 0xffdf9a,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffdfa8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: 0x4c8a36, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: 0x5d9d3c, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: 0x3d732b, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x67a841, roughness: 0.85 }),
  ];

  // Helper: place a segmented sloped wall/curb between two (x, z) points, sunk deep below terrain
  function addSlopedWall(x1, z1, x2, z2, {
    width = 0.6,
    topHeightAboveMax = 1.2,
    sink = 2.5,
    mat = llenrocStoneMat,
    capMat = stoneCapMat,
    capOverhang = 0.08,
    capThickness = 0.14,
    railing = false,
    pilasters = 0,
  } = {}) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.1) return null;
    const angle = Math.atan2(dx, dz);
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;

    const samples = [0, 0.25, 0.5, 0.75, 1];
    let minH = Infinity;
    let maxH = -Infinity;
    for (const t of samples) {
      const hy = hAt(x1 + dx * t, z1 + dz * t);
      if (hy < minH) minH = hy;
      if (hy > maxH) maxH = hy;
    }

    const bottomY = minH - sink;
    const topY = maxH + topHeightAboveMax;
    const totalH = Math.max(1.0, topY - bottomY);

    const wallGroup = new THREE.Group();
    wallGroup.position.set(mx, 0, mz);
    wallGroup.rotation.y = angle;

    const body = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, len), mat);
    body.position.y = bottomY + totalH * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    wallGroup.add(body);

    if (capMat) {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(width + capOverhang * 2, capThickness, len + 0.12),
        capMat
      );
      cap.position.y = topY + capThickness * 0.5;
      cap.castShadow = true;
      cap.receiveShadow = true;
      wallGroup.add(cap);
    }

    if (pilasters > 0) {
      for (let i = 0; i <= pilasters; i++) {
        const zOff = -len * 0.5 + (len * i) / pilasters;
        const p = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, totalH + 0.06, 0.45), mat);
        p.position.set(0, bottomY + totalH * 0.5, zOff);
        p.castShadow = true;
        p.receiveShadow = true;
        wallGroup.add(p);
      }
    }

    if (railing) {
      const railY = topY + capThickness;
      const railH = 1.05;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, len), darkMetalMat);
      topBar.position.set(0, railY + railH, 0);
      wallGroup.add(topBar);
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, len), darkMetalMat);
      midBar.position.set(0, railY + railH * 0.52, 0);
      wallGroup.add(midBar);

      const postCount = Math.max(2, Math.round(len / 2.2));
      for (let i = 0; i <= postCount; i++) {
        const zOff = -len * 0.5 + (len * i) / postCount;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, railH, 0.05), darkMetalMat);
        post.position.set(0, railY + railH * 0.5, zOff);
        wallGroup.add(post);
      }
    }

    group.add(wallGroup);
    return { topY, bottomY, wallGroup };
  }

  // Helper: terrain-following ribbon strip (sidewalk / curb / walkway)
  function addGroundRibbon(points, width, thickness, yOffset, mat) {
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = points[i];
      const [x2, z2] = points[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const segLen = Math.hypot(dx, dz);
      const steps = Math.max(1, Math.ceil(segLen / 3.0));
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        const ax = x1 + dx * t0;
        const az = z1 + dz * t0;
        const bx = x1 + dx * t1;
        const bz = z1 + dz * t1;
        const ay = hAt(ax, az) + yOffset;
        const by = hAt(bx, bz) + yOffset;
        const subLen = Math.hypot(bx - ax, bz - az, by - ay);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, thickness, subLen + 0.12), mat);
        mesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5 - thickness * 0.5 + 0.05, (az + bz) * 0.5);
        mesh.lookAt(bx, by - thickness * 0.5 + 0.05, bz);
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
  }

  // =========================================================================
  // 1. WILLIAM T KEETON HOUSE — STEPPED MASONRY PODIUM, RETAINING BASE & PORTAL
  // Eliminates hillside foundation gap and matches Street View (sv_60, sv_120)
  // =========================================================================

  // West/NW stepped dark-brick podium wall facing Stewart Ave embankment
  // Polygon edge 15 (-450.88, 123.91) -> edge 16 (-438.87, 98.63), shifted ~1.1m outward
  addSlopedWall(-451.8, 124.2, -439.7, 98.6, {
    width: 2.8,
    topHeightAboveMax: 3.4,
    sink: 3.8,
    mat: darkBrickMat,
    capMat: stoneCapMat,
    capOverhang: 0.12,
    capThickness: 0.22,
    railing: true,
    pilasters: 5,
  });

  // Lower stepped Llenroc stone retaining plinth along the west embankment base
  addSlopedWall(-453.2, 123.8, -441.5, 99.3, {
    width: 1.6,
    topHeightAboveMax: 1.35,
    sink: 3.5,
    mat: llenrocStoneMat,
    capMat: stoneCapMat,
    capOverhang: 0.08,
    capThickness: 0.16,
    pilasters: 4,
  });

  // North facade continuous masonry podium wrapping edge 16 (-438.87, 98.63) -> 17 (-427.07, 101.36) -> 18 (-392.0, 109.5)
  // Covers any foundation gap under Keeton House visible at 120°/180°/240°
  addSlopedWall(-439.5, 98.3, -429.8, 100.5, {
    width: 2.6,
    topHeightAboveMax: 2.4,
    sink: 3.8,
    mat: darkBrickMat,
    capMat: stoneCapMat,
    capOverhang: 0.1,
    capThickness: 0.2,
    railing: true,
    pilasters: 2,
  });

  addSlopedWall(-424.2, 101.8, -395.0, 108.6, {
    width: 2.4,
    topHeightAboveMax: 1.7,
    sink: 3.6,
    mat: darkBrickMat,
    capMat: stoneCapMat,
    capOverhang: 0.1,
    capThickness: 0.18,
    pilasters: 5,
  });

  // Architectural Service / Entry Portal where service road meets Keeton House north face (-427.1, 101.4)
  {
    const px = -427.1;
    const pz = 100.8;
    const py = hAt(px, pz);
    // Face outward along the service road toward (-430.4, 90.8)
    const portalAngle = Math.atan2(-430.4 - px, 90.8 - pz);
    const portal = new THREE.Group();
    portal.position.set(px, py, pz);
    portal.rotation.y = portalAngle;

    // Deep stone base plinth under portal
    const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 3.0), llenrocStoneMat);
    base.position.set(0, -1.8, 0.3);
    base.receiveShadow = true;
    portal.add(base);

    // Concrete entry apron flush with service drive
    const apron = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.4, 3.4), concreteMat);
    apron.position.set(0, -0.05, 1.8);
    apron.receiveShadow = true;
    portal.add(apron);

    // Llenroc stone flanking jamb piers
    for (const sx of [-2.9, 2.9]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.6), llenrocStoneMat);
      pier.position.set(sx, 2.2, 0.4);
      pier.castShadow = true;
      pier.receiveShadow = true;
      portal.add(pier);
    }

    // Recessed glazed double doors & transom + dark zinc framing
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.6, 0.45), darkZincMat);
    frame.position.set(0, 1.8, 0.05);
    portal.add(frame);

    const glazing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.0, 0.5), glassMat);
    glazing.position.set(0, 1.65, 0.08);
    portal.add(glazing);

    // Mullions
    for (const mx of [-1.05, 0, 1.05]) {
      const mull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.54), darkZincMat);
      mull.position.set(mx, 1.65, 0.09);
      portal.add(mull);
    }
    const transom = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.1, 0.54), darkZincMat);
    transom.position.set(0, 2.45, 0.09);
    portal.add(transom);

    // Cantilevered dark-zinc entry canopy overhang
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.32, 2.6), darkZincMat);
    canopy.position.set(0, 4.25, 1.15);
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    portal.add(canopy);

    // Canopy fascia trim & entry light
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.12, 2.7), stoneCapMat);
    fascia.position.set(0, 4.44, 1.15);
    portal.add(fascia);

    const sconce = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.35), lampGlowMat);
    sconce.position.set(0, 4.06, 1.2);
    portal.add(sconce);

    // Protective dark-steel bollards flanking the service entry
    for (const bx of [-3.3, -2.3, 2.3, 3.3]) {
      const boll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.05, 10), darkMetalMat);
      boll.position.set(bx, 0.5, 2.9);
      boll.castShadow = true;
      portal.add(boll);
    }

    // Keeton House entry plaque on canopy fascia
    if (typeof makeSignTexture === 'function') {
      const tex = makeSignTexture('WILLIAM T. KEETON HOUSE', '#2d3138', '#e8e4da', 512, 80);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 0.58),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      sign.position.set(0, 4.25, 2.52);
      portal.add(sign);
    }

    group.add(portal);
  }

  // Rooftop zinc mechanical penthouse on Keeton NW wing (matches sv_60 & sv_120 skyline)
  {
    const rx = -431.5;
    const rz = 110.0;
    const ry = hAt(rx, rz) + 19.6;
    const pent = new THREE.Mesh(new THREE.BoxGeometry(9.5, 3.2, 7.2), darkZincMat);
    pent.position.set(rx, ry, rz);
    pent.rotation.y = -0.23;
    pent.castShadow = true;
    group.add(pent);

    const louver = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.35, 7.4), stoneCapMat);
    louver.position.set(rx, ry + 1.65, rz);
    louver.rotation.y = -0.23;
    group.add(louver);
  }

  // =========================================================================
  // 2. SERVICE ROAD CURBS, RETAINING WALL, COURTYARD WALKWAY, STAIRS & FURNITURE
  // =========================================================================

  // Service road edges (road runs (-438.7, 59.6) -> (-433.4, 80.3) -> (-430.4, 90.8) -> (-427.1, 101.4))
  // Road half-width is 2.5m; place concrete curbs cleanly at ±2.75m
  const roadPts = [
    [-436.5, 68.0],
    [-433.4, 80.3],
    [-430.4, 90.8],
    [-428.2, 98.2],
  ];
  const leftCurb = roadPts.map(([x, z]) => [x + 2.7, z - 0.7]);
  const rightCurb = roadPts.map(([x, z]) => [x - 2.7, z + 0.7]);
  addGroundRibbon(leftCurb, 0.28, 0.28, 0.09, curbMat);
  addGroundRibbon(rightCurb, 0.28, 0.28, 0.09, curbMat);

  // Llenroc stone low retaining wall along west (downhill) side of service drive
  addSlopedWall(-439.8, 69.5, -434.2, 93.5, {
    width: 0.65,
    topHeightAboveMax: 0.65,
    sink: 2.2,
    mat: llenrocStoneMat,
    capMat: stoneCapMat,
    capOverhang: 0.06,
    capThickness: 0.12,
  });

  // Concrete courtyard walkway branching east from service road toward Keeton-Bethe green
  addGroundRibbon(
    [
      [-427.0, 88.5],
      [-418.0, 89.2],
      [-407.0, 91.5],
      [-395.0, 94.0],
    ],
    2.2, 0.22, 0.06, concreteMat
  );

  // Pedestrian stone steps & handrail connecting service drive (-426.5, 88.5) up to the east lawn (-421.5, 88.8)
  {
    const numSteps = 7;
    const sx0 = -426.2, sz0 = 88.5;
    const sx1 = -421.4, sz1 = 88.9;
    const y0 = hAt(sx0, sz0);
    const y1 = hAt(sx1, sz1);
    for (let i = 0; i < numSteps; i++) {
      const t = (i + 0.5) / numSteps;
      const bx = sx0 + (sx1 - sx0) * t;
      const bz = sz0 + (sz1 - sz0) * t;
      const by = y0 + (y1 - y0) * t;
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 2.4), stoneCapMat);
      step.position.set(bx, by - 1.02, bz);
      step.receiveShadow = true;
      step.castShadow = true;
      group.add(step);
    }
    // Flanking metal handrails cleanly aligned to stair slope
    for (const zOff of [-1.12, 1.12]) {
      const pA = new THREE.Vector3(sx0, y0 + 0.92, sz0 + zOff);
      const pB = new THREE.Vector3(sx1, y1 + 0.92, sz1 + zOff);
      const len = pA.distanceTo(pB);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, len), darkMetalMat);
      rail.position.copy(pA).add(pB).multiplyScalar(0.5);
      rail.lookAt(pB);
      group.add(rail);
      for (const [px, pz, py] of [[sx0, sz0 + zOff, y0], [sx1, sz1 + zOff, y1]]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), darkMetalMat);
        post.position.set(px, py + 0.2, pz);
        group.add(post);
      }
    }
  }

  // Campus benches along the east courtyard walkway
  function addBench(x, z, rotY) {
    const y = hAt(x, z);
    const b = new THREE.Group();
    b.position.set(x, y, z);
    b.rotation.y = rotY;

    const pad = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 1.0), concreteMat);
    pad.position.y = -0.38;
    pad.receiveShadow = true;
    b.add(pad);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.48), woodMat);
    seat.position.set(0, 0.46, 0);
    seat.castShadow = true;
    b.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.36, 0.07), woodMat);
    back.position.set(0, 0.78, -0.22);
    back.rotation.x = -0.15;
    back.castShadow = true;
    b.add(back);

    for (const lx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.44), darkMetalMat);
      leg.position.set(lx, 0.24, 0);
      b.add(leg);
    }
    group.add(b);
  }
  addBench(-414.5, 87.2, 0.08);
  addBench(-404.0, 89.3, 0.14);

  // Bike U-racks near Keeton north entry (-420.5, 97.5)
  {
    const bx = -420.5, bz = 97.8;
    const by = hAt(bx, bz);
    const rack = new THREE.Group();
    rack.position.set(bx, by, bz);
    rack.rotation.y = -0.22;

    const pad = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.6, 2.2), concreteMat);
    pad.position.y = -1.28;
    pad.receiveShadow = true;
    rack.add(pad);

    for (let i = -2; i <= 2; i++) {
      const ux = i * 0.95;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 14, Math.PI), darkMetalMat);
      arch.position.set(ux, 0.62, 0);
      arch.rotation.y = Math.PI / 2;
      rack.add(arch);
      for (const uz of [-0.32, 0.32]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.66, 8), darkMetalMat);
        leg.position.set(ux, 0.31, uz);
        rack.add(leg);
      }
    }
    group.add(rack);
  }

  // Cornell West Campus directional wayfinding sign near walkway junction (-425.2, 85.2)
  {
    const sx = -425.2, sz = 85.2;
    const sy = hAt(sx, sz);
    const pylon = new THREE.Group();
    pylon.position.set(sx, sy, sz);
    pylon.rotation.y = -0.85;

    for (const px of [-0.72, 0.72]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 2.6, 10), darkMetalMat);
      post.position.set(px, 0.45, 0);
      post.castShadow = true;
      pylon.add(post);
    }

    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.62, 0.1), darkMetalMat);
    panel.position.y = 1.45;
    panel.castShadow = true;
    pylon.add(panel);

    const accent = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.08, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.48 })
    );
    accent.position.y = 1.79;
    pylon.add(accent);

    if (typeof makeSignTexture === 'function') {
      const tex = makeSignTexture('WEST CAMPUS · KEETON HOUSE', '#1e2228', '#f2efe8', 512, 160);
      for (const zDir of [0.055, -0.055]) {
        const face = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.52), new THREE.MeshBasicMaterial({ map: tex }));
        face.position.set(0, 1.45, zDir);
        if (zDir < 0) face.rotation.y = Math.PI;
        pylon.add(face);
      }
    }
    group.add(pylon);
  }

  // Trash & recycling bin pair near walkway (-423.8, 91.6)
  {
    const tx = -423.8, tz = 91.6;
    for (const [ox, col] of [[-0.36, 0x2c3035], [0.36, 0x25537a]]) {
      const bin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.24, 0.95, 12),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0.35 })
      );
      const by = hAt(tx + ox, tz);
      bin.position.set(tx + ox, by + 0.05 + 0.475, tz);
      bin.castShadow = true;
      group.add(bin);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.4, 0.72), concreteMat);
      pad.position.set(tx + ox, by + 0.05 - 0.2, tz);
      pad.receiveShadow = true;
      group.add(pad);
    }
  }

  // =========================================================================
  // 3. STEWART AVENUE EAST SIDEWALK, STREET LAMPS, PARKING METERS, SIGN & CARS
  // Matches sv_0, sv_60, sv_120, sv_180 (within 33–39m west of our point)
  // =========================================================================

  // Stewart Ave centerline runs (-465.7, 150.0) -> (-467.9, 71.4), width = 8.0m
  // East curb line is at x_center + 4.0 -> ~ -463.4 at z=90
  const stewartEastX = (z) => -467.9 + ((z - 71.4) / (150.0 - 71.4)) * (-465.7 - -467.9) + 4.0;
  const stewartHeading = Math.atan2(-467.9 - -465.7, 71.4 - 150.0); // pointing north along Stewart Ave

  // Concrete east sidewalk & granite curb along Stewart Ave (z = 64..122)
  const swPts = [];
  const cbPts = [];
  for (let z = 64; z <= 122; z += 6) {
    const cx = stewartEastX(z);
    cbPts.push([cx + 0.12, z]);
    swPts.push([cx + 1.15, z]);
  }
  addGroundRibbon(cbPts, 0.24, 0.35, 0.1, curbMat);
  addGroundRibbon(swPts, 1.85, 0.28, 0.08, concreteMat);

  // Modern gray metal cobra-head / rectangular LED street lamps (sv_0, sv_60, sv_120)
  function addStreetLamp(x, z, armAngleY, height = 7.2, _addLight = false) {
    const y = hAt(x, z);
    const lamp = new THREE.Group();
    lamp.position.set(x, y, z);
    lamp.rotation.y = armAngleY;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.4, 10), poleGrayMat);
    base.position.y = -0.35;
    lamp.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, height, 10), poleGrayMat);
    pole.position.y = height * 0.5;
    pole.castShadow = true;
    lamp.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.45), poleGrayMat);
    arm.position.set(0, height - 0.15, 0.72);
    lamp.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.65), poleGrayMat);
    head.position.set(0, height - 0.18, 1.42);
    lamp.add(head);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.48), lampGlowMat);
    lens.position.set(0, height - 0.25, 1.42);
    lamp.add(lens);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), warmHaloMat);
    halo.position.set(0, height - 0.32, 1.42);
    halo.scale.set(1.2, 0.72, 1.2);
    halo.castShadow = false;
    halo.receiveShadow = false;
    lamp.add(halo);

    group.add(lamp);
  }

  // Stewart Ave east sidewalk street lamps (arm reaching west over Stewart Ave)
  addStreetLamp(stewartEastX(68) + 2.15, 68, -Math.PI / 2, 7.4, false);
  addStreetLamp(stewartEastX(90) + 2.15, 90, -Math.PI / 2, 7.4, true);
  addStreetLamp(stewartEastX(112) + 2.15, 112, -Math.PI / 2, 7.4, false);

  // Service road & courtyard campus light poles
  addStreetLamp(-425.8, 82.0, -Math.PI / 2 - 0.2, 5.4, true);
  addStreetLamp(-411.5, 89.2, Math.PI, 4.4, false);

  // Dual-head parking meters along Stewart Ave east curb (seen in sv_60 & sv_120)
  for (const mz of [80, 92, 104, 115]) {
    const mx = stewartEastX(mz) + 2.15;
    const my = hAt(mx, mz);
    const meter = new THREE.Group();
    meter.position.set(mx, my, mz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.55, 8), poleGrayMat);
    post.position.y = 0.55;
    meter.add(post);
    for (const oz of [-0.14, 0.14]) {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.16), darkMetalMat);
      head.position.set(0, 1.38, oz);
      meter.add(head);
    }
    group.add(meter);
  }

  // Yellow diamond pedestrian crossing warning sign on Stewart Ave east side (sv_0, sv_60)
  {
    const sx = stewartEastX(73.5) + 2.25;
    const sz = 73.5;
    const sy = hAt(sx, sz);
    const signGroup = new THREE.Group();
    signGroup.position.set(sx, sy, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0xb8c426, roughness: 0.5 }));
    post.position.y = 1.1;
    signGroup.add(post);

    const diamond = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.68, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xe6e029, roughness: 0.45 })
    );
    diamond.position.y = 2.45;
    diamond.rotation.z = Math.PI / 4;
    signGroup.add(diamond);
    group.add(signGroup);
  }

  // Parked cars along east parking lane of Stewart Ave (white SUV + gray SUV + dark sedan from sv_0 & sv_60)
  // Seat a vehicle on the DEM plane under its four wheels; `lift` is the paving height above grade
  function seatVehicle(vehicle, x, z, yaw, halfTrack, halfBase, lift) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wheelY = (lx, lz) => hAt(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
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

  function addParkedCar(z, bodyColor, isSUV = true) {
    const x = stewartEastX(z) - 1.15; // parked right beside east curb, on asphalt ~0.3m above the DEM
    const car = new THREE.Group();
    seatVehicle(car, x, z, stewartHeading, 0.9, 1.35, 0.3);

    const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.45 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1c1e21, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.35, metalness: 0.75 });

    const len = isSUV ? 4.45 : 4.55;
    const bodyH = isSUV ? 0.85 : 0.72;
    const cabinH = isSUV ? 0.68 : 0.55;
    const cabinLen = isSUV ? 2.6 : 2.1;

    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.88, bodyH, len), paintMat);
    lower.position.y = 0.32 + bodyH * 0.5;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, cabinH, cabinLen), paintMat);
    cabin.position.set(0, 0.32 + bodyH + cabinH * 0.45, -0.22);
    cabin.castShadow = true;
    car.add(cabin);

    const win = new THREE.Mesh(new THREE.BoxGeometry(1.7, cabinH * 0.76, cabinLen * 0.86), glassMat);
    win.position.set(0, 0.32 + bodyH + cabinH * 0.46, -0.22);
    car.add(win);

    // Wheels
    for (const wx of [-0.9, 0.9]) {
      for (const wz of [-1.35, 1.35]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, 0.34, wz);
        car.add(tire);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10), rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(wx, 0.34, wz);
        car.add(rim);
      }
    }

    // Taillights
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xb81818, emissive: 0x440606, roughness: 0.3 });
    for (const tx of [-0.68, 0.68]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.06), tailMat);
      tl.position.set(tx, 0.32 + bodyH * 0.75, -len * 0.5 - 0.01);
      car.add(tl);
    }

    group.add(car);
  }

  addParkedCar(85.0, 0xf0f2f4, true);  // White BMW SUV (sv_0 / sv_60)
  addParkedCar(74.5, 0x7b8087, true);  // Gray crossover SUV (sv_0 / sv_60)
  addParkedCar(64.5, 0x3b4859, false); // Dark blue-gray sedan (sv_0)

  // =========================================================================
  // 4. LUSH EMBANKMENT TREES, CANOPY & FOUNDATION SHRUBS
  // Matches dense green embankment & Keeton framing seen in sv_0, sv_60, sv_120, sv_180
  // =========================================================================

  function addDeciduousTree(x, z, scale = 1.0, seed = 0) {
    const y = hAt(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = 3.4 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, trunkH + 1.8, 8),
      trunkMat
    );
    trunk.position.y = trunkH * 0.5 - 0.9;
    trunk.castShadow = true;
    tree.add(trunk);

    // Multi-cluster organic summer canopy
    const clusters = [
      [0, trunkH + 1.6 * scale, 0, 2.35 * scale],
      [1.25 * scale, trunkH + 1.15 * scale, 0.7 * scale, 1.75 * scale],
      [-1.3 * scale, trunkH + 1.25 * scale, -0.55 * scale, 1.8 * scale],
      [0.45 * scale, trunkH + 2.55 * scale, -0.8 * scale, 1.65 * scale],
      [-0.7 * scale, trunkH + 0.95 * scale, 1.2 * scale, 1.6 * scale],
    ];
    clusters.forEach(([cx, cy, cz, r], idx) => {
      const mat = foliageMats[(seed + idx) % foliageMats.length];
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
      crown.position.set(cx, cy, cz);
      crown.scale.set(1.05, 0.88, 1.05);
      crown.castShadow = true;
      crown.receiveShadow = true;
      tree.add(crown);
    });

    group.add(tree);
  }

  function addShrubCluster(x, z, radius = 1.1, seed = 0) {
    const y = hAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const offsets = [
      [0, 0.35 * radius, 0, radius],
      [0.65 * radius, 0.22 * radius, 0.35 * radius, radius * 0.72],
      [-0.6 * radius, 0.2 * radius, -0.3 * radius, radius * 0.76],
    ];
    offsets.forEach(([ox, oy, oz, r], i) => {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        foliageMats[(seed + i) % foliageMats.length]
      );
      m.position.set(ox, oy - 0.15, oz);
      m.scale.set(1.15, 0.72, 1.15);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    });
    group.add(g);
  }

  // Embankment trees between Stewart Ave and service road / Keeton NW face (sv_0, sv_60, sv_120)
  const embankmentTrees = [
    [-449.5, 96.0, 1.25, 0],
    [-455.5, 105.0, 1.35, 1],
    [-456.8, 86.5, 1.05, 2],
    [-445.2, 83.5, 1.15, 3],
    [-454.0, 72.5, 0.95, 1],
    [-444.8, 66.5, 1.10, 0],
    [-457.0, 117.5, 1.20, 2],
    // East lawn trees framing the courtyard between Keeton & Bethe (visible at 60° & 0°)
    [-419.5, 76.5, 1.25, 1],
    [-405.5, 79.0, 1.30, 3],
    [-400.0, 99.5, 1.15, 0],
    [-414.0, 98.5, 1.00, 2],
    [-424.5, 65.5, 1.20, 0],
  ];
  for (const [tx, tz, sc, sd] of embankmentTrees) {
    addDeciduousTree(tx, tz, sc, sd);
  }

  // Lush embankment & foundation shrubs/hedges along Keeton podium & retaining wall
  const shrubSpots = [
    [-442.5, 96.5, 1.3, 0],
    [-446.5, 102.5, 1.4, 1],
    [-451.5, 111.0, 1.45, 2],
    [-455.0, 118.5, 1.35, 3],
    [-435.5, 96.2, 1.1, 1],
    [-422.5, 99.8, 1.0, 2],
    [-415.0, 101.8, 1.15, 0],
    [-406.5, 103.8, 1.2, 3],
    [-441.2, 74.5, 1.05, 1],
    [-438.5, 84.5, 1.0, 2],
    [-458.2, 95.5, 1.15, 0],
    [-458.5, 80.5, 1.1, 3],
  ];
  for (const [sx, sz, r, sd] of shrubSpots) {
    addShrubCluster(sx, sz, r, sd);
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
