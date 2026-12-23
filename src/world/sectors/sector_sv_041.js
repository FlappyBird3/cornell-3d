import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Chi Psi Fraternity': {
    wallColor: '#8a3b30',
    trimColor: '#d8d0be',
    roofColor: '#3b4048',
    roofStyle: 'gothic_steep',
    windowStyle: 'brick_punched',
    hasDormers: true,
    hasPortico: false,
    stories: 3,
  },
};

function makeChainLinkTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(20, 24, 28, 0.85)';
  ctx.lineWidth = 3;
  const step = 16;
  for (let i = -128; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMonumentPlaqueTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#23201e';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#c9a66b';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 172);
  ctx.fillStyle = '#e7d5b0';
  ctx.font = '700 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHI PSI LODGE', 256, 74);
  ctx.fillStyle = '#d4c3a3';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText('810 UNIVERSITY AVENUE · 1908', 256, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const getH = (x, z) => (typeof ctx.getHeight === 'function' ? ctx.getHeight(x, z) : 0);

  const group = new THREE.Group();
  group.name = 'sector_sv_041';

  // Shared materials
  const matLimestone = new THREE.MeshStandardMaterial({ color: '#d8d0be', roughness: 0.84 });
  const matFieldstone = new THREE.MeshStandardMaterial({ color: '#8d867a', roughness: 0.92 });
  const matGraniteCurb = new THREE.MeshStandardMaterial({ color: '#9c988e', roughness: 0.88 });
  const matBrick = new THREE.MeshStandardMaterial({ color: '#8a3b30', roughness: 0.86 });
  const matDarkOak = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.78 });
  const matBrass = new THREE.MeshStandardMaterial({ color: '#c49b4b', roughness: 0.35, metalness: 0.75 });
  const matIron = new THREE.MeshStandardMaterial({ color: '#1b1e23', roughness: 0.45, metalness: 0.72 });
  const matSlate = new THREE.MeshStandardMaterial({ color: '#3a3f47', roughness: 0.8 });
  const matGravel = new THREE.MeshStandardMaterial({ color: '#8e8d88', roughness: 0.96 });
  const matMulch = new THREE.MeshStandardMaterial({ color: '#4c3828', roughness: 0.95 });
  const matWoodPole = new THREE.MeshStandardMaterial({ color: '#6b5542', roughness: 0.92 });
  const matStump = new THREE.MeshStandardMaterial({ color: '#5c4c3c', roughness: 0.95 });
  const matStumpTop = new THREE.MeshStandardMaterial({ color: '#8c775c', roughness: 0.92 });
  const matBarkPine = new THREE.MeshStandardMaterial({ color: '#46372c', roughness: 0.95 });
  const matBarkOak = new THREE.MeshStandardMaterial({ color: '#594b3e', roughness: 0.94 });
  const matLampGlobe = new THREE.MeshStandardMaterial({
    color: '#fff4dc',
    emissive: '#ffcf78',
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffca78,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const matGlass = new THREE.MeshStandardMaterial({
    color: '#2a3d4f',
    roughness: 0.2,
    metalness: 0.35,
  });
  const matHedge = new THREE.MeshStandardMaterial({ color: '#2e5229', roughness: 0.9 });
  const matGrassTuft = new THREE.MeshStandardMaterial({ color: '#6e7246', roughness: 0.95 });
  const matFern = new THREE.MeshStandardMaterial({ color: '#466934', roughness: 0.9 });
  const matHydrant = new THREE.MeshStandardMaterial({ color: '#b82520', roughness: 0.45, metalness: 0.35 });

  const coniferMats = [
    new THREE.MeshStandardMaterial({ color: '#243f26', roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: '#2d4d2c', roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: '#1e3621', roughness: 0.93 }),
  ];
  const decidMats = [
    new THREE.MeshStandardMaterial({ color: '#3c632c', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#4b7533', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#335728', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#5a7f38', roughness: 0.87 }),
  ];

  // Deterministic pseudo-random helper
  let seed = 41041;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // =========================================================================
  // 1. CHI PSI FRATERNITY (810 UNIVERSITY AVE) ARCHITECTURAL DETAILS
  //    East recessed court wall: (-281.13, -338.38) -> (-277.56, -325.42)
  //    Angle of wall from +Z: atan2(3.57, 12.96) = +0.2688 rad
  // =========================================================================
  const wallYaw = Math.atan2(3.57, 12.96); // ~15.4 deg

  // 1A. Grand Jacobethan Limestone Entry Portico at (-279.1, -331.9)
  {
    const px = -278.6;
    const pz = -332.1;
    const py = getH(px, pz);
    const portico = new THREE.Group();
    portico.position.set(px, py, pz);
    portico.rotation.y = wallYaw;

    // Deep sunk stone plinth/terrace base (sunk 2.2m so zero floating)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 6.2), matLimestone);
    plinth.position.set(0.5, -0.8, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    portico.add(plinth);

    // 4 Wide Granite Entry Steps leading east toward turnaround drive
    for (let i = 0; i < 4; i++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.22 + i * 0.14, 3.8 - i * 0.08),
        matGraniteCurb
      );
      step.position.set(2.1 + (3 - i) * 0.4, -0.15 + i * 0.08, 0);
      step.castShadow = true;
      step.receiveShadow = true;
      portico.add(step);
    }

    // Wrought-iron stair handrails flanking steps
    for (const sz of [-1.75, 1.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.06), matIron);
      rail.position.set(2.85, 0.95, sz);
      rail.rotation.z = -0.34;
      portico.add(rail);
      for (const rx of [2.1, 2.85, 3.55]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), matIron);
        post.position.set(rx, 0.45 - (rx - 2.1) * 0.22, sz);
        portico.add(post);
      }
    }

    // Twin Indiana limestone portico columns / piers
    for (const sz of [-2.15, 2.15]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.4, 0.75), matLimestone);
      pier.position.set(1.55, 2.75, sz);
      pier.castShadow = true;
      portico.add(pier);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.95), matLimestone);
      base.position.set(1.55, 0.75, sz);
      portico.add(base);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.35, 0.98), matLimestone);
      cap.position.set(1.55, 5.05, sz);
      portico.add(cap);
    }

    // Portico roof entablature + Jacobethan parapet cresting
    const entab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 5.6), matLimestone);
    entab.position.set(0.9, 5.45, 0);
    entab.castShadow = true;
    portico.add(entab);

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.75, 5.2), matLimestone);
    parapet.position.set(0.9, 6.1, 0);
    portico.add(parapet);

    // Central carved gable crest + stone finial
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.1, 4), matLimestone);
    crest.position.set(1.85, 6.8, 0);
    crest.rotation.y = Math.PI / 4;
    portico.add(crest);

    // Recessed Dark Oak Double Doors + Transom Fanlight
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 2.6), matLimestone);
    doorFrame.position.set(-0.2, 2.35, 0);
    portico.add(doorFrame);

    const doors = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.65, 1.95), matDarkOak);
    doors.position.set(-0.08, 1.9, 0);
    portico.add(doors);

    const transom = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 1.95), matGlass);
    transom.position.set(-0.07, 3.55, 0);
    portico.add(transom);

    for (const sz of [-0.14, 0.14]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.05), matBrass);
      handle.position.set(0.04, 1.75, sz);
      portico.add(handle);
    }

    // Twin warm brass entry sconces
    for (const sz of [-1.45, 1.45]) {
      const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.22), matLampGlobe);
      sconce.position.set(1.98, 3.25, sz);
      portico.add(sconce);
      const sconceCap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 4), matIron);
      sconceCap.position.set(1.98, 3.52, sz);
      sconceCap.rotation.y = Math.PI / 4;
      portico.add(sconceCap);
      const sconceHalo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), warmHaloMat);
      sconceHalo.position.set(1.98, 3.25, sz);
      sconceHalo.castShadow = false;
      sconceHalo.receiveShadow = false;
      portico.add(sconceHalo);
    }

    // Broad warm entrance wash
    const entryWash = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 8), warmHaloMat);
    entryWash.position.set(2.25, 3.35, 0);
    entryWash.scale.set(0.9, 0.75, 1.35);
    entryWash.castShadow = false;
    entryWash.receiveShadow = false;
    portico.add(entryWash);

    // Stone walkway pavers connecting steps to turnaround road
    for (let i = 0; i < 4; i++) {
      const paver = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 2.8), matGraniteCurb);
      paver.position.set(3.8 + i * 0.95, -0.06, 0);
      paver.receiveShadow = true;
      portico.add(paver);
    }

    group.add(portico);
  }

  // 1B. Limestone Foundation Water-Table & Bay Window on North Wing East Face
  {
    const bx = -275.4;
    const bz = -347.8;
    const by = getH(bx, bz);
    const bay = new THREE.Group();
    bay.position.set(bx, by, bz);
    bay.rotation.y = wallYaw;

    // 2-story projecting limestone Tudor bay window
    const bayBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, 4.4), matLimestone);
    bayBase.position.set(0.4, -0.5, 0);
    bayBase.castShadow = true;
    bay.add(bayBase);

    const bayBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.6, 4.1), matLimestone);
    bayBody.position.set(0.35, 3.9, 0);
    bayBody.castShadow = true;
    bay.add(bayBody);

    // Mullioned dark glass windows on bay face
    for (const fy of [2.4, 5.4]) {
      for (const fz of [-1.2, 0, 1.2]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.7, 0.85), matGlass);
        win.position.set(1.04, fy, fz);
        bay.add(win);
      }
    }

    const bayRoof = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.4, 4.5), matSlate);
    bayRoof.position.set(0.42, 7.35, 0);
    bay.add(bayRoof);

    group.add(bay);
  }

  // 1C. Iconic Twin Red-Brick Tudor Chimneys (directly visible over embankment in sv_180 & sv_240!)
  const chimneySpots = [
    [-280.6, -349.8, 18.2], // North wing chimney 1 (peeking over embankment)
    [-283.2, -343.6, 18.8], // North wing chimney 2 (twin stack in sv_180/240)
    [-285.8, -321.5, 17.8], // South wing chimney
  ];
  for (const [cx, cz, ch] of chimneySpots) {
    const cy = getH(cx, cz);
    const chGroup = new THREE.Group();
    chGroup.position.set(cx, cy, cz);
    chGroup.rotation.y = wallYaw;

    const stack = new THREE.Mesh(new THREE.BoxGeometry(1.45, ch, 2.3), matBrick);
    stack.position.y = ch * 0.5 - 1.5;
    stack.castShadow = true;
    chGroup.add(stack);

    // Limestone corbelled crown
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 2.6), matLimestone);
    crown.position.y = ch - 1.4;
    chGroup.add(crown);

    // Terracotta / limestone chimney pots
    for (const pz of [-0.65, 0, 0.65]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.75, 8), matLimestone);
      pot.position.set(0, ch - 0.88, pz);
      chGroup.add(pot);
    }
    group.add(chGroup);
  }

  // =========================================================================
  // 2. CENTRAL OVAL TURNAROUND ISLAND (c = -263.5, -327.8)
  //    Granite curb, boxwood hedges, Chi Psi monument sign, specimen oak
  // =========================================================================
  const islandCx = -263.5;
  const islandCz = -327.8;
  const islandRx = 5.6;
  const islandRz = 7.4;

  // Granite curb segments ringing the oval island (sunk 1.5m into ground)
  const curbSegs = 28;
  for (let i = 0; i < curbSegs; i++) {
    const a0 = (i / curbSegs) * Math.PI * 2;
    const a1 = ((i + 1) / curbSegs) * Math.PI * 2;
    const am = (a0 + a1) * 0.5;
    const x0 = islandCx + Math.cos(a0) * islandRx;
    const z0 = islandCz + Math.sin(a0) * islandRz;
    const x1 = islandCx + Math.cos(a1) * islandRx;
    const z1 = islandCz + Math.sin(a1) * islandRz;
    const xm = (x0 + x1) * 0.5;
    const zm = (z0 + z1) * 0.5;
    const segLen = Math.hypot(x1 - x0, z1 - z0) + 0.12;
    const segYaw = Math.atan2(x1 - x0, z1 - z0);
    const ym = getH(xm, zm);

    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.72, segLen), matGraniteCurb);
    curb.position.set(xm, ym - 0.64, zm);
    curb.rotation.y = segYaw;
    curb.receiveShadow = true;
    curb.castShadow = true;
    group.add(curb);

    // Low boxwood hedge bushes inside the north & south arcs of the oval
    if (i % 2 === 0 && (Math.abs(Math.sin(am)) > 0.45)) {
      const hx = islandCx + Math.cos(am) * (islandRx - 1.15);
      const hz = islandCz + Math.sin(am) * (islandRz - 1.15);
      const hy = getH(hx, hz);
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.68 + (i % 3) * 0.1, 1),
        matHedge
      );
      bush.scale.set(1.15, 0.72, 1.15);
      bush.position.set(hx, hy + 0.35, hz);
      bush.castShadow = true;
      group.add(bush);
    }
  }

  // Mulch bed under the central specimen tree
  {
    const mx = islandCx - 0.8;
    const mz = islandCz - 0.6;
    const my = getH(mx, mz);
    const mulch = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 16), matMulch);
    mulch.position.set(mx, my - 0.12, mz);
    mulch.receiveShadow = true;
    group.add(mulch);
  }

  // Chi Psi Lodge Stone Entry Monument Sign at SE end of oval island
  {
    const sx = -261.2;
    const sz = -323.0;
    const sy = getH(sx, sz);
    const mon = new THREE.Group();
    mon.position.set(sx, sy, sz);
    mon.rotation.y = 0.62; // Angled toward driveway entry from SE

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.3, 0.75), matFieldstone);
    base.position.y = -0.35;
    base.castShadow = true;
    base.receiveShadow = true;
    mon.add(base);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.22, 0.92), matLimestone);
    cap.position.y = 0.9;
    cap.castShadow = true;
    mon.add(cap);

    const plaqueMat = new THREE.MeshStandardMaterial({
      map: makeMonumentPlaqueTexture(),
      roughness: 0.45,
      metalness: 0.25,
    });
    const plaqueFront = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.74), plaqueMat);
    plaqueFront.position.set(0, 0.34, 0.39);
    mon.add(plaqueFront);

    const plaqueBack = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.74), plaqueMat);
    plaqueBack.position.set(0, 0.34, -0.39);
    plaqueBack.rotation.y = Math.PI;
    mon.add(plaqueBack);

    group.add(mon);
  }

  // =========================================================================
  // 3. NORTH GORGE-RIM GUARDRAIL / STONE CURB (outer north edge of turnaround)
  // =========================================================================
  const rimPts = [
    [-274.2, -339.8],
    [-271.2, -341.8],
    [-267.8, -343.0],
    [-263.8, -343.4],
    [-259.6, -342.4],
    [-256.2, -340.0],
    [-253.5, -336.8],
  ];
  for (let i = 0; i < rimPts.length - 1; i++) {
    const [x0, z0] = rimPts[i];
    const [x1, z1] = rimPts[i + 1];
    const xm = (x0 + x1) * 0.5;
    const zm = (z0 + z1) * 0.5;
    const y0 = getH(x0, z0);
    const y1 = getH(x1, z1);
    const ym = (y0 + y1) * 0.5;
    const len = Math.hypot(x1 - x0, z1 - z0) + 0.1;
    const yaw = Math.atan2(x1 - x0, z1 - z0);

    // Low Ithaca fieldstone retaining curb wall (sunk 2.2m on gorge slope!)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.85, len), matFieldstone);
    wall.position.set(xm, ym - 0.85, zm);
    wall.rotation.y = yaw;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Limestone coping slab
    const coping = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, len), matLimestone);
    coping.position.set(xm, ym + 0.62, zm);
    coping.rotation.y = yaw;
    group.add(coping);
  }

  // =========================================================================
  // 4. FALL CREEK GORGE PATH, CONTINUOUS BLACK CHAIN-LINK SAFETY FENCE & LAMP
  //    Directly matched to Street View sv_000, sv_060, sv_120, sv_240, sv_300!
  // =========================================================================
  const gorgePathPts = [
    [-284.0, -377.5],
    [-273.0, -375.8],
    [-269.2, -373.7],
    [-258.8, -372.6],
    [-251.9, -371.3],
    [-239.0, -367.5],
    [-226.4, -363.9],
  ];

  const chainTex = makeChainLinkTexture();
  const matChainMesh = new THREE.MeshStandardMaterial({
    map: chainTex,
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
    roughness: 0.55,
    metalness: 0.6,
  });

  for (let i = 0; i < gorgePathPts.length - 1; i++) {
    const [x0, z0] = gorgePathPts[i];
    const [x1, z1] = gorgePathPts[i + 1];
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(2, Math.round(dist / 2.6));
    const dx = (x1 - x0) / steps;
    const dz = (z1 - z0) / steps;
    // Outward normal pointing north (toward Fall Creek Gorge, -Z direction)
    const nx = dz / Math.hypot(dx, dz);
    const nz = -dx / Math.hypot(dx, dz);
    // Ensure normal points north (nz < 0)
    const sign = nz < 0 ? 1 : -1;
    const fnx = nx * sign;
    const fnz = nz * sign;

    for (let s = 0; s < steps; s++) {
      const px0 = x0 + dx * s;
      const pz0 = z0 + dz * s;
      const px1 = x0 + dx * (s + 1);
      const pz1 = z0 + dz * (s + 1);
      const pxm = (px0 + px1) * 0.5;
      const pzm = (pz0 + pz1) * 0.5;
      const py0 = getH(px0, pz0);
      const py1 = getH(px1, pz1);
      const pym = (py0 + py1) * 0.5;
      const segLen = Math.hypot(px1 - px0, pz1 - pz0);
      const yaw = Math.atan2(px1 - px0, pz1 - pz0);

      // Crushed gravel path deck (deepened to anchor on steep gorge rim drop-off)
      const gravel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.65, segLen + 0.25), matGravel);
      gravel.position.set(pxm, pym - 0.76, pzm);
      gravel.rotation.y = yaw;
      gravel.receiveShadow = true;
      group.add(gravel);

      // Black chain-link safety fence offset 1.25m to north (gorge-side) edge
      const fx0 = px0 + fnx * 1.25;
      const fz0 = pz0 + fnz * 1.25;
      const fx1 = px1 + fnx * 1.25;
      const fz1 = pz1 + fnz * 1.25;
      const fxm = (fx0 + fx1) * 0.5;
      const fzm = (fz0 + fz1) * 0.5;
      const fy0 = getH(fx0, fz0);
      const fy1 = getH(fx1, fz1);
      const fym = (fy0 + fy1) * 0.5;

      // Steel fence post (sunk 1.5m into gorge rim)
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.75, 6), matIron);
      post.position.set(fx0, fy0 - 0.12, fz0);
      group.add(post);

      // Top steel rail
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, segLen + 0.06, 6), matIron);
      rail.position.set(fxm, fym + 1.22, fzm);
      rail.rotation.order = 'YXZ';
      rail.rotation.y = yaw;
      rail.rotation.x = Math.PI / 2 - Math.atan2(fy1 - fy0, segLen);
      group.add(rail);

      // Semi-transparent chain-link mesh panel (extended downward to seat on steep gorge slope)
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(segLen, 1.85), matChainMesh);
      panel.position.set(fxm, fym + 0.30, fzm);
      panel.rotation.y = yaw + Math.PI / 2;
      group.add(panel);
    }
  }

  // Tall black pedestrian path light along Gorge path (visible in sv_240 & sv_300)
  {
    const lx = -268.2;
    const lz = -372.4;
    const ly = getH(lx, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.2, 8), matIron);
    pole.position.set(lx, ly + 1.8, lz);
    group.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.14), matIron);
    arm.position.set(lx, ly + 4.35, lz - 0.2);
    group.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.22), matLampGlobe);
    head.position.set(lx, ly + 4.28, lz - 0.42);
    group.add(head);
  }

  // =========================================================================
  // 5. STEEP EMBANKMENT DETAILS: TREE STUMPS, UTILITY POLE & WILD BRUSH
  //    Directly matched to Street View sv_120, sv_180, sv_240!
  // =========================================================================
  // Weathered tree stumps on the steep grassy embankment
  const stumps = [
    [-257.5, -365.0, 0.55, 0.95],
    [-262.0, -362.5, 0.42, 0.72],
    [-254.0, -361.0, 0.36, 1.85], // Tall weathered snag visible in sv_120/180
  ];
  for (const [sx, sz, sr, sh] of stumps) {
    const sy = getH(sx, sz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(sr * 0.85, sr * 1.25, sh + 1.5, 8), matStump);
    body.position.set(sx, sy + sh * 0.5 - 0.75, sz);
    body.castShadow = true;
    group.add(body);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(sr * 0.84, sr * 0.84, 0.05, 8), matStumpTop);
    top.position.set(sx, sy + sh - 0.02, sz);
    group.add(top);
  }

  // Wooden utility poles & overhead wires along embankment crest (sv_120, sv_180)
  const poleCoords = [
    [-259.5, -349.5],
    [-238.5, -345.0],
  ];
  const poleTops = [];
  for (const [px, pz] of poleCoords) {
    const py = getH(px, pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 10.5, 8), matWoodPole);
    pole.position.set(px, py + 3.6, pz);
    pole.castShadow = true;
    group.add(pole);

    const xarm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 2.2), matWoodPole);
    xarm.position.set(px, py + 8.3, pz);
    xarm.rotation.y = 0.22;
    group.add(xarm);

    poleTops.push(new THREE.Vector3(px, py + 8.35, pz));
  }
  // Overhead wires between poles
  for (const dz of [-0.75, 0, 0.75]) {
    const pA = poleTops[0].clone().add(new THREE.Vector3(0, 0, dz));
    const pB = poleTops[1].clone().add(new THREE.Vector3(0, 0, dz));
    const mid = pA.clone().lerp(pB, 0.5);
    mid.y -= 0.45;
    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const wireGeo = new THREE.TubeGeometry(curve, 12, 0.018, 4, false);
    group.add(new THREE.Mesh(wireGeo, matIron));
  }

  // Wild grass tufts & ferns carpeting the steep embankment (z = -346 to -370)
  for (let i = 0; i < 42; i++) {
    let gx = -282 + rand() * 54;
    const gz = -346.5 - rand() * 23.0;
    // Keep clear of Chi Psi Fraternity NE wing footprint
    if (gz > -356.0) {
      const chiPsiEastX = -277.59 + ((gz + 355.46) / 14.98) * 4.13;
      if (gx < chiPsiEastX + 1.0) gx = Math.max(-275.8, chiPsiEastX + 1.0);
    }
    const gy = getH(gx, gz);
    const isFern = rand() > 0.45;
    const tuft = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.45 + rand() * 0.45, 0),
      isFern ? matFern : matGrassTuft
    );
    tuft.scale.set(1.25, 0.55 + rand() * 0.35, 1.25);
    tuft.position.set(gx, gy + 0.12, gz);
    tuft.rotation.y = rand() * Math.PI * 2;
    group.add(tuft);
  }

  // =========================================================================
  // 6. MATURE WOODLAND CANOPY (EASTERN HEMLOCKS / PINES & DECIDUOUS OAKS/MAPLES)
  //    Dense Fall Creek Gorge canopy (sv_000, sv_060, sv_300) + lawn shade trees
  // =========================================================================
  function addConifer(x, z, h = 15, r = 3.2) {
    const y = getH(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Tall slender trunk sunk 2.2m on steep gorge slopes
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.34, h * 0.85 + 2.2, 7),
      matBarkPine
    );
    trunk.position.y = (h * 0.85 - 2.2) * 0.5;
    trunk.castShadow = true;
    g.add(trunk);

    const mat = coniferMats[Math.floor(rand() * coniferMats.length)];
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const tierR = r * (1.05 - frac * 0.65);
      const tierH = h * (0.26 - frac * 0.04);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tierR, tierH, 8), mat);
      cone.position.y = h * (0.34 + frac * 0.56);
      cone.rotation.y = rand() * Math.PI;
      cone.castShadow = true;
      g.add(cone);
    }
    group.add(g);
  }

  function addDeciduous(x, z, h = 11.5, r = 3.8) {
    const y = getH(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const trunkH = h * 0.55;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.42, trunkH + 2.2, 8),
      matBarkOak
    );
    trunk.position.y = (trunkH - 2.2) * 0.5;
    trunk.castShadow = true;
    g.add(trunk);

    const mat = decidMats[Math.floor(rand() * decidMats.length)];
    // Multi-lobe organic canopy
    const lobes = [
      [0, h * 0.72, 0, r * 0.85],
      [r * 0.42, h * 0.65, r * 0.25, r * 0.62],
      [-r * 0.4, h * 0.68, -r * 0.22, r * 0.65],
      [r * 0.15, h * 0.84, -r * 0.32, r * 0.58],
      [-r * 0.25, h * 0.62, r * 0.38, r * 0.56],
    ];
    for (const [lx, ly, lz, lr] of lobes) {
      const lobe = new THREE.Mesh(new THREE.DodecahedronGeometry(lr, 1), mat);
      lobe.position.set(lx, ly, lz);
      lobe.scale.set(1.1, 0.82, 1.1);
      lobe.castShadow = true;
      g.add(lobe);
    }
    group.add(g);
  }

  // Specimen Red Oak in the central turnaround island
  addDeciduous(islandCx - 0.8, islandCz - 0.6, 11.5, 3.6);

  // Dense tall Eastern Hemlocks & Deciduous trees along Fall Creek Gorge north drop
  // (Directly transforms bare north/NE/NW vista into the lush woodland in sv_000, sv_060, sv_300!)
  const gorgeConifers = [
    [-286, -380, 18.5, 3.6],
    [-278, -382, 19.5, 3.8],
    [-271, -379, 17.5, 3.3],
    [-264, -380, 20.0, 3.7],
    [-256, -378, 19.0, 3.6],
    [-249, -377, 17.5, 3.4],
    [-241, -374, 18.5, 3.5],
    [-233, -371, 17.0, 3.3],
    [-225, -369, 18.0, 3.5],
    [-267, -386, 21.0, 4.0],
    [-253, -384, 20.5, 3.9],
    [-238, -381, 19.0, 3.7],
  ];
  for (const [tx, tz, th, tr] of gorgeConifers) addConifer(tx, tz, th, tr);

  const gorgeDeciduous = [
    [-282, -370, 13.5, 4.0],
    [-274, -368, 12.5, 3.8],
    [-269, -377, 15.0, 4.2],
    [-260, -376, 14.5, 4.1],
    [-246, -372, 14.0, 4.0],
    [-235, -364, 13.0, 3.8],
    [-244, -356, 12.0, 3.7],
    [-232, -354, 13.5, 4.1],
    [-270, -359, 11.5, 3.5], // Sloping maple on west embankment (sv_240/300)
  ];
  for (const [tx, tz, th, tr] of gorgeDeciduous) addDeciduous(tx, tz, th, tr);

  // Framing lawn & driveway trees (east, south, and northwest of turnaround — zero road clipping)
  const lawnTrees = [
    [-245.5, -338.5, 'decid', 12.0, 3.8],
    [-241.0, -327.0, 'decid', 13.0, 4.0],
    [-242.5, -308.5, 'decid', 11.5, 3.5],
    [-256.5, -309.5, 'decid', 12.5, 3.8],
    [-269.0, -310.5, 'conif', 13.5, 3.0],
    [-274.5, -359.5, 'conif', 14.5, 3.2],
    [-248.0, -348.5, 'conif', 15.0, 3.3],
  ];
  for (const [tx, tz, kind, th, tr] of lawnTrees) {
    if (kind === 'conif') addConifer(tx, tz, th, tr);
    else addDeciduous(tx, tz, th, tr);
  }

  // =========================================================================
  // 7. DRIVEWAY ENTRY STONE PILLARS, CORNELL ACORN LAMPS & STREET FURNITURE
  // =========================================================================
  // Twin Ithaca Fieldstone Entry Pillars flanking driveway approach
  const pillarSpots = [
    [-250.2, -312.6],
    [-251.5, -321.2],
  ];
  for (const [px, pz] of pillarSpots) {
    const py = getH(px, pz);
    const pGroup = new THREE.Group();
    pGroup.position.set(px, py, pz);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.6, 0.95), matFieldstone);
    shaft.position.y = 0.4;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pGroup.add(shaft);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.18), matLimestone);
    cap.position.y = 2.28;
    pGroup.add(cap);

    const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.2, 6), matIron);
    lanternBase.position.y = 2.48;
    pGroup.add(lanternBase);

    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.42, 6), matLampGlobe);
    lanternGlass.position.y = 2.78;
    pGroup.add(lanternGlass);

    const lanternTop = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 6), matIron);
    lanternTop.position.y = 3.08;
    pGroup.add(lanternTop);

    group.add(pGroup);
  }

  // Classic Cornell Acorn Campus Streetlamps
  function addCampusLamp(x, z, _addLight = false) {
    const y = getH(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.8, 8), matIron);
    base.position.y = -0.2;
    g.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8), matIron);
    pole.position.y = 2.35;
    pole.castShadow = true;
    g.add(pole);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), matLampGlobe);
    globe.scale.set(1, 1.25, 1);
    globe.position.y = 4.35;
    g.add(globe);

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 8), matIron);
    finial.position.y = 4.65;
    g.add(finial);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), warmHaloMat);
    halo.position.y = 4.35;
    halo.castShadow = false;
    halo.receiveShadow = false;
    g.add(halo);
    group.add(g);
  }

  addCampusLamp(-260.4, -330.6, true);  // Inside oval island
  addCampusLamp(-258.5, -342.4, false); // North-east gorge rim (clear of 180deg sightline)
  addCampusLamp(-250.8, -328.0, false); // East outer shoulder
  addCampusLamp(-274.2, -323.5, false); // West near Chi Psi south wing

  // Parked Cars neatly parked on outer east shoulder (clear of 5m road lane!)
  function addParkedCar(x, z, yaw, bodyHex) {
    const y = getH(x, z);
    const car = new THREE.Group();
    car.position.set(x, y, z);
    car.rotation.y = yaw;

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.32, metalness: 0.55 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#c8cdd4', roughness: 0.35, metalness: 0.7 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 4.25), bodyMat);
    chassis.position.y = 0.58;
    chassis.castShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.2), bodyMat);
    cabin.position.set(0, 1.12, -0.15);
    cabin.castShadow = true;
    car.add(cabin);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 2.26), matGlass);
    wind.position.set(0, 1.12, -0.15);
    car.add(wind);

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.86, 1.32], [0.86, 1.32], [-0.86, -1.32], [0.86, -1.32]]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.position.set(wx, 0.32, wz);
      car.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 8).rotateZ(Math.PI / 2), rimMat);
      hub.position.set(wx, 0.32, wz);
      car.add(hub);
    }
    group.add(car);
  }

  addParkedCar(-250.2, -324.8, 0.04, '#24344d');  // Dark navy sedan on east shoulder
  addParkedCar(-251.4, -333.2, -0.45, '#b6bcc4'); // Silver sedan on NE shoulder

  // Campus Bench, Bike Rack & Fire Hydrant near Chi Psi East Court
  {
    // Bench facing the turnaround island
    const bx = -275.8;
    const bz = -326.8;
    const by = getH(bx, bz);
    const bench = new THREE.Group();
    bench.position.set(bx, by, bz);
    bench.rotation.y = wallYaw + Math.PI / 2;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.09, 0.52), matDarkOak);
    seat.position.y = 0.46;
    seat.castShadow = true;
    bench.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.08), matDarkOak);
    back.position.set(0, 0.74, -0.22);
    back.rotation.x = -0.18;
    bench.add(back);

    for (const lx of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.48), matIron);
      leg.position.set(lx, 0.16, 0);
      bench.add(leg);
    }
    group.add(bench);
  }

  // Steel U-loop Bike Rack near north side of Chi Psi entry
  {
    const rx = -276.6;
    const rz = -337.2;
    const ry = getH(rx, rz);
    const rack = new THREE.Group();
    rack.position.set(rx, ry, rz);
    rack.rotation.y = wallYaw;

    const railBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 3.0), matIron);
    railBase.position.y = 0.04;
    rack.add(railBase);
    for (let i = -2; i <= 2; i++) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 6, 12, Math.PI), matIron);
      hoop.position.set(0, 0.36, i * 0.65);
      hoop.rotation.y = Math.PI / 2;
      rack.add(hoop);
    }
    group.add(rack);
  }

  // Ithaca Red Fire Hydrant near SE driveway curve
  {
    const hx = -248.0;
    const hz = -321.5;
    const hy = getH(hx, hz);
    const hyd = new THREE.Group();
    hyd.position.set(hx, hy, hz);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 1.1, 8), matHydrant);
    body.position.y = 0.25;
    hyd.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), matHydrant);
    dome.position.y = 0.8;
    hyd.add(dome);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 6).rotateZ(Math.PI / 2), matHydrant);
    nozzle.position.y = 0.62;
    hyd.add(nozzle);
    group.add(hyd);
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
        matLampGlobe.emissiveIntensity += (glowTarget - matLampGlobe.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
