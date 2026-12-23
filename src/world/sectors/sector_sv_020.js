import * as THREE from 'three';

// Street View Point 020 — McGraw Place (42.450961, -76.489103)
// Local origin: x = -369.9, z = -329.6 (radius ~42m)

export const BUILDING_OVERRIDES = {
  'Goat House': {
    wallColor: '#cfc5aa',
    trimColor: '#4c8e75',
    roofColor: '#56947c',
    roofStyle: 'gothic_steep',
    windowStyle: 'windowless',
    stories: 1,
  },
  'Alpha Delta Phi Fraternity': {
    wallColor: '#8f8576',
    trimColor: '#cfc3ac',
    roofColor: '#747678',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    stories: 3,
  },
  'Phi Gamma Delta Fraternity': {
    wallColor: '#9b5c4a',
    trimColor: '#4b3d33',
    roofColor: '#43474f',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
    hasDormers: true,
    stories: 3,
  },
};

// Exact McGraw Place centerline points within ~42m of (-369.9, -329.6)
const MCGRAW_PL_PTS = [
  [-365.35, -289.42],
  [-367.95, -295.38],
  [-369.81, -302.10],
  [-370.54, -309.48],
  [-369.40, -319.99],
  [-369.86, -329.60],
  [-372.59, -341.48],
  [-377.93, -352.61],
  [-387.00, -361.68],
];

// Exact 16-vertex Goat House footprint from cornell_campus.json
const GOAT_HOUSE_CENTER = [-399.15, -298.88];
const GOAT_HOUSE_PTS = [
  [-402.58, -303.79], [-399.97, -303.46], [-397.98, -304.69], [-396.51, -302.65],
  [-394.33, -302.06], [-394.82, -299.65], [-393.34, -297.87], [-395.41, -296.55],
  [-395.77, -294.08], [-398.33, -294.48], [-400.20, -292.96], [-401.88, -295.17],
  [-404.05, -295.41], [-403.55, -297.97], [-404.93, -300.09], [-402.76, -301.23],
];

function makeCoursedStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7c766b';
  ctx.fillRect(0, 0, 256, 128);
  const tones = ['#8f897c', '#767166', '#9d9586', '#6b675f', '#847d70'];
  for (let row = 0; row < 8; row++) {
    const y = row * 16;
    let x = (row % 2) * -18;
    let i = row * 7;
    while (x < 256) {
      const w = 28 + ((i * 19) % 26);
      ctx.fillStyle = tones[i % tones.length];
      ctx.fillRect(x + 1, y + 1, w - 2, 14);
      x += w;
      i++;
    }
    ctx.fillStyle = 'rgba(35,32,28,0.45)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFireLaneSignTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f4f2ec';
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 236, 364);
  ctx.fillStyle = '#b91c1c';
  ctx.textAlign = 'center';
  ctx.font = '900 44px sans-serif';
  ctx.fillText('NO', 128, 78);
  ctx.font = '900 38px sans-serif';
  ctx.fillText('PARKING', 128, 128);
  ctx.fillRect(36, 148, 184, 5);
  ctx.font = '900 44px sans-serif';
  ctx.fillText('FIRE', 128, 212);
  ctx.fillText('LANE', 128, 262);
  ctx.font = '700 22px sans-serif';
  ctx.fillText('TOW-AWAY ZONE', 128, 315);
  ctx.fillRect(58, 336, 140, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStreetBladeTexture(label) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#17593a';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f2f4f0';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 54px sans-serif';
  ctx.fillText(label, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function samplePolylineOffset(pts, offsetDist) {
  // offsetDist > 0 => right/east of direction of travel (south->north means +X is east)
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    // Direction is roughly -Z (north). Right-hand normal (east) for (dx, dz) is (-dz, dx)
    const nx = -dz / len;
    const nz = dx / len;
    out.push([pts[i][0] + nx * offsetDist, pts[i][1] + nz * offsetDist]);
  }
  return out;
}

function addSegmentedStrip(parent, pts, getHeight, { width, height, sink, mat, yOffset = 0, skipIndices = null }) {
  for (let i = 0; i < pts.length - 1; i++) {
    if (skipIndices && skipIndices.has(i)) continue;
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.25) continue;

    // Subdivide longer segments so curbs/walls follow terrain slope tightly
    const steps = Math.max(1, Math.ceil(segLen / 3.2));
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const ax = x0 + dx * t0;
      const az = z0 + dz * t0;
      const bx = x0 + dx * t1;
      const bz = z0 + dz * t1;
      const mx = (ax + bx) * 0.5;
      const mz = (az + bz) * 0.5;
      const subLen = Math.hypot(bx - ax, bz - az) + 0.14;
      const ya = getHeight(ax, az);
      const yb = getHeight(bx, bz);
      const ym = (ya + yb) * 0.5;
      const totalH = height + sink;

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, subLen), mat);
      mesh.position.set(mx, ym + yOffset + height - totalH * 0.5, mz);
      mesh.rotation.y = Math.atan2(bx - ax, bz - az);
      // Match longitudinal slope gently
      const slopeAngle = Math.atan2(yb - ya, Math.hypot(bx - ax, bz - az));
      mesh.rotation.order = 'YXZ';
      mesh.rotation.x = -slopeAngle;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_020_mcgraw_place';

  // Shared materials
  const stoneTex = makeCoursedStoneTexture();
  const retainingWallMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9 });
  const bluestoneCapMat = new THREE.MeshStandardMaterial({ color: '#7d8084', roughness: 0.78 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#b4b1a8', roughness: 0.85 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#2b2d30', roughness: 0.45, metalness: 0.65 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#9c9b96', roughness: 0.88 });
  const grateMat = new THREE.MeshStandardMaterial({ color: '#393c40', roughness: 0.6, metalness: 0.7 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4c33', roughness: 0.86 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#d4ccb3', roughness: 0.84 });
  const verdigrisMat = new THREE.MeshStandardMaterial({ color: '#4d9076', roughness: 0.52, metalness: 0.28 });
  const verdigrisLightMat = new THREE.MeshStandardMaterial({ color: '#64a88d', roughness: 0.48, metalness: 0.25 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4e3c2e', roughness: 0.94 });
  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#315d2c', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#3e6f34', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#4d7c39', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#667f36', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#866f34', roughness: 0.86 }),
  ];
  const shrubMats = [
    new THREE.MeshStandardMaterial({ color: '#2b5327', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#3a6630', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#477234', roughness: 0.88 }),
  ];
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff6de',
    emissive: new THREE.Color('#ffd07a'),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const blueBeaconMat = new THREE.MeshStandardMaterial({
    color: '#34a0ff',
    emissive: new THREE.Color('#1888ff'),
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd488,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const blueHaloMat = new THREE.MeshBasicMaterial({
    color: 0x2090ff,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // =========================================================================
  // 1. CURBS, COURSED STONE RETAINING WALLS & STORM DRAINS ALONG MCGRAW PLACE
  // =========================================================================
  const eastCurbPts = samplePolylineOffset(MCGRAW_PL_PTS, 3.65);
  const westCurbPts = samplePolylineOffset(MCGRAW_PL_PTS, -3.65);

  // Skip segment index 6..7 on west/east right at the side-road junction [-377.93, -352.61]
  addSegmentedStrip(group, eastCurbPts, getHeight, {
    width: 0.28, height: 0.19, sink: 1.4, mat: curbMat, skipIndices: new Set([6]),
  });
  addSegmentedStrip(group, westCurbPts, getHeight, {
    width: 0.28, height: 0.19, sink: 1.4, mat: curbMat, skipIndices: new Set([6, 7]),
  });

  // Low coursed stone retaining wall + bluestone coping along the uphill EAST berm
  const eastWallPts = samplePolylineOffset(MCGRAW_PL_PTS.slice(1, 7), 4.65);
  addSegmentedStrip(group, eastWallPts, getHeight, {
    width: 0.60, height: 0.54, sink: 2.0, mat: retainingWallMat,
  });
  addSegmentedStrip(group, eastWallPts, getHeight, {
    width: 0.76, height: 0.11, sink: 0.05, mat: bluestoneCapMat, yOffset: 0.54,
  });

  // Low coursed stone retaining wall + bluestone coping along the WEST/SW knoll berm (as in Street View!)
  const westWallPts = samplePolylineOffset(MCGRAW_PL_PTS.slice(1, 6), -4.55);
  addSegmentedStrip(group, westWallPts, getHeight, {
    width: 0.56, height: 0.48, sink: 2.0, mat: retainingWallMat,
  });
  addSegmentedStrip(group, westWallPts, getHeight, {
    width: 0.72, height: 0.10, sink: 0.05, mat: bluestoneCapMat, yOffset: 0.48,
  });

  // Recessed storm drain grates along the curbs (matched to sv_120 & sv_180)
  for (const [gx, gz] of [[-366.7, -315.0], [-373.4, -327.0], [-366.8, -337.5]]) {
    const gy = getHeight(gx, gz);
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.85), grateMat);
    grate.position.set(gx, gy + 0.04, gz);
    group.add(grate);
  }

  // =========================================================================
  // 2. MODERN RECTANGULAR-HEAD STREET LAMPS & SIGNAGE (EXACT STREET VIEW MATCH)
  // =========================================================================
  function addCampusStreetLamp(x, z, armDirRad) {
    const y = getHeight(x, z);
    const lamp = new THREE.Group();
    lamp.position.set(x, y, z);

    // Cylindrical concrete pedestal base sunk 1.8m into slope
    const baseH = 2.1;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, baseH, 12), concreteMat);
    ped.position.y = 0.32 - baseH * 0.5;
    ped.castShadow = true;
    ped.receiveShadow = true;
    lamp.add(ped);

    // Tapered dark bronze/charcoal pole
    const poleH = 6.2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, poleH, 10), darkMetalMat);
    pole.position.y = 0.32 + poleH * 0.5;
    pole.castShadow = true;
    lamp.add(pole);

    // Horizontal arm & rectangular luminaire head pointing over road
    const armGroup = new THREE.Group();
    armGroup.position.y = 0.32 + poleH - 0.1;
    armGroup.rotation.y = armDirRad;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.95), darkMetalMat);
    arm.position.set(0, 0, 0.45);
    armGroup.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.62), darkMetalMat);
    head.position.set(0, -0.02, 0.95);
    head.castShadow = true;
    armGroup.add(head);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.04, 0.48), lampGlowMat);
    lens.position.set(0, -0.10, 0.95);
    armGroup.add(lens);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), warmHaloMat);
    halo.position.set(0, -0.18, 0.95);
    halo.scale.set(1.2, 0.72, 1.2);
    halo.castShadow = false;
    halo.receiveShadow = false;
    armGroup.add(halo);

    lamp.add(armGroup);
    group.add(lamp);
  }

  // 5 lamps along McGraw Place within ~35m of point 020
  addCampusStreetLamp(-374.8, -304.0, Math.PI * 0.5);   // West knoll side, pointing east to road
  addCampusStreetLamp(-364.8, -315.5, -Math.PI * 0.5);  // East retaining wall side, pointing west
  addCampusStreetLamp(-374.8, -321.5, Math.PI * 0.5);   // West side south of point 020
  addCampusStreetLamp(-368.0, -342.8, -Math.PI * 0.65); // East curve north of point 020
  addCampusStreetLamp(-380.2, -347.2, Math.PI * 0.35);  // NW fork

  // "NO PARKING / FIRE LANE" signs (exact match to sv_240 & sv_300)
  const fireLaneTex = makeFireLaneSignTexture();
  const fireLaneMat = new THREE.MeshStandardMaterial({ map: fireLaneTex, roughness: 0.45 });
  function addFireLaneSign(x, z, rotY) {
    const y = getHeight(x, z);
    const postH = 3.6;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, postH, 0.06), darkMetalMat);
    post.position.set(x, y + 2.2 - postH * 0.5, z);
    post.castShadow = true;
    group.add(post);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.60, 0.03), [
      darkMetalMat, darkMetalMat, darkMetalMat, darkMetalMat, fireLaneMat, fireLaneMat,
    ]);
    plate.position.set(x, y + 2.02, z);
    plate.rotation.y = rotY;
    plate.castShadow = true;
    group.add(plate);
  }
  addFireLaneSign(-374.6, -321.5, Math.PI * 0.45);
  addFireLaneSign(-376.4, -339.2, Math.PI * 0.32);

  // "McGRAW PL" street blade sign near the north curve
  {
    const sx = -372.2, sz = -349.8;
    const sy = getHeight(sx, sz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 4.3, 8), darkMetalMat);
    pole.position.set(sx, sy + 1.35, sz);
    pole.castShadow = true;
    group.add(pole);

    const bladeTex = makeStreetBladeTexture('McGRAW PL');
    const bladeMat = new THREE.MeshStandardMaterial({ map: bladeTex, roughness: 0.4 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.04), [
      darkMetalMat, darkMetalMat, darkMetalMat, darkMetalMat, bladeMat, bladeMat,
    ]);
    blade.position.set(sx, sy + 3.35, sz);
    blade.rotation.y = 0.35;
    blade.castShadow = true;
    group.add(blade);
  }

  // Cornell Blue Light Emergency Phone near the east curve
  {
    const bx = -364.5, bz = -337.5;
    const by = getHeight(bx, bz);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.28), darkMetalMat);
    col.position.set(bx, by + 0.9, bz);
    col.castShadow = true;
    group.add(col);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), blueBeaconMat);
    beacon.position.set(bx, by + 2.9, bz);
    group.add(beacon);
    const beaconHalo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), blueHaloMat);
    beaconHalo.position.set(bx, by + 2.9, bz);
    beaconHalo.castShadow = false;
    beaconHalo.receiveShadow = false;
    group.add(beaconHalo);
  }

  // =========================================================================
  // 3. GOAT HOUSE BESPOKE ARCHITECTURAL DETAILING (37m SW, sv_000 & sv_060)
  //    Light cream-buff limestone pilasters, verdigris copper frieze & ribbed dome
  // =========================================================================
  {
    let minH = Infinity, maxH = -Infinity;
    for (const [px, pz] of GOAT_HOUSE_PTS) {
      const h = getHeight(px, pz);
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }
    const [gx, gz] = GOAT_HOUSE_CENTER;
    const eaveY = maxH + 5.5;
    const baseBottom = minH - 2.4;
    const wallSpan = eaveY - baseBottom;

    // 8 projecting corner buttress pilasters around the outer vertices of the drum
    for (let i = 0; i < GOAT_HOUSE_PTS.length; i += 2) {
      const [px, pz] = GOAT_HOUSE_PTS[i];
      const ang = Math.atan2(px - gx, pz - gz);
      const r = Math.hypot(px - gx, pz - gz) + 0.18;
      const pilX = gx + Math.sin(ang) * r;
      const pilZ = gz + Math.cos(ang) * r;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.68, wallSpan + 0.15, 0.52), limestoneMat);
      pil.position.set(pilX, baseBottom + wallSpan * 0.5, pilZ);
      pil.rotation.y = ang;
      pil.castShadow = true;
      pil.receiveShadow = true;
      group.add(pil);
    }

    // Stepped limestone water-table base ring
    const plinthRing = new THREE.Mesh(new THREE.CylinderGeometry(6.15, 6.45, 2.8, 16), limestoneMat);
    plinthRing.position.set(gx, minH - 0.8, gz);
    plinthRing.receiveShadow = true;
    group.add(plinthRing);

    // Bold verdigris-patina copper frieze & upper cornice band (signature Street View feature!)
    const friezeBand = new THREE.Mesh(new THREE.CylinderGeometry(6.05, 5.95, 0.72, 16), verdigrisMat);
    friezeBand.position.set(gx, eaveY - 0.15, gz);
    friezeBand.castShadow = true;
    group.add(friezeBand);

    const upperMolding = new THREE.Mesh(new THREE.CylinderGeometry(6.28, 6.12, 0.24, 16), verdigrisLightMat);
    upperMolding.position.set(gx, eaveY + 0.30, gz);
    group.add(upperMolding);

    // Ribbed verdigris-and-limestone cupola dome crowning Goat House
    const domeGeo = new THREE.SphereGeometry(5.65, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const dome = new THREE.Mesh(domeGeo, verdigrisMat);
    dome.scale.set(1, 0.52, 1);
    dome.position.set(gx, eaveY + 0.32, gz);
    dome.castShadow = true;
    group.add(dome);

    // 8 radiating pale-limestone / verdigris dome ribs
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.TorusGeometry(5.68, 0.12, 6, 16, Math.PI * 0.42), limestoneMat);
      rib.position.set(gx, eaveY + 0.32, gz);
      rib.scale.set(1, 0.54, 1);
      rib.rotation.y = ang;
      group.add(rib);
    }

    // Copper finial lantern cap
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 0.55, 8), verdigrisLightMat);
    finial.position.set(gx, eaveY + 3.25, gz);
    group.add(finial);
  }

  // =========================================================================
  // 4. LUSH MATURE DECIDUOUS TREES & HILLSIDE UNDERSTORY SHRUBS (~40m RADIUS)
  // =========================================================================
  function addMatureTree(x, z, scale = 1.0, seed = 1, multiStem = false) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = (3.8 + (seed % 3) * 0.8) * scale;
    const sink = 2.0;

    if (multiStem) {
      for (let s = 0; s < 3; s++) {
        const ang = (s / 3) * Math.PI * 2 + seed;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11 * scale, 0.22 * scale, trunkH + sink, 7),
          barkMat
        );
        stem.position.set(Math.cos(ang) * 0.25 * scale, (trunkH - sink) * 0.5, Math.sin(ang) * 0.25 * scale);
        stem.rotation.z = Math.cos(ang) * 0.16;
        stem.rotation.x = Math.sin(ang) * 0.16;
        stem.castShadow = true;
        tree.add(stem);
      }
    } else {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 * scale, 0.34 * scale, trunkH + sink, 8),
        barkMat
      );
      trunk.position.y = (trunkH - sink) * 0.5;
      trunk.castShadow = true;
      tree.add(trunk);
    }

    // Organic multi-puff leafy canopy
    const puffs = [
      [0, trunkH + 1.8 * scale, 0, 2.75 * scale],
      [1.45 * scale, trunkH + 1.1 * scale, 0.65 * scale, 2.05 * scale],
      [-1.35 * scale, trunkH + 1.25 * scale, -0.75 * scale, 2.10 * scale],
      [0.45 * scale, trunkH + 0.9 * scale, -1.45 * scale, 1.90 * scale],
      [-0.65 * scale, trunkH + 2.6 * scale, 0.55 * scale, 1.85 * scale],
    ];
    puffs.forEach(([px, py, pz, r], idx) => {
      const mat = foliageMats[(seed + idx) % foliageMats.length];
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
      puff.position.set(px, py, pz);
      puff.scale.set(1.12, 0.86, 1.08);
      puff.rotation.set(seed * 0.5 + idx, seed * 0.9, idx * 0.4);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    });

    group.add(tree);
  }

  function addShrubCluster(x, z, scale = 1.0, seed = 1) {
    const y = getHeight(x, z);
    const bush = new THREE.Group();
    bush.position.set(x, y, z);
    for (let i = 0; i < 3; i++) {
      const ang = seed + i * 2.1;
      const r = (0.75 + (i % 2) * 0.35) * scale;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), shrubMats[(seed + i) % shrubMats.length]);
      m.position.set(Math.cos(ang) * 0.55 * scale, r * 0.45 - 0.25, Math.sin(ang) * 0.55 * scale);
      m.scale.set(1.25, 0.78, 1.15);
      m.castShadow = true;
      m.receiveShadow = true;
      bush.add(m);
    }
    group.add(bush);
  }

  // Iconic large dense tree flanking Goat House on the knoll (exact match to sv_000 & sv_060)
  addMatureTree(-404.5, -309.5, 1.38, 0, false);
  // Multi-stemmed ornamental tree on the grassy slope between McGraw Place & Goat House (sv_060 & sv_120)
  addMatureTree(-385.5, -311.5, 0.88, 3, true);

  // Mature deciduous trees lining the WEST/SW wooded slope (keeping clear of road & Goat House)
  const westTrees = [
    [-380.2, -296.5, 1.18, 1, false],
    [-386.0, -324.0, 1.25, 2, false],
    [-392.5, -335.0, 1.32, 4, false],
    [-381.8, -336.5, 1.08, 0, false],
    [-395.0, -347.5, 1.28, 1, false],
    [-388.5, -316.0, 1.15, 2, false],
    [-379.5, -306.0, 0.95, 4, true],
  ];
  for (const [tx, tz, sc, sd, ms] of westTrees) addMatureTree(tx, tz, sc, sd, ms);

  // Mature deciduous trees framing the EAST uphill slope toward Chi Psi (fixing bare hill in sim_060 & sim_120!)
  const eastTrees = [
    [-356.5, -301.5, 1.22, 2, false],
    [-348.0, -310.0, 1.35, 0, false],
    [-358.2, -318.5, 1.15, 3, false],
    [-345.5, -326.0, 1.30, 1, false],
    [-356.0, -334.0, 1.18, 4, false],
    [-349.0, -344.5, 1.26, 2, false],
    [-361.5, -348.5, 1.05, 0, true],
    [-342.0, -335.5, 1.22, 1, false],
    [-353.5, -292.0, 1.16, 3, false],
  ];
  for (const [tx, tz, sc, sd, ms] of eastTrees) addMatureTree(tx, tz, sc, sd, ms);

  // Lush understory shrubs & roadside greenery along both sides of McGraw Place
  const shrubs = [
    [-376.5, -317.0, 1.3, 1], [-377.2, -325.0, 1.4, 2], [-378.8, -332.5, 1.5, 0],
    [-381.5, -340.5, 1.4, 1], [-386.5, -345.5, 1.3, 2], [-376.0, -308.5, 1.2, 0],
    [-363.2, -306.5, 1.2, 2], [-362.5, -322.0, 1.3, 1], [-363.0, -330.0, 1.2, 0],
    [-365.5, -340.0, 1.3, 2], [-360.0, -314.0, 1.4, 1], [-390.5, -304.5, 1.5, 0],
  ];
  for (const [sx, sz, sc, sd] of shrubs) addShrubCluster(sx, sz, sc, sd);

  // =========================================================================
  // 5. PLACEFULNESS: GUARDRAIL, ROADSIDE BENCH, BIKE RACK & PARKED CAR
  // =========================================================================
  // Low timber & dark-steel hillside guardrail along the steeper NW west shoulder
  {
    const railPts = [
      [-376.2, -334.0],
      [-378.6, -340.5],
      [-381.4, -346.8],
    ];
    for (const [px, pz] of railPts) {
      const py = getHeight(px, pz);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), woodMat);
      post.position.set(px, py - 0.35, pz);
      post.castShadow = true;
      group.add(post);
    }
    addSegmentedStrip(group, railPts, getHeight, {
      width: 0.12, height: 0.24, sink: 0.0, mat: woodMat, yOffset: 0.56,
    });
  }

  // Campus bench on small bluestone pad overlooking the hillside lawn (east side of curve)
  {
    const bx = -362.8, bz = -326.8;
    const by = getHeight(bx, bz);
    const bench = new THREE.Group();
    bench.position.set(bx, by, bz);
    bench.rotation.y = -Math.PI * 0.48;

    const pad = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.5), bluestoneCapMat);
    pad.position.y = -0.68;
    pad.receiveShadow = true;
    bench.add(pad);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.48), woodMat);
    seat.position.set(0, 0.48, 0);
    seat.castShadow = true;
    bench.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.07), woodMat);
    back.position.set(0, 0.78, -0.22);
    back.rotation.x = -0.18;
    back.castShadow = true;
    bench.add(back);

    for (const lx of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.46), darkMetalMat);
      leg.position.set(lx, 0.24, 0);
      bench.add(leg);
    }
    group.add(bench);
  }

  // U-loop campus bike rack tucked beside the east retaining wall near north fork
  {
    const rx = -366.8, rz = -347.2;
    const ry = getHeight(rx, rz);
    const rack = new THREE.Group();
    rack.position.set(rx, ry, rz);
    rack.rotation.y = 0.45;
    const baseBar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.65), concreteMat);
    baseBar.position.y = 0.02;
    rack.add(baseBar);
    const legGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.44, 6);
    for (let i = -2; i <= 2; i++) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 6, 14, Math.PI), darkMetalMat);
      loop.position.set(i * 0.48, 0.42, 0);
      loop.rotation.y = Math.PI * 0.5;
      loop.castShadow = true;
      rack.add(loop);
      for (const lz of [-0.32, 0.32]) {
        const leg = new THREE.Mesh(legGeo, darkMetalMat);
        leg.position.set(i * 0.48, 0.22, lz);
        leg.castShadow = true;
        rack.add(leg);
      }
    }
    group.add(rack);
  }

  function seatVehicle(vehicle, x, z, yaw, halfTrack, zFront, zRear) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wheelY = (lx, lz) => getHeight(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
    const fl = wheelY(-halfTrack, zFront);
    const fr = wheelY(halfTrack, zFront);
    const rl = wheelY(-halfTrack, zRear);
    const rr = wheelY(halfTrack, zRear);
    const pitchSlope = (fl + fr - rl - rr) / (2 * (zFront - zRear));
    const rollSlope = (fr + rr - fl - rl) / (4 * halfTrack);
    const originY = (fl + fr + rl + rr) / 4 - pitchSlope * (zFront + zRear) * 0.5;
    vehicle.position.set(x, originY, z);
    vehicle.rotation.order = 'YXZ';
    vehicle.rotation.set(-Math.atan(pitchSlope), yaw, Math.atan(rollSlope));
  }

  // Parked sedan cleanly tucked along the wide east shoulder (strictly clear of travel lanes)
  function addParkedCar(x, z, rotY, colorHex) {
    const car = new THREE.Group();
    seatVehicle(car, x, z, rotY, 0.84, 1.28, -1.28);

    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.32, metalness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#243442', roughness: 0.15, metalness: 0.5 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.85 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 4.15), bodyMat);
    chassis.position.y = 0.56;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.05), bodyMat);
    cabin.position.set(0, 1.08, -0.15);
    cabin.castShadow = true;
    car.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.46, 2.12), glassMat);
    windshield.position.set(0, 1.07, -0.15);
    car.add(windshield);

    for (const wx of [-0.84, 0.84]) {
      for (const wz of [-1.28, 1.28]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), wheelMat);
        w.rotation.z = Math.PI * 0.5;
        w.position.set(wx, 0.32, wz);
        car.add(w);
      }
    }
    group.add(car);
  }

  // Parked car tucked on the wide east side-loop turnout near Phi Gamma Delta (-362.5, -353.0)
  addParkedCar(-362.5, -353.0, 0.52, '#3d4f63');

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
        const blueHaloTarget = isNight ? 0.34 : (isSunset ? 0.2 : 0.08);
        const blueGlowTarget = isNight ? 2.7 : (isSunset ? 2.0 : 1.2);
        blueHaloMat.opacity += (blueHaloTarget - blueHaloMat.opacity) * blend;
        blueBeaconMat.emissiveIntensity += (blueGlowTarget - blueBeaconMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
