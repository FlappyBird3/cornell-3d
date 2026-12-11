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
  // Exact OSM center (305.3, 339.4) & true ~72m x 40m Morphosis footprint
  const x = 305.3;
  const z = 339.4;
  const y = ctx.getHeight(x, z);

  const g = new THREE.Group();
  g.name = 'GatesHall';
  g.position.set(x, y, z);
  g.rotation.y = -0.14;

  const perfTex = createPerforatedMetalTexture();
  const exoskeletonMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    map: perfTex,
    roughness: 0.30,
    metalness: 0.70,
  });

  // Morphosis signature sunset-orange metallic underside soffit & atrium frit
  const morphosisOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xe85d1a,
    emissive: new THREE.Color(0xc84308),
    emissiveIntensity: 0.22,
    roughness: 0.38,
    metalness: 0.35,
  });
  nightEmissives.push({ mat: morphosisOrangeMat, day: 0.16, night: 0.85 });

  const coolGlassGlowMat = new THREE.MeshStandardMaterial({
    color: 0xcbe8ff,
    emissive: new THREE.Color(PALETTE.coolGlow),
    emissiveIntensity: 0.22,
    roughness: 0.15,
    metalness: 0.2,
  });
  nightEmissives.push({ mat: coolGlassGlowMat, day: 0.15, night: 1.05 });

  const precastColMat = new THREE.MeshStandardMaterial({
    color: 0xc9c6be,
    roughness: 0.82,
    metalness: 0.05,
  });

  // Sunk foundation plinth + west Campus Rd entrance plaza deck
  addBox(g, 74, 5.2, 42, shared.concreteDark, 2, -2.2, 0, false, true);
  addBox(g, 28, 3.8, 34, shared.bluestone, -26, -1.75, 0, false, true);

  // Main 5-story Viracon glass curtain-wall core (east & center volume, ~20m tall)
  // Floors 1-2 recessed on the west end to carve out the dramatic double-height entrance plaza!
  const lowerH = 8.4;
  const upperH = 12.2;
  // Ground + 2nd floor glass core (recessed east of x=-12)
  addBox(g, 46, lowerH, 32, shared.glassCool, 11, lowerH / 2 + 0.3, 0, true, true);
  // Floors 3-5 full-length upper glass volume cantilevering dramatically west over the plaza!
  addBox(g, 68, upperH, 34, shared.glassCool, 0, lowerH + upperH / 2 + 0.3, 0, true, true);

  // Horizontal black floor slab bands & warm glowing interior studio levels
  for (let floor = 0; floor < 5; floor++) {
    const fy = 2.4 + floor * 3.9;
    const isUpper = floor >= 2;
    const w = isUpper ? 68.4 : 46.4;
    const cx = isUpper ? 0 : 11;
    const d = isUpper ? 34.4 : 32.4;
    addBox(g, w, 0.38, d, shared.jetBlack, cx, fy - 1.5, 0, false, false);
    const bandMat = floor === 2 ? morphosisOrangeMat : coolGlassGlowMat;
    addBox(g, w - 2.2, 1.5, d - 1.8, bandMat, cx, fy, 0, false, false);
  }

  // Faceted perforated stainless-steel Morphosis rainscreen skin wrapping North & South upper facades
  const northSkinShape = new THREE.Shape();
  northSkinShape.moveTo(-36, 7.6);
  northSkinShape.lineTo(-10, 7.2);
  northSkinShape.lineTo(35, 1.2);
  northSkinShape.lineTo(35, 21.2);
  northSkinShape.lineTo(-37, 22.0);
  northSkinShape.closePath();

  const skinExtrude = { depth: 0.9, bevelEnabled: false };
  const northSkin = new THREE.Mesh(new THREE.ExtrudeGeometry(northSkinShape, skinExtrude), exoskeletonMat);
  northSkin.position.set(0, 0, -17.9);
  northSkin.rotation.x = 0.06;
  enableShadows(northSkin);
  g.add(northSkin);

  const southSkinShape = new THREE.Shape();
  southSkinShape.moveTo(-36, 8.2);
  southSkinShape.lineTo(-8, 7.6);
  southSkinShape.lineTo(35, 1.5);
  southSkinShape.lineTo(35, 21.2);
  southSkinShape.lineTo(-37, 22.2);
  southSkinShape.closePath();

  const southSkin = new THREE.Mesh(new THREE.ExtrudeGeometry(southSkinShape, skinExtrude), exoskeletonMat);
  southSkin.position.set(0, 0, 17.0);
  southSkin.rotation.x = -0.06;
  enableShadows(southSkin);
  g.add(southSkin);

  // Diagonal exterior steel exoskeleton pleats along North & South faces
  for (let i = 0; i < 9; i++) {
    const rx = -30 + i * 7.6;
    const ribS = addBox(g, 0.55, 14.5, 0.65, shared.steelDark, rx, 14.8, 18.0, true, false);
    ribS.rotation.z = 0.22;
    const ribN = addBox(g, 0.55, 14.5, 0.65, shared.steelDark, rx, 14.8, -18.0, true, false);
    ribN.rotation.z = -0.20;
  }

  // Iconic deep cantilevered West entrance overhang + sculptural faceted stainless-steel prow & orange belly!
  const cantileverGroup = new THREE.Group();
  cantileverGroup.position.set(-24, 8.4, 0);
  // Signature vibrant sunset-orange metallic underside soffit over the west plaza!
  addBox(cantileverGroup, 26, 0.55, 34.4, morphosisOrangeMat, 0, 0, 0, false, true);
  // Faceted angular perforated stainless-steel west prow wrapping the cantilevered upper floors
  const westProw = addBox(cantileverGroup, 1.6, 13.8, 35.4, exoskeletonMat, -13.2, 6.8, 0, true, true);
  westProw.rotation.z = -0.16;
  // Sweeping sculptural upper roof canopy / folded metal hood curving across the top of Gates Hall
  const roofHood = addBox(cantileverGroup, 72, 1.4, 36.4, exoskeletonMat, 23, 13.6, 0, true, true);
  roofHood.rotation.z = 0.03;
  // Glowing LED soffit strip under the orange belly
  const soffitStrip = addBox(cantileverGroup, 20, 0.22, 0.9, coolGlassGlowMat, -1, -0.35, 0, false, false);
  animatedRefs.gatesBeacon = soffitStrip.material;
  g.add(cantileverGroup);

  // Two monumental precast-concrete-clad steel columns + Morphosis angular rock-splinter forms at plaza base
  for (const cz of [-8.8, 8.8]) {
    const col = addBox(g, 2.2, 8.8, 2.2, precastColMat, -30.5, 4.4, cz, true, true);
    col.rotation.z = -0.09;
    // Sculptural angular precast rock splinters at column base (tribute to Ithaca gorges)
    const spl1 = addBox(g, 5.2, 1.8, 3.8, precastColMat, -31.2, 0.8, cz + (cz > 0 ? 1.8 : -1.8), true, true);
    spl1.rotation.y = cz > 0 ? 0.35 : -0.35;
    spl1.rotation.z = 0.14;
  }

  // Double-height glazed entrance vestibule & orange-fritted atrium wall under the cantilever
  addBox(g, 4.5, 8.0, 16.5, shared.glassAtrium, -13.5, 4.2, 0, true, true);
  addBox(g, 0.5, 7.6, 12.0, morphosisOrangeMat, -11.4, 4.2, -3.5, false, false);

  // Rooftop skylight atrium monitor & mechanical penthouse
  addBox(g, 26, 2.8, 14, exoskeletonMat, 10, 23.2, -2, true, true);
  addBox(g, 18, 1.6, 7.5, morphosisOrangeMat, -10, 22.8, 2, false, false);

  // Crisp "BILL & MELINDA GATES HALL" fascia sign on west cantilever
  const gatesSignMat = createSignMaterial(ctx, 'BILL & MELINDA GATES HALL', '#111111', '#FFFFFF', 640, 128, 0.65);
  nightEmissives.push({ mat: gatesSignMat, day: 0.35, night: 1.05 });

  const westSign = addBox(g, 0.4, 2.1, 13.5, shared.jetBlack, -38.4, 11.2, 0, true, false);
  const westSignFace = new THREE.Mesh(new THREE.PlaneGeometry(13.0, 1.7), gatesSignMat);
  westSignFace.position.set(-0.22, 0, 0);
  westSignFace.rotation.y = -Math.PI / 2;
  westSign.add(westSignFace);
  addBox(g, 0.45, 0.25, 13.5, morphosisOrangeMat, -38.4, 10.0, 0, false, false);

  // Full Gates Hall West Entry Plaza & Hoy Rd / Campus Rd Streetscape:
  // Granite plaza terrace, stepped amphitheater seating + brushed-steel handrails, 10-loop bike corral,
  // Cornell CIS entrance totem, lighted stainless bollards, benches & Campus Rd TCAT shelter!
  const plazaStone = new THREE.MeshLambertMaterial({ color: '#9c9e9a' });
  const steelRail = new THREE.MeshStandardMaterial({ color: '#bfc6ce', roughness: 0.28, metalness: 0.84 });
  const benchWood = new THREE.MeshLambertMaterial({ color: '#8f603a' });
  const foliageM = new THREE.MeshLambertMaterial({ color: '#3b6e35' });
  const trunkM = new THREE.MeshLambertMaterial({ color: '#5b4432' });
  const bollardGlow = new THREE.MeshBasicMaterial({ color: '#fff3d4' });

  // Granite entrance plaza pavers extending west & north of Gates Hall
  addBox(g, 24.0, 0.25, 36.0, plazaStone, -24.0, 0.12, 0, false, true);
  // 3 stepped granite amphitheater seating ledges + dual brushed-steel handrails along the west plaza edge
  for (let s = 0; s < 3; s++) {
    addBox(g, 0.72, 0.36 * (3 - s), 18.0, plazaStone, -34.2 - s * 0.72, 0.18 * (3 - s), 1.5, false, true);
  }
  for (const rz of [-6.8, 0, 9.8]) {
    const rail = addBox(g, 2.4, 0.06, 0.06, steelRail, -34.9, 1.32, rz, false, false);
    rail.rotation.z = 0.34;
    addBox(g, 0.06, 0.96, 0.06, steelRail, -33.9, 1.0, rz, false, false);
    addBox(g, 0.06, 0.96, 0.06, steelRail, -35.8, 0.65, rz, false, false);
  }
  // 10-loop stainless Cornell bike rack corral along the south-west edge of Gates Plaza
  for (let bIdx = 0; bIdx < 10; bIdx++) {
    const bz = -14.5 + bIdx * 0.95;
    addBox(g, 0.82, 0.06, 0.06, steelRail, -26.5, 0.85, bz, false, false);
    addBox(g, 0.06, 0.82, 0.06, steelRail, -26.1, 0.42, bz, false, false);
    addBox(g, 0.06, 0.82, 0.06, steelRail, -26.9, 0.42, bz, false, false);
  }
  // Cornell CIS Wayfinding Totem Monolith on north-west corner of Gates Plaza
  addBox(g, 0.45, 3.1, 1.15, shared.jetBlack, -32.0, 1.55, -13.5, true, false);
  addBox(g, 0.48, 0.42, 1.18, shared.cornellRed, -32.0, 2.85, -13.5, false, false);
  // Plaza wooden slat benches + stainless LED bollards
  for (const bz of [-8.5, 7.5, 12.5]) {
    addBox(g, 0.72, 0.48, 2.5, benchWood, -21.5, 0.45, bz, false, true);
    addBox(g, 0.2, 0.95, 0.2, steelRail, -30.5, 0.48, bz, false, false);
    addBox(g, 0.22, 0.18, 0.22, bollardGlow, -30.5, 0.98, bz, false, false);
  }
  // Ornamental plaza trees in square cast-iron grates
  for (const [tx, tz] of [[-29.0, -10.5], [-29.0, 13.5], [-18.5, -15.5], [-18.5, 16.0]]) {
    addBox(g, 1.6, 0.14, 1.6, shared.jetBlack, tx, 0.24, tz, false, true);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 3.4, 7), trunkM);
    tr.position.set(tx, 1.8, tz);
    g.add(tr);
    const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, 1), foliageM);
    cr.position.set(tx, 4.4, tz);
    cr.castShadow = true;
    g.add(cr);
  }
  // Campus Rd TCAT Bus Shelter right on the north edge of Gates Hall
  addBox(g, 4.8, 0.18, 2.0, shared.jetBlack, -6.0, 2.85, -24.5, true, false);
  addBox(g, 4.6, 2.5, 0.12, shared.glassAtrium, -6.0, 1.45, -23.6, false, false);
  addBox(g, 3.4, 0.48, 0.55, benchWood, -6.0, 0.46, -24.1, false, true);

  // Night PointLight #1: Gates Hall cantilevered entrance glow
  const gatesLight = new THREE.PointLight(0xffb478, 2.2, 38, 1.6);
  gatesLight.position.set(x - 24, y + 7.0, z);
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

  const duffieldConstruction = buildDuffieldExpansionConstruction(ctx, shared, nightEmissives, animatedRefs);
  group.add(duffieldConstruction);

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

      // 4b. Duffield Expansion Tower Crane gently slews in the Ithaca breeze
      if (animatedRefs.craneJib) {
        animatedRefs.craneJib.rotation.y = -0.55 + Math.sin(t * 0.14) * 0.45;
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

// ============================================================================
// 6. DUFFIELD HALL EXPANSION CONSTRUCTION SITE (116 Hoy Rd, across from Gates)
//    Active 4-story structural steel frame, Phillips Hall plywood/scaffolding,
//    44m yellow tower crane, Hoy Rd closure barricades & green-scrim fencing.
// ============================================================================
function buildDuffieldExpansionConstruction(ctx, shared, nightEmissives, animatedRefs) {
  // Positioned right along closed Hoy Rd corridor between Phillips/Duffield (west) & Gates Hall (east)
  const x = 255.0;
  const z = 336.0;
  const y = ctx.getHeight(x, z);

  const g = new THREE.Group();
  g.name = 'DuffieldExpansionConstruction';
  g.position.set(x, y, z);

  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x7a6a55, roughness: 0.96, metalness: 0.0 });
  const gravelMat = new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.94, metalness: 0.02 });
  const steelOxideMat = new THREE.MeshStandardMaterial({ color: 0x7c3428, roughness: 0.55, metalness: 0.52 });
  const deckMetalMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.45, metalness: 0.6 });
  const plywoodMat = new THREE.MeshStandardMaterial({ color: 0xc9a876, roughness: 0.88, metalness: 0.0 });
  const craneYellowMat = new THREE.MeshStandardMaterial({ color: 0xe6a817, roughness: 0.42, metalness: 0.35 });
  const safetyOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf25c19, roughness: 0.55, metalness: 0.08 });
  const scrimGreenMat = new THREE.MeshStandardMaterial({ color: 0x1e4d34, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide });
  const trailerWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe8eaec, roughness: 0.72, metalness: 0.08 });
  const beaconRedMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: new THREE.Color(0xff1a1a),
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  nightEmissives.push({ mat: beaconRedMat, day: 0.8, night: 2.2 });

  // 1. Excavated gravel & dirt construction staging pad spanning closed Hoy Rd across from Gates Hall
  addBox(g, 24, 3.6, 58, dirtMat, 0, -1.65, 0, false, true);
  addBox(g, 20, 0.25, 52, gravelMat, 0, 0.2, 0, false, true);

  // 2. New 4-story Duffield Hall Expansion structural steel frame (red-oxide I-beams + corrugated floor decking)
  const frameX = -3.0;
  const frameZ = 2.0;
  const colXs = [-6, 0, 6];
  const colZs = [-14, -7, 0, 7, 14];
  const floorHeights = [0.3, 4.3, 8.3, 12.3, 16.3];

  // Vertical steel H-columns
  for (const cx of colXs) {
    for (const cz of colZs) {
      addBox(g, 0.48, 16.4, 0.48, steelOxideMat, frameX + cx, 8.4, frameZ + cz, true, true);
    }
  }
  // Horizontal steel girders & corrugated metal floor decks on levels 1-3 (level 4 open steel skeleton!)
  for (let f = 1; f < floorHeights.length; f++) {
    const fy = floorHeights[f];
    for (const cz of colZs) {
      addBox(g, 12.6, 0.45, 0.36, steelOxideMat, frameX, fy, frameZ + cz, true, false);
    }
    for (const cx of colXs) {
      addBox(g, 0.36, 0.45, 28.6, steelOxideMat, frameX + cx, fy, frameZ, true, false);
    }
    if (f <= 3) {
      addBox(g, 11.8, 0.22, 27.6, deckMetalMat, frameX, fy + 0.25, frameZ, true, true);
      addBox(g, 12.4, 1.05, 0.12, safetyOrangeMat, frameX, fy + 0.85, frameZ - 14.1, false, false);
      addBox(g, 12.4, 1.05, 0.12, safetyOrangeMat, frameX, fy + 0.85, frameZ + 14.1, false, false);
      addBox(g, 0.12, 1.05, 28.4, safetyOrangeMat, frameX + 6.1, fy + 0.85, frameZ, false, false);
    }
  }
  // Diagonal structural cross-bracing bays on east facade facing Gates Hall
  for (const bz of [-10.5, 3.5]) {
    const brace = addBox(g, 0.26, 8.2, 0.26, steelOxideMat, frameX + 6.0, 6.3, frameZ + bz, false, false);
    brace.rotation.x = 0.68;
  }

  // 3. Plywood enclosure panels & exterior scaffolding on Phillips Hall renovation side (west edge)
  addBox(g, 0.45, 13.0, 30.0, plywoodMat, frameX - 6.8, 6.8, frameZ, true, true);
  for (let sz = -14; sz <= 14; sz += 7) {
    addBox(g, 0.16, 14.2, 0.16, shared.steelDark, frameX - 8.2, 7.2, frameZ + sz, false, false);
    addBox(g, 1.4, 0.14, 0.14, shared.steelDark, frameX - 7.5, 4.2, frameZ + sz, false, false);
    addBox(g, 1.4, 0.14, 0.14, shared.steelDark, frameX - 7.5, 8.4, frameZ + sz, false, false);
    addBox(g, 1.4, 0.14, 0.14, shared.steelDark, frameX - 7.5, 12.6, frameZ + sz, false, false);
  }
  for (const sy of [4.3, 8.5, 12.7]) {
    addBox(g, 1.3, 0.12, 29.0, plywoodMat, frameX - 7.5, sy, frameZ, false, false);
  }

  // 4. Tall 44m Yellow Lattice Tower Crane overlooking Gates Hall & Duffield
  const craneBaseX = 6.5;
  const craneBaseZ = -11.0;
  addBox(g, 4.8, 1.4, 4.8, shared.concreteDark, craneBaseX, 0.7, craneBaseZ, true, true);
  const mastH = 42.0;
  for (const [mx, mz] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) {
    addBox(g, 0.24, mastH, 0.24, craneYellowMat, craneBaseX + mx, mastH / 2 + 1.0, craneBaseZ + mz, true, false);
  }
  for (let my = 3.5; my <= mastH; my += 3.5) {
    addBox(g, 2.0, 0.18, 0.18, craneYellowMat, craneBaseX, my, craneBaseZ - 0.95, false, false);
    addBox(g, 2.0, 0.18, 0.18, craneYellowMat, craneBaseX, my, craneBaseZ + 0.95, false, false);
    addBox(g, 0.18, 0.18, 2.0, craneYellowMat, craneBaseX - 0.95, my, craneBaseZ, false, false);
    addBox(g, 0.18, 0.18, 2.0, craneYellowMat, craneBaseX + 0.95, my, craneBaseZ, false, false);
  }

  // Rotating top jib assembly
  const jibPivot = new THREE.Group();
  jibPivot.position.set(craneBaseX, mastH + 1.2, craneBaseZ);
  jibPivot.userData.dynamic = true;
  addBox(jibPivot, 2.2, 2.6, 2.0, trailerWhiteMat, 1.6, 0.2, 1.2, true, false);
  addBox(jibPivot, 1.8, 1.4, 1.8, shared.glassCool, 1.9, 0.4, 1.35, false, false);
  addBox(jibPivot, 0.35, 6.2, 0.35, craneYellowMat, 0, 3.4, 0, false, false);
  addBox(jibPivot, 0.6, 0.6, 0.6, beaconRedMat, 0, 6.8, 0, false, false);
  addBox(jibPivot, 34.0, 1.2, 1.4, craneYellowMat, 15.0, 1.2, 0, true, false);
  addBox(jibPivot, 13.0, 1.1, 1.4, craneYellowMat, -6.5, 1.2, 0, true, false);
  addBox(jibPivot, 3.8, 2.4, 2.0, shared.concreteDark, -11.2, 1.0, 0, true, false);
  addBox(jibPivot, 0.12, 16.5, 0.12, shared.jetBlack, 21.0, -7.2, 0, false, false);
  addBox(jibPivot, 1.0, 1.2, 0.6, craneYellowMat, 21.0, -15.6, 0, false, false);
  g.add(jibPivot);
  animatedRefs.craneJib = jibPivot;

  // 5. Perimeter chain-link construction fence with dark-green privacy scrim + posts
  const fenceH = 2.5;
  addBox(g, 0.15, fenceH, 56.0, scrimGreenMat, 11.2, fenceH / 2 + 0.1, 0, false, true);
  addBox(g, 22.0, fenceH, 0.15, scrimGreenMat, 0.2, fenceH / 2 + 0.1, -28.0, false, true);
  addBox(g, 22.0, fenceH, 0.15, scrimGreenMat, 0.2, fenceH / 2 + 0.1, 28.0, false, true);
  for (let fz = -28; fz <= 28; fz += 5.6) {
    addBox(g, 0.12, fenceH + 0.25, 0.12, shared.steelDark, 11.2, fenceH / 2 + 0.15, fz, false, false);
  }

  // 6. Cornell Facilities Project Banner & "HOY RD CLOSED" Barricades
  const projSignMat = createSignMaterial(ctx, 'DUFFIELD HALL EXPANSION · CORNELL', '#B31B1B', '#FFFFFF', 640, 128, 0.2);
  const projSign = addBox(g, 0.25, 2.2, 9.6, shared.jetBlack, 11.5, 2.4, -14.0, false, false);
  const projFace = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.85), projSignMat);
  projFace.position.set(0.15, 0, 0);
  projFace.rotation.y = Math.PI / 2;
  projSign.add(projFace);

  const closedSignMat = createSignMaterial(ctx, 'HOY RD CLOSED · CONSTRUCTION', '#f25c19', '#111111', 512, 112, 0.2);
  const closedBoard = addBox(g, 5.2, 1.4, 0.25, shared.jetBlack, 4.5, 1.6, -29.8, false, false);
  const closedFace = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 1.15), closedSignMat);
  closedFace.position.set(0, 0, -0.15);
  closedFace.rotation.y = Math.PI;
  closedBoard.add(closedFace);

  // Concrete Jersey barriers & orange safety cones along Campus Rd / Hoy Rd edge
  for (let bx = -8; bx <= 10; bx += 4.2) {
    addBox(g, 3.6, 0.95, 0.65, shared.concrete, bx, 0.55, -29.4, false, true);
  }
  const coneGeo = new THREE.ConeGeometry(0.24, 0.78, 8);
  for (let cz = -26; cz <= 26; cz += 6.5) {
    const cone = new THREE.Mesh(coneGeo, safetyOrangeMat);
    cone.position.set(12.4, 0.45, cz);
    g.add(cone);
  }

  // 7. Jobsite construction trailer, yellow excavator & stacked steel I-beams
  addBox(g, 3.4, 3.0, 10.5, trailerWhiteMat, 7.6, 1.8, 16.5, true, true);
  addBox(g, 3.5, 0.35, 10.6, shared.carnelian, 7.6, 3.1, 16.5, false, false);

  // Yellow tracked excavator parked by the north entry
  addBox(g, 2.6, 0.75, 4.0, shared.jetBlack, 5.8, 0.55, -21.0, true, true);
  addBox(g, 2.3, 1.7, 3.0, craneYellowMat, 5.8, 1.75, -21.0, true, true);
  addBox(g, 1.0, 1.4, 1.4, shared.glassCool, 6.5, 2.2, -20.2, false, false);
  const boom1 = addBox(g, 0.42, 4.4, 0.52, craneYellowMat, 5.2, 3.5, -23.0, true, false);
  boom1.rotation.x = -0.65;
  const boom2 = addBox(g, 0.36, 3.4, 0.42, craneYellowMat, 5.2, 2.9, -25.4, true, false);
  boom2.rotation.x = 0.55;

  // Stacked steel I-beams & lumber bundles
  for (let i = 0; i < 4; i++) {
    addBox(g, 0.35, 0.35, 8.5, steelOxideMat, 5.2 + i * 0.55, 0.45, 2.0, false, true);
  }
  addBox(g, 2.2, 1.1, 4.8, plywoodMat, 7.2, 0.75, 7.0, false, true);

  return g;
}
