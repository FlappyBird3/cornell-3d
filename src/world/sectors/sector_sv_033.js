import * as THREE from 'three';

// Street View Point #033 — Ridgewood Road hairpin & wooded tree-tunnel
// GPS: 42.454686, -76.488519 | Local Coords: (-321.9, -744.3)
// All nearby named buildings (Pi Kappa Phi 82m, Alpha Chi Omega 88m) are outside
// this point's ~40m local modeling radius; leave BUILDING_OVERRIDES empty to avoid
// conflicting with neighboring sector agents.
export const BUILDING_OVERRIDES = {};

// Exact Ridgewood Road centerline polyline within ~50m of (-321.9, -744.3) (road width = 7.0m)
const ROAD_PTS = [
  [-338.59, -701.03],
  [-319.78, -716.36],
  [-316.74, -719.36],
  [-313.86, -724.92],
  [-312.63, -730.48],
  [-314.60, -736.48],
  [-317.81, -740.37],
  [-321.91, -744.26],
  [-337.44, -751.59],
  [-348.28, -757.82],
  [-351.57, -760.26],
  [-354.52, -763.26],
  [-359.62, -769.71],
];

// Deterministic PRNG so layout is 100% reproducible across reloads
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  let t = ((px - ax) * dx + (pz - az) * dz) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function distToRoad(x, z) {
  let minD = Infinity;
  for (let i = 0; i < ROAD_PTS.length - 1; i++) {
    const [ax, az] = ROAD_PTS[i];
    const [bx, bz] = ROAD_PTS[i + 1];
    const d = distToSegment(x, z, ax, az, bx, bz);
    if (d < minD) minD = d;
  }
  return minD;
}

// Compute left-hand normal for a polyline point (for ROAD_PTS running south->hairpin->NW,
// the NE/outer side of the NW arm [6..11] is to the RIGHT of travel; we compute explicit outward normal)
function getRoadOffsetPoint(pts, idx, offsetDist) {
  const prev = pts[Math.max(0, idx - 1)];
  const next = pts[Math.min(pts.length - 1, idx + 1)];
  const tx = next[0] - prev[0];
  const tz = next[1] - prev[1];
  const len = Math.hypot(tx, tz) || 1;
  // For travel from SE (-314,-736) to NW (-354,-763): tx < 0, tz < 0.
  // Right-hand normal in XZ (pointing NE, i.e. +x, -z) is (-tz/len, tx/len) -> (+, -)
  const nx = -tz / len;
  const nz = tx / len;
  return [pts[idx][0] + nx * offsetDist, pts[idx][1] + nz * offsetDist, nx, nz];
}

function samplePolyline(pts, step = 1.6) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const segLen = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(segLen / step));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      out.push([ax + (bx - ax) * t, az + (bz - az) * t]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_033_ridgewood_road';
  const getH = (x, z) => (typeof ctx.getHeight === 'function' ? ctx.getHeight(x, z) : 0);
  const rand = mulberry32(33033);

  // ---------------------------------------------------------------------------
  // Materials (authentic May foliage greens, weathered Ithaca concrete, dark bark)
  // ---------------------------------------------------------------------------
  const concreteCurbMat = new THREE.MeshStandardMaterial({ color: 0xb5b1a6, roughness: 0.9, metalness: 0.02 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xc2bdb0, roughness: 0.92, metalness: 0.02 });
  const sidewalkJointMat = new THREE.MeshStandardMaterial({ color: 0x6b685f, roughness: 0.95 });
  const vergeGrassMat = new THREE.MeshStandardMaterial({ color: 0x3b6e29, roughness: 0.94 });
  const ironGrateMat = new THREE.MeshStandardMaterial({ color: 0x3b3632, roughness: 0.72, metalness: 0.58 });
  const drainVoidMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.98 });
  const fieldstoneMat = new THREE.MeshStandardMaterial({ color: 0x6f6c64, roughness: 0.94, metalness: 0.02 });

  const barkMats = [
    new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: 0x5c5347, roughness: 0.94 }),
    new THREE.MeshStandardMaterial({ color: 0x3e372f, roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ color: 0x685f52, roughness: 0.92 }),
  ];

  // Rich May deciduous leaf palette matching the sunlit Cornell Heights Street View
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x3b7a2c, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x4d8f34, roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: 0x2f6824, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x5ea33d, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0x27571f, roughness: 0.9 }),
  ];

  const groundcoverMats = [
    new THREE.MeshStandardMaterial({ color: 0x2e6423, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0x3d792d, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x25531c, roughness: 0.94 }),
    new THREE.MeshStandardMaterial({ color: 0x4d8835, roughness: 0.88 }),
  ];

  // Shared unit geometries
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.75, 1.0, 1, 7);
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  const bushGeo = new THREE.DodecahedronGeometry(1, 1);

  // ---------------------------------------------------------------------------
  // 1. Concrete Curb & Weathered Concrete Sidewalk along NE side of Ridgewood Rd
  //    (visible in 0°, 60°, 300° Street View — runs from NW end down to the bend)
  // ---------------------------------------------------------------------------
  const nwArmPts = ROAD_PTS.slice(5, 12); // [-314.6,-736.5] through [-321.9,-744.3] to [-354.5,-763.3]
  const sampledNW = samplePolyline(nwArmPts, 1.85);

  const curbPts = [];
  const vergePts = [];
  const walkPts = [];
  for (let i = 0; i < sampledNW.length; i++) {
    const [cx, cz] = getRoadOffsetPoint(sampledNW, i, 3.62);
    const [vx, vz] = getRoadOffsetPoint(sampledNW, i, 4.18);
    const [wx, wz] = getRoadOffsetPoint(sampledNW, i, 5.05);
    curbPts.push([cx, cz]);
    vergePts.push([vx, vz]);
    walkPts.push([wx, wz]);
  }

  for (let i = 0; i < curbPts.length - 1; i++) {
    // Curb segment (sunk 1.2m below terrain so slopes never expose gaps)
    const [ax, az] = curbPts[i];
    const [bx, bz] = curbPts[i + 1];
    const segLen = Math.hypot(bx - ax, bz - az);
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    const ay = getH(ax, az);
    const by = getH(bx, bz);
    const my = (ay + by) * 0.5;
    const yaw = Math.atan2(bx - ax, bz - az);
    const slope = Math.atan2(by - ay, segLen);

    const curb = new THREE.Mesh(boxGeo, concreteCurbMat);
    curb.scale.set(0.24, 1.32, segLen + 0.08);
    curb.position.set(mx, my - 0.54, mz);
    curb.rotation.order = 'YXZ';
    curb.rotation.y = yaw;
    curb.rotation.x = -slope;
    curb.receiveShadow = true;
    curb.castShadow = true;
    group.add(curb);

    // Narrow mossy-grass verge strip between curb and sidewalk
    const [vax, vaz] = vergePts[i];
    const [vbx, vbz] = vergePts[i + 1];
    const vLen = Math.hypot(vbx - vax, vbz - vaz);
    const vmx = (vax + vbx) * 0.5;
    const vmz = (vaz + vbz) * 0.5;
    const vay = getH(vax, vaz);
    const vby = getH(vbx, vbz);
    const vmy = (vay + vby) * 0.5;
    const vyaw = Math.atan2(vbx - vax, vbz - vaz);
    const vslope = Math.atan2(vby - vay, vLen);

    const verge = new THREE.Mesh(boxGeo, vergeGrassMat);
    verge.scale.set(0.95, 1.35, vLen + 0.08);
    verge.position.set(vmx, vmy - 0.61, vmz);
    verge.rotation.order = 'YXZ';
    verge.rotation.y = vyaw;
    verge.rotation.x = -vslope;
    verge.receiveShadow = true;
    group.add(verge);

    // Sidewalk slab segment (with concrete skirt sunk 1.4m into hillside)
    const [wax, waz] = walkPts[i];
    const [wbx, wbz] = walkPts[i + 1];
    const wLen = Math.hypot(wbx - wax, wbz - waz);
    const wmx = (wax + wbx) * 0.5;
    const wmz = (waz + wbz) * 0.5;
    const way = getH(wax, waz);
    const wby = getH(wbx, wbz);
    const wmy = (way + wby) * 0.5;
    const wyaw = Math.atan2(wbx - wax, wbz - waz);
    const wslope = Math.atan2(wby - way, wLen);

    const slab = new THREE.Mesh(boxGeo, sidewalkMat);
    slab.scale.set(1.42, 1.46, wLen - 0.04);
    slab.position.set(wmx, wmy - 0.65, wmz);
    slab.rotation.order = 'YXZ';
    slab.rotation.y = wyaw;
    slab.rotation.x = -wslope;
    slab.receiveShadow = true;
    group.add(slab);

    // Dark expansion joint line between concrete sidewalk slabs
    const joint = new THREE.Mesh(boxGeo, sidewalkJointMat);
    joint.scale.set(1.44, 0.03, 0.05);
    joint.position.set(wax, way + 0.085, waz);
    joint.rotation.y = wyaw;
    group.add(joint);
  }

  // ---------------------------------------------------------------------------
  // 2. Storm Drain Catch Basin & Concrete Curb Wing at the Bend (60° & 120° SV)
  // ---------------------------------------------------------------------------
  {
    const [dx, dz, nx, nz] = getRoadOffsetPoint(sampledNW, 1, 3.85);
    const dy = getH(dx, dz);
    const drainYaw = Math.atan2(-nz, nx);

    const drainGroup = new THREE.Group();
    drainGroup.position.set(dx, dy, dz);
    drainGroup.rotation.y = drainYaw;

    // Concrete apron sunk 1.5m into ground
    const apron = new THREE.Mesh(boxGeo, concreteCurbMat);
    apron.scale.set(1.45, 1.56, 1.15);
    apron.position.set(0, -0.72, 0);
    apron.receiveShadow = true;
    drainGroup.add(apron);

    // Dark basin void
    const basin = new THREE.Mesh(boxGeo, drainVoidMat);
    basin.scale.set(0.92, 0.06, 0.62);
    basin.position.set(0, 0.065, 0);
    drainGroup.add(basin);

    // Cast-iron parallel grate bars
    for (let b = -4; b <= 4; b++) {
      const bar = new THREE.Mesh(boxGeo, ironGrateMat);
      bar.scale.set(0.055, 0.04, 0.64);
      bar.position.set(b * 0.1, 0.085, 0);
      drainGroup.add(bar);
    }

    // Angled concrete curb wing directing stormwater off the sidewalk into the grate
    const wing = new THREE.Mesh(boxGeo, concreteCurbMat);
    wing.scale.set(0.24, 1.35, 2.3);
    wing.position.set(0.65, -0.48, 0.85);
    wing.rotation.y = 0.62;
    wing.castShadow = true;
    wing.receiveShadow = true;
    drainGroup.add(wing);

    group.add(drainGroup);
  }

  // ---------------------------------------------------------------------------
  // Helper: Multi-Branch Mature Deciduous Tree (authentic Ithaca oak/maple/beech)
  // Sinks trunk 2.0m below terrain so nothing floats on steep slopes.
  // ---------------------------------------------------------------------------
  function addDeciduousTree(x, z, opts = {}) {
    const y = getH(x, z);
    const height = opts.height ?? (11 + rand() * 6);
    const radius = opts.radius ?? (0.22 + rand() * 0.22);
    const leanX = opts.leanX ?? (rand() - 0.5) * 0.14;
    const leanZ = opts.leanZ ?? (rand() - 0.5) * 0.14;
    const spread = opts.spread ?? (3.6 + rand() * 2.4);
    const barkMat = barkMats[Math.floor(rand() * barkMats.length)];

    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    // Main trunk (extends 2.0m underground up to 65% of tree height)
    const trunkH = height * 0.68;
    const trunk = new THREE.Mesh(cylGeo, barkMat);
    trunk.scale.set(radius, trunkH + 2.0, radius);
    trunk.position.set(leanX * trunkH * 0.35, (trunkH - 2.0) * 0.5, leanZ * trunkH * 0.35);
    trunk.rotation.z = -leanX;
    trunk.rotation.x = leanZ;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const topX = leanX * trunkH;
    const topZ = leanZ * trunkH;

    // 3–4 sweeping primary boughs (optionally biased toward road for overhanging canopy)
    const numBoughs = opts.slender ? 2 : (3 + Math.floor(rand() * 2));
    for (let i = 0; i < numBoughs; i++) {
      const ang = (opts.overhangAngle !== undefined && i === 0)
        ? opts.overhangAngle
        : (i / numBoughs) * Math.PI * 2 + rand() * 0.9;
      const bLen = (opts.overhangAngle !== undefined && i === 0)
        ? spread * 1.35
        : spread * (0.72 + rand() * 0.45);
      const tilt = 0.48 + rand() * 0.38;
      const bough = new THREE.Mesh(cylGeo, barkMat);
      const br = radius * 0.44;
      bough.scale.set(br, bLen, br);
      const startY = trunkH * (0.76 + rand() * 0.2);
      const bx = topX * 0.8 + Math.sin(ang) * Math.sin(tilt) * bLen * 0.48;
      const by = startY + Math.cos(tilt) * bLen * 0.48;
      const bz = topZ * 0.8 + Math.cos(ang) * Math.sin(tilt) * bLen * 0.48;
      bough.position.set(bx, by, bz);
      bough.rotation.order = 'YXZ';
      bough.rotation.y = ang;
      bough.rotation.x = tilt;
      bough.castShadow = true;
      tree.add(bough);

      // Foliage cluster at bough tip
      const leafMat = leafMats[Math.floor(rand() * leafMats.length)];
      const cr = spread * (0.52 + rand() * 0.24);
      const tipCrown = new THREE.Mesh(crownGeo, leafMat);
      tipCrown.scale.set(cr * 1.15, cr * 0.78, cr * 1.15);
      tipCrown.position.set(
        topX * 0.8 + Math.sin(ang) * Math.sin(tilt) * bLen * 0.95,
        startY + Math.cos(tilt) * bLen * 0.92,
        topZ * 0.8 + Math.cos(ang) * Math.sin(tilt) * bLen * 0.95
      );
      tipCrown.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      tipCrown.castShadow = true;
      tipCrown.receiveShadow = true;
      tree.add(tipCrown);
    }

    // Upper layered crown puffs (4–6 organic clusters)
    const puffCount = opts.slender ? 4 : 6;
    for (let p = 0; p < puffCount; p++) {
      const ang = (p / puffCount) * Math.PI * 2 + rand() * 0.7;
      const dist = p === 0 ? 0 : spread * (0.32 + rand() * 0.35);
      const cr = spread * (p === 0 ? 0.72 : (0.48 + rand() * 0.26));
      const leafMat = leafMats[Math.floor(rand() * leafMats.length)];
      const puff = new THREE.Mesh(crownGeo, leafMat);
      puff.scale.set(cr * 1.18, cr * 0.76, cr * 1.12);
      puff.position.set(
        topX + Math.cos(ang) * dist,
        trunkH + (p === 0 ? cr * 0.45 : (rand() - 0.2) * cr * 0.65),
        topZ + Math.sin(ang) * dist
      );
      puff.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    }

    group.add(tree);
  }

  // Helper: Slender Understory Sapling / Multi-Stem Woodland Shrub (visible in 0°, 60°, 120°)
  function addSapling(x, z, h = 5.5, leanX = 0, leanZ = 0) {
    const y = getH(x, z);
    const barkMat = barkMats[Math.floor(rand() * barkMats.length)];
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const stems = 1 + Math.floor(rand() * 2);
    for (let s = 0; s < stems; s++) {
      const lx = leanX + (rand() - 0.5) * 0.22;
      const lz = leanZ + (rand() - 0.5) * 0.22;
      const sh = h * (0.8 + rand() * 0.35);
      const stem = new THREE.Mesh(cylGeo, barkMat);
      stem.scale.set(0.065, sh + 1.6, 0.065);
      stem.position.set(lx * sh * 0.4, (sh - 1.6) * 0.5, lz * sh * 0.4);
      stem.rotation.z = -lx;
      stem.rotation.x = lz;
      g.add(stem);

      for (let k = 0; k < 2; k++) {
        const puff = new THREE.Mesh(bushGeo, leafMats[Math.floor(rand() * leafMats.length)]);
        const r = 0.8 + rand() * 0.45;
        puff.scale.set(r * 1.15, r * 0.75, r * 1.05);
        puff.position.set(
          lx * sh * (0.8 + k * 0.18) + (rand() - 0.5) * 0.45,
          sh * (0.78 + k * 0.18),
          lz * sh * (0.8 + k * 0.18) + (rand() - 0.5) * 0.45
        );
        puff.castShadow = true;
        g.add(puff);
      }
    }
    group.add(g);
  }

  // Helper: Low Lush Groundcover / Vinca / Fern Bank Mound (sunk 1.2m into slope)
  function addGroundcover(x, z, rx = 1.8, ry = 0.65, rz = 1.8) {
    const y = getH(x, z);
    const m = new THREE.Mesh(bushGeo, groundcoverMats[Math.floor(rand() * groundcoverMats.length)]);
    m.scale.set(rx, ry + 0.9, rz);
    m.position.set(x, y - 0.65, z);
    m.rotation.set((rand() - 0.5) * 0.3, rand() * Math.PI * 2, (rand() - 0.5) * 0.3);
    m.receiveShadow = true;
    m.castShadow = true;
    group.add(m);
  }

  // ---------------------------------------------------------------------------
  // 3. Hero Trees Directly Matched to the 6 Street View Angles
  // ---------------------------------------------------------------------------
  // 3A. Large mature corner oak just east of the storm drain (prominent right-foreground in 60° & center-left in 120°)
  addDeciduousTree(-311.2, -737.2, { height: 15.5, radius: 0.44, spread: 5.2, overhangAngle: -2.2 });

  // 3B. Iconic leaning multi-trunk gnarled tree over the ENE hollow (prominent in 60° & 120° SV)
  addDeciduousTree(-309.5, -743.8, { height: 13.0, radius: 0.28, leanX: -0.22, leanZ: 0.18, spread: 4.6 });
  addDeciduousTree(-308.4, -744.6, { height: 11.5, radius: 0.22, leanX: 0.16, leanZ: -0.14, spread: 3.8 });

  // 3C. Tall foreground maple directly north behind the concrete sidewalk (center of 0° SV)
  addDeciduousTree(-319.0, -752.4, { height: 16.0, radius: 0.36, spread: 5.2, overhangAngle: 0.0 });
  addSapling(-324.6, -752.8, 6.2, -0.18, 0.22); // arching sapling over sidewalk left of trunk in 0° SV
  addSapling(-317.8, -750.2, 5.6, 0.06, 0.12);
  addSapling(-315.4, -748.4, 5.8, -0.05, 0.08);

  // ---------------------------------------------------------------------------
  // 4. NE Sidewalk Woodland Wall (0°, 60°, 300° — creates the NE side of tree tunnel)
  // ---------------------------------------------------------------------------
  const neBackline = samplePolyline(nwArmPts, 4.4);
  for (let i = 0; i < neBackline.length; i++) {
    // Row 1: right behind sidewalk (offset ~7.8m–11m NE of road centerline)
    const [tx1, tz1, nx, nz] = getRoadOffsetPoint(neBackline, i, 8.2 + rand() * 2.8);
    if (distToRoad(tx1, tz1) >= 6.8 && Math.hypot(tx1 + 321.9, tz1 + 744.3) <= 40) {
      const roadwardAng = Math.atan2(-nx, -nz);
      addDeciduousTree(tx1, tz1, {
        height: 12.5 + rand() * 5.0,
        radius: 0.24 + rand() * 0.16,
        spread: 4.2 + rand() * 1.8,
        overhangAngle: roadwardAng,
      });
    }
    // Understory saplings & ferns right behind sidewalk slab (offset ~6.6m)
    const [sx, sz] = getRoadOffsetPoint(neBackline, i, 6.6 + rand() * 1.2);
    if (distToRoad(sx, sz) >= 6.0 && Math.hypot(sx + 321.9, sz + 744.3) <= 40) {
      if (i % 2 === 0) addSapling(sx, sz, 4.4 + rand() * 2.4);
      addGroundcover(sx, sz, 1.9 + rand() * 0.9, 0.55 + rand() * 0.45, 1.9 + rand() * 0.9);
    }
    // Row 2: deeper woods (offset ~15m–25m NE of road centerline)
    const [tx2, tz2] = getRoadOffsetPoint(neBackline, i, 15.5 + rand() * 9.0);
    if (distToRoad(tx2, tz2) >= 7.0 && Math.hypot(tx2 + 321.9, tz2 + 744.3) <= 41) {
      addDeciduousTree(tx2, tz2, {
        height: 13.5 + rand() * 5.5,
        radius: 0.26 + rand() * 0.18,
        spread: 4.5 + rand() * 2.0,
      });
    }
  }

  // Fill the ENE wooded hollow (60° view, out to ~38m from point)
  const eneHollowCoords = [
    [-304, -748], [-298, -752], [-302, -740], [-294, -744], [-288, -748],
    [-296, -736], [-290, -738], [-312, -756], [-306, -762], [-298, -760],
    [-318, -762], [-312, -768], [-326, -768], [-334, -772], [-304, -754],
    [-301, -746], [-293, -753], [-308, -751], [-289, -757],
  ];
  for (const [hx, hz] of eneHollowCoords) {
    if (distToRoad(hx, hz) >= 6.2 && Math.hypot(hx + 321.9, hz + 744.3) <= 41) {
      addDeciduousTree(hx, hz, {
        height: 12.0 + rand() * 6.0,
        radius: 0.22 + rand() * 0.18,
        spread: 4.0 + rand() * 2.2,
      });
      addGroundcover(hx + (rand() - 0.5) * 3, hz + (rand() - 0.5) * 3, 2.4, 0.85, 2.4);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Outer Hairpin Embankment Woods (120° & 180° — steep wooded east/SE bank)
  // ---------------------------------------------------------------------------
  const hairpinPts = ROAD_PTS.slice(1, 7); // [-319.8,-716.4] -> [-312.6,-730.5] -> [-314.6,-736.5]
  const sampledHairpin = samplePolyline(hairpinPts, 3.4);

  for (let i = 0; i < sampledHairpin.length; i++) {
    const [px, pz] = sampledHairpin[i];
    // Outward normal for the east side of the hairpin points roughly (+x, slight +z)
    const ex1 = px + 5.6 + rand() * 2.4;
    const ez1 = pz + (rand() - 0.4) * 2.5;
    if (distToRoad(ex1, ez1) >= 4.9 && Math.hypot(ex1 + 321.9, ez1 + 744.3) <= 41) {
      addGroundcover(px + 4.4, pz + (rand() - 0.5) * 1.4, 2.1, 0.95, 2.1);
      addDeciduousTree(ex1, ez1, {
        height: 13.0 + rand() * 5.0,
        radius: 0.25 + rand() * 0.16,
        spread: 4.4 + rand() * 1.8,
        overhangAngle: -Math.PI * 0.5, // arch west over the hairpin road
      });
    }
    const ex2 = px + 13.5 + rand() * 7.5;
    const ez2 = pz + (rand() - 0.5) * 4.5;
    if (distToRoad(ex2, ez2) >= 6.0 && Math.hypot(ex2 + 321.9, ez2 + 744.3) <= 41) {
      addDeciduousTree(ex2, ez2, {
        height: 14.0 + rand() * 5.5,
        radius: 0.28 + rand() * 0.18,
        spread: 4.8 + rand() * 2.0,
      });
    }
    // Occasional Llenroc fieldstone bank outcrop tucked into the outer hairpin slope
    if (i % 3 === 1 && distToRoad(px + 4.3, pz) >= 4.0) {
      const sy = getH(px + 4.3, pz);
      const rock = new THREE.Mesh(bushGeo, fieldstoneMat);
      rock.scale.set(1.1 + rand() * 0.6, 0.85, 1.3 + rand() * 0.6);
      rock.position.set(px + 4.3, sy - 0.3, pz);
      rock.rotation.set(rand(), rand(), rand());
      rock.receiveShadow = true;
      group.add(rock);
    }
  }

  // ---------------------------------------------------------------------------
  // 6. SW/W Wooded Switchback Island & SW Road Shoulder (180°, 240°, 300° SV)
  //    Dense stand of tall slender deciduous trunks + lush roadside ivy/fern bank
  // ---------------------------------------------------------------------------
  // Continuous lush green shoulder bank along the SW side of the NW arm (240° & 300° SV)
  const swShoulder = samplePolyline(ROAD_PTS.slice(6, 13), 2.3);
  for (let i = 0; i < swShoulder.length; i++) {
    const [sx, sz] = getRoadOffsetPoint(swShoulder, i, -4.35);
    if (distToRoad(sx, sz) >= 3.85 && Math.hypot(sx + 321.9, sz + 744.3) <= 41) {
      addGroundcover(sx, sz, 1.7 + rand() * 0.6, 0.55 + rand() * 0.35, 1.7 + rand() * 0.6);
    }
  }

  // Dense slender-trunk woodland filling the triangular hairpin island between upper & lower arms
  for (let gx = -356; gx <= -317; gx += 4.2) {
    for (let gz = -755; gz <= -708; gz += 4.2) {
      const tx = gx + (rand() - 0.5) * 2.4;
      const tz = gz + (rand() - 0.5) * 2.4;
      if (Math.hypot(tx + 321.9, tz + 744.3) > 40) continue;
      // Only inside/SW of the upper NW arm (above line roughly from (-321.9,-744.3) NW to (-359.6,-769.7))
      // and strictly clear of ALL road segments by at least 4.9m
      const upperArmZ = -744.3 + (tx - (-321.9)) * 0.56;
      if (tz < upperArmZ + 3.2) continue;
      if (distToRoad(tx, tz) < 4.95) continue;

      addDeciduousTree(tx, tz, {
        height: 11.5 + rand() * 5.5,
        radius: 0.16 + rand() * 0.14,
        spread: 3.4 + rand() * 1.9,
        slender: rand() < 0.65,
        overhangAngle: distToRoad(tx, tz) < 7.5 ? -0.45 : undefined,
      });

      if (rand() < 0.7) {
        addGroundcover(tx + (rand() - 0.5) * 2.0, tz + (rand() - 0.5) * 2.0, 2.0, 0.65, 2.0);
      }
    }
  }

  // Extra low understory shrubs right along the inside curve edge (180° & 240° foreground)
  const insideCurve = samplePolyline(ROAD_PTS.slice(2, 8), 2.5);
  for (let i = 0; i < insideCurve.length; i++) {
    const [ix, iz] = getRoadOffsetPoint(insideCurve, i, -4.45);
    if (distToRoad(ix, iz) >= 3.9 && Math.hypot(ix + 321.9, iz + 744.3) <= 40) {
      addGroundcover(ix, iz, 1.8 + rand() * 0.6, 0.65 + rand() * 0.35, 1.8 + rand() * 0.6);
      if (i % 2 === 0 && distToRoad(ix - 1.2, iz) >= 5.2 && Math.hypot(ix + 321.9, iz + 735.0) > 4.0) {
        addSapling(ix - 1.2, iz, 5.4 + rand() * 2.0);
      }
    }
  }

  return { group };
}
