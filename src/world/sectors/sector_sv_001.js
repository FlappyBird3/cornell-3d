import * as THREE from 'three';

// Street View Point 001 — Stewart Avenue (799 Stewart Ave, south approach to Stewart Ave Bridge)
// GPS: 42.451899, -76.490057 | Simulator Local Coords: x = -448.2, z = -434.1
export const BUILDING_OVERRIDES = {
  'Rockledge': {
    wallColor: '#b5ab98',
    trimColor: '#4b372b',
    roofColor: '#9a6e54',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    stories: 3,
    hasDormers: false,
    hasPortico: false,
  },
  'Sigma Alpha Epsilon Fraternity': {
    wallColor: '#8f8b80',
    trimColor: '#4a3c31',
    roofColor: '#43474f',
    roofStyle: 'gothic_steep',
    windowStyle: 'brick_punched',
    stories: 3,
    hasDormers: true,
    hasPortico: false,
  },
  'Phi Gamma Delta Fraternity': {
    wallColor: '#9e5645',
    trimColor: '#4a3b32',
    roofColor: '#3f434a',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
    stories: 3,
    hasDormers: true,
    hasPortico: false,
  },
};

function makeBluestoneTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#383d42';
  g.fillRect(0, 0, 512, 256);

  const tones = ['#5c646c', '#6b7278', '#4f575e', '#767d82', '#565c61', '#63696e'];
  let y = 0;
  let row = 0;
  while (y < 256) {
    const rh = 10 + ((row * 7) % 10);
    let x = -((row * 29) % 42);
    let col = 0;
    while (x < 512) {
      const rw = 34 + (((row * 13 + col * 19) % 48));
      g.fillStyle = tones[(row * 5 + col * 3) % tones.length];
      g.fillRect(x + 1, y + 1, rw - 2, rh - 2);
      // subtle horizontal shale striation
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(x + 2, y + 2, rw - 4, 2);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(x + 1, y + rh - 2, rw - 2, 1);
      x += rw;
      col++;
    }
    y += rh;
    row++;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function makeArrowSignTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#e8b923';
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#181818';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 240, 112);
  // Bold left arrow
  g.fillStyle = '#181818';
  g.beginPath();
  g.moveTo(42, 64);
  g.lineTo(106, 26);
  g.lineTo(106, 48);
  g.lineTo(214, 48);
  g.lineTo(214, 80);
  g.lineTo(106, 80);
  g.lineTo(106, 102);
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePedCrosswalkTexture() {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#c8e024';
  g.fillRect(0, 0, 192, 192);
  g.strokeStyle = '#181818';
  g.lineWidth = 8;
  g.strokeRect(10, 10, 172, 172);
  // Stylized pedestrian silhouette
  g.fillStyle = '#181818';
  g.beginPath();
  g.arc(98, 46, 14, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 14;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(96, 62);
  g.lineTo(90, 108);
  g.moveTo(94, 72);
  g.lineTo(66, 98);
  g.moveTo(94, 72);
  g.lineTo(124, 96);
  g.moveTo(90, 108);
  g.lineTo(70, 154);
  g.moveTo(90, 108);
  g.lineTo(116, 152);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNoticeSignTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#2b7060';
  g.fillRect(0, 0, 128, 96);
  g.strokeStyle = '#d8e6df';
  g.lineWidth = 4;
  g.strokeRect(5, 5, 118, 86);
  g.fillStyle = '#eef5f0';
  g.font = 'bold 16px sans-serif';
  g.textAlign = 'center';
  g.fillText('GORGE', 64, 38);
  g.fillText('SAFETY', 64, 62);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_001_stewart_ave';
  const getH = (x, z) => ctx.getHeight(x, z);

  // Shared materials
  const stoneTex = makeBluestoneTexture();
  const bluestoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.92,
    metalness: 0.04,
  });
  const stoneCapMat = new THREE.MeshStandardMaterial({
    color: 0x6c7378,
    roughness: 0.88,
    metalness: 0.05,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xb5b0a6,
    roughness: 0.9,
    metalness: 0.02,
  });
  const curbGraniteMat = new THREE.MeshStandardMaterial({
    color: 0x87837a,
    roughness: 0.88,
    metalness: 0.04,
  });
  const sageRailMat = new THREE.MeshStandardMaterial({
    color: 0x7c9a74,
    roughness: 0.62,
    metalness: 0.28,
  });
  const wroughtIronMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d21,
    roughness: 0.55,
    metalness: 0.52,
  });
  const poleWoodMat = new THREE.MeshStandardMaterial({
    color: 0x574b3f,
    roughness: 0.92,
    metalness: 0.02,
  });
  const transformerMat = new THREE.MeshStandardMaterial({
    color: 0x7d848b,
    roughness: 0.5,
    metalness: 0.45,
  });
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x1c1e22,
    roughness: 0.7,
    metalness: 0.3,
  });
  const metalPostMat = new THREE.MeshStandardMaterial({
    color: 0x8c9298,
    roughness: 0.48,
    metalness: 0.62,
  });
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x52463a,
    roughness: 0.94,
  });
  const pineBarkMat = new THREE.MeshStandardMaterial({
    color: 0x45382e,
    roughness: 0.95,
  });
  const snagBarkMat = new THREE.MeshStandardMaterial({
    color: 0x9b9488,
    roughness: 0.92,
  });
  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: 0x2f5e28, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: 0x3d702f, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x4e8236, roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: 0x264c24, roughness: 0.88 }),
  ];
  const shrubMats = [
    new THREE.MeshStandardMaterial({ color: 0x3b6e29, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x4c8032, roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: 0x315c24, roughness: 0.89 }),
  ];

  // Helper: add a segmented wall / curb / fence along a polyline
  function buildBluestoneRetainingWall(pts, wallHeight = 1.65, thickness = 0.75) {
    const wallGroup = new THREE.Group();
    const sink = 2.1;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const h1 = getH(x1, z1);
      const h2 = getH(x2, z2);
      const baseH = Math.min(h1, h2);
      const topH = Math.max(h1, h2) + wallHeight;
      const totalH = (topH - baseH) + sink;

      const geo = new THREE.BoxGeometry(len + 0.16, totalH, thickness);
      const mesh = new THREE.Mesh(geo, bluestoneMat);
      mesh.position.set(mx, baseH - sink + totalH * 0.5, mz);
      mesh.rotation.y = -Math.atan2(dz, dx);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      wallGroup.add(mesh);

      // Rough stone coping cap along top
      const capGeo = new THREE.BoxGeometry(len + 0.2, 0.16, thickness + 0.12);
      const cap = new THREE.Mesh(capGeo, stoneCapMat);
      cap.position.set(mx, topH + 0.06, mz);
      cap.rotation.y = -Math.atan2(dz, dx);
      cap.castShadow = true;
      cap.receiveShadow = true;
      wallGroup.add(cap);
    }
    group.add(wallGroup);
  }

  function buildConcreteCurb(pts, mat = curbGraniteMat, height = 0.22, width = 0.28) {
    const curbGroup = new THREE.Group();
    const sink = 0.9;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const segLen = Math.hypot(x2 - x1, z2 - z1);
      const subSteps = Math.max(1, Math.ceil(segLen / 2.5));
      for (let s = 0; s < subSteps; s++) {
        const t0 = s / subSteps;
        const t1 = (s + 1) / subSteps;
        const ax = x1 + (x2 - x1) * t0;
        const az = z1 + (z2 - z1) * t0;
        const bx = x1 + (x2 - x1) * t1;
        const bz = z1 + (z2 - z1) * t1;
        const y1 = getH(ax, az);
        const y2 = getH(bx, bz);
        const dx = bx - ax;
        const dy = y2 - y1;
        const dz = bz - az;
        const horizLen = Math.hypot(dx, dz);
        const fullLen = Math.hypot(dx, dy, dz);
        if (fullLen < 0.15) continue;
        const mx = (ax + bx) * 0.5;
        const my = (y1 + y2) * 0.5;
        const mz = (az + bz) * 0.5;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(fullLen + 0.08, height + sink, width), mat);
        mesh.position.set(mx, my + (height - sink) * 0.5, mz);
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = -Math.atan2(dz, dx);
        mesh.rotation.z = Math.atan2(dy, horizLen);
        mesh.receiveShadow = true;
        curbGroup.add(mesh);
      }
    }
    group.add(curbGroup);
  }

  // 1. Stacked Ithaca bluestone retaining wall along the south/uphill edge of Stewart Ave
  // Stewart Ave centerline runs ~(-484,-432.4)->(-475.1,-431.8)->(-463.5,-430.9)->(-453.2,-432.2)->(-448.2,-434.1)->(-440.1,-438.7)
  // South edge is +4.5m to +5.1m in +Z (south/uphill)
  const retainingWallPts = [
    [-483.5, -427.6],
    [-475.0, -427.0],
    [-465.5, -426.2],
    [-456.5, -426.8],
    [-449.5, -428.5],
    [-443.5, -430.8],
    [-438.2, -434.0],
  ];
  buildBluestoneRetainingWall(retainingWallPts, 1.55, 0.78);

  // South roadside curb right in front of the retaining wall
  const southCurbPts = [
    [-484.0, -428.3],
    [-475.1, -427.7],
    [-463.5, -426.8],
    [-453.2, -428.0],
    [-448.0, -429.9],
    [-440.5, -434.2],
    [-434.8, -438.8],
  ];
  buildConcreteCurb(southCurbPts, curbGraniteMat, 0.2, 0.26);

  // Roadway manhole cover near south curb (visible in sv_180)
  {
    const mx = -447.6;
    const mz = -431.3;
    const my = getH(mx, mz);
    const manhole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.44, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.78, metalness: 0.45 })
    );
    manhole.position.set(mx, my + 0.05, mz);
    manhole.receiveShadow = true;
    group.add(manhole);
  }

  // 2. North sidewalk granite curb & curved Rockledge driveway apron curb (sv_0, sv_60, sv_240, sv_300)
  const northBridgeCurbPts = [
    [-447.5, -438.2],
    [-443.2, -440.5],
    [-438.8, -444.4],
    [-435.5, -448.6],
    [-433.6, -453.2],
  ];
  buildConcreteCurb(northBridgeCurbPts, curbGraniteMat, 0.24, 0.3);

  // Raised concrete sidewalk slab on the north/gorge side approaching the bridge (sv_0, sv_60)
  {
    const swPts = [
      [-448.6, -439.5],
      [-444.2, -441.8],
      [-439.8, -445.6],
      [-436.6, -449.8],
      [-434.6, -454.8],
    ];
    for (let i = 0; i < swPts.length - 1; i++) {
      const [x1, z1] = swPts[i];
      const [x2, z2] = swPts[i + 1];
      const y1 = getH(x1, z1);
      const y2 = getH(x2, z2);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dz = z2 - z1;
      const horizLen = Math.hypot(dx, dz);
      const fullLen = Math.hypot(dx, dy, dz);
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(fullLen + 0.16, 1.35, 2.2), concreteMat);
      slab.position.set(mx, my - 0.58, mz);
      slab.rotation.order = 'YXZ';
      slab.rotation.y = -Math.atan2(dz, dx);
      slab.rotation.z = Math.atan2(dy, horizLen);
      slab.receiveShadow = true;
      group.add(slab);
    }
  }

  // Westbound north sidewalk curb & Rockledge driveway apron curb (sv_240, sv_300)
  buildConcreteCurb([
    [-483.5, -436.3],
    [-475.0, -435.8],
    [-464.0, -435.1],
    [-456.0, -435.7],
    [-451.8, -436.8],
  ], concreteMat, 0.2, 0.26);

  // Curved concrete curb framing Rockledge driveway turn-in (sv_300)
  buildConcreteCurb([
    [-449.8, -440.5],
    [-452.0, -442.4],
    [-455.5, -444.2],
    [-460.5, -446.0],
  ], concreteMat, 0.2, 0.24);

  // 3. Pale Sage-Green 4-Rail Tubular Steel Bridge Guardrail (sv_0, sv_60)
  function buildSageBridgeGuardrail(pts) {
    const railGroup = new THREE.Group();
    const railHeights = [0.28, 0.54, 0.80, 1.06];
    const sink = 1.6;

    // Vertical posts at vertices and every ~2.4m
    const postPositions = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      const steps = Math.max(1, Math.round(len / 2.3));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        postPositions.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t]);
      }
    }
    postPositions.push(pts[pts.length - 1]);

    for (const [px, pz] of postPositions) {
      const y = getH(px, pz);
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.18 + sink, 0.08),
        sageRailMat
      );
      post.position.set(px, y + (1.18 - sink) * 0.5, pz);
      post.castShadow = true;
      railGroup.add(post);
    }

    // 4 horizontal rails between consecutive post positions
    for (let i = 0; i < postPositions.length - 1; i++) {
      const [x1, z1] = postPositions[i];
      const [x2, z2] = postPositions[i + 1];
      const y1 = getH(x1, z1);
      const y2 = getH(x2, z2);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dy, dz);
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const yaw = -Math.atan2(dz, dx);
      const pitch = Math.atan2(dy, Math.hypot(dx, dz));

      for (const rh of railHeights) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(len + 0.06, 0.055, 0.045),
          sageRailMat
        );
        rail.position.set(mx, my + rh, mz);
        rail.rotation.order = 'YXZ';
        rail.rotation.y = yaw;
        rail.rotation.z = pitch;
        rail.castShadow = true;
        railGroup.add(rail);
      }
    }
    group.add(railGroup);
  }

  // North/west side bridge approach guardrail (starts right next to black wrought-iron fence in sv_0)
  buildSageBridgeGuardrail([
    [-448.4, -441.2],
    [-444.8, -443.1],
    [-440.9, -446.6],
    [-437.8, -450.6],
    [-435.7, -455.2],
    [-434.8, -460.5],
  ]);

  // East/south side bridge approach guardrail (visible on far right of sv_0 & ahead in sv_60)
  buildSageBridgeGuardrail([
    [-428.0, -448.2],
    [-426.2, -452.2],
    [-425.1, -457.5],
    [-424.5, -462.5],
  ]);

  // 4. Black Wrought-Iron Picket Fence along the Gorge Rim + Green Park Safety Sign (sv_0, sv_300)
  function buildWroughtIronFence(pts) {
    const fenceGroup = new THREE.Group();
    const fenceH = 1.18;
    const sink = 1.6;

    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const y1 = getH(x1, z1);
      const y2 = getH(x2, z2);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dz = z2 - z1;
      const horizLen = Math.hypot(dx, dz);
      const fullLen = Math.hypot(dx, dy, dz);
      const yaw = -Math.atan2(dz, dx);
      const pitch = Math.atan2(dy, horizLen);

      // Major square post at segment start
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, fenceH + 0.14 + sink, 0.09),
        wroughtIronMat
      );
      post.position.set(x1, y1 + (fenceH + 0.14 - sink) * 0.5, z1);
      post.castShadow = true;
      fenceGroup.add(post);

      // Finial cap
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), wroughtIronMat);
      cap.position.set(x1, y1 + fenceH + 0.16, z1);
      fenceGroup.add(cap);

      // Top & bottom horizontal rails
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      for (const rh of [0.18, fenceH - 0.14, fenceH]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(fullLen + 0.04, 0.04, 0.04),
          wroughtIronMat
        );
        rail.position.set(mx, my + rh, mz);
        rail.rotation.order = 'YXZ';
        rail.rotation.y = yaw;
        rail.rotation.z = pitch;
        fenceGroup.add(rail);
      }

      // Vertical wrought-iron pickets every 0.28m
      const picketCount = Math.max(2, Math.floor(horizLen / 0.28));
      for (let p = 1; p < picketCount; p++) {
        const t = p / picketCount;
        const px = x1 + dx * t;
        const pz = z1 + dz * t;
        const py = getH(px, pz);
        const picket = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, fenceH + 0.12, 0.022),
          wroughtIronMat
        );
        picket.position.set(px, py + fenceH * 0.5 + 0.04, pz);
        fenceGroup.add(picket);
      }
    }

    // End post
    const [ex, ez] = pts[pts.length - 1];
    const ey = getH(ex, ez);
    const endPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, fenceH + 0.14 + sink, 0.09),
      wroughtIronMat
    );
    endPost.position.set(ex, ey + (fenceH + 0.14 - sink) * 0.5, ez);
    fenceGroup.add(endPost);

    group.add(fenceGroup);
  }

  const ironFencePts = [
    [-448.6, -441.5],
    [-451.8, -443.4],
    [-455.8, -445.6],
    [-461.0, -448.0],
    [-467.2, -450.2],
    [-474.5, -452.2],
  ];
  buildWroughtIronFence(ironFencePts);

  // Small green gorge-safety sign mounted on the end iron post where it meets the sage guardrail (sv_0, sv_300)
  {
    const sx = -448.7;
    const sz = -441.55;
    const sy = getH(sx, sz);
    const noticeMat = new THREE.MeshStandardMaterial({
      map: makeNoticeSignTexture(),
      roughness: 0.5,
      metalness: 0.15,
    });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.03), noticeMat);
    sign.position.set(sx - 0.18, sy + 0.88, sz - 0.04);
    sign.rotation.y = 0.45;
    group.add(sign);
  }

  // 5. Road Signage (sv_0, sv_60, sv_120)
  // 5a. Yellow Left-Arrow Curve Warning Sign at south edge of Stewart Ave (sv_60, sv_120)
  {
    const sx = -437.8;
    const sz = -434.8;
    const sy = getH(sx, sz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.6, 0.06), metalPostMat);
    post.position.set(sx, sy + 0.6, sz);
    post.castShadow = true;
    group.add(post);

    const arrowMat = new THREE.MeshStandardMaterial({
      map: makeArrowSignTexture(),
      roughness: 0.4,
      metalness: 0.15,
    });
    const signBackMat = new THREE.MeshStandardMaterial({ color: 0xa4a9ad, roughness: 0.5, metalness: 0.5 });
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.48, 0.03),
      [signBackMat, signBackMat, signBackMat, signBackMat, arrowMat, signBackMat]
    );
    panel.position.set(sx, sy + 2.15, sz);
    // Face westbound/northwest toward oncoming Stewart Ave traffic (visible from sv_60 & sv_120)
    panel.rotation.y = -Math.PI * 0.68;
    panel.castShadow = true;
    group.add(panel);
  }

  // 5b. Fluorescent Yellow-Green Pedestrian Crosswalk Sign near bridge/Gorge path (sv_60)
  {
    const sx = -428.8;
    const sz = -447.0;
    const sy = getH(sx, sz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, 4.0, 0.065), metalPostMat);
    post.position.set(sx, sy + 0.9, sz);
    post.castShadow = true;
    group.add(post);

    const pedMat = new THREE.MeshStandardMaterial({
      map: makePedCrosswalkTexture(),
      roughness: 0.35,
      metalness: 0.1,
    });
    const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.03), pedMat);
    diamond.position.set(sx, sy + 2.55, sz);
    diamond.rotation.order = 'YXZ';
    diamond.rotation.y = -Math.PI * 0.62;
    diamond.rotation.z = Math.PI * 0.25;
    diamond.castShadow = true;
    group.add(diamond);
  }

  // 5c. Bridge approach warning sign on north side near bridge entrance (sv_0, sv_60)
  {
    const sx = -434.2;
    const sz = -454.8;
    const sy = getH(sx, sz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.0, 0.06), metalPostMat);
    post.position.set(sx, sy + 0.9, sz);
    group.add(post);
    const diamond = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.68, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xd6d9dc, roughness: 0.45, metalness: 0.35 })
    );
    diamond.position.set(sx, sy + 2.6, sz);
    diamond.rotation.order = 'YXZ';
    diamond.rotation.y = -0.35;
    diamond.rotation.z = Math.PI * 0.25;
    group.add(diamond);
  }

  // 6. Wooden Utility Poles, Cylindrical Transformer, Guy Wire & Overhead Power Lines (sv_0, sv_60, sv_120, sv_180, sv_240)
  const poleSpecs = [
    { x: -435.2, z: -437.4, h: 11.2, hasTransformer: true, hasGuyWire: false },
    { x: -463.2, z: -424.6, h: 10.6, hasTransformer: false, hasGuyWire: true },
    { x: -487.5, z: -424.8, h: 10.4, hasTransformer: false, hasGuyWire: false },
  ];
  const poleTops = [];
  for (const p of poleSpecs) {
    const y = getH(p.x, p.z);
    const sink = 2.0;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.19, p.h + sink, 10),
      poleWoodMat
    );
    pole.position.set(p.x, y + (p.h - sink) * 0.5, p.z);
    pole.castShadow = true;
    group.add(pole);

    // Wooden crossarm
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.14), poleWoodMat);
    arm.position.set(p.x, y + p.h - 0.7, p.z);
    arm.rotation.y = 0.25;
    arm.castShadow = true;
    group.add(arm);

    if (p.hasTransformer) {
      const tx = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 12), transformerMat);
      tx.position.set(p.x + 0.32, y + p.h - 1.9, p.z - 0.18);
      tx.castShadow = true;
      group.add(tx);
    }

    if (p.hasGuyWire) {
      const anchorX = p.x + 3.2;
      const anchorZ = p.z - 1.2;
      const anchorY = getH(anchorX, anchorZ);
      const startV = new THREE.Vector3(p.x, y + p.h - 2.4, p.z);
      const endV = new THREE.Vector3(anchorX, anchorY - 0.4, anchorZ);
      const dir = new THREE.Vector3().subVectors(endV, startV);
      const len = dir.length();
      const guy = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, len, 5), wireMat);
      guy.position.copy(startV).addScaledVector(dir, 0.5);
      guy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      group.add(guy);

      // Yellow plastic guy-guard sleeve near ground (visible in sv_180 & sv_240)
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 2.0, 6),
        new THREE.MeshStandardMaterial({ color: 0xe6c328, roughness: 0.5 })
      );
      sleeve.position.copy(endV).addScaledVector(dir.clone().normalize(), -1.3);
      sleeve.quaternion.copy(guy.quaternion);
      group.add(sleeve);
    }

    poleTops.push(new THREE.Vector3(p.x, y + p.h - 0.7, p.z));
  }

  // Catenary power lines between poles
  for (let i = 0; i < poleTops.length - 1; i++) {
    const a = poleTops[i];
    const b = poleTops[i + 1];
    for (const [ox, oy] of [[-0.65, 0.0], [0.0, -0.55], [0.65, 0.0]]) {
      const p0 = new THREE.Vector3(a.x + ox, a.y + oy, a.z);
      const p2 = new THREE.Vector3(b.x + ox, b.y + oy, b.z);
      const mid = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
      mid.y -= 0.75; // realistic wire sag
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
      const tubeGeo = new THREE.TubeGeometry(curve, 12, 0.022, 5, false);
      group.add(new THREE.Mesh(tubeGeo, wireMat));
    }
  }

  // 7. Parked Red Sedan in Rockledge Parking Lot (visible in sv_240 and sv_300)
  {
    const cx = -486.0;
    const cz = -457.5;
    const cy = getH(cx, cz);
    const car = new THREE.Group();
    car.position.set(cx, cy + 0.05, cz);
    car.rotation.y = 0.22;

    const redPaint = new THREE.MeshStandardMaterial({ color: 0xb8382c, roughness: 0.34, metalness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x222c38, roughness: 0.18, metalness: 0.65 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.9 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.72, 1.78), redPaint);
    body.position.y = 0.62;
    body.castShadow = true;
    body.receiveShadow = true;
    car.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.58, 1.56), redPaint);
    cabin.position.set(-0.15, 1.22, 0);
    cabin.castShadow = true;
    car.add(cabin);

    const windshields = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.44, 1.46), glassMat);
    windshields.position.set(-0.15, 1.22, 0);
    car.add(windshields);

    for (const [wx, wz] of [[-1.32, 0.88], [1.32, 0.88], [-1.32, -0.88], [1.32, -0.88]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.32, wz);
      car.add(wheel);
    }
    group.add(car);
  }

  // 8. Mature Deciduous Trees, Eastern White Pines, Dead Snags & Lush Hillside/Gorge Undergrowth
  function addDeciduousTree(x, z, trunkH = 6.5, crownR = 3.8, matIdx = 0) {
    const y = getH(x, z);
    const sink = 1.8;
    const tGroup = new THREE.Group();
    tGroup.position.set(x, y, z);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.28, trunkH + sink, 8),
      barkMat
    );
    trunk.position.y = (trunkH - sink) * 0.5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tGroup.add(trunk);

    const mat = foliageMats[matIdx % foliageMats.length];
    const mainCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(crownR, 1), mat);
    mainCrown.scale.set(1.05, 0.82, 1.0);
    mainCrown.position.set(0, trunkH + crownR * 0.38, 0);
    mainCrown.castShadow = true;
    mainCrown.receiveShadow = true;
    tGroup.add(mainCrown);

    const sub1 = new THREE.Mesh(new THREE.DodecahedronGeometry(crownR * 0.72, 1), foliageMats[(matIdx + 1) % foliageMats.length]);
    sub1.position.set(crownR * 0.45, trunkH + crownR * 0.12, crownR * 0.3);
    sub1.castShadow = true;
    tGroup.add(sub1);

    const sub2 = new THREE.Mesh(new THREE.DodecahedronGeometry(crownR * 0.68, 1), foliageMats[(matIdx + 2) % foliageMats.length]);
    sub2.position.set(-crownR * 0.42, trunkH + crownR * 0.22, -crownR * 0.28);
    sub2.castShadow = true;
    tGroup.add(sub2);

    group.add(tGroup);
  }

  function addWhitePine(x, z, height = 14.5) {
    const y = getH(x, z);
    const sink = 1.8;
    const pGroup = new THREE.Group();
    pGroup.position.set(x, y, z);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.30, height + sink, 8),
      pineBarkMat
    );
    trunk.position.y = (height - sink) * 0.5;
    trunk.castShadow = true;
    pGroup.add(trunk);

    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const r = 3.2 - frac * 1.45;
      const h = 3.0 - frac * 0.6;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(r, h, 8),
        foliageMats[3]
      );
      cone.position.y = height * 0.48 + t * 2.05;
      cone.castShadow = true;
      pGroup.add(cone);
    }
    group.add(pGroup);
  }

  function addShrubCluster(x, z, radius = 1.6, height = 1.35, matIdx = 0) {
    const y = getH(x, z);
    const sGroup = new THREE.Group();
    sGroup.position.set(x, y - 0.35, z);
    const mat = shrubMats[matIdx % shrubMats.length];
    const m1 = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 1), mat);
    m1.scale.set(1.2, height / radius, 1.0);
    m1.position.y = height * 0.55;
    m1.castShadow = true;
    m1.receiveShadow = true;
    sGroup.add(m1);

    const m2 = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.72, 1), shrubMats[(matIdx + 1) % shrubMats.length]);
    m2.position.set(radius * 0.55, height * 0.42, radius * 0.2);
    sGroup.add(m2);
    group.add(sGroup);
  }

  // Prominent gnarled dead snag tree on the gorge rim behind the black iron fence (sv_300)
  {
    const sx = -463.5;
    const sz = -454.5;
    const sy = getH(sx, sz);
    const snag = new THREE.Group();
    snag.position.set(sx, sy, sz);

    const mainTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 13.5, 8), snagBarkMat);
    mainTrunk.position.y = 5.2;
    mainTrunk.rotation.z = 0.06;
    mainTrunk.castShadow = true;
    snag.add(mainTrunk);

    const branches = [
      { y: 7.5, len: 4.2, rz: 0.55, ry: 0.3, r: 0.11 },
      { y: 8.6, len: 3.8, rz: -0.52, ry: 1.8, r: 0.10 },
      { y: 9.8, len: 3.2, rz: 0.45, ry: 3.1, r: 0.08 },
      { y: 10.6, len: 2.6, rz: -0.38, ry: 4.5, r: 0.07 },
    ];
    for (const b of branches) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(b.r * 0.45, b.r, b.len, 6), snagBarkMat);
      br.position.set(Math.sin(b.rz) * b.len * 0.38, b.y + Math.cos(b.rz) * b.len * 0.35, 0);
      br.rotation.y = b.ry;
      br.rotation.z = b.rz;
      snag.add(br);
    }
    group.add(snag);
  }

  // Weathered short dead stumps on the south slope above the bluestone wall (sv_180, sv_240)
  for (const [sx, sz, sh] of [[-453.2, -422.5, 3.2], [-456.8, -421.8, 2.8], [-458.5, -422.0, 2.5]]) {
    const sy = getH(sx, sz);
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, sh + 1.5, 7), snagBarkMat);
    stump.position.set(sx, sy + (sh - 1.5) * 0.5, sz);
    stump.castShadow = true;
    group.add(stump);
  }

  // Dense wooded south hillside behind the bluestone retaining wall (sv_60, sv_120, sv_180, sv_240)
  const southTrees = [
    // Front row near wall / embankment
    [-434.0, -434.5, 7.5, 4.2, 0],
    [-439.5, -429.2, 8.2, 4.5, 1],
    [-445.5, -425.0, 7.8, 4.3, 2],
    [-451.0, -422.2, 8.4, 4.4, 0],
    [-461.0, -421.5, 7.6, 4.0, 1],
    [-470.5, -421.8, 8.0, 4.3, 2],
    [-479.5, -422.5, 7.5, 4.1, 0],
    // Second row higher up the steep wooded slope
    [-431.0, -426.0, 9.0, 4.8, 1],
    [-438.0, -420.5, 9.2, 4.9, 0],
    [-446.5, -415.5, 8.8, 4.7, 2],
    [-455.5, -413.0, 9.4, 5.0, 1],
    [-466.0, -412.5, 8.6, 4.6, 0],
    [-476.0, -413.5, 9.0, 4.8, 2],
    [-485.0, -416.0, 8.5, 4.5, 1],
  ];
  for (const [tx, tz, th, cr, mi] of southTrees) {
    addDeciduousTree(tx, tz, th, cr, mi);
  }

  // Tall Eastern White Pines along the west-south hillside (sv_240)
  const pines = [
    [-474.0, -418.0, 15.0],
    [-483.0, -419.5, 15.8],
    [-468.0, -416.0, 14.2],
  ];
  for (const [px, pz, ph] of pines) {
    addWhitePine(px, pz, ph);
  }

  // Gorge-rim & Rockledge edge trees (sv_0, sv_240, sv_300)
  const northGorgeTrees = [
    [-455.0, -451.0, 5.8, 3.6, 1],
    [-469.5, -457.5, 6.4, 3.9, 2],
    [-477.5, -460.0, 6.8, 4.1, 0],
    [-443.5, -454.0, 5.4, 3.4, 2],
    [-424.0, -445.5, 6.5, 3.8, 1],
    [-421.5, -453.5, 7.0, 4.2, 0],
  ];
  for (const [tx, tz, th, cr, mi] of northGorgeTrees) {
    addDeciduousTree(tx, tz, th, cr, mi);
  }

  // Lush shrubs crowning the bluestone retaining wall (sv_120, sv_180, sv_240)
  const wallShrubs = [
    [-438.5, -432.5, 1.9, 1.5, 0],
    [-442.8, -429.6, 2.0, 1.6, 1],
    [-447.8, -427.6, 2.1, 1.7, 2],
    [-453.2, -426.0, 1.9, 1.5, 0],
    [-459.0, -425.4, 2.0, 1.6, 1],
    [-465.5, -425.2, 1.9, 1.4, 2],
    [-472.5, -425.8, 2.0, 1.5, 0],
    [-479.5, -426.5, 1.9, 1.4, 1],
  ];
  for (const [sx, sz, sr, sh, mi] of wallShrubs) {
    addShrubCluster(sx, sz, sr, sh, mi);
  }

  // Roadside hedge between Stewart Ave and Rockledge driveway + gorge rim bushes (sv_0, sv_240, sv_300)
  const northShrubs = [
    [-463.0, -441.5, 1.8, 1.4, 1],
    [-468.5, -442.4, 2.0, 1.5, 0],
    [-474.5, -443.2, 1.9, 1.4, 2],
    [-450.5, -444.8, 1.7, 1.3, 1],
    [-457.5, -448.2, 1.9, 1.5, 0],
    [-445.5, -445.8, 1.8, 1.4, 2],
    [-441.5, -449.5, 1.9, 1.5, 1],
  ];
  for (const [sx, sz, sr, sh, mi] of northShrubs) {
    addShrubCluster(sx, sz, sr, sh, mi);
  }

  return { group };
}
