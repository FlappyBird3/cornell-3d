import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Watermargin Cooperative': {
    wallColor: '#e2dac9',
    trimColor: '#3f3630',
    roofColor: '#454950',
    roofStyle: 'gable',
    stories: 4,
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: false,
  },
  'Campus Hill Apartments': {
    wallColor: '#b8b0a0',
    trimColor: '#b34848',
    roofColor: '#44484f',
    roofStyle: 'gable',
    stories: 3,
    windowStyle: 'brick_punched',
    hasDormers: false,
    hasPortico: false,
  },
  'Goat House': {
    wallColor: '#c7ab78',
    trimColor: '#9b9182',
    roofColor: '#464b52',
    roofStyle: 'gothic_steep',
    stories: 1,
    windowStyle: 'windowless',
    hasDormers: false,
    hasPortico: false,
  },
  'Chi Psi Fraternity': {
    wallColor: '#8f3f34',
    trimColor: '#d5cebe',
    roofColor: '#41464f',
    roofStyle: 'gothic_steep',
    stories: 3,
    windowStyle: 'brick_punched',
    hasDormers: true,
    hasPortico: false,
  },
  'Sigma Pi Fraternity': {
    wallColor: '#9c4b3d',
    trimColor: '#f2efe8',
    roofColor: '#3e424a',
    roofStyle: 'hip',
    stories: 3,
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: true,
  },
};

// McGraw Place centerline polyline near Point #024 (-344.4, -269.6)
const MCGRAW_PL_LINE = [
  [-306.1, -260.4],
  [-317.2, -260.9],
  [-327.9, -262.8],
  [-336.7, -265.9],
  [-344.4, -269.6],
  [-351.2, -274.0],
  [-357.1, -278.7],
  [-362.2, -284.4],
  [-365.4, -289.4],
  [-367.9, -295.4],
  [-369.8, -302.1],
];

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz || 1e-6;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function distToMcGrawPlace(x, z) {
  let minD = Infinity;
  for (let i = 0; i < MCGRAW_PL_LINE.length - 1; i++) {
    const [ax, az] = MCGRAW_PL_LINE[i];
    const [bx, bz] = MCGRAW_PL_LINE[i + 1];
    const d = distToSegment(x, z, ax, az, bx, bz);
    if (d < minD) minD = d;
  }
  return minD;
}

function makeSeededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_024_mcgraw_place';
  const { getHeight, makeSignTexture } = ctx;
  const rand = makeSeededRand(24024);

  // Shared materials
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0xb5b2aa, roughness: 0.92, metalness: 0.04 });
  const matDarkConcrete = new THREE.MeshStandardMaterial({ color: 0x8d8a82, roughness: 0.94, metalness: 0.04 });
  const matBluestone = new THREE.MeshStandardMaterial({ color: 0x6f7378, roughness: 0.92, metalness: 0.06 });
  const matCapstone = new THREE.MeshStandardMaterial({ color: 0x898d91, roughness: 0.88, metalness: 0.05 });
  const matCoralRed = new THREE.MeshStandardMaterial({ color: 0xb64a4a, roughness: 0.72, metalness: 0.08 });
  const matDarkRed = new THREE.MeshStandardMaterial({ color: 0x8e3333, roughness: 0.78, metalness: 0.08 });
  const matTanDoor = new THREE.MeshStandardMaterial({ color: 0xcfc2a3, roughness: 0.76, metalness: 0.1 });
  const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.45, metalness: 0.65 });
  const matSilverMetal = new THREE.MeshStandardMaterial({ color: 0xaab0b6, roughness: 0.4, metalness: 0.6 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x3b4d5c, roughness: 0.18, metalness: 0.65 });
  const matWoodPole = new THREE.MeshStandardMaterial({ color: 0x5d4938, roughness: 0.92, metalness: 0.02 });
  const matBark = new THREE.MeshStandardMaterial({ color: 0x4f4034, roughness: 0.95, metalness: 0.02 });
  const matMulch = new THREE.MeshStandardMaterial({ color: 0x4a3829, roughness: 0.98, metalness: 0.0 });
  const matHydrant = new THREE.MeshStandardMaterial({ color: 0xb82424, roughness: 0.48, metalness: 0.25 });
  const matIvy = new THREE.MeshStandardMaterial({ color: 0x2f5a28, roughness: 0.9, metalness: 0.02 });
  const matLanternGlow = new THREE.MeshStandardMaterial({
    color: 0xfff0cc,
    emissive: 0xffd28a,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf88,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: 0x365b2b, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x466d32, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x2f4f26, roughness: 0.90 }),
    new THREE.MeshStandardMaterial({ color: 0x5c7634, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x6f7c33, roughness: 0.88 }),
  ];

  // Helper: place box along a 2D line segment with foundation sunk deep into slope
  function addWallSegment(ax, az, bx, bz, thickness, heightAbove, sink, mat, addCap = false) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    const hA = getHeight(ax, az);
    const hB = getHeight(bx, bz);
    const hM = getHeight(mx, mz);
    const topY = Math.max(hA, hB, hM) + heightAbove;
    const botY = Math.min(hA, hB, hM) - sink;
    const totalH = Math.max(0.4, topY - botY);
    const yaw = -Math.atan2(dz, dx);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len + 0.08, totalH, thickness), mat);
    mesh.position.set(mx, botY + totalH * 0.5, mz);
    mesh.rotation.y = yaw;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (addCap) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.16, 0.14, thickness + 0.14), matCapstone);
      cap.position.set(mx, topY + 0.07, mz);
      cap.rotation.y = yaw;
      cap.castShadow = true;
      cap.receiveShadow = true;
      group.add(cap);
    }
  }

  // ---------------------------------------------------------------------------
  // 1. Concrete curbs & dry-stacked Ithaca bluestone retaining walls along McGraw Place
  // ---------------------------------------------------------------------------
  function offsetPolyline(pts, offset) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const tx = next[0] - prev[0];
      const tz = next[1] - prev[1];
      const len = Math.hypot(tx, tz) || 1;
      // Right-hand normal in XZ: (tz/len, -tx/len) -> points roughly North/NE as we go NW
      const nx = tz / len;
      const nz = -tx / len;
      out.push([pts[i][0] + nx * offset, pts[i][1] + nz * offset]);
    }
    return out;
  }

  // Concrete curbs at +/- 3.85m from road centerline (road width = 7.0m)
  const northCurb = offsetPolyline(MCGRAW_PL_LINE.slice(1, 10), 3.85);
  const southCurb = offsetPolyline(MCGRAW_PL_LINE.slice(1, 10), -3.85);
  for (let i = 0; i < northCurb.length - 1; i++) {
    addWallSegment(northCurb[i][0], northCurb[i][1], northCurb[i + 1][0], northCurb[i + 1][1], 0.28, 0.18, 1.8, matConcrete, false);
    addWallSegment(southCurb[i][0], southCurb[i][1], southCurb[i + 1][0], southCurb[i + 1][1], 0.28, 0.18, 1.8, matConcrete, false);
  }

  // Ithaca bluestone low retaining walls along the uphill north bank & downhill south shoulder
  const northWall = offsetPolyline(MCGRAW_PL_LINE.slice(2, 9), 5.4);
  for (let i = 0; i < northWall.length - 1; i++) {
    addWallSegment(northWall[i][0], northWall[i][1], northWall[i + 1][0], northWall[i + 1][1], 0.55, 0.85, 2.2, matBluestone, true);
  }
  const southWall = offsetPolyline(MCGRAW_PL_LINE.slice(2, 7), -5.3);
  for (let i = 0; i < southWall.length - 1; i++) {
    addWallSegment(southWall[i][0], southWall[i][1], southWall[i + 1][0], southWall[i + 1][1], 0.52, 0.65, 2.2, matBluestone, true);
  }

  // Stone piers along south lawn edge (matching Street View sv_120 / sv_180)
  for (let i = 0; i < southWall.length; i += 2) {
    const [px, pz] = southWall[i];
    const py = getHeight(px, pz);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.7, 0.95), matBluestone);
    pier.position.set(px, py + 0.9 - 1.35, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 1.1), matCapstone);
    cap.position.set(px, py + 0.98, pz);
    group.add(cap);
  }

  // ---------------------------------------------------------------------------
  // 2. Bespoke Architectural Detailing on 709 Stewart / McGraw Pl Apartment Building
  //    Polygon: P2(-360.91,-233.03), P3(-369.56,-238.37), P4(-360.26,-253.39),
  //             P5(-351.97,-248.27), P6(-353.54,-245.74), P7(-325.34,-228.33)
  // ---------------------------------------------------------------------------
  function buildFacadeDetails() {
    const P3 = [-369.56, -238.37];
    const P4 = [-360.26, -253.39];
    const P5 = [-351.97, -248.27];
    const P6 = [-353.54, -245.74];
    const P7 = [-325.34, -228.33];

    // Building base elevation estimate (CampusBuilder anchors near average corner height)
    const cornerHeights = [P3, P4, P5, P6, P7].map(([x, z]) => getHeight(x, z));
    const bldgBaseY = cornerHeights.reduce((a, b) => a + b, 0) / cornerHeights.length;

    // Helper: attach elements along an outward-facing facade edge A -> B
    // outSign controls outward normal direction
    function onFacade(A, B, outSign, fn) {
      const dx = B[0] - A[0];
      const dz = B[1] - A[1];
      const len = Math.hypot(dx, dz);
      const ux = dx / len;
      const uz = dz / len;
      // Normal perpendicular to (ux, uz)
      const nx = (uz) * outSign;
      const nz = (-ux) * outSign;
      const yaw = -Math.atan2(dz, dx);
      fn({ len, ux, uz, nx, nz, yaw, A, B });
    }

    // Helper: cantilevered coral-red balcony with vertical picket railing
    function addRedBalcony(cx, y, cz, width, depth, yaw) {
      const bal = new THREE.Group();
      bal.position.set(cx, y, cz);
      bal.rotation.y = yaw;

      // Deck & fascia beam
      const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.34, depth), matCoralRed);
      deck.castShadow = true;
      deck.receiveShadow = true;
      bal.add(deck);

      // Underside support joists
      for (let i = -2; i <= 2; i++) {
        const joist = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, depth * 0.92), matDarkRed);
        joist.position.set((i / 2) * (width * 0.42), -0.26, 0);
        bal.add(joist);
      }

      // Top & bottom rail along front and two sides
      const railH = 1.05;
      const frontTop = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.1, 0.1), matCoralRed);
      frontTop.position.set(0, railH, depth * 0.5 - 0.05);
      bal.add(frontTop);

      const frontBot = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.08), matDarkRed);
      frontBot.position.set(0, 0.25, depth * 0.5 - 0.05);
      bal.add(frontBot);

      // Vertical pickets along front
      const nPickets = Math.max(6, Math.floor(width / 0.38));
      for (let i = 0; i <= nPickets; i++) {
        const px = -width * 0.48 + (i / nPickets) * (width * 0.96);
        const picket = new THREE.Mesh(new THREE.BoxGeometry(0.055, railH - 0.15, 0.055), matCoralRed);
        picket.position.set(px, railH * 0.5 + 0.05, depth * 0.5 - 0.05);
        bal.add(picket);
      }

      // Side railings
      for (const s of [-1, 1]) {
        const sideTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, depth), matCoralRed);
        sideTop.position.set(s * (width * 0.5 - 0.05), railH, 0);
        bal.add(sideTop);
        const sidePost = new THREE.Mesh(new THREE.BoxGeometry(0.1, railH, 0.1), matDarkRed);
        sidePost.position.set(s * (width * 0.5 - 0.05), railH * 0.5, depth * 0.5 - 0.05);
        bal.add(sidePost);
      }

      group.add(bal);
    }

    // North-facing main wing P6 -> P7 (faces McGraw Place directly in sim_before_180!)
    // Outward normal points NNE: (dx=+28.2, dz=+17.4) => (uz, -ux) = (+0.525, -0.851) = NNE!
    onFacade(P6, P7, 1, ({ len, ux, uz, nx, nz, yaw }) => {
      // Exposed concrete basement podium along entire north wing, sunk 2.5m
      const midX = (P6[0] + P7[0]) * 0.5 + nx * 0.35;
      const midZ = (P6[1] + P7[1]) * 0.5 + nz * 0.35;
      const podiumTopY = bldgBaseY + 3.1;
      const podiumBotY = bldgBaseY - 2.6;
      const podium = new THREE.Mesh(new THREE.BoxGeometry(len + 0.4, podiumTopY - podiumBotY, 0.8), matConcrete);
      podium.position.set(midX, (podiumTopY + podiumBotY) * 0.5, midZ);
      podium.rotation.y = yaw;
      podium.castShadow = true;
      podium.receiveShadow = true;
      group.add(podium);

      // Tan utility doors & louver vents along the lower concrete podium
      for (const frac of [0.16, 0.34, 0.62, 0.82]) {
        const dx = P6[0] + ux * (len * frac) + nx * 0.78;
        const dz = P6[1] + uz * (len * frac) + nz * 0.78;
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, 0.12), matTanDoor);
        door.position.set(dx, bldgBaseY + 1.5, dz);
        door.rotation.y = yaw;
        group.add(door);
      }

      // Coral-red vertical spandrel accent bands between window bays (matching sv_60/sv_120)
      const nBands = 6;
      for (let i = 0; i < nBands; i++) {
        const frac = (i + 0.5) / nBands;
        const bx = P6[0] + ux * (len * frac) + nx * 0.14;
        const bz = P6[1] + uz * (len * frac) + nz * 0.14;
        const band = new THREE.Mesh(new THREE.BoxGeometry(1.15, 11.2, 0.24), matCoralRed);
        band.position.set(bx, bldgBaseY + 8.6, bz);
        band.rotation.y = yaw;
        band.castShadow = true;
        group.add(band);
      }

      // Coral-red roofline fascia trim along top cornice of north wing
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(len + 0.6, 0.48, 0.6), matCoralRed);
      fascia.position.set(midX, bldgBaseY + 14.3, midZ);
      fascia.rotation.y = yaw;
      group.add(fascia);

      // Creeping dark green ivy patches climbing the lower north brick wall
      for (const frac of [0.22, 0.48, 0.73, 0.88]) {
        const ix = P6[0] + ux * (len * frac) + nx * 0.42;
        const iz = P6[1] + uz * (len * frac) + nz * 0.42;
        const ivyH = 3.2 + rand() * 2.4;
        const ivyW = 2.6 + rand() * 1.8;
        const ivy = new THREE.Mesh(new THREE.BoxGeometry(ivyW, ivyH, 0.28), matIvy);
        ivy.position.set(ix, bldgBaseY + 1.8 + ivyH * 0.45, iz);
        ivy.rotation.y = yaw;
        group.add(ivy);
      }
    });

    // North-facing West Pavilion edge P4 -> P5 (closest to McGraw Place, 22.6m away!)
    // (dx=+8.29, dz=+5.12) => (uz, -ux) = (+0.525, -0.851) = NNE outward
    onFacade(P4, P5, 1, ({ len, ux, uz, nx, nz, yaw }) => {
      const midX = (P4[0] + P5[0]) * 0.5;
      const midZ = (P4[1] + P5[1]) * 0.5;

      // Concrete base podium sunk into slope
      const pod = new THREE.Mesh(new THREE.BoxGeometry(len + 0.5, 5.8, 0.85), matConcrete);
      pod.position.set(midX + nx * 0.35, bldgBaseY + 0.2, midZ + nz * 0.35);
      pod.rotation.y = yaw;
      pod.castShadow = true;
      pod.receiveShadow = true;
      group.add(pod);

      // Signature 2-tier cantilevered coral-red balconies on NW pavilion!
      addRedBalcony(midX + nx * 1.05, bldgBaseY + 6.2, midZ + nz * 1.05, len - 0.6, 2.0, yaw);
      addRedBalcony(midX + nx * 1.05, bldgBaseY + 9.6, midZ + nz * 1.05, len - 0.6, 2.0, yaw);

      // Red roofline trim at cornice
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(len + 0.6, 0.5, 0.65), matCoralRed);
      fascia.position.set(midX + nx * 0.3, bldgBaseY + 14.3, midZ + nz * 0.3);
      fascia.rotation.y = yaw;
      group.add(fascia);
    });

    // WNW facade of West Pavilion P3 -> P4 (visible in sim_before_240 and sv_0/sv_60!)
    // P3(-369.56,-238.37) -> P4(-360.26,-253.39): dx=+9.30, dz=-15.02
    // (uz, -ux) = (-0.850, -0.526) = WNW outward!
    onFacade(P3, P4, 1, ({ len, ux, uz, nx, nz, yaw }) => {
      const midX = (P3[0] + P4[0]) * 0.5;
      const midZ = (P3[1] + P4[1]) * 0.5;

      // Concrete ground-floor podium with utility doors
      const pod = new THREE.Mesh(new THREE.BoxGeometry(len + 0.5, 5.8, 0.85), matConcrete);
      pod.position.set(midX + nx * 0.35, bldgBaseY + 0.2, midZ + nz * 0.35);
      pod.rotation.y = yaw;
      group.add(pod);

      for (const frac of [0.22, 0.46, 0.72]) {
        const dx = P3[0] + ux * (len * frac) + nx * 0.8;
        const dz = P3[1] + uz * (len * frac) + nz * 0.8;
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.25, 0.14), matTanDoor);
        door.position.set(dx, bldgBaseY + 1.5, dz);
        door.rotation.y = yaw;
        group.add(door);
      }

      // Two tiers of cantilevered coral-red balconies along WNW facade
      addRedBalcony(midX + nx * 1.1, bldgBaseY + 6.2, midZ + nz * 1.1, len - 1.4, 2.1, yaw);
      addRedBalcony(midX + nx * 1.1, bldgBaseY + 9.6, midZ + nz * 1.1, len - 1.4, 2.1, yaw);

      // Glass-enclosed entry sunroom & red canopy near the south end of WNW facade (matching sv_60)
      const sunX = P3[0] + ux * (len * 0.2) + nx * 1.5;
      const sunZ = P3[1] + uz * (len * 0.2) + nz * 1.5;
      const sun = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.2, 2.6), matGlass);
      sun.position.set(sunX, bldgBaseY + 4.2, sunZ);
      sun.rotation.y = yaw;
      group.add(sun);

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 3.1), matCoralRed);
      canopy.position.set(sunX, bldgBaseY + 5.95, sunZ);
      canopy.rotation.y = yaw;
      group.add(canopy);
    });

    // Concrete entry terrace, stairs with black pipe railing, picnic table & trash bins near NW corner
    const tx = -356.0;
    const tz = -255.0;
    const ty = getHeight(tx, tz);
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.4, 3.8), matDarkConcrete);
    terrace.position.set(tx, ty + 0.6 - 1.7, tz);
    terrace.rotation.y = -0.55;
    terrace.castShadow = true;
    terrace.receiveShadow = true;
    group.add(terrace);

    // Concrete stairs descending from terrace with anchored black metal guardrails
    const stairGrp = new THREE.Group();
    stairGrp.position.set(tx, ty + 0.6, tz);
    stairGrp.rotation.y = -0.55;
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35 + s * 0.12, 2.2), matConcrete);
      step.position.set(-3.2 - s * 0.42, -0.15 - s * 0.22, 0);
      stairGrp.add(step);
    }
    for (const side of [-1.02, 1.02]) {
      for (const [px, py] of [[-3.15, 0.42], [-4.85, -0.45]]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.06), matDarkMetal);
        post.position.set(px, py, side);
        stairGrp.add(post);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.07, 0.07), matDarkMetal);
      rail.position.set(-4.0, 0.45, side);
      rail.rotation.z = 0.46;
      stairGrp.add(rail);
    }
    group.add(stairGrp);

    // Silver metal picnic table on the concrete terrace (matching sv_60 & sv_120)
    const pt = new THREE.Group();
    pt.position.set(tx + 0.6, ty + 0.62, tz + 0.2);
    pt.rotation.y = -0.55;
    const topPlank = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.78), matSilverMetal);
    topPlank.position.y = 0.76;
    pt.add(topPlank);
    for (const s of [-0.62, 0.62]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.3), matSilverMetal);
      bench.position.set(0, 0.44, s);
      pt.add(bench);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 1.35), matSilverMetal);
      leg.position.set(s * 0.95, 0.39, 0);
      pt.add(leg);
    }
    group.add(pt);

    // Black utility trash bins along north concrete wall
    for (const [bx, bz] of [[-351.2, -251.4], [-349.8, -250.6]]) {
      const by = getHeight(bx, bz);
      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.05, 0.62), matDarkMetal);
      bin.position.set(bx, by + 0.05 + 0.525, bz);
      bin.castShadow = true;
      group.add(bin);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.5, 0.82), matDarkConcrete);
      pad.position.set(bx, by + 0.05 - 0.25, bz);
      pad.receiveShadow = true;
      group.add(pad);
    }
  }
  buildFacadeDetails();

  // ---------------------------------------------------------------------------
  // 3. Cornell-style Streetlamps along McGraw Place
  // ---------------------------------------------------------------------------
  function addStreetLamp(x, z) {
    if (distToMcGrawPlace(x, z) < 4.1) return;
    const y = getHeight(x, z);
    const lamp = new THREE.Group();
    lamp.position.set(x, y, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.9, 8), matDarkMetal);
    base.position.y = 0.25;
    lamp.add(base);

    const sunkFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 1.8, 8), matDarkMetal);
    sunkFoot.position.y = -0.9;
    lamp.add(sunkFoot);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 4.4, 8), matDarkMetal);
    pole.position.y = 2.6;
    pole.castShadow = true;
    lamp.add(pole);

    const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.48, 8), matLanternGlow);
    globe.position.y = 4.95;
    lamp.add(globe);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.24, 8), matDarkMetal);
    cap.position.y = 5.3;
    lamp.add(cap);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), warmHaloMat);
    halo.position.y = 4.95;
    halo.castShadow = false;
    halo.receiveShadow = false;
    lamp.add(halo);
    group.add(lamp);
  }

  const lampSpots = [
    [-320.5, -256.8],
    [-335.5, -270.4],
    [-352.2, -269.2],
    [-354.5, -282.5],
    [-363.2, -293.0],
  ];
  for (const [lx, lz] of lampSpots) addStreetLamp(lx, lz);

  // ---------------------------------------------------------------------------
  // 4. Street Signage, Red Fire Hydrant & Wooden Utility Pole
  // ---------------------------------------------------------------------------
  function addStreetSign(x, z, text, bg, fg, yaw = 0) {
    const y = getHeight(x, z);
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = yaw;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 4.4, 8), matSilverMetal);
    post.position.y = 1.1; // sunk 1.1m into ground
    post.castShadow = true;
    sg.add(post);

    const tex = makeSignTexture ? makeSignTexture(text, bg, fg, 512, 128) : null;
    const bladeMat = new THREE.MeshStandardMaterial({
      map: tex || undefined,
      color: tex ? 0xffffff : 0x1e5a38,
      roughness: 0.45,
    });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.04), bladeMat);
    blade.position.y = 3.15;
    sg.add(blade);
    group.add(sg);
  }

  addStreetSign(-340.5, -262.8, 'McGRAW PL', '#1c5c36', '#ffffff', 0.45);
  addStreetSign(-353.8, -271.2, 'NO PARKING', '#f0f0ec', '#b31b1b', -0.7);

  // Yellow diamond curve warning sign on north side of bend
  {
    const sx = -359.8, sz = -289.2;
    const sy = getHeight(sx, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.8, 6), matSilverMetal);
    post.position.set(sx, sy + 0.9, sz);
    group.add(post);
    const diamond = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.68, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xe6b822, roughness: 0.5 })
    );
    diamond.position.set(sx, sy + 2.55, sz);
    diamond.rotation.y = -0.85;
    diamond.rotation.z = Math.PI / 4;
    group.add(diamond);
  }

  // Red fire hydrant near south curb
  {
    const hx = -333.6, hz = -259.9;
    const hy = getHeight(hx, hz);
    const hyd = new THREE.Group();
    hyd.position.set(hx, hy, hz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 1.4, 8), matHydrant);
    body.position.y = 0.05; // sunk 0.65m
    hyd.add(body);
    const bonnet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), matHydrant);
    bonnet.position.y = 0.78;
    hyd.add(bonnet);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 8), matHydrant);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.y = 0.56;
    hyd.add(nozzle);
    group.add(hyd);
  }

  // Wooden utility pole with crossarms & gray transformer (matching sv_240)
  {
    const ux = -367.2, uz = -270.8;
    const uy = getHeight(ux, uz);
    const poleGrp = new THREE.Group();
    poleGrp.position.set(ux, uy, uz);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 12.5, 8), matWoodPole);
    pole.position.y = 4.25; // sunk 2.0m
    pole.castShadow = true;
    poleGrp.add(pole);

    for (const cy of [9.4, 10.1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.16), matWoodPole);
      arm.position.y = cy;
      arm.rotation.y = 0.6;
      poleGrp.add(arm);
    }

    const txCan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.05, 10), matDarkConcrete);
    txCan.position.set(0.38, 8.2, 0.25);
    poleGrp.add(txCan);

    group.add(poleGrp);
  }

  // ---------------------------------------------------------------------------
  // 5. Mature Deciduous Tree Groves & Understory Shrubs (Hillside Woodlot)
  // ---------------------------------------------------------------------------
  function addMatureTree(x, z, height, crownR) {
    if (distToMcGrawPlace(x, z) < 5.4) return;
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = height * 0.58;
    const trunkR = Math.max(0.24, crownR * 0.095);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.68, trunkR * 1.15, trunkH + 2.2, 8),
      matBark
    );
    trunk.position.y = trunkH * 0.5 - 1.1; // sunk 2.2m into slope
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    // 2-3 primary forked limbs
    for (let b = 0; b < 3; b++) {
      const ang = (b / 3) * Math.PI * 2 + rand() * 0.9;
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(trunkR * 0.35, trunkR * 0.55, crownR * 0.85, 6), matBark);
      limb.position.set(Math.cos(ang) * crownR * 0.24, trunkH * 0.88, Math.sin(ang) * crownR * 0.24);
      limb.rotation.z = -Math.cos(ang) * 0.5;
      limb.rotation.x = Math.sin(ang) * 0.5;
      tree.add(limb);
    }

    // Organic multi-cluster deciduous canopy
    const baseMat = foliageMats[Math.floor(rand() * foliageMats.length)];
    const mainCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(crownR, 1), baseMat);
    mainCrown.position.y = trunkH + crownR * 0.55;
    mainCrown.scale.set(1.12, 0.88, 1.06);
    mainCrown.castShadow = true;
    mainCrown.receiveShadow = true;
    tree.add(mainCrown);

    for (let c = 0; c < 5; c++) {
      const ang = (c / 5) * Math.PI * 2 + rand() * 0.5;
      const r = crownR * (0.52 + rand() * 0.26);
      const dist = crownR * (0.48 + rand() * 0.28);
      const subMat = foliageMats[Math.floor(rand() * foliageMats.length)];
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), subMat);
      puff.position.set(
        Math.cos(ang) * dist,
        trunkH + crownR * (0.28 + rand() * 0.65),
        Math.sin(ang) * dist
      );
      puff.scale.set(1.08, 0.82, 1.04);
      puff.castShadow = true;
      tree.add(puff);
    }

    group.add(tree);
  }

  function addShrubCluster(x, z, r = 1.2) {
    if (distToMcGrawPlace(x, z) < 4.6) return;
    const y = getHeight(x, z);
    const sh = new THREE.Group();
    sh.position.set(x, y, z);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + rand();
      const mat = foliageMats[Math.floor(rand() * 3)];
      const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(r * (0.65 + rand() * 0.35), 1), mat);
      blob.position.set(Math.cos(ang) * r * 0.45, r * 0.32 - 0.3, Math.sin(ang) * r * 0.45);
      blob.scale.y = 0.72;
      blob.castShadow = true;
      blob.receiveShadow = true;
      sh.add(blob);
    }
    group.add(sh);
  }

  // North hillside mature oak/maple woodlot (z < -274, rising uphill N of McGraw Place)
  const treeSpecs = [
    // North uphill bank
    [-316.0, -273.5, 14.5, 4.4],
    [-324.5, -278.0, 16.0, 4.9],
    [-333.0, -280.5, 13.5, 4.1],
    [-341.0, -284.5, 17.0, 5.2],
    [-349.5, -288.0, 15.0, 4.6],
    [-357.5, -294.5, 14.0, 4.3],
    [-337.5, -296.0, 16.5, 5.0],
    [-328.0, -292.5, 15.2, 4.7],
    [-348.0, -301.5, 15.8, 4.8],
    [-318.5, -287.5, 13.8, 4.2],
    // South wooded slope between McGraw Place and the apartment building
    [-323.5, -253.5, 13.5, 4.0],
    [-332.5, -254.0, 12.2, 3.6],
    [-367.5, -264.5, 14.8, 4.5],
    [-374.0, -273.0, 15.5, 4.7],
    [-376.5, -284.0, 14.2, 4.4],
    [-377.5, -296.5, 13.6, 4.1],
    [-364.5, -260.5, 11.8, 3.5],
    // East transition toward Watermargin
    [-311.5, -252.5, 14.0, 4.3],
  ];
  for (const [tx, tz, th, tr] of treeSpecs) {
    addMatureTree(tx, tz, th, tr);
  }

  // Mulched planting beds & understory shrubs along both slopes
  const shrubSpots = [
    [-326.0, -269.8, 1.3],
    [-332.0, -272.5, 1.5],
    [-339.5, -276.2, 1.4],
    [-347.0, -279.8, 1.6],
    [-354.0, -285.5, 1.4],
    [-360.5, -291.5, 1.5],
    [-329.5, -257.2, 1.2],
    [-338.5, -259.5, 1.3],
    [-346.5, -261.2, 1.2],
    [-363.0, -268.2, 1.5],
    [-369.5, -276.8, 1.6],
    [-372.5, -285.5, 1.4],
    [-358.2, -259.2, 1.1],
  ];
  for (const [sx, sz, sr] of shrubSpots) {
    addShrubCluster(sx, sz, sr);
  }

  // Mulched curved planting bed near NW apartment terrace (matching sv_60 / sv_120)
  {
    const mx = -362.5, mz = -261.0;
    const my = getHeight(mx, mz);
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 1.8, 14), matMulch);
    bed.position.set(mx, my - 0.82, mz);
    bed.receiveShadow = true;
    group.add(bed);
  }

  // ---------------------------------------------------------------------------
  // 6. Parked Vehicles (strictly off McGraw Place asphalt, in apartment drive/apron)
  // ---------------------------------------------------------------------------
  // Seat a vehicle on the DEM plane under its four wheels; `lift` is the paving height above grade
  function seatVehicle(vehicle, x, z, yaw, halfTrack, halfBase, lift) {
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

  function addParkedCar(x, z, yaw, bodyHex, isPickup = false) {
    if (distToMcGrawPlace(x, z) < 5.2) return;
    const car = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.35, metalness: 0.45 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1c1e20, roughness: 0.9 });

    const len = isPickup ? 5.1 : 4.4;
    const w = 1.92;
    seatVehicle(car, x, z, yaw, w * 0.48, len * 0.32, 0);
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, len), bodyMat);
    chassis.position.y = 0.64;
    chassis.castShadow = true;
    car.add(chassis);

    if (isPickup) {
      // Pickup cab + open dark bed
      const cab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.72, 1.9), bodyMat);
      cab.position.set(0, 1.32, 0.55);
      cab.castShadow = true;
      car.add(cab);
      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.14, 2.05), matDarkMetal);
      bedFloor.position.set(0, 0.96, -1.35);
      car.add(bedFloor);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.52, 1.55), matGlass);
      windshield.position.set(0, 1.32, 0.55);
      car.add(windshield);
    } else {
      // Sedan cabin
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.62, 2.25), bodyMat);
      cabin.position.set(0, 1.24, -0.1);
      cabin.castShadow = true;
      car.add(cabin);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.46, 1.95), matGlass);
      glass.position.set(0, 1.24, -0.1);
      car.add(glass);
    }

    // 4 wheels
    for (const wx of [-w * 0.48, w * 0.48]) {
      for (const wz of [-len * 0.32, len * 0.32]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10), tireMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.34, wz);
        car.add(wheel);
      }
    }

    group.add(car);
  }

  // Red pickup truck & dark sedan parked off-road near apartment west apron (matching sv_0 & sv_240)
  addParkedCar(-369.2, -254.5, 0.52, 0xb82222, true);
  addParkedCar(-371.8, -257.8, 0.52, 0x242c38, false);
  // Silver SUV parked off-road along east apartment side
  addParkedCar(-321.0, -245.5, -0.58, 0x9fa6ac, false);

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
        matLanternGlow.emissiveIntensity += (glowTarget - matLanternGlow.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
