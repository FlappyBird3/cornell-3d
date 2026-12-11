import * as THREE from 'three';

// Visual-diff overrides verified from 6-angle Google Street View at 79 Ridgewood Rd
// (lat 42.455148, lon -76.489448 -> local x=-398.3, z=-795.8).
export const BUILDING_OVERRIDES = {
  'Phi Delta Theta Fraternity': {
    wallColor: '#dcd7cc',
    trimColor: '#f2efe8',
    roofColor: '#3f444c',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: false,
    stories: 3,
  },
  'Alpha Xi Delta Sorority': {
    wallColor: '#9c4b3f',
    trimColor: '#f2efe8',
    roofColor: '#434850',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: true,
    stories: 3,
  },
};

function makeAsphaltLotTexture() {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Weathered mid-dark gray asphalt base
  ctx.fillStyle = '#4a4e54';
  ctx.fillRect(0, 0, W, H);

  // Subtle aggregate grain & tire-wear blotches
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % W;
    const y = (i * 137 + Math.floor(i / 7) * 19) % H;
    const v = 64 + ((i * 29) % 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(28,30,34,0.35)';
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 10; k++) {
    ctx.beginPath();
    ctx.moveTo((k * 57) % W, (k * 91) % H);
    ctx.lineTo(((k * 57) + 65) % W, ((k * 91) + 42) % H);
    ctx.stroke();
  }

  // Painted white parking stall lines along north edge (top of UV) & west edge
  ctx.fillStyle = 'rgba(235, 238, 240, 0.82)';
  // Horizontal edge line along north bay
  ctx.fillRect(48, 128, W - 96, 5);
  // North stall dividers
  for (let x = 68; x <= W - 68; x += 62) {
    ctx.fillRect(x, 12, 5, 118);
  }
  // West bay stall dividers
  for (let y = 180; y <= H - 64; y += 64) {
    ctx.fillRect(14, y, 108, 5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cfccc3';
  ctx.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 600; i++) {
    const x = (i * 41) % 128;
    const y = (i * 97) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(x, y, 3, 3);
  }
  // Expansion joint seams every ~1.5m
  ctx.fillStyle = 'rgba(72, 70, 66, 0.55)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 128, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFieldstoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7e7a72';
  ctx.fillRect(0, 0, 256, 128);
  const tones = ['#8b8579', '#757168', '#989184', '#6d6961', '#a09888'];
  for (let row = 0; row < 8; row++) {
    let x = (row % 2) * -14;
    let idx = row * 5;
    while (x < 256) {
      const w = 22 + ((idx * 17) % 24);
      ctx.fillStyle = tones[idx % tones.length];
      ctx.fillRect(x + 1, row * 16 + 1, w - 2, 14);
      x += w;
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRegulatorySignTex(title, sub, bg = '#f4f4f0', headerBg = '#b52323', headerText = '#ffffff', bodyText = '#1b1d20') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#2a2d32';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 304);
  ctx.fillStyle = headerBg;
  ctx.fillRect(16, 16, 224, 96);
  ctx.fillStyle = headerText;
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 76);
  ctx.fillStyle = bodyText;
  ctx.font = 'bold 28px sans-serif';
  sub.forEach((line, i) => {
    ctx.fillText(line, 128, 165 + i * 44);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const { getHeight, nightLights } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_013';

  // Shared materials
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4d3b2c', roughness: 0.94 });
  const darkBarkMat = new THREE.MeshStandardMaterial({ color: '#3b2e23', roughness: 0.95 });
  const poleWoodMat = new THREE.MeshStandardMaterial({ color: '#8a7d6d', roughness: 0.92 });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#3a291e', roughness: 0.96 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#b4b0a7', roughness: 0.88 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#cbc8be', roughness: 0.86 });
  const fieldstoneMat = new THREE.MeshStandardMaterial({ map: makeFieldstoneTexture(), roughness: 0.9 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#d7d1c3', roughness: 0.82 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1f2228', roughness: 0.48, metalness: 0.68 });
  const yellowGuardMat = new THREE.MeshStandardMaterial({ color: '#e6c229', roughness: 0.55 });
  const wireMat = new THREE.MeshBasicMaterial({ color: '#1b1d20' });
  const brickBaseMat = new THREE.MeshStandardMaterial({ color: '#8b4338', roughness: 0.9 });
  const stuccoBaseMat = new THREE.MeshStandardMaterial({ color: '#d4cfc3', roughness: 0.88 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: new THREE.Color('#ffcf78'),
    emissiveIntensity: 1.3,
    roughness: 0.25,
  });

  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#3d6b2c', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#4c7c32', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#2f5824', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#5c8c3a', roughness: 0.83 }),
  ];
  const copperBeechMats = [
    new THREE.MeshStandardMaterial({ color: '#562934', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#6b3542', roughness: 0.85 }),
  ];
  const pineMat = new THREE.MeshStandardMaterial({ color: '#244225', roughness: 0.9 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#365f28', roughness: 0.88 });

  // Helper: realistic multi-branch deciduous tree with flared roots & layered canopy
  function addMatureTree(x, z, height = 15.5, crownR = 5.4, seed = 1, palette = leafMats) {
    const y = getHeight(x, z);
    const tg = new THREE.Group();
    tg.position.set(x, y - 0.6, z);

    const trunkH = height * 0.48;
    const baseR = 0.26 + height * 0.018;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(baseR * 0.62, baseR * 1.35, trunkH + 1.2, 8),
      seed % 2 === 0 ? barkMat : darkBarkMat
    );
    trunk.position.y = (trunkH + 1.2) * 0.5 - 0.5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tg.add(trunk);

    // 3 primary forked limbs
    for (let b = 0; b < 3; b++) {
      const ang = (b * 2.094) + seed * 0.7;
      const limbLen = height * 0.28;
      const limb = new THREE.Mesh(
        new THREE.CylinderGeometry(baseR * 0.24, baseR * 0.48, limbLen, 6),
        barkMat
      );
      limb.position.set(
        Math.cos(ang) * limbLen * 0.28,
        trunkH * 0.88 + limbLen * 0.36,
        Math.sin(ang) * limbLen * 0.28
      );
      limb.rotation.z = -Math.cos(ang) * 0.52;
      limb.rotation.x = Math.sin(ang) * 0.52;
      limb.castShadow = true;
      tg.add(limb);
    }

    // Layered multi-cluster canopy
    const clusters = [
      [0, height * 0.74, 0, crownR * 0.82, 0.78],
      [crownR * 0.48, height * 0.66, crownR * 0.28, crownR * 0.66, 0.72],
      [-crownR * 0.45, height * 0.68, crownR * 0.34, crownR * 0.64, 0.74],
      [crownR * 0.12, height * 0.65, -crownR * 0.48, crownR * 0.66, 0.72],
      [-crownR * 0.32, height * 0.78, -crownR * 0.24, crownR * 0.56, 0.7],
      [crownR * 0.26, height * 0.82, crownR * 0.14, crownR * 0.52, 0.68],
    ];
    clusters.forEach(([ox, oy, oz, r, sy], idx) => {
      const rot = seed * 1.3 + idx * 0.9;
      const rx = ox * Math.cos(rot) - oz * Math.sin(rot);
      const rz = ox * Math.sin(rot) + oz * Math.cos(rot);
      const blob = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        palette[(seed + idx) % palette.length]
      );
      blob.scale.set(1.08, sy, 1.04);
      blob.position.set(rx, oy, rz);
      blob.castShadow = true;
      blob.receiveShadow = true;
      tg.add(blob);
    });
    group.add(tg);
  }

  // Helper: tall Eastern White Pine
  function addWhitePine(x, z, height = 19, radius = 3.8) {
    const y = getHeight(x, z);
    const pg = new THREE.Group();
    pg.position.set(x, y - 0.8, z);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.38, height * 0.85, 7),
      darkBarkMat
    );
    trunk.position.y = height * 0.42;
    trunk.castShadow = true;
    pg.add(trunk);

    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const r = radius * (1.0 - t * 0.62);
      const h = height * 0.24;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), pineMat);
      cone.position.y = height * (0.42 + t * 0.48);
      cone.castShadow = true;
      cone.receiveShadow = true;
      pg.add(cone);
    }
    group.add(pg);
  }

  // Helper: shrub / sapling cluster
  function addShrubCluster(x, z, count = 4, spread = 2.4, scale = 1.0) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + x * 0.3;
      const d = (i === 0) ? 0 : spread * (0.45 + ((i * 37) % 10) * 0.05);
      const sx = x + Math.cos(a) * d;
      const sz = z + Math.sin(a) * d;
      const sy = getHeight(sx, sz);
      const r = (0.85 + ((i * 19) % 7) * 0.14) * scale;
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        i % 2 === 0 ? shrubMat : leafMats[i % leafMats.length]
      );
      m.scale.set(1.15, 0.78, 1.1);
      m.position.set(sx, sy + r * 0.45 - 0.15, sz);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // Helper: realistic parked car aligned to terrain slope
  function addParkedCar(x, z, yaw, bodyColor, isSUV = false) {
    const y = getHeight(x, z);
    const car = new THREE.Group();
    car.position.set(x, y + 0.24, z);
    car.rotation.y = yaw;

    // Sample terrain pitch along car length so wheels sit flush
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const hF = getHeight(x + fwdX * 1.8, z + fwdZ * 1.8);
    const hB = getHeight(x - fwdX * 1.8, z - fwdZ * 1.8);
    car.rotation.x = -Math.atan2(hF - hB, 3.6);

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#1f2b38', roughness: 0.12, metalness: 0.65 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
    const headMat = new THREE.MeshStandardMaterial({ color: '#f3f1e6', roughness: 0.25 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#a81e1e', roughness: 0.3 });

    const len = isSUV ? 4.55 : 4.35;
    const wid = isSUV ? 1.88 : 1.78;
    const bodyH = isSUV ? 0.82 : 0.64;

    const lower = new THREE.Mesh(new THREE.BoxGeometry(wid, bodyH, len), bodyMat);
    lower.position.y = 0.34 + bodyH * 0.5;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    const cabLen = isSUV ? len * 0.68 : len * 0.52;
    const cabH = isSUV ? 0.66 : 0.52;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, cabH, cabLen), bodyMat);
    cab.position.set(0, 0.34 + bodyH + cabH * 0.46, isSUV ? -0.18 : -0.15);
    cab.castShadow = true;
    car.add(cab);

    const win = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, cabH * 0.72, cabLen * 0.86), glassMat);
    win.position.copy(cab.position);
    car.add(win);

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    [[-wid * 0.48, 1.35], [wid * 0.48, 1.35], [-wid * 0.48, -1.35], [wid * 0.48, -1.35]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.34, wz);
      car.add(w);
    });

    // Headlights & taillights
    [-0.58, 0.58].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), headMat);
      hl.position.set(lx, 0.72, len * 0.5 + 0.01);
      car.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.06), tailMat);
      tl.position.set(lx, 0.74, -len * 0.5 - 0.01);
      car.add(tl);
    });

    group.add(car);
  }

  // 1. TERRAIN-CONFORMING SHARED ASPHALT PARKING LOT (x=-411..-372, z=-805..-783)
  // Matches Street View 240° & 300° wide paved lot with white stall lines & concrete wheel stops
  {
    const lotW = 39;
    const lotD = 22;
    const lotCX = -391.5;
    const lotCZ = -794.0;
    const lotGeo = new THREE.PlaneGeometry(lotW, lotD, 20, 12);
    lotGeo.rotateX(-Math.PI / 2);
    const pos = lotGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + lotCX;
      const wz = pos.getZ(i) + lotCZ;
      pos.setXYZ(i, wx, getHeight(wx, wz) + 0.24, wz);
    }
    lotGeo.computeVertexNormals();
    const lotMat = new THREE.MeshStandardMaterial({
      map: makeAsphaltLotTexture(),
      roughness: 0.91,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const lotMesh = new THREE.Mesh(lotGeo, lotMat);
    lotMesh.receiveShadow = true;
    group.add(lotMesh);

    // Concrete wheel stops along north parking stalls
    for (let sx = -404; sx <= -380; sx += 4.8) {
      const sz = -803.6;
      const sy = getHeight(sx, sz);
      const stop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.24), curbMat);
      stop.position.set(sx, sy + 0.28, sz);
      stop.castShadow = true;
      stop.receiveShadow = true;
      group.add(stop);
    }
  }

  // 2. RIDGEWOOD ROAD EAST CONCRETE SIDEWALK & GRANITE CURB (SV 0°, 60°, 120°, 180°)
  {
    const swPts = [
      [-357.8, -774.5],
      [-359.8, -780.0],
      [-361.2, -786.2],
      [-362.5, -792.6],
      [-363.9, -800.8],
      [-364.7, -809.8],
      [-364.9, -819.0],
      [-365.0, -828.5],
    ];
    const swTex = makeSidewalkTexture();
    const swMat = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.85 });

    for (let i = 0; i < swPts.length - 1; i++) {
      const [x0, z0] = swPts[i];
      const [x1, z1] = swPts[i + 1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const my = getHeight(mx, mz);
      const yaw = Math.atan2(dx, dz);
      const pitch = -Math.atan2(getHeight(x1, z1) - getHeight(x0, z0), segLen);

      // Concrete sidewalk slab (sunk 0.45m so outer edge never floats on slope)
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.65, segLen + 0.25), swMat);
      slab.position.set(mx, my - 0.16, mz);
      slab.rotation.set(pitch, yaw, 0, 'YXZ');
      slab.receiveShadow = true;
      group.add(slab);

      // Granite curb along the road-facing (west) side of the sidewalk
      const nx = -dz / segLen;
      const nz = dx / segLen;
      const cx = mx - nx * 0.92;
      const cz = mz - nz * 0.92;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, segLen + 0.25), curbMat);
      curb.position.set(cx, getHeight(cx, cz) - 0.13, cz);
      curb.rotation.set(pitch, yaw, 0, 'YXZ');
      curb.castShadow = true;
      curb.receiveShadow = true;
      group.add(curb);
    }
  }

  // 3. NORTH & SOUTH MULCH ENTRANCE ISLANDS WITH CURBS + UTILITY POLE & OVERHEAD WIRES (SV 0°, 180°, 240°, 300°)
  {
    // North mulch bed & curved curb at (-375, -806.5)
    const nmX = -375.5;
    const nmZ = -806.8;
    const nmY = getHeight(nmX, nmZ);
    const northMulch = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.0, 0.9, 14), mulchMat);
    northMulch.scale.set(1.25, 1, 0.72);
    northMulch.position.set(nmX, nmY - 0.28, nmZ);
    northMulch.receiveShadow = true;
    group.add(northMulch);

    const northCurb = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.14, 6, 18, Math.PI * 1.15), curbMat);
    northCurb.rotation.x = Math.PI / 2;
    northCurb.rotation.z = -0.2;
    northCurb.scale.set(1.22, 0.72, 1);
    northCurb.position.set(nmX, nmY + 0.14, nmZ);
    group.add(northCurb);

    // South wooded/mulched traffic island at (-372.5, -786.5) between Ridgewood Rd & parking lot
    const smX = -372.8;
    const smZ = -786.2;
    const smY = getHeight(smX, smZ);
    const southMulch = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 1.0, 14), mulchMat);
    southMulch.scale.set(0.95, 1, 1.45);
    southMulch.position.set(smX, smY - 0.32, smZ);
    southMulch.receiveShadow = true;
    group.add(southMulch);

    // Low stone/concrete border curb around south island
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2;
      const bx = smX + Math.cos(ang) * 3.5;
      const bz = smZ + Math.sin(ang) * 5.2;
      const stone = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.32), curbMat);
      stone.position.set(bx, getHeight(bx, bz) - 0.04, bz);
      stone.rotation.y = -ang + Math.PI / 2;
      group.add(stone);
    }

    // Wooden utility pole on north mulch island (prominent in SV 0° & 300°)
    const pole1X = -374.0;
    const pole1Z = -806.2;
    const pole1Y = getHeight(pole1X, pole1Z);
    const pole1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 11.8, 8), poleWoodMat);
    pole1.position.set(pole1X, pole1Y + 5.1, pole1Z);
    pole1.castShadow = true;
    group.add(pole1);

    const xarm1 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.14), poleWoodMat);
    xarm1.position.set(pole1X, pole1Y + 10.3, pole1Z);
    group.add(xarm1);

    // Streetlight bracket arm + warm lantern on pole 1
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.2, 6), ironMat);
    lampArm.rotation.z = Math.PI / 2 - 0.18;
    lampArm.position.set(pole1X + 1.05, pole1Y + 8.6, pole1Z);
    group.add(lampArm);

    const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.28), ironMat);
    lampHead.position.set(pole1X + 2.05, pole1Y + 8.75, pole1Z);
    group.add(lampHead);

    const lampBulb = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.22), lampGlowMat);
    lampBulb.position.set(pole1X + 2.05, pole1Y + 8.63, pole1Z);
    group.add(lampBulb);
    if (nightLights) nightLights.push(lampBulb);

    // Yellow guy-wire guard anchored west of pole 1 (visible in SV 240° & 300°)
    const guyBaseX = -376.8;
    const guyBaseZ = -805.2;
    const guyBaseY = getHeight(guyBaseX, guyBaseZ);
    const guyGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.3, 6), yellowGuardMat);
    guyGuard.position.set(guyBaseX + 0.35, guyBaseY + 1.05, guyBaseZ - 0.12);
    guyGuard.rotation.z = -0.34;
    group.add(guyGuard);

    // Second utility pole south along Ridgewood Rd to support overhead catenary wires
    const pole2X = -367.2;
    const pole2Z = -776.8;
    const pole2Y = getHeight(pole2X, pole2Z);
    const pole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 11.8, 8), poleWoodMat);
    pole2.position.set(pole2X, pole2Y + 5.1, pole2Z);
    pole2.castShadow = true;
    group.add(pole2);

    // Overhead power lines spanning between pole 1 and pole 2
    [-0.55, 0.55].forEach((offX) => {
      const p0 = new THREE.Vector3(pole1X + offX, pole1Y + 10.25, pole1Z);
      const pMid = new THREE.Vector3(
        (pole1X + pole2X) * 0.5 + offX,
        (pole1Y + pole2Y) * 0.5 + 9.45,
        (pole1Z + pole2Z) * 0.5
      );
      const p1 = new THREE.Vector3(pole2X + offX, pole2Y + 10.25, pole2Z);
      const curve = new THREE.QuadraticBezierCurve3(p0, pMid, p1);
      const wireGeo = new THREE.TubeGeometry(curve, 14, 0.024, 4, false);
      group.add(new THREE.Mesh(wireGeo, wireMat));
    });
  }

  // 4. EAST LAWN FIELDSTONE RETAINING WALL ACROSS RIDGEWOOD RD (SV 60° & 120°)
  {
    const wallPts = [
      [-352.0, -807.0],
      [-350.5, -799.5],
      [-349.5, -792.0],
    ];
    for (let i = 0; i < wallPts.length - 1; i++) {
      const [x0, z0] = wallPts[i];
      const [x1, z1] = wallPts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const my = getHeight(mx, mz);
      const yaw = Math.atan2(x1 - x0, z1 - z0);

      // Sunk 1.8m into the east bank so nothing floats
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.85, len + 0.3), fieldstoneMat);
      wall.position.set(mx, my - 0.35, mz);
      wall.rotation.y = yaw;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, len + 0.35), limestoneMat);
      cap.position.set(mx, my + 1.12, mz);
      cap.rotation.y = yaw;
      cap.castShadow = true;
      group.add(cap);
    }
  }

  // 5. BESPOKE BUILDING MASSING: ALPHA XI DELTA & PHI DELTA THETA ENTRY ARCHITECTURE
  {
    // Alpha Xi Delta Sorority (c = -413.9, -822.4): south/east foundation podium, walkway, entry steps & hedges
    const axdX = -415.8;
    const axdZ = -810.2;
    const axdY = getHeight(axdX, axdZ);
    const axdBase = new THREE.Mesh(new THREE.BoxGeometry(14.0, 2.6, 4.2), brickBaseMat);
    axdBase.position.set(axdX, axdY - 0.9, axdZ);
    axdBase.receiveShadow = true;
    group.add(axdBase);

    // Concrete walkway from parking lot north edge (-406, -804.5) to Alpha Xi Delta front entry (-406.5, -817)
    for (let wz = -805.2; wz >= -816.2; wz -= 2.2) {
      const wx = -406.2;
      const wy = getHeight(wx, wz);
      const paver = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 2.25), concreteMat);
      paver.position.set(wx, wy - 0.12, wz);
      paver.receiveShadow = true;
      group.add(paver);
    }

    // Front limestone entry steps + black iron handrails at Alpha Xi Delta east/south entrance
    const stepX = -406.2;
    const stepZ = -818.0;
    const stepY = getHeight(stepX, stepZ);
    for (let s = 0; s < 4; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 0.44), limestoneMat);
      step.position.set(stepX, stepY + 0.12 + s * 0.22, stepZ - s * 0.42);
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
    }
    [-1.45, 1.45].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 1.75), ironMat);
      rail.position.set(stepX + rx, stepY + 0.85, stepZ - 0.65);
      group.add(rail);
    });

    // Foundation boxwood hedges along Alpha Xi Delta south face
    for (let hx = -421.5; hx <= -409.5; hx += 2.4) {
      const hz = -808.2;
      const hy = getHeight(hx, hz);
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 1.15), shrubMat);
      hedge.position.set(hx, hy + 0.42, hz);
      hedge.castShadow = true;
      group.add(hedge);
    }

    // Phi Delta Theta Fraternity (c = -426.0, -768.6): sunk stone terrace, entry stairs & porch lanterns facing parking lot
    const pdtX = -414.5;
    const pdtZ = -776.8;
    const pdtY = getHeight(pdtX, pdtZ);
    const pdtTerrace = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.2, 4.4), stuccoBaseMat);
    pdtTerrace.position.set(pdtX, pdtY - 0.85, pdtZ);
    pdtTerrace.rotation.y = 0.24;
    pdtTerrace.castShadow = true;
    pdtTerrace.receiveShadow = true;
    group.add(pdtTerrace);

    // Concrete entry steps descending north into the parking lot
    for (let s = 0; s < 4; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 0.46), limestoneMat);
      st.position.set(pdtX + 0.5, pdtY + 0.1 + s * 0.22, pdtZ - 2.3 + s * 0.42);
      st.rotation.y = 0.24;
      st.castShadow = true;
      group.add(st);
    }
    // Pair of warm entry sconces on Phi Delta Theta north entry
    [-1.6, 1.6].forEach((ox) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, 0.32), limestoneMat);
      post.position.set(pdtX + 0.5 + ox, pdtY + 0.72, pdtZ - 2.4);
      group.add(post);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lampGlowMat);
      globe.position.set(pdtX + 0.5 + ox, pdtY + 1.52, pdtZ - 2.4);
      group.add(globe);
      if (nightLights) nightLights.push(globe);
    });
  }

  // 6. MATURE DECIDUOUS CANOPY, COPPER BEECH, WHITE PINES & UNDERSTORY (ALL 6 ANGLES)
  {
    // East side of Ridgewood Rd flanking the concrete sidewalk (SV 0°, 60°, 120°)
    addMatureTree(-361.2, -822.0, 17.5, 6.0, 11);
    addMatureTree(-360.5, -810.0, 18.0, 6.2, 12);
    addMatureTree(-359.5, -797.5, 16.5, 5.8, 13);
    addMatureTree(-357.8, -787.0, 15.8, 5.6, 14);
    addMatureTree(-355.5, -777.5, 15.0, 5.2, 15);
    addMatureTree(-352.0, -804.0, 16.2, 5.5, 16);

    // West side of Ridgewood Rd & north lawn toward Alpha Xi Delta (SV 0°, 300°)
    addMatureTree(-376.0, -812.0, 16.8, 5.8, 21);
    addMatureTree(-378.5, -824.5, 17.2, 6.0, 22);
    addMatureTree(-389.0, -813.0, 15.4, 5.3, 23);
    addMatureTree(-396.0, -828.0, 16.5, 5.6, 24);

    // Large central/SW shade oak in the parking lot edge (prominent in SV 240° & 300°)
    addMatureTree(-406.5, -785.5, 16.5, 6.0, 31);
    addMatureTree(-392.0, -778.5, 14.5, 5.0, 32);

    // Signature burgundy/purple-leaf Copper Beech at NW edge of parking lot (SV 240° & 300°)
    addMatureTree(-408.5, -805.5, 13.8, 5.0, 41, copperBeechMats);

    // Tall Eastern White Pines framing the west/NW skyline (SV 240° & 300°)
    addWhitePine(-418.0, -802.0, 21.0, 4.2);
    addWhitePine(-422.0, -792.0, 19.5, 3.9);
    addWhitePine(-415.0, -784.0, 18.5, 3.7);

    // Wooded saplings & shrubs on the south traffic island and SE curve (SV 120°, 180°, 240°)
    addShrubCluster(-372.8, -786.2, 6, 3.0, 1.35);
    addShrubCluster(-375.5, -781.5, 4, 2.2, 1.15);
    addShrubCluster(-357.0, -774.0, 5, 2.8, 1.25);
    addShrubCluster(-412.5, -799.5, 4, 2.5, 1.2);
  }

  // 7. PARKED CARS, DUMPSTERS & STREET/PARKING SIGNS (SV 0°, 60°, 180°, 240°, 300°)
  {
    // Parked vehicles observed in SV 180°, 240°, 300°
    addParkedCar(-403.5, -789.5, 1.55, '#1d2024', true);   // Black SUV near shade oak
    addParkedCar(-404.5, -783.2, 1.48, '#b82929', false);  // Red sedan near Phi Delta Theta
    addParkedCar(-396.5, -801.8, 0.04, '#364d68', false);  // Dark blue sedan in north stall
    addParkedCar(-386.8, -801.8, -0.02, '#a7aeb6', false); // Silver sedan in north stall

    // Two commercial dumpsters at west edge of parking lot (SV 240° & 300°)
    [
      [-410.5, -797.5, '#2b4f78'],
      [-410.5, -794.6, '#4c5259'],
    ].forEach(([dx, dz, col]) => {
      const dy = getHeight(dx, dz);
      const dg = new THREE.Group();
      dg.position.set(dx, dy + 0.22, dz);
      const binMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.72, metalness: 0.25 });
      const bin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.38, 2.1), binMat);
      bin.position.y = 0.69;
      bin.castShadow = true;
      bin.receiveShadow = true;
      dg.add(bin);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 2.16), ironMat);
      lid.position.y = 1.42;
      lid.rotation.z = -0.08;
      dg.add(lid);
      group.add(dg);
    });

    // Helper: metal post sign
    function addSign(x, z, yaw, tex, w = 0.48, h = 0.62, postH = 2.1) {
      const sy = getHeight(x, z);
      const sg = new THREE.Group();
      sg.position.set(x, sy - 0.15, z);
      sg.rotation.y = yaw;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, postH, 0.06), ironMat);
      post.position.y = postH * 0.5;
      post.castShadow = true;
      sg.add(post);
      const plateMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), plateMat);
      plate.position.y = postH - h * 0.35;
      plate.castShadow = true;
      sg.add(plate);
      group.add(sg);
    }

    const noParkTex = makeRegulatorySignTex('NO PARKING', ['ANY', 'TIME']);
    const permitTex = makeRegulatorySignTex('PERMIT', ['PARKING', 'ONLY']);
    const ridgeSignTex = makeRegulatorySignTex('RIDGEWOOD', ['CORNELL', 'HEIGHTS'], '#f2f4f7', '#1c4478', '#ffffff', '#1c4478');

    // East sidewalk "No Parking Any Time" sign (SV 0° & 60°)
    addSign(-364.6, -804.0, -Math.PI * 0.48, noParkTex);
    // North & south parking lot entrance signs (SV 180°, 240°, 300°)
    addSign(-376.5, -804.6, Math.PI * 0.35, permitTex);
    addSign(-375.6, -789.8, Math.PI * 0.42, permitTex);
    // White-and-blue fraternity/street sign north along Ridgewood Rd (SV 300° right)
    addSign(-374.5, -828.5, Math.PI * 0.5, ridgeSignTex, 1.35, 0.85, 2.3);
  }

  return { group };
}
