import * as THREE from 'three';

/**
 * Street View Point #039 — West Avenue & University Avenue junction
 * GPS: 42.449288, -76.488006 | Local Coords: x = -279.8, z = -143.3
 * Visually diffed across all 6 panoramic Street View headings (0°, 60°, 120°, 180°, 240°, 300°).
 */

export const BUILDING_OVERRIDES = {
  'Sigma Pi Fraternity': {
    wallColor: '#f2f1ec',
    trimColor: '#23282b',
    roofColor: '#3f444c',
    roofStyle: 'mansard',
    windowStyle: 'classical_tall',
    hasPortico: false,
    hasDormers: true,
    stories: 2.6,
  },
  'Baker Tower': {
    wallColor: '#8b8373',
    trimColor: '#d6cebc',
    roofColor: '#484d55',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    hasPortico: false,
    hasDormers: true,
    stories: 5,
  },
  'Boldt Hall': {
    wallColor: '#8d8475',
    trimColor: '#d6cebc',
    roofColor: '#4b5058',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    hasPortico: false,
    hasDormers: true,
    stories: 3.5,
  },
  'North Baker Hall': {
    wallColor: '#8e8576',
    trimColor: '#d6cebc',
    roofColor: '#474c54',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    hasPortico: false,
    hasDormers: true,
    stories: 3,
  },
  'Theta Delta Chi Fraternity': {
    wallColor: '#9d8e77',
    trimColor: '#493a2d',
    roofColor: '#52575f',
    roofStyle: 'gothic_steep',
    windowStyle: 'brick_punched',
    hasPortico: false,
    hasDormers: true,
    stories: 3,
  },
};

function makeGothicStoneFacadeTexture(cols = 3, floors = 5) {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // Warm Ithaca Llenroc fieldstone base
  g.fillStyle = '#8b8272';
  g.fillRect(0, 0, W, H);

  const stoneTones = ['#9d9381', '#7d7567', '#a99f8c', '#6f695d', '#938978'];
  for (let y = 0; y < H; y += 10) {
    let x = ((y / 10) % 2) * -16;
    let idx = y * 3;
    while (x < W) {
      const bw = 22 + ((idx * 19) % 26);
      g.fillStyle = stoneTones[idx % stoneTones.length];
      g.fillRect(x + 1, y + 1, bw - 2, 8);
      x += bw;
      idx++;
    }
    g.fillStyle = 'rgba(218,210,194,0.25)';
    g.fillRect(0, y, W, 1);
  }

  // Limestone string courses & multi-light Gothic mullioned casement windows
  const fH = H / floors;
  const cW = W / cols;
  for (let r = 0; r < floors; r++) {
    // Limestone belt course
    g.fillStyle = '#cfc7b5';
    g.fillRect(0, r * fH, W, 5);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(0, r * fH + 5, W, 3);

    for (let col = 0; col < cols; col++) {
      const cx = (col + 0.5) * cW;
      const winW = cW * 0.48;
      const winH = fH * 0.52;
      const wx = cx - winW * 0.5;
      const wy = r * fH + fH * 0.24;

      // Limestone surround (lintel, jambs, sill)
      g.fillStyle = '#d6cebc';
      g.fillRect(wx - 7, wy - 8, winW + 14, winH + 16);

      // Dark glazed recess
      g.fillStyle = '#20262e';
      g.fillRect(wx, wy, winW, winH);

      // Subtle sky reflection on glass
      const grad = g.createLinearGradient(wx, wy, wx, wy + winH);
      grad.addColorStop(0, '#445568');
      grad.addColorStop(0.6, '#283340');
      grad.addColorStop(1, '#1a2028');
      g.fillStyle = grad;
      g.fillRect(wx + 2, wy + 2, winW - 4, winH - 4);

      // Stone mullions (vertical & transom)
      g.fillStyle = '#cfc7b5';
      g.fillRect(wx + winW * 0.33 - 2, wy, 4, winH);
      g.fillRect(wx + winW * 0.67 - 2, wy, 4, winH);
      g.fillRect(wx, wy + winH * 0.36 - 2, winW, 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStopSignTexture() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#c81c1c';
  g.fillRect(0, 0, S, S);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 10;
  g.beginPath();
  const r = S * 0.44;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = S / 2 + Math.cos(a) * r;
    const y = S / 2 + Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.stroke();

  g.fillStyle = '#ffffff';
  g.font = '800 66px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('STOP', S / 2, S / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_039_west_ave';
  const getH = (x, z) => ctx.getHeight(x, z);

  // Shared materials
  const graniteCurbMat = new THREE.MeshStandardMaterial({ color: '#aba79e', roughness: 0.88 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#cbc7be', roughness: 0.9 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#8c8476', roughness: 0.88 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#d4ccb9', roughness: 0.82 });
  const slateMat = new THREE.MeshStandardMaterial({ color: '#464c54', roughness: 0.78 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#8d4336', roughness: 0.85 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: '#1f2328', roughness: 0.5, metalness: 0.65 });
  const metalPoleMat = new THREE.MeshStandardMaterial({ color: '#7b8087', roughness: 0.45, metalness: 0.55 });
  const woodPoleMat = new THREE.MeshStandardMaterial({ color: '#6b5b49', roughness: 0.92 });
  const oakDoorMat = new THREE.MeshStandardMaterial({ color: '#5c3c22', roughness: 0.82 });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#3b2b1f', roughness: 0.96 });
  const paintWhiteMat = new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.85 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4f4337', roughness: 0.95 });
  const redHydrantMat = new THREE.MeshStandardMaterial({ color: '#c42420', roughness: 0.45, metalness: 0.25 });
  const lampGlobeMat = new THREE.MeshStandardMaterial({
    color: '#fff6e0',
    emissive: '#ffd996',
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd699,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#3a6b2c', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#497d34', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#2e5824', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#588c3c', roughness: 0.85 }),
  ];

  // Helper: ribbon/curb/walkway following terrain height with deep sunk foundation
  function addCurbOrWalkway(pts, width, heightAbove, sinkDepth, mat) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[i + 1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const h0 = getH(x0, z0);
      const h1 = getH(x1, z1);
      const hm = (h0 + h1) * 0.5;
      const totalH = heightAbove + sinkDepth;

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(len + 0.16, totalH, width), mat);
      mesh.position.set(mx, hm + heightAbove - totalH * 0.5, mz);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = -Math.atan2(dz, dx);
      mesh.rotation.z = Math.atan2(h1 - h0, len);
      mesh.receiveShadow = true;
      mesh.castShadow = heightAbove > 0.12;
      group.add(mesh);
    }
  }

  // Helper: realistic multi-crown mature deciduous tree (sunk 2m into slope)
  function addDeciduousTree(x, z, scale = 1.0, seed = 1) {
    const y = getH(x, z);
    const t = new THREE.Group();
    t.position.set(x, y, z);

    const trunkH = 5.4 * scale;
    const trunkR = 0.38 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.68, trunkR * 1.18, trunkH + 2.0, 9),
      barkMat
    );
    trunk.position.y = (trunkH - 2.0) * 0.5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    t.add(trunk);

    // Primary spreading limbs
    const limbCount = 4;
    for (let i = 0; i < limbCount; i++) {
      const ang = (i / limbCount) * Math.PI * 2 + seed * 0.7;
      const limbLen = 3.2 * scale;
      const limb = new THREE.Mesh(
        new THREE.CylinderGeometry(trunkR * 0.22, trunkR * 0.45, limbLen, 6),
        barkMat
      );
      limb.position.set(
        Math.cos(ang) * limbLen * 0.35,
        trunkH * 0.78 + limbLen * 0.25,
        Math.sin(ang) * limbLen * 0.35
      );
      limb.rotation.z = -Math.cos(ang) * 0.72;
      limb.rotation.x = Math.sin(ang) * 0.72;
      limb.castShadow = true;
      t.add(limb);
    }

    // Layered organic foliage puffs
    const puffs = [
      [0, trunkH + 2.2 * scale, 0, 3.4 * scale, 0],
      [2.1 * scale, trunkH + 1.2 * scale, 1.3 * scale, 2.5 * scale, 1],
      [-2.2 * scale, trunkH + 1.3 * scale, 1.1 * scale, 2.6 * scale, 2],
      [1.2 * scale, trunkH + 1.1 * scale, -2.1 * scale, 2.4 * scale, 3],
      [-1.5 * scale, trunkH + 1.5 * scale, -1.8 * scale, 2.5 * scale, 1],
      [0.3 * scale, trunkH + 3.6 * scale, -0.2 * scale, 2.3 * scale, 3],
    ];
    for (const [px, py, pz, pr, mi] of puffs) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), foliageMats[(mi + seed) % foliageMats.length]);
      puff.position.set(px, py, pz);
      puff.scale.set(1.15, 0.84, 1.1);
      puff.castShadow = true;
      puff.receiveShadow = true;
      t.add(puff);
    }
    group.add(t);
  }

  // Helper: smaller ornamental dogwood/crabapple tree with mulch ring
  function addOrnamentalTree(x, z, scale = 1.0, hasMulch = true) {
    const y = getH(x, z);
    const t = new THREE.Group();
    t.position.set(x, y, z);

    if (hasMulch) {
      const mulch = new THREE.Mesh(new THREE.CylinderGeometry(1.7 * scale, 1.9 * scale, 1.0, 12), mulchMat);
      mulch.position.y = -0.45;
      mulch.receiveShadow = true;
      t.add(mulch);
    }

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.18 * scale, 3.6 * scale, 7), barkMat);
    trunk.position.y = 0.7 * scale;
    trunk.castShadow = true;
    t.add(trunk);

    for (const [ox, oy, oz, r, mi] of [
      [0, 2.9 * scale, 0, 1.85 * scale, 1],
      [1.1 * scale, 2.5 * scale, 0.6 * scale, 1.35 * scale, 3],
      [-1.0 * scale, 2.6 * scale, -0.5 * scale, 1.4 * scale, 0],
    ]) {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), foliageMats[mi]);
      crown.position.set(ox, oy, oz);
      crown.scale.set(1.2, 0.72, 1.15);
      crown.castShadow = true;
      crown.receiveShadow = true;
      t.add(crown);
    }
    group.add(t);
  }

  // Helper: Classic black Cornell acorn-globe campus lamppost
  function addCampusLamppost(x, z) {
    const y = getH(x, z);
    const p = new THREE.Group();
    p.position.set(x, y, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.1, 8), darkIronMat);
    base.position.y = -0.55;
    base.castShadow = true;
    p.add(base);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.6, 8), darkIronMat);
    shaft.position.y = 2.2;
    shaft.castShadow = true;
    p.add(shaft);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.1, 0.18, 8), darkIronMat);
    collar.position.y = 4.05;
    p.add(collar);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lampGlobeMat);
    globe.scale.set(1, 1.25, 1);
    globe.position.y = 4.35;
    p.add(globe);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.22, 8), darkIronMat);
    cap.position.y = 4.65;
    p.add(cap);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), warmHaloMat);
    halo.position.y = 4.35;
    halo.castShadow = false;
    halo.receiveShadow = false;
    p.add(halo);
    group.add(p);
  }

  // =========================================================================
  // 1. GRASSY TRIANGLE TRAFFIC ISLAND (West Ave / University Ave junction)
  //    Bounded safely inside the 3 roads with raised granite stone curb
  // =========================================================================
  {
    const islandCurbPts = [
      [-283.2, -149.8],
      [-275.0, -155.8],
      [-266.0, -163.2],
      [-259.2, -168.5],
      [-258.4, -156.0],
      [-258.5, -142.0],
      [-266.5, -144.2],
      [-275.5, -147.0],
      [-283.2, -149.8],
    ];
    addCurbOrWalkway(islandCurbPts, 0.28, 0.2, 1.6, graniteCurbMat);

    // Prominent Red Octagonal STOP Sign at western tip of island (sv_000, sv_060)
    const sx = -278.6;
    const sz = -149.6;
    const sy = getH(sx, sz);
    const stopGroup = new THREE.Group();
    stopGroup.position.set(sx, sy, sz);
    // Face south-southwest toward approaching West Ave / University Ave traffic (visible in 0° and 60°)
    stopGroup.rotation.y = -0.35;

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.9, 0.08), darkIronMat);
    post.position.y = 0.6; // sunk 1.35m below ground
    post.castShadow = true;
    stopGroup.add(post);

    const stopTex = makeStopSignTexture();
    const stopFrontMat = new THREE.MeshStandardMaterial({ map: stopTex, roughness: 0.45 });
    const stopBack = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 8), darkIronMat);
    stopBack.rotation.x = Math.PI / 2;
    stopBack.rotation.y = Math.PI / 8;
    stopBack.position.set(0, 2.35, 0);
    stopBack.castShadow = true;
    stopGroup.add(stopBack);

    const stopFace = new THREE.Mesh(new THREE.CircleGeometry(0.41, 8), stopFrontMat);
    stopFace.rotation.z = Math.PI / 8;
    stopFace.position.set(0, 2.35, 0.022);
    stopGroup.add(stopFace);
    group.add(stopGroup);

    // Secondary sign post just northeast of STOP sign (visible in sv_000, sv_060)
    const p2x = -277.6;
    const p2z = -150.8;
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.6, 0.07), darkIronMat);
    p2.position.set(p2x, getH(p2x, p2z) + 0.5, p2z);
    group.add(p2);

    // Huge mature oak/maple shade tree in the heart of the island (sv_000, sv_060, sv_120)
    addDeciduousTree(-271.5, -149.8, 1.35, 3);

    // Younger green ornamental tree east on the island (sv_060, sv_120)
    addOrnamentalTree(-264.2, -149.0, 1.05, false);

    // Classic black Cornell campus lamppost at eastern tip of island (sv_060, sv_120)
    addCampusLamppost(-259.2, -144.2);
  }

  // =========================================================================
  // 2. BAKER TOWER GOTHIC LLENROC ARCHITECTURE & FLANKING WINGS (sv_120, 180, 240)
  //    Wraps cleanly outside westCollegetown's 14x29x14 base at (-288, -101.3)
  // =========================================================================
  {
    const bx = -288.0;
    const bz = -101.3;
    const by = getH(bx, bz);
    const bakerDet = new THREE.Group();
    bakerDet.position.set(bx, by, bz);

    const towerFacadeTex = makeGothicStoneFacadeTexture(3, 5);
    const towerFacadeMat = new THREE.MeshStandardMaterial({ map: towerFacadeTex, roughness: 0.86 });

    // Cladding panels wrapping slightly proud (±0.28m) of the 14x29x14 core tower (zero z-fighting)
    const claddingN = new THREE.Mesh(new THREE.BoxGeometry(14.55, 29.5, 0.35), towerFacadeMat);
    claddingN.position.set(0, 12.2, -7.15);
    claddingN.castShadow = true;
    claddingN.receiveShadow = true;
    bakerDet.add(claddingN);

    const claddingW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 29.5, 14.55), towerFacadeMat);
    claddingW.position.set(-7.15, 12.2, 0);
    claddingW.castShadow = true;
    claddingW.receiveShadow = true;
    bakerDet.add(claddingW);

    const claddingE = new THREE.Mesh(new THREE.BoxGeometry(0.35, 29.5, 14.55), towerFacadeMat);
    claddingE.position.set(7.15, 12.2, 0);
    claddingE.castShadow = true;
    claddingE.receiveShadow = true;
    bakerDet.add(claddingE);

    // Stepped Gothic stone corner buttresses with limestone weatherings
    for (const cx of [-7.4, 7.4]) {
      for (const cz of [-7.4, 7.4]) {
        const lowerButt = new THREE.Mesh(new THREE.BoxGeometry(2.1, 16, 2.1), stoneMat);
        lowerButt.position.set(cx, 5.5, cz);
        lowerButt.castShadow = true;
        bakerDet.add(lowerButt);

        const cap1 = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.45, 2.25), limestoneMat);
        cap1.position.set(cx, 13.7, cz);
        bakerDet.add(cap1);

        const upperButt = new THREE.Mesh(new THREE.BoxGeometry(1.55, 15, 1.55), stoneMat);
        upperButt.position.set(cx, 20.5, cz);
        upperButt.castShadow = true;
        bakerDet.add(upperButt);
      }
    }

    // Crenellated Gothic parapet battlements at top of tower (y ≈ 27.2)
    for (let i = -6; i <= 6; i += 2.4) {
      const merlonN = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.9, 0.9), stoneMat);
      merlonN.position.set(i, 27.6, -7.1);
      bakerDet.add(merlonN);
      const merlonCap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.25, 1.05), limestoneMat);
      merlonCap.position.set(i, 28.65, -7.1);
      bakerDet.add(merlonCap);
    }

    // Pointed Gothic stone arched entrance portal on north face (sv_180, sv_240)
    const portalFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 6.2, 1.4), limestoneMat);
    portalFrame.position.set(0, 1.2, -7.7);
    portalFrame.castShadow = true;
    bakerDet.add(portalFrame);

    const oakDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 4.4, 0.4), oakDoorMat);
    oakDoor.position.set(0, 0.8, -8.3);
    bakerDet.add(oakDoor);

    const portalGable = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.4, 4), stoneMat);
    portalGable.rotation.y = Math.PI / 4;
    portalGable.scale.set(1.0, 1.0, 0.35);
    portalGable.position.set(0, 5.4, -7.7);
    bakerDet.add(portalGable);

    // East Gothic Steep-Gabled Wing with tall red-brick chimneys (sv_120, sv_180)
    const wingTex = makeGothicStoneFacadeTexture(4, 3);
    const wingMat = new THREE.MeshStandardMaterial({ map: wingTex, roughness: 0.86 });

    const eastWing = new THREE.Mesh(new THREE.BoxGeometry(14.5, 13.5, 11.5), wingMat);
    eastWing.position.set(13.5, 3.5, -2.0);
    eastWing.castShadow = true;
    eastWing.receiveShadow = true;
    bakerDet.add(eastWing);

    // Steep slate pitched roof over east wing (clean triangular prism gable)
    const eastRoof = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 14.8, 3), slateMat);
    eastRoof.rotation.z = Math.PI / 2;
    eastRoof.scale.set(0.82, 1.0, 1.02);
    eastRoof.position.set(13.5, 12.1, -2.0);
    eastRoof.castShadow = true;
    bakerDet.add(eastRoof);

    // Two prominent tall red-brick Gothic chimneys on east wing (very prominent in sv_120 & sv_180!)
    for (const [chX, chZ, chH] of [
      [10.2, -6.8, 6.2],
      [17.8, -6.5, 7.0],
    ]) {
      const chim = new THREE.Mesh(new THREE.BoxGeometry(1.45, chH, 1.35), brickMat);
      chim.position.set(chX, 11.2 + chH * 0.5, chZ);
      chim.castShadow = true;
      bakerDet.add(chim);
      const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.45, 1.65), limestoneMat);
      chimCap.position.set(chX, 11.2 + chH + 0.2, chZ);
      bakerDet.add(chimCap);
    }

    // West Gothic wing + low terrace balustrade sloping toward Boldt Hall (sv_180, sv_240)
    const westWing = new THREE.Mesh(new THREE.BoxGeometry(12.0, 11.5, 10.5), wingMat);
    westWing.position.set(-12.5, 2.2, -3.5);
    westWing.castShadow = true;
    westWing.receiveShadow = true;
    bakerDet.add(westWing);

    const westRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 7.4, 12.4, 4), slateMat);
    westRoof.rotation.z = Math.PI / 2;
    westRoof.rotation.x = Math.PI / 4;
    westRoof.scale.set(0.72, 1.0, 0.95);
    westRoof.position.set(-12.5, 10.2, -3.5);
    westRoof.castShadow = true;
    bakerDet.add(westRoof);

    group.add(bakerDet);

    // Stone terrace retaining wall & balustrade along west Baker lawn (sv_180 right side)
    addCurbOrWalkway(
      [
        [-296.0, -118.0],
        [-305.0, -118.5],
        [-313.0, -119.5],
      ],
      0.7,
      1.15,
      2.2,
      stoneMat
    );
    addCurbOrWalkway(
      [
        [-296.0, -118.0],
        [-305.0, -118.5],
        [-313.0, -119.5],
      ],
      0.85,
      1.28,
      1.1,
      limestoneMat
    );
  }

  // =========================================================================
  // 3. SOUTH CURB, BAKER LAWN SIDEWALKS, TREES & BENCH (sv_120, 180, 240)
  // =========================================================================
  {
    // Granite stone curb along south edge of West Ave (4.4m south of road center)
    const southCurbPts = [
      [-308.0, -141.8],
      [-298.0, -141.0],
      [-288.4, -140.5],
      [-279.8, -138.6],
      [-270.8, -136.0],
      [-264.0, -132.9],
      [-259.5, -130.5],
      [-256.8, -126.5],
    ];
    addCurbOrWalkway(southCurbPts, 0.28, 0.2, 1.6, graniteCurbMat);

    // Main concrete pedestrian sidewalk across Baker front lawn
    const bakerSidewalkPts = [
      [-308.0, -136.5],
      [-295.0, -134.8],
      [-284.0, -133.5],
      [-274.0, -131.8],
      [-265.5, -129.0],
      [-260.0, -124.5],
    ];
    addCurbOrWalkway(bakerSidewalkPts, 1.85, 0.08, 1.5, concreteMat);

    // Branching walkway leading south to Baker Tower Gothic portal
    addCurbOrWalkway(
      [
        [-282.5, -133.2],
        [-285.5, -123.0],
        [-288.0, -111.0],
      ],
      1.75,
      0.08,
      1.5,
      concreteMat
    );

    // HUGE mature oak tree on Baker Tower front lawn (framing right side of tower in sv_180 & sv_240)
    addDeciduousTree(-293.0, -124.5, 1.45, 7);

    // Row of ornamental flowering/dogwood trees in dark-mulch beds on east lawn (sv_120, sv_180)
    addOrnamentalTree(-271.0, -123.5, 1.0, true);
    addOrnamentalTree(-265.5, -121.0, 0.95, true);
    addOrnamentalTree(-260.5, -118.0, 0.9, true);
    // Larger canopy tree behind the ornamental row
    addDeciduousTree(-267.5, -114.5, 1.1, 11);

    // Limestone campus bench along the east Baker lawn walkway (visible in sv_120 & sv_180)
    const benchX = -272.5;
    const benchZ = -126.5;
    const benchY = getH(benchX, benchZ);
    const bench = new THREE.Group();
    bench.position.set(benchX, benchY, benchZ);
    bench.rotation.y = 0.35;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.65), limestoneMat);
    seat.position.y = 0.52;
    seat.castShadow = true;
    bench.add(seat);
    for (const lx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.6, 0.55), limestoneMat);
      leg.position.set(lx, -0.3, 0);
      bench.add(leg);
    }
    group.add(bench);

    // Black Cornell acorn lampposts on Baker lawn & downhill toward Boldt Hall
    addCampusLamppost(-282.5, -118.5);
    addCampusLamppost(-305.5, -133.0);
  }

  // =========================================================================
  // 4. WESTBOUND STREETLIGHT, UTILITY POLES & RED FIRE HYDRANT (sv_240, sv_300)
  // =========================================================================
  {
    // Tall tapered gray metal cobra-head streetlight on concrete pedestal (sv_240 center!)
    const lx = -289.2;
    const lz = -139.6;
    const ly = getH(lx, lz);
    const cobra = new THREE.Group();
    cobra.position.set(lx, ly, lz);

    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.0, 0.55), concreteMat);
    ped.position.y = -0.65;
    ped.castShadow = true;
    cobra.add(ped);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 8.6, 8), metalPoleMat);
    mast.position.y = 4.55;
    mast.castShadow = true;
    cobra.add(mast);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 6), metalPoleMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(0, 8.75, -0.95);
    cobra.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.72), metalPoleMat);
    head.position.set(0, 8.7, -1.95);
    cobra.add(head);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.56), lampGlobeMat);
    lens.position.set(0, 8.61, -1.95);
    cobra.add(lens);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), warmHaloMat);
    halo.position.set(0, 8.48, -1.95);
    halo.scale.set(1.25, 0.72, 1.25);
    halo.castShadow = false;
    halo.receiveShadow = false;
    cobra.add(halo);
    group.add(cobra);

    // Wooden utility poles flanking downhill West Ave / University Ave (sv_240, sv_300)
    const poleCoords = [
      [-295.8, -140.4],
      [-299.5, -155.8],
      [-310.0, -140.5],
    ];
    for (const [ux, uz] of poleCoords) {
      const uy = getH(ux, uz);
      const pole = new THREE.Group();
      pole.position.set(ux, uy, uz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 10.5, 8), woodPoleMat);
      shaft.position.y = 3.7; // sunk 1.55m
      shaft.castShadow = true;
      pole.add(shaft);
      const xarm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 0.14), woodPoleMat);
      xarm.position.y = 8.4;
      pole.add(xarm);
      group.add(pole);
    }

    // Red cast-iron fire hydrant on south grassy verge (clearly visible in sv_240 & sv_300)
    const hx = -301.2;
    const hz = -140.6;
    const hy = getH(hx, hz);
    const hydrant = new THREE.Group();
    hydrant.position.set(hx, hy, hz);
    const hBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.5, 10), redHydrantMat);
    hBody.position.y = -0.15; // sunk 0.9m, rises 0.6m above turf
    hBody.castShadow = true;
    hydrant.add(hBody);
    const hCap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), redHydrantMat);
    hCap.position.y = 0.62;
    hydrant.add(hCap);
    const hNoz = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.44, 8), redHydrantMat);
    hNoz.rotation.z = Math.PI / 2;
    hNoz.position.y = 0.45;
    hydrant.add(hNoz);
    group.add(hydrant);
  }

  // =========================================================================
  // 5. EAST INTERSECTION: CROSSWALK, HILLSIDE STONE STAIRS & PARKED CARS (sv_060, 120, 180)
  // =========================================================================
  {
    // White crosswalk zebra bars across West Ave at eastern junction (sv_060, sv_120)
    for (let i = -3; i <= 3; i++) {
      const cx = -256.8 + i * 0.45;
      const cz = -134.2 + i * 0.95;
      const cy = getH(cx, cz);
      const topY = Math.max(getH(cx - 1.2, cz), getH(cx + 1.2, cz), cy) + 0.31;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.5), paintWhiteMat);
      stripe.position.set(cx, topY, cz);
      stripe.rotation.y = -0.45;
      stripe.receiveShadow = true;
      group.add(stripe);
    }

    // Hillside stone staircase climbing east slope across West Ave (sv_060, sv_120)
    const stepsCount = 15;
    for (let i = 0; i < stepsCount; i++) {
      const t = i / (stepsCount - 1);
      const sx = -246.5 + t * 11.5;
      const sz = -136.5 + t * 4.0;
      const sy = getH(sx, sz);
      const tread = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.4, 2.8), stoneMat);
      tread.position.set(sx, sy - 0.55, sz);
      tread.rotation.y = -0.33;
      tread.receiveShadow = true;
      tread.castShadow = true;
      group.add(tread);
    }
    // Campus lamppost beside the hillside stairs (sv_060, sv_120)
    addCampusLamppost(-247.0, -138.5);

    // Lush hillside trees framing the east slope (sv_060, sv_120)
    addDeciduousTree(-241.0, -144.0, 1.25, 13);
    addDeciduousTree(-238.0, -130.5, 1.15, 17);
    addDeciduousTree(-242.5, -123.0, 1.1, 19);

    // Helper: 4-wheel DEM seating with pitch/roll and road surface lift
    function seatVehicle(cg, x, z, ry, halfTrack = 0.92, halfBase = 1.35, lift = 0.28) {
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const fl = getH(x - halfTrack * cosY + halfBase * sinY, z + halfTrack * sinY + halfBase * cosY);
      const fr = getH(x + halfTrack * cosY + halfBase * sinY, z - halfTrack * sinY + halfBase * cosY);
      const rl = getH(x - halfTrack * cosY - halfBase * sinY, z + halfTrack * sinY - halfBase * cosY);
      const rr = getH(x + halfTrack * cosY - halfBase * sinY, z - halfTrack * sinY - halfBase * cosY);
      cg.position.set(x, (fl + fr + rl + rr) * 0.25 + lift, z);
      cg.rotation.order = 'YXZ';
      cg.rotation.y = ry;
      cg.rotation.x = -Math.atan((fl + fr - rl - rr) / (4 * halfBase));
      cg.rotation.z = Math.atan((fr + rr - fl - rl) / (4 * halfTrack));
    }

    // Parallel-parked campus vehicles along east side of West Ave curve (sv_120, sv_180)
    const parkedCars = [
      { x: -247.8, z: -124.5, ry: 0.12, color: '#264b8a', isTruck: true },
      { x: -247.5, z: -118.2, ry: 0.08, color: '#23262b', isTruck: false },
      { x: -247.4, z: -112.0, ry: 0.05, color: '#b5bac2', isTruck: false },
      { x: -247.5, z: -105.8, ry: 0.04, color: '#b52824', isTruck: true },
    ];
    for (const car of parkedCars) {
      const cg = new THREE.Group();
      seatVehicle(cg, car.x, car.z, car.ry, 0.92, 1.35, 0.28);
      const bodyMat = new THREE.MeshStandardMaterial({ color: car.color, roughness: 0.35, metalness: 0.45 });
      const bodyLen = car.isTruck ? 4.8 : 4.3;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, bodyLen), bodyMat);
      body.position.y = 0.78;
      body.castShadow = true;
      cg.add(body);
      const cabinLen = car.isTruck ? 1.85 : 2.25;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.72, 0.68, cabinLen),
        new THREE.MeshStandardMaterial({ color: '#2b333d', roughness: 0.25, metalness: 0.5 })
      );
      cabin.position.set(0, 1.48, car.isTruck ? -0.45 : 0.1);
      cabin.castShadow = true;
      cg.add(cabin);
      for (const wx of [-0.92, 0.92]) {
        for (const wz of [-1.35, 1.35]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10), darkIronMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, 0.36, wz);
          cg.add(wheel);
        }
      }
      group.add(cg);
    }
  }

  // =========================================================================
  // 6. SIGMA PI FRATERNITY LAWN, HEDGES, TREE & NORTH SIDEWALK (sv_000, sv_300)
  // =========================================================================
  {
    // Concrete sidewalk along north side of University Ave (at base of Sigma Pi lawn)
    addCurbOrWalkway(
      [
        [-312.0, -155.5],
        [-298.0, -160.0],
        [-285.0, -165.0],
        [-272.0, -172.5],
      ],
      1.6,
      0.08,
      1.5,
      concreteMat
    );

    // Large mature shade tree on Sigma Pi southeast front lawn (prominent in sv_000 & sv_300!)
    addDeciduousTree(-282.5, -177.5, 1.3, 23);

    // Dark green foundation hedges along Sigma Pi's south front edge
    for (let i = 0; i < 6; i++) {
      const hx = -304.0 + i * 3.2;
      const hz = -179.0;
      const hy = getH(hx, hz);
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 1.3), foliageMats[2]);
      hedge.position.set(hx, hy + 0.1, hz); // sunk 1.0m, rises 1.2m
      hedge.castShadow = true;
      hedge.receiveShadow = true;
      group.add(hedge);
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
        lampGlobeMat.emissiveIntensity += (glowTarget - lampGlobeMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
