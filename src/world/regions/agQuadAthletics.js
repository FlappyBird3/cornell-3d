import * as THREE from 'three';

function createSignMaterial(ctx, text, bg, fg, w = 512, h = 128, emissiveIntensity = 0.35) {
  let tex = null;
  if (ctx && typeof ctx.makeSignTexture === 'function') {
    tex = ctx.makeSignTexture(text, bg, fg, w, h);
  }
  if (tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({
    map: tex || null,
    color: tex ? 0xffffff : bg,
    emissive: new THREE.Color(tex ? 0xffffff : fg),
    emissiveMap: tex || null,
    emissiveIntensity,
    roughness: 0.45,
    metalness: 0.05,
  });
}

function placeMesh(parent, geometry, material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (shadow) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  parent.add(mesh);
  return mesh;
}

function makeMasonryTexture(baseHex, seamHex, courseH = 16, jointW = 32, jitter = 10) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 128, 128);
  const baseCol = new THREE.Color(baseHex);
  const r0 = Math.round(baseCol.r * 255);
  const g0 = Math.round(baseCol.g * 255);
  const b0 = Math.round(baseCol.b * 255);
  let seed = 17;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let row = 0; row * courseH < 128; row++) {
    const y = row * courseH;
    const offset = (row % 2) * (jointW * 0.5);
    for (let x = -jointW; x < 128 + jointW; x += jointW) {
      const d = Math.round((rand() - 0.5) * jitter * 2);
      const cr = Math.max(0, Math.min(255, r0 + d));
      const cg = Math.max(0, Math.min(255, g0 + d));
      const cb = Math.max(0, Math.min(255, b0 + d));
      g.fillStyle = `rgb(${cr},${cg},${cb})`;
      g.fillRect(x + offset + 1, y + 1, jointW - 2, courseH - 2);
    }
    g.fillStyle = seamHex;
    g.fillRect(0, y, 128, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function makeMullionWindowTexture(topHex = '#6d8fae', botHex = '#233648', frameHex = '#dcd5c7', cols = 2, rows = 2, arched = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = frameHex;
  g.fillRect(0, 0, 128, 128);
  g.save();
  if (arched) {
    g.beginPath();
    g.arc(64, 42, 54, Math.PI, 0);
    g.lineTo(118, 122);
    g.lineTo(10, 122);
    g.closePath();
    g.clip();
  }
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.62, '#354e66');
  grad.addColorStop(1, botHex);
  g.fillStyle = grad;
  g.fillRect(6, 6, 116, 116);
  // Subtle diagonal sky reflection sheen
  g.fillStyle = 'rgba(225, 242, 255, 0.22)';
  g.beginPath();
  g.moveTo(16, 0);
  g.lineTo(54, 0);
  g.lineTo(22, 128);
  g.lineTo(0, 128);
  g.closePath();
  g.fill();
  // Crisp architectural mullions
  g.fillStyle = frameHex;
  for (let i = 1; i < cols; i++) {
    g.fillRect(Math.round((128 * i) / cols) - 2, 0, 4, 128);
  }
  for (let j = 1; j < rows; j++) {
    g.fillRect(0, Math.round((128 * j) / rows) - 2, 128, 4);
  }
  g.restore();
  g.strokeStyle = frameHex;
  g.lineWidth = 7;
  g.strokeRect(3, 3, 122, 122);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWindowGrid(parent, mat, countX, countY, spanX, spanY, winW, winH, depth, x, y, z, rotY = 0, trimMat = null) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = rotY;
  const geo = new THREE.BoxGeometry(winW, winH, depth);
  const sillGeo = trimMat ? new THREE.BoxGeometry(winW + 0.36, 0.22, depth + 0.28) : null;
  const lintelGeo = trimMat ? new THREE.BoxGeometry(winW + 0.32, 0.24, depth + 0.2) : null;
  const stepX = countX > 1 ? spanX / (countX - 1) : 0;
  const stepY = countY > 1 ? spanY / (countY - 1) : 0;
  for (let ix = 0; ix < countX; ix++) {
    const ox = countX > 1 ? -spanX / 2 + ix * stepX : 0;
    for (let iy = 0; iy < countY; iy++) {
      const oy = countY > 1 ? -spanY / 2 + iy * stepY : 0;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(ox, oy, 0);
      holder.add(m);
      if (trimMat) {
        const sill = new THREE.Mesh(sillGeo, trimMat);
        sill.position.set(ox, oy - winH / 2 - 0.11, 0.08);
        holder.add(sill);
        const lintel = new THREE.Mesh(lintelGeo, trimMat);
        lintel.position.set(ox, oy + winH / 2 + 0.12, 0.05);
        holder.add(lintel);
      }
    }
  }
  parent.add(holder);
  return holder;
}

// Reusable grounded entrance stoop: stone steps + bronze/metal handrails + recessed double doors
function addEntranceStoop(parent, opts) {
  const {
    x = 0,
    y = 0,
    z = 0,
    rotY = 0,
    width = 6.4,
    steps = 3,
    stepRise = 0.24,
    stepRun = 0.55,
    doorW = 3.4,
    doorH = 2.8,
    stepMat,
    railMat,
    frameMat,
    glassMat,
    lampMat = null,
    centerRail = false,
  } = opts;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const topY = steps * stepRise;

  // Landing & stepped granite/limestone treads (extending +Z outward from wall at z=0)
  const stoopSink = 1.2;
  for (let i = 0; i < steps; i++) {
    const h = (steps - i) * stepRise + stoopSink; // sunk 1.2m into plinth/ground so no floating edge on slopes
    const d = 1.2 + i * stepRun;
    placeMesh(g, new THREE.BoxGeometry(width + i * 0.25, h, stepRun + 0.12), stepMat, 0, h / 2 - stoopSink, d - stepRun / 2);
  }
  // Landing slab right outside door
  placeMesh(g, new THREE.BoxGeometry(width + 0.2, topY + stoopSink, 1.3), stepMat, 0, (topY + stoopSink) / 2 - stoopSink, 0.6);

  // Metal / bronze handrails along left, right, and optional center
  const railXs = centerRail ? [-width / 2 + 0.25, 0, width / 2 - 0.25] : [-width / 2 + 0.25, width / 2 - 0.25];
  const runLen = steps * stepRun + 0.4;
  const slopeAngle = Math.atan2(topY, runLen);
  const railLen = Math.hypot(runLen, topY);
  const postGeo = new THREE.CylinderGeometry(0.045, 0.05, 0.96, 6);
  const barGeo = new THREE.CylinderGeometry(0.04, 0.04, railLen, 6);
  for (const rx of railXs) {
    placeMesh(g, postGeo, railMat, rx, topY + 0.48, 0.95, false);
    placeMesh(g, postGeo, railMat, rx, 0.48, 0.95 + runLen, false);
    const bar = placeMesh(g, barGeo, railMat, rx, topY * 0.5 + 0.96, 0.95 + runLen * 0.5, false);
    bar.rotation.x = Math.PI / 2 + slopeAngle;
  }

  // Recessed entrance surround + double glazed doors + transom
  if (frameMat && glassMat) {
    placeMesh(g, new THREE.BoxGeometry(doorW + 0.65, doorH + 0.75, 0.42), frameMat, 0, topY + (doorH + 0.75) / 2, 0.06);
    placeMesh(g, new THREE.BoxGeometry(doorW, doorH, 0.16), glassMat, 0, topY + doorH / 2 + 0.05, 0.24, false);
    // Center mullion & horizontal push-bar
    placeMesh(g, new THREE.BoxGeometry(0.14, doorH, 0.22), railMat, 0, topY + doorH / 2 + 0.05, 0.28, false);
    placeMesh(g, new THREE.BoxGeometry(doorW * 0.86, 0.1, 0.24), railMat, 0, topY + 1.05, 0.29, false);
    // Transom bar
    placeMesh(g, new THREE.BoxGeometry(doorW + 0.1, 0.14, 0.22), railMat, 0, topY + doorH - 0.48, 0.28, false);
  }
  if (lampMat) {
    for (const sx of [-doorW / 2 - 0.55, doorW / 2 + 0.55]) {
      placeMesh(g, new THREE.BoxGeometry(0.24, 0.52, 0.28), railMat, sx, topY + doorH - 0.4, 0.22, false);
      placeMesh(g, new THREE.BoxGeometry(0.18, 0.36, 0.22), lampMat, sx, topY + doorH - 0.4, 0.29, false);
    }
  }
  parent.add(g);
  return g;
}

// Grounded Cornell tubular U-loop bike rack on concrete pad
function addBikeRack(parent, x, y, z, rotY, slots, steelMat, padMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const len = slots * 0.75 + 0.5;
  placeMesh(g, new THREE.BoxGeometry(len, 0.6, 1.4), padMat, 0, -0.22, 0);
  const legGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.78, 6);
  const topGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.68, 6);
  for (let i = 0; i < slots; i++) {
    const ox = -((slots - 1) * 0.75) / 2 + i * 0.75;
    placeMesh(g, legGeo, steelMat, ox, 0.44, -0.32, false);
    placeMesh(g, legGeo, steelMat, ox, 0.44, 0.32, false);
    const bar = placeMesh(g, topGeo, steelMat, ox, 0.82, 0, false);
    bar.rotation.x = Math.PI / 2;
  }
  parent.add(g);
  return g;
}

// Grounded Cornell slatted wood & cast-iron campus bench
function addBench(parent, x, y, z, rotY, woodMat, metalMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  placeMesh(g, new THREE.BoxGeometry(2.1, 0.1, 0.52), woodMat, 0, 0.48, 0);
  const back = placeMesh(g, new THREE.BoxGeometry(2.1, 0.42, 0.08), woodMat, 0, 0.78, -0.24);
  back.rotation.x = -0.18;
  for (const lx of [-0.82, 0.82]) {
    placeMesh(g, new THREE.BoxGeometry(0.1, 0.55, 0.5), metalMat, lx, 0.22, 0, false);
  }
  parent.add(g);
  return g;
}

// Grounded Indiana limestone planter with evergreen shrubs
function addPlanter(parent, x, y, z, w, d, stoneMat, soilMat, foliageMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  placeMesh(g, new THREE.BoxGeometry(w, 1.15, d), stoneMat, 0, 0.25, 0);
  placeMesh(g, new THREE.BoxGeometry(w + 0.18, 0.16, d + 0.18), stoneMat, 0, 0.86, 0);
  placeMesh(g, new THREE.BoxGeometry(w - 0.24, 0.12, d - 0.24), soilMat, 0, 0.84, 0, false);
  const count = Math.max(1, Math.round(w / 1.1));
  const shrubGeo = new THREE.DodecahedronGeometry(Math.min(w, d) * 0.38, 0);
  for (let i = 0; i < count; i++) {
    const ox = count > 1 ? (-w * 0.32) + (i / (count - 1)) * (w * 0.64) : 0;
    const s = placeMesh(g, shrubGeo, foliageMat, ox, 1.15 + (i % 2) * 0.08, 0);
    s.scale.set(1.0, 0.82, 0.95);
  }
  parent.add(g);
  return g;
}

export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'agQuadAthletics';
  const anchors = {};

  const getH = (x, z) => (ctx && typeof ctx.getHeight === 'function' ? ctx.getHeight(x, z) : 0);

  // Shared procedural textures (reused across all landmarks)
  const franzenBrickTex = makeMasonryTexture('#9c6248', 'rgba(55,34,24,0.35)', 10, 24, 10);
  const redBrickTex = makeMasonryTexture('#8f3b2e', 'rgba(55,28,22,0.35)', 10, 24, 11);
  const llenrocStoneTex = makeMasonryTexture('#b8ad98', 'rgba(50,46,38,0.36)', 16, 36, 13);
  const limestoneTex = makeMasonryTexture('#d8d0c2', 'rgba(85,78,68,0.22)', 20, 42, 7);
  const mullionWinTex = makeMullionWindowTexture('#6f93b5', '#203244', '#dfd8ca', 2, 2, false);
  const archedWinTex = makeMullionWindowTexture('#63829e', '#1c2b3a', '#cfc6b4', 3, 3, true);

  // Shared palette & architectural materials
  const mats = {
    carnelian: new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.55, metalness: 0.08 }),
    jetBlack: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.45, metalness: 0.35 }),
    crispWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.04 }),
    creamStone: new THREE.MeshStandardMaterial({ color: 0xe6dfd3, map: limestoneTex, roughness: 0.78, metalness: 0.02 }),
    limestone: new THREE.MeshStandardMaterial({ color: 0xd8d0c2, map: limestoneTex, roughness: 0.84, metalness: 0.02 }),
    warmStone: new THREE.MeshStandardMaterial({ color: 0xc2b7a3, map: llenrocStoneTex, roughness: 0.86, metalness: 0.02 }),
    pinkGranite: new THREE.MeshStandardMaterial({ color: 0xc69d97, roughness: 0.72, metalness: 0.06 }),
    graniteStep: new THREE.MeshStandardMaterial({ color: 0x9b9892, roughness: 0.82, metalness: 0.04 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xb4b0a8, roughness: 0.88, metalness: 0.03 }),
    darkConcrete: new THREE.MeshStandardMaterial({ color: 0x67645f, roughness: 0.92, metalness: 0.04 }),
    bradfieldBrick: new THREE.MeshStandardMaterial({ color: 0xffffff, map: franzenBrickTex, roughness: 0.86, metalness: 0.02 }),
    redBrick: new THREE.MeshStandardMaterial({ color: 0xffffff, map: redBrickTex, roughness: 0.84, metalness: 0.02 }),
    tanBrick: new THREE.MeshStandardMaterial({ color: 0xc49c74, roughness: 0.82, metalness: 0.02 }),
    slateRoof: new THREE.MeshStandardMaterial({ color: 0x2c3239, roughness: 0.72, metalness: 0.15 }),
    barrelMetal: new THREE.MeshStandardMaterial({ color: 0x8e969e, roughness: 0.42, metalness: 0.38 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.45, metalness: 0.55 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x5c4a36, roughness: 0.36, metalness: 0.72 }),
    darkBronzeSpandrel: new THREE.MeshStandardMaterial({ color: 0x383a3c, roughness: 0.52, metalness: 0.48 }),
    arcadeVoid: new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.92, metalness: 0.05 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x7b5233, roughness: 0.82, metalness: 0.04 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x463628, roughness: 0.95, metalness: 0.0 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x38642b, roughness: 0.88, metalness: 0.0 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.38, metalness: 0.65 }),
    turfLight: new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.92, metalness: 0.0 }),
    turfDark: new THREE.MeshStandardMaterial({ color: 0x246928, roughness: 0.92, metalness: 0.0 }),
    endzoneRed: new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.88, metalness: 0.0 }),
    goalpostYellow: new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.32, metalness: 0.25 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x383a3e, roughness: 0.94, metalness: 0.02 }),
    waffleCone: new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.78, metalness: 0.02 }),
    vanillaSwirl: new THREE.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.35, metalness: 0.02 }),
    berrySwirl: new THREE.MeshStandardMaterial({ color: 0xd9485b, roughness: 0.35, metalness: 0.04 }),
    nightWindow: new THREE.MeshStandardMaterial({
      color: 0x32465a,
      emissive: 0xffd27d,
      emissiveIntensity: 0.18,
      roughness: 0.2,
      metalness: 0.25,
    }),
    mullionGlass: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mullionWinTex,
      emissive: 0xffd482,
      emissiveIntensity: 0.12,
      roughness: 0.24,
      metalness: 0.34,
    }),
    archedGlass: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: archedWinTex,
      emissive: 0xffd482,
      emissiveIntensity: 0.12,
      roughness: 0.26,
      metalness: 0.32,
    }),
    warmLamp: new THREE.MeshStandardMaterial({
      color: 0xfff4d4,
      emissive: 0xffd27a,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    }),
    ledBank: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff5dc,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    }),
    meierWhite: new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.36, metalness: 0.08 }),
    zinc: new THREE.MeshStandardMaterial({ color: 0x8d97a2, roughness: 0.38, metalness: 0.48 }),
    tcatBlue: new THREE.MeshStandardMaterial({ color: 0x165aa6, roughness: 0.45, metalness: 0.1 }),
    greenhouseGlass: new THREE.MeshStandardMaterial({
      color: 0xc4dfee,
      roughness: 0.16,
      metalness: 0.32,
      transparent: true,
      opacity: 0.72,
    }),
    biotechGreenGlass: new THREE.MeshStandardMaterial({
      color: 0x4c7f78,
      emissive: 0x9be0d4,
      emissiveIntensity: 0.08,
      roughness: 0.2,
      metalness: 0.35,
    }),
  };

  const nightSignMaterials = [];
  const registerSign = (text, bg, fg, w, h, baseIntensity = 0.25) => {
    const mat = createSignMaterial(ctx, text, bg, fg, w, h, baseIntensity);
    nightSignMaterials.push({ mat, day: baseIntensity, night: Math.min(1.15, baseIntensity + 0.7) });
    return mat;
  };

  // =========================================================================
  // 1. BRADFIELD HALL ("THE CORNELL WEATHER MACHINE") — x = 726.4, z = 18.0
  // =========================================================================
  const bradfieldX = 726.4;
  const bradfieldZ = 18.0;
  const bradfieldY = getH(bradfieldX, bradfieldZ);
  const bradfield = new THREE.Group();
  bradfield.name = 'bradfieldHall';
  bradfield.position.set(bradfieldX, bradfieldY, bradfieldZ);
  group.add(bradfield);

  // Deeply grounded brutalist plinth (sunk 4m below terrain)
  placeMesh(bradfield, new THREE.BoxGeometry(28, 5.2, 22), mats.darkConcrete, 0, -1.4, 0);
  // Entrance podium & canopy on West face
  placeMesh(bradfield, new THREE.BoxGeometry(6, 3.8, 12), mats.concrete, -14.5, 1.9, 0);
  placeMesh(bradfield, new THREE.BoxGeometry(6.6, 0.45, 12.6), mats.carnelian, -14.5, 4.0, 0);
  const bradfieldSignMat = registerSign('BRADFIELD HALL', '#111111', '#FFFFFF', 512, 96, 0.25);
  placeMesh(bradfield, new THREE.BoxGeometry(0.15, 1.0, 7.6), bradfieldSignMat, -17.6, 3.65, 0, false);

  // Grounded West entrance stoop (steps, bronze handrails, recessed glazed doors, planters, bike rack)
  addEntranceStoop(bradfield, {
    x: -17.5,
    y: 0.1,
    z: 0,
    rotY: -Math.PI / 2,
    width: 6.4,
    steps: 3,
    stepRise: 0.24,
    stepRun: 0.55,
    doorW: 3.4,
    doorH: 2.55,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.darkConcrete,
    glassMat: mats.mullionGlass,
    lampMat: mats.warmLamp,
  });
  addPlanter(bradfield, -18.2, 0.1, -4.6, 1.4, 2.2, mats.limestone, mats.soil, mats.foliage);
  addPlanter(bradfield, -18.2, 0.1, 4.6, 1.4, 2.2, mats.limestone, mats.soil, mats.foliage);
  const bradRackY = getH(bradfieldX - 21.8, bradfieldZ + 7.2) - bradfieldY;
  addBikeRack(bradfield, -21.8, bradRackY, 7.2, Math.PI / 2, 5, mats.steel, mats.concrete);
  const bradBenchY = getH(bradfieldX - 21.5, bradfieldZ - 6.8) - bradfieldY;
  addBench(bradfield, -21.5, bradBenchY, -6.8, Math.PI / 2, mats.wood, mats.jetBlack);

  // Main 11-story windowless warm-brick brutalist tower shaft (Ulrich Franzen, 1969)
  placeMesh(bradfield, new THREE.BoxGeometry(23, 38.0, 17), mats.bradfieldBrick, 0, 20.2, 0);

  // Twin projecting sheer brick mechanical & elevator shafts on East & West facades (Franzen's signature articulated profile)
  for (const sx of [-12.6, 12.6]) {
    placeMesh(bradfield, new THREE.BoxGeometry(2.6, 38.4, 5.2), mats.bradfieldBrick, sx, 20.4, -4.6);
    placeMesh(bradfield, new THREE.BoxGeometry(2.6, 38.4, 5.2), mats.bradfieldBrick, sx, 20.4, 4.6);
  }
  // Projecting central brick stairwell piers on North & South sheer walls
  for (const sz of [-9.4, 9.4]) {
    placeMesh(bradfield, new THREE.BoxGeometry(6.8, 38.4, 2.0), mats.bradfieldBrick, 0, 20.4, sz);
  }

  // Subtle horizontal concrete relief reveals across the monolithic brick shaft
  for (const bandY of [11.5, 21.5, 31.5]) {
    placeMesh(bradfield, new THREE.BoxGeometry(23.5, 0.45, 17.5), mats.concrete, 0, bandY, 0);
  }

  // Signature 11th-story continuous dark-glass ribbon window band right beneath the cantilevered parapet
  placeMesh(bradfield, new THREE.BoxGeometry(22.4, 2.2, 16.4), mats.darkConcrete, 0, 39.8, 0);
  placeMesh(bradfield, new THREE.BoxGeometry(22.7, 1.55, 16.7), mats.mullionGlass, 0, 39.8, 0, false);

  // Stark cantilevered top parapet & mechanical penthouse (up to y + 44m)
  placeMesh(bradfield, new THREE.BoxGeometry(25.2, 1.35, 19.2), mats.bradfieldBrick, 0, 41.35, 0);
  placeMesh(bradfield, new THREE.BoxGeometry(25.6, 0.32, 19.6), mats.concrete, 0, 42.15, 0);
  placeMesh(bradfield, new THREE.BoxGeometry(19.0, 2.1, 13.0), mats.darkConcrete, 0, 43.0, 0);
  // Roof slab cap at y + 44m
  placeMesh(bradfield, new THREE.BoxGeometry(19.8, 0.45, 13.8), mats.concrete, 0, 44.0, 0);

  // r/Cornell Easter Egg: THE CORNELL WEATHER MACHINE on roof (y + 44m)
  const weatherMachine = new THREE.Group();
  weatherMachine.position.set(0, 44.2, 0);
  bradfield.add(weatherMachine);

  // Heavy octagonal dark-steel turret & Carnelian hazard collar
  placeMesh(weatherMachine, new THREE.CylinderGeometry(3.4, 4.1, 1.4, 8), mats.jetBlack, 0, 0.7, 0);
  placeMesh(weatherMachine, new THREE.CylinderGeometry(3.55, 3.55, 0.28, 8), mats.carnelian, 0, 1.1, 0);

  // Weather-reactive emissive material for the Tesla spire, orb, and dish emitter
  const weatherGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xffb830,
    emissiveIntensity: 1.6,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Rotating parabolic dish assembly (offset slightly West on turret deck)
  const dishYaw = new THREE.Group();
  dishYaw.position.set(-2.6, 1.4, 0);
  weatherMachine.add(dishYaw);

  placeMesh(dishYaw, new THREE.CylinderGeometry(0.65, 0.85, 1.8, 8), mats.steel, 0, 0.9, 0);
  const dishTilt = new THREE.Group();
  dishTilt.position.set(0, 2.0, 0);
  dishTilt.rotation.x = -0.5;
  dishYaw.add(dishTilt);

  // Procedural parabolic dish using LatheGeometry
  const dishPoints = [];
  for (let i = 0; i <= 8; i++) {
    const r = (i / 8) * 4.2;
    const dy = 0.14 * r * r;
    dishPoints.push(new THREE.Vector2(r, dy));
  }
  const dishGeo = new THREE.LatheGeometry(dishPoints, 18);
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    roughness: 0.35,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });
  placeMesh(dishTilt, dishGeo, dishMat, 0, 0, 0);
  // Carnelian accent rim around dish
  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.14, 8, 24), mats.carnelian);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.14 * 4.2 * 4.2;
  dishTilt.add(rimTorus);

  // 3 feed-horn tripod struts + glowing focal emitter
  const strutGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.8, 6);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const strut = new THREE.Mesh(strutGeo, mats.jetBlack);
    strut.position.set(Math.cos(a) * 1.4, 2.6, Math.sin(a) * 1.4);
    strut.rotation.z = Math.cos(a) * 0.48;
    strut.rotation.x = -Math.sin(a) * 0.48;
    dishTilt.add(strut);
  }
  placeMesh(dishTilt, new THREE.SphereGeometry(0.55, 12, 10), weatherGlowMat, 0, 4.1, 0, false);

  // Glowing Tesla-coil spire on East half of roof deck
  const teslaGroup = new THREE.Group();
  teslaGroup.position.set(3.2, 1.2, 0);
  weatherMachine.add(teslaGroup);

  placeMesh(teslaGroup, new THREE.CylinderGeometry(0.28, 0.65, 8.6, 10), mats.jetBlack, 0, 4.3, 0);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(1.4 - i * 0.25, 0.22, 8, 20), mats.copper);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 2.6 + i * 2.1;
    coil.castShadow = true;
    teslaGroup.add(coil);
  }
  const plasmaOrb = placeMesh(teslaGroup, new THREE.IcosahedronGeometry(1.15, 1), weatherGlowMat, 0, 9.2, 0, false);
  const energyRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 8, 24), weatherGlowMat);
  energyRing1.position.y = 9.2;
  teslaGroup.add(energyRing1);
  const energyRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.08, 8, 24), weatherGlowMat);
  energyRing2.position.y = 9.2;
  energyRing2.rotation.x = Math.PI / 2;
  teslaGroup.add(energyRing2);

  anchors.weatherMachine = new THREE.Vector3(bradfieldX, bradfieldY + 46, bradfieldZ);
  anchors.bradfield = new THREE.Vector3(bradfieldX, bradfieldY, bradfieldZ);

  // =========================================================================
  // 2. SCHOELLKOPF FIELD & CRESCENT — x = 505, z = 431
  // =========================================================================
  const fieldX = 505;
  const fieldZ = 431;
  const fieldY = getH(fieldX, fieldZ);
  const stadium = new THREE.Group();
  stadium.name = 'schoellkopfStadium';
  stadium.position.set(fieldX, fieldY, fieldZ);
  group.add(stadium);

  // Broad sunken terrace foundation (6m deep so nothing floats on East Hill slope)
  placeMesh(stadium, new THREE.BoxGeometry(156, 6.2, 138), mats.darkConcrete, 0, -2.95, 0);
  // Track / sideline apron
  placeMesh(stadium, new THREE.BoxGeometry(72, 0.22, 114), mats.asphalt, 0, 0.16, 0);

  // Full 100m x 50m football turf (runs N-S along Z: z = -50..+50, x = -25..+25)
  // 8m Carnelian Red endzones at North (z = -46) and South (z = +46), 84m striped green field (10 bands of 8.4m)
  const stripeLen = 8.4;
  for (let i = 0; i < 10; i++) {
    const sz = -42 + stripeLen * (i + 0.5);
    placeMesh(
      stadium,
      new THREE.BoxGeometry(50, 0.14, stripeLen),
      i % 2 === 0 ? mats.turfLight : mats.turfDark,
      0,
      0.3,
      sz
    );
  }
  // North & South Carnelian Red endzones
  placeMesh(stadium, new THREE.BoxGeometry(50, 0.14, 8), mats.endzoneRed, 0, 0.3, -46);
  placeMesh(stadium, new THREE.BoxGeometry(50, 0.14, 8), mats.endzoneRed, 0, 0.3, 46);

  // Endzone "CORNELL" & "BIG RED" white signage flush on turf
  const endzoneCornellMat = createSignMaterial(ctx, 'CORNELL', '#B31B1B', '#FFFFFF', 512, 128, 0.08);
  const ezNorth = new THREE.Mesh(new THREE.PlaneGeometry(34, 6.2), endzoneCornellMat);
  ezNorth.rotation.x = -Math.PI / 2;
  ezNorth.position.set(0, 0.39, -46);
  stadium.add(ezNorth);

  const endzoneBigRedMat = createSignMaterial(ctx, 'BIG RED', '#B31B1B', '#FFFFFF', 512, 128, 0.08);
  const ezSouth = new THREE.Mesh(new THREE.PlaneGeometry(34, 6.2), endzoneBigRedMat);
  ezSouth.rotation.x = -Math.PI / 2;
  ezSouth.rotation.z = Math.PI;
  ezSouth.position.set(0, 0.39, 46);
  stadium.add(ezSouth);

  // White yard lines & sideline borders
  const lineMat = mats.crispWhite;
  placeMesh(stadium, new THREE.BoxGeometry(0.45, 0.04, 100.4), lineMat, -25, 0.38, 0, false);
  placeMesh(stadium, new THREE.BoxGeometry(0.45, 0.04, 100.4), lineMat, 25, 0.38, 0, false);
  placeMesh(stadium, new THREE.BoxGeometry(50.4, 0.04, 0.45), lineMat, 0, 0.38, -50, false);
  placeMesh(stadium, new THREE.BoxGeometry(50.4, 0.04, 0.45), lineMat, 0, 0.38, 50, false);
  const yardLineGeo = new THREE.BoxGeometry(50, 0.04, 0.32);
  for (let i = 0; i <= 10; i++) {
    const lz = -42 + i * stripeLen;
    placeMesh(stadium, yardLineGeo, lineMat, 0, 0.38, lz, false);
  }
  // Midfield Carnelian Red accent square
  placeMesh(stadium, new THREE.BoxGeometry(9, 0.05, 5.5), mats.carnelian, 0, 0.39, 0, false);
  const midfieldSignMat = createSignMaterial(ctx, 'C', '#B31B1B', '#FFFFFF', 128, 128, 0.08);
  const midfieldLogo = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), midfieldSignMat);
  midfieldLogo.rotation.x = -Math.PI / 2;
  midfieldLogo.position.set(0, 0.425, 0);
  stadium.add(midfieldLogo);

  // Bright yellow H-shaped goalposts at both ends
  function buildGoalpost(zPos, dir) {
    const gp = new THREE.Group();
    gp.position.set(0, 0.35, zPos);
    // Base post & gooseneck
    placeMesh(gp, new THREE.CylinderGeometry(0.14, 0.16, 3.1, 8), mats.goalpostYellow, 0, 1.55, dir * 1.1);
    const neck = placeMesh(gp, new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8), mats.goalpostYellow, 0, 3.1, dir * 0.55);
    neck.rotation.x = Math.PI / 2;
    // Crossbar
    const crossbar = placeMesh(gp, new THREE.CylinderGeometry(0.11, 0.11, 5.8, 8), mats.goalpostYellow, 0, 3.1, 0);
    crossbar.rotation.z = Math.PI / 2;
    // Left & right uprights
    placeMesh(gp, new THREE.CylinderGeometry(0.09, 0.1, 6.8, 8), mats.goalpostYellow, -2.85, 6.5, 0);
    placeMesh(gp, new THREE.CylinderGeometry(0.09, 0.1, 6.8, 8), mats.goalpostYellow, 2.85, 6.5, 0);
    // Tiny Carnelian Red wind ribbons
    placeMesh(gp, new THREE.BoxGeometry(0.12, 0.7, 0.25), mats.carnelian, -2.85, 10.1, 0, false);
    placeMesh(gp, new THREE.BoxGeometry(0.12, 0.7, 0.25), mats.carnelian, 2.85, 10.1, 0, false);
    stadium.add(gp);
  }
  buildGoalpost(-49.2, -1);
  buildGoalpost(49.2, 1);

  // Massive curved stone-and-concrete SCHOELLKOPF CRESCENT along East side (centered around world x = 566, z = 431 -> local x = +61, z = 0)
  const crescent = new THREE.Group();
  // Arc center sits West of the Crescent so the curve embraces the field gracefully
  const arcCenterX = -44;
  const baseRadius = 86;
  const arcSegments = 14;
  const arcSpan = 1.08; // ~62 degrees
  const wavingFlags = [];

  for (let s = 0; s < arcSegments; s++) {
    const theta = -arcSpan / 2 + ((s + 0.5) / arcSegments) * arcSpan;
    const segAngle = arcSpan / arcSegments;
    const segGroup = new THREE.Group();
    segGroup.position.set(arcCenterX + Math.cos(theta) * baseRadius, 0, Math.sin(theta) * baseRadius);
    segGroup.rotation.y = -theta;

    // Sweeping Crescent profile: tallest at midfield (s=6..7), tapering gracefully toward N/S ends
    const centerNorm = Math.cos((theta / (arcSpan * 0.5)) * (Math.PI * 0.42));
    const tiers = 7 + Math.round(centerNorm * 3); // 7 tiers at ends -> 10 tiers at midfield
    for (let t = 0; t < tiers; t++) {
      const r = baseRadius + t * 2.55;
      const chordW = r * segAngle + 0.35;
      const tierH = 1.55 + t * 1.92;
      placeMesh(
        segGroup,
        new THREE.BoxGeometry(2.62, tierH, chordW),
        t % 2 === 0 ? mats.concrete : mats.limestone,
        t * 2.55,
        tierH / 2 - 0.1,
        0
      );
      // Carnelian Red bench accent on alternating tiers
      if (t % 2 === 1) {
        placeMesh(segGroup, new THREE.BoxGeometry(0.55, 0.22, chordW * 0.92), mats.carnelian, t * 2.55 - 0.8, tierH + 0.02, 0, false);
      }
    }

    // Outer classical Roman-coliseum limestone arcade wall along the back of the Crescent
    const outerR = baseRadius + 10 * 2.55;
    const outerW = outerR * segAngle + 0.45;
    const wallH = 16.8 + centerNorm * 5.2;
    const wallX = 10 * 2.55 + 0.8;
    placeMesh(segGroup, new THREE.BoxGeometry(2.2, wallH, outerW), mats.limestone, wallX, wallH / 2 - 0.1, 0);
    // Recessed dark coliseum-style arched arcade opening on the East exterior face
    placeMesh(segGroup, new THREE.BoxGeometry(0.42, wallH * 0.54, outerW * 0.56), mats.arcadeVoid, wallX + 0.98, wallH * 0.42, 0, false);
    // Classical limestone cornice & parapet coping
    placeMesh(segGroup, new THREE.BoxGeometry(2.8, 0.85, outerW + 0.1), mats.creamStone, wallX, wallH + 0.25, 0);
    // Vertical stone buttress pier between arcade bays
    placeMesh(segGroup, new THREE.BoxGeometry(3.0, wallH + 1.1, 1.35), mats.warmStone, wallX + 0.2, wallH / 2 + 0.35, outerW / 2 - 0.35);
    // Upper Carnelian Red frieze band facing the field
    placeMesh(segGroup, new THREE.BoxGeometry(0.4, 1.35, outerW), mats.carnelian, wallX - 1.15, wallH - 1.2, 0, false);

    // Waving Big Red pennants along top rim (every 3rd segment)
    if (s % 3 === 1) {
      placeMesh(segGroup, new THREE.CylinderGeometry(0.08, 0.1, 5.2, 6), mats.crispWhite, wallX, wallH + 3.0, 0, false);
      const flag = placeMesh(segGroup, new THREE.BoxGeometry(0.1, 1.4, 2.8), mats.carnelian, wallX, wallH + 4.6, 1.4, false);
      wavingFlags.push({ mesh: flag, phase: s * 0.9 });
    }

    crescent.add(segGroup);
  }
  stadium.add(crescent);

  // Crescent main banner facing the field
  const crescentBannerMat = registerSign('SCHOELLKOPF CRESCENT · BIG RED', '#B31B1B', '#FFFFFF', 1024, 128, 0.3);
  placeMesh(stadium, new THREE.BoxGeometry(0.28, 2.4, 28), crescentBannerMat, 66.8, 20.6, 0, false);

  // Classic North Endzone Schoellkopf Scoreboard (grounded on twin piers)
  const sbGroup = new THREE.Group();
  sbGroup.position.set(0, 0, -58.5);
  stadium.add(sbGroup);
  for (const sx of [-7.5, 7.5]) {
    placeMesh(sbGroup, new THREE.BoxGeometry(1.6, 2.4, 1.6), mats.darkConcrete, sx, 0.9, 0);
    placeMesh(sbGroup, new THREE.CylinderGeometry(0.38, 0.46, 11.5, 8), mats.steel, sx, 6.8, 0);
  }
  placeMesh(sbGroup, new THREE.BoxGeometry(20.5, 7.4, 1.3), mats.jetBlack, 0, 12.6, 0);
  placeMesh(sbGroup, new THREE.BoxGeometry(21.1, 0.55, 1.5), mats.carnelian, 0, 16.5, 0);
  const sbHeaderMat = registerSign('CORNELL  BIG RED  ·  SCHOELLKOPF', '#B31B1B', '#FFFFFF', 1024, 128, 0.5);
  placeMesh(sbGroup, new THREE.BoxGeometry(19.2, 1.9, 0.18), sbHeaderMat, 0, 14.9, 0.72, false);
  placeMesh(sbGroup, new THREE.BoxGeometry(19.2, 1.9, 0.18), sbHeaderMat, 0, 14.9, -0.72, false);
  const sbScoreMat = registerSign('HOME 24   Q4 04:18   GUEST 10', '#111111', '#FFD27D', 1024, 192, 0.65);
  placeMesh(sbGroup, new THREE.BoxGeometry(18.6, 4.2, 0.18), sbScoreMat, 0, 11.5, 0.72, false);

  // Sideline team benches on West & East aprons
  for (const sx of [-28.5, 28.5]) {
    for (const sz of [-14, 0, 14]) {
      placeMesh(stadium, new THREE.BoxGeometry(0.6, 0.55, 8.2), mats.steel, sx, 0.5, sz, false);
      placeMesh(stadium, new THREE.BoxGeometry(0.68, 0.12, 8.4), mats.carnelian, sx, 0.8, sz, false);
    }
  }

  // West Press Box & Bleachers (world x = 434, z = 436 -> local x = -71, z = +5)
  const westStand = new THREE.Group();
  westStand.position.set(-54, 0, 5);
  stadium.add(westStand);

  // Lower West bleachers (4 tiers rising westward with aluminum bench rows)
  for (let t = 0; t < 4; t++) {
    const h = 1.6 + t * 1.6;
    placeMesh(westStand, new THREE.BoxGeometry(2.6, h, 56), mats.concrete, -t * 2.6 + 15, h / 2, 0);
    placeMesh(westStand, new THREE.BoxGeometry(0.55, 0.16, 54.5), mats.barrelMetal, -t * 2.6 + 15.6, h + 0.08, 0, false);
  }
  // Elevated Press Box at local x = -17 (world x = 434, z = 436)
  const pressX = -17;
  // Support piers
  for (const pz of [-16, -5.5, 5.5, 16]) {
    placeMesh(westStand, new THREE.BoxGeometry(3.2, 11.5, 2.2), mats.darkConcrete, pressX, 5.6, pz);
  }
  // Multi-level broadcast box
  placeMesh(westStand, new THREE.BoxGeometry(11, 7.2, 40), mats.limestone, pressX, 14.5, 0);
  placeMesh(westStand, new THREE.BoxGeometry(11.6, 0.9, 40.6), mats.carnelian, pressX, 18.4, 0);
  placeMesh(westStand, new THREE.BoxGeometry(10.2, 0.6, 39.2), mats.slateRoof, pressX, 19.1, 0);
  // Rooftop camera-deck safety rail
  placeMesh(westStand, new THREE.BoxGeometry(0.12, 1.05, 36), mats.steel, pressX + 4.8, 19.9, 0, false);
  // Panoramic mullioned broadcast windows facing East toward field
  placeMesh(westStand, new THREE.BoxGeometry(0.3, 3.2, 35), mats.mullionGlass, pressX + 5.55, 14.8, 0, false);
  for (let mi = -4; mi <= 4; mi++) {
    placeMesh(westStand, new THREE.BoxGeometry(0.38, 3.3, 0.22), mats.steel, pressX + 5.62, 14.8, mi * 4.2, false);
  }
  const pressSignMat = registerSign('SCHOELLKOPF FIELD', '#111111', '#FFFFFF', 512, 96, 0.35);
  placeMesh(westStand, new THREE.BoxGeometry(0.2, 1.5, 18), pressSignMat, pressX + 5.65, 11.8, 0, false);

  // 4 Tall Stadium Floodlight Towers (using all 4 allowed PointLights in ctx.nightLights)
  const towerPositions = [
    [-39, -55],
    [39, -55],
    [-39, 55],
    [39, 55],
  ];
  for (const [tx, tz] of towerPositions) {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);
    // Concrete footing
    placeMesh(tower, new THREE.BoxGeometry(2.6, 2.5, 2.6), mats.darkConcrete, 0, 1.0, 0);
    // 32m tapered steel mast
    placeMesh(tower, new THREE.CylinderGeometry(0.32, 0.72, 32, 8), mats.steel, 0, 17, 0);
    // Angled LED floodlight bank facing field center (0, 0)
    const head = new THREE.Group();
    head.position.set(0, 33, 0);
    head.lookAt(0, 2, 0);
    placeMesh(head, new THREE.BoxGeometry(7.2, 3.8, 0.8), mats.jetBlack, 0, 0, 0);
    placeMesh(head, new THREE.BoxGeometry(6.6, 3.2, 0.25), mats.ledBank, 0, 0, 0.45, false);
    tower.add(head);

    // 1 PointLight per tower (4 total for the entire region)
    const light = new THREE.PointLight(0xfff4dd, 0, 145, 1.4);
    light.position.set(fieldX + tx * 0.85, fieldY + 32, fieldZ + tz * 0.85);
    group.add(light);
    if (ctx && Array.isArray(ctx.nightLights)) {
      ctx.nightLights.push(light);
    }

    stadium.add(tower);
  }

  anchors.schoellkopf = new THREE.Vector3(fieldX, fieldY + 1.5, fieldZ);

  // =========================================================================
  // 3. LYNAH RINK + GIANT GLOWING RUBBER FISH EASTER EGG — x = 573.3, z = 264.4
  // =========================================================================
  const lynahX = 573.3;
  const lynahZ = 264.4;
  const lynahY = getH(lynahX, lynahZ);
  const lynah = new THREE.Group();
  lynah.name = 'lynahRink';
  lynah.position.set(lynahX, lynahY, lynahZ);
  group.add(lynah);

  // Sunken foundation plinth
  placeMesh(lynah, new THREE.BoxGeometry(58, 4.2, 38), mats.darkConcrete, 0, -1.7, 0);
  // Brick arena body
  placeMesh(lynah, new THREE.BoxGeometry(54, 9.2, 34), mats.redBrick, 0, 5.0, 0);
  // Concrete structural pilasters along North & South walls
  const lynahPilasterGeo = new THREE.BoxGeometry(1.1, 9.4, 0.8);
  for (let i = -3; i <= 3; i++) {
    placeMesh(lynah, lynahPilasterGeo, mats.concrete, i * 8, 5.0, 17.2);
    placeMesh(lynah, lynahPilasterGeo, mats.concrete, i * 8, 5.0, -17.2);
  }
  // Curved barrel roof spanning the 34m width along the 54m length
  const barrelRadius = 19.5;
  const barrelArc = Math.PI * 0.68;
  const barrelGeo = new THREE.CylinderGeometry(
    barrelRadius,
    barrelRadius,
    55,
    18,
    1,
    false,
    -barrelArc / 2,
    barrelArc
  );
  barrelGeo.rotateZ(Math.PI / 2);
  const barrelRoofY = 9.5 - Math.cos(barrelArc / 2) * barrelRadius + 0.2;
  const barrelRoof = placeMesh(lynah, barrelGeo, mats.barrelMetal, 0, barrelRoofY, 0);
  barrelRoof.receiveShadow = true;

  // Standing-seam structural ribs along Lynah's curved barrel roof
  const lynahRibGeo = new THREE.TorusGeometry(barrelRadius + 0.14, 0.18, 6, 18, barrelArc);
  for (let i = -3; i <= 3; i++) {
    const rMesh = new THREE.Mesh(lynahRibGeo, mats.steel);
    rMesh.position.set(i * 8.0, barrelRoofY, 0);
    rMesh.rotation.y = Math.PI / 2;
    rMesh.rotation.z = (Math.PI - barrelArc) / 2;
    lynah.add(rMesh);
  }
  // Curved gable lunette glazing on West & East arena ends
  placeMesh(lynah, new THREE.BoxGeometry(0.35, 3.8, 22), mats.mullionGlass, -27.15, 12.2, 0, false);
  placeMesh(lynah, new THREE.BoxGeometry(0.35, 3.8, 22), mats.mullionGlass, 27.15, 12.2, 0, false);

  // Carnelian Red fascia trim along roof eaves
  placeMesh(lynah, new THREE.BoxGeometry(55.2, 0.9, 0.6), mats.carnelian, 0, 9.5, 17.2);
  placeMesh(lynah, new THREE.BoxGeometry(55.2, 0.9, 0.6), mats.carnelian, 0, 9.5, -17.2);

  // Projecting West entrance lobby wing flanked by Lynah's signature twin vertical stair towers
  placeMesh(lynah, new THREE.BoxGeometry(6.8, 6.2, 18.5), mats.limestone, -29.8, 3.4, 0);
  // Casement window strips flanking the entrance door surround (zero overlap)
  placeMesh(lynah, new THREE.BoxGeometry(0.35, 2.2, 4.8), mats.mullionGlass, -33.25, 4.5, -5.8, false);
  placeMesh(lynah, new THREE.BoxGeometry(0.35, 2.2, 4.8), mats.mullionGlass, -33.25, 4.5, 5.8, false);
  placeMesh(lynah, new THREE.BoxGeometry(7.6, 0.65, 19.6), mats.carnelian, -29.8, 6.75, 0);
  for (const sz of [-11.4, 11.4]) {
    placeMesh(lynah, new THREE.BoxGeometry(5.6, 11.4, 4.6), mats.redBrick, -29.6, 5.9, sz);
    placeMesh(lynah, new THREE.BoxGeometry(6.0, 0.65, 5.0), mats.limestone, -29.6, 11.8, sz);
    // Tall multi-paned stair tower glass strip
    placeMesh(lynah, new THREE.BoxGeometry(0.32, 7.8, 2.2), mats.mullionGlass, -32.45, 6.0, sz, false);
  }

  // Grounded West entrance stoop (granite steps, bronze handrails, recessed glazed lobby doors, bike rack)
  addEntranceStoop(lynah, {
    x: -33.2,
    y: 0.1,
    z: 0,
    rotY: -Math.PI / 2,
    width: 8.4,
    steps: 3,
    stepRise: 0.24,
    stepRun: 0.55,
    doorW: 4.4,
    doorH: 2.8,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.darkConcrete,
    glassMat: mats.mullionGlass,
    lampMat: mats.warmLamp,
    centerRail: true,
  });
  const lynahRackY = getH(lynahX - 36.5, lynahZ - 11.5) - lynahY;
  addBikeRack(lynah, -36.5, lynahRackY, -11.5, Math.PI / 2, 6, mats.steel, mats.concrete);
  const lynahBenchY = getH(lynahX - 36.2, lynahZ + 11.5) - lynahY;
  addBench(lynah, -36.2, lynahBenchY, 11.5, Math.PI / 2, mats.wood, mats.jetBlack);

  // Glowing "LYNAH RINK · BIG RED HOCKEY" banner on West entrance
  const lynahBannerMat = registerSign('LYNAH RINK · BIG RED HOCKEY', '#B31B1B', '#FFFFFF', 1024, 144, 0.4);
  placeMesh(lynah, new THREE.BoxGeometry(0.25, 2.2, 18.5), lynahBannerMat, -33.3, 8.2, 0, false);

  // Playful GIANT GLOWING RUBBER FISH Easter Egg pedestal out front (Cornell vs. Harvard tradition!)
  const fishX = lynahX - 38;
  const fishZ = lynahZ + 4;
  const fishY = getH(fishX, fishZ);
  const fishMonument = new THREE.Group();
  fishMonument.name = 'lynahRubberFish';
  fishMonument.position.set(fishX, fishY, fishZ);
  group.add(fishMonument);

  // Stepped trophy pedestal (sunk 2.5m below terrain)
  placeMesh(fishMonument, new THREE.CylinderGeometry(2.8, 3.2, 3.1, 12), mats.limestone, 0, -0.95, 0);
  placeMesh(fishMonument, new THREE.CylinderGeometry(2.1, 2.4, 1.3, 12), mats.carnelian, 0, 1.2, 0);
  placeMesh(fishMonument, new THREE.CylinderGeometry(2.25, 2.25, 0.25, 12), mats.crispWhite, 0, 1.95, 0);
  const fishPlaqueMat = registerSign('FISH ON THE ICE!', '#111111', '#FFFFFF', 384, 96, 0.35);
  placeMesh(fishMonument, new THREE.BoxGeometry(0.15, 0.65, 2.2), fishPlaqueMat, -2.25, 1.2, 0, false);

  // Glowing 3D Rubber Fish sculpture floating/mounted above pedestal
  const fishPivot = new THREE.Group();
  fishPivot.position.set(0, 3.5, 0);
  fishMonument.add(fishPivot);

  const fishGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3ce8c8,
    emissive: 0x1fd1b8,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.15,
  });
  const fishFinMat = new THREE.MeshStandardMaterial({
    color: 0xff6b57,
    emissive: 0xe04838,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });

  // Streamlined fish body
  const fishBody = placeMesh(fishPivot, new THREE.SphereGeometry(1.0, 16, 12), fishGlowMat, 0, 0, 0);
  fishBody.scale.set(1.85, 0.72, 0.48);
  // Forked tail fin
  const tailUpper = placeMesh(fishPivot, new THREE.BoxGeometry(1.1, 0.55, 0.12), fishFinMat, -2.05, 0.38, 0);
  tailUpper.rotation.z = 0.45;
  const tailLower = placeMesh(fishPivot, new THREE.BoxGeometry(1.1, 0.55, 0.12), fishFinMat, -2.05, -0.38, 0);
  tailLower.rotation.z = -0.45;
  // Dorsal fin
  const dorsal = placeMesh(fishPivot, new THREE.ConeGeometry(0.55, 0.95, 4), fishFinMat, 0.05, 0.85, 0);
  dorsal.rotation.z = 0.35;
  dorsal.scale.set(1.2, 1.0, 0.28);
  // Pectoral fins
  const pecL = placeMesh(fishPivot, new THREE.BoxGeometry(0.75, 0.12, 0.55), fishFinMat, 0.35, -0.25, 0.55);
  pecL.rotation.x = 0.4;
  const pecR = placeMesh(fishPivot, new THREE.BoxGeometry(0.75, 0.12, 0.55), fishFinMat, 0.35, -0.25, -0.55);
  pecR.rotation.x = -0.4;
  // Googly cartoon eyes
  placeMesh(fishPivot, new THREE.SphereGeometry(0.18, 8, 8), mats.crispWhite, 1.25, 0.22, 0.34, false);
  placeMesh(fishPivot, new THREE.SphereGeometry(0.09, 8, 8), mats.jetBlack, 1.36, 0.24, 0.44, false);
  placeMesh(fishPivot, new THREE.SphereGeometry(0.18, 8, 8), mats.crispWhite, 1.25, 0.22, -0.34, false);
  placeMesh(fishPivot, new THREE.SphereGeometry(0.09, 8, 8), mats.jetBlack, 1.36, 0.24, -0.44, false);

  anchors.lynahRink = new THREE.Vector3(lynahX, lynahY, lynahZ);

  // =========================================================================
  // 4. BARTON HALL — OSM center (317.1, 229.2), real 127m x 76m drill hall armory
  // =========================================================================
  const bartonX = 317.1;
  const bartonZ = 229.2;
  const bartonY = getH(bartonX, bartonZ);
  const barton = new THREE.Group();
  barton.name = 'bartonHall';
  barton.position.set(bartonX, bartonY, bartonZ);
  group.add(barton);

  // Sunken heavy stone foundation (extends 5m deep for slope grounding)
  placeMesh(barton, new THREE.BoxGeometry(118, 5.6, 70), mats.darkConcrete, 0, -2.4, 0);
  // Fortress-like Ithaca Llenroc stone perimeter walls
  placeMesh(barton, new THREE.BoxGeometry(114, 12.0, 66), mats.warmStone, 0, 6.2, 0);

  // Corner armory turrets / buttresses with authentic 1915 fortress crenellations & belt courses
  const turretGeo = new THREE.BoxGeometry(8.2, 16.5, 8.2);
  const merlonGeo = new THREE.BoxGeometry(1.5, 1.15, 1.1);
  for (const [cx, cz] of [
    [-54.0, -30.0],
    [54.0, -30.0],
    [-54.0, 30.0],
    [54.0, 30.0],
  ]) {
    placeMesh(barton, turretGeo, mats.limestone, cx, 8.4, cz);
    // Mid-height & cornice limestone belt courses
    placeMesh(barton, new THREE.BoxGeometry(8.7, 0.55, 8.7), mats.creamStone, cx, 11.8, cz);
    placeMesh(barton, new THREE.BoxGeometry(8.9, 0.95, 8.9), mats.creamStone, cx, 16.9, cz);
    // Crenellated parapet merlons around each turret rim
    for (const o of [-3.1, 0, 3.1]) {
      placeMesh(barton, merlonGeo, mats.limestone, cx + o, 17.95, cz - 3.9, false);
      placeMesh(barton, merlonGeo, mats.limestone, cx + o, 17.95, cz + 3.9, false);
      const sideM1 = placeMesh(barton, merlonGeo, mats.limestone, cx - 3.9, 17.95, cz + o, false);
      sideM1.rotation.y = Math.PI / 2;
      const sideM2 = placeMesh(barton, merlonGeo, mats.limestone, cx + 3.9, 17.95, cz + o, false);
      sideM2.rotation.y = Math.PI / 2;
    }
  }
  // Rooftop flagpole & waving pennant atop SW armory turret
  placeMesh(barton, new THREE.CylinderGeometry(0.08, 0.14, 9.5, 6), mats.crispWhite, -54.0, 22.0, 30.0, false);
  const bartonFlag = placeMesh(barton, new THREE.BoxGeometry(0.1, 1.5, 2.8), mats.carnelian, -54.0, 25.5, 31.4, false);
  wavingFlags.push({ mesh: bartonFlag, phase: 1.7 });

  // Stone water-table base & projecting Llenroc buttresses between N/S drill-hall windows
  placeMesh(barton, new THREE.BoxGeometry(115.2, 1.35, 67.2), mats.limestone, 0, 1.0, 0);
  const buttressGeo = new THREE.BoxGeometry(1.35, 12.2, 1.1);
  for (let i = -6; i <= 6; i++) {
    const bx = i * 7.5;
    placeMesh(barton, buttressGeo, mats.limestone, bx, 6.3, 33.4);
    placeMesh(barton, buttressGeo, mats.limestone, bx, 6.3, -33.4);
  }

  // Massive vaulted arched drill hall roof (spans 66m N-S, runs 110m E-W)
  const bartonR = 39.0;
  const bartonArc = Math.PI * 0.64;
  const bartonVaultGeo = new THREE.CylinderGeometry(
    bartonR,
    bartonR,
    110,
    20,
    1,
    false,
    -bartonArc / 2,
    bartonArc
  );
  bartonVaultGeo.rotateZ(Math.PI / 2);
  const bartonVaultY = 12.2 - Math.cos(bartonArc / 2) * bartonR;
  placeMesh(barton, bartonVaultGeo, mats.slateRoof, 0, bartonVaultY, 0);

  // Exterior arched steel structural ribs along the vaulted roof
  const ribArcGeo = new THREE.TorusGeometry(bartonR + 0.22, 0.36, 6, 20, bartonArc);
  for (let i = -4; i <= 4; i++) {
    const rib = new THREE.Mesh(ribArcGeo, mats.steel);
    rib.position.set(i * 12.5, bartonVaultY, 0);
    rib.rotation.y = Math.PI / 2;
    rib.rotation.z = (Math.PI - bartonArc) / 2;
    barton.add(rib);
  }

  // Raised clerestory window monitor along the ridge of the vaulted roof
  placeMesh(barton, new THREE.BoxGeometry(92, 3.4, 9.6), mats.slateRoof, 0, bartonVaultY + bartonR + 1.2, 0);
  placeMesh(barton, new THREE.BoxGeometry(88, 1.8, 10.0), mats.mullionGlass, 0, bartonVaultY + bartonR + 0.9, 0, false);
  // Lower arched multi-pane drill-hall windows along North & South stone walls
  makeWindowGrid(barton, mats.archedGlass, 12, 1, 82.5, 0, 3.2, 5.4, 0.35, 0, 6.7, 33.1, 0, mats.creamStone);
  makeWindowGrid(barton, mats.archedGlass, 12, 1, 82.5, 0, 3.2, 5.4, 0.35, 0, 6.7, -33.1, 0, mats.creamStone);

  // Grand stone entrance portal on North facade (steps, triple bronze rails, recessed bronze/glass doors)
  placeMesh(barton, new THREE.BoxGeometry(16, 10.8, 4.0), mats.limestone, 0, 5.5, -34.6);
  placeMesh(barton, new THREE.BoxGeometry(16.8, 0.95, 4.5), mats.creamStone, 0, 11.2, -34.6);
  placeMesh(barton, new THREE.BoxGeometry(16.6, 0.45, 4.3), mats.carnelian, 0, 10.55, -34.6);
  const bartonSignMat = registerSign('BARTON HALL', '#111111', '#FFFFFF', 512, 96, 0.25);
  placeMesh(barton, new THREE.BoxGeometry(11.0, 1.6, 0.2), bartonSignMat, 0, 8.9, -36.7, false);
  addEntranceStoop(barton, {
    x: 0,
    y: 0.1,
    z: -36.6,
    rotY: Math.PI,
    width: 10.4,
    steps: 4,
    stepRise: 0.24,
    stepRun: 0.56,
    doorW: 5.2,
    doorH: 3.6,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.creamStone,
    glassMat: mats.archedGlass,
    lampMat: mats.warmLamp,
    centerRail: true,
  });
  addPlanter(barton, -6.8, 0.1, -37.8, 2.0, 1.4, mats.limestone, mats.soil, mats.foliage);
  addPlanter(barton, 6.8, 0.1, -37.8, 2.0, 1.4, mats.limestone, mats.soil, mats.foliage);
  const bartonRackY = getH(bartonX - 13.5, bartonZ - 39.2) - bartonY;
  addBikeRack(barton, -13.5, bartonRackY, -39.2, 0, 6, mats.steel, mats.concrete);
  const bartonBenchY = getH(bartonX + 12.5, bartonZ - 39.2) - bartonY;
  addBench(barton, 12.5, bartonBenchY, -39.2, 0, mats.wood, mats.jetBlack);

  anchors.bartonHall = new THREE.Vector3(bartonX, bartonY, bartonZ);

  // =========================================================================
  // 5. STOCKING HALL & CORNELL DAIRY BAR — x = 815, z = -35
  // =========================================================================
  const stockingX = 815;
  const stockingZ = -35;
  const stockingY = getH(stockingX, stockingZ);
  const stocking = new THREE.Group();
  stocking.name = 'stockingHallDairyBar';
  stocking.position.set(stockingX, stockingY, stockingZ);
  group.add(stocking);

  // Sunken foundation
  placeMesh(stocking, new THREE.BoxGeometry(48, 4.2, 28), mats.darkConcrete, 0, -1.7, 0);
  // Main collegiate food-science building
  placeMesh(stocking, new THREE.BoxGeometry(44, 13.0, 24), mats.redBrick, 0, 6.8, 0);
  placeMesh(stocking, new THREE.BoxGeometry(45.2, 1.0, 25.2), mats.limestone, 0, 13.6, 0);
  // Modern glass atrium facade facing West & framed mullioned windows on N/S
  placeMesh(stocking, new THREE.BoxGeometry(0.45, 9.5, 16), mats.mullionGlass, -22.1, 6.2, 0, false);
  makeWindowGrid(stocking, mats.mullionGlass, 7, 2, 34, 5.2, 2.6, 2.4, 0.35, 0, 7.2, 12.1, 0, mats.limestone);
  makeWindowGrid(stocking, mats.mullionGlass, 7, 2, 34, 5.2, 2.6, 2.4, 0.35, 0, 7.2, -12.1, 0, mats.limestone);

  // Cornell Dairy Bar Pavilion projecting on West/SW corner
  const dairyPavilion = new THREE.Group();
  dairyPavilion.position.set(-24.5, 0, 4);
  stocking.add(dairyPavilion);
  placeMesh(dairyPavilion, new THREE.BoxGeometry(8.5, 5.4, 14.5), mats.creamStone, 0, 2.9, 0);
  placeMesh(dairyPavilion, new THREE.BoxGeometry(0.35, 3.0, 11.5), mats.mullionGlass, -4.3, 2.5, 0, false);
  // Dairy Bar entrance steps, handrail & recessed double doors
  addEntranceStoop(dairyPavilion, {
    x: -4.25,
    y: 0.1,
    z: 0,
    rotY: -Math.PI / 2,
    width: 5.4,
    steps: 2,
    stepRise: 0.22,
    stepRun: 0.55,
    doorW: 3.0,
    doorH: 2.5,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.darkConcrete,
    glassMat: mats.mullionGlass,
    lampMat: mats.warmLamp,
  });
  // Outdoor Dairy Bar patio café tables with Carnelian umbrellas (grounded on terrain)
  for (const [ox, oz] of [[-10.2, -5.2], [-10.2, 5.2], [-14.0, -4.5]]) {
    const ty = getH(stockingX - 24.5 + ox, stockingZ + 4 + oz) - stockingY;
    const tbl = new THREE.Group();
    tbl.position.set(ox, ty, oz);
    placeMesh(tbl, new THREE.CylinderGeometry(0.08, 0.14, 0.9, 8), mats.steel, 0, 0.45, 0, false);
    placeMesh(tbl, new THREE.CylinderGeometry(0.85, 0.85, 0.08, 12), mats.crispWhite, 0, 0.92, 0);
    placeMesh(tbl, new THREE.CylinderGeometry(0.04, 0.04, 2.45, 6), mats.steel, 0, 1.35, 0, false);
    placeMesh(tbl, new THREE.ConeGeometry(1.45, 0.55, 8), mats.carnelian, 0, 2.55, 0);
    dairyPavilion.add(tbl);
  }

  // Crisp red-and-white striped Dairy Bar awning (12 alternating angled slats)
  const stripeCount = 12;
  const awningLen = 14.0;
  const slatW = awningLen / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const az = -awningLen / 2 + (i + 0.5) * slatW;
    const mat = i % 2 === 0 ? mats.carnelian : mats.crispWhite;
    const slat = placeMesh(dairyPavilion, new THREE.BoxGeometry(3.4, 0.16, slatW), mat, -5.8, 4.4, az);
    slat.rotation.z = 0.28;
    // Vertical valance flap
    placeMesh(dairyPavilion, new THREE.BoxGeometry(0.14, 0.65, slatW), mat, -7.4, 3.65, az, false);
  }

  // Glowing "CORNELL DAIRY BAR" marquee sign
  const dairySignMat = registerSign('CORNELL DAIRY BAR', '#B31B1B', '#FFFFFF', 768, 128, 0.55);
  placeMesh(dairyPavilion, new THREE.BoxGeometry(0.35, 1.75, 12.2), dairySignMat, -4.45, 5.95, 0, false);

  // Whimsical GIANT 3D SWIRL ICE CREAM CONE sculpture out front
  const coneX = stockingX - 36;
  const coneZ = stockingZ + 4;
  const coneY = getH(coneX, coneZ);
  const coneMonument = new THREE.Group();
  coneMonument.name = 'dairyBarIceCreamCone';
  coneMonument.position.set(coneX, coneY, coneZ);
  group.add(coneMonument);

  // Grounded circular plaza plinth
  placeMesh(coneMonument, new THREE.CylinderGeometry(2.6, 3.0, 3.0, 14), mats.limestone, 0, -1.0, 0);
  placeMesh(coneMonument, new THREE.CylinderGeometry(2.0, 2.2, 0.7, 14), mats.carnelian, 0, 0.85, 0);

  const iceCreamPivot = new THREE.Group();
  iceCreamPivot.position.set(0, 1.2, 0);
  coneMonument.add(iceCreamPivot);

  // Inverted waffle cone
  const coneMesh = placeMesh(iceCreamPivot, new THREE.ConeGeometry(1.25, 3.2, 14), mats.waffleCone, 0, 1.65, 0);
  coneMesh.rotation.x = Math.PI;
  // Crisp white paper cone collar
  placeMesh(iceCreamPivot, new THREE.CylinderGeometry(1.18, 0.85, 0.9, 14, 1, true), mats.crispWhite, 0, 2.1, 0, false);

  // 4 stacked soft-serve swirl tiers (vanilla + berry-carnelian swirl)
  const swirlSpecs = [
    { r: 1.15, tube: 0.42, y: 3.35, mat: mats.vanillaSwirl },
    { r: 0.92, tube: 0.38, y: 3.92, mat: mats.berrySwirl },
    { r: 0.68, tube: 0.33, y: 4.45, mat: mats.vanillaSwirl },
    { r: 0.42, tube: 0.26, y: 4.92, mat: mats.berrySwirl },
  ];
  for (const s of swirlSpecs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(s.r, s.tube, 10, 18), s.mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = s.y;
    ring.castShadow = true;
    iceCreamPivot.add(ring);
  }
  // Curly soft-serve tip + shiny Carnelian Red cherry on top
  const tip = placeMesh(iceCreamPivot, new THREE.ConeGeometry(0.48, 0.95, 12), mats.vanillaSwirl, 0, 5.45, 0);
  tip.rotation.z = 0.22;
  placeMesh(iceCreamPivot, new THREE.SphereGeometry(0.32, 10, 10), mats.carnelian, 0.28, 5.75, 0.15);

  anchors.dairyBar = new THREE.Vector3(stockingX - 24, stockingY + 1, stockingZ + 4);

  // =========================================================================
  // 6. BAILEY HALL — x = 368.7, z = -135.7
  // =========================================================================
  const baileyX = 368.7;
  const baileyZ = -135.7;
  const baileyY = getH(baileyX, baileyZ);
  const bailey = new THREE.Group();
  bailey.name = 'baileyHall';
  bailey.position.set(baileyX, baileyY, baileyZ);
  group.add(bailey);

  // Paved Bailey Plaza terrace & grounded plinth
  placeMesh(bailey, new THREE.BoxGeometry(44, 4.0, 54), mats.limestone, 0, -1.7, 6);
  // Wide neoclassical entry steps on South plaza face with triple bronze handrails
  for (let i = 0; i < 4; i++) {
    placeMesh(bailey, new THREE.BoxGeometry(24 + i * 1.4, 0.4, 1.5), mats.creamStone, 0, 0.4 + (3 - i) * 0.35, 19.5 + i * 1.3);
  }
  const baileyRailLen = Math.hypot(4.2, 1.15);
  const baileyRailSlope = Math.atan2(1.15, 4.2);
  for (const rx of [-11.5, 0, 11.5]) {
    placeMesh(bailey, new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), mats.bronze, rx, 2.15, 19.3, false);
    placeMesh(bailey, new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), mats.bronze, rx, 1.05, 23.5, false);
    const bar = placeMesh(bailey, new THREE.CylinderGeometry(0.045, 0.045, baileyRailLen, 6), mats.bronze, rx, 2.08, 21.4, false);
    bar.rotation.x = Math.PI / 2 + baileyRailSlope;
  }
  // Bailey Plaza planters, benches & grounded bike rack
  addPlanter(bailey, -14.8, 0.3, 22.0, 2.2, 2.2, mats.limestone, mats.soil, mats.foliage);
  addPlanter(bailey, 14.8, 0.3, 22.0, 2.2, 2.2, mats.limestone, mats.soil, mats.foliage);
  addBench(bailey, -15.5, 0.3, 26.5, 0, mats.wood, mats.jetBlack);
  addBench(bailey, 15.5, 0.3, 26.5, 0, mats.wood, mats.jetBlack);
  const baileyRackY = getH(baileyX + 18.5, baileyZ + 29.5) - baileyY;
  addBikeRack(bailey, 18.5, baileyRackY, 29.5, 0, 6, mats.steel, mats.concrete);
  // Main classical auditorium body + curved rear semi-circular apse
  placeMesh(bailey, new THREE.BoxGeometry(32, 13.5, 28), mats.creamStone, 0, 7.0, 0);
  placeMesh(bailey, new THREE.CylinderGeometry(15.5, 15.5, 13.0, 18, 1, false, Math.PI / 2, Math.PI), mats.creamStone, 0, 6.8, -14);
  // Roof parapet & slate crown
  placeMesh(bailey, new THREE.BoxGeometry(33.4, 1.1, 29.4), mats.limestone, 0, 14.1, 0);
  placeMesh(bailey, new THREE.BoxGeometry(28, 2.2, 24), mats.slateRoof, 0, 15.5, -2);

  // Grand front portico with 6 classical white Ionic columns (facing South, z = +17.8)
  for (let i = 0; i < 6; i++) {
    const cx = -11.5 + i * 4.6;
    // Column base
    placeMesh(bailey, new THREE.BoxGeometry(1.5, 0.7, 1.5), mats.crispWhite, cx, 2.0, 17.8);
    // Fluted-look crisp white column shaft
    placeMesh(bailey, new THREE.CylinderGeometry(0.52, 0.6, 10.0, 12), mats.crispWhite, cx, 7.3, 17.8);
    // Ionic capital with twin volute scrolls
    placeMesh(bailey, new THREE.BoxGeometry(1.45, 0.45, 1.3), mats.crispWhite, cx, 12.5, 17.8);
    const volL = placeMesh(bailey, new THREE.CylinderGeometry(0.24, 0.24, 1.1, 8), mats.crispWhite, cx - 0.65, 12.35, 17.8, false);
    volL.rotation.x = Math.PI / 2;
    const volR = placeMesh(bailey, new THREE.CylinderGeometry(0.24, 0.24, 1.1, 8), mats.crispWhite, cx + 0.65, 12.35, 17.8, false);
    volR.rotation.x = Math.PI / 2;
  }

  // Entablature & triangular classical pediment above columns
  placeMesh(bailey, new THREE.BoxGeometry(27.5, 1.8, 5.2), mats.crispWhite, 0, 13.7, 16.5);
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-14.2, 0);
  pedimentShape.lineTo(14.2, 0);
  pedimentShape.lineTo(0, 4.2);
  pedimentShape.closePath();
  const pedimentGeo = new THREE.ExtrudeGeometry(pedimentShape, { depth: 5.0, bevelEnabled: false });
  placeMesh(bailey, pedimentGeo, mats.crispWhite, 0, 14.6, 14.0);

  // "BAILEY HALL" frieze sign & warm mullioned auditorium lobby doors behind colonnade
  const baileySignMat = registerSign('BAILEY HALL', '#FFFFFF', '#B31B1B', 512, 96, 0.25);
  placeMesh(bailey, new THREE.BoxGeometry(11, 1.15, 0.2), baileySignMat, 0, 13.7, 19.2, false);
  makeWindowGrid(bailey, mats.mullionGlass, 5, 1, 19, 0, 2.4, 6.4, 0.35, 0, 6.2, 14.1, 0, mats.crispWhite);
  for (const dx of [-4.75, 0, 4.75]) {
    placeMesh(bailey, new THREE.BoxGeometry(2.7, 3.2, 0.42), mats.bronze, dx, 3.3, 14.15);
    placeMesh(bailey, new THREE.BoxGeometry(2.2, 2.7, 0.16), mats.mullionGlass, dx, 3.3, 14.34, false);
  }

  anchors.baileyHall = new THREE.Vector3(baileyX, baileyY, baileyZ);

  // =========================================================================
  // 7. MANN LIBRARY — x = 683.3, z = -83.0
  // =========================================================================
  const mannX = 683.3;
  const mannZ = -83.0;
  const mannY = getH(mannX, mannZ);
  const mann = new THREE.Group();
  mann.name = 'mannLibrary';
  mann.position.set(mannX, mannY, mannZ);
  group.add(mann);

  // Sunken foundation & Ag Quad entrance terrace
  placeMesh(mann, new THREE.BoxGeometry(30, 4.2, 52), mats.darkConcrete, 0, -1.7, 0);
  // Main 4-story limestone & brick library volume (oriented N-S overlooking Ag Quad to the West)
  placeMesh(mann, new THREE.BoxGeometry(24, 15.2, 46), mats.limestone, 0, 7.9, 0);
  // Recessed glass top reading-room penthouse
  placeMesh(mann, new THREE.BoxGeometry(19, 3.8, 38), mats.nightWindow, 0, 17.3, 0);
  placeMesh(mann, new THREE.BoxGeometry(20.6, 0.8, 39.6), mats.slateRoof, 0, 19.5, 0);

  // Horizontal mid-century Stripped Classicism spandrel bands & continuous vertical limestone piers
  for (const hy of [4.6, 9.2, 13.8]) {
    placeMesh(mann, new THREE.BoxGeometry(24.7, 0.65, 46.7), mats.creamStone, 0, hy, 0);
    placeMesh(mann, new THREE.BoxGeometry(24.3, 0.95, 42.5), mats.darkBronzeSpandrel, 0, hy + 0.72, 0, false);
  }
  const mannPierGeo = new THREE.BoxGeometry(0.65, 15.2, 1.05);
  for (let i = -4; i <= 4; i++) {
    const pz = i * 4.75;
    placeMesh(mann, mannPierGeo, mats.creamStone, -12.25, 7.9, pz);
    placeMesh(mann, mannPierGeo, mats.creamStone, 12.25, 7.9, pz);
  }
  // Tall reading-room curtain-wall windows on West (Ag Quad) & East faces
  makeWindowGrid(mann, mats.mullionGlass, 8, 3, 33.25, 9.0, 2.9, 2.7, 0.35, -12.1, 8.0, 0, Math.PI / 2);
  makeWindowGrid(mann, mats.mullionGlass, 8, 3, 33.25, 9.0, 2.9, 2.7, 0.35, 12.1, 8.0, 0, Math.PI / 2);

  // Monumental West Ag Quad entrance canopy, granite steps, bronze handrails, doors & bike rack
  placeMesh(mann, new THREE.BoxGeometry(5.6, 0.55, 16.4), mats.creamStone, -14.6, 4.75, 0);
  placeMesh(mann, new THREE.BoxGeometry(5.8, 0.35, 16.6), mats.carnelian, -14.6, 4.35, 0);
  for (const cz of [-6.8, -2.6, 2.6, 6.8]) {
    placeMesh(mann, new THREE.CylinderGeometry(0.26, 0.3, 4.4, 8), mats.crispWhite, -16.8, 2.2, cz);
  }
  const mannSignMat = registerSign('MANN LIBRARY', '#111111', '#FFFFFF', 512, 96, 0.3);
  placeMesh(mann, new THREE.BoxGeometry(0.2, 1.25, 10.5), mannSignMat, -17.55, 5.15, 0, false);
  addEntranceStoop(mann, {
    x: -12.1,
    y: 0.15,
    z: 0,
    rotY: -Math.PI / 2,
    width: 10.2,
    steps: 4,
    stepRise: 0.22,
    stepRun: 0.58,
    doorW: 5.2,
    doorH: 3.1,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.darkConcrete,
    glassMat: mats.mullionGlass,
    lampMat: mats.warmLamp,
    centerRail: true,
  });
  addPlanter(mann, -16.2, 0.1, -9.2, 1.8, 2.4, mats.limestone, mats.soil, mats.foliage);
  addPlanter(mann, -16.2, 0.1, 9.2, 1.8, 2.4, mats.limestone, mats.soil, mats.foliage);
  const mannBenchY = getH(mannX - 19.2, mannZ - 8.5) - mannY;
  addBench(mann, -19.2, mannBenchY, -8.5, Math.PI / 2, mats.wood, mats.jetBlack);
  const mannRackY = getH(mannX - 19.5, mannZ + 9.5) - mannY;
  addBikeRack(mann, -19.5, mannRackY, 9.5, Math.PI / 2, 7, mats.steel, mats.concrete);

  anchors.mannLibrary = new THREE.Vector3(mannX, mannY, mannZ);

  // =========================================================================
  // 8. THE STATLER HOTEL — OSM center (194.3, 183.6) (East side of Feeney Way / East Ave)
  // =========================================================================
  const statlerX = 194.3;
  const statlerZ = 183.6;
  const statlerY = getH(statlerX, statlerZ);
  const statler = new THREE.Group();
  statler.name = 'statlerHotel';
  statler.position.set(statlerX, statlerY, statlerZ);
  group.add(statler);

  // Sunken limestone foundation & stepped terrace podium
  placeMesh(statler, new THREE.BoxGeometry(36, 4.6, 38), mats.darkConcrete, 2, -2.1, 0);
  placeMesh(statler, new THREE.BoxGeometry(28, 7.2, 34), mats.limestone, -6, 3.6, 0);

  // Main 9-story cream limestone hotel tower (David Sheffield, 1987) with authentic pink granite bands
  placeMesh(statler, new THREE.BoxGeometry(22, 29.0, 22), mats.limestone, 3, 14.5, 0);
  // Signature horizontal bands of pink granite at 3rd-story belt course & 9th-story frieze
  placeMesh(statler, new THREE.BoxGeometry(22.6, 0.85, 22.6), mats.pinkGranite, 3, 7.6, 0);
  placeMesh(statler, new THREE.BoxGeometry(22.6, 0.75, 22.6), mats.pinkGranite, 3, 26.8, 0);
  placeMesh(statler, new THREE.BoxGeometry(23.2, 1.15, 23.2), mats.creamStone, 3, 29.4, 0);
  placeMesh(statler, new THREE.BoxGeometry(23.5, 0.45, 23.5), mats.pinkGranite, 3, 28.65, 0);
  placeMesh(statler, new THREE.BoxGeometry(14, 3.2, 12), mats.concrete, 3, 31.2, 0);

  // Crisp recessed sky-reflective hotel room windows with architectural mullions on all 4 faces
  makeWindowGrid(statler, mats.mullionGlass, 6, 7, 17, 18.8, 1.65, 1.8, 0.3, 3, 17.6, 11.1, 0, mats.creamStone);
  makeWindowGrid(statler, mats.mullionGlass, 6, 7, 17, 18.8, 1.65, 1.8, 0.3, 3, 17.6, -11.1, 0, mats.creamStone);
  makeWindowGrid(statler, mats.mullionGlass, 6, 7, 17, 18.8, 1.65, 1.8, 0.3, -8.1, 17.6, 0, Math.PI / 2, mats.creamStone);
  makeWindowGrid(statler, mats.mullionGlass, 6, 5, 17, 13.5, 1.65, 1.8, 0.3, 14.1, 20.2, 0, Math.PI / 2, mats.creamStone);

  // Lower 3-story Statler Hall / banquet wing to the East with Stripped Classical pilasters & bronze spandrels
  placeMesh(statler, new THREE.BoxGeometry(20, 11.2, 24), mats.limestone, 18, 5.9, 2);
  placeMesh(statler, new THREE.BoxGeometry(20.6, 0.75, 24.6), mats.creamStone, 18, 11.8, 2);
  for (let i = -2; i <= 2; i++) {
    placeMesh(statler, new THREE.BoxGeometry(0.7, 11.0, 0.5), mats.creamStone, 18 + i * 3.75, 5.8, 14.2);
    placeMesh(statler, new THREE.BoxGeometry(0.7, 11.0, 0.5), mats.creamStone, 18 + i * 3.75, 5.8, -10.2);
  }
  makeWindowGrid(statler, mats.mullionGlass, 5, 2, 15, 4.4, 2.0, 2.2, 0.35, 18, 6.2, 14.1, 0, mats.darkBronzeSpandrel);
  makeWindowGrid(statler, mats.mullionGlass, 5, 2, 15, 4.4, 2.0, 2.2, 0.35, 18, 6.2, -10.1, 0, mats.darkBronzeSpandrel);

  // Modernized steel-and-glass porte-cochère & red-awning hotel entrance on West arrival side (2022 Handel Architects)
  const porte = new THREE.Group();
  porte.position.set(-18.5, 0, 0);
  statler.add(porte);

  // Sleek steel-and-glass canopy deck supported by exposed concrete arrival pylon & slender steel columns
  placeMesh(porte, new THREE.BoxGeometry(9.8, 0.65, 14.0), mats.steel, 0, 5.55, 0);
  placeMesh(porte, new THREE.BoxGeometry(8.8, 0.25, 12.8), mats.mullionGlass, 0, 5.9, 0, false);
  // Sculptural exposed concrete pylon in a landscaped median island on the West side
  placeMesh(porte, new THREE.BoxGeometry(1.6, 5.4, 3.6), mats.concrete, -3.9, 2.7, 0);
  addPlanter(porte, -3.9, 0.1, -3.8, 1.9, 3.2, mats.graniteStep, mats.soil, mats.foliage);
  addPlanter(porte, -3.9, 0.1, 3.8, 1.9, 3.2, mats.graniteStep, mats.soil, mats.foliage);
  for (const [px, pz] of [
    [-3.8, -6.2],
    [-3.8, 6.2],
    [3.8, -6.2],
    [3.8, 6.2],
  ]) {
    placeMesh(porte, new THREE.CylinderGeometry(0.28, 0.34, 5.4, 10), mats.steel, px, 2.7, pz);
  }
  // Signature Carnelian Red hotel awning extending from lobby under porte-cochère
  const awning = placeMesh(porte, new THREE.BoxGeometry(5.2, 0.3, 7.6), mats.carnelian, 1.6, 4.15, 0);
  awning.rotation.z = 0.14;
  placeMesh(porte, new THREE.BoxGeometry(0.2, 0.75, 7.6), mats.carnelian, -1.0, 3.55, 0, false);

  // Glowing "THE STATLER HOTEL" fascia sign
  const statlerSignMat = registerSign('THE STATLER HOTEL', '#B31B1B', '#FFFFFF', 640, 112, 0.4);
  placeMesh(porte, new THREE.BoxGeometry(0.22, 1.25, 10.6), statlerSignMat, -5.0, 5.55, 0, false);
  // Grounded lobby steps, bronze handrails & recessed glass revolving lobby doors
  addEntranceStoop(porte, {
    x: 4.4,
    y: 0.05,
    z: 0,
    rotY: -Math.PI / 2,
    width: 7.4,
    steps: 2,
    stepRise: 0.2,
    stepRun: 0.55,
    doorW: 4.8,
    doorH: 3.1,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.bronze,
    glassMat: mats.mullionGlass,
    lampMat: mats.warmLamp,
  });
  addBench(porte, 2.4, 0.1, -8.2, Math.PI / 2, mats.wood, mats.jetBlack);
  addBench(porte, 2.4, 0.1, 8.2, Math.PI / 2, mats.wood, mats.jetBlack);

  anchors.statlerHotel = new THREE.Vector3(statlerX, statlerY, statlerZ);

  // =========================================================================
  // 9. TEAGLE HALL — Campus Rd (South) Georgian Portico, 5 Granite Steps,
  //    Triple Bronze Handrails, Arched Gym Windows & Stone Wall Clock
  //    OSM footprint: x=[411.4, 497.2], z=[218.5, 274.8], Campus Rd at z~305
  // =========================================================================
  {
    const tx = 458.6;
    const tz = 275.05;
    const ty = getH(tx, tz + 3.0);
    const teagle = new THREE.Group();
    teagle.name = 'teagleCampusRdPortico';
    teagle.position.set(tx, ty, tz);
    group.add(teagle);

    // Grounded limestone portico plinth (sunk 1.8m for East Hill slope)
    placeMesh(teagle, new THREE.BoxGeometry(17.4, 2.8, 5.4), mats.limestone, 0, -0.2, 2.4);
    // 4 fluted Indiana-limestone columns with bases & capitals facing Campus Rd (+Z)
    for (const cx of [-6.4, -2.2, 2.2, 6.4]) {
      placeMesh(teagle, new THREE.BoxGeometry(1.35, 0.6, 1.35), mats.creamStone, cx, 1.45, 4.3);
      placeMesh(teagle, new THREE.CylinderGeometry(0.44, 0.52, 7.6, 12), mats.creamStone, cx, 5.55, 4.3);
      placeMesh(teagle, new THREE.BoxGeometry(1.35, 0.45, 1.35), mats.creamStone, cx, 9.55, 4.3);
    }
    // Portico entablature, cornice & classical triangular pediment
    placeMesh(teagle, new THREE.BoxGeometry(17.6, 1.45, 5.6), mats.creamStone, 0, 10.45, 2.6);
    placeMesh(teagle, new THREE.BoxGeometry(18.0, 0.35, 5.9), mats.limestone, 0, 11.3, 2.6);
    const teaglePed = new THREE.Shape();
    teaglePed.moveTo(-8.8, 0);
    teaglePed.lineTo(8.8, 0);
    teaglePed.lineTo(0, 2.75);
    teaglePed.closePath();
    placeMesh(teagle, new THREE.ExtrudeGeometry(teaglePed, { depth: 5.3, bevelEnabled: false }), mats.creamStone, 0, 11.45, -0.05);

    // Carved "TEAGLE HALL" frieze sign & Cornell Athletics accent bar
    const teagleSignMat = registerSign('TEAGLE HALL', '#E6DFD3', '#231F20', 512, 96, 0.22);
    placeMesh(teagle, new THREE.BoxGeometry(8.6, 0.92, 0.16), teagleSignMat, 0, 10.45, 5.45, false);

    // Wide 5-step granite entrance stairs + triple bronze handrails + recessed double doors
    addEntranceStoop(teagle, {
      x: 0,
      y: 0.0,
      z: 4.85,
      rotY: 0,
      width: 14.6,
      steps: 5,
      stepRise: 0.24,
      stepRun: 0.54,
      doorW: 4.8,
      doorH: 3.4,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.archedGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });

    // Teagle's signature exterior circular stone wall clock above the South facade (clear of buttresses)
    const clockFace = new THREE.Group();
    clockFace.position.set(11.4, 9.4, 0.28);
    placeMesh(clockFace, new THREE.CylinderGeometry(1.15, 1.22, 0.28, 16), mats.creamStone, 0, 0, 0, false).rotation.x = Math.PI / 2;
    placeMesh(clockFace, new THREE.CylinderGeometry(0.92, 0.92, 0.32, 16), mats.crispWhite, 0, 0, 0.03, false).rotation.x = Math.PI / 2;
    placeMesh(clockFace, new THREE.BoxGeometry(0.08, 0.62, 0.06), mats.jetBlack, 0, 0.22, 0.2, false);
    const minHand = placeMesh(clockFace, new THREE.BoxGeometry(0.07, 0.48, 0.06), mats.jetBlack, 0.18, 0.05, 0.21, false);
    minHand.rotation.z = -1.2;
    teagle.add(clockFace);

    // Arched 2nd-story gymnasium windows flanking the South portico (cleanly outside z=274.8)
    makeWindowGrid(teagle, mats.archedGlass, 3, 1, 15.0, 0, 2.5, 4.2, 0.28, -20.5, 7.6, 0.12, 0, mats.creamStone);
    makeWindowGrid(teagle, mats.archedGlass, 3, 1, 15.0, 0, 2.5, 4.2, 0.28, 22.0, 7.6, 0.12, 0, mats.creamStone);

    // Campus Rd arrival planters, benches & grounded 7-slot bike rack
    addPlanter(teagle, -9.8, 0.05, 6.2, 2.2, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(teagle, 9.8, 0.05, 6.2, 2.2, 1.6, mats.limestone, mats.soil, mats.foliage);
    const benchLY = getH(tx - 13.5, tz + 10.5) - ty;
    const benchRY = getH(tx + 13.5, tz + 10.5) - ty;
    addBench(teagle, -13.5, benchLY, 10.5, 0, mats.wood, mats.jetBlack);
    addBench(teagle, 13.5, benchRY, 10.5, 0, mats.wood, mats.jetBlack);
    const rackY = getH(tx + 18.5, tz + 9.2) - ty;
    addBikeRack(teagle, 18.5, rackY, 9.2, 0, 7, mats.steel, mats.concrete);

    anchors.teagleHall = new THREE.Vector3(tx, ty, tz + 6);
  }

  // =========================================================================
  // 10. PLANT SCIENCE AG QUAD PORTICO & 1931 TOWER RD GLASS GREENHOUSE RANGE
  //     Plant Science OSM: x=[556.7, 692.9], z=[-57.1, -6.2]
  //     Greenhouse open court: x=[576..626], z=[6..34] (North of Tower Rd z=45.7)
  // =========================================================================
  {
    const psX = 624.8;
    const psZ = -57.25;
    const psY = getH(psX, psZ - 2.0);
    const plantSci = new THREE.Group();
    plantSci.name = 'plantSciencePortico';
    plantSci.position.set(psX, psY, psZ);
    group.add(plantSci);

    // Stripped-Classical limestone entrance surround facing North (-Z) onto Ag Quad
    placeMesh(plantSci, new THREE.BoxGeometry(13.8, 10.2, 2.6), mats.limestone, 0, 4.9, -1.2);
    placeMesh(plantSci, new THREE.BoxGeometry(14.6, 0.85, 3.1), mats.creamStone, 0, 10.25, -1.2);
    for (const px of [-5.8, -3.4, 3.4, 5.8]) {
      placeMesh(plantSci, new THREE.BoxGeometry(0.85, 9.6, 0.65), mats.creamStone, px, 4.9, -2.55);
    }
    const psSignMat = registerSign('PLANT SCIENCE', '#E6DFD3', '#231F20', 512, 96, 0.22);
    placeMesh(plantSci, new THREE.BoxGeometry(8.8, 1.05, 0.16), psSignMat, 0, 8.65, -2.6, false);

    addEntranceStoop(plantSci, {
      x: 0,
      y: 0.0,
      z: -2.5,
      rotY: Math.PI,
      width: 9.2,
      steps: 4,
      stepRise: 0.23,
      stepRun: 0.55,
      doorW: 4.4,
      doorH: 3.2,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(plantSci, -7.8, 0.05, -3.6, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(plantSci, 7.8, 0.05, -3.6, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    const psBenchY = getH(psX - 11.5, psZ - 6.5) - psY;
    addBench(plantSci, -11.5, psBenchY, -6.5, Math.PI, mats.wood, mats.jetBlack);
    const psRackY = getH(psX + 12.2, psZ - 6.5) - psY;
    addBikeRack(plantSci, 12.2, psRackY, -6.5, 0, 6, mats.steel, mats.concrete);

    // 1931 Liberty Hyde Bailey Palm House & Tower Rd Glass Greenhouse Range (3 gabled bays)
    const ghRange = new THREE.Group();
    ghRange.name = 'towerRdGlassGreenhouses';
    const ghCenterX = 600.0;
    const ghCenterZ = 18.0;
    const ghBaseY = getH(ghCenterX, ghCenterZ);
    ghRange.position.set(ghCenterX, ghBaseY, ghCenterZ);
    group.add(ghRange);

    const bayXs = [-14.0, 0.0, 14.0];
    const bayW = 11.6;
    const bayD = 24.0;
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-bayW / 2, 0);
    gableShape.lineTo(bayW / 2, 0);
    gableShape.lineTo(0, 3.2);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: bayD, bevelEnabled: false });
    gableGeo.translate(0, 0, -bayD / 2);

    const mullionGeo = new THREE.BoxGeometry(0.14, 3.2, 0.14);
    for (let bi = 0; bi < bayXs.length; bi++) {
      const bx = bayXs[bi];
      const by = getH(ghCenterX + bx, ghCenterZ) - ghBaseY;
      const bay = new THREE.Group();
      bay.position.set(bx, by, 0);
      // Grounded concrete/limestone knee wall (sunk 1.4m for slope)
      placeMesh(bay, new THREE.BoxGeometry(bayW + 0.3, 2.5, bayD + 0.3), mats.limestone, 0, -0.15, 0);
      // Translucent sky-reflective glasshouse walls & pitched gable roof
      placeMesh(bay, new THREE.BoxGeometry(bayW, 3.1, bayD), mats.greenhouseGlass, 0, 2.65, 0, false);
      placeMesh(bay, gableGeo, mats.greenhouseGlass, 0, 4.2, 0, false);
      // Crisp white steel ridge beam, eaves & structural glazing bars
      placeMesh(bay, new THREE.BoxGeometry(0.28, 0.32, bayD + 0.4), mats.crispWhite, 0, 7.45, 0, false);
      placeMesh(bay, new THREE.BoxGeometry(0.2, 0.2, bayD + 0.3), mats.crispWhite, -bayW / 2, 4.2, 0, false);
      placeMesh(bay, new THREE.BoxGeometry(0.2, 0.2, bayD + 0.3), mats.crispWhite, bayW / 2, 4.2, 0, false);
      for (let mz = -10; mz <= 10; mz += 4) {
        placeMesh(bay, mullionGeo, mats.crispWhite, -bayW / 2 - 0.04, 2.65, mz, false);
        placeMesh(bay, mullionGeo, mats.crispWhite, bayW / 2 + 0.04, 2.65, mz, false);
      }
      // Interior lush botanical plant beds visible through the glazing
      placeMesh(bay, new THREE.BoxGeometry(3.2, 1.35, bayD - 4.0), mats.foliage, -2.8, 1.9, 0, false);
      placeMesh(bay, new THREE.BoxGeometry(3.2, 1.55, bayD - 4.0), mats.foliage, 2.8, 2.0, 0, false);
      ghRange.add(bay);
    }
    // Cross-connecting headhouse corridor linking all 3 greenhouse bays on the North side
    placeMesh(ghRange, new THREE.BoxGeometry(42.0, 3.8, 4.2), mats.limestone, 0, 1.7, -13.5);
    placeMesh(ghRange, new THREE.BoxGeometry(42.4, 0.45, 4.6), mats.slateRoof, 0, 3.8, -13.5);
    // Low limestone Minns Garden / Greenhouse border wall & plaque facing Tower Rd (+Z)
    const wallY = getH(ghCenterX, ghCenterZ + 17.0) - ghBaseY;
    placeMesh(ghRange, new THREE.BoxGeometry(44.0, 1.6, 0.75), mats.limestone, 0, wallY + 0.1, 17.0);
    placeMesh(ghRange, new THREE.BoxGeometry(44.4, 0.2, 0.95), mats.creamStone, 0, wallY + 0.95, 17.0);
    const ghSignMat = registerSign('PLANT SCIENCE GREENHOUSES', '#111111', '#FFFFFF', 640, 96, 0.25);
    placeMesh(ghRange, new THREE.BoxGeometry(7.2, 0.9, 0.16), ghSignMat, 0, wallY + 0.45, 17.46, false);

    anchors.plantScienceGreenhouses = new THREE.Vector3(ghCenterX, ghBaseY, ghCenterZ);
  }

  // =========================================================================
  // 11. AG QUAD NORTH RIM — WARREN HALL (1933 BEAUX-ARTS) & CALDWELL HALL (1913)
  //     Warren OSM recess: x=[599.5, 622.6], z=-124.8 (facing South +Z onto Ag Quad)
  //     Caldwell OSM South face: x=[498.0, 541.8], z=-129.4 (facing South +Z)
  // =========================================================================
  {
    // Warren Hall coupled-column Beaux-Arts central limestone entry pavilion
    const wx = 611.0;
    const wz = -124.6;
    const wy = getH(wx, wz + 3.0);
    const warren = new THREE.Group();
    warren.name = 'warrenHallPortico';
    warren.position.set(wx, wy, wz);
    group.add(warren);

    placeMesh(warren, new THREE.BoxGeometry(15.6, 2.4, 4.4), mats.limestone, 0, -0.1, 1.9);
    // Signature coupled (paired) Ionic columns on left & right of central bay
    for (const cx of [-6.0, -4.4, 4.4, 6.0]) {
      placeMesh(warren, new THREE.BoxGeometry(1.15, 0.55, 1.15), mats.creamStone, cx, 1.35, 3.5);
      placeMesh(warren, new THREE.CylinderGeometry(0.4, 0.46, 8.2, 10), mats.creamStone, cx, 5.7, 3.5);
      placeMesh(warren, new THREE.BoxGeometry(1.2, 0.45, 1.2), mats.creamStone, cx, 9.95, 3.5);
    }
    placeMesh(warren, new THREE.BoxGeometry(16.0, 1.5, 4.8), mats.creamStone, 0, 10.9, 2.0);
    placeMesh(warren, new THREE.BoxGeometry(16.4, 0.4, 5.1), mats.limestone, 0, 11.8, 2.0);
    const warrenSignMat = registerSign('WARREN HALL', '#E6DFD3', '#231F20', 512, 96, 0.22);
    placeMesh(warren, new THREE.BoxGeometry(8.0, 0.95, 0.16), warrenSignMat, 0, 10.9, 4.46, false);

    addEntranceStoop(warren, {
      x: 0,
      y: 0.0,
      z: 3.9,
      rotY: 0,
      width: 11.4,
      steps: 4,
      stepRise: 0.24,
      stepRun: 0.56,
      doorW: 4.8,
      doorH: 3.3,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(warren, -8.4, 0.05, 5.4, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(warren, 8.4, 0.05, 5.4, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addBench(warren, -9.2, getH(wx - 9.2, wz + 9.2) - wy, 9.2, 0, mats.wood, mats.jetBlack);
    addBikeRack(warren, 9.5, getH(wx + 9.5, wz + 9.2) - wy, 9.2, 0, 6, mats.steel, mats.concrete);
    anchors.warrenHall = new THREE.Vector3(wx, wy, wz + 5);

    // Caldwell Hall 1913 Colonial Revival South Entrance Portico
    const cx = 520.0;
    const cz = -129.3;
    const cy = getH(cx, cz + 2.5);
    const caldwell = new THREE.Group();
    caldwell.name = 'caldwellHallPortico';
    caldwell.position.set(cx, cy, cz);
    group.add(caldwell);

    placeMesh(caldwell, new THREE.BoxGeometry(9.6, 2.0, 3.6), mats.limestone, 0, -0.1, 1.5);
    for (const px of [-3.4, -2.2, 2.2, 3.4]) {
      placeMesh(caldwell, new THREE.CylinderGeometry(0.3, 0.35, 5.6, 10), mats.crispWhite, px, 3.6, 2.7);
    }
    placeMesh(caldwell, new THREE.BoxGeometry(10.0, 0.95, 3.8), mats.crispWhite, 0, 6.75, 1.6);
    const caldPed = new THREE.Shape();
    caldPed.moveTo(-5.0, 0);
    caldPed.lineTo(5.0, 0);
    caldPed.lineTo(0, 1.8);
    caldPed.closePath();
    placeMesh(caldwell, new THREE.ExtrudeGeometry(caldPed, { depth: 3.6, bevelEnabled: false }), mats.crispWhite, 0, 7.2, -0.2);
    const caldwellSignMat = registerSign('CALDWELL HALL', '#FFFFFF', '#231F20', 512, 96, 0.22);
    placeMesh(caldwell, new THREE.BoxGeometry(6.6, 0.72, 0.16), caldwellSignMat, 0, 6.75, 3.56, false);

    addEntranceStoop(caldwell, {
      x: 0,
      y: 0.0,
      z: 3.1,
      rotY: 0,
      width: 7.4,
      steps: 3,
      stepRise: 0.24,
      stepRun: 0.55,
      doorW: 3.4,
      doorH: 2.9,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.crispWhite,
      glassMat: mats.archedGlass,
      lampMat: mats.warmLamp,
    });
    addPlanter(caldwell, -5.6, 0.05, 4.2, 1.8, 1.4, mats.limestone, mats.soil, mats.foliage);
    addPlanter(caldwell, 5.6, 0.05, 4.2, 1.8, 1.4, mats.limestone, mats.soil, mats.foliage);
    addBench(caldwell, -7.8, getH(cx - 7.8, cz + 7.2) - cy, 7.2, 0, mats.wood, mats.jetBlack);
    anchors.caldwellHall = new THREE.Vector3(cx, cy, cz + 4);
  }

  // =========================================================================
  // 12. WEILL HALL (RICHARD MEIER, 2008) — White Porcelain-Enamel North Entry
  //     Canopy & NW Courtyard Louvered Brise-Soleil Pergola / Synapsis Café
  //     OSM: x=[554.2, 619.2], z=[69.8, 196.5]; open NW court at (572, 92)
  // =========================================================================
  {
    // West Courtyard cantilevered white porcelain-enamel entrance canopy (clear of Tower Rd streetscape greenhouse)
    const wnx = 589.65;
    const wnz = 92.0;
    const wny = getH(wnx - 2.5, wnz);
    const weillNorth = new THREE.Group();
    weillNorth.name = 'weillHallWestEntry';
    weillNorth.position.set(wnx, wny, wnz);
    weillNorth.rotation.y = Math.PI / 2;
    group.add(weillNorth);

    placeMesh(weillNorth, new THREE.BoxGeometry(16.0, 0.55, 5.0), mats.meierWhite, 0, 5.2, -2.3);
    // Crisp white Meier louver fins across canopy
    for (let lx = -6.8; lx <= 6.8; lx += 1.7) {
      placeMesh(weillNorth, new THREE.BoxGeometry(0.16, 0.42, 4.4), mats.meierWhite, lx, 5.55, -2.3, false);
    }
    for (const cx of [-6.8, 6.8]) {
      placeMesh(weillNorth, new THREE.CylinderGeometry(0.24, 0.24, 5.2, 12), mats.meierWhite, cx, 2.6, -4.3);
    }
    const weillSignMat = registerSign('WEILL HALL · LIFE SCIENCES', '#F4F7FA', '#182028', 640, 96, 0.25);
    placeMesh(weillNorth, new THREE.BoxGeometry(9.6, 0.85, 0.16), weillSignMat, 0, 5.2, -4.86, false);

    addEntranceStoop(weillNorth, {
      x: 0,
      y: 0.0,
      z: -0.5,
      rotY: Math.PI,
      width: 10.6,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.58,
      doorW: 5.4,
      doorH: 3.3,
      stepMat: mats.graniteStep,
      railMat: mats.steel,
      frameMat: mats.meierWhite,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addBikeRack(weillNorth, -11.2, getH(wnx - 4.5, wnz + 11.2) - wny, -4.5, 0, 7, mats.steel, mats.concrete);

    // NW Courtyard Richard Meier white louvered pergola & Synapsis Café terrace
    const wcx = 572.0;
    const wcz = 92.0;
    const wcy = getH(wcx, wcz);
    const weillCourt = new THREE.Group();
    weillCourt.name = 'weillHallMeierPergola';
    weillCourt.position.set(wcx, wcy, wcz);
    group.add(weillCourt);

    // Crisp rectilinear concrete terrace pad (sunk 1.5m)
    placeMesh(weillCourt, new THREE.BoxGeometry(24.0, 2.0, 26.0), mats.concrete, 0, -0.85, 0);
    // White Meier perimeter beams + cylindrical columns + brise-soleil louvers
    for (const [px, pz] of [[-9.5, -10.5], [9.5, -10.5], [-9.5, 0], [9.5, 0], [-9.5, 10.5], [9.5, 10.5]]) {
      placeMesh(weillCourt, new THREE.CylinderGeometry(0.24, 0.24, 5.4, 10), mats.meierWhite, px, 2.8, pz);
    }
    placeMesh(weillCourt, new THREE.BoxGeometry(20.4, 0.5, 0.5), mats.meierWhite, 0, 5.55, -10.5);
    placeMesh(weillCourt, new THREE.BoxGeometry(20.4, 0.5, 0.5), mats.meierWhite, 0, 5.55, 10.5);
    placeMesh(weillCourt, new THREE.BoxGeometry(0.5, 0.5, 21.8), mats.meierWhite, -9.5, 5.55, 0);
    placeMesh(weillCourt, new THREE.BoxGeometry(0.5, 0.5, 21.8), mats.meierWhite, 9.5, 5.55, 0);
    for (let lz = -9.0; lz <= 9.0; lz += 2.25) {
      placeMesh(weillCourt, new THREE.BoxGeometry(19.2, 0.34, 0.16), mats.meierWhite, 0, 5.65, lz, false);
    }
    // White rectilinear planters & Synapsis Café outdoor seating
    addPlanter(weillCourt, -9.8, 0.15, -11.8, 4.2, 1.5, mats.meierWhite, mats.soil, mats.foliage);
    addPlanter(weillCourt, 9.8, 0.15, -11.8, 4.2, 1.5, mats.meierWhite, mats.soil, mats.foliage);
    for (const [bx, bz] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]]) {
      placeMesh(weillCourt, new THREE.CylinderGeometry(0.07, 0.12, 0.85, 8), mats.steel, bx, 0.55, bz, false);
      placeMesh(weillCourt, new THREE.CylinderGeometry(0.9, 0.9, 0.08, 12), mats.meierWhite, bx, 1.0, bz);
    }
    addBench(weillCourt, 0, 0.15, -8.0, 0, mats.wood, mats.steel);
    addBench(weillCourt, 0, 0.15, 8.0, Math.PI, mats.wood, mats.steel);

    anchors.weillHall = new THREE.Vector3(wnx, wny, wnz - 4);
  }

  // =========================================================================
  // 13. BIOTECHNOLOGY BUILDING (SOUTH ENTRY) & PHYSICAL SCIENCES BUILDING
  //     (WEST FEENEY WAY GLASS/ZINC ATRIUM VESTIBULE)
  // =========================================================================
  {
    // Biotechnology Building (Davis, Brody 1986) South Biology Quad Entrance at (510.0, 202.35)
    const bx = 510.0;
    const bz = 202.35;
    const by = getH(bx, bz + 2.5);
    const biotech = new THREE.Group();
    biotech.name = 'biotechnologySouthEntry';
    biotech.position.set(bx, by, bz);
    group.add(biotech);

    // Signature green-tinted glass canopy + limestone & red-brick framed piers
    placeMesh(biotech, new THREE.BoxGeometry(13.6, 0.55, 4.6), mats.limestone, 0, 4.85, 2.2);
    placeMesh(biotech, new THREE.BoxGeometry(12.6, 0.2, 3.8), mats.biotechGreenGlass, 0, 5.18, 2.2, false);
    for (const px of [-6.0, 6.0]) {
      placeMesh(biotech, new THREE.BoxGeometry(1.1, 4.9, 1.1), mats.redBrick, px, 2.45, 3.9);
    }
    const bioSignMat = registerSign('BIOTECHNOLOGY BUILDING', '#1E3431', '#FFFFFF', 640, 96, 0.25);
    placeMesh(biotech, new THREE.BoxGeometry(9.2, 0.9, 0.16), bioSignMat, 0, 4.85, 4.56, false);

    addEntranceStoop(biotech, {
      x: 0,
      y: 0.0,
      z: 0.6,
      rotY: 0,
      width: 8.6,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.56,
      doorW: 4.4,
      doorH: 3.1,
      stepMat: mats.graniteStep,
      railMat: mats.steel,
      frameMat: mats.limestone,
      glassMat: mats.biotechGreenGlass,
      lampMat: mats.warmLamp,
    });
    addPlanter(biotech, -7.8, 0.05, 4.6, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(biotech, 7.8, 0.05, 4.6, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addBikeRack(biotech, -10.8, getH(bx - 10.8, bz + 6.5) - by, 6.5, 0, 6, mats.steel, mats.concrete);
    anchors.biotechnology = new THREE.Vector3(bx, by, bz + 4);

    // Physical Sciences Building (Koetter, Kim 2010) West Feeney Way Glass/Zinc Atrium Entry at (203.7, -209.5)
    const px = 203.7;
    const pz = -209.5;
    const py = getH(px - 2.5, pz);
    const psb = new THREE.Group();
    psb.name = 'physicalSciencesWestEntry';
    psb.position.set(px, py, pz);
    group.add(psb);

    // Sleek zinc-and-glass cantilevered atrium vestibule projecting West (-X)
    placeMesh(psb, new THREE.BoxGeometry(5.0, 0.55, 14.4), mats.zinc, -2.4, 5.1, 0);
    placeMesh(psb, new THREE.BoxGeometry(4.2, 0.22, 13.4), mats.mullionGlass, -2.4, 5.45, 0, false);
    for (const fz of [-6.4, -2.2, 2.2, 6.4]) {
      placeMesh(psb, new THREE.BoxGeometry(0.32, 5.1, 0.28), mats.zinc, -4.55, 2.55, fz);
    }
    const psbSignMat = registerSign('PHYSICAL SCIENCES BUILDING', '#2B3138', '#FFFFFF', 640, 96, 0.28);
    placeMesh(psb, new THREE.BoxGeometry(0.16, 0.9, 10.4), psbSignMat, -4.96, 5.1, 0, false);

    addEntranceStoop(psb, {
      x: -0.5,
      y: 0.0,
      z: 0,
      rotY: -Math.PI / 2,
      width: 9.6,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.56,
      doorW: 4.8,
      doorH: 3.2,
      stepMat: mats.graniteStep,
      railMat: mats.steel,
      frameMat: mats.zinc,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addBench(psb, -7.2, getH(px - 7.2, pz - 6.8) - py, -6.8, Math.PI / 2, mats.wood, mats.steel);
    addBikeRack(psb, -7.4, getH(px - 7.4, pz + 6.8) - py, 6.8, Math.PI / 2, 6, mats.steel, mats.concrete);
    anchors.physicalSciences = new THREE.Vector3(px - 4, py, pz);
  }

  // =========================================================================
  // 14. BARTELS HALL & RAMIN ROOM (GWATHMEY SIEGEL, 1990) — Campus Rd South
  //     Entry Arcade, Standing-Seam Barrel Canopy & Arena Plaza
  //     OSM: x=[619.9, 746.3], z=[210.8, 288.7], Campus Rd at z~305
  // =========================================================================
  {
    const bhx = 683.0;
    const bhz = 288.65;
    const bhy = getH(bhx, bhz + 3.0);
    const bartels = new THREE.Group();
    bartels.name = 'bartelsHallCampusRdEntry';
    bartels.position.set(bhx, bhy, bhz);
    group.add(bartels);

    // Precast concrete & red-brick Postmodern entry portal piers
    for (const px of [-9.4, -4.2, 4.2, 9.4]) {
      placeMesh(bartels, new THREE.BoxGeometry(1.5, 6.4, 2.2), mats.redBrick, px, 3.0, 2.6);
      placeMesh(bartels, new THREE.BoxGeometry(1.75, 0.55, 2.45), mats.creamStone, px, 6.35, 2.6);
    }
    // Signature standing-seam metal barrel-vaulted entry canopy arching upward (+Y)
    const canopyGeo = new THREE.CylinderGeometry(3.2, 3.2, 20.0, 14, 1, false, -Math.PI / 2, Math.PI);
    canopyGeo.rotateZ(Math.PI / 2);
    placeMesh(bartels, canopyGeo, mats.barrelMetal, 0, 6.75, 2.8);
    placeMesh(bartels, new THREE.BoxGeometry(20.6, 0.65, 6.5), mats.creamStone, 0, 6.45, 2.8);
    placeMesh(bartels, new THREE.BoxGeometry(20.8, 0.35, 6.7), mats.carnelian, 0, 6.0, 2.8);

    // "BARTELS HALL · NEWMAN ARENA · RAMIN ROOM" Carnelian & White banner clearly mounted on front fascia
    const bartelsSignMat = registerSign('BARTELS HALL · NEWMAN ARENA · RAMIN ROOM', '#B31B1B', '#FFFFFF', 1024, 112, 0.38);
    placeMesh(bartels, new THREE.BoxGeometry(17.4, 1.35, 0.2), bartelsSignMat, 0, 7.15, 6.22, false);

    addEntranceStoop(bartels, {
      x: 0,
      y: 0.0,
      z: 3.6,
      rotY: 0,
      width: 14.0,
      steps: 4,
      stepRise: 0.23,
      stepRun: 0.56,
      doorW: 5.8,
      doorH: 3.4,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.darkConcrete,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(bartels, -11.4, 0.05, 5.6, 2.4, 1.8, mats.limestone, mats.soil, mats.foliage);
    addPlanter(bartels, 11.4, 0.05, 5.6, 2.4, 1.8, mats.limestone, mats.soil, mats.foliage);
    addBench(bartels, -13.5, getH(bhx - 13.5, bhz + 9.2) - bhy, 9.2, 0, mats.wood, mats.jetBlack);
    addBench(bartels, 13.5, getH(bhx + 13.5, bhz + 9.2) - bhy, 9.2, 0, mats.wood, mats.jetBlack);
    addBikeRack(bartels, -18.5, getH(bhx - 18.5, bhz + 8.6) - bhy, 8.6, 0, 8, mats.steel, mats.concrete);
    anchors.bartelsHall = new THREE.Vector3(bhx, bhy, bhz + 6);
  }

  // =========================================================================
  // 15. TOWER ROAD STREETSCAPE — TCAT BUS SHELTERS, SIDEWALK BENCHES &
  //     PEDESTRIAN CROSSWALK LINKING AG QUAD / GREENHOUSES TO WEILL HALL
  // =========================================================================
  function addTowerRdTcatShelter(sx, sz, rotY, label) {
    const sy = getH(sx, sz);
    const sh = new THREE.Group();
    sh.position.set(sx, sy, sz);
    sh.rotation.y = rotY;

    // Grounded concrete bus-pad slab (sunk 1.2m so no floating edges on East Hill)
    placeMesh(sh, new THREE.BoxGeometry(5.6, 1.4, 3.0), mats.concrete, 0, -0.58, 0);
    // Dark-steel structural frame & curved roof
    for (const [px, pz] of [[-2.2, -1.0], [2.2, -1.0], [-2.2, 1.0], [2.2, 1.0]]) {
      placeMesh(sh, new THREE.BoxGeometry(0.14, 2.75, 0.14), mats.jetBlack, px, 1.48, pz);
    }
    placeMesh(sh, new THREE.BoxGeometry(5.2, 0.18, 2.65), mats.jetBlack, 0, 2.9, 0);
    placeMesh(sh, new THREE.BoxGeometry(4.8, 0.12, 2.2), mats.greenhouseGlass, 0, 3.02, 0, false);
    // Back & side wind-screen glass panels
    placeMesh(sh, new THREE.BoxGeometry(4.3, 2.25, 0.08), mats.greenhouseGlass, 0, 1.5, -1.0, false);
    placeMesh(sh, new THREE.BoxGeometry(0.08, 2.25, 1.85), mats.greenhouseGlass, -2.2, 1.5, 0, false);
    placeMesh(sh, new THREE.BoxGeometry(0.08, 2.25, 1.85), mats.greenhouseGlass, 2.2, 1.5, 0, false);
    // Backlit TCAT route sign & interior bench
    const tcatSignMat = registerSign(label, '#165AA6', '#FFFFFF', 512, 96, 0.35);
    placeMesh(sh, new THREE.BoxGeometry(3.8, 0.52, 0.12), tcatSignMat, 0, 2.62, 1.28, false);
    addBench(sh, 0, 0.12, -0.45, 0, mats.wood, mats.jetBlack);
    // Standing blue TCAT bus-stop sign pole beside shelter
    placeMesh(sh, new THREE.CylinderGeometry(0.04, 0.04, 2.7, 6), mats.steel, 3.15, 1.35, 0.9, false);
    placeMesh(sh, new THREE.BoxGeometry(0.55, 0.72, 0.06), mats.tcatBlue, 3.15, 2.38, 0.9, false);

    group.add(sh);
    return sh;
  }

  // TCAT Stop #1: Tower Rd at Weill Hall / Plant Science (South curb, facing North -Z)
  addTowerRdTcatShelter(576.0, 53.8, Math.PI, 'TCAT · TOWER RD / WEILL · RT 10·81·82');
  // TCAT Stop #2: Tower Rd at Bradfield / Dairy Bar (North curb, facing South +Z)
  addTowerRdTcatShelter(758.0, 39.2, 0, 'TCAT · TOWER RD / DAIRY BAR · RT 81·82');

  // Tower Rd pedestrian zebra crosswalk & curbside benches linking Greenhouses <-> Weill Hall
  {
    const cwX = 602.0;
    const cwZ = 45.7;
    const cwY = getH(cwX, cwZ);
    const stripeGeo = new THREE.BoxGeometry(3.6, 0.06, 0.65);
    for (let i = -3; i <= 3; i++) {
      const sz = cwZ + i * 1.15;
      placeMesh(group, stripeGeo, mats.crispWhite, cwX, getH(cwX, sz) + 0.06, sz, false);
    }
    // Tower Rd north & south sidewalk benches
    for (const [bx, bz, rot] of [
      [564.0, 38.6, 0],
      [620.0, 38.6, 0],
      [626.0, 53.4, Math.PI],
      [685.0, 39.2, 0],
    ]) {
      addBench(group, bx, getH(bx, bz), bz, rot, mats.wood, mats.jetBlack);
    }
    anchors.towerRdCrossing = new THREE.Vector3(cwX, cwY, cwZ);
  }

  // =========================================================================
  // ANIMATIONS & WEATHER / NIGHT REACTIVITY
  // =========================================================================
  const WEATHER_COLORS = {
    clear: new THREE.Color(0xffb830),  // warm gold
    rain: new THREE.Color(0x00e5ff),   // electric cyan
    winter: new THREE.Color(0xcfefff), // icy white-blue
  };
  const currentWeatherColor = WEATHER_COLORS.clear.clone();
  const whiteColor = new THREE.Color(0xffffff);

  if (ctx && Array.isArray(ctx.animatables)) {
    ctx.animatables.push({
      update(t, dt, state) {
        const weather = state && state.weather ? state.weather : 'clear';
        const isNight = Boolean(state && state.isNight);
        const targetColor = WEATHER_COLORS[weather] || WEATHER_COLORS.clear;

        // Smoothly transition Weather Machine emissive color
        const lerpRate = Math.min(1, (dt || 0.016) * 3.5);
        currentWeatherColor.lerp(targetColor, lerpRate);
        weatherGlowMat.emissive.copy(currentWeatherColor);
        weatherGlowMat.color.copy(currentWeatherColor).lerp(whiteColor, 0.35);

        const pulse = 0.85 + 0.3 * Math.sin(t * 3.4);
        weatherGlowMat.emissiveIntensity = (isNight ? 2.6 : 1.35) * pulse;

        // Rotate Weather Machine parabolic dish & Tesla energy rings
        dishYaw.rotation.y = t * 0.55;
        dishTilt.rotation.x = -0.5 + Math.sin(t * 0.75) * 0.14;
        plasmaOrb.rotation.y = t * 1.4;
        plasmaOrb.rotation.x = t * 0.9;
        const orbScale = 0.96 + 0.08 * Math.sin(t * 4.2);
        plasmaOrb.scale.setScalar(orbScale);
        energyRing1.rotation.z = t * 1.6;
        energyRing1.rotation.y = t * 0.8;
        energyRing2.rotation.x = Math.PI / 2 + t * 1.3;
        energyRing2.rotation.z = -t * 1.1;

        // Playful bobbing & gentle showcase spin for Lynah Rink's glowing rubber fish
        fishPivot.position.y = 3.5 + Math.sin(t * 2.1) * 0.22;
        fishPivot.rotation.y = t * 0.65;
        fishPivot.rotation.z = Math.sin(t * 3.2) * 0.08;
        fishGlowMat.emissiveIntensity = (isNight ? 1.45 : 0.65) + 0.15 * Math.sin(t * 2.6);

        // Slow playful spin for the Dairy Bar giant swirl ice cream cone
        iceCreamPivot.rotation.y = t * 0.4;

        // Waving Carnelian Red pennants atop Schoellkopf Crescent
        for (const f of wavingFlags) {
          f.mesh.rotation.y = Math.sin(t * 3.6 + f.phase) * 0.25;
        }

        // Nighttime glow for windows, sconces, LED floodlight banks, and backlit signs
        mats.nightWindow.emissiveIntensity = isNight ? 1.15 : 0.14;
        mats.mullionGlass.emissiveIntensity = isNight ? 0.82 : 0.1;
        mats.archedGlass.emissiveIntensity = isNight ? 0.78 : 0.1;
        mats.biotechGreenGlass.emissiveIntensity = isNight ? 0.55 : 0.08;
        mats.warmLamp.emissiveIntensity = isNight ? 2.4 : 0.35;
        mats.ledBank.emissiveIntensity = isNight ? 2.8 : 0.25;
        for (const entry of nightSignMaterials) {
          entry.mat.emissiveIntensity = isNight ? entry.night : entry.day;
        }
      },
    });
  }

  if (ctx && ctx.scene) {
    ctx.scene.add(group);
  }

  return { group, anchors };
}
