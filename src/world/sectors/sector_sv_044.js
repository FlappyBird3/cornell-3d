import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Cornell Center for Jewish Living': {
    wallColor: '#5c6e7e',
    trimColor: '#f0ede4',
    roofColor: '#3f454d',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    stories: 2.5,
    hasPortico: false,
    hasDormers: true,
  },
  'Delta Kappa Epsilon Fraternity': {
    wallColor: '#8d9299',
    trimColor: '#dbd5c5',
    roofColor: '#3e4249',
    roofStyle: 'hip',
    windowStyle: 'roman_arched',
    stories: 2.5,
    hasDormers: true,
  },
  'Lambda Chi Alpha Fraternity': {
    wallColor: '#dfd8c7',
    trimColor: '#33271e',
    roofColor: '#3c4047',
    roofStyle: 'gothic_steep',
    windowStyle: 'brick_punched',
    stories: 3,
    hasDormers: true,
  },
};

export function buildSector(ctx) {
  const { getHeight, makeSignTexture } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_044';

  const mats = {
    tanBrick: new THREE.MeshStandardMaterial({ color: 0x7d5a42, roughness: 0.88 }),
    creamTrim: new THREE.MeshStandardMaterial({ color: 0xf1ede3, roughness: 0.65 }),
    darkSlate: new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.78 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x263a4a,
      roughness: 0.18,
      metalness: 0.62,
    }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xbcb8ae, roughness: 0.86 }),
    granite: new THREE.MeshStandardMaterial({ color: 0x8e9094, roughness: 0.88 }),
    fieldstone: new THREE.MeshStandardMaterial({ color: 0x7c786e, roughness: 0.92 }),
    galvSteel: new THREE.MeshStandardMaterial({ color: 0xaab0b6, roughness: 0.42, metalness: 0.72 }),
    blackMetal: new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.48, metalness: 0.65 }),
    woodPole: new THREE.MeshStandardMaterial({ color: 0x6f5e4d, roughness: 0.92 }),
    woodBollard: new THREE.MeshStandardMaterial({ color: 0x7b6b58, roughness: 0.9 }),
    woodBench: new THREE.MeshStandardMaterial({ color: 0x8c5f3c, roughness: 0.82 }),
    mulch: new THREE.MeshStandardMaterial({ color: 0x4d3c2d, roughness: 0.96 }),
    grass: new THREE.MeshStandardMaterial({ color: 0x4d7a36, roughness: 0.92 }),
    hedge: new THREE.MeshStandardMaterial({ color: 0x3b6327, roughness: 0.88 }),
    shrubLight: new THREE.MeshStandardMaterial({ color: 0x4f7f2f, roughness: 0.88 }),
    shrubMid: new THREE.MeshStandardMaterial({ color: 0x3a6a25, roughness: 0.9 }),
    shrubDark: new THREE.MeshStandardMaterial({ color: 0x2b521d, roughness: 0.92 }),
    pine: new THREE.MeshStandardMaterial({ color: 0x234724, roughness: 0.9 }),
    pineDark: new THREE.MeshStandardMaterial({ color: 0x1c3a1e, roughness: 0.92 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x4d3a2b, roughness: 0.94 }),
    wire: new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.6 }),
    yellowGuy: new THREE.MeshStandardMaterial({ color: 0xd9b829, roughness: 0.55 }),
    paintWhite: new THREE.MeshStandardMaterial({ color: 0xeae8e1, roughness: 0.82 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.85 }),
    carGlass: new THREE.MeshStandardMaterial({ color: 0x1d2b36, roughness: 0.16, metalness: 0.7 }),
    headlight: new THREE.MeshStandardMaterial({ color: 0xf7f4dc, emissive: 0x333022, roughness: 0.25 }),
    taillight: new THREE.MeshStandardMaterial({ color: 0xb01e1e, emissive: 0x2e0808, roughness: 0.3 }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffd288,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    }),
  };
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf82,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  function addBox(w, h, d, mat, x, y, z, ry = 0, cast = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = cast;
    m.receiveShadow = true;
    group.add(m);
    return m;
  }

  // -------------------------------------------------------------------------
  // 1. 104 WEST AVE (CORNELL CENTER FOR JEWISH LIVING) BESPOKE ARCHITECTURE
  //    East 2-story tan-brick & white-mullioned glass dining/atrium addition,
  //    "104" address frieze, NE white-columned portico, and south courtyard entry.
  // -------------------------------------------------------------------------
  {
    const baseEast = getHeight(-251.1, 409.2);
    const sink = 2.4;

    // East atrium facade wrap (x = -250.85, z = 404.35..414.05)
    // Lower tan-brick wall & ground-floor glazing bays
    const brickH = 3.6 + sink;
    addBox(0.55, brickH, 9.8, mats.tanBrick, -250.85, baseEast - sink + brickH / 2, 409.2);
    // South atrium wing tan-brick wrap (z = 414.08, x = -265.5..-250.85)
    addBox(14.8, brickH, 0.55, mats.tanBrick, -258.2, baseEast - sink + brickH / 2, 414.12);

    // Cream stone horizontal belt course between 1st and 2nd floor
    addBox(0.75, 0.32, 10.1, mats.creamTrim, -250.8, baseEast + 3.72, 409.2);
    addBox(15.1, 0.32, 0.75, mats.creamTrim, -258.2, baseEast + 3.72, 414.15);

    // Upper 2nd-story glass atrium curtain wall on east face
    const upperY = baseEast + 5.65;
    addBox(0.45, 3.5, 9.4, mats.glass, -250.85, upperY, 409.2, 0, false);
    // Corner tan-brick pilasters on east face
    addBox(0.7, 7.6 + sink, 0.9, mats.tanBrick, -250.82, baseEast - sink + (7.6 + sink) / 2, 404.55);
    addBox(0.7, 7.6 + sink, 0.9, mats.tanBrick, -250.82, baseEast - sink + (7.6 + sink) / 2, 413.85);
    // White mullions on east upper & lower glass bays
    for (const mz of [406.0, 407.6, 409.2, 410.8, 412.4]) {
      addBox(0.56, 3.6, 0.14, mats.creamTrim, -250.76, upperY, mz, 0, false);
    }
    addBox(0.56, 0.14, 9.4, mats.creamTrim, -250.76, baseEast + 5.65, 409.2, 0, false);

    // Large 1st-floor white-framed picture windows on east face (two wide bays)
    for (const wz of [406.7, 411.7]) {
      addBox(0.62, 2.35, 3.1, mats.creamTrim, -250.75, baseEast + 1.85, wz, 0, false);
      addBox(0.66, 2.05, 2.8, mats.glass, -250.73, baseEast + 1.85, wz, 0, false);
      addBox(0.68, 2.05, 0.11, mats.creamTrim, -250.71, baseEast + 1.85, wz, 0, false);
      addBox(0.68, 0.11, 2.8, mats.creamTrim, -250.71, baseEast + 1.85, wz, 0, false);
    }

    // Large 2-story glass bays on south face (z = 414.18)
    for (const wx of [-253.2, -257.6, -262.0]) {
      addBox(3.1, 2.4, 0.62, mats.creamTrim, wx, baseEast + 1.8, 414.18, 0, false);
      addBox(2.8, 2.1, 0.66, mats.glass, wx, baseEast + 1.8, 414.2, 0, false);
      addBox(0.11, 2.1, 0.68, mats.creamTrim, wx, baseEast + 1.8, 414.22, 0, false);
      addBox(3.2, 3.3, 0.6, mats.creamTrim, wx, upperY, 414.18, 0, false);
      addBox(2.9, 3.0, 0.64, mats.glass, wx, upperY, 414.2, 0, false);
      addBox(0.11, 3.0, 0.66, mats.creamTrim, wx, upperY, 414.22, 0, false);
      addBox(2.9, 0.11, 0.66, mats.creamTrim, wx, upperY, 414.22, 0, false);
    }

    // Wide overhanging cream cornice & dark fascia capping the 2-story atrium wing
    addBox(1.5, 0.42, 11.1, mats.creamTrim, -251.0, baseEast + 7.65, 409.2);
    addBox(16.0, 0.42, 1.4, mats.creamTrim, -258.2, baseEast + 7.65, 414.15);
    addBox(1.65, 0.24, 11.3, mats.darkSlate, -251.0, baseEast + 7.96, 409.2);
    addBox(16.2, 0.24, 1.55, mats.darkSlate, -258.2, baseEast + 7.96, 414.15);

    // "104" address plaque on the south-east brick frieze (visible in SV 240/300)
    if (makeSignTexture) {
      const numTex = makeSignTexture('104', 'WEST AVE', '#f1ede3', '#23262b');
      const numMat = new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.55 });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.08), numMat);
      sign.position.set(-252.8, baseEast + 3.45, 414.48);
      group.add(sign);
    }

    // North-East white-columned front portico (x = -261.2, z = 399.0)
    const pY = getHeight(-261.2, 399.0);
    addBox(3.4, 0.4 + sink, 5.2, mats.concrete, -260.7, pY - sink / 2 + 0.2, 399.0);
    for (const cz of [396.9, 398.3, 399.7, 401.1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 3.6, 10), mats.creamTrim);
      col.position.set(-259.4, pY + 2.2, cz);
      col.castShadow = true;
      group.add(col);
    }
    addBox(3.6, 0.48, 5.5, mats.creamTrim, -260.7, pY + 4.18, 399.0);
    addBox(3.8, 0.26, 5.7, mats.darkSlate, -260.7, pY + 4.52, 399.0);

    // South courtyard rear/side entry landing, steps & canopy near (-268.0, 415.0)
    const cY = getHeight(-268.0, 415.0);
    addBox(4.4, 0.55 + sink, 2.2, mats.concrete, -268.0, cY - sink / 2 + 0.28, 415.2);
    for (let s = 0; s < 3; s++) {
      addBox(2.6, 0.18, 0.36, mats.concrete, -268.0, cY + 0.45 - s * 0.16, 416.45 + s * 0.34);
    }
    addBox(4.6, 0.22, 2.4, mats.creamTrim, -268.0, cY + 3.35, 415.2);
    for (const px of [-269.9, -266.1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.9, 8), mats.creamTrim);
      post.position.set(px, cY + 1.9, 416.0);
      group.add(post);
    }
  }

  // -------------------------------------------------------------------------
  // 2. WEST AVENUE CURBS, WEST SIDEWALK, PARKING FENCE & WOODEN BOLLARDS
  // -------------------------------------------------------------------------
  {
    // Granite curb along east edge of West Ave (x = -240.5, z = 382..450)
    for (let z = 384; z <= 448; z += 4) {
      const y = getHeight(-240.5, z);
      addBox(0.32, 0.9, 4.05, mats.granite, -240.5, y - 0.10, z, 0, false);
    }

    // West concrete sidewalk + granite curb + grass verge (z = 420..451)
    for (let z = 421; z <= 450; z += 3) {
      const yc = getHeight(-248.6, z);
      const ys = getHeight(-249.8, z);
      addBox(0.28, 0.9, 3.05, mats.granite, -248.6, yc - 0.28, z, 0, false);
      addBox(1.85, 0.9, 3.05, mats.concrete, -249.65, ys - 0.33, z, 0, false);
      addBox(0.85, 0.85, 3.05, mats.grass, -250.95, getHeight(-250.95, z) - 0.34, z, 0, false);
    }

    // Black steel post-and-rail fence along parking lot edge (x = -251.5, z = 425..450)
    for (let z = 425; z <= 450; z += 2.5) {
      const y = getHeight(-251.5, z);
      addBox(0.08, 1.35, 0.08, mats.blackMetal, -251.5, y + 0.32, z);
      if (z < 450) {
        const yNext = getHeight(-251.5, z + 2.5);
        const yMid = (y + yNext) * 0.5;
        addBox(0.05, 0.05, 2.55, mats.blackMetal, -251.5, yMid + 0.86, z + 1.25, 0, false);
        addBox(0.05, 0.05, 2.55, mats.blackMetal, -251.5, yMid + 0.44, z + 1.25, 0, false);
      }
    }

    // 4 weathered wooden bollards along east mulch strip of 104 West Ave
    for (const bz of [406.4, 410.0, 413.6, 417.2]) {
      const y = getHeight(-249.2, bz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.45, 8), mats.woodBollard);
      post.position.set(-249.2, y + 0.22, bz);
      post.castShadow = true;
      group.add(post);
    }
    // Mulch bed strip east of atrium
    for (let z = 405; z <= 419; z += 3.5) {
      const y = getHeight(-249.9, z);
      addBox(1.9, 0.45, 3.6, mats.mulch, -249.9, y - 0.18, z, 0, false);
    }
  }

  // -------------------------------------------------------------------------
  // 3. TRIMMED BOXWOOD HEDGE NORTH-EAST OF 104 WEST AVE (visible in SV 000/300)
  // -------------------------------------------------------------------------
  {
    const hedgeSegs = [
      // South run
      [-255.0, 397.6, 10.6, 0.95, 1.05],
      // East run along West Ave
      [-249.9, 391.8, 1.05, 0.95, 12.2],
      // North run
      [-255.0, 386.0, 10.6, 0.95, 1.05],
      // West run
      [-260.0, 391.8, 1.05, 0.95, 12.2],
    ];
    for (const [hx, hz, w, h, d] of hedgeSegs) {
      const y = getHeight(hx, hz);
      addBox(w, h + 0.6, d, mats.hedge, hx, y + h * 0.5 - 0.3, hz);
    }
  }

  // -------------------------------------------------------------------------
  // 4. EAST EMBANKMENT: CONCRETE STAIRS + RAILINGS, UTILITY POLE & WIRES,
  //    DENSE HILLSIDE SHRUB CARPET & MATURE PINES/DECIDUOUS TREES
  // -------------------------------------------------------------------------
  {
    // Concrete hillside stairs climbing east from West Ave (x = -241.0 -> -230.6, z = 425.6)
    const numSteps = 18;
    const xStart = -241.0;
    const xEnd = -230.6;
    const zStart = 425.7;
    const zEnd = 425.1;
    const yBot = getHeight(xStart, zStart);
    const yTop = getHeight(xEnd, zEnd) + 0.55;
    const stepW = 2.1;

    for (let i = 0; i < numSteps; i++) {
      const t = i / (numSteps - 1);
      const sx = xStart + (xEnd - xStart) * t;
      const sz = zStart + (zEnd - zStart) * t;
      const sy = yBot + (yTop - yBot) * t;
      addBox(0.72, 1.8, stepW, mats.concrete, sx, sy - 0.82, sz);
    }
    // Galvanized steel pipe handrails on both sides of stairs
    for (const side of [-1, 1]) {
      const zOff = side * (stepW * 0.46);
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const px = xStart + (xEnd - xStart) * t;
        const pz = zStart + (zEnd - zStart) * t + zOff;
        const py = yBot + (yTop - yBot) * t;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 8), mats.galvSteel);
        post.position.set(px, py + 0.52, pz);
        group.add(post);
      }
      const dx = xEnd - xStart;
      const dy = yTop - yBot;
      const dz = zEnd - zStart;
      const len = Math.hypot(dx, dy, dz);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, len, 8), mats.galvSteel);
      rail.position.set((xStart + xEnd) / 2, (yBot + yTop) / 2 + 1.04, (zStart + zEnd) / 2 + zOff);
      rail.rotation.z = Math.PI / 2 - Math.atan2(dy, dx);
      group.add(rail);
    }

    // Wooden utility poles & overhead power lines on east bank (SV 060/120/180)
    const poles = [
      [-239.8, 386.0],
      [-239.3, 415.0],
      [-239.1, 446.0],
    ];
    const poleTops = [];
    for (const [px, pz] of poles) {
      const py = getHeight(px, pz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 12.2, 10), mats.woodPole);
      pole.position.set(px, py + 5.1, pz);
      pole.castShadow = true;
      group.add(pole);
      // Crossarm
      addBox(2.2, 0.14, 0.14, mats.woodPole, px, py + 10.4, pz);
      poleTops.push(new THREE.Vector3(px, py + 10.5, pz));
    }
    // Yellow guy-wire sleeve on middle pole (visible in SV 060/120/180)
    {
      const py = getHeight(-239.3, 415.0);
      const guy = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6), mats.yellowGuy);
      guy.position.set(-238.4, py + 1.2, 416.8);
      guy.rotation.z = 0.25;
      guy.rotation.x = -0.35;
      group.add(guy);
    }
    // Overhead wires between poles
    for (let i = 0; i < poleTops.length - 1; i++) {
      const a = poleTops[i];
      const b = poleTops[i + 1];
      for (const xOff of [-0.75, 0, 0.75]) {
        const dist = a.distanceTo(b);
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, dist, 5), mats.wire);
        wire.position.set((a.x + b.x) / 2 + xOff, (a.y + b.y) / 2, (a.z + b.z) / 2);
        wire.rotation.x = Math.PI / 2;
        group.add(wire);
      }
    }

    // Lush hillside shrub/groundcover bank carpeting the east slope (x = -240.3..-230.5, z = 385..442)
    const shrubMats = [mats.shrubLight, mats.shrubMid, mats.shrubDark];
    let seed = 44;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const shrubGeo = new THREE.DodecahedronGeometry(1.0, 1);
    for (let z = 385; z <= 442; z += 2.6) {
      for (let x = -239.0; x <= -230.5; x += 2.8) {
        // Keep the concrete stairs corridor clear
        if (Math.abs(z - 425.4) < 2.2) continue;
        const jx = x + (rand() - 0.5) * 1.1;
        const jz = z + (rand() - 0.5) * 1.4;
        const sy = getHeight(jx, jz);
        const rx = 1.4 + rand() * 0.9;
        const ry = 0.65 + rand() * 0.45;
        const rz = 1.4 + rand() * 0.9;
        const m = new THREE.Mesh(shrubGeo, shrubMats[Math.floor(rand() * 3)]);
        m.scale.set(rx, ry, rz);
        m.position.set(jx, sy + ry * 0.35 - 0.15, jz);
        m.receiveShadow = true;
        group.add(m);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 5. MATURE TREES (EAST RIDGE PINES/DECIDUOUS + 104 WEST AVE TREES)
  // -------------------------------------------------------------------------
  const coneGeo = new THREE.ConeGeometry(1, 1, 8);
  const foliageGeo = new THREE.DodecahedronGeometry(1, 1);

  function addPineTree(x, z, h = 15, r = 3.2) {
    const y = getHeight(x, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, h * 0.45 + 1.5, 8), mats.trunk);
    trunk.position.set(x, y + (h * 0.45 - 1.5) / 2, z);
    trunk.castShadow = true;
    group.add(trunk);
    for (let i = 0; i < 4; i++) {
      const frac = i / 4;
      const tier = new THREE.Mesh(coneGeo, i % 2 === 0 ? mats.pine : mats.pineDark);
      const tr = r * (1 - frac * 0.58);
      const th = h * 0.34;
      tier.scale.set(tr, th, tr);
      tier.position.set(x, y + h * (0.34 + frac * 0.19), z);
      tier.castShadow = true;
      group.add(tier);
    }
  }

  function addDeciduousTree(x, z, h = 10, r = 3.6) {
    const y = getHeight(x, z);
    const trunkH = h * 0.48;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, trunkH + 1.5, 8), mats.trunk);
    trunk.position.set(x, y + (trunkH - 1.5) / 2, z);
    trunk.castShadow = true;
    group.add(trunk);
    const crownOffsets = [
      [0, h * 0.68, 0, r, r * 0.78, r],
      [r * 0.45, h * 0.58, r * 0.25, r * 0.72, r * 0.62, r * 0.72],
      [-r * 0.42, h * 0.60, -r * 0.3, r * 0.68, r * 0.58, r * 0.68],
    ];
    for (const [ox, oy, oz, sx, sy, sz] of crownOffsets) {
      const c = new THREE.Mesh(foliageGeo, mats.shrubMid);
      c.scale.set(sx, sy, sz);
      c.position.set(x + ox, y + oy, z + oz);
      c.castShadow = true;
      group.add(c);
    }
  }

  // Tall mature spruce/pine right at SE corner of 104 West Ave (SV 240/300)
  addPineTree(-252.2, 421.3, 15.5, 3.0);
  // Ornamental/crabapple deciduous trees shading east facade of 104 West Ave
  addDeciduousTree(-250.3, 403.6, 7.6, 2.1);
  addDeciduousTree(-250.3, 412.0, 7.0, 1.9);
  addDeciduousTree(-250.2, 417.8, 7.8, 2.2);

  // Mature pines & hemlocks along east ridge of West Ave (SV 060/120)
  addPineTree(-235.5, 408.0, 17.5, 3.6);
  addPineTree(-233.0, 413.5, 16.0, 3.3);
  addPineTree(-232.0, 419.5, 15.0, 3.2);
  addPineTree(-235.0, 396.5, 16.5, 3.5);
  // Deciduous canopy trees south-east along West Ave ridge (SV 120/180)
  addDeciduousTree(-234.5, 434.0, 13.5, 4.4);
  addDeciduousTree(-233.5, 442.5, 14.5, 4.8);
  addDeciduousTree(-235.5, 449.5, 13.0, 4.2);
  // Bright green small ornamental tree beside the stairs (SV 120/180)
  addDeciduousTree(-235.2, 422.8, 4.6, 1.5);
  // Trees west of parking lot / Edgemoor edge
  addDeciduousTree(-290.5, 436.0, 12.5, 4.2);
  addDeciduousTree(-287.0, 448.0, 11.5, 3.9);

  // -------------------------------------------------------------------------
  // 6. PARKED VEHICLES (104 WEST AVE LOT, RED PICKUP & UPPER HILLSIDE LOT)
  // -------------------------------------------------------------------------
  function addVehicle(x, z, ry, bodyHex, type = 'sedan') {
    const halfTrack = 0.88;
    const halfBase = 1.38;
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const fl = getHeight(x - halfTrack * cosY + halfBase * sinY, z + halfTrack * sinY + halfBase * cosY);
    const fr = getHeight(x + halfTrack * cosY + halfBase * sinY, z - halfTrack * sinY + halfBase * cosY);
    const rl = getHeight(x - halfTrack * cosY - halfBase * sinY, z + halfTrack * sinY - halfBase * cosY);
    const rr = getHeight(x + halfTrack * cosY - halfBase * sinY, z - halfTrack * sinY - halfBase * cosY);
    const car = new THREE.Group();
    car.position.set(x, (fl + fr + rl + rr) * 0.25 + 0.04, z);
    car.rotation.order = 'YXZ';
    car.rotation.y = ry;
    car.rotation.x = -Math.atan((fl + fr - rl - rr) / (4 * halfBase));
    car.rotation.z = Math.atan((fr + rr - fl - rl) / (4 * halfTrack));

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.35, metalness: 0.45 });
    const isPickup = type === 'pickup';
    const isSuv = type === 'suv';
    const len = isPickup ? 4.9 : isSuv ? 4.5 : 4.35;
    const wid = isPickup ? 1.92 : 1.82;
    const lowH = isSuv || isPickup ? 0.88 : 0.72;

    // Lower body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(wid, lowH, len), bodyMat);
    lower.position.set(0, 0.34 + lowH / 2, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    // Cabin
    const cabLen = isPickup ? 1.85 : isSuv ? 2.8 : 2.15;
    const cabH = isSuv ? 0.74 : 0.62;
    const cabZ = isPickup ? 0.55 : isSuv ? -0.25 : -0.15;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, cabH, cabLen), bodyMat);
    cab.position.set(0, 0.34 + lowH + cabH / 2 - 0.04, cabZ);
    cab.castShadow = true;
    car.add(cab);

    // Windows
    const win = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.89, cabH * 0.74, cabLen * 0.88), mats.carGlass);
    win.position.set(0, 0.34 + lowH + cabH / 2 - 0.02, cabZ);
    car.add(win);

    // Pickup truck open bed liner
    if (isPickup) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.82, 0.25, 1.85), mats.blackMetal);
      bed.position.set(0, 0.34 + lowH - 0.08, -1.35);
      car.add(bed);
    }

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-wid * 0.46, wid * 0.46]) {
      for (const wz of [-len * 0.31, len * 0.31]) {
        const w = new THREE.Mesh(wheelGeo, mats.tire);
        w.position.set(wx, 0.34, wz);
        car.add(w);
      }
    }

    // Headlights & taillights
    for (const lx of [-wid * 0.34, wid * 0.34]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), mats.headlight);
      hl.position.set(lx, 0.34 + lowH * 0.58, len * 0.5 + 0.01);
      car.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), mats.taillight);
      tl.position.set(lx, 0.34 + lowH * 0.58, -len * 0.5 - 0.01);
      car.add(tl);
    }

    group.add(car);
  }

  // Red pickup truck parked in front pull-in of 104 West Ave (iconic in SV 000 & SV 300)
  addVehicle(-255.2, 401.2, Math.PI * 0.46, 0xc81d22, 'pickup');

  // 104 West Ave south parking lot — east row facing West Ave (SV 180 & SV 240)
  // Keeping driveway x in [-266.2, -259.5] completely clear!
  const eastLotCars = [
    [-255.4, 426.6, Math.PI * 0.52, 0xf2f2ef, 'suv'],    // white Nissan SUV at NE corner
    [-255.4, 430.0, Math.PI * 0.50, 0x5c636b, 'sedan'],  // dark gray sedan
    [-255.4, 433.4, Math.PI * 0.51, 0x1d2229, 'suv'],    // black SUV
    [-255.4, 436.9, Math.PI * 0.50, 0xc7ccd1, 'sedan'],  // silver sedan
    [-255.4, 440.4, Math.PI * 0.49, 0x2a3b52, 'suv'],    // dark blue SUV
    [-255.4, 444.0, Math.PI * 0.50, 0x7c2529, 'sedan'],  // maroon sedan
    [-255.4, 447.6, Math.PI * 0.51, 0x3b4046, 'suv'],    // charcoal SUV
  ];
  for (const [cx, cz, cry, col, t] of eastLotCars) {
    addVehicle(cx, cz, cry, col, t);
    // White parking stall stripe & concrete wheel stop
    const yL = getHeight(cx - 2.3, cz - 1.7);
    const yR = getHeight(cx + 2.3, cz - 1.7);
    const stripe = addBox(4.6, 0.04, 0.12, mats.paintWhite, cx, (yL + yR) * 0.5 + 0.04, cz - 1.7, 0, false);
    stripe.rotation.z = Math.atan2(yR - yL, 4.6);
    addBox(0.22, 0.16, 1.85, mats.concrete, cx + 2.1, getHeight(cx + 2.1, cz) + 0.06, cz, 0, false);
  }

  // West parking bay (west of the driveway, x = -271.0..-283.0)
  const westLotCars = [
    [-271.2, 428.5, -Math.PI * 0.50, 0xd8dce0, 'suv'],
    [-271.2, 432.2, -Math.PI * 0.49, 0x2c333b, 'sedan'],
    [-271.2, 439.5, -Math.PI * 0.51, 0x4b5f73, 'suv'],
    [-271.2, 443.2, -Math.PI * 0.50, 0xe6e4de, 'sedan'],
    [-281.8, 434.0, Math.PI * 0.50, 0x33383e, 'sedan'],
  ];
  for (const [cx, cz, cry, col, t] of westLotCars) {
    addVehicle(cx, cz, cry, col, t);
    const yL = getHeight(cx - 2.3, cz - 1.7);
    const yR = getHeight(cx + 2.3, cz - 1.7);
    const stripe = addBox(4.6, 0.04, 0.12, mats.paintWhite, cx, (yL + yR) * 0.5 + 0.04, cz - 1.7, 0, false);
    stripe.rotation.z = Math.atan2(yR - yL, 4.6);
  }

  // Upper hillside lot cars visible at top of the concrete stairs (SV 120/180)
  addVehicle(-228.5, 430.5, -Math.PI * 0.46, 0x23272e, 'suv');
  addVehicle(-228.3, 434.2, -Math.PI * 0.48, 0xa8aeb5, 'sedan');
  addVehicle(-228.2, 438.0, -Math.PI * 0.47, 0x3a495c, 'sedan');

  // -------------------------------------------------------------------------
  // 7. COURTYARD & STREETSCAPE PLACEFULNESS AROUND (-263.1, 418.7)
  //    Stone retaining curb, bike rack, wooden bench, permit parking sign,
  //    campus bollard lamps & parking lot light pole.
  // -------------------------------------------------------------------------
  {
    // Low fieldstone retaining curb bordering the west side of the driveway / courtyard
    for (let z = 416; z <= 424; z += 2) {
      const y = getHeight(-267.0, z);
      addBox(0.55, 1.4, 2.05, mats.fieldstone, -267.0, y - 0.35, z);
    }

    // Wooden campus bench in courtyard overlooking driveway (-270.8, 418.4)
    {
      const bx = -270.8;
      const bz = 418.4;
      const by = getHeight(bx, bz);
      addBox(1.8, 0.09, 0.52, mats.woodBench, bx, by + 0.46, bz);
      addBox(1.8, 0.42, 0.08, mats.woodBench, bx, by + 0.78, bz - 0.24);
      for (const lx of [-0.72, 0.72]) {
        addBox(0.1, 0.75, 0.48, mats.blackMetal, bx + lx, by + 0.2, bz);
      }
    }

    // Steel U-hoop bike rack near courtyard entry (-274.2, 416.8)
    for (let i = 0; i < 4; i++) {
      const rx = -275.4 + i * 0.75;
      const rz = 416.8;
      const ry = getHeight(rx, rz);
      addBox(0.06, 0.85, 0.06, mats.galvSteel, rx, ry + 0.35, rz - 0.32);
      addBox(0.06, 0.85, 0.06, mats.galvSteel, rx, ry + 0.35, rz + 0.32);
      addBox(0.06, 0.06, 0.70, mats.galvSteel, rx, ry + 0.76, rz);
    }

    // Cornell parking sign along west sidewalk (-251.2, 434.8)
    {
      const sx = -251.2;
      const sz = 434.8;
      const sy = getHeight(sx, sz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 6), mats.galvSteel);
      pole.position.set(sx, sy + 1.1, sz);
      group.add(pole);
      if (makeSignTexture) {
        const sTex = makeSignTexture('PERMIT PARKING', '104 WEST AVE', '#ffffff', '#b31b1b');
        const sMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.45 });
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.65, 0.48), sMat);
        board.position.set(sx, sy + 2.1, sz);
        group.add(board);
      }
    }

    // Campus bollard lamps + tall parking lot light pole
    const bollards = [
      [-266.2, 416.2],
      [-260.0, 416.2],
      [-266.2, 422.5],
    ];
    for (const [lx, lz] of bollards) {
      const ly = getHeight(lx, lz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.15, 8), mats.blackMetal);
      post.position.set(lx, ly + 0.42, lz);
      group.add(post);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 8), mats.lampGlow);
      head.position.set(lx, ly + 1.05, lz);
      group.add(head);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), warmHaloMat);
      halo.position.set(lx, ly + 1.05, lz);
      halo.castShadow = false;
      halo.receiveShadow = false;
      group.add(halo);
    }

    // Tall black street/parking light pole on upper east hillside lot (visible in SV 120/180)
    {
      const lx = -229.8;
      const lz = 430.5;
      const ly = getHeight(lx, lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 8.2, 8), mats.blackMetal);
      pole.position.set(lx, ly + 3.6, lz);
      group.add(pole);
      addBox(0.55, 0.16, 0.35, mats.blackMetal, lx - 0.25, ly + 7.7, lz);
      addBox(0.38, 0.08, 0.24, mats.lampGlow, lx - 0.25, ly + 7.58, lz, 0, false);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), warmHaloMat);
      halo.position.set(lx - 0.25, ly + 7.45, lz);
      halo.scale.set(1.25, 0.72, 1.25);
      halo.castShadow = false;
      halo.receiveShadow = false;
      group.add(halo);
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
        mats.lampGlow.emissiveIntensity += (glowTarget - mats.lampGlow.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
