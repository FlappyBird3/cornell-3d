import * as THREE from 'three';

// Street View Point #060 — Cascadilla Place (x = -161.0, z = 584.2)
// Note: No Google Street View pano exists within 40m of Cascadilla Place (nearest is 58.6m north
// down inside Cascadilla Gorge Trail). This sector models authentic Collegetown / Cascadilla Place
// architecture, gorge-rim masonry, building overrides, and streetscape within ~40m of (-161, 584.2).

export const BUILDING_OVERRIDES = {
  'Cascadilla Hall': {
    // Authentic 1866 Second Empire dorm in gray Ithaca siltstone with Medina sandstone quoins & arched windows
    wallColor: '#8a867c',
    trimColor: '#ddd6c6',
    roofColor: '#3d434d',
    roofStyle: 'mansard',
    windowStyle: 'roman_arched',
    hasDormers: true,
    stories: 5,
  },
  'Schwartz Center for the Performing Arts': {
    // 1988 Postmodern Vermont marble & stucco with oxidized copper-green trim and gorge-side loggia
    wallColor: '#dcd9d0',
    trimColor: '#488878',
    roofColor: '#56473c',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    hasPortico: true,
    stories: 4,
  },
};

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_060_cascadilla_place';

  const getH = (x, z) => ctx.getHeight(x, z);

  // Shared PBR materials
  const bluestoneMat = new THREE.MeshStandardMaterial({ color: '#6b6f75', roughness: 0.9 });
  const bluestoneCapMat = new THREE.MeshStandardMaterial({ color: '#8a8e94', roughness: 0.82 });
  const siltstoneMat = new THREE.MeshStandardMaterial({ color: '#8a867c', roughness: 0.88 });
  const sandstoneMat = new THREE.MeshStandardMaterial({ color: '#dcd4c2', roughness: 0.82 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#dedbd2', roughness: 0.65 });
  const tealTrimMat = new THREE.MeshStandardMaterial({ color: '#488878', roughness: 0.55, metalness: 0.15 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: '#3b414b', roughness: 0.78 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#b4b2aa', roughness: 0.88 });
  const paverMat = new THREE.MeshStandardMaterial({ color: '#8f8479', roughness: 0.9 });
  const graniteCurbMat = new THREE.MeshStandardMaterial({ color: '#9a9994', roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1b1e22', roughness: 0.5, metalness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#7a828c', roughness: 0.35, metalness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6e472b', roughness: 0.85 });
  const hydrantRedMat = new THREE.MeshStandardMaterial({ color: '#b82424', roughness: 0.42, metalness: 0.25 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4b3b2e', roughness: 0.95 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#2f5429', roughness: 0.9 });
  const glassDarkMat = new THREE.MeshStandardMaterial({ color: '#1c2630', roughness: 0.2, metalness: 0.4 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d4',
    emissive: '#ffca6b',
    emissiveIntensity: 0.85,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf75,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#345e2b', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#3f6e31', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#2b4f24', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#4d7a36', roughness: 0.86 }),
  ];
  const hemlockMat = new THREE.MeshStandardMaterial({ color: '#224228', roughness: 0.92 });

  // Helper: oriented terrain-following slab / wall segment between (x1,z1) and (x2,z2)
  function addSegment(x1, z1, x2, z2, width, heightAbove, sinkDepth, mat, yOffset = 0) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return null;
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const y1 = getH(x1, z1);
    const y2 = getH(x2, z2);
    const ym = (y1 + y2) * 0.5;
    const totalH = heightAbove + sinkDepth;

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len + 0.14, totalH, width), mat);
    mesh.position.set(mx, ym + yOffset + heightAbove - totalH * 0.5, mz);
    mesh.rotation.order = 'YZX';
    mesh.rotation.y = -Math.atan2(dz, dx);
    // Pitch along segment length
    const slope = Math.atan2(y2 - y1, len);
    mesh.rotation.z = slope;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Helper: terrain-conforming paved strip along polyline
  function addWalkway(pts, width, mat, lift = 0.08) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dist = Math.hypot(x2 - x1, z2 - z1);
      const steps = Math.max(1, Math.ceil(dist / 3.5));
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        addSegment(
          x1 + (x2 - x1) * t0,
          z1 + (z2 - z1) * t0,
          x1 + (x2 - x1) * t1,
          z1 + (z2 - z1) * t1,
          width,
          lift,
          1.4,
          mat,
          0
        );
      }
    }
  }

  // Helper: historic Cornell cast-iron lamppost
  function addCampusLamp(x, z, _withGlow = false) {
    const y = getH(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.4, 8), ironMat);
    plinth.position.y = -0.25; // sunk 0.95m into ground
    g.add(plinth);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 3.6, 8), ironMat);
    pole.position.y = 2.0;
    pole.castShadow = true;
    g.add(pole);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.16, 8), ironMat);
    collar.position.y = 3.78;
    g.add(collar);

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.44, 6), lanternGlowMat);
    lantern.position.y = 4.05;
    g.add(lantern);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 6), ironMat);
    cap.position.y = 4.38;
    g.add(cap);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), warmHaloMat);
    halo.position.y = 4.05;
    halo.castShadow = false;
    halo.receiveShadow = false;
    g.add(halo);

    group.add(g);
  }

  // Helper: campus bench
  function addBench(x, z, rotY) {
    const y = getH(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.52), woodMat);
    seat.position.set(0, 0.48, 0);
    seat.castShadow = true;
    g.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.08), woodMat);
    back.position.set(0, 0.78, -0.24);
    back.rotation.x = -0.18;
    back.castShadow = true;
    g.add(back);

    for (const lx of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.5), ironMat);
      leg.position.set(lx, 0.02, 0); // extends 0.48m below surface so never floats
      g.add(leg);
    }
    group.add(g);
  }

  // Helper: mature deciduous tree
  function addDeciduousTree(x, z, scale = 1.0, seed = 0) {
    const y = getH(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const trunkH = 4.2 * scale;
    const rRoot = 0.6 * scale;
    const minRootY = Math.min(
      getH(x - rRoot, z - rRoot),
      getH(x + rRoot, z - rRoot),
      getH(x - rRoot, z + rRoot),
      getH(x + rRoot, z + rRoot)
    );
    const sink = Math.max(1.8, y - minRootY + 1.2);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.34 * scale, trunkH + sink, 7),
      barkMat
    );
    trunk.position.y = (trunkH - sink) * 0.5;
    trunk.castShadow = true;
    g.add(trunk);

    const mat = foliageMats[seed % foliageMats.length];
    const lobes = [
      [0, trunkH + 1.3 * scale, 0, 2.35 * scale],
      [1.2 * scale, trunkH + 0.8 * scale, 0.8 * scale, 1.75 * scale],
      [-1.15 * scale, trunkH + 0.95 * scale, -0.75 * scale, 1.8 * scale],
      [0.4 * scale, trunkH + 2.35 * scale, -0.45 * scale, 1.55 * scale],
      [-0.7 * scale, trunkH + 0.5 * scale, 1.05 * scale, 1.5 * scale],
    ];
    for (const [lx, ly, lz, r] of lobes) {
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
      crown.position.set(lx, ly, lz);
      crown.scale.set(1.05, 0.86, 1.05);
      crown.castShadow = true;
      crown.receiveShadow = true;
      g.add(crown);
    }
    group.add(g);
  }

  // Helper: eastern hemlock (iconic Cascadilla Gorge conifer)
  function addHemlock(x, z, scale = 1.0) {
    const y = getH(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const trunkTop = 3.95 * scale;
    const rRoot = 0.6 * scale;
    const minRootY = Math.min(
      getH(x - rRoot, z - rRoot),
      getH(x + rRoot, z - rRoot),
      getH(x - rRoot, z + rRoot),
      getH(x + rRoot, z + rRoot)
    );
    const sink = Math.max(1.8, y - minRootY + 1.2);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14 * scale, 0.28 * scale, trunkTop + sink, 6),
      barkMat
    );
    trunk.position.y = (trunkTop - sink) * 0.5;
    g.add(trunk);

    const tiers = [
      [2.6 * scale, 2.4 * scale, 2.5 * scale],
      [4.5 * scale, 2.0 * scale, 2.3 * scale],
      [6.2 * scale, 1.55 * scale, 2.0 * scale],
      [7.6 * scale, 1.0 * scale, 1.6 * scale],
    ];
    for (const [ty, r, h] of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), hemlockMat);
      cone.position.y = ty;
      cone.castShadow = true;
      cone.receiveShadow = true;
      g.add(cone);
    }
    group.add(g);
  }

  // =========================================================================
  // 1. CASCADILLA GORGE RIM BLUESTONE PARAPET WALL & IRON GUARDRAIL
  //    Lines the north edge of Cascadilla Place (x = -196 to -125, z ~ 579..582)
  // =========================================================================
  const gorgeRimPts = [
    [-196.0, 582.8],
    [-188.0, 581.2],
    [-180.0, 580.1],
    [-172.0, 579.6],
    [-164.0, 580.4],
    [-156.0, 580.6],
    [-148.0, 580.4],
    [-140.0, 580.5],
    [-132.0, 580.6],
    [-125.0, 580.8],
  ];

  for (let i = 0; i < gorgeRimPts.length - 1; i++) {
    const [x1, z1] = gorgeRimPts[i];
    const [x2, z2] = gorgeRimPts[i + 1];
    // Stone retaining & parapet wall sunk 2.8m into the steep gorge slope
    addSegment(x1, z1, x2, z2, 0.62, 0.92, 2.8, bluestoneMat, 0);
    // Dressed bluestone coping cap
    addSegment(x1, z1, x2, z2, 0.72, 0.14, 0.05, bluestoneCapMat, 0.92);
    // Top iron safety rail bar above parapet
    addSegment(x1, z1, x2, z2, 0.06, 0.06, 0.02, ironMat, 1.28);
  }
  // Stone piers along gorge parapet
  for (let i = 0; i < gorgeRimPts.length; i++) {
    const [px, pz] = gorgeRimPts[i];
    const py = getH(px, pz);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.86, 3.9, 0.86), bluestoneMat);
    pier.position.set(px, py - 0.8, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.16, 0.98), bluestoneCapMat);
    cap.position.set(px, py + 1.2, pz);
    group.add(cap);
  }

  // =========================================================================
  // 2. CASCADILLA PLACE CURBS, SIDEWALK, PEDESTRIAN PLAZA & BOLLARDS
  // =========================================================================
  // Granite curbs flanking Cascadilla Place west of the turnaround (-196 to -161)
  const northCurbPts = [
    [-196.0, 585.8],
    [-178.5, 582.5],
    [-161.5, 581.5],
  ];
  const southCurbPts = [
    [-196.0, 591.6],
    [-178.0, 588.0],
    [-161.0, 587.0],
  ];
  for (let i = 0; i < northCurbPts.length - 1; i++) {
    addSegment(...northCurbPts[i], ...northCurbPts[i + 1], 0.24, 0.18, 1.2, graniteCurbMat);
    addSegment(...southCurbPts[i], ...southCurbPts[i + 1], 0.24, 0.18, 1.2, graniteCurbMat);
  }

  // Concrete sidewalk along south side of Cascadilla Place
  addWalkway(
    [
      [-196.0, 593.0],
      [-178.0, 589.5],
      [-161.0, 588.5],
    ],
    2.4,
    concreteMat,
    0.1
  );

  // Bluestone/paver pedestrian plaza at end of Cascadilla Place extending east along Schwartz Center
  // and south into the breezeway between Cascadilla Hall and Schwartz Center
  addWalkway(
    [
      [-161.2, 584.2],
      [-151.7, 584.3],
      [-138.0, 584.2],
      [-125.0, 584.1],
    ],
    5.4,
    paverMat,
    0.09
  );
  // Breezeway walkway heading south between Cascadilla Hall (x_max=-153.1) and Schwartz (x_min=-147.2)
  addWalkway(
    [
      [-150.5, 585.0],
      [-150.6, 595.0],
      [-150.2, 608.0],
      [-149.2, 620.0],
    ],
    4.2,
    paverMat,
    0.09
  );
  // Entry walkway from south sidewalk to Cascadilla Hall north entrance
  addWalkway(
    [
      [-181.5, 589.5],
      [-181.5, 599.2],
    ],
    4.6,
    concreteMat,
    0.11
  );

  // Removable steel traffic bollards separating vehicle end of Cascadilla Place from pedestrian plaza
  for (const bz of [582.1, 583.5, 584.9, 586.3]) {
    const bx = -159.4;
    const by = getH(bx, bz);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.8, 10), ironMat);
    bollard.position.set(bx, by + 0.05, bz); // sunk 0.85m, sticks up 0.95m
    bollard.castShadow = true;
    group.add(bollard);

    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.116, 0.116, 0.12, 10),
      new THREE.MeshStandardMaterial({ color: '#e6c229', roughness: 0.4 })
    );
    stripe.position.set(bx, by + 0.78, bz);
    group.add(stripe);
  }

  // =========================================================================
  // 3. CASCADILLA HALL ARCHITECTURAL DETAILING (North Facade & Entry Portico)
  //    Footprint: x = [-209.8, -153.1], z = [599.5, 630.2]
  // =========================================================================
  {
    // Raised Medina sandstone water-table plinth along north facade (-198 to -153.5)
    addSegment(-198.0, 600.8, -153.5, 599.4, 0.9, 1.35, 2.5, sandstoneMat, 0);

    // Medina sandstone corner quoins at NE corner (-154.0, 599.5) visible from Cascadilla Place
    const qx = -153.8;
    const qz = 599.5;
    const qy = getH(qx, qz);
    for (let i = 0; i < 12; i++) {
      const alt = i % 2 === 0;
      const quoin = new THREE.Mesh(
        new THREE.BoxGeometry(alt ? 1.15 : 0.75, 0.65, alt ? 0.75 : 1.15),
        sandstoneMat
      );
      quoin.position.set(qx, qy + 0.8 + i * 0.95, qz);
      quoin.castShadow = true;
      group.add(quoin);
    }

    // Second Empire projecting stone North Entry Portico & Grand Stairs (x = -181.5, z = 598.4)
    const ex = -181.5;
    const ez = 598.4;
    const ey = getH(ex, ez);
    const entry = new THREE.Group();
    entry.position.set(ex, ey, ez);

    // Deep foundation podium
    const podium = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.6, 4.4), siltstoneMat);
    podium.position.set(0, -0.8, 0.6);
    podium.castShadow = true;
    podium.receiveShadow = true;
    entry.add(podium);

    // Vestibule enclosure backing into north wall
    const vest = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.2, 3.0), siltstoneMat);
    vest.position.set(0, 3.4, 1.2);
    vest.castShadow = true;
    vest.receiveShadow = true;
    entry.add(vest);

    // Dark recessed double oak/glass entry doors
    const doors = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.1, 0.25), glassDarkMat);
    doors.position.set(0, 2.55, -0.32);
    entry.add(doors);
    const doorArch = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.45, 0.42), sandstoneMat);
    doorArch.position.set(0, 4.2, -0.35);
    entry.add(doorArch);

    // Sandstone portico columns
    for (const cx of [-2.8, -1.6, 1.6, 2.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 4.8, 10), sandstoneMat);
      col.position.set(cx, 3.4, -1.2);
      col.castShadow = true;
      entry.add(col);
    }
    // Sandstone entablature & mansard hood cap
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.72, 4.2), sandstoneMat);
    cornice.position.set(0, 6.05, 0.4);
    cornice.castShadow = true;
    entry.add(cornice);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.1, 3.6), slateRoofMat);
    hood.position.set(0, 6.9, 0.55);
    entry.add(hood);

    // Granite entry steps descending toward Cascadilla Place
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 0.45), sandstoneMat);
      step.position.set(0, 0.9 - s * 0.2, -1.6 - s * 0.42);
      step.receiveShadow = true;
      entry.add(step);
    }
    // Flanking iron handrails
    for (const rx of [-2.6, 2.6]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.4), ironMat);
      rail.position.set(rx, 1.45, -2.45);
      rail.rotation.x = 0.42;
      entry.add(rail);
      for (const rz of [-1.45, -3.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), ironMat);
        post.position.set(rx, rz === -1.45 ? 1.4 : 0.6, rz);
        entry.add(post);
      }
    }
    // Warm entry sconces
    for (const sx of [-1.85, 1.85]) {
      const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lanternGlowMat);
      sconce.position.set(sx, 3.6, -0.45);
      entry.add(sconce);
    }

    group.add(entry);

    // Low clipped hedges flanking Cascadilla Hall front lawn
    addSegment(-196.0, 597.2, -186.0, 597.0, 1.1, 0.95, 1.0, hedgeMat);
    addSegment(-177.0, 596.8, -156.5, 596.2, 1.1, 0.95, 1.0, hedgeMat);
  }

  // =========================================================================
  // 4. SCHWARTZ CENTER GORGE-SIDE COLUMNED LOGGIA & NW TERRACE
  //    NW corner at (-147.2, 592.0), north wall runs east to (-70.2, 589.7).
  //    We detail the western ~26m within our 40m radius: x = -147.2 to -121.0
  // =========================================================================
  {
    // Raised marble terrace plinth along north face of Schwartz Center
    addSegment(-147.2, 589.6, -121.0, 588.8, 4.4, 0.85, 2.5, marbleMat, 0);

    // Postmodern columned loggia (Stirling style: paired square Vermont marble piers + teal cornice)
    const numBays = 6;
    const xStart = -146.5;
    const xEnd = -122.5;
    for (let i = 0; i <= numBays; i++) {
      const t = i / numBays;
      const px = xStart + (xEnd - xStart) * t;
      const pz = 588.2 - t * 0.7;
      const py = getH(px, pz);

      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.68, 7.2, 0.68), marbleMat);
      pier.position.set(px, py + 2.8, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      group.add(pier);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.9), bluestoneMat);
      base.position.set(px, py - 0.1, pz);
      group.add(base);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.28, 0.86), tealTrimMat);
      cap.position.set(px, py + 6.45, pz);
      group.add(cap);
    }

    // Continuous loggia entablature & oxidized-copper teal overhang beam
    addSegment(-147.0, 589.2, -122.0, 588.5, 3.6, 0.7, 0.05, marbleMat, 6.6);
    addSegment(-147.2, 589.2, -121.8, 588.5, 3.9, 0.28, 0.02, tealTrimMat, 7.3);

    // Wide granite steps descending from NW terrace to the Cascadilla Place walkway
    for (let s = 0; s < 3; s++) {
      addSegment(-145.5, 587.2 - s * 0.42, -135.5, 586.9 - s * 0.42, 0.44, 0.65 - s * 0.2, 1.4, bluestoneCapMat);
    }

    // Performing Arts poster kiosk near Schwartz NW corner (-148.2, 587.4)
    const kx = -148.2;
    const kz = 587.4;
    const ky = getH(kx, kz);
    const kiosk = new THREE.Group();
    kiosk.position.set(kx, ky, kz);

    const kBase = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 1.6, 8), bluestoneMat);
    kBase.position.y = -0.2;
    kiosk.add(kBase);

    const posterTex = ctx.makeSignTexture('SCHWARTZ CENTER · ARTS', '#1c3b36', '#f2efe6', 512, 256);
    const kBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 2.3, 8),
      new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.6 })
    );
    kBody.position.y = 1.65;
    kBody.castShadow = true;
    kiosk.add(kBody);

    const kRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.75, 8), tealTrimMat);
    kRoof.position.y = 3.15;
    kiosk.add(kRoof);
    group.add(kiosk);
  }

  // =========================================================================
  // 5. SIGNAGE, STREET FURNITURE, LAMPS, BIKE RACKS, HYDRANT & PARKED CARS
  // =========================================================================
  // Cascadilla Hall monument sign on front lawn (-169.5, 592.5)
  {
    const sx = -169.5;
    const sz = 592.5;
    const sy = getH(sx, sz);
    const signG = new THREE.Group();
    signG.position.set(sx, sy, sz);
    signG.rotation.y = 0.12;

    const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 0.55), bluestoneMat);
    base.position.y = -0.25;
    signG.add(base);

    const plaqueTex = ctx.makeSignTexture('CASCADILLA HALL · 1866', '#2a2b2e', '#f0eadc', 512, 140);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.88, 0.16),
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.55 })
    );
    board.position.y = 1.05;
    board.castShadow = true;
    signG.add(board);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.14, 0.32), sandstoneMat);
    cap.position.y = 1.54;
    signG.add(cap);
    group.add(signG);
  }

  // Cascadilla Place street sign post at turnaround (-161.2, 587.8)
  {
    const px = -161.2;
    const pz = 587.8;
    const py = getH(px, pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.8, 6), ironMat);
    pole.position.set(px, py + 1.2, pz);
    group.add(pole);

    const stTex = ctx.makeSignTexture('CASCADILLA PL', '#1e5e3a', '#ffffff', 512, 110);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.28, 0.05),
      new THREE.MeshStandardMaterial({ map: stTex, roughness: 0.45 })
    );
    blade.position.set(px, py + 2.95, pz);
    blade.rotation.y = 0.18;
    group.add(blade);
  }

  // Cascadilla Gorge Overlook info sign near gorge parapet (-150.5, 581.2)
  {
    const gx = -150.5;
    const gz = 581.2;
    const gy = getH(gx, gz);
    const gSign = new THREE.Group();
    gSign.position.set(gx, gy, gz);

    for (const ox of [-0.55, 0.55]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), ironMat);
      leg.position.set(ox, 0.35, 0);
      gSign.add(leg);
    }
    const gTex = ctx.makeSignTexture('CASCADILLA GORGE RIM', '#B31B1B', '#FFFFFF', 512, 160);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.55, 0.08),
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.5 })
    );
    panel.position.set(0, 1.25, 0);
    panel.rotation.x = -0.35;
    gSign.add(panel);
    group.add(gSign);
  }

  // Campus lampposts along Cascadilla Place, plaza, and breezeway
  addCampusLamp(-190.5, 582.5, false);
  addCampusLamp(-174.5, 580.8, true);
  addCampusLamp(-157.5, 581.5, true);
  addCampusLamp(-140.5, 581.5, true);
  addCampusLamp(-127.0, 581.7, false);
  addCampusLamp(-164.5, 589.6, false);
  addCampusLamp(-152.2, 598.5, true);

  // Benches along the gorge rim overlook & pedestrian plaza
  addBench(-166.5, 581.3, 0.08);
  addBench(-154.0, 581.4, 0.0);
  addBench(-144.0, 581.4, 0.0);
  addBench(-134.5, 581.6, -0.05);

  // Trash / recycling bins
  for (const [tx, tz] of [[-160.2, 587.6], [-146.5, 582.0], [-152.6, 594.0]]) {
    const ty = getH(tx, tz);
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 1.35, 10), ironMat);
    bin.position.set(tx, ty + 0.3, tz);
    bin.castShadow = true;
    group.add(bin);
  }

  // Inverted-U steel bike racks near Cascadilla Hall NE lawn (-158.0, 593.0)
  for (let i = 0; i < 5; i++) {
    const rx = -159.5 + i * 0.9;
    const rz = 593.0;
    const ry = getH(rx, rz);
    const rack = new THREE.Group();
    rack.position.set(rx, ry, rz);
    for (const lz of [-0.35, 0.35]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), steelMat);
      leg.position.set(0, 0.25, lz);
      rack.add(leg);
    }
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), steelMat);
    top.rotation.x = Math.PI / 2;
    top.position.set(0, 0.85, 0);
    rack.add(top);
    group.add(rack);
  }

  // Red fire hydrant on south curb (-168.5, 588.4)
  {
    const hx = -168.5;
    const hz = 588.4;
    const hy = getH(hx, hz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 1.25, 8), hydrantRedMat);
    body.position.set(hx, hy + 0.22, hz);
    body.castShadow = true;
    group.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), hydrantRedMat);
    dome.position.set(hx, hy + 0.85, hz);
    group.add(dome);
  }

  // 4-wheel plane-fitting DEM seating for cars oriented along local X
  function seatVehicle(vehicle, x, z, yaw, halfTrack, xFront, xRear) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wheelY = (lx, lz) => getH(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
    const fl = wheelY(xFront, -halfTrack);
    const fr = wheelY(xFront, halfTrack);
    const rl = wheelY(xRear, -halfTrack);
    const rr = wheelY(xRear, halfTrack);
    const xSlope = (fl + fr - rl - rr) / (2 * (xFront - xRear));
    const zSlope = (fr + rr - fl - rl) / (4 * halfTrack);
    const originY = (fl + fr + rl + rr) / 4 - xSlope * (xFront + xRear) * 0.5;
    vehicle.position.set(x, originY, z);
    vehicle.rotation.order = 'YXZ';
    vehicle.rotation.set(-Math.atan(zSlope), yaw, Math.atan(xSlope));
  }

  // Parallel parked cars along the south curb of Cascadilla Place (west of turnaround)
  const parkedCars = [
    { x: -189.0, z: 591.2, yaw: 0.18, color: '#2b3d54' },
    { x: -179.5, z: 589.4, yaw: 0.14, color: '#a8adb5' },
    { x: -171.2, z: 588.6, yaw: 0.08, color: '#6b2226' },
  ];
  for (const car of parkedCars) {
    const cg = new THREE.Group();
    seatVehicle(cg, car.x, car.z, car.yaw, 0.9, 1.35, -1.35);

    const paint = new THREE.MeshStandardMaterial({ color: car.color, roughness: 0.32, metalness: 0.45 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.82, 1.8), paint);
    chassis.position.y = 0.72;
    chassis.castShadow = true;
    cg.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.65, 1.56), glassDarkMat);
    cabin.position.set(-0.2, 1.38, 0);
    cabin.castShadow = true;
    cg.add(cabin);

    for (const wx of [-1.35, 1.35]) {
      for (const wz of [-0.9, 0.9]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10), ironMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.34, wz);
        cg.add(wheel);
      }
    }
    group.add(cg);
  }

  // =========================================================================
  // 6. MATURE GORGE-RIM WOODLAND & CASCADILLA LAWN TREES
  // =========================================================================
  // Gorge rim deciduous & hemlock trees immediately north of the parapet (z = 569..578)
  const rimDeciduous = [
    [-194, 577.5, 1.15, 0],
    [-184, 575.0, 1.25, 1],
    [-175, 574.2, 1.05, 2],
    [-165, 571.8, 1.25, 3],
    [-156, 574.5, 1.15, 0],
    [-146, 574.0, 1.25, 1],
    [-136, 574.6, 1.1, 2],
    [-127, 575.5, 1.0, 3],
  ];
  for (const [tx, tz, sc, sd] of rimDeciduous) {
    addDeciduousTree(tx, tz, sc, sd);
  }

  const rimHemlocks = [
    [-189, 571.5, 1.15],
    [-170, 570.5, 1.25],
    [-160, 569.5, 1.2],
    [-141, 570.5, 1.15],
    [-131, 571.8, 1.05],
  ];
  for (const [tx, tz, sc] of rimHemlocks) {
    addHemlock(tx, tz, sc);
  }

  // Ornamental campus shade trees framing Cascadilla Hall front lawn (clear of main entry sightline)
  addDeciduousTree(-193.5, 595.5, 1.0, 1);
  addDeciduousTree(-165.0, 594.5, 0.95, 3);
  addDeciduousTree(-155.5, 594.8, 0.85, 0);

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
        lanternGlowMat.emissiveIntensity += (glowTarget - lanternGlowMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
