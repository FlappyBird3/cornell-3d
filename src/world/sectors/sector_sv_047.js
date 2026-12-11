import * as THREE from 'three';

/**
 * Street View Point 047 (lat 42.444855, lon -76.487741 -> local x=-258.0, z=350.1)
 * South Ave / West Ave / 14 South Ave (Sigma Alpha Mu) / 106 West Ave (Center for Jewish Living)
 * Modeled from 6 panoramic Google Street View angles (0, 60, 120, 180, 240, 300 deg).
 */

export const BUILDING_OVERRIDES = {
  'Sigma Alpha Mu Fraternity': {
    wallColor: '#8d867a',
    trimColor: '#4a3525',
    roofColor: '#6b6860',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
    stories: 1.65,
    hasDormers: false,
    hasPortico: false,
  },
  'Cornell Center for Jewish Living': {
    wallColor: '#4e708a',
    trimColor: '#ebe6d8',
    roofColor: '#464c54',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    stories: 3,
    hasDormers: false,
    hasPortico: false,
  },
  'Delta Kappa Epsilon Fraternity': {
    wallColor: '#8a8c89',
    trimColor: '#c4c2b8',
    roofColor: '#44484f',
    roofStyle: 'gothic_steep',
    windowStyle: 'roman_arched',
    stories: 3,
    hasDormers: true,
  },
};

function makeCanvasTexture(width, height, drawFn) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  drawFn(g, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStopSignTexture() {
  return makeCanvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    const drawOctagon = (r) => {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
    };
    drawOctagon(124);
    g.fillStyle = '#c81d25';
    g.fill();
    drawOctagon(114);
    g.strokeStyle = '#f8f8f6';
    g.lineWidth = 7;
    g.stroke();
    g.fillStyle = '#ffffff';
    g.font = '900 72px Arial, Helvetica, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('STOP', cx, cy + 4);
  });
}

function makeCjlSignTexture() {
  return makeCanvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#252b29';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6f7772';
    g.lineWidth = 6;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#e7e4dc';
    g.textAlign = 'center';
    g.font = '700 30px Georgia, serif';
    g.fillText('Center for Jewish Living', w / 2, 64);
    g.fillStyle = '#c9c6bc';
    g.font = '400 22px Arial, sans-serif';
    g.fillText('Residential Halls', w / 2, 114);
    g.fillText('Kosher Dining Hall', w / 2, 152);
    g.fillText('The Gallery at CJL', w / 2, 190);
    g.fillText('Conference Center', w / 2, 226);
  });
}

function makeSamSignTexture() {
  return makeCanvasTexture(384, 144, (g, w, h) => {
    g.fillStyle = '#f3f1ea';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6e5c49';
    g.lineWidth = 8;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#2e261e';
    g.font = '700 68px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('\u03A3\u0391\u039C', w / 2, h / 2 + 2);
  });
}

function makeFieldstoneTexture() {
  return makeCanvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = '#a8a59d';
    g.fillRect(0, 0, w, h);
    const tones = ['#c4c1b8', '#96938a', '#b5b1a7', '#86837b', '#cfccc4'];
    let idx = 0;
    for (let y = 0; y < h; y += 16) {
      let x = ((y / 16) % 2) * -14;
      while (x < w) {
        const bw = 22 + ((idx * 19) % 24);
        g.fillStyle = tones[idx % tones.length];
        g.fillRect(x + 1, y + 1, bw - 2, 14);
        x += bw;
        idx++;
      }
      g.fillStyle = 'rgba(65,62,56,0.35)';
      g.fillRect(0, y, w, 1.5);
    }
  });
}

function makeTanBrickTexture() {
  return makeCanvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#9c8367';
    g.fillRect(0, 0, w, h);
    const tones = ['#a48b6e', '#92785c', '#ab9274', '#8b7156'];
    let idx = 0;
    for (let y = 0; y < h; y += 12) {
      const offset = ((y / 12) % 2) * 14;
      for (let x = -14; x < w; x += 28) {
        g.fillStyle = tones[(idx++) % tones.length];
        g.fillRect(x + offset + 1, y + 1, 26, 10);
      }
      g.fillStyle = 'rgba(225,216,202,0.28)';
      g.fillRect(0, y, w, 1);
    }
  });
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_047';
  const getH = (x, z) => ctx.getHeight(x, z);

  // Shared materials
  const fieldstoneTex = makeFieldstoneTexture();
  fieldstoneTex.wrapS = THREE.RepeatWrapping;
  fieldstoneTex.wrapT = THREE.RepeatWrapping;
  fieldstoneTex.repeat.set(3, 1);
  const fieldstoneMat = new THREE.MeshStandardMaterial({
    map: fieldstoneTex,
    roughness: 0.92,
    metalness: 0.04,
  });

  const graniteCurbMat = new THREE.MeshStandardMaterial({
    color: '#c2bfb6',
    roughness: 0.88,
    metalness: 0.05,
  });

  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: '#9c9b96',
    roughness: 0.9,
    metalness: 0.02,
  });

  const tactilePadMat = new THREE.MeshStandardMaterial({
    color: '#a9513c',
    roughness: 0.82,
    metalness: 0.04,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: '#4a3525',
    roughness: 0.85,
  });

  const stuccoMat = new THREE.MeshStandardMaterial({
    color: '#dcd4c3',
    roughness: 0.9,
  });

  const creamTrimMat = new THREE.MeshStandardMaterial({
    color: '#ebe6d8',
    roughness: 0.72,
  });

  const tanBrickTex = makeTanBrickTexture();
  tanBrickTex.wrapS = THREE.RepeatWrapping;
  tanBrickTex.wrapT = THREE.RepeatWrapping;
  tanBrickTex.repeat.set(6, 1.5);
  const tanBrickMat = new THREE.MeshStandardMaterial({
    map: tanBrickTex,
    roughness: 0.86,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#2e3336',
    roughness: 0.52,
    metalness: 0.55,
  });

  const poleWoodMat = new THREE.MeshStandardMaterial({
    color: '#5a4636',
    roughness: 0.92,
  });

  const hedgeMat = new THREE.MeshStandardMaterial({
    color: '#32542b',
    roughness: 0.92,
  });

  const shrubBrightMat = new THREE.MeshStandardMaterial({
    color: '#6e8c35',
    roughness: 0.88,
  });

  const lavenderMat = new THREE.MeshStandardMaterial({
    color: '#6b7e68',
    roughness: 0.9,
  });

  const barkMat = new THREE.MeshStandardMaterial({
    color: '#4a3a2c',
    roughness: 0.94,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: '#1b1d20',
    roughness: 0.85,
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: '#253340',
    roughness: 0.18,
    metalness: 0.65,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cfd4da',
    roughness: 0.25,
    metalness: 0.8,
  });

  // Helper: place a segmented ribbon (sidewalk, granite curb, or retaining wall) following terrain
  function addPolylineStrip(points, width, topAboveGround, sinkDepth, mat, addCoping = false) {
    const stripGroup = new THREE.Group();
    const totalH = topAboveGround + sinkDepth;
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = points[i];
      const [x2, z2] = points[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const h1 = getH(x1, z1);
      const h2 = getH(x2, z2);
      const mh = (h1 + h2) * 0.5;
      const yaw = Math.atan2(dx, dz);
      const slope = Math.atan2(h2 - h1, len);

      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(width, totalH, len + 0.18),
        mat
      );
      seg.position.set(mx, mh + topAboveGround - totalH * 0.5, mz);
      seg.rotation.order = 'YXZ';
      seg.rotation.y = yaw;
      seg.rotation.x = -slope;
      seg.castShadow = topAboveGround > 0.3;
      seg.receiveShadow = true;
      stripGroup.add(seg);

      if (addCoping) {
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(width + 0.14, 0.12, len + 0.2),
          graniteCurbMat
        );
        cap.position.set(mx, mh + topAboveGround + 0.05, mz);
        cap.rotation.order = 'YXZ';
        cap.rotation.y = yaw;
        cap.rotation.x = -slope;
        cap.castShadow = true;
        cap.receiveShadow = true;
        stripGroup.add(cap);
      }
    }
    group.add(stripGroup);
  }

  // Helper: multi-tier deciduous tree with grounded trunk
  function addDeciduousTree(x, z, height = 11, canopyRadius = 4.2, colorHex = '#3c7a30') {
    const tGroup = new THREE.Group();
    const baseY = getH(x, z);
    const trunkH = height * 0.42;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.3, trunkH + 2.0, 8),
      barkMat
    );
    trunk.position.set(0, trunkH * 0.5 - 1.0, 0);
    trunk.castShadow = true;
    tGroup.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.88 });
    const leafDarkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(0.84),
      roughness: 0.9,
    });
    const lobes = [
      [0, trunkH + canopyRadius * 0.55, 0, canopyRadius, leafMat],
      [canopyRadius * 0.42, trunkH + canopyRadius * 0.25, canopyRadius * 0.3, canopyRadius * 0.72, leafDarkMat],
      [-canopyRadius * 0.4, trunkH + canopyRadius * 0.3, -canopyRadius * 0.28, canopyRadius * 0.74, leafMat],
      [0.2, trunkH + canopyRadius * 1.05, -0.15, canopyRadius * 0.65, leafMat],
      [-canopyRadius * 0.25, trunkH + canopyRadius * 0.15, canopyRadius * 0.4, canopyRadius * 0.62, leafDarkMat],
    ];
    for (const [lx, ly, lz, r, m] of lobes) {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), m);
      crown.position.set(lx, ly, lz);
      crown.scale.set(1.05, 0.88, 1.0);
      crown.castShadow = true;
      crown.receiveShadow = true;
      tGroup.add(crown);
    }
    tGroup.position.set(x, baseY, z);
    group.add(tGroup);
  }

  // Helper: layered evergreen conifer (spruce / larch / hemlock)
  function addConiferTree(x, z, height = 12, baseRadius = 2.8, colorHex = '#294c2c', airy = false) {
    const tGroup = new THREE.Group();
    const baseY = getH(x, z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.28, height * 0.75 + 2.0, 7),
      barkMat
    );
    trunk.position.set(0, height * 0.375 - 1.0, 0);
    trunk.castShadow = true;
    tGroup.add(trunk);

    const needleMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 });
    const tiers = airy ? 5 : 6;
    const startY = airy ? height * 0.28 : height * 0.14;
    const spanY = height - startY;
    for (let i = 0; i < tiers; i++) {
      const f = i / (tiers - 1);
      const r = baseRadius * (1 - f * 0.72);
      const tierH = (spanY / tiers) * (airy ? 1.35 : 1.75);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, tierH, 8), needleMat);
      cone.position.y = startY + f * spanY * 0.88 + tierH * 0.35;
      cone.rotation.y = i * 0.7;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tGroup.add(cone);
    }
    tGroup.position.set(x, baseY, z);
    group.add(tGroup);
  }

  // Helper: realistic parked vehicle (sedan, suv, or pickup)
  function addParkedCar(x, z, yawRad, bodyColor, style = 'sedan') {
    const car = new THREE.Group();
    const baseY = getH(x, z);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.35,
      metalness: 0.45,
    });

    const isPickup = style === 'pickup';
    const isSuv = style === 'suv';
    const length = isPickup ? 5.1 : isSuv ? 4.55 : 4.4;
    const width = isPickup ? 1.95 : 1.82;
    const lowerH = isPickup ? 0.82 : isSuv ? 0.78 : 0.65;
    const wheelR = isPickup ? 0.38 : 0.33;

    // Lower body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(width, lowerH, length), bodyMat);
    lower.position.y = wheelR + lowerH * 0.45;
    lower.castShadow = true;
    lower.receiveShadow = true;
    car.add(lower);

    // Cabin / Greenhouse
    const cabLen = isPickup ? 1.95 : isSuv ? 2.75 : 2.15;
    const cabH = isPickup ? 0.72 : isSuv ? 0.68 : 0.56;
    const cabZ = isPickup ? 0.45 : isSuv ? -0.35 : -0.15;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, cabH, cabLen), bodyMat);
    cabin.position.set(0, wheelR + lowerH * 0.9 + cabH * 0.45, cabZ);
    cabin.castShadow = true;
    car.add(cabin);

    // Tinted glass band
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.88, cabH * 0.68, cabLen * 0.92),
      glassMat
    );
    glass.position.set(0, wheelR + lowerH * 0.9 + cabH * 0.46, cabZ);
    car.add(glass);

    // Pickup bed cover (tonneau)
    if (isPickup) {
      const bed = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.92, 0.08, 1.75),
        tireMat
      );
      bed.position.set(0, wheelR + lowerH * 0.92, -1.45);
      car.add(bed);
    }

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelPositions = [
      [-width * 0.48, wheelR, length * 0.3],
      [width * 0.48, wheelR, length * 0.3],
      [-width * 0.48, wheelR, -length * 0.3],
      [width * 0.48, wheelR, -length * 0.3],
    ];
    for (const [wx, wy, wz] of wheelPositions) {
      const wMesh = new THREE.Mesh(wheelGeo, tireMat);
      wMesh.position.set(wx, wy, wz);
      car.add(wMesh);
    }

    // Headlights & taillights
    const headMat = new THREE.MeshStandardMaterial({ color: '#eef3ff', emissive: '#333322', roughness: 0.2 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#9e1c1c', roughness: 0.3 });
    for (const sx of [-width * 0.34, width * 0.34]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), headMat);
      hl.position.set(sx, wheelR + lowerH * 0.55, length * 0.5 + 0.01);
      car.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.06), tailMat);
      tl.position.set(sx, wheelR + lowerH * 0.55, -length * 0.5 - 0.01);
      car.add(tl);
    }

    // Subtle grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(width * 0.44, 0.22, 0.05), chromeMat);
    grille.position.set(0, wheelR + lowerH * 0.45, length * 0.5 + 0.01);
    car.add(grille);

    car.position.set(x, baseY + 0.02, z);
    car.rotation.y = yawRad;
    group.add(car);
  }

  // Helper: wooden utility pole with crossarm & insulators
  function addUtilityPole(x, z, yawRad, height = 10.5) {
    const pGroup = new THREE.Group();
    const baseY = getH(x, z);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.18, height + 2.0, 8),
      poleWoodMat
    );
    pole.position.y = height * 0.5 - 1.0;
    pole.castShadow = true;
    pGroup.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.14), poleWoodMat);
    arm.position.set(0, height - 0.55, 0);
    arm.castShadow = true;
    pGroup.add(arm);

    for (const ix of [-0.95, -0.35, 0.35, 0.95]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 6), graniteCurbMat);
      ins.position.set(ix, height - 0.42, 0);
      pGroup.add(ins);
    }

    pGroup.position.set(x, baseY, z);
    pGroup.rotation.y = yawRad;
    group.add(pGroup);
    return new THREE.Vector3(x, baseY + height - 0.42, z);
  }

  // =========================================================================
  // 1. CURVED FIELDSTONE RETAINING WALL AROUND SIGMA ALPHA MU PARKING LOT
  //    (Prominent foreground landmark in headings 0° & 300°)
  // =========================================================================
  const retainingWallPts = [
    [-280.0, 351.8],
    [-274.5, 354.2],
    [-268.0, 355.9],
    [-261.0, 356.7],
    [-254.2, 356.6],
  ];
  addPolylineStrip(retainingWallPts, 0.62, 0.85, 2.2, fieldstoneMat, true);

  // =========================================================================
  // 2. GRANITE CURBS, CONCRETE SIDEWALKS & TERRACOTTA ADA TACTILE PAD
  //    (Prominent in headings 0°, 60°, 120°, 180°, 240°, 300°)
  // =========================================================================
  // North South Ave sidewalk along grassy embankment
  const northSidewalkPts = [
    [-286.0, 357.8],
    [-276.0, 359.7],
    [-266.0, 361.5],
    [-256.0, 363.2],
    [-250.0, 361.2],
  ];
  addPolylineStrip(northSidewalkPts, 1.65, 0.07, 0.65, sidewalkMat, false);

  // Terracotta ADA tactile warning pad where sidewalk meets Sigma Alpha Mu driveway
  const padX = -250.3;
  const padZ = 361.1;
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.95), tactilePadMat);
  pad.position.set(padX, getH(padX, padZ) + 0.04, padZ);
  pad.rotation.y = 0.35;
  pad.receiveShadow = true;
  group.add(pad);

  // North granite curb curving from South Ave into Sigma Alpha Mu driveway
  const northCurbPts = [
    [-286.0, 360.2],
    [-274.0, 362.4],
    [-262.0, 364.5],
    [-255.0, 365.4],
    [-251.0, 364.2],
    [-248.5, 361.8],
    [-247.2, 359.0],
  ];
  addPolylineStrip(northCurbPts, 0.24, 0.16, 0.7, graniteCurbMat, false);

  // SW corner granite curb (South Ave meeting West Ave)
  const swCurbPts = [
    [-286.0, 366.8],
    [-270.0, 369.7],
    [-255.5, 372.3],
    [-251.5, 372.6],
    [-249.6, 374.2],
    [-249.1, 378.0],
    [-248.8, 390.0],
  ];
  addPolylineStrip(swCurbPts, 0.24, 0.16, 0.7, graniteCurbMat, false);

  // South South Ave / CJL front lawn concrete sidewalk
  const cjlSidewalkPts = [
    [-284.0, 369.0],
    [-270.0, 372.0],
    [-258.5, 374.8],
    [-252.5, 376.8],
    [-249.5, 379.5],
  ];
  addPolylineStrip(cjlSidewalkPts, 1.55, 0.07, 0.65, sidewalkMat, false);

  // =========================================================================
  // 3. SIGMA ALPHA MU (14 SOUTH AVE) SWISS-CHALET ARCHITECTURAL DETAILS
  //    (Gable stucco end, exterior stairs & handrail, dark timber fascia, "ΣΑΜ" sign)
  // =========================================================================
  {
    const samGroup = new THREE.Group();
    // South-east gable end sits along edge [-270.37, 341.43] -> [-281.03, 347.02]
    const gx = -275.7;
    const gz = 344.2;
    const gBaseY = getH(gx, gz);
    const edgeAngle = Math.atan2(-270.37 - (-281.03), 341.43 - 347.02); // along the SE gable wall

    // Pale stucco gable wall accent panel (sunk 2.0m for slope)
    const stuccoWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 7.6, 10.6), stuccoMat);
    stuccoWall.position.set(0, 1.8, 0);
    stuccoWall.castShadow = true;
    stuccoWall.receiveShadow = true;
    samGroup.add(stuccoWall);

    // Dark brown exterior entry door & surround on gable end
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 1.15), darkWoodMat);
    door.position.set(0.2, 1.9, -2.6);
    samGroup.add(door);

    // Exterior wooden/iron staircase & landing ascending to the gable door
    const landing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.8), darkWoodMat);
    landing.position.set(0.95, 0.85, -2.6);
    landing.castShadow = true;
    samGroup.add(landing);

    // Landing support posts sunk 2.0m
    for (const pz of [-3.35, -1.85]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.0, 0.14), darkWoodMat);
      post.position.set(1.6, -0.65, pz);
      samGroup.add(post);
    }

    // 7 ascending steps + side railing
    for (let s = 0; s < 7; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 0.42), darkWoodMat);
      step.position.set(0.95, 0.72 - s * 0.22, -1.55 + s * 0.42);
      step.castShadow = true;
      samGroup.add(step);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.3), darkWoodMat);
    rail.position.set(1.62, 0.95, -0.35);
    rail.rotation.x = 0.48;
    samGroup.add(rail);

    // Dark timber gable overhang / bargeboard trim beams
    for (const side of [-1, 1]) {
      const barge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 6.2), darkWoodMat);
      barge.position.set(0.35, 6.65, side * 2.75);
      barge.rotation.x = side * 0.38;
      barge.castShadow = true;
      samGroup.add(barge);
    }

    samGroup.position.set(gx, gBaseY, gz);
    samGroup.rotation.y = edgeAngle + Math.PI;
    group.add(samGroup);

    // White horizontal "ΣΑΜ" fraternity sign on low stone planter in front of main wing
    const signX = -268.6;
    const signZ = 336.4;
    const signY = getH(signX, signZ);
    const samSignGroup = new THREE.Group();
    const planter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 0.9), fieldstoneMat);
    planter.position.y = -0.5;
    planter.castShadow = true;
    samSignGroup.add(planter);

    const samBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.78, 0.12),
      new THREE.MeshStandardMaterial({ map: makeSamSignTexture(), roughness: 0.6 })
    );
    samBoard.position.set(0, 0.78, 0.15);
    samBoard.castShadow = true;
    samSignGroup.add(samBoard);

    samSignGroup.position.set(signX, signY, signZ);
    samSignGroup.rotation.y = 0.48;
    group.add(samSignGroup);

    // Ornamental yellow-green shrub next to the Sigma Alpha Mu corner
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), shrubBrightMat);
    bush.position.set(-270.4, getH(-270.4, 340.6) + 0.55, 340.6);
    bush.scale.set(1.0, 1.25, 1.0);
    bush.castShadow = true;
    group.add(bush);
  }

  // =========================================================================
  // 4. CORNELL CENTER FOR JEWISH LIVING (106 WEST AVE) TAN BRICK BASE & PORCH
  //    (Matches Street View 180°/240°: tan brick 1st floor + cream-columned entry porch)
  // =========================================================================
  {
    const cjlX = -274.0;
    const cjlZ = 384.1;
    const cjlY = getH(cjlX, cjlZ);

    // Warm tan brick first-floor base wrap along the north (South Ave facing) facade
    const brickBase = new THREE.Mesh(new THREE.BoxGeometry(23.5, 5.6, 0.55), tanBrickMat);
    brickBase.position.set(cjlX, cjlY + 0.8, cjlZ);
    brickBase.rotation.y = -0.02;
    brickBase.castShadow = true;
    brickBase.receiveShadow = true;
    group.add(brickBase);

    // Cream belt course cornice between brick 1st floor and slate-blue upper stories
    const belt = new THREE.Mesh(new THREE.BoxGeometry(23.8, 0.36, 0.72), creamTrimMat);
    belt.position.set(cjlX, cjlY + 3.65, cjlZ);
    belt.rotation.y = -0.02;
    group.add(belt);

    // Cream-columned covered entry porch / porte-cochere on the east driveway side
    const px = -260.4;
    const pz = 388.8;
    const py = getH(px, pz);
    const porchGroup = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 5.4), fieldstoneMat);
    deck.position.y = -0.85;
    porchGroup.add(deck);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.55, 5.8), creamTrimMat);
    roof.position.y = 3.55;
    roof.castShadow = true;
    porchGroup.add(roof);

    for (const cx of [-1.85, 1.85]) {
      for (const cz of [-2.3, 2.3]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.3, 10), creamTrimMat);
        col.position.set(cx, 1.85, cz);
        col.castShadow = true;
        porchGroup.add(col);
      }
    }
    porchGroup.position.set(px, py, pz);
    group.add(porchGroup);
  }

  // =========================================================================
  // 5. STREET FURNITURE: STOP SIGN, CJL CAMPUS SIGN, BOXWOOD HEDGE & UTILITY POLES
  //    (Prominent in headings 60°, 120°, 180°, 240°)
  // =========================================================================
  // Red octagonal STOP sign at SW corner of South Ave & West Ave
  {
    const sx = -250.8;
    const sz = 372.8;
    const sy = getH(sx, sz);
    const stopGroup = new THREE.Group();
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 4.0, 0.07), darkMetalMat);
    post.position.y = 0.6;
    post.castShadow = true;
    stopGroup.add(post);

    const octShape = new THREE.Shape();
    const r = 0.44;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r;
      if (i === 0) octShape.moveTo(vx, vy);
      else octShape.lineTo(vx, vy);
    }
    octShape.closePath();

    const signMat = new THREE.MeshStandardMaterial({
      map: makeStopSignTexture(),
      transparent: true,
      roughness: 0.45,
    });
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86), signMat);
    signFace.position.set(0, 2.35, 0.05);
    stopGroup.add(signFace);

    const signBack = new THREE.Mesh(
      new THREE.ExtrudeGeometry(octShape, { depth: 0.03, bevelEnabled: false }),
      chromeMat
    );
    signBack.position.set(0, 2.35, 0.01);
    stopGroup.add(signBack);

    stopGroup.position.set(sx, sy, sz);
    stopGroup.rotation.y = Math.PI - 0.35; // facing NW toward South Ave traffic
    group.add(stopGroup);
  }

  // Dark charcoal Cornell Center for Jewish Living campus sign + lavender flowerbed
  {
    const cx = -253.6;
    const cz = 378.8;
    const cy = getH(cx, cz);
    const cjlSignGroup = new THREE.Group();
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 1.1, 0.1),
      new THREE.MeshStandardMaterial({ map: makeCjlSignTexture(), roughness: 0.55 })
    );
    board.position.y = 1.25;
    board.castShadow = true;
    cjlSignGroup.add(board);

    for (const px of [-0.92, 0.92]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.9, 0.09), darkMetalMat);
      leg.position.set(px, 0.2, 0);
      cjlSignGroup.add(leg);
    }

    // Low flowering lavender/perennial bed around sign base
    for (let i = -3; i <= 3; i++) {
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), lavenderMat);
      tuft.position.set(i * 0.36, 0.18, 0.12 * ((i % 2) ? 1 : -1));
      tuft.scale.set(1.1, 0.65, 1.0);
      cjlSignGroup.add(tuft);
    }

    cjlSignGroup.position.set(cx, cy, cz);
    cjlSignGroup.rotation.y = -0.25;
    group.add(cjlSignGroup);
  }

  // Trimmed dark-green boxwood hedge along CJL driveway (behind CJL sign)
  addPolylineStrip(
    [
      [-250.6, 381.0],
      [-251.2, 386.5],
      [-251.8, 392.0],
    ],
    1.15,
    1.05,
    1.2,
    hedgeMat,
    false
  );

  // Two wooden utility poles + overhead wire span
  const poleTop1 = addUtilityPole(-238.8, 370.0, 0.35, 11.0);
  const poleTop2 = addUtilityPole(-273.5, 369.5, 0.18, 10.6);
  {
    const curve = new THREE.QuadraticBezierCurve3(
      poleTop1,
      new THREE.Vector3(
        (poleTop1.x + poleTop2.x) * 0.5,
        Math.min(poleTop1.y, poleTop2.y) - 0.9,
        (poleTop1.z + poleTop2.z) * 0.5
      ),
      poleTop2
    );
    const wireGeo = new THREE.TubeGeometry(curve, 16, 0.025, 4, false);
    const wireMat = new THREE.MeshBasicMaterial({ color: '#1e2022' });
    group.add(new THREE.Mesh(wireGeo, wireMat));
  }

  // =========================================================================
  // 6. REALISTIC MULTI-TIER TREES & SHRUBS (Matched to all 6 SV angles)
  // =========================================================================
  // Signature lush maple on grassy island east of retaining wall (0° & 60°)
  addDeciduousTree(-249.8, 356.2, 12.0, 4.3, '#42852f');

  // Signature tall airy larch / pine on CJL front lawn (180°)
  addConiferTree(-258.5, 379.5, 16.5, 3.1, '#2f5230', true);

  // Signature pyramidal Norway spruce in front of CJL blue facade (180° & 240°)
  addConiferTree(-267.5, 378.0, 10.8, 2.9, '#2a562d', false);

  // Dense evergreen/deciduous cluster hugging west end of Sigma Alpha Mu (0° & 300°)
  addConiferTree(-285.2, 349.5, 11.5, 3.0, '#2a522a', false);
  addDeciduousTree(-289.5, 344.5, 13.5, 4.5, '#3b742c');
  addDeciduousTree(-288.5, 355.5, 12.5, 4.2, '#438230');

  // Deciduous trees lining north side of South Ave uphill (60°)
  addDeciduousTree(-242.5, 350.5, 11.0, 3.8, '#3f7c2e');
  addDeciduousTree(-233.5, 348.5, 13.0, 4.4, '#366f28');

  // Trees along south slope west of CJL going down South Ave (240°)
  addDeciduousTree(-277.8, 374.2, 11.5, 3.7, '#478a32');
  addConiferTree(-285.0, 373.0, 13.5, 3.2, '#254a28', false);

  // Groundcover shrubs along SE embankment across West Ave (60° & 120°)
  const seShrubPositions = [
    [-236.5, 372.8],
    [-234.0, 373.4],
    [-231.5, 373.8],
    [-229.0, 374.2],
  ];
  for (const [bx, bz] of seShrubPositions) {
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), hedgeMat);
    sh.position.set(bx, getH(bx, bz) + 0.45, bz);
    sh.scale.set(1.3, 0.72, 1.1);
    sh.castShadow = true;
    group.add(sh);
  }

  // =========================================================================
  // 7. PARKED CARS (Matched to Street View curbs & driveways, never blocking lanes)
  // =========================================================================
  // Dark sedan parked in Sigma Alpha Mu lot behind curved retaining wall (0° & 300°)
  addParkedCar(-265.2, 351.8, -0.35, '#2b3036', 'sedan');

  // Silver SUV parked in CJL driveway (180° & 240°)
  addParkedCar(-257.2, 386.8, 1.55, '#c5c9ce', 'suv');

  // North curb of South Ave (heading west-northwest along South Ave, yaw ~ -1.39 rad)
  const southAveYawW = -Math.PI / 2 + 0.18;
  const southAveYawE = Math.PI / 2 + 0.18;
  addParkedCar(-264.5, 364.6, southAveYawW, '#383d42', 'suv');
  addParkedCar(-272.5, 363.2, southAveYawW, '#4a3d46', 'suv');
  addParkedCar(-280.5, 361.8, southAveYawW, '#324863', 'sedan');

  // South curb of South Ave (black pickup & silver compact SUV in 180° & 240°)
  addParkedCar(-262.0, 370.4, southAveYawE, '#1f2226', 'pickup');
  addParkedCar(-278.5, 367.4, southAveYawE, '#9ca2a8', 'suv');

  return { group };
}
