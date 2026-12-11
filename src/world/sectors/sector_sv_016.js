import * as THREE from 'three';

// Street View Point #016 — Stewart Avenue Bridge over Cascadilla Gorge
// GPS: 42.443279, -76.489612 | Simulator Coords: x = -411.7, z = 525.5

export const BUILDING_OVERRIDES = {
  'Chi Phi Fraternity': {
    wallColor: '#8d877a',
    trimColor: '#3a2d24',
    roofColor: '#3f444c',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    hasDormers: true,
    hasPortico: false,
  },
  'The Dorm Hotel': {
    wallColor: '#ece9e2',
    trimColor: '#2c3036',
    roofColor: '#3b4048',
    roofStyle: 'hip',
    windowStyle: 'brick_punched',
    hasDormers: false,
    hasPortico: false,
  },
  '112 Edgemoor Lane': {
    wallColor: '#f0ece2',
    trimColor: '#f8f6f1',
    roofColor: '#44484f',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: true,
  },
};

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#8b8380';
  g.fillRect(0, 0, 512, 512);

  // Fine aggregate grain
  for (let i = 0; i < 6500; i++) {
    const x = (i * 97) % 512;
    const y = (i * 211 + Math.floor(i / 5)) % 512;
    const v = 118 + ((i * 37) % 44);
    g.fillStyle = `rgb(${v},${v - 5},${v - 7})`;
    g.fillRect(x, y, 2, 2);
  }

  // Subtle weathered tire tracks
  g.fillStyle = 'rgba(72, 66, 64, 0.14)';
  g.fillRect(105, 0, 72, 512);
  g.fillRect(335, 0, 72, 512);

  // Subtle asphalt seam cracks
  g.strokeStyle = 'rgba(60, 55, 53, 0.35)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(256, 0);
  g.lineTo(252, 170);
  g.lineTo(260, 340);
  g.lineTo(255, 512);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGrateTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#3d5447';
  g.fillRect(0, 0, 256, 256);

  // Sage-green steel diamond-mesh pedestrian bridge grate
  g.strokeStyle = '#7ea38c';
  g.lineWidth = 3;
  const step = 16;
  for (let i = -256; i < 512; i += step) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 256, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(i + 256, 0);
    g.lineTo(i, 256);
    g.stroke();
  }
  // Subtle rust/wear patina
  g.fillStyle = 'rgba(130, 96, 68, 0.12)';
  g.fillRect(40, 0, 120, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBrickApronTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#a86b5e';
  g.fillRect(0, 0, 256, 256);

  // Stamped terracotta brick paver pattern
  g.strokeStyle = 'rgba(84, 52, 46, 0.35)';
  g.lineWidth = 2;
  const bh = 16;
  const bw = 32;
  for (let r = 0; r < 16; r++) {
    const y = r * bh;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
    const off = (r % 2) * (bw / 2);
    for (let x = off; x < 256; x += bw) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y + bh);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStoneMasonryTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6f6a60';
  g.fillRect(0, 0, 256, 256);

  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = -(r % 2) * 24;
    let idx = r * 7;
    while (x < 256) {
      const w = 36 + ((idx * 29) % 34);
      const shade = 88 + ((idx * 19) % 34);
      g.fillStyle = `rgb(${shade + 6},${shade + 2},${shade - 6})`;
      g.fillRect(x + 2, r * rh + 2, w - 3, rh - 3);
      x += w;
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_016_stewart_ave_bridge';

  const getH = ctx.getHeight;

  // Shared materials matched to May 2024 Street View at 501 Stewart Ave
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: makeAsphaltTexture(),
    roughness: 0.88,
    metalness: 0.04,
  });
  const brickApronMat = new THREE.MeshStandardMaterial({
    map: makeBrickApronTexture(),
    roughness: 0.85,
    metalness: 0.04,
  });
  const grateMat = new THREE.MeshStandardMaterial({
    map: makeGrateTexture(),
    roughness: 0.65,
    metalness: 0.35,
  });
  const sageRailMat = new THREE.MeshStandardMaterial({
    color: '#8cb39a',
    roughness: 0.52,
    metalness: 0.32,
  });
  const sageCurbMat = new THREE.MeshStandardMaterial({
    color: '#95b8a2',
    roughness: 0.68,
    metalness: 0.18,
  });
  const sageDarkMat = new THREE.MeshStandardMaterial({
    color: '#526f5e',
    roughness: 0.58,
    metalness: 0.42,
  });
  const steelArchMat = new THREE.MeshStandardMaterial({
    color: '#5b7767',
    roughness: 0.55,
    metalness: 0.45,
  });
  const drainMat = new THREE.MeshStandardMaterial({
    color: '#3c312b',
    roughness: 0.78,
    metalness: 0.45,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: makeStoneMasonryTexture(),
    roughness: 0.9,
    metalness: 0.05,
  });
  const shaleMat = new THREE.MeshStandardMaterial({
    color: '#4c4b47',
    roughness: 0.92,
    metalness: 0.04,
  });
  const shaleDarkMat = new THREE.MeshStandardMaterial({
    color: '#393936',
    roughness: 0.94,
    metalness: 0.04,
  });
  const foamMat = new THREE.MeshStandardMaterial({
    color: '#d8e9f0',
    roughness: 0.4,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#b7b3aa',
    roughness: 0.86,
  });
  const ironBlackMat = new THREE.MeshStandardMaterial({
    color: '#1e2126',
    roughness: 0.5,
    metalness: 0.55,
  });
  const woodPoleMat = new THREE.MeshStandardMaterial({
    color: '#5c4a38',
    roughness: 0.9,
  });
  const wireMat = new THREE.MeshBasicMaterial({ color: '#1b1d20' });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3b2b', roughness: 0.92 });
  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#336426', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#43782f', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#538a39', roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: '#29531f', roughness: 0.88 }),
  ];
  const redMapleMat = new THREE.MeshStandardMaterial({ color: '#6b2a2c', roughness: 0.85 });

  // =========================================================================
  // 1. STEWART AVENUE HISTORIC STEEL-ARCH BRIDGE OVER CASCADILLA GORGE
  //    Spans from North (-406.85, 495.7) to South (-414.58, 543.42)
  // =========================================================================
  const northX = -406.85;
  const northZ = 495.7;
  const southX = -414.58;
  const southZ = 543.42;
  const midX = (northX + southX) * 0.5;
  const midZ = (northZ + southZ) * 0.5;
  const bridgeLen = Math.hypot(southX - northX, southZ - northZ); // ~48.34m
  const bridgeYaw = Math.atan2(southX - northX, southZ - northZ); // ~-0.1606 rad

  // Deck top at y = -39.38 cleanly covers all raw campusBuilder bridge boxes (-39.53..-41.13)
  const deckTopY = -39.38;
  const deckThick = 0.72;
  const roadW = 8.4;
  const walkW = 1.95;
  const curbW = 0.28;
  const totalW = roadW + 2 * (curbW + walkW); // ~12.86m

  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(midX, deckTopY, midZ);
  bridgeGroup.rotation.y = bridgeYaw;
  group.add(bridgeGroup);

  const halfL = bridgeLen * 0.5 + 0.6; // ~24.77m

  // Main asphalt roadway deck
  const roadDeck = new THREE.Mesh(
    new THREE.BoxGeometry(roadW, deckThick, halfL * 2),
    asphaltMat
  );
  roadDeck.position.set(0, -deckThick * 0.5, 0);
  roadDeck.receiveShadow = true;
  roadDeck.castShadow = true;
  bridgeGroup.add(roadDeck);

  // Under-deck dark steel enclosure plate (cleanly hides stepped campusBuilder boxes from below)
  const underSlab = new THREE.Mesh(
    new THREE.BoxGeometry(totalW - 0.3, 1.55, halfL * 2 - 1.2),
    sageDarkMat
  );
  underSlab.position.set(0, -deckThick - 0.75, 0);
  underSlab.castShadow = true;
  underSlab.receiveShadow = true;
  bridgeGroup.add(underSlab);

  // Side fascia steel beams along east & west outer edges
  for (const side of [-1, 1]) {
    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.15, halfL * 2),
      steelArchMat
    );
    fascia.position.set(side * (totalW * 0.5 - 0.14), -0.55, 0);
    fascia.castShadow = true;
    bridgeGroup.add(fascia);

    // Raised sage-green curb
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(curbW, 0.24, halfL * 2),
      sageCurbMat
    );
    curb.position.set(side * (roadW * 0.5 + curbW * 0.5), 0.11, 0);
    curb.castShadow = true;
    curb.receiveShadow = true;
    bridgeGroup.add(curb);

    // Sage-green diamond-mesh steel grated pedestrian sidewalk
    const walkway = new THREE.Mesh(
      new THREE.BoxGeometry(walkW, 0.26, halfL * 2),
      grateMat
    );
    walkway.position.set(side * (roadW * 0.5 + curbW + walkW * 0.5), 0.08, 0);
    walkway.receiveShadow = true;
    walkway.castShadow = true;
    bridgeGroup.add(walkway);

    // Cast-iron rectangular storm drain grates along gutter (seen in sv_60, sv_120)
    for (const dz of [-14, -4, 6, 16]) {
      const drain = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.03, 0.85),
        drainMat
      );
      drain.position.set(side * (roadW * 0.5 - 0.32), 0.015, dz);
      bridgeGroup.add(drain);
    }

    // Iconic Sage-Green 4-Rail Steel Guardrails with vertical infill pickets
    const railX = side * (totalW * 0.5 - 0.14);
    const railHeights = [0.34, 0.58, 0.82, 1.08];
    const railGeo = new THREE.BoxGeometry(0.11, 0.12, halfL * 2);
    for (const ry of railHeights) {
      const rail = new THREE.Mesh(railGeo, sageRailMat);
      rail.position.set(railX, ry, 0);
      rail.castShadow = true;
      bridgeGroup.add(rail);
    }

    // Top flat cap rail
    const topCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.06, halfL * 2),
      sageRailMat
    );
    topCap.position.set(railX, 1.16, 0);
    topCap.castShadow = true;
    bridgeGroup.add(topCap);

    // Vertical H-posts every 2.4m + bolted splice plates
    const postGeo = new THREE.BoxGeometry(0.14, 1.18, 0.12);
    const picketGeo = new THREE.BoxGeometry(0.03, 0.88, 0.03);
    const postSpacing = 2.4;
    for (let z = -halfL + 0.3; z <= halfL - 0.2; z += postSpacing) {
      const post = new THREE.Mesh(postGeo, sageRailMat);
      post.position.set(railX + side * 0.03, 0.59, z);
      post.castShadow = true;
      bridgeGroup.add(post);
    }

    // Vertical safety mesh/picket bars behind the 4 horizontal rails
    for (let z = -halfL + 0.5; z <= halfL - 0.4; z += 0.55) {
      const picket = new THREE.Mesh(picketGeo, sageDarkMat);
      picket.position.set(railX + side * 0.05, 0.62, z);
      bridgeGroup.add(picket);
    }
  }

  // Terracotta / Brick-Red Approach Aprons at BOTH ends (prominent in sv_0, sv_60, sv_180, sv_240)
  // North apron (gently merges into north Stewart Ave)
  const northApron = new THREE.Mesh(
    new THREE.BoxGeometry(roadW + 0.4, 0.35, 6.2),
    brickApronMat
  );
  northApron.position.set(0, -0.14, -halfL - 2.9);
  northApron.rotation.x = -0.025;
  northApron.receiveShadow = true;
  bridgeGroup.add(northApron);

  // South apron (gently slopes down from bridge deck into south Stewart Ave)
  const southApron = new THREE.Mesh(
    new THREE.BoxGeometry(roadW + 0.4, 0.45, 8.2),
    brickApronMat
  );
  southApron.position.set(0, -0.45, halfL + 3.8);
  southApron.rotation.x = 0.065;
  southApron.receiveShadow = true;
  bridgeGroup.add(southApron);

  // Transition concrete sidewalks at both bridge approaches
  for (const side of [-1, 1]) {
    const nWalk = new THREE.Mesh(
      new THREE.BoxGeometry(walkW + 0.2, 0.32, 5.5),
      concreteMat
    );
    nWalk.position.set(side * (roadW * 0.5 + curbW + walkW * 0.5), -0.04, -halfL - 2.6);
    nWalk.receiveShadow = true;
    bridgeGroup.add(nWalk);

    const sWalk = new THREE.Mesh(
      new THREE.BoxGeometry(walkW + 0.2, 0.42, 7.2),
      concreteMat
    );
    sWalk.position.set(side * (roadW * 0.5 + curbW + walkW * 0.5), -0.36, halfL + 3.4);
    sWalk.rotation.x = 0.065;
    sWalk.receiveShadow = true;
    bridgeGroup.add(sWalk);
  }

  // Historic Twin Steel Deck Arch Ribs + Spandrel Columns + Cross-Bracing under the Bridge
  const archSpan = 36.0;
  const archRise = 5.4;
  const archSegments = 14;
  const archBaseY = -6.8;
  for (const side of [-1, 1]) {
    const ax = side * (roadW * 0.5 + 0.45);
    for (let i = 0; i < archSegments; i++) {
      const t0 = i / archSegments;
      const t1 = (i + 1) / archSegments;
      const z0 = (t0 - 0.5) * archSpan;
      const z1 = (t1 - 0.5) * archSpan;
      const y0 = archBaseY + archRise * Math.sin(t0 * Math.PI);
      const y1 = archBaseY + archRise * Math.sin(t1 * Math.PI);
      const segLen = Math.hypot(z1 - z0, y1 - y0);
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.52, segLen + 0.12),
        steelArchMat
      );
      seg.position.set(ax, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
      seg.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
      seg.castShadow = true;
      bridgeGroup.add(seg);

      // Vertical spandrel column from arch rib up to under-deck girder
      if (i > 0 && i < archSegments) {
        const colH = Math.max(0.5, -1.6 - y0);
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, colH, 0.28),
          steelArchMat
        );
        col.position.set(ax, y0 + colH * 0.5, z0);
        col.castShadow = true;
        bridgeGroup.add(col);
      }
    }
  }

  // Lateral cross-bracing struts between the two steel arch ribs
  for (let i = 2; i < archSegments - 1; i += 2) {
    const t = i / archSegments;
    const z = (t - 0.5) * archSpan;
    const y = archBaseY + archRise * Math.sin(t * Math.PI);
    const strut = new THREE.Mesh(
      new THREE.BoxGeometry(roadW + 0.9, 0.24, 0.24),
      sageDarkMat
    );
    strut.position.set(0, y, z);
    bridgeGroup.add(strut);
  }

  // Massive Ithaca Grey-Brown Stone Masonry Abutments & Wing Walls (sunk deep into gorge walls)
  for (const end of [-1, 1]) {
    const abutZ = end * (halfL - 2.6);
    const abut = new THREE.Mesh(
      new THREE.BoxGeometry(totalW + 1.2, 10.5, 6.4),
      stoneMat
    );
    abut.position.set(0, -6.4, abutZ);
    abut.castShadow = true;
    abut.receiveShadow = true;
    bridgeGroup.add(abut);

    // Flared stone wing walls at bridge corners
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 3.6, 5.2),
        stoneMat
      );
      wing.position.set(side * (totalW * 0.5 + 0.35), -1.1, end * (halfL + 2.2));
      wing.rotation.y = side * end * 0.22;
      wing.castShadow = true;
      wing.receiveShadow = true;
      bridgeGroup.add(wing);

      // Stone coping cap on wing wall
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(1.26, 0.22, 5.35),
        concreteMat
      );
      cap.position.set(side * (totalW * 0.5 + 0.35), 0.72, end * (halfL + 2.2));
      cap.rotation.y = side * end * 0.22;
      bridgeGroup.add(cap);
    }
  }

  // =========================================================================
  // 2. CASCADILLA GORGE SHALE ROCK LEDGES & STREAM BOULDERS UNDER BRIDGE
  // =========================================================================
  const ledges = [
    [-401, 513, 8.5, 1.4, 4.8, 0.15],
    [-396, 521, 9.0, 1.8, 5.4, -0.1],
    [-424, 516, 8.0, 1.5, 5.0, 0.2],
    [-426, 528, 7.5, 1.6, 4.5, -0.18],
    [-404, 534, 7.0, 1.4, 4.2, 0.12],
    [-420, 505, 7.5, 1.7, 4.4, -0.08],
  ];
  ledges.forEach(([lx, lz, w, h, d, ry], i) => {
    const y = getH(lx, lz);
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(w, h + 2.2, d),
      i % 2 === 0 ? shaleMat : shaleDarkMat
    );
    slab.position.set(lx, y - 0.6, lz);
    slab.rotation.y = ry;
    slab.receiveShadow = true;
    slab.castShadow = true;
    group.add(slab);
  });

  // Creek bed boulders & whitewater ripples beneath the arch
  const boulders = [
    [-415.5, 519.2, 0.9],
    [-407.2, 523.8, 1.1],
    [-418.4, 526.1, 0.85],
    [-404.8, 517.5, 0.75],
    [-412.6, 513.4, 0.95],
  ];
  const boulderGeo = new THREE.DodecahedronGeometry(1, 1);
  for (const [bx, bz, r] of boulders) {
    const by = getH(bx, bz);
    const b = new THREE.Mesh(boulderGeo, shaleMat);
    b.scale.set(r * 1.25, r * 0.65, r);
    b.position.set(bx, by + 0.1, bz);
    b.rotation.set(0.2, bx, 0.1);
    b.receiveShadow = true;
    group.add(b);
  }

  for (const [fx, fz, fr] of [
    [-408, 521, 1.3],
    [-415, 524, 1.4],
    [-422, 526, 1.2],
  ]) {
    const fy = getH(fx, fz);
    const foam = new THREE.Mesh(
      new THREE.CylinderGeometry(fr, fr * 1.15, 0.04, 10),
      foamMat
    );
    foam.scale.set(1.4, 1, 0.55);
    foam.position.set(fx, fy + 0.08, fz);
    foam.rotation.y = 0.25;
    group.add(foam);
  }

  // =========================================================================
  // 3. SE BRIDGE CORNER: CASCADILLA GORGE TRAIL STAIRS, FENCE & PARKING LOT
  //    (Visible in sv_120 and sv_180)
  // =========================================================================
  // Trailhead descending stone steps at SE bridge end (-405.5, 543.5 -> -398.5, 539.5)
  const stairGroup = new THREE.Group();
  const stStartX = -406.5;
  const stStartZ = 543.8;
  const stBaseY = getH(stStartX, stStartZ);
  stairGroup.position.set(stStartX, stBaseY, stStartZ);
  stairGroup.rotation.y = -0.35;
  group.add(stairGroup);

  for (let s = 0; s < 10; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.35, 0.45),
      stoneMat
    );
    step.position.set(s * 0.38, -s * 0.22 - 0.1, 0);
    step.receiveShadow = true;
    step.castShadow = true;
    stairGroup.add(step);
  }
  // Black metal pipe handrails on trail stairs
  for (const side of [-0.92, 0.92]) {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 4.4, 6),
      ironBlackMat
    );
    rail.position.set(1.75, -0.15, side);
    rail.rotation.z = Math.PI / 2 - 0.52;
    stairGroup.add(rail);
    for (const p of [0, 1.75, 3.5]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 1.15, 6),
        ironBlackMat
      );
      post.position.set(p, -p * 0.55 + 0.42, side);
      stairGroup.add(post);
    }
  }

  // Black steel perimeter fence along SE parking lot overlook (sv_120, sv_180)
  const fencePts = [
    [-405.8, 545.8],
    [-398.5, 546.8],
    [-391.2, 548.2],
    [-384.5, 549.5],
  ];
  for (let i = 0; i < fencePts.length - 1; i++) {
    const [x0, z0] = fencePts[i];
    const [x1, z1] = fencePts[i + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const my = getH(mx, mz);
    const ang = Math.atan2(x1 - x0, z1 - z0);

    const fg = new THREE.Group();
    fg.position.set(mx, my, mz);
    fg.rotation.y = ang;
    group.add(fg);

    for (const ry of [0.22, 1.08]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, segLen), ironBlackMat);
      bar.position.set(0, ry, 0);
      fg.add(bar);
    }
    const nPosts = Math.max(2, Math.floor(segLen / 1.8));
    for (let k = 0; k <= nPosts; k++) {
      const zp = -segLen * 0.5 + (k / nPosts) * segLen;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.2, 0.07), ironBlackMat);
      p.position.set(0, 0.15, zp);
      fg.add(p);
    }
  }

  // Trailhead Wayfinding Sign at SE corner
  if (typeof ctx.makeSignTexture === 'function') {
    const sx = -407.0;
    const sz = 547.8;
    const sy = getH(sx, sz);
    const signPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 2.9, 8),
      ironBlackMat
    );
    signPost.position.set(sx, sy + 0.6, sz);
    group.add(signPost);

    const signTex = ctx.makeSignTexture('CASCADILLA GORGE TRAIL', '#1b2620', '#eef3ef', 512, 128);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.38, 0.06),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })
    );
    signBoard.position.set(sx, sy + 1.85, sz);
    signBoard.rotation.y = -0.25;
    group.add(signBoard);
  }

  // =========================================================================
  // 4. DECORATIVE STREETLAMPS, WOODEN UTILITY POLES & OVERHEAD LINES
  //    (Visible in sv_0, sv_120, sv_180, sv_240, sv_300)
  // =========================================================================
  function addStreetLamp(x, z, armYaw = 0) {
    const y = getH(x, z);
    const lg = new THREE.Group();
    lg.position.set(x, y, z);
    lg.rotation.y = armYaw;
    group.add(lg);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.11, 6.2, 8),
      ironBlackMat
    );
    pole.position.y = 2.1; // sunk 1m into ground
    pole.castShadow = true;
    lg.add(pole);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.07, 1.25),
      ironBlackMat
    );
    arm.position.set(0, 5.1, 0.55);
    lg.add(arm);

    const globeMat = new THREE.MeshStandardMaterial({
      color: '#fff4d6',
      emissive: '#ffcf7a',
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), globeMat);
    globe.position.set(0, 4.92, 1.12);
    lg.add(globe);

    if (Array.isArray(ctx.nightLights)) {
      ctx.nightLights.push(globeMat);
    }
  }

  addStreetLamp(-406.2, 549.2, -Math.PI * 0.5); // SE bridge lamp (visible in sv_120, sv_180)
  addStreetLamp(-401.8, 491.5, -Math.PI * 0.5); // NE bridge lamp

  // Wooden utility poles along west edge & SE edge with overhead power lines across gorge
  const poleCoords = [
    [-422.5, 546.5], // SW bridge pole (sv_240)
    [-415.2, 491.0], // NW bridge pole (sv_0, sv_300)
    [-395.0, 548.5], // SE lot pole (sv_120, sv_180)
  ];
  const poleTops = [];
  for (const [px, pz] of poleCoords) {
    const py = getH(px, pz);
    const poleH = 12.5;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.21, poleH + 2.5, 8),
      woodPoleMat
    );
    pole.position.set(px, py + poleH * 0.5 - 1.25, pz);
    pole.castShadow = true;
    group.add(pole);

    const crossArm = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.14, 0.14),
      woodPoleMat
    );
    crossArm.position.set(px, py + poleH - 1.6, pz);
    crossArm.rotation.y = bridgeYaw;
    group.add(crossArm);

    poleTops.push(new THREE.Vector3(px, py + poleH - 1.5, pz));
  }

  // Overhead power lines spanning west side of gorge (SW pole -> NW pole)
  for (const xOff of [-0.75, 0, 0.75]) {
    const pA = poleTops[0].clone().add(new THREE.Vector3(xOff, 0, 0));
    const pB = poleTops[1].clone().add(new THREE.Vector3(xOff, 0, 0));
    const mid = pA.clone().lerp(pB, 0.5);
    mid.y -= 1.6; // catenary sag
    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const wireGeo = new THREE.TubeGeometry(curve, 16, 0.025, 4, false);
    group.add(new THREE.Mesh(wireGeo, wireMat));
  }

  // =========================================================================
  // 5. PARKED CARS (SE parking lot in sv_120/sv_180 & NW curb in sv_0/sv_300)
  // =========================================================================
  function addParkedCar(x, z, yaw, bodyColor) {
    const y = getH(x, z);
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.y = yaw;
    group.add(cg);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.38,
      metalness: 0.45,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#1e2730',
      roughness: 0.18,
      metalness: 0.65,
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#1a1b1e', roughness: 0.85 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.68, 4.25), bodyMat);
    chassis.position.y = 0.58;
    chassis.castShadow = true;
    cg.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.2), glassMat);
    cabin.position.set(0, 1.15, -0.15);
    cabin.castShadow = true;
    cg.add(cabin);

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.88, 0.88]) {
      for (const wz of [-1.28, 1.28]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, 0.32, wz);
        cg.add(w);
      }
    }
  }

  // SE parking lot cars (seen in sv_120 & sv_180)
  addParkedCar(-386.5, 555.2, 1.35, '#c4c7cc');
  addParkedCar(-381.2, 558.4, 1.4, '#364454');
  // NW Stewart Ave curb cars (seen in sv_0 & sv_300)
  addParkedCar(-416.8, 489.2, -0.16, '#2b2d32');
  addParkedCar(-420.5, 486.0, 1.3, '#a83333');

  // =========================================================================
  // 6. LUSH MULTI-LAYERED CASCADILLA GORGE TREE CANOPY & UNDERSTORY SHRUBS
  //    Dense deciduous forest rising from both gorge banks (all 6 SV angles!)
  // =========================================================================
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);

  function addGorgeTree(x, z, height, crownR, matIdx, isRedMaple = false) {
    const y = getH(x, z);
    const tg = new THREE.Group();
    // Sink trunk 2.5m into steep gorge slope so nothing ever floats
    tg.position.set(x, y, z);
    group.add(tg);

    const trunkH = height * 0.52;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(crownR * 0.08, crownR * 0.14, trunkH + 2.5, 7),
      trunkMat
    );
    trunk.position.y = trunkH * 0.5 - 1.25;
    trunk.castShadow = true;
    tg.add(trunk);

    const mat = isRedMaple ? redMapleMat : foliageMats[matIdx % foliageMats.length];
    const offsets = [
      [0, trunkH + crownR * 0.45, 0, 1.0, 0.88, 1.0],
      [crownR * 0.48, trunkH + crownR * 0.15, crownR * 0.3, 0.76, 0.7, 0.78],
      [-crownR * 0.46, trunkH + crownR * 0.22, -crownR * 0.28, 0.78, 0.72, 0.76],
      [0.12, trunkH + crownR * 0.92, -0.18, 0.68, 0.62, 0.68],
    ];
    for (const [ox, oy, oz, sx, sy, sz] of offsets) {
      const c = new THREE.Mesh(crownGeo, mat);
      c.scale.set(crownR * sx, crownR * sy, crownR * sz);
      c.position.set(ox, oy, oz);
      c.rotation.set(ox, oy, oz);
      c.castShadow = true;
      c.receiveShadow = true;
      tg.add(c);
    }
  }

  function addShrub(x, z, r, matIdx, isRed = false) {
    const y = getH(x, z);
    const s = new THREE.Mesh(
      crownGeo,
      isRed ? redMapleMat : foliageMats[matIdx % foliageMats.length]
    );
    s.scale.set(r * 1.25, r * 0.72, r * 1.15);
    s.position.set(x, y + r * 0.25, z);
    s.rotation.y = x + z;
    s.castShadow = true;
    s.receiveShadow = true;
    group.add(s);
  }

  // East gorge canopy (seen prominently in sv_0 right, sv_60, sv_120, sv_180 left)
  const eastTrees = [
    [-395.5, 502.0, 17.5, 4.6, 0],
    [-388.0, 507.5, 19.0, 5.0, 1],
    [-394.5, 514.5, 16.0, 4.4, 2],
    [-386.5, 518.0, 20.5, 5.2, 3],
    [-395.0, 526.0, 15.5, 4.5, 0],
    [-389.0, 529.5, 18.5, 4.8, 1],
    [-395.5, 537.5, 16.5, 4.4, 2],
    [-385.0, 539.0, 19.5, 5.0, 3],
    [-394.5, 493.5, 15.0, 4.1, 1],
    [-397.0, 560.5, 13.5, 4.8, 2], // Large shade tree on SE grassy slope (sv_120, sv_180)
  ];
  for (const [tx, tz, th, tr, mi] of eastTrees) {
    addGorgeTree(tx, tz, th, tr, mi);
  }

  // West gorge canopy (seen prominently in sv_0 left, sv_180 right, sv_240, sv_300)
  const westTrees = [
    [-424.5, 503.0, 16.5, 4.5, 1],
    [-434.0, 506.5, 18.5, 4.9, 0],
    [-426.0, 515.5, 17.0, 4.6, 2],
    [-436.5, 519.0, 19.5, 5.1, 3],
    [-427.5, 527.0, 16.0, 4.4, 0],
    [-438.0, 531.5, 18.5, 4.8, 1],
    [-429.0, 539.5, 17.0, 4.5, 2],
    [-436.5, 544.5, 15.5, 4.2, 3],
    [-426.0, 550.5, 15.0, 3.8, 1],
    [-422.0, 494.5, 14.5, 3.8, 0],
  ];
  for (const [tx, tz, th, tr, mi] of westTrees) {
    addGorgeTree(tx, tz, th, tr, mi);
  }

  // Ornamental dark-red Japanese maple & low shrubs at SE bridge corner (sv_120, sv_180)
  addGorgeTree(-397.5, 551.5, 4.2, 1.9, 0, true);
  const shrubs = [
    [-401.5, 549.5, 1.3, 2, false],
    [-399.0, 553.5, 1.4, 1, false],
    [-402.5, 538.0, 1.6, 0, false],
    [-401.0, 508.0, 1.8, 2, false],
    [-422.5, 536.0, 1.7, 1, false],
    [-421.0, 510.0, 1.6, 3, false],
    [-425.0, 545.5, 1.4, 0, false],
  ];
  for (const [sx, sz, sr, mi, isRed] of shrubs) {
    addShrub(sx, sz, sr, mi, isRed);
  }

  return { group };
}
