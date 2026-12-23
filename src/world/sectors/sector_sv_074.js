import * as THREE from 'three';

// Street View Point 074 — Libe Slope Rim / Uris Library West Road
// GPS: 42.448053, -76.485605 | Simulator Local: x = -82.6, z = -5.9

export const BUILDING_OVERRIDES = {
  'Uris Library': {
    wallColor: '#9c9382',
    trimColor: '#d8ccb8',
    roofColor: '#4c5259',
    windowStyle: 'roman_arched',
    hasDormers: true,
  },
  'Morrill Hall': {
    wallColor: '#a3977f',
    trimColor: '#dfd6c3',
    roofColor: '#484e57',
    windowStyle: 'roman_arched',
    hasDormers: true,
  },
};

function makeBikeStencilTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);

  g.strokeStyle = '#e5c13b';
  g.fillStyle = '#e5c13b';
  g.lineWidth = 10;
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // Rear & front wheels
  g.beginPath();
  g.arc(72, 184, 32, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(184, 184, 32, 0, Math.PI * 2);
  g.stroke();

  // Frame
  g.beginPath();
  g.moveTo(72, 184);
  g.lineTo(122, 184);
  g.lineTo(164, 134);
  g.lineTo(104, 134);
  g.closePath();
  g.stroke();

  // Fork & handlebars
  g.beginPath();
  g.moveTo(184, 184);
  g.lineTo(156, 114);
  g.lineTo(176, 108);
  g.stroke();

  // Seat
  g.beginPath();
  g.moveTo(104, 134);
  g.lineTo(96, 114);
  g.moveTo(84, 114);
  g.lineTo(110, 114);
  g.stroke();

  // Directional arrow above bike
  g.beginPath();
  g.moveTo(128, 86);
  g.lineTo(128, 34);
  g.moveTo(102, 58);
  g.lineTo(128, 30);
  g.lineTo(154, 58);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addShadows(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_074';
  const getH = ctx.getHeight;

  // Shared materials
  const mats = {
    limestone: new THREE.MeshStandardMaterial({ color: 0xbcb5a6, roughness: 0.88, metalness: 0.04 }),
    bluestone: new THREE.MeshStandardMaterial({ color: 0x7d8082, roughness: 0.9, metalness: 0.05 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x5f6160, roughness: 0.92, metalness: 0.04 }),
    sandstone: new THREE.MeshStandardMaterial({ color: 0xd6cab4, roughness: 0.84, metalness: 0.04 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xa6a39a, roughness: 0.9, metalness: 0.03 }),
    blackIron: new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.45, metalness: 0.72 }),
    lampGlass: new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: 0xffb84d,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.05,
    }),
    warmHalo: new THREE.MeshBasicMaterial({
      color: 0xffbe66,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    mulch: new THREE.MeshStandardMaterial({ color: 0x4b3829, roughness: 0.96, metalness: 0.0 }),
    pineBark: new THREE.MeshStandardMaterial({ color: 0x4c3728, roughness: 0.94, metalness: 0.0 }),
    oakBark: new THREE.MeshStandardMaterial({ color: 0x3e3229, roughness: 0.95, metalness: 0.0 }),
    pineDark: new THREE.MeshStandardMaterial({ color: 0x264427, roughness: 0.88, metalness: 0.0 }),
    pineMid: new THREE.MeshStandardMaterial({ color: 0x31562f, roughness: 0.86, metalness: 0.0 }),
    pineLight: new THREE.MeshStandardMaterial({ color: 0x3d6836, roughness: 0.85, metalness: 0.0 }),
    shrubDark: new THREE.MeshStandardMaterial({ color: 0x2d4e29, roughness: 0.88, metalness: 0.0 }),
    shrubMid: new THREE.MeshStandardMaterial({ color: 0x3b6332, roughness: 0.86, metalness: 0.0 }),
    oakLeafDark: new THREE.MeshStandardMaterial({ color: 0x2a4f25, roughness: 0.84, metalness: 0.0 }),
    oakLeafMid: new THREE.MeshStandardMaterial({ color: 0x39682e, roughness: 0.82, metalness: 0.0 }),
    oakLeafLight: new THREE.MeshStandardMaterial({ color: 0x4a7b39, roughness: 0.82, metalness: 0.0 }),
    wildflower: new THREE.MeshStandardMaterial({ color: 0x5c6fa8, roughness: 0.9, metalness: 0.0 }),
    meadowGrass: new THREE.MeshStandardMaterial({ color: 0x496d34, roughness: 0.92, metalness: 0.0 }),
    warmGlass: new THREE.MeshStandardMaterial({
      color: 0x2e3a46,
      emissive: 0xffc670,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.45,
    }),
    asphaltPath: new THREE.MeshStandardMaterial({ color: 0x5a5d61, roughness: 0.92, metalness: 0.02 }),
    carTire: new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.9, metalness: 0.05 }),
    carGlass: new THREE.MeshStandardMaterial({ color: 0x273544, roughness: 0.15, metalness: 0.65 }),
  };

  // Helper: build an organic multi-tiered pine tree (Eastern White / Austrian Pine)
  function addPineTree(x, z, height = 8.5, spread = 3.2, seed = 1) {
    const y = getH(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const leanX = Math.sin(seed * 2.7) * 0.06;
    const leanZ = Math.cos(seed * 1.9) * 0.06;

    // Trunk sunk 2.2m into terrain for steep Libe Slope
    const trunkH = height * 0.88 + 2.2;
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.28 + spread * 0.03, trunkH, 7);
    const trunk = addShadows(new THREE.Mesh(trunkGeo, mats.pineBark));
    trunk.position.set(leanX * 1.2, trunkH * 0.5 - 2.2, leanZ * 1.2);
    trunk.rotation.set(leanZ, 0, -leanX);
    tree.add(trunk);

    // Tiered irregular needle bough clusters
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const ty = height * (0.42 + frac * 0.54);
      const tierR = spread * (1.0 - frac * 0.54);
      const boughCount = t === tiers - 1 ? 3 : 5;
      const mat = t % 3 === 0 ? mats.pineDark : t % 3 === 1 ? mats.pineMid : mats.pineLight;

      for (let b = 0; b < boughCount; b++) {
        const ang = (b / boughCount) * Math.PI * 2 + seed * 1.3 + t * 0.7;
        const dist = t === tiers - 1 ? tierR * 0.22 : tierR * (0.48 + 0.16 * Math.sin(seed + b * 2.1));
        const br = tierR * (0.48 + 0.12 * Math.cos(seed * 3 + b));
        const cluster = addShadows(new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), mat));
        cluster.scale.set(1.25, 0.58, 1.25);
        cluster.position.set(
          Math.cos(ang) * dist + leanX * ty * 0.25,
          ty + Math.sin(b + seed) * 0.28,
          Math.sin(ang) * dist + leanZ * ty * 0.25
        );
        cluster.rotation.set(0.1 * Math.sin(b), ang, 0.1 * Math.cos(b));
        tree.add(cluster);
      }
    }
    group.add(tree);
  }

  // Helper: build an organic spreading shrub / rhododendron mound
  function addShrubCluster(x, z, rx = 1.6, ry = 1.0, rz = 1.4, seed = 1) {
    const y = getH(x, z);
    const sh = new THREE.Group();
    sh.position.set(x, y, z);

    const lobes = 4;
    for (let i = 0; i < lobes; i++) {
      const ang = (i / lobes) * Math.PI * 2 + seed * 1.1;
      const ox = i === 0 ? 0 : Math.cos(ang) * rx * 0.42;
      const oz = i === 0 ? 0 : Math.sin(ang) * rz * 0.42;
      const rad = i === 0 ? 0.65 : 0.48 + 0.1 * Math.sin(seed + i * 2);
      const mat = i % 2 === 0 ? mats.shrubDark : mats.shrubMid;
      const m = addShadows(new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), mat));
      m.scale.set(rx * 0.75, ry * 0.95, rz * 0.75);
      // Sink base slightly below terrain so it never floats on slopes
      m.position.set(ox, ry * 0.32 - 0.18, oz);
      sh.add(m);
    }
    group.add(sh);
  }

  // Helper: build a grand spreading mature Red Oak tree (for Libe Slope crest)
  function addMatureOak(x, z, scale = 1.0, seed = 1) {
    const y = getH(x, z);
    const oak = new THREE.Group();
    oak.position.set(x, y, z);

    // Thick gnarled trunk sunk 2.5m into steep Libe Slope
    const trunkH = 5.2 * scale + 2.5;
    const trunk = addShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(0.42 * scale, 0.68 * scale, trunkH, 9), mats.oakBark)
    );
    trunk.position.set(0, trunkH * 0.5 - 2.5, 0);
    trunk.rotation.z = -0.05;
    oak.add(trunk);

    // Flaring root buttresses
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + 0.4;
      const root = addShadows(
        new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.36 * scale, 2.2 * scale, 6), mats.oakBark)
      );
      root.position.set(Math.cos(a) * 0.45 * scale, -0.4 * scale, Math.sin(a) * 0.45 * scale);
      root.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      oak.add(root);
    }

    // 5 heavy primary limbs reaching outward & overhanging the path
    const limbs = [
      { ang: 0.2, tilt: 0.72, len: 5.4, r: 0.24 },   // overhanging east toward path
      { ang: 1.45, tilt: 0.62, len: 5.0, r: 0.22 },  // south-east
      { ang: 2.75, tilt: 0.78, len: 5.6, r: 0.23 },  // overhanging west over Libe Slope
      { ang: 4.0, tilt: 0.68, len: 4.8, r: 0.21 },   // north-west
      { ang: 5.3, tilt: 0.52, len: 4.6, r: 0.22 },   // upper north-east
    ];

    limbs.forEach((lb, idx) => {
      const lLen = lb.len * scale;
      const limb = addShadows(
        new THREE.Mesh(new THREE.CylinderGeometry(lb.r * 0.55 * scale, lb.r * scale, lLen, 6), mats.oakBark)
      );
      const baseH = 4.4 * scale;
      const dx = Math.cos(lb.ang) * Math.sin(lb.tilt) * lLen * 0.5;
      const dy = Math.cos(lb.tilt) * lLen * 0.5;
      const dz = Math.sin(lb.ang) * Math.sin(lb.tilt) * lLen * 0.5;
      limb.position.set(dx, baseH + dy, dz);
      limb.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(dx, dy, dz).normalize()
      );
      oak.add(limb);

      // Foliage clusters along & at tips of limbs
      for (let c = 0; c < 3; c++) {
        const cf = 0.65 + c * 0.25;
        const cMat = (idx + c) % 3 === 0 ? mats.oakLeafDark : (idx + c) % 3 === 1 ? mats.oakLeafMid : mats.oakLeafLight;
        const rad = (2.1 + 0.4 * Math.sin(seed + idx + c)) * scale;
        const fol = addShadows(new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), cMat));
        fol.scale.set(1.3, 0.78, 1.25);
        fol.position.set(
          dx * 2 * cf + Math.cos(lb.ang + c) * 0.9 * scale,
          baseH + dy * 2 * cf + 0.8 * scale,
          dz * 2 * cf + Math.sin(lb.ang + c) * 0.9 * scale
        );
        oak.add(fol);
      }
    });

    // Crown top canopy
    const crown = addShadows(new THREE.Mesh(new THREE.DodecahedronGeometry(3.4 * scale, 1), mats.oakLeafMid));
    crown.scale.set(1.35, 0.82, 1.3);
    crown.position.set(0.2 * scale, 9.6 * scale, 0);
    oak.add(crown);

    group.add(oak);
  }

  // Helper: build an authentic Cornell black cast-iron carriage lamp post
  function addCampusLamp(x, z) {
    const y = getH(x, z);
    const lamp = new THREE.Group();
    lamp.position.set(x, y, z);

    // Sunk octagonal base pedestal
    const plinth = addShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.2, 8), mats.blackIron));
    plinth.position.y = -0.65;
    lamp.add(plinth);

    const collar = addShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.19, 0.35, 8), mats.blackIron));
    collar.position.y = 0.62;
    lamp.add(collar);

    // Tapered fluted shaft
    const shaft = addShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 3.1, 8), mats.blackIron));
    shaft.position.y = 2.3;
    lamp.add(shaft);

    // Small campus notice/sign collar plate mid-shaft (visible in SV 180°/240°)
    const signBracket = addShadows(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.14), mats.blackIron));
    signBracket.position.y = 2.05;
    lamp.add(signBracket);

    // Lantern base cup
    const cup = addShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.08, 0.18, 6), mats.blackIron));
    cup.position.y = 3.92;
    lamp.add(cup);

    // Hexagonal frosted glass lantern body
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.44, 6), mats.lampGlass);
    glass.position.y = 4.22;
    lamp.add(glass);

    // Peaked iron roof cap + finial
    const cap = addShadows(new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.26, 6), mats.blackIron));
    cap.position.y = 4.56;
    lamp.add(cap);
    const finial = addShadows(new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), mats.blackIron));
    finial.position.y = 4.74;
    lamp.add(finial);

    // Subtle warm dusk/night halo
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), mats.warmHalo);
    halo.position.y = 4.22;
    halo.castShadow = false;
    halo.receiveShadow = false;
    lamp.add(halo);

    group.add(lamp);
  }

  // Helper: build a continuous 3-rail black tubular steel handrail along a 2D polyline
  function addMetalRailRun(points, railHeight = 1.02) {
    const railGroup = new THREE.Group();
    const postRadius = 0.036;
    const railRadius = 0.028;

    // Sample posts every ~2.2m along polyline
    const sampled = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, z0] = points[i];
      const [x1, z1] = points[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.round(segLen / 2.2));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const px = x0 + (x1 - x0) * t;
        const pz = z0 + (z1 - z0) * t;
        sampled.push(new THREE.Vector3(px, getH(px, pz), pz));
      }
    }
    const [lx, lz] = points[points.length - 1];
    sampled.push(new THREE.Vector3(lx, getH(lx, lz), lz));

    // Vertical stanchions sunk 1.6m into ground
    const postH = railHeight + 1.6;
    const postGeo = new THREE.CylinderGeometry(postRadius, postRadius, postH, 6);
    for (const p of sampled) {
      const post = addShadows(new THREE.Mesh(postGeo, mats.blackIron));
      post.position.set(p.x, p.y + railHeight - postH * 0.5, p.z);
      railGroup.add(post);
    }

    // 3 horizontal rails following terrain slope
    const railOffsets = [railHeight, railHeight * 0.62, railHeight * 0.28];
    for (let i = 0; i < sampled.length - 1; i++) {
      const a = sampled[i];
      const b = sampled[i + 1];
      for (const ro of railOffsets) {
        const pA = new THREE.Vector3(a.x, a.y + ro, a.z);
        const pB = new THREE.Vector3(b.x, b.y + ro, b.z);
        const dir = pB.clone().sub(pA);
        const len = dir.length();
        if (len < 0.05) continue;
        const bar = addShadows(new THREE.Mesh(new THREE.CylinderGeometry(railRadius, railRadius, len + 0.04, 6), mats.blackIron));
        bar.position.copy(pA).addScaledVector(dir, 0.5);
        bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        railGroup.add(bar);
      }
    }

    group.add(railGroup);
  }

  // Helper: stepped stone retaining blocks / stairs along a polyline
  function addStoneRetainingRun(points, blockW = 0.85, visibleH = 0.55) {
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, z0] = points[i];
      const [x1, z1] = points[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const count = Math.max(1, Math.round(segLen / 1.15));
      const yaw = Math.atan2(x1 - x0, z1 - z0);
      const stepLen = segLen / count;

      for (let s = 0; s < count; s++) {
        const t = (s + 0.5) / count;
        const bx = x0 + (x1 - x0) * t;
        const bz = z0 + (z1 - z0) * t;
        const by = getH(bx, bz);
        // Sink 2.0m into slope so stones stay solidly anchored
        const totalH = visibleH + 2.0;
        const mat = s % 2 === 0 ? mats.limestone : mats.bluestone;
        const block = addShadows(new THREE.Mesh(new THREE.BoxGeometry(blockW, totalH, stepLen * 1.04), mat));
        block.position.set(bx, by + visibleH - totalH * 0.5, bz);
        block.rotation.y = yaw;
        group.add(block);
      }
    }
  }

  // =========================================================================
  // 1. LIBE SLOPE STEPPED STONE STAIRS & BLACK 3-RAIL HANDRAIL (Angles 0°, 300°)
  // =========================================================================
  // Runs along the west rim north of (-82.6, -5.9) and descends the slope stairs
  const rimRailNorth = [
    [-87.6, -13.2],
    [-88.2, -16.2],
    [-87.3, -21.0],
    [-86.8, -26.5],
    [-86.6, -33.0],
  ];
  const slopeStairRail = [
    [-87.8, -14.2],
    [-91.5, -15.4],
    [-95.8, -16.5],
    [-100.5, -17.3],
    [-105.0, -17.8],
  ];
  addStoneRetainingRun(rimRailNorth, 0.95, 0.42);
  addStoneRetainingRun(slopeStairRail, 1.35, 0.36);
  addMetalRailRun(rimRailNorth, 1.04);
  addMetalRailRun(slopeStairRail, 1.04);

  // =========================================================================
  // 2. RIM PEDESTRIAN PATH POLISH, YELLOW BIKE STENCIL & ROAD CURBS
  // =========================================================================
  // Yellow painted bike lane stencil on the west rim path (visible in SV 0°/60°)
  const bikeTex = makeBikeStencilTexture();
  const bikeMat = new THREE.MeshStandardMaterial({
    map: bikeTex,
    transparent: true,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const bikeX = -87.4;
  const bikeZ = -11.5;
  const bikeY = getH(bikeX, bikeZ);
  const bikeDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), bikeMat);
  bikeDecal.rotation.x = -Math.PI / 2;
  bikeDecal.rotation.z = 0.08;
  bikeDecal.position.set(bikeX, bikeY + 0.09, bikeZ);
  group.add(bikeDecal);

  // Granite roadside curbing along east & west edges of service road R1103
  // R1103 centerline: (-79.2, -30.8) -> (-81.2, -16.0) -> (-82.6, -6.0) -> (-82.9, 7.3) -> (-82.8, 18.1)
  const roadCenter = [
    [-79.2, -30.8],
    [-81.2, -16.0],
    [-82.6, -6.0],
    [-82.9, 7.3],
    [-82.8, 18.1],
  ];
  for (const side of [-1, 1]) {
    const curbOffset = side * 2.68; // just outside 5.0m road width
    for (let i = 0; i < roadCenter.length - 1; i++) {
      const [x0, z0] = roadCenter[i];
      const [x1, z1] = roadCenter[i + 1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      const nx = -dz / segLen;
      const nz = dx / segLen;
      const yaw = Math.atan2(dx, dz);
      const pieces = Math.max(2, Math.round(segLen / 3.0));
      const pLen = segLen / pieces;

      for (let p = 0; p < pieces; p++) {
        const t = (p + 0.5) / pieces;
        const cx = x0 + dx * t + nx * curbOffset;
        const cz = z0 + dz * t + nz * curbOffset;
        const cy = getH(cx, cz);
        const curbH = 1.68; // sunk 1.5m into slope
        const curb = addShadows(new THREE.Mesh(new THREE.BoxGeometry(0.22, curbH, pLen * 1.02), mats.concrete));
        curb.position.set(cx, cy + 0.18 - curbH * 0.5, cz);
        curb.rotation.y = yaw;
        group.add(curb);
      }
    }
  }

  // =========================================================================
  // 3. CARVED CORNELL STONE MEMORIAL BENCH & WOOD-CHIP MULCH BED (Angles 60°, 120°)
  // =========================================================================
  // Placed cleanly on the west shoulder between rim path & service road (clear of road x >= -85.1)
  {
    const bx = -86.4;
    const bz = -6.2;
    const by = getH(bx, bz);
    const bench = new THREE.Group();
    bench.position.set(bx, by, bz);
    bench.rotation.y = -Math.PI / 2 - 0.18; // facing west-northwest toward Libe Slope & Cayuga Lake

    // Recessed stone paving pad (sunk 1.8m into slope)
    const pad = addShadows(new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.9, 1.35), mats.concrete));
    pad.position.set(0, -0.88, 0.05);
    bench.add(pad);

    // Thick carved limestone legs / end supports
    for (const sx of [-0.95, 0.95]) {
      const leg = addShadows(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.54, 0.62), mats.limestone));
      leg.position.set(sx, 0.34, 0);
      bench.add(leg);
      // Curved armrest end cheek
      const arm = addShadows(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.66), mats.sandstone));
      arm.position.set(sx, 0.76, -0.02);
      bench.add(arm);
    }

    // Thick limestone seat slab
    const seat = addShadows(new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 0.62), mats.sandstone));
    seat.position.set(0, 0.62, 0.04);
    bench.add(seat);

    // Solid angled carved stone backrest
    const back = addShadows(new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.56, 0.15), mats.limestone));
    back.position.set(0, 0.95, -0.24);
    back.rotation.x = -0.14;
    bench.add(back);

    // Top cap molding on backrest
    const cap = addShadows(new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.09, 0.2), mats.sandstone));
    cap.position.set(0, 1.24, -0.28);
    bench.add(cap);

    group.add(bench);

    // Wood-chip mulch planting beds beside & behind the stone bench (east side of road + west shoulder)
    const mulchBeds = [
      { x: -86.6, z: -9.8, rx: 1.4, rz: 2.4 },
      { x: -72.0, z: -12.5, rx: 3.2, rz: 5.5 },
      { x: -71.5, z: 9.0, rx: 3.4, rz: 6.5 },
    ];
    for (const mb of mulchBeds) {
      const my = getH(mb.x, mb.z);
      const bed = new THREE.Mesh(new THREE.CylinderGeometry(mb.rx, mb.rx * 1.08, 1.6, 14), mats.mulch);
      bed.scale.set(1, 1, mb.rz / mb.rx);
      bed.position.set(mb.x, my - 0.72, mb.z);
      bed.receiveShadow = true;
      group.add(bed);
    }
  }

  // =========================================================================
  // 4. EVERGREEN PINE GROVE & BROADLEAF SHRUB BORDER (Angles 0°, 60°, 120°, 180°)
  // =========================================================================
  // Dense pines & shrubs on the east side of the service road framing Uris Library
  // Kept east of x = -73 near z = -6 so third-person camera stays unobstructed at 240°/300°
  const pineSpecs = [
    { x: -72.8, z: -13.5, h: 8.2, s: 2.7, seed: 1.1 },
    { x: -69.5, z: -8.2,  h: 9.4, s: 3.1, seed: 2.3 },
    { x: -68.8, z: -1.5,  h: 8.0, s: 2.8, seed: 3.7 },
    { x: -72.2, z: 6.8,   h: 9.2, s: 3.0, seed: 4.5 },
    { x: -74.5, z: 12.8,  h: 8.6, s: 2.9, seed: 5.2 },
    { x: -72.5, z: 18.0,  h: 8.8, s: 3.0, seed: 6.1 },
    { x: -73.8, z: -22.0, h: 7.6, s: 2.6, seed: 7.4 },
    // Mid-slope distinctive Eastern White Pine visible down Libe Slope (SV 0° & 300°)
    { x: -113.5, z: -27.5, h: 11.2, s: 3.8, seed: 8.8 },
  ];
  for (const p of pineSpecs) {
    addPineTree(p.x, p.z, p.h, p.s, p.seed);
  }

  // Dense evergreen rhododendron & yew shrubs in mulch beds along both sides of the corridor
  const shrubSpecs = [
    // West shoulder next to stone bench & rim path (clear of road x >= -85.1)
    { x: -86.6, z: -9.5,  rx: 1.3, ry: 1.1, rz: 1.5, seed: 1 },
    { x: -86.8, z: -12.2, rx: 1.2, ry: 0.95, rz: 1.4, seed: 2 },
    { x: -86.4, z: -3.4,  rx: 1.2, ry: 1.0, rz: 1.3, seed: 3 },
    // East roadside border framing Uris Library
    { x: -78.2, z: -13.5, rx: 1.6, ry: 1.15, rz: 1.7, seed: 4 },
    { x: -78.0, z: -9.0,  rx: 1.8, ry: 1.35, rz: 1.9, seed: 5 },
    { x: -78.4, z: -4.2,  rx: 1.7, ry: 1.25, rz: 1.8, seed: 6 },
    { x: -78.2, z: 0.8,   rx: 1.8, ry: 1.35, rz: 1.9, seed: 7 },
    { x: -78.4, z: 5.8,   rx: 1.7, ry: 1.25, rz: 1.8, seed: 8 },
    { x: -78.2, z: 11.4,  rx: 1.6, ry: 1.2, rz: 1.7, seed: 9 },
    { x: -77.6, z: 17.5,  rx: 1.7, ry: 1.15, rz: 1.8, seed: 10 },
    // Low hedges north toward Morrill Hall (visible in SV 0°/60°)
    { x: -75.8, z: -24.5, rx: 1.6, ry: 0.95, rz: 2.0, seed: 11 },
    { x: -75.2, z: -29.0, rx: 1.5, ry: 0.9, rz: 2.0, seed: 12 },
    { x: -74.6, z: -33.5, rx: 1.5, ry: 0.9, rz: 1.9, seed: 13 },
  ];
  for (const s of shrubSpecs) {
    addShrubCluster(s.x, s.z, s.rx, s.ry, s.rz, s.seed);
  }

  // =========================================================================
  // 5. ICONIC OVERHANGING MATURE RED OAK ON LIBE SLOPE CREST (Angles 180°, 240°)
  // =========================================================================
  addMatureOak(-90.5, 6.8, 1.05, 1.5);
  // Smaller companion oak slightly down the south-west rim
  addMatureOak(-96.5, 19.5, 0.72, 4.2);

  // =========================================================================
  // 6. CLASSIC CORNELL CAST-IRON CARRIAGE LAMP POSTS (Angles 0°, 180°, 240°)
  // =========================================================================
  addCampusLamp(-86.2, 4.5);
  addCampusLamp(-85.8, -16.8);
  addCampusLamp(-86.4, 21.5);

  // =========================================================================
  // 7. URIS LIBRARY NORTH-WEST FACADE ARCHITECTURAL DETAILING & STONE TERRACE
  // =========================================================================
  // Adds authentic Romanesque north gable windows, sandstone cornice/belt courses,
  // and northwest Llenroc stone retaining wall + entry terrace (fixing blank north wall in Sim 120°)
  {
    const ux = -52.8;
    const uz = 10.85; // Just outside Uris Library north wall (z = 24.9 - 14.0 = 10.9)
    const uy = getH(-52.8, 24.9);
    const northFacade = new THREE.Group();
    northFacade.position.set(ux, uy, uz);

    // Continuous sandstone water-table & upper stringcourse belt
    const beltLow = addShadows(new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.45, 0.35), mats.sandstone));
    beltLow.position.set(0, 2.2, 0);
    northFacade.add(beltLow);

    const beltHigh = addShadows(new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.5, 0.42), mats.sandstone));
    beltHigh.position.set(0, 11.75, 0);
    northFacade.add(beltHigh);

    // 3 tall Romanesque arched windows with sandstone sills & voussoir arch hoods
    for (const wx of [-5.2, 0, 5.2]) {
      // Recessed glowing glass pane
      const pane = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.4, 0.22), mats.warmGlass);
      pane.position.set(wx, 6.8, -0.05);
      northFacade.add(pane);

      // Arched top fanlight glass
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.22, 12, 1, false, 0, Math.PI), mats.warmGlass);
      fan.rotation.x = Math.PI / 2;
      fan.rotation.z = Math.PI;
      fan.position.set(wx, 9.0, -0.05);
      northFacade.add(fan);

      // Sandstone surround piers & sill
      for (const sx of [-1.22, 1.22]) {
        const pier = addShadows(new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.8, 0.36), mats.sandstone));
        pier.position.set(wx + sx, 6.9, -0.04);
        northFacade.add(pier);
      }
      const sill = addShadows(new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.32, 0.52), mats.sandstone));
      sill.position.set(wx, 4.48, -0.08);
      northFacade.add(sill);

      // Sandstone semicircular arch hood
      const arch = addShadows(new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.22, 6, 14, Math.PI), mats.sandstone));
      arch.position.set(wx, 9.0, -0.08);
      northFacade.add(arch);
    }

    // Gable rose / oculus window near upper peak
    const oculusRing = addShadows(new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.24, 6, 16), mats.sandstone));
    oculusRing.position.set(0, 14.3, -0.1);
    northFacade.add(oculusRing);
    const oculusGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.2, 16), mats.warmGlass);
    oculusGlass.rotation.x = Math.PI / 2;
    oculusGlass.position.set(0, 14.3, -0.06);
    northFacade.add(oculusGlass);

    group.add(northFacade);

    // Northwest stone retaining wall & terrace between service road and Uris Library lawn
    const urisWallPts = [
      [-72.5, 4.2],
      [-66.0, 4.3],
      [-58.0, 4.2],
      [-49.5, 4.1],
    ];
    addStoneRetainingRun(urisWallPts, 0.65, 0.85);
  }

  // =========================================================================
  // 8. LIBE SLOPE EMBANKMENT WILDFLOWER / CLOVER SPRIGS (Angles 0°, 240°, 300°)
  // =========================================================================
  const tuftCoords = [
    [-88.8, -11.5], [-89.6, -9.2], [-89.2, -6.8], [-90.1, -4.2], [-89.0, -1.8],
    [-90.4, 0.8], [-89.8, 3.0], [-91.4, -13.0], [-92.0, -10.2], [-91.6, -7.4],
    [-92.2, -4.8], [-91.2, -2.0], [-88.4, -18.5], [-89.8, -20.0], [-88.9, -23.5],
  ];
  tuftCoords.forEach(([tx, tz], i) => {
    const ty = getH(tx, tz);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + i * 0.9;
      const r = 0.25 + (k % 2) * 0.22;
      const sx = tx + Math.cos(a) * r;
      const sz = tz + Math.sin(a) * r;
      const sy = getH(sx, sz);
      const sprig = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.28, 5),
        k % 2 === 0 ? mats.wildflower : mats.meadowGrass
      );
      sprig.position.set(sx, sy + 0.1, sz);
      sprig.rotation.set(0.18 * Math.sin(i + k), a, 0.18 * Math.cos(i + k));
      group.add(sprig);
    }
  });

  // =========================================================================
  // 9. PARKED CAMPUS CARS SOUTH OF MORRILL HALL (Angle 0°/60° background bay)
  // =========================================================================
  const carColors = [0x3b4d63, 0x8b2c2c, 0xc7ccd1, 0x3f4448];
  const parkedCars = [
    { x: -72.0, z: -35.8, yaw: 0.05 },
    { x: -67.8, z: -35.8, yaw: -0.04 },
    { x: -63.6, z: -35.8, yaw: 0.02 },
    { x: -59.5, z: -35.8, yaw: -0.03 },
  ];
  parkedCars.forEach((c, idx) => {
    const cy = getH(c.x, c.z);
    const car = new THREE.Group();
    car.position.set(c.x, cy, c.z);
    car.rotation.y = c.yaw;

    const bodyMat = new THREE.MeshStandardMaterial({ color: carColors[idx % carColors.length], roughness: 0.35, metalness: 0.55 });
    const body = addShadows(new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.68, 4.2), bodyMat));
    body.position.y = 0.58;
    car.add(body);

    const cabin = addShadows(new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.56, 2.2), mats.carGlass));
    cabin.position.set(0, 1.15, -0.15);
    car.add(cabin);

    for (const wx of [-0.88, 0.88]) {
      for (const wz of [-1.3, 1.3]) {
        const wheel = addShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10), mats.carTire));
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.32, wz);
        car.add(wheel);
      }
    }
    group.add(car);
  });

  if (Array.isArray(ctx?.animatables)) {
    ctx.animatables.push({
      update(_t, dt, state) {
        const isNight = Boolean(state?.isNight);
        const isSunset = !isNight && state?.timePreset === 'sunset';
        const blend = Math.min(1, (dt || 0.016) * 3.5);
        const haloTarget = isNight ? 0.22 : (isSunset ? 0.12 : 0);
        const glowTarget = isNight ? 1.85 : (isSunset ? 1.15 : 0.3);
        mats.warmHalo.opacity += (haloTarget - mats.warmHalo.opacity) * blend;
        mats.warmHalo.visible = mats.warmHalo.opacity > 0.003;
        mats.lampGlass.emissiveIntensity += (glowTarget - mats.lampGlass.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
