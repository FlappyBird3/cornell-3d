import * as THREE from 'three';

// Sector 19: North Campus Central
// Mary Donlon Hall, Clara Dickson Hall, RPCC, Appel Commons, Jameson Hall,
// High Rise 5, Low Rises 6-7, HILC, JAM, Ujamaa, Mews Hall, CKB (Court/Kay/Bauer),
// and North Campus boulders & streetscape — calibrated to Google Street View.

export const BUILDING_OVERRIDES = {
  // Clara Dickson Hall: Street View confirms warm gray-brown coursed Ithaca Llenroc
  // fieldstone (NOT red brick), crisp white window frames/cornice, medium slate hip roof & 5th-floor dormers
  'Clara Dickson Hall': {
    wallColor: '#8e8577',
    trimColor: '#f2efe8',
    roofColor: '#5c636e',
    roofStyle: 'hip',
    windowStyle: 'roman_arched',
    stories: 5,
    hasDormers: true,
    hasPortico: true,
  },
  'Clara Dickson Hall Loading Dock': {
    wallColor: '#8c8275',
    trimColor: '#e5dfd4',
    roofColor: '#484c54',
    roofStyle: 'flat_parapet',
    windowStyle: 'windowless',
    stories: 1,
  },

  // Mary Donlon Hall: warm salmon-tan brick with warm precast concrete spandrel bands
  'Mary Donlon Hall': {
    wallColor: '#bf866a',
    trimColor: '#d4c9b4',
    roofColor: '#555a62',
    roofStyle: 'flat_parapet',
    windowStyle: 'double_hung',
    stories: 6,
    hasDormers: false,
    hasPortico: false,
  },

  // High Rise 5 & George Jameson Hall: 1970s HOK warm reddish-brown brick towers with concrete spandrels
  'High Rise 5': {
    wallColor: '#a66048',
    trimColor: '#cdc6b8',
    roofColor: '#52565c',
    roofStyle: 'flat_parapet',
    windowStyle: 'double_hung',
    stories: 7,
    hasDormers: false,
    hasPortico: false,
  },
  'George Jameson Hall': {
    wallColor: '#aa634b',
    trimColor: '#d0c9bb',
    roofColor: '#52565c',
    roofStyle: 'flat_parapet',
    windowStyle: 'double_hung',
    stories: 6,
    hasDormers: false,
    hasPortico: false,
  },

  // Low Rises 6 & 7, HILC, JAM, Ujamaa: warm tan-reddish-brown brick (flat_parapet avoids spikes on 60-vertex concave footprints)
  'Low Rise 6': {
    wallColor: '#a46148',
    trimColor: '#cfc6b6',
    roofColor: '#4e4640',
    roofStyle: 'flat_parapet',
    windowStyle: 'double_hung',
    stories: 3.5,
  },
  'Low Rise 7': {
    wallColor: '#a46148',
    trimColor: '#cfc6b6',
    roofColor: '#4e4640',
    roofStyle: 'flat_parapet',
    windowStyle: 'double_hung',
    stories: 3,
  },
  'Jerome Holland International Living Center (HILC)': {
    wallColor: '#9f5c45',
    trimColor: '#c4bcb0',
    roofColor: '#4c4641',
    roofStyle: 'flat_parapet',
    windowStyle: 'double_hung',
    stories: 3,
  },
  'Just About Music (JAM)': {
    wallColor: '#a15d46',
    trimColor: '#cbc3b5',
    roofColor: '#4b4540',
    roofStyle: 'flat_parapet',
    windowStyle: 'double_hung',
    stories: 3,
  },
  'Ujamaa Residential College': {
    wallColor: '#a15d46',
    trimColor: '#d0c8ba',
    roofColor: '#4b4540',
    roofStyle: 'flat_parapet',
    windowStyle: 'double_hung',
    stories: 3,
  },

  // Mews Hall & Court-Kay-Bauer: warm red-orange brick, light stone trim, blue-gray slate roofs
  'Mews Hall': {
    wallColor: '#9d503d',
    trimColor: '#ddd7ca',
    roofColor: '#4d5768',
    roofStyle: 'gable',
    windowStyle: 'double_hung',
    stories: 3,
    hasDormers: true,
  },
  'Court Hall': {
    wallColor: '#9b4e3c',
    trimColor: '#d8d1c2',
    roofColor: '#4b5463',
    roofStyle: 'gable',
    windowStyle: 'double_hung',
    stories: 4,
    hasDormers: true,
  },
  'Kay Hall': {
    wallColor: '#9b4e3c',
    trimColor: '#d8d1c2',
    roofColor: '#4b5463',
    roofStyle: 'gable',
    windowStyle: 'double_hung',
    stories: 4,
    hasDormers: true,
  },
  'Bauer Hall': {
    wallColor: '#9b4e3c',
    trimColor: '#d8d1c2',
    roofColor: '#4b5463',
    roofStyle: 'gable',
    windowStyle: 'double_hung',
    stories: 4,
    hasDormers: true,
  },

  // RPCC & Appel Commons catalog alignment
  'Robert Purcell Community Center': {
    wallColor: '#a35942',
    trimColor: '#ccc5b8',
    roofColor: '#4f3e36',
    roofStyle: 'modern_cantilever',
    windowStyle: 'modern_curtain',
    stories: 3,
  },
  'Appel Commons': {
    wallColor: '#a0503e',
    trimColor: '#e2dcd0',
    roofColor: '#4a5260',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    stories: 3,
  },
};

function makePaverTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8beae';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#d2c8b8', '#c2b7a6', '#cabfa9', '#b8ad9c'];
  for (let y = 0; y < 256; y += 16) {
    const off = ((y / 16) % 2) * 16;
    for (let x = -16; x < 256; x += 32) {
      ctx.fillStyle = tones[((x + y * 3) >>> 4) % tones.length];
      ctx.fillRect(x + off + 1, y + 1, 30, 14);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLlenrocStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b8375';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#9c9382', '#7e776a', '#a69c88', '#867e70', '#706a5f'];
  for (let y = 0; y < 256; y += 10) {
    let x = ((y / 10) % 2) * -14;
    let idx = y * 7;
    while (x < 256) {
      const bw = 22 + ((idx * 13) % 26);
      ctx.fillStyle = tones[idx % tones.length];
      ctx.fillRect(x + 1, y + 1, bw - 2, 8);
      x += bw;
      idx++;
    }
    ctx.fillStyle = 'rgba(226,220,208,0.28)';
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBrickTexture(baseHex = '#9e503d') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) {
    const off = ((y / 12) % 2) * 14;
    for (let x = -14; x < 256; x += 28) {
      const shade = ((x * 5 + y * 11) % 3) === 0 ? 'rgba(255,235,215,0.08)' : 'rgba(0,0,0,0.09)';
      ctx.fillStyle = shade;
      ctx.fillRect(x + off + 1, y + 1, 26, 10);
    }
    ctx.fillStyle = 'rgba(225,216,202,0.2)';
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFireLaneSignTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5f4f0';
  ctx.fillRect(0, 0, 128, 192);
  ctx.strokeStyle = '#c12026';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 116, 180);
  ctx.fillStyle = '#c12026';
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('NO', 64, 46);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PARKING', 64, 74);
  ctx.fillRect(18, 86, 92, 4);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('FIRE', 64, 118);
  ctx.fillText('LANE', 64, 146);
  ctx.fillRect(24, 160, 80, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMonumentSignTexture(title, subtitle = 'CORNELL UNIVERSITY') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#B31B1B';
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 174, 512, 18);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(title, 256, 88);
  ctx.fillStyle = '#d4cfc4';
  ctx.font = '600 20px sans-serif';
  ctx.fillText(subtitle, 256, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const { scene, getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_19_north_campus_central';

  // --- Shared Materials ---
  const stoneTex = makeLlenrocStoneTexture();
  stoneTex.repeat.set(3, 2);
  const llenrocMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9, metalness: 0.04 });

  const stoneTallTex = makeLlenrocStoneTexture();
  stoneTallTex.repeat.set(2, 5);
  const llenrocTowerMat = new THREE.MeshStandardMaterial({ map: stoneTallTex, roughness: 0.9, metalness: 0.04 });

  const brickTex = makeBrickTexture('#9e523e');
  brickTex.repeat.set(4, 2);
  const warmBrickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 });

  const paverTex = makePaverTexture();
  paverTex.repeat.set(16, 14);
  const paverMat = new THREE.MeshStandardMaterial({ map: paverTex, roughness: 0.9 });

  const concreteMat = new THREE.MeshStandardMaterial({ color: '#c8c3b8', roughness: 0.88 });
  const lightConcreteMat = new THREE.MeshStandardMaterial({ color: '#d8d3c8', roughness: 0.85 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#474a50', roughness: 0.92 });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: '#f0ede6', roughness: 0.72 });
  const darkBronzeMat = new THREE.MeshStandardMaterial({ color: '#38332f', roughness: 0.5, metalness: 0.55 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#22252a', roughness: 0.48, metalness: 0.7 });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#4d372a', roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#6e8da6',
    roughness: 0.16,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
  });
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: '#9db8cc',
    emissive: new THREE.Color('#ffdca0'),
    emissiveIntensity: 0.25,
    roughness: 0.2,
    metalness: 0.25,
  });
  const boulderMatA = new THREE.MeshStandardMaterial({ color: '#8f8a80', roughness: 0.94 });
  const boulderMatB = new THREE.MeshStandardMaterial({ color: '#7a756c', roughness: 0.96 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3b2d', roughness: 0.95 });
  const foliageA = new THREE.MeshStandardMaterial({ color: '#3f6b34', roughness: 0.88 });
  const foliageB = new THREE.MeshStandardMaterial({ color: '#4d7a3c', roughness: 0.86 });
  const foliageC = new THREE.MeshStandardMaterial({ color: '#345c2b', roughness: 0.9 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#3a622f', roughness: 0.9 });
  const carnelianMat = new THREE.MeshStandardMaterial({ color: '#B31B1B', roughness: 0.6 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: new THREE.Color('#ffd280'),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd285,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const yellowPaintMat = new THREE.MeshStandardMaterial({ color: '#e2bd40', roughness: 0.8 });

  // --- Helper: Terrain-conforming paved surface ---
  function addConformingPatch(cx, cz, w, d, segX, segZ, mat, yOffset = 0.08, rotY = 0) {
    const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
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

  // --- Helper: Grounded stone/concrete retaining wall segment (sunk 2.0m below terrain) ---
  function addRetainingWall(x1, z1, x2, z2, heightAbove = 1.05, thickness = 0.65, wallMat = llenrocMat, copingMat = lightConcreteMat) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const steps = Math.max(1, Math.ceil(len / 5.5));
    const yaw = -Math.atan2(dz, dx);
    const sink = 2.0;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const mx = x1 + dx * (t0 + t1) * 0.5;
      const mz = z1 + dz * (t0 + t1) * 0.5;
      const my = getHeight(mx, mz);
      const segLen = (len / steps) + 0.12;
      const totalH = heightAbove + sink;

      const body = new THREE.Mesh(new THREE.BoxGeometry(segLen, totalH, thickness), wallMat);
      body.position.set(mx, my + heightAbove - totalH * 0.5, mz);
      body.rotation.y = yaw;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.08, 0.14, thickness + 0.14), copingMat);
      cap.position.set(mx, my + heightAbove + 0.07, mz);
      cap.rotation.y = yaw;
      cap.castShadow = true;
      cap.receiveShadow = true;
      group.add(cap);
    }
  }

  // --- Helper: Sculpted North Campus glacial boulder (sunk into terrain) ---
  function addBoulder(x, z, rx, ry, rz, rotY = 0, altMat = false) {
    const y = getHeight(x, z);
    const geo = new THREE.DodecahedronGeometry(1, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 0.86 + 0.24 * Math.sin(vx * 3.1 + vy * 2.3 + vz * 4.2);
      pos.setXYZ(i, vx * rx * n, vy * ry * n, vz * rz * n);
    }
    geo.computeVertexNormals();
    const rock = new THREE.Mesh(geo, altMat ? boulderMatB : boulderMatA);
    rock.position.set(x, y + ry * 0.38, z);
    rock.rotation.set(0.15, rotY, -0.08);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  }

  // --- Helper: Multi-canopy deciduous campus shade tree (trunk sunk 1.6m) ---
  function addShadeTree(x, z, scale = 1.0, seed = 0) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = 3.8 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.34 * scale, trunkH + 1.6, 8),
      trunkMat
    );
    trunk.position.y = (trunkH - 1.6) * 0.5;
    trunk.castShadow = true;
    tree.add(trunk);

    const mats = [foliageA, foliageB, foliageC];
    const blobs = [
      [0, trunkH + 1.6 * scale, 0, 2.5 * scale, 1.9 * scale, 2.5 * scale],
      [1.4 * scale, trunkH + 1.0 * scale, 0.9 * scale, 1.8 * scale, 1.45 * scale, 1.8 * scale],
      [-1.3 * scale, trunkH + 1.2 * scale, -0.8 * scale, 1.9 * scale, 1.5 * scale, 1.7 * scale],
      [0.4 * scale, trunkH + 2.5 * scale, -0.6 * scale, 1.7 * scale, 1.35 * scale, 1.7 * scale],
      [-0.7 * scale, trunkH + 0.8 * scale, 1.3 * scale, 1.6 * scale, 1.3 * scale, 1.6 * scale],
    ];
    blobs.forEach(([bx, by, bz, sx, sy, sz], idx) => {
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1, 1),
        mats[(idx + seed) % mats.length]
      );
      crown.scale.set(sx, sy, sz);
      crown.position.set(bx, by, bz);
      crown.rotation.y = (seed + idx) * 1.1;
      crown.castShadow = true;
      crown.receiveShadow = true;
      tree.add(crown);
    });
    group.add(tree);
  }

  // --- Helper: Shrub cluster ---
  function addShrubRow(points) {
    for (const [x, z, r] of points) {
      const y = getHeight(x, z);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), shrubMat);
      bush.scale.set(1.25, 0.72, 1.15);
      bush.position.set(x, y + r * 0.32, z);
      bush.castShadow = true;
      bush.receiveShadow = true;
      group.add(bush);
    }
  }

  // --- Helper: 1970s North Campus modern square dark-bronze L-arm light pole (sv_pt3) ---
  function addModernLightPole(x, z, rotY = 0) {
    const y = getHeight(x, z);
    const pole = new THREE.Group();
    pole.position.set(x, y, z);
    pole.rotation.y = rotY;

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.8, 0.45), concreteMat);
    base.position.y = -0.7;
    pole.add(base);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.4, 0.16), darkBronzeMat);
    post.position.y = 2.2;
    post.castShadow = true;
    pole.add(post);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.15, 0.22), darkBronzeMat);
    arm.position.set(0.5, 4.35, 0);
    arm.castShadow = true;
    pole.add(arm);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.18), lampGlowMat);
    lens.position.set(0.7, 4.25, 0);
    pole.add(lens);

    group.add(pole);
  }

  // --- Helper: Traditional black Victorian Cornell lamppost (sv_pt1, sv_pt4) ---
  function addCampusLamppost(x, z) {
    const y = getHeight(x, z);
    const lp = new THREE.Group();
    lp.position.set(x, y, z);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 4.6, 8), ironMat);
    post.position.y = 1.6;
    post.castShadow = true;
    lp.add(post);

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.48, 6), lampGlowMat);
    lantern.position.y = 4.15;
    lp.add(lantern);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), warmHaloMat);
    halo.position.y = 4.15;
    halo.castShadow = false;
    halo.receiveShadow = false;
    lp.add(halo);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 6), ironMat);
    cap.position.y = 4.5;
    lp.add(cap);

    group.add(lp);
  }

  // --- Helper: Precast concrete plaza bench (sv_pt6) ---
  function addConcreteBench(x, z, rotY = 0, len = 2.6) {
    const y = getHeight(x, z);
    const b = new THREE.Group();
    b.position.set(x, y, z);
    b.rotation.y = rotY;

    const base = new THREE.Mesh(new THREE.BoxGeometry(len - 0.15, 1.9, 0.72), concreteMat);
    base.position.y = -0.5;
    base.castShadow = true;
    base.receiveShadow = true;
    b.add(base);

    const top = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.82), lightConcreteMat);
    top.position.y = 0.52;
    top.castShadow = true;
    top.receiveShadow = true;
    b.add(top);

    group.add(b);
  }

  // --- Helper: Campus Bike Rack ---
  function addBikeRack(x, z, rotY = 0, hoops = 5) {
    const y = getHeight(x, z);
    const rack = new THREE.Group();
    rack.position.set(x, y, z);
    rack.rotation.y = rotY;

    const pad = new THREE.Mesh(new THREE.BoxGeometry(hoops * 0.7 + 0.6, 1.6, 1.6), concreteMat);
    pad.position.y = -0.75;
    rack.add(pad);

    for (let i = 0; i < hoops; i++) {
      const ox = (i - (hoops - 1) * 0.5) * 0.68;
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.032, 6, 12, Math.PI), ironMat);
      hoop.position.set(ox, 0.35, 0);
      hoop.rotation.y = Math.PI / 2;
      rack.add(hoop);
    }
    group.add(rack);
  }

  // =========================================================================
  // 1. MARY DONLON HALL (564.3, -777.1) — Salmon-Tan Brick & Llenroc Stone Ends
  // =========================================================================
  {
    const donlonObj = scene?.getObjectByName('MaryDonlonHall');
    if (donlonObj) {
      const salmonBrickMat = new THREE.MeshStandardMaterial({
        map: makeBrickTexture('#bf866a'),
        roughness: 0.85,
      });
      const precastTrimMat = new THREE.MeshStandardMaterial({
        color: '#d4c9b4',
        roughness: 0.78,
      });
      donlonObj.traverse((child) => {
        if (!child.isMesh || !child.material) return;
        const c = child.material.color;
        if (!c) return;
        const hex = c.getHex();
        // Recolor northCampus.js dark red-brick wing masses (#8f3a2e / #a04736) to Street View warm salmon-tan brick
        if (hex === 0x8f3a2e || hex === 0xa04736 || (c.r > 0.16 && c.r < 0.45 && c.g < 0.12 && c.b < 0.10)) {
          child.material = salmonBrickMat;
        } else if (hex === 0xf8f9fa || hex === 0xffffff) {
          child.material = precastTrimMat;
        }
      });

      // Add authentic Street View Llenroc fieldstone end-walls & base plinths on all 3 Y-wings
      const wingAngles = [Math.PI / 6, Math.PI / 6 + (2 * Math.PI) / 3, Math.PI / 6 + (4 * Math.PI) / 3];
      for (const ang of wingAngles) {
        const endWrap = new THREE.Group();
        endWrap.rotation.y = ang;

        // Llenroc fieldstone end-wall cladding (matches sv_pt2_alt.png)
        const stoneEnd = new THREE.Mesh(new THREE.BoxGeometry(2.6, 23.4, 9.35), llenrocTowerMat);
        stoneEnd.position.set(22.3, 8.2, 0);
        stoneEnd.castShadow = true;
        stoneEnd.receiveShadow = true;
        endWrap.add(stoneEnd);

        // Stepped Llenroc stone base plinth wrapping the wing tip
        const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 9.95), llenrocMat);
        stoneBase.position.set(22.4, -0.6, 0);
        stoneBase.receiveShadow = true;
        endWrap.add(stoneBase);

        // Vertical recessed stair windows along the side of the stone end-wall
        for (let fl = 0; fl < 5; fl++) {
          const wy = 2.8 + fl * 3.15;
          for (const sz of [-4.72, 4.72]) {
            const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.85, 0.14), glassMat);
            win.position.set(21.7, wy, sz);
            endWrap.add(win);
          }
        }
        donlonObj.add(endWrap);
      }
    }

    // Low roadside concrete curb & "NO PARKING / FIRE LANE" sign along Donlon's NE drive (sv_pt2)
    addRetainingWall(594, -820, 600, -804, 0.08, 0.22, concreteMat, concreteMat);
    addRetainingWall(600, -804, 602, -786, 0.08, 0.22, concreteMat, concreteMat);

    // Red-and-white NO PARKING FIRE LANE sign (visible right in sv_pt2.png & sv_pt2_alt.png)
    const signX = 588.8;
    const signZ = -798.2;
    const signY = getHeight(signX, signZ);
    const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.4, 0.08), darkBronzeMat);
    signPost.position.set(signX, signY + 0.5, signZ);
    group.add(signPost);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.68, 0.04),
      new THREE.MeshStandardMaterial({ map: makeFireLaneSignTexture(), roughness: 0.45 })
    );
    signBoard.position.set(signX, signY + 1.85, signZ);
    signBoard.rotation.y = 2.6;
    group.add(signBoard);

    // Foundation shrubs & mature trees around Donlon's curved wings
    addShrubRow([
      [584, -794, 1.2], [586, -791, 1.0], [581, -797, 1.1],
      [576, -802, 0.9], [552, -760, 1.0], [572, -760, 1.1],
    ]);
    addShadeTree(596, -794, 1.15, 1);
    addShadeTree(599, -810, 0.95, 2);
    addShadeTree(556, -748, 1.05, 3);
    addBikeRack(558, -763, 0.1, 6);
    addConcreteBench(571, -764, 0.0, 2.4);
  }

  // =========================================================================
  // 2. CLARA DICKSON HALL (444.6, -752.7) & CKB QUAD (pt1, pt4, pt5)
  // =========================================================================
  {
    // Twin red-brick chimneys rising above Clara Dickson's north & east slate roofs (sv_pt1_alt, sv_pt5)
    const chimneyPositions = [
      [486, -736, 18.2],
      [474, -714, 18.2],
      [448, -781, 18.2],
      [458, -781, 18.2],
    ];
    for (const [cx, cz, ch] of chimneyPositions) {
      const cy = getHeight(cx, cz);
      const chim = new THREE.Mesh(new THREE.BoxGeometry(1.7, ch + 2.0, 1.25), warmBrickMat);
      chim.position.set(cx, cy + (ch - 2.0) * 0.5 + 3.2, cz);
      chim.castShadow = true;
      group.add(chim);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.25, 1.5), lightConcreteMat);
      cap.position.set(cx, cy + ch + 2.3, cz);
      group.add(cap);
    }

    // Low Llenroc stone retaining wall with concrete coping by Clara Dickson SW & E paths (sv_pt4)
    addRetainingWall(434, -685, 449, -683, 0.88, 0.62, llenrocMat, lightConcreteMat);
    addRetainingWall(498, -748, 509, -744, 0.72, 0.55, llenrocMat, lightConcreteMat);

    // Sweeping concrete pedestrian walkways across the Clara Dickson / CKB lawn (sv_pt1, sv_pt4)
    addConformingPatch(488, -720, 4.2, 62, 4, 24, concreteMat, 0.07, 0.35);
    addConformingPatch(456, -682, 48, 4.2, 20, 4, asphaltMat, 0.07, -0.06);
    // Yellow painted bicycle stencil marker on SW asphalt path (sv_pt4)
    const bikeMarkY = getHeight(440, -681);
    const bikeMark = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.8), yellowPaintMat);
    bikeMark.rotation.x = -Math.PI / 2;
    bikeMark.position.set(440, bikeMarkY + 0.11, -681);
    group.add(bikeMark);

    // Traditional black Victorian Cornell lampposts along Dickson & CKB paths (sv_pt1, sv_pt4)
    addCampusLamppost(446, -677);
    addCampusLamppost(496, -716);
    addCampusLamppost(510, -700);
    addCampusLamppost(505, -740);

    // Mature shade trees framing the Clara Dickson / CKB green (sv_pt1, sv_pt1_alt, sv_pt4, sv_pt5)
    addShadeTree(503, -724, 1.3, 1);
    addShadeTree(494, -708, 1.05, 2);
    addShadeTree(482, -702, 0.85, 3);
    addShadeTree(468, -692, 1.0, 4);
    addShadeTree(456, -674, 0.95, 5);
    addShadeTree(482, -792, 1.2, 6);
    addShadeTree(466, -804, 1.05, 7);
    addShadeTree(498, -812, 1.15, 8);
    addShrubRow([
      [440, -688, 0.85], [444, -687, 0.95], [448, -687, 0.8],
      [505, -731, 0.75], [509, -718, 0.85],
    ]);
  }

  // =========================================================================
  // 3. HIGH RISE 5, LOW RISES 6-7, HILC & RPCC BRICK-PAVER PLAZA (pt3, pt5)
  // =========================================================================
  {
    // High Rise 5 (641.9, -903.8) — Signature dark-wood/steel slatted entrance pergola (sv_pt3 bottom right)
    const pergX = 661.8;
    const pergZ = -894.5;
    const pergY = getHeight(pergX, pergZ);
    const pergola = new THREE.Group();
    pergola.position.set(pergX, pergY, pergZ);
    pergola.rotation.y = -0.35;

    // Concrete entry apron beneath pergola (sunk 2m)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 4.4), concreteMat);
    pad.position.y = -1.0;
    pad.receiveShadow = true;
    pergola.add(pad);

    // 6 heavy timber/bronze pergola posts
    for (const px of [-2.8, 0, 2.8]) {
      for (const pz of [-1.5, 1.5]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, 0.24), timberMat);
        post.position.set(px, 1.5, pz);
        post.castShadow = true;
        pergola.add(post);
      }
    }
    // Longitudinal pergola beams
    for (const pz of [-1.5, 1.5]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.28, 0.24), timberMat);
      beam.position.set(0, 3.6, pz);
      beam.castShadow = true;
      pergola.add(beam);
    }
    // Slatted cross-rafters
    for (let rx = -3.0; rx <= 3.0; rx += 0.6) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 3.8), timberMat);
      rafter.position.set(rx, 3.85, 0);
      rafter.castShadow = true;
      pergola.add(rafter);
    }
    group.add(pergola);

    // High Rise 5 & George Jameson Hall rooftop panoramic glass Skylounges
    const highRises = [
      { x: 641.9, z: -903.8, h: 26.2, w: 22, d: 20 }, // High Rise 5
      { x: 524.7, z: -853.0, h: 22.4, w: 21, d: 21 }, // George Jameson Hall
    ];
    for (const hr of highRises) {
      const hy = getHeight(hr.x, hr.z);
      const sky = new THREE.Group();
      sky.position.set(hr.x, hy + hr.h, hr.z);
      const glassCrown = new THREE.Mesh(new THREE.BoxGeometry(hr.w, 3.1, hr.d), warmGlassMat);
      glassCrown.position.y = 1.55;
      sky.add(glassCrown);
      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(hr.w + 1.4, 0.55, hr.d + 1.4), darkBronzeMat);
      roofCap.position.y = 3.35;
      roofCap.castShadow = true;
      sky.add(roofCap);
      group.add(sky);
    }

    // Sweeping buff interlocking brick-paver plaza between RPCC, High Rise 5, HILC & Low Rises (sv_pt3)
    addConformingPatch(668, -876, 42, 34, 16, 14, paverMat, 0.08, -0.15);
    addConformingPatch(634, -878, 34, 14, 12, 6, paverMat, 0.08, 0.05);
    addConformingPatch(688, -898, 28, 12, 10, 6, paverMat, 0.08, 0.35);

    // Raised landscaped central plaza mound with stepped concrete seat-walls, boulders & trees (sv_pt3 center)
    const moundX = 668.5;
    const moundZ = -872.0;
    const moundY = getHeight(moundX, moundZ);
    const moundGeo = new THREE.CylinderGeometry(5.8, 7.8, 2.2, 14);
    const moundMat = new THREE.MeshStandardMaterial({ color: '#8e8473', roughness: 0.95 });
    const mound = new THREE.Mesh(moundGeo, moundMat);
    mound.position.set(moundX, moundY - 0.15, moundZ);
    mound.receiveShadow = true;
    group.add(mound);

    // Stepped light-gray precast concrete seat-wall blocks ringing the plaza mound (sv_pt3)
    const seatBlocks = [
      [663.5, -876.5, 0.35],
      [666.8, -877.8, 0.15],
      [670.2, -877.9, -0.1],
      [673.4, -876.6, -0.45],
      [675.2, -873.8, -1.1],
    ];
    for (const [sx, sz, srot] of seatBlocks) {
      addConcreteBench(sx, sz, srot, 2.8);
    }

    // Multi-trunk ornamental trees & North Campus boulders on the plaza mound
    addShadeTree(667.5, -871.5, 0.95, 2);
    addShadeTree(671.5, -870.0, 0.85, 5);
    addShadeTree(652.0, -876.5, 1.15, 3);
    addBoulder(665.2, -873.8, 1.1, 0.7, 0.9, 0.4, false);
    addBoulder(669.5, -873.2, 0.85, 0.55, 0.75, 1.8, true);
    addBoulder(672.2, -874.2, 0.7, 0.48, 0.65, 2.6, false);

    // 1970s North Campus modern dark-bronze L-arm pedestrian light poles (sv_pt3 left & right)
    addModernLightPole(675.0, -864.0, -0.8);
    addModernLightPole(660.0, -885.5, 2.3);
    addModernLightPole(645.0, -874.0, 1.2);
    addModernLightPole(676.0, -892.0, -2.1);

    // RPCC (585.2, -879.0) — Warm reddish-orange brick upgrade + cantilevered concrete band & plaza tables
    const rpccObj = scene?.getObjectByName('RPCC');
    if (rpccObj) {
      const rpccBrickMat = new THREE.MeshStandardMaterial({
        map: makeBrickTexture('#a35942'),
        roughness: 0.86,
      });
      rpccObj.traverse((child) => {
        if (!child.isMesh || !child.material || !child.material.color) return;
        const c = child.material.color;
        const hex = c.getHex();
        if (hex === 0x8f3a2e || hex === 0xa04736 || (c.r > 0.16 && c.r < 0.45 && c.g < 0.12 && c.b < 0.10)) {
          child.material = rpccBrickMat;
        }
      });

      // Cantilevered exposed-concrete 3rd-floor fascia band (signature HOK RPCC detail)
      const cantBand = new THREE.Mesh(new THREE.BoxGeometry(31.8, 1.4, 20.4), concreteMat);
      cantBand.position.set(0, 9.6, -1.0);
      cantBand.castShadow = true;
      rpccObj.add(cantBand);
    }

    // RPCC outdoor dining tables, bike racks & monument sign
    const rpccSignX = 612.0;
    const rpccSignZ = -870.0;
    const rpccSignY = getHeight(rpccSignX, rpccSignZ);
    const rpccBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 0.85), llenrocMat);
    rpccBase.position.set(rpccSignX, rpccSignY - 0.5, rpccSignZ);
    rpccBase.rotation.y = 0.4;
    group.add(rpccBase);
    const rpccPanel = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 1.45, 0.22),
      new THREE.MeshStandardMaterial({ map: makeMonumentSignTexture('ROBERT PURCELL', 'COMMUNITY CENTER (RPCC)'), roughness: 0.4 })
    );
    rpccPanel.position.set(rpccSignX, rpccSignY + 1.25, rpccSignZ);
    rpccPanel.rotation.y = 0.4;
    group.add(rpccPanel);

    addBikeRack(618, -880, 0.2, 6);
    addConcreteBench(616, -874, 0.3, 2.6);
    addConcreteBench(624, -872, -0.2, 2.6);
  }

  // =========================================================================
  // 4. MEWS HALL COURTYARD ROTUNDA & APPEL COMMONS PLAZA (pt6)
  // =========================================================================
  {
    // Curved 1-story red-brick courtyard rotunda/terrace pavilion with dark rooftop railing (sv_pt6 right!)
    const rotX = 668.5;
    const rotZ = -742.5;
    const rotY = getHeight(rotX, rotZ);
    const rotunda = new THREE.Group();
    rotunda.position.set(rotX, rotY, rotZ);

    // Sunk cylindrical brick drum (radius 7.2m, 4.0m above ground + 2.5m sunk)
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 6.5, 24), warmBrickMat);
    drum.position.y = 0.75;
    drum.castShadow = true;
    drum.receiveShadow = true;
    rotunda.add(drum);

    // Light precast concrete terrace roof slab & coping
    const terraceRoof = new THREE.Mesh(new THREE.CylinderGeometry(7.35, 7.35, 0.32, 24), lightConcreteMat);
    terraceRoof.position.y = 4.1;
    terraceRoof.receiveShadow = true;
    rotunda.add(terraceRoof);

    // Curved dark charcoal metal picket railing around the rooftop terrace (sv_pt6)
    const topRail = new THREE.Mesh(new THREE.TorusGeometry(7.05, 0.045, 6, 32), ironMat);
    topRail.rotation.x = Math.PI / 2;
    topRail.position.y = 5.25;
    rotunda.add(topRail);
    const midRail = new THREE.Mesh(new THREE.TorusGeometry(7.05, 0.035, 6, 32), ironMat);
    midRail.rotation.x = Math.PI / 2;
    midRail.position.y = 4.35;
    rotunda.add(midRail);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 5), ironMat);
      picket.position.set(Math.cos(a) * 7.05, 4.75, Math.sin(a) * 7.05);
      rotunda.add(picket);
    }

    // Tall gray-framed glass windows/doors with white precast stone lintels & sill panels around the curve
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const winGrp = new THREE.Group();
      winGrp.rotation.y = -a;

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 1.75), darkBronzeMat);
      frame.position.set(7.22, 1.55, 0);
      winGrp.add(frame);

      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 1.48), warmGlassMat);
      pane.position.set(7.24, 1.55, 0);
      winGrp.add(pane);

      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 1.95), lightConcreteMat);
      lintel.position.set(7.25, 3.02, 0);
      winGrp.add(lintel);

      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, 1.85), lightConcreteMat);
      sill.position.set(7.23, 0.28, 0);
      winGrp.add(sill);

      rotunda.add(winGrp);
    }
    group.add(rotunda);

    // Curved light-concrete sidewalk apron & precast concrete bench in Mews courtyard (sv_pt6)
    addConformingPatch(656, -748, 20, 16, 8, 8, lightConcreteMat, 0.07, 0.4);
    addConcreteBench(654.5, -744.5, 0.55, 2.6);
    addConcreteBench(650.0, -738.0, 0.1, 2.4);

    // Appel Commons (685.0, -621.0) — Outdoor dining terrace, limestone retaining walls & monument sign
    addConformingPatch(685, -600, 26, 12, 8, 6, lightConcreteMat, 0.08, 0);
    addRetainingWall(668, -595, 702, -595, 0.75, 0.6, llenrocMat, lightConcreteMat);

    // Outdoor dining tables with Cornell red umbrellas on Appel terrace
    const appelTables = [
      [675, -601], [681, -601], [691, -601], [697, -601],
    ];
    for (const [tx, tz] of appelTables) {
      const ty = getHeight(tx, tz);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.6, 8), ironMat);
      ped.position.set(tx, ty + 0.1, tz);
      group.add(ped);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 12), lightConcreteMat);
      top.position.set(tx, ty + 0.85, tz);
      top.castShadow = true;
      group.add(top);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.3, 6), ironMat);
      pole.position.set(tx, ty + 1.8, tz);
      group.add(pole);
      const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.55, 8), carnelianMat);
      umbrella.position.set(tx, ty + 2.85, tz);
      umbrella.castShadow = true;
      group.add(umbrella);
    }

    addBikeRack(671, -603, 0, 6);
    addShadeTree(664, -606, 1.05, 1);
    addShadeTree(708, -608, 1.1, 4);
    addCampusLamppost(678, -594);
    addCampusLamppost(692, -594);
  }

  // =========================================================================
  // 5. NORTH CAMPUS ROAD TURNAROUND, CROSSWALK & SIGNATURE BOULDERS (pt5)
  // =========================================================================
  {
    // White zebra crosswalk stripes across North Campus turnaround road (sv_pt5 center)
    for (let i = -3; i <= 3; i++) {
      const cx = 496 + i * 1.15;
      const cz = -828;
      const cy = getHeight(cx, cz);
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.6), whiteTrimMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(cx, cy + 0.1, cz);
      group.add(stripe);
    }

    // Low roadside concrete curbs bordering the turnaround lawn (sv_pt5)
    addRetainingWall(478, -818, 496, -824, 0.08, 0.22, concreteMat, concreteMat);
    addRetainingWall(496, -824, 514, -818, 0.08, 0.22, concreteMat, concreteMat);

    // Iconic North Campus glacial boulders scattered at lawn junctions
    const boulderClusters = [
      // Donlon / Dickson lawn corner
      [524, -772, 1.45, 0.95, 1.2, 0.3, false],
      [526.2, -770.5, 0.9, 0.65, 0.85, 1.5, true],
      [522.4, -774.0, 0.75, 0.5, 0.7, 2.2, false],
      // Jameson / turnaround lawn
      [505, -834, 1.35, 0.88, 1.15, 0.8, true],
      [507.2, -832.8, 0.82, 0.55, 0.75, 2.1, false],
      // Appel / Mews lawn edge
      [660, -648, 1.5, 0.92, 1.25, 1.1, false],
      [662.5, -646.5, 0.95, 0.62, 0.85, 0.2, true],
      // Low Rise 6 / High Rise 5 lawn corner
      [662, -912, 1.3, 0.85, 1.1, 1.9, true],
      [664.2, -910.6, 0.8, 0.52, 0.75, 0.5, false],
    ];
    for (const [bx, bz, rx, ry, rz, rot, alt] of boulderClusters) {
      addBoulder(bx, bz, rx, ry, rz, rot, alt);
    }

    // Additional mature North Campus trees along Jameson / Donlon / turnaround (sv_pt5)
    addShadeTree(488, -810, 1.25, 2);
    addShadeTree(494, -844, 1.05, 5);
    addShadeTree(512, -832, 0.95, 7);
    addShadeTree(518, -796, 1.15, 3);
    addCampusLamppost(486, -821);
    addCampusLamppost(508, -826);
  }

  // Warm lantern orb & concentric halos under the High Rise 5 / RPCC plaza pergola
  // (kept outside the RPCC group so its color-threshold re-skinning cannot touch them)
  {
    const orbY = getHeight(662, -894) + 3.4;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampGlowMat);
    orb.position.set(662, orbY, -894);
    group.add(orb);
    for (const r of [1.35, 2.4]) {
      const halo = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), warmHaloMat);
      halo.position.set(662, orbY, -894);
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
        lampGlowMat.emissiveIntensity += (glowTarget - lampGlowMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
