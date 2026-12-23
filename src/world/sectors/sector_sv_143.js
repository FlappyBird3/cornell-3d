import * as THREE from 'three';

// Street View Point 143: Reservoir Avenue (lat 42.449525, lon -76.480143; local x=366.1, z=-169.8)
// Visual-diff sector covering Bailey Hall north stagehouse facade, Savage Hall south facade
// (standing-seam mansard penthouse, brick entry vestibule, piers), retaining walls with
// black wrought-iron picket fences, ornamental garden bed & trees, benches, lamp posts,
// yellow safety bollards, and Reservoir Avenue streetscape details.

export const BUILDING_OVERRIDES = {
  'Savage Hall': {
    wallColor: '#cfc1a5',
    trimColor: '#dfd8c8',
    roofColor: '#696d73',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    stories: 4,
  },
  'Kinzelberg Hall': {
    wallColor: '#c7b89a',
    trimColor: '#484540',
    roofColor: '#7a756c',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    stories: 3,
  },
  'Computing and Communications Center': {
    wallColor: '#cbb484',
    trimColor: '#e2dccb',
    roofColor: '#565a62',
    roofStyle: 'flat_parapet',
    windowStyle: 'classical_tall',
    stories: 4,
  },
  'Bailey Hall': {
    wallColor: '#cbbba0',
    trimColor: '#cfc8b8',
    roofColor: '#585c63',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    stories: 3.5,
  },
};

function makeBrickTexture(baseHex = '#cabba0', mortarHex = '#a89a82', rusticated = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = mortarHex;
  g.fillRect(0, 0, 256, 256);

  const rows = rusticated ? 12 : 24;
  const cols = rusticated ? 6 : 8;
  const rh = 256 / rows;
  const cw = 256 / cols;

  // Seeded deterministic variation
  let seed = rusticated ? 913 : 421;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const base = new THREE.Color(baseHex);
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = 0.93 + rand() * 0.14;
      const colC = base.clone().multiplyScalar(shade);
      g.fillStyle = `#${colC.getHexString()}`;
      const bx = col * cw + offset + 1;
      const by = r * rh + 1;
      g.fillRect(bx, by, cw - 2, rh - (rusticated ? 2.5 : 1.5));
    }
    if (rusticated && r % 2 === 0) {
      g.fillStyle = 'rgba(55,48,38,0.22)';
      g.fillRect(0, r * rh, 256, 2.5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeStandingSeamTexture(baseHex = '#72767c') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 256, 128);

  const seams = 16;
  const step = 256 / seams;
  for (let i = 0; i < seams; i++) {
    const x = i * step;
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(x, 0, 2, 128);
    g.fillStyle = 'rgba(20,24,28,0.38)';
    g.fillRect(x + 2, 0, 2, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#cfccc4';
  g.fillRect(0, 0, 256, 256);
  // Subtle aggregate speckle
  let s = 1337;
  const rnd = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 650; i++) {
    const v = 185 + Math.floor(rnd() * 35);
    g.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
    g.fillRect(rnd() * 256, rnd() * 256, 2, 2);
  }
  // Expansion joints
  g.strokeStyle = 'rgba(90,88,82,0.45)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, 254, 254);
  g.beginPath();
  g.moveTo(128, 0);
  g.lineTo(128, 256);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function addBox(parent, w, h, d, mat, x, y, z, rotY = 0, castShadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rotY) m.rotation.y = rotY;
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addLampPost(parent, lampMats, getH, x, z, darkMetalMat) {
  const y = getH(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const { glassMat, haloMat } = lampMats;

  // Base pedestal sunk 0.8m
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.35, 10), darkMetalMat);
  base.position.y = -0.15;
  base.castShadow = true;
  g.add(base);

  // Fluted pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 3.35, 10), darkMetalMat);
  pole.position.y = 2.1;
  pole.castShadow = true;
  g.add(pole);

  // Lantern collar & frame
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.08, 0.16, 6), darkMetalMat);
  collar.position.y = 3.82;
  g.add(collar);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.44, 6), glassMat);
  lantern.position.y = 4.12;
  g.add(lantern);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.24, 6), darkMetalMat);
  cap.position.y = 4.46;
  g.add(cap);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), darkMetalMat);
  finial.position.y = 4.6;
  g.add(finial);

  if (haloMat) {
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), haloMat);
    halo.position.y = 4.12;
    halo.castShadow = false;
    halo.receiveShadow = false;
    g.add(halo);
  }

  parent.add(g);
  return g;
}

function addCampusBench(parent, getH, x, z, rotY, woodMat, ironMat) {
  const y = getH(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  // Iron legs & armrests (sunk 0.25m)
  for (const lx of [-0.72, 0.72]) {
    addBox(g, 0.08, 0.7, 0.56, ironMat, lx, 0.15, 0);
    addBox(g, 0.07, 0.26, 0.52, ironMat, lx, 0.58, -0.02);
    addBox(g, 0.07, 0.48, 0.08, ironMat, lx, 0.72, -0.25);
  }
  // Slatted wood seat
  for (let i = 0; i < 4; i++) {
    addBox(g, 1.66, 0.045, 0.1, woodMat, 0, 0.46, -0.17 + i * 0.12);
  }
  // Slatted wood backrest
  for (let i = 0; i < 3; i++) {
    const slat = addBox(g, 1.66, 0.1, 0.04, woodMat, 0, 0.66 + i * 0.13, -0.26 - i * 0.025);
    slat.rotation.x = -0.18;
  }

  parent.add(g);
}

function addBrickRetainingWallWithFence(parent, getH, x1, z1, x2, z2, wallH, brickMat, copingMat, ironMat) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const angle = -Math.atan2(dz, dx);
  const segs = Math.max(1, Math.ceil(len / 5.0));
  const segLen = len / segs;

  for (let i = 0; i < segs; i++) {
    const t = (i + 0.5) / segs;
    const cx = x1 + dx * t;
    const cz = z1 + dz * t;
    const gy = getH(cx, cz);
    const sink = 1.8;

    // Brick retaining wall
    addBox(parent, segLen + 0.04, wallH + sink, 0.42, brickMat, cx, gy + (wallH - sink) / 2, cz, angle);
    // Limestone coping
    addBox(parent, segLen + 0.08, 0.14, 0.52, copingMat, cx, gy + wallH + 0.07, cz, angle);

    // Black wrought-iron picket fence on top
    const fenceH = 1.08;
    const baseFenceY = gy + wallH + 0.14;
    // Bottom & top horizontal rails
    addBox(parent, segLen, 0.04, 0.04, ironMat, cx, baseFenceY + 0.1, cz, angle);
    addBox(parent, segLen, 0.05, 0.05, ironMat, cx, baseFenceY + fenceH, cz, angle);

    // Pickets spaced every ~0.18m
    const nPickets = Math.max(2, Math.round(segLen / 0.2));
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    for (let p = 0; p <= nPickets; p++) {
      const localX = -segLen / 2 + (p / nPickets) * segLen;
      const px = cx + localX * cosA;
      const pz = cz - localX * sinA;
      const isPost = p === 0 || p === nPickets;
      const w = isPost ? 0.065 : 0.024;
      const h = isPost ? fenceH + 0.08 : fenceH;
      addBox(parent, w, h, w, ironMat, px, baseFenceY + h / 2, pz, angle, false);
    }
  }
}

function addOrnamentalTree(parent, getH, x, z, scale, barkMat, leafMats, seed = 1) {
  const y = getH(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  let s = seed * 9973 + 17;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

  // Root flare sunk 0.6m
  const root = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.34 * scale, 1.0, 8), barkMat);
  root.position.y = -0.1;
  g.add(root);

  // Multi-stem sculptural gnarled branches (matching Savage Hall front trees)
  const stems = [
    { leanX: -0.35, leanZ: 0.18, h: 3.1, r: 0.13 },
    { leanX: 0.42, leanZ: -0.12, h: 3.4, r: 0.14 },
    { leanX: 0.06, leanZ: 0.32, h: 2.8, r: 0.11 },
  ];
  for (const st of stems) {
    const h = st.h * scale;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(st.r * 0.65 * scale, st.r * scale, h, 7), barkMat);
    cyl.position.set(st.leanX * h * 0.35, h * 0.45, st.leanZ * h * 0.35);
    cyl.rotation.z = -st.leanX * 0.55;
    cyl.rotation.x = st.leanZ * 0.55;
    cyl.castShadow = true;
    g.add(cyl);

    // Secondary spreading boughs
    for (let b = 0; b < 3; b++) {
      const ang = (b / 3) * Math.PI * 2 + rnd() * 0.8;
      const bLen = (1.5 + rnd() * 0.9) * scale;
      const bough = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * scale, 0.08 * scale, bLen, 6), barkMat);
      const bx = st.leanX * h * 0.72 + Math.cos(ang) * bLen * 0.38;
      const bz = st.leanZ * h * 0.72 + Math.sin(ang) * bLen * 0.38;
      const by = h * 0.85 + bLen * 0.25;
      bough.position.set(bx, by, bz);
      bough.rotation.z = -Math.cos(ang) * 0.85;
      bough.rotation.x = Math.sin(ang) * 0.85;
      g.add(bough);
    }
  }

  // Broad, layered airy ornamental canopy
  const canopyOffsets = [
    [0, 3.7, 0, 2.0, 1.1],
    [-1.4, 3.2, 0.6, 1.65, 0.95],
    [1.5, 3.3, -0.4, 1.75, 1.0],
    [0.3, 4.3, -0.3, 1.6, 0.85],
    [-0.9, 2.7, -0.8, 1.45, 0.85],
    [1.1, 2.8, 0.9, 1.5, 0.9],
    [-1.8, 3.6, -0.2, 1.35, 0.8],
    [1.9, 3.5, 0.3, 1.4, 0.85],
  ];
  for (let i = 0; i < canopyOffsets.length; i++) {
    const [ox, oy, oz, rx, ry] = canopyOffsets[i];
    const mat = leafMats[i % leafMats.length];
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(rx * scale, 1), mat);
    puff.scale.set(1.0, ry / rx, 0.95);
    puff.position.set(ox * scale, oy * scale, oz * scale);
    puff.rotation.set(rnd() * 2, rnd() * 2, rnd() * 2);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }

  parent.add(g);
}

export function buildSector(ctx) {
  const { getHeight, makeSignTexture } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_143_reservoir_ave';

  const lampGlassMat = new THREE.MeshStandardMaterial({
    color: '#fff4d6',
    emissive: '#ffcf78',
    emissiveIntensity: 0.3,
    roughness: 0.2,
    transparent: true,
    opacity: 0.85,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd48a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lampMats = { glassMat: lampGlassMat, haloMat: warmHaloMat };

  // Shared materials matching Street View May 2024 colors
  const buffBrickTex = makeBrickTexture('#cabba0', '#a3957c', false);
  buffBrickTex.repeat.set(8, 4);
  const buffBrickMat = new THREE.MeshStandardMaterial({ map: buffBrickTex, roughness: 0.88, metalness: 0.02 });

  const rusticatedBrickTex = makeBrickTexture('#c2b398', '#8d806a', true);
  rusticatedBrickTex.repeat.set(9, 1.6);
  const rusticatedBrickMat = new THREE.MeshStandardMaterial({ map: rusticatedBrickTex, roughness: 0.9, metalness: 0.02 });

  const wallBrickTex = makeBrickTexture('#c9ba9e', '#9c8f78', false);
  wallBrickTex.repeat.set(4, 1.5);
  const wallBrickMat = new THREE.MeshStandardMaterial({ map: wallBrickTex, roughness: 0.88 });

  const mansardTex = makeStandingSeamTexture('#73777d');
  mansardTex.repeat.set(10, 1);
  const mansardMat = new THREE.MeshStandardMaterial({ map: mansardTex, roughness: 0.52, metalness: 0.35 });

  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#dad4c5', roughness: 0.82 });
  const weatheredLedgeMat = new THREE.MeshStandardMaterial({ color: '#7c7a74', roughness: 0.88 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: '#22252a', roughness: 0.45, metalness: 0.65 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#5c4330', roughness: 0.8 });
  const windowGlassMat = new THREE.MeshStandardMaterial({ color: '#566470', roughness: 0.18, metalness: 0.45 });
  const darkFrameMat = new THREE.MeshStandardMaterial({ color: '#393c42', roughness: 0.55, metalness: 0.3 });
  const creamFrameMat = new THREE.MeshStandardMaterial({ color: '#d8d2c3', roughness: 0.72 });
  const recessBrickMat = new THREE.MeshStandardMaterial({ color: '#8f836e', roughness: 0.92 });
  const yellowBollardMat = new THREE.MeshStandardMaterial({ color: '#e6c229', roughness: 0.4, metalness: 0.25 });
  const orangeConeMat = new THREE.MeshStandardMaterial({ color: '#e85d22', roughness: 0.55 });
  const whiteBandMat = new THREE.MeshStandardMaterial({ color: '#f0f0f0', roughness: 0.4 });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#543f2d', roughness: 0.96 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4c3e33', roughness: 0.92 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#4c7736', roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: '#5c8a3f', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#3e662d', roughness: 0.86 }),
  ];
  const shrubMats = [
    new THREE.MeshStandardMaterial({ color: '#3f6e2d', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#55843a', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#2f5722', roughness: 0.88 }),
  ];
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#d95b6a', roughness: 0.75 });
  const sidewalkTex = makeSidewalkTexture();
  sidewalkTex.repeat.set(16, 1);
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.88 });
  const concreteApronMat = new THREE.MeshStandardMaterial({ color: '#d6d3cb', roughness: 0.86 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#b4b1a9', roughness: 0.86 });
  const tactileMat = new THREE.MeshStandardMaterial({ color: '#a84f36', roughness: 0.82 });
  const manholeMat = new THREE.MeshStandardMaterial({ color: '#45484d', roughness: 0.65, metalness: 0.55 });

  // =========================================================================
  // 1. BAILEY HALL NORTH STAGEHOUSE FACADE (South side of Reservoir Ave)
  // Cleanly replaces/encloses the bare gray north half-cylinder from agQuadAthletics.js
  // OSM north wall sits at x = 352.3..383.8, z = -167.2..-149.5
  // =========================================================================
  const baileyY = getHeight(368.3, -166.3);
  const baileyTopY = 26.8; // cleanly covers cylinder top (26.19)
  const baileySink = 2.5;
  const baileyBaseH = 2.65;
  const baileyMidX = 368.3;
  const baileyW = 32.8; // x: 351.9 .. 384.7
  const baileyNorthZ = -166.2;
  const baileyDepth = 17.2; // z: -166.2 .. -149.0
  const baileyCenterZ = baileyNorthZ + baileyDepth / 2;

  // Full-height buff-tan brick stagehouse massing (no internal horizontal floors at camera height)
  const fullH = baileyTopY - (baileyY - baileySink);
  addBox(
    group,
    baileyW,
    fullH,
    baileyDepth,
    buffBrickMat,
    baileyMidX,
    baileyY - baileySink + fullH / 2,
    baileyCenterZ
  );

  // Lower rusticated buff-brick base as exterior perimeter wainscot (projects 0.18m)
  const lowerH = baileyBaseH + baileySink;
  const lowerMidY = baileyY + baileyBaseH - lowerH / 2;
  addBox(group, baileyW + 0.36, lowerH, 0.32, rusticatedBrickMat, baileyMidX, lowerMidY, baileyNorthZ - 0.12);
  addBox(group, 0.32, lowerH, baileyDepth + 0.32, rusticatedBrickMat, baileyMidX - baileyW / 2 - 0.12, lowerMidY, baileyCenterZ);
  addBox(group, 0.32, lowerH, baileyDepth + 0.32, rusticatedBrickMat, baileyMidX + baileyW / 2 + 0.12, lowerMidY, baileyCenterZ);

  // Weathered dark gray limestone water-table ledge as exterior perimeter molding
  const ledgeY = baileyY + baileyBaseH + 0.13;
  addBox(group, baileyW + 0.62, 0.26, 0.48, weatheredLedgeMat, baileyMidX, ledgeY, baileyNorthZ - 0.14);
  addBox(group, 0.48, 0.26, baileyDepth + 0.5, weatheredLedgeMat, baileyMidX - baileyW / 2 - 0.12, ledgeY, baileyCenterZ);
  addBox(group, 0.48, 0.26, baileyDepth + 0.5, weatheredLedgeMat, baileyMidX + baileyW / 2 + 0.12, ledgeY, baileyCenterZ);

  const upperStart = baileyY + baileyBaseH + 0.24;

  // Roofline limestone parapet coping
  addBox(
    group,
    baileyW + 0.45,
    0.42,
    baileyDepth + 0.45,
    limestoneMat,
    baileyMidX,
    baileyTopY + 0.21,
    baileyCenterZ
  );

  // Recessed backstage windows sitting right above the water-table ledge (sv_120, sv_180, sv_240)
  const baileyWindows = [
    { x: 355.2, w: 1.55, h: 1.75 },
    { x: 363.2, w: 1.85, h: 1.85 },
    { x: 367.8, w: 1.95, h: 1.85 },
    { x: 375.5, w: 1.6, h: 1.75 },
    { x: 381.0, w: 1.3, h: 1.65 },
  ];
  for (const w of baileyWindows) {
    const wy = upperStart + w.h / 2 + 0.05;
    addBox(group, w.w + 0.24, w.h + 0.22, 0.2, creamFrameMat, w.x, wy, baileyNorthZ - 0.06, 0, false);
    addBox(group, w.w, w.h, 0.12, windowGlassMat, w.x, wy, baileyNorthZ - 0.12, 0, false);
    // Window mullion
    addBox(group, 0.06, w.h, 0.14, creamFrameMat, w.x, wy, baileyNorthZ - 0.13, 0, false);
  }

  // Row of tall vertical recessed brick slots/louvers along upper third of north wall (sv_60, sv_120, sv_240)
  const slotY = baileyTopY - 3.0;
  for (let sx = 354.5; sx <= 382.5; sx += 1.65) {
    addBox(group, 0.62, 4.3, 0.26, recessBrickMat, sx, slotY, baileyNorthZ - 0.04, 0, false);
    addBox(group, 0.24, 4.3, 0.34, buffBrickMat, sx + 0.82, slotY, baileyNorthZ - 0.05, 0, false);
  }
  // Vertical slots on west return corner (visible in sv_240)
  for (let sz = -165.4; sz <= -159.8; sz += 1.35) {
    addBox(group, 0.26, 4.3, 0.56, recessBrickMat, baileyMidX - baileyW / 2 - 0.04, slotY, sz, 0, false);
  }

  // Small "NO PARKING" sign on Bailey Hall lower brick wall (sv_60, sv_120)
  if (typeof makeSignTexture === 'function') {
    const noParkTex = makeSignTexture('NO PARKING', '#f5f5f2', '#b31b1b', 256, 320);
    const noParkMat = new THREE.MeshStandardMaterial({ map: noParkTex, roughness: 0.45 });
    addBox(group, 0.42, 0.58, 0.04, noParkMat, 376.5, baileyY + 1.55, baileyNorthZ - 0.22, 0, false);
  }

  // Three bright yellow safety bollards protecting Bailey Hall NW corner (sv_240, sv_300)
  for (const [bx, bz] of [[351.2, -166.0], [351.2, -164.5], [351.2, -163.0]]) {
    const by = getHeight(bx, bz);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 1.35, 10), yellowBollardMat);
    bollard.position.set(bx, by + 0.42, bz);
    bollard.castShadow = true;
    group.add(bollard);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), yellowBollardMat);
    cap.position.set(bx, by + 1.1, bz);
    group.add(cap);
  }

  // Low brick retaining wall west of Bailey Hall along south edge of Reservoir Ave (sv_240, sv_300)
  const swWallY = getHeight(338, -166.0);
  addBox(group, 11.5, 2.3, 0.45, wallBrickMat, 338.5, swWallY - 0.35, -166.0);
  addBox(group, 11.6, 0.14, 0.54, limestoneMat, 338.5, swWallY + 0.85, -166.0);

  // =========================================================================
  // 2. SAVAGE HALL SOUTH FACADE ARCHITECTURAL DETAILS (North of Reservoir Ave)
  // OSM south face sits at x = 337.3..397.8, z = -183.8..-197.4
  // =========================================================================
  const savageY = getHeight(368.0, -183.8);
  const savageEaveY = savageY + 14.55; // 4 stories * 3.65m

  // Standing-seam zinc-gray metal mansard penthouse story along main central block (sv_0, sv_60, sv_300)
  const mansardW = 46.5; // x = 348.5 .. 395.0
  const mansardMidX = 371.75;
  const mansardD = 13.8;
  const mansardCenterZ = -190.6;
  const mansardH = 3.15;

  // Light limestone cornice band below mansard
  addBox(group, mansardW + 0.5, 0.34, mansardD + 0.5, limestoneMat, mansardMidX, savageEaveY, mansardCenterZ);
  // Metal standing-seam mansard box
  addBox(group, mansardW, mansardH, mansardD, mansardMat, mansardMidX, savageEaveY + mansardH / 2 + 0.15, mansardCenterZ);
  // Top metal coping trim
  addBox(group, mansardW + 0.3, 0.18, mansardD + 0.3, darkFrameMat, mansardMidX, savageEaveY + mansardH + 0.24, mansardCenterZ);

  // 9 punched penthouse windows on south mansard face (sv_0, sv_60)
  for (let i = 0; i < 9; i++) {
    const wx = 357.2 + i * 3.65;
    const wy = savageEaveY + mansardH * 0.55 + 0.15;
    addBox(group, 1.38, 1.55, 0.16, darkFrameMat, wx, wy, -183.68, 0, false);
    addBox(group, 1.14, 1.3, 0.18, windowGlassMat, wx, wy, -183.66, 0, false);
    addBox(group, 1.48, 0.12, 0.24, limestoneMat, wx, wy - 0.8, -183.65, 0, false);
  }

  // Vertical buff-brick piers / pilasters between window bays on Savage Hall south facade (sv_0)
  for (let px = 355.4; px <= 391.9; px += 3.65) {
    addBox(group, 0.42, 13.6, 0.28, buffBrickMat, px, savageY + 6.9, -183.72, 0, false);
  }

  // Projecting 1-story buff-brick entrance/utility vestibule on west-center south face (sv_0, sv_300)
  const vestX = 353.3;
  const vestZ = -181.6;
  const vestY = getHeight(vestX, vestZ);
  const vestH = 3.35;
  const vestSink = 2.0;
  addBox(group, 9.4, vestH + vestSink, 4.5, buffBrickMat, vestX, vestY + (vestH - vestSink) / 2, vestZ);
  addBox(group, 9.65, 0.2, 4.75, limestoneMat, vestX, vestY + vestH + 0.1, vestZ);
  // Utility door on south face of vestibule
  addBox(group, 1.15, 2.25, 0.12, darkFrameMat, 356.6, vestY + 1.12, vestZ + 2.24, 0, false);
  // Recessed dark glazed double-door Savage Hall entrance on east side of vestibule
  addBox(group, 2.4, 2.55, 0.22, darkFrameMat, 359.3, vestY + 1.28, -183.72, 0, false);
  addBox(group, 1.95, 2.15, 0.26, windowGlassMat, 359.3, vestY + 1.28, -183.7, 0, false);
  // Small mechanical vent on vestibule roof
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.38, 12), limestoneMat);
  vent.position.set(351.0, vestY + vestH + 0.35, vestZ);
  group.add(vent);

  // =========================================================================
  // 3. NORTH SIDEWALK, CURB, ENTRY APRON & TACTILE PAD (Reservoir Ave north)
  // =========================================================================
  const swSegments = 12;
  const swX0 = 330.0;
  const swX1 = 402.0;
  const swStep = (swX1 - swX0) / swSegments;
  for (let i = 0; i < swSegments; i++) {
    const cx = swX0 + (i + 0.5) * swStep;
    const cz = -174.55;
    const gy = getHeight(cx, cz);
    // Concrete sidewalk slab
    addBox(group, swStep + 0.05, 0.55, 2.55, sidewalkMat, cx, gy - 0.14, cz, 0, false);
    // Granite curb along road edge (z = -173.25)
    addBox(group, swStep + 0.05, 0.65, 0.22, curbMat, cx, gy - 0.12, -173.25, 0, false);
  }

  // Concrete entry apron leading from sidewalk to Savage Hall entrance (x = 355.0..360.8)
  const apronY = getHeight(358.0, -179.0);
  addBox(group, 5.8, 0.55, 8.2, concreteApronMat, 358.1, apronY - 0.14, -179.5, 0, false);
  // Terracotta/red tactile warning pad at curb cut (sv_300)
  const padY = getHeight(354.5, -173.7);
  addBox(group, 1.35, 0.06, 0.72, tactileMat, 354.5, padY + 0.14, -173.75, 0, false);

  // =========================================================================
  // 4. BUFF-BRICK RETAINING WALLS, IRON PICKET FENCES, STAIRS & BENCHES
  // =========================================================================
  // West retaining wall + black iron picket fence along sidewalk (sv_0, sv_240, sv_300)
  addBrickRetainingWallWithFence(group, getHeight, 331.0, -175.85, 355.6, -175.85, 1.15, wallBrickMat, limestoneMat, darkIronMat);
  // Return wall turning north at Savage Hall entry stairs
  addBrickRetainingWallWithFence(group, getHeight, 355.6, -175.85, 355.6, -179.2, 1.15, wallBrickMat, limestoneMat, darkIronMat);
  // Small white sign on west fence (sv_240)
  if (typeof makeSignTexture === 'function') {
    const fenceSignTex = makeSignTexture('SAVAGE HALL', '#f2f2ee', '#222222', 256, 128);
    const fenceSignMat = new THREE.MeshStandardMaterial({ map: fenceSignTex, roughness: 0.5 });
    const fsy = getHeight(344.0, -175.8);
    addBox(group, 0.62, 0.36, 0.04, fenceSignMat, 344.0, fsy + 1.85, -175.8, 0, false);
  }

  // Concrete entry stairs + black handrail descending to Savage Hall entry apron (sv_0, sv_300)
  const stairBaseY = getHeight(356.6, -178.4);
  for (let s = 0; s < 4; s++) {
    addBox(group, 0.42, 0.25 + s * 0.22, 1.8, concreteApronMat, 356.8 - s * 0.34, stairBaseY + (s * 0.22) / 2, -178.5);
  }
  // Low brick cheek wall north of stairs
  addBox(group, 1.8, 1.9, 0.38, wallBrickMat, 356.8, stairBaseY + 0.1, -179.55);
  addBox(group, 1.9, 0.14, 0.48, limestoneMat, 356.8, stairBaseY + 1.1, -179.55);
  // Handrail along stairs
  const rail = addBox(group, 1.65, 0.05, 0.05, darkIronMat, 356.3, stairBaseY + 1.15, -177.75);
  rail.rotation.z = -0.45;

  // Wooden campus bench #1 tucked beside cheek wall at Savage Hall entrance (sv_0, sv_300)
  addCampusBench(group, getHeight, 357.8, -180.55, Math.PI / 2, darkWoodMat, darkIronMat);

  // East retaining wall + black iron picket fence along sidewalk (sv_60, sv_120)
  addBrickRetainingWallWithFence(group, getHeight, 389.2, -175.85, 401.2, -175.85, 0.92, wallBrickMat, limestoneMat, darkIronMat);
  // Wooden campus bench #2 at west end of east retaining wall (sv_60, sv_120)
  addCampusBench(group, getHeight, 389.8, -176.25, 0, darkWoodMat, darkIronMat);

  // =========================================================================
  // 5. SAVAGE HALL FRONT GARDEN BED, SHRUBS & SCULPTURAL ORNAMENTAL TREES
  // =========================================================================
  // Mulch bed between sidewalk (z = -175.8) and Savage Hall (z = -183.6)
  const bedY = getHeight(374.5, -179.6);
  addBox(group, 28.0, 0.45, 7.6, mulchMat, 374.8, bedY - 0.14, -179.7, 0, false);

  // Two sculptural multi-stem ornamental trees (sv_0, sv_60, sv_300)
  // Positioned cleanly in Savage Hall front garden bed while keeping 180° camera orbit clear
  addOrnamentalTree(group, getHeight, 363.2, -180.5, 1.0, barkMat, leafMats, 11);
  addOrnamentalTree(group, getHeight, 380.6, -180.2, 1.2, barkMat, leafMats, 29);

  // Dense layered shrubs, bushes & flowering perennials across the garden bed
  const shrubs = [
    [362.2, -177.2, 0.72, 0.58, 0],
    [364.1, -177.0, 0.85, 0.68, 1],
    [366.5, -176.9, 0.74, 0.55, 2],
    [368.8, -177.4, 0.92, 0.72, 0],
    [371.5, -177.1, 0.88, 0.68, 1],
    [374.0, -177.3, 0.82, 0.64, 2],
    [376.8, -177.2, 0.95, 0.74, 0],
    [379.5, -177.4, 0.88, 0.68, 1],
    [382.5, -177.1, 0.92, 0.75, 2],
    [385.5, -177.3, 0.84, 0.66, 0],
    [387.8, -177.4, 0.72, 0.58, 1],
    [363.2, -181.2, 0.88, 0.72, 2],
    [369.5, -180.6, 1.05, 0.88, 1],
    [374.8, -181.0, 1.08, 0.85, 0],
    [384.2, -180.8, 0.98, 0.78, 1],
  ];
  for (let i = 0; i < shrubs.length; i++) {
    const [sx, sz, r, h, mi] = shrubs[i];
    const sy = getHeight(sx, sz);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), shrubMats[mi]);
    bush.scale.set(1.15, h / r, 1.05);
    bush.position.set(sx, sy + h * 0.45, sz);
    bush.rotation.y = i * 1.1;
    bush.castShadow = true;
    bush.receiveShadow = true;
    group.add(bush);

    // Subtle rose/perennial blossoms on front-row shrubs (sv_0, sv_60)
    if (i % 3 === 0 && i < 11) {
      for (let f = 0; f < 4; f++) {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), flowerMat);
        fl.position.set(
          sx + Math.cos(f * 1.7) * r * 0.75,
          sy + h * 0.65 + (f % 2) * 0.14,
          sz + Math.sin(f * 1.7) * r * 0.75
        );
        group.add(fl);
      }
    }
  }

  // Two black metal U-hoop bike racks near Savage Hall entrance (sv_300)
  for (const rx of [361.4, 362.1]) {
    const ry = getHeight(rx, -178.4);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 6, 12, Math.PI), darkIronMat);
    hoop.position.set(rx, ry + 0.35, -178.4);
    hoop.rotation.y = Math.PI / 2;
    group.add(hoop);
  }

  // =========================================================================
  // 6. CLASSIC CORNELL CAMPUS LAMP POSTS & RESERVOIR AVE ROADWAY DETAILS
  // =========================================================================
  addLampPost(group, lampMats, getHeight, 360.6, -175.9, darkIronMat); // Foreground north lamp (sv_0, sv_300)
  addLampPost(group, lampMats, getHeight, 390.9, -176.7, darkIronMat); // East north lamp (sv_60, sv_120)
  addLampPost(group, lampMats, getHeight, 342.2, -166.4, darkIronMat); // West south lamp (sv_240, sv_300)

  // Orange-and-white striped traffic cone on north shoulder of Reservoir Ave (sv_60, sv_120)
  const coneX = 376.5;
  const coneZ = -174.5;
  const coneY = getHeight(coneX, coneZ) + 0.26; // footpath ribbon surface above DEM
  addBox(group, 0.38, 0.06, 0.38, darkIronMat, coneX, coneY + 0.03, coneZ);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.72, 10), orangeConeMat);
  cone.position.set(coneX, coneY + 0.4, coneZ);
  cone.castShadow = true;
  group.add(cone);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.105, 0.14, 10), whiteBandMat);
  stripe.position.set(coneX, coneY + 0.5, coneZ);
  group.add(stripe);

  // Flush cast-iron manhole covers on Reservoir Ave & sidewalk (sv_60, sv_240, sv_300)
  for (const [mx, mz] of [[344.5, -169.5], [387.5, -174.1]]) {
    const my = getHeight(mx, mz);
    const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 14), manholeMat);
    mh.position.set(mx, my + 0.13, mz);
    group.add(mh);
  }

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
        lampGlassMat.emissiveIntensity += (glowTarget - lampGlassMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
