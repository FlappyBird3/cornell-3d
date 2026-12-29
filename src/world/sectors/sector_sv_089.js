import * as THREE from 'three';

export const BUILDING_OVERRIDES = {};

const HOUSE_326_POLY = [
  [59.93, -549.45], [59.54, -558.7], [61.29, -558.75], [61.09, -563.63],
  [72.22, -564.1], [72.4, -559.58], [73.74, -559.63], [73.85, -557.31],
  [72.5, -557.25], [72.75, -551.23], [70.21, -551.12], [70.22, -550.64],
  [64.57, -550.42], [64.59, -549.66],
];

const HOUSE_NW_POLY = [
  [15.18, -547.1], [13.07, -553.19], [19.26, -555.34], [20.37, -552.1],
  [33.19, -556.56], [35.99, -548.49], [19.28, -542.66], [17.46, -547.89],
];

function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function distToPolyEdge(x, z, poly) {
  let minD = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)) : 0;
    const d = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
    if (d < minD) minD = d;
  }
  return minD;
}

function isNearFootprint(x, z, clearance = 1.5) {
  for (const poly of [HOUSE_326_POLY, HOUSE_NW_POLY]) {
    if (pointInPoly(x, z, poly) || distToPolyEdge(x, z, poly) < clearance) return true;
  }
  return false;
}

function makeSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#d3d5d1';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    g.fillStyle = i % 2 === 0 ? 'rgba(155,158,152,0.22)' : 'rgba(235,237,232,0.22)';
    g.fillRect(x, y, 4, 4);
  }
  g.fillStyle = '#9ea19b';
  g.fillRect(0, 0, 256, 4);
  g.fillRect(0, 128, 256, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStuccoTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dfd9cb';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = (i * 59) % 256;
    const y = (i * 113) % 256;
    g.fillStyle = i % 3 === 0 ? 'rgba(165,158,142,0.22)' : 'rgba(242,238,226,0.24)';
    g.fillRect(x, y, 5, 5);
  }
  // Subtle mortar/masonry weathering streaks
  g.fillStyle = 'rgba(130,126,112,0.16)';
  for (let y = 0; y < 256; y += 32) {
    g.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCedarTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#b48a54';
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 24) {
    g.fillStyle = (x / 24) % 2 === 0 ? '#be945c' : '#a77d48';
    g.fillRect(x, 0, 22, 256);
    g.fillStyle = '#6f502a';
    g.fillRect(x + 22, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Deterministic pseudo-random helper so layout is stable across reloads
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Sample Fall Creek Drive polyline within ~40m of point 089 (46.3, -536.1)
function sampleRoadPolyline(pts) {
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const tx = dx / len;
    const tz = dz / len;
    // Right-hand (South / Gorge side) normal in Three.js (+X East, +Z South)
    const sx = -tz;
    const sz = tx;
    segs.push({ x0, z0, x1, z1, len, tx, tz, sx, sz, startDist: totalLen });
    totalLen += len;
  }

  function at(dist) {
    const d = Math.max(0, Math.min(totalLen, dist));
    let seg = segs[segs.length - 1];
    for (let i = 0; i < segs.length; i++) {
      if (d <= segs[i].startDist + segs[i].len + 1e-6) {
        seg = segs[i];
        break;
      }
    }
    const local = d - seg.startDist;
    return {
      x: seg.x0 + seg.tx * local,
      z: seg.z0 + seg.tz * local,
      tx: seg.tx,
      tz: seg.tz,
      sx: seg.sx,
      sz: seg.sz,
      angle: Math.atan2(seg.tx, seg.tz),
    };
  }

  return { totalLen, at };
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_089_fall_creek_dr';
  const rng = makeRng(890326);

  // Fall Creek Drive centerline spanning ~38m WSW and ~38m ENE from (46.3, -536.1)
  const roadPts = [
    [12.0, -518.7],
    [16.7, -521.1],
    [46.3, -536.1],
    [82.8, -549.8],
  ];
  const road = sampleRoadPolyline(roadPts);

  // Shared materials
  const sidewalkTex = makeSidewalkTexture();
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.88 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#c4c6c2', roughness: 0.9 });
  const gutterMat = new THREE.MeshStandardMaterial({ color: '#cfd1cc', roughness: 0.92 });
  const galvMat = new THREE.MeshStandardMaterial({ color: '#b9c0c7', roughness: 0.36, metalness: 0.72 });
  const postSteelMat = new THREE.MeshStandardMaterial({ color: '#8f969e', roughness: 0.48, metalness: 0.65 });
  const spacerMat = new THREE.MeshStandardMaterial({ color: '#3b3732', roughness: 0.85 });
  const blackIronMat = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.42, metalness: 0.78 });
  const stuccoMat = new THREE.MeshStandardMaterial({ map: makeStuccoTexture(), roughness: 0.9 });
  const stuccoCapMat = new THREE.MeshStandardMaterial({ color: '#c8c2b5', roughness: 0.88 });
  const cedarMat = new THREE.MeshStandardMaterial({ map: makeCedarTexture(), roughness: 0.86 });
  const cedarPostMat = new THREE.MeshStandardMaterial({ color: '#8c6638', roughness: 0.88 });
  const bluestoneMat = new THREE.MeshStandardMaterial({ color: '#6b7075', roughness: 0.92 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#46382b', roughness: 0.94 });
  const darkBarkMat = new THREE.MeshStandardMaterial({ color: '#352b22', roughness: 0.95 });
  const utilityWoodMat = new THREE.MeshStandardMaterial({ color: '#5c4632', roughness: 0.9 });
  const whiteBlossomMat = new THREE.MeshStandardMaterial({ color: '#eef2e8', roughness: 0.75 });
  const roofShingleMat = new THREE.MeshStandardMaterial({ color: '#3d4148', roughness: 0.86 });
  const stoneChimneyMat = new THREE.MeshStandardMaterial({ color: '#847e74', roughness: 0.92 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: '#26332a', roughness: 0.75 });

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#3b6b28', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#4c8031', roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: '#5d9438', roughness: 0.80 }),
    new THREE.MeshStandardMaterial({ color: '#2f5820', roughness: 0.86 }),
  ];

  // Helper to place an oriented box between two world points along a slope
  function addSpanMesh(x0, y0, z0, x1, y1, z1, width, height, mat, castShadow = true) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.05) return null;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, len + 0.06), mat);
    mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    mesh.lookAt(x1, y1, z1);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // =========================================================================
  // 1. SOUTH (GORGE) SIDE: Concrete Sidewalk + Curb + Galvanized W-Beam
  //    Guardrail + Black Wrought-Iron Gorge Safety Fence
  // =========================================================================
  const stepLen = 2.0;
  const numSegs = Math.floor(road.totalLen / stepLen);
  const picketMatrices = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < numSegs; i++) {
    const d0 = i * stepLen;
    const d1 = Math.min(road.totalLen, (i + 1) * stepLen);
    const p0 = road.at(d0);
    const p1 = road.at(d1);

    // Road edge reference height (so sidewalk aligns flush with Fall Creek Drive)
    const r0x = p0.x + p0.sx * 3.5;
    const r0z = p0.z + p0.sz * 3.5;
    const r1x = p1.x + p1.sx * 3.5;
    const r1z = p1.z + p1.sz * 3.5;
    const ry0 = getHeight(r0x, r0z);
    const ry1 = getHeight(r1x, r1z);

    // Concrete sidewalk slab (offset +3.35m to +5.40m, center +4.38m, sunk 1.8m into gorge slope)
    const sw0x = p0.x + p0.sx * 4.38;
    const sw0z = p0.z + p0.sz * 4.38;
    const sw1x = p1.x + p1.sx * 4.38;
    const sw1z = p1.z + p1.sz * 4.38;
    const swTop0 = Math.max(ry0, getHeight(sw0x, sw0z)) + 0.16;
    const swTop1 = Math.max(ry1, getHeight(sw1x, sw1z)) + 0.16;

    // Thick retaining skirt under sidewalk so it never floats on the steep gorge slope
    addSpanMesh(sw0x, swTop0 - 1.1, sw0z, sw1x, swTop1 - 1.1, sw1z, 2.08, 2.2, curbMat, false);
    // Clean concrete sidewalk surface on top
    addSpanMesh(sw0x, swTop0 + 0.02, sw0z, sw1x, swTop1 + 0.02, sw1z, 2.02, 0.08, sidewalkMat, false);

    // Concrete gutter apron along NORTH edge of Fall Creek Drive (offset -3.85m)
    const ng0x = p0.x - p0.sx * 3.85;
    const ng0z = p0.z - p0.sz * 3.85;
    const ng1x = p1.x - p1.sx * 3.85;
    const ng1z = p1.z - p1.sz * 3.85;
    const ngY0 = Math.max(getHeight(p0.x - p0.sx * 3.5, p0.z - p0.sz * 3.5), getHeight(ng0x, ng0z)) + 0.14;
    const ngY1 = Math.max(getHeight(p1.x - p1.sx * 3.5, p1.z - p1.sz * 3.5), getHeight(ng1x, ng1z)) + 0.14;
    addSpanMesh(ng0x, ngY0 - 0.5, ng0z, ng1x, ngY1 - 0.5, ng1z, 1.15, 1.12, gutterMat, false);

    // Galvanized W-beam guardrail (offset +5.62m)
    const gr0x = p0.x + p0.sx * 5.62;
    const gr0z = p0.z + p0.sz * 5.62;
    const gr1x = p1.x + p1.sx * 5.62;
    const gr1z = p1.z + p1.sz * 5.62;
    const grBase0 = swTop0;
    const grBase1 = swTop1;

    // Upper and lower corrugation ribs of the W-beam
    addSpanMesh(gr0x, grBase0 + 0.72, gr0z, gr1x, grBase1 + 0.72, gr1z, 0.11, 0.14, galvMat, true);
    addSpanMesh(gr0x, grBase0 + 0.54, gr0z, gr1x, grBase1 + 0.54, gr1z, 0.11, 0.14, galvMat, true);
    addSpanMesh(gr0x, grBase0 + 0.63, gr0z, gr1x, grBase1 + 0.63, gr1z, 0.06, 0.10, postSteelMat, false);

    // Guardrail steel post + spacer block every 2.0m
    const postX = p0.x + p0.sx * 5.78;
    const postZ = p0.z + p0.sz * 5.78;
    const postH = 2.4;
    const postMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, postH, 0.12), postSteelMat);
    postMesh.position.set(postX, grBase0 + 0.85 - postH * 0.5, postZ);
    postMesh.castShadow = true;
    group.add(postMesh);

    const spacer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), spacerMat);
    spacer.position.set(p0.x + p0.sx * 5.70, grBase0 + 0.64, p0.z + p0.sz * 5.70);
    group.add(spacer);

    // Black wrought-iron gorge safety fence (offset +6.45m, right behind guardrail)
    const fn0x = p0.x + p0.sx * 6.45;
    const fn0z = p0.z + p0.sz * 6.45;
    const fn1x = p1.x + p1.sx * 6.45;
    const fn1z = p1.z + p1.sz * 6.45;
    const fnBase0 = Math.min(swTop0, getHeight(fn0x, fn0z) + 0.25);
    const fnBase1 = Math.min(swTop1, getHeight(fn1x, fn1z) + 0.25);

    // Top, mid, and bottom horizontal iron rails
    addSpanMesh(fn0x, fnBase0 + 1.52, fn0z, fn1x, fnBase1 + 1.52, fn1z, 0.055, 0.055, blackIronMat, true);
    addSpanMesh(fn0x, fnBase0 + 1.32, fn0z, fn1x, fnBase1 + 1.32, fn1z, 0.045, 0.045, blackIronMat, false);
    addSpanMesh(fn0x, fnBase0 + 0.22, fn0z, fn1x, fnBase1 + 0.22, fn1z, 0.05, 0.05, blackIronMat, false);

    // Fence square post every 2.0m (sunk deep into gorge slope)
    const fPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.1, 0.08), blackIronMat);
    fPost.position.set(fn0x, fnBase0 + 1.58 - 1.55, fn0z);
    fPost.castShadow = true;
    group.add(fPost);

    // Collect instanced vertical pickets along this 2m span (10 pickets per 2m = 0.2m spacing)
    for (let k = 1; k <= 10; k++) {
      const f = k / 10;
      const px = fn0x + (fn1x - fn0x) * f;
      const pz = fn0z + (fn1z - fn0z) * f;
      const py = fnBase0 + (fnBase1 - fnBase0) * f;
      dummy.position.set(px, py + 0.88, pz);
      dummy.rotation.set(0, p0.angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      picketMatrices.push(dummy.matrix.clone());
    }
  }

  // Build single InstancedMesh for all black iron fence pickets
  if (picketMatrices.length > 0) {
    const picketGeo = new THREE.BoxGeometry(0.026, 1.48, 0.026);
    const picketInst = new THREE.InstancedMesh(picketGeo, blackIronMat, picketMatrices.length);
    picketInst.castShadow = true;
    for (let i = 0; i < picketMatrices.length; i++) {
      picketInst.setMatrixAt(i, picketMatrices[i]);
    }
    picketInst.instanceMatrix.needsUpdate = true;
    group.add(picketInst);
  }

  // =========================================================================
  // 2. NORTH (UPHILL) SIDE: Stacked Bluestone Steps, Cedar Privacy Fence
  //    with Lattice Top, and Ivy-Draped Pale Cream Stucco Retaining Wall
  // =========================================================================

  // 2A. Rustic stacked Ithaca bluestone steps ascending the bank right at 0°/300° (d ≈ 32..36m)
  {
    const stepBase = road.at(33.5);
    for (let s = 0; s < 5; s++) {
      const off = 4.5 + s * 0.55;
      const sx = stepBase.x - stepBase.sx * off;
      const sz = stepBase.z - stepBase.sz * off;
      const sy = getHeight(sx, sz);
      const slabW = 1.65 - s * 0.06;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(slabW, 0.36, 0.64), bluestoneMat);
      slab.position.set(sx, sy + 0.14, sz);
      slab.rotation.y = stepBase.angle + Math.PI * 0.5 + (s % 2 === 0 ? 0.04 : -0.03);
      slab.castShadow = true;
      slab.receiveShadow = true;
      group.add(slab);
    }
  }

  // 2B. Natural Cedar Wood Privacy Fence with Lattice Top (d = 26m to 39m, offset -6.4m)
  {
    const fenceSegs = 6;
    const dStart = 26.0;
    const dEnd = 39.0;
    const segStep = (dEnd - dStart) / fenceSegs;
    for (let i = 0; i < fenceSegs; i++) {
      const p0 = road.at(dStart + i * segStep);
      const p1 = road.at(dStart + (i + 1) * segStep);
      const x0 = p0.x - p0.sx * 6.4;
      const z0 = p0.z - p0.sz * 6.4;
      const x1 = p1.x - p1.sx * 6.4;
      const z1 = p1.z - p1.sz * 6.4;
      const y0 = getHeight(x0, z0);
      const y1 = getHeight(x1, z1);

      // Solid cedar lower panel (sunk 1.2m into bank)
      addSpanMesh(x0, y0 + 0.4, z0, x1, y1 + 0.4, z1, 0.14, 2.6, cedarMat, true);
      // Top cap rail above lattice zone
      addSpanMesh(x0, y0 + 2.15, z0, x1, y1 + 2.15, z1, 0.16, 0.08, cedarPostMat, true);
      // Mid rail below lattice zone
      addSpanMesh(x0, y0 + 1.72, z0, x1, y1 + 1.72, z1, 0.16, 0.08, cedarPostMat, false);

      // Fence wood post
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 0.18), cedarPostMat);
      post.position.set(x0, y0 + 0.45, z0);
      post.castShadow = true;
      group.add(post);
    }
  }

  // 2C. Pale Cream Stucco / Stone Retaining Wall with Cascading Green Ivy (d = 39m to 74m, offset -5.4m)
  {
    const wallSegs = 14;
    const dStart = 39.0;
    const dEnd = 74.0;
    const segStep = (dEnd - dStart) / wallSegs;
    for (let i = 0; i < wallSegs; i++) {
      const p0 = road.at(dStart + i * segStep);
      const p1 = road.at(dStart + (i + 1) * segStep);
      const x0 = p0.x - p0.sx * 5.4;
      const z0 = p0.z - p0.sz * 5.4;
      const x1 = p1.x - p1.sx * 5.4;
      const z1 = p1.z - p1.sz * 5.4;
      const y0 = getHeight(x0, z0);
      const y1 = getHeight(x1, z1);

      // Main stucco masonry wall (2.2m visible above bank + 2.0m foundation sunk into slope)
      addSpanMesh(x0, y0 + 0.15, z0, x1, y1 + 0.15, z1, 0.55, 4.2, stuccoMat, true);
      // Weathered stone coping cap
      addSpanMesh(x0, y0 + 2.28, z0, x1, y1 + 2.28, z1, 0.68, 0.16, stuccoCapMat, true);

      // Cascading ivy clusters draping over the retaining wall face & top
      if (i % 2 === 0 || i === 3 || i === 9) {
        const mx = (x0 + x1) * 0.5 + p0.sx * 0.34;
        const mz = (z0 + z1) * 0.5 + p0.sz * 0.34;
        const my = (y0 + y1) * 0.5 + 1.45;
        const ivyMat = foliageMats[i % foliageMats.length];
        const ivy = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.65 + (i % 3) * 0.18, 1),
          ivyMat
        );
        ivy.scale.set(0.45, 1.35, 1.4);
        ivy.position.set(mx, my, mz);
        ivy.rotation.y = p0.angle;
        group.add(ivy);
      }
    }
  }

  // =========================================================================
  // 3. ORGANIC DECIDUOUS TREES, GORGE CANOPY & LUSH BANK SHRUBBERY
  // =========================================================================
  function addDeciduousTree(x, z, height = 11.5, crownR = 4.2, leanX = 0, leanZ = 0, multiTrunk = false) {
    const y = getHeight(x, z);
    const treeGroup = new THREE.Group();
    treeGroup.position.set(x, y, z);

    const trunkH = height * 0.58;
    const baseR = Math.max(0.22, height * 0.028);
    const trunkGeo = new THREE.CylinderGeometry(baseR * 0.55, baseR * 1.15, trunkH + 2.2, 7);
    const trunk = new THREE.Mesh(trunkGeo, rng() > 0.4 ? barkMat : darkBarkMat);
    trunk.position.set(leanX * 0.4, trunkH * 0.5 - 1.1, leanZ * 0.4);
    trunk.rotation.z = -leanX * 0.08;
    trunk.rotation.x = leanZ * 0.08;
    trunk.castShadow = true;
    treeGroup.add(trunk);

    if (multiTrunk) {
      const fork = new THREE.Mesh(
        new THREE.CylinderGeometry(baseR * 0.4, baseR * 0.85, trunkH * 0.9 + 1.5, 6),
        barkMat
      );
      fork.position.set(-leanX * 0.35 + 0.5, trunkH * 0.42 - 0.8, -leanZ * 0.35 + 0.3);
      fork.rotation.z = 0.22;
      fork.rotation.x = -0.14;
      fork.castShadow = true;
      treeGroup.add(fork);
    }

    // Layered organic foliage puffs for realistic summer canopy
    const puffs = 5;
    for (let p = 0; p < puffs; p++) {
      const a = (p / puffs) * Math.PI * 2 + rng() * 0.8;
      const dist = p === 0 ? 0 : crownR * (0.35 + rng() * 0.32);
      const pr = crownR * (p === 0 ? 0.72 : 0.48 + rng() * 0.22);
      const puff = new THREE.Mesh(
        new THREE.IcosahedronGeometry(pr, 1),
        foliageMats[Math.floor(rng() * foliageMats.length)]
      );
      puff.scale.set(1.0 + rng() * 0.25, 0.72 + rng() * 0.2, 1.0 + rng() * 0.25);
      puff.position.set(
        leanX + Math.cos(a) * dist,
        trunkH + (p === 0 ? pr * 0.35 : (rng() - 0.3) * pr * 0.7),
        leanZ + Math.sin(a) * dist
      );
      puff.castShadow = true;
      puff.receiveShadow = true;
      treeGroup.add(puff);
    }

    group.add(treeGroup);
  }

  function addShrubCluster(x, z, radius = 1.4, withBlossoms = false) {
    const y = getHeight(x, z);
    const mat = foliageMats[Math.floor(rng() * foliageMats.length)];
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 1), mat);
    bush.scale.set(1.25, 0.68 + rng() * 0.22, 1.15);
    bush.position.set(x, y + radius * 0.28 - 0.25, z);
    bush.rotation.y = rng() * Math.PI * 2;
    bush.castShadow = true;
    bush.receiveShadow = true;
    group.add(bush);

    if (withBlossoms) {
      for (let b = 0; b < 4; b++) {
        const ba = rng() * Math.PI * 2;
        const br = radius * 0.55;
        const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + rng() * 0.14, 0), whiteBlossomMat);
        fl.position.set(x + Math.cos(ba) * br, y + radius * 0.52, z + Math.sin(ba) * br);
        group.add(fl);
      }
    }
  }

  // 3A. Signature leaning multi-trunk maple at the cedar-fence/stucco-wall junction (sv_0 & sv_60)
  {
    const p = road.at(38.5);
    addDeciduousTree(p.x - p.sx * 5.2, p.z - p.sz * 5.2, 12.5, 4.8, p.sx * 1.4, p.sz * 1.4, true);
  }

  // 3B. North embankment shade trees & dense flowering shrubbery along the entire ~75m span
  for (let d = 4; d <= road.totalLen - 2; d += 7.2) {
    const p = road.at(d);
    const offTree = 6.8 + rng() * 4.5;
    const tx = p.x - p.sx * offTree;
    const tz = p.z - p.sz * offTree;
    const th = 10.5 + rng() * 4.5;
    const tr = 3.8 + rng() * 1.6;
    const lx = p.sx * (0.4 + rng() * 0.7);
    const lz = p.sz * (0.4 + rng() * 0.7);
    const multi = rng() > 0.65;
    if (isNearFootprint(tx, tz, 1.5)) continue;
    addDeciduousTree(tx, tz, th, tr, lx, lz, multi);
  }

  // Extra screening trees in front of the NW house (x=18..36, z=-540..-548) seen in sv_300 & sv_240
  const nwTrees = [
    [24.5, -536.0, 12.0, 4.6],
    [32.0, -540.5, 13.0, 5.0],
    [38.5, -544.0, 11.5, 4.4],
    [16.0, -531.0, 11.0, 4.2],
    [54.5, -547.5, 12.5, 4.6],
    [62.0, -549.2, 10.5, 3.8],
    [73.5, -552.5, 11.8, 4.4],
  ];
  for (const [tx, tz, th, tr] of nwTrees) {
    if (isNearFootprint(tx, tz, 1.5)) continue;
    addDeciduousTree(tx, tz, th, tr, 0.3, 0.5, false);
  }

  // Dense lush groundcover & shrubs blanketing the north embankment (offset -4.7m to -6.2m)
  for (let d = 2; d <= road.totalLen - 1; d += 2.6) {
    // Keep clear sightline around the bluestone steps (d ≈ 31.8..35.4)
    if (d > 31.8 && d < 35.4) continue;
    const p = road.at(d);
    const off = 4.8 + rng() * 1.1;
    const sx = p.x - p.sx * off;
    const sz = p.z - p.sz * off;
    const rad = 1.1 + rng() * 0.55;
    const isBlossomZone = d >= 24 && d <= 36;
    const hasBlossom = isBlossomZone && rng() > 0.45;
    if (isNearFootprint(sx, sz, 1.5)) continue;
    addShrubCluster(sx, sz, rad, hasBlossom);
  }

  // 3C. Dense lush Fall Creek Gorge canopy & understory behind the black wrought-iron fence
  //     (offset +8.2m to +17.5m on the south gorge slope — visible in sv_60, sv_120, sv_180, sv_240)
  for (let d = 2; d <= road.totalLen; d += 5.4) {
    const p = road.at(d);
    // Front row of tall gorge trees right behind the iron fence
    const off1 = 8.4 + rng() * 2.4;
    addDeciduousTree(
      p.x + p.sx * off1,
      p.z + p.sz * off1,
      11.5 + rng() * 4.5,
      4.0 + rng() * 1.5,
      -p.sx * 0.5,
      -p.sz * 0.5,
      rng() > 0.6
    );
    // Second lower-slope row further down the gorge rim for lush depth
    if (Math.floor(d / 5.4) % 2 === 0) {
      const off2 = 13.5 + rng() * 3.5;
      addDeciduousTree(
        p.x + p.sx * off2,
        p.z + p.sz * off2,
        13.5 + rng() * 4.0,
        4.6 + rng() * 1.4,
        0,
        0,
        false
      );
    }
    // Understory shrubs right behind the wrought-iron fence
    const uOff = 7.2 + rng() * 1.2;
    addShrubCluster(p.x + p.sx * uOff, p.z + p.sz * uOff, 1.25 + rng() * 0.5, false);
  }

  // =========================================================================
  // 4. HISTORIC HOUSE DETAILS: 326 Fall Creek Dr (67.8, -555.8)
  //    Stone chimney, pitched gable dormer & dark-green shutters visible above
  //    the stucco wall in sv_0 & sv_60
  // =========================================================================
  {
    const hx = 66.8;
    const hz = -555.8;
    const baseMaxY = Math.max(
      getHeight(60.0, -549.5),
      getHeight(73.5, -551.2),
      getHeight(61.1, -563.6),
      getHeight(72.2, -564.1)
    );
    const eaveY = baseMaxY + 12.8;

    // Stone chimney rising on the east-southeast flank of 326 Fall Creek Dr (visible in sv_60)
    const chimX = 73.2;
    const chimZ = -553.8;
    const chimBase = getHeight(chimX, chimZ) - 2.0;
    const chimTop = eaveY + 3.4;
    const chimH = chimTop - chimBase;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.45, chimH, 1.85), stoneChimneyMat);
    chimney.position.set(chimX, chimBase + chimH * 0.5, chimZ);
    chimney.castShadow = true;
    chimney.receiveShadow = true;
    group.add(chimney);

    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.22, 2.05), stuccoCapMat);
    chimCap.position.set(chimX, chimTop + 0.1, chimZ);
    group.add(chimCap);

    // Pitched shingle roof overhang & front gable accent aligned to the real south polygon edge
    const southEdges = [
      { a: [59.93, -549.45], b: [64.59, -549.66], winX: 62.25 },
      { a: [64.57, -550.42], b: [70.22, -550.64], winX: 67.4 },
      { a: [70.21, -551.12], b: [72.75, -551.23], winX: 71.48 },
    ];
    const mainEdge = southEdges[1];
    const wallYaw = Math.atan2(-(mainEdge.b[1] - mainEdge.a[1]), mainEdge.b[0] - mainEdge.a[0]);

    const gableW = 6.2;
    const gableH = 2.6;
    const gableGeo = new THREE.ConeGeometry(gableW * 0.65, gableH, 4);
    gableGeo.rotateY(Math.PI / 4);
    const gable = new THREE.Mesh(gableGeo, roofShingleMat);
    gable.scale.set(1.15, 1.0, 0.85);
    gable.position.set(hx, eaveY + gableH * 0.5 - 0.1, hz + 3.2);
    gable.rotation.y = wallYaw;
    gable.castShadow = true;
    group.add(gable);

    // Dark-green historic shutters projected onto each real south polygon edge, 0.05m proud
    for (const edge of southEdges) {
      const dx = edge.b[0] - edge.a[0];
      const dz = edge.b[1] - edge.a[1];
      const len = Math.hypot(dx, dz);
      const tx = dx / len;
      const tz = dz / len;
      // Outward south (+Z) normal
      let nx = -tz;
      let nz = tx;
      if (nz < 0) { nx = -nx; nz = -nz; }
      const edgeYaw = Math.atan2(-dz, dx);
      const tWin = Math.max(0.2, Math.min(0.8, (edge.winX - edge.a[0]) / dx));
      const wx = edge.a[0] + dx * tWin;
      const wz = edge.a[1] + dz * tWin;
      for (const side of [-0.72, 0.72]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.75, 0.1), shutterMat);
        sh.position.set(wx + tx * side + nx * 0.05, eaveY - 2.2, wz + tz * side + nz * 0.05);
        sh.rotation.y = edgeYaw;
        group.add(sh);
      }
    }
  }

  // =========================================================================
  // 5. WOODEN UTILITY POLE & STREETLIGHT ON ENE CURVE (visible in sv_60/120)
  // =========================================================================
  const lampGlow = new THREE.MeshStandardMaterial({
    color: '#fff4d6',
    emissive: '#ffd078',
    emissiveIntensity: 0.3,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd288,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  {
    const p = road.at(road.totalLen - 3.0);
    const px = p.x - p.sx * 4.5;
    const pz = p.z - p.sz * 4.5;
    const py = getHeight(px, pz);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 10.5, 8), utilityWoodMat);
    pole.position.set(px, py + 4.25, pz);
    pole.castShadow = true;
    group.add(pole);

    // Crossarm near top
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.14), utilityWoodMat);
    cross.position.set(px, py + 8.6, pz);
    cross.rotation.y = p.angle;
    group.add(cross);

    // Streetlight mast arm projecting toward Fall Creek Drive
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.2, 6), postSteelMat);
    arm.position.set(px + p.sx * 1.0, py + 7.5, pz + p.sz * 1.0);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = Math.atan2(-p.sz, p.sx);
    group.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), lampGlow);
    head.position.set(px + p.sx * 2.0, py + 7.42, pz + p.sz * 2.0);
    group.add(head);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), warmHaloMat);
    halo.position.set(px + p.sx * 2.0, py + 7.34, pz + p.sz * 2.0);
    halo.scale.set(1.2, 0.72, 1.2);
    halo.castShadow = false;
    halo.receiveShadow = false;
    group.add(halo);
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
        lampGlow.emissiveIntensity += (glowTarget - lampGlow.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
