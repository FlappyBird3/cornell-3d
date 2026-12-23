import * as THREE from 'three';

// Street View Point #073 — Central Avenue (x=-90.2, z=-122.7)
// Visual-diff modeled from 6 panoramic Street View angles (0°, 60°, 120°, 180°, 240°, 300°)
// Scope: ~40m radius around Central Ave between McGraw Hall, Morrill Hall, and upper Libe Slope.

export const BUILDING_OVERRIDES = {
  'McGraw Hall': {
    wallColor: '#6f685c',
    trimColor: '#d4cbb8',
    roofColor: '#434852',
    roofStyle: 'mansard',
    windowStyle: 'roman_arched',
    hasDormers: true,
    stories: 4,
  },
  'Morrill Hall': {
    wallColor: '#726b5e',
    trimColor: '#d4cbb8',
    roofColor: '#464c56',
    roofStyle: 'mansard',
    windowStyle: 'roman_arched',
    hasDormers: true,
    stories: 4,
  },
};

// Exact Central Avenue centerline waypoints near point 073
const CENTRAL_AVE_PTS = [
  [-84.8, -77.4],
  [-87.4, -99.1],
  [-90.2, -122.7],
  [-98.5, -154.1],
  [-100.5, -166.0],
];

function centralAveSample(z) {
  for (let i = 0; i < CENTRAL_AVE_PTS.length - 1; i++) {
    const [x0, z0] = CENTRAL_AVE_PTS[i];
    const [x1, z1] = CENTRAL_AVE_PTS[i + 1];
    if ((z <= z0 && z >= z1) || i === CENTRAL_AVE_PTS.length - 2) {
      const t = Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
      const x = x0 + (x1 - x0) * t;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      // Tangent pointing north (decreasing z), normal pointing east (+x)
      const tx = dx / len;
      const tz = dz / len;
      const nx = -tz;
      const nz = tx;
      const angle = Math.atan2(dx, dz);
      return { x, z, tx, tz, nx, nz, angle };
    }
  }
  return { x: -90.2, z, tx: -0.25, tz: -0.97, nx: 0.97, nz: -0.25, angle: 0 };
}

function makeFireLaneSignTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f3ee';
  g.fillRect(0, 0, 256, 384);
  g.strokeStyle = '#b31b1b';
  g.lineWidth = 12;
  g.strokeRect(10, 10, 236, 364);
  g.fillStyle = '#b31b1b';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 54px sans-serif';
  g.fillText('NO', 128, 74);
  g.font = 'bold 42px sans-serif';
  g.fillText('PARKING', 128, 130);
  g.font = 'bold 44px sans-serif';
  g.fillText('FIRE', 128, 206);
  g.fillText('LANE', 128, 256);
  // Double-headed arrow
  g.fillRect(46, 322, 164, 12);
  g.beginPath();
  g.moveTo(28, 328);
  g.lineTo(54, 310);
  g.lineTo(54, 346);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(228, 328);
  g.lineTo(202, 310);
  g.lineTo(202, 346);
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeParkingPermitSignTexture(line1 = 'PERMIT', line2 = 'PARKING') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#f5f4f0';
  g.fillRect(0, 0, 256, 320);
  g.fillStyle = '#b31b1b';
  g.fillRect(12, 12, 232, 68);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 34px sans-serif';
  g.fillText('CORNELL', 128, 46);
  g.strokeStyle = '#333';
  g.lineWidth = 6;
  g.strokeRect(12, 12, 232, 296);
  g.fillStyle = '#1f2329';
  g.font = 'bold 38px sans-serif';
  g.fillText(line1, 128, 148);
  g.fillText(line2, 128, 204);
  g.font = 'bold 26px sans-serif';
  g.fillStyle = '#b31b1b';
  g.fillText('TOW-AWAY ZONE', 128, 266);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_073_central_avenue';

  // Shared materials
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#c8c3b6', roughness: 0.9 });
  const jointMat = new THREE.MeshStandardMaterial({ color: '#9c9689', roughness: 0.95 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#aba69b', roughness: 0.88 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#464a50', roughness: 0.92 });
  const stripeWhiteMat = new THREE.MeshStandardMaterial({ color: '#e6e4dc', roughness: 0.7 });
  const stripeYellowMat = new THREE.MeshStandardMaterial({ color: '#dfb63b', roughness: 0.65 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#6d665b', roughness: 0.92 });
  const sandstoneMat = new THREE.MeshStandardMaterial({ color: '#cfc6b2', roughness: 0.85 });
  const slateMat = new THREE.MeshStandardMaterial({ color: '#3f4550', roughness: 0.72 });
  const oakDoorMat = new THREE.MeshStandardMaterial({ color: '#4c3222', roughness: 0.78 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#3b2d26', roughness: 0.55, metalness: 0.45 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#26292e', roughness: 0.55, metalness: 0.5 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4d3b2d', roughness: 0.95 });
  const pineMatDark = new THREE.MeshStandardMaterial({ color: '#2c4d26', roughness: 0.92, flatShading: true });
  const pineMatMid = new THREE.MeshStandardMaterial({ color: '#3d6631', roughness: 0.92, flatShading: true });
  const pineMatTip = new THREE.MeshStandardMaterial({ color: '#557d3b', roughness: 0.92, flatShading: true });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#355c2b', roughness: 0.88, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#467035', roughness: 0.88, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#567d3d', roughness: 0.88, flatShading: true }),
  ];
  const yewMat = new THREE.MeshStandardMaterial({ color: '#264324', roughness: 0.92, flatShading: true });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#263442', roughness: 0.2, metalness: 0.55 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#bfc5cc', roughness: 0.35, metalness: 0.7 });
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: '#f5eedc',
    emissive: '#ffcf7a',
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf7a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // ---------------------------------------------------------------------------
  // 1. WEST SIDEWALK, GRANITE CURB & MUGO PINE HEDGE (Central Ave z = -158..-84)
  // ---------------------------------------------------------------------------
  const segLen = 2.6;
  for (let z = -158; z <= -86; z += segLen) {
    const s = centralAveSample(z);
    const sNext = centralAveSample(z + segLen);
    const midX = (s.x + sNext.x) * 0.5;
    const midZ = (s.z + sNext.z) * 0.5;
    const segDist = Math.hypot(sNext.x - s.x, sNext.z - s.z);
    const rotY = Math.atan2(sNext.x - s.x, sNext.z - s.z);

    // West granite curb at offset -3.72m from centerline
    const curbX = midX - s.nx * 3.72;
    const curbZ = midZ - s.nz * 3.72;
    const curbY = getHeight(curbX, curbZ);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.8, segDist + 0.45), curbMat);
    curb.position.set(curbX, curbY - 0.62, curbZ);
    curb.rotation.y = rotY;
    curb.receiveShadow = true;
    group.add(curb);

    // Wide concrete sidewalk at offset -6.45m (width 2.4m, sunk 1.8m into Libe Slope edge)
    const swX = midX - s.nx * 6.45;
    const swZ = midZ - s.nz * 6.45;
    const swY = getHeight(swX, swZ);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.0, segDist + 0.55), concreteMat);
    slab.position.set(swX, swY - 0.82, swZ);
    slab.rotation.y = rotY;
    slab.receiveShadow = true;
    group.add(slab);

    // Subtle expansion joint line between sidewalk slabs
    const joint = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.03, 0.06), jointMat);
    joint.position.set(swX, swY + 0.19, swZ);
    joint.rotation.y = rotY;
    group.add(joint);
  }

  // Mugo-pine evergreen hedge strip between west curb (-3.7m) and west sidewalk (-5.2m)
  // Matches real_000, real_060, real_120, real_180 (continuous along z=-146..-92, with a bench break at z=-116..-113)
  const pineClusterGeo = new THREE.DodecahedronGeometry(0.68, 1);
  let hedgeSeed = 11;
  const rand = () => {
    hedgeSeed = (hedgeSeed * 1664525 + 1013904223) >>> 0;
    return hedgeSeed / 4294967296;
  };
  for (let z = -146; z <= -90; z += 0.95) {
    if (z > -116.8 && z < -113.2) continue; // bench & ornamental tree opening
    const s = centralAveSample(z);
    for (let row = 0; row < 2; row++) {
      const off = 4.25 + row * 0.62 + (rand() - 0.5) * 0.22;
      const hx = s.x - s.nx * off;
      const hz = s.z - s.nz * off;
      const hy = getHeight(hx, hz);
      const r = 0.72 + rand() * 0.36;
      const hScale = 0.62 + rand() * 0.28;
      const mat = row === 0 ? (rand() > 0.35 ? pineMatMid : pineMatTip) : pineMatDark;
      const bush = new THREE.Mesh(pineClusterGeo, mat);
      bush.scale.set(r * 1.1, r * hScale, r * 1.05);
      bush.position.set(hx, hy + r * hScale * 0.45, hz);
      bush.rotation.set(rand() * 0.4, rand() * Math.PI, rand() * 0.4);
      bush.castShadow = true;
      bush.receiveShadow = true;
      group.add(bush);
    }
  }

  // Additional mugo-pine evergreen shrubs on the WEST edge of the sidewalk around z=-127..-118 (real_240, real_300)
  for (let z = -127.5; z <= -118.5; z += 1.05) {
    const s = centralAveSample(z);
    const off = 8.15 + (rand() - 0.5) * 0.45;
    const hx = s.x - s.nx * off;
    const hz = s.z - s.nz * off;
    const hy = getHeight(hx, hz);
    const r = 0.8 + rand() * 0.38;
    const bush = new THREE.Mesh(pineClusterGeo, rand() > 0.4 ? pineMatMid : pineMatDark);
    bush.scale.set(r * 1.15, r * 0.72, r * 1.1);
    bush.position.set(hx, hy + r * 0.32, hz);
    bush.rotation.y = rand() * Math.PI;
    bush.castShadow = true;
    group.add(bush);
  }

  // Concrete & stone bench recess in the west hedge opening (real_120, real_180)
  {
    const s = centralAveSample(-115.2);
    const bx = s.x - s.nx * 4.75;
    const bz = s.z - s.nz * 4.75;
    const by = getHeight(bx, bz);
    const bench = new THREE.Group();
    bench.position.set(bx, by, bz);
    bench.rotation.y = s.angle;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 2.2), concreteMat);
    seat.position.y = 0.48;
    seat.castShadow = true;
    bench.add(seat);
    for (const dz of [-0.82, 0.82]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.4, 0.24), curbMat);
      leg.position.set(0, -0.25, dz);
      bench.add(leg);
    }
    group.add(bench);
  }

  // ---------------------------------------------------------------------------
  // 2. EAST ANGLED PARKING BAY, WHITE STALL STRIPES, YELLOW HATCH & PARKED CARS
  // ---------------------------------------------------------------------------
  // Asphalt parking apron on east side of Central Ave (offset +3.55m to +8.45m)
  for (let z = -156; z <= -88; z += 3.0) {
    const s = centralAveSample(z);
    const sNext = centralAveSample(z + 3.0);
    const midX = (s.x + sNext.x) * 0.5;
    const midZ = (s.z + sNext.z) * 0.5;
    const segDist = Math.hypot(sNext.x - s.x, sNext.z - s.z);
    const rotY = Math.atan2(sNext.x - s.x, sNext.z - s.z);

    // Asphalt apron slab sunk 1.6m (extra length overlap closes outer corner at Central Ave bend)
    const apX = midX + s.nx * 5.95;
    const apZ = midZ + s.nz * 5.95;
    const apY = getHeight(apX, apZ);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.8, segDist + 1.1), asphaltMat);
    apron.position.set(apX, apY - 0.72, apZ);
    apron.rotation.y = rotY;
    apron.receiveShadow = true;
    group.add(apron);

    // East granite curb separating parking bay from McGraw / Morrill lawn
    if (z < -125.2 || z > -121.0) {
      const ecX = midX + s.nx * 8.52;
      const ecZ = midZ + s.nz * 8.52;
      const ecY = getHeight(ecX, ecZ);
      const eCurb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.8, segDist + 0.15), curbMat);
      eCurb.position.set(ecX, ecY - 0.62, ecZ);
      eCurb.rotation.y = rotY;
      group.add(eCurb);
    }
  }

  // Helper: 3-segment terrain-draped stripe strip resting flush on sloped parking apron
  function addSlopedStripe(cx, cz, length, width, rotY, yLift, mat) {
    const geo = new THREE.PlaneGeometry(length, width, 3, 1);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const wx = cx + lx * cosY + lz * sinY;
      const wz = cz - lx * sinY + lz * cosY;
      pos.setXYZ(i, wx, getHeight(wx, wz) + yLift, wz);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Yellow cross-hatched No-Parking zone right in front of the Arts Quad stairs (z = -125.2..-120.8)
  {
    const s = centralAveSample(-123.0);
    const hx = s.x + s.nx * 5.95;
    const hz = s.z + s.nz * 5.95;
    const sinA = Math.sin(s.angle);
    const cosA = Math.cos(s.angle);
    // Border lines
    for (const dz of [-2.1, 2.1]) {
      addSlopedStripe(hx + dz * sinA, hz + dz * cosA, 4.6, 0.14, s.angle, 0.20, stripeYellowMat);
    }
    // Diagonal yellow stripes
    for (let dz = -1.5; dz <= 1.5; dz += 0.75) {
      addSlopedStripe(hx + dz * sinA, hz + dz * cosA, 4.4, 0.12, s.angle + 0.42, 0.20, stripeYellowMat);
    }
  }

  // Helper to build a realistic parked car (sedan, wagon, SUV, or van) with 4-wheel DEM seating
  function addParkedCar(zPos, colorHex, style = 'sedan') {
    const s = centralAveSample(zPos);
    const cx = s.x + s.nx * 6.05;
    const cz = s.z + s.nz * 6.05;
    // Parked head-in toward east (slightly angled ~12° as in real_000/060/120)
    const ry = s.angle + Math.PI / 2 - 0.16;
    const halfTrack = 0.88;
    const halfBase = 1.38;
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const fl = getHeight(cx - halfTrack * cosY + halfBase * sinY, cz + halfTrack * sinY + halfBase * cosY);
    const fr = getHeight(cx + halfTrack * cosY + halfBase * sinY, cz - halfTrack * sinY + halfBase * cosY);
    const rl = getHeight(cx - halfTrack * cosY - halfBase * sinY, cz + halfTrack * sinY - halfBase * cosY);
    const rr = getHeight(cx + halfTrack * cosY - halfBase * sinY, cz - halfTrack * sinY - halfBase * cosY);
    const car = new THREE.Group();
    car.position.set(cx, (fl + fr + rl + rr) * 0.25 + 0.18, cz);
    car.rotation.order = 'YXZ';
    car.rotation.y = ry;
    car.rotation.x = -Math.atan((fl + fr - rl - rr) / (4 * halfBase));
    car.rotation.z = Math.atan((fr + rr - fl - rl) / (4 * halfTrack));

    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.36, metalness: 0.38 });
    const len = style === 'van' ? 4.85 : style === 'suv' ? 4.35 : 4.25;
    const wid = style === 'van' ? 1.88 : 1.78;
    const lowerH = style === 'suv' || style === 'van' ? 0.82 : 0.66;
    const cabinH = style === 'van' ? 0.88 : style === 'suv' ? 0.72 : 0.56;
    const cabinLen = style === 'van' ? 3.55 : style === 'suv' || style === 'wagon' ? 2.75 : 2.1;

    // Lower body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(wid, lowerH, len), bodyMat);
    lower.position.y = 0.34 + lowerH * 0.5;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    // Upper greenhouse cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, cabinH, cabinLen), bodyMat);
    cabin.position.set(0, 0.34 + lowerH + cabinH * 0.46, style === 'sedan' ? -0.15 : -0.35);
    cabin.castShadow = true;
    car.add(cabin);

    // Windows strip
    const winMesh = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.88, cabinH * 0.68, cabinLen * 0.92), glassMat);
    winMesh.position.copy(cabin.position);
    car.add(winMesh);

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const sx of [-wid * 0.46, wid * 0.46]) {
      for (const sz of [-len * 0.31, len * 0.31]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(sx, 0.32, sz);
        car.add(w);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10).rotateZ(Math.PI / 2), rimMat);
        rim.position.set(sx, 0.32, sz);
        car.add(rim);
      }
    }

    // Taillights facing road (-z in car local coords)
    const tailMat = new THREE.MeshStandardMaterial({ color: '#b52020', roughness: 0.3 });
    for (const sx of [-wid * 0.36, wid * 0.36]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), tailMat);
      tl.position.set(sx, 0.62, -len * 0.5 - 0.02);
      car.add(tl);
    }

    group.add(car);
  }

  // White parking stall lines & parked cars north of footpath (McGraw Hall row: z=-152..-126)
  const northCars = [
    [-127.0, '#c82b2b', 'sedan'],   // red hatchback (real_060, real_120)
    [-129.8, '#7a252d', 'sedan'],   // maroon sedan
    [-132.6, '#b8bdc2', 'sedan'],   // silver sedan
    [-135.4, '#3d454f', 'wagon'],   // dark grey wagon (real_000)
    [-138.2, '#c5c9ce', 'sedan'],   // silver sedan
    [-141.0, '#e8e9eb', 'suv'],     // white SUV
    [-143.8, '#6e737a', 'suv'],     // grey SUV
    [-146.6, '#28364d', 'sedan'],   // dark blue sedan
    [-149.6, '#1f3328', 'van'],     // dark green van (real_000, real_060)
  ];
  for (let z = -152.2; z <= -125.6; z += 2.8) {
    const s = centralAveSample(z);
    const sx = s.x + s.nx * 5.95;
    const sz = s.z + s.nz * 5.95;
    addSlopedStripe(sx, sz, 4.5, 0.12, s.angle - 0.16, 0.20, stripeWhiteMat);
  }
  for (const [cz, col, st] of northCars) addParkedCar(cz, col, st);

  // White parking stall lines & parked cars south of footpath (Morrill Hall row: z=-117..-92)
  const southCars = [
    [-116.2, '#eceee9', 'suv'],     // white SUV (real_120, real_180)
    [-113.4, '#262b33', 'sedan'],   // black sedan
    [-110.6, '#2a3d5c', 'sedan'],   // navy sedan
    [-107.8, '#2d3238', 'wagon'],   // dark wagon
    [-105.0, '#b7bcc2', 'sedan'],   // silver sedan
    [-102.2, '#505660', 'suv'],     // dark grey SUV
    [-99.4,  '#a6aeb6', 'sedan'],   // silver sedan
    [-96.6,  '#e6e7e5', 'sedan'],   // white sedan
  ];
  for (let z = -117.8; z <= -93.8; z += 2.8) {
    const s = centralAveSample(z);
    const sx = s.x + s.nx * 5.95;
    const sz = s.z + s.nz * 5.95;
    addSlopedStripe(sx, sz, 4.5, 0.12, s.angle - 0.16, 0.20, stripeWhiteMat);
  }
  for (const [cz, col, st] of southCars) addParkedCar(cz, col, st);

  // ---------------------------------------------------------------------------
  // 3. ARTS QUAD PEDESTRIAN STONE STAIRCASE, SIGNS & BOULDER (between McGraw & Morrill)
  // ---------------------------------------------------------------------------
  {
    const steps = 8;
    const xStart = -81.8;
    const xEnd = -74.6;
    const zMid = -123.3;
    const yStart = getHeight(xStart, zMid);
    const yEnd = getHeight(xEnd, zMid);
    const stepW = (xEnd - xStart) / steps;

    for (let i = 0; i < steps; i++) {
      const tx = xStart + (i + 0.5) * stepW;
      const ty = yStart + ((i + 1) / steps) * (yEnd - yStart);
      const tread = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.08, 1.8, 2.7), concreteMat);
      tread.position.set(tx, ty - 0.85, zMid);
      tread.receiveShadow = true;
      tread.castShadow = true;
      group.add(tread);
    }

    // Low stone cheek walls flanking the stairs
    for (const dz of [-1.48, 1.48]) {
      const len = xEnd - xStart;
      const cx = (xStart + xEnd) * 0.5;
      const cy = (yStart + yEnd) * 0.5;
      const slope = Math.atan2(yEnd - yStart, len);
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(len + 0.4, 1.9, 0.3), stoneMat);
      cheek.position.set(cx, cy - 0.65, zMid + dz);
      cheek.rotation.z = slope;
      cheek.castShadow = true;
      group.add(cheek);

      // Black tubular steel handrail
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len + 0.2, 8).rotateZ(Math.PI / 2), ironMat);
      rail.position.set(cx, cy + 0.92, zMid + dz * 0.92);
      rail.rotation.z = slope;
      group.add(rail);
      for (const px of [xStart + 0.3, cx, xEnd - 0.3]) {
        const py = getHeight(px, zMid + dz);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 8), ironMat);
        post.position.set(px, py + 0.45, zMid + dz * 0.92);
        group.add(post);
      }
    }

    // Glacial boulder at SW corner of McGraw lawn beside footpath (real_060, real_120)
    const bx = -76.5;
    const bz = -126.8;
    const by = getHeight(bx, bz);
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 1), stoneMat);
    boulder.scale.set(1.25, 0.72, 1.05);
    boulder.position.set(bx, by + 0.25, bz);
    boulder.rotation.set(0.3, 0.8, 0.1);
    boulder.castShadow = true;
    group.add(boulder);
  }

  // Two Cornell regulatory parking signs flanking the south side of the Arts Quad stairs (real_060, real_120)
  const permitTex1 = makeParkingPermitSignTexture('PERMIT', 'PARKING');
  const permitTex2 = makeParkingPermitSignTexture('NO', 'PARKING');
  const signPositions = [
    [-81.8, -120.4, permitTex1],
    [-81.2, -116.4, permitTex2],
  ];
  for (const [sx, sz, tex] of signPositions) {
    const sy = getHeight(sx, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.0, 8), ironMat);
    post.position.set(sx, sy + 0.9, sz);
    group.add(post);
    const plateMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.46), plateMat);
    plate.position.set(sx - 0.03, sy + 2.15, sz);
    plate.castShadow = true;
    group.add(plate);
  }

  // Curved trimmed yew hedge on the Arts Quad lawn edge (real_060, real_120)
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const hx = -66.0 + t * 5.2;
    const hz = -117.5 + Math.sin(t * Math.PI) * 1.4;
    const hy = getHeight(hx, hz);
    const yew = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), yewMat);
    yew.scale.set(1.1, 0.72, 1.0);
    yew.position.set(hx, hy + 0.42, hz);
    yew.castShadow = true;
    group.add(yew);
  }

  // ---------------------------------------------------------------------------
  // 4. McGRAW HALL & MORRILL HALL ARCHITECTURAL DETAILS (within ~40m)
  // ---------------------------------------------------------------------------
  // 4a. Buff sandstone corner quoins on McGraw Hall & Morrill Hall visible corners
  function addCornerQuoins(x, z, height) {
    const baseY = getHeight(x, z);
    const courses = Math.floor(height / 0.95);
    for (let i = 0; i < courses; i++) {
      const longX = i % 2 === 0;
      const q = new THREE.Mesh(
        new THREE.BoxGeometry(longX ? 0.95 : 0.58, 0.46, longX ? 0.58 : 0.95),
        sandstoneMat
      );
      q.position.set(x, baseY + 0.35 + i * 0.95, z);
      group.add(q);
    }
  }
  addCornerQuoins(-76.7, -130.0, 14.5); // McGraw Hall SW corner
  addCornerQuoins(-77.6, -157.3, 14.5); // McGraw Hall west inner corner
  addCornerQuoins(-83.2, -157.1, 16.5); // McGraw Hall west pavilion SW corner
  addCornerQuoins(-67.9, -95.1, 11.8);  // Morrill Hall NW corner

  // 4b. McGraw Hall West Entry Stone Staircase & Arched Sandstone Portal (real_000, real_060)
  {
    const ex = -77.15;
    const ez = -140.8;
    const ey = getHeight(ex, ez);
    const entry = new THREE.Group();
    entry.position.set(ex, ey, ez);

    // Sandstone arched doorway frame protruding slightly from west wall
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.52), sandstoneMat);
    jambL.position.set(-0.2, 2.2, -1.35);
    entry.add(jambL);
    const jambR = jambL.clone();
    jambR.position.z = 1.35;
    entry.add(jambR);

    // Semicircular sandstone arch header
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.28, 8, 16, Math.PI),
      sandstoneMat
    );
    arch.rotation.y = Math.PI / 2;
    arch.position.set(-0.25, 3.9, 0);
    entry.add(arch);

    // Recessed dark oak double doors
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 2.2), oakDoorMat);
    door.position.set(-0.08, 2.25, 0);
    entry.add(door);

    // 6 wide granite entry steps descending west toward lawn (foundation sunk 1.6m)
    for (let i = 0; i < 6; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.8, 3.3), concreteMat);
      step.position.set(-0.6 - i * 0.42, 0.48 - i * 0.22 - 0.85, 0);
      step.castShadow = true;
      step.receiveShadow = true;
      entry.add(step);
    }
    // Stone cheek walls & iron handrails
    for (const dz of [-1.78, 1.78]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.9, 0.34), stoneMat);
      cheek.position.set(-1.65, -0.35, dz);
      entry.add(cheek);
    }
    group.add(entry);
  }

  // 4c. McGraw Hall Second Empire Central Pavilion Square Tower (real_000, real_060)
  // Anchored directly on McGraw Hall's west projecting pavilion (x=-79.4, z=-162.0)
  {
    const tx = -79.4;
    const tz = -162.0;
    const ty = getHeight(tx, tz);
    const tower = new THREE.Group();
    tower.position.set(tx, ty, tz);

    // Square stone tower shaft rising from roof line (~16m to ~26.5m above grade)
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(9.2, 13.5, 9.2), stoneMat);
    shaft.position.y = 19.5;
    shaft.castShadow = true;
    tower.add(shaft);

    // Sandstone corner quoins on tower shaft
    for (const sx of [-4.55, 4.55]) {
      for (const sz of [-4.55, 4.55]) {
        const q = new THREE.Mesh(new THREE.BoxGeometry(0.55, 11.5, 0.55), sandstoneMat);
        q.position.set(sx, 20.0, sz);
        tower.add(q);
      }
    }

    // Heavy buff sandstone cornice at tower eaves
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.7, 10.0), sandstoneMat);
    cornice.position.y = 26.3;
    tower.add(cornice);

    // Steep pyramidal slate roof (matches real_000 & real_060 silhouette)
    const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(7.05, 9.4, 4), slateMat);
    spireRoof.rotation.y = Math.PI / 4;
    spireRoof.position.y = 31.3;
    spireRoof.castShadow = true;
    tower.add(spireRoof);

    // Wrought-iron roof finial
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 2.2, 6), ironMat);
    finial.position.y = 36.8;
    tower.add(finial);

    group.add(tower);
  }

  // ---------------------------------------------------------------------------
  // 5. CORNELL HISTORIC FLUTED LANTERN STREETLAMPS (+ "NO PARKING / FIRE LANE" SIGN)
  // ---------------------------------------------------------------------------
  const fireLaneTex = makeFireLaneSignTexture();

  function addCornellLamp(x, z, withFireLaneSign = false) {
    const y = getHeight(x, z);
    const lamp = new THREE.Group();
    lamp.position.set(x, y, z);

    // Sunk cast-iron plinth base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 10), bronzeMat);
    base.position.y = -0.35;
    lamp.add(base);

    // Fluted dark-bronze shaft
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 3.6, 10), bronzeMat);
    pole.position.y = 2.55;
    pole.castShadow = true;
    lamp.add(pole);

    // Collar & lantern bracket
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.22, 8), bronzeMat);
    collar.position.y = 4.38;
    lamp.add(collar);

    // Tapered 4-sided historic Cornell lantern housing
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.56, 4), lanternGlassMat);
    glass.position.y = 4.76;
    glass.rotation.y = Math.PI / 4;
    lamp.add(glass);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 4), bronzeMat);
    cap.position.y = 5.16;
    cap.rotation.y = Math.PI / 4;
    lamp.add(cap);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), warmHaloMat);
    halo.position.y = 4.76;
    halo.castShadow = false;
    halo.receiveShadow = false;
    lamp.add(halo);

    if (withFireLaneSign) {
      const signMat = new THREE.MeshStandardMaterial({ map: fireLaneTex, roughness: 0.45 });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.48), signMat);
      sign.position.set(0.11, 2.55, 0);
      sign.rotation.y = 0.28;
      sign.castShadow = true;
      lamp.add(sign);
    }

    group.add(lamp);
  }

  // Prominent foreground west-sidewalk lamp with NO PARKING / FIRE LANE sign (real_240, real_300)
  {
    const s = centralAveSample(-124.2);
    addCornellLamp(s.x - s.nx * 8.15, s.z - s.nz * 8.15, true);
  }
  // North west-sidewalk lamp (real_000, real_300)
  {
    const s = centralAveSample(-147.0);
    addCornellLamp(s.x - s.nx * 8.05, s.z - s.nz * 8.05, false);
  }
  // East lawn lamp in front of McGraw Hall (real_000, real_060)
  addCornellLamp(-85.2, -146.5, false);
  // East lawn lamp between Arts Quad stairs and Morrill Hall (real_120, real_180)
  addCornellLamp(-78.8, -108.5, false);

  // Red campus fire hydrant near Morrill Hall curb (real_180)
  {
    const hx = -78.2;
    const hz = -104.2;
    const hy = getHeight(hx, hz);
    const hydMat = new THREE.MeshStandardMaterial({ color: '#b82520', roughness: 0.45, metalness: 0.3 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.3, 10), hydMat);
    body.position.set(hx, hy + 0.15, hz);
    body.castShadow = true;
    group.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), hydMat);
    cap.position.set(hx, hy + 0.82, hz);
    group.add(cap);
  }

  // ---------------------------------------------------------------------------
  // 6. MATURE DECIDUOUS TREES, ORNAMENTAL TREES & LIBE SLOPE CONIFER
  // ---------------------------------------------------------------------------
  const canopyGeo = new THREE.DodecahedronGeometry(1.0, 1);

  function addDeciduousTree(x, z, scale = 1.0, seedOffset = 0) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    // Trunk sunk 2.2m into slope so it never floats on Libe Slope
    const trunkH = 5.2 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22 * scale, 0.36 * scale, trunkH + 2.2, 8),
      barkMat
    );
    trunk.position.y = trunkH * 0.5 - 1.1;
    trunk.castShadow = true;
    tree.add(trunk);

    // Multi-lobe spreading natural crown
    const lobes = [
      [0, trunkH + 1.8 * scale, 0, 3.1 * scale, 2.3 * scale],
      [-1.7 * scale, trunkH + 1.1 * scale, 1.1 * scale, 2.2 * scale, 1.7 * scale],
      [1.8 * scale, trunkH + 1.3 * scale, -0.9 * scale, 2.3 * scale, 1.8 * scale],
      [0.6 * scale, trunkH + 2.4 * scale, 1.5 * scale, 2.0 * scale, 1.6 * scale],
      [-1.1 * scale, trunkH + 2.2 * scale, -1.4 * scale, 2.1 * scale, 1.6 * scale],
    ];
    lobes.forEach(([lx, ly, lz, rx, ry], idx) => {
      const mat = leafMats[(idx + seedOffset) % leafMats.length];
      const m = new THREE.Mesh(canopyGeo, mat);
      m.scale.set(rx, ry, rx * 0.94);
      m.position.set(lx, ly, lz);
      m.rotation.set(idx * 0.6, idx * 1.1 + seedOffset, idx * 0.3);
      m.castShadow = true;
      m.receiveShadow = true;
      tree.add(m);
    });

    group.add(tree);
  }

  function addConiferTree(x, z, height = 11.5) {
    const y = getHeight(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, height * 0.45 + 2.2, 7), barkMat);
    trunk.position.y = height * 0.22 - 1.1;
    tree.add(trunk);
    for (let i = 0; i < 4; i++) {
      const r = (2.8 - i * 0.55);
      const h = height * 0.34;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), i % 2 === 0 ? pineMatDark : pineMatMid);
      cone.position.y = height * 0.32 + i * (height * 0.17);
      cone.castShadow = true;
      tree.add(cone);
    }
    group.add(tree);
  }

  // East side trees framing McGraw Hall, Arts Quad gap, and Morrill Hall (real_000, real_060, real_120, real_180)
  addDeciduousTree(-80.2, -133.5, 1.25, 0); // large spreading tree in front of McGraw SW corner
  addDeciduousTree(-84.8, -151.0, 1.15, 1); // mature tree along McGraw west lawn
  addDeciduousTree(-69.5, -121.0, 0.95, 2); // tree north of Arts Quad footpath
  addDeciduousTree(-72.8, -98.5, 1.22, 1);  // large tree in front of Morrill Hall NW corner

  // Small ornamental tree in the west sidewalk hedge island (real_120, real_180)
  {
    const s = centralAveSample(-112.5);
    addDeciduousTree(s.x - s.nx * 4.7, s.z - s.nz * 4.7, 0.42, 2);
  }

  // Upper Libe Slope trees (west of sidewalk, carefully preserving the open 240° view down to West Campus!)
  addDeciduousTree(-105.5, -132.5, 1.05, 0); // real_000 & real_300 foreground left
  addDeciduousTree(-108.5, -144.5, 0.92, 1); // real_000 & real_300 further north
  addConiferTree(-114.5, -136.5, 13.0);      // tall pine behind upper slope trees (real_300)
  addDeciduousTree(-101.8, -112.8, 0.58, 2); // young slope tree (real_180 & real_240 left)
  addDeciduousTree(-106.2, -104.0, 1.18, 0); // large spreading oak on south Libe Slope (real_180 & real_240 left)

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
        lanternGlassMat.emissiveIntensity += (glowTarget - lanternGlassMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
