import * as THREE from 'three';

// Street View Point 093: Thurston Avenue at 411 Thurston Ave (Alpha Phi) & Wyckoff Ave / Fall Creek Dr
// GPS: 42.453604, -76.483946 | Local: (x = 53.7, z = -623.8)

export const BUILDING_OVERRIDES = {
  'Alpha Phi': {
    wallColor: '#ece5c9',
    trimColor: '#f5f3ec',
    roofColor: '#43474e',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    hasPortico: false,
    hasDormers: false,
    stories: 3,
  },
  'Undergraduate Admissions Office, Cornell University': {
    wallColor: '#ebe6d8',
    trimColor: '#f7f5f0',
    roofColor: '#3f434a',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    stories: 3,
  },
};

function thurstonCenterZ(x) {
  if (x <= 53.7) {
    return -619.9 + ((x - 20.4) / (53.7 - 20.4)) * (-623.8 - (-619.9));
  }
  if (x <= 68.5) {
    return -623.8 + ((x - 53.7) / (68.5 - 53.7)) * (-626.2 - (-623.8));
  }
  return -626.2 + ((x - 68.5) / (75.2 - 68.5)) * (-627.0 - (-626.2));
}

function thurstonAngle(x) {
  const dz = thurstonCenterZ(x + 1) - thurstonCenterZ(x - 1);
  return Math.atan2(dz, 2);
}

function createStreetSignTexture(line1, line2, bg = '#1b6b3a', fg = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = fg;
  g.lineWidth = 8;
  g.strokeRect(8, 8, c.width - 16, c.height - 16);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (line2) {
    g.font = '700 46px sans-serif';
    g.fillText(line1, c.width / 2, c.height * 0.35);
    g.fillText(line2, c.width / 2, c.height * 0.70);
  } else {
    g.font = '700 54px sans-serif';
    g.fillText(line1, c.width / 2, c.height / 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNoParkingTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#f5f5f2';
  g.fillRect(0, 0, 256, 320);
  g.strokeStyle = '#c11d1d';
  g.lineWidth = 10;
  g.strokeRect(10, 10, 236, 300);
  g.fillStyle = '#c11d1d';
  g.textAlign = 'center';
  g.font = '800 46px sans-serif';
  g.fillText('NO', 128, 76);
  g.font = '800 38px sans-serif';
  g.fillText('PARKING', 128, 130);
  g.font = '700 28px sans-serif';
  g.fillText('ANY TIME', 128, 182);
  g.fillStyle = '#1f2328';
  g.font = '700 24px sans-serif';
  g.fillText('TOW ZONE', 128, 252);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAlphaPhiCrestTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#f5f3ec';
  g.fillRect(0, 0, 256, 96);
  g.fillStyle = '#7a232e';
  g.font = '700 56px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('Α Φ', 128, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_093_thurston_ave';
  const getH = ctx.getHeight;

  // Shared materials
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: '#f5f3ec', roughness: 0.72 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: '#ece5c9', roughness: 0.82 });
  const darkRoofMat = new THREE.MeshStandardMaterial({ color: '#40444b', roughness: 0.88 });
  const mahoganyMat = new THREE.MeshStandardMaterial({ color: '#4a261a', roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#24303e', roughness: 0.18, metalness: 0.35 });
  const stoneStepMat = new THREE.MeshStandardMaterial({ color: '#b7b3a8', roughness: 0.9 });
  const paverMat = new THREE.MeshStandardMaterial({ color: '#b4afa4', roughness: 0.92 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#9c9a92', roughness: 0.9 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#cac7be', roughness: 0.92 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#f2f1eb', roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
  const woodPoleMat = new THREE.MeshStandardMaterial({ color: '#6b5642', roughness: 0.92 });
  const wireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.7 });
  const metalPostMat = new THREE.MeshStandardMaterial({ color: '#8f969c', roughness: 0.45, metalness: 0.55 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#2c3136', roughness: 0.45, metalness: 0.65 });
  const meterHeadMat = new THREE.MeshStandardMaterial({ color: '#707880', roughness: 0.38, metalness: 0.6 });
  const yellowSignMat = new THREE.MeshStandardMaterial({ color: '#e6b81c', roughness: 0.5 });
  const stopSignMat = new THREE.MeshStandardMaterial({ color: '#b81d24', roughness: 0.5 });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#4a3525', roughness: 0.96 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4b3b2e', roughness: 0.94 });
  const beechBarkMat = new THREE.MeshStandardMaterial({ color: '#534d4a', roughness: 0.9 });

  const greenFoliageMats = [
    new THREE.MeshStandardMaterial({ color: '#3b6f2d', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#4d8536', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#2f5c24', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#5e963f', roughness: 0.84 }),
  ];
  const copperBeechMats = [
    new THREE.MeshStandardMaterial({ color: '#47212c', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#5b2b38', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#351721', roughness: 0.88 }),
  ];
  const evergreenMat = new THREE.MeshStandardMaterial({ color: '#284a2c', roughness: 0.9 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#294f21', roughness: 0.9 });

  // Helper: deterministic pseudo-random
  let seed = 93017;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // =========================================================================
  // 1. ALPHA PHI (411 THURSTON AVE) NORTH PORTICO, ENTRY STEPS, DORMERS & WALK
  // =========================================================================
  {
    // North facade of Alpha Phi sits around x=53.9, z=-598.9, slight yaw ~3.7 deg
    const apX = 53.9;
    const apZ = -598.9;
    const apY = getH(apX, apZ);
    const apYaw = 0.064;

    const apGroup = new THREE.Group();
    apGroup.position.set(apX, apY, apZ);
    apGroup.rotation.y = apYaw;

    // Foundation plinth sunk 2.2m so portico never floats on slope
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 3.0), stoneStepMat);
    plinth.position.set(0, -0.6, -1.35);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    apGroup.add(plinth);

    // Recessed mahogany double front door + white surround + transom on north face
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.1, 0.35), whiteTrimMat);
    doorFrame.position.set(0, 2.55, -0.1);
    apGroup.add(doorFrame);

    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.35, 0.42), mahoganyMat);
    doorLeaf.position.set(0, 2.18, -0.14);
    apGroup.add(doorLeaf);

    const transom = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.45, 0.42), glassMat);
    transom.position.set(0, 3.62, -0.14);
    apGroup.add(transom);

    // 4 white classical portico columns
    const colGeo = new THREE.CylinderGeometry(0.17, 0.20, 4.0, 12);
    for (const cx of [-2.15, -1.05, 1.05, 2.15]) {
      const col = new THREE.Mesh(colGeo, whiteTrimMat);
      col.position.set(cx, 3.0, -2.55);
      col.castShadow = true;
      apGroup.add(col);
    }

    // Portico roof slab & entablature frieze
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.62, 3.1), whiteTrimMat);
    frieze.position.set(0, 5.25, -1.4);
    frieze.castShadow = true;
    apGroup.add(frieze);

    // "Α Φ" crest sign on the north frieze facing Thurston Ave
    const crestMat = new THREE.MeshStandardMaterial({ map: createAlphaPhiCrestTexture(), roughness: 0.6 });
    const crestPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.56), crestMat);
    crestPlate.position.set(0, 5.25, -2.97);
    crestPlate.rotation.y = Math.PI;
    apGroup.add(crestPlate);

    // Balcony balustrade atop portico roof
    const balTopRailN = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.12, 0.14), whiteTrimMat);
    balTopRailN.position.set(0, 6.35, -2.8);
    apGroup.add(balTopRailN);
    for (const sx of [-2.48, 2.48]) {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 2.8), whiteTrimMat);
      sideRail.position.set(sx, 6.35, -1.4);
      apGroup.add(sideRail);
    }
    const postGeo = new THREE.BoxGeometry(0.22, 0.9, 0.22);
    for (const px of [-2.48, -0.85, 0.85, 2.48]) {
      const post = new THREE.Mesh(postGeo, whiteTrimMat);
      post.position.set(px, 5.95, -2.8);
      apGroup.add(post);
    }
    const balusterGeo = new THREE.BoxGeometry(0.07, 0.72, 0.07);
    for (let bx = -2.2; bx <= 2.21; bx += 0.34) {
      const bal = new THREE.Mesh(balusterGeo, whiteTrimMat);
      bal.position.set(bx, 5.92, -2.8);
      apGroup.add(bal);
    }

    // 7 wide stone entry steps descending north toward Thurston Ave
    const stepCount = 7;
    for (let i = 0; i < stepCount; i++) {
      const stepW = 3.2;
      const stepH = 0.2 + i * 0.16;
      const stepZ = -2.95 - (stepCount - 1 - i) * 0.38;
      const step = new THREE.Mesh(new THREE.BoxGeometry(stepW, stepH + 1.4, 0.42), stoneStepMat);
      step.position.set(0, (stepH - 1.4) * 0.5, stepZ);
      step.receiveShadow = true;
      apGroup.add(step);
    }

    // Flanking low cheek walls + white urn planters at bottom of stairs
    for (const sx of [-1.8, 1.8]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.2, 2.8), stoneStepMat);
      cheek.position.set(sx, 0.1, -4.1);
      apGroup.add(cheek);

      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.55, 10), whiteTrimMat);
      urn.position.set(sx, 1.45, -5.2);
      apGroup.add(urn);

      const urnBush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), hedgeMat);
      urnBush.position.set(sx, 1.85, -5.2);
      apGroup.add(urnBush);
    }

    // 3 White Arched-Top Dormers on Alpha Phi's north hip roof slope
    for (const dx of [-5.2, 0, 5.2]) {
      const dormer = new THREE.Group();
      dormer.position.set(dx, 13.0, 2.0);

      const dBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 2.4), creamWallMat);
      dormer.add(dBody);

      const dArch = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 2.55, 14, 1, false, 0, Math.PI), darkRoofMat);
      dArch.rotation.z = Math.PI / 2;
      dArch.rotation.y = Math.PI / 2;
      dArch.position.set(0, 0.9, 0);
      dormer.add(dArch);

      const dTrim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.16, 0.18), whiteTrimMat);
      dTrim.position.set(0, 0.92, -1.24);
      dormer.add(dTrim);

      const dWinFrame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.35, 0.15), whiteTrimMat);
      dWinFrame.position.set(0, -0.02, -1.21);
      dormer.add(dWinFrame);

      const dWin = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.12, 0.18), glassMat);
      dWin.position.set(0, -0.02, -1.23);
      dormer.add(dWin);

      apGroup.add(dormer);
    }

    group.add(apGroup);

    // Brick/stone paver front walkway from Alpha Phi steps (z=-604.2) to south sidewalk (z=-616.0)
    for (let z = -604.5; z >= -615.8; z -= 1.15) {
      const wx = 53.75 + ((z + 616) / 12) * 0.15;
      const wy = getH(wx, z);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 1.18), paverMat);
      slab.position.set(wx, wy + 0.03, z);
      slab.receiveShadow = true;
      group.add(slab);
    }

    // Concrete carriage-step apron bridging grass verge from south sidewalk to Thurston Ave curb
    for (let z = -617.0; z >= -619.2; z -= 1.05) {
      const wy = getH(53.7, z);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 1.08), sidewalkMat);
      apron.position.set(53.7, wy + 0.05, z);
      apron.receiveShadow = true;
      group.add(apron);
    }

    // Two symmetrical lush dark-green groundcover/ivy hedge beds flanking the front walkway
    const hedgeZones = [
      { xMin: 55.6, xMax: 63.0, zMin: -613.8, zMax: -610.5 },
      { xMin: 44.8, xMax: 52.0, zMin: -613.8, zMax: -610.5 },
    ];
    for (const hz of hedgeZones) {
      for (let hx = hz.xMin; hx <= hz.xMax; hx += 1.05) {
        for (let hzPos = hz.zMin; hzPos <= hz.zMax; hzPos += 1.05) {
          const jx = hx + (rand() - 0.5) * 0.4;
          const jz = hzPos + (rand() - 0.5) * 0.4;
          const hy = getH(jx, jz);
          const r = 0.62 + rand() * 0.28;
          const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), hedgeMat);
          mound.scale.set(1.15, 0.62, 1.15);
          mound.position.set(jx, hy + r * 0.28, jz);
          mound.receiveShadow = true;
          group.add(mound);
        }
      }
    }
  }

  // =========================================================================
  // 2. CURBS, SIDEWALKS & ZEBRA CROSSWALKS ALONG THURSTON AVE
  // =========================================================================
  {
    // Segmented curbs & sidewalks along Thurston Ave (x = 18 to 68.5)
    for (let x = 18.0; x < 68.5; x += 2.6) {
      const segLen = 2.65;
      const cx = x + segLen * 0.5;
      const cz = thurstonCenterZ(cx);
      const ang = thurstonAngle(cx);

      // North curb & north sidewalk
      const nCurbZ = cz - 4.18;
      const nCurbY = getH(cx, nCurbZ);
      const nCurb = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.42, 0.24), curbMat);
      nCurb.position.set(cx, nCurbY - 0.04, nCurbZ);
      nCurb.rotation.y = -ang;
      nCurb.receiveShadow = true;
      group.add(nCurb);

      const nWalkZ = cz - 7.1;
      const nWalkY = getH(cx, nWalkZ);
      const nWalk = new THREE.Mesh(new THREE.BoxGeometry(segLen - 0.04, 0.16, 1.65), sidewalkMat);
      nWalk.position.set(cx, nWalkY + 0.03, nWalkZ);
      nWalk.rotation.y = -ang;
      nWalk.receiveShadow = true;
      group.add(nWalk);

      // South curb & south sidewalk
      const sCurbZ = cz + 4.18;
      const sCurbY = getH(cx, sCurbZ);
      const sCurb = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.42, 0.24), curbMat);
      sCurb.position.set(cx, sCurbY - 0.04, sCurbZ);
      sCurb.rotation.y = -ang;
      sCurb.receiveShadow = true;
      group.add(sCurb);

      const sWalkZ = cz + 7.1;
      const sWalkY = getH(cx, sWalkZ);
      const sWalk = new THREE.Mesh(new THREE.BoxGeometry(segLen - 0.04, 0.16, 1.65), sidewalkMat);
      sWalk.position.set(cx, sWalkY + 0.03, sWalkZ);
      sWalk.rotation.y = -ang;
      sWalk.receiveShadow = true;
      group.add(sWalk);
    }

    // Zebra crosswalk across Thurston Ave just west of Wyckoff/Fall Creek intersection (x=68.5, z=-626.2)
    const cw1X = 68.5;
    const cw1Z = thurstonCenterZ(cw1X);
    const cw1Ang = thurstonAngle(cw1X);
    for (let s = -3.3; s <= 3.31; s += 1.1) {
      const sx = cw1X - Math.sin(cw1Ang) * s;
      const sz = cw1Z + Math.cos(cw1Ang) * s;
      const sy = getH(sx, sz);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 0.55), stripeMat);
      stripe.position.set(sx, sy + 0.22, sz);
      stripe.rotation.y = -cw1Ang;
      group.add(stripe);
    }

    // Zebra crosswalk across Fall Creek Dr south leg (x=76.2, z=-619.4)
    for (let s = -2.6; s <= 2.61; s += 1.04) {
      const sx = 76.2 + s;
      const sz = -619.4 - s * 0.14;
      const sy = getH(sx, sz);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 2.3), stripeMat);
      stripe.position.set(sx, sy + 0.22, sz);
      stripe.rotation.y = -0.14;
      group.add(stripe);
    }
  }

  // =========================================================================
  // 3. TREES: ICONIC COPPER BEECH + MATURE DECIDUOUS & ORNAMENTAL TREES
  // =========================================================================
  function addDeciduousTree(x, z, height, canopyR, mats, opts = {}) {
    const y = getH(x, z);
    const tGroup = new THREE.Group();
    tGroup.position.set(x, y, z);

    const trunkH = opts.trunkH || height * 0.36;
    const trunkR = opts.trunkR || Math.max(0.18, canopyR * 0.085);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.72, trunkR * 1.15, trunkH + 1.8, 8),
      opts.bark || barkMat
    );
    trunk.position.y = (trunkH - 1.8) * 0.5;
    trunk.castShadow = true;
    tGroup.add(trunk);

    if (opts.mulchR) {
      const mulch = new THREE.Mesh(new THREE.CylinderGeometry(opts.mulchR, opts.mulchR + 0.3, 0.16, 16), mulchMat);
      mulch.position.y = 0.04;
      mulch.receiveShadow = true;
      tGroup.add(mulch);
    }

    // Multi-lobe organic canopy
    const clusters = opts.clusters || 7;
    const baseY = trunkH + canopyR * 0.45;
    for (let i = 0; i < clusters; i++) {
      const isCore = i === 0;
      const ang = (i / Math.max(1, clusters - 1)) * Math.PI * 2 + rand() * 0.5;
      const dist = isCore ? 0 : canopyR * (0.38 + rand() * 0.36);
      const dy = isCore ? canopyR * 0.25 : (rand() - 0.35) * canopyR * 0.55;
      const r = isCore ? canopyR * 0.72 : canopyR * (0.44 + rand() * 0.24);
      const lobe = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        mats[i % mats.length]
      );
      lobe.scale.set(1.08, opts.flatScale || 0.82, 1.08);
      lobe.position.set(Math.cos(ang) * dist, baseY + dy, Math.sin(ang) * dist);
      lobe.castShadow = true;
      lobe.receiveShadow = true;
      tGroup.add(lobe);
    }

    group.add(tGroup);
  }

  function addEvergreenTree(x, z, height, radius) {
    const y = getH(x, z);
    const eGroup = new THREE.Group();
    eGroup.position.set(x, y, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.2, 7), barkMat);
    trunk.position.y = 0.2;
    eGroup.add(trunk);
    for (let i = 0; i < 4; i++) {
      const t = i / 4;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(radius * (1 - t * 0.62), height * 0.42, 9),
        evergreenMat
      );
      cone.position.y = height * (0.24 + t * 0.2);
      cone.castShadow = true;
      eGroup.add(cone);
    }
    group.add(eGroup);
  }

  // THE ICONIC MASSIVE COPPER BEECH (deep burgundy-purple) at Alpha Phi NE lawn (sv_060, sv_120, sv_180)
  addDeciduousTree(65.5, -607.5, 16.5, 7.6, copperBeechMats, {
    trunkH: 3.4,
    trunkR: 0.72,
    bark: beechBarkMat,
    mulchR: 4.4,
    clusters: 11,
    flatScale: 0.78,
  });

  // Two ornamental flowering/crabapple trees flanking Alpha Phi front walkway (sv_120, sv_180)
  addDeciduousTree(58.4, -609.5, 5.8, 2.6, greenFoliageMats, { trunkH: 2.2, trunkR: 0.14, clusters: 6, flatScale: 0.72 });
  addDeciduousTree(49.4, -609.5, 5.8, 2.6, greenFoliageMats, { trunkH: 2.2, trunkR: 0.14, clusters: 6, flatScale: 0.72 });

  // Small ornamental street tree on south grass verge west of Alpha Phi walk (sv_180, sv_240)
  addDeciduousTree(42.2, -616.8, 5.4, 2.1, greenFoliageMats, { trunkH: 2.5, trunkR: 0.11, clusters: 5, flatScale: 0.72 });

  // Dense mature bright-green deciduous tree line west of Alpha Phi along south Thurston Ave (sv_180, sv_240)
  addDeciduousTree(42.5, -606.5, 14.5, 5.2, greenFoliageMats, { clusters: 8 });
  addDeciduousTree(37.5, -610.5, 13.0, 4.8, greenFoliageMats, { clusters: 7 });
  addDeciduousTree(31.5, -609.0, 15.0, 5.4, greenFoliageMats, { clusters: 8 });
  addDeciduousTree(25.0, -607.5, 13.5, 4.9, greenFoliageMats, { clusters: 7 });

  // North side broad spreading ornamental tree right behind north sidewalk (sv_000, sv_300)
  addDeciduousTree(48.0, -635.5, 7.2, 4.4, greenFoliageMats, { trunkH: 2.2, trunkR: 0.2, clusters: 8, flatScale: 0.62 });
  // Towering mature deciduous tree right behind it screening 410 Thurston Ave (sv_000, sv_300)
  addDeciduousTree(42.5, -642.0, 18.5, 6.2, greenFoliageMats, { trunkH: 5.5, trunkR: 0.45, clusters: 9 });

  // North green lawn secondary trees & conifer (sv_000, sv_060)
  addDeciduousTree(58.5, -657.0, 11.0, 4.2, greenFoliageMats, { clusters: 7 });
  addEvergreenTree(53.0, -651.5, 4.8, 1.8);

  // NE corner trees across Wyckoff Ave (sv_000, sv_060)
  addDeciduousTree(81.5, -638.5, 16.5, 5.8, greenFoliageMats, { clusters: 8 });
  addDeciduousTree(86.5, -644.0, 15.0, 5.2, greenFoliageMats, { clusters: 7 });
  addDeciduousTree(78.5, -650.0, 12.5, 4.5, greenFoliageMats, { clusters: 7 });

  // NW Thurston Ave north-side tree line (sv_240, sv_300)
  addDeciduousTree(29.5, -633.5, 12.0, 4.6, greenFoliageMats, { clusters: 7 });
  addDeciduousTree(21.5, -635.0, 13.5, 5.0, greenFoliageMats, { clusters: 7 });

  // =========================================================================
  // 4. WOODEN UTILITY POLES, CROSSARMS & OVERHEAD POWER LINES
  // =========================================================================
  const poleSpecs = [
    { id: 'nw', x: 67.8, z: -631.8, h: 11.2, rotY: 0.14, doubleArm: true, transformer: true },
    { id: 'nMid', x: 43.8, z: -629.5, h: 11.0, rotY: 0.12, doubleArm: false, transformer: false },
    { id: 'nWest', x: 19.5, z: -626.5, h: 11.0, rotY: 0.12, doubleArm: false, transformer: false },
    { id: 'wyckoffN', x: 69.2, z: -654.0, h: 10.8, rotY: 1.52, doubleArm: false, transformer: false },
    { id: 'sw', x: 70.8, z: -618.2, h: 10.6, rotY: 0.14, doubleArm: false, transformer: false },
  ];
  const poleTops = {};

  for (const ps of poleSpecs) {
    const py = getH(ps.x, ps.z);
    const pGroup = new THREE.Group();
    pGroup.position.set(ps.x, py, ps.z);
    pGroup.rotation.y = ps.rotY;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, ps.h + 2.0, 8), woodPoleMat);
    pole.position.y = (ps.h - 2.0) * 0.5;
    pole.castShadow = true;
    pGroup.add(pole);

    const armY = ps.h - 0.55;
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.4), woodPoleMat);
    arm1.position.y = armY;
    pGroup.add(arm1);

    if (ps.doubleArm) {
      const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.2), woodPoleMat);
      arm2.position.y = armY - 0.85;
      pGroup.add(arm2);
    }

    if (ps.transformer) {
      const tx = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.85, 10), metalPostMat);
      tx.position.set(0.32, armY - 1.5, 0);
      pGroup.add(tx);
    }

    group.add(pGroup);
    poleTops[ps.id] = new THREE.Vector3(ps.x, py + armY, ps.z);
  }

  function addPowerWire(pA, pB, yOffset = 0, sag = 0.45) {
    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const v0 = new THREE.Vector3().lerpVectors(pA, pB, t0);
      const v1 = new THREE.Vector3().lerpVectors(pA, pB, t1);
      v0.y += yOffset - 4 * sag * t0 * (1 - t0);
      v1.y += yOffset - 4 * sag * t1 * (1 - t1);
      const len = v0.distanceTo(v1);
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 4), wireMat);
      wire.position.copy(v0).add(v1).multiplyScalar(0.5);
      wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v1.clone().sub(v0).normalize());
      group.add(wire);
    }
  }

  for (const dy of [0.05, -0.55, -1.65]) {
    addPowerWire(poleTops.nWest, poleTops.nMid, dy, 0.45);
    addPowerWire(poleTops.nMid, poleTops.nw, dy, 0.45);
    addPowerWire(poleTops.nw, poleTops.wyckoffN, dy, 0.4);
  }
  addPowerWire(poleTops.nw, poleTops.sw, -0.55, 0.35);
  addPowerWire(poleTops.nw, poleTops.sw, -1.65, 0.4);

  // =========================================================================
  // 5. PARKING METERS, STREET SIGNS & GOOSENECK STREETLAMP
  // =========================================================================
  function addParkingMeter(x, z, dual = true, rotY = 0) {
    const y = getH(x, z);
    const mGroup = new THREE.Group();
    mGroup.position.set(x, y, z);
    mGroup.rotation.y = rotY;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.55, 8), metalPostMat);
    post.position.y = 0.55;
    mGroup.add(post);

    const offsets = dual ? [-0.14, 0.14] : [0];
    if (dual) {
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.05), metalPostMat);
      yoke.position.y = 1.28;
      mGroup.add(yoke);
    }
    for (const ox of offsets) {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.32, 0.12), meterHeadMat);
      head.position.set(ox, 1.48, 0);
      mGroup.add(head);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), glassMat);
      dome.position.set(ox, 1.63, 0);
      mGroup.add(dome);
    }
    group.add(mGroup);
  }

  addParkingMeter(55.6, -618.5, true, 0.12); // South verge beside Alpha Phi walk (sv_120, sv_180)
  addParkingMeter(55.2, -628.8, true, 0.12); // North verge east (sv_000, sv_060)
  addParkingMeter(40.8, -627.4, true, 0.12); // North verge west (sv_000, sv_300)
  addParkingMeter(38.5, -616.8, false, 0.12); // South verge west (sv_240)

  // Street signs
  function addPostSign(x, z, rotY, makeHead) {
    const y = getH(x, z);
    const sGroup = new THREE.Group();
    sGroup.position.set(x, y, z);
    sGroup.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 3.0, 6), metalPostMat);
    post.position.y = 1.1;
    sGroup.add(post);
    makeHead(sGroup);
    group.add(sGroup);
  }

  // Double white NO PARKING / TOW ZONE sign on SW approach (sv_060, sv_120)
  const noParkMat = new THREE.MeshStandardMaterial({ map: createNoParkingTexture(), roughness: 0.55 });
  addPostSign(63.2, -618.2, -Math.PI / 2 + 0.14, (g) => {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.03), noParkMat);
    p1.position.set(-0.26, 2.25, 0);
    g.add(p1);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.03), noParkMat);
    p2.position.set(0.26, 2.25, 0);
    g.add(p2);
  });

  // Yellow diamond crosswalk warning signs at SW and NW corners (sv_000, sv_060, sv_120)
  for (const [sx, sz, srot] of [
    [69.5, -620.2, -Math.PI / 2 + 0.14],
    [69.8, -631.2, Math.PI / 2 + 0.14],
  ]) {
    addPostSign(sx, sz, srot, (g) => {
      const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.03), yellowSignMat);
      diamond.position.y = 2.15;
      diamond.rotation.z = Math.PI / 4;
      g.add(diamond);
    });
  }

  // Green street-name blade signs + STOP sign at Wyckoff Ave & Fall Creek Dr corners
  const thurstonBladeMat = new THREE.MeshStandardMaterial({ map: createStreetSignTexture('THURSTON AVE'), roughness: 0.5 });
  const wyckoffBladeMat = new THREE.MeshStandardMaterial({ map: createStreetSignTexture('WYCKOFF AVE'), roughness: 0.5 });
  const fallCreekBladeMat = new THREE.MeshStandardMaterial({ map: createStreetSignTexture('FALL CREEK DR'), roughness: 0.5 });

  addPostSign(71.2, -636.0, 0.1, (g) => {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.03), thurstonBladeMat);
    b1.position.y = 2.75;
    g.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.03), wyckoffBladeMat);
    b2.position.y = 2.52;
    b2.rotation.y = Math.PI / 2;
    g.add(b2);
    const stopOct = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 8), stopSignMat);
    stopOct.rotation.x = Math.PI / 2;
    stopOct.position.y = 1.95;
    g.add(stopOct);
  });

  addPostSign(79.4, -620.0, 0.1, (g) => {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.03), thurstonBladeMat);
    b1.position.y = 2.75;
    g.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.03), fallCreekBladeMat);
    b2.position.y = 2.52;
    b2.rotation.y = Math.PI / 2;
    g.add(b2);
  });

  // Gooseneck / shepherd's-crook streetlamp on north verge (sv_240, sv_300)
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff4d6',
    emissive: '#ffdf9e',
    emissiveIntensity: 0.3,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffdf9e,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  {
    const lx = 34.5;
    const lz = thurstonCenterZ(lx) - 5.2;
    const ly = getH(lx, lz);
    const lampGroup = new THREE.Group();
    lampGroup.position.set(lx, ly, lz);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 6.4, 8), darkMetalMat);
    pole.position.y = 2.6;
    lampGroup.add(pole);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6), darkMetalMat);
    arm.rotation.x = Math.PI / 2.3;
    arm.position.set(0, 5.75, 0.55);
    lampGroup.add(arm);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bulbMat);
    bulb.position.set(0, 5.52, 1.15);
    lampGroup.add(bulb);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), warmHaloMat);
    halo.position.set(0, 5.52, 1.15);
    halo.castShadow = false;
    halo.receiveShadow = false;
    lampGroup.add(halo);
    group.add(lampGroup);
  }

  // =========================================================================
  // 6. PARKED VEHICLES (RED PICKUP ON NORTH CURB + SUV/SEDAN ON FALL CREEK DR)
  // =========================================================================
  function addVehicle(x, z, rotY, colorHex, type = 'sedan') {
    const y = getH(x, z);
    const vGroup = new THREE.Group();
    vGroup.position.set(x, y + 0.06, z);
    vGroup.rotation.y = rotY;

    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.35 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.88 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#c4c9cf', roughness: 0.35, metalness: 0.65 });

    const len = type === 'pickup' ? 5.1 : type === 'suv' ? 4.5 : 4.4;
    const wid = type === 'pickup' ? 1.92 : 1.82;

    if (type === 'pickup') {
      // Lower chassis/body
      const lower = new THREE.Mesh(new THREE.BoxGeometry(len, 0.72, wid), bodyMat);
      lower.position.y = 0.72;
      lower.castShadow = true;
      vGroup.add(lower);

      // Crew cab
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.74, wid * 0.92), bodyMat);
      cab.position.set(-0.25, 1.38, 0);
      cab.castShadow = true;
      vGroup.add(cab);

      // Windows
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.52, wid * 0.94), glassMat);
      win.position.set(-0.25, 1.40, 0);
      vGroup.add(win);

      // Bed interior & black toolbox rack
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, wid * 0.84), darkMetalMat);
      bed.position.set(1.55, 1.05, 0);
      vGroup.add(bed);
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, wid * 0.86), darkMetalMat);
      rack.position.set(0.95, 1.26, 0);
      vGroup.add(rack);
    } else if (type === 'suv') {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(len, 0.68, wid), bodyMat);
      lower.position.y = 0.68;
      lower.castShadow = true;
      vGroup.add(lower);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.68, wid * 0.88), bodyMat);
      cabin.position.set(0.25, 1.30, 0);
      cabin.castShadow = true;
      vGroup.add(cabin);

      const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, wid * 0.90), glassMat);
      win.position.set(0.25, 1.32, 0);
      vGroup.add(win);
    } else {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(len, 0.58, wid), bodyMat);
      lower.position.y = 0.58;
      lower.castShadow = true;
      vGroup.add(lower);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.56, wid * 0.86), bodyMat);
      cabin.position.set(0.15, 1.12, 0);
      cabin.castShadow = true;
      vGroup.add(cabin);

      const win = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.40, wid * 0.88), glassMat);
      win.position.set(0.15, 1.14, 0);
      vGroup.add(win);
    }

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);
    const rimGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.26, 10);
    for (const wx of [-len * 0.31, len * 0.31]) {
      for (const wz of [-wid * 0.48, wid * 0.48]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.36, wz);
        vGroup.add(w);
        const rim = new THREE.Mesh(rimGeo, rimMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(wx, 0.36, wz);
        vGroup.add(rim);
      }
    }

    group.add(vGroup);
  }

  // Red crew-cab pickup parked along north curb of Thurston Ave (sv_000, sv_300)
  const truckX = 45.2;
  const truckZ = thurstonCenterZ(truckX) - 3.35;
  addVehicle(truckX, truckZ, -thurstonAngle(truckX), '#c92323', 'pickup');

  // Olive-grey SUV & silver sedan parked along west edge of Fall Creek Dr (sv_060, sv_120, sv_180)
  addVehicle(74.8, -607.0, Math.PI / 2 - 0.17, '#6b6f5c', 'suv');
  addVehicle(75.9, -600.2, Math.PI / 2 - 0.17, '#aeb4ba', 'sedan');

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
        bulbMat.emissiveIntensity += (glowTarget - bulbMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
