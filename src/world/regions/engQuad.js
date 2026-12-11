import * as THREE from 'three';

const PALETTE = {
  carnelian: 0xb31b1b,
  carnelianBright: 0xd92626,
  jetBlack: 0x111111,
  charcoal: 0x22252a,
  steelDark: 0x343942,
  steelMid: 0x6b7280,
  silverPanel: 0xdbe0e6,
  crispWhite: 0xffffff,
  offWhite: 0xf3f4f6,
  limestone: 0xd6cfc2,
  bluestone: 0x6d757d,
  brick: 0x8b4436,
  warmWood: 0x9c6b3f,
  glassCool: 0x9fc4db,
  glassAtrium: 0xb8d8ea,
  turfGreen: 0x3b7a3e,
  turfLight: 0x478c49,
  infieldClay: 0xc89a68,
  solarBlue: 0x16243d,
  warmGlow: 0xffc371,
  coolGlow: 0xd8f1ff,
  labCyan: 0x7ce8ff,
};

function createSignMaterial(ctx, text, bg, fg, w = 512, h = 128, emissiveIntensity = 0.55) {
  let tex = null;
  if (ctx && typeof ctx.makeSignTexture === 'function') {
    tex = ctx.makeSignTexture(text, bg, fg, w, h);
  } else if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    if (c) {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = fg;
      c.font = `700 ${Math.floor(h * 0.42)}px sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2);
      tex = new THREE.CanvasTexture(canvas);
    }
  }

  return new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : bg,
    map: tex || null,
    emissive: new THREE.Color(tex ? 0xffffff : fg),
    emissiveMap: tex || null,
    emissiveIntensity,
    roughness: 0.35,
    metalness: 0.15,
  });
}

function createPerforatedMetalTexture() {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  if (!c) return null;

  c.fillStyle = '#dde2e8';
  c.fillRect(0, 0, size, size);

  // Diagonal Morphosis-style structural panel seams
  c.strokeStyle = '#aeb6c0';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(size, size);
  c.moveTo(size * 0.5, 0);
  c.lineTo(size, size * 0.5);
  c.moveTo(0, size * 0.5);
  c.lineTo(size * 0.5, size);
  c.stroke();

  // Perforation dot grid
  c.fillStyle = '#6f7782';
  const step = 16;
  for (let y = 8; y < size; y += step) {
    for (let x = 8; x < size; x += step) {
      const offset = (Math.floor(y / step) % 2) * (step * 0.5);
      c.beginPath();
      c.arc((x + offset) % size, y, 2.4, 0, Math.PI * 2);
      c.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createFenceMeshTexture() {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  if (!c) return null;

  c.clearRect(0, 0, size, size);
  c.strokeStyle = 'rgba(20, 22, 26, 0.85)';
  c.lineWidth = 2;
  const step = 16;
  for (let i = -size; i < size * 2; i += step) {
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i + size, size);
    c.moveTo(i + size, 0);
    c.lineTo(i, size);
    c.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  return tex;
}

function enableShadows(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function addBox(parent, w, h, d, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  enableShadows(mesh, cast, receive);
  parent.add(mesh);
  return mesh;
}

// ============================================================================
// 1. BILL & MELINDA GATES HALL (x = 289.1, z = 334.6)
// ============================================================================
function buildGatesHall(ctx, shared, nightEmissives, animatedRefs) {
  const x = 289.1;
  const z = 334.6;
  const y = ctx.getHeight(x, z);

  const g = new THREE.Group();
  g.name = 'GatesHall';
  g.position.set(x, y, z);
  // Slight angular orientation facing Hoy Rd / Engineering Quad
  g.rotation.y = -0.18;

  const perfTex = createPerforatedMetalTexture();
  const exoskeletonMat = new THREE.MeshStandardMaterial({
    color: PALETTE.silverPanel,
    map: perfTex,
    roughness: 0.32,
    metalness: 0.68,
  });

  const coolGlassGlowMat = new THREE.MeshStandardMaterial({
    color: 0xcbe8ff,
    emissive: new THREE.Color(PALETTE.coolGlow),
    emissiveIntensity: 0.25,
    roughness: 0.15,
    metalness: 0.2,
  });
  nightEmissives.push({ mat: coolGlassGlowMat, day: 0.18, night: 1.15 });

  const redAccentGlowMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelianBright,
    emissive: new THREE.Color(PALETTE.carnelianBright),
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.2,
  });
  nightEmissives.push({ mat: redAccentGlowMat, day: 0.22, night: 1.35 });

  // Sunk foundation plinth (extends 4m below ground so it never floats on slopes)
  addBox(g, 34, 4.6, 22, shared.concreteDark, 0, -1.7, 0, false, true);
  // Crisp stone entrance plaza deck on west/front side
  addBox(g, 14, 3.8, 16, shared.bluestone, -15, -1.75, 1.5, false, true);

  // Inner glass curtain wall building core (4 stories, ~16m tall)
  const coreH = 15.6;
  addBox(g, 26, coreH, 16.5, shared.glassCool, 1, coreH / 2 + 0.4, 0, true, true);

  // Glowing interior floor slabs & CIS studio bands visible through glass
  for (let floor = 0; floor < 4; floor++) {
    const fy = 2.4 + floor * 3.6;
    // Floor slab mullion
    addBox(g, 26.4, 0.35, 16.9, shared.jetBlack, 1, fy - 1.3, 0, false, false);
    // Alternating cool-white & Carnelian red interior light bands
    const bandMat = floor === 1 || floor === 3 ? redAccentGlowMat : coolGlassGlowMat;
    addBox(g, 24.4, 1.5, 15.2, bandMat, 1, fy, 0, false, false);
  }

  // Vertical curtain-wall mullions along west & south facades
  for (let i = -10; i <= 12; i += 3.2) {
    addBox(g, 0.22, coreH, 0.28, shared.jetBlack, i, coreH / 2 + 0.4, 8.35, false, false);
    addBox(g, 0.22, coreH, 0.28, shared.jetBlack, i, coreH / 2 + 0.4, -8.35, false, false);
  }

  // Morphosis slanted metallic perforated exoskeleton panels (extruded angular shells)
  const northShellShape = new THREE.Shape();
  northShellShape.moveTo(-14.5, 0);
  northShellShape.lineTo(15.5, 0);
  northShellShape.lineTo(13.5, 16.8);
  northShellShape.lineTo(-10.5, 18.2);
  northShellShape.closePath();

  const shellExtrude = { depth: 0.7, bevelEnabled: false };
  const northShellGeo = new THREE.ExtrudeGeometry(northShellShape, shellExtrude);

  // North tilted carapace
  const northShell = new THREE.Mesh(northShellGeo, exoskeletonMat);
  northShell.position.set(0.5, 1.2, -9.2);
  northShell.rotation.x = 0.11;
  enableShadows(northShell);
  g.add(northShell);

  // South tilted carapace (lifted higher on west end to expose glass)
  const southShellShape = new THREE.Shape();
  southShellShape.moveTo(-13.0, 3.2);
  southShellShape.lineTo(15.2, 0.5);
  southShellShape.lineTo(14.0, 17.0);
  southShellShape.lineTo(-15.5, 18.4);
  southShellShape.closePath();

  const southShell = new THREE.Mesh(
    new THREE.ExtrudeGeometry(southShellShape, shellExtrude),
    exoskeletonMat
  );
  southShell.position.set(0.5, 0.4, 8.6);
  southShell.rotation.x = -0.12;
  enableShadows(southShell);
  g.add(southShell);

  // East angular perforated prow
  const eastShell = addBox(g, 1.1, 16.6, 18.6, exoskeletonMat, 14.9, 9.0, 0, true, true);
  eastShell.rotation.z = -0.14;

  // Diagonal exterior steel exoskeleton ribs on south & north faces
  for (let i = 0; i < 5; i++) {
    const rx = -10 + i * 5.6;
    const ribS = addBox(g, 0.4, 17.5, 0.45, shared.steelDark, rx, 9.8, 9.4, true, false);
    ribS.rotation.z = 0.28;
    ribS.rotation.x = -0.12;
    const ribN = addBox(g, 0.4, 17.5, 0.45, shared.steelDark, rx, 9.8, -9.4, true, false);
    ribN.rotation.z = -0.24;
    ribN.rotation.x = 0.11;
  }

  // Iconic bold diagonal cantilevered entrance overhang (projecting west-southwest)
  const cantileverGroup = new THREE.Group();
  cantileverGroup.position.set(-12.5, 7.6, 0.6);
  cantileverGroup.rotation.z = 0.14; // Dramatic upward diagonal sweep

  // Perforated silver-white upper canopy wedge
  addBox(cantileverGroup, 11.5, 3.8, 16.4, exoskeletonMat, -3.4, 2.4, 0, true, true);
  // Slanted nose plate
  const nose = addBox(cantileverGroup, 1.2, 4.6, 16.6, exoskeletonMat, -9.2, 2.1, 0, true, true);
  nose.rotation.z = -0.32;
  // Bold Carnelian red architectural soffit strip underneath the overhang
  addBox(cantileverGroup, 10.6, 0.35, 14.4, shared.carnelian, -3.2, 0.45, 0, false, true);
  // Crisp white glowing LED soffit light bar
  const soffitStrip = addBox(
    cantileverGroup,
    9.2,
    0.2,
    0.6,
    coolGlassGlowMat,
    -3.2,
    0.25,
    0,
    false,
    false
  );
  animatedRefs.gatesBeacon = soffitStrip.material;
  g.add(cantileverGroup);

  // V-shaped jet-black structural steel mega-columns supporting the cantilever
  const strutGeo = new THREE.CylinderGeometry(0.32, 0.38, 8.6, 8);
  const strutPositions = [
    [-16.2, 3.8, 5.2, 0.24, -0.12],
    [-16.2, 3.8, 2.2, -0.22, 0.1],
    [-16.2, 3.8, -3.4, 0.22, 0.12],
    [-16.2, 3.8, -6.2, -0.24, -0.1],
  ];
  for (const [sx, sy, sz, rz, rx] of strutPositions) {
    const strut = new THREE.Mesh(strutGeo, shared.jetBlack);
    strut.position.set(sx, sy, sz);
    strut.rotation.z = rz;
    strut.rotation.x = rx;
    enableShadows(strut);
    g.add(strut);
  }

  // Glass entrance vestibule & Carnelian red revolving-door portal under overhang
  addBox(g, 4.2, 4.4, 9.2, shared.glassAtrium, -12.6, 2.6, 0.4, true, true);
  addBox(g, 0.4, 4.6, 9.6, shared.carnelian, -14.7, 2.7, 0.4, true, false);

  // Slanted rooftop clerestory & sleek mechanical screen
  const roofCap = addBox(g, 28.5, 1.2, 18.2, shared.steelDark, 0.6, 16.6, 0, true, true);
  roofCap.rotation.z = 0.04;
  addBox(g, 14, 2.4, 9.5, exoskeletonMat, 4.5, 18.1, -1.5, true, true);
  addBox(g, 10, 1.4, 4.2, coolGlassGlowMat, -4.5, 17.9, 2.0, false, false);

  // Crisp "GATES HALL · CIS" facade sign on cantilevered overhang
  const gatesSignMat = createSignMaterial(ctx, 'GATES HALL · CIS', '#111111', '#FFFFFF', 512, 128, 0.65);
  nightEmissives.push({ mat: gatesSignMat, day: 0.35, night: 1.05 });

  // West-facing cantilever marquee sign
  const westSign = addBox(g, 0.35, 1.85, 8.6, shared.jetBlack, -21.2, 8.6, 0.6, true, false);
  const westSignFace = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.5), gatesSignMat);
  westSignFace.position.set(-0.2, 0, 0);
  westSignFace.rotation.y = -Math.PI / 2;
  westSign.add(westSignFace);
  // Carnelian accent underline bar
  addBox(g, 0.4, 0.22, 8.6, shared.carnelian, -21.2, 7.55, 0.6, false, false);

  // Monument sign at plaza edge
  const monument = new THREE.Group();
  monument.position.set(-20.5, 0, 7.2);
  addBox(monument, 0.9, 3.2, 4.6, shared.jetBlack, 0, -0.4, 0, true, true);
  addBox(monument, 0.96, 0.3, 4.66, shared.carnelian, 0, 1.25, 0, false, false);
  const monFace = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), gatesSignMat);
  monFace.position.set(-0.47, 0.55, 0);
  monFace.rotation.y = -Math.PI / 2;
  monument.add(monFace);
  g.add(monument);

  // Night PointLight #1: Gates Hall cantilevered entrance glow
  const gatesLight = new THREE.PointLight(0xdcefff, 2.2, 34, 1.6);
  gatesLight.position.set(x - 16, y + 6.5, z + 2);
  ctx.nightLights.push(gatesLight);

  return { group: g, light: gatesLight };
}

// ============================================================================
// 2. DUFFIELD HALL (x = 162.6, z = 387.7)
// ============================================================================
function buildDuffieldHall(ctx, shared, nightEmissives, animatedRefs) {
  const x = 162.6;
  const z = 387.7;
  const y = ctx.getHeight(x, z);

  const g = new THREE.Group();
  g.name = 'DuffieldHall';
  g.position.set(x, y, z);

  const warmTableGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd599,
    emissive: new THREE.Color(PALETTE.warmGlow),
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.05,
  });
  nightEmissives.push({ mat: warmTableGlowMat, day: 0.25, night: 1.55 });

  const laptopGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe6f7ff,
    emissive: new THREE.Color(PALETTE.labCyan),
    emissiveIntensity: 0.5,
    roughness: 0.2,
    metalness: 0.1,
  });
  nightEmissives.push({ mat: laptopGlowMat, day: 0.2, night: 1.3 });

  const atriumGlassMat = new THREE.MeshStandardMaterial({
    color: PALETTE.glassAtrium,
    transparent: true,
    opacity: 0.38,
    roughness: 0.1,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });

  // Sunk granite foundation plinth (4m below ground)
  addBox(g, 30, 4.4, 20, shared.bluestone, 0, -1.8, 0, false, true);
  // Warm interior limestone atrium floor
  addBox(g, 24, 0.3, 15.5, shared.limestone, 0, 0.45, 0, false, true);

  // Connecting architectural wings (East toward Phillips/Rhodes & West toward Upson)
  addBox(g, 5.2, 13.5, 17.5, shared.limestone, -13.5, 6.9, 0, true, true);
  addBox(g, 5.2, 13.5, 17.5, shared.brick, 13.5, 6.9, 0, true, true);
  // Carnelian red horizontal accent fascia on connecting wings
  addBox(g, 5.5, 0.65, 17.8, shared.carnelian, -13.5, 13.3, 0, false, false);
  addBox(g, 5.5, 0.65, 17.8, shared.carnelian, 13.5, 13.3, 0, false, false);

  // Towering sunlit glass-and-steel atrium shell (22m wide x 15m deep x 16.5m tall)
  const atriumW = 22;
  const atriumH = 16.2;
  const atriumD = 15.2;

  // Front (south) & back (north) transparent curtain walls so interior 3 AM study tables are visible
  const southGlass = new THREE.Mesh(new THREE.PlaneGeometry(atriumW, atriumH), atriumGlassMat);
  southGlass.position.set(0, atriumH / 2 + 0.5, atriumD / 2);
  g.add(southGlass);

  const northGlass = new THREE.Mesh(new THREE.PlaneGeometry(atriumW, atriumH), atriumGlassMat);
  northGlass.position.set(0, atriumH / 2 + 0.5, -atriumD / 2);
  northGlass.rotation.y = Math.PI;
  g.add(northGlass);

  // Clerestory pitched glass roof
  const roofLeft = new THREE.Mesh(new THREE.PlaneGeometry(atriumW + 0.6, 8.4), atriumGlassMat);
  roofLeft.position.set(0, atriumH + 1.4, -3.8);
  roofLeft.rotation.x = -Math.PI / 2 + 0.24;
  g.add(roofLeft);

  const roofRight = new THREE.Mesh(new THREE.PlaneGeometry(atriumW + 0.6, 8.4), atriumGlassMat);
  roofRight.position.set(0, atriumH + 1.4, 3.8);
  roofRight.rotation.x = -Math.PI / 2 - 0.24;
  g.add(roofRight);

  // Exposed crisp-white & jet-black structural steel portal frames + roof trusses
  for (let px = -10.5; px <= 10.6; px += 3.5) {
    // Vertical steel columns (north & south)
    addBox(g, 0.38, atriumH + 0.2, 0.45, shared.crispWhite, px, atriumH / 2 + 0.5, atriumD / 2, true, false);
    addBox(g, 0.38, atriumH + 0.2, 0.45, shared.crispWhite, px, atriumH / 2 + 0.5, -atriumD / 2, true, false);
    // Overhead steel roof truss beam
    addBox(g, 0.35, 0.55, atriumD + 0.8, shared.crispWhite, px, atriumH + 0.5, 0, true, false);
    // Pitched ridge rafters
    const rafterN = addBox(g, 0.28, 0.32, 8.2, shared.jetBlack, px, atriumH + 1.5, -3.8, false, false);
    rafterN.rotation.x = 0.24;
    const rafterS = addBox(g, 0.28, 0.32, 8.2, shared.jetBlack, px, atriumH + 1.5, 3.8, false, false);
    rafterS.rotation.x = -0.24;
  }

  // Horizontal steel curtain-wall mullions
  for (let my = 4.2; my <= 15.6; my += 3.8) {
    addBox(g, atriumW + 0.4, 0.22, 0.3, shared.jetBlack, 0, my, atriumD / 2 + 0.05, false, false);
    addBox(g, atriumW + 0.4, 0.22, 0.3, shared.jetBlack, 0, my, -atriumD / 2 - 0.05, false, false);
  }
  // Ridge spine beam
  addBox(g, atriumW + 0.8, 0.45, 0.45, shared.carnelian, 0, atriumH + 2.45, 0, true, false);

  // Interior elevated mezzanine walkway & warm wood feature wall
  addBox(g, 21.2, 0.45, 4.2, shared.warmWood, 0, 6.2, -5.2, true, true);
  addBox(g, 21.2, 1.1, 0.18, shared.jetBlack, 0, 6.95, -3.15, false, false);
  // Warm backlit acoustic wood backdrop on north interior wall
  addBox(g, 19.5, 5.2, 0.35, shared.warmWood, 0, 3.2, -7.1, false, true);

  // Warm glowing 3 AM engineering study tables visible inside the atrium!
  const tableGeo = new THREE.BoxGeometry(2.6, 0.14, 1.3);
  const legGeo = new THREE.BoxGeometry(0.12, 0.85, 1.1);
  const lampShadeGeo = new THREE.ConeGeometry(0.32, 0.3, 8);
  const laptopGeo = new THREE.BoxGeometry(0.45, 0.32, 0.05);

  const studyTableCoords = [
    [-7.2, 0.6, 3.2],
    [-2.4, 0.6, 3.4],
    [2.4, 0.6, 3.4],
    [7.2, 0.6, 3.2],
    [-4.8, 0.6, -0.8],
    [0.0, 0.6, -0.8],
    [4.8, 0.6, -0.8],
    // Mezzanine 3 AM study tables
    [-5.5, 6.45, -5.1],
    [0.0, 6.45, -5.1],
    [5.5, 6.45, -5.1],
  ];

  for (const [tx, ty, tz] of studyTableCoords) {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, ty, tz);

    const top = new THREE.Mesh(tableGeo, shared.warmWood);
    top.position.y = 0.85;
    tGroup.add(top);

    const legL = new THREE.Mesh(legGeo, shared.jetBlack);
    legL.position.set(-1.05, 0.42, 0);
    tGroup.add(legL);

    const legR = new THREE.Mesh(legGeo, shared.jetBlack);
    legR.position.set(1.05, 0.42, 0);
    tGroup.add(legR);

    // Warm glowing 3 AM study lamp over table
    const lamp = new THREE.Mesh(lampShadeGeo, warmTableGlowMat);
    lamp.position.set(0, 1.95, 0);
    tGroup.add(lamp);

    // Two glowing laptops on each table
    const lap1 = new THREE.Mesh(laptopGeo, laptopGlowMat);
    lap1.position.set(-0.65, 1.08, 0.15);
    lap1.rotation.x = -0.22;
    tGroup.add(lap1);

    const lap2 = new THREE.Mesh(laptopGeo, laptopGlowMat);
    lap2.position.set(0.65, 1.08, -0.15);
    lap2.rotation.x = 0.22;
    tGroup.add(lap2);

    g.add(tGroup);
  }

  // Hanging warm atrium pendant chandeliers
  const pendantMat = warmTableGlowMat;
  for (let lx = -7; lx <= 7; lx += 3.5) {
    addBox(g, 0.06, 4.2, 0.06, shared.jetBlack, lx, 13.8, 1.2, false, false);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), pendantMat);
    bulb.position.set(lx, 11.6, 1.2);
    g.add(bulb);
  }
  animatedRefs.duffieldGlowMat = warmTableGlowMat;

  // "DUFFIELD ATRIUM" marquee canopy on the south entrance facing the quad
  const canopy = new THREE.Group();
  canopy.position.set(0, 4.8, atriumD / 2 + 1.9);
  addBox(canopy, 11.2, 0.45, 3.8, shared.jetBlack, 0, 0, 0, true, true);
  addBox(canopy, 11.4, 0.18, 3.9, shared.carnelian, 0, -0.25, 0, false, false);

  const marqueeMat = createSignMaterial(ctx, 'DUFFIELD ATRIUM', '#B31B1B', '#FFFFFF', 512, 128, 0.65);
  nightEmissives.push({ mat: marqueeMat, day: 0.35, night: 1.15 });

  const marqueeBoard = addBox(canopy, 8.8, 1.45, 0.35, shared.jetBlack, 0, 0.95, 1.75, true, false);
  const marqueeFace = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.2), marqueeMat);
  marqueeFace.position.set(0, 0, 0.19);
  marqueeBoard.add(marqueeFace);
  g.add(canopy);

  // Night PointLight #2: Warm 3 AM Duffield Atrium study glow
  const duffieldLight = new THREE.PointLight(0xffb563, 2.6, 36, 1.5);
  duffieldLight.position.set(x, y + 6.5, z + 1.5);
  ctx.nightLights.push(duffieldLight);

  return { group: g, light: duffieldLight };
}

// ============================================================================
// 3. ENGINEERING QUAD CENTERPIECE ("THE SUNDIAL" & QUAD PLAZA) (x = 95, z = 395)
// ============================================================================
function buildSundialPlaza(ctx, shared, nightEmissives, animatedRefs) {
  const x = 95;
  const z = 395;
  const y = ctx.getHeight(x, z);

  const g = new THREE.Group();
  g.name = 'EngQuadSundialPlaza';
  g.position.set(x, y, z);

  // Circular terraced stone plaza with 3.5m deep skirt foundation
  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(18.2, 18.8, 3.8, 24), shared.bluestone);
  plazaBase.position.y = -1.65;
  enableShadows(plazaBase, false, true);
  g.add(plazaBase);

  const innerPaving = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 14.5, 0.18, 24), shared.limestone);
  innerPaving.position.y = 0.28;
  enableShadows(innerPaving, false, true);
  g.add(innerPaving);

  // Carnelian red & crisp white inlaid compass ring
  const redRing = new THREE.Mesh(new THREE.RingGeometry(5.2, 6.1, 24), shared.carnelian);
  redRing.rotation.x = -Math.PI / 2;
  redRing.position.y = 0.39;
  g.add(redRing);

  const whiteRing = new THREE.Mesh(new THREE.RingGeometry(4.8, 5.2, 24), shared.crispWhite);
  whiteRing.rotation.x = -Math.PI / 2;
  whiteRing.position.y = 0.395;
  g.add(whiteRing);

  // Cardinal stone walkways radiating N/S/E/W
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const path = addBox(g, 3.2, 0.14, 14, shared.offWhite, Math.sin(angle) * 11, 0.32, Math.cos(angle) * 11, false, true);
    path.rotation.y = angle;
  }

  // Sculptural Engineering Quad Sundial Monument at center
  const sundial = new THREE.Group();
  sundial.position.y = 0.38;

  // Stepped octagonal bluestone & jet-black granite pedestal
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.7, 0.55, 8), shared.bluestone);
  step1.position.y = 0.27;
  enableShadows(step1);
  sundial.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.65, 8), shared.jetBlack);
  step2.position.y = 0.87;
  enableShadows(step2);
  sundial.add(step2);

  // Dial plate (brushed steel/limestone disc with hour ticks)
  const dialPlate = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.1, 0.22, 16), shared.silverPanel);
  dialPlate.position.y = 1.3;
  enableShadows(dialPlate);
  sundial.add(dialPlate);

  // 12 radial hour markers around the dial
  const tickGeo = new THREE.BoxGeometry(0.08, 0.06, 0.45);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, i % 3 === 0 ? shared.carnelian : shared.jetBlack);
    tick.position.set(Math.sin(a) * 1.65, 1.44, Math.cos(a) * 1.65);
    tick.rotation.y = a;
    sundial.add(tick);
  }

  // Sculptural triangular gnomon aligned north-south (Ithaca latitude ~42.45 deg)
  const gnomonShape = new THREE.Shape();
  gnomonShape.moveTo(-1.35, 0);
  gnomonShape.lineTo(1.35, 0);
  gnomonShape.lineTo(-0.45, 3.85);
  gnomonShape.lineTo(-0.95, 3.6);
  gnomonShape.closePath();

  const gnomon = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gnomonShape, { depth: 0.22, bevelEnabled: false }),
    shared.steelDark
  );
  gnomon.position.set(-0.11, 1.42, 0);
  gnomon.rotation.y = Math.PI / 2;
  enableShadows(gnomon);
  sundial.add(gnomon);

  // Armillary equatorial steel ring encircling the gnomon
  const armillary = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.1, 8, 24), shared.carnelian);
  armillary.position.y = 2.85;
  armillary.rotation.x = 0.74; // ~42.4 degrees for Ithaca latitude
  enableShadows(armillary);
  sundial.add(armillary);

  // Solar-arc glowing orb indicator on the armillary ring (animated with timeOfDay)
  const orbMat = new THREE.MeshStandardMaterial({
    color: PALETTE.crispWhite,
    emissive: new THREE.Color(PALETTE.warmGlow),
    emissiveIntensity: 0.5,
    roughness: 0.2,
    metalness: 0.3,
  });
  nightEmissives.push({ mat: orbMat, day: 0.3, night: 1.4 });
  const solarOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), orbMat);
  solarOrb.position.set(0, 4.1, -0.7);
  sundial.add(solarOrb);
  animatedRefs.sundialOrb = solarOrb;

  g.add(sundial);

  // 6 Light Poles with waving Carnelian Red & Jet Black Cornell Engineering banners
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 6.4, 8);
  const lanternGeo = new THREE.SphereGeometry(0.32, 10, 8);
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    emissive: new THREE.Color(0xffe4b5),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  nightEmissives.push({ mat: lanternMat, day: 0.15, night: 1.5 });

  const redBannerMat = createSignMaterial(ctx, 'CORNELL ENG', '#B31B1B', '#FFFFFF', 256, 128, 0.18);
  const blackBannerMat = createSignMaterial(ctx, 'BIG RED', '#111111', '#FFFFFF', 256, 128, 0.18);
  const bannerGeo = new THREE.BoxGeometry(0.78, 1.85, 0.05);

  const banners = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(angle) * 14.8;
    const pz = Math.sin(angle) * 14.8;

    const poleGroup = new THREE.Group();
    poleGroup.position.set(px, 0.3, pz);
    poleGroup.rotation.y = -angle;

    const pole = new THREE.Mesh(poleGeo, shared.jetBlack);
    pole.position.y = 3.2;
    enableShadows(pole);
    poleGroup.add(pole);

    // Pedestal collar
    addBox(poleGroup, 0.55, 0.6, 0.55, shared.jetBlack, 0, 0.3, 0, true, true);

    // Top lantern globe
    const lantern = new THREE.Mesh(lanternGeo, lanternMat);
    lantern.position.y = 6.55;
    poleGroup.add(lantern);

    // Banner crossbars
    addBox(poleGroup, 1.95, 0.08, 0.08, shared.steelMid, 0, 5.25, 0, false, false);

    // Left (Carnelian Red) & Right (Jet Black) hanging banners pivoted from top
    const bPivotL = new THREE.Group();
    bPivotL.position.set(-0.56, 5.2, 0);
    const bMeshL = new THREE.Mesh(bannerGeo, redBannerMat);
    bMeshL.position.y = -0.96;
    enableShadows(bMeshL, true, false);
    bPivotL.add(bMeshL);
    poleGroup.add(bPivotL);
    banners.push({ pivot: bPivotL, phase: i * 1.1 });

    const bPivotR = new THREE.Group();
    bPivotR.position.set(0.56, 5.2, 0);
    const bMeshR = new THREE.Mesh(bannerGeo, blackBannerMat);
    bMeshR.position.y = -0.96;
    enableShadows(bMeshR, true, false);
    bPivotR.add(bMeshR);
    poleGroup.add(bPivotR);
    banners.push({ pivot: bPivotR, phase: i * 1.1 + 0.6 });

    g.add(poleGroup);
  }
  animatedRefs.banners = banners;

  // 6 Outdoor study benches & stone planters along the plaza perimeter
  const seatGeo = new THREE.BoxGeometry(2.6, 0.12, 0.62);
  const backGeo = new THREE.BoxGeometry(2.6, 0.48, 0.1);
  const benchLegGeo = new THREE.BoxGeometry(0.14, 0.52, 0.56);
  const shrubGeo = new THREE.DodecahedronGeometry(0.72, 0);
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0x2f6835,
    roughness: 0.85,
  });

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const bx = Math.cos(angle) * 11.8;
    const bz = Math.sin(angle) * 11.8;

    const bench = new THREE.Group();
    bench.position.set(bx, 0.35, bz);
    bench.rotation.y = -angle + Math.PI / 2;

    const seat = new THREE.Mesh(seatGeo, shared.warmWood);
    seat.position.y = 0.52;
    enableShadows(seat);
    bench.add(seat);

    const back = new THREE.Mesh(backGeo, shared.warmWood);
    back.position.set(0, 0.82, -0.28);
    back.rotation.x = -0.18;
    enableShadows(back);
    bench.add(back);

    const legL = new THREE.Mesh(benchLegGeo, shared.jetBlack);
    legL.position.set(-1.05, 0.26, 0);
    bench.add(legL);

    const legR = new THREE.Mesh(benchLegGeo, shared.jetBlack);
    legR.position.set(1.05, 0.26, 0);
    bench.add(legR);

    g.add(bench);

    // Adjacent stone planter with stylized low-poly shrub
    const pAngle = angle + Math.PI / 12;
    const planter = new THREE.Group();
    planter.position.set(Math.cos(pAngle) * 16.4, 0.3, Math.sin(pAngle) * 16.4);
    addBox(planter, 1.5, 0.7, 1.5, shared.bluestone, 0, 0.35, 0, true, true);
    const shrub = new THREE.Mesh(shrubGeo, shrubMat);
    shrub.position.y = 1.05;
    enableShadows(shrub);
    planter.add(shrub);
    g.add(planter);
  }

  // Night PointLight #3: Sundial Plaza warm-white centerpiece glow
  const plazaLight = new THREE.PointLight(0xfff0d4, 2.0, 34, 1.5);
  plazaLight.position.set(x, y + 7.5, z);
  ctx.nightLights.push(plazaLight);

  return { group: g, light: plazaLight };
}

// ============================================================================
// 4. HOY FIELD (x = 315, z = 435)
// ============================================================================
function buildHoyField(ctx, shared, nightEmissives) {
  const x = 315;
  const z = 435;
  const y = ctx.getHeight(x, z);

  const g = new THREE.Group();
  g.name = 'HoyField';
  g.position.set(x, y, z);
  // Orient home plate toward Gates Hall (NW) and outfield fanning SE
  g.rotation.y = -Math.PI * 0.25;

  const turfMat = new THREE.MeshStandardMaterial({ color: PALETTE.turfGreen, roughness: 0.92 });
  const turfLightMat = new THREE.MeshStandardMaterial({ color: PALETTE.turfLight, roughness: 0.92 });
  const clayMat = new THREE.MeshStandardMaterial({ color: PALETTE.infieldClay, roughness: 0.95 });
  const fenceGreenMat = new THREE.MeshStandardMaterial({ color: 0x1b4328, roughness: 0.75 });

  // Sunk retaining-wall turf terrace (extends 3.8m below y so the flat field never floats)
  const homeX = -12;
  const homeZ = -12;
  const terraceShape = new THREE.Shape();
  terraceShape.moveTo(-18, -18);
  terraceShape.lineTo(34, -18);
  terraceShape.absarc(homeX, homeZ, 46, -0.13, Math.PI * 0.5 + 0.13, false);
  terraceShape.lineTo(-18, 34);
  terraceShape.closePath();

  const terraceGeo = new THREE.ExtrudeGeometry(terraceShape, { depth: 3.8, bevelEnabled: false });
  terraceGeo.rotateX(Math.PI / 2);
  const terrace = new THREE.Mesh(terraceGeo, shared.bluestone);
  terrace.position.y = 0.1;
  enableShadows(terrace, false, true);
  g.add(terrace);

  // Green outfield grass surface
  const outfieldGeo = new THREE.ExtrudeGeometry(terraceShape, { depth: 0.18, bevelEnabled: false });
  outfieldGeo.rotateX(Math.PI / 2);
  const outfield = new THREE.Mesh(outfieldGeo, turfMat);
  outfield.position.y = 0.28;
  enableShadows(outfield, false, true);
  g.add(outfield);

  // Subtle mowed outfield grass stripe bands
  for (let s = 0; s < 5; s++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 34 - s * 3.5), turfLightMat);
    stripe.position.set(-4 + s * 6.4, 0.31, 8 - s * 1.2);
    stripe.receiveShadow = true;
    g.add(stripe);
  }

  // Tan clay infield diamond + home plate cutout (centered near home plate at (-12, -12))
  // thetaStart = -PI/2 maps (+X, -Y) -> (+X, +Z) after rotation.x = -PI/2 with upward +Y normal
  const infieldArc = new THREE.Mesh(
    new THREE.CircleGeometry(18.5, 20, -Math.PI / 2, Math.PI / 2),
    clayMat
  );
  infieldArc.rotation.x = -Math.PI / 2;
  infieldArc.position.set(homeX, 0.33, homeZ);
  infieldArc.receiveShadow = true;
  g.add(infieldArc);

  const homeCutout = new THREE.Mesh(new THREE.CircleGeometry(3.4, 14), clayMat);
  homeCutout.rotation.x = -Math.PI / 2;
  homeCutout.position.set(homeX, 0.335, homeZ);
  g.add(homeCutout);

  // Inner green infield grass diamond
  const innerGrass = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 11.4), turfLightMat);
  innerGrass.rotation.x = -Math.PI / 2;
  innerGrass.position.set(homeX + 7.2, 0.35, homeZ + 7.2);
  innerGrass.receiveShadow = true;
  g.add(innerGrass);

  // Pitcher's mound (raised tan clay dome + crisp white pitcher's rubber)
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.5, 0.42, 14), clayMat);
  mound.position.set(homeX + 7.2, 0.52, homeZ + 7.2);
  enableShadows(mound, true, true);
  g.add(mound);

  const rubber = addBox(g, 0.7, 0.08, 0.22, shared.crispWhite, homeX + 7.2, 0.74, homeZ + 7.2, false, false);
  rubber.rotation.y = Math.PI / 4;

  // White foul lines & bases (Home, 1st, 2nd, 3rd)
  addBox(g, 41, 0.05, 0.22, shared.crispWhite, homeX + 20.5, 0.36, homeZ, false, false);
  addBox(g, 0.22, 0.05, 41, shared.crispWhite, homeX, 0.36, homeZ + 20.5, false, false);

  const baseGeo = new THREE.BoxGeometry(0.65, 0.08, 0.65);
  const bases = [
    [homeX, homeZ], // Home
    [homeX + 14.2, homeZ], // 1st
    [homeX + 14.2, homeZ + 14.2], // 2nd
    [homeX, homeZ + 14.2], // 3rd
  ];
  for (const [bx, bz] of bases) {
    const base = new THREE.Mesh(baseGeo, shared.crispWhite);
    base.position.set(bx, 0.39, bz);
    g.add(base);
  }

  // Curved backstop mesh behind home plate
  const meshTex = createFenceMeshTexture();
  const backstopMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d22,
    map: meshTex,
    transparent: true,
    opacity: meshTex ? 0.85 : 0.45,
    side: THREE.DoubleSide,
    roughness: 0.6,
    metalness: 0.5,
  });

  const backstopPanels = [
    [homeX - 3.6, homeZ - 3.6, Math.PI / 4],
    [homeX - 4.8, homeZ + 0.6, Math.PI / 2 - 0.18],
    [homeX + 0.6, homeZ - 4.8, 0.18],
  ];
  const postGeo = new THREE.CylinderGeometry(0.1, 0.1, 5.4, 6);
  for (const [px, pz, rotY] of backstopPanels) {
    const panelGroup = new THREE.Group();
    panelGroup.position.set(px, 0.3, pz);
    panelGroup.rotation.y = rotY;

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5.0), backstopMat);
    screen.position.y = 2.6;
    panelGroup.add(screen);

    const postL = new THREE.Mesh(postGeo, shared.jetBlack);
    postL.position.set(-2.3, 2.7, 0);
    enableShadows(postL, true, false);
    panelGroup.add(postL);

    const postR = new THREE.Mesh(postGeo, shared.jetBlack);
    postR.position.set(2.3, 2.7, 0);
    enableShadows(postR, true, false);
    panelGroup.add(postR);

    addBox(panelGroup, 4.7, 0.14, 0.14, shared.jetBlack, 0, 5.2, 0, false, false);
    g.add(panelGroup);
  }

  // First-base & third-base dugouts with Carnelian red roofs
  const buildDugout = (dx, dz, rotY) => {
    const dg = new THREE.Group();
    dg.position.set(dx, 0.3, dz);
    dg.rotation.y = rotY;
    // Brick/concrete dugout walls
    addBox(dg, 9.2, 2.3, 0.35, shared.brick, 0, 1.15, -1.35, true, true);
    addBox(dg, 0.35, 2.3, 2.8, shared.brick, -4.45, 1.15, 0, true, true);
    addBox(dg, 0.35, 2.3, 2.8, shared.brick, 4.45, 1.15, 0, true, true);
    // Wooden player bench inside
    addBox(dg, 8.2, 0.5, 0.6, shared.warmWood, 0, 0.45, -0.7, false, true);
    // Slanted Carnelian red dugout roof with crisp white fascia
    const roof = addBox(dg, 9.8, 0.28, 3.6, shared.carnelian, 0, 2.55, 0.1, true, true);
    roof.rotation.x = 0.12;
    addBox(dg, 9.85, 0.16, 0.16, shared.crispWhite, 0, 2.72, 1.85, false, false);
    // Protective black rail
    addBox(dg, 8.8, 0.1, 0.1, shared.jetBlack, 0, 1.1, 1.3, false, false);
    g.add(dg);
  };

  buildDugout(homeX + 10.5, homeZ - 4.4, 0); // 1st-base dugout
  buildDugout(homeX - 4.4, homeZ + 10.5, Math.PI / 2); // 3rd-base dugout

  // Outfield fence arc with Carnelian red top rail + crisp white foul poles
  const segCount = 12;
  const fenceR = 42.5;
  for (let i = 0; i < segCount; i++) {
    const a0 = (i / segCount) * (Math.PI / 2);
    const a1 = ((i + 1) / segCount) * (Math.PI / 2);
    const am = (a0 + a1) * 0.5;
    const segLen = fenceR * (a1 - a0) + 0.15;
    const fx = homeX + Math.cos(am) * fenceR;
    const fz = homeZ + Math.sin(am) * fenceR;

    const wall = addBox(g, segLen, 2.2, 0.25, fenceGreenMat, fx, 1.35, fz, true, true);
    wall.rotation.y = -am + Math.PI / 2;
    const rail = addBox(g, segLen, 0.18, 0.3, shared.carnelian, fx, 2.5, fz, false, false);
    rail.rotation.y = -am + Math.PI / 2;
  }

  // White foul poles at LF & RF corners
  const foulPoleGeo = new THREE.CylinderGeometry(0.1, 0.12, 8.2, 6);
  const rfPole = new THREE.Mesh(foulPoleGeo, shared.crispWhite);
  rfPole.position.set(homeX + fenceR, 4.3, homeZ);
  g.add(rfPole);
  const lfPole = new THREE.Mesh(foulPoleGeo, shared.crispWhite);
  lfPole.position.set(homeX, 4.3, homeZ + fenceR);
  g.add(lfPole);

  // "HOY FIELD · BIG RED" scoreboard along center-field wall
  const sbAngle = Math.PI / 4;
  const sbGroup = new THREE.Group();
  sbGroup.position.set(
    homeX + Math.cos(sbAngle) * (fenceR + 1.2),
    0.3,
    homeZ + Math.sin(sbAngle) * (fenceR + 1.2)
  );
  sbGroup.rotation.y = -sbAngle - Math.PI / 2;
  addBox(sbGroup, 0.35, 5.2, 0.35, shared.jetBlack, -3.4, 2.6, 0, true, false);
  addBox(sbGroup, 0.35, 5.2, 0.35, shared.jetBlack, 3.4, 2.6, 0, true, false);
  addBox(sbGroup, 8.2, 3.2, 0.5, shared.jetBlack, 0, 5.0, 0, true, true);
  addBox(sbGroup, 8.3, 0.25, 0.55, shared.carnelian, 0, 6.7, 0, false, false);

  const sbMat = createSignMaterial(ctx, 'HOY FIELD · BIG RED', '#111111', '#FFFFFF', 512, 128, 0.55);
  nightEmissives.push({ mat: sbMat, day: 0.28, night: 1.05 });
  const sbFace = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.4), sbMat);
  sbFace.position.set(0, 5.0, 0.27);
  sbGroup.add(sbFace);
  g.add(sbGroup);

  // Night PointLight #4: Hoy Field / Gates promenade stadium light
  const hoyLight = new THREE.PointLight(0xeaf2ff, 1.9, 38, 1.5);
  hoyLight.position.set(x - 12, y + 9.0, z - 12);
  ctx.nightLights.push(hoyLight);

  return { group: g, light: hoyLight };
}

// ============================================================================
// 5. UPSON / PHILLIPS / CARPENTER / RHODES ACCENT ROOFTOPS (x=50..230, z=310..470)
// ============================================================================
function buildPerimeterBuildings(ctx, shared, nightEmissives, animatedRefs) {
  const container = new THREE.Group();
  container.name = 'EngQuadPerimeterBuildings';

  const solarMat = new THREE.MeshStandardMaterial({
    color: PALETTE.solarBlue,
    roughness: 0.18,
    metalness: 0.72,
  });

  const labWindowCoolMat = new THREE.MeshStandardMaterial({
    color: 0xdff5ff,
    emissive: new THREE.Color(PALETTE.labCyan),
    emissiveIntensity: 0.3,
    roughness: 0.2,
    metalness: 0.15,
  });
  nightEmissives.push({ mat: labWindowCoolMat, day: 0.14, night: 1.25 });

  const labWindowWarmMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b8,
    emissive: new THREE.Color(PALETTE.warmGlow),
    emissiveIntensity: 0.3,
    roughness: 0.25,
    metalness: 0.1,
  });
  nightEmissives.push({ mat: labWindowWarmMat, day: 0.14, night: 1.3 });

  const beaconRedMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelianBright,
    emissive: new THREE.Color(0xff2a2a),
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });
  animatedRefs.rhodesBeaconMat = beaconRedMat;

  const buildings = [
    {
      name: 'CarpenterHall',
      label: 'CARPENTER',
      x: 72,
      z: 328,
      w: 28,
      h: 11.5,
      d: 14.5,
      rotY: 0.04,
      wallMat: shared.limestone,
      solarRows: 2,
      solarCols: 5,
      hasDish: false,
      hasBeacon: false,
    },
    {
      name: 'PhillipsHall',
      label: 'PHILLIPS · ECE',
      x: 186,
      z: 338,
      w: 30,
      h: 12.8,
      d: 15.0,
      rotY: -0.05,
      wallMat: shared.brick,
      solarRows: 2,
      solarCols: 6,
      hasDish: true,
      hasBeacon: false,
    },
    {
      name: 'UpsonHall',
      label: 'UPSON · MAE/CS',
      x: 112,
      z: 456,
      w: 36,
      h: 13.6,
      d: 15.5,
      rotY: 0.02,
      wallMat: shared.steelDark,
      solarRows: 2,
      solarCols: 7,
      hasDish: false,
      hasBeacon: false,
    },
    {
      name: 'RhodesHall',
      label: 'RHODES · CS/ORIE',
      x: 212,
      z: 446,
      w: 22,
      h: 18.2,
      d: 18.5,
      rotY: -0.06,
      wallMat: shared.offWhite,
      solarRows: 2,
      solarCols: 4,
      hasDish: true,
      hasBeacon: true,
    },
  ];

  const solarPanelGeo = new THREE.BoxGeometry(2.5, 0.1, 1.55);
  const hvacRotors = [];

  for (const b of buildings) {
    const by = ctx.getHeight(b.x, b.z);
    const bg = new THREE.Group();
    bg.name = b.name;
    bg.position.set(b.x, by, b.z);
    bg.rotation.y = b.rotY;

    // Sunk foundation plinth (4m below terrain)
    addBox(bg, b.w + 1.2, 4.2, b.d + 1.2, shared.concreteDark, 0, -1.9, 0, false, true);

    // Main architectural mass
    addBox(bg, b.w, b.h, b.d, b.wallMat, 0, b.h / 2 + 0.1, 0, true, true);

    // Roof parapet trim + Carnelian red architectural accent line
    addBox(bg, b.w + 0.5, 0.55, b.d + 0.5, shared.jetBlack, 0, b.h + 0.25, 0, true, true);
    addBox(bg, b.w + 0.65, 0.24, b.d + 0.65, shared.carnelian, 0, b.h - 0.25, 0, false, false);

    // Glowing CS/ECE night lab windows along north & south facades
    const floors = Math.max(2, Math.floor(b.h / 3.4));
    const cols = Math.max(4, Math.floor(b.w / 4.2));
    const winW = (b.w - 3.6) / cols - 0.7;
    const winGeo = new THREE.BoxGeometry(winW, 1.45, 0.16);

    for (let fl = 0; fl < floors; fl++) {
      const wy = 2.4 + fl * 3.2;
      for (let col = 0; col < cols; col++) {
        const wx = -b.w / 2 + 2.2 + col * ((b.w - 3.6) / cols) + winW * 0.5;
        // Mix of glowing cool CS/ECE night labs, warm study rooms, and dark unlit bays
        const hash = (fl * 7 + col * 13 + b.name.length) % 5;
        const mat =
          hash === 0 || hash === 2
            ? labWindowCoolMat
            : hash === 3
              ? labWindowWarmMat
              : shared.glassCool;

        const winS = new THREE.Mesh(winGeo, mat);
        winS.position.set(wx, wy, b.d / 2 + 0.06);
        bg.add(winS);

        const winN = new THREE.Mesh(winGeo, mat);
        winN.position.set(wx, wy, -b.d / 2 - 0.06);
        bg.add(winN);
      }
    }

    // Modern mechanical penthouse on rooftop
    const phW = b.w * 0.36;
    const phH = 2.8;
    const phD = b.d * 0.42;
    const phX = -b.w * 0.22;
    const phZ = -b.d * 0.12;
    addBox(bg, phW, phH, phD, shared.steelMid, phX, b.h + 0.5 + phH / 2, phZ, true, true);
    // Louvered intake vents
    addBox(bg, phW + 0.12, 1.2, phD * 0.65, shared.jetBlack, phX, b.h + 1.85, phZ, false, false);
    // Exhaust stack & spinning HVAC fan rotor
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.8, 8), shared.silverPanel);
    stack.position.set(phX + phW * 0.3, b.h + 0.5 + phH + 0.85, phZ);
    enableShadows(stack);
    bg.add(stack);

    const rotor = new THREE.Group();
    rotor.position.set(phX - phW * 0.25, b.h + 0.5 + phH + 0.22, phZ);
    addBox(rotor, 1.2, 0.08, 0.22, shared.jetBlack, 0, 0, 0, false, false);
    addBox(rotor, 0.22, 0.08, 1.2, shared.jetBlack, 0, 0, 0, false, false);
    bg.add(rotor);
    hvacRotors.push(rotor);

    // Rooftop photovoltaic solar arrays tilted south
    const startX = b.w * 0.06;
    const stepX = 2.95;
    for (let r = 0; r < b.solarRows; r++) {
      const sz = -b.d * 0.22 + r * 3.1;
      for (let c = 0; c < b.solarCols; c++) {
        const sx = startX + c * stepX - ((b.solarCols - 1) * stepX) * 0.25;
        if (sx > b.w / 2 - 1.8 || sx < -b.w / 2 + 1.8) continue;
        // Aluminum support rack
        addBox(bg, 2.2, 0.45, 0.16, shared.silverPanel, sx, b.h + 0.72, sz - 0.35, false, false);
        const panel = new THREE.Mesh(solarPanelGeo, solarMat);
        panel.position.set(sx, b.h + 1.0, sz);
        panel.rotation.x = 0.36; // Tilted toward southern sun
        enableShadows(panel, true, true);
        bg.add(panel);
      }
    }

    // ECE/CS rooftop comms mast or aviation beacon
    if (b.hasDish) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.6, 6), shared.silverPanel);
      mast.position.set(phX, b.h + 0.5 + phH + 1.8, phZ - phD * 0.25);
      bg.add(mast);
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.45, 10, 1, true), shared.crispWhite);
      dish.position.set(phX, b.h + 0.5 + phH + 2.9, phZ - phD * 0.25 + 0.3);
      dish.rotation.x = Math.PI * 0.65;
      bg.add(dish);
    }

    if (b.hasBeacon) {
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), beaconRedMat);
      beacon.position.set(phX, b.h + 0.5 + phH + 3.7, phZ - phD * 0.25);
      bg.add(beacon);
    }

    // Compact building sign facing the Engineering Quad
    const signMat = createSignMaterial(ctx, b.label, '#111111', '#FFFFFF', 256, 64, 0.45);
    nightEmissives.push({ mat: signMat, day: 0.25, night: 0.95 });
    const faceSignZ = b.z < 395 ? b.d / 2 + 0.18 : -b.d / 2 - 0.18;
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.25), signMat);
    signMesh.position.set(0, b.h - 1.3, faceSignZ);
    if (faceSignZ < 0) signMesh.rotation.y = Math.PI;
    bg.add(signMesh);

    container.add(bg);
  }

  animatedRefs.hvacRotors = hvacRotors;
  return container;
}

// ============================================================================
// REGION ENTRYPOINT
// ============================================================================
export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'Region_EngQuad';

  const shared = {
    carnelian: new THREE.MeshStandardMaterial({
      color: PALETTE.carnelian,
      roughness: 0.42,
      metalness: 0.15,
    }),
    jetBlack: new THREE.MeshStandardMaterial({
      color: PALETTE.jetBlack,
      roughness: 0.45,
      metalness: 0.45,
    }),
    steelDark: new THREE.MeshStandardMaterial({
      color: PALETTE.steelDark,
      roughness: 0.4,
      metalness: 0.55,
    }),
    steelMid: new THREE.MeshStandardMaterial({
      color: PALETTE.steelMid,
      roughness: 0.42,
      metalness: 0.5,
    }),
    silverPanel: new THREE.MeshStandardMaterial({
      color: PALETTE.silverPanel,
      roughness: 0.3,
      metalness: 0.65,
    }),
    crispWhite: new THREE.MeshStandardMaterial({
      color: PALETTE.crispWhite,
      roughness: 0.35,
      metalness: 0.1,
    }),
    offWhite: new THREE.MeshStandardMaterial({
      color: PALETTE.offWhite,
      roughness: 0.55,
      metalness: 0.08,
    }),
    limestone: new THREE.MeshStandardMaterial({
      color: PALETTE.limestone,
      roughness: 0.82,
      metalness: 0.05,
    }),
    bluestone: new THREE.MeshStandardMaterial({
      color: PALETTE.bluestone,
      roughness: 0.85,
      metalness: 0.08,
    }),
    concreteDark: new THREE.MeshStandardMaterial({
      color: 0x454a52,
      roughness: 0.9,
      metalness: 0.05,
    }),
    brick: new THREE.MeshStandardMaterial({
      color: PALETTE.brick,
      roughness: 0.86,
      metalness: 0.04,
    }),
    warmWood: new THREE.MeshStandardMaterial({
      color: PALETTE.warmWood,
      roughness: 0.72,
      metalness: 0.05,
    }),
    glassCool: new THREE.MeshStandardMaterial({
      color: PALETTE.glassCool,
      roughness: 0.14,
      metalness: 0.35,
    }),
    glassAtrium: new THREE.MeshStandardMaterial({
      color: PALETTE.glassAtrium,
      transparent: true,
      opacity: 0.45,
      roughness: 0.12,
      metalness: 0.25,
    }),
  };

  const nightEmissives = [];
  const animatedRefs = {};

  // Build all 5 authentic Engineering Quad & CIS landmarks
  const gates = buildGatesHall(ctx, shared, nightEmissives, animatedRefs);
  group.add(gates.group);
  group.add(gates.light);

  const duffield = buildDuffieldHall(ctx, shared, nightEmissives, animatedRefs);
  group.add(duffield.group);
  group.add(duffield.light);

  const sundial = buildSundialPlaza(ctx, shared, nightEmissives, animatedRefs);
  group.add(sundial.group);
  group.add(sundial.light);

  const hoyField = buildHoyField(ctx, shared, nightEmissives);
  group.add(hoyField.group);
  group.add(hoyField.light);

  const perimeter = buildPerimeterBuildings(ctx, shared, nightEmissives, animatedRefs);
  group.add(perimeter);

  // Add region group to scene
  ctx.scene.add(group);

  // Register smooth procedural animations & day/night emissive transitions
  ctx.animatables.push({
    update(t, dt, state) {
      const isNight = Boolean(state && state.isNight);
      const weather = (state && state.weather) || 'clear';
      const windAmp =
        weather === 'storm' || weather === 'snow' || weather === 'rain' ? 0.26 : 0.1;

      // 1. Waving Cornell Engineering banners around the Sundial Plaza
      if (animatedRefs.banners) {
        for (const b of animatedRefs.banners) {
          b.pivot.rotation.x = Math.sin(t * 2.4 + b.phase) * windAmp;
          b.pivot.rotation.z = Math.cos(t * 1.7 + b.phase) * (windAmp * 0.45);
        }
      }

      // 2. Spinning rooftop HVAC fans on Upson/Phillips/Carpenter/Rhodes
      if (animatedRefs.hvacRotors) {
        for (let i = 0; i < animatedRefs.hvacRotors.length; i++) {
          animatedRefs.hvacRotors[i].rotation.y += (dt || 0.016) * (3.2 + i * 0.6);
        }
      }

      // 3. Rhodes Hall pulsing Carnelian-red rooftop beacon
      if (animatedRefs.rhodesBeaconMat) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
        animatedRefs.rhodesBeaconMat.emissiveIntensity = isNight
          ? 0.4 + pulse * 1.8
          : 0.2 + pulse * 0.4;
      }

      // 4. Sundial solar-arc orb subtly tracks timeOfDay
      if (animatedRefs.sundialOrb) {
        const tod = state && typeof state.timeOfDay === 'number' ? state.timeOfDay : 0.5;
        const arc = (tod * Math.PI * 2) % (Math.PI * 2);
        animatedRefs.sundialOrb.position.set(
          Math.sin(arc) * 1.45,
          2.85 + Math.cos(arc) * 1.15,
          Math.cos(arc) * 0.9
        );
      }

      // 5. Smooth day/night emissive intensity for windows, signs & 3 AM study tables
      const blend = Math.min(1, (dt || 0.016) * 3.5);
      for (const item of nightEmissives) {
        const target = isNight ? item.night : item.day;
        item.mat.emissiveIntensity += (target - item.mat.emissiveIntensity) * blend;
      }
    },
  });

  const anchors = {
    gatesHall: new THREE.Vector3(289.1, ctx.getHeight(289.1, 334.6) + 2, 334.6),
    duffieldHall: new THREE.Vector3(162.6, ctx.getHeight(162.6, 387.7) + 2, 387.7),
    engQuadSundial: new THREE.Vector3(95, ctx.getHeight(95, 395) + 1.5, 395),
    hoyField: new THREE.Vector3(315, ctx.getHeight(315, 435) + 1.5, 435),
    upsonHall: new THREE.Vector3(112, ctx.getHeight(112, 456) + 14, 456),
    rhodesHall: new THREE.Vector3(212, ctx.getHeight(212, 446) + 19, 446),
  };

  return { group, anchors };
}
