import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function createWinterGearGeometry(yOffset = 0, zOffset = 0) {
  const beanieDome = new THREE.SphereGeometry(0.166, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.56);
  beanieDome.translate(0, 0.035 + yOffset, zOffset);
  const beanieCuff = new THREE.CylinderGeometry(0.169, 0.173, 0.064, 8);
  beanieCuff.translate(0, 0.045 + yOffset, zOffset);
  const pomPom = new THREE.SphereGeometry(0.052, 6, 5);
  pomPom.translate(0, 0.215 + yOffset, zOffset);
  const scarfRing = new THREE.CylinderGeometry(0.166, 0.182, 0.084, 8);
  scarfRing.translate(0, -0.175 + yOffset, zOffset);
  const scarfTail = new THREE.BoxGeometry(0.09, 0.25, 0.036);
  scarfTail.rotateX(-0.08);
  scarfTail.translate(0.055, -0.295 + yOffset, 0.145 + zOffset);

  const parts = [beanieDome, beanieCuff, pomPom, scarfRing, scarfTail];
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return merged;
}

function createUmbrellaGeometry() {
  const umbHandle = new THREE.CylinderGeometry(0.016, 0.016, 0.14, 6);
  umbHandle.translate(0, -0.02, 0);
  const umbShaft = new THREE.CylinderGeometry(0.012, 0.012, 0.78, 6);
  umbShaft.translate(0, 0.42, 0);
  const umbCanopy = new THREE.SphereGeometry(0.56, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.38);
  umbCanopy.translate(0, 0.34, 0);
  const merged = mergeGeometries([umbHandle, umbShaft, umbCanopy], false);
  umbHandle.dispose();
  umbShaft.dispose();
  umbCanopy.dispose();
  return merged;
}

// Canvas tote hanging from a left-shoulder pivot at the origin (straps + rectangular body offset outward)
function createToteGeometry() {
  const parts = [];
  const body = new THREE.BoxGeometry(0.085, 0.36, 0.33);
  body.translate(0.055, -0.48, 0);
  parts.push(body);
  const hem = new THREE.BoxGeometry(0.095, 0.03, 0.34);
  hem.translate(0.055, -0.305, 0);
  parts.push(hem);
  for (const sx of [0.02, 0.09]) {
    for (const side of [-1, 1]) {
      const strap = new THREE.BoxGeometry(0.012, 0.32, 0.028);
      strap.rotateX(side * -0.29);
      strap.translate(sx, -0.15, side * 0.047);
      parts.push(strap);
    }
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged;
}

function createBirdGeometry() {
  const col = new THREE.Color();
  const prep = (raw, hex, underHex) => {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (g !== raw) raw.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    g.computeVertexNormals();
    const pos = g.attributes.position;
    const arr = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      col.set(underHex && pos.getY(i) < 0.005 ? underHex : hex).toArray(arr, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  };
  const quad = (a, b, c, d, hex) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    return prep(g, hex);
  };

  const bodyRaw = new THREE.OctahedronGeometry(0.1, 0);
  bodyRaw.scale(0.85, 0.62, 2.15);
  const body = prep(bodyRaw, '#6b4a33', '#d9c7a8');

  const headRaw = new THREE.OctahedronGeometry(0.055, 0);
  headRaw.translate(0, 0.025, 0.23);
  const head = prep(headRaw, '#6b4a33');

  const tail = quad(
    [-0.045, 0.0, -0.18], [0.045, 0.0, -0.18],
    [0.095, 0.01, -0.42], [-0.095, 0.01, -0.42],
    '#b5542f'
  );
  const wingInR = quad([0.1, 0.01, 0.14], [0.38, 0.01, 0.11], [0.38, 0.0, -0.11], [0.1, 0.0, -0.12], '#6b4a33');
  const wingOutR = quad([0.38, 0.01, 0.11], [0.65, 0.0, 0.02], [0.65, 0.0, -0.07], [0.38, 0.0, -0.11], '#6b4a33');
  const wingInL = quad([-0.1, 0.01, 0.14], [-0.1, 0.0, -0.12], [-0.38, 0.0, -0.11], [-0.38, 0.01, 0.11], '#6b4a33');
  const wingOutL = quad([-0.38, 0.01, 0.11], [-0.38, 0.0, -0.11], [-0.65, 0.0, -0.07], [-0.65, 0.0, 0.02], '#6b4a33');

  const parts = [body, head, tail, wingInR, wingOutR, wingInL, wingOutL];
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return merged;
}

function createBirdMaterial() {
  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  mat.customProgramCacheKey = () => 'bird-wing-v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = `attribute vec2 aWing;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
float bd = abs(transformed.x) - 0.10;
if (bd > 0.0) {
  float s = sign(transformed.x);
  bd *= 1.0 - aWing.y * 0.8;
  transformed.x = s * (0.10 + cos(aWing.x) * bd);
  transformed.y += sin(aWing.x) * bd;
}`
    );
  };
  return mat;
}

function createSignCanvas(lines, bg = '#121316', accent = '#B31B1B', textColor = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillRect(0, 236, 512, 20);
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    ctx.font = i === 0 ? 'bold 40px "JetBrains Mono", monospace' : '600 26px "JetBrains Mono", monospace';
    ctx.fillText(line, 256, 94 + i * 44);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWayfindingCanvas(lines) {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 640;
  const ctx = c.getContext('2d');
  // Dark architectural slate body
  ctx.fillStyle = '#1c2028';
  ctx.fillRect(0, 0, 384, 640);
  // Carnelian Red Cornell header band
  ctx.fillStyle = '#B31B1B';
  ctx.fillRect(0, 0, 384, 156);
  // Subtle limestone hairline separator
  ctx.fillStyle = '#d4cdc0';
  ctx.fillRect(0, 156, 384, 5);
  // Cornell University micro-wordmark
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.textAlign = 'left';
  ctx.font = '600 17px "JetBrains Mono", sans-serif';
  ctx.fillText('CORNELL UNIVERSITY', 26, 46);
  // Primary quad / district title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "JetBrains Mono", sans-serif';
  ctx.fillText(lines[0] || 'CORNELL', 26, 108);
  // Subtle compass/rule accent
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(26, 128, 332, 2);
  // Directional destination entries
  const arrows = ['↗', '→', '↖', '↓'];
  const entries = lines.slice(1);
  entries.forEach((line, idx) => {
    const y = 232 + idx * 124;
    ctx.fillStyle = '#B31B1B';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(arrows[idx % arrows.length], 26, y);
    ctx.fillStyle = '#f2efe9';
    ctx.font = '600 22px "JetBrains Mono", sans-serif';
    // Split bullet-separated landmarks onto two clean lines if needed
    const parts = line.split(' · ');
    if (parts.length > 1) {
      ctx.fillText(parts[0], 68, y - 8);
      ctx.fillStyle = '#c9c4ba';
      ctx.font = '500 20px "JetBrains Mono", sans-serif';
      ctx.fillText(parts.slice(1).join(' · '), 68, y + 22);
    } else {
      ctx.fillText(line, 68, y);
    }
    ctx.fillStyle = 'rgba(212,205,192,0.22)';
    ctx.fillRect(26, y + 48, 332, 2);
  });
  // Bottom Cornell Carnelian accent bar
  ctx.fillStyle = '#B31B1B';
  ctx.fillRect(0, 614, 384, 26);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBlueLightFaceTexture() {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1e24';
  ctx.fillRect(0, 0, 160, 512);
  // Carnelian red emergency header
  ctx.fillStyle = '#B31B1B';
  ctx.fillRect(0, 16, 160, 96);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('EMERGENCY', 80, 58);
  ctx.font = '600 15px sans-serif';
  ctx.fillText('CORNELL POLICE', 80, 90);
  // Brushed stainless faceplate
  ctx.fillStyle = '#bfc5cc';
  ctx.fillRect(28, 152, 104, 170);
  // Speaker grille lines
  ctx.fillStyle = '#252930';
  for (let y = 172; y <= 214; y += 8) {
    ctx.fillRect(46, y, 68, 4);
  }
  // Red push-to-call button
  ctx.fillStyle = '#c81e1e';
  ctx.beginPath();
  ctx.arc(80, 272, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('PUSH', 80, 276);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTcatBladeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f4f6f8';
  ctx.fillRect(0, 0, 256, 384);
  // TCAT royal blue header
  ctx.fillStyle = '#14559e';
  ctx.fillRect(0, 0, 256, 150);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('TCAT', 128, 78);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('BUS STOP', 128, 122);
  // Carnelian accent stripe
  ctx.fillStyle = '#B31B1B';
  ctx.fillRect(0, 150, 256, 16);
  // Route numbers
  ctx.fillStyle = '#142030';
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.fillText('30 · 81 · 82', 128, 240);
  ctx.fillStyle = '#475569';
  ctx.font = '600 20px sans-serif';
  ctx.fillText('CORNELL CAMPUS', 128, 296);
  ctx.fillText('TOMPKINS TRANSIT', 128, 330);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWasteBadgeTexture(label, bg) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 84);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(label, 128, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function smooth01(a, b, v) {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function resolveCampusHour(state) {
  const raw = state?.timeHours;
  if (typeof raw === 'number' && Number.isFinite(raw)) return ((raw % 24) + 24) % 24;
  const preset = state?.timePreset;
  if (preset === 'night' || (!preset && state?.isNight)) return 22;
  return preset === 'sunset' ? 18.5 : 13;
}

// Zero-GC diurnal & seasonal quad activity pacing (livelier noon/golden hour & spring, calmer dawn/dusk & winter)
function computeQuadActivityPace(state) {
  const hour = resolveCampusHour(state);
  const season = state?.season ? String(state.season).toLowerCase() : 'autumn';
  const noonPeak = Math.exp(-Math.pow((hour - 13.0) / 3.2, 2));
  const goldenPeak = Math.exp(-Math.pow((hour - 17.4) / 1.6, 2));
  const dawnCalm = 1 - smooth01(5.5, 9.0, hour);
  const duskCalm = smooth01(18.6, 21.5, hour);
  const diurnal = 0.72 + 0.34 * Math.max(noonPeak, goldenPeak * 0.92) - 0.16 * Math.max(dawnCalm, duskCalm);
  const seasonMult = season === 'spring' ? 1.08 : (season === 'winter' ? 0.80 : 1.0);
  return Math.max(0.55, Math.min(1.22, diurnal * seasonMult));
}

const _campusWindOut = { base: 0.95, wave: 0, strength: 0.95 };

// Deterministic zero-GC campus wind helper aligned with WeatherSystem's multi-harmonic gust field
function computeCampusWind(t, wState, x = 0, z = 0, out = _campusWindOut) {
  const safeT = Number.isFinite(t) ? t : 0;
  const spatialPhase = x * 0.018 + z * 0.012;
  const harmonic = Math.sin(safeT * 0.7 - spatialPhase) * 0.6 + Math.sin(safeT * 0.31 + 1.4 - spatialPhase * 0.65) * 0.4;
  const extGust = wState && Number.isFinite(wState.windGust)
    ? Math.max(-1.5, Math.min(1.5, wState.windGust))
    : null;
  const wave = extGust !== null ? (harmonic * 0.65 + extGust * 0.35) : harmonic;
  const weather = wState?.weather ? String(wState.weather).toLowerCase() : '';
  const season = wState?.season ? String(wState.season).toLowerCase() : '';
  const base = (weather === 'rain' || weather === 'storm')
    ? 1.65
    : (weather === 'winter' || weather === 'snow' || season === 'winter')
      ? 1.25
      : (season === 'autumn' ? 1.15 : 0.95);
  out.base = base;
  out.wave = wave;
  out.strength = base * (0.72 + 0.45 * (0.5 + 0.5 * wave));
  return out;
}

export function buildStreetscape(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({ color: '#1b1e24', roughness: 0.44, metalness: 0.72 });
  const slateMat = new THREE.MeshStandardMaterial({ color: '#242830', roughness: 0.62, metalness: 0.14 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#cbc4b6', roughness: 0.84 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8a5b36', roughness: 0.82 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#9c978d', roughness: 0.88 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#B31B1B', roughness: 0.5 });
  const recycleBlueMat = new THREE.MeshStandardMaterial({ color: '#1d5fa7', roughness: 0.52 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#edeae2', roughness: 0.7 });
  const brushedSteelMat = new THREE.MeshStandardMaterial({ color: '#aeb5bc', roughness: 0.38, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#96bdd6', roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.48 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4dc',
    emissive: new THREE.Color('#ffd07b'),
    emissiveIntensity: 1.6,
    roughness: 0.18,
  });
  const shelterGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff0cc',
    emissive: new THREE.Color('#ffc96b'),
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const cafeGlowMat = new THREE.MeshStandardMaterial({
    color: '#d08a3c',
    emissive: new THREE.Color('#ffbe63'),
    emissiveIntensity: 0.12,
    roughness: 0.2,
  });
  cafeGlowMat.name = 'CafePatioGlow';
  const blueLightMat = new THREE.MeshStandardMaterial({
    color: '#2b9cff',
    emissive: new THREE.Color('#1488ff'),
    emissiveIntensity: 2.4,
    roughness: 0.15,
  });
  const laptopScreenMat = new THREE.MeshStandardMaterial({
    color: '#d8ecff',
    emissive: new THREE.Color('#82caff'),
    emissiveIntensity: 0.3,
    roughness: 0.22,
  });
  if (Array.isArray(ctx.nightLights)) {
    ctx.nightLights.push(laptopScreenMat);
  }
  const blueLightFaceMat = new THREE.MeshStandardMaterial({ map: createBlueLightFaceTexture(), roughness: 0.55 });
  const tcatBladeMat = new THREE.MeshStandardMaterial({ map: createTcatBladeTexture(), roughness: 0.48 });
  const tcatMapMat = new THREE.MeshStandardMaterial({
    map: createSignCanvas(['TCAT CAMPUS ROUTES', '30 · 81 · 82 · 10', 'LIVE ARRIVALS AT TCATBUS.COM'], '#101824', '#14559e'),
    roughness: 0.42,
  });
  const trashBadgeMat = new THREE.MeshStandardMaterial({ map: createWasteBadgeTexture('TRASH', '#262930'), roughness: 0.55 });
  const recycleBadgeMat = new THREE.MeshStandardMaterial({ map: createWasteBadgeTexture('RECYCLE', '#14559e'), roughness: 0.55 });

  // 1. HO PLAZA (exact real-world heart of Cornell between Willard Straight, Cornell Store & Uris/Olin!)
  // Coordinates: Ho Plaza runs along x ≈ -40..-10, z ≈ 60..210
  {
    const hoGroup = new THREE.Group();
    const hoY = getHeight(-32, 138);

    // Street View-accurate dark charcoal cobblestone Ho Plaza pavers with light concrete curb border
    const paverCanvas = document.createElement('canvas');
    paverCanvas.width = 256;
    paverCanvas.height = 256;
    const pctx = paverCanvas.getContext('2d');
    pctx.fillStyle = '#383b40';
    pctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 256; x += 24) {
        pctx.fillStyle = ((x + y) % 48 === 0) ? '#2f3237' : '#43464c';
        pctx.fillRect(x + ((y / 16) % 2) * 12, y, 21, 13);
      }
    }
    const paverTex = new THREE.CanvasTexture(paverCanvas);
    paverTex.wrapS = THREE.RepeatWrapping;
    paverTex.wrapT = THREE.RepeatWrapping;
    paverTex.repeat.set(18, 30);
    paverTex.colorSpace = THREE.SRGBColorSpace;
    const paverMat = new THREE.MeshStandardMaterial({ map: paverTex, roughness: 0.88 });

    const plazaGeo = new THREE.PlaneGeometry(34, 92, 16, 32);
    plazaGeo.rotateX(-Math.PI / 2);
    const pPos = plazaGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const wx = pPos.getX(i) - 28;
      const wz = pPos.getZ(i) + 138;
      pPos.setXYZ(i, wx, getHeight(wx, wz) + 0.12, wz);
    }
    plazaGeo.computeVertexNormals();
    const plaza = new THREE.Mesh(plazaGeo, paverMat);
    plaza.receiveShadow = true;
    hoGroup.add(plaza);

    // Low Llenroc stone retaining wall & bike rack terrace along Willard Straight (from Street View)
    for (let rz = 122; rz <= 166; rz += 6) {
      const rx = -52;
      const ry = getHeight(rx, rz);
      const wallSeg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 6.2), stoneMat);
      wallSeg.position.set(rx, ry + 0.65, rz);
      wallSeg.castShadow = true;
      hoGroup.add(wallSeg);
    }

    // Iconic Ho Plaza Sundial Monument
    const dialX = -26, dialZ = 128;
    const dialY = getHeight(dialX, dialZ);
    const dialBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.5, 16), stoneMat);
    dialBase.position.set(dialX, dialY + 0.35, dialZ);
    hoGroup.add(dialBase);
    const dialPed = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.4, 12), stoneMat);
    dialPed.position.set(dialX, dialY + 1.2, dialZ);
    hoGroup.add(dialPed);
    const dialPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 16), ironMat);
    dialPlate.position.set(dialX, dialY + 1.95, dialZ);
    hoGroup.add(dialPlate);
    const gnomon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.75), ironMat);
    gnomon.position.set(dialX, dialY + 2.3, dialZ);
    gnomon.rotation.x = 0.45;
    hoGroup.add(gnomon);

    // Student Organization Quarter-Carding Tables on Ho Plaza (signature Cornell Street View sight!)
    const clubTables = [
      { x: -42, z: 112, canopy: true, lines: ['CORNELL', 'DRAGON DAY', 'SIGN-UPS'] },
      { x: -34.5, z: 115.5, canopy: false, lines: ['BIG RED', 'MARCHING BAND', 'JOIN TODAY'] },
      { x: -27, z: 112, canopy: true, lines: ['CU RACING', 'FSAE TEAM', 'HO PLAZA'] },
      { x: -19.5, z: 115.5, canopy: false, lines: ['CORNELL', 'DAILY SUN', 'FREE ISSUE'] },
      { x: -38, z: 104, canopy: true, lines: ['OUTING CLUB', 'GORGES & TRAILS', 'HO PLAZA'] },
      { x: -24, z: 104, canopy: false, lines: ['CHIMESMASTERS', 'MCGRAW TOWER', '161 STEPS'] },
    ];
    clubTables.forEach(({ x: tx, z: tz, canopy, lines }, idx) => {
      const ty = getHeight(tx, tz);
      const tGroup = new THREE.Group();
      tGroup.position.set(tx, ty + 0.12, tz);
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.98, 1.0), idx % 2 === 0 ? redMat : whiteMat);
      cloth.position.y = 0.36;
      cloth.castShadow = true;
      tGroup.add(cloth);
      // Table banner sign
      const bannerTex = createSignCanvas(lines, '#111114', '#B31B1B');
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 0.7),
        new THREE.MeshBasicMaterial({ map: bannerTex })
      );
      banner.position.set(0, 0.48, 0.52);
      tGroup.add(banner);
      // Canopy pop-up tent on alternating club tables
      if (canopy) {
        for (const [px, pz] of [[-1.15, -0.55], [1.15, -0.55], [-1.15, 0.55], [1.15, 0.55]]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.75, 6), ironMat);
          pole.position.set(px, 1.15, pz);
          tGroup.add(pole);
        }
        const tentTop = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.75, 4), redMat);
        tentTop.position.y = 2.85;
        tentTop.rotation.y = Math.PI / 4;
        tentTop.castShadow = true;
        tGroup.add(tentTop);
      }
      hoGroup.add(tGroup);
    });

    // Cornell Store Glass Entrance Canopy (Ho Plaza East side)
    const storeX = -6, storeZ = 142;
    const storeY = getHeight(storeX, storeZ);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(10, 0.35, 5.5), glassMat);
    canopy.position.set(storeX, storeY + 3.6, storeZ);
    hoGroup.add(canopy);
    const storeSignTex = createSignCanvas(['THE CORNELL STORE', 'HO PLAZA · BOOKS & GEAR'], '#141519', '#B31B1B');
    const storeSign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.5, 0.25), new THREE.MeshBasicMaterial({ map: storeSignTex }));
    storeSign.position.set(storeX, storeY + 4.4, storeZ + 2.8);
    hoGroup.add(storeSign);

    group.add(hoGroup);
  }

  // Helper: Minimum terrain height across a rotated rectangular footprint (for steep-slope grounding)
  function minFootprintHeight(x, z, hx, hz, rotY = 0) {
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    let minY = getHeight(x, z);
    for (const sx of [-hx, hx]) {
      for (const sz of [-hz, hz]) {
        const wx = x + sx * c + sz * s;
        const wz = z - sx * s + sz * c;
        const hy = getHeight(wx, wz);
        if (hy < minY) minY = hy;
      }
    }
    return minY;
  }

  // Helper: Outdoor Picnic Table + optional Cornell Red Umbrella (grounded cleanly on terrain)
  function addPicnicTable(x, z, rotY = 0, withUmbrella = false) {
    const y = getHeight(x, z);
    const minY = minFootprintHeight(x, z, 0.85, 0.85, rotY);
    const drop = Math.max(0.22, y - minY + 0.18);
    const legH = 0.78 + drop;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 1.05), woodMat);
    top.position.y = 0.78;
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);
    for (const bz of [-0.82, 0.82]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 0.34), woodMat);
      bench.position.set(0, 0.45, bz);
      bench.castShadow = true;
      g.add(bench);
    }
    for (const lx of [-0.78, 0.78]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, legH, 1.7), ironMat);
      leg.position.set(lx, 0.78 - legH / 2, 0);
      g.add(leg);
    }
    if (withUmbrella) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.75, 6), ironMat);
      pole.position.y = 1.22;
      g.add(pole);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.6, 8), redMat);
      umb.position.y = 2.65;
      umb.castShadow = true;
      g.add(umb);
    }
    group.add(g);
  }

  // Helper: Authentic Wooden-Slat & Cast-Iron Cornell Campus Bench (zero floating on slopes)
  function addBench(x, z, rotY = 0) {
    const y = getHeight(x, z);
    const minY = minFootprintHeight(x, z, 0.92, 0.25, rotY);
    const drop = Math.max(0.22, y - minY + 0.18);
    const legH = 0.46 + drop;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    // Three individual warm cedar seat slats
    for (const sz of [-0.17, 0.0, 0.17]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.045, 0.135), woodMat);
      slat.position.set(0, 0.45, sz);
      slat.castShadow = true;
      slat.receiveShadow = true;
      g.add(slat);
    }
    // Three individual angled backrest slats
    for (let i = 0; i < 3; i++) {
      const bSlat = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.105, 0.04), woodMat);
      bSlat.position.set(0, 0.61 + i * 0.135, -0.25 - i * 0.025);
      bSlat.rotation.x = -0.18;
      bSlat.castShadow = true;
      g.add(bSlat);
    }
    // Cast-iron end frames with slope-adapted embedded legs, backrest uprights & armrests
    for (const lx of [-0.88, 0.88]) {
      for (const fz of [-0.21, 0.21]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.065, legH, 0.065), ironMat);
        leg.position.set(lx, 0.46 - legH / 2, fz);
        g.add(leg);
      }
      const seatBar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.06, 0.52), ironMat);
      seatBar.position.set(lx, 0.43, 0);
      g.add(seatBar);
      const backBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.06), ironMat);
      backBar.position.set(lx, 0.72, -0.27);
      backBar.rotation.x = -0.18;
      g.add(backBar);
      const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.045, 0.44), ironMat);
      armRest.position.set(lx, 0.64, -0.02);
      g.add(armRest);
      const armFront = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.055), ironMat);
      armFront.position.set(lx, 0.54, 0.19);
      g.add(armFront);
    }
    // Central under-seat iron support strap
    const midStrap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.46), ironMat);
    midStrap.position.set(0, 0.42, 0);
    g.add(midStrap);
    group.add(g);
  }

  const streetLampBanners = [];

  // Helper: Ithaca Cast-Iron Carriage Street Lamp (emissive lantern globe, zero dynamic PointLights)
  function addStreetLamp(x, z, _unused = false, withBanner = false) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    // Embedded octagonal plinth so base never floats on slopes
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.27, 0.55, 8), ironMat);
    plinth.position.y = 0.04;
    g.add(plinth);
    // Fluted cast-iron pedestal base + collar ring
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.21, 0.85, 8), ironMat);
    base.position.y = 0.68;
    g.add(base);
    const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.08, 8), ironMat);
    baseCollar.position.y = 1.12;
    g.add(baseCollar);
    // Slender tapered cast-iron shaft + capital collar
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 3.15, 8), ironMat);
    pole.position.y = 2.7;
    pole.castShadow = true;
    g.add(pole);
    const capCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.14, 8), ironMat);
    capCollar.position.y = 4.3;
    g.add(capCollar);
    // 4-sided Ithaca carriage lantern cradle + emissive frosted globe + corner ribs + pagoda hood
    const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.1, 0.14, 4), ironMat);
    cradle.position.y = 4.42;
    cradle.rotation.y = Math.PI / 4;
    g.add(cradle);
    const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.42, 4), lampGlowMat);
    globe.position.y = 4.68;
    globe.rotation.y = Math.PI / 4;
    g.add(globe);
    for (const [rx, rz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.46, 0.025), ironMat);
      rib.position.set(rx, 4.69, rz);
      g.add(rib);
    }
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 4), ironMat);
    hood.position.y = 5.0;
    hood.rotation.y = Math.PI / 4;
    g.add(hood);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 6), ironMat);
    finial.position.y = 5.18;
    g.add(finial);
    if (withBanner) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.04), ironMat);
      arm.position.set(0.36, 4.15, 0);
      g.add(arm);
      const finialTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), ironMat);
      finialTip.position.set(0.71, 4.15, 0);
      g.add(finialTip);
      streetLampBanners.push({
        x: x + 0.38,
        y: y + 4.13,
        z,
        phase: streetLampBanners.length * 1.45,
      });
    }
    group.add(g);
  }

  // Helper: Cornell Blue Light Emergency Phone Tower (grounded plinth, faceplate & emissive beacon)
  function addBlueLight(x, z) {
    const y = getHeight(x, z);
    const minY = minFootprintHeight(x, z, 0.25, 0.25, 0);
    const drop = Math.max(0.22, y - minY + 0.18);
    const plinthH = 0.25 + drop;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.5, plinthH, 0.5), limestoneMat);
    plinth.position.y = 0.25 - plinthH / 2;
    g.add(plinth);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.75, 0.3), ironMat);
    post.position.y = 1.56;
    post.castShadow = true;
    g.add(post);
    const redBand = new THREE.Mesh(new THREE.BoxGeometry(0.316, 0.48, 0.316), redMat);
    redBand.position.y = 2.48;
    g.add(redBand);
    // Shared EMERGENCY / CORNELL POLICE faceplate on front & back
    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 1.15), blueLightFaceMat);
    frontFace.position.set(0, 1.65, 0.155);
    g.add(frontFace);
    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 1.15), blueLightFaceMat);
    backFace.position.set(0, 1.65, -0.155);
    backFace.rotation.y = Math.PI;
    g.add(backFace);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.09, 10), brushedSteelMat);
    collar.position.y = 2.97;
    g.add(collar);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.25, 10), blueLightMat);
    beacon.position.y = 3.13;
    g.add(beacon);
    const beaconDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      blueLightMat
    );
    beaconDome.position.y = 3.25;
    g.add(beaconDome);
    group.add(g);
  }

  // Helper: Bike Rack with Grounded Base Rail & Parked Bikes
  function addBikeRack(x, z, rotY = 0) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const baseRail = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 0.42), ironMat);
    baseRail.position.set(0, -0.07, 0);
    g.add(baseRail);
    for (let i = 0; i < 5; i++) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 12, Math.PI), ironMat);
      hoop.position.set(-1.6 + i * 0.8, 0.04, 0);
      hoop.rotation.y = Math.PI / 2;
      g.add(hoop);
      if (i % 2 === 0) {
        const wheel1 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 12), ironMat);
        wheel1.position.set(-1.6 + i * 0.8 + 0.12, 0.34, 0.45);
        wheel1.rotation.y = Math.PI / 2;
        g.add(wheel1);
        const wheel2 = wheel1.clone();
        wheel2.position.z = -0.45;
        g.add(wheel2);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.95), i === 0 ? redMat : whiteMat);
        frame.position.set(-1.6 + i * 0.8 + 0.12, 0.58, 0);
        g.add(frame);
      }
    }
    group.add(g);
  }

  // Helper: Authentic Cornell Wayfinding Monolith (dark slate + pale limestone plinth/cap + Carnelian red accents)
  function addWayfindingSign(x, z, rotY, lines) {
    const y = getHeight(x, z);
    const minY = minFootprintHeight(x, z, 0.62, 0.24, rotY);
    const drop = Math.max(0.34, y - minY + 0.18);
    const baseH = 0.38 + drop;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    // Pale limestone plinth embedded below lowest terrain corner so zero floating on slopes
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.24, baseH, 0.48), limestoneMat);
    base.position.y = 0.38 - baseH / 2;
    g.add(base);
    // Dark architectural slate monolith body
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.26, 0.28), slateMat);
    body.position.y = 1.5;
    body.castShadow = true;
    g.add(body);
    // Carnelian red side reveal accent strips
    for (const sx of [-0.54, 0.54]) {
      const reveal = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.16, 0.24), redMat);
      reveal.position.set(sx, 1.5, 0);
      g.add(reveal);
    }
    // Pale limestone beveled cap
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.38), limestoneMat);
    cap.position.y = 2.68;
    g.add(cap);
    // Properly aspect-matched portrait Cornell wayfinding graphics on both faces
    const tex = createWayfindingCanvas(lines);
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.56), faceMat);
    front.position.set(0, 1.66, 0.146);
    g.add(front);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.56), faceMat);
    back.position.set(0, 1.66, -0.146);
    back.rotation.y = Math.PI;
    g.add(back);
    group.add(g);
  }

  // Helper: Cornell TCAT Bus Shelter (grounded concrete pad, glass windscreens, slatted bench, route map & TCAT blade)
  function addTcatShelter(x, z, rotY = 0) {
    const y = getHeight(x, z);
    const minY = minFootprintHeight(x, z, 2.5, 1.25, rotY);
    const drop = Math.max(0.38, y - minY + 0.18);
    const padH = 0.08 + drop;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    // Level concrete pad extending below lowest terrain corner
    const pad = new THREE.Mesh(new THREE.BoxGeometry(5.0, padH, 2.5), limestoneMat);
    pad.position.set(0, 0.08 - padH / 2, 0);
    pad.receiveShadow = true;
    g.add(pad);
    // Tempered glass back wall & side windscreens with steel mullions
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.36, 2.28, 0.06), glassMat);
    backWall.position.set(0, 1.32, -0.82);
    g.add(backWall);
    for (const sx of [-2.18, 2.18]) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.28, 1.58), glassMat);
      sideGlass.position.set(sx, 1.32, -0.02);
      g.add(sideGlass);
    }
    // 4 steel corner posts + 2 back mullions + top/bottom glass rails
    for (const px of [-2.18, 2.18]) {
      for (const pz of [-0.82, 0.78]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.52, 0.09), ironMat);
        p.position.set(px, 1.34, pz);
        p.castShadow = true;
        g.add(p);
      }
    }
    for (const mx of [-0.72, 0.72]) {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.48, 0.06), ironMat);
      mul.position.set(mx, 1.32, -0.82);
      g.add(mul);
    }
    for (const ry of [0.22, 2.46]) {
      const backRail = new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.06, 0.08), ironMat);
      backRail.position.set(0, ry, -0.82);
      g.add(backRail);
    }
    // Cantilevered steel roof + Carnelian red fascia + warm emissive ceiling light strip (no PointLight)
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.14, 2.35), ironMat);
    roof.position.set(0, 2.62, 0.04);
    roof.castShadow = true;
    g.add(roof);
    const redFascia = new THREE.Mesh(new THREE.BoxGeometry(5.19, 0.12, 2.39), redMat);
    redFascia.position.set(0, 2.74, 0.04);
    g.add(redFascia);
    const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 0.22), shelterGlowMat);
    lightStrip.position.set(0, 2.53, -0.05);
    g.add(lightStrip);
    // Properly supported slatted wooden bench anchored to pad
    for (const sz of [-0.56, -0.38]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.15), woodMat);
      slat.position.set(0, 0.54, sz);
      g.add(slat);
    }
    for (const lx of [-1.45, 0, 1.45]) {
      const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.42), ironMat);
      bLeg.position.set(lx, 0.3, -0.47);
      g.add(bLeg);
    }
    // Interior TCAT route map / schedule display case
    const mapFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.78, 0.07), ironMat);
    mapFrame.position.set(0, 1.56, -0.76);
    g.add(mapFrame);
    const mapFace = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.68), tcatMapMat);
    mapFace.position.set(0, 1.56, -0.72);
    g.add(mapFace);
    // Dedicated TCAT bus stop blade signpost beside shelter
    const postH = 2.605 + drop;
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, postH, 6), ironMat);
    signPost.position.set(2.65, 2.605 - postH / 2, 0.88);
    g.add(signPost);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.05), brushedSteelMat);
    blade.position.set(2.65, 2.25, 0.88);
    g.add(blade);
    const bladeFront = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.74), tcatBladeMat);
    bladeFront.position.set(2.65, 2.25, 0.91);
    g.add(bladeFront);
    const bladeBack = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.74), tcatBladeMat);
    bladeBack.position.set(2.65, 2.25, 0.85);
    bladeBack.rotation.y = Math.PI;
    g.add(bladeBack);
    group.add(g);
  }

  // Helper: Cornell Paired Trash & Recycling Waste Station (concrete pad + dark Trash & blue Recycle hoods)
  function addWasteStation(x, z, rotY = 0) {
    const y = getHeight(x, z);
    const minY = minFootprintHeight(x, z, 0.87, 0.46, rotY);
    const drop = Math.max(0.30, y - minY + 0.18);
    const padH = 0.06 + drop;
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    bg.rotation.y = rotY;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.74, padH, 0.92), limestoneMat);
    pad.position.set(0, 0.06 - padH / 2, 0);
    bg.add(pad);
    const units = [
      { dx: -0.43, hoodMat: slateMat, badgeMat: trashBadgeMat },
      { dx: 0.43, hoodMat: recycleBlueMat, badgeMat: recycleBadgeMat },
    ];
    for (const u of units) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.92, 0.66), woodMat);
      body.position.set(u.dx, 0.52, 0);
      body.castShadow = true;
      bg.add(body);
      // Dark iron corner trim collar
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.7), ironMat);
      collar.position.set(u.dx, 0.98, 0);
      bg.add(collar);
      // Distinct pitched/domed hood (charcoal for Trash, royal blue for Recycle)
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.72), u.hoodMat);
      hood.position.set(u.dx, 1.13, 0);
      bg.add(hood);
      const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.58), u.hoodMat);
      capTop.position.set(u.dx, 1.28, 0);
      bg.add(capTop);
      // Recessed chute opening on front & back
      for (const cz of [0.365, -0.365]) {
        const chute = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.02), ironMat);
        chute.position.set(u.dx, 1.11, cz);
        bg.add(chute);
      }
      // Crisp TRASH / RECYCLE badge
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.2), u.badgeMat);
      badge.position.set(u.dx, 0.76, 0.336);
      bg.add(badge);
    }
    group.add(bg);
  }

  // --- POPULATE REAL CORNELL QUADS & STREETS ---

  // Ho Plaza outdoor dining tables & umbrellas (outside Willard Straight & Cornell Store)
  const hoTables = [
    [-22, 118], [-22, 126], [-22, 136], [-22, 146], [-22, 156],
    [-38, 124], [-38, 134], [-38, 144], [-38, 154],
    [-16, 162], [-28, 166], [-40, 166],
  ];
  hoTables.forEach(([x, z], i) => addPicnicTable(x, z, (i % 3) * 0.2, i % 2 === 0));

  // Arts Quad benches & tables along the diagonal paths & Goldwin Smith / Stone Row edges
  for (let z = -230; z <= -35; z += 26) {
    addBench(-24, z, Math.PI / 2);
    addBench(52, z, -Math.PI / 2);
    addStreetLamp(-28, z, z % 52 === 0);
    addStreetLamp(56, z, z % 52 === 0);
  }
  addPicnicTable(44, -108, 0.1, true);
  addPicnicTable(44, -130, -0.1, true);
  addPicnicTable(-18, -120, 0.15, false);

  // Ho Plaza & Central Ave streetlamps + benches
  for (let z = 65; z <= 220; z += 22) {
    addStreetLamp(-45, z, z % 44 === 0);
    addStreetLamp(z >= 210 ? -14 : -12, z, false);
    if (z % 44 === 0) addBench(-42, z + 6, Math.PI / 2);
  }

  // Engineering Quad (outside Duffield, Gates, Upson, Carpenter, Hollister — road & building clear)
  const engTables = [
    [125, 360], [135, 360], [125, 378], [135, 378],
    [245, 345], [258, 342], [245, 355], [95, 345],
  ];
  engTables.forEach(([x, z], i) => addPicnicTable(x, z, 0, i % 2 === 0));
  const engLampsBenches = [
    [55, 335, 63, 340], [89, 335, 97, 340], [123, 335, 131, 340],
    [155, 330, 163, 329], [188, 327, 201, 339], [225, 335, 233, 340], [259, 335, 267, 340],
  ];
  engLampsBenches.forEach(([lx, lz, bx, bz]) => {
    addStreetLamp(lx, lz);
    addBench(bx, bz, 0);
  });

  // Ag Quad (between Mann Library, Warren, Plant Science, Kennedy, Bailey)
  const agTables = [
    [540, -68], [552, -68], [540, -52], [585, -80], [500, -78],
  ];
  agTables.forEach(([x, z], i) => addPicnicTable(x, z, 0.1, i % 2 === 0));
  for (let x = 470; x <= 640; x += 34) {
    addStreetLamp(x, -95);
    addBench(x + 6, -90, 0);
  }

  // North Campus — Louie's Lunch tables, Risley, RPCC, Appel, Balch (road & building clear)
  const northTables = [
    [255, -506], [262, -506], [254, -509], [262, -516], // Louie's Lunch late-night tables!
    [565, -850], [575, -850], [660, -610], [667, -608],
  ];
  northTables.forEach(([x, z], i) => addPicnicTable(x, z, 0.2, i < 4));
  const northLamps = [
    [229, -556], [278, -560], [326, -560], [374, -560], [424, -559],
    [467, -563], [518, -560], [564, -570], [612, -570], [662, -560],
  ];
  northLamps.forEach(([lx, lz]) => addStreetLamp(lx, lz));

  // West Campus — Libe Slope overlook benches & gothic courtyards
  for (let z = -30; z <= 130; z += 28) {
    addBench(-120, z, -Math.PI / 2);
    addStreetLamp(-116, z);
  }
  addPicnicTable(-340, 45, 0.3, true);
  addPicnicTable(-352, 45, -0.2, true);

  // Blue Light Emergency Phones across campus (road & building clear)
  const blueLights = [
    [-32, 85], [-32, 175], [14, -40], [14, -225], [60, -118],
    [135, 335], [255, 325], [530, -82], [252, -522], [586, -765],
    [-115, 45], [-330, 50], [-85, 580],
  ];
  blueLights.forEach(([x, z]) => addBlueLight(x, z));

  // Bike Racks outside major academic & dining halls (road & building clear)
  const bikeRacks = [
    [52, -110, Math.PI / 2], [20, 48, 0], [-42, 45, 0], [-48, 140, Math.PI / 2],
    [132, 372, Math.PI / 2], [257, 332, 0], [630, -75, Math.PI / 2], [243, -543, 0],
    [463, -839, 0], [-300, 96, Math.PI / 2],
  ];
  bikeRacks.forEach(([x, z, r]) => addBikeRack(x, z, r));

  // TCAT Bus Shelters at real Cornell bus stops (road & building clear)
  addTcatShelter(145, 195, Math.PI / 2);    // Statler Hall / East Ave
  addTcatShelter(152, -115, Math.PI / 2);   // Goldwin Smith / East Ave
  addTcatShelter(242, -525, 0);             // Risley / Thurston Ave
  addTcatShelter(-88, 650, Math.PI / 2);    // Collegetown / College Ave
  addTcatShelter(-255, 65, 0);              // West Campus / Baker Flagpole

  // Cornell Slate, Limestone & Carnelian-Red Wayfinding Monoliths
  addWayfindingSign(16, -55, 0, ['ARTS QUAD', 'GOLDWIN SMITH · MCGRAW', 'SIBLEY · OLIN LIBRARY']);
  addWayfindingSign(-28, 92, 0, ['HO PLAZA', 'WILLARD STRAIGHT HALL', 'THE CORNELL STORE']);
  addWayfindingSign(140, 332, 0, ['ENGINEERING QUAD', 'DUFFIELD · GATES HALL', 'UPSON · HOLLISTER']);
  addWayfindingSign(535, -75, 0, ['AG QUAD', 'MANN LIBRARY · WARREN', 'PLANT SCIENCE · BAILEY']);
  addWayfindingSign(260, -528, 0, ['NORTH CAMPUS', "LOUIE'S LUNCH · RISLEY", 'BALCH · MORRISON']);
  addWayfindingSign(-112, 30, Math.PI / 2, ['LIBE SLOPE', 'WEST CAMPUS HOUSES', 'BAKER TOWER']);

  // Cornell Gateway Signs: limestone wall, white coping & a carnelian panel readable from both sides
  const gatewayFaceMats = [];
  function addGatewaySign(x, z, rotY, title, subtitle) {
    const y = getHeight(x, z);
    const drop = y - minFootprintHeight(x, z, 3.1, 0.6, rotY) + 0.3;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const addBox = (w, h, d, bx, by, mat) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      box.position.set(bx, by, 0);
      box.castShadow = true;
      g.add(box);
    };
    addBox(6.0, 0.4 + drop, 1.0, 0, (0.4 - drop) / 2, stoneMat);
    addBox(4.8, 1.5, 0.5, 0, 1.15, limestoneMat);
    addBox(5.0, 0.16, 0.66, 0, 1.98, whiteMat);
    for (const side of [-1, 1]) {
      addBox(0.7, 2.1, 0.74, side * 2.65, 1.45, limestoneMat);
      addBox(0.88, 0.18, 0.92, side * 2.65, 2.59, whiteMat);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 288;
    const c = canvas.getContext('2d');
    c.fillStyle = '#B31B1B';
    c.fillRect(0, 0, 1024, 288);
    c.strokeStyle = '#f7f3ea';
    c.lineWidth = 6;
    c.strokeRect(16, 16, 992, 256);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.font = '700 84px Georgia, "Times New Roman", serif';
    c.fillText(title, 512, 142, 940);
    c.font = '600 44px Georgia, "Times New Roman", serif';
    c.fillText(subtitle, 512, 220, 940);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.5,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: tex,
      emissiveIntensity: 0.2,
    });
    gatewayFaceMats.push(faceMat);
    for (const side of [1, -1]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.2375), faceMat);
      face.position.set(0, 1.15, side * 0.262);
      if (side < 0) face.rotation.y = Math.PI;
      g.add(face);
    }
    group.add(g);
  }
  addGatewaySign(-29.5, 302.5, 0, 'Cornell University', 'COLLEGETOWN GATEWAY');
  addGatewaySign(269.5, -502.5, 0, 'Cornell University', 'NORTH CAMPUS');
  addGatewaySign(223, -608, 0, 'Risley Hall', 'CORNELL UNIVERSITY'); // between the brick gate pillars

  // Statler Terrace Red-Umbrella Cafe Tables along Feeney Way / East Ave (clear of Statler footprint)
  for (let tz = 176; tz <= 204; tz += 7) {
    addPicnicTable(tz >= 204 ? 166 : 171, tz, 0, true);
  }

  // Collegetown Bagels (CTB) Outdoor Patio Cafe Tables & College Ave Streetlamps (clear of Sheldon Court)
  const ctbTables = [[-78, 625], [-76, 628], [-80, 668], [-82, 664]];
  ctbTables.forEach(([tx, tz], i) => addPicnicTable(tx, tz, 0.15, i % 2 === 0));
  const ctbLamps = [[-64, 625], [-64, 634], [-61, 643], [-61, 652], [-61, 661], [-64, 670]];
  ctbLamps.forEach(([lx, lz]) => addStreetLamp(lx, lz));

  // Cornell Red Fire Hydrants at quad & road intersections (road & building clear)
  const hydrants = [
    [595, -75], [168, 195], [283, 322], [250, -520], [-20, 88], [52, -45], [-90, 627],
  ];
  hydrants.forEach(([hx, hz]) => {
    const hy = getHeight(hx, hz);
    const hg = new THREE.Group();
    hg.position.set(hx, hy, hz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.72, 8), redMat);
    body.position.y = 0.36;
    hg.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), whiteMat);
    dome.position.y = 0.74;
    hg.add(dome);
    group.add(hg);
  });

  // McGraw Hall's iconic French Second Empire Central Pavilion Tower on Stone Row (matched to Arts Quad Street View!)
  {
    const mx = -58, mz = -124;
    const my = getHeight(mx, mz);
    const mcgrawTower = new THREE.Group();
    mcgrawTower.position.set(mx, my + 14.5, mz);
    const pavBody = new THREE.Mesh(new THREE.BoxGeometry(11.5, 6.2, 11.5), stoneMat);
    pavBody.position.y = 3.1;
    pavBody.castShadow = true;
    mcgrawTower.add(pavBody);
    const pavRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 6.6, 8.2, 4),
      new THREE.MeshStandardMaterial({ color: '#3b424d', roughness: 0.72 })
    );
    pavRoof.position.y = 10.2;
    pavRoof.rotation.y = Math.PI / 4;
    pavRoof.castShadow = true;
    mcgrawTower.add(pavRoof);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.1, 4.6), ironMat);
    crest.position.y = 14.6;
    mcgrawTower.add(crest);
    group.add(mcgrawTower);
  }

  // White Zebra Crosswalk Stripes at key Cornell road intersections (above 0.28m road asphalt surface)
  const crosswalks = [
    [432, 232, 0], [158, 200, Math.PI / 2], [285, 315, 0], [250, -525, 0], [-85, 625, Math.PI / 2],
  ];
  crosswalks.forEach(([cx, cz, rot]) => {
    const cy = getHeight(cx, cz) + 0.305;
    const cw = new THREE.Group();
    cw.position.set(cx, cy, cz);
    cw.rotation.y = rot;
    for (let s = -3.2; s <= 3.2; s += 1.25) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 2.6), whiteMat);
      stripe.position.set(s, 0, 0);
      cw.add(stripe);
    }
    group.add(cw);
  });

  // Cornell Foundation Shrubs & Hedges + Brown-Wood Double Trash/Recycling Bins (matched to Day Hall & Central Ave Street View!)
  const shrubMat1 = new THREE.MeshStandardMaterial({ color: '#3b6434', roughness: 0.92, flatShading: true });
  const shrubMat2 = new THREE.MeshStandardMaterial({ color: '#4c773c', roughness: 0.92, flatShading: true });
  const shrubGeo = new THREE.IcosahedronGeometry(1.0, 1);
  const shrubClusters = [
    [65, 118], [72, 115], [52, 114],     // Day Hall & Sage Chapel entrance
    [-55, 140], [-42, 145], [-68, 125],  // Willard Straight & Ho Plaza
    [-46, -120], [-46, -60], [60, -100], // Arts Quad Stone Row & Goldwin Smith
    [168, 178], [168, 214],              // Statler Hotel terrace
    [255, 290], [275, 290],              // Gates & Duffield
    [265, -515], [405, -595],            // Risley & Balch North Campus
    [-255, 45], [-255, -25],             // West Campus Baker Tower
  ];
  shrubClusters.forEach(([sx, sz], idx) => {
    const sy = getHeight(sx, sz);
    for (let k = 0; k < 4; k++) {
      const ox = ((k * 1.9) - 2.8) + Math.sin(idx + k) * 0.6;
      const oz = Math.cos(idx * 2 + k) * 1.1;
      const sc = 0.85 + ((idx + k) % 3) * 0.35;
      const bush = new THREE.Mesh(shrubGeo, (k % 2 === 0) ? shrubMat1 : shrubMat2);
      bush.scale.set(sc * 1.25, sc * 0.72, sc * 1.15);
      bush.position.set(sx + ox, sy + sc * 0.35, sz + oz);
      bush.castShadow = true;
      bush.receiveShadow = true;
      group.add(bush);
    }
  });

  // Cornell Paired Trash & Recycling Stations (road & building clear, matched to Ho Plaza & quads)
  const binSpots = [
    [67, 124, 0], [-38, 152, Math.PI / 2], [-18, 120, -Math.PI / 2], [18, -80, 0],
    [178, 197, -Math.PI / 2], [260, 295, 0], [417, -23, 0], [-76, 629, Math.PI / 2],
    [145, 198, Math.PI / 2], [152, -110, Math.PI / 2], [247, -525, 0], [535, -82, 0],
  ];
  binSpots.forEach(([bx, bz, rot]) => addWasteStation(bx, bz, rot));

  // Triphammer Footbridge at the Beebe Lake Dam (matched to Beebe Dam Street View!); terrain.js draws the falls and foam
  {
    const bx = 434, bz = -432;
    const by = getHeight(bx, bz);
    const damGroup = new THREE.Group();
    damGroup.position.set(bx, by, bz);
    damGroup.rotation.y = 0.25;
    // Triphammer pedestrian footbridge deck & steel railings
    const steelMat = new THREE.MeshStandardMaterial({ color: '#aeb5bc', roughness: 0.45, metalness: 0.55 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(34, 0.5, 3.6), new THREE.MeshStandardMaterial({ color: '#6b6f75', roughness: 0.88 }));
    deck.position.set(0, 1.6, -5.0);
    damGroup.add(deck);
    for (const rz of [-6.6, -3.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(34, 0.14, 0.14), steelMat);
      rail.position.set(0, 2.85, rz);
      damGroup.add(rail);
      for (let rx = -16; rx <= 16; rx += 3.2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), steelMat);
        post.position.set(rx, 2.25, rz);
        damGroup.add(post);
      }
    }
    group.add(damGroup);
  }

  // Libe Slope Evergreen White Pine Trees (matched to Libe Slope Street View!)
  const pineMat = new THREE.MeshStandardMaterial({ color: '#2b4d2e', roughness: 0.9, flatShading: true });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3826', roughness: 0.95 });
  const pineSpots = [
    [-215, 25], [-200, 58], [-185, 85], [-225, 78], [-170, 42], [-210, -15],
    [-195, -55], [390, -455], [465, -412], [350, -420],
  ];
  pineSpots.forEach(([px, pz], idx) => {
    const py = getHeight(px, pz);
    const pg = new THREE.Group();
    pg.position.set(px, py, pz);
    const sc = 0.85 + (idx % 3) * 0.28;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * sc, 0.42 * sc, 3.2 * sc, 6), trunkMat);
    tr.position.y = 1.6 * sc;
    pg.add(tr);
    for (let t = 0; t < 3; t++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((2.9 - t * 0.65) * sc, (4.2 - t * 0.4) * sc, 7), pineMat);
      cone.position.y = (4.2 + t * 2.5) * sc;
      cone.castShadow = true;
      pg.add(cone);
    }
    group.add(pg);
  });

  // White Pedestrian Safety Bollards along Bartels Hall / Campus Rd & Engineering Quad (building clear & grounded)
  const bollardSpots = [
    [656, 290], [660, 292], [664, 294], [668, 296], [672, 298],
    [141, 371], [141, 375], [141, 379],
  ];
  bollardSpots.forEach(([bx, bz]) => {
    const by = getHeight(bx, bz);
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.15, 8), whiteMat);
    bol.position.set(bx, by + 0.38, bz);
    bol.castShadow = true;
    group.add(bol);
  });

  // Engineering Quad White Praxair Liquid Nitrogen Cryo Tank behind Kimball/Bard Hall (matched to Street View!)
  {
    const tx = 126, tz = 392;
    const ty = getHeight(tx, tz);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 7.6, 14), whiteMat);
    tank.position.set(tx, ty + 3.8, tz);
    tank.castShadow = true;
    group.add(tank);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), whiteMat);
    dome.position.set(tx, ty + 7.6, tz);
    group.add(dome);
  }

  // Cascadilla Gorge Stepped Ithaca Shale Ledges & Waterfall Cascade by College Ave Bridge (matched to Street View!)
  {
    const gx = -56, gz = 548;
    const gy = getHeight(gx, gz);
    const shaleMat = new THREE.MeshStandardMaterial({ color: '#5b5850', roughness: 0.94, flatShading: true });
    const foamMat = new THREE.MeshStandardMaterial({ color: '#d8e9f6', roughness: 0.35, transparent: true, opacity: 0.86 });
    const cg = new THREE.Group();
    cg.position.set(gx, gy, gz);
    for (let s = 0; s < 4; s++) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(16 - s * 1.2, 1.3, 4.2), shaleMat);
      ledge.position.set(s * 2.8, -s * 1.1, 0);
      cg.add(ledge);
      const waterStep = new THREE.Mesh(new THREE.BoxGeometry(11 - s * 0.8, 1.2, 0.55), foamMat);
      waterStep.position.set(s * 2.8 - 1.5, -s * 1.1 - 0.1, 2.2);
      cg.add(waterStep);
    }
    group.add(cg);
  }

  // North Campus Glacial Landscape Boulders around RPCC & Appel Commons (matched to Street View!)
  const boulderMat = new THREE.MeshStandardMaterial({ color: '#8d8c86', roughness: 0.92, flatShading: true });
  const boulderGeo = new THREE.DodecahedronGeometry(1.0, 0);
  [[650, -885], [655, -882], [646, -878], [520, -760], [525, -756]].forEach(([bx, bz], i) => {
    const by = getHeight(bx, bz);
    const b = new THREE.Mesh(boulderGeo, boulderMat);
    b.scale.set(1.3 + (i % 2) * 0.5, 0.65, 1.1);
    b.position.set(bx, by + 0.3, bz);
    b.castShadow = true;
    group.add(b);
  });

  // Parked Campus Cars & Cornell Facilities Vehicles along Collegetown, Tower Rd & Campus Rd (matched to Street View!)
  const carColors = ['#e8ebef', '#b31b1b', '#2b394d', '#585f69', '#8c949e', '#1e2229'];
  const parkedCars = [
    [-64, 605, 0], [-64, 613, 0], [-76, 624, 0],     // College Ave Collegetown
    [184, 319, 0.05], [191, 319, 0.05],              // Campus Rd south shoulder
    [415, 300, Math.PI / 2], [422, 300, Math.PI / 2],// Campus Rd north shoulder
    [852, 42, 0.05], [859, 42, 0.05], [866, 42, 0.05], // Tower Rd shoulder
  ];
  parkedCars.forEach(([cx, cz, rot], i) => {
    const cy = getHeight(cx, cz) + 0.28;
    const car = new THREE.Group();
    car.position.set(cx, cy, cz);
    car.rotation.y = rot;
    const bodyMat = new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.35, metalness: 0.45 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.3), bodyMat);
    body.position.y = 0.62;
    body.castShadow = true;
    car.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.58, 2.2), glassMat);
    cabin.position.set(0, 1.22, -0.15);
    car.add(cabin);
    for (const wx of [-0.88, 0.88]) {
      for (const wz of [-1.3, 1.3]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 8), ironMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.32, wz);
        car.add(w);
      }
    }
    group.add(car);
  });

  // Schwartz Center for the Performing Arts (430 College Ave): Teal-Green Steel Pavilion Loggia, Red Banners & Yellow-Umbrella Plaza (matched to Street View!)
  {
    const sx = -94, sz = 602;
    const sy = getHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    const tealMat = new THREE.MeshStandardMaterial({ color: '#3b8b7c', roughness: 0.45, metalness: 0.4 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#e6c242', roughness: 0.72, side: THREE.DoubleSide });
    // Iconic James Stirling open pavilion loggia on tall limestone piers
    for (const [px, pz] of [[-4, -6], [4, -6], [-4, -12], [4, -12]]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 7.6, 10), stoneMat);
      col.position.set(px, 3.8, pz);
      col.castShadow = true;
      sg.add(col);
    }
    const loggiaRoof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.5, 8.2), tealMat);
    loggiaRoof.position.set(0, 7.8, -9);
    sg.add(loggiaRoof);
    // Two tall vertical Cornell-red theater banners on front marble gable
    for (const bz of [3.5, -2.5]) {
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 1.3), redMat);
      banner.position.set(6.5, 6.2, bz);
      sg.add(banner);
    }
    // Yellow-umbrella Collegetown plaza tables
    for (const [tx, tz] of [[10, 2], [10, -2]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6), ironMat);
      pole.position.set(tx, 1.15, tz);
      sg.add(pole);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.55, 8), yellowMat);
      umb.position.set(tx, 2.45, tz);
      sg.add(umb);
    }
    group.add(sg);
  }

  // Klarman Hall (232 Feeney Way): Cantilevered White Steel Trellis Overhang, Glass Vestibule & Limestone Terrace Wall (matched to Street View!)
  {
    const kx = 148, kz = -124;
    const ky = getHeight(kx, kz);
    const kg = new THREE.Group();
    kg.position.set(kx, ky, kz);
    const trellis = new THREE.Mesh(new THREE.BoxGeometry(12, 0.35, 38), whiteMat);
    trellis.position.set(6.5, 11.4, 0);
    trellis.castShadow = true;
    kg.add(trellis);
    const vestibule = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.2, 8.5), glassMat);
    vestibule.position.set(11.5, 2.1, 8);
    kg.add(vestibule);
    const terraceWall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 34), stoneMat);
    terraceWall.position.set(16.2, 0.45, -4);
    kg.add(terraceWall);
    group.add(kg);
  }

  // Blue-and-White TCAT Bus Stop Signs along Campus Rd, Feeney Way, Hoy Rd & College Ave (building clear & grounded)
  const tcatSignSpots = [
    [248, 398, 0], [-84, 350, Math.PI / 2], [175, 171, Math.PI / 2],
    [176, -120, Math.PI / 2], [-73, 624, Math.PI / 2], [256, -520, 0],
  ];
  tcatSignSpots.forEach(([sx, sz, rot]) => {
    const sy = getHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = rot;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.75, 6), ironMat);
    pole.position.y = 1.15;
    sg.add(pole);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.74, 0.05), brushedSteelMat);
    plate.position.y = 2.22;
    sg.add(plate);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.7), tcatBladeMat);
    front.position.set(0, 2.22, 0.03);
    sg.add(front);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.7), tcatBladeMat);
    back.position.set(0, 2.22, -0.03);
    back.rotation.y = Math.PI;
    sg.add(back);
    group.add(sg);
  });

  // Shared zero-GC student position buffers & crosswalk occupancy helper for bus/cyclist yielding
  const studentPosX = new Float32Array(48);
  const studentPosZ = new Float32Array(48);
  let studentPosCount = 0;

  const isCrosswalkOccupied = (cx, cz) => {
    const cornell = typeof window !== 'undefined' ? window.__CORNELL__ : null;
    const pPos = cornell?.player?.pos;
    if (pPos && Number.isFinite(pPos.x) && Number.isFinite(pPos.z)) {
      const pGround = getHeight(pPos.x, pPos.z);
      const lowAlt = cornell.player.grounded === true || ((pPos.y - pGround) <= 4.5);
      if (lowAlt) {
        const pdx = pPos.x - cx;
        const pdz = pPos.z - cz;
        if (pdx * pdx + pdz * pdz <= 110.25) return true; // 10.5 m radius
      }
    }
    for (let k = 0; k < studentPosCount; k++) {
      const sdx = studentPosX[k] - cx;
      const sdz = studentPosZ[k] - cz;
      if (sdx * sdx + sdz * sdz <= 90.25) return true; // 9.5 m radius
    }
    return false;
  };

  // Shared student palette materials (batched cleanly by optimizeStaticGroup for static vignettes)
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d8a682', roughness: 0.78 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: '#2b3545', roughness: 0.88 });
  const packMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.85 });

  // 38 Animated Low-Poly Cornell Students Walking 7 OSM-Verified Quad Loops with a daily rhythm (zero GC allocs/frame)
  {
    const studentsGroup = new THREE.Group();
    studentsGroup.userData.dynamic = true;

    const rawLoops = [
      { count: 6, pts: [[-18, -42], [14, -110], [46, -185], [46, -65], [14, -110], [-18, -195]] }, // Arts Quad Diagonals
      { count: 4, pts: [[-18, -42], [48, -42], [48, -210], [-18, -210]] },                          // Arts Quad Perimeter
      { count: 8, yOffset: 0.12, pts: [[-30, 72], [-28, 110], [-30, 148], [-24, 185], [-18, 145], [-20, 95]] }, // Ho Plaza Promenade
      { count: 6, pts: [[78, 330], [118, 330], [122, 395], [82, 395]] },                             // Engineering Quad Sundial Lawn
      { count: 4, pts: [[480, -88], [545, -88], [625, -85], [625, -62], [555, -60], [485, -68]] },   // Ag Quad Walkways
      { count: 4, pts: [[300, -520], [330, -530], [335, -555], [305, -555], [298, -538]] },          // North Campus / Louie's Walk
      { count: 6, pts: [[490, -372], [530, -350], [575, -328], [625, -296], [580, -338], [525, -360]] }, // Beebe Lake South-Shore Trail
    ];

    // Precompute closed loop segments & cumulative arc lengths
    const loops = rawLoops.map((loop) => {
      const segs = [];
      let totalLen = 0;
      const n = loop.pts.length;
      for (let i = 0; i < n; i++) {
        const [x0, z0] = loop.pts[i];
        const [x1, z1] = loop.pts[(i + 1) % n];
        const dx = x1 - x0;
        const dz = z1 - z0;
        const len = Math.hypot(dx, dz) || 1;
        segs.push({ x0, z0, ux: dx / len, uz: dz / len, nx: -dz / len, nz: dx / len, len, start: totalLen, prev: null, next: null });
        totalLen += len;
      }
      for (let i = 0; i < n; i++) {
        segs[i].prev = segs[(i - 1 + n) % n];
        segs[i].next = segs[(i + 1) % n];
      }
      return { count: loop.count, segs, totalLen, yOffset: loop.yOffset || 0 };
    });

    // Dawn & golden-hour joggers per loop: Arts Quad Perimeter, North Campus and Beebe Lake South-Shore Trail
    const joggersPerLoop = [0, 3, 0, 0, 0, 2, 4];
    const JOG_WINDOWS = ['both', 'dawn', 'golden'];

    // Precompute crossing centers (5 road crosswalks + quad/plaza path crossings) for zero-GC curb-checks
    const extraCrossings = [
      [-48, 110], // Ho Plaza at Central Ave
      [-28, 110], // Ho Plaza Promenade crossing
      [60, -120], // Arts Quad East Ave
      [47, -120], // Arts Quad East walkway crossing
      [14, -110], // Arts Quad diagonal center crossing
    ];
    const cwCentersCount = crosswalks.length + extraCrossings.length;
    const cwCenters = new Float32Array(cwCentersCount * 2);
    for (let c = 0; c < crosswalks.length; c++) {
      cwCenters[c * 2] = crosswalks[c][0];
      cwCenters[c * 2 + 1] = crosswalks[c][1];
    }
    for (let c = 0; c < extraCrossings.length; c++) {
      const idx = (crosswalks.length + c) * 2;
      cwCenters[idx] = extraCrossings[c][0];
      cwCenters[idx + 1] = extraCrossings[c][1];
    }

    const agents = [];
    const loopStarts = [];
    let seed = 1865;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let agentIdx = 0;
    let joggerOrd = 0;
    loops.forEach((loop, loopIdx) => {
      loopStarts.push(agentIdx);
      for (let i = 0; i < loop.count; i++) {
        const tier = nextRand();
        const baseSpeed = tier < 0.26
          ? (0.90 + nextRand() * 0.14)      // strollers (~0.95 m/s)
          : (tier < 0.80
            ? (1.35 + nextRand() * 0.40)    // commuters (~1.35-1.75 m/s)
            : (1.92 + nextRand() * 0.22));  // brisk walkers (~2.05 m/s)
        const isJogger = i < joggersPerLoop[loopIdx];
        const jogFrac = (agentIdx * 0.618034) % 1;
        let jogWindow = 'none';
        let jogSpeed = 3.1;
        let recoveryBias = 0.16;
        if (isJogger) {
          jogWindow = JOG_WINDOWS[joggerOrd % 3];
          const jogTier = (joggerOrd + loopIdx) % 3;
          // 3 deterministic runner archetypes: easy (~2.65-2.85), tempo (~3.10-3.35), brisk stride (~3.45-3.70)
          jogSpeed = jogTier === 0
            ? (2.65 + jogFrac * 0.20)
            : (jogTier === 1 ? (3.10 + jogFrac * 0.25) : (3.45 + jogFrac * 0.25));
          recoveryBias = jogTier === 0 ? 0.26 : (jogTier === 1 ? 0.16 : 0.08);
          joggerOrd++;
        }
        agents.push({
          loop,
          loopIdx,
          dist: ((i + nextRand() * 0.65) / loop.count) * loop.totalLen,
          speed: baseSpeed,
          dir: i % 2 === 0 ? 1 : -1,
          lateral: (nextRand() * 2 - 1) * 1.1,
          phase: nextRand() * Math.PI * 2,
          strideFreq: 4.4 + nextRand() * 1.1,
          pacePhase: nextRand() * Math.PI * 2,
          paceFreq: 0.28 + nextRand() * 0.24,
          glancePhase: nextRand() * Math.PI * 2,
          headPhase: nextRand() * Math.PI * 2,
          headFreq: 0.45 + nextRand() * 0.48,
          headBias: (nextRand() * 2 - 1) * 0.11,
          hasUmbrella: (agentIdx % 5) !== 0, // 80% carry umbrellas in rain; 20% hurry hunched
          hasProp: (agentIdx % 2) === 0,     // 50% carry Cornell coffee cup on dry days
          hasTote: (agentIdx % 2) === 1 && (agentIdx % 10) !== 9, // ~40% shoulder a canvas tote (never with a cup)
          isJogger,
          jogWindow,
          jogSpeed,
          jogEffortPhase: ((agentIdx * 0.7548776) % 1) * Math.PI * 2,
          jogEffortFreq: 0.075 + ((agentIdx * 0.381966) % 1) * 0.055,
          recoveryBias,
          jog: 0,
          activityRank: ((agentIdx + 0.5) * 0.618034) % 1, // evenly spread, so thinning hits every quad
          presence: 1,
          umbrellaOpen: 0,
          paceMult: 1,
          slopeLean: 0,
          slopeGrade: 0,
          prevY: 0,
          yInit: false,
          yaw: 0,
          yawInit: false,
          yieldOffset: 0,
          yieldPace: 1,
          yieldLook: 0,
          buddyIdx: -1,
          buddySide: 0,
          isBuddyFollower: false,
          scenicPause: 0,
          scenicCooldown: 8 + nextRand() * 18,
          scenicDir: nextRand() < 0.5 ? 1 : -1,
          scenicBlend: 0,
          cwPhase: 0,
          cwTimer: 0,
          cwCooldown: 0,
          lastX: 0,
          lastZ: 0,
        });
        agentIdx++;
      }
    });

    // Designate 4 walking buddy pairs on Arts Quad Diagonals, Ho Plaza Promenade, and Beebe Lake Trail
    const buddySpecs = [
      [0, 0, 1], // Arts Quad Diagonals
      [2, 0, 1], // Ho Plaza Promenade pair A
      [2, 4, 5], // Ho Plaza Promenade pair B
      [6, 4, 5], // Beebe Lake South-Shore Trail (non-jogger strollers)
    ];
    for (let p = 0; p < buddySpecs.length; p++) {
      const [lIdx, iA, iB] = buddySpecs[p];
      const idxA = loopStarts[lIdx] + iA;
      const idxB = loopStarts[lIdx] + iB;
      if (idxA < agents.length && idxB < agents.length) {
        const a = agents[idxA];
        const b = agents[idxB];
        const baseLat = Math.max(-0.55, Math.min(0.55, a.lateral * 0.5));
        a.lateral = baseLat - 0.42;
        b.lateral = baseLat + 0.42;
        b.speed = a.speed;
        b.dir = a.dir;
        b.dist = ((a.dist - 0.16 * a.dir) % a.loop.totalLen + a.loop.totalLen) % a.loop.totalLen;
        b.pacePhase = a.pacePhase;
        b.paceFreq = a.paceFreq;
        b.activityRank = a.activityRank;
        a.buddyIdx = idxB;
        b.buddyIdx = idxA;
        a.buddySide = 1;
        b.buddySide = -1;
        a.isBuddyFollower = false;
        b.isBuddyFollower = true;
      }
    }

    // Scenic quad centers & overlooks where strollers occasionally pause and glance around
    const SCENIC_SPOTS = [
      [14, -110, 18 * 18],   // Arts Quad center
      [-26, 128, 16 * 16],   // Ho Plaza sundial
      [555, -72, 18 * 18],   // Ag Quad lawn
      [100, 360, 18 * 18],   // Engineering Quad sundial
      [575, -328, 22 * 22],  // Beebe Lake south-shore overlook
    ];

    const count = agents.length; // 38
    const torsoGeo = new THREE.BoxGeometry(0.44, 0.60, 0.28);
    const headGeo = new THREE.SphereGeometry(0.155, 7, 6);

    const packMain = new THREE.BoxGeometry(0.30, 0.40, 0.14);
    const packPocket = new THREE.BoxGeometry(0.24, 0.20, 0.06);
    packPocket.translate(0, -0.07, -0.09);
    const packLoop = new THREE.BoxGeometry(0.10, 0.05, 0.04);
    packLoop.translate(0, 0.22, 0.01);
    const packGeo = mergeGeometries([packMain, packPocket, packLoop], false);
    packMain.dispose();
    packPocket.dispose();
    packLoop.dispose();

    const legGeo = new THREE.BoxGeometry(0.14, 0.76, 0.18);
    legGeo.translate(0, -0.38, 0);
    const armGeo = new THREE.BoxGeometry(0.11, 0.54, 0.13);
    armGeo.translate(0, -0.24, 0);

    const umbrellaGeo = createUmbrellaGeometry();
    const winterGearGeo = createWinterGearGeometry(0, 0);

    // Lightweight Cornell coffee cup handheld prop (cup + lid rim)
    const cupBody = new THREE.CylinderGeometry(0.044, 0.032, 0.13, 6);
    const cupLid = new THREE.CylinderGeometry(0.048, 0.048, 0.018, 6);
    cupLid.translate(0, 0.07, 0);
    const propGeo = mergeGeometries([cupBody, cupLid], false);
    cupBody.dispose();
    cupLid.dispose();

    const torsoMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const headMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const packInstMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const legInstMat = new THREE.MeshLambertMaterial({ color: '#2b3545' });
    const armInstMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const umbrellaMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const winterGearMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const propMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const toteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const toteCount = agents.reduce((n, a) => n + (a.hasTote ? 1 : 0), 0);
    const joggerCount = agents.reduce((n, a) => n + (a.isJogger ? 1 : 0), 0);
    const forearmGeo = new THREE.BoxGeometry(0.095, 0.095, 0.30);
    forearmGeo.translate(0, 0, 0.12);

    const torsoMesh = new THREE.InstancedMesh(torsoGeo, torsoMat, count);
    const headMesh = new THREE.InstancedMesh(headGeo, headMat, count);
    const packMesh = new THREE.InstancedMesh(packGeo, packInstMat, count);
    const leftLegMesh = new THREE.InstancedMesh(legGeo, legInstMat, count);
    const rightLegMesh = new THREE.InstancedMesh(legGeo, legInstMat, count);
    const leftArmMesh = new THREE.InstancedMesh(armGeo, armInstMat, count);
    const rightArmMesh = new THREE.InstancedMesh(armGeo, armInstMat, count);
    const umbrellaMesh = new THREE.InstancedMesh(umbrellaGeo, umbrellaMat, count);
    const winterGearMesh = new THREE.InstancedMesh(winterGearGeo, winterGearMat, count);
    const propMesh = new THREE.InstancedMesh(propGeo, propMat, count);
    const toteMesh = new THREE.InstancedMesh(createToteGeometry(), toteMat, toteCount);
    const forearmMesh = new THREE.InstancedMesh(forearmGeo, headMat, joggerCount * 2);
    forearmMesh.name = 'JoggerForearms';
    forearmMesh.visible = false;
    toteMesh.name = 'StudentTotes';
    umbrellaMesh.name = 'StudentUmbrellas';

    umbrellaMesh.visible = false;
    winterGearMesh.visible = false;
    propMesh.visible = true;

    [
      torsoMesh,
      headMesh,
      packMesh,
      leftLegMesh,
      rightLegMesh,
      leftArmMesh,
      rightArmMesh,
      umbrellaMesh,
      winterGearMesh,
      propMesh,
      toteMesh,
      forearmMesh,
    ].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      studentsGroup.add(m);
    });

    const carnelianPalette = ['#B31B1B', '#9E1616'];
    const seasonalCasualPalettes = {
      spring: ['#6b8f71', '#6d9dc5', '#efe9dc', '#d97d6c', '#b8bec7'],
      autumn: ['#a84b28', '#c78d28', '#2e5438', '#6b1f32', '#d8cab4'],
      winter: ['#1d324d', '#2b3340', '#20463b', '#e7ebf0', '#4a2540'],
    };
    const skinPalette = ['#f0c8a0', '#d8a682', '#c58c64', '#9a6244', '#e5b995', '#7b4b32'];
    const packPalette = ['#1b1d22', '#B31B1B', '#223a5e', '#3e4f3c', '#8b6f47', '#3a3f4a'];
    const umbrellaPalette = ['#B31B1B', '#1e3a5f', '#465263', '#2d5a3b', '#edeae2'];
    const winterPalette = ['#B31B1B', '#edeae2', '#1e3a5f', '#2d5a3b', '#d99b26'];
    const propPalette = ['#f5f1e6', '#B31B1B', '#d8c3a5', '#eae6dc'];
    const tmpColor = new THREE.Color();
    const applyStudentAttire = (seasonKey) => {
      const casual = seasonalCasualPalettes[seasonKey] || seasonalCasualPalettes.autumn;
      for (let i = 0; i < count; i++) {
        // ~55% Cornell Carnelian hoodies, ~45% seasonal casual outerwear
        const hoodieHex = (i % 9 < 5)
          ? carnelianPalette[i % carnelianPalette.length]
          : casual[i % casual.length];
        tmpColor.set(hoodieHex);
        torsoMesh.setColorAt(i, tmpColor);
        leftArmMesh.setColorAt(i, tmpColor);
        rightArmMesh.setColorAt(i, tmpColor);
      }
      torsoMesh.instanceColor.needsUpdate = true;
      leftArmMesh.instanceColor.needsUpdate = true;
      rightArmMesh.instanceColor.needsUpdate = true;
    };
    applyStudentAttire('autumn');
    for (let i = 0; i < count; i++) {
      headMesh.setColorAt(i, tmpColor.set(skinPalette[i % skinPalette.length]));
      packMesh.setColorAt(i, tmpColor.set(packPalette[i % packPalette.length]));
      umbrellaMesh.setColorAt(i, tmpColor.set(umbrellaPalette[i % umbrellaPalette.length]));
      winterGearMesh.setColorAt(i, tmpColor.set(winterPalette[i % winterPalette.length]));
      propMesh.setColorAt(i, tmpColor.set(propPalette[i % propPalette.length]));
    }
    for (let i = 0, f = 0; i < count; i++) {
      if (!agents[i].isJogger) continue;
      tmpColor.set(skinPalette[i % skinPalette.length]);
      forearmMesh.setColorAt(f++, tmpColor);
      forearmMesh.setColorAt(f++, tmpColor);
    }
    forearmMesh.instanceColor.needsUpdate = true;
    const totePalette = ['#B31B1B', '#f2ede2', '#1e3a5f'];
    for (let i = 0; i < toteCount; i++) {
      toteMesh.setColorAt(i, tmpColor.set(totePalette[i % totePalette.length]));
    }
    toteMesh.instanceColor.needsUpdate = true;
    headMesh.instanceColor.needsUpdate = true;
    packMesh.instanceColor.needsUpdate = true;
    umbrellaMesh.instanceColor.needsUpdate = true;
    winterGearMesh.instanceColor.needsUpdate = true;
    propMesh.instanceColor.needsUpdate = true;

    let lastAttireSeason = '';

    const dummy = new THREE.Object3D();
    dummy.rotation.order = 'YXZ';

    const hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
    // Shrinks a part toward the walker's feet so arrivals and departures scale as one figure
    const setPart = (mesh, idx, a, x, y, z) => {
      dummy.updateMatrix();
      if (a.presence < 1) {
        const e = dummy.matrix.elements;
        const k = a.presence;
        for (let n = 0; n < 11; n++) e[n] *= k;
        e[12] = x + (e[12] - x) * k;
        e[13] = y + (e[13] - y) * k;
        e[14] = z + (e[14] - z) * k;
      }
      mesh.setMatrixAt(idx, dummy.matrix);
    };

    const updateStudents = (elapsed, dt, wState) => {
      const tNow = elapsed || 0;
      const stepDt = Math.min(dt || 0, 0.1);
      const isRain = wState?.weather === 'rain';
      const isWinter = wState?.weather === 'winter' || wState?.weather === 'snow' || wState?.season === 'winter';
      const attireSeason = isWinter ? 'winter' : (wState?.season === 'spring' ? 'spring' : 'autumn');
      if (attireSeason !== lastAttireSeason) {
        lastAttireSeason = attireSeason;
        applyStudentAttire(attireSeason);
      }
      const weatherMult = isRain ? 1.24 : (isWinter ? 1.10 : 1.0);
      const hour = resolveCampusHour(wState);
      const isDawn = hour >= 5 && hour < 8;
      const isGoldenJog = hour >= 16.5 && hour < 18.8;
      const isDaytime = hour >= 8 && hour < 17.5;
      const dryNonWinter = !isRain && !isWinter;
      const activeShare = isDaytime ? 1 : (isDawn ? 0.45 : (hour >= 17.5 && hour < 20 ? 1 - 0.7 * smooth01(17.5, 20, hour) : 0.30));
      const hourFrac = hour % 1;
      const distToBell = Math.min(hourFrac, 1 - hourFrac);
      const classChangeBell = isDaytime && hour >= 8.5 && hour <= 16.5 ? Math.exp(-Math.pow(distToBell / 0.18, 2)) : 0;
      const classChangeWave = isDaytime ? (0.5 + 0.5 * Math.sin(tNow * 0.055)) * 0.045 + classChangeBell * 0.065 : 0;
      const rhythmPace = (isDaytime ? 1.05 : 0.96) + classChangeWave;
      const presenceAlpha = stepDt > 0 ? (1 - Math.exp(-3.5 * stepDt)) : 1;
      const yawAlpha = stepDt > 0 ? (1 - Math.exp(-8.5 * stepDt)) : 1;
      const paceAlpha = stepDt > 0 ? (1 - Math.exp(-4.0 * stepDt)) : 1;
      const leanAlpha = stepDt > 0 ? (1 - Math.exp(-5.0 * stepDt)) : 1;
      winterGearMesh.visible = isWinter;

      // Walkers step aside for Touchdown Bear only while the player is on or near the ground
      const player = typeof window !== 'undefined' ? window.__CORNELL__?.player : null;
      const pPos = player?.pos;
      const canYield = Boolean(pPos) && Number.isFinite(pPos.x) && Number.isFinite(pPos.z)
        && (player.grounded === true || pPos.y - getHeight(pPos.x, pPos.z) <= 4.5);
      const yieldRadius = player?.mode === 'walk' || player?.mode === 'jetpack' ? 5.2 : 7.5;
      const yieldAlpha = stepDt > 0 ? (1 - Math.exp(-2.6 * stepDt)) : 0;
      const yieldMaxStep = 1.2 * stepDt;
      let maxOpen = 0;
      let minOpen = 1;
      let toteIdx = 0;
      let forearmIdx = 0;
      let maxJog = 0;
      studentPosCount = 0;
      for (let i = 0; i < count; i++) {
        const a = agents[i];

        const agentJogTime = a.isJogger && dryNonWinter
          && ((isDawn && a.jogWindow !== 'golden') || (isGoldenJog && a.jogWindow !== 'dawn'));

        // Organic sinusoidal pace modulation + rare brief landmark/corner glance slowdown
        const organicWave = 1.0 + Math.sin(tNow * a.paceFreq + a.pacePhase) * 0.08;
        const glanceWave = Math.sin(tNow * 0.21 + a.glancePhase);
        const isGlancing = !isRain && !agentJogTime && glanceWave > 0.93;
        // Rain readiness 0..1 (~3.5/s, slightly staggered per student) drives umbrella, arm & cup poses
        const openRate = 2.9 + a.headPhase * 0.19;
        const openAlpha = stepDt > 0 ? (1 - Math.exp(-openRate * stepDt)) : 1;
        a.umbrellaOpen += ((isRain ? 1 : 0) - a.umbrellaOpen) * openAlpha;
        const open = a.umbrellaOpen;
        if (open > maxOpen) maxOpen = open;
        if (open < minOpen) minOpen = open;

        const presenceTarget = agentJogTime || a.activityRank < activeShare ? 1 : 0;
        a.presence += (presenceTarget - a.presence) * presenceAlpha;
        if (Math.abs(presenceTarget - a.presence) < 0.01) a.presence = presenceTarget;
        if (a.isJogger) {
          a.jog += ((agentJogTime ? 1 : 0) - a.jog) * paceAlpha;
          if (Math.abs((agentJogTime ? 1 : 0) - a.jog) < 0.005) a.jog = agentJogTime ? 1 : 0;
          if (a.jog > maxJog) maxJog = a.jog;
        }
        if (a.presence === 0) {
          a.yInit = false;
          a.yawInit = false;
          a.yieldOffset = 0;
          a.yieldPace = 1;
          a.yieldLook = 0;
          a.cwPhase = 0;
          a.cwTimer = 0;
          a.cwCooldown = 0;
          torsoMesh.setMatrixAt(i, hiddenMatrix);
          headMesh.setMatrixAt(i, hiddenMatrix);
          winterGearMesh.setMatrixAt(i, hiddenMatrix);
          packMesh.setMatrixAt(i, hiddenMatrix);
          leftLegMesh.setMatrixAt(i, hiddenMatrix);
          rightLegMesh.setMatrixAt(i, hiddenMatrix);
          leftArmMesh.setMatrixAt(i, hiddenMatrix);
          rightArmMesh.setMatrixAt(i, hiddenMatrix);
          propMesh.setMatrixAt(i, hiddenMatrix);
          umbrellaMesh.setMatrixAt(i, hiddenMatrix);
          if (a.hasTote) toteMesh.setMatrixAt(toteIdx++, hiddenMatrix);
          if (a.isJogger) {
            forearmMesh.setMatrixAt(forearmIdx++, hiddenMatrix);
            forearmMesh.setMatrixAt(forearmIdx++, hiddenMatrix);
          }
          continue;
        }
        const jog = a.jog;
        const carry = 1 - jog; // backpacks, totes & cups stay home on a dawn run

        // Brief scenic pause-and-glance beats near quad centers & overlooks (zero-GC, paired buddies pause together)
        if (!a.isBuddyFollower) {
          if (!isRain && !agentJogTime && a.yieldPace > 0.9 && stepDt > 0) {
            if (a.scenicPause > 0) {
              a.scenicPause = Math.max(0, a.scenicPause - stepDt);
            } else {
              a.scenicCooldown = Math.max(0, a.scenicCooldown - stepDt);
              if (a.scenicCooldown <= 0 && a.yInit) {
                for (let sp = 0; sp < SCENIC_SPOTS.length; sp++) {
                  const sdx = a.lastX - SCENIC_SPOTS[sp][0];
                  const sdz = a.lastZ - SCENIC_SPOTS[sp][1];
                  if (sdx * sdx + sdz * sdz < SCENIC_SPOTS[sp][2]) {
                    a.scenicPause = 2.4 + (a.pacePhase % 1.6);
                    a.scenicCooldown = 22 + a.headPhase * 3.5;
                    break;
                  }
                }
              }
            }
          } else if (isRain || agentJogTime) {
            a.scenicPause = 0;
          }
        } else if (a.buddyIdx >= 0) {
          a.scenicPause = agents[a.buddyIdx].scenicPause;
        }
        a.scenicBlend += ((a.scenicPause > 0 ? 1 : 0) - a.scenicBlend) * paceAlpha;

        // Crosswalk curb-check: pause & glance left-then-right before crossing briskly (skipped for joggers & rain)
        let cwPaceMult = 1.0;
        let cwLookTarget = 0;
        if (isRain || agentJogTime || jog > 0.1) {
          a.cwPhase = 0;
          a.cwTimer = 0;
        } else if (stepDt > 0) {
          if (a.cwCooldown > 0) a.cwCooldown = Math.max(0, a.cwCooldown - stepDt);
          let minCwDistSq = Infinity;
          if (a.yInit) {
            for (let c = 0; c < cwCentersCount; c++) {
              const cdx = a.lastX - cwCenters[c * 2];
              const cdz = a.lastZ - cwCenters[c * 2 + 1];
              const d2 = cdx * cdx + cdz * cdz;
              if (d2 < minCwDistSq) minCwDistSq = d2;
            }
          }
          if (a.cwPhase === 0) {
            if (a.cwCooldown <= 0 && minCwDistSq <= 36) {
              a.cwPhase = 1;
              a.cwTimer = 0;
            }
          } else if (a.cwPhase === 1) {
            a.cwTimer += stepDt;
            cwPaceMult = 0.55;
            cwLookTarget = a.cwTimer < 0.3 ? -0.38 : 0.38;
            if (a.cwTimer >= 0.6) {
              a.cwPhase = 2;
              a.cwTimer = 0;
            }
          } else if (a.cwPhase === 2) {
            a.cwTimer += stepDt;
            if (minCwDistSq <= 16) cwPaceMult = 1.18;
            if (minCwDistSq > 36 || a.cwTimer > 3.5) {
              a.cwPhase = 0;
              a.cwTimer = 0;
              a.cwCooldown = 8.0;
            }
          }
        }

        // Jogger interval effort (cruise, +12% tempo surge, ~0.62x walk-jog recovery breather) & terrain grade pacing
        let surgeBlend = 0;
        let recoveryBlend = 0;
        let jogPaceFactor = 1.0;
        if (jog > 0.001) {
          const effortWave = Math.sin(tNow * a.jogEffortFreq + a.jogEffortPhase) * 0.72
            + Math.sin(tNow * a.jogEffortFreq * 2.17 + a.jogEffortPhase * 1.3) * 0.28;
          surgeBlend = smooth01(0.45, 0.92, effortWave);
          const recThresh = -0.58 + a.recoveryBias;
          recoveryBlend = 1 - smooth01(recThresh - 0.35, recThresh, effortWave);
          const intervalPace = 1 + 0.12 * surgeBlend - 0.38 * recoveryBlend;
          const uphillEase = Math.min(0.12, a.slopeLean * 1.25 + Math.max(0, a.slopeGrade) * 0.22);
          const downhillBoost = Math.min(0.08, Math.max(0, -a.slopeGrade) * 0.45);
          const gradePace = 1 - uphillEase + downhillBoost;
          jogPaceFactor = 1 + (intervalPace * gradePace - 1) * jog;
        }

        const hurryNoUmb = isRain && !a.hasUmbrella ? 1.16 : 1.0;
        const scenicPace = 1 - 0.78 * a.scenicBlend;
        const targetPace = (isGlancing ? 0.32 : 1 + (organicWave - 1) * (1 - 0.8 * jog)) * jogPaceFactor * scenicPace * hurryNoUmb * rhythmPace * a.yieldPace * cwPaceMult;
        a.paceMult += (targetPace - a.paceMult) * paceAlpha;

        const step = (a.speed + (a.jogSpeed - a.speed) * jog) * weatherMult * a.paceMult * stepDt;
        a.dist += step * a.dir;
        if (a.dist >= a.loop.totalLen) a.dist -= a.loop.totalLen;
        else if (a.dist < 0) a.dist += a.loop.totalLen;
        // Radians per metre: runners cover more ground per stride but still cycle ~40% faster per second
        const jogStrideFreq = 3.0 + 0.55 * recoveryBlend - 0.14 * surgeBlend;
        a.phase += step * (a.strideFreq + (jogStrideFreq - a.strideFreq) * jog);

        // Locate active segment
        const segs = a.loop.segs;
        let seg = segs[segs.length - 1];
        for (let s = 0; s < segs.length; s++) {
          if (a.dist < segs[s].start + segs[s].len) {
            seg = segs[s];
            break;
          }
        }
        const localD = a.dist - seg.start;
        const blendZone = Math.min(2.5, seg.len * 0.45);
        let nx = seg.nx;
        let nz = seg.nz;
        let cornerLookBias = 0;
        if (localD < blendZone) {
          const t = localD / blendZone;
          const u = t * t * (3 - 2 * t);
          const wPrev = 0.5 * (1 - u);
          const wCur = 1 - wPrev;
          nx = seg.nx * wCur + seg.prev.nx * wPrev;
          nz = seg.nz * wCur + seg.prev.nz * wPrev;
        } else {
          const rem = seg.len - localD;
          if (rem < blendZone) {
            const t = rem / blendZone;
            const u = t * t * (3 - 2 * t);
            const wNext = 0.5 * (1 - u);
            const wCur = 1 - wNext;
            nx = seg.nx * wCur + seg.next.nx * wNext;
            nz = seg.nz * wCur + seg.next.nz * wNext;
            // Subtle glance toward upcoming turn direction
            const cross = (seg.ux * seg.next.uz - seg.uz * seg.next.ux) * a.dir;
            cornerLookBias = Math.max(-0.22, Math.min(0.22, -cross * (1 - u) * 0.35));
          }
        }

        const baseX = seg.x0 + seg.ux * localD + nx * a.lateral;
        const baseZ = seg.z0 + seg.uz * localD + nz * a.lateral;

        // Gentle path-yield: sidestep along the path normal, away from the player
        let yieldTarget = 0;
        let paceTarget = 1;
        let yieldNear = 0;
        if (canYield) {
          const awayX = baseX - pPos.x;
          const awayZ = baseZ - pPos.z;
          const distSq = awayX * awayX + awayZ * awayZ;
          if (distSq < yieldRadius * yieldRadius) {
            const closeness = 1 - Math.sqrt(distSq) / yieldRadius;
            const across = awayX * nx + awayZ * nz;
            // Near the centre line keep the side already chosen, so the walker never dithers
            const sideRef = Math.abs(across) > 0.35
              ? across
              : (Math.abs(a.yieldOffset) > 0.05 ? a.yieldOffset : a.lateral);
            yieldNear = smooth01(0, 0.55, closeness);
            yieldTarget = (sideRef >= 0 ? 1.25 : -1.25) * yieldNear;
            paceTarget = 1 - 0.32 * smooth01(0.4, 0.85, closeness);
          }
        }
        // Keep-right oncoming flow: non-buddy walkers on the same loop step +0.55 m to their own right when meeting head-on
        if (a.buddyIdx < 0) {
          const lStart = loopStarts[a.loopIdx];
          const lEnd = lStart + a.loop.count;
          const halfLen = a.loop.totalLen * 0.5;
          let oncomingBias = 0;
          for (let j = lStart; j < lEnd; j++) {
            if (j === i) continue;
            const b = agents[j];
            if (b.presence === 0 || b.buddyIdx >= 0 || b.dir === a.dir) continue;
            let dd = (b.dist - a.dist) * a.dir;
            if (dd > halfLen) dd -= a.loop.totalLen;
            else if (dd < -halfLen) dd += a.loop.totalLen;
            if (dd > -1.0 && dd < 3.5) {
              const prox = dd >= 0 ? (1 - dd / 3.5) : (1 + dd);
              const bias = 0.55 * a.dir * smooth01(0, 0.45, prox);
              if (Math.abs(bias) > Math.abs(oncomingBias)) oncomingBias = bias;
            }
          }
          if (oncomingBias !== 0) {
            yieldTarget = Math.max(-1.5, Math.min(1.5, yieldTarget + oncomingBias));
          }
        }
        const yieldStep = Math.max(-yieldMaxStep, Math.min(yieldMaxStep, (yieldTarget - a.yieldOffset) * yieldAlpha));
        a.yieldOffset += yieldStep;
        a.yieldPace += (paceTarget - a.yieldPace) * yieldAlpha;
        const x = baseX + nx * a.yieldOffset;
        const z = baseZ + nz * a.yieldOffset;
        a.lastX = x;
        a.lastZ = z;
        if (presenceTarget > 0 && studentPosCount < studentPosX.length) {
          studentPosX[studentPosCount] = x;
          studentPosZ[studentPosCount] = z;
          studentPosCount++;
        }
        const y = getHeight(x, z) + a.loop.yOffset;

        // Cheap uphill slope lean from previous frame height (zero extra getHeight calls)
        if (!a.yInit) {
          a.prevY = y;
          a.yInit = true;
        } else if (step > 0.005) {
          const grade = Math.max(-0.2, Math.min(0.3, (y - a.prevY) / step));
          a.prevY = y;
          const targetLean = Math.max(0, grade * 0.32);
          a.slopeLean += (targetLean - a.slopeLean) * leanAlpha;
          a.slopeGrade += (grade - a.slopeGrade) * leanAlpha;
        }

        // Feet follow the sidestep direction instead of sliding sideways
        const sidestep = stepDt > 0 ? yieldStep / Math.max(step, 0.9 * stepDt) : 0;
        const targetYaw = Math.atan2(seg.ux * a.dir + nx * sidestep, seg.uz * a.dir + nz * sidestep);
        let turnDelta = 0;
        if (!a.yawInit || stepDt === 0) {
          a.yaw = targetYaw;
          a.yawInit = true;
        } else {
          let dYaw = targetYaw - a.yaw;
          while (dYaw > Math.PI) dYaw -= Math.PI * 2;
          while (dYaw < -Math.PI) dYaw += Math.PI * 2;
          turnDelta = dYaw;
          a.yaw += dYaw * yawAlpha;
        }
        const yaw = a.yaw;
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        const paceScale = Math.min(1.24, Math.max(0.25, a.paceMult));
        const jogEffortAnim = 1 - 0.48 * recoveryBlend + 0.12 * surgeBlend;
        const jogForm = jog * jogEffortAnim;
        const bob = Math.abs(Math.sin(a.phase)) * (0.05 + 0.045 * jogForm) * paceScale;
        const swing = Math.sin(a.phase) * (0.42 + 0.30 * jogForm) * paceScale;

        // Upper-body counter-rotating stride twist (±0.08 rad) and forward rain/uphill lean
        const torsoTwist = -Math.sin(a.phase) * 0.08 * paceScale;
        const rainLean = 0.03 + (a.hasUmbrella ? 0.02 : 0.11) * open;
        const torsoLean = rainLean + a.slopeLean + 0.15 * jogForm;

        // Natural head turns (±0.32 rad) + corner anticipation + scenic & buddy glances
        const buddyGlance = a.buddyIdx >= 0 && glanceWave > 0.55 ? a.buddySide * 0.14 : 0;
        const rawHeadTurn = Math.sin(tNow * a.headFreq + a.headPhase) * 0.21
          + a.headBias
          + cornerLookBias
          + Math.max(-0.18, Math.min(0.18, turnDelta * 0.35))
          + (isGlancing ? (a.headBias >= 0 ? 0.14 : -0.14) : 0)
          + a.scenicBlend * 0.26 * a.scenicDir
          + buddyGlance;
        let lookTarget = 0;
        if (yieldNear > 0) {
          let rel = Math.atan2(pPos.x - x, pPos.z - z) - yaw;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          const inView = 1 - smooth01(1.7, 2.5, Math.abs(rel)); // no glance at a player walking behind
          lookTarget = Math.max(-0.42, Math.min(0.42, rel)) * yieldNear * inView;
        } else if (cwLookTarget !== 0) {
          lookTarget = cwLookTarget;
        }
        const lookAlpha = (yieldNear === 0 && cwLookTarget !== 0)
          ? (stepDt > 0 ? (1 - Math.exp(-7.5 * stepDt)) : 1)
          : yieldAlpha;
        a.yieldLook += (lookTarget - a.yieldLook) * lookAlpha;
        const headYaw = Math.max(-0.42, Math.min(0.42,
          Math.max(-0.32, Math.min(0.32, rawHeadTurn)) * (1 - Math.abs(a.yieldLook) / 0.42) + a.yieldLook
        ));
        const headPitch = Math.sin(tNow * a.headFreq * 1.35 + a.headPhase) * 0.045
          + 0.02 + (a.hasUmbrella ? 0 : 0.14 * open);

        // Torso
        dummy.scale.set(1, 1, 1);
        dummy.position.set(x, y + 1.06 + bob, z);
        dummy.rotation.set(torsoLean, yaw + torsoTwist, 0);
        setPart(torsoMesh, i, a, x, y, z);

        // Head (& Winter Beanie + Scarf locked to head rotation when winter)
        const headFwd = torsoLean * 0.28;
        dummy.position.set(x + sinY * headFwd, y + 1.52 + bob, z + cosY * headFwd);
        dummy.rotation.set(headPitch, yaw + headYaw, 0);
        setPart(headMesh, i, a, x, y, z);
        if (isWinter) {
          winterGearMesh.setMatrixAt(i, dummy.matrix); // already presence-scaled with the head
        }

        // Backpack (behind torso along -forward, sharing torso twist & lean)
        dummy.position.set(x - sinY * 0.20, y + 1.08 + bob, z - cosY * 0.20);
        dummy.rotation.set(torsoLean, yaw + torsoTwist, 0);
        dummy.scale.setScalar(carry);
        setPart(packMesh, i, a, x, y, z);
        dummy.scale.set(1, 1, 1);

        // Left & Right Legs (hip pivot at y + 0.76)
        const hipOff = 0.105;
        dummy.position.set(x + cosY * hipOff, y + 0.76 + bob * 0.4, z - sinY * hipOff);
        dummy.rotation.set(swing, yaw, 0);
        setPart(leftLegMesh, i, a, x, y, z);

        dummy.position.set(x - cosY * hipOff, y + 0.76 + bob * 0.4, z + sinY * hipOff);
        dummy.rotation.set(-swing, yaw, 0);
        setPart(rightLegMesh, i, a, x, y, z);

        // Left Arm (shoulder pivot at y + 1.30; steadier carry angle when holding coffee cup)
        const shoulderOff = 0.275;
        const cupHold = a.hasProp ? (1 - open) * carry : 0;
        const upperArmScale = 1 - 0.42 * jog; // jogger elbows bend at the end of a shortened upper arm
        dummy.position.set(x + cosY * shoulderOff, y + 1.30 + bob, z - sinY * shoulderOff);
        const freeSwing = -swing * (a.hasTote ? 0.5 : 0.85);
        const leftPitch = freeSwing + (-0.62 - swing * 0.22 - freeSwing) * cupHold;
        dummy.rotation.set(leftPitch, yaw + torsoTwist * 0.5, 0.06 + 0.02 * cupHold);
        dummy.scale.set(1, upperArmScale, 1);
        setPart(leftArmMesh, i, a, x, y, z);
        dummy.scale.set(1, 1, 1);

        // Handheld coffee cup prop in left hand on dry days (tucked away as rain gear comes out)
        dummy.position.set(
          x + cosY * (shoulderOff - 0.02) + sinY * 0.28,
          y + 0.94 + bob * 0.8,
          z - sinY * (shoulderOff - 0.02) + cosY * 0.28
        );
        dummy.rotation.set(0.05, yaw, 0);
        dummy.scale.setScalar(cupHold);
        setPart(propMesh, i, a, x, y, z);
        dummy.scale.set(1, 1, 1);

        // Canvas tote on the left shoulder: pendulum lagging the stride, swinging outward clear of the hip
        if (a.hasTote) {
          const totePitch = Math.sin(a.phase - 0.6) * 0.19 * paceScale;
          const toteRoll = 0.05 + (0.5 + 0.5 * Math.sin(a.phase * 2 - 0.9)) * 0.06 * paceScale;
          dummy.position.set(x + cosY * 0.345, y + 1.35 + bob, z - sinY * 0.345);
          dummy.rotation.set(totePitch, yaw + torsoTwist * 0.4, toteRoll);
          dummy.scale.setScalar(carry);
          setPart(toteMesh, toteIdx++, a, x, y, z);
          dummy.scale.set(1, 1, 1);
        }

        // Right Arm: eases from stride swing to umbrella hold, or to a hunched collar shield without one
        dummy.position.set(x - cosY * shoulderOff, y + 1.30 + bob, z + sinY * shoulderOff);
        const dryPitch = swing * 0.85;
        const dryTwist = torsoTwist * 0.5;
        const wetPitch = a.hasUmbrella ? -1.32 + bob * 1.1 : -1.05 + swing * 0.25;
        const wetTwist = a.hasUmbrella ? 0 : 0.18;
        const wetRoll = a.hasUmbrella ? -0.06 : -0.24;
        dummy.rotation.set(
          dryPitch + (wetPitch - dryPitch) * open,
          yaw + dryTwist + (wetTwist - dryTwist) * open,
          -0.06 + (wetRoll + 0.06) * open
        );
        dummy.scale.set(1, upperArmScale, 1);
        setPart(rightArmMesh, i, a, x, y, z);
        dummy.scale.set(1, 1, 1);

        // Bent forearms pumping from each elbow while jogging (relaxed angle during walk-jog recovery)
        if (a.isJogger) {
          const elbowLen = 0.27;
          const pumpTuck = 0.35 * (0.58 + 0.42 * jogEffortAnim);
          const pumpInward = 0.28 * (0.68 + 0.32 * jogEffortAnim);
          for (let side = 1; side >= -1; side -= 2) {
            const pitch = side > 0 ? leftPitch : dryPitch;
            const fwd = -Math.sin(pitch) * elbowLen;
            dummy.position.set(
              x + cosY * shoulderOff * side + sinY * fwd,
              y + 1.30 + bob - Math.cos(pitch) * elbowLen,
              z - sinY * shoulderOff * side + cosY * fwd
            );
            dummy.rotation.set(pitch - pumpTuck, yaw - side * pumpInward, 0);
            dummy.scale.setScalar(jog);
            setPart(forearmMesh, forearmIdx++, a, x, y, z);
          }
          dummy.scale.set(1, 1, 1);
        }

        // Umbrella for ~80% of walkers: canopy unfurls with umbrellaOpen, gust-tilted + stride bob
        const umbScale = a.hasUmbrella && open > 0.01 ? open : 0;
        const gust = Math.sin(tNow * 0.55 + x * 0.04) * 0.5 + 0.5;
        const windPitch = 0.22 + bob * 0.8 + Math.sin(tNow * 1.8 + a.headPhase) * (0.04 + 0.07 * gust);
        const windRoll = -0.06 + Math.cos(tNow * 1.45 + a.headPhase) * (0.05 + 0.07 * gust);
        dummy.position.set(
          x - cosY * shoulderOff + sinY * 0.36,
          y + 1.24 + bob - (1 - open) * 0.3,
          z + sinY * shoulderOff + cosY * 0.36
        );
        dummy.rotation.set(windPitch, yaw, windRoll);
        dummy.scale.set(umbScale, Math.min(1, umbScale * 1.8), umbScale);
        setPart(umbrellaMesh, i, a, x, y, z);
        dummy.scale.set(1, 1, 1);
      }
      umbrellaMesh.visible = maxOpen > 0.01;
      forearmMesh.visible = maxJog > 0;
      if (forearmMesh.visible) forearmMesh.instanceMatrix.needsUpdate = true;
      propMesh.visible = minOpen < 0.99;
      torsoMesh.instanceMatrix.needsUpdate = true;
      headMesh.instanceMatrix.needsUpdate = true;
      packMesh.instanceMatrix.needsUpdate = true;
      leftLegMesh.instanceMatrix.needsUpdate = true;
      rightLegMesh.instanceMatrix.needsUpdate = true;
      leftArmMesh.instanceMatrix.needsUpdate = true;
      rightArmMesh.instanceMatrix.needsUpdate = true;
      toteMesh.instanceMatrix.needsUpdate = true;
      if (umbrellaMesh.visible) umbrellaMesh.instanceMatrix.needsUpdate = true;
      if (propMesh.visible) propMesh.instanceMatrix.needsUpdate = true;
      if (isWinter) winterGearMesh.instanceMatrix.needsUpdate = true;
    };

    updateStudents(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateStudents });
    }
    group.add(studentsGroup);
  }

  // Living Quad Social Vignettes (static, auto-batched by optimizeStaticGroup):
  // 1) 6 Ho Plaza club-table student staffers standing behind the quarter-carding tables
  {
    const tablers = [
      [-42, 113.2, 0, whiteMat],
      [-34.5, 116.7, 0, redMat],
      [-27, 113.2, 0, whiteMat],
      [-19.5, 116.7, 0, redMat],
      [-38, 105.2, 0, whiteMat],
      [-24, 105.2, 0, redMat],
    ];
    tablers.forEach(([px, pz, rot, hoodieMat]) => {
      const py = getHeight(px, pz) + 0.12;
      const st = new THREE.Group();
      st.position.set(px, py, pz);
      st.rotation.y = rot;
      const legs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.78, 0.22), jeansMat);
      legs.position.y = 0.39;
      st.add(legs);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.60, 0.28), hoodieMat);
      torso.position.y = 1.08;
      st.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 7, 6), skinMat);
      head.position.y = 1.54;
      st.add(head);
      group.add(st);
    });
  }

  // 1a) Quad Bench & Table Study-Group Vignettes (static, auto-batched by optimizeStaticGroup, 0 dynamic lights)
  {
    const hoodieMats = [redMat, whiteMat, recycleBlueMat, slateMat];
    const bookMats = [redMat, recycleBlueMat, slateMat, woodMat];

    const addOpenLaptop = (parent, lx, ly, lz, yaw) => {
      const lg = new THREE.Group();
      lg.position.set(lx, ly, lz);
      lg.rotation.y = yaw;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.23), brushedSteelMat);
      base.position.y = 0.01;
      lg.add(base);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.016), slateMat);
      lid.position.set(0, 0.115, -0.135);
      lid.rotation.x = -0.32;
      lg.add(lid);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.185, 0.008), laptopScreenMat);
      screen.position.set(0, 0.115, -0.125);
      screen.rotation.x = -0.32;
      lg.add(screen);
      parent.add(lg);
    };

    const addCoffeeCup = (parent, cx, cy, cz, sleeveMat) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.125, 7), whiteMat);
      cup.position.set(cx, cy + 0.062, cz);
      parent.add(cup);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.036, 0.052, 7), sleeveMat);
      sleeve.position.set(cx, cy + 0.06, cz);
      parent.add(sleeve);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.044, 0.016, 7), slateMat);
      lid.position.set(cx, cy + 0.132, cz);
      parent.add(lid);
    };

    const addStudyBooks = (parent, bx, by, bz, yaw, bookMat) => {
      const bg = new THREE.Group();
      bg.position.set(bx, by, bz);
      bg.rotation.y = yaw;
      const textBook = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.18), bookMat);
      textBook.position.y = 0.022;
      bg.add(textBook);
      const notebook = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.016, 0.19), whiteMat);
      notebook.position.set(0.02, 0.053, 0.01);
      notebook.rotation.y = 0.14;
      bg.add(notebook);
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 5), ironMat);
      pen.position.set(0.06, 0.066, 0.02);
      pen.rotation.set(Math.PI / 2, 0, 0.42);
      bg.add(pen);
      parent.add(bg);
    };

    const addBackpack = (parent, px, py, pz, yaw, accentMat) => {
      const pg = new THREE.Group();
      pg.position.set(px, py, pz);
      pg.rotation.y = yaw;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.42, 0.17), packMat);
      body.position.y = 0.21;
      body.rotation.x = -0.14;
      body.castShadow = true;
      pg.add(body);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.05), accentMat);
      pocket.position.set(0, 0.14, 0.095);
      pocket.rotation.x = -0.14;
      pg.add(pocket);
      parent.add(pg);
    };

    const addOpenHardcoverBook = (parent, bx, by, bz, yaw, tiltX, coverMat) => {
      const bg = new THREE.Group();
      bg.position.set(bx, by, bz);
      bg.rotation.set(tiltX, yaw, 0);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.23), coverMat);
      bg.add(spine);
      for (const side of [-1, 1]) {
        const cover = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.23), coverMat);
        cover.position.set(side * 0.085, 0.016, 0);
        cover.rotation.z = side * 0.24;
        bg.add(cover);
        const pages = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.016, 0.21), whiteMat);
        pages.position.set(side * 0.08, 0.028, 0);
        pages.rotation.z = side * 0.22;
        bg.add(pages);
      }
      parent.add(bg);
    };

    const addThermos = (parent, tx, ty, tz, bodyMat) => {
      const tg = new THREE.Group();
      tg.position.set(tx, ty, tz);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.22, 8), bodyMat);
      body.position.y = 0.11;
      tg.add(body);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.043, 0.052, 8), brushedSteelMat);
      cap.position.y = 0.244;
      tg.add(cap);
      parent.add(tg);
    };

    const addSketchbook = (parent, sx, sy, sz, yaw) => {
      const sg = new THREE.Group();
      sg.position.set(sx, sy, sz);
      sg.rotation.y = yaw;
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.014, 0.22), slateMat);
      board.position.y = 0.007;
      sg.add(board);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.012, 0.20), whiteMat);
      pad.position.y = 0.018;
      sg.add(pad);
      const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 5), woodMat);
      pencil.position.set(0.05, 0.03, 0.02);
      pencil.rotation.set(Math.PI / 2, 0, 0.52);
      sg.add(pencil);
      parent.add(sg);
    };

    const addCanvasTote = (parent, tx, ty, tz, yaw, accentMat) => {
      const tg = new THREE.Group();
      tg.position.set(tx, ty, tz);
      tg.rotation.y = yaw;
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.13), whiteMat);
      bag.position.y = 0.18;
      bag.rotation.x = -0.08;
      bag.castShadow = true;
      tg.add(bag);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.344, 0.075, 0.134), accentMat);
      stripe.position.set(0, 0.14, 0);
      stripe.rotation.x = -0.08;
      tg.add(stripe);
      for (const sx of [-0.09, 0.09]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.14, 0.018), accentMat);
        strap.position.set(sx, 0.40, 0.045);
        tg.add(strap);
      }
      parent.add(tg);
    };

    const addSeatedStudent = (parent, sx, sy, sz, yaw, hoodieMat, leanForward = 0.2, pose = 'study', partnerDir = 0) => {
      const st = new THREE.Group();
      st.position.set(sx, sy, sz);
      st.rotation.y = yaw;
      const dir = partnerDir !== 0 ? Math.sign(partnerDir) : (yaw >= 0 ? 1 : -1);
      const isRelaxed = pose === 'relaxed';
      const isChat = pose === 'chat';

      const thighs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.40), jeansMat);
      thighs.position.set(0, 0.08, isRelaxed ? 0.09 : 0.08);
      st.add(thighs);

      const shins = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.15), jeansMat);
      if (isRelaxed) {
        shins.position.set(0, -0.19, 0.29);
        shins.rotation.set(-0.34, dir * 0.06, dir * 0.06);
      } else if (isChat) {
        shins.position.set(0, -0.18, 0.25);
        shins.rotation.set(-0.10, dir * 0.08, 0);
      } else {
        shins.position.set(0, -0.18, 0.24);
      }
      st.add(shins);

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.24), hoodieMat);
      if (isRelaxed) {
        torso.position.set(0, 0.41, -0.04);
        torso.rotation.set(-0.14, dir * 0.08, 0);
      } else if (isChat) {
        torso.position.set(0, 0.41, 0.01);
        torso.rotation.set(Math.min(leanForward, 0.12), dir * 0.28, -dir * 0.05);
      } else {
        torso.position.set(0, 0.41, 0.02);
        torso.rotation.x = leanForward;
      }
      torso.castShadow = true;
      st.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 7, 6), skinMat);
      if (isRelaxed) {
        head.position.set(0, 0.79, -0.03);
        head.rotation.set(-0.06, dir * 0.24, -dir * 0.06);
      } else if (isChat) {
        head.position.set(dir * 0.03, 0.80, 0.06);
        head.rotation.set(0.04, dir * 0.42, -dir * 0.08);
      } else {
        head.position.set(0, 0.80, 0.09);
        head.rotation.x = 0.28;
      }
      st.add(head);

      for (const ax of [-0.21, 0.21]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.34, 0.11), hoodieMat);
        if (isRelaxed) {
          if (ax * dir > 0) {
            // One arm draped casually along the bench backrest
            arm.position.set(ax * 1.18, 0.56, -0.08);
            arm.rotation.set(0.18, 0, -Math.sign(ax) * 1.18);
          } else {
            // Other arm resting in lap
            arm.position.set(ax * 0.88, 0.34, 0.15);
            arm.rotation.set(-0.82, 0, Math.sign(ax) * 0.24);
          }
        } else if (isChat) {
          if (ax * dir > 0) {
            arm.position.set(ax, 0.44, 0.16);
            arm.rotation.set(-0.88, dir * 0.22, -Math.sign(ax) * 0.12);
          } else {
            arm.position.set(ax * 0.92, 0.36, 0.16);
            arm.rotation.set(-0.96, 0, Math.sign(ax) * 0.18);
          }
        } else {
          arm.position.set(ax, 0.42, 0.18);
          arm.rotation.x = -1.12;
        }
        st.add(arm);
      }
      parent.add(st);
    };

    // Riders waiting in a TCAT shelter: two seated on the bench, two standing toward the curb.
    // Offsets are in addTcatShelter's local frame (bench at -Z, open side +Z, pad top at 0.08).
    const addShelterRiders = (x, z, rotY, variant) => {
      const rg = new THREE.Group();
      rg.position.set(x, getHeight(x, z), z);
      rg.rotation.y = rotY;
      addSeatedStudent(rg, -1.05, 0.52, -0.46, 0.1, hoodieMats[variant % 4], 0.12);
      addSeatedStudent(rg, 0.62, 0.52, -0.46, -0.16, hoodieMats[(variant + 1) % 4], 0.2);
      addBackpack(rg, -0.42, 0.57, -0.46, 0.15, hoodieMats[(variant + 2) % 4]);
      const standing = [
        [1.45, 0.3, 0.5, hoodieMats[(variant + 2) % 4], true],
        [-1.5, 0.62, -0.35, hoodieMats[(variant + 3) % 4], false],
      ];
      for (const [px, pz, yaw, hoodieMat, onPhone] of standing) {
        const st = new THREE.Group();
        st.position.set(px, 0.08, pz);
        st.rotation.y = yaw;
        for (const lx of [-0.1, 0.1]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.78, 0.19), jeansMat);
          leg.position.set(lx, 0.39, lx * 0.4);
          st.add(leg);
        }
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.6, 0.27), hoodieMat);
        torso.position.y = 1.07;
        torso.castShadow = true;
        st.add(torso);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 7, 6), skinMat);
        head.position.set(0, 1.53, onPhone ? 0.04 : 0);
        st.add(head);
        for (const ax of [-0.275, 0.275]) {
          const raised = onPhone && ax < 0;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.13), hoodieMat);
          arm.position.set(ax, raised ? 1.2 : 1.06, raised ? 0.2 : 0);
          arm.rotation.x = raised ? -1.15 : 0;
          st.add(arm);
        }
        if (onPhone) {
          const phone = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.15, 0.012), laptopScreenMat);
          phone.position.set(-0.275, 1.36, 0.45);
          phone.rotation.x = -0.5;
          st.add(phone);
        }
        addBackpack(st, 0, 0.87, -0.22, Math.PI, hoodieMats[(variant + 1) % 4]);
        rg.add(st);
      }
      group.add(rg);
    };
    addShelterRiders(145, 195, Math.PI / 2, 0);   // Statler Hall / East Ave
    addShelterRiders(-88, 650, Math.PI / 2, 1);   // Collegetown / College Ave
    addShelterRiders(242, -525, 0, 2);            // Risley / Thurston Ave

    const addStudyTableVignette = (x, z, rotY, variant) => {
      const y = getHeight(x, z);
      const vg = new THREE.Group();
      vg.position.set(x, y, z);
      vg.rotation.y = rotY;
      const topY = 0.825;
      const seatY = 0.485;
      const v = ((variant % 4) + 4) % 4;

      // Seated students on opposite sides of the picnic table leaning toward laptops/books
      addSeatedStudent(vg, -0.48, seatY, -0.82, v === 2 ? 0.18 : 0.08, hoodieMats[variant % 4], 0.22);
      addSeatedStudent(vg, 0.44, seatY, 0.82, Math.PI - (v === 2 ? 0.22 : 0.1), hoodieMats[(variant + 1) % 4], 0.20);
      if (v === 0 || v === 2) {
        addSeatedStudent(vg, 0.52, seatY, -0.82, -0.14, hoodieMats[(variant + 2) % 4], 0.18);
      }

      if (v === 2) {
        // Reading & sketching circle: open hardcover book, artist sketchbook, thermos & canvas tote
        addOpenHardcoverBook(vg, -0.46, topY + 0.01, -0.22, 0.12, 0, bookMats[variant % 4]);
        addSketchbook(vg, 0.40, topY, 0.22, -0.18);
        addThermos(vg, -0.06, topY, -0.20, redMat);
        addCoffeeCup(vg, 0.10, topY, 0.26, woodMat);
        addStudyBooks(vg, 0.48, topY, -0.24, 0.25, bookMats[(variant + 1) % 4]);
        addCanvasTote(vg, -1.16, 0, -0.82, 0.45, redMat);
        addBackpack(vg, 1.14, 0, 0.78, -2.4, recycleBlueMat);
      } else if (v === 3) {
        // Coffee & hardcover seminar pair: laptop + open hardcover + thermos + tote
        addOpenLaptop(vg, -0.46, topY, -0.24, Math.PI + 0.08);
        addOpenHardcoverBook(vg, 0.40, topY + 0.01, 0.22, Math.PI - 0.12, 0, bookMats[(variant + 2) % 4]);
        addThermos(vg, 0.04, topY, 0.24, recycleBlueMat);
        addCoffeeCup(vg, -0.12, topY, -0.22, redMat);
        addStudyBooks(vg, -0.34, topY, 0.24, -0.35, bookMats[variant % 4]);
        addBackpack(vg, -1.16, 0, -0.82, 0.45, redMat);
        addCanvasTote(vg, 1.14, 0, 0.78, -2.4, slateMat);
      } else {
        // Open laptops facing seated students
        addOpenLaptop(vg, -0.46, topY, -0.24, Math.PI + 0.08);
        addOpenLaptop(vg, 0.42, topY, 0.24, -0.12);

        // Cornell paper coffee cups with sleeves + stacked textbooks/notebooks
        addCoffeeCup(vg, -0.12, topY, -0.22, redMat);
        addCoffeeCup(vg, 0.08, topY, 0.26, woodMat);
        addStudyBooks(vg, 0.48, topY, -0.24, 0.25, bookMats[variant % 4]);
        addStudyBooks(vg, -0.34, topY, 0.24, -0.35, bookMats[(variant + 2) % 4]);

        // Resting backpacks leaning beside bench ends
        addBackpack(vg, -1.16, 0, -0.82, 0.45, redMat);
        addBackpack(vg, 1.14, 0, 0.78, -2.4, recycleBlueMat);
      }
      group.add(vg);
    };

    const addStudyBenchVignette = (x, z, rotY, variant, pose = null) => {
      const y = getHeight(x, z);
      const vg = new THREE.Group();
      vg.position.set(x, y, z);
      vg.rotation.y = rotY;
      const seatY = 0.475;
      const v = ((variant % 5) + 5) % 5;

      if (v === 2) {
        // Solo reader with open hardcover book and insulated thermos beside them
        const p = pose || 'study';
        addSeatedStudent(vg, -0.26, seatY, -0.02, 0.08, hoodieMats[variant % 4], p === 'relaxed' ? 0.04 : 0.22, p, 1);
        if (p === 'relaxed') {
          addOpenHardcoverBook(vg, 0.16, seatY + 0.01, 0.06, -0.14, 0, bookMats[(variant + 1) % 4]);
        } else {
          addOpenHardcoverBook(vg, -0.23, seatY + 0.26, 0.29, 0.08, -0.42, bookMats[(variant + 1) % 4]);
        }
        addThermos(vg, 0.42, seatY, 0.06, redMat);
        addStudyBooks(vg, 0.62, seatY, 0.02, -0.22, bookMats[variant % 4]);
        addBackpack(vg, -1.04, 0, 0.08, 0.32, hoodieMats[(variant + 1) % 4]);
      } else if (v === 3) {
        // Conversing / sketching pair angled toward each other with canvas tote beside bench leg
        const pLeft = pose || 'chat';
        const pRight = pose === 'relaxed' ? 'relaxed' : 'chat';
        addSeatedStudent(vg, -0.42, seatY, -0.02, 0.24, hoodieMats[variant % 4], 0.12, pLeft, 1);
        addSeatedStudent(vg, 0.44, seatY, -0.02, -0.26, hoodieMats[(variant + 2) % 4], 0.12, pRight, -1);
        addSketchbook(vg, -0.34, seatY + 0.18, 0.22, 0.24);
        addCoffeeCup(vg, 0.02, seatY, 0.08, redMat);
        addCoffeeCup(vg, 0.16, seatY, 0.04, woodMat);
        addCanvasTote(vg, -1.04, 0, 0.10, 0.28, hoodieMats[(variant + 3) % 4]);
      } else if (v === 4) {
        // Relaxed solo student reclined against backrest with hardcover book, thermos & canvas tote
        const p = pose || 'relaxed';
        addSeatedStudent(vg, 0.18, seatY, -0.02, -0.08, hoodieMats[(variant + 1) % 4], 0.06, p, -1);
        if (p === 'relaxed') {
          addOpenHardcoverBook(vg, -0.18, seatY + 0.01, 0.08, 0.18, 0, bookMats[(variant + 2) % 4]);
        } else {
          addOpenHardcoverBook(vg, 0.16, seatY + 0.23, 0.28, -0.08, -0.36, bookMats[(variant + 2) % 4]);
        }
        addThermos(vg, -0.46, seatY, 0.06, recycleBlueMat);
        addCanvasTote(vg, 1.02, 0, 0.08, -0.35, redMat);
      } else if (v === 1) {
        // Study / chat duo with laptop, textbooks & coffee cup
        const pLeft = pose === 'relaxed' ? 'relaxed' : (pose === 'chat' ? 'chat' : 'study');
        const pRight = pose || 'chat';
        addSeatedStudent(vg, -0.38, seatY, -0.02, 0.08, hoodieMats[variant % 4], 0.14, pLeft, 1);
        addSeatedStudent(vg, 0.44, seatY, -0.02, -0.14, hoodieMats[(variant + 2) % 4], 0.14, pRight, -1);
        if (pLeft !== 'relaxed') {
          addOpenLaptop(vg, -0.36, seatY + 0.18, 0.20, Math.PI + 0.06);
        }
        addCoffeeCup(vg, 0.04, seatY, 0.08, redMat);
        addStudyBooks(vg, 0.42, seatY + 0.17, 0.18, -0.15, bookMats[(variant + 1) % 4]);
        addBackpack(vg, -1.04, 0, 0.08, 0.32, hoodieMats[(variant + 1) % 4]);
      } else {
        // Solo laptop worker (or relaxed coffee break) with textbooks & coffee cup
        const p = pose || 'study';
        addSeatedStudent(vg, -0.38, seatY, -0.02, 0.06, hoodieMats[variant % 4], 0.14, p, 1);
        if (p !== 'relaxed') {
          addOpenLaptop(vg, -0.36, seatY + 0.18, 0.20, Math.PI + 0.06);
        }
        addStudyBooks(vg, 0.34, seatY, 0.02, 0.18, bookMats[variant % 4]);
        addCoffeeCup(vg, 0.62, seatY, 0.08, redMat);
        addBackpack(vg, -1.04, 0, 0.08, 0.32, hoodieMats[(variant + 1) % 4]);
      }
      group.add(vg);
    };

    // Ho Plaza outdoor dining study groups & north listening benches (clear of ClubFest beacon [-30,118] & conversation clusters)
    [
      [-22, 146, 0, 0],
      [-38, 134, 0, 1],
      [-38, 154, 0.4, 2],
      [-28, 166, 0.2, 3],
    ].forEach(([x, z, rot, v]) => addStudyTableVignette(x, z, rot, v));
    [
      [-19.5, 44.2, -Math.PI / 2 - 0.28, 4, 'relaxed'],
      [-19.5, 51.8, -Math.PI / 2 + 0.28, 3, 'chat'],
    ].forEach(([x, z, rot, v, pose]) => addStudyBenchVignette(x, z, rot, v, pose));

    // Arts Quad study tables & Stone Row / McGraw / Goldwin Smith benches
    [
      [44, -108, 0.1, 0],
      [44, -130, -0.1, 2],
      [-18, -120, 0.15, 3],
    ].forEach(([x, z, rot, v]) => addStudyTableVignette(x, z, rot, v));
    [
      [-24, -152, Math.PI / 2, 0, 'study'],
      [-24, -126, Math.PI / 2, 2, 'relaxed'],
      [-24, -74, Math.PI / 2, 1, 'chat'],
      [52, -178, -Math.PI / 2, 4, 'relaxed'],
      [52, -126, -Math.PI / 2, 3, 'chat'],
      [52, -74, -Math.PI / 2, 2, 'study'],
    ].forEach(([x, z, rot, v, pose]) => addStudyBenchVignette(x, z, rot, v, pose));

    // Engineering Quad study tables & benches (clear of Gates Hall beacon [256,340] & Duffield [162,375])
    [
      [125, 360, 0, 1],
      [135, 378, 0, 2],
      [245, 355, 0, 3],
    ].forEach(([x, z, rot, v]) => addStudyTableVignette(x, z, rot, v));
    [
      [97, 340, 0, 3, 'chat'],
      [131, 340, 0, 0, 'study'],
      [201, 339, 0, 1, 'chat'],
      [233, 340, 0, 2, 'relaxed'],
    ].forEach(([x, z, rot, v, pose]) => addStudyBenchVignette(x, z, rot, v, pose));

    // Ag Quad study tables & Mann terrace benches (clear of Mann Library beacon [535,-75] & Dairy Bar checkpoint [550,-75])
    [
      [540, -52, 0.1, 0],
      [585, -80, 0.1, 2],
      [500, -78, 0.1, 3],
    ].forEach(([x, z, rot, v]) => addStudyTableVignette(x, z, rot, v));
    [
      [510, -90, 0, 1, 'study'],
      [544, -90, 0, 4, 'relaxed'],
      [578, -90, 0, 2, 'relaxed'],
      [612, -90, 0, 3, 'chat'],
    ].forEach(([x, z, rot, v, pose]) => addStudyBenchVignette(x, z, rot, v, pose));

    // West Campus Libe Slope overlook benches (facing west over Cayuga Lake)
    [
      [-120, 26, -Math.PI / 2, 2, 'relaxed'],
      [-120, 82, -Math.PI / 2, 3, 'chat'],
    ].forEach(([x, z, rot, v, pose]) => addStudyBenchVignette(x, z, rot, v, pose));
  }

  // 1b) 6 Animated Living-Quad Conversation Clusters (Ho Plaza, Arts Quad, Ag Quad, Engineering Quad; 20 Hz)
  {
    const convGroup = new THREE.Group();
    convGroup.name = 'ConversationClusters';
    convGroup.userData.dynamic = true;

    // `hours` is each circle's active window; an end past 24 runs beyond midnight
    const socialClusters = [
      { hours: [7, 25.5], presence: 1, cx: -26, cz: 128, r: 3.6, count: 4, baseAng: 0.4, onPlaza: true, turnDur: 4.8, phaseOffset: 0.0 },   // Ho Plaza Sundial
      { hours: [8, 22], presence: 1, cx: -32, cz: 118, r: 1.25, count: 4, baseAng: 0.2, onPlaza: true, turnDur: 5.4, phaseOffset: 1.7 },  // Ho Plaza ClubFest North
      { hours: [8, 23], presence: 1, cx: -24, cz: 140, r: 1.25, count: 3, baseAng: 1.1, onPlaza: true, turnDur: 4.5, phaseOffset: 3.1 },  // Ho Plaza ClubFest South
      { hours: [8, 22], presence: 1, cx: 28, cz: -118, r: 1.35, count: 4, baseAng: 0.7, onPlaza: false, turnDur: 5.2, phaseOffset: 0.9 }, // Arts Quad Lawn
      { hours: [8, 19.5], presence: 1, cx: 530, cz: -76, r: 1.35, count: 3, baseAng: 0.5, onPlaza: false, turnDur: 4.9, phaseOffset: 2.4 }, // Ag Quad Lawn
      { hours: [8, 21], presence: 1, cx: 92, cz: 356, r: 1.35, count: 4, baseAng: 0.9, onPlaza: false, turnDur: 5.6, phaseOffset: 4.2 },  // Engineering Quad Sundial Lawn
    ];

    const members = [];
    socialClusters.forEach((cl, cIdx) => {
      const clusterMembers = [];
      for (let k = 0; k < cl.count; k++) {
        const ang = cl.baseAng + (k / cl.count) * Math.PI * 2 + (k % 2) * 0.14;
        const sx = cl.cx + Math.cos(ang) * cl.r;
        const sz = cl.cz + Math.sin(ang) * cl.r;
        const sy = getHeight(sx, sz) + (cl.onPlaza ? 0.12 : 0);
        const baseYaw = Math.atan2(cl.cx - sx, cl.cz - sz);
        const m = {
          clusterIdx: cIdx,
          localIdx: k,
          x: sx,
          y: sy,
          z: sz,
          baseYaw,
          hasPack: ((cIdx + k) % 2) === 0,
          phase: (cIdx * 1.9 + k * 2.3) % (Math.PI * 2),
          nodFreq: 1.7 + ((cIdx + k) % 4) * 0.28,
          gestureFreq: 2.3 + (k % 3) * 0.42,
        };
        clusterMembers.push(m);
        members.push(m);
      }
      cl.members = clusterMembers;
    });

    const convCount = members.length; // 22
    const cLegGeo = new THREE.BoxGeometry(0.36, 0.96, 0.22); // sunk -0.18m below grade at y = 0.30
    const cTorsoGeo = new THREE.BoxGeometry(0.44, 0.60, 0.28);
    const cHeadGeo = new THREE.SphereGeometry(0.155, 7, 6);
    const cArmGeo = new THREE.BoxGeometry(0.11, 0.52, 0.13);
    cArmGeo.translate(0, -0.23, 0);
    const cPackGeo = new THREE.BoxGeometry(0.28, 0.38, 0.14);
    const cWinterGeo = createWinterGearGeometry(0, 0);
    const cUmbrellaGeo = createUmbrellaGeometry();

    const cLegMat = new THREE.MeshLambertMaterial({ color: '#2b3545' });
    const cTorsoMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const cHeadMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const cArmMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const cPackMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const cWinterMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const cUmbrellaMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });

    const cLegMesh = new THREE.InstancedMesh(cLegGeo, cLegMat, convCount);
    const cTorsoMesh = new THREE.InstancedMesh(cTorsoGeo, cTorsoMat, convCount);
    const cHeadMesh = new THREE.InstancedMesh(cHeadGeo, cHeadMat, convCount);
    const cLeftArmMesh = new THREE.InstancedMesh(cArmGeo, cArmMat, convCount);
    const cRightArmMesh = new THREE.InstancedMesh(cArmGeo, cArmMat, convCount);
    const cPackMesh = new THREE.InstancedMesh(cPackGeo, cPackMat, convCount);
    const cWinterMesh = new THREE.InstancedMesh(cWinterGeo, cWinterMat, convCount);
    const cUmbrellaMesh = new THREE.InstancedMesh(cUmbrellaGeo, cUmbrellaMat, convCount);

    cWinterMesh.visible = false;
    cUmbrellaMesh.visible = false;

    [
      cLegMesh,
      cTorsoMesh,
      cHeadMesh,
      cLeftArmMesh,
      cRightArmMesh,
      cPackMesh,
      cWinterMesh,
      cUmbrellaMesh,
    ].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      convGroup.add(m);
    });

    const convCarnelian = ['#B31B1B', '#9E1616'];
    const convSeasonalCasual = {
      spring: ['#6b8f71', '#6d9dc5', '#efe9dc', '#d97d6c', '#b8bec7'],
      autumn: ['#a84b28', '#c78d28', '#2e5438', '#6b1f32', '#d8cab4'],
      winter: ['#1d324d', '#2b3340', '#20463b', '#e7ebf0', '#4a2540'],
    };
    const convSkins = ['#f0c8a0', '#d8a682', '#c58c64', '#9a6244', '#e5b995', '#7b4b32'];
    const convPacks = ['#1b1d22', '#223a5e', '#3e4f3c', '#8b6f47'];
    const convWinterCols = ['#B31B1B', '#edeae2', '#1e3a5f', '#2d5a3b', '#d99b26'];
    const convUmbCols = ['#B31B1B', '#1e3a5f', '#465263', '#2d5a3b', '#edeae2'];
    const convCol = new THREE.Color();
    const convDummy = new THREE.Object3D();
    convDummy.rotation.order = 'YXZ';

    const applyConvAttire = (seasonKey) => {
      const casual = convSeasonalCasual[seasonKey] || convSeasonalCasual.autumn;
      for (let i = 0; i < convCount; i++) {
        const m = members[i];
        const key = m.clusterIdx + m.localIdx;
        // ~50% Cornell Carnelian hoodies, ~50% seasonal casual outerwear
        const hHex = (key % 2 === 0)
          ? convCarnelian[key % convCarnelian.length]
          : casual[key % casual.length];
        convCol.set(hHex);
        cTorsoMesh.setColorAt(i, convCol);
        cLeftArmMesh.setColorAt(i, convCol);
        cRightArmMesh.setColorAt(i, convCol);
      }
      cTorsoMesh.instanceColor.needsUpdate = true;
      cLeftArmMesh.instanceColor.needsUpdate = true;
      cRightArmMesh.instanceColor.needsUpdate = true;
    };
    applyConvAttire('autumn');
    for (let i = 0; i < convCount; i++) {
      cHeadMesh.setColorAt(i, convCol.set(convSkins[(i * 3 + 1) % convSkins.length]));
      cPackMesh.setColorAt(i, convCol.set(convPacks[i % convPacks.length]));
      cWinterMesh.setColorAt(i, convCol.set(convWinterCols[i % convWinterCols.length]));
      cUmbrellaMesh.setColorAt(i, convCol.set(convUmbCols[i % convUmbCols.length]));
    }
    cHeadMesh.instanceColor.needsUpdate = true;
    cPackMesh.instanceColor.needsUpdate = true;
    cWinterMesh.instanceColor.needsUpdate = true;
    cUmbrellaMesh.instanceColor.needsUpdate = true;

    let lastAttireSeason = '';

    const CONV_TICK = 1 / 20;
    let convClock = CONV_TICK;
    // Shrinks a part toward the member's feet while a circle gathers or disperses
    const setConvPart = (mesh, i, m, k) => {
      convDummy.updateMatrix();
      if (k < 1) {
        const e = convDummy.matrix.elements;
        for (let n = 0; n < 11; n++) e[n] *= k;
        e[12] = m.x + (e[12] - m.x) * k;
        e[13] = m.y + (e[13] - m.y) * k;
        e[14] = m.z + (e[14] - m.z) * k;
      }
      mesh.setMatrixAt(i, convDummy.matrix);
    };
    const updateConversationClusters = (elapsed, dt, wState) => {
      const isRain = wState?.weather === 'rain';
      const isWinter = wState?.weather === 'winter' || wState?.weather === 'snow' || wState?.season === 'winter';
      const attireSeason = isWinter ? 'winter' : (wState?.season === 'spring' ? 'spring' : 'autumn');
      if (attireSeason !== lastAttireSeason) {
        lastAttireSeason = attireSeason;
        applyConvAttire(attireSeason);
      }
      const visChanged = (cWinterMesh.visible !== isWinter) || (cUmbrellaMesh.visible !== isRain);
      cWinterMesh.visible = isWinter;
      cUmbrellaMesh.visible = isRain;
      convClock += dt || 0;
      if (!visChanged && convClock < CONV_TICK) return;
      const presenceAlpha = dt > 0 ? 1 - Math.exp(-3.5 * Math.min(convClock, 0.2)) : 1;
      convClock = 0;
      const hour = resolveCampusHour(wState);
      let legsMoved = false;
      for (let c = 0; c < socialClusters.length; c++) {
        const cl = socialClusters[c];
        const end = cl.hours[1];
        const target = (hour >= cl.hours[0] && hour < end) || hour + 24 < end ? 1 : 0;
        if (cl.presence !== target || !(dt > 0)) {
          cl.presence += (target - cl.presence) * presenceAlpha;
          if (Math.abs(target - cl.presence) < 0.01) cl.presence = target;
          legsMoved = true;
        }
      }

      const t = elapsed || 0;
      const quadPace = computeQuadActivityPace(wState);
      const gestEnergy = 0.76 + 0.30 * quadPace;
      const shoulderOff = 0.275;
      for (let i = 0; i < convCount; i++) {
        const m = members[i];
        const cl = socialClusters[m.clusterIdx];
        const speakerLocalIdx = Math.floor((t + cl.phaseOffset) / cl.turnDur) % cl.count;
        const isSpeaker = m.localIdx === speakerLocalIdx;
        const speaker = cl.members[speakerLocalIdx];

        if (legsMoved) {
          // Terrain-grounded legs (sunk -0.18m below grade on slopes)
          convDummy.position.set(m.x, m.y + 0.30, m.z);
          convDummy.rotation.set(0, m.baseYaw, 0);
          convDummy.scale.set(1, 1, 1);
          setConvPart(cLegMesh, i, m, cl.presence);
        }

        // Pre-compute speaker/listener conversational gaze, double-nod cadence, head-tilt roll, and torso lean-in
        let headYawOff = 0;
        let headPitch = 0;
        let headRoll = 0;
        let listenerRel = 0;
        let listenerNod = 0;
        if (isSpeaker) {
          const listenerCount = cl.count - 1;
          if (listenerCount > 0) {
            const gazePhase = (t + m.phase * 0.7) / 1.55;
            const gazeFloor = Math.floor(gazePhase);
            const slotA = ((gazeFloor % listenerCount) + listenerCount) % listenerCount;
            const slotB = (slotA + 1) % listenerCount;
            const frac = gazePhase - gazeFloor;
            const blendRaw = Math.max(0, Math.min(1, (frac - 0.68) / 0.32));
            const blend = blendRaw * blendRaw * (3 - 2 * blendRaw);
            const idxA = slotA >= m.localIdx ? slotA + 1 : slotA;
            const idxB = slotB >= m.localIdx ? slotB + 1 : slotB;
            const targetA = cl.members[idxA];
            const targetB = cl.members[idxB];
            let relA = Math.atan2(targetA.x - m.x, targetA.z - m.z) - m.baseYaw;
            while (relA > Math.PI) relA -= Math.PI * 2;
            while (relA < -Math.PI) relA += Math.PI * 2;
            let relB = Math.atan2(targetB.x - m.x, targetB.z - m.z) - m.baseYaw;
            while (relB > Math.PI) relB -= Math.PI * 2;
            while (relB < -Math.PI) relB += Math.PI * 2;
            const yawA = Math.max(-0.55, Math.min(0.55, relA * 0.72));
            const yawB = Math.max(-0.55, Math.min(0.55, relB * 0.72));
            const gazeYaw = yawA + (yawB - yawA) * blend;
            headYawOff = gazeYaw + Math.sin(t * 1.15 + m.phase) * 0.04;
            headRoll = -gazeYaw * 0.14 + Math.sin(t * 1.35 + m.phase) * 0.035;
          } else {
            headYawOff = Math.sin(t * 0.9 + m.phase) * 0.28;
            headRoll = Math.sin(t * 1.2 + m.phase) * 0.04;
          }
          headPitch = Math.sin(t * 2.2 + m.phase) * 0.065 + Math.sin(t * 4.1 + m.phase * 1.7) * 0.025;
        } else {
          const toSpeakerYaw = Math.atan2(speaker.x - m.x, speaker.z - m.z);
          let rel = toSpeakerYaw - m.baseYaw;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          listenerRel = Math.max(-0.55, Math.min(0.55, rel * 0.68));
          headYawOff = listenerRel + Math.sin(t * 0.5 + m.phase) * 0.05;
          // Organic double-nod cadence (primary nod + softer follow-up beat, then attentive pause)
          const cycleDur = 3.4 + (m.nodFreq - 1.7) * 1.4;
          const u = (((t + m.phase * 1.7) % cycleDur) + cycleDur) % cycleDur;
          if (u < 0.42) {
            const s1 = Math.sin((u / 0.42) * Math.PI);
            listenerNod = s1 * s1 * 0.155;
          } else if (u >= 0.46 && u < 0.86) {
            const s2 = Math.sin(((u - 0.46) / 0.40) * Math.PI);
            listenerNod = s2 * s2 * 0.105;
          }
          headPitch = listenerNod + Math.sin(t * 0.9 + m.phase) * 0.022;
          // Gentle head-tilt roll angled toward the active speaker
          const tiltBias = Math.max(-0.12, Math.min(0.12, -listenerRel * 0.18));
          headRoll = tiltBias + Math.sin(t * 0.55 + m.phase * 1.4) * 0.045;
        }

        // Subtle weight-shift sway & conversational torso lean-in
        const swayRoll = Math.sin(t * (0.78 + 0.10 * quadPace) + m.phase) * (isSpeaker ? 0.045 : 0.022) * gestEnergy;
        const engageWave = 0.5 + 0.5 * Math.sin(t * 0.48 + m.phase * 1.1);
        const torsoLean = isSpeaker
          ? (0.042 + Math.sin(t * 1.4 + m.phase) * 0.018 * gestEnergy)
          : (0.018 + engageWave * 0.036 * gestEnergy + listenerNod * 0.12);
        const torsoYaw = m.baseYaw + (isSpeaker
          ? Math.sin(t * 0.65 + m.phase) * 0.09
          : listenerRel * 0.22 + Math.sin(t * 0.55 + m.phase) * 0.03);
        const sinY = Math.sin(torsoYaw);
        const cosY = Math.cos(torsoYaw);

        // Torso
        convDummy.scale.set(1, 1, 1);
        convDummy.position.set(m.x, m.y + 1.08, m.z);
        convDummy.rotation.set(torsoLean, torsoYaw, swayRoll);
        setConvPart(cTorsoMesh, i, m, cl.presence);

        // Backpack (if member wears one)
        if (m.hasPack) {
          convDummy.position.set(m.x - sinY * 0.20, m.y + 1.08, m.z - cosY * 0.20);
          convDummy.rotation.set(torsoLean, torsoYaw, swayRoll);
          convDummy.scale.set(1, 1, 1);
        } else {
          convDummy.scale.set(0, 0, 0);
        }
        setConvPart(cPackMesh, i, m, cl.presence);
        convDummy.scale.set(1, 1, 1);

        // Head perched on leaning torso
        const headLeanShift = torsoLean * 0.32;
        convDummy.position.set(m.x + sinY * headLeanShift, m.y + 1.54, m.z + cosY * headLeanShift);
        convDummy.rotation.set(headPitch, m.baseYaw + headYawOff, headRoll);
        setConvPart(cHeadMesh, i, m, cl.presence);
        if (isWinter) {
          cWinterMesh.setMatrixAt(i, convDummy.matrix);
        }

        // Left Arm: speaker gestures expressively; listener rests gently
        const gestL = isSpeaker
          ? (-0.52 + Math.sin(t * m.gestureFreq * (0.85 + 0.18 * quadPace) + m.phase) * 0.34 * gestEnergy)
          : (-0.08 + Math.sin(t * 0.7 + m.phase) * 0.05 * gestEnergy);
        convDummy.position.set(m.x + cosY * shoulderOff, m.y + 1.31, m.z - sinY * shoulderOff);
        convDummy.rotation.set(gestL, torsoYaw, isSpeaker ? 0.16 : 0.06);
        setConvPart(cLeftArmMesh, i, m, cl.presence);

        // Right Arm: holds umbrella in rain, otherwise speaker gestures
        convDummy.position.set(m.x - cosY * shoulderOff, m.y + 1.31, m.z + sinY * shoulderOff);
        if (isRain) {
          convDummy.rotation.set(-1.30, torsoYaw, -0.06);
        } else if (isSpeaker) {
          const gestR = -0.58 + Math.cos(t * (m.gestureFreq * 0.88 * (0.85 + 0.18 * quadPace)) + m.phase) * 0.38 * gestEnergy;
          convDummy.rotation.set(gestR, torsoYaw, -0.18);
        } else {
          convDummy.rotation.set(-0.08 + Math.cos(t * 0.65 + m.phase) * 0.05 * gestEnergy, torsoYaw, -0.06);
        }
        setConvPart(cRightArmMesh, i, m, cl.presence);

        // Rain umbrella
        if (isRain) {
          const umbTilt = 0.16 + Math.sin(t * 1.5 + m.phase) * 0.05;
          const umbRoll = -0.04 + Math.cos(t * 1.2 + m.phase) * 0.05;
          convDummy.position.set(
            m.x - cosY * shoulderOff + sinY * 0.35,
            m.y + 1.26,
            m.z + sinY * shoulderOff + cosY * 0.35
          );
          convDummy.rotation.set(umbTilt, torsoYaw, umbRoll);
          setConvPart(cUmbrellaMesh, i, m, cl.presence);
        }
      }

      if (legsMoved) cLegMesh.instanceMatrix.needsUpdate = true;
      cTorsoMesh.instanceMatrix.needsUpdate = true;
      cHeadMesh.instanceMatrix.needsUpdate = true;
      cLeftArmMesh.instanceMatrix.needsUpdate = true;
      cRightArmMesh.instanceMatrix.needsUpdate = true;
      cPackMesh.instanceMatrix.needsUpdate = true;
      if (isWinter) cWinterMesh.instanceMatrix.needsUpdate = true;
      if (isRain) cUmbrellaMesh.instanceMatrix.needsUpdate = true;
    };

    updateConversationClusters(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateConversationClusters });
    }
    group.add(convGroup);
  }

  // 2) Terrain-conformed picnic blankets with seated students & laptops/backpacks on Arts Quad, Libe Slope & Ag Quad
  {
    const blanketSpots = [
      [6, -91, 0.35],
      [31, -151, -0.45],
      [20, -175, 0.18],
      [-150, 32, 1.48],
      [-154, 60, 1.62],
      [-148, 92, 1.38],
      [561, -75, 0.6],
    ];
    blanketSpots.forEach(([bx, bz, rot], idx) => {
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const bGeo = new THREE.PlaneGeometry(2.4, 1.9, 4, 4);
      bGeo.rotateX(-Math.PI / 2);
      const posAttr = bGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const lx = posAttr.getX(i);
        const lz = posAttr.getZ(i);
        const wx = bx + lx * cosR - lz * sinR;
        const wz = bz + lx * sinR + lz * cosR;
        posAttr.setXYZ(i, wx, getHeight(wx, wz) + 0.06, wz);
      }
      bGeo.computeVertexNormals();
      const blanket = new THREE.Mesh(bGeo, idx % 2 === 0 ? redMat : whiteMat);
      blanket.receiveShadow = true;
      group.add(blanket);

      // Contrast plaid center runner conforming to the same terrain slope
      const stripGeo = new THREE.PlaneGeometry(2.36, 0.48, 4, 2);
      stripGeo.rotateX(-Math.PI / 2);
      const sAttr = stripGeo.attributes.position;
      for (let i = 0; i < sAttr.count; i++) {
        const lx = sAttr.getX(i);
        const lz = sAttr.getZ(i);
        const wx = bx + lx * cosR - lz * sinR;
        const wz = bz + lx * sinR + lz * cosR;
        sAttr.setXYZ(i, wx, getHeight(wx, wz) + 0.075, wz);
      }
      stripGeo.computeVertexNormals();
      group.add(new THREE.Mesh(stripGeo, idx % 2 === 0 ? whiteMat : redMat));

      // Two seated students per blanket facing each other / view
      const seats = [
        [-0.58, -0.32, rot + 0.6, idx % 2 === 0 ? whiteMat : redMat],
        [0.52, 0.28, rot - 2.3, idx % 2 === 0 ? redMat : whiteMat],
      ];
      seats.forEach(([ox, oz, yaw, hMat]) => {
        const sx = bx + ox * cosR - oz * sinR;
        const sz = bz + ox * sinR + oz * cosR;
        const sy = getHeight(sx, sz) + 0.07;
        const st = new THREE.Group();
        st.position.set(sx, sy, sz);
        st.rotation.y = yaw;
        const seatedLegs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.20, 0.56), jeansMat);
        seatedLegs.position.set(0, 0.10, 0.16);
        st.add(seatedLegs);
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.54, 0.26), hMat);
        torso.position.set(0, 0.44, -0.04);
        st.add(torso);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 7, 6), skinMat);
        head.position.set(0, 0.85, -0.02);
        st.add(head);
        group.add(st);
      });

      // Small laptop + resting backpack on the blanket
      const lx = bx + 0.08 * cosR - (-0.12) * sinR;
      const lz = bz + 0.08 * sinR + (-0.12) * cosR;
      const ly = getHeight(lx, lz) + 0.08;
      const laptop = new THREE.Group();
      laptop.position.set(lx, ly, lz);
      laptop.rotation.y = rot + 0.4;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.24), ironMat);
      laptop.add(base);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.025), brushedSteelMat);
      lid.position.set(0, 0.11, -0.11);
      lid.rotation.x = -0.25;
      laptop.add(lid);
      group.add(laptop);

      const px = bx + (-0.75) * cosR - 0.52 * sinR;
      const pz = bz + (-0.75) * sinR + 0.52 * cosR;
      const py = getHeight(px, pz) + 0.16;
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.42), packMat);
      pack.position.set(px, py, pz);
      pack.rotation.y = rot + 0.9;
      group.add(pack);
    });
  }

  // Sage Chapel Ivy-Draped West Gable + Barnes Hall Tall Victorian Brick Bell Tower (matched to Ho Plaza Street View!)
  {
    const ivyMat = new THREE.MeshStandardMaterial({ color: '#2b5426', roughness: 0.94, flatShading: true });
    const sx = 32, sz = 78;
    const sy = getHeight(sx, sz);
    const ivyWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 8.8), ivyMat);
    ivyWall.position.set(sx - 12.2, sy + 2.8, sz);
    group.add(ivyWall);

    // Barnes Hall square red-brick Victorian bell tower rising above Ho Plaza
    const bx = 46, bz = 148;
    const by = getHeight(bx, bz);
    const bTower = new THREE.Group();
    bTower.position.set(bx, by + 11.5, bz);
    const brickMat = new THREE.MeshStandardMaterial({ color: '#8f3f32', roughness: 0.86 });
    const slateMat = new THREE.MeshStandardMaterial({ color: '#3b424d', roughness: 0.76 });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.5, 5.6), brickMat);
    shaft.position.y = 4.25;
    shaft.castShadow = true;
    bTower.add(shaft);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 5.2, 4), slateMat);
    roof.position.y = 11.1;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    bTower.add(roof);
    group.add(bTower);
  }

  // Schoellkopf Field Tall Steel Stadium Floodlight Towers visible above Campus Rd (matched to Street View!)
  {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#8e959c', roughness: 0.5, metalness: 0.6 });
    const lampBankMat = new THREE.MeshStandardMaterial({ color: '#eef4ff', emissive: '#dbe8ff', emissiveIntensity: 0.4 });
    [[540, 330], [524, 415], [635, 330], [635, 415]].forEach(([fx, fz]) => {
      const fy = getHeight(fx, fz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 34, 6), poleMat);
      pole.position.set(fx, fy + 17, fz);
      group.add(pole);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.6, 0.8), lampBankMat);
      bank.position.set(fx, fy + 34.5, fz);
      group.add(bank);
    });
  }

  // Tower Road Glass-Roofed Plant Science Greenhouses across from Weill Hall (matched to 253 Tower Rd Street View!)
  {
    const ghX = 595, ghZ = 62;
    const ghY = getHeight(ghX, ghZ);
    const ghGlass = new THREE.MeshStandardMaterial({ color: '#c4dce8', roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.78 });
    const alumMat = new THREE.MeshStandardMaterial({ color: '#cfd5dc', roughness: 0.4, metalness: 0.55 });
    const gh = new THREE.Group();
    gh.position.set(ghX, ghY, ghZ);
    for (let i = 0; i < 3; i++) {
      const bay = new THREE.Group();
      bay.position.set(i * 11.5, 0, 0);
      const base = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.1, 16), stoneMat);
      base.position.y = 0.55;
      bay.add(base);
      const walls = new THREE.Mesh(new THREE.BoxGeometry(10.3, 2.6, 15.8), ghGlass);
      walls.position.y = 2.4;
      bay.add(walls);
      const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 7.2, 2.6, 4), ghGlass);
      peak.position.y = 4.9;
      peak.rotation.y = Math.PI / 4;
      peak.scale.set(1.0, 1.0, 1.5);
      bay.add(peak);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 16), alumMat);
      ridge.position.y = 6.2;
      bay.add(ridge);
      gh.add(bay);
    }
    group.add(gh);
  }

  // Red Octagonal STOP Signs & Orange Cornell Road Cones at key intersections (building clear & grounded)
  const stopSpots = [
    [-218, -145, 0.4], [176, 195, Math.PI / 2], [433, 217, 0], [-80, 589, Math.PI], [255, -518, 0.2],
  ];
  stopSpots.forEach(([sx, sz, rot]) => {
    const sy = getHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = rot;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 6), ironMat);
    pole.position.y = 1.15;
    sg.add(pole);
    const oct = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 8), redMat);
    oct.rotation.x = Math.PI / 2;
    oct.position.y = 2.28;
    sg.add(oct);
    group.add(sg);
  });

  const coneMat = new THREE.MeshStandardMaterial({ color: '#ff5514', roughness: 0.65 });
  [[645, 85], [648, 86], [-28, 134], [244, 388]].forEach(([cx, cz]) => {
    const cy = getHeight(cx, cz);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.68, 8), coneMat);
    cone.position.set(cx, cy + 0.34, cz);
    group.add(cone);
  });

  // Vertical Carnelian-Red Cornell Streetlamp Banners mounted on cast-iron carriage lamps along Tower Rd & Feeney Way
  [[580, 88], [522, 99], [465, 102], [178, 40], [178, -40], [178, -110]].forEach(([bx, bz]) => {
    addStreetLamp(bx, bz, false, true);
  });
  if (streetLampBanners.length > 0) {
    const streetLampBannersGroup = new THREE.Group();
    streetLampBannersGroup.name = 'StreetLampBanners';
    streetLampBannersGroup.userData.dynamic = true;
    const lampBannerGeo = new THREE.BoxGeometry(0.56, 1.06, 0.036);
    lampBannerGeo.translate(0, -0.53, 0);
    const lampBannerMesh = new THREE.InstancedMesh(lampBannerGeo, redMat, streetLampBanners.length);
    lampBannerMesh.castShadow = true;
    lampBannerMesh.frustumCulled = false;
    lampBannerMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    streetLampBannersGroup.add(lampBannerMesh);
    group.add(streetLampBannersGroup);

    const lampBannerDummy = new THREE.Object3D();
    lampBannerDummy.rotation.order = 'YXZ';
    const updateStreetLampBanners = (elapsed, _dt, wState) => {
      const t = Number.isFinite(elapsed) ? elapsed : 0;
      for (let i = 0; i < streetLampBanners.length; i++) {
        const b = streetLampBanners[i];
        const wind = computeCampusWind(t, wState, b.x, b.z);
        const swingX = (wind.wave * 0.055 + Math.sin(t * 1.7 + b.phase) * 0.06 + Math.sin(t * 4.3 + b.phase * 1.6) * 0.022) * wind.strength;
        const twistY = (Math.sin(t * 2.1 + b.phase * 0.9) * 0.035 + Math.sin(t * 5.1 + b.phase * 1.3) * 0.015) * wind.strength;
        const swayZ = Math.sin(t * 1.2 + b.phase) * 0.015 * wind.strength;
        lampBannerDummy.position.set(b.x, b.y, b.z);
        lampBannerDummy.rotation.set(swingX, twistY, swayZ);
        lampBannerDummy.updateMatrix();
        lampBannerMesh.setMatrixAt(i, lampBannerDummy.matrix);
      }
      lampBannerMesh.instanceMatrix.needsUpdate = true;
    };
    updateStreetLampBanners(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateStreetLampBanners });
    }
  }

  // Risley Hall Brick Entrance Gate Pillars with White Limestone Caps on Wait Ave (matched to Street View!)
  {
    const brickPillarMat = new THREE.MeshStandardMaterial({ color: '#7c3e32', roughness: 0.86 });
    [[218, -608], [228, -608]].forEach(([px, pz]) => {
      const py = getHeight(px, pz);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.3, 0.85), brickPillarMat);
      pillar.position.set(px, py + 1.15, pz);
      pillar.castShadow = true;
      group.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 1.05), stoneMat);
      cap.position.set(px, py + 2.4, pz);
      group.add(cap);
    });
  }

  // Collegetown Black U-Loop Bike Racks grounded on steel base plates (road clear)
  [[-66, 618], [-66, 622], [-66, 626], [-61, 640], [-50, 638]].forEach(([rx, rz]) => {
    const ry = getHeight(rx, rz);
    const rg = new THREE.Group();
    rg.position.set(rx, ry, rz);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.22), ironMat);
    plate.position.y = -0.05;
    rg.add(plate);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 6, 12, Math.PI), ironMat);
    hoop.position.y = 0.04;
    rg.add(hoop);
    group.add(rg);
  });

  // North Campus Bowl Curved Pale Limestone Seating Wall (matched to Court-Kay-Bauer / Mews Street View!)
  {
    const cx = 610, cz = -675, radius = 38;
    for (let i = 0; i < 16; i++) {
      const a = -0.7 + (i / 16) * 1.6;
      const wx = cx + Math.cos(a) * radius;
      const wz = cz + Math.sin(a) * radius;
      const wy = getHeight(wx, wz);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 4.1), stoneMat);
      seg.position.set(wx, wy + 0.36, wz);
      seg.rotation.y = -a;
      seg.castShadow = true;
      group.add(seg);
    }
  }

  // Deep Burgundy Flowering Ornamental Shrubs along Tower Rd & North Campus (matched to Tower Rd Street View!)
  const plumMat = new THREE.MeshStandardMaterial({ color: '#5c2432', roughness: 0.9, flatShading: true });
  [[950, 80], [935, 80], [920, 80], [620, -640], [590, -630], [-36, 158]].forEach(([px, pz]) => {
    const py = getHeight(px, pz);
    const bush = new THREE.Mesh(shrubGeo, plumMat);
    bush.scale.set(1.6, 1.0, 1.5);
    bush.position.set(px, py + 0.45, pz);
    bush.castShadow = true;
    group.add(bush);
  });

  // Physical Sciences Building Courtyard Raised Limestone Planters & Japanese Maples (matched to Street View!)
  [[198, -184], [198, -198], [198, -191]].forEach(([px, pz]) => {
    const py = getHeight(px, pz);
    const planter = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.85, 4.4), stoneMat);
    planter.position.set(px, py + 0.42, pz);
    planter.castShadow = true;
    group.add(planter);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.6, 5), trunkMat);
    trunk.position.set(px, py + 1.5, pz);
    group.add(trunk);
    const maple = new THREE.Mesh(shrubGeo, plumMat);
    maple.scale.set(1.7, 1.35, 1.7);
    maple.position.set(px, py + 2.5, pz);
    maple.castShadow = true;
    group.add(maple);
  });

  // Collegetown Side-Street Wooden Utility Poles along Dryden Rd & Oak Ave (matched to 117 Oak Ave Street View!)
  const poleWoodMat = new THREE.MeshStandardMaterial({ color: '#6b5e50', roughness: 0.94 });
  [[-52, 622], [-12, 622], [18, 616], [48, 608], [78, 605]].forEach(([ux, uz]) => {
    const uy = getHeight(ux, uz);
    const upole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 9.5, 6), poleWoodMat);
    upole.position.set(ux, uy + 4.75, uz);
    upole.castShadow = true;
    group.add(upole);
    const xarm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.14), poleWoodMat);
    xarm.position.set(ux, uy + 8.9, uz);
    group.add(xarm);
  });

  // Shared additive volumetric headlight beam cones for 4 TCAT buses (0..7) & 8 cyclists (8..15) (0 dynamic lights)
  const headConeGroup = new THREE.Group();
  headConeGroup.name = 'VehicleHeadlightCones';
  headConeGroup.userData.dynamic = true;
  const headConeGeo = new THREE.ConeGeometry(1.0, 1.0, 10, 1, true);
  headConeGeo.translate(0, -0.5, 0);
  headConeGeo.rotateX(-Math.PI / 2); // apex at (0,0,0), expands along +Z to z=1
  {
    const posAttr = headConeGeo.attributes.position;
    const cols = new Float32Array(posAttr.count * 3);
    for (let i = 0; i < posAttr.count; i++) {
      const z = Math.max(0, Math.min(1, posAttr.getZ(i)));
      const fade = (1 - z) * (1 - z);
      cols[i * 3] = 1.0 * fade;
      cols[i * 3 + 1] = 0.94 * fade;
      cols[i * 3 + 2] = 0.78 * fade;
    }
    headConeGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  }
  const headConeMat = new THREE.MeshBasicMaterial({
    color: '#fff6dc',
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const headConeMesh = new THREE.InstancedMesh(headConeGeo, headConeMat, 16);
  headConeMesh.frustumCulled = false;
  headConeMesh.castShadow = false;
  headConeMesh.receiveShadow = false;
  headConeMesh.visible = false;
  headConeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  headConeGroup.add(headConeMesh);
  group.add(headConeGroup);

  // =========================================================================
  // Animated TCAT Route 30 / 81 Gillig Buses on Feeney Way -> Campus Rd -> Garden Ave -> Tower Rd Loop
  // =========================================================================
  {
    const BUS_LOOP = [
      [151, 47], [152, 58], [154, 104], [155, 121], [159, 229], [162, 304],
      [163, 315], [171, 314], [212, 311], [240, 309], [248, 309], [256, 308],
      [319, 306], [384, 305], [393, 305], [394, 300], [394, 278], [395, 273],
      [395, 270], [396, 262], [395, 212], [396, 193], [396, 172], [396, 54],
      [397, 44], [387, 44], [232, 47], [161, 48],
    ];

    const nPts = BUS_LOOP.length;
    const segs = [];
    let totalLen = 0;
    for (let i = 0; i < nPts; i++) {
      const [x0, z0] = BUS_LOOP[i];
      const [x1, z1] = BUS_LOOP[(i + 1) % nPts];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      segs.push({ x0, z0, dx, dz, ux: dx / len, uz: dz / len, len, start: totalLen });
      totalLen += len;
    }

    const sampleCount = Math.max(1, Math.round(totalLen / 2.0));
    const sx = new Float32Array(sampleCount);
    const sy = new Float32Array(sampleCount);
    const sz = new Float32Array(sampleCount);
    for (let k = 0; k < sampleCount; k++) {
      const d = (k / sampleCount) * totalLen;
      let seg = segs[segs.length - 1];
      for (let s = 0; s < segs.length; s++) {
        if (d < segs[s].start + segs[s].len) {
          seg = segs[s];
          break;
        }
      }
      const localD = d - seg.start;
      const x = seg.x0 + seg.ux * localD;
      const z = seg.z0 + seg.uz * localD;
      const nx = -seg.uz * 4.0;
      const nz = seg.ux * 4.0;
      const roadY = Math.max(
        getHeight(x, z),
        getHeight(x - nx, z - nz),
        getHeight(x + nx, z + nz)
      ) + 0.28 + 0.04;
      sx[k] = x;
      sy[k] = roadY;
      sz[k] = z;
    }

    const sample = (d, out) => {
      let w = d % totalLen;
      if (w < 0) w += totalLen;
      const f = (w / totalLen) * sampleCount;
      const i0 = Math.floor(f) % sampleCount;
      const i1 = (i0 + 1) % sampleCount;
      const frac = f - Math.floor(f);
      out.x = sx[i0] + (sx[i1] - sx[i0]) * frac;
      out.y = sy[i0] + (sy[i1] - sy[i0]) * frac;
      out.z = sz[i0] + (sz[i1] - sz[i0]) * frac;
    };

    const projectStop = (px, pz) => {
      let bestK = 0;
      let bestDist2 = Infinity;
      for (let k = 0; k < sampleCount; k++) {
        const dx = sx[k] - px;
        const dz = sz[k] - pz;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDist2) {
          bestDist2 = d2;
          bestK = k;
        }
      }
      return (bestK / sampleCount) * totalLen;
    };

    const busStops = [
      { name: 'Sage Hall / Feeney Way', x: 153.5, z: 92, dwell: 5.2 },
      { name: 'Statler Hall / East Ave', x: 157.7, z: 195, dwell: 6.4 },
      { name: 'Gates / Collegetown Approach', x: 192, z: 312.6, dwell: 6.0 },
      { name: 'Tower Rd / Ag Quad Transfer', x: 285, z: 46, dwell: 4.8 },
    ];
    const stopArcs = busStops.map((st) => projectStop(st.x, st.z));

    // Smoothstep-in-time braking curve re-indexed by distance: approachCurve[remaining / APPROACH_DIST] = speed fraction
    const APPROACH_DIST = 26;
    const APPROACH_STEPS = 128;
    const approachCurve = new Float32Array(APPROACH_STEPS + 1);
    for (let k = 0; k <= APPROACH_STEPS; k++) {
      let lo = 0;
      let hi = 1;
      for (let it = 0; it < 24; it++) {
        const m = (lo + hi) * 0.5;
        const remaining = 1 - 2 * (m - m * m * m + 0.5 * m * m * m * m);
        if (remaining > k / APPROACH_STEPS) lo = m;
        else hi = m;
      }
      approachCurve[k] = 1 - lo * lo * (3 - 2 * lo);
    }
    const approachFraction = (dist) => {
      const f = Math.max(0, Math.min(1, dist / APPROACH_DIST)) * APPROACH_STEPS;
      const k = Math.min(APPROACH_STEPS - 1, Math.floor(f));
      return approachCurve[k] + (approachCurve[k + 1] - approachCurve[k]) * (f - k);
    };
    const KNEEL_ROLL = 0.028; // positive roll lowers the bus's right (curb) side

    // Precompute campus crosswalk proximity arcs along the TCAT bus loop (zero per-frame allocs)
    const busCrosswalks = [];
    for (let cIdx = 0; cIdx < crosswalks.length; cIdx++) {
      const [cx, cz] = crosswalks[cIdx];
      let bestK = 0;
      let bestDist2 = Infinity;
      for (let k = 0; k < sampleCount; k++) {
        const dx = sx[k] - cx;
        const dz = sz[k] - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDist2) {
          bestDist2 = d2;
          bestK = k;
        }
      }
      if (bestDist2 <= 256) { // within 16 m of bus centerline
        busCrosswalks.push({ arc: (bestK / sampleCount) * totalLen, x: cx, z: cz });
      }
    }

    const makeLiveryTexture = () => {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 160;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 1024, 0);
      grad.addColorStop(0, '#14559e');
      grad.addColorStop(1, '#3d8fd6');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 160);

      // Lighter blue sweeping wave
      g.fillStyle = 'rgba(180, 224, 255, 0.28)';
      g.beginPath();
      g.moveTo(0, 118);
      g.bezierCurveTo(260, 44, 580, 152, 1024, 66);
      g.lineTo(1024, 160);
      g.lineTo(0, 160);
      g.closePath();
      g.fill();

      // White accent stripe
      g.fillStyle = '#ffffff';
      g.fillRect(0, 142, 1024, 8);

      // Large white cat silhouette (ellipse body, head, two triangle ears, curled tail)
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(270, 96, 54, 30, -0.1, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(328, 70, 24, 0, Math.PI * 2);
      g.fill();
      // Left & right triangle ears
      g.beginPath();
      g.moveTo(312, 54);
      g.lineTo(318, 28);
      g.lineTo(330, 50);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(332, 50);
      g.lineTo(344, 28);
      g.lineTo(348, 56);
      g.closePath();
      g.fill();
      // Curled tail
      g.strokeStyle = '#ffffff';
      g.lineWidth = 10;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(218, 92);
      g.bezierCurveTo(176, 86, 174, 38, 208, 42);
      g.stroke();

      // Bold white TCAT wordmark
      g.fillStyle = '#ffffff';
      g.font = 'bold 92px sans-serif';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText('TCAT', 400, 82);
      g.font = '600 22px sans-serif';
      g.fillStyle = 'rgba(255,255,255,0.88)';
      g.fillText('TOMPKINS CONSOLIDATED AREA TRANSIT', 655, 84);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const makeHeadsignTexture = (label) => {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 80;
      const g = c.getContext('2d');
      g.fillStyle = '#08090c';
      g.fillRect(0, 0, 512, 80);
      g.fillStyle = '#ffb000';
      g.font = 'bold 34px "JetBrains Mono", monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, 256, 42);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const makeBusInteriorWindowTexture = () => {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 128;
      const g = c.getContext('2d');
      if (!g) return null;

      // Dark outer window seal frame
      g.fillStyle = '#040507';
      g.fillRect(0, 0, 512, 128);

      // 5 framed Gillig passenger window bays
      const bayCount = 5;
      const padX = 8;
      const mullionW = 9;
      const bayW = (512 - padX * 2 - mullionW * (bayCount - 1)) / bayCount;
      const winTop = 10;
      const winH = 108;

      for (let b = 0; b < bayCount; b++) {
        const bx = padX + b * (bayW + mullionW);

        // Soft golden-amber interior gradient from ceiling light down to seat backs
        const grad = g.createLinearGradient(0, winTop, 0, winTop + winH);
        grad.addColorStop(0.0, '#fff4d4');
        grad.addColorStop(0.14, '#ffd98a');
        grad.addColorStop(0.52, '#e69b3c');
        grad.addColorStop(0.84, '#8d4c18');
        grad.addColorStop(1.0, '#2a1508');
        g.fillStyle = grad;
        g.fillRect(bx, winTop, bayW, winH);

        // Warm-white overhead fluorescent ceiling light strip
        g.fillStyle = '#fff9e6';
        g.fillRect(bx + 3, winTop + 3, bayW - 6, 9);
        g.fillStyle = 'rgba(255, 240, 195, 0.55)';
        g.fillRect(bx + 2, winTop + 12, bayW - 4, 6);

        // Vertical stainless stanchion pole
        g.fillStyle = 'rgba(35, 22, 12, 0.55)';
        g.fillRect(bx + bayW * 0.48, winTop + 10, 3, winH - 10);

        // Subtle seat backs along lower sill
        g.fillStyle = 'rgba(28, 16, 8, 0.72)';
        g.fillRect(bx + 6, winTop + winH - 28, 22, 28);
        g.fillRect(bx + bayW - 28, winTop + winH - 28, 22, 28);

        // Subtle seated-passenger silhouettes (heads + shoulders) in select bays
        if (b === 0 || b === 2 || b === 3 || b === 4) {
          const px = b % 2 === 0 ? bx + bayW * 0.30 : bx + bayW * 0.68;
          const headY = winTop + winH - 42;
          g.fillStyle = 'rgba(24, 14, 7, 0.78)';
          g.beginPath();
          g.arc(px, headY, 9, 0, Math.PI * 2);
          g.fill();
          g.fillRect(px - 14, headY + 9, 28, 33);
        }
        if (b === 1 || b === 3) {
          const px2 = bx + bayW * 0.28;
          const headY2 = winTop + winH - 38;
          g.fillStyle = 'rgba(26, 15, 8, 0.68)';
          g.beginPath();
          g.arc(px2, headY2, 8.5, 0, Math.PI * 2);
          g.fill();
          g.fillRect(px2 - 13, headY2 + 8, 26, 30);
        }

        // Subtle upper window transom bar
        g.fillStyle = 'rgba(18, 22, 28, 0.55)';
        g.fillRect(bx, winTop + 26, bayW, 3);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const busGroup = new THREE.Group();
    busGroup.name = 'TcatBuses';
    busGroup.userData.dynamic = true;

    const BUS_COUNT = 4;

    const bodyGeo = new THREE.BoxGeometry(2.55, 2.7, 12.2);
    bodyGeo.translate(0, 1.8, 0);
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#1f5fa8', roughness: 0.45, metalness: 0.25 });

    const roofMain = new THREE.BoxGeometry(2.45, 0.22, 11.6);
    roofMain.translate(0, 3.26, 0);
    const hvacPod = new THREE.BoxGeometry(1.9, 0.32, 3.2);
    hvacPod.translate(0, 3.5, -2.0);
    const roofGeo = mergeGeometries([roofMain, hvacPod]);
    roofMain.dispose();
    hvacPod.dispose();
    const roofMat = new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.52, metalness: 0.1 });

    const glassGeo = new THREE.BoxGeometry(2.59, 0.95, 12.24);
    glassGeo.translate(0, 2.15, 0);
    const busGlassMat = new THREE.MeshStandardMaterial({ color: '#1a2430', roughness: 0.12, metalness: 0.6 });

    // Warm dusk/night emissive passenger-window interior glow (1 InstancedMesh, 0 PointLights)
    const cabinR = new THREE.PlaneGeometry(10.6, 0.86);
    cabinR.rotateY(Math.PI / 2);
    cabinR.translate(1.302, 2.15, 0);
    const cabinL = new THREE.PlaneGeometry(10.6, 0.86);
    cabinL.rotateY(-Math.PI / 2);
    cabinL.translate(-1.302, 2.15, 0);
    const cabinRear = new THREE.PlaneGeometry(1.95, 0.72);
    cabinRear.rotateY(Math.PI);
    cabinRear.translate(0, 2.18, -6.128);
    const busCabinGeo = mergeGeometries([cabinR, cabinL, cabinRear]);
    cabinR.dispose();
    cabinL.dispose();
    cabinRear.dispose();
    const busCabinTex = makeBusInteriorWindowTexture();
    const busCabinMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: busCabinTex || undefined,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const liveryR = new THREE.PlaneGeometry(11.4, 1.3);
    liveryR.rotateY(Math.PI / 2);
    liveryR.translate(1.285, 1.05, 0);
    const liveryL = new THREE.PlaneGeometry(11.4, 1.3);
    liveryL.rotateY(-Math.PI / 2);
    liveryL.translate(-1.285, 1.05, 0);
    const liveryGeo = mergeGeometries([liveryR, liveryL]);
    liveryR.dispose();
    liveryL.dispose();
    const liveryTex = makeLiveryTexture();
    const liveryMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: liveryTex || undefined,
      roughness: 0.45,
      metalness: 0.15,
    });

    const bumperF = new THREE.BoxGeometry(2.6, 0.35, 0.25);
    bumperF.translate(0, 0.55, 6.15);
    const bumperB = new THREE.BoxGeometry(2.6, 0.35, 0.25);
    bumperB.translate(0, 0.55, -6.15);
    const bumperGeo = mergeGeometries([bumperF, bumperB]);
    bumperF.dispose();
    bumperB.dispose();
    const bumperMat = new THREE.MeshStandardMaterial({ color: '#15181d', roughness: 0.68, metalness: 0.22 });

    // Single spinning bus wheel (wheelR = 0.5, width = 0.32) with vertex-colored dark tire + silver hubcap & spoke/lug detail
    const BUS_WHEEL_R = 0.5;
    const BUS_WHEEL_OFFSETS = [
      [1.15, BUS_WHEEL_R, 3.6], [-1.15, BUS_WHEEL_R, 3.6],
      [1.15, BUS_WHEEL_R, -3.5], [-1.15, BUS_WHEEL_R, -3.5],
    ];
    const prepWheelPart = (raw, hex) => {
      const g = raw.index ? raw.toNonIndexed() : raw;
      if (g !== raw) raw.dispose();
      if (g.attributes.uv) g.deleteAttribute('uv');
      g.computeVertexNormals();
      const pos = g.attributes.position;
      const arr = new Float32Array(pos.count * 3);
      const col = new THREE.Color(hex);
      for (let k = 0; k < pos.count; k++) col.toArray(arr, k * 3);
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      return g;
    };
    const tireCyl = new THREE.CylinderGeometry(BUS_WHEEL_R, BUS_WHEEL_R, 0.32, 14);
    tireCyl.rotateZ(Math.PI / 2);
    const rimCyl = new THREE.CylinderGeometry(0.28, 0.28, 0.34, 12);
    rimCyl.rotateZ(Math.PI / 2);
    const hubCapCyl = new THREE.CylinderGeometry(0.11, 0.11, 0.365, 8);
    hubCapCyl.rotateZ(Math.PI / 2);
    const spokeV = new THREE.BoxGeometry(0.355, 0.44, 0.055);
    const spokeH = new THREE.BoxGeometry(0.355, 0.055, 0.44);
    const wheelSubParts = [
      prepWheelPart(tireCyl, '#14171d'),
      prepWheelPart(rimCyl, '#9ca6b3'),
      prepWheelPart(hubCapCyl, '#47505c'),
      prepWheelPart(spokeV, '#d5dce5'),
      prepWheelPart(spokeH, '#d5dce5'),
    ];
    const wheelGeo = mergeGeometries(wheelSubParts, false);
    wheelSubParts.forEach((wg) => wg.dispose());
    const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.25 });

    const hlL = new THREE.BoxGeometry(0.42, 0.18, 0.05);
    hlL.translate(-0.85, 0.95, 6.11);
    const hlR = new THREE.BoxGeometry(0.42, 0.18, 0.05);
    hlR.translate(0.85, 0.95, 6.11);
    const headlightGeo = mergeGeometries([hlL, hlR]);
    hlL.dispose();
    hlR.dispose();
    const headlightMat = new THREE.MeshStandardMaterial({
      color: '#fff6dc',
      emissive: new THREE.Color('#ffe8b8'),
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });

    const tlL = new THREE.BoxGeometry(0.42, 0.18, 0.05);
    tlL.translate(-0.95, 1.0, -6.11);
    const tlR = new THREE.BoxGeometry(0.42, 0.18, 0.05);
    tlR.translate(0.95, 1.0, -6.11);
    const taillightGeo = mergeGeometries([tlL, tlR]);
    tlL.dispose();
    tlR.dispose();
    const taillightMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });

    // High-mount rear center brake-light bar (CHMSL)
    const chmslGeo = new THREE.BoxGeometry(0.92, 0.11, 0.05);
    chmslGeo.translate(0, 3.08, -6.115);
    const chmslMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });

    // Paired front+rear amber turn signals: -X is right (curb-side), +X is left (street-side)
    const trF = new THREE.BoxGeometry(0.24, 0.14, 0.06);
    trF.translate(-1.14, 0.96, 6.115);
    const trR = new THREE.BoxGeometry(0.24, 0.16, 0.06);
    trR.translate(-1.14, 1.24, -6.115);
    const turnRightGeo = mergeGeometries([trF, trR]);
    trF.dispose();
    trR.dispose();

    const tlF = new THREE.BoxGeometry(0.24, 0.14, 0.06);
    tlF.translate(1.14, 0.96, 6.115);
    const tlRear = new THREE.BoxGeometry(0.24, 0.16, 0.06);
    tlRear.translate(1.14, 1.24, -6.115);
    const turnLeftGeo = mergeGeometries([tlF, tlRear]);
    tlF.dispose();
    tlRear.dispose();

    const turnSignalMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });

    const headsignGeo = new THREE.PlaneGeometry(1.9, 0.3);
    headsignGeo.translate(0, 2.92, 6.125);
    const headsign30Tex = makeHeadsignTexture('30 SHOPS @ ITHACA MALL');
    const headsign81Tex = makeHeadsignTexture('81 CORNELL CAMPUS');
    const headsign30Mat = new THREE.MeshStandardMaterial({
      color: '#111111',
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: headsign30Tex || undefined,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    });
    const headsign81Mat = new THREE.MeshStandardMaterial({
      color: '#111111',
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: headsign81Tex || undefined,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    });

    const taillightMesh = new THREE.InstancedMesh(taillightGeo, taillightMat, BUS_COUNT);
    const chmslMesh = new THREE.InstancedMesh(chmslGeo, chmslMat, BUS_COUNT);
    const turnRightMesh = new THREE.InstancedMesh(turnRightGeo, turnSignalMat, BUS_COUNT);
    const turnLeftMesh = new THREE.InstancedMesh(turnLeftGeo, turnSignalMat, BUS_COUNT);
    const busCabinMesh = new THREE.InstancedMesh(busCabinGeo, busCabinMat, BUS_COUNT);
    busCabinMesh.name = 'TcatBusCabinWindows';
    busCabinMesh.visible = false;
    const busPartMeshes = [
      new THREE.InstancedMesh(bodyGeo, bodyMat, BUS_COUNT),
      new THREE.InstancedMesh(roofGeo, roofMat, BUS_COUNT),
      new THREE.InstancedMesh(glassGeo, busGlassMat, BUS_COUNT),
      busCabinMesh,
      new THREE.InstancedMesh(liveryGeo, liveryMat, BUS_COUNT),
      new THREE.InstancedMesh(bumperGeo, bumperMat, BUS_COUNT),
      new THREE.InstancedMesh(headlightGeo, headlightMat, BUS_COUNT),
      taillightMesh,
      chmslMesh,
      turnRightMesh,
      turnLeftMesh,
    ];
    const busWheelMesh = new THREE.InstancedMesh(wheelGeo, wheelMat, BUS_COUNT * 4);
    const headsign30Mesh = new THREE.InstancedMesh(headsignGeo, headsign30Mat, 2);
    const headsign81Mesh = new THREE.InstancedMesh(headsignGeo, headsign81Mat, 2);

    [...busPartMeshes, busWheelMesh, headsign30Mesh, headsign81Mesh].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      busGroup.add(m);
    });

    const busCwCount = busCrosswalks.length;
    const buses = [
      { d: 0, dir: 1, dwell: 0, servedStop: -1, speed: 6.5, accel: 0, departEase: 1, curbOffset: 0, yaw: 0, pitch: 0, roll: 0, yawInit: false, kneel: 0, brakeDip: 0, brakeGlow: 0, cabinBoost: 0, wheelSpin: 0, suspY: 0, suspVel: 0, suspPitch: 0, suspPitchVel: 0, prevTargetPitch: 0, yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(busCwCount) },
      { d: totalLen * 0.25, dir: -1, dwell: 0, servedStop: -1, speed: 6.5, accel: 0, departEase: 1, curbOffset: 0, yaw: 0, pitch: 0, roll: 0, yawInit: false, kneel: 0, brakeDip: 0, brakeGlow: 0, cabinBoost: 0, wheelSpin: 0, suspY: 0, suspVel: 0, suspPitch: 0, suspPitchVel: 0, prevTargetPitch: 0, yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(busCwCount) },
      { d: totalLen * 0.5, dir: 1, dwell: 0, servedStop: -1, speed: 6.5, accel: 0, departEase: 1, curbOffset: 0, yaw: 0, pitch: 0, roll: 0, yawInit: false, kneel: 0, brakeDip: 0, brakeGlow: 0, cabinBoost: 0, wheelSpin: 0, suspY: 0, suspVel: 0, suspPitch: 0, suspPitchVel: 0, prevTargetPitch: 0, yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(busCwCount) },
      { d: totalLen * 0.75, dir: -1, dwell: 0, servedStop: -1, speed: 6.5, accel: 0, departEase: 1, curbOffset: 0, yaw: 0, pitch: 0, roll: 0, yawInit: false, kneel: 0, brakeDip: 0, brakeGlow: 0, cabinBoost: 0, wheelSpin: 0, suspY: 0, suspVel: 0, suspPitch: 0, suspPitchVel: 0, prevTargetPitch: 0, yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(busCwCount) },
    ];

    // Live telemetry read by AudioEngine; objects are mutated in place every frame
    const busTelemetry = buses.map(() => ({
      x: 0, y: 0, z: 0, speed: 0, braking: false, dwelling: false, justStopped: false,
    }));
    globalThis.__CORNELL_BUSES__ = busTelemetry;

    const ptA = { x: 0, y: 0, z: 0 };
    const ptB = { x: 0, y: 0, z: 0 };
    const ptAheadA = { x: 0, y: 0, z: 0 };
    const ptAheadB = { x: 0, y: 0, z: 0 };
    const busDummy = new THREE.Object3D();
    busDummy.rotation.order = 'YXZ';
    const busChassisDummy = new THREE.Object3D();
    busChassisDummy.rotation.order = 'YXZ';
    const busWheelObj = new THREE.Object3D();
    const busWheelMat = new THREE.Matrix4();
    const busConeObj = new THREE.Object3D();
    const busConeMat = new THREE.Matrix4();
    const tailColor = new THREE.Color();
    const cabinColor = new THREE.Color();

    const updateBuses = (_elapsed, dt, state) => {
      const stepDt = Math.min(dt || 0, 0.1);
      const weather = state && state.weather ? String(state.weather).toLowerCase() : '';
      const isRain = weather.includes('rain') || weather.includes('storm');
      const isWinter = weather.includes('winter') || weather.includes('snow')
        || (state && state.season ? String(state.season).toLowerCase() === 'winter' : false);
      const preset = state && state.timePreset
        ? String(state.timePreset).toLowerCase()
        : (state && state.isNight ? 'night' : 'sunset');
      const cruiseSpeed = isRain ? 8.5 * 0.8 : 8.5;
      const cornerFloor = Math.min(cruiseSpeed, 4.8);
      const yawAlpha = stepDt > 0 ? (1 - Math.exp(-5.5 * stepDt)) : 1;
      const pitchAlpha = stepDt > 0 ? (1 - Math.exp(-6.0 * stepDt)) : 1;
      const rollAlpha = stepDt > 0 ? (1 - Math.exp(-5.0 * stepDt)) : 1;
      const dipAlpha = stepDt > 0 ? (1 - Math.exp(-5.5 * stepDt)) : 1;
      const brakeAlpha = stepDt > 0 ? (1 - Math.exp(-10.0 * stepDt)) : 1;
      const kneelAlpha = 1 - Math.exp(-3.2 * stepDt);
      const cabinBoostAlpha = stepDt > 0 ? (1 - Math.exp(-4.5 * stepDt)) : 1;

      // Smoothly ramp shared emissive headlight cone opacity (0 in clear day, soft at sunset/rain, crisp at night)
      const coneTarget = preset === 'night'
        ? (isRain ? 0.28 : 0.24)
        : (preset === 'day' ? (isRain ? 0.11 : 0) : (isRain ? 0.16 : 0.13));
      const coneAlpha = stepDt > 0 ? Math.min(1, stepDt * 3.0) : 1;
      headConeMat.opacity += (coneTarget - headConeMat.opacity) * coneAlpha;
      headConeMesh.visible = headConeMat.opacity >= 0.01;
      const updateCones = headConeMesh.visible || stepDt === 0;

      // Smoothly ramp passenger-window interior glow (0 in clear day, warm amber in dusk/night/rain/winter)
      const weatherCabinBoost = isRain ? 0.34 : (isWinter ? 0.22 : 0);
      let cabinTarget;
      if (state && Number.isFinite(state.timeHours)) {
        const h = ((state.timeHours % 24) + 24) % 24;
        const duskNight = h < 12 ? (1 - smooth01(5.2, 8.2, h)) : smooth01(16.2, 19.8, h);
        cabinTarget = Math.min(0.90, duskNight * 0.86 + (1 - duskNight) * weatherCabinBoost);
      } else {
        cabinTarget = preset === 'night'
          ? 0.86
          : (preset === 'day' ? weatherCabinBoost : Math.max(0.54, weatherCabinBoost + 0.32));
      }
      busCabinMat.opacity += (cabinTarget - busCabinMat.opacity) * coneAlpha;
      busCabinMesh.visible = busCabinMat.opacity >= 0.008;
      const tlDayBase = preset === 'night' ? 0.42 : (preset === 'day' ? 0.26 : 0.34);
      const busElapsed = Number.isFinite(_elapsed) ? _elapsed : 0;

      for (let i = 0; i < BUS_COUNT; i++) {
        const b = buses[i];

        // Clear served stop once bus has traveled at least 3.5 m past it
        if (b.servedStop >= 0) {
          let past = (b.d - stopArcs[b.servedStop]) * b.dir;
          past = ((past % totalLen) + totalLen) % totalLen;
          if (past >= 3.5 && past < totalLen * 0.5) {
            b.servedStop = -1;
          }
        }

        // Curvature-aware corner speed moderation via ~7 m lookahead chord
        sample(b.d - 3.0 * b.dir, ptA);
        sample(b.d + 3.0 * b.dir, ptB);
        const curDx = ptB.x - ptA.x;
        const curDz = ptB.z - ptA.z;
        const curHoriz = Math.hypot(curDx, curDz) || 1;
        const curUx = curDx / curHoriz;
        const curUz = curDz / curHoriz;

        sample(b.d + 4.0 * b.dir, ptAheadA);
        sample(b.d + 10.0 * b.dir, ptAheadB);
        const ahDx = ptAheadB.x - ptAheadA.x;
        const ahDz = ptAheadB.z - ptAheadA.z;
        const ahHoriz = Math.hypot(ahDx, ahDz) || 1;
        const dot = Math.max(-1, Math.min(1, curUx * (ahDx / ahHoriz) + curUz * (ahDz / ahHoriz)));
        const turnFrac = Math.min(1, (1 - dot) / 0.5);
        const cornerCap = cruiseSpeed - (cruiseSpeed - cornerFloor) * turnFrac;

        let targetSpeed = cornerCap;
        let stopApproachDist = totalLen;
        if (b.dwell > 0) {
          if (b.speed === 0) b.dwell = Math.max(0, b.dwell - stepDt);
          targetSpeed = 0;
        } else {
          let minAhead = totalLen;
          let nearestStop = -1;
          for (let s = 0; s < stopArcs.length; s++) {
            if (s === b.servedStop) continue;
            let ahead = (stopArcs[s] - b.d) * b.dir;
            ahead = ((ahead % totalLen) + totalLen) % totalLen;
            if (ahead < minAhead) {
              minAhead = ahead;
              nearestStop = s;
            }
          }
          stopApproachDist = minAhead;
          if (minAhead < 0.35 && nearestStop >= 0) {
            b.dwell = busStops[nearestStop].dwell;
            b.servedStop = nearestStop;
            targetSpeed = 0;
          } else {
            targetSpeed = Math.min(cornerCap, cruiseSpeed * approachFraction(minAhead));
          }
        }

        // Smooth crosswalk yielding with anti-deadlock max timer (3.5s) & per-crosswalk cooldown (6s)
        for (let c = 0; c < busCwCount; c++) {
          if (b.cwCooldowns[c] > 0) b.cwCooldowns[c] = Math.max(0, b.cwCooldowns[c] - stepDt);
        }
        if (b.dwell === 0 && busCwCount > 0) {
          if (b.yieldCw >= 0) {
            const cw = busCrosswalks[b.yieldCw];
            let ahead = (cw.arc - b.d) * b.dir;
            ahead = ((ahead % totalLen) + totalLen) % totalLen;
            const occupied = isCrosswalkOccupied(cw.x, cw.z);
            b.yieldTimer += stepDt;
            if (b.yieldTimer >= 3.5 || ahead < 2.0 || ahead > 20.0) {
              b.cwCooldowns[b.yieldCw] = 6.0;
              b.yieldCw = -1;
              b.yieldTimer = 0;
              b.yieldHold = 0;
            } else if (!occupied) {
              b.yieldHold -= stepDt;
              if (b.yieldHold <= 0) {
                b.cwCooldowns[b.yieldCw] = 6.0;
                b.yieldCw = -1;
                b.yieldTimer = 0;
              } else {
                const yieldSpeed = Math.sqrt(2 * 2.2 * Math.max(0, ahead - 5.2));
                targetSpeed = Math.min(targetSpeed, yieldSpeed);
              }
            } else {
              b.yieldHold = 0.45;
              const yieldSpeed = Math.sqrt(2 * 2.2 * Math.max(0, ahead - 5.2));
              targetSpeed = Math.min(targetSpeed, yieldSpeed);
            }
          } else {
            for (let c = 0; c < busCwCount; c++) {
              if (b.cwCooldowns[c] > 0) continue;
              const cw = busCrosswalks[c];
              let ahead = (cw.arc - b.d) * b.dir;
              ahead = ((ahead % totalLen) + totalLen) % totalLen;
              if (ahead >= 5.2 && ahead <= 16.0 && isCrosswalkOccupied(cw.x, cw.z)) {
                b.yieldCw = c;
                b.yieldTimer = 0;
                b.yieldHold = 0.45;
                const yieldSpeed = Math.sqrt(2 * 2.2 * Math.max(0, ahead - 5.2));
                targetSpeed = Math.min(targetSpeed, yieldSpeed);
                break;
              }
            }
          }
        }

        // Zero-GC same-direction headway spacing so paired CW/CCW buses never bunch after dwells or yields
        let headwayHolding = false;
        if (b.dwell === 0) {
          let minAheadGap = totalLen;
          for (let j = 0; j < BUS_COUNT; j++) {
            if (j === i || buses[j].dir !== b.dir) continue;
            let gap = (buses[j].d - b.d) * b.dir;
            gap = ((gap % totalLen) + totalLen) % totalLen;
            if (gap < minAheadGap) minAheadGap = gap;
          }
          if (minAheadGap < 110) {
            const tHeadway = Math.max(0, Math.min(1, (minAheadGap - 22) / (110 - 22)));
            const smoothHeadway = tHeadway * tHeadway * (3 - 2 * tHeadway);
            const headwayCap = cruiseSpeed * smoothHeadway;
            if (headwayCap < targetSpeed) {
              targetSpeed = headwayCap;
              if (minAheadGap <= 22) headwayHolding = true;
            }
          }
        }

        // Hold launch until kneel has recovered before pulling out from a stop
        const kneelRecovering = b.dwell === 0 && b.kneel > KNEEL_ROLL * 0.12;
        if (b.dwell > 0 || kneelRecovering) {
          b.departEase = 0;
          if (kneelRecovering) targetSpeed = 0;
        } else if (stepDt > 0 && b.departEase < 1) {
          b.departEase = Math.min(1, b.departEase + stepDt / 2.2);
        }

        const prevSpeed = b.speed;
        if (stepDt > 0) {
          const launchEnv = b.departEase * b.departEase * (3 - 2 * b.departEase);
          const maxAccel = 0.35 + 1.85 * launchEnv;
          const isStopBraking = b.dwell > 0 || stopApproachDist < 26;
          const featherT = Math.max(0, Math.min(1, b.speed / 2.2));
          const featherCurve = featherT * featherT * (3 - 2 * featherT);
          const maxDecel = isStopBraking ? (0.48 + 1.82 * featherCurve) : 2.4;

          const speedErr = targetSpeed - b.speed;
          const rawDesiredAccel = speedErr / Math.max(stepDt, 0.18);
          const clampedDesired = speedErr >= 0
            ? Math.min(maxAccel, rawDesiredAccel)
            : Math.max(-maxDecel, rawDesiredAccel);
          const maxJerk = clampedDesired < b.accel ? 4.2 : 3.6;
          const accelStep = Math.max(-maxJerk * stepDt, Math.min(maxJerk * stepDt, clampedDesired - b.accel));
          b.accel += accelStep;
          b.speed = Math.max(0, b.speed + b.accel * stepDt);

          if ((b.dwell > 0 || kneelRecovering || headwayHolding || (b.yieldCw >= 0 && targetSpeed < 0.08)) && b.speed < 0.06) {
            b.speed = 0;
            b.accel = 0;
          }
        } else {
          b.accel = 0;
        }

        const dv = stepDt > 0 ? (b.speed - prevSpeed) / stepDt : 0;
        const isBraking = b.dwell > 0 || kneelRecovering || b.yieldCw >= 0 || headwayHolding || dv < -0.35;
        b.brakeGlow += ((isBraking ? 1 : 0) - b.brakeGlow) * brakeAlpha;
        const dipTarget = Math.max(-0.014, Math.min(0.022, -dv * 0.009));
        b.brakeDip += (dipTarget - b.brakeDip) * dipAlpha;

        b.d = ((b.d + b.dir * b.speed * stepDt) % totalLen + totalLen) % totalLen;

        sample(b.d - 3.0 * b.dir, ptA);
        sample(b.d + 3.0 * b.dir, ptB);

        const dx = ptB.x - ptA.x;
        const dz = ptB.z - ptA.z;
        const horiz = Math.hypot(dx, dz) || 1;
        const ux = dx / horiz;
        const uz = dz / horiz;
        const targetYaw = Math.atan2(ux, uz);
        const targetPitch = Math.atan2(ptB.y - ptA.y, horiz);

        let yawRate = 0;
        if (!b.yawInit || stepDt === 0) {
          b.yaw = targetYaw;
          b.pitch = targetPitch;
          b.roll = 0;
          b.prevTargetPitch = targetPitch;
          b.suspY = 0;
          b.suspVel = 0;
          b.suspPitch = 0;
          b.suspPitchVel = 0;
          b.yawInit = true;
        } else {
          let dYaw = targetYaw - b.yaw;
          while (dYaw > Math.PI) dYaw -= Math.PI * 2;
          while (dYaw < -Math.PI) dYaw += Math.PI * 2;
          const appliedYaw = dYaw * yawAlpha;
          yawRate = appliedYaw / stepDt;
          b.yaw += appliedYaw;
          const pitchDelta = targetPitch - b.pitch;
          b.pitch += pitchDelta * pitchAlpha;
          const targetRoll = Math.max(-0.055, Math.min(0.055, yawRate * (b.speed / 8.5) * 0.14));
          b.roll += (targetRoll - b.roll) * rollAlpha;

          // Advance wheel spin proportional to travel speed along bus +Z
          b.wheelSpin += (b.speed * stepDt) / BUS_WHEEL_R;
          if (b.wheelSpin > Math.PI * 200) b.wheelSpin -= Math.PI * 200;

          // Hill-reactive + road-undulation + accel/brake second-order body suspension spring (k=26, c=7.5)
          const speedFrac = Math.min(1, b.speed / 8.5);
          const slopeCurv = Math.max(-1.5, Math.min(1.5, (targetPitch - b.prevTargetPitch) / Math.max(0.016, stepDt)));
          const roadRipple = speedFrac * (Math.sin(b.d * 0.55 + i * 1.7) * 0.35 + Math.sin(b.d * 1.35 + i * 2.9) * 0.18);
          const forceY = -pitchDelta * 1.8 * speedFrac + roadRipple * 0.45 - Math.abs(dv) * 0.04;
          const forcePitch = -slopeCurv * 0.08 * speedFrac - dv * 0.045 + roadRipple * 0.06;
          const subSteps = stepDt > 0.05 ? 2 : 1;
          const subDt = stepDt / subSteps;
          for (let s = 0; s < subSteps; s++) {
            const ay = forceY - 26 * b.suspY - 7.5 * b.suspVel;
            b.suspVel += ay * subDt;
            b.suspY += b.suspVel * subDt;
            const ap = forcePitch - 26 * b.suspPitch - 7.5 * b.suspPitchVel;
            b.suspPitchVel += ap * subDt;
            b.suspPitch += b.suspPitchVel * subDt;
          }
          b.suspY = Math.max(-0.08, Math.min(0.08, b.suspY));
          b.suspPitch = Math.max(-0.035, Math.min(0.035, b.suspPitch));
          if (Math.abs(b.suspY) >= 0.08) b.suspVel *= 0.5;
          if (Math.abs(b.suspPitch) >= 0.035) b.suspPitchVel *= 0.5;
          b.prevTargetPitch = targetPitch;
        }

        // Kneel once fully stopped, rising again just before pulling out
        const dwelling = b.dwell > 0 && b.speed === 0;
        const kneelTarget = dwelling && b.dwell > 1.0 ? KNEEL_ROLL : 0;
        b.kneel += (kneelTarget - b.kneel) * kneelAlpha;

        // Smooth lateral curb pull-in (+0.45m toward shelter curb) on stop approach/dwell, merging cleanly back to lane centerline on pull-out
        let curbTarget = 0;
        if (b.dwell > 0 || b.kneel > KNEEL_ROLL * 0.12) {
          curbTarget = 0.45;
        } else if (stopApproachDist < 22) {
          curbTarget = 0.45 * (1 - smooth01(1.5, 22.0, stopApproachDist));
        }
        if (stepDt > 0) {
          const moveGate = curbTarget < b.curbOffset
            ? Math.min(1, b.speed / 1.8)
            : (b.dwell > 0 ? 1 : Math.min(1, b.speed / 1.2));
          const curbRate = (curbTarget > b.curbOffset ? 2.1 : 1.55) * moveGate;
          if (curbRate > 0) {
            b.curbOffset += (curbTarget - b.curbOffset) * (1 - Math.exp(-curbRate * stepDt));
          }
        }
        const latOff = 2.0 + b.curbOffset;
        const cx = (ptA.x + ptB.x) * 0.5 - uz * latOff;
        const cy = (ptA.y + ptB.y) * 0.5;
        const cz = (ptA.z + ptB.z) * 0.5 + ux * latOff;

        // Unsprung chassis matrix keeps all 4 spinning wheels seated cleanly on the road surface
        busChassisDummy.position.set(cx, cy, cz);
        busChassisDummy.rotation.set(-b.pitch, b.yaw, b.roll);
        busChassisDummy.updateMatrix();
        for (let w = 0; w < 4; w++) {
          const wo = BUS_WHEEL_OFFSETS[w];
          busWheelObj.position.set(wo[0], wo[1], wo[2]);
          busWheelObj.rotation.set(b.wheelSpin, 0, 0);
          busWheelObj.updateMatrix();
          busWheelMat.multiplyMatrices(busChassisDummy.matrix, busWheelObj.matrix);
          busWheelMesh.setMatrixAt(i * 4 + w, busWheelMat);
        }

        // Sprung body matrix applies clamped suspension bob & pitch on top of road alignment + brake dip + kneel
        busDummy.position.set(cx, cy + b.suspY, cz);
        busDummy.rotation.set(-b.pitch + b.brakeDip + b.suspPitch, b.yaw, b.roll + b.kneel);
        busDummy.updateMatrix();

        const tel = busTelemetry[i];
        tel.x = cx;
        tel.y = cy;
        tel.z = cz;
        tel.speed = b.speed;
        tel.braking = isBraking;
        tel.justStopped = dwelling && !tel.dwelling;
        tel.dwelling = dwelling;

        for (let p = 0; p < busPartMeshes.length; p++) {
          busPartMeshes[p].setMatrixAt(i, busDummy.matrix);
        }

        // Per-bus cabin interior boarding-light boost (+18% while dwelling at a TCAT stop)
        b.cabinBoost += ((dwelling ? 1 : 0) - b.cabinBoost) * cabinBoostAlpha;
        const cScale = 0.847 * (1 + 0.18 * b.cabinBoost);
        busCabinMesh.setColorAt(i, cabinColor.setRGB(cScale, cScale * 0.96, cScale * 0.88));

        // Per-bus brake light modulation (dim running red vs bright brake-red only on braking/dwelling buses)
        const rBright = tlDayBase + b.brakeGlow * (1.0 - tlDayBase);
        const gBright = 0.04 + b.brakeGlow * 0.14;
        const bBright = 0.03 + b.brakeGlow * 0.07;
        taillightMesh.setColorAt(i, tailColor.setRGB(rBright, gBright, bBright));

        // High-mount center brake bar (CHMSL): bright red when braking, dark dim-red while cruising
        const chmslAmt = b.brakeGlow > 0.15 ? Math.min(1, (b.brakeGlow - 0.15) / 0.35) : 0;
        chmslMesh.setColorAt(
          i,
          tailColor.setRGB(0.14 + chmslAmt * 0.86, 0.015 + chmslAmt * 0.125, 0.015 + chmslAmt * 0.055)
        );

        // Deterministic ~1.8 Hz smooth-square amber blinkers: curb-side approach/dwell, street-side pull-out, 4-way crosswalk hazard
        const blinkWave = Math.sin(busElapsed * 1.8 * Math.PI * 2 + i * 0.7);
        const blinkAmt = 0.5 + 0.5 * Math.tanh(4.5 * blinkWave);
        const hazardOn = b.yieldCw >= 0;
        const rightSignalOn = hazardOn || b.dwell > 1.2 || (b.dwell === 0 && stopApproachDist < 22);
        const leftSignalOn = hazardOn || (b.dwell > 0 && b.dwell <= 1.2) || (b.dwell === 0 && b.servedStop >= 0);
        const rSig = rightSignalOn ? blinkAmt : 0;
        const lSig = leftSignalOn ? blinkAmt : 0;
        turnRightMesh.setColorAt(i, tailColor.setRGB(0.22 + rSig * 0.78, 0.12 + rSig * 0.54, 0.02 + rSig * 0.04));
        turnLeftMesh.setColorAt(i, tailColor.setRGB(0.22 + lSig * 0.78, 0.12 + lSig * 0.54, 0.02 + lSig * 0.04));

        // Dual front emissive headlight cones (indices i*2 and i*2+1)
        if (updateCones) {
          busConeObj.rotation.set(0.08, 0, 0);
          busConeObj.scale.set(1.15, 0.72, 10.5);
          busConeObj.position.set(-0.85, 0.92, 6.14);
          busConeObj.updateMatrix();
          busConeMat.multiplyMatrices(busDummy.matrix, busConeObj.matrix);
          headConeMesh.setMatrixAt(i * 2, busConeMat);

          busConeObj.position.set(0.85, 0.92, 6.14);
          busConeObj.updateMatrix();
          busConeMat.multiplyMatrices(busDummy.matrix, busConeObj.matrix);
          headConeMesh.setMatrixAt(i * 2 + 1, busConeMat);
        }

        if (i < 2) {
          headsign30Mesh.setMatrixAt(i, busDummy.matrix);
        } else {
          headsign81Mesh.setMatrixAt(i - 2, busDummy.matrix);
        }
      }

      for (let p = 0; p < busPartMeshes.length; p++) {
        busPartMeshes[p].instanceMatrix.needsUpdate = true;
      }
      busWheelMesh.instanceMatrix.needsUpdate = true;
      if (busCabinMesh.instanceColor) busCabinMesh.instanceColor.needsUpdate = true;
      if (taillightMesh.instanceColor) taillightMesh.instanceColor.needsUpdate = true;
      if (chmslMesh.instanceColor) chmslMesh.instanceColor.needsUpdate = true;
      if (turnRightMesh.instanceColor) turnRightMesh.instanceColor.needsUpdate = true;
      if (turnLeftMesh.instanceColor) turnLeftMesh.instanceColor.needsUpdate = true;
      if (updateCones) headConeMesh.instanceMatrix.needsUpdate = true;
      headsign30Mesh.instanceMatrix.needsUpdate = true;
      headsign81Mesh.instanceMatrix.needsUpdate = true;

      // Smoothly ramp headlight emissive intensity by time of day
      const hlTarget = preset === 'night' ? 2.6 : (preset === 'day' ? (isRain ? 1.4 : 0.6) : 1.6);
      const hlAlpha = Math.min(1, stepDt * 3.0);
      headlightMat.emissiveIntensity += (hlTarget - headlightMat.emissiveIntensity) * hlAlpha;
    };

    updateBuses(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateBuses });
    }
    group.add(busGroup);
  }

  // =========================================================================
  // Cornell Wildlife: Eastern Gray Squirrels (Arts & Ag Quads) & Beebe Lake Mallards
  // =========================================================================
  const wildlifeGroup = new THREE.Group();
  wildlifeGroup.name = 'CampusWildlife';
  wildlifeGroup.userData.dynamic = true;
  group.add(wildlifeGroup);

  // 1) 16 Instanced Eastern Gray Squirrels (1 draw call)
  {
    const sqBody = new THREE.SphereGeometry(0.1, 6, 4);
    sqBody.scale(0.85, 0.75, 1.5);
    sqBody.translate(0, 0.1, 0);
    const sqHead = new THREE.SphereGeometry(0.06, 6, 4);
    sqHead.translate(0, 0.16, 0.15);
    const sqEarL = new THREE.ConeGeometry(0.018, 0.04, 4);
    sqEarL.translate(-0.03, 0.22, 0.15);
    const sqEarR = new THREE.ConeGeometry(0.018, 0.04, 4);
    sqEarR.translate(0.03, 0.22, 0.15);
    const sqTail = new THREE.CylinderGeometry(0.035, 0.075, 0.3, 5);
    sqTail.rotateX(-0.45);
    sqTail.translate(0, 0.24, -0.17);
    const squirrelGeo = mergeGeometries([sqBody, sqHead, sqEarL, sqEarR, sqTail]);
    sqBody.dispose();
    sqHead.dispose();
    sqEarL.dispose();
    sqEarR.dispose();
    sqTail.dispose();

    const squirrelMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const homeAnchors = [
      // Arts Quad (10)
      [-28, -280, 'arts'], [8, -286, 'arts'], [44, -278, 'arts'], [-28, -206, 'arts'],
      [14, -204, 'arts'], [48, -196, 'arts'], [-28, -122, 'arts'], [-26, -64, 'arts'],
      [46, -64, 'arts'], [48, -104, 'arts'],
      // Ag Quad (6)
      [465, -108, 'ag'], [515, -108, 'ag'], [575, -110, 'ag'], [625, -108, 'ag'],
      [490, -70, 'ag'], [610, -66, 'ag'],
    ];
    const SQ_COUNT = homeAnchors.length;
    const squirrelMesh = new THREE.InstancedMesh(squirrelGeo, squirrelMat, SQ_COUNT);
    squirrelMesh.frustumCulled = false;
    squirrelMesh.castShadow = false;
    squirrelMesh.receiveShadow = false;
    squirrelMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const sqPalette = ['#8a8178', '#7b746c', '#958b80'];
    const sqColor = new THREE.Color();
    for (let i = 0; i < SQ_COUNT; i++) {
      // One melanistic dark variant among the eastern grays
      const hex = i === 5 ? '#3a3633' : sqPalette[i % sqPalette.length];
      squirrelMesh.setColorAt(i, sqColor.set(hex));
    }
    squirrelMesh.instanceColor.needsUpdate = true;
    wildlifeGroup.add(squirrelMesh);

    let sqSeed = 1865;
    const sqRand = () => {
      sqSeed = (sqSeed * 1664525 + 1013904223) >>> 0;
      return sqSeed / 4294967296;
    };

    const pickTarget = (s) => {
      const minX = s.quad === 'arts' ? -40 : 450;
      const maxX = s.quad === 'arts' ? 62 : 638;
      const minZ = s.quad === 'arts' ? -300 : -115;
      const maxZ = s.quad === 'arts' ? -30 : -60;
      for (let tries = 0; tries < 10; tries++) {
        const ang = sqRand() * Math.PI * 2;
        const rad = 2.0 + sqRand() * 6.0;
        const cx = Math.min(maxX, Math.max(minX, s.hx + Math.cos(ang) * rad));
        const cz = Math.min(maxZ, Math.max(minZ, s.hz + Math.sin(ang) * rad));
        if (s.quad === 'arts' && Math.hypot(cx - 15, cz + 145) < 7.0) continue;
        s.tx = cx;
        s.tz = cz;
        s.speed = 3.5 + sqRand() * 1.5;
        s.dashDist = Math.max(0.5, Math.hypot(cx - s.x, cz - s.z));
        s.arcSign = sqRand() < 0.5 ? 1 : -1;
        s.arcAmp = 0.22 + sqRand() * 0.34;
        return;
      }
      s.tx = s.hx;
      s.tz = s.hz;
      s.speed = 4.0;
      s.dashDist = Math.max(0.5, Math.hypot(s.hx - s.x, s.hz - s.z));
      s.arcSign = sqRand() < 0.5 ? 1 : -1;
      s.arcAmp = 0.24;
    };

    const squirrels = homeAnchors.map(([hx, hz, quad]) => {
      const s = {
        hx,
        hz,
        x: hx + (sqRand() - 0.5) * 3.0,
        z: hz + (sqRand() - 0.5) * 3.0,
        tx: hx,
        tz: hz,
        quad,
        mode: 'pause',
        timer: 0.5 + sqRand() * 2.5,
        yaw: sqRand() * Math.PI * 2,
        phase: sqRand() * Math.PI * 2,
        speed: 4.0,
        v: 0,
        pitch: 0,
        lift: 0,
        roll: 0,
        dashDist: 2.0,
        arcSign: sqRand() < 0.5 ? 1 : -1,
        arcAmp: 0.28,
        scanYaw: 0,
        scanTarget: 0,
        scanTimer: 0.25,
      };
      return s;
    });

    const sqDummy = new THREE.Object3D();
    sqDummy.rotation.order = 'YXZ';

    const updateSquirrels = (elapsed, dt) => {
      const stepDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0;
      const t = Number.isFinite(elapsed) ? elapsed : 0;
      const yawAlpha = 1 - Math.exp(-10 * stepDt);
      const poseAlpha = 1 - Math.exp(-8 * stepDt);
      const scanAlpha = 1 - Math.exp(-18 * stepDt);
      for (let i = 0; i < SQ_COUNT; i++) {
        const s = squirrels[i];
        let pitchTarget = 0;
        let liftTarget = 0;
        let rollTarget = 0;

        if (s.mode === 'dash') {
          s.scanTarget = 0;
          const dx = s.tx - s.x;
          const dz = s.tz - s.z;
          const dist = Math.hypot(dx, dz);
          let dirX = 0;
          let dirZ = 1;
          if (dist > 1e-4) {
            const ux = dx / dist;
            const uz = dz / dist;
            // Subtle curved arc-dash lateral sway that tapers cleanly to 0 at target
            const prog = Math.max(0, Math.min(1, 1 - dist / Math.max(0.5, s.dashDist)));
            const swayAngle = s.arcSign * s.arcAmp * Math.cos(prog * Math.PI) * Math.min(1, dist * 0.5);
            const ca = Math.cos(swayAngle);
            const sa = Math.sin(swayAngle);
            dirX = ux * ca - uz * sa;
            dirZ = ux * sa + uz * ca;
            let dYaw = Math.atan2(dirX, dirZ) - s.yaw;
            dYaw -= Math.PI * 2 * Math.round(dYaw / (Math.PI * 2));
            s.yaw += dYaw * yawAlpha;
            // Hold back until roughly facing the target, then accelerate and brake over the last metre or so
            const facing = Math.max(0.12, Math.cos(dYaw));
            const vCap = Math.min(s.speed * facing, Math.sqrt(2 * 9 * dist) + 0.15);
            s.v = Math.min(vCap, s.v + 12 * stepDt);
            rollTarget = -swayAngle * 0.35 * (s.v / Math.max(0.1, s.speed));
          }
          const step = s.v * stepDt;
          if (dist <= step || dist < 0.02) {
            s.x = s.tx;
            s.z = s.tz;
            s.v = 0;
            s.mode = 'pause';
            s.timer = 1.2 + sqRand() * 2.3;
          } else {
            s.x += dirX * step;
            s.z += dirZ * step;
            s.phase += stepDt * (5 + 9 * (s.v / Math.max(0.1, s.speed)));
            pitchTarget = 0.08;
          }
        } else {
          s.timer -= stepDt;
          if (s.mode === 'alert') {
            pitchTarget = -0.7;
            liftTarget = 0.06;
            s.scanTimer -= stepDt;
            if (s.scanTimer <= 0) {
              s.scanTarget = (s.scanTarget >= 0 ? -1 : 1) * (0.35 + sqRand() * 0.45);
              s.scanTimer = 0.22 + sqRand() * 0.28;
            }
            rollTarget = s.scanYaw * 0.14;
          } else {
            s.scanTarget = 0;
            // Rhythmic tail-bob foraging pause cadence
            const nibble = Math.max(0, Math.sin(t * 7.5 + s.phase));
            const tailBob = Math.sin(t * 14.5 + s.phase * 1.7);
            const bobGate = 0.5 + 0.5 * Math.sin(t * 2.1 + s.phase * 0.8);
            pitchTarget = 0.26 * nibble * bobGate + 0.06 * tailBob * (1 - bobGate);
            liftTarget = 0.015 * Math.max(0, tailBob) * bobGate;
            rollTarget = Math.sin(t * 3.8 + s.phase) * 0.05 * bobGate;
          }
          if (s.timer <= 0) {
            if (s.mode === 'pause' && sqRand() < 0.24) {
              s.mode = 'alert';
              s.timer = 1.0 + sqRand() * 0.65;
              s.scanTimer = 0.12;
              s.scanTarget = (sqRand() < 0.5 ? 1 : -1) * (0.4 + sqRand() * 0.35);
            } else {
              pickTarget(s);
              s.mode = 'dash';
            }
          }
        }

        s.pitch += (pitchTarget - s.pitch) * poseAlpha;
        s.lift += (liftTarget - s.lift) * poseAlpha;
        s.roll += (rollTarget - s.roll) * poseAlpha;
        s.scanYaw += (s.scanTarget - s.scanYaw) * scanAlpha;
        // Bounding gait: height and nose-up/nose-down arc both fade with speed
        const gait = s.v / Math.max(0.1, s.speed);
        const hop = (0.5 - 0.5 * Math.cos(s.phase * 2)) * 0.12 * gait;
        const hopPitch = -Math.sin(s.phase * 2) * 0.2 * gait;

        const y = getHeight(s.x, s.z) + 0.02 + s.lift + hop;
        sqDummy.position.set(s.x, y, s.z);
        sqDummy.rotation.set(s.pitch + hopPitch, s.yaw + s.scanYaw, s.roll);
        sqDummy.updateMatrix();
        squirrelMesh.setMatrixAt(i, sqDummy.matrix);
      }
      squirrelMesh.instanceMatrix.needsUpdate = true;
    };

    updateSquirrels(0, 0);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateSquirrels });
    }
  }

  // 1b) Soaring Hawks (6) & Crows (10), Plaza Pigeons (24), Arts Quad Frisbee
  const sharedBirdMat = createBirdMaterial();
  const makeBirdMesh = (n, name) => {
    const geo = createBirdGeometry();
    const arr = new Float32Array(n * 2);
    const wing = new THREE.InstancedBufferAttribute(arr, 2);
    wing.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aWing', wing);
    const mesh = new THREE.InstancedMesh(geo, sharedBirdMat, n);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    wildlifeGroup.add(mesh);
    return { mesh, wing, arr };
  };
  {
    const { mesh: raptorMesh, wing: raptorWing, arr: rWing } = makeBirdMesh(16, 'SoaringRaptors');
    const col = new THREE.Color();
    const hTints = ['#ffffff', '#f6efe4', '#fcf8f0', '#efe6d8', '#faf5ec', '#f2e8da'];
    for (let i = 0; i < 16; i++) raptorMesh.setColorAt(i, col.set(i < 6 ? hTints[i] : '#2a2a2e'));
    raptorMesh.instanceColor.needsUpdate = true;

    const maxG = (cx, cz, rx, rz) => Math.max(
      getHeight(cx, cz), getHeight(cx + rx, cz), getHeight(cx - rx, cz), getHeight(cx, cz + rz), getHeight(cx, cz - rz)
    );
    // [hawk, cx, cz, rx, rz, baseY, ph, om, p1, p2]
    const birds = [
      [-60, -455, 42, 62, 0, 0.13, 8.2, 1.1], [-60, -455, 55, 74, Math.PI, -0.115, 9.7, 4.3],
      [10, -150, 48, 72, 0.7, 0.145, 7.6, 2.5], [10, -150, 62, 86, 0.7 + Math.PI, -0.125, 10.4, 6.1],
      [-200, 60, 50, 70, 1.8, 0.155, 8.9, 0.4], [-200, 60, 64, 82, 1.8 + Math.PI, -0.12, 9.3, 5.2],
    ].map(([cx, cz, r, a, ph, om, fp, fo]) => [1, cx, cz, r, r, maxG(cx, cz, r, r) + a, ph, om, fp, fo]);
    [[-20, -440, 150, 28, 38, 0.068], [10, -140, 70, 110, 46, -0.072]].forEach(([cx, cz, rx, rz, a, om], g) => {
      const by = maxG(cx, cz, rx, rz) + a;
      for (let k = 0; k < 5; k++) {
        birds.push([0, cx + (k - 2) * 3.8, cz + ((k % 3) - 1) * 3.4, rx + (k - 2) * 2.5, rz + ((k & 1) ? 2.5 : -2.5), by + (k - 2) * 1.6, g * 2.4 + k * 0.11, om, 3.1 + k * 0.22, k * 1.3 + g * 2.1]);
      }
    });

    const d = new THREE.Object3D();
    d.rotation.order = 'YXZ';
    const updateRaptors = (el, dt, w) => {
      const hide = w?.timePreset === 'night' || w?.weather === 'rain';
      raptorMesh.visible = !hide;
      if (hide) return;
      const t = Number.isFinite(el) ? el : 0;
      for (let i = 0; i < 16; i++) {
        const b = birds[i];
        const th = b[6] + b[7] * t;
        const ct = Math.cos(th), st = Math.sin(th);
        let x, y, z, yaw, roll, fl, fold = 0, pitch = 0;
        if (b[0]) {
          // Subtle elliptic + figure-8 thermal drift
          const driftT1 = t * 0.032 + b[6];
          const driftT2 = t * 0.064 + b[9];
          const ellipX = b[3] * (1 + 0.12 * Math.sin(b[9]));
          const ellipZ = b[4] * (1 - 0.10 * Math.cos(b[9]));
          x = b[1] + Math.sin(driftT1) * 9.5 + Math.sin(driftT2) * 3.8 + ct * ellipX;
          z = b[2] + Math.cos(driftT1 * 0.85) * 8.5 + Math.sin(driftT2 * 0.5 + 0.9) * 3.2 + st * ellipZ;
          y = b[5] + Math.sin(t * 0.11 + b[6]) * 4.5 + Math.sin(t * 0.055 + b[9]) * 2.2;
          // Analytic velocity of the elliptic/figure-8 drifting thermal
          const vx = Math.cos(driftT1) * 0.304 + Math.cos(driftT2) * 0.2432 - st * ellipX * b[7];
          const vz = -Math.sin(driftT1 * 0.85) * 0.2312 + Math.cos(driftT2 * 0.5 + 0.9) * 0.1024 + ct * ellipZ * b[7];
          const dy = Math.cos(t * 0.11 + b[6]) * 0.495 + Math.cos(t * 0.055 + b[9]) * 0.121;
          const climbNorm = Math.max(-1, Math.min(1, dy / 0.62));
          const spd = Math.max(1e-3, Math.hypot(vx, vz));
          yaw = Math.atan2(vx, vz);
          pitch = -Math.atan2(dy, spd) * 1.35;
          roll = Math.sign(b[7]) * (0.31 + 0.08 * climbNorm + 0.035 * Math.sin(t * 0.55 + b[9]));
          // Varied per-bird flap-burst cadences + climb-vs-glide wing dihedral/tuck modulation
          const burstDur = 1.25 + (i % 3) * 0.25;
          const flapHz = 2.0 + (i % 3) * 0.22;
          const rawMod = (t + b[9]) % b[8];
          const u = rawMod < 0 ? rawMod + b[8] : rawMod;
          const dihedral = 0.15 + 0.08 * climbNorm;
          const flapBurst = u < burstDur
            ? Math.sin(u * Math.PI * 2 * flapHz) * 0.44 * Math.sin((u / burstDur) * Math.PI)
            : 0;
          fl = dihedral + flapBurst;
          fold = u < burstDur ? 0.04 : Math.max(0, Math.min(0.24, 0.02 + 0.18 * Math.max(0, -climbNorm)));
          d.scale.setScalar(2.2);
        } else {
          // Staggered flock undulation + curvature-matched bank roll + 1.5-2s glide pauses between flap bursts
          x = b[1] + ct * b[3];
          z = b[2] + st * b[4];
          y = b[5] + Math.sin(t * 0.42 + b[9]) * 2.4 + Math.sin(t * 0.95 + b[9] * 1.6) * 0.7;
          const vx = -b[3] * st * b[7];
          const vz = b[4] * ct * b[7];
          const ax = -b[3] * ct * b[7] * b[7];
          const az = -b[4] * st * b[7] * b[7];
          const spd = Math.max(1e-3, Math.hypot(vx, vz));
          const dy = Math.cos(t * 0.42 + b[9]) * 1.008 + Math.cos(t * 0.95 + b[9] * 1.6) * 0.665;
          const latAccel = (vx * az - vz * ax) / spd;
          yaw = Math.atan2(vx, vz);
          pitch = -Math.atan2(dy, spd) * 0.85;
          roll = Math.max(-0.42, Math.min(0.42, latAccel * 0.28)) + Math.sin(t * 0.8 + b[9]) * 0.04;
          const cycle = 4.2 + (i % 5) * 0.35;
          const glideDur = 1.55 + (i % 4) * 0.14;
          const flapDur = cycle - glideDur;
          const rawMod = (t + b[9] * 1.7) % cycle;
          const u = rawMod < 0 ? rawMod + cycle : rawMod;
          let flapEnv = 0;
          if (u < flapDur) {
            const rampIn = Math.min(1, u / 0.22);
            const rampOut = Math.min(1, (flapDur - u) / 0.22);
            flapEnv = Math.min(rampIn, rampOut);
          }
          fl = 0.12 * (1 - flapEnv) + Math.sin(t * Math.PI * 2 * b[8] + b[9]) * 0.62 * flapEnv;
          fold = 0.14 * (1 - flapEnv);
          d.scale.setScalar(1.1);
        }
        d.position.set(x, y, z);
        d.rotation.set(pitch, yaw, roll);
        d.updateMatrix();
        raptorMesh.setMatrixAt(i, d.matrix);
        rWing[i * 2] = fl;
        rWing[i * 2 + 1] = fold;
      }
      raptorMesh.instanceMatrix.needsUpdate = true;
      raptorWing.needsUpdate = true;
    };
    updateRaptors(0, 0, null);
    if (Array.isArray(ctx.animatables)) ctx.animatables.push({ update: updateRaptors });
  }

  {
    const { mesh: pigMesh, wing: pigWing, arr: pWing } = makeBirdMesh(24, 'PlazaPigeons');
    const pal = ['#8d949e', '#6f7680', '#b9bcc2'];
    const col = new THREE.Color();
    for (let i = 0; i < 24; i++) pigMesh.setColorAt(i, col.set(i === 11 ? '#efeae0' : pal[i % 3]));
    pigMesh.instanceColor.needsUpdate = true;

    let sd = 1868;
    const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
    const flocks = [[-31, 150, 0.17, 6.2], [-31, 88, 0.17, 7.1], [16, -50, 0.05, 5.8]].map(([hx, hz, off, cd], fi) => {
      const hy = getHeight(hx, hz) + off;
      const m = [];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + rnd() * 0.5, r = 0.5 + rnd() * 1.65;
        const gx = hx + Math.cos(a) * r, gz = hz + Math.sin(a) * r, gy = getHeight(gx, gz) + off;
        m.push({
          i: fi * 8 + k, gx, gy, gz, x: gx, y: gy, z: gz, sx: gx, sy: gy, sz: gz, tx: gx, tz: gz,
          ht: 1.5 + rnd() * 4, hp: 1, yaw: rnd() * 6.28, ph: rnd() * 6.28, dl: (k / 7) * 0.34,
          alt: 9 + rnd() * 4, or: 8.2 + rnd() * 1.8, oa: a,
          lookT: 1.2 + rnd() * 3.0, lookYaw: 0, lookTarget: 0,
          ruffleT: 3.5 + rnd() * 6.0, ruffleP: 1,
        });
      }
      return { hx, hz, hy, off, cd, st: 0, tm: 0, m }; // st: 0=ground,1=flush,2=circle,3=land
    });

    const d = new THREE.Object3D();
    d.rotation.order = 'YXZ';
    const updatePigeons = (el, dt, w) => {
      const hide = w?.timePreset === 'night' || w?.weather === 'rain';
      if (hide) {
        if (pigMesh.visible) {
          for (const fl of flocks) {
            fl.st = fl.tm = 0;
            for (const b of fl.m) { b.x = b.gx; b.y = b.gy; b.z = b.gz; b.hp = 1; }
          }
        }
        pigMesh.visible = false;
        return;
      }
      pigMesh.visible = true;
      const sdt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0;
      const t = Number.isFinite(el) ? el : 0;
      const lookAlpha = 1 - Math.exp(-16 * sdt);
      const pp = typeof window !== 'undefined' ? window.__CORNELL__?.player?.pos : null;
      for (const fl of flocks) {
        const dh = pp ? Math.hypot(pp.x - fl.hx, pp.z - fl.hz) : 999;
        const dv = pp ? Math.abs(pp.y - fl.hy) : 999;
        if (fl.st === 0 && dh < 6 && dv < 5) {
          fl.st = 1; fl.tm = 0;
          const fa = Math.atan2(fl.hz - pp.z, fl.hx - pp.x);
          for (let k = 0; k < 8; k++) {
            const b = fl.m[k];
            b.sx = b.x; b.sy = b.y; b.sz = b.z; b.oa = fa + (k - 3.5) * 0.24;
            b.lookYaw = 0; b.lookTarget = 0; b.ruffleP = 1;
          }
          window.__CORNELL__?.audio?.playWingFlutter?.();
        } else if (fl.st === 1) {
          if ((fl.tm += sdt) >= 1.55) { fl.st = 2; fl.tm = 0; }
        } else if (fl.st === 2) {
          if ((fl.tm += sdt) >= fl.cd && (dh > 10 || dv > 8)) {
            fl.st = 3; fl.tm = 0;
            for (const b of fl.m) { b.sx = b.x; b.sy = b.y; b.sz = b.z; }
          }
        } else if (fl.st === 3 && (fl.tm += sdt) >= 1.85) {
          fl.st = fl.tm = 0;
        }
        const om = (Math.PI * 2) / fl.cd;
        for (const b of fl.m) {
          let pi = 0, ro = 0, flap = 0, fold = 1;
          if (fl.st === 0) {
            if (b.hp < 1) {
              b.hp = Math.min(1, b.hp + sdt * 3.6);
              b.x = b.sx + (b.tx - b.sx) * b.hp;
              b.z = b.sz + (b.tz - b.sz) * b.hp;
              b.y = getHeight(b.x, b.z) + fl.off + Math.sin(b.hp * Math.PI) * 0.11;
              // Rhythmic pigeon head-bob stride
              pi = Math.sin(b.hp * Math.PI * 2) * 0.24;
              b.lookTarget = 0;
              b.lookYaw += (b.lookTarget - b.lookYaw) * lookAlpha;
            } else {
              if ((b.ht -= sdt) <= 0) {
                b.ht = 2.0 + rnd() * 4.2;
                const ha = rnd() * 6.28, nx = b.x + Math.cos(ha) * 0.34, nz = b.z + Math.sin(ha) * 0.34;
                if (Math.hypot(nx - fl.hx, nz - fl.hz) < 2.2) {
                  b.sx = b.x; b.sz = b.z; b.tx = nx; b.tz = nz; b.yaw = Math.atan2(nx - b.x, nz - b.z); b.hp = 0;
                }
              }
              // Occasional quick look-around yaw turns
              if ((b.lookT -= sdt) <= 0) {
                if (Math.abs(b.lookTarget) > 0.05) {
                  b.lookTarget = 0;
                  b.lookT = 1.4 + rnd() * 2.8;
                } else {
                  b.lookTarget = (rnd() < 0.5 ? 1 : -1) * (0.35 + rnd() * 0.55);
                  b.lookT = 0.35 + rnd() * 0.45;
                }
              }
              b.lookYaw += (b.lookTarget - b.lookYaw) * lookAlpha;
              const peckGate = Math.max(0, 1 - Math.abs(b.lookYaw) * 1.4);
              pi = Math.max(0, Math.sin(t * 6.8 + b.ph) * (0.65 + 0.35 * Math.sin(t * 2.3 + b.ph))) * 0.44 * peckGate;
              ro = b.lookYaw * 0.12;
              // Brief wing-ruffle flicks in pWing
              if (b.ruffleP < 1) {
                b.ruffleP = Math.min(1, b.ruffleP + sdt * 2.8);
                const rfEnv = Math.sin(b.ruffleP * Math.PI);
                fold = 1 - 0.55 * rfEnv;
                flap = Math.sin(b.ruffleP * Math.PI * 4) * 0.42 * rfEnv;
                ro += Math.sin(b.ruffleP * Math.PI * 4) * 0.09 * rfEnv;
              } else if ((b.ruffleT -= sdt) <= 0) {
                b.ruffleP = 0;
                b.ruffleT = 4.5 + rnd() * 7.5;
              }
            }
          } else if (fl.st === 1) {
            const u = Math.max(0, Math.min(1, (fl.tm - b.dl) / 1.2));
            if (u > 0) {
              const sm = u * u * (3 - 2 * u);
              const nx = b.sx + (fl.hx + Math.cos(b.oa) * b.or - b.sx) * sm;
              const ny = b.sy + (fl.hy + b.alt - b.sy) * sm;
              const nz = b.sz + (fl.hz + Math.sin(b.oa) * b.or - b.sz) * sm;
              if (Math.hypot(nx - b.x, nz - b.z) > 1e-4) b.yaw = Math.atan2(nx - b.x, nz - b.z);
              b.x = nx; b.y = ny; b.z = nz;
              fold = Math.max(0, 1 - u * 4.5);
              flap = Math.sin(t * Math.PI * 18 + b.ph) * 0.9;
              pi = -0.35 * (1 - u);
            }
          } else if (fl.st === 2) {
            const a = b.oa + om * fl.tm;
            b.x = fl.hx + Math.cos(a) * b.or;
            b.z = fl.hz + Math.sin(a) * b.or;
            b.y = fl.hy + b.alt + Math.sin(t * 1.4 + b.ph) * 0.6;
            b.yaw = Math.atan2(-Math.sin(a), Math.cos(a));
            ro = 0.25; fold = 0;
            flap = Math.sin(t * Math.PI * 15 + b.ph) * 0.72;
          } else {
            // Flared landing deceleration pitch arc
            const u = Math.max(0, Math.min(1, (fl.tm - b.dl) / 1.5));
            const sm = u * u * (3 - 2 * u);
            const decel = 1 - Math.pow(1 - u, 2.4);
            const flareLift = Math.sin(Math.max(0, Math.min(1, (u - 0.45) / 0.55)) * Math.PI) * 0.35;
            const nx = b.sx + (b.gx - b.sx) * decel;
            const ny = b.sy + (b.gy - b.sy) * sm + flareLift;
            const nz = b.sz + (b.gz - b.sz) * decel;
            if (u < 0.95 && Math.hypot(nx - b.x, nz - b.z) > 1e-4) b.yaw = Math.atan2(nx - b.x, nz - b.z);
            b.x = nx; b.y = ny; b.z = nz;
            const flareBell = Math.sin(Math.max(0, Math.min(1, (u - 0.38) / 0.62)) * Math.PI);
            fold = u > 0.84 ? (u - 0.84) / 0.16 : 0;
            flap = Math.sin(t * Math.PI * (16 + 4 * flareBell) + b.ph) * (0.62 + 0.22 * flareBell) * (1 - fold);
            pi = 0.26 * (1 - u) * (1 - flareBell) - 0.52 * flareBell;
          }
          d.position.set(b.x, b.y, b.z);
          d.rotation.set(pi, b.yaw + (fl.st === 0 ? b.lookYaw : 0), ro);
          d.scale.setScalar(0.34);
          d.updateMatrix();
          pigMesh.setMatrixAt(b.i, d.matrix);
          pWing[b.i * 2] = flap;
          pWing[b.i * 2 + 1] = fold;
        }
      }
      pigMesh.instanceMatrix.needsUpdate = true;
      pigWing.needsUpdate = true;
    };
    updatePigeons(0, 0, null);
    if (Array.isArray(ctx.animatables)) ctx.animatables.push({ update: updatePigeons });
  }

  {
    const fg = new THREE.Group();
    fg.name = 'ArtsQuadFrisbee';
    fg.userData.dynamic = true;
    wildlifeGroup.add(fg);
    const col = new THREE.Color();
    const tp = (geo, hex, tx, ty, tz, rx = 0, rz = 0) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      if (g !== geo) geo.dispose();
      if (g.attributes.uv) g.deleteAttribute('uv');
      if (rx) g.rotateX(rx);
      if (rz) g.rotateZ(rz);
      g.translate(tx, ty, tz);
      g.computeVertexNormals();
      const n = g.attributes.position.count, a = new Float32Array(n * 3);
      col.set(hex);
      for (let i = 0; i < n; i++) col.toArray(a, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return g;
    };
    const pts = [
      tp(new THREE.CylinderGeometry(0.08, 0.07, 0.82, 6), '#2b3442', -0.11, 0.41, 0),
      tp(new THREE.CylinderGeometry(0.08, 0.07, 0.82, 6), '#2b3442', 0.11, 0.41, 0),
      tp(new THREE.BoxGeometry(0.4, 0.58, 0.22), '#ffffff', 0, 1.11, 0),
      tp(new THREE.SphereGeometry(0.145, 7, 5), '#d8a484', 0, 1.56, 0),
      tp(new THREE.CylinderGeometry(0.055, 0.05, 0.54, 6), '#ffffff', -0.27, 1.14, 0.10, -0.45, 0.14),
      tp(new THREE.CylinderGeometry(0.055, 0.05, 0.54, 6), '#ffffff', 0.27, 1.16, 0.16, -0.72, -0.16),
    ];
    const sGeo = mergeGeometries(pts, false);
    for (const p of pts) p.dispose();

    const tossDefs = [
      {
        coords: [[14, -250], [34, -262], [30, -238]],
        colors: ['#B31B1B', '#edeae2', '#28446b'],
        curve: 1.25,
        holdDur: 0.72,
        speed: 11.5,
        initT: 0,
      },
      {
        coords: [[4, -128], [26, -138]],
        colors: ['#B31B1B', '#edeae2'],
        curve: -1.35,
        holdDur: 0.68,
        speed: 11.8,
        initT: 0.42,
      },
    ];

    const totalPlayers = tossDefs.reduce((acc, td) => acc + td.coords.length, 0);
    const sMesh = new THREE.InstancedMesh(sGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), totalPlayers);
    sMesh.frustumCulled = sMesh.castShadow = sMesh.receiveShadow = false;
    sMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const discGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.036, 14);
    const discMat = new THREE.MeshLambertMaterial({ color: '#B31B1B' });

    const TRAIL_PER_TOSS = 10;
    const trailGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.024, 8);
    const trailMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const trailMesh = new THREE.InstancedMesh(trailGeo, trailMat, tossDefs.length * TRAIL_PER_TOSS);
    trailMesh.frustumCulled = trailMesh.castShadow = trailMesh.receiveShadow = false;
    trailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let ti = 0; ti < tossDefs.length * TRAIL_PER_TOSS; ti++) {
      const isWhite = (ti % 2) === 1;
      trailMesh.setColorAt(ti, col.set(isWhite ? '#ffffff' : '#e63946'));
    }
    trailMesh.instanceColor.needsUpdate = true;
    fg.add(sMesh, trailMesh);

    const tosses = [];
    let pCursor = 0;
    for (let tIdx = 0; tIdx < tossDefs.length; tIdx++) {
      const td = tossDefs[tIdx];
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.castShadow = disc.receiveShadow = false;
      fg.add(disc);
      const players = td.coords.map(([x, z], localIdx) => {
        const idx = pCursor++;
        sMesh.setColorAt(idx, col.set(td.colors[localIdx % td.colors.length]));
        return { x, z, y: getHeight(x, z), yaw: 0, idx };
      });
      tosses.push({
        players,
        disc,
        curve: td.curve,
        holdDur: td.holdDur,
        speed: td.speed,
        trailBase: tIdx * TRAIL_PER_TOSS,
        h: 0,
        tg: 1 % players.length,
        fly: 0,
        t: td.initT,
        fd: 1.8,
        hop: 0,
        throwAnim: 0,
        lastThrower: 0,
        throwCount: 0,
        settleDur: 0.24,
        arcScale: 1.0,
        curveSign: td.curve >= 0 ? 1 : -1,
      });
    }
    sMesh.instanceColor.needsUpdate = true;

    const d = new THREE.Object3D();
    d.rotation.order = 'YXZ';
    const updateFrisbee = (el, dt, w) => {
      const hide = w?.timePreset === 'night' || w?.weather === 'rain' || w?.weather === 'winter' || w?.weather === 'snow';
      fg.visible = !hide;
      if (hide) return;
      const sdt = Math.min(dt || 0, 0.1);
      const al = sdt > 0 ? 1 - Math.exp(-8.5 * sdt) : 1;
      const quadPace = computeQuadActivityPace(w);

      for (let ti = 0; ti < tosses.length; ti++) {
        const ts = tosses[ti];
        const fp = ts.players;
        const pCount = fp.length;
        ts.t += sdt;
        const settleTime = ts.settleDur / quadPace;
        const effHoldDur = (ts.holdDur + ts.settleDur) / quadPace;

        if (!ts.fly && ts.t >= effHoldDur) {
          ts.fly = 1;
          ts.t = 0;
          ts.lastThrower = ts.h;
          ts.throwAnim = 0.45;
          const effSpeed = ts.speed * (0.86 + 0.18 * quadPace);
          ts.fd = Math.max(0.85, Math.hypot(fp[ts.tg].x - fp[ts.h].x, fp[ts.tg].z - fp[ts.h].z) / effSpeed);
        } else if (ts.fly && ts.t >= ts.fd) {
          ts.h = ts.tg;
          ts.throwCount = (ts.throwCount + 1) % 997;
          // Deterministic cross-circle target variation (breaks fixed (h+1)%pCount cycles) + catch-settle breather
          const step = pCount > 2
            ? 1 + ((ts.throwCount * 5 + ti * 3 + (ts.throwCount >> 2)) % (pCount - 1))
            : 1;
          ts.tg = (ts.h + step) % pCount;
          ts.settleDur = 0.18 + (((ts.throwCount * 7 + ti * 11) % 7) / 6) * 0.30;
          ts.arcScale = 0.86 + (((ts.throwCount * 3 + ti * 5) % 5) / 4) * 0.34;
          ts.curveSign = ((ts.throwCount + ti) % 3 === 0) ? -ts.curveSign : ts.curveSign;
          ts.fly = 0;
          ts.t = 0;
          ts.hop = 0.42;
        }
        if (ts.hop > 0) ts.hop = Math.max(0, ts.hop - sdt);
        if (ts.throwAnim > 0) ts.throwAnim = Math.max(0, ts.throwAnim - sdt);

        const hopP = ts.hop > 0 ? Math.sin((ts.hop / 0.42) * Math.PI) : 0;
        const hopY = hopP * (0.28 + 0.10 * quadPace);
        const throwP = ts.throwAnim > 0 ? Math.sin((ts.throwAnim / 0.45) * Math.PI) : 0;
        const activeCurve = Math.abs(ts.curve) * ts.curveSign * (0.85 + 0.25 * quadPace);
        const arcPeak = (2.05 + 0.55 * quadPace) * ts.arcScale;

        let dx, dy, dz;
        if (!ts.fly) {
          const h = fp[ts.h];
          const windupFrac = ts.t > settleTime
            ? Math.max(0, Math.min(1, (ts.t - settleTime) / Math.max(0.1, effHoldDur - settleTime)))
            : 0;
          const windup = Math.sin(windupFrac * Math.PI) * (0.12 + 0.04 * quadPace);
          dx = h.x + Math.sin(h.yaw) * (0.42 + windup);
          dy = h.y + 1.26 + hopY;
          dz = h.z + Math.cos(h.yaw) * (0.42 + windup);
          ts.disc.rotation.set(0.08, (el || 0) * 2.2 + ti, 0);
          for (let k = 0; k < TRAIL_PER_TOSS; k++) {
            d.position.set(dx, dy, dz);
            d.rotation.set(0, 0, 0);
            d.scale.setScalar(0);
            d.updateMatrix();
            trailMesh.setMatrixAt(ts.trailBase + k, d.matrix);
          }
        } else {
          const u = Math.min(1, ts.t / ts.fd);
          const a = fp[ts.h], b = fp[ts.tg];
          const sx = b.x - a.x, sz = b.z - a.z, len = Math.hypot(sx, sz) || 1;
          const cv = Math.sin(u * Math.PI) * activeCurve;
          dx = a.x + sx * u - (sz / len) * cv;
          dz = a.z + sz * u + (sx / len) * cv;
          dy = a.y + (b.y - a.y) * u + 1.28 + Math.sin(u * Math.PI) * arcPeak;
          ts.disc.rotation.y += sdt * (18 + 5 * quadPace);
          ts.disc.rotation.x = 0.14 + Math.cos(u * Math.PI) * 0.12;
          ts.disc.rotation.z = Math.cos(u * Math.PI) * 0.24 * (activeCurve >= 0 ? 1 : -1);

          for (let k = 0; k < TRAIL_PER_TOSS; k++) {
            const tu = u - (k + 1) * 0.055;
            if (tu > 0.01) {
              const tcv = Math.sin(tu * Math.PI) * activeCurve;
              const tx = a.x + sx * tu - (sz / len) * tcv;
              const tz = a.z + sz * tu + (sx / len) * tcv;
              const ty = a.y + (b.y - a.y) * tu + 1.28 + Math.sin(tu * Math.PI) * arcPeak;
              const sc = Math.max(0.28, 1.0 - k * 0.078);
              d.position.set(tx, ty, tz);
              d.rotation.set(0.1, 0, Math.cos(tu * Math.PI) * 0.2);
              d.scale.setScalar(sc);
            } else {
              d.position.set(dx, dy, dz);
              d.rotation.set(0, 0, 0);
              d.scale.setScalar(0);
            }
            d.updateMatrix();
            trailMesh.setMatrixAt(ts.trailBase + k, d.matrix);
          }
        }
        ts.disc.position.set(dx, dy, dz);

        for (let i = 0; i < pCount; i++) {
          const p = fp[i];
          const lx = (!ts.fly && i === ts.h) ? fp[ts.tg].x : dx;
          const lz = (!ts.fly && i === ts.h) ? fp[ts.tg].z : dz;
          const wy = Math.atan2(lx - p.x, lz - p.z);
          p.yaw += Math.atan2(Math.sin(wy - p.yaw), Math.cos(wy - p.yaw)) * al;

          let pitch = 0;
          let roll = 0;
          let pyOff = 0;
          if (!ts.fly && i === ts.h) {
            pyOff = hopY;
            const windupFrac = ts.t > settleTime
              ? Math.max(0, Math.min(1, (ts.t - settleTime) / Math.max(0.1, effHoldDur - settleTime)))
              : 0;
            pitch = hopP > 0 ? -0.18 * hopP : -0.16 * Math.sin(windupFrac * Math.PI);
            roll = 0.08 * Math.sin(windupFrac * Math.PI);
          } else if (ts.fly && i === ts.lastThrower && throwP > 0) {
            pitch = (0.28 + 0.08 * quadPace) * throwP;
            roll = -0.14 * throwP;
          } else if (ts.fly && i === ts.tg) {
            const u = Math.min(1, ts.t / ts.fd);
            if (u > 0.72) {
              const readyP = Math.sin(((u - 0.72) / 0.28) * Math.PI);
              pitch = 0.14 * readyP;
              pyOff = 0.10 * readyP;
            }
          }

          d.position.set(p.x, p.y + pyOff, p.z);
          d.rotation.set(pitch, p.yaw, roll);
          d.scale.setScalar(1);
          d.updateMatrix();
          sMesh.setMatrixAt(p.idx, d.matrix);
        }
      }
      sMesh.instanceMatrix.needsUpdate = true;
      trailMesh.instanceMatrix.needsUpdate = true;
    };
    updateFrisbee(0, 0, null);
    if (Array.isArray(ctx.animatables)) ctx.animatables.push({ update: updateFrisbee });
  }

  // 2) 12 Mallard Ducks Gliding with Soft V-Wakes on Beebe Lake (4 InstancedMeshes)
  {
    const beebeSamples = [
      [500, -430], [560, -420], [620, -400], [660, -360], [700, -330],
      [600, -380], [540, -440], [680, -400], [720, -300], [760, -260],
    ].map(([bx, bz]) => getHeight(bx, bz)).sort((a, b) => a - b);
    const lakeY = (beebeSamples[4] + beebeSamples[5]) * 0.5 + 0.36;

    const flocks = [
      { cx: 560, cz: -425, rx: 24, rz: 11, rot: 0.35, omega: 0.05, count: 5, theta0: 0.0 },
      { cx: 720, cz: -322, rx: 20, rz: 13, rot: -0.6, omega: -0.06, count: 4, theta0: 2.1 },
      { cx: 640, cz: -392, rx: 16, rz: 9, rot: 0.2, omega: 0.07, count: 3, theta0: 4.2 },
    ];
    const duckList = [];
    for (const fl of flocks) {
      const cosR = Math.cos(fl.rot);
      const sinR = Math.sin(fl.rot);
      const sign = Math.sign(fl.omega);
      for (let k = 0; k < fl.count; k++) {
        duckList.push({ fl, k, cosR, sinR, sign });
      }
    }
    const DUCK_COUNT = duckList.length; // 12

    const dBodySphere = new THREE.SphereGeometry(0.17, 7, 5);
    dBodySphere.scale(0.85, 0.5, 1.45);
    const dTail = new THREE.ConeGeometry(0.06, 0.14, 4);
    dTail.rotateX(-Math.PI / 2);
    dTail.translate(0, 0.02, -0.24);
    const duckBodyGeo = mergeGeometries([dBodySphere, dTail]);
    dBodySphere.dispose();
    dTail.dispose();

    const duckHeadGeo = new THREE.SphereGeometry(0.075, 6, 5);
    duckHeadGeo.translate(0, 0.19, 0.21);

    const duckBillGeo = new THREE.BoxGeometry(0.05, 0.02, 0.09);
    duckBillGeo.translate(0, 0.17, 0.3);

    const wakeGeo = new THREE.PlaneGeometry(1.1, 1.8);
    wakeGeo.rotateX(-Math.PI / 2);
    wakeGeo.translate(0, 0, -0.9);

    const makeWakeAlphaMap = () => {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#000000';
      g.fillRect(0, 0, 128, 256);

      // Diverging soft V-wake: apex at bottom (+Z near duck), widening toward top (-Z trailing)
      const grad = g.createLinearGradient(0, 248, 0, 16);
      grad.addColorStop(0, 'rgba(255,255,255,0.9)');
      grad.addColorStop(0.55, 'rgba(255,255,255,0.45)');
      grad.addColorStop(1, 'rgba(255,255,255,0.0)');
      g.strokeStyle = grad;
      g.lineCap = 'round';

      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(64, 244);
      g.lineTo(14, 22);
      g.moveTo(64, 244);
      g.lineTo(114, 22);
      g.stroke();

      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(64, 240);
      g.lineTo(36, 54);
      g.moveTo(64, 240);
      g.lineTo(92, 54);
      g.stroke();

      return new THREE.CanvasTexture(c);
    };

    const duckBodyMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const duckHeadMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const duckBillMat = new THREE.MeshLambertMaterial({ color: '#e0a020' });
    const wakeMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      alphaMap: makeWakeAlphaMap() || undefined,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    // Per-duck wake opacity (instanceColor carries no alpha)
    const wakeAlpha = new THREE.InstancedBufferAttribute(new Float32Array(DUCK_COUNT).fill(1), 1);
    wakeAlpha.setUsage(THREE.DynamicDrawUsage);
    wakeGeo.setAttribute('aWakeAlpha', wakeAlpha);
    wakeMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aWakeAlpha;\nvarying float vWakeAlpha;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWakeAlpha = aWakeAlpha;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vWakeAlpha;')
        .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a *= vWakeAlpha;');
    };

    const duckBodyMesh = new THREE.InstancedMesh(duckBodyGeo, duckBodyMat, DUCK_COUNT);
    const duckHeadMesh = new THREE.InstancedMesh(duckHeadGeo, duckHeadMat, DUCK_COUNT);
    const duckBillMesh = new THREE.InstancedMesh(duckBillGeo, duckBillMat, DUCK_COUNT);
    const duckWakeMesh = new THREE.InstancedMesh(wakeGeo, wakeMat, DUCK_COUNT);

    const dCol = new THREE.Color();
    for (let i = 0; i < DUCK_COUNT; i++) {
      const isDrake = i % 2 === 0;
      duckBodyMesh.setColorAt(i, dCol.set(isDrake ? '#a4a29a' : '#8b6a48'));
      duckHeadMesh.setColorAt(i, dCol.set(isDrake ? '#1f5a2e' : '#7a5a3c'));
    }
    duckBodyMesh.instanceColor.needsUpdate = true;
    duckHeadMesh.instanceColor.needsUpdate = true;

    [duckBodyMesh, duckHeadMesh, duckBillMesh, duckWakeMesh].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      wildlifeGroup.add(m);
    });

    const duckDummy = new THREE.Object3D();
    duckDummy.rotation.order = 'YXZ';

    const updateDucks = (elapsed) => {
      const t = elapsed || 0;
      for (let i = 0; i < DUCK_COUNT; i++) {
        const d = duckList[i];
        const fl = d.fl;
        // Paddle-and-glide surge; its analytic derivative gives the true local speed
        const surgePh = t * 0.5 + d.k * 0.5 + fl.theta0;
        const theta = fl.theta0 + fl.omega * (t + 0.7 * Math.sin(surgePh)) - d.sign * d.k * 0.09;
        const omegaNow = Math.abs(fl.omega) * (1 + 0.35 * Math.cos(surgePh));
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        const lx = fl.rx * cosT;
        const lz = fl.rz * sinT;
        const tx = -fl.rx * sinT * d.sign;
        const tz = fl.rz * cosT * d.sign;

        const wtx = tx * d.cosR - tz * d.sinR;
        const wtz = tx * d.sinR + tz * d.cosR;
        const tLen = Math.hypot(wtx, wtz) || 1;
        const wobble = 0.25 * Math.sin(t * 0.8 + d.k);
        const wx = fl.cx + lx * d.cosR - lz * d.sinR + (-wtz / tLen) * wobble;
        const wz = fl.cz + lx * d.sinR + lz * d.cosR + (wtx / tLen) * wobble;

        const yaw = Math.atan2(wtx, wtz);
        const bob = 0.015 * Math.sin(t * 1.6 + d.k);
        const roll = 0.04 * Math.sin(t * 1.3 + d.k);

        duckDummy.position.set(wx, lakeY + 0.03 + bob, wz);
        duckDummy.rotation.set(0, yaw, roll);
        duckDummy.updateMatrix();
        duckBodyMesh.setMatrixAt(i, duckDummy.matrix);

        // Gentle paddling nod with an occasional slow dabble toward the water
        const dab = Math.max(0, (Math.sin(t * 0.23 + d.k * 1.9 + fl.theta0) - 0.84) / 0.16);
        const dabble = dab * dab * (3 - 2 * dab);
        const nod = 0.06 * Math.sin(t * 2.4 + d.k * 1.3);
        duckDummy.rotation.set(nod * (1 - dabble) + (0.46 + 0.05 * Math.sin(t * 5 + d.k)) * dabble, yaw, roll);
        duckDummy.updateMatrix();
        duckHeadMesh.setMatrixAt(i, duckDummy.matrix);
        duckBillMesh.setMatrixAt(i, duckDummy.matrix);

        duckDummy.position.set(wx, lakeY + 0.012, wz);
        duckDummy.rotation.set(0, yaw, 0);
        const wakeN = Math.min(1, (omegaNow * tLen) / 1.5);
        duckDummy.scale.set(0.62 + 0.5 * wakeN, 1, 0.45 + 0.8 * wakeN);
        duckDummy.updateMatrix();
        duckWakeMesh.setMatrixAt(i, duckDummy.matrix);
        duckDummy.scale.set(1, 1, 1);
        wakeAlpha.array[i] = 0.25 + 0.95 * wakeN;
      }
      duckBodyMesh.instanceMatrix.needsUpdate = true;
      duckHeadMesh.instanceMatrix.needsUpdate = true;
      duckBillMesh.instanceMatrix.needsUpdate = true;
      duckWakeMesh.instanceMatrix.needsUpdate = true;
      wakeAlpha.needsUpdate = true;
    };

    updateDucks(0);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateDucks });
    }

    // 3) 6 Instanced Beebe Lake Winter Skaters (2 InstancedMeshes, visible only when weather === 'snow')
    {
      const skaterGroup = new THREE.Group();
      skaterGroup.name = 'BeebeWinterSkaters';
      skaterGroup.userData.dynamic = true;
      skaterGroup.visible = false;
      wildlifeGroup.add(skaterGroup);

      const SKATER_COUNT = 6;
      const skLegs = new THREE.BoxGeometry(0.34, 0.74, 0.22);
      skLegs.translate(0, 0.37, 0);
      const skTorso = new THREE.BoxGeometry(0.46, 0.62, 0.30);
      skTorso.translate(0, 1.04, 0);
      const skBodyGeo = mergeGeometries([skLegs, skTorso]);
      skLegs.dispose();
      skTorso.dispose();
      const skHeadGeo = new THREE.SphereGeometry(0.16, 7, 6);
      skHeadGeo.translate(0, 1.50, 0);
      const skWinterGeo = createWinterGearGeometry(1.50, 0);

      const skBodyMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
      const skHeadMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
      const skWinterMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
      const skBodyMesh = new THREE.InstancedMesh(skBodyGeo, skBodyMat, SKATER_COUNT);
      const skHeadMesh = new THREE.InstancedMesh(skHeadGeo, skHeadMat, SKATER_COUNT);
      const skWinterMesh = new THREE.InstancedMesh(skWinterGeo, skWinterMat, SKATER_COUNT);

      const skPalette = ['#B31B1B', '#1e3a5f', '#edeae2', '#2d5a3b', '#c92a2a', '#d99b26'];
      const skSkinPalette = ['#f0c8a0', '#d8a682', '#c58c64', '#e5b995', '#9a6244', '#d8a682'];
      const skWinterPalette = ['#B31B1B', '#edeae2', '#e0a82e', '#9E1616', '#f2ece0', '#d99b26'];
      const skCol = new THREE.Color();
      for (let i = 0; i < SKATER_COUNT; i++) {
        skBodyMesh.setColorAt(i, skCol.set(skPalette[i % skPalette.length]));
        skHeadMesh.setColorAt(i, skCol.set(skSkinPalette[i % skSkinPalette.length]));
        skWinterMesh.setColorAt(i, skCol.set(skWinterPalette[i % skWinterPalette.length]));
      }
      skBodyMesh.instanceColor.needsUpdate = true;
      skHeadMesh.instanceColor.needsUpdate = true;
      skWinterMesh.instanceColor.needsUpdate = true;

      [skBodyMesh, skHeadMesh, skWinterMesh].forEach((m) => {
        m.frustumCulled = false;
        m.castShadow = false;
        m.receiveShadow = false;
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        skaterGroup.add(m);
      });

      const skaterDummy = new THREE.Object3D();
      skaterDummy.rotation.order = 'YXZ';
      const skCx = 555;
      const skCz = -420;
      const skRx = 18;
      const skRz = 9;

      const updateSkaters = (elapsed, _dt, wState) => {
        const isWinter = wState?.weather === 'winter' || wState?.weather === 'snow';
        skaterGroup.visible = isWinter;
        if (!isWinter) return;

        const t = elapsed || 0;
        for (let i = 0; i < SKATER_COUNT; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const speed = (0.16 + (i % 3) * 0.03) * dir;
          const radScale = 0.78 + (i % 3) * 0.11;
          const theta = (i / SKATER_COUNT) * Math.PI * 2 + t * speed;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);

          const x = skCx + skRx * radScale * cosT;
          const z = skCz + skRz * radScale * sinT;
          const tx = -skRx * radScale * sinT * dir;
          const tz = skRz * radScale * cosT * dir;
          const yaw = Math.atan2(tx, tz);
          const glideLean = Math.sin(t * 2.6 + i * 1.1) * 0.14;

          skaterDummy.position.set(x, lakeY + 0.04, z);
          skaterDummy.rotation.set(0.08, yaw, glideLean);
          skaterDummy.updateMatrix();
          skBodyMesh.setMatrixAt(i, skaterDummy.matrix);
          skHeadMesh.setMatrixAt(i, skaterDummy.matrix);
          skWinterMesh.setMatrixAt(i, skaterDummy.matrix);
        }
        skBodyMesh.instanceMatrix.needsUpdate = true;
        skHeadMesh.instanceMatrix.needsUpdate = true;
        skWinterMesh.instanceMatrix.needsUpdate = true;
      };

      updateSkaters(0, 0, null);
      if (Array.isArray(ctx.animatables)) {
        ctx.animatables.push({ update: updateSkaters });
      }
    }
  }

  // =========================================================================
  // Slope Day Concert Crowd (36 instanced cheering students, dynamic) & Rim Pennant Bunting (static)
  // =========================================================================
  {
    // Static Carnelian/white festival pennant bunting poles along Libe Slope rim (x = -118, z = 56..108)
    const rimPoleZs = [56, 69, 82, 95, 108];
    const rimX = -118;
    const poleHeights = [];
    rimPoleZs.forEach((pz) => {
      const py = getHeight(rimX, pz);
      poleHeights.push(py);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 4.4, 6), ironMat);
      pole.position.set(rimX, py + 2.0, pz); // sunk -0.2m into slope
      pole.castShadow = true;
      group.add(pole);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), redMat);
      finial.position.set(rimX, py + 4.24, pz);
      group.add(finial);
    });
    for (let s = 0; s < rimPoleZs.length - 1; s++) {
      const z0 = rimPoleZs[s];
      const z1 = rimPoleZs[s + 1];
      const y0 = poleHeights[s] + 4.05;
      const y1 = poleHeights[s + 1] + 4.05;
      const dz = z1 - z0;
      const dy = y1 - y0;
      const spanLen = Math.hypot(dz, dy);
      const cord = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, spanLen), ironMat);
      cord.position.set(rimX, (y0 + y1) * 0.5 - 0.12, (z0 + z1) * 0.5);
      cord.rotation.x = -Math.atan2(dy, dz);
      group.add(cord);

      const flagsPerSpan = 8;
      for (let f = 0; f < flagsPerSpan; f++) {
        const u = (f + 0.5) / flagsPerSpan;
        const fz = z0 + dz * u;
        const sag = Math.sin(u * Math.PI) * 0.42;
        const fy = y0 + dy * u - sag - 0.24;
        const flag = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 0.48, 3),
          (s + f) % 2 === 0 ? redMat : whiteMat
        );
        flag.position.set(rimX, fy, fz);
        flag.rotation.z = Math.PI;
        flag.rotation.y = Math.PI / 2;
        group.add(flag);
      }
    }

    // Dynamic 36-student Slope Day Concert Crowd facing west toward stage at (-215, 85)
    const crowdGroup = new THREE.Group();
    crowdGroup.name = 'SlopeDayConcertCrowd';
    crowdGroup.userData.dynamic = true;
    group.add(crowdGroup);

    const CROWD_COUNT = 36;
    const cLegPart = new THREE.BoxGeometry(0.36, 0.78, 0.22);
    cLegPart.translate(0, 0.39, 0);
    const cTorsoPart = new THREE.BoxGeometry(0.46, 0.60, 0.28);
    cTorsoPart.translate(0, 1.06, 0);
    const crowdTorsoGeo = mergeGeometries([cLegPart, cTorsoPart]);
    cLegPart.dispose();
    cTorsoPart.dispose();

    const crowdHeadGeo = new THREE.SphereGeometry(0.155, 7, 6);
    const cArmL = new THREE.BoxGeometry(0.11, 0.56, 0.11);
    cArmL.rotateZ(0.28);
    cArmL.translate(-0.30, 0.26, 0.04);
    const cArmR = new THREE.BoxGeometry(0.11, 0.56, 0.11);
    cArmR.rotateZ(-0.28);
    cArmR.translate(0.30, 0.26, 0.04);
    const crowdArmsGeo = mergeGeometries([cArmL, cArmR]);
    cArmL.dispose();
    cArmR.dispose();

    const crowdTorsoMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const crowdHeadMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const crowdArmsMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const crowdWinterGeo = createWinterGearGeometry(0, 0);
    const crowdWinterMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });

    const crowdTorsoMesh = new THREE.InstancedMesh(crowdTorsoGeo, crowdTorsoMat, CROWD_COUNT);
    const crowdHeadMesh = new THREE.InstancedMesh(crowdHeadGeo, crowdHeadMat, CROWD_COUNT);
    const crowdArmsMesh = new THREE.InstancedMesh(crowdArmsGeo, crowdArmsMat, CROWD_COUNT);
    const crowdWinterMesh = new THREE.InstancedMesh(crowdWinterGeo, crowdWinterMat, CROWD_COUNT);
    crowdWinterMesh.visible = false;

    [crowdTorsoMesh, crowdHeadMesh, crowdArmsMesh, crowdWinterMesh].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      crowdGroup.add(m);
    });

    const crowdColors = ['#B31B1B', '#edeae2', '#233b5d', '#2e5b3a', '#e0a82e', '#9E1616'];
    const crowdSkins = ['#f0c8a0', '#d8a682', '#c58c64', '#9a6244', '#e5b995', '#7b4b32'];
    const crowdWinterColors = ['#B31B1B', '#edeae2', '#e0a82e', '#9E1616', '#f2ece0', '#d99b26'];
    const cCol = new THREE.Color();
    const crowdSpecs = [];
    let cSeed = 1901;
    const cRand = () => {
      cSeed = (cSeed * 1664525 + 1013904223) >>> 0;
      return cSeed / 4294967296;
    };

    for (let i = 0; i < CROWD_COUNT; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const x = -194 + (col + 0.15 + cRand() * 0.7) * (36 / 6);
      const z = 66 + (row + 0.15 + cRand() * 0.7) * (38 / 6);
      const y = getHeight(x, z);
      const yaw = Math.atan2(-215 - x, 85 - z) + (cRand() - 0.5) * 0.22;
      crowdSpecs.push({
        x,
        y,
        z,
        yaw,
        phase: cRand() * Math.PI * 2,
        freq: 4.4 + cRand() * 1.4,
      });
      const shirtHex = crowdColors[i % crowdColors.length];
      crowdTorsoMesh.setColorAt(i, cCol.set(shirtHex));
      crowdArmsMesh.setColorAt(i, cCol.set(shirtHex));
      crowdHeadMesh.setColorAt(i, cCol.set(crowdSkins[i % crowdSkins.length]));
      crowdWinterMesh.setColorAt(i, cCol.set(crowdWinterColors[i % crowdWinterColors.length]));
    }
    crowdTorsoMesh.instanceColor.needsUpdate = true;
    crowdArmsMesh.instanceColor.needsUpdate = true;
    crowdHeadMesh.instanceColor.needsUpdate = true;
    crowdWinterMesh.instanceColor.needsUpdate = true;

    const crowdDummy = new THREE.Object3D();
    crowdDummy.rotation.order = 'YXZ';

    const updateSlopeCrowd = (elapsed, _dt, wState) => {
      const t = elapsed || 0;
      const rainDamp = wState?.weather === 'rain' ? 0.55 : 1.0;
      const isWinter = wState?.weather === 'winter' || wState?.weather === 'snow';
      crowdWinterMesh.visible = isWinter;
      for (let i = 0; i < CROWD_COUNT; i++) {
        const s = crowdSpecs[i];
        const bounce = Math.abs(Math.sin(t * s.freq + s.phase)) * 0.14 * rainDamp;
        const armSway = Math.sin(t * s.freq * 0.5 + s.phase) * 0.26 * rainDamp;
        const armLift = Math.sin(t * s.freq + s.phase) * 0.18 * rainDamp;

        crowdDummy.position.set(s.x, s.y + bounce, s.z);
        crowdDummy.rotation.set(0, s.yaw, 0);
        crowdDummy.updateMatrix();
        crowdTorsoMesh.setMatrixAt(i, crowdDummy.matrix);

        crowdDummy.position.set(s.x, s.y + 1.52 + bounce, s.z);
        crowdDummy.rotation.set(0, s.yaw, armSway * 0.25);
        crowdDummy.updateMatrix();
        crowdHeadMesh.setMatrixAt(i, crowdDummy.matrix);
        if (isWinter) {
          crowdWinterMesh.setMatrixAt(i, crowdDummy.matrix);
        }

        crowdDummy.position.set(s.x, s.y + 1.28 + bounce, s.z);
        crowdDummy.rotation.set(armLift, s.yaw, armSway);
        crowdDummy.updateMatrix();
        crowdArmsMesh.setMatrixAt(i, crowdDummy.matrix);
      }
      crowdTorsoMesh.instanceMatrix.needsUpdate = true;
      crowdHeadMesh.instanceMatrix.needsUpdate = true;
      crowdArmsMesh.instanceMatrix.needsUpdate = true;
      if (isWinter) crowdWinterMesh.instanceMatrix.needsUpdate = true;
    };

    updateSlopeCrowd(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateSlopeCrowd });
    }
  }

  // =========================================================================
  // Cornell Traditions Static Vignettes (auto-batched by optimizeStaticGroup, 0 PointLights)
  // 1) Rand Hall AAP Dragon Day Workshop at (135, -328)
  // 2) Engineering Quad Phoenix Rivalry Cart at (104, 360)
  // 3) Ezra's Tunnel Historic Gorge Overlook at (412, -478)
  // 4) McGraw Chimes Listening & Request Kiosk at (-22, 48)
  // =========================================================================
  {
    const dragonGreenMat = new THREE.MeshStandardMaterial({ color: '#169c52', roughness: 0.65, flatShading: true });
    const dragonDarkMat = new THREE.MeshStandardMaterial({ color: '#0d6b38', roughness: 0.72, flatShading: true });
    const dragonEyeMat = new THREE.MeshStandardMaterial({
      color: '#ffd166',
      emissive: new THREE.Color('#f5b82e'),
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    const phoenixAmberMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: new THREE.Color('#d97706'),
      emissiveIntensity: 0.35,
      roughness: 0.45,
      flatShading: true,
    });
    const phoenixGoldMat = new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.35, flatShading: true });
    const shalePortalMat = new THREE.MeshStandardMaterial({ color: '#54524b', roughness: 0.94, flatShading: true });
    const tunnelDarkMat = new THREE.MeshStandardMaterial({ color: '#0b0d10', roughness: 0.98 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: '#b08a47', roughness: 0.34, metalness: 0.72 });

    // --- 1) Rand Hall AAP Dragon Fabrication Courtyard at (135, -328) ---
    {
      const dx = 135, dz = -328;
      const dy = getHeight(dx, dz);
      const dg = new THREE.Group();
      dg.position.set(dx, dy, dz);
      dg.rotation.y = -0.35;

      // Timber sawhorse cradle (legs sunk -0.2m into terrain)
      for (const sx of [-1.45, 1.45]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 1.9), woodMat);
        beam.position.set(sx, 0.88, 0);
        beam.castShadow = true;
        dg.add(beam);
        for (const [lz, tilt] of [[-0.78, 0.16], [0.78, -0.16]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.18, 0.12), woodMat);
          leg.position.set(sx, 0.36, lz); // bottom reaches -0.23m
          leg.rotation.x = tilt;
          dg.add(leg);
        }
      }
      for (const rz of [-0.52, 0.52]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.12), woodMat);
        rail.position.set(0, 0.98, rz);
        dg.add(rail);
      }

      // Low-poly emerald-green sculpted Dragon Day head & jaw
      const headCore = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, 1.35), dragonGreenMat);
      headCore.position.set(1.1, 1.65, 0);
      headCore.castShadow = true;
      dg.add(headCore);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.68, 0.95), dragonGreenMat);
      snout.position.set(2.25, 1.62, 0);
      snout.castShadow = true;
      dg.add(snout);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.32, 0.84), dragonDarkMat);
      jaw.position.set(2.15, 1.06, 0);
      jaw.rotation.z = -0.18;
      dg.add(jaw);
      // Brow ridges, horns & golden eyes
      for (const ez of [-0.52, 0.52]) {
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.24), dragonDarkMat);
        brow.position.set(1.45, 2.24, ez);
        dg.add(brow);
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.18), dragonEyeMat);
        eye.position.set(1.62, 1.92, ez * 1.18);
        dg.add(eye);
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 5), whiteMat);
        horn.position.set(0.68, 2.52, ez * 0.95);
        horn.rotation.z = 0.58;
        dg.add(horn);
      }
      // White fangs along snout
      for (const fx of [1.85, 2.25, 2.65]) {
        for (const fz of [-0.36, 0.36]) {
          const fang = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 4), whiteMat);
          fang.position.set(fx, 1.24, fz);
          fang.rotation.z = Math.PI;
          dg.add(fang);
        }
      }
      // Ribbed papier-mache neck frame + Carnelian dorsal spines
      for (let r = 0; r < 5; r++) {
        const rx = -1.65 + r * 0.62;
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.62 - r * 0.03, 0.08, 5, 8), r % 2 === 0 ? dragonGreenMat : dragonDarkMat);
        rib.position.set(rx, 1.56, 0);
        rib.rotation.y = Math.PI / 2;
        rib.castShadow = true;
        dg.add(rib);
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 4), redMat);
        spine.position.set(rx, 2.34, 0);
        spine.rotation.z = 0.22;
        dg.add(spine);
      }

      // Stacked emerald scale panels & paint buckets beside sawhorse
      for (let p = 0; p < 3; p++) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.78), p % 2 === 0 ? dragonGreenMat : dragonDarkMat);
        panel.position.set(-2.35, 0.04 + p * 0.085, 1.15);
        panel.rotation.y = 0.18 * p;
        dg.add(panel);
      }
      [[-1.8, 1.65, dragonGreenMat], [-1.35, 1.85, redMat], [-0.95, 1.6, dragonDarkMat]].forEach(([bx, bz, pMat]) => {
        const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.44, 8), brushedSteelMat);
        bucket.position.set(bx, 0.12, bz); // sunk slightly
        dg.add(bucket);
        const paintTop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 8), pMat);
        paintTop.position.set(bx, 0.34, bz);
        dg.add(paintTop);
      });

      // Standing A-frame workshop sign (legs sunk -0.2m)
      const signG = new THREE.Group();
      signG.position.set(2.4, 0, 1.95);
      signG.rotation.y = -0.35;
      const aLegF = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.48, 0.08), woodMat);
      aLegF.position.set(0, 0.52, 0.22);
      aLegF.rotation.x = -0.2;
      signG.add(aLegF);
      const aLegB = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.48, 0.08), woodMat);
      aLegB.position.set(0, 0.52, -0.22);
      aLegB.rotation.x = 0.2;
      signG.add(aLegB);
      const dragonSignTex = createSignCanvas(['AAP DRAGON DAY', 'RAND HALL WORKSHOP', 'MARCH PARADE PREP'], '#101412', '#169c52');
      const dragonSignFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.32, 0.72),
        new THREE.MeshBasicMaterial({ map: dragonSignTex })
      );
      dragonSignFace.position.set(0, 0.78, 0.29);
      dragonSignFace.rotation.x = -0.2;
      signG.add(dragonSignFace);
      dg.add(signG);

      group.add(dg);
    }

    // --- 2) Engineering Quad Phoenix Rivalry Cart at (104, 360) ---
    {
      const px = 104, pz = 360;
      const py = getHeight(px, pz);
      const pg = new THREE.Group();
      pg.position.set(px, py, pz);
      pg.rotation.y = 0.45;

      // Grounded chock plinths sunk -0.2m + wheeled timber parade frame
      const chock = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 1.9), stoneMat);
      chock.position.set(0, -0.02, 0); // sinks -0.23m into terrain
      pg.add(chock);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.18, 1.85), woodMat);
      deck.position.set(0, 0.62, 0);
      deck.castShadow = true;
      pg.add(deck);
      for (const [wx, wz] of [[-1.05, -0.96], [1.05, -0.96], [-1.05, 0.96], [1.05, 0.96]]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 10), ironMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.42, wz);
        pg.add(wheel);
      }

      // Pedestal & low-poly crimson/amber stylized Phoenix crest
      const phBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.65, 8), slateMat);
      phBase.position.set(0, 1.02, 0);
      pg.add(phBase);
      const phBody = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.75, 5), redMat);
      phBody.position.set(0, 2.08, 0);
      phBody.rotation.z = -0.15;
      phBody.castShadow = true;
      pg.add(phBody);
      const phHead = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), phoenixAmberMat);
      phHead.position.set(0.24, 3.05, 0);
      pg.add(phHead);
      const phBeak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), phoenixGoldMat);
      phBeak.position.set(0.58, 3.02, 0);
      phBeak.rotation.z = -Math.PI / 2;
      pg.add(phBeak);
      // Swept crimson & amber wing feathers
      for (const side of [-1, 1]) {
        for (let f = 0; f < 3; f++) {
          const wing = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 1.35 + f * 0.24, 0.12),
            f % 2 === 0 ? redMat : phoenixAmberMat
          );
          wing.position.set(-0.18 - f * 0.12, 2.25 + f * 0.28, side * (0.68 + f * 0.38));
          wing.rotation.x = side * (0.58 + f * 0.18);
          wing.rotation.z = 0.24;
          wing.castShadow = true;
          pg.add(wing);
        }
      }
      // Flaring golden tail plumes
      for (let t = -1; t <= 1; t++) {
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.15, 4), t === 0 ? phoenixGoldMat : phoenixAmberMat);
        plume.position.set(-0.78, 1.48, t * 0.28);
        plume.rotation.z = 0.95;
        pg.add(plume);
      }

      // Engineering Phoenix rivalry sign (legs sunk -0.2m)
      const pSignG = new THREE.Group();
      pSignG.position.set(2.05, 0, 1.15);
      pSignG.rotation.y = -0.35;
      for (const lx of [-0.58, 0.58]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.65, 0.08), ironMat);
        post.position.set(lx, 0.60, 0); // sunk -0.22m
        pSignG.add(post);
      }
      const pSignTex = createSignCanvas(['ENG QUAD RIVALRY', 'THE PHOENIX RISES', 'DRAGON DAY'], '#181112', '#B31B1B');
      const pSignBoard = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.78, 0.07), slateMat);
      pSignBoard.position.set(0, 1.12, 0);
      pSignG.add(pSignBoard);
      const pSignFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.4, 0.7),
        new THREE.MeshBasicMaterial({ map: pSignTex })
      );
      pSignFace.position.set(0, 1.12, 0.04);
      pSignG.add(pSignFace);
      pg.add(pSignG);

      group.add(pg);
    }

    // --- 3) Ezra's Tunnel Historic Gorge Overlook at (412, -478) ---
    {
      const ex = 412, ez = -478;
      const ey = getHeight(ex, ez);
      const eg = new THREE.Group();
      eg.position.set(ex, ey, ez);
      eg.rotation.y = 0.35;

      // Weathered Ithaca-shale stone arch portal sunk -0.45m into gorge bank
      const portalL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.6, 2.2), shalePortalMat);
      portalL.position.set(-1.65, 1.35, -1.2);
      portalL.castShadow = true;
      eg.add(portalL);
      const portalR = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.6, 2.2), shalePortalMat);
      portalR.position.set(1.65, 1.35, -1.2);
      portalR.castShadow = true;
      eg.add(portalR);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.95, 1.15, 2.4), shalePortalMat);
      lintel.position.set(0, 3.45, -1.2);
      lintel.castShadow = true;
      eg.add(lintel);
      const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.92, 2.52), stoneMat);
      keystone.position.set(0, 3.35, -1.2);
      eg.add(keystone);

      // Recessed dark tunnel opening & iron safety grate bars
      const tunnelRecess = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.95, 1.6), tunnelDarkMat);
      tunnelRecess.position.set(0, 1.25, -1.35);
      eg.add(tunnelRecess);
      for (let gx = -0.8; gx <= 0.81; gx += 0.32) {
        const vBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.0, 5), ironMat);
        vBar.position.set(gx, 1.35, -0.42);
        eg.add(vBar);
      }
      for (const gy of [0.85, 1.85, 2.65]) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.06, 0.06), ironMat);
        hBar.position.set(0, gy, -0.42);
        eg.add(hBar);
      }

      // Wooden gorge viewing rail (posts sunk -0.25m)
      for (const rx of [-3.2, -1.6, 0, 1.6, 3.2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), woodMat);
        post.position.set(rx, 0.42, 2.35);
        eg.add(post);
      }
      for (const ry of [0.62, 1.05]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.09, 0.11), woodMat);
        rail.position.set(0, ry, 2.35);
        eg.add(rail);
      }

      // Cornell historic plaque pedestal (sunk -0.25m)
      const plaqueBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.65, 0.55), limestoneMat);
      plaqueBase.position.set(2.8, 0.06, 1.15);
      eg.add(plaqueBase);
      const plaquePost = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.05, 0.18), slateMat);
      plaquePost.position.set(2.8, 0.88, 1.15);
      eg.add(plaquePost);
      const ezraSignTex = createSignCanvas(["EZRA'S TUNNEL · 1831", 'BLASTED BY EZRA CORNELL', 'FALL CREEK RACEWAY'], '#14171c', '#B31B1B');
      const ezraFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.32, 0.72),
        new THREE.MeshBasicMaterial({ map: ezraSignTex })
      );
      ezraFace.position.set(2.8, 0.96, 1.25);
      eg.add(ezraFace);

      group.add(eg);
    }

    // --- 4) McGraw Chimes Listening & Request Kiosk at (-22, 48) ---
    {
      const kx = -22, kz = 48;
      const ky = getHeight(kx, kz);
      const kg = new THREE.Group();
      kg.position.set(kx, ky, kz);
      kg.rotation.y = -Math.PI / 2; // face toward McGraw Tower (-36.4, 47.8)

      // Limestone plinth sunk -0.25m into terrain
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.62, 0.65), limestoneMat);
      plinth.position.set(0, 0.06, 0);
      kg.add(plinth);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.34, 2.05, 0.36), slateMat);
      body.position.set(0, 1.38, 0);
      body.castShadow = true;
      kg.add(body);
      for (const rx of [-0.69, 0.69]) {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.96, 0.3), redMat);
        trim.position.set(rx, 1.38, 0);
        kg.add(trim);
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.48), limestoneMat);
      cap.position.set(0, 2.46, 0);
      kg.add(cap);

      // Small bronze bell finial crowning the kiosk
      const bellRim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.34, 10), bronzeMat);
      bellRim.position.set(0, 2.74, 0);
      kg.add(bellRim);
      const bellCrown = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bronzeMat);
      bellCrown.position.set(0, 2.92, 0);
      kg.add(bellCrown);

      const chimesSignTex = createSignCanvas(['MCGRAW CHIMES · 21 BELLS', 'DAILY CONCERTS · 161 STEPS', 'STEP UP TO RING BELLS'], '#14171c', '#B31B1B');
      const chimesSignMat = new THREE.MeshBasicMaterial({ map: chimesSignTex });
      const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.68), chimesSignMat);
      frontFace.position.set(0, 1.62, 0.19);
      kg.add(frontFace);
      const backFace = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.68), chimesSignMat);
      backFace.position.set(0, 1.62, -0.19);
      backFace.rotation.y = Math.PI;
      kg.add(backFace);

      group.add(kg);

      // 2 angled cedar-and-iron listening benches flanking the kiosk facing McGraw Tower (-36.4, 47.8)
      addBench(-19.5, 44.2, -Math.PI / 2 - 0.28);
      addBench(-19.5, 51.8, -Math.PI / 2 + 0.28);
    }
  }

  // =========================================================================
  // Arts Quad Study Circles: static quilts, books & coffee + 24 instanced seated students
  // =========================================================================
  {
    const studyCircles = [
      { cx: -11, cz: -190, count: 5, rot: 0.3 },
      { cx: 34, cz: -172, count: 5, rot: -0.4 },
      { cx: -13, cz: -98, count: 5, rot: 0.9 },
      { cx: 36, cz: -92, count: 5, rot: 0.1 },
      { cx: 8, cz: -225, count: 4, rot: -0.7 },
    ];
    const SEAT_RADIUS = 1.55;
    const STUDY_COUNT = studyCircles.reduce((sum, c) => sum + c.count, 0);

    const QUILT_CELLS = 8;
    const quiltMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    const quiltPalettes = [
      ['#B31B1B', '#edeae2'],
      ['#233b5d', '#cbc4b6'],
      ['#2e5b3a', '#edeae2'],
      ['#4a5160', '#B31B1B'],
      ['#B31B1B', '#242830'],
    ];
    const coverMats = [redMat, recycleBlueMat, slateMat, limestoneMat];
    const quiltCol = new THREE.Color();

    const buildQuilt = ({ cx, cz, rot }, palette) => {
      const geo = new THREE.PlaneGeometry(4.2, 4.2, QUILT_CELLS, QUILT_CELLS).toNonIndexed();
      geo.rotateX(-Math.PI / 2);
      geo.rotateY(rot);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const wx = cx + pos.getX(i);
        const wz = cz + pos.getZ(i);
        pos.setXYZ(i, wx, getHeight(wx, wz) + 0.05, wz);
        const cell = Math.floor(i / 6); // two triangles per quilt patch
        const patch = (Math.floor(cell / QUILT_CELLS) + (cell % QUILT_CELLS)) % 2;
        quiltCol.set(palette[patch]).toArray(colors, i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const quilt = new THREE.Mesh(geo, quiltMat);
      quilt.receiveShadow = true;
      group.add(quilt);
    };

    const bookGeo = new THREE.BoxGeometry(0.34, 0.06, 0.25);
    const cupGeo = new THREE.CylinderGeometry(0.05, 0.038, 0.14, 8);
    const lidGeo = new THREE.CylinderGeometry(0.054, 0.054, 0.02, 8);
    studyCircles.forEach((circle, cIdx) => {
      buildQuilt(circle, quiltPalettes[cIdx]);
      for (let s = 0; s < 2; s++) {
        const ang = circle.rot + s * Math.PI + 0.5;
        const bx = circle.cx + Math.cos(ang) * 0.38;
        const bz = circle.cz + Math.sin(ang) * 0.38;
        const by = getHeight(bx, bz) + 0.05;
        for (let b = 0; b < 3 - s; b++) {
          const book = new THREE.Mesh(bookGeo, coverMats[(cIdx + s + b) % coverMats.length]);
          book.position.set(bx, by + 0.025 + b * 0.06, bz);
          book.rotation.y = ang + b * 0.35;
          group.add(book);
        }
      }
      for (let c = 0; c < 3; c++) {
        const ang = circle.rot + 1.6 + c * 2.1;
        const px = circle.cx + Math.cos(ang) * 0.72;
        const pz = circle.cz + Math.sin(ang) * 0.72;
        const py = getHeight(px, pz) + 0.05;
        const cup = new THREE.Mesh(cupGeo, whiteMat);
        cup.position.set(px, py + 0.065, pz);
        group.add(cup);
        const lid = new THREE.Mesh(lidGeo, c === 0 ? redMat : slateMat);
        lid.position.set(px, py + 0.143, pz);
        group.add(lid);
      }
    });

    // Vertex tints multiply the per-instance colour, so one draw call keeps dark jeans under bright hoodies
    const tinted = (geo, hex) => {
      const c = new THREE.Color(hex);
      const count = geo.attributes.position.count;
      const arr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) c.toArray(arr, i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      return geo;
    };
    const shifted = (geo, x, y, z, rx = 0, ry = 0) => {
      geo.rotateX(rx);
      geo.rotateY(ry);
      geo.translate(x, y, z);
      return geo;
    };

    // Cross-legged sitter facing +Z, origin on the ground under the hips
    const bodyGeo = mergeGeometries([
      tinted(shifted(new THREE.BoxGeometry(0.19, 0.19, 0.52), -0.2, 0.085, 0.18, 0, -0.5), '#3d4452'),
      tinted(shifted(new THREE.BoxGeometry(0.19, 0.19, 0.52), 0.2, 0.085, 0.18, 0, 0.5), '#3d4452'),
      tinted(shifted(new THREE.BoxGeometry(0.62, 0.15, 0.17), 0, 0.065, 0.42), '#343a46'),
      tinted(shifted(new THREE.BoxGeometry(0.42, 0.56, 0.27), 0, 0.42, 0, 0.1), '#ffffff'),
      tinted(shifted(new THREE.BoxGeometry(0.11, 0.42, 0.12), -0.255, 0.44, 0.13, -0.75), '#e4e4e4'),
      tinted(shifted(new THREE.BoxGeometry(0.11, 0.42, 0.12), 0.255, 0.44, 0.13, -0.75), '#e4e4e4'),
    ]);
    const HEAD_Y = 0.72;
    const headGeo = shifted(new THREE.SphereGeometry(0.15, 9, 7), 0, 0.13, 0.03);
    // Hinged open laptop / book: base slab in front of the sitter with the lid facing back at them
    const propGeo = mergeGeometries([
      tinted(shifted(new THREE.BoxGeometry(0.36, 0.03, 0.25), 0, 0.02, 0), '#ffffff'),
      tinted(shifted(new THREE.BoxGeometry(0.36, 0.25, 0.025), 0, 0.14, 0.155, 0.28), '#ffffff'),
      tinted(shifted(new THREE.PlaneGeometry(0.31, 0.2), 0, 0.143, 0.138, 0.28, Math.PI), '#7f95ab'),
    ]);

    const studyGroup = new THREE.Group();
    studyGroup.name = 'ArtsQuadStudyCircles';
    studyGroup.userData.dynamic = true;
    group.add(studyGroup);

    const bodyMesh = new THREE.InstancedMesh(
      bodyGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), STUDY_COUNT
    );
    const headMesh = new THREE.InstancedMesh(headGeo, new THREE.MeshLambertMaterial(), STUDY_COUNT);
    const propMesh = new THREE.InstancedMesh(
      propGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), STUDY_COUNT
    );
    const studyWinterGeo = createWinterGearGeometry(0.13, 0.03);
    const studyWinterMesh = new THREE.InstancedMesh(
      studyWinterGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), STUDY_COUNT
    );
    studyWinterMesh.visible = false;
    studyWinterMesh.frustumCulled = false;
    studyWinterMesh.castShadow = false;
    studyWinterMesh.receiveShadow = false;
    studyWinterMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    bodyMesh.castShadow = true;
    headMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    studyGroup.add(bodyMesh, headMesh, propMesh, studyWinterMesh);

    const hoodieColors = ['#B31B1B', '#edeae2', '#4a5160', '#233b5d', '#8f1f24', '#2e5b3a', '#d9b45b', '#8a6f9e'];
    const skinColors = ['#f0c8a0', '#d8a682', '#c58c64', '#9a6244', '#e5b995', '#7b4b32'];
    const propColors = ['#aeb5bc', '#e8e4da', '#3a3f49', '#c9b58c'];
    const studyWinterColors = ['#B31B1B', '#edeae2', '#e0a82e', '#9E1616', '#f2ece0', '#d99b26'];

    const studyDummy = new THREE.Object3D();
    studyDummy.rotation.order = 'YXZ';
    const sitters = [];
    studyCircles.forEach(({ cx, cz, count, rot }) => {
      for (let k = 0; k < count; k++) {
        const i = sitters.length;
        const ang = rot + (k / count) * Math.PI * 2;
        const x = cx + Math.cos(ang) * SEAT_RADIUS;
        const z = cz + Math.sin(ang) * SEAT_RADIUS;
        const y = getHeight(x, z) + 0.05;
        const yaw = Math.atan2(cx - x, cz - z);
        sitters.push({ x, y, z, yaw, phase: i * 1.7, freq: 0.7 + (i % 5) * 0.13 });

        studyDummy.position.set(x, y, z);
        studyDummy.rotation.set(0, yaw, 0);
        studyDummy.updateMatrix();
        bodyMesh.setMatrixAt(i, studyDummy.matrix);

        const px = x + Math.sin(yaw) * 0.66;
        const pz = z + Math.cos(yaw) * 0.66;
        studyDummy.position.set(px, getHeight(px, pz) + 0.05, pz);
        studyDummy.updateMatrix();
        propMesh.setMatrixAt(i, studyDummy.matrix);

        bodyMesh.setColorAt(i, quiltCol.set(hoodieColors[(i * 3) % hoodieColors.length]));
        headMesh.setColorAt(i, quiltCol.set(skinColors[(i * 5 + 1) % skinColors.length]));
        propMesh.setColorAt(i, quiltCol.set(propColors[i % propColors.length]));
        studyWinterMesh.setColorAt(i, quiltCol.set(studyWinterColors[i % studyWinterColors.length]));
      }
    });
    studyWinterMesh.instanceColor.needsUpdate = true;

    const STUDY_TICK = 1 / 20;
    let studyClock = STUDY_TICK;
    const updateStudyCircles = (elapsed, dt, wState) => {
      const isWinter = wState?.weather === 'winter' || wState?.weather === 'snow' || wState?.season === 'winter';
      const visChanged = studyWinterMesh.visible !== isWinter;
      studyWinterMesh.visible = isWinter;
      studyClock += dt || 0;
      if (!visChanged && studyClock < STUDY_TICK) return;
      studyClock = 0;
      const t = elapsed || 0;
      const quadPace = computeQuadActivityPace(wState);
      const studyAmp = 0.76 + 0.30 * quadPace;
      const studyFreqMult = 0.82 + 0.22 * quadPace;
      for (let i = 0; i < STUDY_COUNT; i++) {
        const s = sitters[i];
        const nod = 0.2 + Math.sin(t * s.freq * studyFreqMult + s.phase) * 0.12 * studyAmp;
        const glance = Math.sin(t * s.freq * 0.37 * studyFreqMult + s.phase * 2.3) * 0.34 * studyAmp;
        studyDummy.position.set(s.x, s.y + HEAD_Y, s.z);
        studyDummy.rotation.set(nod, s.yaw + glance, 0);
        studyDummy.updateMatrix();
        headMesh.setMatrixAt(i, studyDummy.matrix);
        if (isWinter) {
          studyWinterMesh.setMatrixAt(i, studyDummy.matrix);
        }
      }
      headMesh.instanceMatrix.needsUpdate = true;
      if (isWinter) studyWinterMesh.instanceMatrix.needsUpdate = true;
    };
    updateStudyCircles(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateStudyCircles });
    }
  }

  // =========================================================================
  // Ho Plaza ClubFest Entry Arch (static) & 10 Swaying Club Feather Flags (2 InstancedMeshes)
  // =========================================================================
  {
    const archZ = 121;
    const pillarXs = [-40.2, -31];
    const archX = (pillarXs[0] + pillarXs[1]) / 2;
    const span = pillarXs[1] - pillarXs[0];
    const highGround = Math.max(...pillarXs.map((px) => getHeight(px, archZ)));
    const bannerH = 2.6;
    const bannerBottom = highGround + 4.1;
    const archTop = bannerBottom + bannerH + 0.35;

    const addArchBox = (w, h, d, mat, x, y, z, rotZ = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.rotation.z = rotZ;
      m.castShadow = true;
      group.add(m);
    };

    const TRUSS_HALF = 0.27;
    pillarXs.forEach((px) => {
      const base = getHeight(px, archZ) - 0.25;
      const h = archTop - base;
      addArchBox(1.05, 0.62, 1.05, stoneMat, px, base + 0.31, archZ);
      for (const ox of [-TRUSS_HALF, TRUSS_HALF]) {
        for (const oz of [-TRUSS_HALF, TRUSS_HALF]) {
          addArchBox(0.09, h, 0.09, ironMat, px + ox, base + h / 2, archZ + oz);
        }
      }
      const bays = 7;
      const bayH = (h - 0.7) / bays;
      const braceLen = Math.hypot(TRUSS_HALF * 2, bayH);
      const lean = Math.atan2(TRUSS_HALF * 2, bayH);
      for (let b = 0; b < bays; b++) {
        const by = base + 0.65 + bayH * (b + 0.5);
        for (const oz of [-TRUSS_HALF, TRUSS_HALF]) {
          addArchBox(0.045, braceLen, 0.045, ironMat, px, by, archZ + oz, b % 2 === 0 ? lean : -lean);
          addArchBox(TRUSS_HALF * 2, 0.045, 0.045, ironMat, px, by + bayH / 2, archZ + oz);
        }
      }
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 9), redMat);
      finial.position.set(px, archTop + 0.26, archZ);
      group.add(finial);
    });

    for (const y of [bannerBottom - 0.14, archTop - 0.1]) {
      for (const oz of [-TRUSS_HALF, TRUSS_HALF]) {
        addArchBox(span, 0.1, 0.1, ironMat, archX, y, archZ + oz);
      }
    }

    const bannerW = 6.2;
    const bannerY = bannerBottom + bannerH / 2;
    addArchBox(bannerW + 0.16, bannerH + 0.1, 0.12, ironMat, archX, bannerY, archZ);
    const clubfestMat = new THREE.MeshBasicMaterial({
      map: createSignCanvas(['CORNELL CLUBFEST', '1,000+ STUDENT ORGS', 'HO PLAZA · BIG RED'], '#B31B1B', '#edeae2'),
    });
    for (const side of [1, -1]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(bannerW, bannerH), clubfestMat);
      face.position.set(archX, bannerY, archZ + side * 0.075);
      if (side < 0) face.rotation.y = Math.PI;
      group.add(face);
    }

    const flagSpots = [
      [-43.2, 98], [-43.2, 120], [-43.2, 142], [-13.5, 98], [-13.5, 113], [-13.5, 142.5],
      [-26, -87], [-26, -165], [54, -61], [54, -165],
    ];
    const FLAG_COUNT = flagSpots.length;
    const flagsGroup = new THREE.Group();
    flagsGroup.name = 'ClubFeatherFlags';
    flagsGroup.userData.dynamic = true;
    group.add(flagsGroup);

    const FLAG_SINK = 0.3;
    const poleGeo = new THREE.CylinderGeometry(0.025, 0.045, 4.7, 7);
    poleGeo.translate(0, 2.35 - FLAG_SINK, 0);
    const feather = new THREE.Shape();
    feather.moveTo(0.02, 1.15);
    feather.lineTo(0.02, 4.38);
    feather.bezierCurveTo(0.34, 4.62, 0.98, 4.3, 1.0, 3.55);
    feather.bezierCurveTo(1.02, 2.75, 0.86, 1.95, 0.02, 1.15);
    const bladeGeo = new THREE.ShapeGeometry(feather, 10);

    const flagPoleMesh = new THREE.InstancedMesh(poleGeo, ironMat, FLAG_COUNT);
    const flagBladeMesh = new THREE.InstancedMesh(
      bladeGeo,
      new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),
      FLAG_COUNT
    );
    flagBladeMesh.castShadow = true;
    flagPoleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flagBladeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flagsGroup.add(flagPoleMesh, flagBladeMesh);

    const flagColors = ['#B31B1B', '#f4f1ea', '#4a5160'];
    const flagCol = new THREE.Color();
    const flags = flagSpots.map(([x, z], i) => {
      flagBladeMesh.setColorAt(i, flagCol.set(flagColors[i % flagColors.length]));
      return { x, y: getHeight(x, z), z, yaw: (i % 2) * 0.5 - 0.25, phase: i * 1.9 };
    });

    const flagDummy = new THREE.Object3D();
    flagDummy.rotation.order = 'YXZ';
    const updateFeatherFlags = (elapsed, _dt, wState) => {
      const t = Number.isFinite(elapsed) ? elapsed : 0;
      for (let i = 0; i < FLAG_COUNT; i++) {
        const f = flags[i];
        const wind = computeCampusWind(t, wState, f.x, f.z);
        const sway = Math.sin(t * 1.4 + f.phase) * 0.024 * wind.strength;
        const gustLean = -0.028 * wind.strength - wind.wave * 0.022 * wind.base;
        flagDummy.position.set(f.x, f.y, f.z);
        flagDummy.rotation.set(sway * 0.65 + wind.wave * 0.012 * wind.base, f.yaw + wind.wave * 0.05 * wind.base, gustLean + sway);
        flagDummy.updateMatrix();
        flagPoleMesh.setMatrixAt(i, flagDummy.matrix);
        // Directional azimuth flutter + higher-frequency blade ripple on top of the shared pole lean
        const azimuthFlutter = (
          wind.wave * 0.14
          + Math.sin(t * 2.25 + f.phase) * 0.2
          + Math.sin(t * 5.6 + f.phase * 1.7) * 0.075
          + Math.sin(t * 9.1 + f.phase * 2.3) * 0.028
        ) * wind.strength;
        flagDummy.rotateY(azimuthFlutter);
        flagDummy.rotateZ((Math.sin(t * 4.4 + f.phase * 1.3) * 0.018) * wind.strength);
        flagDummy.updateMatrix();
        flagBladeMesh.setMatrixAt(i, flagDummy.matrix);
      }
      flagPoleMesh.instanceMatrix.needsUpdate = true;
      flagBladeMesh.instanceMatrix.needsUpdate = true;
    };
    updateFeatherFlags(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateFeatherFlags });
    }
  }

  // =========================================================================
  // 6 High-Density Bike-Rack Hubs: 48 U-hoops & 30 parked bikes (3 InstancedMeshes)
  // =========================================================================
  {
    const HOOPS_PER_HUB = 8;
    const HOOP_GAP = 0.8;
    const bikeSlots = [0, 2, 3, 5, 6];
    // Offsets from the named entrances keep racks out of footprints, paths and existing furniture
    const hubs = [
      { x: 31, z: 47, rot: 0 },                    // Olin Library
      { x: 58, z: -142, rot: Math.PI / 2 },        // Goldwin Smith Hall
      { x: -48, z: 125.5, rot: Math.PI / 2 },      // Willard Straight Hall
      { x: -20, z: 62, rot: 0 },                   // Uris Hall
      { x: 133, z: 365.5, rot: Math.PI / 2 },      // Duffield Hall
      { x: 614.5, z: -87.2, rot: 0 },              // Mann Library
    ];

    const placed = (geo, x, y, z, rx = 0) => {
      geo.rotateX(rx);
      geo.translate(x, y, z);
      return geo;
    };
    const wheelAt = (z) => {
      const wheel = new THREE.TorusGeometry(0.31, 0.028, 6, 16);
      wheel.rotateY(Math.PI / 2);
      return placed(wheel, 0, 0.34, z);
    };
    const tube = (y0, z0, y1, z1, radius = 0.022) => placed(
      new THREE.CylinderGeometry(radius, radius, Math.hypot(y1 - y0, z1 - z0), 6),
      0, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(z1 - z0, y1 - y0)
    );

    // Hoop legs run 0.3 m below grade so sloped entrances never expose a gap
    const hoopArc = new THREE.TorusGeometry(0.36, 0.032, 6, 12, Math.PI);
    hoopArc.rotateY(Math.PI / 2);
    const hoopGeo = mergeGeometries([
      placed(hoopArc, 0, 0.5, 0),
      placed(new THREE.CylinderGeometry(0.032, 0.032, 0.8, 6), 0, 0.1, 0.36),
      placed(new THREE.CylinderGeometry(0.032, 0.032, 0.8, 6), 0, 0.1, -0.36),
    ]);
    const WHEEL_Z = 0.52;
    const bikeFrameGeo = mergeGeometries([
      tube(0.36, -0.06, 0.82, -0.2),        // seat tube
      tube(0.36, -0.06, 0.84, 0.34),        // down tube
      tube(0.78, -0.19, 0.86, 0.34),        // top tube
      tube(0.34, -WHEEL_Z, 0.36, -0.06),    // chain stay
      tube(0.34, -WHEEL_Z, 0.78, -0.19),    // seat stay
      tube(0.34, WHEEL_Z, 0.98, 0.32),      // fork & steerer
    ]);
    const bikeDarkGeo = mergeGeometries([
      wheelAt(WHEEL_Z),
      wheelAt(-WHEEL_Z),
      placed(new THREE.BoxGeometry(0.13, 0.05, 0.27), 0, 0.85, -0.21),
      placed(new THREE.BoxGeometry(0.5, 0.035, 0.035), 0, 1.0, 0.32),
    ]);

    const hoopMesh = new THREE.InstancedMesh(hoopGeo, brushedSteelMat, hubs.length * HOOPS_PER_HUB);
    const bikeCount = hubs.length * bikeSlots.length;
    const bikeFrameMesh = new THREE.InstancedMesh(
      bikeFrameGeo, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.25 }), bikeCount
    );
    const bikeDarkMesh = new THREE.InstancedMesh(bikeDarkGeo, packMat, bikeCount);
    hoopMesh.name = 'BikeHubHoops';
    bikeFrameMesh.name = 'BikeHubFrames';
    bikeDarkMesh.name = 'BikeHubWheels';

    const bikeColors = ['#B31B1B', '#4a5160', '#edeae2', '#233b5d'];
    const bikeCol = new THREE.Color();
    const hubDummy = new THREE.Object3D();
    hubDummy.rotation.order = 'YXZ';
    let hoopIdx = 0;
    let bikeIdx = 0;
    hubs.forEach(({ x, z, rot }) => {
      const rowX = Math.cos(rot);
      const rowZ = -Math.sin(rot);
      const fwdX = Math.sin(rot);
      const fwdZ = Math.cos(rot);
      for (let h = 0; h < HOOPS_PER_HUB; h++) {
        const off = (h - (HOOPS_PER_HUB - 1) / 2) * HOOP_GAP;
        const hx = x + rowX * off;
        const hz = z + rowZ * off;
        hubDummy.position.set(hx, getHeight(hx, hz), hz);
        hubDummy.rotation.set(0, rot, 0);
        hubDummy.updateMatrix();
        hoopMesh.setMatrixAt(hoopIdx++, hubDummy.matrix);

        if (!bikeSlots.includes(h)) continue;
        const flip = h % 2 === 0 ? 1 : -1;
        const bx = hx + rowX * 0.16;
        const bz = hz + rowZ * 0.16;
        const front = getHeight(bx + fwdX * WHEEL_Z * flip, bz + fwdZ * WHEEL_Z * flip);
        const back = getHeight(bx - fwdX * WHEEL_Z * flip, bz - fwdZ * WHEEL_Z * flip);
        hubDummy.position.set(bx, (front + back) / 2, bz);
        hubDummy.rotation.set(
          -Math.atan2(front - back, WHEEL_Z * 2),
          rot + (flip < 0 ? Math.PI : 0),
          0.07
        );
        hubDummy.updateMatrix();
        bikeFrameMesh.setMatrixAt(bikeIdx, hubDummy.matrix);
        bikeDarkMesh.setMatrixAt(bikeIdx, hubDummy.matrix);
        bikeFrameMesh.setColorAt(bikeIdx, bikeCol.set(bikeColors[bikeIdx % bikeColors.length]));
        bikeIdx++;
      }
    });
    group.add(hoopMesh, bikeFrameMesh, bikeDarkMesh);
  }

  // =========================================================================
  // 8 Instanced Animated Cornell Cyclists on Feeney Way (East Ave), Tower Rd & Campus Rd
  // =========================================================================
  {
    const cyclistGroup = new THREE.Group();
    cyclistGroup.name = 'CampusCyclists';
    cyclistGroup.userData.dynamic = true;

    const CURB_OFFSET = 2.6;
    const WHEEL_R = 0.32;
    const WHEEL_Z = 0.54;

    const buildCyclistTrack = (waypoints, reverse = false) => {
      const pts = reverse ? waypoints.slice().reverse() : waypoints;
      const n = pts.length;
      const segs = [];
      let totalLen = 0;
      for (let i = 0; i < n; i++) {
        const [x0, z0] = pts[i];
        const [x1, z1] = pts[(i + 1) % n];
        const dx = x1 - x0;
        const dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        if (len < 0.05) continue;
        segs.push({ x0, z0, ux: dx / len, uz: dz / len, len, start: totalLen });
        totalLen += len;
      }
      const sampleCount = Math.max(4, Math.round(totalLen / 2.0));
      const sx = new Float32Array(sampleCount);
      const sy = new Float32Array(sampleCount);
      const sz = new Float32Array(sampleCount);
      for (let k = 0; k < sampleCount; k++) {
        const d = (k / sampleCount) * totalLen;
        let seg = segs[segs.length - 1];
        for (let s = 0; s < segs.length; s++) {
          if (d < segs[s].start + segs[s].len) {
            seg = segs[s];
            break;
          }
        }
        const localD = d - seg.start;
        const cx = seg.x0 + seg.ux * localD;
        const cz = seg.z0 + seg.uz * localD;
        // Right-hand curb offset: forward (ux, 0, uz) x up (0, 1, 0) = (-uz, 0, ux)
        const x = cx - seg.uz * CURB_OFFSET;
        const z = cz + seg.ux * CURB_OFFSET;
        const nx = -seg.uz * 4.0;
        const nz = seg.ux * 4.0;
        const roadY = Math.max(
          getHeight(cx, cz),
          getHeight(cx - nx, cz - nz),
          getHeight(cx + nx, cz + nz)
        ) + 0.28;
        sx[k] = x;
        sy[k] = Math.max(roadY, getHeight(x, z)) + 0.02;
        sz[k] = z;
      }
      const sample = (d, out) => {
        let w = d % totalLen;
        if (w < 0) w += totalLen;
        const f = (w / totalLen) * sampleCount;
        const i0 = Math.floor(f) % sampleCount;
        const i1 = (i0 + 1) % sampleCount;
        const frac = f - Math.floor(f);
        out.x = sx[i0] + (sx[i1] - sx[i0]) * frac;
        out.y = sy[i0] + (sy[i1] - sy[i0]) * frac;
        out.z = sz[i0] + (sz[i1] - sz[i0]) * frac;
      };
      const trackCrosswalks = [];
      for (let cIdx = 0; cIdx < crosswalks.length; cIdx++) {
        const [cx, cz] = crosswalks[cIdx];
        let bestK = 0;
        let bestDist2 = Infinity;
        for (let k = 0; k < sampleCount; k++) {
          const dx = sx[k] - cx;
          const dz = sz[k] - cz;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestDist2) {
            bestDist2 = d2;
            bestK = k;
          }
        }
        if (bestDist2 <= 256) {
          trackCrosswalks.push({ arc: (bestK / sampleCount) * totalLen, x: cx, z: cz });
        }
      }
      return { totalLen, sample, crosswalks: trackCrosswalks };
    };

    const LOOP_A_PTS = [
      [151, 47], [152, 58], [154, 104], [155, 121], [159, 229], [162, 304],
      [163, 315], [171, 314], [212, 311], [240, 309], [248, 309], [256, 308],
      [319, 306], [384, 305], [393, 305], [394, 300], [394, 278], [395, 273],
      [395, 270], [396, 262], [395, 212], [396, 193], [396, 172], [396, 54],
      [397, 44], [387, 44], [232, 47], [161, 48],
    ];
    const LOOP_B_PTS = [
      [151.3, 47.0], [148.4, -24.7], [142.0, -187.3], [140.1, -246.4],
      [139.2, -280.3], [140.0, -292.1], [142.5, -304.9], [145.3, -312.6],
      [151.1, -323.0], [158.4, -332.4], [164.7, -338.9], [173.7, -346.6],
      [164.7, -338.9], [158.4, -332.4], [151.1, -323.0], [145.3, -312.6],
      [142.5, -304.9], [140.0, -292.1], [139.2, -280.3], [140.1, -246.4],
      [142.0, -187.3], [148.4, -24.7],
    ];
    const LOOP_C_PTS = [
      [397.1, 43.7], [488.9, 44.4], [623.5, 45.7], [746.5, 47.0],
      [623.5, 45.7], [488.9, 44.4],
    ];

    const trackACW = buildCyclistTrack(LOOP_A_PTS, false);
    const trackACCW = buildCyclistTrack(LOOP_A_PTS, true);
    const trackB = buildCyclistTrack(LOOP_B_PTS, false);
    const trackC = buildCyclistTrack(LOOP_C_PTS, false);

    const cyclists = [
      { track: trackACW,  dist: 40,  speed: 6.8, curSpeed: 6.8, yaw: 0, pitch: 0, yawInit: false, roll: 0, crank: 0.0, frameColor: '#B31B1B', riderColor: '#233b5d', yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(trackACW.crosswalks.length) },
      { track: trackACW,  dist: 520, speed: 7.4, curSpeed: 7.4, yaw: 0, pitch: 0, yawInit: false, roll: 0, crank: 1.4, frameColor: '#edeae2', riderColor: '#B31B1B', yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(trackACW.crosswalks.length) },
      { track: trackACCW, dist: 190, speed: 6.4, curSpeed: 6.4, yaw: 0, pitch: 0, yawInit: false, roll: 0, crank: 2.7, frameColor: '#233b5d', riderColor: '#4a5160', yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(trackACCW.crosswalks.length) },
      { track: trackACCW, dist: 670, speed: 7.2, curSpeed: 7.2, yaw: 0, pitch: 0, yawInit: false, roll: 0, crank: 4.1, frameColor: '#2e5b3a', riderColor: '#edeae2', yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(trackACCW.crosswalks.length) },
      { track: trackB,    dist: 60,  speed: 6.3, curSpeed: 6.3, yaw: 0, pitch: 0, yawInit: false, roll: 0, crank: 0.8, frameColor: '#4a5160', riderColor: '#B31B1B', yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(trackB.crosswalks.length) },
      { track: trackB,    dist: 460, speed: 7.1, curSpeed: 7.1, yaw: 0, pitch: 0, yawInit: false, roll: 0, crank: 3.5, frameColor: '#B31B1B', riderColor: '#2e5b3a', yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(trackB.crosswalks.length) },
      { track: trackC,    dist: 80,  speed: 6.7, curSpeed: 6.7, yaw: 0, pitch: 0, yawInit: false, roll: 0, crank: 1.9, frameColor: '#233b5d', riderColor: '#d97706', yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(trackC.crosswalks.length) },
      { track: trackC,    dist: 430, speed: 7.6, curSpeed: 7.6, yaw: 0, pitch: 0, yawInit: false, roll: 0, crank: 5.0, frameColor: '#edeae2', riderColor: '#1f2937', yieldCw: -1, yieldTimer: 0, yieldHold: 0, cwCooldowns: new Float32Array(trackC.crosswalks.length) },
    ];
    const CYCLIST_COUNT = cyclists.length;

    // Live telemetry read by AudioEngine; objects are mutated in place every frame
    const cyclistTelemetry = cyclists.map(() => ({
      x: 0, y: 0, z: 0, vx: 0, vz: 0, speed: 0,
    }));
    globalThis.__CORNELL_CYCLISTS__ = cyclistTelemetry;

    const cPlace = (geo, x, y, z, rx = 0) => {
      if (rx) geo.rotateX(rx);
      geo.translate(x, y, z);
      return geo;
    };
    const cTube = (y0, z0, y1, z1, r = 0.022) => cPlace(
      new THREE.CylinderGeometry(r, r, Math.hypot(y1 - y0, z1 - z0), 6),
      0, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(z1 - z0, y1 - y0)
    );

    const frameParts = [
      cTube(0.35, -0.06, 0.84, -0.20),
      cTube(0.35, -0.06, 0.86, 0.34),
      cTube(0.79, -0.19, 0.87, 0.34),
      cTube(0.33, -WHEEL_Z, 0.35, -0.06),
      cTube(0.33, -WHEEL_Z, 0.79, -0.19),
      cTube(0.33, WHEEL_Z, 0.99, 0.33),
      cPlace(new THREE.BoxGeometry(0.52, 0.035, 0.035), 0, 1.0, 0.33),
      cPlace(new THREE.BoxGeometry(0.14, 0.05, 0.27), 0, 0.87, -0.21),
    ];
    const cFrameGeo = mergeGeometries(frameParts, false);
    for (const p of frameParts) p.dispose();

    const tireGeo = new THREE.TorusGeometry(WHEEL_R, 0.03, 6, 16);
    tireGeo.rotateY(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.08, 6);
    hubGeo.rotateZ(Math.PI / 2);
    const spokeA = new THREE.BoxGeometry(0.014, WHEEL_R * 1.9, 0.014);
    const spokeB = new THREE.BoxGeometry(0.014, 0.014, WHEEL_R * 1.9);
    const wheelParts = [tireGeo, hubGeo, spokeA, spokeB];
    const cWheelGeo = mergeGeometries(wheelParts, false);
    for (const p of wheelParts) p.dispose();

    const riderParts = [
      cPlace(new THREE.BoxGeometry(0.36, 0.52, 0.22), 0, 1.24, -0.06, 0.34), // leaned torso
      cPlace(new THREE.BoxGeometry(0.26, 0.36, 0.14), 0, 1.26, -0.22, 0.34), // backpack
      cPlace(new THREE.SphereGeometry(0.125, 8, 6), 0, 1.59, 0.08),          // head
      cPlace(new THREE.SphereGeometry(0.145, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.58), 0, 1.62, 0.08), // helmet
      cPlace(new THREE.CylinderGeometry(0.045, 0.04, 0.46, 6), -0.20, 1.18, 0.17, 0.88), // left arm
      cPlace(new THREE.CylinderGeometry(0.045, 0.04, 0.46, 6), 0.20, 1.18, 0.17, 0.88),  // right arm
    ];
    const cRiderGeo = mergeGeometries(riderParts, false);
    for (const p of riderParts) p.dispose();

    const legParts = [
      cPlace(new THREE.CylinderGeometry(0.058, 0.046, 0.46, 6), 0, -0.23, 0),
      cPlace(new THREE.BoxGeometry(0.09, 0.06, 0.17), 0, -0.47, 0.04),
    ];
    const cLegGeo = mergeGeometries(legParts, false);
    for (const p of legParts) p.dispose();

    const cHeadGeo = new THREE.SphereGeometry(0.045, 6, 5);
    const cTailGeo = new THREE.SphereGeometry(0.04, 6, 5);

    const cFrameMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.28 });
    const cWheelMat = new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.72, metalness: 0.15 });
    const cRiderMat = new THREE.MeshStandardMaterial({ roughness: 0.78 });
    const cLegMat = new THREE.MeshStandardMaterial({ color: '#273142', roughness: 0.82 });
    const cHeadMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#fff6d6'),
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });
    const cTailMat = new THREE.MeshStandardMaterial({
      color: '#ff2b2b',
      emissive: new THREE.Color('#ff1e1e'),
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });

    const cFrameMesh = new THREE.InstancedMesh(cFrameGeo, cFrameMat, CYCLIST_COUNT);
    const cWheelMesh = new THREE.InstancedMesh(cWheelGeo, cWheelMat, CYCLIST_COUNT * 2);
    const cRiderMesh = new THREE.InstancedMesh(cRiderGeo, cRiderMat, CYCLIST_COUNT);
    const cLegMesh = new THREE.InstancedMesh(cLegGeo, cLegMat, CYCLIST_COUNT * 2);
    const cHeadMesh = new THREE.InstancedMesh(cHeadGeo, cHeadMat, CYCLIST_COUNT);
    const cTailMesh = new THREE.InstancedMesh(cTailGeo, cTailMat, CYCLIST_COUNT);

    cFrameMesh.castShadow = true;
    cRiderMesh.castShadow = true;
    cFrameMesh.frustumCulled = false;
    cWheelMesh.frustumCulled = false;
    cRiderMesh.frustumCulled = false;
    cLegMesh.frustumCulled = false;
    cHeadMesh.frustumCulled = false;
    cTailMesh.frustumCulled = false;

    const cCol = new THREE.Color();
    for (let i = 0; i < CYCLIST_COUNT; i++) {
      cFrameMesh.setColorAt(i, cCol.set(cyclists[i].frameColor));
      cRiderMesh.setColorAt(i, cCol.set(cyclists[i].riderColor));
    }
    if (cFrameMesh.instanceColor) cFrameMesh.instanceColor.needsUpdate = true;
    if (cRiderMesh.instanceColor) cRiderMesh.instanceColor.needsUpdate = true;

    cyclistGroup.add(cFrameMesh, cWheelMesh, cRiderMesh, cLegMesh, cHeadMesh, cTailMesh);
    group.add(cyclistGroup);

    // Pre-allocated scratch objects for zero-GC cyclist updates
    const cPosNow = new THREE.Vector3();
    const cPosAhead = new THREE.Vector3();
    const cPosBehind = new THREE.Vector3();
    const cPosTurn = new THREE.Vector3();
    const cRootObj = new THREE.Object3D();
    cRootObj.rotation.order = 'YXZ';
    const cPartObj = new THREE.Object3D();
    const cFinalMat = new THREE.Matrix4();

    const updateCyclists = (_elapsed, dt, state) => {
      const stepDt = Math.min(dt || 0.016, 0.1);
      const preset = state && state.timePreset
        ? String(state.timePreset).toLowerCase()
        : (state && state.isNight ? 'night' : 'day');
      const weather = state && state.weather ? String(state.weather).toLowerCase() : '';
      const isRain = weather.includes('rain') || weather.includes('storm');
      const ledTarget = preset === 'night' ? 2.4 : (preset === 'sunset' || isRain ? 1.5 : 0.25);
      const ledAlpha = Math.min(1, stepDt * 3.0);
      cHeadMat.emissiveIntensity += (ledTarget - cHeadMat.emissiveIntensity) * ledAlpha;
      cTailMat.emissiveIntensity += (ledTarget - cTailMat.emissiveIntensity) * ledAlpha;

      const yawAlpha = 1 - Math.exp(-7.5 * stepDt);
      const pitchAlpha = 1 - Math.exp(-7.0 * stepDt);
      const speedAlpha = 1 - Math.exp(-4.5 * stepDt);
      const updateCones = headConeMesh.visible || !cyclists[0].yawInit;

      for (let i = 0; i < CYCLIST_COUNT; i++) {
        const c = cyclists[i];
        c.track.sample(c.dist, cPosNow);
        c.track.sample(c.dist - 0.8, cPosBehind);
        c.track.sample(c.dist + 0.8, cPosAhead);
        c.track.sample(c.dist + 4.5, cPosTurn);

        const slopeGrade = (cPosAhead.y - cPosBehind.y) / 1.6;
        const rawYaw = Math.atan2(cPosAhead.x - cPosBehind.x, cPosAhead.z - cPosBehind.z);
        const turnYaw = Math.atan2(cPosTurn.x - cPosNow.x, cPosTurn.z - cPosNow.z);
        const dYawTurn = Math.atan2(Math.sin(turnYaw - rawYaw), Math.cos(turnYaw - rawYaw));

        // Moderate cyclist speed on uphill grades, sharp corners, and occupied crosswalks
        const gradeSpeed = Math.max(0.72, Math.min(1.18, 1 - slopeGrade * 1.45));
        const turnSlow = Math.max(0.68, 1 - Math.min(1, Math.abs(dYawTurn) * 1.1) * 0.32);
        let targetSpeed = c.speed * gradeSpeed * turnSlow * (isRain ? 0.86 : 1.0);

        const cws = c.track.crosswalks;
        const cwLen = cws.length;
        for (let j = 0; j < cwLen; j++) {
          if (c.cwCooldowns[j] > 0) c.cwCooldowns[j] = Math.max(0, c.cwCooldowns[j] - stepDt);
        }
        if (cwLen > 0) {
          if (c.yieldCw >= 0) {
            const cw = cws[c.yieldCw];
            let ahead = (cw.arc - c.dist) % c.track.totalLen;
            if (ahead < 0) ahead += c.track.totalLen;
            const occupied = isCrosswalkOccupied(cw.x, cw.z);
            c.yieldTimer += stepDt;
            if (c.yieldTimer >= 3.5 || ahead < 1.2 || ahead > 18.0) {
              c.cwCooldowns[c.yieldCw] = 6.0;
              c.yieldCw = -1;
              c.yieldTimer = 0;
              c.yieldHold = 0;
            } else if (!occupied) {
              c.yieldHold -= stepDt;
              if (c.yieldHold <= 0) {
                c.cwCooldowns[c.yieldCw] = 6.0;
                c.yieldCw = -1;
                c.yieldTimer = 0;
              } else {
                const yieldSpeed = Math.sqrt(2 * 2.4 * Math.max(0, ahead - 3.2));
                targetSpeed = Math.min(targetSpeed, yieldSpeed);
              }
            } else {
              c.yieldHold = 0.4;
              const yieldSpeed = Math.sqrt(2 * 2.4 * Math.max(0, ahead - 3.2));
              targetSpeed = Math.min(targetSpeed, yieldSpeed);
            }
          } else {
            for (let j = 0; j < cwLen; j++) {
              if (c.cwCooldowns[j] > 0) continue;
              const cw = cws[j];
              let ahead = (cw.arc - c.dist) % c.track.totalLen;
              if (ahead < 0) ahead += c.track.totalLen;
              if (ahead >= 3.2 && ahead <= 14.0 && isCrosswalkOccupied(cw.x, cw.z)) {
                c.yieldCw = j;
                c.yieldTimer = 0;
                c.yieldHold = 0.4;
                const yieldSpeed = Math.sqrt(2 * 2.4 * Math.max(0, ahead - 3.2));
                targetSpeed = Math.min(targetSpeed, yieldSpeed);
                break;
              }
            }
          }
        }

        // Zero-GC same-track headway regulation so paired riders maintain spaced flow without clipping
        const trackLen = c.track.totalLen;
        let minGap = trackLen;
        let leaderSpeed = targetSpeed;
        for (let j = 0; j < CYCLIST_COUNT; j++) {
          if (j === i) continue;
          const other = cyclists[j];
          if (other.track !== c.track) continue;
          let gap = (other.dist - c.dist) % trackLen;
          if (gap < 0) gap += trackLen;
          if (gap < minGap) {
            minGap = gap;
            leaderSpeed = other.curSpeed;
          }
        }
        if (minGap < 36) {
          if (minGap <= 8) {
            targetSpeed = 0;
          } else {
            const tGap = (minGap - 8) / (36 - 8);
            const sGap = tGap * tGap * (3 - 2 * tGap);
            const safeLeader = leaderSpeed * Math.min(1, tGap * 2.5);
            const blended = safeLeader + (targetSpeed - safeLeader) * sGap;
            targetSpeed = Math.min(targetSpeed, blended);
          }
        }

        c.curSpeed += (targetSpeed - c.curSpeed) * speedAlpha;
        if (targetSpeed < 0.12 && c.curSpeed < 0.12) c.curSpeed = 0;

        c.dist = (c.dist + c.curSpeed * stepDt) % c.track.totalLen;
        c.crank += c.curSpeed * stepDt * (slopeGrade > 0.025 ? 1.12 : 1.42);

        c.track.sample(c.dist, cPosNow);
        c.track.sample(c.dist - 0.8, cPosBehind);
        c.track.sample(c.dist + 0.8, cPosAhead);
        c.track.sample(c.dist + 4.5, cPosTurn);

        const targetYaw = Math.atan2(cPosAhead.x - cPosBehind.x, cPosAhead.z - cPosBehind.z);
        const targetPitch = -Math.atan2(cPosAhead.y - cPosBehind.y, Math.max(0.5, Math.hypot(cPosAhead.x - cPosBehind.x, cPosAhead.z - cPosBehind.z)));
        const nextTurnYaw = Math.atan2(cPosTurn.x - cPosNow.x, cPosTurn.z - cPosNow.z);
        const dYaw = Math.atan2(Math.sin(nextTurnYaw - targetYaw), Math.cos(nextTurnYaw - targetYaw));

        // Exponential angular damping eliminates abrupt polyline vertex snaps
        if (!c.yawInit) {
          c.yaw = targetYaw;
          c.pitch = targetPitch;
          c.yawInit = true;
        } else {
          let yawErr = targetYaw - c.yaw;
          while (yawErr > Math.PI) yawErr -= Math.PI * 2;
          while (yawErr < -Math.PI) yawErr += Math.PI * 2;
          c.yaw += yawErr * yawAlpha;
          c.pitch += (targetPitch - c.pitch) * pitchAlpha;
        }

        const targetRoll = Math.max(-0.28, Math.min(0.28, -dYaw * 0.95));
        c.roll += (targetRoll - c.roll) * Math.min(1, stepDt * 6.0);

        cRootObj.position.copy(cPosNow);
        cRootObj.rotation.set(c.pitch, c.yaw, c.roll);
        cRootObj.updateMatrix();

        const cTel = cyclistTelemetry[i];
        cTel.x = cPosNow.x;
        cTel.y = cPosNow.y;
        cTel.z = cPosNow.z;
        cTel.vx = Math.sin(c.yaw) * c.curSpeed;
        cTel.vz = Math.cos(c.yaw) * c.curSpeed;
        cTel.speed = c.curSpeed;

        cFrameMesh.setMatrixAt(i, cRootObj.matrix);

        // Subtle standing/torso sway on steeper uphill grades
        if (slopeGrade > 0.025) {
          const climbAmp = Math.min(0.095, (slopeGrade - 0.025) * 1.85);
          const sway = Math.sin(c.crank) * climbAmp;
          cPartObj.position.set(0, Math.abs(Math.sin(c.crank)) * 0.045, 0.02);
          cPartObj.rotation.set(0.05, 0, sway);
          cPartObj.scale.set(1, 1, 1);
          cPartObj.updateMatrix();
          cFinalMat.multiplyMatrices(cRootObj.matrix, cPartObj.matrix);
          cRiderMesh.setMatrixAt(i, cFinalMat);
        } else {
          cRiderMesh.setMatrixAt(i, cRootObj.matrix);
        }

        // Spinning front & rear wheels
        const wheelSpin = c.dist / WHEEL_R;
        cPartObj.scale.set(1, 1, 1);
        cPartObj.position.set(0, WHEEL_R, WHEEL_Z);
        cPartObj.rotation.set(wheelSpin, 0, 0);
        cPartObj.updateMatrix();
        cFinalMat.multiplyMatrices(cRootObj.matrix, cPartObj.matrix);
        cWheelMesh.setMatrixAt(i * 2, cFinalMat);

        cPartObj.position.set(0, WHEEL_R, -WHEEL_Z);
        cPartObj.rotation.set(wheelSpin, 0, 0);
        cPartObj.updateMatrix();
        cFinalMat.multiplyMatrices(cRootObj.matrix, cPartObj.matrix);
        cWheelMesh.setMatrixAt(i * 2 + 1, cFinalMat);

        // Pedaling left & right legs
        const legL = Math.sin(c.crank) * 0.52;
        const legR = Math.sin(c.crank + Math.PI) * 0.52;
        cPartObj.position.set(-0.12, 0.88, -0.14);
        cPartObj.rotation.set(legL, 0, 0);
        cPartObj.updateMatrix();
        cFinalMat.multiplyMatrices(cRootObj.matrix, cPartObj.matrix);
        cLegMesh.setMatrixAt(i * 2, cFinalMat);

        cPartObj.position.set(0.12, 0.88, -0.14);
        cPartObj.rotation.set(legR, 0, 0);
        cPartObj.updateMatrix();
        cFinalMat.multiplyMatrices(cRootObj.matrix, cPartObj.matrix);
        cLegMesh.setMatrixAt(i * 2 + 1, cFinalMat);

        // Front white & rear red LED bike lights
        cPartObj.position.set(0, 0.99, 0.39);
        cPartObj.rotation.set(0, 0, 0);
        cPartObj.updateMatrix();
        cFinalMat.multiplyMatrices(cRootObj.matrix, cPartObj.matrix);
        cHeadMesh.setMatrixAt(i, cFinalMat);

        cPartObj.position.set(0, 0.81, -0.34);
        cPartObj.rotation.set(0, 0, 0);
        cPartObj.updateMatrix();
        cFinalMat.multiplyMatrices(cRootObj.matrix, cPartObj.matrix);
        cTailMesh.setMatrixAt(i, cFinalMat);

        // Single focused front headlight cone (shared InstancedMesh indices 8..15)
        if (updateCones) {
          cPartObj.position.set(0, 0.99, 0.40);
          cPartObj.rotation.set(0.10, 0, 0);
          cPartObj.scale.set(0.52, 0.36, 5.2);
          cPartObj.updateMatrix();
          cFinalMat.multiplyMatrices(cRootObj.matrix, cPartObj.matrix);
          headConeMesh.setMatrixAt(8 + i, cFinalMat);
          cPartObj.scale.set(1, 1, 1);
        }
      }

      cFrameMesh.instanceMatrix.needsUpdate = true;
      cWheelMesh.instanceMatrix.needsUpdate = true;
      cRiderMesh.instanceMatrix.needsUpdate = true;
      cLegMesh.instanceMatrix.needsUpdate = true;
      cHeadMesh.instanceMatrix.needsUpdate = true;
      cTailMesh.instanceMatrix.needsUpdate = true;
      if (updateCones) headConeMesh.instanceMatrix.needsUpdate = true;
    };

    updateCyclists(0, 0.016, { timePreset: 'day' });
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateCyclists });
    }
  }

  // =========================================================================
  // Sunny-Day Libe Slope Loungers & Sunset-Watching Blankets (6 blankets, 18 students)
  // =========================================================================
  {
    const loungeGroup = new THREE.Group();
    loungeGroup.name = 'LibeSlopeLoungers';
    loungeGroup.userData.dynamic = true;
    group.add(loungeGroup);

    const lCol = new THREE.Color();
    const lPart = (geo, hex, tx, ty, tz, rx = 0, ry = 0, rz = 0) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      if (g !== geo) geo.dispose();
      if (g.attributes.uv) g.deleteAttribute('uv');
      if (rx) g.rotateX(rx);
      if (ry) g.rotateY(ry);
      if (rz) g.rotateZ(rz);
      g.translate(tx, ty, tz);
      g.computeVertexNormals();
      const n = g.attributes.position.count;
      const a = new Float32Array(n * 3);
      lCol.set(hex);
      for (let i = 0; i < n; i++) lCol.toArray(a, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return g;
    };

    // 6 collision-free spots on upper-mid Libe Slope overlooking Cayuga Lake
    const blanketSpots = [
      { x: -136, z: 12, rot: 0.14, palette: ['#B31B1B', '#edeae2', '#801515'] },
      { x: -128, z: 28, rot: -0.18, palette: ['#233b5d', '#e6dfd3', '#B31B1B'] },
      { x: -138, z: 42, rot: 0.08, palette: ['#2e5b3a', '#edeae2', '#1d3c26'] },
      { x: -124, z: 50, rot: -0.12, palette: ['#8f2328', '#f0e8da', '#363c48'] },
      { x: -134, z: 114, rot: 0.16, palette: ['#B31B1B', '#d8d0c0', '#2b3442'] },
      { x: -134, z: 126, rot: -0.10, palette: ['#354f6b', '#edeae2', '#a83232'] },
    ];

    const CELLS = 4;
    const blanketGeos = [];
    for (let bi = 0; bi < blanketSpots.length; bi++) {
      const sp = blanketSpots[bi];
      const geo = new THREE.PlaneGeometry(3.0, 2.2, CELLS, CELLS).toNonIndexed();
      if (geo.attributes.uv) geo.deleteAttribute('uv');
      geo.rotateX(-Math.PI / 2);
      geo.rotateY(sp.rot);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const wx = sp.x + pos.getX(i);
        const wz = sp.z + pos.getZ(i);
        pos.setXYZ(i, wx, getHeight(wx, wz) + 0.06, wz);
        const cell = Math.floor(i / 6);
        const row = Math.floor(cell / CELLS);
        const colIdx = cell % CELLS;
        const cKey = (row % 2 === 0 && colIdx % 2 === 0) ? 0 : ((row + colIdx) % 2 === 1 ? 1 : 2);
        lCol.set(sp.palette[cKey]).toArray(colors, i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      blanketGeos.push(geo);
    }
    const mergedBlanketsGeo = mergeGeometries(blanketGeos, false);
    for (const g of blanketGeos) g.dispose();
    const blanketsMesh = new THREE.Mesh(
      mergedBlanketsGeo,
      new THREE.MeshLambertMaterial({ vertexColors: true })
    );
    blanketsMesh.receiveShadow = true;
    loungeGroup.add(blanketsMesh);

    // Merged reclined/propped-up student body + legs + propped arms (white upper body for per-instance hoodie tint)
    const bodyParts = [
      // Reclined hoodie torso leaning back watching sunset
      lPart(new THREE.BoxGeometry(0.42, 0.54, 0.22), '#ffffff', 0, 0.34, -0.10, -0.44, 0, 0),
      // Extended denim/dark legs stretched downhill toward Cayuga Lake
      lPart(new THREE.CylinderGeometry(0.085, 0.072, 0.68, 6), '#2a3342', -0.11, 0.14, 0.34, Math.PI / 2 - 0.18, 0.08, 0),
      lPart(new THREE.CylinderGeometry(0.085, 0.072, 0.68, 6), '#2a3342', 0.11, 0.15, 0.32, Math.PI / 2 - 0.26, -0.08, 0),
      // Propped-back arms resting on the blanket
      lPart(new THREE.CylinderGeometry(0.052, 0.046, 0.48, 6), '#ffffff', -0.24, 0.24, -0.28, 0.48, 0, 0.14),
      lPart(new THREE.CylinderGeometry(0.052, 0.046, 0.48, 6), '#ffffff', 0.24, 0.24, -0.28, 0.48, 0, -0.14),
    ];
    const loungeBodyGeo = mergeGeometries(bodyParts, false);
    for (const p of bodyParts) p.dispose();

    const loungeHeadGeo = new THREE.SphereGeometry(0.145, 7, 6);

    // Casual blanket props (open book + iced coffee cup + acoustic guitar silhouette)
    const propParts = [
      // Open book
      lPart(new THREE.BoxGeometry(0.32, 0.035, 0.22), '#31445c', -0.22, 0.02, 0.06, 0, 0.24, 0),
      lPart(new THREE.BoxGeometry(0.28, 0.022, 0.19), '#f4efe6', -0.22, 0.042, 0.06, 0, 0.24, 0),
      // Iced coffee cup with straw
      lPart(new THREE.CylinderGeometry(0.046, 0.035, 0.14, 7), '#c99b68', 0.16, 0.07, 0.18),
      lPart(new THREE.CylinderGeometry(0.049, 0.049, 0.018, 7), '#f2f0ea', 0.16, 0.145, 0.18),
      lPart(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 5), '#26734d', 0.17, 0.19, 0.18, 0, 0, -0.14),
      // Acoustic guitar resting on blanket
      lPart(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 10), '#b97a42', 0.22, 0.05, -0.18),
      lPart(new THREE.BoxGeometry(0.07, 0.04, 0.42), '#5c3a21', 0.22, 0.06, -0.50),
    ];
    const loungePropGeo = mergeGeometries(propParts, false);
    for (const p of propParts) p.dispose();

    const LOUNGER_COUNT = blanketSpots.length * 3; // 18
    const PROP_COUNT = blanketSpots.length; // 6
    const loungeBodyMesh = new THREE.InstancedMesh(
      loungeBodyGeo,
      new THREE.MeshLambertMaterial({ vertexColors: true }),
      LOUNGER_COUNT
    );
    const loungeHeadMesh = new THREE.InstancedMesh(
      loungeHeadGeo,
      new THREE.MeshLambertMaterial(),
      LOUNGER_COUNT
    );
    const loungePropMesh = new THREE.InstancedMesh(
      loungePropGeo,
      new THREE.MeshLambertMaterial({ vertexColors: true }),
      PROP_COUNT
    );

    [loungeBodyMesh, loungeHeadMesh, loungePropMesh].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      loungeGroup.add(m);
    });

    const loungeHoodies = ['#B31B1B', '#edeae2', '#28446b', '#2e5b3a', '#d9a441', '#4a5160', '#9E1616', '#c96f53'];
    const loungeSkins = ['#f0c8a0', '#d8a682', '#c58c64', '#9a6244', '#e5b995', '#7b4b32'];
    const seatOffsets = [
      [-0.86, -0.22, 0.24],
      [0.02, 0.28, -0.08],
      [0.86, -0.18, -0.28],
    ];

    const loungers = [];
    const lDummy = new THREE.Object3D();
    lDummy.rotation.order = 'YXZ';
    const UP_VEC = new THREE.Vector3(0, 1, 0);
    const lNorm = new THREE.Vector3();
    const lQAlign = new THREE.Quaternion();
    const lQYaw = new THREE.Quaternion();
    const lQAnim = new THREE.Quaternion();
    const lAnimEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    const lHeadOff = new THREE.Vector3();
    const computeTerrainNormal = (x, z, out) => out.set(
      getHeight(x - 1, z) - getHeight(x + 1, z),
      2,
      getHeight(x, z - 1) - getHeight(x, z + 1)
    ).normalize();

    blanketSpots.forEach((sp, bIdx) => {
      const cosR = Math.cos(sp.rot);
      const sinR = Math.sin(sp.rot);

      // Place blanket prop cluster near center-downhill edge, aligned to local terrain normal
      const px = sp.x + (-0.28 * cosR - 0.56 * sinR);
      const pz = sp.z + (-0.28 * sinR + 0.56 * cosR);
      computeTerrainNormal(px, pz, lNorm);
      lQAlign.setFromUnitVectors(UP_VEC, lNorm);
      lQYaw.setFromAxisAngle(UP_VEC, sp.rot + bIdx * 0.7);
      lDummy.position.set(px, getHeight(px, pz) + 0.06, pz);
      lDummy.quaternion.copy(lQAlign).multiply(lQYaw);
      lDummy.scale.setScalar(1);
      lDummy.updateMatrix();
      loungePropMesh.setMatrixAt(bIdx, lDummy.matrix);
      loungePropMesh.setColorAt(bIdx, lCol.set('#ffffff'));

      for (let s = 0; s < 3; s++) {
        const idx = loungers.length;
        const [ox, oz, yawJitter] = seatOffsets[s];
        const sx = sp.x + (ox * cosR - oz * sinR);
        const sz = sp.z + (ox * sinR + oz * cosR);
        const sy = getHeight(sx, sz) + 0.07;
        // Face west (-X) overlooking Cayuga Lake, pitched flush with local terrain normal
        const yaw = -Math.PI / 2 + yawJitter + sp.rot * 0.4;
        computeTerrainNormal(sx, sz, lNorm);
        lQAlign.setFromUnitVectors(UP_VEC, lNorm);
        lQYaw.setFromAxisAngle(UP_VEC, yaw);
        const qBase = lQAlign.clone().multiply(lQYaw);
        loungers.push({
          x: sx,
          y: sy,
          z: sz,
          yaw,
          qBase,
          phase: idx * 1.37,
          freq: 0.55 + (idx % 5) * 0.11,
        });
        loungeBodyMesh.setColorAt(idx, lCol.set(loungeHoodies[(idx * 3 + bIdx) % loungeHoodies.length]));
        loungeHeadMesh.setColorAt(idx, lCol.set(loungeSkins[(idx * 5 + 2) % loungeSkins.length]));
      }
    });
    loungeBodyMesh.instanceColor.needsUpdate = true;
    loungeHeadMesh.instanceColor.needsUpdate = true;
    loungePropMesh.instanceColor.needsUpdate = true;
    loungePropMesh.instanceMatrix.needsUpdate = true;

    const LOUNGE_TICK = 1 / 20;
    let loungeClock = LOUNGE_TICK;
    const updateLibeLoungers = (elapsed, dt, wState) => {
      const hide = wState?.timePreset === 'night' || wState?.weather === 'rain' || wState?.weather === 'winter' || wState?.weather === 'snow';
      loungeGroup.visible = !hide;
      if (hide) return;
      loungeClock += dt || 0;
      if (loungeClock < LOUNGE_TICK) return;
      loungeClock = 0;
      const t = elapsed || 0;
      const quadPace = computeQuadActivityPace(wState);
      const loungeAmp = 0.74 + 0.32 * quadPace;
      const loungeFreqMult = 0.80 + 0.24 * quadPace;

      for (let i = 0; i < LOUNGER_COUNT; i++) {
        const lg = loungers[i];
        const sway = Math.sin(t * lg.freq * loungeFreqMult + lg.phase) * 0.045 * loungeAmp;
        const headTurn = Math.sin(t * lg.freq * 0.52 * loungeFreqMult + lg.phase * 1.9) * 0.36 * loungeAmp;
        const headNod = -0.06 + Math.sin(t * lg.freq * 0.8 * loungeFreqMult + lg.phase) * 0.08 * loungeAmp;

        lAnimEuler.set(sway * 0.6, 0, sway);
        lQAnim.setFromEuler(lAnimEuler);
        lDummy.position.set(lg.x, lg.y, lg.z);
        lDummy.quaternion.copy(lg.qBase).multiply(lQAnim);
        lDummy.scale.setScalar(1);
        lDummy.updateMatrix();
        loungeBodyMesh.setMatrixAt(i, lDummy.matrix);

        lHeadOff.set(0, 0.67, -0.24).applyQuaternion(lg.qBase);
        lAnimEuler.set(headNod, headTurn, sway * 0.5);
        lQAnim.setFromEuler(lAnimEuler);
        lDummy.position.set(lg.x + lHeadOff.x, lg.y + lHeadOff.y, lg.z + lHeadOff.z);
        lDummy.quaternion.copy(lg.qBase).multiply(lQAnim);
        lDummy.updateMatrix();
        loungeHeadMesh.setMatrixAt(i, lDummy.matrix);
      }
      loungeBodyMesh.instanceMatrix.needsUpdate = true;
      loungeHeadMesh.instanceMatrix.needsUpdate = true;
    };
    updateLibeLoungers(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateLibeLoungers });
    }
  }

  // =========================================================================
  // Big Red Marching Band Rehearsal Vignette on Schoellkopf Field
  // =========================================================================
  {
    const bandBaseY = getHeight(505, 431) + 0.38;

    // Grounded sideline rehearsal sign at (481, 444)
    {
      const signGroup = new THREE.Group();
      signGroup.name = 'BigRedBandSidelineSign';
      const sy = getHeight(481, 444);
      signGroup.position.set(481, sy, 444);
      signGroup.rotation.y = Math.PI / 2;

      const postGeo = new THREE.CylinderGeometry(0.055, 0.06, 2.35, 8);
      const postL = new THREE.Mesh(postGeo, ironMat);
      postL.position.set(-1.05, 1.175, 0);
      const postR = new THREE.Mesh(postGeo, ironMat);
      postR.position.set(1.05, 1.175, 0);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.24, 0.14), redMat);
      frame.position.set(0, 1.72, 0);

      const bandSignTex = createSignCanvas(
        ['BIG RED MARCHING BAND', 'SCHOELLKOPF REHEARSAL', 'ONLY REAL BAND IN THE IVY'],
        '#141519',
        '#B31B1B'
      );
      const bandSignMat = new THREE.MeshBasicMaterial({ map: bandSignTex });
      const faceF = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 1.08), bandSignMat);
      faceF.position.set(0, 1.72, 0.08);
      const faceB = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 1.08), bandSignMat);
      faceB.position.set(0, 1.72, -0.08);
      faceB.rotation.y = Math.PI;
      signGroup.add(postL, postR, frame, faceF, faceB);
      group.add(signGroup);
    }

    const bandGroup = new THREE.Group();
    bandGroup.name = 'BigRedMarchingBand';
    bandGroup.userData.dynamic = true;
    group.add(bandGroup);

    const bCol = new THREE.Color();
    const bPart = (geo, hex, tx, ty, tz, rx = 0, ry = 0, rz = 0) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      if (g !== geo) geo.dispose();
      if (g.attributes.uv) g.deleteAttribute('uv');
      if (rx) g.rotateX(rx);
      if (ry) g.rotateY(ry);
      if (rz) g.rotateZ(rz);
      g.translate(tx, ty, tz);
      g.computeVertexNormals();
      const n = g.attributes.position.count;
      const a = new Float32Array(n * 3);
      bCol.set(hex);
      for (let i = 0; i < n; i++) bCol.toArray(a, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return g;
    };

    const sharedBandMat = new THREE.MeshLambertMaterial({ vertexColors: true });

    // (1) Merged Carnelian Red uniform torso + dark trousers + white cross-belts + tall plumed shako
    const uniformParts = [
      // Dark trousers
      bPart(new THREE.CylinderGeometry(0.08, 0.072, 0.80, 6), '#1d222b', -0.11, 0.40, 0),
      bPart(new THREE.CylinderGeometry(0.08, 0.072, 0.80, 6), '#1d222b', 0.11, 0.40, 0),
      // Carnelian Red marching jacket
      bPart(new THREE.BoxGeometry(0.44, 0.58, 0.24), '#B31B1B', 0, 1.09, 0),
      // White cross-belts
      bPart(new THREE.BoxGeometry(0.06, 0.58, 0.26), '#f5f3ed', 0, 1.09, 0, 0, 0, 0.52),
      bPart(new THREE.BoxGeometry(0.06, 0.58, 0.26), '#f5f3ed', 0, 1.09, 0, 0, 0, -0.52),
      // Raised sleeves holding instruments
      bPart(new THREE.CylinderGeometry(0.056, 0.05, 0.48, 6), '#B31B1B', -0.27, 1.16, 0.18, -0.95, 0, 0.10),
      bPart(new THREE.CylinderGeometry(0.056, 0.05, 0.48, 6), '#B31B1B', 0.27, 1.16, 0.18, -0.95, 0, -0.10),
      // Tall plumed shako hat
      bPart(new THREE.CylinderGeometry(0.138, 0.126, 0.26, 8), '#B31B1B', 0, 1.75, 0),
      bPart(new THREE.CylinderGeometry(0.132, 0.132, 0.04, 8), '#f5f3ed', 0, 1.66, 0),
      bPart(new THREE.BoxGeometry(0.16, 0.03, 0.12), '#14161a', 0, 1.63, 0.12),
      bPart(new THREE.CylinderGeometry(0.038, 0.018, 0.24, 6), '#ffffff', 0, 1.98, 0.02),
    ];
    const uniformGeo = mergeGeometries(uniformParts, false);
    for (const p of uniformParts) p.dispose();

    const bandHeadGeo = new THREE.SphereGeometry(0.142, 7, 6);

    // (3a) Gold Sousaphone / brass bell geometry (12 in front & back rows)
    const sousaParts = [
      bPart(new THREE.TorusGeometry(0.28, 0.048, 6, 12), '#e3b63a', 0.04, 1.18, 0.04, 0, Math.PI / 4, 0),
      bPart(new THREE.CylinderGeometry(0.26, 0.08, 0.34, 10), '#f4cf58', 0.16, 1.66, 0.26, Math.PI / 2 - 0.18, 0, 0),
    ];
    const sousaGeo = mergeGeometries(sousaParts, false);
    for (const p of sousaParts) p.dispose();

    // (3b) White/Carnelian snare drum geometry (6 in middle row 1)
    const drumParts = [
      bPart(new THREE.CylinderGeometry(0.22, 0.22, 0.24, 12), '#f5f3ed', 0, 0.96, 0.36),
      bPart(new THREE.CylinderGeometry(0.23, 0.23, 0.035, 12), '#B31B1B', 0, 1.07, 0.36),
      bPart(new THREE.CylinderGeometry(0.23, 0.23, 0.035, 12), '#B31B1B', 0, 0.85, 0.36),
      bPart(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 5), '#d4b283', -0.09, 1.12, 0.34, 0.35, 0, -0.45),
      bPart(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 5), '#d4b283', 0.09, 1.12, 0.34, 0.35, 0, 0.45),
    ];
    const drumGeo = mergeGeometries(drumParts, false);
    for (const p of drumParts) p.dispose();

    // (3c) Gold trumpet / mellophone geometry (6 in middle row 2)
    const trumpetParts = [
      bPart(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 6), '#e3b63a', 0, 1.38, 0.42, Math.PI / 2, 0, 0),
      bPart(new THREE.CylinderGeometry(0.11, 0.028, 0.18, 8), '#f4cf58', 0, 1.38, 0.72, Math.PI / 2, 0, 0),
    ];
    const trumpetGeo = mergeGeometries(trumpetParts, false);
    for (const p of trumpetParts) p.dispose();

    const BAND_ROWS = 4;
    const BAND_COLS = 6;
    const BAND_COUNT = BAND_ROWS * BAND_COLS; // 24

    const bandBodyMesh = new THREE.InstancedMesh(uniformGeo, sharedBandMat, BAND_COUNT);
    const bandHeadMesh = new THREE.InstancedMesh(bandHeadGeo, new THREE.MeshLambertMaterial(), BAND_COUNT);
    const sousaMesh = new THREE.InstancedMesh(sousaGeo, sharedBandMat, 12);
    const drumMesh = new THREE.InstancedMesh(drumGeo, sharedBandMat, 6);
    const trumpetMesh = new THREE.InstancedMesh(trumpetGeo, sharedBandMat, 6);

    [bandBodyMesh, bandHeadMesh, sousaMesh, drumMesh, trumpetMesh].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      bandGroup.add(m);
    });

    const bandSkins = ['#f0c8a0', '#d8a682', '#c58c64', '#9a6244', '#e5b995', '#7b4b32'];
    const marchers = [];
    let sousaIdx = 0;
    let drumIdx = 0;
    let trumpetIdx = 0;

    for (let r = 0; r < BAND_ROWS; r++) {
      for (let c = 0; c < BAND_COLS; c++) {
        const idx = r * BAND_COLS + c;
        const mx = 493 + c * 4.8; // 493..517 (within 491..519)
        const mz = 440 + r * 5.2; // 440..455.6 (within 438..458)
        let instType = 'sousa';
        let instIdx = 0;
        if (r === 0 || r === 3) {
          instType = 'sousa';
          instIdx = sousaIdx++;
        } else if (r === 1) {
          instType = 'drum';
          instIdx = drumIdx++;
        } else {
          instType = 'trumpet';
          instIdx = trumpetIdx++;
        }
        marchers.push({ x: mx, z: mz, r, c, phase: (r + c) * 0.25, instType, instIdx });
        bandHeadMesh.setColorAt(idx, bCol.set(bandSkins[(idx * 5 + r) % bandSkins.length]));
      }
    }
    bandHeadMesh.instanceColor.needsUpdate = true;

    // Drum Major on raised Carnelian/white conductor podium at (505, 434.5) facing south (+Z)
    const podiumGroup = new THREE.Group();
    podiumGroup.position.set(505, bandBaseY, 434.5);
    const podStep = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 1.8), whiteMat);
    podStep.position.y = 0.12;
    const podTop = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.50, 1.35), redMat);
    podTop.position.y = 0.49;
    const podTrim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 1.42), whiteMat);
    podTrim.position.y = 0.74;
    podiumGroup.add(podStep, podTop, podTrim);

    const dmBody = new THREE.Mesh(uniformGeo, sharedBandMat);
    dmBody.scale.setScalar(1.06);
    dmBody.position.set(0, 0.77, 0);
    const dmHead = new THREE.Mesh(bandHeadGeo, new THREE.MeshLambertMaterial({ color: '#d8a682' }));
    dmHead.scale.setScalar(1.06);
    dmHead.position.set(0, 0.77 + 1.54 * 1.06, 0);
    podiumGroup.add(dmBody, dmHead);

    // Spinning Drum Major baton / mace
    const batonPivot = new THREE.Group();
    batonPivot.position.set(-0.34, 0.77 + 1.42, 0.34);
    const batonParts = [
      bPart(new THREE.CylinderGeometry(0.022, 0.022, 1.38, 6), '#e5e9ef', 0, 0, 0),
      bPart(new THREE.SphereGeometry(0.075, 7, 6), '#f4cf58', 0, 0.72, 0),
      bPart(new THREE.ConeGeometry(0.055, 0.16, 6), '#B31B1B', 0, -0.74, 0, Math.PI, 0, 0),
    ];
    const batonGeo = mergeGeometries(batonParts, false);
    for (const p of batonParts) p.dispose();
    const batonMesh = new THREE.Mesh(batonGeo, sharedBandMat);
    batonPivot.add(batonMesh);
    podiumGroup.add(batonPivot);
    bandGroup.add(podiumGroup);

    // 4 animated Carnelian/white color-guard flags flanking left & right wings (x = 488, 522)
    const flagPoleGeo = new THREE.CylinderGeometry(0.022, 0.022, 2.55, 6);
    flagPoleGeo.translate(0, 1.275, 0);
    const flagClothParts = [
      bPart(new THREE.PlaneGeometry(1.12, 0.42), '#B31B1B', 0.56, 2.28, 0),
      bPart(new THREE.PlaneGeometry(1.12, 0.40), '#f5f3ed', 0.56, 1.87, 0),
    ];
    const flagClothGeo = mergeGeometries(flagClothParts, false);
    for (const p of flagClothParts) p.dispose();
    const flagClothMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

    const colorGuardSpots = [
      [488, 443, 0],
      [488, 453, 1.57],
      [522, 443, 3.14],
      [522, 453, 4.71],
    ];
    const colorGuards = colorGuardSpots.map(([fx, fz, ph]) => {
      const fg = new THREE.Group();
      fg.position.set(fx, bandBaseY, fz);
      const guardBody = new THREE.Mesh(uniformGeo, sharedBandMat);
      const guardHead = new THREE.Mesh(bandHeadGeo, new THREE.MeshLambertMaterial({ color: '#c58c64' }));
      guardHead.position.y = 1.54;
      fg.rotation.y = Math.PI;
      fg.add(guardBody, guardHead);

      const polePivot = new THREE.Group();
      polePivot.position.set(0.28, 1.05, 0.24);
      const pole = new THREE.Mesh(flagPoleGeo, whiteMat);
      const cloth = new THREE.Mesh(flagClothGeo, flagClothMat);
      polePivot.add(pole, cloth);
      fg.add(polePivot);

      bandGroup.add(fg);
      return { fg, polePivot, ph, baseX: fx, baseZ: fz };
    });

    const bDummy = new THREE.Object3D();
    bDummy.rotation.order = 'YXZ';
    const updateMarchingBand = (elapsed, _dt, wState) => {
      const hide = wState?.timePreset === 'night' || wState?.weather === 'rain' || wState?.weather === 'winter' || wState?.weather === 'snow';
      bandGroup.visible = !hide;
      if (hide) return;
      const t = elapsed || 0;
      // 120 BPM (~2 Hz cadence)
      const beatRad = t * Math.PI * 2;
      const stepBounce = Math.abs(Math.sin(beatRad)) * 0.16;
      const stepSway = Math.sin(beatRad) * 0.085;
      const hornSway = Math.sin(beatRad * 0.5) * 0.14;

      for (let i = 0; i < BAND_COUNT; i++) {
        const m = marchers[i];
        const b = Math.abs(Math.sin(beatRad + m.phase * 0.15)) * 0.16;
        const sway = Math.sin(beatRad + m.phase * 0.15) * 0.08;
        const yaw = Math.PI + hornSway * 0.6;

        bDummy.position.set(m.x, bandBaseY + b, m.z);
        bDummy.rotation.set(0.05 * Math.sin(beatRad * 2), yaw, sway);
        bDummy.scale.setScalar(1);
        bDummy.updateMatrix();
        bandBodyMesh.setMatrixAt(i, bDummy.matrix);

        if (m.instType === 'sousa') {
          sousaMesh.setMatrixAt(m.instIdx, bDummy.matrix);
        } else if (m.instType === 'drum') {
          drumMesh.setMatrixAt(m.instIdx, bDummy.matrix);
        } else {
          trumpetMesh.setMatrixAt(m.instIdx, bDummy.matrix);
        }

        bDummy.position.set(m.x, bandBaseY + 1.54 + b, m.z);
        bDummy.rotation.set(0, yaw, sway * 0.5);
        bDummy.updateMatrix();
        bandHeadMesh.setMatrixAt(i, bDummy.matrix);
      }
      bandBodyMesh.instanceMatrix.needsUpdate = true;
      bandHeadMesh.instanceMatrix.needsUpdate = true;
      sousaMesh.instanceMatrix.needsUpdate = true;
      drumMesh.instanceMatrix.needsUpdate = true;
      trumpetMesh.instanceMatrix.needsUpdate = true;

      // Drum Major conducting & spinning baton
      dmBody.position.y = 0.77 + stepBounce * 0.65;
      dmHead.position.y = 0.77 + 1.54 * 1.06 + stepBounce * 0.65;
      batonPivot.position.y = 0.77 + 1.44 + Math.sin(beatRad * 2) * 0.16;
      batonPivot.rotation.set(0.32 * Math.sin(beatRad), Math.cos(beatRad) * 0.25, t * 7.5);

      // Color-guard figure-8 flag wave
      for (let i = 0; i < colorGuards.length; i++) {
        const cg = colorGuards[i];
        const a = beatRad * 0.5 + cg.ph;
        cg.fg.position.y = bandBaseY + stepBounce * 0.5;
        cg.polePivot.rotation.set(
          Math.sin(a) * 0.62,
          Math.sin(a * 2) * 0.42,
          Math.cos(a) * 0.55 + stepSway
        );
      }
    };
    updateMarchingBand(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateMarchingBand });
    }
  }

  let patioPoolMat = null;
  let patioPoolMesh = null;
  // =========================================================================
  // Collegetown Bagels & Willard Straight Café Patios: Bistro Lights, Table Lanterns & Seated Diners
  // =========================================================================
  {
    // Table order matches addPicnicTable's umbrella & rotation pattern; busy tables already seat study groups
    const studyTables = new Set([3, 6, 8, 10]);
    const cafeTables = [
      ...hoTables.map(([x, z], i) => ({ x, z, rot: (i % 3) * 0.2, busy: studyTables.has(i) })),
      ...ctbTables.map(([x, z]) => ({ x, z, rot: 0.15, busy: false })),
    ];

    const glowGeos = [];
    const frameGeos = [];
    const addPart = (list, geo, x, y, z) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      if (g !== geo) geo.dispose();
      g.translate(x, y, z);
      list.push(g);
    };
    const addMerged = (list, mat, name) => {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      for (const g of list) g.dispose();
      mesh.name = name;
      group.add(mesh);
    };

    for (const { x, z, rot, busy } of cafeTables) {
      const along = busy ? 0.95 : 0.3; // keep clear of laptops and the umbrella pole
      const lx = x + Math.cos(rot) * along;
      const lz = z - Math.sin(rot) * along;
      const ly = getHeight(x, z) + 0.825;
      addPart(frameGeos, new THREE.CylinderGeometry(0.075, 0.085, 0.03, 8), lx, ly + 0.015, lz);
      addPart(glowGeos, new THREE.CylinderGeometry(0.05, 0.058, 0.15, 8), lx, ly + 0.105, lz);
      addPart(frameGeos, new THREE.ConeGeometry(0.082, 0.07, 8), lx, ly + 0.215, lz);
    }

    // Pole-to-pole string-light runs, strung above the umbrellas and clear of footpaths
    const lightRuns = [
      [[-22, 114], [-22, 131], [-22, 151], [-22, 161]],
      [[-40, 119], [-40, 137], [-40, 159]],
      [[-43, 168.5], [-31, 168.5], [-13.5, 163.2]],
      [[-80.6, 623.6], [-73, 630.2]],
      [[-79.9, 627.2], [-73, 630.2]],
      [[-84.2, 662], [-83.4, 670.2]],
      [[-78.6, 662.2], [-78.4, 670.4]],
    ];
    const POLE_H = 3.7;
    const poles = new Set();
    for (const run of lightRuns) {
      for (let i = 0; i < run.length; i++) {
        const [x1, z1] = run[i];
        const y1 = getHeight(x1, z1) + POLE_H;
        const key = `${x1},${z1}`;
        if (!poles.has(key)) {
          poles.add(key);
          addPart(frameGeos, new THREE.CylinderGeometry(0.04, 0.055, POLE_H + 0.4, 6), x1, y1 - POLE_H / 2 - 0.2, z1);
          addPart(frameGeos, new THREE.SphereGeometry(0.075, 6, 5), x1, y1 + 0.02, z1);
        }
        if (i === 0) continue;
        const [x0, z0] = run[i - 1];
        const y0 = getHeight(x0, z0) + POLE_H;
        const len = Math.hypot(x1 - x0, z1 - z0);
        const sag = Math.min(0.55, len * 0.035);
        const at = (u) => new THREE.Vector3(
          x0 + (x1 - x0) * u,
          y0 + (y1 - y0) * u - sag * 4 * u * (1 - u) - 0.06,
          z0 + (z1 - z0) * u
        );
        const cablePts = [];
        for (let k = 0; k <= 8; k++) cablePts.push(at(k / 8));
        addPart(frameGeos, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 12, 0.013, 3), 0, 0, 0);
        const bulbs = Math.max(4, Math.round(len / 0.9));
        for (let b = 0; b < bulbs; b++) {
          const p = at((b + 0.5) / bulbs);
          addPart(glowGeos, new THREE.IcosahedronGeometry(0.075, 0), p.x, p.y - 0.1, p.z);
        }
      }
    }
    addMerged(frameGeos, ironMat, 'CafePatioFrames');
    addMerged(glowGeos, cafeGlowMat, 'CafePatioLights');

    // Warm evening ground-light pools beneath Ho Plaza & Collegetown Bagels streetlamps and café tables (0 dynamic lights)
    {
      const poolCanvas = document.createElement('canvas');
      poolCanvas.width = poolCanvas.height = 128;
      const pctx = poolCanvas.getContext('2d');
      if (pctx) {
        const grad = pctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        grad.addColorStop(0.0, 'rgba(255, 206, 128, 0.92)');
        grad.addColorStop(0.32, 'rgba(255, 174, 82, 0.56)');
        grad.addColorStop(0.68, 'rgba(240, 134, 44, 0.18)');
        grad.addColorStop(1.0, 'rgba(220, 110, 30, 0.0)');
        pctx.fillStyle = grad;
        pctx.fillRect(0, 0, 128, 128);
      }
      const poolTex = new THREE.CanvasTexture(poolCanvas);
      poolTex.colorSpace = THREE.SRGBColorSpace;

      const poolSpecs = [];
      for (const [tx, tz] of hoTables) poolSpecs.push({ x: tx, z: tz, r: 3.3, isTable: true });
      for (let z = 65; z <= 220; z += 22) {
        poolSpecs.push({ x: -45, z, r: 4.8, isTable: false });
        poolSpecs.push({ x: z >= 210 ? -14 : -12, z, r: 4.8, isTable: false });
      }
      for (const [tx, tz] of ctbTables) poolSpecs.push({ x: tx, z: tz, r: 3.1, isTable: true });
      for (const [lx, lz] of ctbLamps) poolSpecs.push({ x: lx, z: lz, r: 4.6, isTable: false });

      const poolGeo = new THREE.PlaneGeometry(2, 2);
      poolGeo.rotateX(-Math.PI / 2);
      patioPoolMat = new THREE.MeshBasicMaterial({
        map: poolTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      patioPoolMat.name = 'PatioLightPoolMat';

      patioPoolMesh = new THREE.InstancedMesh(poolGeo, patioPoolMat, poolSpecs.length);
      patioPoolMesh.name = 'PatioLightPools';
      patioPoolMesh.castShadow = false;
      patioPoolMesh.receiveShadow = false;
      patioPoolMesh.renderOrder = 2;

      const poolDummy = new THREE.Object3D();
      const poolUp = new THREE.Vector3(0, 1, 0);
      const poolNormal = new THREE.Vector3();
      const poolQuat = new THREE.Quaternion();
      const tablePoolCol = new THREE.Color('#ffbd6e');
      const lampPoolCol = new THREE.Color('#ffd08a');

      for (let i = 0; i < poolSpecs.length; i++) {
        const ps = poolSpecs[i];
        const inHoPaver = ps.x >= -45 && ps.x <= -11 && ps.z >= 92 && ps.z <= 184;
        const py = getHeight(ps.x, ps.z) + (inHoPaver ? 0.16 : 0.04);
        const hx = (getHeight(ps.x + 1, ps.z) - getHeight(ps.x - 1, ps.z)) * 0.5;
        const hz = (getHeight(ps.x, ps.z + 1) - getHeight(ps.x, ps.z - 1)) * 0.5;
        poolNormal.set(-hx, 1, -hz).normalize();
        poolQuat.setFromUnitVectors(poolUp, poolNormal);

        poolDummy.position.set(ps.x, py, ps.z);
        poolDummy.quaternion.copy(poolQuat);
        poolDummy.scale.set(ps.r, 1, ps.r);
        poolDummy.updateMatrix();
        patioPoolMesh.setMatrixAt(i, poolDummy.matrix);
        patioPoolMesh.setColorAt(i, ps.isTable ? tablePoolCol : lampPoolCol);
      }
      patioPoolMesh.instanceMatrix.needsUpdate = true;
      if (patioPoolMesh.instanceColor) patioPoolMesh.instanceColor.needsUpdate = true;
      patioPoolMesh.visible = false;
      group.add(patioPoolMesh);
    }

    // Seated diners: 2-3 per free table on the two benches, facing across the tabletop
    const SEAT_Y = 0.485;
    const seatPatterns = [
      [[-0.42, -1], [0.4, 1]],
      [[-0.4, -1], [0.42, -1], [0.05, 1]],
      [[0.38, -1], [-0.42, 1], [0.42, 1]],
    ];
    const diners = [];
    cafeTables.forEach((tb, tIdx) => {
      if (tb.busy) return;
      const c = Math.cos(tb.rot);
      const sn = Math.sin(tb.rot);
      const y = getHeight(tb.x, tb.z) + SEAT_Y;
      const seats = seatPatterns[tIdx % seatPatterns.length];
      seats.forEach(([ox, side], k) => {
        if (tb.x === -76 && side > 0) return; // waste station backs onto this bench
        const oz = side * 0.84;
        diners.push({
          x: tb.x + ox * c + oz * sn,
          y,
          z: tb.z - ox * sn + oz * c,
          yaw: tb.rot + (side > 0 ? Math.PI : 0),
          lookBias: Math.max(-0.45, Math.min(0.45, side * ox * 0.6)),
          phase: (tIdx * 1.7 + k * 2.3) % (Math.PI * 2),
          talkFreq: 0.62 + ((tIdx + k) % 4) * 0.09,
          sipPeriod: 9 + ((tIdx * 3 + k * 5) % 7),
          sipOffset: (tIdx * 2.9 + k * 4.1) % 9,
        });
      });
    });

    const dinerPart = (geo, x, y, z, rx = 0, rz = 0) => {
      const g = geo.toNonIndexed();
      geo.dispose();
      if (rx) g.rotateX(rx);
      if (rz) g.rotateZ(rz);
      g.translate(x, y, z);
      return g;
    };
    const mergeParts = (parts) => {
      const merged = mergeGeometries(parts, false);
      for (const g of parts) g.dispose();
      return merged;
    };
    // Seat-origin figure facing +Z; the right forearm and mug pivot at the elbow
    const legsGeo = mergeParts([
      dinerPart(new THREE.BoxGeometry(0.16, 0.15, 0.46), -0.11, 0.075, 0.18),
      dinerPart(new THREE.BoxGeometry(0.16, 0.15, 0.46), 0.11, 0.075, 0.18),
      dinerPart(new THREE.BoxGeometry(0.13, 0.50, 0.14), -0.11, -0.23, 0.36),
      dinerPart(new THREE.BoxGeometry(0.13, 0.50, 0.14), 0.11, -0.23, 0.36),
    ]);
    const torsoGeo = mergeParts([
      dinerPart(new THREE.BoxGeometry(0.42, 0.54, 0.26), 0, 0.36, 0),
      dinerPart(new THREE.BoxGeometry(0.11, 0.30, 0.12), -0.26, 0.46, 0.05, -0.35),
      dinerPart(new THREE.BoxGeometry(0.10, 0.10, 0.32), -0.22, 0.385, 0.24),
      dinerPart(new THREE.BoxGeometry(0.11, 0.30, 0.12), 0.26, 0.46, 0.05, -0.35),
    ]);
    const headGeo = new THREE.SphereGeometry(0.155, 7, 6);
    const forearmGeo = new THREE.BoxGeometry(0.10, 0.10, 0.32);
    forearmGeo.translate(0, 0, 0.14);
    const mugGeo = mergeParts([
      dinerPart(new THREE.CylinderGeometry(0.048, 0.042, 0.11, 8), 0, 0.06, 0.33),
      dinerPart(new THREE.TorusGeometry(0.032, 0.01, 4, 8), 0.055, 0.06, 0.33),
    ]);

    const dinerGroup = new THREE.Group();
    dinerGroup.name = 'CafePatioDiners';
    dinerGroup.userData.dynamic = true;
    const n = diners.length;
    const tintMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const legsMesh = new THREE.InstancedMesh(legsGeo, new THREE.MeshLambertMaterial({ color: '#2b3545' }), n);
    const torsoMesh = new THREE.InstancedMesh(torsoGeo, tintMat, n);
    const headMesh = new THREE.InstancedMesh(headGeo, tintMat, n);
    const forearmMesh = new THREE.InstancedMesh(forearmGeo, tintMat, n);
    const mugMesh = new THREE.InstancedMesh(mugGeo, tintMat, n);
    [legsMesh, torsoMesh, headMesh, forearmMesh, mugMesh].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      dinerGroup.add(m);
    });

    const sweaters = ['#B31B1B', '#e8e3d8', '#28446b', '#35593c', '#c98b3c', '#4a5160', '#9E1616'];
    const skins = ['#f0c8a0', '#d8a682', '#c58c64', '#9a6244', '#e5b995', '#7b4b32'];
    const mugs = ['#f4efe4', '#B31B1B', '#dfe7ea'];
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      col.set(sweaters[(i * 3) % sweaters.length]);
      torsoMesh.setColorAt(i, col);
      forearmMesh.setColorAt(i, col);
      headMesh.setColorAt(i, col.set(skins[(i * 5 + 1) % skins.length]));
      mugMesh.setColorAt(i, col.set(mugs[i % mugs.length]));
    }

    const seat = new THREE.Object3D();
    seat.rotation.order = 'YXZ';
    const joint = new THREE.Object3D();
    joint.rotation.order = 'YXZ';
    const world = new THREE.Matrix4();
    const DINER_TICK = 1 / 20;
    let dinerClock = DINER_TICK;
    let presence = 0;
    const updateCafeDiners = (elapsed, dt, wState) => {
      const hour = resolveCampusHour(wState);
      const weather = wState?.weather;
      const dry = weather !== 'rain' && weather !== 'winter' && weather !== 'snow' && wState?.season !== 'winter';
      const open = (hour >= 11.5 && hour < 14.5) || (hour >= 17 && hour < 23.5);
      dinerGroup.visible = dry && open;
      if (!dinerGroup.visible) {
        presence = 0;
        dinerClock = DINER_TICK;
        return;
      }
      dinerClock += dt || 0;
      if (dinerClock < DINER_TICK) return;
      presence = dt > 0 ? Math.min(1, presence + Math.min(dinerClock, 0.2) * 1.6) : 1;
      dinerClock = 0;
      const t = elapsed || 0;
      const grow = presence * presence * (3 - 2 * presence);

      for (let i = 0; i < n; i++) {
        const d = diners[i];
        seat.position.set(d.x, d.y, d.z);
        seat.rotation.set(0, d.yaw, 0);
        seat.scale.setScalar(grow);
        seat.updateMatrix();
        legsMesh.setMatrixAt(i, seat.matrix);

        const talk = Math.sin(t * d.talkFreq + d.phase);
        seat.rotation.set(
          0.05 + Math.sin(t * 0.7 + d.phase) * 0.03,
          d.yaw + talk * 0.07,
          Math.sin(t * 0.53 + d.phase * 1.4) * 0.028
        );
        seat.updateMatrix();
        torsoMesh.setMatrixAt(i, seat.matrix);

        // One smooth raise-hold-lower mug lift (2.6 s) every 9-15 s
        const sipT = (t + d.sipOffset) % d.sipPeriod;
        const lift = smooth01(0, 0.8, sipT) * (1 - smooth01(1.8, 2.6, sipT));

        const nodGate = Math.max(0, Math.sin(t * 0.47 + d.phase * 1.7));
        joint.position.set(0, 0.79, 0.03);
        joint.rotation.set(
          0.04 + nodGate * Math.sin(t * 3.1 + d.phase) * 0.11 * (1 - lift) - lift * 0.12,
          (d.lookBias + talk * 0.22) * (1 - lift),
          0
        );
        joint.updateMatrix();
        headMesh.setMatrixAt(i, world.multiplyMatrices(seat.matrix, joint.matrix));

        joint.position.set(0.25, 0.385, 0.10);
        joint.rotation.set(-1.02 * lift, -0.12 - 0.62 * lift, 0);
        joint.updateMatrix();
        world.multiplyMatrices(seat.matrix, joint.matrix);
        forearmMesh.setMatrixAt(i, world);
        mugMesh.setMatrixAt(i, world);
      }
      legsMesh.instanceMatrix.needsUpdate = true;
      torsoMesh.instanceMatrix.needsUpdate = true;
      headMesh.instanceMatrix.needsUpdate = true;
      forearmMesh.instanceMatrix.needsUpdate = true;
      mugMesh.instanceMatrix.needsUpdate = true;
    };
    updateCafeDiners(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateCafeDiners });
    }
    group.add(dinerGroup);
  }

  // =========================================================================
  // Seasonal Campus Vignettes: spring hammocks & petals, autumn Homecoming banners, winter steam grates
  // (footprints mirrored in STUDY_PROP_EXCLUSIONS, src/systems/minigames.js)
  // =========================================================================
  {
    const seasonalVignettesGroup = new THREE.Group();
    seasonalVignettesGroup.name = 'SeasonalVignettes';
    seasonalVignettesGroup.userData.dynamic = true;
    const springGroup = new THREE.Group();
    springGroup.name = 'SpringVignettes';
    const autumnGroup = new THREE.Group();
    autumnGroup.name = 'AutumnVignettes';
    const winterGroup = new THREE.Group();
    winterGroup.name = 'WinterVignettes';
    seasonalVignettesGroup.add(springGroup, autumnGroup, winterGroup);

    const mergeParts = (parts) => {
      const merged = mergeGeometries(parts, false);
      for (const p of parts) p.dispose();
      return merged;
    };
    const addInstanced = (parent, name, geo, mat, count, animated = false) => {
      const mesh = new THREE.InstancedMesh(geo, mat, count);
      mesh.name = name;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      if (animated) mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      parent.add(mesh);
      return mesh;
    };
    const vigDummy = new THREE.Object3D();
    const vigColor = new THREE.Color();
    const vigUp = new THREE.Vector3(0, 1, 0);
    const vigNormal = new THREE.Vector3();
    const vigSpin = new THREE.Quaternion();
    // Seats vigDummy on the terrain at (x, z), tilted to the local slope and spun by yaw
    const seatOnSlope = (x, z, lift, yaw) => {
      const e = 0.6;
      vigNormal.set(
        getHeight(x - e, z) - getHeight(x + e, z),
        2 * e,
        getHeight(x, z - e) - getHeight(x, z + e)
      ).normalize();
      vigDummy.position.set(x, getHeight(x, z) + lift, z);
      vigDummy.quaternion.setFromUnitVectors(vigUp, vigNormal).multiply(vigSpin.setFromAxisAngle(vigUp, yaw));
    };

    // --- Spring: quad hammocks [x, z, yaw, fabric tint] ---
    const HAMMOCK_HALF = 2.1;
    const HAMMOCK_HANG = 1.5;
    const hammocks = [
      [-10, -76, 0.35, '#ffffff'],
      [34, -134, 1.2, '#bcd6ee'],
      [514, -80, 0.15, '#ffffff'],
      [618, -78, -0.4, '#cfe6bf'],
    ].map(([x, z, yaw, tint], i) => {
      const hx = Math.cos(yaw) * HAMMOCK_HALF;
      const hz = -Math.sin(yaw) * HAMMOCK_HALF;
      const y0 = getHeight(x - hx, z - hz);
      const y1 = getHeight(x + hx, z + hz);
      return {
        x, z, yaw, tint, hx, hz, y0, y1,
        y: (y0 + y1) / 2 + HAMMOCK_HANG,
        tilt: Math.atan2(y1 - y0, HAMMOCK_HALF * 2),
        phase: i * 1.7,
      };
    });

    const postShaft = new THREE.CylinderGeometry(0.075, 0.095, 2.4, 8);
    postShaft.translate(0, 0.6, 0);
    const hammockPosts = addInstanced(springGroup, 'HammockPosts', postShaft, woodMat, hammocks.length * 2);
    const capGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.06, 8);
    capGeo.translate(0, 1.82, 0);
    const eyeGeo = new THREE.TorusGeometry(0.085, 0.014, 5, 12);
    eyeGeo.rotateX(Math.PI / 2);
    eyeGeo.translate(0, HAMMOCK_HANG, 0);
    const hammockHardware = addInstanced(
      springGroup, 'HammockHardware', mergeParts([capGeo, eyeGeo]), brushedSteelMat, hammocks.length * 2
    );
    hammocks.forEach((h, i) => {
      for (let side = 0; side < 2; side++) {
        const s = side === 0 ? -1 : 1;
        vigDummy.position.set(h.x + h.hx * s, side === 0 ? h.y0 : h.y1, h.z + h.hz * s);
        vigDummy.rotation.set(0, h.yaw, 0);
        vigDummy.scale.setScalar(1);
        vigDummy.updateMatrix();
        hammockPosts.setMatrixAt(i * 2 + side, vigDummy.matrix);
        hammockHardware.setMatrixAt(i * 2 + side, vigDummy.matrix);
      }
    });

    // Fabric hangs from the post-to-post axis (local x) as a catenary with gathered ends and cupped sides
    const FABRIC_HALF = 1.32;
    const slingWidth = (t) => 0.52 * (1 - 0.42 * Math.pow(Math.abs(t), 3));
    const slingY = (t, v) => -0.98 + 0.66 * (Math.cosh(1.6 * t) - 1) / (Math.cosh(1.6) - 1)
      + 0.17 * v * v * (1 - 0.6 * t * t);
    const indexedSling = new THREE.PlaneGeometry(2, 2, 16, 8);
    const slingPos = indexedSling.attributes.position;
    for (let i = 0; i < slingPos.count; i++) {
      const t = slingPos.getX(i);
      const v = slingPos.getY(i);
      slingPos.setXYZ(i, t * FABRIC_HALF, slingY(t, v), v * slingWidth(t));
    }
    indexedSling.computeVertexNormals();
    const slingGeo = indexedSling.toNonIndexed();
    indexedSling.dispose();
    const slingUv = slingGeo.attributes.uv;
    const slingCols = new Float32Array(slingUv.count * 3);
    for (let i = 0; i < slingUv.count; i += 3) {
      const band = Math.floor(((slingUv.getY(i) + slingUv.getY(i + 1) + slingUv.getY(i + 2)) / 3) * 8);
      vigColor.set(band % 2 === 0 ? '#B31B1B' : '#f3efe4');
      for (let k = 0; k < 3; k++) vigColor.toArray(slingCols, (i + k) * 3);
    }
    slingGeo.setAttribute('color', new THREE.BufferAttribute(slingCols, 3));
    const hammockFabric = addInstanced(
      springGroup,
      'HammockFabric',
      slingGeo,
      new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      hammocks.length,
      true
    );
    hammocks.forEach((h, i) => hammockFabric.setColorAt(i, vigColor.set(h.tint)));

    const ropeParts = [];
    const ropeFrom = new THREE.Vector3();
    const ropeDir = new THREE.Vector3();
    for (const s of [-1, 1]) {
      for (const v of [-1, -0.5, 0, 0.5, 1]) {
        ropeFrom.set(s * FABRIC_HALF, slingY(s, v), v * slingWidth(s));
        ropeDir.set(s * (HAMMOCK_HALF - 0.09), 0, 0).sub(ropeFrom);
        const len = ropeDir.length();
        const rope = new THREE.CylinderGeometry(0.009, 0.009, len, 4);
        rope.applyQuaternion(vigSpin.setFromUnitVectors(vigUp, ropeDir.normalize()));
        rope.translate(ropeFrom.x + ropeDir.x * len / 2, ropeFrom.y + ropeDir.y * len / 2, ropeFrom.z + ropeDir.z * len / 2);
        ropeParts.push(rope);
      }
    }
    const hammockRopes = addInstanced(springGroup, 'HammockRopes', mergeParts(ropeParts), whiteMat, hammocks.length, true);

    // --- Spring: fallen cherry-blossom petals along the Arts Quad & Ho Plaza lawn borders ---
    const petalClusters = [
      [-34, -80], [-36, -92], [-10, -156], [26, -164], [28, -60], [58, -36], [-2, -124], [8, -172],
      [-19, 74], [-24, 195], [-4, 99], [-52, 178], [-10, 73], [-4, 188],
    ];
    const PETALS_PER_CLUSTER = 90;
    const petalGeo = new THREE.CircleGeometry(0.06, 6);
    petalGeo.scale(1, 0.68, 1);
    petalGeo.rotateX(-Math.PI / 2);
    const petalMesh = addInstanced(
      springGroup,
      'CherryBlossomPetals',
      petalGeo,
      new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
      petalClusters.length * PETALS_PER_CLUSTER
    );
    const petalTints = ['#f5b8c8', '#fbdde5', '#fff6f7', '#eea0b6'];
    let petalSeed = 1868;
    const petalRand = () => {
      petalSeed = (petalSeed * 1664525 + 1013904223) >>> 0;
      return petalSeed / 4294967296;
    };
    petalClusters.forEach(([cx, cz], c) => {
      for (let i = 0; i < PETALS_PER_CLUSTER; i++) {
        const n = c * PETALS_PER_CLUSTER + i;
        const ang = petalRand() * Math.PI * 2;
        const rad = Math.pow(petalRand(), 0.7) * 2.1;
        seatOnSlope(cx + Math.cos(ang) * rad * 1.3, cz + Math.sin(ang) * rad, 0.035 + petalRand() * 0.025, petalRand() * 6.28);
        vigDummy.scale.setScalar(0.75 + petalRand() * 0.6);
        vigDummy.updateMatrix();
        petalMesh.setMatrixAt(n, vigDummy.matrix);
        petalMesh.setColorAt(n, vigColor.set(petalTints[Math.floor(petalRand() * petalTints.length)]));
      }
    });

    // --- Autumn: Homecoming pennants on existing light posts [x, z, arm direction] ---
    const pennantPosts = [
      [-45, 87, 1], [-45, 109, 1], [-45, 131, 1], [-45, 153, 1], [-12, 87, -1], [-12, 153, -1],
      [-28, -152, 1], [-28, -100, 1], [-28, -74, 1], [56, -178, -1], [56, -100, -1], [56, -74, -1],
    ];
    // Two back-to-back faces so the lettering reads correctly from both sides
    const doubleFace = (w, h, vertical) => mergeParts([0, Math.PI].map((ry) => {
      const face = vertical ? new THREE.PlaneGeometry(h, w) : new THREE.PlaneGeometry(w, h);
      if (vertical) face.rotateZ(Math.PI / 2);
      face.translate(0, -h / 2, 0.012);
      face.rotateY(ry);
      return face;
    }));
    const PENNANT_ARM_Y = 4.12;
    const PENNANT_OFFSET = 0.46;
    const pennantGeo = doubleFace(0.66, 1.5, true);
    const makeBannerMat = (lines, bg, accent, text) => new THREE.MeshLambertMaterial({
      map: createSignCanvas(lines, bg, accent, text),
    });
    const pennantMeshes = [
      makeBannerMat(['CORNELL HOMECOMING', 'BIG RED'], '#B31B1B', '#f4f1ea', '#f4f1ea'),
      makeBannerMat(['BIG RED', 'CORNELL HOMECOMING'], '#f4f1ea', '#B31B1B', '#B31B1B'),
    ].map((mat, i) => addInstanced(autumnGroup, `HomecomingPennants${i}`, pennantGeo, mat, pennantPosts.length / 2, true));

    const armRod = new THREE.CylinderGeometry(0.018, 0.018, 0.86, 6);
    armRod.rotateZ(Math.PI / 2);
    armRod.translate(0.41, 0, 0);
    const armTip = new THREE.SphereGeometry(0.035, 8, 6);
    armTip.translate(0.85, 0, 0);
    const armClamp = new THREE.CylinderGeometry(0.085, 0.085, 0.09, 8);
    const pennantArms = addInstanced(
      autumnGroup, 'HomecomingPennantArms', mergeParts([armRod, armTip, armClamp]), ironMat, pennantPosts.length
    );
    const pennants = pennantPosts.map(([x, z, dir], i) => {
      const y = getHeight(x, z) + PENNANT_ARM_Y;
      vigDummy.position.set(x, y, z);
      vigDummy.rotation.set(0, dir > 0 ? 0 : Math.PI, 0);
      vigDummy.scale.setScalar(1);
      vigDummy.updateMatrix();
      pennantArms.setMatrixAt(i, vigDummy.matrix);
      return { x: x + dir * PENNANT_OFFSET, y: y - 0.02, z, phase: i * 1.3 };
    });

    // --- Autumn: ceremonial Homecoming banner frame beside the Ho Plaza north entry ---
    const frameX = -44;
    const frameZ = 72;
    const frameYaw = 0.7;
    const FRAME_HALF = 1.85;
    const frameSpanX = Math.cos(frameYaw) * FRAME_HALF;
    const frameSpanZ = -Math.sin(frameYaw) * FRAME_HALF;
    const frameFeet = [-1, 1].map((s) => getHeight(frameX + frameSpanX * s, frameZ + frameSpanZ * s));
    const frameY = Math.max(frameFeet[0], frameFeet[1]);
    const FRAME_TOP = 3.25;
    const homecomingFrame = new THREE.Group();
    homecomingFrame.name = 'HomecomingBannerFrame';
    homecomingFrame.position.set(frameX, frameY, frameZ);
    homecomingFrame.rotation.y = frameYaw;
    const frameIron = [];
    const frameStone = [];
    const frameRed = [];
    [-1, 1].forEach((s, i) => {
      const foot = frameFeet[i] - frameY;
      const post = new THREE.CylinderGeometry(0.055, 0.065, FRAME_TOP - foot, 10);
      post.translate(s * FRAME_HALF, (FRAME_TOP + foot) / 2, 0);
      frameIron.push(post);
      const block = new THREE.BoxGeometry(0.62, 0.62, 0.78);
      block.translate(s * FRAME_HALF, foot + 0.03, 0);
      frameStone.push(block);
      const finial = new THREE.SphereGeometry(0.12, 12, 9);
      finial.translate(s * FRAME_HALF, FRAME_TOP + 0.09, 0);
      frameRed.push(finial);
    });
    const beam = new THREE.CylinderGeometry(0.045, 0.045, FRAME_HALF * 2, 8);
    beam.rotateZ(Math.PI / 2);
    beam.translate(0, FRAME_TOP - 0.12, 0);
    frameIron.push(beam);
    for (const [parts, mat] of [[frameIron, ironMat], [frameStone, limestoneMat], [frameRed, redMat]]) {
      const mesh = new THREE.Mesh(mergeParts(parts), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      homecomingFrame.add(mesh);
    }
    const homecomingCloth = new THREE.Mesh(
      doubleFace(3.4, 1.7, false),
      makeBannerMat(['CORNELL HOMECOMING', 'WELCOME BACK, BIG RED', 'HO PLAZA'], '#B31B1B', '#f4f1ea', '#f4f1ea')
    );
    homecomingCloth.position.y = FRAME_TOP - 0.17;
    homecomingCloth.castShadow = true;
    homecomingFrame.add(homecomingCloth);
    autumnGroup.add(homecomingFrame);

    // --- Winter: steam-tunnel grates [x, z, yaw] with one shared plume mesh ---
    const steamGrates = [[-19, 72, 0.1], [-46, 183, 0], [-50, 54, 0.5], [-12, 22, 0], [94, 364, 0]];
    const curbParts = [];
    for (const s of [-1, 1]) {
      const long = new THREE.BoxGeometry(1.7, 0.4, 0.16);
      long.translate(0, -0.17, s * 0.57);
      const short = new THREE.BoxGeometry(0.16, 0.4, 0.98);
      short.translate(s * 0.77, -0.17, 0);
      curbParts.push(long, short);
    }
    const gratePit = new THREE.BoxGeometry(1.38, 0.3, 0.98);
    gratePit.translate(0, -0.2, 0);
    const barParts = [];
    for (let i = 0; i < 11; i++) {
      const bar = new THREE.BoxGeometry(0.045, 0.05, 0.98);
      bar.translate(-0.6 + i * 0.12, 0, 0);
      barParts.push(bar);
    }
    for (const bz of [-0.3, 0, 0.3]) {
      const tie = new THREE.BoxGeometry(1.38, 0.035, 0.035);
      tie.translate(0, -0.005, bz);
      barParts.push(tie);
    }
    const grateMeshes = [
      addInstanced(winterGroup, 'SteamGrateCurbs', mergeParts(curbParts), stoneMat, steamGrates.length),
      addInstanced(
        winterGroup, 'SteamGratePits', gratePit, new THREE.MeshLambertMaterial({ color: '#08090b' }), steamGrates.length
      ),
      addInstanced(winterGroup, 'SteamGrateBars', mergeParts(barParts), ironMat, steamGrates.length),
    ];
    const grateY = steamGrates.map(([x, z, yaw], i) => {
      seatOnSlope(x, z, 0.08, yaw);
      vigDummy.scale.setScalar(1);
      vigDummy.updateMatrix();
      for (const mesh of grateMeshes) mesh.setMatrixAt(i, vigDummy.matrix);
      return vigDummy.position.y;
    });

    const puffCanvas = document.createElement('canvas');
    puffCanvas.width = puffCanvas.height = 64;
    const puffCtx = puffCanvas.getContext('2d');
    const puffGrad = puffCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    puffGrad.addColorStop(0, 'rgba(255,255,255,0.85)');
    puffGrad.addColorStop(0.45, 'rgba(255,255,255,0.38)');
    puffGrad.addColorStop(1, 'rgba(255,255,255,0)');
    puffCtx.fillStyle = puffGrad;
    puffCtx.fillRect(0, 0, 64, 64);

    const PUFFS_PER_GRATE = 11;
    const puffCount = steamGrates.length * PUFFS_PER_GRATE;
    const puffGeo = new THREE.PlaneGeometry(1, 1);
    const puffAlpha = new THREE.InstancedBufferAttribute(new Float32Array(puffCount), 1);
    puffAlpha.setUsage(THREE.DynamicDrawUsage);
    puffGeo.setAttribute('aPuffAlpha', puffAlpha);
    const puffMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(puffCanvas),
      transparent: true,
      depthWrite: false,
    });
    // Camera-facing puffs with a per-instance fade
    puffMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aPuffAlpha;\nvarying float vPuffAlpha;')
        .replace(
          '#include <project_vertex>',
          `vPuffAlpha = aPuffAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
          mvPosition.xy += (instanceMatrix * vec4(position, 0.0)).xy;
          gl_Position = projectionMatrix * mvPosition;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vPuffAlpha;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vPuffAlpha;');
    };
    puffMat.customProgramCacheKey = () => 'steam-grate-puff';
    const puffMesh = addInstanced(winterGroup, 'SteamGratePlumes', puffGeo, puffMat, puffCount, true);
    puffMesh.receiveShadow = false;
    const puffs = [];
    for (let i = 0; i < puffCount; i++) {
      const n = i % PUFFS_PER_GRATE;
      const g = Math.floor(i / PUFFS_PER_GRATE);
      puffs.push({
        x: steamGrates[g][0] + Math.sin(i * 2.4) * 0.42,
        y: grateY[g],
        z: steamGrates[g][1] + Math.cos(i * 3.7) * 0.26,
        offset: (n + g * 0.37) / PUFFS_PER_GRATE,
        rate: 0.2 + (i % 3) * 0.012,
        phase: i * 2.1,
      });
    }
    const steamDayCol = new THREE.Color('#c9d3de');
    const steamSunsetCol = new THREE.Color('#c4b6b2');
    const steamNightCol = new THREE.Color('#5d6673');

    const updateSeasonalVignettes = (elapsed, _dt, wState) => {
      const t = elapsed || 0;
      const weather = wState?.weather;
      const snowy = weather === 'winter' || weather === 'snow';
      const isSpring = wState?.season === 'spring' && !snowy;
      const isAutumn = wState?.season === 'autumn' && !snowy;
      const isWinter = wState?.season === 'winter' || snowy;
      springGroup.visible = isSpring;
      autumnGroup.visible = isAutumn;
      winterGroup.visible = isWinter;
      const gust = weather === 'rain' ? 1.7 : 1.0;

      if (isSpring) {
        vigDummy.rotation.order = 'YZX';
        vigDummy.scale.setScalar(1);
        for (let i = 0; i < hammocks.length; i++) {
          const h = hammocks[i];
          const sway = (Math.sin(t * 1.15 + h.phase) * 0.075 + Math.sin(t * 0.47 + h.phase * 1.6) * 0.035) * gust;
          vigDummy.position.set(h.x, h.y, h.z);
          vigDummy.rotation.set(sway, h.yaw, h.tilt);
          vigDummy.updateMatrix();
          hammockFabric.setMatrixAt(i, vigDummy.matrix);
          hammockRopes.setMatrixAt(i, vigDummy.matrix);
        }
        hammockFabric.instanceMatrix.needsUpdate = true;
        hammockRopes.instanceMatrix.needsUpdate = true;
      }

      if (isAutumn) {
        vigDummy.rotation.order = 'YXZ';
        vigDummy.scale.setScalar(1);
        for (let i = 0; i < pennants.length; i++) {
          const p = pennants[i];
          const wind = computeCampusWind(t, wState, p.x, p.z);
          const pitchSway = (wind.wave * 0.045 + Math.sin(t * 1.65 + p.phase) * 0.068 + Math.sin(t * 4.1 + p.phase * 1.7) * 0.026) * wind.strength;
          const rollSway = (Math.sin(t * 1.15 + p.phase * 0.8) * 0.028 + Math.sin(t * 3.3 + p.phase * 1.4) * 0.014) * wind.strength;
          vigDummy.position.set(p.x, p.y, p.z);
          vigDummy.rotation.set(pitchSway, 0, rollSway);
          vigDummy.updateMatrix();
          pennantMeshes[i % 2].setMatrixAt(i >> 1, vigDummy.matrix);
        }
        pennantMeshes[0].instanceMatrix.needsUpdate = true;
        pennantMeshes[1].instanceMatrix.needsUpdate = true;
        const hcWind = computeCampusWind(t, wState, frameX, frameZ);
        homecomingCloth.rotation.x = (hcWind.wave * 0.032 + Math.sin(t * 1.3) * 0.042 + Math.sin(t * 3.1 + 0.8) * 0.018) * hcWind.strength;
        homecomingCloth.rotation.z = (Math.sin(t * 0.95 + 0.4) * 0.012 + Math.sin(t * 2.4 + 1.1) * 0.006) * hcWind.strength;
      }

      if (isWinter) {
        const preset = wState?.timePreset;
        puffMat.color.copy(preset === 'night' ? steamNightCol : (preset === 'sunset' ? steamSunsetCol : steamDayCol));
        for (let i = 0; i < puffCount; i++) {
          const p = puffs[i];
          const life = (t * p.rate + p.offset) % 1;
          const drift = life * life;
          vigDummy.position.set(
            p.x + drift * 0.95 + Math.sin(t * 0.9 + p.phase) * 0.16 * life,
            p.y + 0.12 + life * 3.1,
            p.z + drift * 0.4 + Math.cos(t * 0.75 + p.phase) * 0.14 * life
          );
          vigDummy.rotation.set(0, 0, p.phase + t * 0.18);
          vigDummy.scale.setScalar(0.55 + life * 1.75);
          vigDummy.updateMatrix();
          puffMesh.setMatrixAt(i, vigDummy.matrix);
          puffAlpha.array[i] = 0.72 * smooth01(0, 0.14, life) * (1 - smooth01(0.35, 1, life));
        }
        puffMesh.instanceMatrix.needsUpdate = true;
        puffAlpha.needsUpdate = true;
      }
    };
    // Seed every season's transforms once, then start hidden until the live weather state arrives
    for (const season of ['spring', 'autumn', 'winter']) updateSeasonalVignettes(0, 0, { season });
    updateSeasonalVignettes(0, 0, null);
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateSeasonalVignettes });
    }
    group.add(seasonalVignettesGroup);
  }

  // =========================================================================
  // Time-of-Day Glow Ramp for Carriage Lamps, TCAT Shelters & Blue Light Phones
  // =========================================================================
  {
    const lampDayCol = new THREE.Color('#ffe2a8');
    const lampWarmCol = new THREE.Color('#ffb45a');
    const cafeDayCol = new THREE.Color('#ffcf86');
    const cafeTungstenCol = new THREE.Color('#ffb35c');
    const updateStreetscapeGlow = (_elapsed, dt, state) => {
      const preset = state && state.timePreset
        ? String(state.timePreset).toLowerCase()
        : (state && state.isNight ? 'night' : 'day');
      const weather = state && state.weather ? String(state.weather).toLowerCase() : '';
      const isRain = weather.includes('rain') || weather.includes('storm');
      const rainMult = isRain ? 1.15 : 1.0;
      const alpha = Math.min(1, (dt || 0.016) * 3.0);
      const elapsed = Number.isFinite(_elapsed) ? _elapsed : 0;

      const lampTarget = (preset === 'night' ? 2.1 : (preset === 'sunset' ? 1.45 : 0.35)) * rainMult;
      const shelterTarget = (preset === 'night' ? 1.55 : (preset === 'sunset' ? 1.0 : 0.3)) * rainMult;
      const blueTarget = (preset === 'night' ? 2.7 : (preset === 'sunset' ? 2.0 : 1.2)) * rainMult;
      const laptopTarget = preset === 'night' ? 1.35 : (preset === 'sunset' ? 0.82 : 0.18);

      lampGlowMat.emissiveIntensity += (lampTarget - lampGlowMat.emissiveIntensity) * alpha;
      shelterGlowMat.emissiveIntensity += (shelterTarget - shelterGlowMat.emissiveIntensity) * alpha;
      blueLightMat.emissiveIntensity += (blueTarget - blueLightMat.emissiveIntensity) * alpha;
      // Café lanterns: dark by day, full by 17:30, dimmed after the 23:30 close, with slow ±3.5% tungsten breath
      const hour = resolveCampusHour(state);
      const afterMidnight = hour < 12 ? hour + 24 : hour;
      const cafeBase = 0.12
        + 1.73 * smooth01(16.5, 17.5, afterMidnight) * (1 - smooth01(23.5, 24.5, afterMidnight))
        + 0.4 * smooth01(18, 20, afterMidnight) * (1 - smooth01(23.5, 24.5, afterMidnight));
      const filamentBreath = cafeBase > 0.2
        ? (1 + 0.035 * Math.sin(elapsed * 0.85) * Math.cos(elapsed * 0.37))
        : 1;
      cafeGlowMat.emissiveIntensity += (cafeBase * filamentBreath - cafeGlowMat.emissiveIntensity) * alpha;
      cafeGlowMat.emissive.lerp(preset === 'day' ? cafeDayCol : cafeTungstenCol, alpha);
      if (patioPoolMat) {
        const poolBase = preset === 'night' ? 0.36 : (preset === 'sunset' ? 0.22 : 0);
        const poolTarget = poolBase * (isRain ? 1.18 : 1.0);
        patioPoolMat.opacity += (poolTarget - patioPoolMat.opacity) * alpha;
        if (patioPoolMesh) patioPoolMesh.visible = patioPoolMat.opacity > 0.005;
      }
      laptopScreenMat.emissiveIntensity += (laptopTarget - laptopScreenMat.emissiveIntensity) * alpha;
      const gatewayTarget = preset === 'night' ? 0.55 : (preset === 'sunset' ? 0.3 : 0);
      for (const m of gatewayFaceMats) m.emissiveIntensity += (gatewayTarget - m.emissiveIntensity) * alpha;
      lampGlowMat.emissive.lerp(preset === 'day' ? lampDayCol : lampWarmCol, alpha);
    };

    updateStreetscapeGlow(0, 1, { timePreset: 'sunset' });
    if (Array.isArray(ctx.animatables)) {
      ctx.animatables.push({ update: updateStreetscapeGlow });
    }
  }

  return { group };
}
