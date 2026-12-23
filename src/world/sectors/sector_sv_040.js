import * as THREE from 'three';

// Street View Point 040: Lambda Chi Alpha Fraternity (125 Edgemoor Ln) driveway & Edgemoor Ln frontage
// Assigned point: x = -278.5, z = 490.3 (lat 42.443595, lon -76.48799)

export const BUILDING_OVERRIDES = {
  'Lambda Chi Alpha Fraternity': {
    wallColor: '#e8e1d1',
    trimColor: '#281e18',
    roofColor: '#3a302b',
    roofStyle: 'gothic_steep',
    windowStyle: 'brick_punched',
    hasDormers: true,
    hasPortico: false,
    stories: 3,
  },
};

// Exact OSM footprint for Lambda Chi Alpha Fraternity (125 Edgemoor Ln)
const LCA_POLY = [
  [-274.64, 483.49],
  [-273.46, 510.37],
  [-252.03, 509.42],
  [-253.23, 482.44],
  [-262.72, 482.86],
  [-262.64, 484.88],
  [-265.37, 485.0],
  [-265.46, 483.09],
];

export function buildSector(ctx) {
  const { getHeight, makeSignTexture } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_040';

  // Shared materials
  const matTimber = new THREE.MeshStandardMaterial({ color: '#261c16', roughness: 0.85, metalness: 0.05 });
  const matRoof = new THREE.MeshStandardMaterial({ color: '#3a302b', roughness: 0.9, metalness: 0.05 });
  const matStucco = new THREE.MeshStandardMaterial({ color: '#e8e1d1', roughness: 0.88, metalness: 0.02 });
  const matStone = new THREE.MeshStandardMaterial({ color: '#5b564e', roughness: 0.94, metalness: 0.03 });
  const matStoneLight = new THREE.MeshStandardMaterial({ color: '#7a756c', roughness: 0.92, metalness: 0.03 });
  const matBrick = new THREE.MeshStandardMaterial({ color: '#8a3d30', roughness: 0.9, metalness: 0.04 });
  const matConcrete = new THREE.MeshStandardMaterial({ color: '#c4bfb5', roughness: 0.9, metalness: 0.02 });
  const matGravel = new THREE.MeshStandardMaterial({ color: '#9a9388', roughness: 0.96, metalness: 0.02 });
  const matWoodFence = new THREE.MeshStandardMaterial({ color: '#3b3026', roughness: 0.92, metalness: 0.02 });
  const matDumpsterGreen = new THREE.MeshStandardMaterial({ color: '#244b37', roughness: 0.7, metalness: 0.2 });
  const matDarkMetal = new THREE.MeshStandardMaterial({ color: '#22252a', roughness: 0.55, metalness: 0.65 });
  const matGlass = new THREE.MeshStandardMaterial({ color: '#1b2430', roughness: 0.15, metalness: 0.6 });
  const matHydrantRed = new THREE.MeshStandardMaterial({ color: '#a8221e', roughness: 0.45, metalness: 0.25 });
  const matHydrantYellow = new THREE.MeshStandardMaterial({ color: '#d9b526', roughness: 0.45, metalness: 0.2 });
  const matBark = new THREE.MeshStandardMaterial({ color: '#46372b', roughness: 0.95 });
  const matFoliageA = new THREE.MeshStandardMaterial({ color: '#3b6b2c', roughness: 0.88 });
  const matFoliageB = new THREE.MeshStandardMaterial({ color: '#4b7e35', roughness: 0.86 });
  const matFoliageDark = new THREE.MeshStandardMaterial({ color: '#2b5324', roughness: 0.9 });
  const matShrubLight = new THREE.MeshStandardMaterial({ color: '#58823c', roughness: 0.88 });
  const matLampGlow = new THREE.MeshStandardMaterial({
    color: '#ffe8b6',
    emissive: '#ffbb55',
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffca7a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // ---------------------------------------------------------------------------
  // 1. LAMBDA CHI ALPHA FRATERNITY — Tudor Revival architectural detailing
  // ---------------------------------------------------------------------------
  let lcaMinH = Infinity;
  let lcaMaxH = -Infinity;
  for (const [px, pz] of LCA_POLY) {
    const h = getHeight(px, pz);
    if (h < lcaMinH) lcaMinH = h;
    if (h > lcaMaxH) lcaMaxH = h;
  }
  const lcaWallH = 3 * 3.65;
  const lcaEaveY = lcaMaxH + lcaWallH;

  // Helper to place a Tudor half-timber frame along a wall segment (p0 -> p1)
  function addHalfTimberFacade(x0, z0, x1, z1, outSign = 1, includeDiagonals = true) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    // Outward normal
    const nx = (dz / len) * outSign;
    const nz = (-dx / len) * outSign;
    const offset = 0.14;

    const wallGrp = new THREE.Group();
    const midX = (x0 + x1) * 0.5 + nx * offset;
    const midZ = (z0 + z1) * 0.5 + nz * offset;
    wallGrp.position.set(midX, 0, midZ);
    wallGrp.rotation.y = angle;

    // Horizontal timber belt courses (ground stone cap, 2nd floor, 3rd floor, eave fascia)
    const bandYs = [
      lcaMaxH + 0.15,
      lcaMaxH + 3.65,
      lcaMaxH + 7.3,
      lcaEaveY - 0.12,
    ];
    for (const by of bandYs) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, len + 0.2), matTimber);
      beam.position.set(0, by, 0);
      beam.castShadow = true;
      wallGrp.add(beam);
    }

    // Dark stone plinth collar along the base (sunk 2.2m below lcaMinH so nothing floats on the slope)
    const plinthTop = lcaMaxH + 0.15;
    const plinthBottom = lcaMinH - 2.2;
    const plinthH = Math.max(2.0, plinthTop - plinthBottom);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.28, plinthH, len + 0.25), matStone);
    plinth.position.set(0, plinthBottom + plinthH * 0.5, 0);
    plinth.receiveShadow = true;
    wallGrp.add(plinth);

    // Vertical timber studs across upper 2 stories (matching Tudor Revival half-timbering in SV 120° & 180°)
    const bayCount = Math.max(4, Math.round(len / 1.9));
    const upperBottom = lcaMaxH + 3.65;
    const upperH = lcaEaveY - upperBottom;
    for (let i = 0; i <= bayCount; i++) {
      const t = (i / bayCount - 0.5) * len;
      const isCorner = i === 0 || i === bayCount;
      const stud = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, isCorner ? lcaWallH : upperH, isCorner ? 0.34 : 0.2),
        matTimber
      );
      stud.position.set(0, isCorner ? lcaMaxH + lcaWallH * 0.5 : upperBottom + upperH * 0.5, t);
      stud.castShadow = true;
      wallGrp.add(stud);

      // Diagonal Tudor braces in alternating bays on the top floor
      if (includeDiagonals && i < bayCount && i % 2 === 0) {
        const bayW = len / bayCount;
        const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, bayW * 1.15), matTimber);
        brace.position.set(0, lcaMaxH + 9.05, t + bayW * 0.5);
        brace.rotation.x = (i % 4 === 0 ? 1 : -1) * 0.72;
        wallGrp.add(brace);
      }
    }

    group.add(wallGrp);
  }

  // Apply Tudor half-timbering to West, North, East, and South facades of Lambda Chi Alpha
  // West wall: (-274.64, 483.49) -> (-273.46, 510.37) — faces -X (west, toward driveway)
  addHalfTimberFacade(-274.64, 483.49, -273.46, 510.37, -1, true);
  // North wall: (-274.64, 483.49) -> (-253.23, 482.44) — faces -Z (north, toward Edgemoor Ln)
  addHalfTimberFacade(-274.64, 483.49, -253.23, 482.44, 1, true);
  // East wall: (-253.23, 482.44) -> (-252.03, 509.42) — faces +X
  addHalfTimberFacade(-253.23, 482.44, -252.03, 509.42, 1, false);
  // South wall: (-273.46, 510.37) -> (-252.03, 509.42) — faces +Z
  addHalfTimberFacade(-273.46, 510.37, -252.03, 509.42, -1, false);

  // Twin steep front Tudor gable peaks & central ΛΧΑ crest on North facade (seen clearly in SV 120° & 180°)
  const lcaYaw = Math.atan2(-253.23 - -274.64, 482.44 - 483.49) - Math.PI / 2;
  const northCenter = { x: (-274.64 + -253.23) * 0.5, z: (483.49 + 482.44) * 0.5 };

  function buildTudorGable(width, height, depth) {
    const g = new THREE.Group();
    const tri = new THREE.Shape();
    tri.moveTo(-width * 0.5, 0);
    tri.lineTo(width * 0.5, 0);
    tri.lineTo(0, height);
    tri.closePath();

    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth, bevelEnabled: false }), matRoof);
    body.position.z = -depth;
    body.castShadow = true;
    g.add(body);

    // Front gable face with dark brown shingle & timber bargeboards
    const slopeLen = Math.hypot(width * 0.5, height) + 0.5;
    const slopeAng = Math.atan2(height, width * 0.5);
    for (const side of [-1, 1]) {
      const barge = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.28, 0.42), matTimber);
      barge.position.set(side * width * 0.25, height * 0.5 + 0.08, 0.14);
      barge.rotation.z = -side * slopeAng;
      barge.castShadow = true;
      g.add(barge);
    }

    // Small gable dormer window
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.35, 0.26), matTimber);
    winFrame.position.set(0, height * 0.34, 0.08);
    g.add(winFrame);
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.05, 0.3), matGlass);
    winPane.position.set(0, height * 0.34, 0.09);
    g.add(winPane);

    return g;
  }

  const gableRoot = new THREE.Group();
  gableRoot.position.set(northCenter.x, lcaEaveY + 0.45, northCenter.z - 0.1);
  gableRoot.rotation.y = lcaYaw + Math.PI; // face north (-Z)

  // Left (east) & right (west) main steep gables
  const gableWest = buildTudorGable(8.6, 5.4, 7.5);
  gableWest.position.set(5.8, 0, 0);
  gableRoot.add(gableWest);

  const gableEast = buildTudorGable(8.4, 5.2, 7.5);
  gableEast.position.set(-5.8, 0, 0);
  gableRoot.add(gableEast);

  // Central recessed crest gable with "Λ Χ Α" Greek letters (visible in SV 120° & 180°)
  const centerGable = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.5, 2.2), matRoof);
  centerGable.position.set(0, 1.25, -1.1);
  gableRoot.add(centerGable);

  if (typeof makeSignTexture === 'function') {
    const lxaTex = makeSignTexture('Λ Χ Α', '125 EDGEMOOR', '#2b231e', '#dfd5be');
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.5),
      new THREE.MeshStandardMaterial({ map: lxaTex, roughness: 0.75 })
    );
    plaque.position.set(0, 1.7, 0.22);
    gableRoot.add(plaque);
  }
  group.add(gableRoot);

  // Tall red-brown brick chimney on the NW roof slope (prominent in SV 120° & 180°)
  const chimneyX = -272.2;
  const chimneyZ = 486.8;
  const chimneyBaseY = lcaEaveY - 0.5;
  const chimneyH = 7.4;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.15, chimneyH, 1.45), matBrick);
  chimney.position.set(chimneyX, chimneyBaseY + chimneyH * 0.5, chimneyZ);
  chimney.castShadow = true;
  group.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.28, 1.68), matStoneLight);
  chimneyCap.position.set(chimneyX, chimneyBaseY + chimneyH + 0.14, chimneyZ);
  group.add(chimneyCap);

  // West-facade 2-story dark wood exterior fire-escape / back porch stair deck (SV 120° & 180°)
  const deckGrp = new THREE.Group();
  const deckX = -275.45;
  const deckZ = 493.5;
  const deckGroundY = getHeight(deckX, deckZ);
  deckGrp.position.set(deckX, 0, deckZ);
  deckGrp.rotation.y = lcaYaw;

  // Support posts sunk 2.0m into slope
  for (const dz of [-3.4, 0, 3.4]) {
    for (const dx of [-1.05, 0.85]) {
      const py = getHeight(deckX + dx, deckZ + dz);
      const topY = lcaMaxH + 7.2;
      const postH = topY - (py - 2.0);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, postH, 0.2), matTimber);
      post.position.set(dx, (py - 2.0) + postH * 0.5, dz);
      post.castShadow = true;
      deckGrp.add(post);
    }
  }
  // Two deck platforms + railings
  for (const floorY of [lcaMaxH + 3.55, lcaMaxH + 7.1]) {
    const plat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 7.2), matTimber);
    plat.position.set(-0.1, floorY, 0);
    plat.castShadow = true;
    deckGrp.add(plat);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 7.2), matTimber);
    rail.position.set(-1.1, floorY + 0.6, 0);
    deckGrp.add(rail);
  }
  // Diagonal exterior stair stringer connecting ground to 2nd floor
  const stairLen = Math.hypot(5.8, Math.max(2.5, lcaMaxH + 3.55 - deckGroundY));
  const stairAng = Math.atan2(Math.max(2.5, lcaMaxH + 3.55 - deckGroundY), 5.8);
  const stringer = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, stairLen), matTimber);
  stringer.position.set(-0.45, (deckGroundY + lcaMaxH + 3.55) * 0.5, -1.6);
  stringer.rotation.x = stairAng;
  stringer.castShadow = true;
  deckGrp.add(stringer);
  group.add(deckGrp);

  // Warm porch lantern at the north entry recess
  const entryX = -264.0;
  const entryZ = 483.2;
  const entryY = getHeight(entryX, entryZ);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.28), matLampGlow);
  lantern.position.set(entryX, entryY + 2.9, entryZ);
  group.add(lantern);
  const lanternHalo = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), warmHaloMat);
  lanternHalo.position.set(entryX, entryY + 2.85, entryZ - 0.15);
  lanternHalo.castShadow = false;
  lanternHalo.receiveShadow = false;
  group.add(lanternHalo);

  // ---------------------------------------------------------------------------
  // 2. LAMBDA CHI ALPHA DRIVEWAY, PARKING APRON & DUMPSTER ENCLOSURE
  // ---------------------------------------------------------------------------
  // Gravel/asphalt parking bay widening west of the driveway (kept clear of the asphalt road strip)
  const padStrips = [
    { x: -284.6, z: 468.5, w: 5.6, l: 10.0 },
    { x: -284.4, z: 478.5, w: 5.8, l: 10.5 },
    { x: -284.0, z: 489.0, w: 5.6, l: 11.0 },
    { x: -283.4, z: 499.0, w: 6.2, l: 9.0 },
  ];
  for (const s of padStrips) {
    const y0 = getHeight(s.x, s.z - s.l * 0.5);
    const y1 = getHeight(s.x, s.z + s.l * 0.5);
    const yL = getHeight(s.x - s.w * 0.5, s.z);
    const yR = getHeight(s.x + s.w * 0.5, s.z);
    const yc = getHeight(s.x, s.z);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.45, s.l), matGravel);
    pad.position.set(s.x, yc - 0.22, s.z);
    pad.rotation.x = Math.atan2(y0 - y1, s.l);
    pad.rotation.z = Math.atan2(yR - yL, s.w);
    pad.receiveShadow = true;
    group.add(pad);
  }

  // Low stone retaining wall along the east edge of the driveway apron where the front lawn rises
  for (let i = 0; i < 9; i++) {
    const wx = -276.2 + i * 0.12;
    const wz = 463.0 + i * 2.2;
    const wy = getHeight(wx, wz);
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.3, 2.3), matStone);
    block.position.set(wx, wy - 0.65, wz);
    block.castShadow = true;
    block.receiveShadow = true;
    group.add(block);
  }

  // Retaining wall & timber wheel-stops along the steep west drop-off of the parking lot (x ≈ -287)
  for (let i = 0; i < 11; i++) {
    const wx = -287.6 + i * 0.18;
    const wz = 472.5 + i * 2.8;
    const wy = getHeight(wx, wz);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.2, 2.9), matStone);
    wall.position.set(wx, wy - 1.25, wz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Timber bumper rail on top
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), matWoodFence);
    post.position.set(wx, wy + 0.65, wz);
    group.add(post);
  }

  // Wooden Dumpster Enclosure + Dark Green Commercial Dumpster (prominent in SV 180° & 240°)
  const dumpX = -286.6;
  const dumpZ = 467.8;
  const dumpY = getHeight(dumpX, dumpZ);
  const dumpGrp = new THREE.Group();
  dumpGrp.position.set(dumpX, dumpY, dumpZ);
  dumpGrp.rotation.y = -0.35;

  // Concrete pad sunk 1.6m into slope
  const dPad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.8, 4.0), matConcrete);
  dPad.position.set(0, -0.82, 0);
  dPad.receiveShadow = true;
  dumpGrp.add(dPad);

  // 3-sided dark wood fence walls (open toward driveway +X / north-east)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.35, 3.8), matWoodFence);
  backWall.position.set(-1.95, 1.15, 0);
  backWall.castShadow = true;
  dumpGrp.add(backWall);
  for (const sz of [-1.85, 1.85]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(3.9, 2.35, 0.22), matWoodFence);
    sideWall.position.set(0, 1.15, sz);
    sideWall.castShadow = true;
    dumpGrp.add(sideWall);
  }

  // Dark green dumpster with slanted black ribbed lids
  const bin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.55, 2.5), matDumpsterGreen);
  bin.position.set(0.25, 0.85, 0);
  bin.castShadow = true;
  dumpGrp.add(bin);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 2.58), matDarkMetal);
  lid.position.set(0.25, 1.72, 0);
  lid.rotation.z = -0.22;
  lid.castShadow = true;
  dumpGrp.add(lid);
  group.add(dumpGrp);

  // ---------------------------------------------------------------------------
  // 3. PARKED CARS (Driveway & Edgemoor Lane — matching SV 60°, 120°, 180°, 240°)
  // ---------------------------------------------------------------------------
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

  function addParkedCar(x, z, yaw, bodyHex, isSUV = false) {
    const car = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.32, metalness: 0.45 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
    const hBody = isSUV ? 0.86 : 0.68;
    const hCab = isSUV ? 0.64 : 0.52;
    const len = isSUV ? 4.45 : 4.25;
    const w = isSUV ? 1.88 : 1.78;
    seatVehicle(car, x, z, yaw, w * 0.48, len * 0.31, -len * 0.31);

    // Lower body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(w, hBody, len), bodyMat);
    lower.position.y = 0.34 + hBody * 0.5;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    // Cabin / greenhouse
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, hCab, len * (isSUV ? 0.64 : 0.52)), matGlass);
    cab.position.set(0, 0.34 + hBody + hCab * 0.45, isSUV ? -0.25 : -0.15);
    cab.castShadow = true;
    car.add(cab);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.1, len * (isSUV ? 0.6 : 0.48)), bodyMat);
    roof.position.set(0, 0.34 + hBody + hCab * 0.92, isSUV ? -0.25 : -0.15);
    car.add(roof);

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-w * 0.48, w * 0.48]) {
      for (const wz of [-len * 0.31, len * 0.31]) {
        const wh = new THREE.Mesh(wheelGeo, tireMat);
        wh.position.set(wx, 0.34, wz);
        car.add(wh);
      }
    }

    group.add(car);
  }

  // Cars parked in Lambda Chi Alpha driveway (kept clear of (-278.5, 490.3) and road center)
  addParkedCar(-276.6, 470.5, 0.42, '#24354a', true);   // Dark navy SUV (SV 120°/180° foreground)
  addParkedCar(-276.4, 476.5, 0.22, '#4b4e54', false);  // Dark gray sedan behind it
  addParkedCar(-284.5, 476.0, 1.35, '#8a8e94', true);   // Silver SUV on west parking side
  addParkedCar(-284.3, 482.5, 1.38, '#2b2d30', false);  // Black sedan on west parking side
  addParkedCar(-284.0, 488.8, 1.42, '#5e3532', false);  // Maroon sedan on west parking side
  addParkedCar(-280.5, 492.5, 1.32, '#9a968c', true);   // Tan/silver SUV at rear of lot

  // Street-parked cars on Edgemoor Lane (33m north, SV 60°, 120°, 240°)
  addParkedCar(-263.5, 459.4, Math.PI / 2 - 0.04, '#9a6840', true);  // Bronze/copper SUV east of driveway
  addParkedCar(-292.0, 460.2, Math.PI / 2 - 0.04, '#1c2026', true);  // Black SUV west of driveway

  // ---------------------------------------------------------------------------
  // 4. EDGEMOOR LANE FRONTAGE (Sidewalk, Fire Hydrant, Sign Pole, Utility Pole)
  // ---------------------------------------------------------------------------
  // Concrete sidewalk segments along the south side of Edgemoor Ln (z ≈ 460.8, skipping driveway cut -285..-276)
  const sidewalkSegs = [
    { x0: -257.0, z0: 460.0, x1: -275.8, z1: 460.7 },
    { x0: -286.2, z0: 461.1, x1: -298.0, z1: 461.5 },
  ];
  for (const seg of sidewalkSegs) {
    const dx = seg.x1 - seg.x0;
    const dz = seg.z1 - seg.z0;
    const len = Math.hypot(dx, dz);
    const mx = (seg.x0 + seg.x1) * 0.5;
    const mz = (seg.z0 + seg.z1) * 0.5;
    const my = getHeight(mx, mz);
    const y0 = getHeight(seg.x0, seg.z0);
    const y1 = getHeight(seg.x1, seg.z1);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(len, 0.35, 1.65), matConcrete);
    walk.position.set(mx, my - 0.08, mz);
    walk.rotation.y = -Math.atan2(dz, dx);
    walk.rotation.z = Math.atan2(y1 - y0, len);
    walk.receiveShadow = true;
    group.add(walk);
  }

  // Iconic red & yellow-cap Fire Hydrant on grass verge east of driveway (SV 120° & 180°)
  const hydX = -275.4;
  const hydZ = 459.9;
  const hydY = getHeight(hydX, hydZ);
  const hydrant = new THREE.Group();
  hydrant.position.set(hydX, hydY, hydZ);
  const hBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 1.4, 10), matHydrantRed);
  hBase.position.y = 0.05; // sunk 0.65m below grade
  hBase.castShadow = true;
  hydrant.add(hBase);
  const hCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.22, 10), matHydrantYellow);
  hCap.position.y = 0.84;
  hydrant.add(hCap);
  const hNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 8), matHydrantYellow);
  hNozzle.rotation.z = Math.PI / 2;
  hNozzle.position.y = 0.58;
  hydrant.add(hNozzle);
  group.add(hydrant);

  // Parking / No-Parking street sign pole east of driveway on Edgemoor Ln (SV 60° & 120°)
  const signX = -266.2;
  const signZ = 459.9;
  const signY = getHeight(signX, signZ);
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6), matDarkMetal);
  signPost.position.set(signX, signY + 0.9, signZ);
  group.add(signPost);
  const signPlate = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.04), matConcrete);
  signPlate.position.set(signX, signY + 2.25, signZ);
  group.add(signPlate);

  // Wooden utility pole on north side of Edgemoor Lane (SV 60° & 120°)
  const poleX = -264.8;
  const poleZ = 451.5;
  const poleY = getHeight(poleX, poleZ);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 12.0, 8), matBark);
  pole.position.set(poleX, poleY + 4.5, poleZ); // sunk 1.5m
  pole.castShadow = true;
  group.add(pole);
  const crossArm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.16), matWoodFence);
  crossArm.position.set(poleX, poleY + 9.8, poleZ);
  group.add(crossArm);

  // ---------------------------------------------------------------------------
  // 5. MATURE DECIDUOUS TREES, EVERGREENS & ORNAMENTAL SHRUBS (Within 40m)
  // ---------------------------------------------------------------------------
  function addDeciduousTree(x, z, scale = 1.0, seed = 0) {
    const y = getHeight(x, z);
    const t = new THREE.Group();
    t.position.set(x, y, z);

    const trunkH = 5.4 * scale;
    const rRoot = 0.65 * scale;
    const minRootY = Math.min(
      getHeight(x - rRoot, z - rRoot),
      getHeight(x + rRoot, z - rRoot),
      getHeight(x - rRoot, z + rRoot),
      getHeight(x + rRoot, z + rRoot)
    );
    const sink = Math.max(2.0, y - minRootY + 1.2);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * scale, 0.42 * scale, trunkH + sink, 7),
      matBark
    );
    trunk.position.y = (trunkH - sink) * 0.5;
    trunk.castShadow = true;
    t.add(trunk);

    const canopyMat = seed % 3 === 0 ? matFoliageA : seed % 3 === 1 ? matFoliageB : matFoliageDark;
    const puffs = [
      [0, trunkH + 2.2 * scale, 0, 3.2 * scale],
      [1.7 * scale, trunkH + 1.4 * scale, 1.1 * scale, 2.4 * scale],
      [-1.6 * scale, trunkH + 1.6 * scale, -1.0 * scale, 2.5 * scale],
      [0.6 * scale, trunkH + 3.4 * scale, -1.2 * scale, 2.2 * scale],
      [-1.1 * scale, trunkH + 2.8 * scale, 1.4 * scale, 2.1 * scale],
    ];
    for (const [px, py, pz, r] of puffs) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), canopyMat);
      m.position.set(px, py, pz);
      m.scale.set(1.1, 0.82, 1.05);
      m.castShadow = true;
      m.receiveShadow = true;
      t.add(m);
    }
    group.add(t);
  }

  function addPineTree(x, z, scale = 1.0) {
    const y = getHeight(x, z);
    const t = new THREE.Group();
    t.position.set(x, y, z);
    const trunkH = 6.0 * scale;
    const rRoot = 0.65 * scale;
    const minRootY = Math.min(
      getHeight(x - rRoot, z - rRoot),
      getHeight(x + rRoot, z - rRoot),
      getHeight(x - rRoot, z + rRoot),
      getHeight(x + rRoot, z + rRoot)
    );
    const sink = Math.max(2.0, y - minRootY + 1.2);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * scale, 0.34 * scale, trunkH + sink, 6), matBark);
    trunk.position.y = (trunkH - sink) * 0.5;
    t.add(trunk);
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry((2.7 - i * 0.48) * scale, (3.6 - i * 0.3) * scale, 7),
        matFoliageDark
      );
      cone.position.y = (3.4 + i * 2.2) * scale;
      cone.castShadow = true;
      t.add(cone);
    }
    group.add(t);
  }

  function addShrub(x, z, rx = 1.6, ry = 1.2, rz = 1.6, light = false) {
    const y = getHeight(x, z);
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), light ? matShrubLight : matFoliageA);
    s.position.set(x, y + ry * 0.35, z);
    s.scale.set(rx, ry, rz);
    s.castShadow = true;
    s.receiveShadow = true;
    group.add(s);
  }

  // Prominent large rounded ornamental shrub/tree on Lambda Chi Alpha front lawn (SV 120° & 180°)
  addShrub(-270.8, 474.5, 3.6, 2.7, 3.4, true);
  addShrub(-268.2, 476.5, 2.1, 1.7, 2.0, false);
  // Foundation shrubs along north & west walls of Lambda Chi Alpha
  addShrub(-274.2, 479.8, 1.7, 1.4, 1.7, false);
  addShrub(-261.0, 480.8, 1.8, 1.2, 1.5, true);
  addShrub(-256.0, 480.5, 2.0, 1.3, 1.6, false);

  // Dense mature woodland bordering the west side of the driveway & ravine (SV 180°, 240°)
  const westTrees = [
    [-292.0, 466.5, 1.35],
    [-296.5, 471.0, 1.2],
    [-291.5, 476.5, 1.15],
    [-298.0, 482.0, 1.3],
    [-291.0, 486.0, 1.1],
    [-297.5, 493.5, 1.25],
    [-291.5, 498.0, 1.15],
    [-298.5, 505.0, 1.3],
    [-289.0, 508.5, 1.2],
  ];
  westTrees.forEach(([x, z, sc], idx) => addDeciduousTree(x, z, sc, idx));

  // Understory bushes along the west driveway embankment
  addShrub(-289.5, 471.5, 2.4, 1.6, 2.6, false);
  addShrub(-289.2, 480.5, 2.2, 1.5, 2.4, true);
  addShrub(-289.0, 492.5, 2.3, 1.6, 2.5, false);
  addShrub(-287.5, 503.0, 2.5, 1.7, 2.5, true);

  // Mature trees & evergreens along the south slope behind the parking lot (SV 180°, sim 180°)
  addDeciduousTree(-281.5, 511.5, 1.25, 1);
  addDeciduousTree(-274.5, 516.5, 1.15, 2);
  addPineTree(-286.0, 515.0, 1.15);
  addPineTree(-268.0, 517.5, 1.05);

  // Mature trees framing the east side of Lambda Chi Alpha & Edgemoor Ln (SV 60° & 120°)
  addDeciduousTree(-249.5, 470.5, 1.25, 0);
  addDeciduousTree(-247.0, 480.0, 1.15, 2);
  addDeciduousTree(-253.0, 465.5, 1.1, 1);
  addPineTree(-246.5, 492.0, 1.1);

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
        matLampGlow.emissiveIntensity += (glowTarget - matLampGlow.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
