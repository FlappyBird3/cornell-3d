import * as THREE from 'three';

/**
 * Street View Point #017 — 119 Thurston Avenue (Cornell Heights)
 * GPS: 42.454348, -76.489241 | Local coords: (x = -381.2, z = -706.7)
 *
 * Visual-diff modeling from 6 panoramic Street View angles (0°, 60°, 120°, 180°, 240°, 300°):
 *  - North wooded hillside: dense mature deciduous forest, fern/shrub undergrowth, NE gravel pull-off
 *  - Utility corridor along north shoulder: 4 wooden utility poles, crossarms, transformers,
 *    cobra-head streetlight, and 4 sagged catenary overhead power/telecom lines
 *  - South side of Thurston Ave: concrete curb & sidewalk, dry-stacked Ithaca bluestone retaining wall,
 *    gravel front driveway/pull-off, and 4 parked vehicles (blue hatchback, silver minivan, silver SUV,
 *    silver sedan under carport)
 *  - 119 Thurston Ave Craftsman frontage: raised sage-cream stucco foundation/wall cladding, recessed
 *    dark-brown wood Craftsman front porch with columns & vertical spindle railing, exterior left entry
 *    staircase with concrete cheek wall & handrail, lower-right basement door & pent awning, utility box,
 *    and adjacent timber carport
 *  - 121 Thurston Ave frontage: front entry stoop & large spreading ornamental yard shrub/tree
 *  - South-side mature arching deciduous canopy trees framing the Thurston Ave tree tunnel
 */

export const BUILDING_OVERRIDES = {
  'Phi Delta Theta Fraternity': {
    wallColor: '#8f3f34',
    trimColor: '#f3f0e8',
    roofColor: '#3c4048',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
    hasDormers: true,
    hasPortico: true,
  },
  'Phi Kappa Tau': {
    wallColor: '#d8cfb9',
    trimColor: '#f2efe8',
    roofColor: '#3d4046',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    hasDormers: true,
  },
  'Chesterton House': {
    wallColor: '#8d735b',
    trimColor: '#3b2d23',
    roofColor: '#444850',
    roofStyle: 'gothic_steep',
    windowStyle: 'classical_tall',
    hasDormers: true,
  },
  'Alpha Chi Omega': {
    wallColor: '#e8e4da',
    trimColor: '#3a4046',
    roofColor: '#3e424a',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: true,
  },
  'Alpha Xi Delta Sorority': {
    wallColor: '#9c4b3e',
    trimColor: '#f2efe8',
    roofColor: '#444952',
    roofStyle: 'gable',
    windowStyle: 'classical_tall',
    hasDormers: true,
    hasPortico: true,
  },
};

// Thurston Avenue centerline polyline within ~40m of (-381.2, -706.7)
const ROAD_PTS = [
  [-418.8, -720.2],
  [-400.0, -713.5],
  [-381.2, -706.7],
  [-365.8, -700.0],
  [-358.5, -695.6],
  [-353.0, -691.7],
  [-346.6, -690.4],
];

function sampleRoad(s) {
  // s in [0, 1] along ROAD_PTS
  const segLens = [];
  let total = 0;
  for (let i = 0; i < ROAD_PTS.length - 1; i++) {
    const dx = ROAD_PTS[i + 1][0] - ROAD_PTS[i][0];
    const dz = ROAD_PTS[i + 1][1] - ROAD_PTS[i][1];
    const l = Math.hypot(dx, dz);
    segLens.push(l);
    total += l;
  }
  let target = Math.max(0, Math.min(1, s)) * total;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const t = segLens[i] > 0 ? target / segLens[i] : 0;
      const [x0, z0] = ROAD_PTS[i];
      const [x1, z1] = ROAD_PTS[i + 1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const l = segLens[i] || 1;
      const tx = dx / l;
      const tz = dz / l;
      // N_north = (tz, -tx), N_south = (-tz, tx)
      return {
        x: x0 + dx * t,
        z: z0 + dz * t,
        tx,
        tz,
        nx: tz,
        nz: -tx,
        yaw: Math.atan2(dx, dz),
      };
    }
    target -= segLens[i];
  }
  return { x: -381.2, z: -706.7, tx: 0.94, tz: 0.34, nx: 0.34, nz: -0.94, yaw: 1.22 };
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeBluestoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#5c5a52';
  g.fillRect(0, 0, 256, 128);
  const tones = ['#7d796e', '#6b685e', '#8c8678', '#56544c', '#737066', '#948d7d'];
  let y = 0;
  let row = 0;
  while (y < 128) {
    const h = 11 + ((row * 7) % 9);
    let x = (row % 2) * -18;
    let col = 0;
    while (x < 256) {
      const w = 28 + (((row * 13 + col * 19) % 5) * 9);
      g.fillStyle = tones[(row * 5 + col * 3) % tones.length];
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.strokeStyle = '#3c3a34';
      g.lineWidth = 1.5;
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      x += w;
      col++;
    }
    y += h;
    row++;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.0, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_017_thurston';

  const rand = seededRand(17017);

  // Shared materials
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#c4c1b8', roughness: 0.9 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#b5b2a8', roughness: 0.88 });
  const gravelMat = new THREE.MeshStandardMaterial({ color: '#8d877a', roughness: 0.96 });
  const bluestoneMat = new THREE.MeshStandardMaterial({
    map: makeBluestoneTexture(),
    roughness: 0.92,
  });
  const stuccoMat = new THREE.MeshStandardMaterial({ color: '#c9c7ae', roughness: 0.88 });
  const stuccoBaseMat = new THREE.MeshStandardMaterial({ color: '#b0af99', roughness: 0.92 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#5b3324', roughness: 0.82 });
  const trimWoodMat = new THREE.MeshStandardMaterial({ color: '#452419', roughness: 0.8 });
  const whiteFrameMat = new THREE.MeshStandardMaterial({ color: '#ece9e0', roughness: 0.72 });
  const shingleRoofMat = new THREE.MeshStandardMaterial({ color: '#3b332c', roughness: 0.88 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#2c3c48',
    roughness: 0.18,
    metalness: 0.35,
  });
  const utilBoxMat = new THREE.MeshStandardMaterial({ color: '#8a8e92', roughness: 0.65, metalness: 0.25 });
  const poleWoodMat = new THREE.MeshStandardMaterial({ color: '#6b5b49', roughness: 0.92 });
  const transformerMat = new THREE.MeshStandardMaterial({ color: '#787e84', roughness: 0.55, metalness: 0.45 });
  const wireMat = new THREE.LineBasicMaterial({ color: '#1b1d20' });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#5c626a', roughness: 0.45, metalness: 0.7 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d4',
    emissive: new THREE.Color('#ffd078'),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd288,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const trunkMats = [
    new THREE.MeshStandardMaterial({ color: '#56473a', roughness: 0.94 }),
    new THREE.MeshStandardMaterial({ color: '#65584a', roughness: 0.93 }),
    new THREE.MeshStandardMaterial({ color: '#493d33', roughness: 0.95 }),
  ];
  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#2f5e27', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#3d722e', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#4c8434', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#264d20', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#5c8f39', roughness: 0.83 }),
  ];
  const shrubMats = [
    new THREE.MeshStandardMaterial({ color: '#386b2b', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#477c32', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#2b5522', roughness: 0.9 }),
  ];

  // Shared geometries for foliage & trees
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  const shrubGeo = new THREE.DodecahedronGeometry(1, 1);

  function addDeciduousTree(x, z, height = 13, radius = 4.0, leanX = 0, leanZ = 0) {
    const y = getHeight(x, z);
    const tGroup = new THREE.Group();
    tGroup.position.set(x, y, z);

    const trunkH = height * 0.56;
    const sink = 2.4;
    const baseR = Math.max(0.16, radius * 0.075);
    const topR = baseR * 0.52;
    const trunkGeo = new THREE.CylinderGeometry(topR, baseR * 1.25, trunkH + sink, 7);
    const trunk = new THREE.Mesh(trunkGeo, trunkMats[Math.floor(rand() * trunkMats.length)]);
    trunk.position.set(leanX * 0.3, (trunkH - sink) / 2, leanZ * 0.3);
    trunk.rotation.z = -leanX * 0.08;
    trunk.rotation.x = leanZ * 0.08;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tGroup.add(trunk);

    // 4-5 overlapping crown lobes for lush organic canopy
    const lobes = 4 + Math.floor(rand() * 2);
    for (let i = 0; i < lobes; i++) {
      const ang = (i / lobes) * Math.PI * 2 + rand() * 0.7;
      const dist = i === 0 ? 0 : radius * (0.28 + rand() * 0.32);
      const lobeR = radius * (i === 0 ? 0.68 : 0.44 + rand() * 0.24);
      const lobe = new THREE.Mesh(crownGeo, foliageMats[Math.floor(rand() * foliageMats.length)]);
      lobe.scale.set(lobeR * (0.9 + rand() * 0.25), lobeR * (0.72 + rand() * 0.28), lobeR * (0.9 + rand() * 0.25));
      lobe.position.set(
        leanX + Math.cos(ang) * dist,
        trunkH + (i === 0 ? radius * 0.35 : (rand() - 0.25) * radius * 0.55),
        leanZ + Math.sin(ang) * dist
      );
      lobe.castShadow = true;
      lobe.receiveShadow = true;
      tGroup.add(lobe);
    }
    group.add(tGroup);
  }

  function addMultiTrunkTree(x, z, height = 11.5, radius = 4.4, archDirX = 0, archDirZ = 0) {
    const y = getHeight(x, z);
    const tGroup = new THREE.Group();
    tGroup.position.set(x, y, z);

    const stems = [
      { ox: -0.35, oz: -0.2, lx: archDirX * 1.4, lz: archDirZ * 1.4, h: height * 0.6 },
      { ox: 0.35, oz: 0.25, lx: archDirX * 0.7 - 0.5, lz: archDirZ * 0.7 + 0.4, h: height * 0.54 },
      { ox: 0.0, oz: -0.35, lx: archDirX * 0.4 + 0.6, lz: archDirZ * 0.4 - 0.5, h: height * 0.5 },
    ];
    const sink = 2.2;
    for (const st of stems) {
      const geo = new THREE.CylinderGeometry(0.13, 0.24, st.h + sink, 7);
      const m = new THREE.Mesh(geo, trunkMats[1]);
      m.position.set(st.ox + st.lx * 0.35, (st.h - sink) / 2, st.oz + st.lz * 0.35);
      m.rotation.z = -st.lx * 0.12;
      m.rotation.x = st.lz * 0.12;
      m.castShadow = true;
      tGroup.add(m);

      for (let j = 0; j < 2; j++) {
        const lobe = new THREE.Mesh(crownGeo, foliageMats[Math.floor(rand() * foliageMats.length)]);
        const lr = radius * (0.45 + rand() * 0.2);
        lobe.scale.set(lr * 1.15, lr * 0.76, lr * 1.1);
        lobe.position.set(
          st.ox + st.lx + (j - 0.5) * radius * 0.45,
          st.h + (j * 0.9) + radius * 0.15,
          st.oz + st.lz + (rand() - 0.5) * radius * 0.4
        );
        lobe.castShadow = true;
        tGroup.add(lobe);
      }
    }
    group.add(tGroup);
  }

  function addShrubCluster(x, z, scale = 1.4, count = 3) {
    const y = getHeight(x, z);
    const sGroup = new THREE.Group();
    sGroup.position.set(x, y, z);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(shrubGeo, shrubMats[Math.floor(rand() * shrubMats.length)]);
      const r = scale * (0.65 + rand() * 0.45);
      m.scale.set(r * 1.25, r * 0.72, r * 1.15);
      m.position.set((rand() - 0.5) * scale * 1.1, r * 0.35 - 0.25, (rand() - 0.5) * scale * 1.1);
      m.castShadow = true;
      m.receiveShadow = true;
      sGroup.add(m);
    }
    group.add(sGroup);
  }

  // Seat a vehicle on the DEM plane under its four wheels; `lift` is the paving height above grade
  function seatVehicle(vehicle, x, z, yaw, halfTrack, halfBase, lift) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wheelY = (lx, lz) => getHeight(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
    const fl = wheelY(-halfTrack, halfBase);
    const fr = wheelY(halfTrack, halfBase);
    const rl = wheelY(-halfTrack, -halfBase);
    const rr = wheelY(halfTrack, -halfBase);
    vehicle.position.set(x, (fl + fr + rl + rr) / 4 + lift, z);
    vehicle.rotation.order = 'YXZ';
    vehicle.rotation.set(
      -Math.atan((fl + fr - rl - rr) / (4 * halfBase)),
      yaw,
      Math.atan((fr + rr - fl - rl) / (4 * halfTrack))
    );
  }

  function addParkedCar(x, z, yaw, bodyColor, isMinivan = false) {
    const car = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.45 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1a1c1f', roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#b5bac2', roughness: 0.35, metalness: 0.7 });
    const winMat = new THREE.MeshStandardMaterial({ color: '#222b34', roughness: 0.12, metalness: 0.5 });

    const len = isMinivan ? 4.85 : 4.4;
    const wid = isMinivan ? 1.92 : 1.82;
    const bodyH = isMinivan ? 0.82 : 0.68;
    seatVehicle(car, x, z, yaw, wid / 2 - 0.05, len * 0.32, 0.02);

    // Lower body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(wid, bodyH, len), bodyMat);
    lower.position.y = 0.36 + bodyH / 2;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    // Cabin
    const cabLen = isMinivan ? 3.1 : 2.25;
    const cabH = isMinivan ? 0.68 : 0.56;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, cabH, cabLen), bodyMat);
    cabin.position.set(0, 0.36 + bodyH + cabH / 2 - 0.04, isMinivan ? -0.25 : -0.18);
    cabin.castShadow = true;
    car.add(cabin);

    // Windows band
    const win = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.9, cabH * 0.72, cabLen * 0.94), winMat);
    win.position.set(0, 0.36 + bodyH + cabH * 0.46, isMinivan ? -0.25 : -0.18);
    car.add(win);

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10);
    rimGeo.rotateZ(Math.PI / 2);
    for (const wx of [-wid / 2 + 0.05, wid / 2 - 0.05]) {
      for (const wz of [-len * 0.32, len * 0.32]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.35, wz);
        car.add(w);
        const r = new THREE.Mesh(rimGeo, rimMat);
        r.position.set(wx, 0.35, wz);
        car.add(r);
      }
    }
    group.add(car);
  }

  // =========================================================================
  // 1. SOUTH-SIDE CONCRETE SIDEWALK & CURB ALONG THURSTON AVENUE
  //    (Runs along south edge of road, offset 4.2m..5.7m from centerline, easing 0.35m further out and
  //    ending before Thurston Avenue bends south at the last centerline point)
  // =========================================================================
  {
    const steps = 28;
    const walkEnd = 0.955;
    for (let i = 0; i < steps; i++) {
      const s0 = (i / steps) * walkEnd;
      const s1 = ((i + 1) / steps) * walkEnd;
      const sm = (s0 + s1) * 0.5;
      const ease = 0.35 * Math.max(0, Math.min(1, (sm - 0.6) / 0.15));
      const p0 = sampleRoad(s0);
      const p1 = sampleRoad(s1);
      const pm = sampleRoad(sm);
      const segLen = Math.hypot(p1.x - p0.x, p1.z - p0.z) + 0.14;

      // Sidewalk slab (offset 4.95m south of centerline, width 1.45m, sunk 1.6m)
      const sx = pm.x - pm.nx * (4.95 + ease);
      const sz = pm.z - pm.nz * (4.95 + ease);
      const sy = getHeight(sx, sz);
      const gradeAt = (off) => {
        const ya = getHeight(p0.x - pm.nx * off, p0.z - pm.nz * off);
        const yb = getHeight(p1.x - pm.nx * off, p1.z - pm.nz * off);
        return -Math.atan2(yb - ya, segLen - 0.14);
      };
      const slabH = 1.75;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.45, slabH, segLen), concreteMat);
      slab.position.set(sx, sy + 0.14 - slabH / 2, sz);
      slab.rotation.set(gradeAt(4.95 + ease), pm.yaw, 0, 'YXZ');
      slab.receiveShadow = true;
      group.add(slab);

      // Raised concrete curb along road edge (offset 4.18m south)
      const cx = pm.x - pm.nx * (4.18 + ease);
      const cz = pm.z - pm.nz * (4.18 + ease);
      const cy = getHeight(cx, cz);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.82, segLen), curbMat);
      curb.position.set(cx, cy + 0.18 - 0.91, cz);
      curb.rotation.set(gradeAt(4.18 + ease), pm.yaw, 0, 'YXZ');
      curb.receiveShadow = true;
      group.add(curb);
    }
  }

  // =========================================================================
  // 2. DRY-STACKED ITHACA BLUESTONE RETAINING WALL & GRAVEL DRIVEWAY
  //    (Clearly visible in SV 180°, 240°, 300° right behind the south sidewalk)
  // =========================================================================
  {
    const wallSteps = 10;
    for (let i = 0; i < wallSteps; i++) {
      // Spans from s = 0.22 (west of 119 driveway) to s = 0.54 (front of 119 Thurston Ave)
      const s0 = 0.22 + (i / wallSteps) * 0.32;
      const s1 = 0.22 + ((i + 1) / wallSteps) * 0.32;
      const sm = (s0 + s1) * 0.5;
      const p0 = sampleRoad(s0);
      const p1 = sampleRoad(s1);
      const pm = sampleRoad(sm);
      const segLen = Math.hypot(p1.x - p0.x, p1.z - p0.z) + 0.15;

      const wx = pm.x - pm.nx * 6.05;
      const wz = pm.z - pm.nz * 6.05;
      const wy = getHeight(wx, wz);
      const wallH = 2.4; // sunk 1.55m into slope, ~0.85m visible above sidewalk
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.58, wallH, segLen), bluestoneMat);
      wall.position.set(wx, wy + 0.82 - wallH / 2, wz);
      wall.rotation.y = pm.yaw;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);

      // Flat flagstone coping cap
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, segLen), bluestoneMat);
      cap.position.set(wx, wy + 0.85, wz);
      cap.rotation.y = pm.yaw;
      cap.castShadow = true;
      cap.receiveShadow = true;
      group.add(cap);
    }

    // Gravel driveway / front yard terrace behind retaining wall (in front of 119 Thurston Ave)
    const gravGeo = new THREE.PlaneGeometry(18, 8.5, 8, 4);
    gravGeo.rotateX(-Math.PI / 2);
    const gPos = gravGeo.attributes.position;
    const gYaw = Math.atan2(13.4, 3.1) - Math.PI / 2; // align roughly with road/house
    const cosG = Math.cos(gYaw);
    const sinG = Math.sin(gYaw);
    const gcx = -391.5;
    const gcz = -701.2;
    for (let i = 0; i < gPos.count; i++) {
      const lx = gPos.getX(i);
      const lz = gPos.getZ(i);
      const wx = gcx + lx * cosG - lz * sinG;
      const wz = gcz + lx * sinG + lz * cosG;
      gPos.setXYZ(i, wx, getHeight(wx, wz) + 0.08, wz);
    }
    gravGeo.computeVertexNormals();
    const gravel = new THREE.Mesh(gravGeo, gravelMat);
    gravel.receiveShadow = true;
    group.add(gravel);
  }

  // =========================================================================
  // 3. 119 THURSTON AVE — CRAFTSMAN FRONTAGE, PORCH, STAIRS & TIMBER CARPORT
  //    Existing building north facade runs (-395.8, -695.2) -> (-382.4, -692.1)
  // =========================================================================
  {
    const fx = -389.1;
    const fz = -693.7;
    const fy = getHeight(fx, fz);
    // North facade runs (-395.8, -695.2) -> (-382.4, -692.1): dx = +13.4, dz = +3.1
    // In Three.js Y-rotation, (+x,0,0) -> (x*cos(ry), 0, -x*sin(ry)), so ry = -atan2(3.1, 13.4)
    const houseYaw = -Math.atan2(3.1, 13.4);

    const hGroup = new THREE.Group();
    hGroup.position.set(fx, fy, fz);
    hGroup.rotation.y = houseYaw; // local +x along facade (W->E), local -z toward Thurston Ave

    // Raised sage-cream stucco front foundation podium (sunk 2.5m below grade)
    const baseH = 4.9;
    const baseWall = new THREE.Mesh(new THREE.BoxGeometry(13.8, baseH, 2.2), stuccoBaseMat);
    baseWall.position.set(0, 2.4 - baseH / 2, -0.4);
    baseWall.castShadow = true;
    baseWall.receiveShadow = true;
    hGroup.add(baseWall);

    // Upper sage-cream stucco facade cladding across the 1st/2nd story front
    const upperWall = new THREE.Mesh(new THREE.BoxGeometry(13.8, 3.8, 0.9), stuccoMat);
    upperWall.position.set(0, 4.3, 0.2);
    upperWall.castShadow = true;
    upperWall.receiveShadow = true;
    hGroup.add(upperWall);

    // Left & right front picture windows with dark frames
    for (const wx of [-4.6, 4.6]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 0.2), trimWoodMat);
      frame.position.set(wx, 4.1, -0.28);
      hGroup.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.65, 0.24), glassMat);
      pane.position.set(wx, 4.1, -0.29);
      hGroup.add(pane);
    }

    // Recessed Craftsman front porch (center-width 5.4m, projecting 2.4m north toward road)
    const porchY = 2.45;
    const porchW = 5.4;
    const porchD = 2.4;
    // Porch foundation block underneath deck (sunk 2.5m)
    const porchBase = new THREE.Mesh(new THREE.BoxGeometry(porchW, 5.0, porchD), stuccoBaseMat);
    porchBase.position.set(-0.2, porchY - 2.5, -1.55);
    porchBase.castShadow = true;
    porchBase.receiveShadow = true;
    hGroup.add(porchBase);

    // Porch wood deck rim
    const deckRim = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.16, 0.22, porchD + 0.12), darkWoodMat);
    deckRim.position.set(-0.2, porchY + 0.08, -1.55);
    hGroup.add(deckRim);

    // Porch roof beam & dark wood overhang
    const porchBeam = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.4, 0.42, porchD + 0.45), darkWoodMat);
    porchBeam.position.set(-0.2, porchY + 3.05, -1.6);
    porchBeam.castShadow = true;
    hGroup.add(porchBeam);

    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.8, 0.22, porchD + 0.9), shingleRoofMat);
    porchRoof.position.set(-0.2, porchY + 3.35, -1.7);
    porchRoof.rotation.x = 0.18;
    porchRoof.castShadow = true;
    hGroup.add(porchRoof);

    // Porch corner posts
    for (const px of [-0.2 - porchW / 2 + 0.16, -0.2 + porchW / 2 - 0.16]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.95, 0.24), darkWoodMat);
      post.position.set(px, porchY + 1.55, -2.62);
      post.castShadow = true;
      hGroup.add(post);
    }

    // Porch front railing (top rail, bottom rail, vertical spindles)
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(porchW - 0.2, 0.1, 0.12), darkWoodMat);
    topRail.position.set(-0.2, porchY + 1.02, -2.62);
    hGroup.add(topRail);
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(porchW - 0.2, 0.08, 0.1), darkWoodMat);
    botRail.position.set(-0.2, porchY + 0.24, -2.62);
    hGroup.add(botRail);
    for (let sx = -2.5; sx <= 2.1; sx += 0.28) {
      const spindle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), darkWoodMat);
      spindle.position.set(sx, porchY + 0.63, -2.62);
      hGroup.add(spindle);
    }

    // Recessed front entry door & sidelights
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.25, 0.16), whiteFrameMat);
    doorFrame.position.set(-0.2, porchY + 1.25, -0.26);
    hGroup.add(doorFrame);
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 0.2), glassMat);
    doorGlass.position.set(-0.2, porchY + 1.5, -0.27);
    hGroup.add(doorGlass);
    for (const slx of [-1.2, 0.8]) {
      const sidelight = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.6, 0.18), glassMat);
      sidelight.position.set(slx, porchY + 1.45, -0.26);
      hGroup.add(sidelight);
    }

    // Prominent dark brown gable dormer above porch (seen clearly in SV 180° & 240°)
    const dormerY = porchY + 3.4;
    const dormerBox = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.1, 2.3), trimWoodMat);
    dormerBox.position.set(-0.2, dormerY + 1.05, -1.25);
    dormerBox.castShadow = true;
    hGroup.add(dormerBox);

    // Solid gable pediment triangle above dormer windows
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-2.25, 0);
    gableShape.lineTo(2.25, 0);
    gableShape.lineTo(0, 1.35);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 2.3, bevelEnabled: false });
    const gableFill = new THREE.Mesh(gableGeo, trimWoodMat);
    gableFill.position.set(-0.2, dormerY + 2.05, -2.4);
    hGroup.add(gableFill);

    // Dormer gable pitched roof
    const gableRoofL = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.18, 2.8), shingleRoofMat);
    gableRoofL.position.set(-1.38, dormerY + 2.72, -1.25);
    gableRoofL.rotation.z = 0.54;
    hGroup.add(gableRoofL);
    const gableRoofR = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.18, 2.8), shingleRoofMat);
    gableRoofR.position.set(0.98, dormerY + 2.72, -1.25);
    gableRoofR.rotation.z = -0.54;
    hGroup.add(gableRoofR);

    // 4 mulled dormer windows
    for (let wi = 0; wi < 4; wi++) {
      const wx = -1.45 + wi * 0.84;
      const wf = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.12, 0.14), whiteFrameMat);
      wf.position.set(wx, dormerY + 1.12, -2.42);
      hGroup.add(wf);
      const wp = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.96, 0.18), glassMat);
      wp.position.set(wx, dormerY + 1.12, -2.43);
      hGroup.add(wp);
    }

    // Exterior left-side entry staircase climbing from yard to porch (seen in SV 180° & 240°)
    // Note: in SV 180° (looking south), left side of house is EAST (+x in local coords)
    const stairSteps = 9;
    for (let st = 0; st < stairSteps; st++) {
      const frac = st / stairSteps;
      const sx = 2.6 + (stairSteps - 1 - st) * 0.34;
      const sy = 0.15 + frac * (porchY - 0.15);
      const tread = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 1.25), concreteMat);
      tread.position.set(sx, sy, -2.15);
      tread.castShadow = true;
      tread.receiveShadow = true;
      hGroup.add(tread);
    }
    // Concrete cheek wall supporting exterior stairs (sunk 2.0m)
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 1.2), stuccoBaseMat);
    cheek.position.set(4.0, 0.1, -2.15);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    hGroup.add(cheek);

    // Sloped dark-wood stair handrail
    const handRail = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.1, 0.1), darkWoodMat);
    handRail.position.set(4.05, porchY * 0.55 + 0.92, -2.72);
    handRail.rotation.z = -0.62;
    hGroup.add(handRail);

    // Lower-right (WEST, -x in local) basement entry door with brown pent awning
    const bDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 0.16), whiteFrameMat);
    bDoorFrame.position.set(-4.35, 1.1, -1.52);
    hGroup.add(bDoorFrame);
    const bDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.1, 0.2), glassMat);
    bDoorGlass.position.set(-4.35, 1.35, -1.53);
    hGroup.add(bDoorGlass);
    const bSidePanel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.16), darkWoodMat);
    bSidePanel.position.set(-5.65, 1.05, -1.5);
    hGroup.add(bSidePanel);
    const pentAwning = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 1.1), trimWoodMat);
    pentAwning.position.set(-4.95, 2.28, -1.95);
    pentAwning.rotation.x = 0.22;
    pentAwning.castShadow = true;
    hGroup.add(pentAwning);

    // Gray utility box on east corner (visible in SV 120° & 180°)
    const utilBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 0.85), utilBoxMat);
    const utilX = fx + 7.35 * Math.cos(houseYaw) - 0.8 * Math.sin(houseYaw);
    const utilZ = fz - 7.35 * Math.sin(houseYaw) - 0.8 * Math.cos(houseYaw);
    const utilTop = getHeight(utilX, utilZ) - fy + 0.1; // pad top, local to hGroup
    utilBox.position.set(7.35, utilTop + 0.55, -0.8);
    utilBox.castShadow = true;
    hGroup.add(utilBox);
    const utilPad = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 1.05), concreteMat);
    utilPad.position.set(7.35, utilTop - 0.35, -0.8);
    utilPad.receiveShadow = true;
    hGroup.add(utilPad);

    // Timber Carport immediately west of 119 Thurston Ave (local x ≈ -9.8, z ≈ -1.4)
    const cpX = -9.8;
    const cpZ = -1.2;
    const cpW = 4.6;
    const cpD = 5.4;
    const cpH = 2.75;
    for (const px of [cpX - cpW / 2 + 0.2, cpX + cpW / 2 - 0.2]) {
      for (const pz of [cpZ - cpD / 2 + 0.2, cpZ + cpD / 2 - 0.2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, cpH + 2.2, 0.2), darkWoodMat);
        post.position.set(px, (cpH - 2.2) / 2, pz);
        post.castShadow = true;
        hGroup.add(post);
      }
    }
    const cpRoofL = new THREE.Mesh(new THREE.BoxGeometry(cpW * 0.58, 0.16, cpD + 0.5), shingleRoofMat);
    cpRoofL.position.set(cpX - cpW * 0.26, cpH + 0.35, cpZ);
    cpRoofL.rotation.z = 0.26;
    cpRoofL.castShadow = true;
    hGroup.add(cpRoofL);
    const cpRoofR = new THREE.Mesh(new THREE.BoxGeometry(cpW * 0.58, 0.16, cpD + 0.5), shingleRoofMat);
    cpRoofR.position.set(cpX + cpW * 0.26, cpH + 0.35, cpZ);
    cpRoofR.rotation.z = -0.26;
    cpRoofR.castShadow = true;
    hGroup.add(cpRoofR);

    group.add(hGroup);
  }

  // =========================================================================
  // 4. PARKED VEHICLES (Matching SV 180°, 240°, 300°)
  // =========================================================================
  // Blue Subaru-style hatchback parked in front of 119 Thurston Ave
  addParkedCar(-397.4, -700.6, 1.05, '#224578', false);
  // Silver minivan parked beside it along the retaining wall
  addParkedCar(-401.2, -702.8, 1.15, '#c5c9ce', true);
  // Silver sedan sheltered under the timber carport
  addParkedCar(-399.8, -694.8, 0.25, '#d4d7dc', false);
  // Silver SUV parked further WNW in the south roadside pull-off (SV 240° & 300°)
  addParkedCar(-412.2, -711.2, 1.24, '#bfc4ca', false);

  // =========================================================================
  // 5. WOODEN UTILITY POLES, CROSSARMS, TRANSFORMERS, STREETLAMP & POWER LINES
  //    (Along north shoulder of Thurston Ave, offset ~5.3m north of centerline)
  // =========================================================================
  {
    const poleParams = [
      { s: 0.08, hasLight: true, hasTransformers: false },  // WNW pole with streetlight
      { s: 0.31, hasLight: false, hasTransformers: true },  // NNW pole with twin transformers (SV 0° left)
      { s: 0.66, hasLight: false, hasTransformers: false }, // ENE pole (SV 60° & 120°)
      { s: 0.94, hasLight: false, hasTransformers: false }, // ESE pole carrying wires out
    ];
    const poleTops = [];

    for (const pp of poleParams) {
      const pr = sampleRoad(pp.s);
      const px = pr.x + pr.nx * 5.25;
      const pz = pr.z + pr.nz * 5.25;
      const py = getHeight(px, pz);
      const poleH = 10.6;
      const sink = 2.4;

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.21, poleH + sink, 8),
        poleWoodMat
      );
      pole.position.set(px, py + (poleH - sink) / 2, pz);
      pole.castShadow = true;
      group.add(pole);

      // Wooden crossarm perpendicular to road
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.14), poleWoodMat);
      arm.position.set(px, py + poleH - 0.65, pz);
      arm.rotation.y = pr.yaw;
      group.add(arm);

      // Twin cylindrical transformers on the NNW pole (clearly seen in SV 0°)
      if (pp.hasTransformers) {
        for (const side of [-0.55, 0.55]) {
          const tx = px + pr.nx * side * 0.45 + pr.tx * side * 0.55;
          const tz = pz + pr.nz * side * 0.45 + pr.tz * side * 0.55;
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.85, 10), transformerMat);
          tr.position.set(tx, py + poleH - 1.55, tz);
          tr.castShadow = true;
          group.add(tr);
        }
      }

      // Cobra-head streetlight arm reaching over Thurston Ave on WNW pole
      if (pp.hasLight) {
        const armLen = 2.6;
        const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, armLen, 6), metalMat);
        lArm.rotation.z = Math.PI / 2;
        lArm.rotation.y = -pr.yaw + Math.PI / 2;
        lArm.position.set(px - pr.nx * (armLen * 0.48), py + poleH - 1.9, pz - pr.nz * (armLen * 0.48));
        group.add(lArm);

        const lx = px - pr.nx * (armLen * 0.92);
        const lz = pz - pr.nz * (armLen * 0.92);
        const ly = py + poleH - 2.02;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.28), metalMat);
        head.position.set(lx, ly + 0.06, lz);
        head.rotation.y = pr.yaw;
        group.add(head);

        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.2), lampGlowMat);
        bulb.position.set(lx, ly, lz);
        bulb.rotation.y = pr.yaw;
        group.add(bulb);

        const halo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), warmHaloMat);
        halo.position.set(lx, ly - 0.08, lz);
        halo.scale.set(1.25, 0.72, 1.25);
        halo.castShadow = false;
        halo.receiveShadow = false;
        group.add(halo);
      }

      poleTops.push({ x: px, y: py + poleH - 0.65, z: pz, nx: pr.nx, nz: pr.nz });
    }

    // 4 sagged catenary overhead utility/power lines between consecutive poles
    const wireOffsets = [
      { lat: -0.9, dy: 0.08, sag: 0.65 },
      { lat: 0.0, dy: 0.12, sag: 0.6 },
      { lat: 0.9, dy: 0.08, sag: 0.65 },
      { lat: 0.0, dy: -1.15, sag: 0.85 }, // lower telecom bundle
    ];
    for (let i = 0; i < poleTops.length - 1; i++) {
      const a = poleTops[i];
      const b = poleTops[i + 1];
      for (const wo of wireOffsets) {
        const pts = [];
        const segs = 12;
        for (let k = 0; k <= segs; k++) {
          const t = k / segs;
          const x = a.x + (b.x - a.x) * t + a.nx * wo.lat;
          const z = a.z + (b.z - a.z) * t + a.nz * wo.lat;
          const y = a.y + (b.y - a.y) * t + wo.dy - Math.sin(t * Math.PI) * wo.sag;
          pts.push(new THREE.Vector3(x, y, z));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        group.add(new THREE.Line(geo, wireMat));
      }
    }
  }

  // =========================================================================
  // 6. NE GRAVEL PULL-OFF / WOODS TRAIL (Seen in SV 0° right & SV 60° left)
  // =========================================================================
  {
    const trailGeo = new THREE.PlaneGeometry(4.2, 11.5, 4, 6);
    trailGeo.rotateX(-Math.PI / 2);
    const tPos = trailGeo.attributes.position;
    const tYaw = 0.52;
    const cT = Math.cos(tYaw);
    const sT = Math.sin(tYaw);
    const tcx = -374.2;
    const tcz = -712.8;
    for (let i = 0; i < tPos.count; i++) {
      const lx = tPos.getX(i);
      const lz = tPos.getZ(i);
      const wx = tcx + lx * cT - lz * sT;
      const wz = tcz + lx * sT + lz * cT;
      tPos.setXYZ(i, wx, getHeight(wx, wz) + 0.09, wz);
    }
    trailGeo.computeVertexNormals();
    const trail = new THREE.Mesh(trailGeo, gravelMat);
    trail.receiveShadow = true;
    group.add(trail);
  }

  // =========================================================================
  // 7. NORTH WOODED HILLSIDE — DENSE MATURE DECIDUOUS FOREST & UNDERGROWTH
  //    (Strictly within ~40m of (-381.2, -706.7), clear of Thurston Ave)
  // =========================================================================
  {
    // Roadside green shrub/fern banks along north shoulder (offset 5.5m..9.5m north)
    for (let i = 0; i < 18; i++) {
      const s = 0.03 + (i / 17) * 0.94;
      // Leave small gap around NE gravel pull-off (s ≈ 0.56..0.64)
      if (s > 0.55 && s < 0.63) continue;
      const pr = sampleRoad(s);
      const off = 5.6 + rand() * 3.2;
      const sx = pr.x + pr.nx * off;
      const sz = pr.z + pr.nz * off;
      addShrubCluster(sx, sz, 1.35 + rand() * 0.85, 3);
    }

    // 3 rows of dense mature deciduous trees climbing the north hillside
    const rows = [
      { count: 14, offMin: 7.2, offMax: 12.0, hMin: 12.0, hMax: 16.5, rMin: 3.6, rMax: 4.8 },
      { count: 13, offMin: 14.0, offMax: 21.5, hMin: 13.5, hMax: 18.5, rMin: 4.0, rMax: 5.4 },
      { count: 10, offMin: 23.0, offMax: 32.0, hMin: 14.5, hMax: 19.5, rMin: 4.4, rMax: 5.8 },
    ];
    for (const row of rows) {
      for (let i = 0; i < row.count; i++) {
        const s = 0.02 + (i / Math.max(1, row.count - 1)) * 0.96 + (rand() - 0.5) * 0.04;
        const pr = sampleRoad(Math.max(0.01, Math.min(0.99, s)));
        const off = row.offMin + rand() * (row.offMax - row.offMin);
        const tx = pr.x + pr.nx * off;
        const tz = pr.z + pr.nz * off;
        // Keep within ~40m radius of point 017
        if (Math.hypot(tx - (-381.2), tz - (-706.7)) > 41) continue;
        // Keep NE gravel pull-off entrance clear
        if (Math.hypot(tx - (-374.5), tz - (-711.5)) < 3.6) continue;
        const h = row.hMin + rand() * (row.hMax - row.hMin);
        const r = row.rMin + rand() * (row.rMax - row.rMin);
        // Front-row trees lean gently southward over Thurston Ave for realistic tree tunnel
        const lean = row.offMin < 10 ? 1.1 : 0.3;
        addDeciduousTree(tx, tz, h, r, -pr.nx * lean, -pr.nz * lean);
      }
    }
  }

  // =========================================================================
  // 8. SOUTH-SIDE MATURE TREES & ORNAMENTAL SHRUBS (Framing 119 & 121 Thurston)
  // =========================================================================
  {
    // Large spreading ornamental shrub/small tree between 119 and 121 Thurston Ave (SV 120° & 180°)
    addShrubCluster(-378.5, -695.4, 2.3, 5);
    addShrubCluster(-375.6, -694.0, 1.9, 4);

    // Arching multi-trunk deciduous trees right behind the retaining wall & driveway (SV 240° & 300°)
    addMultiTrunkTree(-402.0, -706.8, 12.5, 4.5, 0.35, -0.95);
    addMultiTrunkTree(-407.8, -709.4, 13.0, 4.6, 0.35, -0.95);

    // Tall shade trees framing 119 & 121 Thurston Ave and the ESE/WNW road tunnel
    const southTrees = [
      // Behind / beside 121 Thurston Ave & ESE curve (SV 120° & 180°)
      [-377.2, -696.2, 15.0, 4.8, 0.3, -0.9],
      [-367.5, -693.8, 14.0, 4.5, 0.3, -0.8],
      [-357.8, -688.8, 14.5, 4.6, 0.3, -0.8],
      [-349.5, -684.5, 13.5, 4.4, 0.2, -0.7],
      // Flanking & behind 119 Thurston Ave (SV 180° & 240°)
      [-382.2, -684.2, 16.0, 5.2, 0.0, 0.0],
      [-392.5, -681.5, 16.5, 5.4, 0.0, 0.0],
      [-403.5, -690.5, 15.0, 4.8, 0.2, -0.5],
      // WNW south-side tree tunnel (SV 240° & 300°)
      [-414.5, -705.5, 14.5, 4.7, 0.3, -0.8],
      [-419.5, -712.8, 15.0, 4.9, 0.3, -0.9],
    ];
    for (const [tx, tz, h, r, lx, lz] of southTrees) {
      addDeciduousTree(tx, tz, h, r, lx, lz);
    }

    // Lush roadside undergrowth along the far-west and far-east south shoulders
    addShrubCluster(-415.0, -711.8, 1.5, 3);
    addShrubCluster(-369.5, -695.0, 1.6, 3);
    addShrubCluster(-360.5, -690.2, 1.5, 3);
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
