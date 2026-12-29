import * as THREE from 'three';

/**
 * Street View Point 099 — University Avenue (856 University Ave)
 * GPS: 42.451399, -76.483256 | Local Coords: (x = 110.4, z = -378.4)
 * Visual-diff modeling across all 6 panoramic angles (0, 60, 120, 180, 240, 300 deg):
 *  - Milstein Hall: open University Ave underpass + OMA cantilevered plate with coffered
 *    soffit & downlights + recessed glass ground level + sculptural concrete auditorium dome
 *    + steel columns, sunken courtyard walls/railings, wayfinding monolith, trash bins, sign
 *  - The Foundry: authentic gray horizontal clapboard siding, painted gray brick plinth with
 *    piers, 15 white-trimmed tall multi-pane industrial windows, overhanging eave, raised
 *    clerestory monitor with square windows, SE corner fire strobe / yellow box / blue light
 *  - Rand Hall: warm buff-tan brick north facade relief (limestone stringcourses, pilasters,
 *    3rd-floor segmental arches & west mechanical louvers), NW loading dock & dark service
 *    doors, green commercial dumpster, concrete apron, foundation hedge, black LED streetlamp
 *  - University Ave streetscape: zebra crosswalk + ADA tactile pads, manhole covers, sharrow
 *    chevron, north sidewalk & curb, storm grate, red/yellow fire hydrant, gorge split-rail
 *    fence, Foundry & Rand shrubs, and Fall Creek Gorge mature deciduous canopy
 */

export const BUILDING_OVERRIDES = {
  'The Foundry': {
    wallColor: '#7d8388',
    trimColor: '#eceae4',
    roofColor: '#5c6268',
    roofStyle: 'flat_parapet',
    stories: 1.5,
    windowStyle: 'brick_punched',
  },
  'Rand Hall': {
    wallColor: '#9c8564',
    trimColor: '#b8b5ad',
    roofColor: '#50545a',
    roofStyle: 'flat_parapet',
    stories: 3,
    windowStyle: 'modern_curtain',
  },
  'Milstein Hall': {
    wallColor: '#cfd3d8',
    trimColor: '#202429',
    roofColor: '#7a8088',
    roofStyle: 'modern_cantilever',
    stories: 2,
    windowStyle: 'modern_curtain',
  },
  'Kiln Shed': {
    wallColor: '#6e6a64',
    trimColor: '#3b3e42',
    roofColor: '#565b61',
    roofStyle: 'gable',
    stories: 1,
    windowStyle: 'windowless',
  },
};

function makeCofferedSoffitTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#c4c7cb';
  g.fillRect(0, 0, 512, 512);

  const cells = 4;
  const step = 512 / cells;
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      const x = i * step;
      const y = j * step;
      // Outer seam
      g.strokeStyle = '#8b9096';
      g.lineWidth = 3;
      g.strokeRect(x + 1.5, y + 1.5, step - 3, step - 3);
      // Recessed coffer step 1
      g.fillStyle = '#b4b8bd';
      g.fillRect(x + 12, y + 12, step - 24, step - 24);
      g.strokeStyle = '#9aa0a7';
      g.lineWidth = 2;
      g.strokeRect(x + 12, y + 12, step - 24, step - 24);
      // Recessed coffer inner panel
      g.fillStyle = '#ced1d5';
      g.fillRect(x + 24, y + 24, step - 48, step - 48);
      g.strokeStyle = '#a4a9b0';
      g.lineWidth = 1.5;
      g.strokeRect(x + 24, y + 24, step - 48, step - 48);
    }
  }
  // Small circular downlights at grid intersections
  for (let i = 0; i <= cells; i++) {
    for (let j = 0; j <= cells; j++) {
      g.fillStyle = '#fff5dc';
      g.beginPath();
      g.arc(i * step, j * step, 4.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeClapboardTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#83898e';
  g.fillRect(0, 0, 256, 256);
  const planks = 16;
  const ph = 256 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const shade = 127 + ((i * 7) % 9) - 4;
    g.fillStyle = `rgb(${shade},${shade + 5},${shade + 9})`;
    g.fillRect(0, y, 256, ph - 2);
    g.fillStyle = '#5c6268';
    g.fillRect(0, y + ph - 2, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePaintedBrickTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#7c8287';
  g.fillRect(0, 0, 256, 128);
  const rows = 8;
  const cols = 8;
  const rh = 128 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let k = -1; k <= cols; k++) {
      const bx = k * cw + off;
      const by = r * rh;
      const v = 120 + ((r * 13 + k * 7) % 10);
      g.fillStyle = `rgb(${v},${v + 4},${v + 7})`;
      g.fillRect(bx + 1, by + 1, cw - 2, rh - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeIndustrialWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d');
  // Subtle interior reflection gradient
  const grad = g.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, '#1c2429');
  grad.addColorStop(0.55, '#2b363c');
  grad.addColorStop(1, '#3d494f');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 384);
  // Subtle interior studio shelving hints
  g.fillStyle = 'rgba(215, 220, 212, 0.14)';
  g.fillRect(22, 180, 212, 18);
  g.fillRect(22, 255, 212, 16);
  // Dark steel mullions (4 cols x 5 rows)
  g.fillStyle = '#14181c';
  for (let i = 1; i < 4; i++) g.fillRect(i * (256 / 4) - 3, 0, 6, 384);
  for (let j = 1; j < 5; j++) {
    const thick = j === 2 ? 12 : 6;
    g.fillRect(0, j * (384 / 5) - thick / 2, 256, thick);
  }
  g.strokeStyle = '#12161a';
  g.lineWidth = 10;
  g.strokeRect(5, 5, 246, 374);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMilsteinCurtainTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#5a7691');
  grad.addColorStop(0.45, '#3b5369');
  grad.addColorStop(1, '#22313f');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  // Interior warm studio glow bands
  g.fillStyle = 'rgba(235, 232, 218, 0.16)';
  g.fillRect(0, 120, 512, 70);
  // Vertical curtain wall mullions
  g.fillStyle = '#1b1f24';
  for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 4, 256);
  g.fillRect(0, 126, 512, 5);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRandSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#a38d6d';
  g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#4f4334';
  g.font = 'bold 34px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('RAND HALL', 256, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function hideGenericMilsteinHall(scene) {
  if (!scene) return;
  const tmpBox = new THREE.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
    const minX = tmpBox.min.x;
    const maxX = tmpBox.max.x;
    const minY = tmpBox.min.y;
    const maxY = tmpBox.max.y;
    const minZ = tmpBox.min.z;
    const maxZ = tmpBox.max.z;
    const sx = maxX - minX;
    const sz = maxZ - minZ;

    // 1. Main Milstein Hall extruded plinth, walls, cornice, roof cap
    const isMainMilstein =
      sx > 58 && sx < 70 && sz > 55 && sz < 65 &&
      minX >= 48.5 && maxX <= 116.5 && minZ >= -381.5 && maxZ <= -319.0;

    // 2. Milstein rooftop penthouse
    const isPenthouse =
      sx > 10 && sx < 18 && sz > 8 && sz < 16 &&
      minX >= 73 && maxX <= 92 && minZ >= -359 && maxZ <= -341 && minY >= 10;

    // 3. Protruding modern fins, floor slabs, and plaque attached to Milstein Hall
    //    Carefully exclude Rand Hall (x >= 113.2, z >= -365.9) and Sibley Hall (z >= -338)
    const isMilsteinNorthOrWestDetail =
      sx < 62 && sz < 62 && minY >= 1.5 && maxY <= 15.5 &&
      minX >= 49.0 && maxX <= 113.15 && minZ >= -381.5 && maxZ <= -336.0;

    const isMilsteinEastDetail =
      sx < 3.0 && sz < 30 && minY >= 2.0 && maxY <= 15.5 &&
      minX >= 111.5 && maxX <= 115.6 && minZ >= -381.5 && maxZ <= -320.0;

    if (isMainMilstein || isPenthouse || isMilsteinNorthOrWestDetail || isMilsteinEastDetail) {
      obj.visible = false;
    }
  });
}

function makeBoardFormConcreteTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#a6a59e';
  g.fillRect(0, 0, 256, 256);
  const boards = 12;
  const bh = 256 / boards;
  for (let i = 0; i < boards; i++) {
    const shade = 162 + ((i * 11) % 13) - 6;
    g.fillStyle = `rgb(${shade},${shade - 1},${shade - 6})`;
    g.fillRect(0, i * bh, 256, bh - 1);
    g.fillStyle = 'rgba(72, 70, 64, 0.28)';
    g.fillRect(0, (i + 1) * bh - 1.5, 256, 1.5);
  }
  // Subtle form tie holes
  g.fillStyle = 'rgba(58, 56, 52, 0.42)';
  for (let r = 1; r < boards; r += 3) {
    for (let x = 32; x < 256; x += 64) {
      g.beginPath();
      g.arc(x, r * bh + bh * 0.5, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SV099_RIBBONS = [
  { w: 8, yOff: 0.28, pts: [[59.29, -374.64], [110.36, -378.37], [112.44, -378.7]] },
  {
    w: 8,
    yOff: 0.28,
    pts: [[112.44, -378.7], [123.14, -379.65], [131.49, -379.96], [138.87, -379.65], [146.66, -378.69], [170.07, -374.21]],
  },
  {
    w: 2.4,
    yOff: 0.2,
    pts: [[149.04, -383.01], [142.52, -384], [135.53, -384.7], [126.94, -384.81], [119.29, -384.26], [109.09, -383.22], [59.74, -378.76]],
  },
];

function makeSurfaceSampler(getHeight, ribbons) {
  return function sampleSurface(x, z) {
    let best = getHeight(x, z);
    for (let r = 0; r < ribbons.length; r++) {
      const rib = ribbons[r];
      const pts = rib.pts;
      const halfW = rib.w * 0.5;
      const yOff = rib.yOff;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], az = pts[i][1];
        const bx = pts[i + 1][0], bz = pts[i + 1][1];
        const dx = bx - ax, dz = bz - az;
        const totalLen = Math.hypot(dx, dz);
        if (totalLen < 0.4) continue;
        const t = ((x - ax) * dx + (z - az) * dz) / (totalLen * totalLen);
        if (t < -0.001 || t > 1.001) continue;
        const tc = t < 0 ? 0 : (t > 1 ? 1 : t);
        const px = ax + dx * tc;
        const pz = az + dz * tc;
        if (Math.hypot(x - px, z - pz) > halfW + 0.02) continue;
        const segs = Math.max(1, Math.ceil(totalLen / 6.0));
        const ux = -dz / totalLen;
        const uz = dx / totalLen;
        const nx = ux * halfW;
        const nz = uz * halfW;
        const f = tc * segs;
        const s = Math.min(segs - 1, Math.floor(f));
        const localT = f - s;
        const t0 = s / segs;
        const t1 = (s + 1) / segs;
        const x0 = ax + dx * t0, z0 = az + dz * t0;
        const x1 = ax + dx * t1, z1 = az + dz * t1;
        const y0 = Math.max(getHeight(x0, z0), getHeight(x0 - nx, z0 - nz), getHeight(x0 + nx, z0 + nz)) + yOff;
        const y1 = Math.max(getHeight(x1, z1), getHeight(x1 - nx, z1 - nz), getHeight(x1 + nx, z1 + nz)) + yOff;
        const y = y0 + (y1 - y0) * localT;
        if (y > best) best = y;
      }
    }
    return best;
  };
}

function addMilsteinHall(group, getHeight, sampleSurface, glowMats) {
  const mg = new THREE.Group();
  mg.name = 'milsteinHallCustom';

  const roadY = getHeight(110.4, -378.4); // ~2.13
  const soffitY = roadY + 5.25;           // ~7.38m (5.25m clear above University Ave)
  const plateH = 4.55;
  const roofY = soffitY + plateH;

  // Milstein Hall exact OSM footprint
  const poly = [
    [105.0, -320.4], [109.1, -320.5], [114.9, -320.8], [113.7, -347.3],
    [113.6, -349.8], [113.0, -364.3], [112.4, -378.7], [112.4, -380.0],
    [59.2, -377.8], [59.3, -374.6], [59.9, -362.4], [50.0, -362.0],
    [50.6, -347.0], [60.4, -347.4], [61.0, -334.0], [104.3, -335.7],
  ];

  const shape = new THREE.Shape();
  shape.moveTo(poly[0][0], -poly[0][1]);
  for (let i = 1; i < poly.length; i++) shape.lineTo(poly[i][0], -poly[i][1]);
  shape.closePath();

  const fasciaMat = new THREE.MeshStandardMaterial({ color: '#d4d8dc', roughness: 0.38, metalness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#7a8088', roughness: 0.8, metalness: 0.12 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: '#1b1f24', roughness: 0.45, metalness: 0.62 });
  const boardConcreteTex = makeBoardFormConcreteTexture();
  const concreteMat = new THREE.MeshStandardMaterial({
    map: boardConcreteTex,
    color: '#b4b3ac',
    roughness: 0.88,
    metalness: 0.04,
  });
  const railMat = new THREE.MeshStandardMaterial({ color: '#c4cad0', roughness: 0.3, metalness: 0.72 });

  const soffitTex = makeCofferedSoffitTexture();
  soffitTex.repeat.set(9, 9);
  const soffitMat = new THREE.MeshStandardMaterial({
    map: soffitTex,
    roughness: 0.62,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  // 1. Lower cantilever slab / fascia band (0.72m thick)
  const lowerSlabGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.72, bevelEnabled: false });
  lowerSlabGeo.rotateX(-Math.PI / 2);
  const lowerSlab = new THREE.Mesh(lowerSlabGeo, fasciaMat);
  lowerSlab.position.y = soffitY;
  lowerSlab.castShadow = true;
  lowerSlab.receiveShadow = true;
  mg.add(lowerSlab);

  // Coffered soffit plane right underneath the cantilever over University Ave & plaza
  // North edge runs from (59.2, -377.8) to (112.4, -380.0): +x goes toward -z, so rotation.y = +0.0413
  const soffitW = 52.2;
  const soffitD = 18.0;
  const soffitGeo = new THREE.PlaneGeometry(soffitW, soffitD);
  soffitGeo.rotateX(Math.PI / 2); // face downward
  const soffitPlane = new THREE.Mesh(soffitGeo, soffitMat);
  soffitPlane.position.set(86.0, soffitY - 0.02, -369.8);
  soffitPlane.rotation.y = 0.0413;
  soffitPlane.receiveShadow = true;
  mg.add(soffitPlane);

  // Subtle 3D recessed coffer ribs over University Ave (tucked strictly inside the cantilever slab)
  const ribMat = new THREE.MeshStandardMaterial({ color: '#b4b8be', roughness: 0.65, metalness: 0.1 });
  const ribGroup = new THREE.Group();
  ribGroup.position.set(86.0, soffitY - 0.05, -369.8);
  ribGroup.rotation.y = 0.0413;
  for (let rx = -24; rx <= 24; rx += 3.0) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, soffitD - 0.6), ribMat);
    rib.position.set(rx, 0, 0);
    ribGroup.add(rib);
  }
  for (let rz = -7.5; rz <= 7.5; rz += 2.5) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(soffitW - 0.8, 0.07, 0.12), ribMat);
    rib.position.set(0, 0, rz);
    ribGroup.add(rib);
  }
  // Subtle recessed downlight discs under the University Ave overhang
  const downlightMat = new THREE.MeshStandardMaterial({
    color: '#fff6e0',
    emissive: '#ffe4a8',
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  for (let rx = -21; rx <= 21; rx += 6.0) {
    for (let rz = -7.5; rz <= 7.5; rz += 5.0) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 10), downlightMat);
      disc.position.set(rx, -0.02, rz);
      ribGroup.add(disc);
    }
  }
  mg.add(ribGroup);

  // 2. Upper-story curtain wall ring (from soffitY + 0.72 to roofY - 0.7)
  const curtainTex = makeMilsteinCurtainTexture();
  const curtainH = plateH - 1.42;
  for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i];
    const [x1, z1] = poly[(i + 1) % poly.length];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 1.0) continue;
    const tex = curtainTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, len / 10), 1);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      color: '#b8cddb',
      roughness: 0.16,
      metalness: 0.30,
      side: THREE.DoubleSide,
    });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, curtainH), mat);
    panel.position.set((x0 + x1) * 0.5, soffitY + 0.72 + curtainH * 0.5, (z0 + z1) * 0.5);
    panel.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
    mg.add(panel);
  }

  // 3. Upper parapet fascia & roof slab
  const upperSlabGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.72, bevelEnabled: false });
  upperSlabGeo.rotateX(-Math.PI / 2);
  const upperSlab = new THREE.Mesh(upperSlabGeo, fasciaMat);
  upperSlab.position.y = roofY - 0.72;
  upperSlab.castShadow = true;
  mg.add(upperSlab);

  const roofCapGeo = new THREE.ShapeGeometry(shape);
  roofCapGeo.rotateX(-Math.PI / 2);
  const roofCap = new THREE.Mesh(roofCapGeo, roofMat);
  roofCap.position.y = roofY + 0.02;
  roofCap.receiveShadow = true;
  mg.add(roofCap);

  // 4. Recessed ground-floor glass lobby (strictly south of z = -362.5 so road & plaza stay open!)
  const lobbyBaseY = getHeight(88, -352) - 1.8;
  const lobbyTopY = soffitY + 0.05;
  const lobbyH = lobbyTopY - lobbyBaseY;
  const lobbyGlassTex = curtainTex.clone();
  lobbyGlassTex.needsUpdate = true;
  lobbyGlassTex.repeat.set(5, 1);
  const lobbyGlassMat = new THREE.MeshStandardMaterial({
    map: lobbyGlassTex,
    color: '#a8c0d0',
    roughness: 0.15,
    metalness: 0.30,
  });
  const lobbyBox = new THREE.Mesh(new THREE.BoxGeometry(50.0, lobbyH, 26.0), lobbyGlassMat);
  lobbyBox.position.set(86.5, lobbyBaseY + lobbyH * 0.5, -349.5);
  lobbyBox.rotation.y = -0.041;
  lobbyBox.castShadow = true;
  lobbyBox.receiveShadow = true;
  mg.add(lobbyBox);

  // 5. Dark charcoal steel structural columns supporting the cantilever south of University Ave
  const colPositions = [
    [111.4, -365.8],
    [97.5, -366.3],
    [82.5, -365.7],
    [66.5, -365.1],
    [111.9, -355.0],
    [60.8, -354.5],
  ];
  for (const [cx, cz] of colPositions) {
    const gy = getHeight(cx, cz);
    const colH = soffitY - (gy - 1.5);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, colH, 0.62), darkSteelMat);
    col.position.set(cx, gy - 1.5 + colH * 0.5, cz);
    col.castShadow = true;
    mg.add(col);
  }

  // 6. Iconic Sculptural Curved Concrete Auditorium Dome under the cantilever!
  //    Spans x ~ 73..99, z ~ -363..-373.5, arching up smoothly to ~3.7m above plaza
  const domeGroup = new THREE.Group();
  const domeBaseY = getHeight(86, -369);
  const domeGeo = new THREE.SphereGeometry(13.2, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.44);
  const domeMesh = new THREE.Mesh(domeGeo, concreteMat);
  domeMesh.scale.set(1.05, 0.34, 0.52);
  domeMesh.position.set(86.0, domeBaseY - 0.55, -368.5);
  domeMesh.rotation.y = -0.041;
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  domeGroup.add(domeMesh);

  // Curved glass enclosure tucked beneath the dome arch
  const underGlassGeo = new THREE.CylinderGeometry(11.0, 11.4, 2.8, 22, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
  const underGlassMat = new THREE.MeshStandardMaterial({
    color: '#1b2d3b',
    roughness: 0.14,
    metalness: 0.30,
    side: THREE.DoubleSide,
  });
  const underGlass = new THREE.Mesh(underGlassGeo, underGlassMat);
  underGlass.scale.set(1.0, 1.0, 0.48);
  underGlass.position.set(86.0, domeBaseY + 0.6, -368.5);
  underGlass.rotation.y = Math.PI - 0.041;
  domeGroup.add(underGlass);
  mg.add(domeGroup);

  // 7. Sunken courtyard concrete retaining walls, entry steps & brushed metal pipe railings
  const plazaY = getHeight(107, -370);
  // Concrete plaza apron south of curb
  const plazaPad = new THREE.Mesh(new THREE.BoxGeometry(52.0, 1.6, 11.5), concreteMat);
  plazaPad.position.set(86.5, plazaY - 0.82, -369.2);
  plazaPad.rotation.y = -0.041;
  plazaPad.receiveShadow = true;
  mg.add(plazaPad);

  // Low concrete curb wall around sunken east entry (x = 102..111.5, z = -371.5)
  const lowWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.5, 0.42), concreteMat);
  lowWall.position.set(106.5, plazaY + 0.1, -371.2);
  lowWall.castShadow = true;
  mg.add(lowWall);

  // Entry stairs on east side beside Rand Hall's NW corner (x = 111.5..113.5, z = -370.5..-368.7)
  // Rebuilt from ground at lower end to plaza/door datum with 5 equal risers (0.15-0.18m), solid down to -0.35m below grade
  const stairLowY = Math.max(getHeight(112.2, -370.6), sampleSurface(112.2, -370.6));
  const stairHighTarget = Math.max(plazaY, getHeight(112.2, -368.8));
  const riser = Math.max(0.15, Math.min(0.18, Math.max(0.8, stairHighTarget - stairLowY) / 5));
  const stairMinGrade = Math.min(getHeight(112.2, -370.6), getHeight(112.2, -368.8), plazaY) - 0.35;
  const treadTops = [];
  for (let s = 0; s < 5; s++) {
    const treadTop = stairLowY + (s + 1) * riser;
    treadTops.push(treadTop);
    const stepH = Math.max(0.35, treadTop - stairMinGrade);
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.1, stepH, 0.38), concreteMat);
    step.position.set(112.2, stairMinGrade + stepH * 0.5, -370.5 + s * 0.36);
    step.receiveShadow = true;
    step.castShadow = true;
    mg.add(step);
  }

  // Stainless steel pipe railings along east entry ramp & stairs (each post reaches from its base to the rail)
  const railTopY = plazaY + 1.02;
  const horizRailPosts = [
    [102.2, -371.2], [104.5, -371.2], [106.8, -371.2], [109.1, -371.2], [111.0, -371.2],
  ];
  for (const [rx, rz] of horizRailPosts) {
    const baseY = Math.min(getHeight(rx, rz), plazaY) - 0.15;
    const postH = Math.max(0.4, railTopY - baseY);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, postH, 8), railMat);
    post.position.set(rx, baseY + postH * 0.5, rz);
    mg.add(post);
  }
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 9.0, 8), railMat);
  topRail.rotation.z = Math.PI / 2;
  topRail.position.set(106.6, railTopY, -371.2);
  mg.add(topRail);

  // Stair handrail posts & sloped rail seated on the first and last tread tops
  const stPostA = new THREE.Vector3(111.2, treadTops[0] + 0.98, -370.5);
  const stPostB = new THREE.Vector3(111.2, treadTops[4] + 0.98, -369.06);
  for (const [pz, treadY, topY] of [[-370.5, treadTops[0], stPostA.y], [-369.06, treadTops[4], stPostB.y]]) {
    const baseY = treadY - 0.2;
    const postH = topY - baseY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, postH, 8), railMat);
    post.position.set(111.2, baseY + postH * 0.5, pz);
    mg.add(post);
  }
  const stDir = new THREE.Vector3().subVectors(stPostB, stPostA);
  const stRail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, stDir.length(), 8), railMat);
  stRail.position.copy(stPostA).addScaledVector(stDir, 0.5);
  stRail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), stDir.clone().normalize());
  mg.add(stRail);

  // 8. Vertical gray campus wayfinding monolith sign (x = 103.5, z = -371.8)
  const monoY = getHeight(103.5, -371.8);
  const monolith = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 2.3, 0.16),
    new THREE.MeshStandardMaterial({ color: '#b4b8be', roughness: 0.45, metalness: 0.35 })
  );
  monolith.position.set(103.5, monoY + 1.15, -371.8);
  monolith.castShadow = true;
  mg.add(monolith);
  const monoAccent = new THREE.Mesh(
    new THREE.BoxGeometry(0.57, 0.24, 0.18),
    new THREE.MeshStandardMaterial({ color: '#b31b1b', roughness: 0.5 })
  );
  monoAccent.position.set(103.5, monoY + 2.02, -371.8);
  mg.add(monoAccent);

  // 9. Twin beige/gray trash & recycling bins near dome base (x = 100.8, z = -373.2)
  const binMat = new THREE.MeshStandardMaterial({ color: '#9c978d', roughness: 0.72 });
  const binTopMat = new THREE.MeshStandardMaterial({ color: '#3b3e42', roughness: 0.6 });
  for (const bx of [100.5, 101.4]) {
    const by = getHeight(bx, -373.2);
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.95, 0.62), binMat);
    bin.position.set(bx, by + 0.47, -373.2);
    bin.castShadow = true;
    mg.add(bin);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.66), binTopMat);
    lid.position.set(bx, by + 0.98, -373.2);
    mg.add(lid);
  }

  // 10. White diamond warning sign on post moved south onto plaza (x = 104.2, z = -373.0), clear of University Ave & bins
  const signX = 104.2;
  const signZ = -373.0;
  const signY = Math.max(plazaY, getHeight(signX, signZ));
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 8), railMat);
  signPost.position.set(signX, signY + 1.25, signZ);
  mg.add(signPost);
  const diamond = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.62, 0.04),
    new THREE.MeshStandardMaterial({ color: '#eceee9', roughness: 0.45 })
  );
  diamond.position.set(signX, signY + 2.15, signZ);
  diamond.rotation.z = Math.PI / 4;
  mg.add(diamond);
  const subSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.24, 0.04),
    new THREE.MeshStandardMaterial({ color: '#e6e8e3', roughness: 0.45 })
  );
  subSign.position.set(signX, signY + 1.56, signZ);
  mg.add(subSign);

  // Recessed linear soffit light strip & subtle additive under-cantilever aura
  if (glowMats) {
    const soffitStrip = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, 0.08, 0.45),
      glowMats.soffitGlowMat
    );
    soffitStrip.position.set(102, soffitY - 0.06, -376);
    mg.add(soffitStrip);

    const underAura = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 12, 8),
      glowMats.warmHaloMat
    );
    underAura.position.set(102, soffitY - 0.5, -376);
    underAura.scale.set(2.4, 0.35, 1.1);
    underAura.castShadow = false;
    underAura.receiveShadow = false;
    mg.add(underAura);
  }

  group.add(mg);
}

function addTheFoundryDetails(group, getHeight) {
  const fg = new THREE.Group();
  fg.name = 'foundryDetailsSV099';

  // South facade runs from SW (58.0, -383.5) to SE (117.0, -386.2)
  const x0 = 58.0, z0 = -383.5;
  const x1 = 117.0, z1 = -386.2;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz); // ~59.06m
  const angle = Math.atan2(dx, dz);
  // Outward normal pointing SOUTH (toward University Ave, +z)
  const nx = -dz / len; // ~ +0.046
  const nz = dx / len;  // ~ +0.999

  const clapTex = makeClapboardTexture();
  clapTex.repeat.set(14, 2.2);
  const clapMat = new THREE.MeshStandardMaterial({ map: clapTex, roughness: 0.78 });

  const brickTex = makePaintedBrickTexture();
  brickTex.repeat.set(18, 1.2);
  const plinthMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });

  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: '#efede6', roughness: 0.55 });
  const eaveMat = new THREE.MeshStandardMaterial({ color: '#5f656b', roughness: 0.72, metalness: 0.12 });
  const winTex = makeIndustrialWindowTexture();
  const winMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.18, metalness: 0.28 });

  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const baseMidY = getHeight(cx, cz);
  const eaveY = baseMidY + 5.35;

  // 1. Gray horizontal clapboard south facade sheathing (sits 0.14m outside generic wall)
  const sidingH = 4.2;
  const siding = new THREE.Mesh(new THREE.BoxGeometry(0.14, sidingH, len + 0.2), clapMat);
  siding.position.set(cx + nx * 0.14, eaveY - sidingH * 0.5, cz + nz * 0.14);
  siding.rotation.y = angle;
  siding.castShadow = true;
  siding.receiveShadow = true;
  fg.add(siding);

  // 2. Painted gray brick plinth along entire south facade (sunk 2.0m into ground!)
  const plinthTopY = eaveY - sidingH + 0.12;
  const plinthH = 3.4;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.32, plinthH, len + 0.35), plinthMat);
  plinth.position.set(cx + nx * 0.22, plinthTopY - plinthH * 0.5, cz + nz * 0.22);
  plinth.rotation.y = angle;
  plinth.receiveShadow = true;
  fg.add(plinth);

  // 3. 15 tall multi-pane industrial windows with crisp white wood trim & brick piers
  const numWins = 15;
  for (let i = 0; i < numWins; i++) {
    const t = (i + 0.55) / (numWins + 0.45);
    const wx = x0 + dx * t;
    const wz = z0 + dz * t;
    const wy = plinthTopY + 1.85;

    // White outer frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.35, 2.25), whiteTrimMat);
    frame.position.set(wx + nx * 0.22, wy, wz + nz * 0.22);
    frame.rotation.y = angle;
    fg.add(frame);

    // Recessed multi-pane dark glass
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.20, 3.05, 1.92), winMat);
    pane.position.set(wx + nx * 0.24, wy, wz + nz * 0.24);
    pane.rotation.y = angle;
    fg.add(pane);

    // Projecting brick pier on plinth every 2nd bay
    if (i % 2 === 0) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.42, plinthH, 0.58), plinthMat);
      const pt = Math.max(0.01, t - 0.5 / (numWins + 0.45));
      pier.position.set(x0 + dx * pt + nx * 0.28, plinthTopY - plinthH * 0.5, z0 + dz * pt + nz * 0.28);
      pier.rotation.y = angle;
      fg.add(pier);
    }
  }

  // 4. Overhanging gray eave & gutter along south & east walls
  const eave = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, len + 1.2), eaveMat);
  eave.position.set(cx + nx * 0.42, eaveY + 0.1, cz + nz * 0.42);
  eave.rotation.y = angle;
  eave.castShadow = true;
  fg.add(eave);

  // East end clapboard & eave return (at x ~ 116.7, z ~ -386.2..-399.5)
  const eastLen = 13.3;
  const eastClap = new THREE.Mesh(new THREE.BoxGeometry(eastLen, sidingH, 0.16), clapMat);
  eastClap.position.set(116.75, eaveY - sidingH * 0.5, -392.85);
  eastClap.rotation.y = angle;
  fg.add(eastClap);

  // 5. Raised Clerestory Monitor Roof running along the ridge!
  const monLen = 50.0;
  const monW = 5.4;
  const monH = 1.65;
  const monX = cx - nx * 4.8;
  const monZ = cz - nz * 4.8;
  const monBody = new THREE.Mesh(new THREE.BoxGeometry(monW, monH, monLen), clapMat);
  monBody.position.set(monX, eaveY + 0.2 + monH * 0.5, monZ);
  monBody.rotation.y = angle;
  monBody.castShadow = true;
  fg.add(monBody);

  const monRoof = new THREE.Mesh(new THREE.BoxGeometry(monW + 0.8, 0.24, monLen + 0.8), eaveMat);
  monRoof.position.set(monX, eaveY + 0.2 + monH + 0.12, monZ);
  monRoof.rotation.y = angle;
  monRoof.castShadow = true;
  fg.add(monRoof);

  // Row of small white-trimmed square clerestory windows on monitor south face
  const monWinMat = new THREE.MeshStandardMaterial({ color: '#1b232a', roughness: 0.25, metalness: 0.4 });
  for (let i = 0; i < 20; i++) {
    const mt = (i + 0.5) / 20 - 0.5;
    const mwX = monX + (dx / len) * (mt * (monLen - 2.0)) + nx * (monW * 0.5 + 0.05);
    const mwZ = monZ + (dz / len) * (mt * (monLen - 2.0)) + nz * (monW * 0.5 + 0.05);
    const mFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 0.92), whiteTrimMat);
    mFrame.position.set(mwX, eaveY + 0.2 + monH * 0.52, mwZ);
    mFrame.rotation.y = angle;
    fg.add(mFrame);
    const mGlass = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.66, 0.70), monWinMat);
    mGlass.position.set(mwX + nx * 0.02, eaveY + 0.2 + monH * 0.52, mwZ + nz * 0.02);
    mGlass.rotation.y = angle;
    fg.add(mGlass);
  }

  // 6. SE Corner details (red fire strobe, yellow utility box, vertical conduit + blue light)
  const seY = getHeight(116.8, -386.1);
  const fireStrobe = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.16, 0.14),
    new THREE.MeshStandardMaterial({ color: '#c42424', roughness: 0.4 })
  );
  fireStrobe.position.set(115.6, seY + 4.3, -385.85);
  fg.add(fireStrobe);

  const yellowBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.38, 0.22),
    new THREE.MeshStandardMaterial({ color: '#e0b822', roughness: 0.45 })
  );
  yellowBox.position.set(116.3, seY + 2.15, -385.92);
  fg.add(yellowBox);

  const conduit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 4.6, 8),
    new THREE.MeshStandardMaterial({ color: '#70777e', roughness: 0.5, metalness: 0.4 })
  );
  conduit.position.set(116.95, seY + 2.3, -386.0);
  fg.add(conduit);

  const blueLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#2b68ff', emissive: '#1e50e0', emissiveIntensity: 0.9 })
  );
  blueLight.position.set(116.98, seY + 4.45, -385.95);
  fg.add(blueLight);

  group.add(fg);
}

function addRandHallNorthDetails(group, getHeight) {
  const rg = new THREE.Group();
  rg.name = 'randHallNorthDetailsSV099';

  // Rand Hall north facade runs from NW (113.2, -364.1) to NE (166.1, -365.9)
  // Focus detailed relief on the visible west/center ~36m (within 40m of point 099)
  const x0 = 113.2, z0 = -364.1;
  const x1 = 166.1, z1 = -365.9;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  // Outward normal pointing NORTH (toward University Ave, -z)
  const nx = dz / len;  // ~ -0.034
  const nz = -dx / len; // ~ -0.999

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#bcb9b0', roughness: 0.78 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#9c8564', roughness: 0.84 });
  const darkDoorMat = new THREE.MeshStandardMaterial({ color: '#1b1f24', roughness: 0.45, metalness: 0.35 });
  const louverMat = new THREE.MeshStandardMaterial({ color: '#22262b', roughness: 0.6, metalness: 0.3 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#b4b2aa', roughness: 0.85 });

  const baseY = getHeight(124, -364.5);

  // 1. Horizontal limestone belt courses & main cornice across north facade
  for (const hOff of [0.35, 3.9, 7.55, 11.15]) {
    const thick = hOff > 10 ? 0.55 : 0.32;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.36, thick, len + 0.4), stoneMat);
    belt.position.set((x0 + x1) * 0.5 + nx * 0.2, baseY + hOff, (z0 + z1) * 0.5 + nz * 0.2);
    belt.rotation.y = angle;
    belt.castShadow = true;
    rg.add(belt);
  }

  // 2. Vertical buff-tan brick pilasters dividing bays along the west 42m
  const bays = 9;
  for (let i = 0; i <= bays; i++) {
    const t = (i / bays) * 0.82;
    const px = x0 + dx * t;
    const pz = z0 + dz * t;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.34, 11.2, 0.78), brickMat);
    pil.position.set(px + nx * 0.18, baseY + 5.6, pz + nz * 0.18);
    pil.rotation.y = angle;
    pil.castShadow = true;
    rg.add(pil);
  }

  // 3. Dark louvered mechanical grilles on the westernmost two 3rd-floor bays
  for (const bayIdx of [0, 1]) {
    const t = ((bayIdx + 0.5) / bays) * 0.82;
    const lx = x0 + dx * t;
    const lz = z0 + dz * t;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.35, 3.6), louverMat);
    grille.position.set(lx + nx * 0.22, baseY + 9.35, lz + nz * 0.22);
    grille.rotation.y = angle;
    rg.add(grille);
  }

  // 4. NW Loading Dock: raised concrete platform, dark double service doors & RAND HALL lintel
  const dockX = 116.2;
  const dockZ = -364.9;
  const dockY = getHeight(dockX, dockZ);

  const dockPad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 2.4), concreteMat);
  dockPad.position.set(dockX, dockY - 0.5, dockZ - 0.55);
  dockPad.receiveShadow = true;
  dockPad.castShadow = true;
  rg.add(dockPad);

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.1, 0.26), darkDoorMat);
  doorPanel.position.set(dockX, dockY + 2.15, dockZ + 0.45);
  rg.add(doorPanel);

  // Carved RAND HALL name lintel above loading dock
  const signTex = makeRandSignTexture();
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.68),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.78 })
  );
  signMesh.position.set(dockX, dockY + 4.1, dockZ + 0.30);
  signMesh.rotation.y = Math.PI; // face north (-z)
  rg.add(signMesh);

  // Concrete loading apron connecting dock to University Ave south curb (sunk into slope)
  const apron = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.5, 9.5), concreteMat);
  apron.position.set(118.2, dockY - 0.72, -369.5);
  apron.receiveShadow = true;
  rg.add(apron);

  // 5. Dark green commercial dumpster just east of the loading dock (x = 121.4, z = -365.6)
  const dY = getHeight(121.4, -365.6);
  const dumpMat = new THREE.MeshStandardMaterial({ color: '#2b3a31', roughness: 0.72, metalness: 0.2 });
  const dumpBody = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.35, 1.35), dumpMat);
  dumpBody.position.set(121.4, dY + 0.67, -365.6);
  dumpBody.rotation.y = 0.06;
  dumpBody.castShadow = true;
  rg.add(dumpBody);
  const dumpLid = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.16, 1.44), darkDoorMat);
  dumpLid.position.set(121.4, dY + 1.40, -365.6);
  dumpLid.rotation.set(-0.12, 0.06, 0);
  rg.add(dumpLid);

  group.add(rg);
}

function addStreetscapeAndFoliage(group, getHeight, sampleSurface, glowMats) {
  const sg = new THREE.Group();
  sg.name = 'streetscapeSV099';

  const concreteMat = new THREE.MeshStandardMaterial({ color: '#c4c2ba', roughness: 0.88 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#b5b3aa', roughness: 0.85 });
  const paintWhiteMat = new THREE.MeshStandardMaterial({
    color: '#f0efe9',
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#5b4b3f', roughness: 0.72, metalness: 0.45 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#22262b', roughness: 0.42, metalness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5c4b3b', roughness: 0.9 });

  // 1. Pedestrian Zebra Crosswalk across University Ave (x ~ 108.5, z ~ -375.2..-381.1) raised onto road surface
  for (let i = 0; i < 6; i++) {
    const cz = -375.2 - i * 1.18;
    const cx = 108.6 - i * 0.08;
    const cy = sampleSurface(cx, cz);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.03, 0.54), paintWhiteMat);
    bar.position.set(cx, cy + 0.01, cz);
    bar.receiveShadow = true;
    sg.add(bar);
  }

  // ADA Tactile warning pads meeting the raised north & south crosswalk ends
  const tactileMat = new THREE.MeshStandardMaterial({
    color: '#8f9398',
    roughness: 0.8,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  for (const [tx, tz] of [[108.1, -382.3], [109.1, -374.2]]) {
    const ty = sampleSurface(tx, tz);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.72), tactileMat);
    pad.position.set(tx, ty + 0.01, tz);
    sg.add(pad);
  }

  // 2. Cast-iron manhole covers lifted onto real road/walk surface
  for (const [mx, mz] of [[111.0, -378.1], [105.6, -382.9]]) {
    const my = sampleSurface(mx, mz);
    const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 16), ironMat);
    cover.position.set(mx, my + 0.01, mz);
    sg.add(cover);
  }

  // 3. White painted eastbound chevron/sharrow marking raised onto University Ave surface (x = 116.5, z = -376.8)
  const shY = sampleSurface(116.5, -376.8);
  for (const [ox, oz, rot] of [[0, -0.35, 0.55], [0, 0.35, -0.55]]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.03, 0.24), paintWhiteMat);
    arm.position.set(116.5 + ox, shY + 0.01, -376.8 + oz);
    arm.rotation.y = rot;
    sg.add(arm);
  }

  // 4. North Concrete Sidewalk & Curb strictly outside University Ave's 4.0m north half-width
  const northWalkPts = [
    [72, -380.8], [84, -381.6], [96, -382.5], [108, -383.4],
    [118, -384.4], [128, -385.0], [138, -384.9], [148, -383.6],
  ];
  for (let i = 0; i < northWalkPts.length - 1; i++) {
    const [ax, az] = northWalkPts[i];
    const [bx, bz] = northWalkPts[i + 1];
    const segLen = Math.hypot(bx - ax, bz - az);
    const midX = (ax + bx) * 0.5;
    const midZ = (az + bz) * 0.5;
    const midY = Math.max(sampleSurface(midX, midZ), sampleSurface(midX, midZ + 1.1));
    const segAng = Math.atan2(bx - ax, bz - az);

    const walk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.42, segLen + 0.2), concreteMat);
    walk.position.set(midX, midY - 0.10, midZ);
    walk.rotation.y = segAng;
    walk.receiveShadow = true;
    sg.add(walk);

    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, segLen + 0.2), curbMat);
    curb.position.set(midX, midY - 0.10, midZ + 1.05);
    curb.rotation.y = segAng;
    sg.add(curb);
  }

  // Short concrete connector path turning NE behind The Foundry's SE corner
  const connY = sampleSurface(119.5, -386.8);
  const connPath = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.36, 6.2), concreteMat);
  connPath.position.set(119.5, connY - 0.08, -386.6);
  connPath.rotation.y = 0.55;
  connPath.receiveShadow = true;
  sg.add(connPath);

  // Storm drain grate at north curb line (x = 121.0, z = -383.25) lifted onto road surface
  const grateY = sampleSurface(121.0, -383.25);
  const grate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.03, 0.55), darkMetalMat);
  grate.position.set(121.0, grateY + 0.01, -383.25);
  sg.add(grate);

  // 5. Modern Black Rectangular Campus Streetlight Pole at Rand Hall hedge corner (x = 124.2, z = -374.6)
  const lampY = getHeight(124.2, -374.6);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 8.2, 0.22), darkMetalMat);
  pole.position.set(124.2, lampY + 4.1, -374.6);
  pole.castShadow = true;
  sg.add(pole);
  const poleBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.45, 0.46), darkMetalMat);
  poleBase.position.set(124.2, lampY + 0.22, -374.6);
  sg.add(poleBase);
  const headArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 1.05), darkMetalMat);
  headArm.position.set(124.2, lampY + 8.15, -375.15);
  sg.add(headArm);
  const lampLens = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.08, 0.65),
    glowMats.streetLensMat
  );
  lampLens.position.set(124.2, lampY + 8.05, -375.35);
  sg.add(lampLens);
  const streetHalo = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 10, 8),
    glowMats.warmHaloMat
  );
  streetHalo.position.set(124.2, lampY + 7.95, -375.35);
  streetHalo.scale.set(1.2, 0.72, 1.2);
  streetHalo.castShadow = false;
  streetHalo.receiveShadow = false;
  sg.add(streetHalo);

  // 6. Red-and-Yellow Fire Hydrant on north grass verge (x = 126.5, z = -384.9)
  const hyY = getHeight(126.5, -384.9);
  const hydRed = new THREE.MeshStandardMaterial({ color: '#b92b24', roughness: 0.45, metalness: 0.25 });
  const hydYel = new THREE.MeshStandardMaterial({ color: '#e2b926', roughness: 0.42, metalness: 0.25 });
  const hydBody = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.78, 10), hydRed);
  hydBody.position.set(126.5, hyY + 0.39, -384.9);
  hydBody.castShadow = true;
  sg.add(hydBody);
  const hydTop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), hydYel);
  hydTop.position.set(126.5, hyY + 0.80, -384.9);
  sg.add(hydTop);
  const hydNoz = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), hydYel);
  hydNoz.rotation.z = Math.PI / 2;
  hydNoz.position.set(126.5, hyY + 0.56, -384.9);
  sg.add(hydNoz);

  // 7. Wooden Split-Rail Fence bordering Fall Creek Gorge behind north lawn (x = 118..146, z ~ -389.5)
  const fencePts = [
    [118, -389.5], [122.5, -390.0], [127, -390.2], [131.5, -390.0],
    [136, -389.6], [140.5, -389.0], [145, -388.3],
  ];
  for (let i = 0; i < fencePts.length; i++) {
    const [fx, fz] = fencePts[i];
    const fy = getHeight(fx, fz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.14), woodMat);
    post.position.set(fx, fy + 0.45, fz);
    post.castShadow = true;
    sg.add(post);
    if (i < fencePts.length - 1) {
      const [nx2, nz2] = fencePts[i + 1];
      const ny2 = getHeight(nx2, nz2);
      const rLen = Math.hypot(nx2 - fx, nz2 - fz);
      const rAng = Math.atan2(nx2 - fx, nz2 - fz);
      for (const rh of [0.42, 0.88]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, rLen + 0.1), woodMat);
        rail.position.set((fx + nx2) * 0.5, (fy + ny2) * 0.5 + rh, (fz + nz2) * 0.5);
        rail.rotation.y = rAng;
        sg.add(rail);
      }
    }
  }

  // 8. Lush Foundation Hedges & Shrubs (Rand Hall north lawn + Foundry south base)
  const shrubMat1 = new THREE.MeshStandardMaterial({ color: '#3b6a2c', roughness: 0.88 });
  const shrubMat2 = new THREE.MeshStandardMaterial({ color: '#4b7e34', roughness: 0.86 });
  const coniferMat = new THREE.MeshStandardMaterial({ color: '#274d27', roughness: 0.85 });

  // Rand Hall north hedge bed curb + dense multi-mound hedge row (x = 125..147, z = -367..-373)
  const hedgeCurbY = getHeight(136, -374.2);
  const hedgeCurb = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.35, 0.28), curbMat);
  hedgeCurb.position.set(136.0, hedgeCurbY + 0.06, -374.0);
  hedgeCurb.rotation.y = 0.04;
  sg.add(hedgeCurb);

  for (let hx = 125.5; hx <= 146.5; hx += 2.1) {
    const hz = -370.5 - ((hx - 125.5) * 0.06);
    const hy = getHeight(hx, hz);
    const r = 1.25 + ((Math.round(hx * 10) % 5) * 0.12);
    const mound = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      (Math.round(hx) % 2 === 0) ? shrubMat1 : shrubMat2
    );
    mound.scale.set(1.25, 0.88, 1.35);
    mound.position.set(hx, hy + r * 0.55, hz);
    mound.castShadow = true;
    mound.receiveShadow = true;
    sg.add(mound);
  }
  // Conical evergreen conifers near east end of Rand Hall hedge
  for (const [ex, ez, eh] of [[148.5, -369.5, 4.2], [151.2, -369.8, 3.6]]) {
    const ey = getHeight(ex, ez);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.35, eh, 9), coniferMat);
    cone.position.set(ex, ey + eh * 0.45, ez);
    cone.castShadow = true;
    sg.add(cone);
  }

  // Bushy green shrubs along The Foundry's south base
  const foundryShrubs = [
    [104.2, -384.6, 1.35], [102.3, -384.5, 1.2], [100.6, -384.4, 1.0],
    [87.5, -383.9, 1.1], [85.6, -383.8, 1.0], [74.0, -383.3, 1.15],
  ];
  for (const [sx, sz, sr] of foundryShrubs) {
    const sy = getHeight(sx, sz);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(sr, 1), shrubMat2);
    bush.scale.set(1.15, 0.82, 0.95);
    bush.position.set(sx, sy + sr * 0.48, sz);
    bush.castShadow = true;
    sg.add(bush);
  }

  // 9. Mature Deciduous Trees framing Fall Creek Gorge north & east of The Foundry
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3c2e', roughness: 0.92 });
  const canopyMats = [
    new THREE.MeshStandardMaterial({ color: '#336527', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#41772f', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#2b5822', roughness: 0.86 }),
  ];
  const gorgeTrees = [
    [122.0, -393.5, 11.5, 4.2],
    [128.5, -395.0, 13.0, 4.8],
    [135.5, -393.8, 12.0, 4.5],
    [143.0, -392.5, 10.5, 4.0],
    [116.5, -402.0, 14.0, 5.0],
    [104.0, -402.5, 13.5, 4.8],
    [92.0, -401.5, 12.5, 4.5],
  ];
  gorgeTrees.forEach(([tx, tz, th, cr], idx) => {
    const ty = getHeight(tx, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, th * 0.58 + 2.0, 8), trunkMat);
    trunk.position.set(tx, ty + th * 0.29 - 1.0, tz);
    trunk.castShadow = true;
    sg.add(trunk);

    const cMat = canopyMats[idx % canopyMats.length];
    const mainCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), cMat);
    mainCrown.scale.set(1.15, 0.92, 1.1);
    mainCrown.position.set(tx, ty + th * 0.72, tz);
    mainCrown.castShadow = true;
    sg.add(mainCrown);

    const subCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(cr * 0.72, 1), canopyMats[(idx + 1) % canopyMats.length]);
    subCrown.position.set(tx + cr * 0.45, ty + th * 0.62, tz + cr * 0.32);
    sg.add(subCrown);
  });

  group.add(sg);
}

export function buildSector(ctx) {
  const { scene, getHeight } = ctx;
  const sampleSurface = makeSurfaceSampler(getHeight, SV099_RIBBONS);
  const group = new THREE.Group();
  group.name = 'sector_sv_099';

  const soffitGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: '#ffe7b8',
    emissiveIntensity: 0.3,
    roughness: 0.25,
  });
  const streetLensMat = new THREE.MeshStandardMaterial({
    color: '#fff8e2',
    emissive: '#ffdf9e',
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffe0a8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowMats = { soffitGlowMat, streetLensMat, warmHaloMat };

  // Hide CampusBuilder's solid Milstein Hall extrusion that blocks University Avenue
  hideGenericMilsteinHall(scene);

  // Build authentic 3D architecture & streetscape for Point 099
  addMilsteinHall(group, getHeight, sampleSurface, glowMats);
  addTheFoundryDetails(group, getHeight);
  addRandHallNorthDetails(group, getHeight);
  addStreetscapeAndFoliage(group, getHeight, sampleSurface, glowMats);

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
        soffitGlowMat.emissiveIntensity += (glowTarget - soffitGlowMat.emissiveIntensity) * blend;
        streetLensMat.emissiveIntensity += (glowTarget - streetLensMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
