import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Snee Hall': {
    wallColor: '#c7b58e',
    trimColor: '#b3a078',
    roofColor: '#7a7262',
    windowStyle: 'modern_curtain',
    stories: 4,
    roofStyle: 'flat_parapet',
  },
  'Schwartz Center for the Performing Arts': {
    wallColor: '#cfc9be',
    trimColor: '#667a73',
    roofColor: '#6d6962',
  },
  'Myron Taylor Hall': {
    wallColor: '#9b9282',
    trimColor: '#d4ccb8',
    roofColor: '#565c64',
  },
};

function makeLlenrocStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6f695e';
  ctx.fillRect(0, 0, 512, 256);

  const tones = ['#7e786c', '#6a655c', '#8c8170', '#5e5b54', '#948672', '#736d61', '#656058'];
  let seed = 77;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let y = 0;
  let row = 0;
  while (y < 256) {
    const h = 14 + Math.floor(rand() * 12);
    let x = (row % 2) * -28;
    while (x < 512) {
      const w = 34 + Math.floor(rand() * 54);
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
      ctx.fillRect(x + 2, y + 2, w - 3, h - 3);
      ctx.fillStyle = 'rgba(255,248,235,0.10)';
      ctx.fillRect(x + 2, y + 2, w - 3, 2);
      ctx.fillStyle = 'rgba(20,18,15,0.22)';
      ctx.fillRect(x + 2, y + h - 3, w - 3, 2);
      x += w;
    }
    y += h;
    row++;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBridgeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#56595f';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle asphalt grain
  let s = 1337;
  for (let i = 0; i < 4500; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const x = s % 256;
    s = (s * 1664525 + 1013904223) >>> 0;
    const y = s % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle wheel tracks
  ctx.fillStyle = 'rgba(30,32,36,0.14)';
  ctx.fillRect(46, 0, 44, 512);
  ctx.fillRect(166, 0, 44, 512);

  // Double yellow centerline (College Ave)
  ctx.fillStyle = '#e0aa2b';
  ctx.fillRect(121, 0, 5, 512);
  ctx.fillRect(130, 0, 5, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8c4ba';
  ctx.fillRect(0, 0, 128, 256);

  for (let y = 0; y < 256; y += 64) {
    ctx.fillStyle = 'rgba(70,68,62,0.32)';
    ctx.fillRect(0, y, 128, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, y + 2, 128, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpeedLimit25Texture() {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2f2ee';
  ctx.fillRect(0, 0, 192, 256);
  ctx.strokeStyle = '#1c1d20';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 176, 240);

  ctx.fillStyle = '#1c1d20';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 26px sans-serif';
  ctx.fillText('CAMPUS', 96, 46);
  ctx.fillText('SPEED', 96, 78);
  ctx.fillText('LIMIT', 96, 110);
  ctx.font = '800 96px sans-serif';
  ctx.fillText('25', 96, 186);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePedSignTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9e028';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#1d1e20';
  ctx.lineWidth = 7;
  ctx.strokeRect(6, 6, 116, 116);
  // Simple pedestrian silhouette
  ctx.fillStyle = '#1d1e20';
  ctx.beginPath();
  ctx.arc(64, 34, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(58, 46, 12, 34);
  ctx.fillRect(46, 80, 10, 26);
  ctx.fillRect(70, 80, 10, 26);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addCornellBridgeLantern(parent, x, baseY, z, nightLights, withSpeedSign = false, signYaw = 0) {
  const lamp = new THREE.Group();
  lamp.position.set(x, baseY, z);

  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#3b302a', roughness: 0.55, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: '#ffcf78',
    emissiveIntensity: 0.25,
    roughness: 0.2,
    metalness: 0.05,
  });

  // Pedestal base bolted to parapet coping
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.42), bronzeMat);
  basePlate.position.y = 0.045;
  basePlate.castShadow = true;
  lamp.add(basePlate);

  const baseFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.45, 8), bronzeMat);
  baseFlare.position.y = 0.31;
  baseFlare.castShadow = true;
  lamp.add(baseFlare);

  // Fluted cast-iron shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 2.35, 8), bronzeMat);
  shaft.position.y = 1.68;
  shaft.castShadow = true;
  lamp.add(shaft);

  // Collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.18, 8), bronzeMat);
  collar.position.y = 2.92;
  lamp.add(collar);

  // Hexagonal glass lantern
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.52, 6), glassMat);
  lanternGlass.position.y = 3.25;
  lamp.add(lanternGlass);

  // Lantern cap & finial
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.26, 6), bronzeMat);
  cap.position.y = 3.63;
  cap.castShadow = true;
  lamp.add(cap);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.04, 0.18, 6), bronzeMat);
  finial.position.y = 3.82;
  lamp.add(finial);

  if (Array.isArray(nightLights)) {
    nightLights.push(glassMat);
  }

  if (withSpeedSign) {
    const signTex = makeSpeedLimit25Texture();
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 });
    const backMat = new THREE.MeshStandardMaterial({ color: '#b5b8bc', roughness: 0.6, metalness: 0.3 });
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.82, 0.03),
      [backMat, backMat, backMat, backMat, signMat, backMat]
    );
    sign.position.set(0, 1.55, 0.12);
    sign.rotation.y = signYaw;
    sign.castShadow = true;
    lamp.add(sign);
  }

  parent.add(lamp);
}

function addDeciduousTree(parent, x, y, z, scale = 1.0, seed = 1) {
  const tree = new THREE.Group();
  // Sink trunk 2.4m into sloped gorge terrain so nothing ever floats
  tree.position.set(x, y, z);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3d30', roughness: 0.94 });
  const leafColors = ['#3c6b2d', '#497d34', '#335c26', '#568c3c', '#2e5423'];
  const leafColor = leafColors[Math.abs(seed) % leafColors.length];
  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.86, flatShading: true });

  const trunkH = 5.4 * scale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.36 * scale, trunkH + 2.6, 7), trunkMat);
  trunk.position.y = trunkH * 0.5 - 1.3;
  trunk.castShadow = true;
  tree.add(trunk);

  // Multi-lobe organic deciduous canopy
  const lobes = [
    [0, trunkH + 1.4 * scale, 0, 2.7 * scale, 2.2 * scale, 2.6 * scale],
    [1.3 * scale, trunkH + 0.6 * scale, 0.8 * scale, 2.0 * scale, 1.7 * scale, 2.0 * scale],
    [-1.4 * scale, trunkH + 0.8 * scale, -0.7 * scale, 2.1 * scale, 1.8 * scale, 1.9 * scale],
    [0.5 * scale, trunkH + 2.3 * scale, -0.9 * scale, 1.8 * scale, 1.6 * scale, 1.8 * scale],
  ];
  for (const [lx, ly, lz, sx, sy, sz] of lobes) {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), leafMat);
    crown.position.set(lx, ly, lz);
    crown.scale.set(sx, sy, sz);
    crown.castShadow = true;
    crown.receiveShadow = true;
    tree.add(crown);
  }

  parent.add(tree);
}

function addSlenderPine(parent, x, y, z, scale = 1.0) {
  const pine = new THREE.Group();
  pine.position.set(x, y, z);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#473629', roughness: 0.95 });
  const needleMat = new THREE.MeshStandardMaterial({ color: '#274a29', roughness: 0.88, flatShading: true });

  const h = 15.0 * scale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.32 * scale, h + 2.5, 7), trunkMat);
  trunk.position.y = h * 0.5 - 1.25;
  trunk.castShadow = true;
  pine.add(trunk);

  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const rad = (2.4 - t * 1.45) * scale;
    const tierH = (2.7 - t * 0.7) * scale;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, tierH, 7), needleMat);
    cone.position.y = (4.8 + i * 1.85) * scale;
    cone.castShadow = true;
    pine.add(cone);
  }

  parent.add(pine);
}

export function buildSector(ctx) {
  const { getHeight, nightLights } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_077_college_ave_bridge';

  // Bridge centerline follows exact OSM College Ave points over Cascadilla Gorge:
  // North approach (-57.6, 516) -> (-56.27, 525.46) -> (-53.57, 541.53) -> (-51.96, 550.43) -> (-50.02, 561.52) -> South (-49.6, 567)
  // Average bridge bearing: dx = +6.25, dz = +36.06 -> yaw = atan2(6.25, 36.06) = 0.1716 rad (~9.8 deg east of south)
  const bridgeCenterX = -53.35;
  const bridgeCenterZ = 541.8;
  const bridgeYaw = Math.atan2(561.52 - 525.46, -50.02 - (-56.27)); // not used directly; compute heading angle cleanly
  const dirX = -50.02 - (-56.27); // +6.25
  const dirZ = 561.52 - 525.46;   // +36.06
  const rotY = Math.atan2(dirX, dirZ); // +0.1716 rad: local +Z points south-southeast along College Ave

  // Sample north & south abutments to set unified level deck cleanly above raw campusBuilder bridge slabs
  const hN = getHeight(-56.27, 525.46);
  const hS = getHeight(-50.02, 561.52);
  const hEN = getHeight(-52.75, 519.14);
  const hES = getHeight(-45.41, 560.67);
  // campusBuilder places its highest bridge slab top at max(hEN, hES) + 0.5 + 0.4 = ~-14.35
  const deckY = Math.max(hN, hS, hEN, hES) + 1.02;

  const stoneTex = makeLlenrocStoneTexture();
  stoneTex.repeat.set(9, 1);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92 });

  const archStoneTex = makeLlenrocStoneTexture();
  archStoneTex.repeat.set(6, 3);
  const archStoneMat = new THREE.MeshStandardMaterial({ map: archStoneTex, roughness: 0.94, color: '#bcb6aa' });

  const copingMat = new THREE.MeshStandardMaterial({ color: '#6b6058', roughness: 0.88 });
  const asphaltTex = makeBridgeAsphaltTexture();
  asphaltTex.repeat.set(1, 5);
  const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.86 });

  const swTex = makeSidewalkTexture();
  swTex.repeat.set(1, 14);
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.84 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#9e9b94', roughness: 0.88 });

  const bridge = new THREE.Group();
  bridge.position.set(bridgeCenterX, deckY, bridgeCenterZ);
  bridge.rotation.y = rotY;
  group.add(bridge);

  const bridgeLen = 43.0; // spans z = -21.5 to +21.5 in bridge-local coords (~520.5 to 563.1)
  const roadW = 8.4;
  const swW = 2.35;
  const totalDeckW = roadW + swW * 2; // 13.1m

  // 1. Unified asphalt bridge roadway with double-yellow centerline
  const roadDeck = new THREE.Mesh(new THREE.BoxGeometry(roadW, 0.36, bridgeLen), asphaltMat);
  roadDeck.position.set(0, -0.18, 0);
  roadDeck.receiveShadow = true;
  bridge.add(roadDeck);

  // North & south gently sloped asphalt transition aprons into terrain road
  for (const sign of [-1, 1]) {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(roadW, 0.24, 5.2), asphaltMat);
    apron.position.set(0, -0.30, sign * (bridgeLen * 0.5 + 2.2));
    apron.rotation.x = sign * 0.085;
    apron.receiveShadow = true;
    bridge.add(apron);
  }

  // 2. Raised concrete sidewalks & curbs on BOTH sides (east: +X, west: -X in bridge-local since +Z is South -> +X is West! Wait:
  // Check right-handed coords: local +Z = South (+z), local +Y = Up (+y) => local +X = (Y x Z) = East (+x)?
  // Wait: in Three.js, +X cross +Y = +Z => +Y cross +Z = +X. If +Z is South (0,0,1), +Y is Up (0,1,0), then +Y x +Z = (+1, 0, 0) = East!
  // Let's verify: rotY = +0.1716 rotates local +Z to (sin(0.1716), 0, cos(0.1716)) = (+0.17, 0, +0.985) = SSE.
  // And local +X rotates to (cos(0.1716), 0, -sin(0.1716)) = (+0.985, 0, -0.17) = ENE (East side, Snee Hall side!).
  // So local +X = East (Snee Hall / upstream Cascadilla), local -X = West (Myron Taylor / Schwartz / downstream Cascadilla)!
  for (const side of [-1, 1]) {
    const swX = side * (roadW * 0.5 + swW * 0.5);
    const sw = new THREE.Mesh(new THREE.BoxGeometry(swW, 0.52, bridgeLen + 1.0), sidewalkMat);
    sw.position.set(swX, -0.10, 0);
    sw.receiveShadow = true;
    sw.castShadow = true;
    bridge.add(sw);

    // Concrete curb along road edge
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, bridgeLen + 1.0), curbMat);
    curb.position.set(side * (roadW * 0.5 + 0.11), 0.08, 0);
    curb.receiveShadow = true;
    bridge.add(curb);

    // 3. Llenroc coursed-stone parapet wall (~1.02m above sidewalk)
    const wallX = side * (roadW * 0.5 + swW - 0.28);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.06, bridgeLen + 0.6), stoneMat);
    parapet.position.set(wallX, 0.16 + 0.53, 0);
    parapet.castShadow = true;
    parapet.receiveShadow = true;
    bridge.add(parapet);

    // Segmented overhanging chiseled coping stones along the entire parapet
    const numCaps = 18;
    const capLen = (bridgeLen + 0.8) / numCaps;
    for (let i = 0; i < numCaps; i++) {
      const cz = -(bridgeLen + 0.8) * 0.5 + (i + 0.5) * capLen;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.18, capLen - 0.04), copingMat);
      cap.position.set(wallX, 0.16 + 1.06 + 0.09, cz);
      cap.castShadow = true;
      cap.receiveShadow = true;
      bridge.add(cap);
    }

    // Flared curved-wing stone end-walls at north and south bridgeheads (as seen in sv_000, sv_060, sv_180, sv_240)
    for (const endSign of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.02, 3.8), stoneMat);
      wing.position.set(wallX + side * 0.85, 0.16 + 0.48, endSign * (bridgeLen * 0.5 + 1.6));
      wing.rotation.y = side * endSign * 0.48;
      wing.castShadow = true;
      wing.receiveShadow = true;
      bridge.add(wing);

      const wingCap = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.18, 3.9), copingMat);
      wingCap.position.set(wallX + side * 0.85, 0.16 + 1.06, endSign * (bridgeLen * 0.5 + 1.6));
      wingCap.rotation.y = side * endSign * 0.48;
      wingCap.castShadow = true;
      bridge.add(wingCap);
    }

    // 4. Stone masonry bridge spandrel & arch piers below deck (sunk deep into gorge walls so nothing floats)
    const spandrelH = 7.2;
    const pierN = new THREE.Mesh(new THREE.BoxGeometry(1.1, spandrelH, 13.5), archStoneMat);
    pierN.position.set(wallX, -0.35 - spandrelH * 0.5, -bridgeLen * 0.5 + 6.5);
    pierN.castShadow = true;
    bridge.add(pierN);

    const pierS = new THREE.Mesh(new THREE.BoxGeometry(1.1, spandrelH, 13.5), archStoneMat);
    pierS.position.set(wallX, -0.35 - spandrelH * 0.5, bridgeLen * 0.5 - 6.5);
    pierS.castShadow = true;
    bridge.add(pierS);

    // Upper stone spandrel fascia across the central arch span
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.55, 17.5), archStoneMat);
    fascia.position.set(wallX, -1.05, 0);
    fascia.castShadow = true;
    bridge.add(fascia);
  }

  // Stone abutments beneath north and south approaches
  for (const endSign of [-1, 1]) {
    const abut = new THREE.Mesh(new THREE.BoxGeometry(totalDeckW - 0.6, 7.0, 9.5), archStoneMat);
    abut.position.set(0, -3.85, endSign * (bridgeLen * 0.5 - 4.5));
    bridge.add(abut);
  }

  // 5. Four authentic Cornell bronze lantern posts mounted ON TOP of the stone parapet coping
  const copingTopY = 0.16 + 1.06 + 0.18;
  const eastWallX = roadW * 0.5 + swW - 0.28;
  const westWallX = -(roadW * 0.5 + swW - 0.28);

  // NE parapet lantern with "CAMPUS SPEED LIMIT 25" sign facing south (toward oncoming northbound traffic from Collegetown, seen in sv_000 & sv_060)
  addCornellBridgeLantern(bridge, eastWallX, copingTopY, -15.2, nightLights, true, 0);
  // SE parapet lantern (seen in sv_120 & sv_180)
  addCornellBridgeLantern(bridge, eastWallX, copingTopY, 15.8, nightLights, false);
  // NW parapet lantern (seen in sv_300)
  addCornellBridgeLantern(bridge, westWallX, copingTopY, -9.0, nightLights, false);
  // SW parapet lantern (seen in sv_180 & sv_240)
  addCornellBridgeLantern(bridge, westWallX, copingTopY, 15.2, nightLights, false);

  // Storm drain grates along west & east curbs (visible in sv_000 & sv_300)
  const grateMat = new THREE.MeshStandardMaterial({ color: '#3b3732', roughness: 0.75, metalness: 0.5 });
  for (const gz of [-13.5, 11.5]) {
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.85), grateMat);
    grate.position.set(-roadW * 0.5 + 0.35, 0.02, gz);
    bridge.add(grate);
  }

  // 6. North bridgehead crosswalk at Hollister Drive intersection (z ~ 515.5) & pedestrian crossing sign
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.78 });
  const cwX = -57.6;
  const cwZ = 515.5;
  const cwY = getHeight(cwX, cwZ) + 0.26;
  const cwGroup = new THREE.Group();
  cwGroup.position.set(cwX, cwY, cwZ);
  cwGroup.rotation.y = rotY;
  for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 2.4), stripeMat);
    stripe.position.set(i * 1.12, 0, 0);
    cwGroup.add(stripe);
  }
  group.add(cwGroup);

  // Yellow pedestrian crossing sign on NE corner (grouped & pole sunk 1.0m into DEM)
  {
    const sx = -51.4;
    const sz = 510.5;
    const sy = getHeight(sx, sz);
    const pedSignGroup = new THREE.Group();
    pedSignGroup.position.set(sx, sy, sz);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#5b5e63', roughness: 0.6, metalness: 0.5 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.8, 6), poleMat);
    pole.position.set(0, 0.9, 0); // sunk 1.0m into DEM, top at +2.8m
    pole.castShadow = true;
    pedSignGroup.add(pole);
    const pedTex = makePedSignTexture();
    const pedMat = new THREE.MeshStandardMaterial({ map: pedTex, roughness: 0.45 });
    const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.04), pedMat);
    diamond.position.set(0, 2.75, 0);
    diamond.rotation.z = Math.PI / 4;
    diamond.castShadow = true;
    pedSignGroup.add(diamond);
    group.add(pedSignGroup);
  }

  // 7. Southeast bridgehead mulched flowerbed with red flowers (shifted onto SE verge/lawn, clear of College Ave)
  {
    const fx = -40.2;
    const fz = 564.4;
    const fy = getHeight(fx, fz);
    const mulchMat = new THREE.MeshStandardMaterial({ color: '#47362b', roughness: 0.96 });
    const flowerMat = new THREE.MeshStandardMaterial({ color: '#c9382b', roughness: 0.80 });
    const shrubMat = new THREE.MeshStandardMaterial({ color: '#3b6b2d', roughness: 0.88 });

    const bed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 4.4), mulchMat);
    bed.position.set(fx, fy - 0.52, fz); // sunk 1.22m into slope
    bed.rotation.y = rotY;
    bed.receiveShadow = true;
    group.add(bed);

    for (let i = 0; i < 6; i++) {
      const flx = fx + (i % 2 === 0 ? -0.5 : 0.6);
      const flz = fz - 1.4 + i * 0.55;
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), i % 2 === 0 ? flowerMat : shrubMat);
      fl.position.set(flx, fy + 0.24, flz);
      fl.scale.set(1.2, 0.7, 1.1);
      group.add(fl);
    }
  }

  // 8. Dense Cascadilla Gorge Deciduous Canopy & Signature Pines framing BOTH sides of College Ave Bridge
  // All placed strictly outside the bridge deck (>8.2m from bridge centerline) and trunks sunk 2.4m into gorge slopes.
  const eastGorgeTrees = [
    [-42.0, 524.0, 1.05, 1],
    [-39.5, 531.5, 1.25, 2],
    [-37.0, 539.0, 1.35, 3],
    [-36.0, 547.5, 1.30, 4],
    [-35.0, 555.5, 1.25, 5],
    [-32.5, 562.0, 1.15, 6],
    [-29.0, 530.0, 1.40, 7],
    [-26.5, 541.0, 1.45, 8],
    [-25.0, 552.0, 1.35, 9],
    [-41.5, 558.0, 0.95, 10],
  ];
  for (const [tx, tz, sc, sd] of eastGorgeTrees) {
    addDeciduousTree(group, tx, getHeight(tx, tz), tz, sc, sd);
  }

  const westGorgeTrees = [
    [-68.0, 522.0, 1.20, 11],
    [-67.5, 531.0, 1.25, 12],
    [-67.0, 540.0, 1.20, 13],
    [-65.5, 549.5, 1.25, 14],
    [-64.5, 558.5, 1.18, 15],
    [-75.5, 528.0, 1.35, 16],
    [-76.0, 538.0, 1.30, 17],
    [-77.2, 556.8, 1.32, 18],
    [-73.0, 563.5, 1.22, 19],
    [-82.0, 545.0, 1.35, 20],
  ];
  for (const [tx, tz, sc, sd] of westGorgeTrees) {
    addDeciduousTree(group, tx, getHeight(tx, tz), tz, sc, sd);
  }

  // Signature tall slender white pine rising above west Cascadilla Gorge canopy (prominent in sv_240 & sv_300!)
  addSlenderPine(group, -80.5, getHeight(-80.5, 547.5), 547.5, 1.15);

  // Ornamental weeping dark-foliage tree at Snee Hall's SW corner lawn (>4.5m north of Hollister Dr)
  {
    const wx = -46.0;
    const wz = 509.4;
    const wy = getHeight(wx, wz);
    const wTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.24, 3.8, 6),
      new THREE.MeshStandardMaterial({ color: '#3b2e28', roughness: 0.94 })
    );
    wTrunk.position.set(wx, wy + 0.4, wz);
    group.add(wTrunk);
    const wCanopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.85, 1),
      new THREE.MeshStandardMaterial({ color: '#3e3533', roughness: 0.9, flatShading: true })
    );
    wCanopy.position.set(wx, wy + 2.3, wz);
    wCanopy.scale.set(1.05, 1.35, 1.05);
    wCanopy.castShadow = true;
    group.add(wCanopy);
  }

  // 9. Dark-blue/slate sedan turning at Hollister Dr / College Ave NE approach (4-wheel DEM slope seating)
  {
    const cx = -49.2;
    const cz = 514.8;
    const yaw = Math.PI * 0.52;
    const halfTrack = 0.88;
    const halfBase = 1.35;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const wheelY = (lx, lz) => getHeight(cx + lx * cosY + lz * sinY, cz - lx * sinY + lz * cosY);
    const fl = wheelY(-halfTrack, halfBase);
    const fr = wheelY(halfTrack, halfBase);
    const rl = wheelY(-halfTrack, -halfBase);
    const rr = wheelY(halfTrack, -halfBase);
    const car = new THREE.Group();
    car.position.set(cx, (fl + fr + rl + rr) * 0.25 + 0.28, cz);
    car.rotation.order = 'YXZ';
    car.rotation.y = yaw;
    car.rotation.x = -Math.atan((fl + fr - rl - rr) / (4 * halfBase));
    car.rotation.z = Math.atan((fr + rr - fl - rl) / (4 * halfTrack));
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.35, metalness: 0.5 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.15, metalness: 0.7 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.85 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 4.3), bodyMat);
    chassis.position.y = 0.62;
    chassis.castShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.58, 2.25), glassMat);
    cabin.position.set(0, 1.18, -0.15);
    cabin.castShadow = true;
    car.add(cabin);

    for (const wx of [-0.88, 0.88]) {
      for (const wz of [-1.35, 1.35]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10), wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.32, wz);
        car.add(wheel);
      }
    }
    group.add(car);
  }

  return { group };
}
