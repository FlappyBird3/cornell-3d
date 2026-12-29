import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Central Campus & Arts Quad region for CORNELL SIMULATOR.
 * Coordinates are in meters relative to Arts Quad origin (+X East, -Z North, +Y Up).
 */

function enableShadows(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function scaleBoxUV(geo, w, h, d, metresPerTile = 2.4, mat = null) {
  const uv = geo.attributes.uv;
  if (!uv || uv.count < 24) return geo;
  const refTex = mat && (mat.map || mat.bumpMap || mat.roughnessMap);
  const repX = refTex && refTex.repeat ? Math.max(0.01, refTex.repeat.x) : 1;
  const repY = refTex && refTex.repeat ? Math.max(0.01, refTex.repeat.y) : 1;
  const faceDims = [
    [d, h], [d, h], // +X, -X
    [w, d], [w, d], // +Y, -Y
    [w, h], [w, h], // +Z, -Z
  ];
  for (let f = 0; f < 6; f++) {
    const sx = faceDims[f][0] / (metresPerTile * repX);
    const sy = faceDims[f][1] / (metresPerTile * repY);
    const base = f * 4;
    for (let k = 0; k < 4; k++) {
      uv.setXY(base + k, uv.getX(base + k) * sx, uv.getY(base + k) * sy);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function addScaledBox(parent, w, h, d, mat, x, y, z, metresPerTile = 2.4, cast = true, receive = true) {
  const geo = scaleBoxUV(new THREE.BoxGeometry(w, h, d), w, h, d, metresPerTile, mat);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  enableShadows(m, cast, receive);
  parent.add(m);
  return m;
}

function addBox(parent, w, h, d, mat, x, y, z, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  enableShadows(mesh, cast, receive);
  parent.add(mesh);
  return mesh;
}

function addCyl(parent, rt, rb, h, segs, mat, x, y, z, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  mesh.position.set(x, y, z);
  enableShadows(mesh, cast, receive);
  parent.add(mesh);
  return mesh;
}

function makeGableRoof(spanX, lengthZ, peakH, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(-spanX / 2, 0);
  shape.lineTo(0, peakH);
  shape.lineTo(spanX / 2, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: lengthZ,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -lengthZ / 2);
  const mesh = new THREE.Mesh(geo, mat);
  enableShadows(mesh, true, true);
  return mesh;
}

function addMasonryGable(parent, {
  span,
  peak,
  thickness = 0.24,
  x = 0,
  y = 0,
  z = 0,
  rotY = 0,
  mat,
  copingMat,
  wallH,
}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const gableMesh = makeGableRoof(span, thickness, peak, mat);
  const uv = gableMesh.geometry.attributes && gableMesh.geometry.attributes.uv;
  if (uv) {
    const divU = span || 1;
    const divV = wallH || peak || 1;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / divU, uv.getY(i) / divV);
    }
    uv.needsUpdate = true;
  }
  g.add(gableMesh);

  const slopeLen = Math.hypot(span / 2, peak) + 0.3;
  const slopeAngle = Math.atan2(peak, span / 2);
  const copingGeo = new THREE.BoxGeometry(slopeLen, 0.22, 0.5);
  for (const side of [-1, 1]) {
    const coping = new THREE.Mesh(copingGeo, copingMat);
    coping.position.set(side * (span / 4), peak / 2 + 0.08, 0);
    coping.rotation.z = -side * slopeAngle;
    enableShadows(coping, true, true);
    g.add(coping);
  }

  parent.add(g);
  return g;
}

function softenHalo(mat) {
  mat.customProgramCacheKey = () => 'cornell-soft-halo-v1';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHaloN;\nvarying vec3 vHaloV;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHaloN = normalize(normalMatrix * normal);\nvHaloV = normalize(-mvPosition.xyz);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHaloN;\nvarying vec3 vHaloV;')
      .replace('#include <opaque_fragment>', 'float haloF = clamp(dot(normalize(vHaloN), normalize(vHaloV)), 0.0, 1.0);\ndiffuseColor.a *= haloF * haloF * haloF;\n#include <opaque_fragment>');
  };
}

function smoothstepRange(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function computeContinuousGlow(state) {
  const rawH = state && typeof state.timeHours === 'number' && Number.isFinite(state.timeHours)
    ? state.timeHours
    : NaN;
  if (!Number.isFinite(rawH)) {
    const isNight = Boolean(state && state.isNight);
    const tp = state && state.timePreset ? String(state.timePreset).toLowerCase() : '';
    return isNight ? 1.0 : (tp === 'sunset' ? 0.62 : 0.0);
  }
  const h = ((rawH % 24) + 24) % 24;
  if (h >= 7.25 && h <= 16.75) return 0.0;
  if (h > 16.75 && h <= 18.5) return 0.62 * smoothstepRange(16.75, 18.5, h);
  if (h > 18.5 && h <= 20.5) return 0.62 + 0.38 * smoothstepRange(18.5, 20.5, h);
  if (h > 20.5 || h < 5.0) return 1.0;
  return 1.0 - smoothstepRange(5.0, 7.25, h);
}

function computeDuskWarmth(state) {
  const rawH = state && typeof state.timeHours === 'number' && Number.isFinite(state.timeHours)
    ? state.timeHours
    : NaN;
  if (!Number.isFinite(rawH)) {
    const tp = state && state.timePreset ? String(state.timePreset).toLowerCase() : '';
    return tp === 'sunset' ? 1.0 : 0.0;
  }
  const h = ((rawH % 24) + 24) % 24;
  const d = (h - 18.75) / 1.35;
  return Math.exp(-d * d);
}

function makeGlowSpriteTexture(
  innerRgba = 'rgba(255,232,178,1)',
  midRgba = 'rgba(255,180,90,0.42)',
  outerRgba = 'rgba(255,140,40,0)'
) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1, outerRgba);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeArchShape(w, h, style = 'round') {
  const shape = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const archH = style === 'lancet' ? Math.min(h * 0.38, w * 0.78) : Math.min(hw, h * 0.48);
  const springY = hh - archH;

  shape.moveTo(-hw, -hh);
  shape.lineTo(-hw, springY);
  if (style === 'lancet') {
    shape.quadraticCurveTo(-hw, hh - archH * 0.12, 0, hh);
    shape.quadraticCurveTo(hw, hh - archH * 0.12, hw, springY);
  } else {
    shape.absarc(0, springY, hw, Math.PI, 0, true);
  }
  shape.lineTo(hw, -hh);
  shape.closePath();
  return { shape, springY, archH };
}

/**
 * True arched window (Romanesque round arch or Gothic pointed lancet) with shaped glass,
 * recessed stone surround, sill, and non-emissive dark mullions — never a square light cutout.
 */
function addArchedWindow(parent, {
  x = 0,
  y = 0,
  z = 0,
  rotY = 0,
  w = 1.6,
  h = 3.6,
  style = 'round',
  glassMat,
  frameMat,
  mullionMat,
  framePad = 0.22,
  frameDepth = 0.16,
  hasMullions = true,
  hasTransom = true,
}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  // Outer stone surround matching exact arch silhouette
  const outer = makeArchShape(w + framePad * 2, h + framePad * 1.6, style);
  const frameGeo = new THREE.ExtrudeGeometry(outer.shape, { depth: frameDepth, bevelEnabled: false });
  frameGeo.translate(0, framePad * 0.15, -frameDepth * 0.5);
  const frameMesh = new THREE.Mesh(frameGeo, frameMat);
  enableShadows(frameMesh, false, true);
  g.add(frameMesh);

  // Projecting stone sill
  addBox(g, w + framePad * 2.6, 0.16, frameDepth + 0.14, frameMat, 0, -h * 0.5 - 0.08, 0.03, false, true);

  // Exact arched glass pane (ShapeGeometry flush in front of stone surround, never square!)
  const inner = makeArchShape(w, h, style);
  const glassGeo = new THREE.ShapeGeometry(inner.shape, 14);
  if (glassMat.userData.fitToPane) {
    // ShapeGeometry UVs are in metres; stretch pictorial glass across the whole pane
    const uv = glassGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5);
  }
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.z = frameDepth * 0.5 + 0.025;
  g.add(glassMesh);

  // Crisp arch hood molding ring for round arches
  if (style === 'round') {
    const hood = new THREE.Mesh(
      new THREE.TorusGeometry(w * 0.5 + framePad * 0.45, Math.min(0.11, framePad * 0.48), 6, 14, Math.PI),
      frameMat
    );
    hood.position.set(0, inner.springY, frameDepth * 0.5 + 0.02);
    g.add(hood);
  }

  // Non-emissive mullions & transoms placed strictly inside the arch bounds
  if (hasMullions && mullionMat) {
    const mz = frameDepth * 0.5 + 0.055;
    const barW = Math.max(0.06, Math.min(0.11, w * 0.06));
    addBox(g, barW, h - 0.06, 0.05, mullionMat, 0, -0.02, mz, false, false);
    if (hasTransom) {
      addBox(g, w - 0.04, barW, 0.05, mullionMat, 0, inner.springY, mz, false, false);
      if (h > 2.8) {
        addBox(g, w - 0.04, barW * 0.85, 0.05, mullionMat, 0, -h * 0.18, mz, false, false);
      }
    }
  }

  parent.add(g);
  return g;
}

function makeClockFaceTexture(ctx) {
  if (typeof document !== 'undefined') {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const c = canvas.getContext('2d');
    if (c) {
      const cx = size / 2;
      const cy = size / 2;
      const r = size * 0.46;

      c.fillStyle = '#181512';
      c.fillRect(0, 0, size, size);

      // Translucent milk-glass dial with warm ivory radial gradient
      const grad = c.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      grad.addColorStop(0, '#fffdf5');
      grad.addColorStop(0.66, '#f8edd2');
      grad.addColorStop(0.91, '#e6d2a4');
      grad.addColorStop(1, '#cbb17d');
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fillStyle = grad;
      c.fill();

      // 12 fine radial cast-iron mullion spokes dividing the translucent milk-glass panels
      c.strokeStyle = 'rgba(46, 42, 38, 0.26)';
      c.lineWidth = 3.2;
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) / 12) * Math.PI * 2 - Math.PI / 2;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * (r * 0.12), cy + Math.sin(a) * (r * 0.12));
        c.lineTo(cx + Math.cos(a) * (r - 28), cy + Math.sin(a) * (r - 28));
        c.stroke();
      }
      // Subtle concentric inner glass-panel cast-iron ring + gilded inner chapter fillet
      c.strokeStyle = 'rgba(46, 42, 38, 0.20)';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(cx, cy, r * 0.54, 0, Math.PI * 2);
      c.stroke();

      c.strokeStyle = '#c9a45c';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(cx, cy, r - 186, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = 'rgba(201, 164, 92, 0.55)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, cy, r - 196, 0, Math.PI * 2);
      c.stroke();

      // Thin Carnelian & bronze outer bezel rings
      c.lineWidth = 18;
      c.strokeStyle = '#9e1b1b';
      c.beginPath();
      c.arc(cx, cy, r - 6, 0, Math.PI * 2);
      c.stroke();
      c.lineWidth = 7;
      c.strokeStyle = '#241f1a';
      c.beginPath();
      c.arc(cx, cy, r - 20, 0, Math.PI * 2);
      c.stroke();

      // Crisp double-line railway minute chapter ring
      const railOuter = r - 28;
      const railInner = r - 66;
      c.lineWidth = 5;
      c.strokeStyle = '#161412';
      c.beginPath();
      c.arc(cx, cy, railOuter, 0, Math.PI * 2);
      c.stroke();
      c.lineWidth = 4.5;
      c.beginPath();
      c.arc(cx, cy, railInner, 0, Math.PI * 2);
      c.stroke();
      c.lineWidth = 2;
      c.strokeStyle = '#c9a45c';
      c.beginPath();
      c.arc(cx, cy, railInner - 6, 0, Math.PI * 2);
      c.stroke();

      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const isHour = i % 5 === 0;
        const inner = isHour ? railInner : railInner + 10;
        c.lineWidth = isHour ? 10 : 3.6;
        c.strokeStyle = '#141210';
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        c.lineTo(cx + Math.cos(a) * railOuter, cy + Math.sin(a) * railOuter);
        c.stroke();
      }

      // High-contrast serif Roman numerals with thin warm-ivory halo stroke for night legibility
      const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      c.font = 'bold 82px Georgia, "Times New Roman", serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const nr = r - 130;
        const nx = cx + Math.cos(a) * nr;
        const ny = cy + Math.sin(a) * nr;
        c.lineWidth = 6;
        c.strokeStyle = 'rgba(255, 248, 224, 0.72)';
        c.strokeText(numerals[i], nx, ny);
        c.fillStyle = '#121110';
        c.fillText(numerals[i], nx, ny);
      }

      // Center bronze/Carnelian rosette with gilt ring
      c.beginPath();
      c.arc(cx, cy, 38, 0, Math.PI * 2);
      c.fillStyle = '#2d241c';
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = '#c9a45c';
      c.stroke();
      c.beginPath();
      c.arc(cx, cy, 22, 0, Math.PI * 2);
      c.fillStyle = '#B31B1B';
      c.fill();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      return tex;
    }
  }
  return ctx.makeSignTexture ? ctx.makeSignTexture('XII', '#fff6dc', '#111111', 256, 256) : null;
}

function makeBronzePlaqueTexture(title, subtitle = '', year = '') {
  if (typeof document === 'undefined') return null;
  const W = 512;
  const H = 320;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return null;

  // Dark patinated bronze field
  c.fillStyle = '#241a12';
  c.fillRect(0, 0, W, H);

  // Subtle hammered bronze grain
  let seed = 1865;
  for (let i = 0; i < title.length; i++) seed = (seed * 31 + title.charCodeAt(i)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let i = 0; i < 240; i++) {
    const gx = rand() * W;
    const gy = rand() * H;
    const gr = 2 + rand() * 7;
    c.fillStyle = i % 2 === 0 ? 'rgba(232,203,136,0.035)' : 'rgba(10,6,3,0.10)';
    c.beginPath();
    c.arc(gx, gy, gr, 0, Math.PI * 2);
    c.fill();
  }

  // Double-ruled raised brushed-gilt border
  c.strokeStyle = '#e8cb88';
  c.lineWidth = 6;
  c.strokeRect(14, 14, W - 28, H - 28);
  c.strokeStyle = 'rgba(232, 203, 136, 0.72)';
  c.lineWidth = 2.5;
  c.strokeRect(26, 26, W - 52, H - 52);

  // 4 corner rosette rivets
  for (const rx of [36, W - 36]) {
    for (const ry of [36, H - 36]) {
      c.beginPath();
      c.arc(rx, ry, 7, 0, Math.PI * 2);
      c.fillStyle = '#c8a35a';
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = '#4a3520';
      c.stroke();
      c.beginPath();
      c.arc(rx - 1.5, ry - 1.5, 2.2, 0, Math.PI * 2);
      c.fillStyle = '#f8e5b2';
      c.fill();
    }
  }

  // Crest header + rule
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#d7b56d';
  c.font = 'bold 17px Georgia, "Times New Roman", serif';
  c.fillText('CORNELL · 1865', W / 2, 58);
  c.strokeStyle = 'rgba(232, 203, 136, 0.55)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(W * 0.28, 76);
  c.lineTo(W * 0.72, 76);
  c.stroke();

  // Bold serif title (auto-sized for long titles)
  const titleFontSize = title.length > 26 ? 26 : title.length > 18 ? 31 : 36;
  c.fillStyle = '#f4dfa8';
  c.font = `bold ${titleFontSize}px Georgia, "Times New Roman", serif`;
  c.fillText(title, W / 2, subtitle ? 148 : 168, W - 88);

  if (subtitle) {
    c.fillStyle = '#dfc382';
    c.font = '21px Georgia, "Times New Roman", serif';
    c.fillText(subtitle, W / 2, 204, W - 96);
  }
  if (year) {
    c.fillStyle = '#e8cb88';
    c.font = 'bold 19px Georgia, "Times New Roman", serif';
    c.fillText(year, W / 2, 252, W - 120);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeChevronCopperSpireTextures() {
  if (typeof document === 'undefined') return { map: null, bumpMap: null, roughnessMap: null };
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = S;
  cb.height = S;
  const bg = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = S;
  cr.height = S;
  const rg = cr.getContext('2d');

  // Weathered lead-coated copper pewter-slate base (2025 restored McGraw Tower roof)
  g.fillStyle = '#535c63';
  g.fillRect(0, 0, S, S);
  bg.fillStyle = 'rgb(168,168,168)';
  bg.fillRect(0, 0, S, S);
  rg.fillStyle = 'rgb(154,154,154)';
  rg.fillRect(0, 0, S, S);

  // Subtle horizontal standing-lock sheet bands
  for (let y = 0; y < S; y += 32) {
    g.fillStyle = (y % 64 === 0) ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    g.fillRect(0, y, S, 32);
    g.fillStyle = 'rgba(24,30,36,0.22)';
    g.fillRect(0, y, S, 2);
    bg.fillStyle = 'rgb(112,112,112)';
    bg.fillRect(0, y, S, 2);
    rg.fillStyle = 'rgb(212,212,212)';
    rg.fillRect(0, y, S, 2);
  }

  // Historic chevron-ribbed standing seams
  const step = 32;
  for (let y = -S; y < S * 2; y += step) {
    for (let x = 0; x < S; x += 64) {
      // Left leg of chevron (\)
      g.strokeStyle = 'rgba(22, 26, 30, 0.45)';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 32, y + 32);
      g.lineTo(x + 64, y);
      g.stroke();

      g.strokeStyle = 'rgba(182, 198, 206, 0.36)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y - 1.5);
      g.lineTo(x + 32, y + 30.5);
      g.lineTo(x + 64, y - 1.5);
      g.stroke();

      bg.strokeStyle = 'rgb(238,238,238)';
      bg.lineWidth = 3.5;
      bg.beginPath();
      bg.moveTo(x, y);
      bg.lineTo(x + 32, y + 32);
      bg.lineTo(x + 64, y);
      bg.stroke();

      bg.strokeStyle = 'rgb(84,84,84)';
      bg.lineWidth = 1.5;
      bg.beginPath();
      bg.moveTo(x, y + 2.5);
      bg.lineTo(x + 32, y + 34.5);
      bg.lineTo(x + 64, y + 2.5);
      bg.stroke();

      // Smoother metallic sheen on raised chevron ribs, rougher in recessed seam grooves
      rg.strokeStyle = 'rgb(96,96,96)';
      rg.lineWidth = 3;
      rg.beginPath();
      rg.moveTo(x, y);
      rg.lineTo(x + 32, y + 32);
      rg.lineTo(x + 64, y);
      rg.stroke();

      rg.strokeStyle = 'rgb(220,220,220)';
      rg.lineWidth = 2;
      rg.beginPath();
      rg.moveTo(x, y + 2.5);
      rg.lineTo(x + 32, y + 34.5);
      rg.lineTo(x + 64, y + 2.5);
      rg.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = 4;
  bumpMap.colorSpace = THREE.NoColorSpace;

  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = 4;
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap, roughnessMap };
}

function makeCornellBannerTexture(variant = 'red') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d');
  const isRed = variant === 'red';

  g.fillStyle = isRed ? '#B31B1B' : '#14161a';
  g.fillRect(0, 0, 256, 512);

  // Subtle fabric weave gradient
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0.16)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.16)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 512);

  // Top & bottom pole-sleeve hems
  g.fillStyle = isRed ? '#8c1414' : '#0b0c0f';
  g.fillRect(0, 0, 256, 26);
  g.fillRect(0, 486, 256, 26);

  // Signature accent stripe & inner border
  if (isRed) {
    g.fillStyle = '#ffffff';
    g.fillRect(20, 44, 216, 10);
    g.fillRect(20, 458, 216, 10);
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 4;
    g.strokeRect(18, 42, 220, 428);
  } else {
    g.fillStyle = '#B31B1B';
    g.fillRect(0, 36, 256, 24);
    g.fillRect(0, 452, 256, 24);
    g.fillRect(114, 60, 28, 392);
    g.fillStyle = '#14161a';
    g.fillRect(22, 168, 212, 176);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 4;
    g.strokeRect(22, 168, 212, 176);
  }

  // Stylized Cornell shield crest emblem
  g.fillStyle = isRed ? '#ffffff' : '#B31B1B';
  g.beginPath();
  g.moveTo(92, 92);
  g.lineTo(164, 92);
  g.lineTo(164, 134);
  g.quadraticCurveTo(128, 162, 92, 134);
  g.closePath();
  g.fill();
  g.fillStyle = isRed ? '#B31B1B' : '#ffffff';
  g.font = 'bold 34px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('C', 128, 121);

  // Bold serif CORNELL / 1865 lettering
  g.fillStyle = '#ffffff';
  g.font = 'bold 38px Georgia, "Times New Roman", serif';
  g.fillText('CORNELL', 128, 238);
  g.fillStyle = isRed ? '#f5e4c3' : '#e0e0e0';
  g.fillRect(58, 266, 140, 3);
  g.fillStyle = '#ffffff';
  g.font = 'bold 32px Georgia, "Times New Roman", serif';
  g.fillText('1865', 128, 304);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSlateRoofBumpTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(88,88,88)';
  g.fillRect(0, 0, 256, 256);
  const shades = ['rgb(218,218,218)', 'rgb(198,198,198)', 'rgb(210,210,210)', 'rgb(190,190,190)'];
  for (let y = 0; y < 256; y += 16) {
    const off = ((y / 16) % 2) * 16;
    for (let x = -16; x < 256; x += 32) {
      g.fillStyle = shades[((x * 3 + y * 5) >>> 4) & 3];
      g.fillRect(x + off + 1, y + 1, 30, 13);
    }
    g.fillStyle = 'rgb(68,68,68)';
    g.fillRect(0, y + 14, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function makeRoseWindowTexture(ctx) {
  if (typeof document !== 'undefined') {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const c = canvas.getContext('2d');
    if (c) {
      const mid = size / 2;
      const r = size * 0.485;
      const lead = '#0d0c10';
      const disc = (x, y, rad, fill, lw = 4) => {
        c.beginPath();
        c.arc(x, y, rad, 0, Math.PI * 2);
        c.fillStyle = fill;
        c.fill();
        if (lw) {
          c.lineWidth = lw;
          c.strokeStyle = lead;
          c.stroke();
        }
      };
      c.fillStyle = lead;
      c.fillRect(0, 0, size, size);
      disc(mid, mid, r, '#1c3f8f');

      // 12 leaded petals, each built from three jewel-tone panes brightening toward the rim
      const petals = [
        ['#7d0f1c', '#c21f2e', '#ee5a4a'],
        ['#12306f', '#2458c4', '#5a97ee'],
        ['#a45f10', '#e59a22', '#ffd05a'],
        ['#0f5238', '#1f8f5c', '#5cc98a'],
      ];
      for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * Math.PI * 2;
        const a1 = ((i + 1) / 12) * Math.PI * 2;
        const am = (a0 + a1) / 2;
        petals[i % 4].forEach((col, k) => {
          const r0 = r * (0.3 + k * 0.13);
          const r1 = r * (0.43 + k * 0.13);
          c.beginPath();
          c.arc(mid, mid, r1, a0, a1);
          c.arc(mid, mid, r0, a1, a0, true);
          c.closePath();
          c.fillStyle = col;
          c.fill();
          c.lineWidth = 4;
          c.strokeStyle = lead;
          c.stroke();
        });
        // Pointed amber heart in each petal
        c.save();
        c.translate(mid + Math.cos(am) * r * 0.52, mid + Math.sin(am) * r * 0.52);
        c.rotate(am);
        c.beginPath();
        c.moveTo(-r * 0.13, 0);
        c.quadraticCurveTo(0, -r * 0.085, r * 0.12, 0);
        c.quadraticCurveTo(0, r * 0.085, -r * 0.13, 0);
        c.fillStyle = i % 2 ? '#ffe39a' : '#8fc0ff';
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = lead;
        c.stroke();
        c.restore();
        // Outer quatrefoil roundel
        const qx = mid + Math.cos(am) * r * 0.82;
        const qy = mid + Math.sin(am) * r * 0.82;
        disc(qx, qy, r * 0.125, i % 2 ? '#7d0f1c' : '#0f5238', 5);
        for (let q = 0; q < 4; q++) {
          const qa = am + (q / 4) * Math.PI * 2;
          disc(qx + Math.cos(qa) * r * 0.05, qy + Math.sin(qa) * r * 0.05, r * 0.045, i % 2 ? '#ffc648' : '#e8483c', 2);
        }
        disc(qx, qy, r * 0.03, '#fff0c2', 2);
      }

      // Central golden rosette
      disc(mid, mid, r * 0.3, '#5c1016', 7);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        disc(mid + Math.cos(a) * r * 0.19, mid + Math.sin(a) * r * 0.19, r * 0.062, i % 2 ? '#ffb92e' : '#ffdf80', 3);
      }
      disc(mid, mid, r * 0.115, '#ffd35e', 5);
      disc(mid, mid, r * 0.05, '#fff4cf', 3);
      c.beginPath();
      c.arc(mid, mid, r, 0, Math.PI * 2);
      c.lineWidth = 12;
      c.strokeStyle = '#8b8378';
      c.stroke();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }
  }
  return ctx.makeSignTexture ? ctx.makeSignTexture('*', '#B31B1B', '#ffd26b', 256, 256) : null;
}

// Tiffany-style leaded lancet: diamond quarries, ruby/gold border, three medallions & a trefoil head
function makeStainedGlassLancetTexture() {
  if (typeof document === 'undefined') return null;
  const W = 256;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = W;
  cb.height = H;
  const bg = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rg = cr.getContext('2d');
  const lead = '#0c0b10';
  const leadB = 'rgb(228,228,228)';
  const leadR = 'rgb(232,232,232)';
  const glassB = 'rgb(112,112,112)';
  const glassR = 'rgb(48,48,48)';
  let seed = 1875;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) / 0xffffff;
  };
  g.fillStyle = lead;
  g.fillRect(0, 0, W, H);
  bg.fillStyle = leadB;
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = leadR;
  rg.fillRect(0, 0, W, H);
  g.lineJoin = 'round';
  bg.lineJoin = 'round';
  rg.lineJoin = 'round';

  // Sapphire & cobalt diamond quarries with scattered teal and violet panes
  const quarry = ['#123a94', '#1b4fbd', '#2a66d6', '#0f2f78', '#3f80e4', '#176d8c', '#4b3799'];
  const dw = 32;
  const dh = 44;
  g.lineWidth = 3;
  g.strokeStyle = lead;
  bg.lineWidth = 3;
  bg.strokeStyle = leadB;
  rg.lineWidth = 3;
  rg.strokeStyle = leadR;
  for (let row = -1; row <= (H / dh) * 2 + 1; row++) {
    for (let col = -1; col <= W / dw + 1; col++) {
      const x = col * dw + (row % 2 ? dw / 2 : 0);
      const y = row * (dh / 2);
      const traceDiamond = (t) => {
        t.beginPath();
        t.moveTo(x, y - dh / 2);
        t.lineTo(x + dw / 2, y);
        t.lineTo(x, y + dh / 2);
        t.lineTo(x - dw / 2, y);
        t.closePath();
      };
      traceDiamond(g);
      g.fillStyle = quarry[Math.floor(rand() * quarry.length)];
      g.fill();
      g.stroke();
      const gv = 104 + Math.floor(rand() * 24);
      traceDiamond(bg);
      bg.fillStyle = `rgb(${gv},${gv},${gv})`;
      bg.fill();
      bg.stroke();
      traceDiamond(rg);
      rg.fillStyle = glassR;
      rg.fill();
      rg.stroke();
    }
  }

  // Ruby, amber & emerald border blocks down both jambs and across the sill
  const border = ['#b5121f', '#f0a428', '#c71f2c', '#1d8a55'];
  g.lineWidth = 4;
  bg.lineWidth = 4;
  rg.lineWidth = 4;
  const block = (x, y, w, h, i) => {
    g.fillStyle = border[i % border.length];
    g.fillRect(x, y, w, h);
    g.strokeRect(x, y, w, h);
    bg.fillStyle = glassB;
    bg.fillRect(x, y, w, h);
    bg.strokeRect(x, y, w, h);
    rg.fillStyle = glassR;
    rg.fillRect(x, y, w, h);
    rg.strokeRect(x, y, w, h);
  };
  for (let i = 0; i < 16; i++) {
    block(4, i * 32, 22, 32, i);
    block(W - 26, i * 32, 22, 32, i);
  }
  for (let i = 0; i < 7; i++) block(26 + i * 29.2, H - 26, 29.2, 22, i + 1);

  const disc = (x, y, r, fill, lw = 4) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = lw;
    g.stroke();
    bg.beginPath();
    bg.arc(x, y, r, 0, Math.PI * 2);
    bg.fillStyle = 'rgb(122,122,122)';
    bg.fill();
    bg.lineWidth = lw;
    bg.stroke();
    rg.beginPath();
    rg.arc(x, y, r, 0, Math.PI * 2);
    rg.fillStyle = 'rgb(42,42,42)';
    rg.fill();
    rg.lineWidth = lw;
    rg.stroke();
  };
  // Three stacked medallions
  [[206, '#b5121f', '#1f9a60'], [312, '#0f7a4c', '#e2342f'], [418, '#b5121f', '#2a66d6']].forEach(([y, ground, foil]) => {
    disc(128, y, 50, '#f3ad2e', 5);
    disc(128, y, 41, ground, 4);
    for (let q = 0; q < 8; q++) {
      const a = (q / 8) * Math.PI * 2;
      disc(128 + Math.cos(a) * 24, y + Math.sin(a) * 24, 10, q % 2 ? '#ffd56a' : foil, 3);
    }
    disc(128, y, 14, '#ffcb4d', 4);
    disc(128, y, 6, '#fff3cc', 2);
  });

  // Gothic trefoil in the arch head
  for (const [tx, ty] of [[128, 66], [98, 114], [158, 114]]) disc(tx, ty, 31, '#c71f2c', 5);
  for (const [tx, ty] of [[128, 66], [98, 114], [158, 114]]) disc(tx, ty, 17, '#ffbf3c', 4);
  disc(128, 98, 17, '#1f9a60', 4);
  disc(128, 98, 7, '#fff3cc', 2);

  // Streaky opalescent glass variation + subtle glass ripple in bump
  for (let i = 0; i < 90; i++) {
    const sx = rand() * W;
    const sy = rand() * H;
    const sw = 3 + rand() * 10;
    const sh = 24 + rand() * 70;
    g.fillStyle = i % 2 ? 'rgba(255,246,220,0.07)' : 'rgba(6,8,24,0.1)';
    g.fillRect(sx, sy, sw, sh);
    bg.fillStyle = i % 2 ? 'rgba(160,160,160,0.14)' : 'rgba(84,84,84,0.14)';
    bg.fillRect(sx, sy, sw, sh);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 4;
  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 4;
  return { map, bumpMap, roughnessMap };
}

// Radial jewel-tone falloff for additive light thrown on the ground by lit stained glass
function makeStainedSpillTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#000000';
  g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'lighter';
  for (const [x, y, r, rgb] of [
    [64, 64, 62, '150,84,34'], [42, 52, 36, '92,18,20'], [86, 54, 34, '20,34,92'], [64, 86, 32, '92,58,14'], [84, 84, 26, '14,58,34'],
  ]) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(0.5, `rgba(${rgb},0.42)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Bronze roundel with two clasped hands in white relief (Ezra & A.D. White's midnight handshake)
function makeHandshakeMedallionTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  const field = g.createRadialGradient(256, 256, 30, 256, 256, 256);
  field.addColorStop(0, '#8d6d42');
  field.addColorStop(1, '#5c4427');
  g.fillStyle = field;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#d9bd84';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(256, 256, 168, 0, Math.PI * 2);
  g.stroke();

  g.fillStyle = '#efe0bd';
  g.font = 'bold 40px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const arcText = (text, radius, mid, dir) => {
    const stepA = 0.165;
    for (let i = 0; i < text.length; i++) {
      const a = mid + dir * (i - (text.length - 1) / 2) * stepA;
      g.save();
      g.translate(256 + Math.cos(a) * radius, 256 + Math.sin(a) * radius);
      g.rotate(a + (dir * Math.PI) / 2);
      g.fillText(text[i], 0, 0);
      g.restore();
    }
  };
  arcText('EZRA & ANDREW', 208, -Math.PI / 2, 1);
  arcText('1865', 208, Math.PI / 2, -1);

  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = '#4a3519';
  g.lineWidth = 6;
  const cuff = (sx) => {
    g.save();
    g.translate(256, 256);
    g.scale(sx, 1);
    g.fillStyle = '#c9a869';
    g.fillRect(-160, -42, 44, 84);
    g.strokeRect(-160, -42, 44, 84);
    g.restore();
  };
  // Right-hand palm behind, then left hand gripping across it with four finger strokes
  g.fillStyle = '#f7f1e2';
  g.beginPath();
  g.moveTo(376, 224);
  g.lineTo(306, 212);
  g.quadraticCurveTo(250, 198, 222, 228);
  g.lineTo(206, 268);
  g.quadraticCurveTo(232, 306, 300, 300);
  g.lineTo(376, 288);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#fffaf0';
  g.beginPath();
  g.moveTo(136, 224);
  g.lineTo(204, 214);
  g.quadraticCurveTo(250, 196, 284, 222);
  g.quadraticCurveTo(296, 240, 268, 244);
  g.lineTo(240, 242);
  g.lineTo(312, 262);
  g.quadraticCurveTo(322, 296, 276, 300);
  g.lineTo(206, 300);
  g.lineTo(136, 288);
  g.closePath();
  g.fill();
  g.stroke();
  g.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.moveTo(252 + i * 5, 262 + i * 11);
    g.lineTo(306 - i * 5, 272 + i * 9);
    g.stroke();
  }
  cuff(1);
  cuff(-1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSignMaterial(ctx, text, bg, fg, w = 512, h = 128) {
  const tex = ctx.makeSignTexture ? ctx.makeSignTexture(text, bg, fg, w, h) : null;
  const hsl = { h: 0, s: 0, l: 0 };
  new THREE.Color(bg).getHSL(hsl);
  const isLightStone = hsl.l > 0.5;
  const mat = new THREE.MeshStandardMaterial({
    map: tex || undefined,
    color: tex ? 0xffffff : bg,
    emissive: tex ? new THREE.Color(0xfff1d6) : new THREE.Color(bg),
    emissiveMap: tex || undefined,
    emissiveIntensity: isLightStone ? 0.12 : 0.22,
    roughness: 0.5,
    metalness: 0.05,
  });
  if (activeNightEmissiveMats) {
    activeNightEmissiveMats.push(
      isLightStone
        ? { mat, day: 0.12, sunset: 0.2, night: 0.34 }
        : { mat, day: 0.22, sunset: 0.62, night: 0.95 }
    );
  }
  return mat;
}

const STEPS_RAIL_GEO = {
  post: new THREE.CylinderGeometry(0.034, 0.034, 1.0, 6),
  collar: new THREE.CylinderGeometry(0.064, 0.078, 0.048, 8),
  bar: new THREE.BoxGeometry(1.0, 0.058, 0.058),
  kneeBar: new THREE.BoxGeometry(1.0, 0.036, 0.036),
  returnHoriz: new THREE.BoxGeometry(0.18, 0.046, 0.046),
  returnVert: new THREE.CylinderGeometry(0.024, 0.024, 0.42, 6),
  returnCap: new THREE.SphereGeometry(0.032, 6, 5),
  unitBox: new THREE.BoxGeometry(1.0, 1.0, 1.0),
};

const CLASSICAL_BALUSTER_GEO = new THREE.LatheGeometry([
  new THREE.Vector2(0.068, 0.0),
  new THREE.Vector2(0.068, 0.10),
  new THREE.Vector2(0.042, 0.18),
  new THREE.Vector2(0.066, 0.42),
  new THREE.Vector2(0.036, 0.72),
  new THREE.Vector2(0.058, 0.88),
  new THREE.Vector2(0.066, 1.0),
], 8);

function addStepsWithRails(parent, stepMat, railMat, {
  x = 0,
  y = 0,
  z = 0,
  width = 6.0,
  run = 2.4,
  height = 1.05,
  steps = 3,
  facing = '+X',
}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const rotMap = { '+X': 0, '-X': Math.PI, '+Z': -Math.PI / 2, '-Z': Math.PI / 2 };
  g.rotation.y = rotMap[facing] || 0;

  // Build steps descending from local x = 0 (top/door) toward local x = +run (bottom/ground)
  const stepH = height / steps;
  const stepD = run / steps;
  for (let i = 0; i < steps; i++) {
    const curH = stepH * (steps - i);
    const treadX = stepD * (i + 0.5);
    // Sink bottom by 0.35m so steps never float on slight slopes
    addBox(g, stepD + 0.06, curH + 0.35, width, stepMat, treadX, curH / 2 - 0.175, 0);
    // Subtle overhanging granite tread nosing lip
    const nosing = new THREE.Mesh(STEPS_RAIL_GEO.unitBox, stepMat);
    nosing.scale.set(stepD + 0.11, 0.052, width + 0.04);
    nosing.position.set(treadX + 0.025, curH - 0.02, 0);
    enableShadows(nosing, false, true);
    g.add(nosing);
  }

  // Crafted bronze handrails flanking both sides of the steps
  const railZ = width / 2 - 0.18;
  const slopeAngle = Math.atan2(height, run);
  const railLen = Math.hypot(run, height) + 0.14;
  const treadYAt = (px) => stepH * (steps - Math.min(steps - 1, Math.max(0, Math.floor(px / stepD))));
  const railYAt = (px) => height * (1 - px / run) + 0.88;
  const postXs = [0.08, run * 0.5, run - 0.08];
  for (const rz of [-railZ, railZ]) {
    for (const px of postXs) {
      const baseY = treadYAt(px);
      const topY = railYAt(px);
      const postH = Math.max(0.35, topY - (baseY - 0.08));
      const post = new THREE.Mesh(STEPS_RAIL_GEO.post, railMat);
      post.scale.set(1, postH, 1);
      post.position.set(px, (baseY - 0.08 + topY) * 0.5, rz);
      g.add(post);
      // Cast-bronze circular base escutcheon collar seated flush on tread
      addShared(g, STEPS_RAIL_GEO.collar, railMat, px, baseY + 0.024, rz, false, true);
    }
    // Angled top handrail bar
    const bar = new THREE.Mesh(STEPS_RAIL_GEO.bar, railMat);
    bar.scale.set(railLen, 1, 1);
    bar.position.set(run * 0.5, height * 0.5 + 0.88, rz);
    bar.rotation.z = -slopeAngle;
    g.add(bar);
    // Parallel lower knee-rail bar
    const knee = new THREE.Mesh(STEPS_RAIL_GEO.kneeBar, railMat);
    knee.scale.set(railLen - 0.08, 1, 1);
    knee.position.set(run * 0.5, height * 0.5 + 0.48, rz);
    knee.rotation.z = -slopeAngle;
    g.add(knee);
    // Horizontal top & bottom handrail return loops
    const topEndY = railYAt(0.08);
    addShared(g, STEPS_RAIL_GEO.returnHoriz, railMat, -0.02, topEndY, rz, false, false);
    addShared(g, STEPS_RAIL_GEO.returnHoriz, railMat, -0.02, topEndY - 0.40, rz, false, false);
    addShared(g, STEPS_RAIL_GEO.returnVert, railMat, -0.10, topEndY - 0.20, rz, false, false);
    addShared(g, STEPS_RAIL_GEO.returnCap, railMat, -0.10, topEndY, rz, false, false);
    const botEndY = railYAt(run - 0.08);
    addShared(g, STEPS_RAIL_GEO.returnHoriz, railMat, run + 0.02, botEndY, rz, false, false);
    addShared(g, STEPS_RAIL_GEO.returnHoriz, railMat, run + 0.02, botEndY - 0.40, rz, false, false);
    addShared(g, STEPS_RAIL_GEO.returnVert, railMat, run + 0.10, botEndY - 0.20, rz, false, false);
    addShared(g, STEPS_RAIL_GEO.returnCap, railMat, run + 0.10, botEndY, rz, false, false);
  }

  parent.add(g);
  return g;
}

const CAMPUS_BENCH_GEO = {
  leg: new THREE.BoxGeometry(0.085, 0.65, 0.50),
  backPost: new THREE.BoxGeometry(0.055, 0.56, 0.055),
  seatSlat: new THREE.BoxGeometry(1.86, 0.042, 0.125),
  backSlat: new THREE.BoxGeometry(1.86, 0.125, 0.042),
  armTop: new THREE.BoxGeometry(0.065, 0.042, 0.44),
  armFront: new THREE.BoxGeometry(0.055, 0.19, 0.055),
  stretcher: new THREE.BoxGeometry(1.48, 0.045, 0.045),
};

function addCampusBench(parent, woodMat, metalMat, x, y, z, rotY = 0) {
  const b = new THREE.Group();
  b.position.set(x, y, z);
  b.rotation.y = rotY;
  // Legs sunk 0.2m into ground + angled backrest posts + stepped cast-iron end armrests
  for (const lx of [-0.74, 0.74]) {
    addShared(b, CAMPUS_BENCH_GEO.leg, metalMat, lx, 0.22, 0.02, true, false);
    const bp = addShared(b, CAMPUS_BENCH_GEO.backPost, metalMat, lx, 0.70, -0.22, false, true);
    bp.rotation.x = -0.18;
    addShared(b, CAMPUS_BENCH_GEO.armFront, metalMat, lx, 0.59, 0.20, false, true);
    addShared(b, CAMPUS_BENCH_GEO.armTop, metalMat, lx, 0.69, 0.0, false, true);
  }
  // Lower horizontal stretcher tie-bar connecting the two legs
  addShared(b, CAMPUS_BENCH_GEO.stretcher, metalMat, 0, 0.24, -0.02, false, true);
  // 3 individual timber seat slats + 2 angled backrest slats
  for (let s = 0; s < 3; s++) {
    addShared(b, CAMPUS_BENCH_GEO.seatSlat, woodMat, 0, 0.50, -0.11 + s * 0.145, true, true);
  }
  for (let k = 0; k < 2; k++) {
    const slat = addShared(b, CAMPUS_BENCH_GEO.backSlat, woodMat, 0, 0.71 + k * 0.165, -0.21 - k * 0.03, true, true);
    slat.rotation.x = -0.18;
  }
  parent.add(b);
  return b;
}

function addShared(parent, geo, mat, x, y, z, cast = true, receive = true) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  enableShadows(mesh, cast, receive);
  parent.add(mesh);
  return mesh;
}

const ADIRONDACK_GEO = {
  seat: new THREE.BoxGeometry(0.62, 0.05, 0.6),
  back: new THREE.BoxGeometry(0.62, 0.8, 0.05),
  arm: new THREE.BoxGeometry(0.13, 0.04, 0.72),
  leg: new THREE.BoxGeometry(0.07, 0.6, 0.07),
};

// Local +Z is the direction the sitter faces
function addAdirondackChair(parent, mat, x, y, z, rotY = 0) {
  const chair = new THREE.Group();
  chair.position.set(x, y, z);
  chair.rotation.y = rotY;
  addShared(chair, ADIRONDACK_GEO.seat, mat, 0, 0.32, 0).rotation.x = -0.14;
  addShared(chair, ADIRONDACK_GEO.back, mat, 0, 0.68, -0.34).rotation.x = -0.35;
  for (const side of [-1, 1]) {
    addShared(chair, ADIRONDACK_GEO.arm, mat, side * 0.38, 0.55, 0);
    for (const lz of [-0.28, 0.28]) {
      addShared(chair, ADIRONDACK_GEO.leg, mat, side * 0.35, 0.23, lz);
    }
  }
  parent.add(chair);
  return chair;
}

// Horizontal plane in world coordinates whose vertices follow the terrain at a fixed lift
function makeDrapedPlaneGeo(getHeight, w, d, segW, segD, cx, cz, lift) {
  const geo = new THREE.PlaneGeometry(w, d, segW, segD);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + cx;
    const wz = pos.getZ(i) + cz;
    pos.setXYZ(i, wx, getHeight(wx, wz) + lift, wz);
  }
  geo.computeVertexNormals();
  return geo;
}

// Vertical skirt that closes the edge of a draped slab from its lifted lip down below grade.
// The face looks toward the right-hand side of the (x0, z0) -> (x1, z1) direction seen from above.
function makeDrapedSkirtGeo(getHeight, x0, z0, x1, z1, segs, lift, drop = 0.3) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const geo = new THREE.PlaneGeometry(len, 1, segs, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / len + 0.5;
    const wx = x0 + (x1 - x0) * u;
    const wz = z0 + (z1 - z0) * u;
    pos.setXYZ(i, wx, getHeight(wx, wz) + (pos.getY(i) > 0 ? lift : -drop), wz);
  }
  geo.computeVertexNormals();
  return geo;
}

// Upright hollow curved wall. Angles run counter-clockwise seen from above: 0 = local +X, PI / 2 = local -Z.
function makeHollowArcGeo(innerR, outerR, height, startAngle, endAngle, segs = 24) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, startAngle, endAngle, false);
  shape.absarc(0, 0, innerR, endAngle, startAngle, true);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: segs });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function makeFaceted(geo) {
  const flat = geo.index ? geo.toNonIndexed() : geo;
  flat.computeVertexNormals();
  return flat;
}

// Sloped square moulding (truncated pyramid) centred on its own origin
function makeSquareFrustumGeo(topW, botW, h) {
  const geo = new THREE.CylinderGeometry(topW * Math.SQRT1_2, botW * Math.SQRT1_2, h, 4);
  geo.rotateY(Math.PI / 4);
  return makeFaceted(geo);
}

// Tapered round bar between two points (r0 at p0, r1 at p1)
function addRod(parent, p0, p1, r0, r1, segs, mat, cast = true) {
  const a = new THREE.Vector3(p0[0], p0[1], p0[2]);
  const b = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, segs), mat);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.divideScalar(len));
  enableShadows(mesh, cast, true);
  parent.add(mesh);
  return mesh;
}

function addEllipsoid(parent, rx, ry, rz, mat, x, y, z, segsW = 12, segsH = 9) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, segsW, segsH), mat);
  mesh.scale.set(rx, ry, rz);
  mesh.position.set(x, y, z);
  enableShadows(mesh, true, true);
  parent.add(mesh);
  return mesh;
}

function addLathe(parent, profile, segs, mat, x, y, z, scaleZ = 1, phiStart = 0, phiLength = Math.PI * 2) {
  const geo = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), segs, phiStart, phiLength);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.z = scaleZ;
  mesh.position.set(x, y, z);
  enableShadows(mesh, true, true);
  parent.add(mesh);
  return mesh;
}

// Classical monument die: square shaft with framed dado panels, moulded base & dentiled cornice
function addMonumentPedestal(parent, { size, y0, y1, z = 0, dieMat, trimMat, plinthMat }) {
  const g = new THREE.Group();
  g.position.set(0, 0, z);
  const h = y1 - y0;
  const mid = (y0 + y1) / 2;
  addBox(g, size, h, size, dieMat, 0, mid, 0);
  addShared(g, makeSquareFrustumGeo(size + 0.04, size + 0.5, 0.2), trimMat, 0, y0 + 0.1, 0);
  addShared(g, makeSquareFrustumGeo(size + 0.46, size + 0.06, 0.2), trimMat, 0, y1 - 0.02, 0);
  addBox(g, size + 0.62, 0.18, size + 0.62, plinthMat, 0, y1 + 0.17, 0);
  const panelW = size - 0.44;
  const panelH = h - 0.72;
  const railGeo = new THREE.BoxGeometry(panelW + 0.1, 0.09, 0.07);
  const stileGeo = new THREE.BoxGeometry(0.09, panelH, 0.07);
  const dentilGeo = new THREE.BoxGeometry(0.11, 0.12, 0.12);
  const dentils = Math.floor((size + 0.1) / 0.24);
  for (let f = 0; f < 4; f++) {
    const face = new THREE.Group();
    face.rotation.y = (f * Math.PI) / 2;
    for (const s of [-1, 1]) {
      addShared(face, railGeo, trimMat, 0, mid + s * (panelH / 2), size / 2 + 0.025, false, true);
      addShared(face, stileGeo, trimMat, s * (panelW / 2), mid, size / 2 + 0.025, false, true);
    }
    for (let d = 0; d < dentils; d++) {
      addShared(face, dentilGeo, trimMat, (d - (dentils - 1) / 2) * 0.24, y1 - 0.2, size / 2 + 0.05, false, true);
    }
    g.add(face);
  }
  parent.add(g);
  return g;
}

function addBikeRack(parent, metalMat, x, y, z, rotY = 0, hoops = 4) {
  const r = new THREE.Group();
  r.position.set(x, y, z);
  r.rotation.y = rotY;
  const spacing = 0.65;
  const totalLen = (hoops - 1) * spacing + 0.4;
  addBox(r, totalLen, 0.06, 0.14, metalMat, 0, 0.03, 0, false, true);
  for (let i = 0; i < hoops; i++) {
    const hx = (i - (hoops - 1) / 2) * spacing;
    addCyl(r, 0.025, 0.025, 0.78, 6, metalMat, hx, 0.39, -0.24, false, false);
    addCyl(r, 0.025, 0.025, 0.78, 6, metalMat, hx, 0.39, 0.24, false, false);
    addBox(r, 0.05, 0.05, 0.52, metalMat, hx, 0.78, 0, false, false);
  }
  parent.add(r);
  return r;
}

const STONE_PLANTER_GEO = {
  plinth: new THREE.BoxGeometry(1.52, 0.18, 1.52),
  body: new THREE.BoxGeometry(1.36, 0.62, 1.36),
  panelFB: new THREE.BoxGeometry(0.96, 0.36, 0.035),
  panelLR: new THREE.BoxGeometry(0.035, 0.36, 0.96),
  copingLow: new THREE.BoxGeometry(1.48, 0.055, 1.48),
  copingTop: new THREE.BoxGeometry(1.56, 0.075, 1.56),
  mulch: new THREE.BoxGeometry(1.22, 0.05, 1.22),
  lobeMain: new THREE.SphereGeometry(0.48, 10, 8),
  lobeSide: new THREE.SphereGeometry(0.34, 8, 7),
};
const STONE_PLANTER_MULCH_MAT = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.96 });
const STONE_PLANTER_REVEAL_MAT = new THREE.MeshStandardMaterial({ color: 0x5c574f, roughness: 0.92 });

function addStonePlanter(parent, stoneMat, foliageMat, x, y, z) {
  const p = new THREE.Group();
  p.position.set(x, y, z);
  // Stepped plinth toe + body + recessed side panel reveals on all 4 faces
  addShared(p, STONE_PLANTER_GEO.plinth, stoneMat, 0, 0.02, 0, true, true);
  addShared(p, STONE_PLANTER_GEO.body, stoneMat, 0, 0.36, 0, true, true);
  for (const s of [-1, 1]) {
    addShared(p, STONE_PLANTER_GEO.panelFB, STONE_PLANTER_REVEAL_MAT, 0, 0.36, s * 0.675, false, true);
    addShared(p, STONE_PLANTER_GEO.panelLR, STONE_PLANTER_REVEAL_MAT, s * 0.675, 0.36, 0, false, true);
  }
  // Chamfered overhanging coping rim + dark mulch bed
  addShared(p, STONE_PLANTER_GEO.copingLow, stoneMat, 0, 0.66, 0, false, true);
  addShared(p, STONE_PLANTER_GEO.copingTop, stoneMat, 0, 0.72, 0, true, true);
  addShared(p, STONE_PLANTER_GEO.mulch, STONE_PLANTER_MULCH_MAT, 0, 0.745, 0, false, true);
  // 3-lobe layered foliage cluster
  const mainLobe = addShared(p, STONE_PLANTER_GEO.lobeMain, foliageMat, 0, 1.02, 0, true, true);
  mainLobe.scale.set(1.10, 0.80, 1.08);
  const sideA = addShared(p, STONE_PLANTER_GEO.lobeSide, foliageMat, -0.32, 0.92, 0.24, true, true);
  sideA.scale.set(1.04, 0.82, 0.96);
  const sideB = addShared(p, STONE_PLANTER_GEO.lobeSide, foliageMat, 0.30, 0.94, -0.22, true, true);
  sideB.scale.set(0.98, 0.84, 1.04);
  parent.add(p);
  return p;
}

let activeWarmHaloMat = null;
let activeNightEmissiveMats = null;

function addHaloSphere(parent, radius, mat, x, y, z, scaleX = 1, scaleY = 1, scaleZ = 1, segsW = 12, segsH = 8) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segsW, segsH), mat);
  mesh.position.set(x, y, z);
  if (scaleX !== 1 || scaleY !== 1 || scaleZ !== 1) {
    mesh.scale.set(scaleX, scaleY, scaleZ);
  }
  enableShadows(mesh, false, false);
  parent.add(mesh);
  return mesh;
}

function addCampusLamp(parent, metalMat, globeMat, x, y, z, haloMat = activeWarmHaloMat) {
  const lamp = new THREE.Group();
  lamp.position.set(x, y, z);
  // Cast-iron fluted pedestal & tapered shaft (sunk 0.25m into ground)
  addCyl(lamp, 0.16, 0.22, 0.75, 8, metalMat, 0, 0.12, 0, true, false);
  addCyl(lamp, 0.06, 0.1, 3.1, 8, metalMat, 0, 1.95, 0, true, false);
  addBox(lamp, 0.42, 0.05, 0.05, metalMat, 0, 3.15, 0, false, false);
  // Acorn/hexagonal lantern cage & warm emissive glass globe
  addCyl(lamp, 0.22, 0.14, 0.12, 6, metalMat, 0, 3.48, 0, false, false);
  addCyl(lamp, 0.22, 0.17, 0.48, 6, globeMat, 0, 3.76, 0, false, false);
  if (haloMat) {
    addHaloSphere(lamp, 0.68, haloMat, 0, 3.76, 0, 1, 1, 1, 10, 8);
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.28, 6), metalMat);
  cap.position.set(0, 4.12, 0);
  lamp.add(cap);
  parent.add(lamp);
  return lamp;
}

function makeAshlarStoneTexture(baseR, baseG, baseB, mortarHex = 'rgba(42,38,34,0.34)', repeatX = 3, repeatY = 3) {
  if (typeof document === 'undefined') return null;
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = W;
  cb.height = H;
  const bg = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rg = cr.getContext('2d');
  g.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  g.fillRect(0, 0, W, H);
  bg.fillStyle = 'rgb(74,74,74)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(244,244,244)';
  rg.fillRect(0, 0, W, H);
  const rows = 12;
  const rowH = H / rows;
  let seed = (baseR * 7 + baseG * 13 + baseB * 19) & 0xffff;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * rowH);
    const h = Math.round((r + 1) * rowH) - y0;
    let x = -(r % 2) * 26;
    while (x < W) {
      const w = 36 + Math.round(rand() * 34);
      const delta = Math.round((rand() - 0.5) * 24);
      const crv = Math.max(0, Math.min(255, baseR + delta));
      const cgv = Math.max(0, Math.min(255, baseG + delta));
      const cbv = Math.max(0, Math.min(255, baseB + delta - 2));
      g.fillStyle = `rgb(${crv},${cgv},${cbv})`;
      g.fillRect(x + 1, y0 + 1, w - 2, h - 2);
      // Chiseled 1.5px warm top/left bevel highlight & dark bottom/right undercut
      g.fillStyle = 'rgba(255,248,234,0.18)';
      g.fillRect(x + 1.5, y0 + 1.5, Math.max(0, w - 3), 1.5);
      g.fillRect(x + 1.5, y0 + 1.5, 1.5, Math.max(0, h - 3));
      g.fillStyle = 'rgba(20,17,14,0.24)';
      g.fillRect(x + 1.5, y0 + h - 2.5, Math.max(0, w - 3), 1.5);
      g.fillRect(x + w - 2.5, y0 + 1.5, 1.5, Math.max(0, h - 3));
      g.fillStyle = mortarHex;
      g.fillRect(x, y0, w, 1.5);
      g.fillRect(x, y0, 1.5, h);
      const bv = Math.max(180, Math.min(235, 208 + delta));
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(x + 1.5, y0 + 1.5, w - 3, h - 3);
      bg.fillStyle = 'rgb(244,244,244)';
      bg.fillRect(x + 1.5, y0 + 1.5, Math.max(0, w - 3), 1.5);
      bg.fillRect(x + 1.5, y0 + 1.5, 1.5, Math.max(0, h - 3));
      bg.fillStyle = 'rgb(112,112,112)';
      bg.fillRect(x + 1.5, y0 + h - 2.5, Math.max(0, w - 3), 1.5);
      bg.fillRect(x + w - 2.5, y0 + 1.5, 1.5, Math.max(0, h - 3));
      const rv = Math.max(185, Math.min(218, 202 - Math.round(delta * 0.55)));
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(x + 1.5, y0 + 1.5, w - 3, h - 3);
      x += w;
    }
  }
  // Damp seam micro-grain & subtle mineral mottling
  for (let i = 0; i < 160; i++) {
    const sx = Math.floor(rand() * W);
    const sy = Math.floor(rand() * H);
    const sw = 2 + Math.floor(rand() * 8);
    const sh = 1 + Math.floor(rand() * 4);
    g.fillStyle = i % 3 === 0 ? 'rgba(28,25,22,0.12)' : 'rgba(248,244,235,0.08)';
    g.fillRect(sx, sy, sw, sh);
    rg.fillStyle = i % 3 === 0 ? 'rgba(150,150,150,0.22)' : 'rgba(232,232,232,0.18)';
    rg.fillRect(sx, sy, sw, sh);
  }
  // Subtle vertical rain-wash streaks
  for (let s = 0; s < 14; s++) {
    const rx = Math.floor(rand() * W);
    const ry = Math.floor(rand() * (H * 0.4));
    const rw = 2 + Math.floor(rand() * 4);
    const rh = 38 + Math.floor(rand() * 110);
    g.fillStyle = 'rgba(24,22,20,0.065)';
    g.fillRect(rx, ry, rw, rh);
    rg.fillStyle = 'rgba(165,165,165,0.14)';
    rg.fillRect(rx, ry, rw, rh);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 4;
  return { map, bumpMap, roughnessMap };
}

function makeVictorianBrickTexture() {
  if (typeof document === 'undefined') return null;
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = W;
  cb.height = H;
  const bg = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rg = cr.getContext('2d');
  g.fillStyle = '#8b3e33';
  g.fillRect(0, 0, W, H);
  bg.fillStyle = 'rgb(76,76,76)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(244,244,244)';
  rg.fillRect(0, 0, W, H);
  const rows = 24;
  const rowH = H / rows;
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    const offset = (r % 2) * 16;
    for (let x = -16; x < W; x += 32) {
      const d = Math.round((rand() - 0.5) * 28);
      const crv = Math.max(70, Math.min(185, 138 + d));
      const cgv = Math.max(30, Math.min(95, 58 + Math.round(d * 0.45)));
      const cbv = Math.max(25, Math.min(82, 48 + Math.round(d * 0.4)));
      g.fillStyle = `rgb(${crv},${cgv},${cbv})`;
      g.fillRect(x + offset + 1, y0 + 1, 30, rowH - 2);
      const bv = Math.max(185, Math.min(232, 210 + Math.round(d * 0.6)));
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(x + offset + 1.2, y0 + 1.2, 29.6, rowH - 2.4);
      const rv = Math.max(185, Math.min(218, 200 - Math.round(d * 0.45)));
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(x + offset + 1.2, y0 + 1.2, 29.6, rowH - 2.4);
    }
    g.fillStyle = 'rgba(218, 208, 190, 0.32)';
    g.fillRect(0, y0, W, 1.2);
  }
  for (let i = 0; i < 120; i++) {
    const sx = Math.floor(rand() * W);
    const sy = Math.floor(rand() * H);
    g.fillStyle = i % 2 ? 'rgba(30,22,18,0.1)' : 'rgba(245,232,216,0.07)';
    g.fillRect(sx, sy, 3 + Math.floor(rand() * 5), 2);
    rg.fillStyle = i % 2 ? 'rgba(165,165,165,0.22)' : 'rgba(235,235,235,0.16)';
    rg.fillRect(sx, sy, 3 + Math.floor(rand() * 5), 2);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 3);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 3);
  bumpMap.colorSpace = THREE.NoColorSpace;

  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 3);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap, roughnessMap };
}

function makeUSFlagTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const g = c.getContext('2d');
  const stripeH = 144 / 13;
  for (let i = 0; i < 13; i++) {
    g.fillStyle = i % 2 === 0 ? '#b22234' : '#f4f2ec';
    g.fillRect(0, i * stripeH, 256, stripeH + 0.5);
  }
  g.fillStyle = '#253966';
  g.fillRect(0, 0, 108, stripeH * 7);
  g.fillStyle = '#f4f2ec';
  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 6; col++) {
      g.beginPath();
      g.arc(10 + col * 17 + (r % 2) * 8, 9 + r * 14.5, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBoardConcreteTexture() {
  if (typeof document === 'undefined') return null;
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = W;
  cb.height = H;
  const bg = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rg = cr.getContext('2d');
  g.fillStyle = '#beb9ae';
  g.fillRect(0, 0, W, H);
  bg.fillStyle = 'rgb(196,196,196)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(208,208,208)';
  rg.fillRect(0, 0, W, H);
  // Subtle horizontal board-formed concrete pours & vertical tie-rod reveal seams
  for (let y = 0; y < H; y += 16) {
    g.fillStyle = y % 32 === 0 ? 'rgba(92,86,78,0.12)' : 'rgba(255,252,245,0.08)';
    g.fillRect(0, y, W, 15);
    g.fillStyle = 'rgba(72,68,62,0.22)';
    g.fillRect(0, y + 15, W, 1);
    bg.fillStyle = y % 32 === 0 ? 'rgb(186,186,186)' : 'rgb(208,208,208)';
    bg.fillRect(0, y, W, 15);
    bg.fillStyle = 'rgb(96,96,96)';
    bg.fillRect(0, y + 15, W, 1.5);
    rg.fillStyle = y % 32 === 0 ? 'rgb(214,214,214)' : 'rgb(194,194,194)';
    rg.fillRect(0, y, W, 15);
    rg.fillStyle = 'rgb(242,242,242)';
    rg.fillRect(0, y + 15, W, 1.5);
  }
  g.fillStyle = 'rgba(72,68,62,0.18)';
  bg.fillStyle = 'rgb(88,88,88)';
  rg.fillStyle = 'rgb(244,244,244)';
  for (let x = 0; x < W; x += 64) {
    g.fillRect(x, 0, 2, H);
    bg.fillRect(x, 0, 2, H);
    rg.fillRect(x, 0, 2, H);
  }
  // Damp seam & formwork grain speckles
  let seed = 7331;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let i = 0; i < 140; i++) {
    const sx = Math.floor(rand() * W);
    const sy = Math.floor(rand() * H);
    const sw = 4 + Math.floor(rand() * 14);
    g.fillStyle = i % 2 ? 'rgba(60,56,50,0.08)' : 'rgba(255,252,246,0.06)';
    g.fillRect(sx, sy, sw, 1.5);
    rg.fillStyle = i % 2 ? 'rgba(170,170,170,0.2)' : 'rgba(232,232,232,0.2)';
    rg.fillRect(sx, sy, sw, 1.5);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.colorSpace = THREE.NoColorSpace;

  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap, roughnessMap };
}

function makeWeatheredLimestoneTexture() {
  if (typeof document === 'undefined') return null;
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = W;
  cb.height = H;
  const bg = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rg = cr.getContext('2d');

  // Neutral bright base so it multiplies cleanly with limestone / stoneTrim / granite / stoneDark colors
  g.fillStyle = 'rgb(236,234,230)';
  g.fillRect(0, 0, W, H);
  bg.fillStyle = 'rgb(108,108,108)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(242,242,242)';
  rg.fillRect(0, 0, W, H);

  let seed = 9187;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  const rows = 8;
  const rowH = H / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * rowH);
    const h = Math.round((r + 1) * rowH) - y0;
    let x = -(r % 2) * 32;
    while (x < W) {
      const w = 54 + Math.round(rand() * 38);
      const d = Math.round((rand() - 0.5) * 20);
      const v = Math.max(204, Math.min(252, 236 + d));
      g.fillStyle = `rgb(${v},${v - 1},${v - 3})`;
      g.fillRect(x + 1, y0 + 1, w - 2, h - 2);
      g.fillStyle = 'rgba(80,74,66,0.24)';
      g.fillRect(x, y0, w, 1.5);
      g.fillRect(x, y0, 1.5, h);
      const bv = Math.max(178, Math.min(232, 206 + d));
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(x + 1.5, y0 + 1.5, w - 3, h - 3);
      const rv = Math.max(184, Math.min(220, 200 - Math.round(d * 0.5)));
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(x + 1.5, y0 + 1.5, w - 3, h - 3);
      x += w;
    }
  }
  // Subtle rain-drip weathering & sedimentary micro-grain
  for (let i = 0; i < 130; i++) {
    const sx = Math.floor(rand() * W);
    const sy = Math.floor(rand() * H);
    const sw = 2 + Math.floor(rand() * 8);
    const sh = 4 + Math.floor(rand() * 18);
    g.fillStyle = i % 3 === 0 ? 'rgba(62,58,52,0.08)' : 'rgba(255,253,248,0.07)';
    g.fillRect(sx, sy, sw, sh);
    rg.fillStyle = i % 3 === 0 ? 'rgba(164,164,164,0.2)' : 'rgba(232,232,232,0.18)';
    rg.fillRect(sx, sy, sw, sh);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap, roughnessMap };
}

function makePatinaMetalTexture(baseHex, patinaHex, streakStrength = 0.4, standingSeams = true) {
  if (typeof document === 'undefined') return null;
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = W;
  cb.height = H;
  const bg = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rg = cr.getContext('2d');

  g.fillStyle = baseHex;
  g.fillRect(0, 0, W, H);
  bg.fillStyle = 'rgb(148,148,148)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(112,112,112)';
  rg.fillRect(0, 0, W, H);

  let seed = (baseHex.charCodeAt(1) * 131 + patinaHex.charCodeAt(2) * 37 + Math.round(streakStrength * 100) + (standingSeams ? 0 : 73)) & 0xffff;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  if (standingSeams) {
    // Subtle standing-seam roof ribs (copper roofs/domes)
    for (let x = 0; x < W; x += 32) {
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(x, 0, 2, H);
      bg.fillStyle = 'rgb(218,218,218)';
      bg.fillRect(x, 0, 2, H);
      rg.fillStyle = 'rgb(168,168,168)';
      rg.fillRect(x, 0, 2, H);
    }
  } else {
    // Fine foundry-cast stipple & hammered micro-pitting for sculptural / architectural bronze
    for (let i = 0; i < 420; i++) {
      const px = Math.floor(rand() * W);
      const py = Math.floor(rand() * H);
      const pr = 1 + Math.floor(rand() * 3);
      g.fillStyle = i % 3 === 0 ? 'rgba(255,236,204,0.045)' : 'rgba(14,10,6,0.055)';
      g.fillRect(px, py, pr, pr);
      bg.fillStyle = i % 2 ? 'rgba(176,176,176,0.22)' : 'rgba(122,122,122,0.22)';
      bg.fillRect(px, py, pr, pr);
      rg.fillStyle = i % 2 ? 'rgba(148,148,148,0.20)' : 'rgba(92,92,92,0.18)';
      rg.fillRect(px, py, pr, pr);
    }
  }
  // Vertical verdigris / oxidation runoff streaks (rougher where patinated, shinier on burnished ridges)
  const count = Math.round(80 + streakStrength * 110);
  for (let i = 0; i < count; i++) {
    const sx = Math.floor(rand() * W);
    const sy = Math.floor(rand() * H);
    const sw = 2 + Math.floor(rand() * 10);
    const sh = 18 + Math.floor(rand() * 90);
    g.globalAlpha = 0.08 + rand() * 0.24 * streakStrength;
    g.fillStyle = patinaHex;
    g.fillRect(sx, sy, sw, sh);
    rg.fillStyle = `rgba(218,218,218,${(0.16 + rand() * 0.34 * streakStrength).toFixed(2)})`;
    rg.fillRect(sx, sy, sw, sh);
    bg.fillStyle = i % 2 ? 'rgba(182,182,182,0.18)' : 'rgba(116,116,116,0.16)';
    bg.fillRect(sx, sy, sw, sh);
  }
  g.globalAlpha = 1;
  // Fine brushed-metal grain
  for (let i = 0; i < 90; i++) {
    const sx = Math.floor(rand() * W);
    const sy = Math.floor(rand() * H);
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    g.fillRect(sx, sy, 1, 14 + Math.floor(rand() * 28));
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap, roughnessMap };
}

function makeTerracottaTileTexture() {
  if (typeof document === 'undefined') return null;
  const W = 256;
  const H = 256;
  const cb = document.createElement('canvas');
  cb.width = W;
  cb.height = H;
  const bg = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rg = cr.getContext('2d');
  bg.fillStyle = 'rgb(88,88,88)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(228,228,228)';
  rg.fillRect(0, 0, W, H);
  const rows = 14;
  const cols = 16;
  const rh = H / rows;
  const cw = W / cols;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    for (let col = 0; col < cols; col++) {
      const x0 = col * cw;
      const gTile = bg.createLinearGradient(x0, y0, x0 + cw, y0);
      gTile.addColorStop(0, 'rgb(96,96,96)');
      gTile.addColorStop(0.5, 'rgb(232,232,232)');
      gTile.addColorStop(1, 'rgb(96,96,96)');
      bg.fillStyle = gTile;
      bg.fillRect(x0 + 0.5, y0 + 1, cw - 1, rh - 2.5);
      const rv = 162 + (((r * 7 + col * 11) & 15) * 2);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(x0 + 1, y0 + 1.5, cw - 2, rh - 3);
    }
    bg.fillStyle = 'rgb(52,52,52)';
    bg.fillRect(0, y0, W, 2);
    rg.fillStyle = 'rgb(242,242,242)';
    rg.fillRect(0, y0, W, 2);
  }
  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);
  bumpMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 4);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { bumpMap, roughnessMap };
}

function makeWoodGrainTexture() {
  if (typeof document === 'undefined') return null;
  const W = 256;
  const H = 128;
  const cb = document.createElement('canvas');
  cb.width = W;
  cb.height = H;
  const bg = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rg = cr.getContext('2d');
  bg.fillStyle = 'rgb(156,156,156)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(196,196,196)';
  rg.fillRect(0, 0, W, H);
  let seed = 3141;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let y = 0; y < H; y += 3) {
    const bv = 132 + Math.floor(rand() * 58);
    const rv = 176 + Math.floor(rand() * 44);
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(0, y, W, 2);
    rg.fillStyle = `rgb(${rv},${rv},${rv})`;
    rg.fillRect(0, y, W, 2);
  }
  for (let y = 0; y < H; y += 32) {
    bg.fillStyle = 'rgb(64,64,64)';
    bg.fillRect(0, y, W, 2);
    rg.fillStyle = 'rgb(242,242,242)';
    rg.fillRect(0, y, W, 2);
  }
  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { bumpMap, roughnessMap };
}

function makeArchGlassTexture(topHex = '#6288ac', botHex = '#2a4158', mullionHex = '#cfd6de', cols = 4, rows = 2) {
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, botHex);
  grad.addColorStop(1, '#1d2d3d');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // Subtle interior room depth silhouettes (ceiling coffers, bookshelves & warm reading pools)
  const cellW = W / cols;
  const cellH = H / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const cx = col * cellW;
      const cy = r * cellH;
      // Upper interior shadow band + subtle warm lamp pool
      g.fillStyle = 'rgba(12, 18, 28, 0.28)';
      g.fillRect(cx + 3, cy + 3, cellW - 6, cellH * 0.24);
      const warmPane = ((r * 3 + col * 5) % 3) === 0;
      if (warmPane) {
        const pool = g.createRadialGradient(
          cx + cellW * 0.5, cy + cellH * 0.68, 2,
          cx + cellW * 0.5, cy + cellH * 0.68, cellW * 0.55
        );
        pool.addColorStop(0, 'rgba(255, 214, 146, 0.28)');
        pool.addColorStop(1, 'rgba(255, 196, 110, 0)');
        g.fillStyle = pool;
        g.fillRect(cx + 2, cy + 2, cellW - 4, cellH - 4);
      }
      // Faint bookshelf / blind horizontals
      g.fillStyle = 'rgba(15, 22, 32, 0.16)';
      for (let s = 1; s <= 3; s++) {
        g.fillRect(cx + 4, cy + cellH * (0.28 + s * 0.18), cellW - 8, 2);
      }
    }
  }
  // Diagonal sky reflection sheen
  g.fillStyle = 'rgba(218, 238, 255, 0.18)';
  g.beginPath();
  g.moveTo(28, 0);
  g.lineTo(106, 0);
  g.lineTo(44, H);
  g.lineTo(0, H);
  g.closePath();
  g.fill();
  // Mullion drop-shadows for recessed glazing relief
  g.fillStyle = 'rgba(8, 12, 18, 0.42)';
  for (let i = 0; i <= cols; i++) g.fillRect(Math.round((W / cols) * i) + 2, 0, 3, H);
  for (let j = 0; j <= rows; j++) g.fillRect(0, Math.round((H / rows) * j) + 2, W, 3);
  // Crisp architectural mullions & transom
  g.fillStyle = mullionHex;
  for (let i = 0; i <= cols; i++) g.fillRect(Math.round((W / cols) * i) - 2, 0, 4, H);
  for (let j = 0; j <= rows; j++) g.fillRect(0, Math.round((H / rows) * j) - 2, W, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBluestoneFlagstoneTexture(repeatX = 2, repeatY = 24) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = 256;
  cb.height = 256;
  const bg = cb.getContext('2d');
  g.fillStyle = '#5d646b';
  g.fillRect(0, 0, 256, 256);
  bg.fillStyle = 'rgb(70,70,70)';
  bg.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rowH = 256 / rows;
  let seed = 4271;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    let x = -Math.floor(rand() * 40);
    while (x < 256) {
      const w = 52 + Math.floor(rand() * 44);
      const tone = Math.floor((rand() - 0.5) * 26);
      const cr = Math.max(62, Math.min(138, 102 + tone));
      const cg = Math.max(66, Math.min(144, 110 + tone));
      const cbv = Math.max(72, Math.min(152, 119 + tone));
      g.fillStyle = `rgb(${cr},${cg},${cbv})`;
      g.fillRect(x + 2, y0 + 2, w - 4, rowH - 4);
      g.strokeStyle = 'rgba(42,47,52,0.45)';
      g.lineWidth = 2;
      g.strokeRect(x + 1, y0 + 1, w - 2, rowH - 2);
      const bv = Math.max(185, Math.min(234, 210 + tone));
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(x + 2.5, y0 + 2.5, w - 5, rowH - 5);
      x += w;
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap };
}

// Warm-grey & rose-charcoal speckled Ithaca granite setts with pale mortar (deterministic)
function makeGranitePaverTexture() {
  if (typeof document === 'undefined') return null;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = S;
  cb.height = S;
  const bg = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = S;
  cr.height = S;
  const rg = cr.getContext('2d');
  g.fillStyle = '#aaa59b';
  g.fillRect(0, 0, S, S);
  bg.fillStyle = 'rgb(58,58,58)';
  bg.fillRect(0, 0, S, S);
  rg.fillStyle = 'rgb(242,242,242)';
  rg.fillRect(0, 0, S, S);
  let seed = 8191;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) / 0xffffff;
  };
  const tones = [[128, 122, 114], [118, 112, 106], [138, 131, 122], [122, 108, 105], [108, 100, 98], [131, 118, 112]];
  const rows = 12;
  const cols = 8;
  const rh = S / rows;
  const cw = S / cols;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    const off = (r % 2) * (cw / 2);
    for (let k = 0; k < cols; k++) {
      const [tr, tg, tb] = tones[Math.floor(rand() * tones.length)];
      const d = (rand() - 0.5) * 16;
      const bv = 196 + Math.round(rand() * 36);
      const rv = 166 + Math.round(rand() * 44);
      // Wrapped twice so the half-bond rows tile seamlessly
      for (const x0 of [k * cw + off, k * cw + off - S]) {
        if (x0 > S || x0 + cw < 0) continue;
        g.fillStyle = `rgb(${Math.round(tr + d)},${Math.round(tg + d)},${Math.round(tb + d)})`;
        g.fillRect(x0 + 2, y0 + 2, cw - 4, rh - 4);
        g.fillStyle = 'rgba(255,250,240,0.13)';
        g.fillRect(x0 + 2, y0 + 2, cw - 4, 2);
        g.fillStyle = 'rgba(30,24,22,0.2)';
        g.fillRect(x0 + 2, y0 + rh - 4, cw - 4, 2);
        bg.fillStyle = `rgb(${bv},${bv},${bv})`;
        bg.fillRect(x0 + 3, y0 + 3, cw - 6, rh - 6);
        rg.fillStyle = `rgb(${rv},${rv},${rv})`;
        rg.fillRect(x0 + 2, y0 + 2, cw - 4, rh - 4);
      }
    }
  }
  const grains = ['rgba(236,230,219,0.5)', 'rgba(52,46,45,0.5)', 'rgba(176,140,130,0.45)', 'rgba(88,82,80,0.45)'];
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = grains[i & 3];
    const sz = 1 + Math.floor(rand() * 2);
    g.fillRect(Math.floor(rand() * S), Math.floor(rand() * S), sz, sz);
  }
  const map = new THREE.CanvasTexture(c);
  const bumpMap = new THREE.CanvasTexture(cb);
  const roughnessMap = new THREE.CanvasTexture(cr);
  map.colorSpace = THREE.SRGBColorSpace;
  bumpMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.colorSpace = THREE.NoColorSpace;
  for (const tex of [map, bumpMap, roughnessMap]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 30);
    tex.anisotropy = 4;
  }
  return { map, bumpMap, roughnessMap };
}

// Pale granite promenade slabs: a centre course flanked by staggered side courses
function makePaleGraniteSlabTexture() {
  if (typeof document === 'undefined') return null;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = S;
  cb.height = S;
  const bg = cb.getContext('2d');
  g.fillStyle = '#8f897e';
  g.fillRect(0, 0, S, S);
  bg.fillStyle = 'rgb(80,80,80)';
  bg.fillRect(0, 0, S, S);
  let seed = 3307;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) / 0xffffff;
  };
  const slab = (x0, y0, w, h) => {
    const v = 188 + Math.round((rand() - 0.5) * 16);
    for (const y of [y0, y0 - S]) {
      g.fillStyle = `rgb(${v},${v - 5},${v - 15})`;
      g.fillRect(x0 + 1, y + 1, w - 2, h - 2);
      bg.fillStyle = 'rgb(214,214,214)';
      bg.fillRect(x0 + 1.5, y + 1.5, w - 3, h - 3);
    }
  };
  for (let i = 0; i < 4; i++) {
    slab(0, i * 64, 64, 64);
    slab(64, i * 64 + 32, 128, 64);
    slab(192, i * 64, 64, 64);
  }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = i % 3 === 0 ? 'rgba(92,84,78,0.35)' : 'rgba(255,252,244,0.35)';
    g.fillRect(Math.floor(rand() * S), Math.floor(rand() * S), 1, 1);
  }
  const map = new THREE.CanvasTexture(c);
  const bumpMap = new THREE.CanvasTexture(cb);
  map.colorSpace = THREE.SRGBColorSpace;
  bumpMap.colorSpace = THREE.NoColorSpace;
  for (const tex of [map, bumpMap]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 20);
    tex.anisotropy = 4;
  }
  return { map, bumpMap };
}

// Lit Cornell Store interior in 4 bays: bookshelves on the outer bays, Carnelian apparel behind the doors
function makeBookstoreWindowTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d');
  let seed = 1868;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) / 0xffffff;
  };
  const wall = g.createLinearGradient(0, 0, 0, 512);
  wall.addColorStop(0, '#e9c891');
  wall.addColorStop(0.45, '#b98a55');
  wall.addColorStop(1, '#5d4029');
  g.fillStyle = wall;
  g.fillRect(0, 0, 1024, 512);

  const spines = ['#B31B1B', '#274b6d', '#d8c9a5', '#3c5a3c', '#7a2f22', '#c98f3a', '#efe7d6', '#40324f'];
  for (const bx of [0, 768]) {
    g.fillStyle = '#4a311f';
    g.fillRect(bx + 14, 96, 228, 400);
    for (let shelf = 0; shelf < 4; shelf++) {
      const floorY = 184 + shelf * 98;
      g.fillStyle = '#a87c4b';
      g.fillRect(bx + 22, floorY - 80, 212, 80);
      let px = bx + 26;
      while (px < bx + 222) {
        const w = 7 + Math.floor(rand() * 9);
        const h = 44 + Math.floor(rand() * 28);
        g.fillStyle = spines[Math.floor(rand() * spines.length)];
        g.fillRect(px, floorY - h, w, h);
        g.fillStyle = 'rgba(255,244,214,0.4)';
        g.fillRect(px + 2, floorY - h + 8, w - 4, 3);
        px += w + 1;
      }
      g.fillStyle = '#d9ab6b';
      g.fillRect(bx + 18, floorY, 220, 7);
    }
    g.fillStyle = '#B31B1B';
    g.fillRect(bx + 40, 34, 176, 46);
    g.fillStyle = '#ffffff';
    g.font = 'bold 28px Georgia, "Times New Roman", serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('BOOKS', bx + 128, 58);
  }

  const hoodie = (hx, hy, sc, body, ink) => {
    g.save();
    g.translate(hx, hy);
    g.scale(sc, sc);
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(-22, -52);
    g.quadraticCurveTo(0, -74, 22, -52);
    g.lineTo(58, -34);
    g.lineTo(70, 46);
    g.lineTo(46, 50);
    g.lineTo(38, -4);
    g.lineTo(38, 74);
    g.lineTo(-38, 74);
    g.lineTo(-38, -4);
    g.lineTo(-46, 50);
    g.lineTo(-70, 46);
    g.lineTo(-58, -34);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.beginPath();
    g.ellipse(0, -50, 16, 9, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = ink;
    g.font = 'bold 15px Georgia, "Times New Roman", serif';
    g.textAlign = 'center';
    g.fillText('CORNELL', 0, 2);
    g.restore();
  };
  for (const bx of [256, 512]) {
    g.fillStyle = '#3a2a1e';
    g.fillRect(bx + 20, 118, 216, 5);
    hoodie(bx + 76, 210, 1.05, '#B31B1B', '#ffffff');
    hoodie(bx + 184, 210, 1.05, bx === 256 ? '#e9e4da' : '#2b2b2f', bx === 256 ? '#B31B1B' : '#ffffff');
    // Folded stacks on a display table
    g.fillStyle = '#7d5735';
    g.fillRect(bx + 22, 420, 212, 16);
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 4; k++) {
        g.fillStyle = (i + k) % 3 === 0 ? '#efe9dc' : '#a51a1a';
        g.fillRect(bx + 32 + i * 50, 404 - k * 15, 42, 13);
      }
    }
    g.fillStyle = '#B31B1B';
    g.beginPath();
    g.moveTo(bx + 62, 42);
    g.lineTo(bx + 206, 66);
    g.lineTo(bx + 62, 92);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffffff';
    g.fillRect(bx + 56, 40, 7, 54);
  }
  // Ceiling spot pools & faint diagonal glass reflection
  for (let i = 0; i < 8; i++) {
    const lx = 64 + i * 128;
    const pool = g.createRadialGradient(lx, 14, 2, lx, 40, 90);
    pool.addColorStop(0, 'rgba(255,246,214,0.85)');
    pool.addColorStop(1, 'rgba(255,226,160,0)');
    g.fillStyle = pool;
    g.fillRect(lx - 90, 0, 180, 140);
  }
  g.fillStyle = 'rgba(206,228,244,0.1)';
  for (const rx of [120, 620]) {
    g.beginPath();
    g.moveTo(rx, 0);
    g.lineTo(rx + 130, 0);
    g.lineTo(rx - 80, 512);
    g.lineTo(rx - 210, 512);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'centralCampus';

  const anchors = {};
  const nightEmissiveMats = [];
  activeNightEmissiveMats = nightEmissiveMats;
  const lampBannerPivots = [];
  const wroughtIronPickets = [];
  const addWroughtIronRail = (parent, x0, z0, x1, z1, baseY, h, picketArr, opts = {}) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const yaw = Math.atan2(dx, dz);
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    if (!opts.skipTopBar) {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, len + 0.04), mats.darkBronze);
      topBar.position.set(mx, baseY + h, mz);
      topBar.rotation.y = yaw;
      enableShadows(topBar, false, true);
      parent.add(topBar);
    }
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, len + 0.02), mats.darkBronze);
    botBar.position.set(mx, baseY + 0.08, mz);
    botBar.rotation.y = yaw;
    parent.add(botBar);
    if (opts.midBar) {
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, len + 0.02), mats.darkBronze);
      midBar.position.set(mx, baseY + h * 0.52, mz);
      midBar.rotation.y = yaw;
      parent.add(midBar);
    }
    if (!opts.skipPosts) {
      for (const [px, pz] of [[x0, z0], [x1, z1]]) {
        addBox(parent, 0.085, h + 0.08, 0.085, mats.darkBronze, px, baseY + h * 0.5 + 0.02, pz, false, true);
        addCyl(parent, 0.048, 0.048, 0.06, 6, mats.bellBronze, px, baseY + h + 0.09, pz, false, false);
      }
    }
    const spacing = opts.spacing || 0.24;
    const count = Math.max(2, Math.floor(len / spacing));
    for (let i = 1; i < count; i++) {
      const t = i / count;
      picketArr.push({
        parent,
        lx: x0 + dx * t,
        ly: baseY + h * 0.5,
        lz: z0 + dz * t,
        h: h - 0.08,
        finial: opts.finial !== false,
      });
    }
  };
  // Larger spear tips & apex finials for roof cresting, flushed with the pickets
  const roofSpears = [];
  const apexGeo = {
    pedestal: new THREE.CylinderGeometry(0.2, 0.34, 0.75, 4),
    collar: new THREE.CylinderGeometry(0.24, 0.16, 0.14, 8),
    shaft: new THREE.CylinderGeometry(0.04, 0.065, 1.35, 6),
    arm: new THREE.BoxGeometry(0.76, 0.09, 0.07),
    ring: new THREE.TorusGeometry(0.2, 0.03, 5, 16),
  };
  apexGeo.pedestal.rotateY(Math.PI / 4);
  // Stone pedestal seated over a roof apex with a bronze finial; crossYaw adds a ringed cross in that plane
  const addApexFinial = (parent, x, ridgeY, z, crossYaw = null) => {
    addShared(parent, apexGeo.pedestal, mats.limestone, x, ridgeY, z);
    addShared(parent, apexGeo.collar, mats.stoneTrim, x, ridgeY + 0.42, z, false);
    addShared(parent, apexGeo.shaft, mats.bronze, x, ridgeY + 1.1, z, false);
    if (crossYaw !== null) {
      addShared(parent, apexGeo.arm, mats.bronze, x, ridgeY + 1.4, z, false).rotation.y = crossYaw;
      addShared(parent, apexGeo.ring, mats.bronze, x, ridgeY + 1.4, z, false).rotation.y = crossYaw;
    }
    roofSpears.push({ parent, x, y: ridgeY + 1.74, z });
  };
  const addRoofCrest = (parent, x0, z0, x1, z1, ridgeY, h = 0.62) => {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const len = Math.hypot(x1 - x0, z1 - z0);
    addBox(parent, alongX ? len : 0.3, 0.2, alongX ? 0.3 : len, mats.darkBronze, (x0 + x1) / 2, ridgeY - 0.03, (z0 + z1) / 2, false);
    addWroughtIronRail(parent, x0, z0, x1, z1, ridgeY + 0.06, h, wroughtIronPickets, { spacing: 0.36 });
    const bays = Math.max(1, Math.round(len / 3.2));
    for (let i = 0; i <= bays; i++) {
      const px = x0 + ((x1 - x0) * i) / bays;
      const pz = z0 + ((z1 - z0) * i) / bays;
      addBox(parent, 0.07, h + 0.26, 0.07, mats.darkBronze, px, ridgeY + 0.06 + (h + 0.26) / 2, pz, false);
      roofSpears.push({ parent, x: px, y: ridgeY + h + 0.3, z: pz });
    }
  };
  // Dark mortar joints that split a draped border ribbon into soldier-course stones
  const addSoldierJoints = (parent, edges, heightAt, width, lift, pitch = 0.6) => {
    const items = [];
    for (const [x0, z0, x1, z1] of edges) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.max(2, Math.round(len / pitch));
      const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
      for (let i = 1; i < n; i++) items.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, alongX]);
    }
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(width - 0.03, 0.012, 0.022), mats.stoneDark, items.length);
    const o = new THREE.Object3D();
    items.forEach(([jx, jz, alongX], i) => {
      const hw = width / 2;
      const dh = alongX
        ? heightAt(jx, jz - hw) - heightAt(jx, jz + hw)
        : heightAt(jx + hw, jz) - heightAt(jx - hw, jz);
      o.position.set(jx, heightAt(jx, jz) + lift, jz);
      o.rotation.set(0, alongX ? Math.PI / 2 : 0, Math.atan2(dh, width), 'YXZ');
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
    });
    inst.receiveShadow = true;
    parent.add(inst);
  };
  let mcgrawClockMat = null;
  let mcgrawBelfryGlowMat = null;
  let hoCobbleMat = null;
  let quadBluestoneMat = null;

  const stoneBuffTex = makeAshlarStoneTexture(158, 149, 132, 'rgba(54,48,40,0.34)', 3, 3);
  const llenrocTex = makeAshlarStoneTexture(118, 112, 102, 'rgba(32,30,28,0.44)', 4, 3);
  const boardConcreteTex = makeBoardConcreteTexture();
  const victorianBrickTex = makeVictorianBrickTexture();
  const weatheredLimestoneTex = makeWeatheredLimestoneTexture();
  const copperPatinaTex = makePatinaMetalTexture('#4c8d79', '#88c7b2', 0.58, true);
  const statueBronzeTex = makePatinaMetalTexture('#7d6244', '#588c7a', 0.44, false);
  const bronzeTex = makePatinaMetalTexture('#4f3e2d', '#54786b', 0.3, false);
  const bellBronzeTex = makePatinaMetalTexture('#9a7440', '#6d8a74', 0.24, false);
  const darkBronzeTex = makePatinaMetalTexture('#2d2a26', '#466157', 0.22, false);
  const terracottaTex = makeTerracottaTileTexture();
  const woodGrainTex = makeWoodGrainTexture();
  const slateRoofBump = makeSlateRoofBumpTexture();
  const stainedLancetTex = makeStainedGlassLancetTexture();

  // Shared hero window parallax & Fresnel uniforms updated per-frame inside ctx.animatables
  const windowUniforms = {
    uNightGlow: { value: 0 },
    uRainWet: { value: 0 },
    uDuskWarmth: { value: 0 },
  };
  const stoneWeatherUniforms = {
    uStoneWet: { value: 0 },
    uStoneSnow: { value: 0 },
  };
  const patchStoneWeather = (mat, key) => {
    mat.customProgramCacheKey = () => 'cornell-central-stone-v1-' + key;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uStoneWet = stoneWeatherUniforms.uStoneWet;
      sh.uniforms.uStoneSnow = stoneWeatherUniforms.uStoneSnow;
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vStWPos;\nvarying vec3 vStWNorm;'
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vec4 stWp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            stWp = instanceMatrix * stWp;
          #endif
          stWp = modelMatrix * stWp;
          vStWPos = stWp.xyz;
          mat3 stNm = mat3(modelMatrix);
          #ifdef USE_INSTANCING
            stNm = stNm * mat3(instanceMatrix);
          #endif
          vStWNorm = normalize(stNm * objectNormal);`
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uStoneWet;
          uniform float uStoneSnow;
          varying vec3 vStWPos;
          varying vec3 vStWNorm;
          float stHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float stNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = stHash(i);
            float b = stHash(i + vec2(1.0, 0.0));
            float c = stHash(i + vec2(0.0, 1.0));
            float d = stHash(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec3 stN = normalize(vStWNorm);
          float stMacro = stNoise(vStWPos.xz * 0.125 + vec2(vStWPos.y * 0.11, -vStWPos.y * 0.09));
          diffuseColor.rgb *= (0.925 + 0.15 * stMacro);
          float stDampNoise = stNoise(vStWPos.xz * 0.35 + vec2(0.0, vStWPos.y * 0.25));
          float stDampBand = (1.0 - smoothstep(0.0, 1.15, mod(vStWPos.y + stDampNoise * 1.6, 5.2))) * (1.0 - abs(stN.y));
          diffuseColor.rgb *= (1.0 - 0.11 * stDampBand * (0.58 + 0.42 * uStoneWet));
          float stVert = smoothstep(0.35, 0.85, 1.0 - abs(stN.y));
          float stStreakCoord = (abs(stN.x) > abs(stN.z)) ? vStWPos.z : vStWPos.x;
          float stStreak = stNoise(vec2(stStreakCoord * 1.85, vStWPos.y * 0.22));
          float stStreakMask = smoothstep(0.52, 0.88, stStreak) * stVert;
          diffuseColor.rgb *= (1.0 - stStreakMask * (0.055 + 0.11 * uStoneWet));
          float stWetMask = clamp(uStoneWet * (0.65 + 0.35 * smoothstep(-0.1, 0.85, stN.y) + 0.20 * stStreakMask), 0.0, 1.0);
          diffuseColor.rgb *= mix(1.0, 0.78, stWetMask);
          float stSnowNoise = stNoise(vStWPos.xz * 0.45) * 0.65 + stNoise(vStWPos.xz * 1.6) * 0.35;
          float stSnowEdge = smoothstep(0.58, 0.78, stN.y + (stSnowNoise - 0.5) * 0.18);
          float stSnowCov = clamp(uStoneSnow * stSnowEdge, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.91, 0.94, 0.98), stSnowCov * 0.88);`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.35, stWetMask * 0.92);
          roughnessFactor = mix(roughnessFactor, 0.88, stSnowCov * 0.85);`
        );
    };
    mat.needsUpdate = true;
  };
  const patchBronzePatinaShader = (mat, opts = {}) => {
    const key = opts.key || 'bronze';
    const patinaStrength = (opts.patinaStrength ?? 0.42).toFixed(3);
    const burnishStrength = (opts.burnishStrength ?? 0.18).toFixed(3);
    mat.customProgramCacheKey = () => 'cornell-central-bronze-v1-' + key;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uStoneWet = stoneWeatherUniforms.uStoneWet;
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vBrWPos;\nvarying vec3 vBrWNorm;'
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vec4 brWp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            brWp = instanceMatrix * brWp;
          #endif
          brWp = modelMatrix * brWp;
          vBrWPos = brWp.xyz;
          mat3 brNm = mat3(modelMatrix);
          #ifdef USE_INSTANCING
            brNm = brNm * mat3(instanceMatrix);
          #endif
          vBrWNorm = normalize(brNm * objectNormal);`
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uStoneWet;
          varying vec3 vBrWPos;
          varying vec3 vBrWNorm;
          float brHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float brNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(brHash(i), brHash(i + vec2(1.0, 0.0)), f.x), mix(brHash(i + vec2(0.0, 1.0)), brHash(i + vec2(1.0, 1.0)), f.x), f.y);
          }`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec3 brN = normalize(vBrWNorm);
          vec3 brV = normalize(cameraPosition - vBrWPos);
          float brPatch = brNoise(vBrWPos.xz * 1.45 + vec2(vBrWPos.y * 0.9, -vBrWPos.y * 0.7));
          float brPatinaMask = smoothstep(0.28, 0.85, brN.y) * (0.55 + 0.45 * brPatch) * ${patinaStrength};
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.56, 0.48), clamp(brPatinaMask, 0.0, 0.72));
          float brFresnel = pow(1.0 - clamp(dot(brN, brV), 0.0, 1.0), 3.0);
          diffuseColor.rgb += vec3(0.78, 0.58, 0.32) * brFresnel * ${burnishStrength} * (1.0 - brPatinaMask * 0.7);
          float brWet = clamp(uStoneWet * (0.65 + 0.35 * smoothstep(-0.1, 0.85, brN.y)), 0.0, 1.0);
          diffuseColor.rgb *= mix(1.0, 0.82, brWet);`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.74, clamp(brPatinaMask, 0.0, 0.85));
          roughnessFactor = max(0.14, roughnessFactor - 0.22 * brWet);`
        );
    };
    mat.needsUpdate = true;
  };
  const patchHeroWindowShader = (mat, opts = {}) => {
    const variant = opts.variant || 'warm';
    const roomTint = opts.roomTint || 'vec3(0.98, 0.78, 0.46)';
    const baseGlow = (opts.baseGlow ?? 0.22).toFixed(3);
    const nightBoost = (opts.nightBoost ?? 0.95).toFixed(3);
    const reflStrength = (opts.reflStrength ?? 0.46).toFixed(3);
    mat.customProgramCacheKey = () => 'cornell-central-window-v2-' + variant;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uNightGlow = windowUniforms.uNightGlow;
      sh.uniforms.uRainWet = windowUniforms.uRainWet;
      sh.uniforms.uDuskWarmth = windowUniforms.uDuskWarmth;
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vWinWPos;\nvarying vec3 vWinWNorm;'
        )
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvec4 winWp = modelMatrix * vec4(transformed, 1.0);\nvWinWPos = winWp.xyz;\nvWinWNorm = normalize(mat3(modelMatrix) * objectNormal);'
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uNightGlow;\nuniform float uRainWet;\nuniform float uDuskWarmth;\nvarying vec3 vWinWPos;\nvarying vec3 vWinWNorm;'
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
vec3 winN = normalize(vWinWNorm);
vec3 winV = normalize(cameraPosition - vWinWPos);
vec3 winUp = abs(winN.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
vec3 winT = normalize(cross(winUp, winN));
vec3 winB = cross(winN, winT);
vec2 winCell = vec2(dot(vWinWPos, winT), dot(vWinWPos, winB)) * vec2(0.42, 0.34);
vec2 roomUV = fract(winCell);
vec2 roomId = floor(winCell);
float roomHash = fract(sin(dot(roomId, vec2(127.1, 311.7))) * 43758.5453);
float ndv = max(dot(winN, winV), 0.14);
vec2 viewTan = vec2(dot(winV, winT), dot(winV, winB));
vec2 backUV = clamp(roomUV - (viewTan / ndv) * 0.36, 0.0, 1.0);
float shelfBand = 0.55 + 0.45 * sin(backUV.y * 26.0) * (0.65 + 0.35 * sin(backUV.x * 18.0 + roomHash * 6.28));
float ceilingBeam = smoothstep(0.76, 0.96, backUV.y) * (0.72 + 0.28 * step(0.18, fract(backUV.x * 3.0)));
vec2 lampDelta = backUV - vec2(0.35 + roomHash * 0.3, 0.34);
float lampPool = exp(-dot(lampDelta, lampDelta) * 8.5);
float roomLuma = (0.34 + 0.38 * shelfBand + 0.34 * ceilingBeam + 0.65 * lampPool) * (0.72 + 0.38 * roomHash);
float fresnel = 0.04 + 0.96 * pow(1.0 - clamp(dot(winN, winV), 0.0, 1.0), 4.0);
vec3 duskSky = mix(vec3(0.36, 0.52, 0.72), vec3(0.95, 0.52, 0.24), clamp(uDuskWarmth * 0.92 + uNightGlow * 0.45 * (1.0 - uNightGlow), 0.0, 1.0));
vec3 skyRefl = mix(duskSky, vec3(0.11, 0.17, 0.28), smoothstep(0.68, 1.0, uNightGlow));
float wetBoost = 1.0 + uRainWet * 0.45;
diffuseColor.rgb = mix(diffuseColor.rgb * (0.78 + 0.32 * roomLuma), skyRefl, clamp(fresnel * ${reflStrength} * wetBoost, 0.0, 0.72));
vec3 warmRoomCol = mix(${roomTint}, vec3(1.0, 0.62, 0.22), uDuskWarmth * 0.42);
totalEmissiveRadiance += warmRoomCol * roomLuma * (${baseGlow} + uNightGlow * ${nightBoost});`
        );
    };
  };

  // Shared Cornell lamp-pole banner materials (double-sided)
  const bannerRedMat = new THREE.MeshStandardMaterial({
    map: makeCornellBannerTexture('red') || undefined,
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const bannerBlackMat = new THREE.MeshStandardMaterial({
    map: makeCornellBannerTexture('black') || undefined,
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const bannerPlaneGeo = new THREE.PlaneGeometry(0.46, 0.94);
  bannerPlaneGeo.translate(0, -0.47, 0);
  const addLampBanners = (lampGroup, metalMat, useBlackFirst, phaseOffset) => {
    const matL = useBlackFirst ? bannerBlackMat : bannerRedMat;
    const matR = useBlackFirst ? bannerRedMat : bannerBlackMat;
    // Static twin horizontal bracket arms (batched by optimizer)
    addBox(lampGroup, 1.24, 0.04, 0.04, metalMat, 0, 2.94, 0, false, false);
    addBox(lampGroup, 1.24, 0.035, 0.035, metalMat, 0, 1.96, 0, false, false);
    for (const [sx, bMat, ph] of [[-1, matL, 0], [1, matR, 0.65]]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 0.36, 2.92, 0);
      pivot.userData.dynamic = true;
      const panel = new THREE.Mesh(bannerPlaneGeo, bMat);
      panel.castShadow = true;
      panel.userData.dynamic = true;
      pivot.add(panel);
      lampGroup.add(pivot);
      lampBannerPivots.push({ pivot, phase: phaseOffset + ph });
    }
  };

  // Shared palette & architectural materials
  const mats = {
    carnelian: new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.58, metalness: 0.08 }),
    jetBlack: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.52, metalness: 0.25 }),
    crispWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.05 }),
    stoneBuff: new THREE.MeshStandardMaterial({
      map: stoneBuffTex ? stoneBuffTex.map : undefined,
      bumpMap: stoneBuffTex ? stoneBuffTex.bumpMap : undefined,
      roughnessMap: stoneBuffTex ? stoneBuffTex.roughnessMap : undefined,
      bumpScale: 0.08,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.04,
    }),
    stoneTrim: new THREE.MeshStandardMaterial({
      map: weatheredLimestoneTex ? weatheredLimestoneTex.map : undefined,
      bumpMap: weatheredLimestoneTex ? weatheredLimestoneTex.bumpMap : undefined,
      roughnessMap: weatheredLimestoneTex ? weatheredLimestoneTex.roughnessMap : undefined,
      bumpScale: 0.06,
      color: 0xb8b0a0,
      roughness: 0.88,
      metalness: 0.04,
    }),
    stoneDark: new THREE.MeshStandardMaterial({
      map: weatheredLimestoneTex ? weatheredLimestoneTex.map : undefined,
      bumpMap: weatheredLimestoneTex ? weatheredLimestoneTex.bumpMap : undefined,
      roughnessMap: weatheredLimestoneTex ? weatheredLimestoneTex.roughnessMap : undefined,
      bumpScale: 0.07,
      color: 0x6c665d,
      roughness: 0.94,
      metalness: 0.05,
    }),
    limestone: new THREE.MeshStandardMaterial({
      map: weatheredLimestoneTex ? weatheredLimestoneTex.map : undefined,
      bumpMap: weatheredLimestoneTex ? weatheredLimestoneTex.bumpMap : undefined,
      roughnessMap: weatheredLimestoneTex ? weatheredLimestoneTex.roughnessMap : undefined,
      bumpScale: 0.055,
      color: 0xd7d0c3,
      roughness: 0.86,
      metalness: 0.04,
    }),
    llenrocStone: new THREE.MeshStandardMaterial({
      map: llenrocTex ? llenrocTex.map : undefined,
      bumpMap: llenrocTex ? llenrocTex.bumpMap : undefined,
      roughnessMap: llenrocTex ? llenrocTex.roughnessMap : undefined,
      bumpScale: 0.09,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.04,
    }),
    concrete: new THREE.MeshStandardMaterial({
      map: boardConcreteTex ? boardConcreteTex.map : undefined,
      bumpMap: boardConcreteTex ? boardConcreteTex.bumpMap : undefined,
      roughnessMap: boardConcreteTex ? boardConcreteTex.roughnessMap : undefined,
      bumpScale: 0.06,
      color: 0xc2bdb3,
      roughness: 0.9,
      metalness: 0.04,
    }),
    brickRed: new THREE.MeshStandardMaterial({
      map: victorianBrickTex ? victorianBrickTex.map : undefined,
      bumpMap: victorianBrickTex ? victorianBrickTex.bumpMap : undefined,
      roughnessMap: victorianBrickTex ? victorianBrickTex.roughnessMap : undefined,
      bumpScale: 0.07,
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.04,
    }),
    brickDark: new THREE.MeshStandardMaterial({ color: 0x3b2a27, roughness: 0.86 }),
    usFlag: new THREE.MeshStandardMaterial({
      map: makeUSFlagTexture() || undefined,
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.02,
    }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: 0xfff0c4,
      emissive: 0xffb84d,
      emissiveIntensity: 0.6,
      roughness: 0.2,
      metalness: 0.05,
    }),
    roofTerracotta: new THREE.MeshStandardMaterial({
      color: 0x9c2820,
      bumpMap: terracottaTex ? terracottaTex.bumpMap : undefined,
      roughnessMap: terracottaTex ? terracottaTex.roughnessMap : undefined,
      bumpScale: 0.07,
      roughness: 0.82,
      metalness: 0.08,
    }),
    roofSlate: new THREE.MeshStandardMaterial({
      color: 0x2f353f,
      bumpMap: slateRoofBump || undefined,
      bumpScale: 0.05,
      roughness: 0.76,
      metalness: 0.14,
    }),
    roofFlash: new THREE.MeshStandardMaterial({ color: 0x252930, roughness: 0.46, metalness: 0.52 }),
    stoneAO: new THREE.MeshStandardMaterial({ color: 0x4b4740, roughness: 0.94, metalness: 0.04 }),
    darkBronze: new THREE.MeshStandardMaterial({
      map: darkBronzeTex ? darkBronzeTex.map : undefined,
      bumpMap: darkBronzeTex ? darkBronzeTex.bumpMap : undefined,
      roughnessMap: darkBronzeTex ? darkBronzeTex.roughnessMap : undefined,
      bumpScale: 0.03,
      color: 0xffffff,
      roughness: 0.52,
      metalness: 0.58,
      envMapIntensity: 1.25,
    }),
    benchWood: new THREE.MeshStandardMaterial({
      color: 0x7a5233,
      bumpMap: woodGrainTex ? woodGrainTex.bumpMap : undefined,
      roughnessMap: woodGrainTex ? woodGrainTex.roughnessMap : undefined,
      bumpScale: 0.04,
      roughness: 0.86,
      metalness: 0.04,
    }),
    copperPatina: new THREE.MeshStandardMaterial({
      map: copperPatinaTex ? copperPatinaTex.map : undefined,
      bumpMap: copperPatinaTex ? copperPatinaTex.bumpMap : undefined,
      roughnessMap: copperPatinaTex ? copperPatinaTex.roughnessMap : undefined,
      bumpScale: 0.04,
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.38,
    }),
    bronze: new THREE.MeshStandardMaterial({
      map: bronzeTex ? bronzeTex.map : undefined,
      bumpMap: bronzeTex ? bronzeTex.bumpMap : undefined,
      roughnessMap: bronzeTex ? bronzeTex.roughnessMap : undefined,
      bumpScale: 0.035,
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.72,
      envMapIntensity: 1.32,
    }),
    statueBronze: new THREE.MeshStandardMaterial({
      map: statueBronzeTex ? statueBronzeTex.map : undefined,
      bumpMap: statueBronzeTex ? statueBronzeTex.bumpMap : undefined,
      roughnessMap: statueBronzeTex ? statueBronzeTex.roughnessMap : undefined,
      bumpScale: 0.04,
      color: 0xffffff,
      roughness: 0.56,
      metalness: 0.56,
      envMapIntensity: 1.35,
    }),
    polishedBronze: new THREE.MeshStandardMaterial({
      bumpMap: statueBronzeTex ? statueBronzeTex.bumpMap : undefined,
      roughnessMap: statueBronzeTex ? statueBronzeTex.roughnessMap : undefined,
      bumpScale: 0.018,
      color: 0xba8d4c,
      roughness: 0.30,
      metalness: 0.82,
      envMapIntensity: 1.38,
    }),
    bellBronze: new THREE.MeshStandardMaterial({
      map: bellBronzeTex ? bellBronzeTex.map : undefined,
      bumpMap: bellBronzeTex ? bellBronzeTex.bumpMap : undefined,
      roughnessMap: bellBronzeTex ? bellBronzeTex.roughnessMap : undefined,
      bumpScale: 0.03,
      color: 0xffffff,
      roughness: 0.44,
      metalness: 0.72,
      envMapIntensity: 1.38,
    }),
    granite: new THREE.MeshStandardMaterial({
      map: weatheredLimestoneTex ? weatheredLimestoneTex.map : undefined,
      bumpMap: weatheredLimestoneTex ? weatheredLimestoneTex.bumpMap : undefined,
      roughnessMap: weatheredLimestoneTex ? weatheredLimestoneTex.roughnessMap : undefined,
      bumpScale: 0.06,
      color: 0x7e7a73,
      roughness: 0.88,
      metalness: 0.05,
    }),
    glassDark: new THREE.MeshStandardMaterial({
      map: makeArchGlassTexture('#6085a8', '#2a4056', '#c8c3b6', 3, 2),
      roughness: 0.16,
      metalness: 0.42,
      envMapIntensity: 1.25,
    }),
    woodBark: new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92, metalness: 0.02 }),
    foliageMain: new THREE.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.85, metalness: 0.02 }),
    foliageAccent: new THREE.MeshStandardMaterial({ color: 0x3f824a, roughness: 0.85, metalness: 0.02 }),
    dragonGreen: new THREE.MeshStandardMaterial({ color: 0x169c52, roughness: 0.52, metalness: 0.08 }),
    dragonGreenDark: new THREE.MeshStandardMaterial({ color: 0x0d6b38, roughness: 0.6, metalness: 0.08 }),
    dragonGold: new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0xff9900,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.4,
    }),
    warmWindow: new THREE.MeshStandardMaterial({
      color: 0xffd996,
      emissive: 0xffa63b,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.1,
    }),
    amberBay: new THREE.MeshStandardMaterial({
      color: 0xffc466,
      emissive: 0xff911e,
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.1,
    }),
    stainedGlass: new THREE.MeshStandardMaterial({
      map: stainedLancetTex ? stainedLancetTex.map : undefined,
      bumpMap: stainedLancetTex ? stainedLancetTex.bumpMap : undefined,
      roughnessMap: stainedLancetTex ? stainedLancetTex.roughnessMap : undefined,
      bumpScale: 0.05,
      color: stainedLancetTex ? 0xffffff : 0x8a4f6a,
      emissive: 0xffc278,
      emissiveMap: stainedLancetTex ? stainedLancetTex.map : undefined,
      emissiveIntensity: 0.35,
      roughness: 0.85,
      metalness: 0.14,
    }),
    footprintWhite: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.12,
      roughness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  };

  mats.stainedGlass.userData.fitToPane = true;
  patchStoneWeather(mats.stoneBuff, 'stoneBuff');
  patchStoneWeather(mats.stoneTrim, 'stoneTrim');
  patchStoneWeather(mats.stoneDark, 'stoneDark');
  patchStoneWeather(mats.limestone, 'limestone');
  patchStoneWeather(mats.llenrocStone, 'llenrocStone');
  patchStoneWeather(mats.concrete, 'concrete');
  patchStoneWeather(mats.brickRed, 'brickRed');
  patchStoneWeather(mats.granite, 'granite');
  patchStoneWeather(mats.roofSlate, 'roofSlate');
  patchStoneWeather(mats.roofTerracotta, 'roofTerracotta');
  patchBronzePatinaShader(mats.statueBronze, { key: 'statue', patinaStrength: 0.48, burnishStrength: 0.22 });
  patchBronzePatinaShader(mats.bronze, { key: 'bronze', patinaStrength: 0.36, burnishStrength: 0.20 });
  patchBronzePatinaShader(mats.bellBronze, { key: 'bell', patinaStrength: 0.24, burnishStrength: 0.24 });
  patchBronzePatinaShader(mats.darkBronze, { key: 'dark', patinaStrength: 0.18, burnishStrength: 0.12 });
  patchBronzePatinaShader(mats.polishedBronze, { key: 'polished', patinaStrength: 0.10, burnishStrength: 0.24 });
  patchHeroWindowShader(mats.glassDark, {
    variant: 'dark',
    roomTint: 'vec3(0.95, 0.76, 0.48)',
    baseGlow: 0.05,
    nightBoost: 0.48,
    reflStrength: 0.62,
  });
  patchHeroWindowShader(mats.warmWindow, {
    variant: 'warm',
    roomTint: 'vec3(1.0, 0.78, 0.42)',
    baseGlow: 0.16,
    nightBoost: 0.75,
    reflStrength: 0.44,
  });
  patchHeroWindowShader(mats.amberBay, {
    variant: 'amber',
    roomTint: 'vec3(1.0, 0.68, 0.30)',
    baseGlow: 0.24,
    nightBoost: 0.88,
    reflStrength: 0.38,
  });

  nightEmissiveMats.push(
    { mat: mats.warmWindow, day: 0.12, sunset: 0.62, night: 0.96 },
    { mat: mats.amberBay, day: 0.18, sunset: 0.68, night: 0.98 },
    { mat: mats.stainedGlass, day: 0.18, sunset: 0.78, night: 1.18 },
    { mat: mats.footprintWhite, day: 0.08, sunset: 0.22, night: 0.42 },
    { mat: mats.lampGlow, day: 0.18, sunset: 0.95, night: 1.38 }
  );

  const belfryGlowSpriteTex = makeGlowSpriteTexture(
    'rgba(255,232,178,1)',
    'rgba(255,180,90,0.42)',
    'rgba(255,140,40,0)'
  );
  const belfryGlowSpriteMat = new THREE.SpriteMaterial({
    map: belfryGlowSpriteTex || undefined,
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: true,
  });

  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf7a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  softenHalo(warmHaloMat);
  const amberHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff9c33,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  softenHalo(amberHaloMat);
  const stainedGlassHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffa652,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  softenHalo(stainedGlassHaloMat);
  const stainedSpillMat = new THREE.MeshBasicMaterial({
    map: makeStainedSpillTexture() || undefined,
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  });
  activeWarmHaloMat = warmHaloMat;

  // =========================================================================
  // 1. McGRAW TOWER (x = -36.35, z = 47.79, height ~52.5m, spire tip +53.0m)
  // =========================================================================
  const mcgrawClockHands = [];
  const chimesBells = [];
  {
    const x = -36.35;
    const z = 47.79;
    const y = ctx.getHeight(x, z);
    const tower = new THREE.Group();
    tower.name = 'McGrawTower';
    tower.position.set(x, y, z);

    // Sunk foundation plinth (-4m below terrain for Libe Slope) + recessed contact-shadow AO collars
    addBox(tower, 9.6, 6.2, 9.6, mats.stoneDark, 0, -0.9, 0);
    addBox(tower, 9.1, 0.28, 9.1, mats.stoneAO, 0, 2.12, 0);
    addBox(tower, 8.8, 1.0, 8.8, mats.stoneTrim, 0, 2.5, 0);
    addBox(tower, 7.82, 0.36, 7.82, mats.stoneAO, 0, 3.16, 0);
    // Subtle dusk-responsive warm limestone uplight accent strips tucked into recessed AO collar (0 PointLights)
    const towerUplightMat = new THREE.MeshStandardMaterial({
      color: 0xffd79a,
      emissive: 0xffa947,
      emissiveIntensity: 0.04,
      roughness: 0.35,
      metalness: 0.12,
    });
    nightEmissiveMats.push({ mat: towerUplightMat, day: 0.02, sunset: 0.62, night: 1.05 });
    for (const side of [-1, 1]) {
      addBox(tower, 6.4, 0.06, 0.12, towerUplightMat, 0, 3.37, side * 3.88, false, false);
      addBox(tower, 0.12, 0.06, 6.4, towerUplightMat, side * 3.88, 3.37, 0, false, false);
    }

    // Main Romanesque stone shaft (y + 2.5m to y + 34m) with size-consistent ashlar UVs
    addScaledBox(tower, 7.6, 31.5, 7.6, mats.stoneBuff, 0, 18.25, 0, 2.4);

    // Stepped corner buttresses + instanced alternating corner quoins
    const buttressOffsets = [
      [-3.9, -3.9],
      [3.9, -3.9],
      [-3.9, 3.9],
      [3.9, 3.9],
    ];
    for (const [bx, bz] of buttressOffsets) {
      addScaledBox(tower, 1.35, 14.0, 1.35, mats.stoneBuff, bx, 9.0, bz, 2.4);
      addScaledBox(tower, 1.05, 22.0, 1.05, mats.stoneBuff, bx * 0.96, 22.0, bz * 0.96, 2.4);
    }
    const quoinYs = [];
    for (let qy = 4.2; qy <= 32.8; qy += 1.4) quoinYs.push(qy);
    const quoinInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.56, 0.62), mats.stoneTrim, quoinYs.length * 4);
    const qDummy = new THREE.Object3D();
    let qIdx = 0;
    for (const [bx, bz] of buttressOffsets) {
      for (let qi = 0; qi < quoinYs.length; qi++) {
        const qy = quoinYs[qi];
        const s = qi % 2 === 0 ? 1.15 : 0.85;
        const inset = qy > 16.0 ? 0.96 : 1.0;
        qDummy.position.set(bx * inset + (bx > 0 ? 0.28 : -0.28), qy, bz * inset + (bz > 0 ? 0.28 : -0.28));
        qDummy.scale.set(s, 1, qi % 2 === 0 ? 0.85 : 1.15);
        qDummy.updateMatrix();
        quoinInst.setMatrixAt(qIdx++, qDummy.matrix);
      }
    }
    quoinInst.instanceMatrix.needsUpdate = true;
    enableShadows(quoinInst, true, true);
    tower.add(quoinInst);

    // Horizontal stone stringcourses, cornice & undercut drip edges
    const dripGeo = new THREE.BoxGeometry(8.08, 0.14, 8.08);
    for (const sy of [11.0, 22.0, 33.6, 39.8]) {
      addScaledBox(tower, 8.3, 0.55, 8.3, mats.stoneTrim, 0, sy, 0, 2.4);
      addShared(tower, dripGeo, mats.stoneAO, 0, sy - 0.34, 0, false, true);
    }

    // Narrow Romanesque arched slit windows along the shaft (true round arches, no square cutouts)
    const towerSlitFaces = [
      { x: 0, z: 3.84, rotY: 0 },
      { x: 0, z: -3.84, rotY: Math.PI },
      { x: 3.84, z: 0, rotY: Math.PI / 2 },
      { x: -3.84, z: 0, rotY: -Math.PI / 2 },
    ];
    for (const wy of [9.0, 16.5, 24.5, 29.5]) {
      for (const tf of towerSlitFaces) {
        addArchedWindow(tower, {
          x: tf.x,
          y: wy,
          z: tf.z,
          rotY: tf.rotY,
          w: 0.78,
          h: 2.65,
          style: 'round',
          glassMat: mats.warmWindow,
          frameMat: mats.stoneTrim,
          mullionMat: mats.darkBronze,
          framePad: 0.16,
          frameDepth: 0.14,
        });
      }
    }

    // Upper clock level (34m - 40m)
    addScaledBox(tower, 7.8, 6.0, 7.8, mats.stoneBuff, 0, 37.0, 0, 2.4);

    const clockTex = makeClockFaceTexture(ctx);
    const clockMat = new THREE.MeshStandardMaterial({
      map: clockTex || undefined,
      color: 0xffffff,
      emissive: 0xfaf2de,
      emissiveMap: clockTex || undefined,
      emissiveIntensity: 0.14,
      roughness: 0.32,
    });
    mcgrawClockMat = clockMat;
    nightEmissiveMats.push({ mat: clockMat, day: 0.14, sunset: 0.78, night: 1.18 });

    // Sculpted tapering spade-tip clock hands with rear counterweights (shared geometries)
    const makeSpadeHandGeo = (tailLen, shaftLen, spadeMidY, tipY, baseW, shaftW, spadeW) => {
      const s = new THREE.Shape();
      s.moveTo(-baseW * 0.7, -tailLen);
      s.lineTo(baseW * 0.7, -tailLen);
      s.lineTo(baseW, 0);
      s.lineTo(shaftW, shaftLen);
      s.lineTo(spadeW, spadeMidY);
      s.lineTo(0, tipY);
      s.lineTo(-spadeW, spadeMidY);
      s.lineTo(-shaftW, shaftLen);
      s.lineTo(-baseW, 0);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.055, bevelEnabled: false });
      geo.translate(0, 0, -0.0275);
      return geo;
    };
    const hourHandGeo = makeSpadeHandGeo(0.36, 0.88, 1.08, 1.42, 0.095, 0.052, 0.145);
    const minHandGeo = makeSpadeHandGeo(0.44, 1.46, 1.68, 2.02, 0.072, 0.036, 0.105);
    const bossGeo = new THREE.CylinderGeometry(0.15, 0.19, 0.14, 12);
    bossGeo.rotateX(Math.PI / 2);
    const bossCollarGeo = new THREE.TorusGeometry(0.205, 0.032, 8, 24);
    const handPivotWasherGeo = new THREE.CylinderGeometry(0.125, 0.14, 0.035, 12);
    handPivotWasherGeo.rotateX(Math.PI / 2);

    const clockFaces = [
      { pos: [0, 37.0, 3.98], rotY: 0 },
      { pos: [0, 37.0, -3.98], rotY: Math.PI },
      { pos: [3.98, 37.0, 0], rotY: Math.PI / 2 },
      { pos: [-3.98, 37.0, 0], rotY: -Math.PI / 2 },
    ];
    const clockGeo = new THREE.CircleGeometry(2.35, 32);
    const clockRingGeo = new THREE.TorusGeometry(2.42, 0.16, 8, 32);
    const clockBezelGeo = new THREE.TorusGeometry(2.32, 0.065, 8, 32);
    const clockKeystoneGeo = new THREE.BoxGeometry(0.46, 0.56, 0.24);
    const hoodArc = new THREE.Shape();
    hoodArc.absarc(0, 0, 2.7, Math.PI * 0.06, Math.PI * 0.94, false);
    hoodArc.absarc(0, 0, 2.6, Math.PI * 0.94, Math.PI * 0.06, true);
    hoodArc.closePath();
    const clockHoodGeo = new THREE.ExtrudeGeometry(hoodArc, { depth: 0.34, bevelEnabled: false, curveSegments: 28 });
    const clockHoodRingGeo = new THREE.TorusGeometry(2.62, 0.055, 6, 40);
    for (const cf of clockFaces) {
      const faceGroup = new THREE.Group();
      faceGroup.position.set(cf.pos[0], cf.pos[1], cf.pos[2]);
      faceGroup.rotation.y = cf.rotY;

      const dial = new THREE.Mesh(clockGeo, clockMat);
      faceGroup.add(dial);
      const innerBezel = new THREE.Mesh(clockBezelGeo, mats.darkBronze);
      innerBezel.position.z = 0.03;
      faceGroup.add(innerBezel);
      const surround = new THREE.Mesh(clockRingGeo, mats.stoneTrim);
      surround.position.z = -0.02;
      faceGroup.add(surround);
      // 4 cardinal carved limestone keystones around each clock surround
      for (let ki = 0; ki < 4; ki++) {
        const ka = (ki / 4) * Math.PI * 2;
        const ks = new THREE.Mesh(clockKeystoneGeo, mats.limestone);
        ks.position.set(Math.sin(ka) * 2.48, Math.cos(ka) * 2.48, 0.02);
        ks.rotation.z = -ka;
        enableShadows(ks, true, false);
        faceGroup.add(ks);
      }
      // Projecting dark-bronze weather hood over the upper half of the dial, clear of the hands
      const hood = new THREE.Mesh(clockHoodGeo, mats.darkBronze);
      hood.position.z = 0.02;
      enableShadows(hood, true, false);
      faceGroup.add(hood);
      const hoodRing = new THREE.Mesh(clockHoodRingGeo, mats.darkBronze);
      hoodRing.position.z = 0.05;
      faceGroup.add(hoodRing);
      // Flattened additive backlit milk-glass glow halo + compact radial glow sprite (0 PointLights)
      addHaloSphere(faceGroup, 2.75, warmHaloMat, 0, 0, 0.06, 1, 1, 0.28, 12, 8);
      const clockSprite = new THREE.Sprite(belfryGlowSpriteMat);
      clockSprite.position.set(0, 0, 0.18);
      clockSprite.scale.set(4.6, 4.6, 1);
      faceGroup.add(clockSprite);

      // Animated sculpted 3D spade hour & minute hands (explicitly dynamic so static batching never freezes them)
      const hourPivot = new THREE.Group();
      hourPivot.position.z = 0.075;
      hourPivot.userData.dynamic = true;
      const hourHand = new THREE.Mesh(hourHandGeo, mats.jetBlack);
      hourHand.userData.dynamic = true;
      hourPivot.add(hourHand);
      const hourWasher = new THREE.Mesh(handPivotWasherGeo, mats.polishedBronze);
      hourWasher.position.z = 0.022;
      hourWasher.userData.dynamic = true;
      hourPivot.add(hourWasher);
      faceGroup.add(hourPivot);

      const minPivot = new THREE.Group();
      minPivot.position.z = 0.125;
      minPivot.userData.dynamic = true;
      const minHand = new THREE.Mesh(minHandGeo, mats.jetBlack);
      minHand.userData.dynamic = true;
      minPivot.add(minHand);
      const minWasher = new THREE.Mesh(handPivotWasherGeo, mats.polishedBronze);
      minWasher.position.z = 0.022;
      minWasher.userData.dynamic = true;
      minPivot.add(minWasher);
      faceGroup.add(minPivot);

      // Raised bronze center boss + thin brass center collar ring
      const boss = new THREE.Mesh(bossGeo, mats.bronze);
      boss.position.z = 0.14;
      faceGroup.add(boss);
      const bossCollar = new THREE.Mesh(bossCollarGeo, mats.polishedBronze);
      bossCollar.position.z = 0.175;
      faceGroup.add(bossCollar);

      mcgrawClockHands.push({ hourPivot, minPivot });
      tower.add(faceGroup);
    }

    // Slim Romanesque colonnettes on the four clock-stage corners, between the 33.6m & 39.8m stringcourses
    const colBaseGeo = new THREE.CylinderGeometry(0.22, 0.3, 0.26, 10);
    const colShaftGeo = new THREE.CylinderGeometry(0.17, 0.19, 4.9, 10);
    const colCapGeo = new THREE.CylinderGeometry(0.33, 0.19, 0.34, 10);
    for (const cx of [-3.98, 3.98]) {
      for (const cz of [-3.98, 3.98]) {
        addShared(tower, colBaseGeo, mats.limestone, cx, 34.0, cz);
        addShared(tower, colShaftGeo, mats.stoneTrim, cx, 36.56, cz);
        addShared(tower, colCapGeo, mats.limestone, cx, 39.16, cz);
        addBox(tower, 0.66, 0.2, 0.66, mats.limestone, cx, 39.43, cz);
      }
    }

    // Open arched belfry (40m - 45m)
    const belfryBaseY = 40.0;
    addBox(tower, 6.7, 0.1, 6.7, mats.stoneDark, 0, belfryBaseY + 0.08, 0, false, true);
    // Stone balustrade
    addBox(tower, 7.6, 0.9, 0.45, mats.stoneTrim, 0, belfryBaseY + 0.45, 3.55);
    addBox(tower, 7.6, 0.9, 0.45, mats.stoneTrim, 0, belfryBaseY + 0.45, -3.55);
    addBox(tower, 0.45, 0.9, 6.65, mats.stoneTrim, 3.55, belfryBaseY + 0.45, 0);
    addBox(tower, 0.45, 0.9, 6.65, mats.stoneTrim, -3.55, belfryBaseY + 0.45, 0);
    // Recessed blind arches between limestone pilaster strips, under a projecting coping between the corner piers
    const blindArchGeo = new THREE.ShapeGeometry(makeArchShape(0.42, 0.62, 'round').shape, 8);
    const blindPierGeo = new THREE.BoxGeometry(0.13, 0.7, 0.07);
    for (let f = 0; f < 4; f++) {
      const side = new THREE.Group();
      side.rotation.y = (f * Math.PI) / 2;
      addBox(side, 4.84, 0.15, 0.68, mats.limestone, 0, belfryBaseY + 0.96, 3.56);
      addBox(side, 4.84, 0.08, 0.1, mats.limestone, 0, belfryBaseY + 0.82, 3.8, false, true);
      for (let i = 0; i < 8; i++) {
        addShared(side, blindArchGeo, mats.stoneAO, (i - 3.5) * 0.59, belfryBaseY + 0.44, 3.785, false, true);
      }
      for (let i = 0; i <= 8; i++) {
        addShared(side, blindPierGeo, mats.limestone, (i - 4) * 0.59, belfryBaseY + 0.43, 3.8, false, true);
      }
      tower.add(side);
    }

    // 4 open corner piers & upper arch lintels
    for (const [px, pz] of [
      [-3.1, -3.1],
      [3.1, -3.1],
      [-3.1, 3.1],
      [3.1, 3.1],
    ]) {
      addBox(tower, 1.35, 5.1, 1.35, mats.stoneBuff, px, belfryBaseY + 2.55, pz);
    }
    // Central slender mullions & Romanesque stone arch spandrels on each belfry opening
    const cushionCapGeo = makeSquareFrustumGeo(0.66, 0.4, 0.36);
    for (const [mx, mz] of [
      [0, 3.25],
      [0, -3.25],
      [3.25, 0],
      [-3.25, 0],
    ]) {
      addCyl(tower, 0.22, 0.25, 4.4, 8, mats.stoneTrim, mx, belfryBaseY + 2.4, mz);
      // Capitals & upper Romanesque arch lintel beam
      addBox(tower, 0.62, 0.28, 0.62, mats.stoneTrim, mx, belfryBaseY + 4.45, mz);
      // Abacus plinth, base roll & carved cushion capital at the arch springline
      addBox(tower, 0.68, 0.3, 0.68, mats.limestone, mx, belfryBaseY + 1.14, mz);
      addCyl(tower, 0.27, 0.34, 0.16, 10, mats.limestone, mx, belfryBaseY + 1.36, mz);
      addCyl(tower, 0.25, 0.25, 0.07, 10, mats.limestone, mx, belfryBaseY + 2.98, mz, false, true);
      addShared(tower, cushionCapGeo, mats.limestone, mx, belfryBaseY + 3.18, mz);
      addBox(tower, 0.72, 0.13, 0.72, mats.limestone, mx, belfryBaseY + 3.42, mz);
    }
    // Romanesque twin semicircular stone voussoir arches on all 4 belfry faces
    const belfryArchGeo = new THREE.TorusGeometry(1.18, 0.2, 8, 14, Math.PI);
    const belfryFaceSpecs = [
      { pos: [0, 3.25], rotY: 0 },
      { pos: [0, -3.25], rotY: Math.PI },
      { pos: [3.25, 0], rotY: Math.PI / 2 },
      { pos: [-3.25, 0], rotY: -Math.PI / 2 },
    ];
    for (const bf of belfryFaceSpecs) {
      const ag = new THREE.Group();
      ag.position.set(bf.pos[0], belfryBaseY + 3.45, bf.pos[1]);
      ag.rotation.y = bf.rotY;
      for (const sx of [-1.25, 1.25]) {
        const arch = new THREE.Mesh(belfryArchGeo, mats.stoneTrim);
        arch.position.set(sx, 0, 0);
        ag.add(arch);
      }
      tower.add(ag);
    }
    addBox(tower, 5.2, 0.55, 0.6, mats.stoneBuff, 0, belfryBaseY + 4.82, 3.25);
    addBox(tower, 5.2, 0.55, 0.6, mats.stoneBuff, 0, belfryBaseY + 4.82, -3.25);
    addBox(tower, 0.6, 0.55, 5.2, mats.stoneBuff, 3.25, belfryBaseY + 4.82, 0);
    addBox(tower, 0.6, 0.55, 5.2, mats.stoneBuff, -3.25, belfryBaseY + 4.82, 0);
    // Belfry upper cornice ring & carved stone corbel brackets at y = 44.65
    for (let ci = -3; ci <= 3; ci++) {
      const cOff = ci * 1.05;
      addBox(tower, 0.30, 0.40, 0.36, mats.stoneTrim, cOff, 44.65, 3.92, false, false);
      addBox(tower, 0.30, 0.40, 0.36, mats.stoneTrim, cOff, 44.65, -3.92, false, false);
      addBox(tower, 0.36, 0.40, 0.30, mats.stoneTrim, 3.92, 44.65, cOff, false, false);
      addBox(tower, 0.36, 0.40, 0.30, mats.stoneTrim, -3.92, 44.65, cOff, false, false);
    }
    addBox(tower, 8.0, 0.35, 8.0, mats.stoneBuff, 0, 44.85, 0);
    addBox(tower, 8.4, 0.75, 8.4, mats.stoneTrim, 0, 45.35, 0);

    // 21-bell Cornell Chimes on a weathered dark-oak timber two-tier bell frame inside the open belfry
    const FRAME = 2.1;
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x463120,
      bumpMap: woodGrainTex ? woodGrainTex.bumpMap : undefined,
      roughnessMap: woodGrainTex ? woodGrainTex.roughnessMap : undefined,
      bumpScale: 0.04,
      roughness: 0.84,
      metalness: 0.05,
    });
    for (const px of [-FRAME, FRAME]) {
      for (const pz of [-FRAME, FRAME]) {
        addBox(tower, 0.17, 4.5, 0.17, frameMat, px, 42.35, pz);
        addBox(tower, 0.42, 0.08, 0.42, frameMat, px, 40.17, pz, false, false);
      }
    }
    for (const s of [-1, 1]) {
      // Lower & upper perimeter cradle beams
      for (const by of [42.62, 44.3]) {
        addBox(tower, FRAME * 2, 0.18, 0.14, frameMat, 0, by, s * FRAME, false, false);
        addBox(tower, 0.14, 0.18, FRAME * 2, frameMat, s * FRAME, by, 0, false, false);
      }
      // Lower-tier transverse cradles carrying the bass bells
      addBox(tower, FRAME * 2, 0.18, 0.12, frameMat, 0, 42.62, s * 1.28, false, false);
      // Upper-tier rails carrying the treble rows
      addBox(tower, FRAME * 2, 0.14, 0.12, frameMat, 0, 44.24, s * 1.15, false, false);
      // Diagonal cross-braces on the two side bays
      addRod(tower, [s * FRAME, 40.3, -FRAME], [s * FRAME, 42.5, FRAME], 0.035, 0.035, 5, frameMat, false);
      addRod(tower, [s * FRAME, 40.3, FRAME], [s * FRAME, 42.5, -FRAME], 0.035, 0.035, 5, frameMat, false);
    }
    addBox(tower, FRAME * 2, 0.18, 0.12, frameMat, 0, 42.62, 0, false, false);

    // Shared unit bell (lip radius 1, height 1, mouth down): inner wall, sound-bow rim, curved waist, shoulder & crown loop
    const bellProfile = [
      [0, -0.1], [0.4, -0.14], [0.5, -0.5], [0.72, -0.84], [0.88, -0.985], [0.95, -1.0], [1.0, -0.97], [0.96, -0.9],
      [0.8, -0.77], [0.67, -0.6], [0.59, -0.4], [0.55, -0.2], [0.5, -0.08], [0.38, -0.01], [0, 0.02],
    ].map(([r, h]) => new THREE.Vector2(r, h));
    const crownLoopGeo = new THREE.TorusGeometry(0.17, 0.055, 6, 10);
    crownLoopGeo.scale(1, 0.65, 1);
    crownLoopGeo.translate(0, 0.11, 0);
    const bellGeo = mergeGeometries([new THREE.LatheGeometry(bellProfile, 20), crownLoopGeo]);
    const yokeGeo = mergeGeometries([
      new THREE.BoxGeometry(1.7, 0.18, 0.26).translate(0, 0.24, 0),
      new THREE.BoxGeometry(0.1, 0.3, 0.3).translate(-0.42, 0.1, 0),
      new THREE.BoxGeometry(0.1, 0.3, 0.3).translate(0.42, 0.1, 0),
    ]);
    const clapperGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.035, 0.05, 0.92, 6).translate(0, -0.46, 0),
      new THREE.SphereGeometry(0.15, 10, 8).translate(0, -0.97, 0),
    ]);

    // 5 swinging lower-tier bass bells
    const bellSpecs = [
      { x: 0, z: 0, r: 0.72, h: 1.15, phase: 0 },
      { x: -1.28, z: -1.28, r: 0.54, h: 0.88, phase: 1.2 },
      { x: 1.28, z: -1.28, r: 0.5, h: 0.82, phase: 2.4 },
      { x: -1.28, z: 1.28, r: 0.46, h: 0.76, phase: 3.5 },
      { x: 1.28, z: 1.28, r: 0.57, h: 0.92, phase: 4.7 },
    ];
    for (const b of bellSpecs) {
      const pivot = new THREE.Group();
      pivot.position.set(b.x, 42.32, b.z);
      pivot.userData.dynamic = true;
      const bellBody = new THREE.Mesh(bellGeo, mats.bellBronze);
      const yoke = new THREE.Mesh(yokeGeo, frameMat);
      const clapper = new THREE.Mesh(clapperGeo, frameMat);
      clapper.position.y = -b.h * 0.12;
      for (const part of [bellBody, yoke, clapper]) {
        part.scale.set(b.r, b.h, b.r);
        part.userData.dynamic = true;
        pivot.add(part);
      }
      enableShadows(bellBody, true, false);
      tower.add(pivot);
      chimesBells.push({ pivot, clapper, phase: b.phase });
    }

    // 16 fixed upper-tier treble bells: two rows of 8, stepping down in size as the pitch rises
    const trebleStemGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.2, 5);
    for (let i = 0; i < 16; i++) {
      const row = i < 8 ? -1 : 1;
      const col = i % 8;
      const r = 0.235 - i * 0.0065;
      const tx = (row < 0 ? col - 3.5 : 3.5 - col) * 0.52;
      const treble = addShared(tower, bellGeo, mats.bellBronze, tx, 44.02, row * 1.15, false, false);
      treble.scale.set(r, r * 1.62, r);
      addShared(tower, trebleStemGeo, frameMat, tx, 44.12, row * 1.15, false, false);
    }

    // Warm backlit ceiling that silhouettes the bells at dusk & night
    const belfryGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf2dcb2,
      emissive: 0xffb45a,
      emissiveIntensity: 0.08,
      roughness: 0.6,
      metalness: 0.02,
      userData: { keepPBR: true, noBake: true },
    });
    mcgrawBelfryGlowMat = belfryGlowMat;
    nightEmissiveMats.push({ mat: belfryGlowMat, day: 0.08, sunset: 0.72, night: 1.12 });
    addBox(tower, 5.3, 0.06, 5.3, belfryGlowMat, 0, 44.62, 0, false, false);

    // 4 slim recessed sill uplight strips tucked cleanly on the inner belfry parapet
    const belfryUplightMat = new THREE.MeshStandardMaterial({
      color: 0xffe0b2,
      emissive: 0xffae4a,
      emissiveIntensity: 0.06,
      roughness: 0.42,
      metalness: 0.05,
      userData: { keepPBR: true, noBake: true },
    });
    nightEmissiveMats.push({ mat: belfryUplightMat, day: 0.04, sunset: 0.58, night: 0.94 });
    addBox(tower, 4.6, 0.05, 0.12, belfryUplightMat, 0, belfryBaseY + 0.92, 3.12, false, false);
    addBox(tower, 4.6, 0.05, 0.12, belfryUplightMat, 0, belfryBaseY + 0.92, -3.12, false, false);
    addBox(tower, 0.12, 0.05, 4.6, belfryUplightMat, 3.12, belfryBaseY + 0.92, 0, false, false);
    addBox(tower, 0.12, 0.05, 4.6, belfryUplightMat, -3.12, belfryBaseY + 0.92, 0, false, false);

    // Steep historic chevron-ribbed lead-coated copper pyramid spire (2025 restored roof) rising to y + 54.4m
    const spireTex = makeChevronCopperSpireTextures();
    const mcgrawSpireMat = new THREE.MeshStandardMaterial({
      map: spireTex.map || undefined,
      bumpMap: spireTex.bumpMap || undefined,
      roughnessMap: spireTex.roughnessMap || undefined,
      bumpScale: 0.08,
      color: 0xffffff,
      roughness: 0.56,
      metalness: 0.42,
      envMapIntensity: 1.25,
    });
    const spire = new THREE.Mesh(new THREE.ConeGeometry(5.75, 8.8, 4), mcgrawSpireMat);
    spire.position.set(0, 45.7 + 8.8 / 2, 0);
    spire.rotation.y = Math.PI / 4;
    enableShadows(spire, true, true);
    tower.add(spire);

    // 4 carved stone belfry corner pinnacles crowning the cornice at y = 45.7
    const pinnacleCapGeo = new THREE.ConeGeometry(0.56, 1.65, 4);
    for (const [px, pz] of [
      [-3.55, -3.55],
      [3.55, -3.55],
      [-3.55, 3.55],
      [3.55, 3.55],
    ]) {
      addBox(tower, 0.92, 0.85, 0.92, mats.stoneTrim, px, 46.12, pz);
      addBox(tower, 0.96, 0.08, 0.96, mats.stoneAO, px, 46.52, pz, false, false);
      addBox(tower, 1.04, 0.18, 1.04, mats.limestone, px, 46.62, pz);
      const pinCap = new THREE.Mesh(pinnacleCapGeo, mats.stoneTrim);
      pinCap.position.set(px, 47.52, pz);
      pinCap.rotation.y = Math.PI / 4;
      enableShadows(pinCap, true, true);
      tower.add(pinCap);
      addCyl(tower, 0.04, 0.09, 0.34, 6, mats.darkBronze, px, 48.45, pz, false, false);
    }

    // 4 dark lead-coated copper hip-ridge roll strips along the diagonal seams of the pyramid spire
    const spireCornerR = 5.75 * Math.SQRT1_2;
    const spireApex = new THREE.Vector3(0, 54.5, 0);
    const upAxis = new THREE.Vector3(0, 1, 0);
    const hipLen = Math.hypot(spireCornerR * Math.SQRT2, 8.8);
    const hipRollGeo = new THREE.CylinderGeometry(0.08, 0.12, hipLen, 6);
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const basePt = new THREE.Vector3(sx * spireCornerR, 45.7, sz * spireCornerR);
      const dir = new THREE.Vector3().subVectors(spireApex, basePt).normalize();
      const hipRoll = new THREE.Mesh(hipRollGeo, mats.roofFlash);
      hipRoll.position.copy(basePt).add(spireApex).multiplyScalar(0.5);
      hipRoll.quaternion.setFromUnitVectors(upAxis, dir);
      enableShadows(hipRoll, true, false);
      tower.add(hipRoll);
    }

    // 4 signature Richardsonian Romanesque lucarne gablets at the spire base
    const gabletPositions = [
      { x: 0, z: 3.15, rotY: 0 },
      { x: 0, z: -3.15, rotY: Math.PI },
      { x: 3.15, z: 0, rotY: Math.PI / 2 },
      { x: -3.15, z: 0, rotY: -Math.PI / 2 },
    ];
    for (const gp of gabletPositions) {
      const gb = new THREE.Group();
      gb.position.set(gp.x, 45.7, gp.z);
      gb.rotation.y = gp.rotY;
      addBox(gb, 1.85, 1.5, 1.1, mats.stoneBuff, 0, 0.75, 0);
      addBox(gb, 0.7, 0.95, 0.2, mats.jetBlack, 0, 0.75, 0.52, false, false);
      const gbRoof = makeGableRoof(2.05, 1.35, 1.15, mcgrawSpireMat);
      gbRoof.position.set(0, 1.5, 0);
      gb.add(gbRoof);
      tower.add(gb);
    }

    // Finial tip & bronze weathervane rising cleanly above spire apex (45.7 + 8.8 = 54.5m -> tip 56.4m)
    addCyl(tower, 0.24, 0.36, 0.5, 8, mats.stoneTrim, 0, 54.45, 0);
    addCyl(tower, 0.04, 0.14, 1.75, 8, mats.darkBronze, 0, 55.5, 0);
    addBox(tower, 1.35, 0.06, 0.06, mats.darkBronze, 0, 55.65, 0, false, false);
    addBox(tower, 0.06, 0.06, 1.35, mats.darkBronze, 0, 55.65, 0, false, false);

    // Belfry additive dusk/night radial glow sprite around the backlit bell chamber (0 PointLights)
    const belfrySprite = new THREE.Sprite(belfryGlowSpriteMat);
    belfrySprite.position.set(0, 42.8, 0);
    belfrySprite.scale.set(9.5, 9.5, 1);
    tower.add(belfrySprite);

    group.add(tower);
    anchors.mcgrawSpire = new THREE.Vector3(x, y + 53.0, z);
  }

  // =========================================================================
  // 2. URIS LIBRARY & A.D. WHITE "HARRY POTTER LIBRARY" (x = -52.8, z = 24.9)
  // =========================================================================
  {
    const x = -52.8;
    const z = 24.9;
    const y = ctx.getHeight(x, z);
    const uris = new THREE.Group();
    uris.name = 'UrisLibrary';
    uris.position.set(x, y, z);

    // Deep sunk foundation (-4m) for Libe Slope edge + recessed plinth-to-wall contact-shadow collar
    addBox(uris, 20.0, 5.5, 30.0, mats.stoneDark, 0, -1.25, 0);
    addBox(uris, 18.22, 0.42, 28.22, mats.stoneAO, 0, 1.66, 0);

    // Main Romanesque stone hall (authentic slate-gray gabled roofs matched to Street View)
    addScaledBox(uris, 18.0, 10.5, 28.0, mats.stoneBuff, 0, 6.75, 0, 2.4);
    // Romanesque stone cornice, sill band, belt course & sloped buttress caps along side bays
    addScaledBox(uris, 18.6, 0.45, 28.6, mats.stoneTrim, 0, 2.2, 0, 2.4);
    addBox(uris, 18.5, 0.22, 28.5, mats.stoneTrim, 0, 5.15, 0, false, true);
    addScaledBox(uris, 18.7, 0.55, 28.7, mats.stoneTrim, 0, 11.95, 0, 2.4);
    const urisButGeo = new THREE.BoxGeometry(0.68, 9.4, 0.88);
    const urisCapGeo = new THREE.BoxGeometry(0.86, 0.24, 1.02);
    for (const side of [-1, 1]) {
      for (const bz of [-10.5, -3.5, 3.5, 10.5]) {
        if (side < 0 && Math.abs(bz) < 4.5) continue;
        addShared(uris, urisButGeo, mats.stoneBuff, side * 9.25, 6.7, bz, true, true);
        const bCap = addShared(uris, urisCapGeo, mats.stoneTrim, side * 9.28, 11.52, bz, true, true);
        bCap.rotation.z = -side * 0.42;
      }
    }
    const mainRoof = makeGableRoof(19.2, 27.9, 6.4, mats.roofSlate);
    mainRoof.position.set(0, 12.15, 0);
    uris.add(mainRoof);
    // Dark lead-copper ridge flashing beam along main gable crest
    addBox(uris, 0.32, 0.22, 28.4, mats.roofFlash, 0, 18.61, 0);

    // Authentic Richardsonian Romanesque coped masonry stone end-gables (North & South)
    addMasonryGable(uris, {
      span: 18.2,
      peak: 6.2,
      thickness: 0.32,
      x: 0,
      y: 12.15,
      z: -14.02,
      rotY: Math.PI,
      mat: mats.stoneBuff,
      copingMat: mats.stoneTrim,
      wallH: 10.5,
    });
    addMasonryGable(uris, {
      span: 18.2,
      peak: 6.2,
      thickness: 0.32,
      x: 0,
      y: 12.15,
      z: 14.02,
      rotY: 0,
      mat: mats.stoneBuff,
      copingMat: mats.stoneTrim,
      wallH: 10.5,
    });
    // Centered Romanesque arched gable window high on the North Arts Quad gable
    addArchedWindow(uris, {
      x: 0,
      y: 14.3,
      z: -14.18,
      rotY: Math.PI,
      w: 2.35,
      h: 2.75,
      style: 'round',
      glassMat: mats.warmWindow,
      frameMat: mats.stoneTrim,
      mullionMat: mats.darkBronze,
      framePad: 0.22,
      frameDepth: 0.16,
    });
    // 2 corbeled ashlar stone chimney stacks rising cleanly through the slate roof slopes
    for (const [cx, cz] of [
      [-5.2, -5.0],
      [5.2, 5.0],
    ]) {
      addBox(uris, 1.45, 5.2, 1.45, mats.stoneBuff, cx, 16.5, cz);
      addBox(uris, 1.72, 0.34, 1.72, mats.stoneTrim, cx, 18.85, cz);
      addBox(uris, 1.88, 0.28, 1.88, mats.stoneTrim, cx, 19.22, cz);
      addBox(uris, 0.45, 0.42, 0.45, mats.stoneDark, cx - 0.32, 19.55, cz, false, false);
      addBox(uris, 0.45, 0.42, 0.45, mats.stoneDark, cx + 0.32, 19.55, cz, false, false);
    }

    // Slate roof dormer windows on east & west roof slopes
    for (const dz of [-7.5, 0, 7.5]) {
      for (const side of [-1, 1]) {
        const dormer = new THREE.Group();
        dormer.position.set(side * 5.2, 13.8, dz);
        dormer.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        addBox(dormer, 2.1, 1.8, 1.8, mats.stoneBuff, 0, 0.9, 0);
        addBox(dormer, 1.1, 1.15, 0.2, mats.warmWindow, 0, 0.95, 0.88, false, false);
        const dRoof = makeGableRoof(2.3, 2.1, 1.15, mats.roofSlate);
        dRoof.position.set(0, 1.8, 0);
        dormer.add(dRoof);
        uris.add(dormer);
      }
    }

    // East-facing Richardsonian Romanesque main entrance porch with semicircular voussoir arch & stone steps
    const urisEastGround = ctx.getHeight(x + 10.5, z) - y;
    addBox(uris, 2.6, 5.4, 6.8, mats.stoneTrim, 9.8, urisEastGround + 2.7, 0);
    // The stair rises from the bluestone apron (terrain + 0.16) to a door sill 1.0m above the porch grade
    const urisApronLift = 0.16;
    const urisStairRun = 3.2;
    const urisStairFootX = 11.1 + urisStairRun;
    const urisStairBaseY = ctx.getHeight(x + urisStairFootX, z) - y + urisApronLift;
    const urisSillY = urisEastGround + 1.0;
    const urisSpringY = urisEastGround + 3.0;
    // Recessed double doors strictly below the arch springline + true semicircular fanlight inside voussoir arch
    addBox(uris, 0.45, 2.02, 3.3, mats.darkBronze, 10.95, urisSillY + 1.0, 0, false, false);
    addBox(uris, 0.3, 1.86, 2.75, mats.glassDark, 11.1, urisSillY + 0.99, 0, false, false);
    addBox(uris, 0.14, 1.92, 0.14, mats.darkBronze, 11.2, urisSillY + 0.99, 0, false, false);
    const urisFan = new THREE.Mesh(new THREE.CircleGeometry(1.62, 20, 0, Math.PI), mats.warmWindow);
    urisFan.position.set(11.14, urisSpringY, 0);
    urisFan.rotation.y = Math.PI / 2;
    uris.add(urisFan);
    for (const fa of [-1.05, -0.52, 0, 0.52, 1.05]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.56, 0.08), mats.darkBronze);
      spoke.position.set(11.18, urisSpringY + Math.cos(fa) * 0.78, Math.sin(fa) * 0.78);
      spoke.rotation.x = fa;
      uris.add(spoke);
    }
    addBox(uris, 0.2, 0.12, 3.26, mats.darkBronze, 11.18, urisSpringY, 0, false, false);
    // Two stepped orders of alternating sandstone voussoirs; the outer order stands back toward the wall
    const addVoussoirOrder = (radius, count, radial, depth, cx, matA, matB) => {
      const stone = new THREE.BoxGeometry(depth, radial, ((Math.PI * (radius - radial * 0.1)) / count) * 0.97);
      for (let i = 0; i < count; i++) {
        const a = ((i + 0.5) / count) * Math.PI;
        const v = addShared(uris, stone, i % 2 === 0 ? matA : matB, cx, urisSpringY + Math.sin(a) * radius, Math.cos(a) * radius);
        v.rotation.x = Math.PI / 2 - a;
      }
    };
    addVoussoirOrder(2.13, 17, 0.4, 0.34, 11.13, mats.stoneBuff, mats.limestone);
    addVoussoirOrder(1.76, 13, 0.32, 0.5, 11.2, mats.limestone, mats.stoneBuff);
    const urisHood = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.075, 6, 28, Math.PI), mats.stoneDark);
    urisHood.position.set(11.24, urisSpringY, 0);
    urisHood.rotation.y = Math.PI / 2;
    uris.add(urisHood);
    // Projecting carved limestone drip-edge hood-mould, crown keystone & springline label-stops (>= 0.08m proud)
    const urisDrip = new THREE.Mesh(new THREE.TorusGeometry(2.47, 0.065, 6, 24, Math.PI), mats.limestone);
    urisDrip.position.set(11.33, urisSpringY, 0);
    urisDrip.rotation.y = Math.PI / 2;
    uris.add(urisDrip);
    addBox(uris, 0.44, 0.62, 0.52, mats.limestone, 11.40, urisSpringY + 2.14, 0);
    addBox(uris, 0.50, 0.14, 0.60, mats.stoneTrim, 11.43, urisSpringY + 2.48, 0);
    for (const side of [-1, 1]) {
      addBox(uris, 0.34, 0.26, 0.32, mats.limestone, 11.34, urisSpringY - 0.06, side * 2.44);
    }
    // Clustered granite jamb shafts with moulded bases & carved cushion capitals carrying both arch orders
    const jambShaftGeo = new THREE.CylinderGeometry(0.13, 0.14, 1.42, 10);
    const jambBaseGeo = new THREE.CylinderGeometry(0.15, 0.22, 0.2, 10);
    const jambCapGeo = makeSquareFrustumGeo(0.42, 0.24, 0.26);
    for (const side of [-1, 1]) {
      addBox(uris, 0.52, 0.24, 1.0, mats.limestone, 11.26, urisSillY + 0.02, side * 1.98);
      for (const [jx, jz] of [[11.3, 1.77], [11.22, 2.16]]) {
        addShared(uris, jambBaseGeo, mats.limestone, jx, urisSillY + 0.22, side * jz);
        addShared(uris, jambShaftGeo, mats.granite, jx, urisSillY + 0.98, side * jz);
        addShared(uris, jambCapGeo, mats.limestone, jx, urisSillY + 1.78, side * jz);
      }
      addBox(uris, 0.56, 0.11, 0.98, mats.limestone, 11.24, urisSpringY - 0.05, side * 1.98);
    }
    // Carved limestone name tablet in the porch gable above the arch crown
    addBox(uris, 0.2, 0.92, 3.3, mats.stoneTrim, 11.27, urisEastGround + 5.92, 0);
    const urisLintel = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.76, 3.1),
      makeSignMaterial(ctx, 'URIS LIBRARY', '#d9d1c1', '#2f2a24', 512, 126)
    );
    urisLintel.position.set(11.35, urisEastGround + 5.92, 0);
    uris.add(urisLintel);
    const porchRoof = makeGableRoof(7.2, 3.0, 2.1, mats.roofSlate);
    porchRoof.rotation.y = Math.PI / 2;
    porchRoof.position.set(9.8, urisEastGround + 5.4, 0);
    uris.add(porchRoof);
    addBox(uris, 3.1, 0.18, 0.26, mats.roofFlash, 9.8, urisEastGround + 7.56, 0);
    addStepsWithRails(uris, mats.stoneTrim, mats.darkBronze, {
      x: 11.1,
      y: urisStairBaseY,
      z: 0,
      width: 6.4,
      run: urisStairRun,
      height: urisSillY - urisStairBaseY,
      steps: 5,
      facing: '+X',
    });
    // Stepped sandstone cheek-walls with overhanging granite coping & twin iron newel lanterns
    const cheekLen = urisStairRun / 3;
    for (const side of [-1, 1]) {
      const cz = side * 3.52;
      for (let i = 0; i < 3; i++) {
        const cx = 11.1 + cheekLen * (i + 0.5);
        const topY = urisSillY + 0.34 - i * 0.34;
        const baseY = urisEastGround - 0.9;
        addBox(uris, cheekLen + 0.02, topY - baseY, 0.6, i % 2 === 0 ? mats.stoneBuff : mats.stoneTrim, cx, (topY + baseY) / 2, cz);
        addBox(uris, cheekLen + 0.14, 0.12, 0.76, mats.granite, cx + 0.04, topY + 0.06, cz);
      }
      const nx = urisStairFootX - 0.42;
      const ny = urisSillY + 0.34 - 0.68 + 0.12;
      addCyl(uris, 0.13, 0.19, 0.16, 8, mats.darkBronze, nx, ny + 0.08, cz);
      addCyl(uris, 0.045, 0.065, 0.95, 8, mats.darkBronze, nx, ny + 0.62, cz);
      addCyl(uris, 0.2, 0.09, 0.1, 6, mats.darkBronze, nx, ny + 1.14, cz, false, false);
      addCyl(uris, 0.2, 0.15, 0.42, 6, mats.lampGlow, nx, ny + 1.4, cz, false, false);
      addCyl(uris, 0.03, 0.25, 0.24, 6, mats.darkBronze, nx, ny + 1.73, cz, false, false);
      addHaloSphere(uris, 0.62, warmHaloMat, nx, ny + 1.4, cz, 1, 1, 1, 10, 8);
    }

    // Terrain-conforming Ithaca bluestone threshold apron from under the stair foot toward Olin / Uris Plaza
    {
      const apronTex = makeBluestoneFlagstoneTexture(4, 3);
      const apronMat = new THREE.MeshStandardMaterial({
        map: apronTex ? apronTex.map : undefined,
        bumpMap: apronTex ? apronTex.bumpMap : undefined,
        bumpScale: 0.07,
        color: 0xf4f0ea,
        roughness: 0.86,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const ax0 = -39.8;
      const ax1 = -26.0;
      const halfW = 4.5;
      const apron = new THREE.Group();
      apron.position.set(-x, -y, -z);
      addShared(apron, makeDrapedPlaneGeo(ctx.getHeight, ax1 - ax0, halfW * 2, 14, 9, (ax0 + ax1) / 2, z, urisApronLift), apronMat, 0, 0, 0, false, true);
      for (const side of [-1, 1]) {
        addShared(apron, makeDrapedPlaneGeo(ctx.getHeight, ax1 - ax0, 0.34, 14, 1, (ax0 + ax1) / 2, z + side * (halfW - 0.1), urisApronLift + 0.02), mats.stoneTrim, 0, 0, 0, false, true);
      }
      addShared(apron, makeDrapedPlaneGeo(ctx.getHeight, 0.34, halfW * 2 + 0.14, 1, 9, ax1 - 0.1, z, urisApronLift + 0.025), mats.stoneTrim, 0, 0, 0, false, true);
      const lip = urisApronLift + 0.02;
      const edge = halfW + 0.07;
      const ex = ax1 + 0.07;
      addShared(apron, makeDrapedSkirtGeo(ctx.getHeight, ex, z - edge, ax0, z - edge, 14, lip), mats.stoneTrim, 0, 0, 0, false, true);
      addShared(apron, makeDrapedSkirtGeo(ctx.getHeight, ex, z + edge, ex, z - edge, 9, lip), mats.stoneTrim, 0, 0, 0, false, true);
      addShared(apron, makeDrapedSkirtGeo(ctx.getHeight, ax0, z + edge, ex, z + edge, 14, lip), mats.stoneTrim, 0, 0, 0, false, true);
      addShared(apron, makeDrapedSkirtGeo(ctx.getHeight, ax0, z - edge, ax0, z + edge, 9, lip), mats.stoneTrim, 0, 0, 0, false, true);
      uris.add(apron);
    }

    addCampusLamp(uris, mats.darkBronze, mats.lampGlow, 14.6, ctx.getHeight(x + 14.6, z - 5.1) - y, -5.1);
    addCampusLamp(uris, mats.darkBronze, mats.lampGlow, 14.6, ctx.getHeight(x + 14.6, z + 5.1) - y, 5.1);
    addCampusBench(uris, mats.benchWood, mats.darkBronze, 12.6, ctx.getHeight(x + 12.6, z - 6.0) - y, -6.0, -Math.PI / 2);
    addBikeRack(uris, mats.darkBronze, 12.4, ctx.getHeight(x + 12.4, z + 6.5) - y, 6.5, Math.PI / 2, 5);

    // Connecting wing linking Uris south-east toward McGraw Tower (-36.35, 47.79)
    addScaledBox(uris, 16.0, 8.8, 12.0, mats.stoneBuff, 9.5, 5.4, 14.5, 2.4);
    addBox(uris, 17.0, 5.0, 13.0, mats.stoneDark, 9.5, -1.5, 14.5);
    addBox(uris, 16.22, 0.38, 12.22, mats.stoneAO, 9.5, 1.16, 14.5);
    const wingRoof = makeGableRoof(13.2, 17.0, 4.6, mats.roofSlate);
    wingRoof.rotation.y = Math.PI / 2;
    wingRoof.position.set(9.5, 9.8, 14.5);
    uris.add(wingRoof);
    addBox(uris, 17.1, 0.22, 0.32, mats.roofFlash, 9.5, 14.46, 14.5);

    // Iconic curved Gunnar Birkerts (1982) Uris Cocktail Lounge built cleanly into Libe Slope hillside
    const cockCenterX = -10.5;
    const cockCenterZ = 14.5;
    const cockTerrainY = ctx.getHeight(x + cockCenterX - 5.5, z + cockCenterZ + 5.5) - y;
    const cocktail = new THREE.Group();
    cocktail.position.set(cockCenterX, cockTerrainY, cockCenterZ);
    // Sunk Llenroc stone retaining plinth following the curve
    const cockBase = new THREE.Mesh(
      new THREE.CylinderGeometry(8.6, 9.1, 3.2, 24, 1, false, Math.PI * 0.72, Math.PI * 1.18),
      mats.stoneDark
    );
    cockBase.position.y = -0.5;
    enableShadows(cockBase, true, true);
    cocktail.add(cockBase);
    // Panoramic curved mullioned study glass overlooking Libe Slope
    const cockGlassTex = makeArchGlassTexture('#6d92b5', '#2a4158', '#cfd6de', 8, 2);
    cockGlassTex.repeat.set(2, 1);
    const cockGlassMat = new THREE.MeshStandardMaterial({
      map: cockGlassTex,
      emissive: 0xffa845,
      emissiveIntensity: 0.12,
      roughness: 0.22,
      metalness: 0.38,
    });
    patchHeroWindowShader(cockGlassMat, { variant: 'cocktail', baseGlow: 0.08, nightBoost: 0.4, reflStrength: 0.56 });
    nightEmissiveMats.push({
      mat: cockGlassMat,
      day: 0.12,
      sunset: 0.66,
      night: 0.98,
      baseEmissive: new THREE.Color(0xffa845),
      duskEmissive: new THREE.Color(0xff8018),
    });
    const cockGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(8.15, 8.15, 2.75, 24, 1, false, Math.PI * 0.74, Math.PI * 1.14),
      cockGlassMat
    );
    cockGlass.position.y = 2.4;
    cocktail.add(cockGlass);
    // Vertical architectural mullions around the curved window band
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.74 + (i / 8) * Math.PI * 1.14;
      addBox(cocktail, 0.24, 2.85, 0.24, mats.darkBronze, Math.sin(a) * 8.22, 2.4, Math.cos(a) * 8.22, false, false);
    }
    // Crisp curved stone roof slab, dark-bronze fascia overhang & warm night-reactive soffit light strip
    const cockRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(8.85, 8.95, 0.7, 24, 1, false, Math.PI * 0.72, Math.PI * 1.18),
      mats.stoneTrim
    );
    cockRoof.position.y = 4.05;
    enableShadows(cockRoof, true, true);
    cocktail.add(cockRoof);
    const cockFascia = new THREE.Mesh(
      new THREE.CylinderGeometry(9.08, 9.1, 0.24, 24, 1, false, Math.PI * 0.72, Math.PI * 1.18),
      mats.darkBronze
    );
    cockFascia.position.y = 3.92;
    enableShadows(cockFascia, true, false);
    cocktail.add(cockFascia);
    const cockSoffitGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(8.56, 8.56, 0.08, 24, 1, false, Math.PI * 0.74, Math.PI * 1.14),
      mats.lampGlow
    );
    cockSoffitGlow.position.y = 3.68;
    cocktail.add(cockSoffitGlow);
    // Bluestone-toned rooftop terrace deck inlay, flush linear skylight strip & Libe Slope seating benches
    const cockTerraceDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(8.36, 8.36, 0.08, 24, 1, false, Math.PI * 0.73, Math.PI * 1.16),
      mats.granite
    );
    cockTerraceDeck.position.y = 4.44;
    enableShadows(cockTerraceDeck, false, true);
    cocktail.add(cockTerraceDeck);
    const skyGroup = new THREE.Group();
    skyGroup.position.set(-2.6, 4.52, 1.4);
    skyGroup.rotation.y = Math.PI * 0.22;
    addBox(skyGroup, 6.4, 0.14, 1.35, mats.darkBronze, 0, 0, 0, false, true);
    addBox(skyGroup, 6.0, 0.08, 0.98, mats.warmWindow, 0, 0.07, 0, false, false);
    for (let sm = -2.25; sm <= 2.25; sm += 1.5) {
      addBox(skyGroup, 0.09, 0.12, 1.05, mats.darkBronze, sm, 0.08, 0, false, false);
    }
    cocktail.add(skyGroup);
    for (const ba of [Math.PI * 1.04, Math.PI * 1.48]) {
      const bx = Math.sin(ba) * 6.55;
      const bz = Math.cos(ba) * 6.55;
      addCampusBench(cocktail, mats.benchWood, mats.darkBronze, bx, 4.48, bz, ba);
    }
    // 4 radial Llenroc stone retaining buttresses grounding the curved base 3m into Libe Slope
    for (let bi = 0; bi < 4; bi++) {
      const ba = Math.PI * 0.82 + (bi / 3) * Math.PI * 0.96;
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.92, 4.6, 1.55), mats.stoneDark);
      buttress.position.set(Math.sin(ba) * 8.95, -1.2, Math.cos(ba) * 8.95);
      buttress.rotation.y = ba;
      enableShadows(buttress, true, true);
      cocktail.add(buttress);
    }
    const railPts = [];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.74 + (i / 8) * Math.PI * 1.14;
      const rx = Math.sin(a) * 8.55;
      const rz = Math.cos(a) * 8.55;
      railPts.push([rx, rz]);
      addCyl(cocktail, 0.04, 0.04, 0.85, 6, mats.darkBronze, rx, 4.78, rz, false, false);
      // Cast-bronze base escutcheon collar at each terrace rail post
      addShared(cocktail, STEPS_RAIL_GEO.collar, mats.darkBronze, rx, 4.49, rz, false, true);
    }
    for (let i = 0; i < railPts.length - 1; i++) {
      const [x0, z0] = railPts[i];
      const [x1, z1] = railPts[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0) + 0.06;
      const segAng = Math.atan2(x1 - x0, z1 - z0);
      const mx = (x0 + x1) / 2;
      const mz = (z0 + z1) / 2;
      const bar = new THREE.Mesh(STEPS_RAIL_GEO.unitBox, mats.darkBronze);
      bar.scale.set(0.08, 0.07, segLen);
      bar.position.set(mx, 5.2, mz);
      bar.rotation.y = segAng;
      cocktail.add(bar);
      // Continuous chamfered limestone rim coping ring under the railing
      const rimPlinth = new THREE.Mesh(STEPS_RAIL_GEO.unitBox, mats.limestone);
      rimPlinth.scale.set(0.36, 0.10, segLen + 0.04);
      rimPlinth.position.set(mx, 4.38, mz);
      rimPlinth.rotation.y = segAng;
      enableShadows(rimPlinth, false, true);
      cocktail.add(rimPlinth);
      const rimCoping = new THREE.Mesh(STEPS_RAIL_GEO.unitBox, mats.stoneTrim);
      rimCoping.scale.set(0.46, 0.08, segLen + 0.08);
      rimCoping.position.set(mx, 4.45, mz);
      rimCoping.rotation.y = segAng;
      enableShadows(rimCoping, false, true);
      cocktail.add(rimCoping);
      addWroughtIronRail(cocktail, x0, z0, x1, z1, 4.48, 0.70, wroughtIronPickets, {
        skipTopBar: true,
        skipPosts: true,
        finial: false,
        spacing: 0.28,
      });
    }
    // Lake-facing Adirondack chairs between the benches and the railing
    for (const ca of [Math.PI * 1.18, Math.PI * 1.31, Math.PI * 1.64, Math.PI * 1.78]) {
      addAdirondackChair(cocktail, mats.benchWood, Math.sin(ca) * 7.2, 4.48, Math.cos(ca) * 7.2, ca);
    }
    uris.add(cocktail);

    // True Romanesque arched clerestory windows & stone pilasters on east & west facades
    for (let i = -2; i <= 2; i++) {
      const wz = i * 4.8;
      // East side
      addArchedWindow(uris, {
        x: 9.04,
        y: 8.0,
        z: wz,
        rotY: Math.PI / 2,
        w: 2.15,
        h: 4.9,
        style: 'round',
        glassMat: mats.warmWindow,
        frameMat: mats.stoneTrim,
        mullionMat: mats.darkBronze,
        framePad: 0.22,
        frameDepth: 0.16,
      });
      addBox(uris, 0.7, 10.6, 0.85, mats.stoneTrim, 9.15, 6.75, wz + 2.4);
      // West side (skipping center where A.D. White bay projects)
      if (Math.abs(i) >= 1) {
        addArchedWindow(uris, {
          x: -9.04,
          y: 8.0,
          z: wz,
          rotY: -Math.PI / 2,
          w: 2.15,
          h: 4.9,
          style: 'round',
          glassMat: mats.warmWindow,
          frameMat: mats.stoneTrim,
          mullionMat: mats.darkBronze,
          framePad: 0.22,
          frameDepth: 0.16,
        });
      }
      addBox(uris, 0.7, 10.6, 0.85, mats.stoneTrim, -9.15, 6.75, wz + 2.4);
    }

    // Famous west-facing A.D. White "Harry Potter Library" glowing bay window
    const bay = new THREE.Group();
    bay.position.set(-10.6, 0, -1.5);
    // Sunk octagonal stone base
    addCyl(bay, 4.5, 4.9, 6.5, 8, mats.stoneDark, 0, -0.75, 0);
    // Glowing tall golden-amber bay glass drum
    addCyl(bay, 4.15, 4.15, 7.6, 8, mats.amberBay, 0, 6.3, 0, false, false);
    // Romanesque stone mullions framing the bay
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addBox(bay, 0.55, 8.2, 0.55, mats.stoneBuff, Math.cos(a) * 4.2, 6.3, Math.sin(a) * 4.2);
    }
    // Horizontal stone transoms & conical terracotta bay roof
    addCyl(bay, 4.45, 4.45, 0.55, 8, mats.stoneTrim, 0, 2.6, 0);
    addCyl(bay, 4.45, 4.45, 0.55, 8, mats.stoneTrim, 0, 6.3, 0);
    addCyl(bay, 4.55, 4.55, 0.65, 8, mats.stoneTrim, 0, 10.2, 0);
    const bayRoof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 4.8, 8), mats.roofSlate);
    bayRoof.position.set(0, 12.9, 0);
    enableShadows(bayRoof, true, true);
    bay.add(bayRoof);
    // Soft additive amber aura wrapping A.D. White Library bay drum (0 PointLights)
    addHaloSphere(bay, 5.4, amberHaloMat, 0, 6.3, 0, 1, 1, 1, 12, 8);
    // A.D. White Library ironwork: two gallery balconies & slim uprights on the six lake-side facets
    const ironRailGeo = new THREE.BoxGeometry(0.07, 0.16, 2.9);
    const ironTopRailGeo = new THREE.BoxGeometry(0.05, 0.05, 2.9);
    const ironBarGeo = new THREE.BoxGeometry(0.06, 7.0, 0.07);
    for (let k = 0; k < 8; k++) {
      const a = Math.PI / 8 + (k * Math.PI) / 4;
      if (Math.cos(a) >= 0.5) continue;
      const facet = new THREE.Group();
      facet.position.set(Math.cos(a) * 3.88, 0, Math.sin(a) * 3.88);
      facet.rotation.y = -a;
      for (const ry of [4.5, 8.2]) {
        addShared(facet, ironRailGeo, mats.darkBronze, 0, ry, 0, false, false);
        addShared(facet, ironTopRailGeo, mats.darkBronze, 0, ry + 0.45, 0, false, false);
      }
      for (const bz of [-0.8, 0, 0.8]) {
        addShared(facet, ironBarGeo, mats.darkBronze, 0, 6.3, bz, false, false);
      }
      bay.add(facet);
    }
    uris.add(bay);

    group.add(uris);

    // Sunset lawn at the top of Libe Slope, west of the Cocktail Lounge
    const sunsetLawn = new THREE.Group();
    sunsetLawn.name = 'SlopeTopSunsetLawn';
    const lawnTableTopGeo = new THREE.BoxGeometry(0.5, 0.06, 0.5);
    const lawnTablePostGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6);
    const basketGeo = new THREE.BoxGeometry(0.45, 0.28, 0.32);
    for (const cz of [31.0, 41.4]) {
      for (const [dx, dz, turn, chairMat] of [
        [0.4, -1.8, 0.2, mats.crispWhite],
        [0, 0, 0, mats.carnelian],
        [0.4, 1.8, -0.2, mats.crispWhite],
      ]) {
        const wx = -78.8 + dx;
        const wz = cz + dz;
        addAdirondackChair(sunsetLawn, chairMat, wx, ctx.getHeight(wx, wz), wz, -Math.PI / 2 + turn);
      }
      const tableY = ctx.getHeight(-77.0, cz);
      addShared(sunsetLawn, lawnTableTopGeo, mats.benchWood, -77.0, tableY + 0.38, cz);
      addShared(sunsetLawn, lawnTablePostGeo, mats.benchWood, -77.0, tableY + 0.12, cz);
    }
    for (const [bx, bz, blanketMat] of [
      [-76.2, 35.2, mats.carnelian],
      [-79.0, 36.4, mats.crispWhite],
      [-75.6, 37.9, mats.jetBlack],
    ]) {
      const blanketGeo = makeDrapedPlaneGeo(ctx.getHeight, 2.2, 1.8, 4, 4, bx, bz, 0.07);
      addShared(sunsetLawn, blanketGeo, blanketMat, 0, 0, 0, false, true);
      const basketX = bx + 0.7;
      const basketZ = bz - 0.5;
      addShared(sunsetLawn, basketGeo, mats.benchWood, basketX, ctx.getHeight(basketX, basketZ) + 0.18, basketZ);
    }
    // Terrain-conforming low Llenroc rim curb along west edge of SlopeTopSunsetLawn (x = -80.8, z = 29..44, sunk >= 0.35m)
    const rimCurbSegs = 15;
    for (let i = 0; i < rimCurbSegs; i++) {
      const z0 = 29.0 + (i / rimCurbSegs) * 15.0;
      const z1 = 29.0 + ((i + 1) / rimCurbSegs) * 15.0;
      const zm = (z0 + z1) * 0.5;
      const h0 = ctx.getHeight(-80.8, z0);
      const h1 = ctx.getHeight(-80.8, z1);
      const hm = ctx.getHeight(-80.8, zm);
      const minH = Math.min(h0, h1, hm);
      const topY = hm + 0.22;
      const botY = minH - 0.38;
      const segH = Math.max(0.6, topY - botY);
      const segLen = (z1 - z0) + 0.04;
      const slopeAng = Math.atan2(h1 - h0, z1 - z0);
      const curbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, segH, segLen), mats.llenrocStone);
      curbMesh.position.set(-80.8, (topY + botY) * 0.5, zm);
      curbMesh.rotation.x = -slopeAng;
      enableShadows(curbMesh, true, true);
      sunsetLawn.add(curbMesh);
      const capMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, segLen + 0.02), mats.stoneTrim);
      capMesh.position.set(-80.8, topY + 0.04, zm);
      capMesh.rotation.x = -slopeAng;
      enableShadows(capMesh, false, true);
      sunsetLawn.add(capMesh);
    }
    // 2 grounded weathered-bronze Cayuga sunset binocular viewfinder pedestals facing west (-X)
    const vfPostGeo = new THREE.CylinderGeometry(0.065, 0.095, 1.18, 10);
    const vfCollarGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.12, 10);
    const vfBarrelGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.38, 10);
    for (const vz of [33.5, 39.0]) {
      const vx = -80.4;
      const vy = ctx.getHeight(vx, vz);
      const vf = new THREE.Group();
      vf.position.set(vx, vy, vz);
      addBox(vf, 0.62, 0.56, 0.62, mats.granite, 0, -0.14, 0);
      addBox(vf, 0.68, 0.08, 0.68, mats.stoneTrim, 0, 0.16, 0, false, true);
      addShared(vf, vfCollarGeo, mats.bronze, 0, 0.25, 0);
      addShared(vf, vfPostGeo, mats.darkBronze, 0, 0.84, 0);
      addBox(vf, 0.16, 0.14, 0.26, mats.bronze, 0, 1.46, 0);
      for (const bz of [-0.075, 0.075]) {
        const barrel = addShared(vf, vfBarrelGeo, mats.polishedBronze, -0.06, 1.54, bz, true, false);
        barrel.rotation.z = Math.PI / 2 - 0.12;
      }
      sunsetLawn.add(vf);
    }
    group.add(sunsetLawn);

    anchors.urisLibrary = new THREE.Vector3(x, y + 12.0, z);
    anchors.adWhiteBay = new THREE.Vector3(x - 10.6, y + 6.5, z - 1.5);
  }

  // =========================================================================
  // 3. OLIN LIBRARY (x = 26.5, z = 5.8)
  // =========================================================================
  {
    const x = 26.5;
    const z = 5.8;
    const y = ctx.getHeight(x, z);
    const olin = new THREE.Group();
    olin.name = 'OlinLibrary';
    olin.position.set(x, y, z);

    // Wide stepped lower podium / ground-floor base (Olin's broad 1st-floor terrace, Libe Cafe & entrance steps extend well past the upper stack block!)
    addBox(olin, 54.0, 5.0, 38.0, mats.stoneDark, 0, -1.6, 0);
    addBox(olin, 52.0, 1.1, 36.0, mats.llenrocStone, 0, 1.3, 0);
    // Broad west/Central Ave granite entrance steps running parallel to west facade (3 tiers + metal handrails)
    const olinStepGround = ctx.getHeight(x - 27.6, z) - y;
    addStepsWithRails(olin, mats.stoneTrim, mats.darkBronze, {
      x: -26.0,
      y: olinStepGround - 0.05,
      z: 0,
      width: 16.0,
      run: 2.8,
      height: 1.85 - olinStepGround,
      steps: 3,
      facing: '-X',
    });
    // Low Llenroc stone retaining walls flanking the west entrance steps along Central Ave lawn
    addBox(olin, 1.0, 1.25, 11.2, mats.llenrocStone, -26.8, olinStepGround + 0.55, -13.6);
    addBox(olin, 1.15, 0.16, 11.4, mats.stoneTrim, -26.8, olinStepGround + 1.24, -13.6);
    addBox(olin, 1.0, 1.25, 11.2, mats.llenrocStone, -26.8, olinStepGround + 0.55, 13.6);
    addBox(olin, 1.15, 0.16, 11.4, mats.stoneTrim, -26.8, olinStepGround + 1.24, 13.6);

    // Wide ground-floor reading room, lobby & Libe Cafe sky-reflective bronze-slate glass pavilion
    const olinGlassTex = makeArchGlassTexture('#6a8fb0', '#2e4459', '#9ea6ae', 6, 2);
    olinGlassTex.repeat.set(3, 1);
    const olinGlass = new THREE.MeshStandardMaterial({
      map: olinGlassTex,
      emissive: 0xffb255,
      emissiveIntensity: 0.08,
      roughness: 0.24,
      metalness: 0.38,
      userData: { keepPBR: true, noBake: true },
    });
    patchHeroWindowShader(olinGlass, { variant: 'olin', baseGlow: 0.06, nightBoost: 0.42, reflStrength: 0.56 });
    nightEmissiveMats.push({
      mat: olinGlass,
      day: 0.06,
      sunset: 0.58,
      night: 1.05,
      baseEmissive: new THREE.Color(0xffb255),
      duskEmissive: new THREE.Color(0xff902e),
      duskWeight: 0.75,
    });
    addBox(olin, 46.5, 4.8, 30.5, olinGlass, 0, 4.2, 0, false, true);
    addBox(olin, 47.0, 0.42, 31.0, mats.darkBronze, 0, 4.2, 0);
    // Recessed bronze-framed main west entrance vestibule doors + cantilevered entry canopy
    addBox(olin, 1.2, 3.6, 8.4, mats.darkBronze, -23.3, 3.65, 0);
    addBox(olin, 0.4, 3.1, 6.8, olinGlass, -23.82, 3.45, 0, false, false);
    addBox(olin, 0.14, 3.1, 0.14, mats.stoneTrim, -24.04, 3.45, -1.7, false, false);
    addBox(olin, 0.14, 3.1, 0.14, mats.stoneTrim, -24.04, 3.45, 0, false, false);
    addBox(olin, 0.14, 3.1, 0.14, mats.stoneTrim, -24.04, 3.45, 1.7, false, false);
    addBox(olin, 3.2, 0.26, 9.6, mats.darkBronze, -25.1, 5.55, 0);
    addBox(olin, 2.8, 0.08, 8.6, mats.lampGlow, -25.0, 5.38, 0, false, false);

    // Wide perimeter colonnade piers in warm rough-hewn Llenroc stone around the expanded base
    for (let cx = -24; cx <= 24; cx += 4.8) {
      addBox(olin, 1.05, 5.2, 1.05, mats.llenrocStone, cx, 4.3, 16.8);
      addBox(olin, 1.05, 5.2, 1.05, mats.llenrocStone, cx, 4.3, -16.8);
    }
    for (let cz = -12; cz <= 12; cz += 4.8) {
      addBox(olin, 1.05, 5.2, 1.05, mats.llenrocStone, -24.5, 4.3, cz);
      addBox(olin, 1.05, 5.2, 1.05, mats.llenrocStone, 24.5, 4.3, cz);
    }
    // Broad cantilevered 1st-floor podium roof slab & fascia overhang
    addScaledBox(olin, 51.4, 1.1, 35.6, mats.stoneBuff, 0, 7.1, 0, 2.4);
    addScaledBox(olin, 52.0, 0.35, 36.2, mats.stoneTrim, 0, 7.75, 0, 2.4);

    // Main set-back upper modernist Indiana limestone book-stack volume (floors 2-6, y=7.9..22.5)
    addScaledBox(olin, 38.0, 14.6, 26.2, mats.limestone, 0, 15.2, 0, 2.4);

    // Authentic dark reflective bronze-gray ribbon windows wrapped around upper floors (matched to Street View!)
    for (const wy of [10.1, 13.5, 16.9, 20.3]) {
      addBox(olin, 38.22, 1.65, 24.4, olinGlass, 0, wy, 0, false, false);
      addBox(olin, 36.2, 1.65, 26.42, olinGlass, 0, wy, 0, false, false);
    }

    // Iconic vertical limestone sun-shade fins (brise-soleil) with recessed dark fin reveals (instanced)
    const finPositions = [];
    for (let fx = -17.5; fx <= 17.5; fx += 2.2) {
      addBox(olin, 0.34, 14.2, 0.85, mats.stoneTrim, fx, 15.1, 13.35, true, false);
      addBox(olin, 0.34, 14.2, 0.85, mats.stoneTrim, fx, 15.1, -13.35, true, false);
      finPositions.push([fx, 15.1, 13.12, 0], [fx, 15.1, -13.12, 0]);
    }
    for (let fz = -11.5; fz <= 11.5; fz += 2.2) {
      addBox(olin, 0.85, 14.2, 0.34, mats.stoneTrim, -19.25, 15.1, fz, true, false);
      addBox(olin, 0.85, 14.2, 0.34, mats.stoneTrim, 19.25, 15.1, fz, true, false);
      finPositions.push([-19.02, 15.1, fz, Math.PI / 2], [19.02, 15.1, fz, Math.PI / 2]);
    }
    const finRevealInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 14.2, 0.14), mats.stoneAO, finPositions.length);
    const frDummy = new THREE.Object3D();
    for (let i = 0; i < finPositions.length; i++) {
      const [rx, ry, rz, rrot] = finPositions[i];
      frDummy.position.set(rx, ry, rz);
      frDummy.rotation.set(0, rrot, 0);
      frDummy.updateMatrix();
      finRevealInst.setMatrixAt(i, frDummy.matrix);
    }
    finRevealInst.instanceMatrix.needsUpdate = true;
    olin.add(finRevealInst);

    // Upper cornice, signature Olin modified mansard dark-slate roof fascia & mechanical penthouse
    addBox(olin, 39.2, 0.75, 27.4, mats.stoneTrim, 0, 22.65, 0);
    // Tapered modified mansard cap echoing Arts Quad roofs (Warner, Burns, Toan & Lunde 1961)
    addBox(olin, 38.6, 1.15, 26.8, mats.roofSlate, 0, 23.55, 0);
    addBox(olin, 37.2, 0.75, 25.4, mats.roofSlate, 0, 24.45, 0);
    // Mechanical penthouse with dark metal coping, recessed bronze intake louvers & vertical limestone pilasters
    addBox(olin, 22.0, 2.8, 13.0, mats.limestone, 0, 25.8, 0);
    addBox(olin, 22.5, 0.26, 13.5, mats.roofFlash, 0, 27.28, 0);
    for (const pz of [-6.53, 6.53]) {
      addBox(olin, 19.6, 1.55, 0.08, mats.darkBronze, 0, 25.85, pz, false, false);
    }
    for (const px of [-11.03, 11.03]) {
      addBox(olin, 0.08, 1.55, 10.6, mats.darkBronze, px, 25.85, 0, false, false);
    }
    for (let pfx = -9.9; pfx <= 9.9; pfx += 2.2) {
      addBox(olin, 0.28, 2.55, 0.36, mats.stoneTrim, pfx, 25.8, 6.58, true, false);
      addBox(olin, 0.28, 2.55, 0.36, mats.stoneTrim, pfx, 25.8, -6.58, true, false);
    }
    for (let pfz = -5.5; pfz <= 5.5; pfz += 2.2) {
      addBox(olin, 0.36, 2.55, 0.28, mats.stoneTrim, -11.08, 25.8, pfz, true, false);
      addBox(olin, 0.36, 2.55, 0.28, mats.stoneTrim, 11.08, 25.8, pfz, true, false);
    }

    // Olin Central Ave plaza benches, planters, bike rack & monument sign
    const olinPlazaY = ctx.getHeight(x - 30.2, z) - y;
    addStonePlanter(olin, mats.stoneTrim, mats.foliageMain, -29.2, olinPlazaY, -9.2);
    addStonePlanter(olin, mats.stoneTrim, mats.foliageMain, -29.2, olinPlazaY, 9.2);
    addCampusBench(olin, mats.benchWood, mats.darkBronze, -29.6, ctx.getHeight(x - 29.6, z - 12.2) - y, -12.2, Math.PI / 2);
    addCampusBench(olin, mats.benchWood, mats.darkBronze, -29.6, ctx.getHeight(x - 29.6, z + 12.2) - y, 12.2, Math.PI / 2);
    addBikeRack(olin, mats.darkBronze, -29.5, ctx.getHeight(x - 29.5, z + 16.0) - y, 16.0, Math.PI / 2, 5);
    const olinSignY = ctx.getHeight(x - 30.0, z - 16.0) - y;
    addBox(olin, 0.55, 1.35, 3.8, mats.llenrocStone, -30.0, olinSignY + 0.55, -16.0);
    const olinSignMat = makeSignMaterial(ctx, 'OLIN LIBRARY', '#2d2a26', '#f2ece0', 512, 128);
    const olinSign = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.82, 3.4), olinSignMat);
    olinSign.position.set(-30.26, olinSignY + 0.72, -16.0);
    olin.add(olinSign);

    // Soft additive warm glow wash & radial sprites for Olin west entry canopy & colonnade (0 PointLights)
    addHaloSphere(olin, 2.6, warmHaloMat, -24.8, 5.2, 0, 1.1, 0.72, 2.1, 12, 8);
    addHaloSphere(olin, 3.2, warmHaloMat, -16.5, 4.6, -6.0, 1, 1, 1, 12, 8);
    const olinCanopySprite = new THREE.Sprite(belfryGlowSpriteMat);
    olinCanopySprite.position.set(-25.0, 5.15, 0);
    olinCanopySprite.scale.set(5.4, 5.4, 1);
    olin.add(olinCanopySprite);
    for (const sx of [-12, 12]) {
      for (const sz of [-16.0, 16.0]) {
        const colSprite = new THREE.Sprite(belfryGlowSpriteMat);
        colSprite.position.set(sx, 6.0, sz);
        colSprite.scale.set(3.6, 3.6, 1);
        olin.add(colSprite);
      }
    }

    group.add(olin);
    anchors.olinLibrary = new THREE.Vector3(x, y + 21.5, z);
  }

  // =========================================================================
  // 3b. OLIN / URIS PLAZA & "SONG OF THE VOWELS" (Jacques Lipchitz, x = -13.5, z = 5.8)
  // =========================================================================
  {
    const plaza = new THREE.Group();
    plaza.name = 'OlinUrisPlaza';
    const PAVE = 0.14;
    const paveY = (px, pz) => ctx.getHeight(px, pz) + PAVE;

    // Terrain-following granite paving & pale stone banding
    addShared(plaza, makeDrapedPlaneGeo(ctx.getHeight, 18.0, 15.6, 18, 16, -11.2, 5.8, PAVE), mats.granite, 0, 0, 0, false, true);
    for (const bx of [-17.5, -9.5]) {
      addShared(plaza, makeDrapedPlaneGeo(ctx.getHeight, 0.5, 15.6, 1, 16, bx, 5.8, PAVE + 0.015), mats.stoneTrim, 0, 0, 0, false, true);
    }
    for (const bz of [1.8, 9.8]) {
      addShared(plaza, makeDrapedPlaneGeo(ctx.getHeight, 18.0, 0.5, 18, 1, -11.2, bz, PAVE + 0.015), mats.stoneTrim, 0, 0, 0, false, true);
    }

    // Limestone soldier-course perimeter border with grounded skirts & granite corner curb blocks
    for (const bz of [-1.775, 13.375]) {
      addShared(plaza, makeDrapedPlaneGeo(ctx.getHeight, 18.0, 0.45, 18, 1, -11.2, bz, PAVE + 0.018), mats.stoneTrim, 0, 0, 0, false, true);
    }
    for (const bx of [-19.975, -2.425]) {
      addShared(plaza, makeDrapedPlaneGeo(ctx.getHeight, 0.45, 14.7, 1, 16, bx, 5.8, PAVE + 0.018), mats.stoneTrim, 0, 0, 0, false, true);
    }
    for (const [x0, z0, x1, z1] of [
      [-20.2, 13.6, -2.2, 13.6], [-2.2, 13.6, -2.2, -2.0], [-2.2, -2.0, -20.2, -2.0], [-20.2, -2.0, -20.2, 13.6],
    ]) {
      addShared(plaza, makeDrapedSkirtGeo(ctx.getHeight, x0, z0, x1, z1, 18, PAVE + 0.018), mats.stoneTrim, 0, 0, 0, false, true);
    }
    addSoldierJoints(plaza, [
      [-19.75, -1.775, -2.65, -1.775], [-19.75, 13.375, -2.65, 13.375],
      [-19.975, -1.55, -19.975, 13.15], [-2.425, -1.55, -2.425, 13.15],
    ], ctx.getHeight, 0.45, PAVE + 0.02);
    for (const bx of [-20.0, -2.4]) {
      for (const bz of [-1.8, 13.4]) {
        const top = paveY(bx, bz);
        addBox(plaza, 0.62, 0.8, 0.62, mats.granite, bx, top - 0.22, bz);
        addBox(plaza, 0.5, 0.06, 0.5, mats.stoneTrim, bx, top + 0.21, bz, false);
      }
    }

    // Bronze harp-and-figures sculpture on its stepped granite & limestone pedestal (about 10 ft overall)
    const sculpture = new THREE.Group();
    sculpture.position.set(-13.5, paveY(-13.5, 5.8), 5.8);
    addBox(sculpture, 2.06, 0.28, 2.06, mats.granite, 0, 0.02, 0);
    addBox(sculpture, 1.7, 1.1, 1.7, mats.limestone, 0, 0.35, 0);
    addBox(sculpture, 1.86, 0.1, 1.86, mats.stoneTrim, 0, 0.95, 0);
    // Raised burnished bronze dedication plaque on the east (+X) pedestal face
    addBox(sculpture, 0.05, 0.32, 0.84, mats.polishedBronze, 0.86, 0.54, 0, false, false);
    const vowelsPlaqueMat = makeSignMaterial(ctx, 'SONG OF THE VOWELS · LIPCHITZ', '#3b2c1d', '#e8d5a8', 512, 144);
    const vowelsPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.78), vowelsPlaqueMat);
    vowelsPlaque.position.set(0.885, 0.54, 0);
    sculpture.add(vowelsPlaque);
    const bronze = new THREE.Group();
    bronze.position.y = 1.0;
    const harpTop = new THREE.Vector3(-0.15, 2.1, 0);
    const harpGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.55, 0.5, 0),
        new THREE.Vector3(0.75, 1.2, 0.1),
        new THREE.Vector3(0.35, 1.9, 0.1),
        harpTop,
      ]),
      20, 0.13, 7
    );
    const harpTipGeo = new THREE.SphereGeometry(0.135, 8, 6);
    for (const [rotY, scale] of [[0, 1], [Math.PI, 0.85]]) {
      const harp = new THREE.Group();
      harp.rotation.y = rotY;
      harp.scale.setScalar(scale);
      addShared(harp, harpGeo, mats.bronze, 0, 0, 0);
      addShared(harp, harpTipGeo, mats.bronze, harpTop.x, harpTop.y, harpTop.z);
      bronze.add(harp);
    }
    const stringGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.3, 5);
    for (let i = -2; i <= 2; i++) {
      addShared(bronze, stringGeo, mats.polishedBronze, i * 0.13, 1.2, 0, false, false).rotation.z = 0.12;
    }
    const figureGeo = new THREE.SphereGeometry(0.3, 10, 8);
    figureGeo.scale(0.8, 1.7, 0.7);
    addShared(bronze, figureGeo, mats.statueBronze, -0.18, 0.5, 0);
    addShared(bronze, figureGeo, mats.statueBronze, 0.18, 1.05, 0);
    sculpture.add(bronze);
    plaza.add(sculpture);

    // Flush bronze compass & Cornell Arts Quad medallion inlay centered at (-10.2, 5.8)
    {
      const mx = -10.2;
      const mz = 5.8;
      const my = paveY(mx, mz);
      const med = new THREE.Group();
      med.position.set(mx, my + 0.012, mz);
      med.rotation.set(
        Math.atan2(paveY(mx, mz - 0.9) - paveY(mx, mz + 0.9), 1.8),
        0,
        Math.atan2(paveY(mx + 0.9, mz) - paveY(mx - 0.9, mz), 1.8)
      );
      addCyl(med, 1.18, 1.24, 0.036, 8, mats.limestone, 0, -0.008, 0, false, true);
      addCyl(med, 1.06, 1.08, 0.018, 8, mats.bronze, 0, 0.004, 0, false, true);
      addCyl(med, 0.84, 0.84, 0.02, 24, mats.polishedBronze, 0, 0.006, 0, false, true);
      addCyl(med, 0.22, 0.24, 0.024, 16, mats.darkBronze, 0, 0.008, 0, false, true);
      const rayGeo = new THREE.BoxGeometry(1.56, 0.016, 0.075);
      for (let ri = 0; ri < 4; ri++) {
        const ray = addShared(med, rayGeo, ri < 2 ? mats.darkBronze : mats.bronze, 0, 0.01, 0, false, true);
        ray.rotation.y = (ri * Math.PI) / 4;
      }
      plaza.add(med);
    }

    // Limestone benches facing the sculpture (upgraded with bronze end-scroll armrests, chamfered copings & under-bench glow)
    const stoneBenchGeo = new THREE.BoxGeometry(2.6, 0.54, 0.58);
    const benchFootingGeo = new THREE.BoxGeometry(2.54, 0.48, 0.52);
    const benchLipGeo = new THREE.BoxGeometry(2.7, 0.065, 0.66);
    const benchBevelGeo = new THREE.BoxGeometry(2.74, 0.028, 0.7);
    const armPostGeo = new THREE.BoxGeometry(0.048, 0.24, 0.048);
    const armRailGeo = new THREE.BoxGeometry(0.06, 0.038, 0.54);
    const armScrollGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.062, 8);
    armScrollGeo.rotateZ(Math.PI / 2);
    const benchGlowGeo = new THREE.BoxGeometry(2.36, 0.026, 0.036);
    for (const [bx, bz, rotY] of [[-13.5, 1.8, 0], [-13.5, 9.8, 0], [-17.5, 5.8, Math.PI / 2]]) {
      const bg = new THREE.Group();
      bg.position.set(bx, paveY(bx, bz), bz);
      bg.rotation.y = rotY;
      addShared(bg, benchFootingGeo, mats.granite, 0, -0.18, 0, false, true);
      addShared(bg, stoneBenchGeo, mats.limestone, 0, 0.19, 0);
      addShared(bg, benchBevelGeo, mats.limestone, 0, 0.445, 0, false, true);
      addShared(bg, benchLipGeo, mats.stoneTrim, 0, 0.475, 0);
      for (const sx of [-1.22, 1.22]) {
        addShared(bg, armPostGeo, mats.darkBronze, sx, 0.62, -0.22, false, false);
        addShared(bg, armPostGeo, mats.darkBronze, sx, 0.62, 0.22, false, false);
        addShared(bg, armRailGeo, mats.darkBronze, sx, 0.74, 0, false, false);
        addShared(bg, armScrollGeo, mats.bronze, sx, 0.72, -0.27, false, false);
        addShared(bg, armScrollGeo, mats.bronze, sx, 0.72, 0.27, false, false);
      }
      for (const sz of [-0.3, 0.3]) {
        addShared(bg, benchGlowGeo, mats.lampGlow, 0, 0.415, sz, false, false);
      }
      plaza.add(bg);
    }

    // Libe Cafe umbrella tables; z = 3..8.6 stays open between Olin's doors and the sculpture
    const cafeTopGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.06, 14);
    const cafePostGeo = new THREE.CylinderGeometry(0.035, 0.035, 2.95, 6);
    const cafeUmbrellaGeo = new THREE.ConeGeometry(1.25, 0.5, 8);
    const cafeSeatGeo = new THREE.BoxGeometry(0.44, 0.05, 0.44);
    const cafeBackGeo = new THREE.BoxGeometry(0.44, 0.42, 0.05);
    const cafeChairPostGeo = new THREE.CylinderGeometry(0.03, 0.05, 0.5, 6);
    const libeMugGeo = new THREE.CylinderGeometry(0.04, 0.034, 0.09, 8);
    const libeSaucerGeo = new THREE.CylinderGeometry(0.072, 0.056, 0.014, 10);
    const libeBookGeo = new THREE.BoxGeometry(0.22, 0.026, 0.16);
    const libePageGeo = new THREE.BoxGeometry(0.2, 0.018, 0.145);
    const libeVotiveBaseGeo = new THREE.CylinderGeometry(0.044, 0.052, 0.026, 8);
    const libeVotiveGlassGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.096, 8);
    const libeVotiveCapGeo = new THREE.ConeGeometry(0.048, 0.04, 8);
    [[-6.4, 0.4], [-6.4, 11.2], [-9.8, -0.3], [-9.8, 11.9]].forEach(([tx, tz], ti) => {
      const ty = paveY(tx, tz);
      const topY = ty + 0.78;
      addShared(plaza, cafeTopGeo, mats.benchWood, tx, ty + 0.75, tz);
      addShared(plaza, cafePostGeo, mats.darkBronze, tx, ty + 1.42, tz);
      addShared(plaza, cafeUmbrellaGeo, ti % 2 === 0 ? mats.carnelian : mats.jetBlack, tx, ty + 2.7, tz);
      // Tabletop micro-detail: saucer + mug, open notebook/book stack, and warm bronze votive lantern
      const ang = ti * 1.15 + 0.4;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      addShared(plaza, libeSaucerGeo, mats.crispWhite, tx + ca * 0.28, topY + 0.007, tz + sa * 0.28, false, false);
      addShared(plaza, libeMugGeo, mats.crispWhite, tx + ca * 0.28, topY + 0.058, tz + sa * 0.28, false, false);
      const bk = addShared(plaza, libeBookGeo, ti % 2 === 0 ? mats.carnelian : mats.darkBronze, tx - ca * 0.24, topY + 0.013, tz - sa * 0.24, false, false);
      bk.rotation.y = ang + 0.25;
      const pg = addShared(plaza, libePageGeo, mats.crispWhite, tx - ca * 0.24, topY + 0.032, tz - sa * 0.24, false, false);
      pg.rotation.y = ang + 0.12;
      const vx = tx - sa * 0.22;
      const vz = tz + ca * 0.22;
      addShared(plaza, libeVotiveBaseGeo, mats.polishedBronze, vx, topY + 0.013, vz, false, false);
      addShared(plaza, libeVotiveGlassGeo, mats.lampGlow, vx, topY + 0.074, vz, false, false);
      addShared(plaza, libeVotiveCapGeo, mats.darkBronze, vx, topY + 0.142, vz, false, false);
      addHaloSphere(plaza, 0.18, warmHaloMat, vx, topY + 0.08, vz, 1, 1, 1, 8, 6);
      for (let ci = 0; ci < 3; ci++) {
        const a = ti * 0.7 + (ci * Math.PI * 2) / 3;
        const chair = new THREE.Group();
        const chairX = tx + Math.sin(a) * 0.95;
        const chairZ = tz + Math.cos(a) * 0.95;
        chair.position.set(chairX, paveY(chairX, chairZ), chairZ);
        chair.rotation.y = a;
        addShared(chair, cafeSeatGeo, mats.darkBronze, 0, 0.46, 0);
        addShared(chair, cafeBackGeo, mats.darkBronze, 0, 0.7, 0.2);
        addShared(chair, cafeChairPostGeo, mats.darkBronze, 0, 0.2, 0, false, false);
        plaza.add(chair);
      }
    });

    for (const lz of [-0.8, 12.4]) {
      addCampusLamp(plaza, mats.darkBronze, mats.lampGlow, -18.8, paveY(-18.8, lz), lz);
    }

    group.add(plaza);
  }

  // =========================================================================
  // 4. EZRA CORNELL & A.D. WHITE STATUES + LEGENDARY PAINTED FOOTPRINTS
  // =========================================================================
  {
    const quadZ = -145;

    // 4a. Ezra Cornell Standing Statue at x = -12, z = -145 (facing East +X)
    const ex = -12;
    const ey = ctx.getHeight(ex, quadZ);
    const ezra = new THREE.Group();
    ezra.name = 'EzraCornellStatue';
    ezra.position.set(ex, ey, quadZ);
    ezra.rotation.y = Math.PI / 2;

    // Hermon Atkins MacNeil granite exedra: round plaza (sunk 2.5m) with a true hollow curved wall & stepped seat behind Ezra
    const ezraPlazaTop = 0.15;
    const ezraPlaza = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.75, 2.8, 36), mats.granite);
    ezraPlaza.position.set(0, ezraPlazaTop - 1.4, 0);
    enableShadows(ezraPlaza, true, true);
    ezra.add(ezraPlaza);
    const exA0 = -Math.PI * 0.045;
    const exA1 = Math.PI * 1.045;
    const exY = ezraPlazaTop - 0.03;
    addShared(ezra, makeHollowArcGeo(3.86, 4.42, 0.2, exA0, exA1, 32), mats.granite, 0, exY, 0);
    addShared(ezra, makeHollowArcGeo(3.92, 4.33, 1.35, exA0, exA1, 32), mats.stoneTrim, 0, exY, 0);
    addShared(ezra, makeHollowArcGeo(3.84, 4.42, 0.1, exA0, exA1, 32), mats.limestone, 0, exY + 1.35, 0);
    addShared(ezra, makeHollowArcGeo(3.9, 4.36, 0.07, exA0, exA1, 32), mats.limestone, 0, exY + 1.45, 0);
    // Seat riser recessed under a projecting seat slab
    addShared(ezra, makeHollowArcGeo(3.3, 3.94, 0.38, exA0, exA1, 32), mats.granite, 0, exY, 0);
    addShared(ezra, makeHollowArcGeo(3.15, 3.94, 0.1, exA0, exA1, 32), mats.limestone, 0, exY + 0.38, 0);
    // End piers crowned with carved scroll volutes
    const voluteGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.94, 16);
    voluteGeo.rotateZ(Math.PI / 2);
    const voluteEyeGeo = new THREE.TorusGeometry(0.13, 0.035, 6, 14);
    voluteEyeGeo.rotateY(Math.PI / 2);
    for (const side of [-1, 1]) {
      addBox(ezra, 1.16, 1.5, 0.62, mats.stoneTrim, side * 3.78, 0.85, 0.72);
      addBox(ezra, 1.3, 0.16, 0.74, mats.granite, side * 3.78, ezraPlazaTop + 0.08, 0.72);
      addBox(ezra, 1.28, 0.12, 0.74, mats.limestone, side * 3.78, 1.66, 0.72);
      addShared(ezra, voluteGeo, mats.limestone, side * 3.78, 1.9, 0.84);
      for (const e of [-0.48, 0.48]) {
        addShared(ezra, voluteEyeGeo, mats.stoneDark, side * 3.78 + e, 1.9, 0.84, false, true);
      }
      addBox(ezra, 0.94, 0.3, 0.4, mats.limestone, side * 3.78, 1.8, 0.6);
    }

    // Three-tier granite pedestal with moulded plinth, framed dado panels & dentiled cornice
    addBox(ezra, 3.5, 0.32, 3.5, mats.granite, 0, 0.28, 0.25);
    addBox(ezra, 3.1, 0.46, 3.1, mats.granite, 0, 0.66, 0.25);
    addMonumentPedestal(ezra, {
      size: 2.2,
      y0: 0.88,
      y1: 3.14,
      z: 0.25,
      dieMat: mats.stoneTrim,
      trimMat: mats.limestone,
      plinthMat: mats.granite,
    });
    // Inscribed plaque in a raised burnished bronze frame
    const ezraPlaqueMat = makeSignMaterial(ctx, 'EZRA CORNELL', '#3f3021', '#e8d5a8', 512, 168);
    addBox(ezra, 1.6, 0.86, 0.08, mats.polishedBronze, 0, 2.02, 1.39);
    const ezraPlaque = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 0.12), ezraPlaqueMat);
    ezraPlaque.position.set(0, 2.02, 1.4);
    ezra.add(ezraPlaque);
    for (const lx of [-4.6, 4.6]) {
      addCampusLamp(ezra, mats.darkBronze, mats.lampGlow, lx, ctx.getHeight(ex + 2.6, quadZ - lx) - ey, 2.6);
    }

    // Standing bronze figure in a flared Victorian frock coat, resting on a cane & holding the 1865 Charter scroll
    const sb = mats.statueBronze;
    const pb = mats.polishedBronze;
    addBox(ezra, 1.2, 0.2, 1.0, sb, 0, 3.5, 0.25);
    const fig = new THREE.Group();
    fig.position.set(0, 3.6, 0.25);
    for (const side of [-1, 1]) {
      addEllipsoid(fig, 0.105, 0.085, 0.21, pb, side * 0.18, 0.07, 0.1);
      addRod(fig, [side * 0.18, 0.05, 0], [side * 0.15, 1.0, 0], 0.105, 0.15, 10, sb);
    }
    addLathe(fig, [
      [0.04, 0.68], [0.5, 0.62], [0.47, 0.84], [0.4, 1.14], [0.345, 1.42], [0.37, 1.66], [0.42, 1.9], [0.415, 2.05],
      [0.32, 2.17], [0.17, 2.26], [0.1, 2.3],
    ], 20, sb, 0, 0, 0, 0.74);
    // Longer flared coat tail wrapping the back half
    addLathe(fig, [
      [0.08, 0.4], [0.56, 0.36], [0.52, 0.7], [0.44, 1.08], [0.36, 1.42], [0.3, 1.5],
    ], 14, sb, 0, 0, 0, 0.84, Math.PI * 0.58, Math.PI * 0.84);
    addRod(fig, [0, 0.42, -0.485], [0, 1.4, -0.315], 0.018, 0.018, 5, sb, false);
    // Coat front edge, buttons, lapels, collar roll & cravat
    addRod(fig, [0.03, 0.66, 0.375], [0.03, 1.42, 0.27], 0.02, 0.018, 5, sb, false);
    for (let i = 0; i < 4; i++) {
      addEllipsoid(fig, 0.024, 0.024, 0.016, sb, 0.085, 1.4 + i * 0.13, 0.268 + i * 0.013, 6, 5);
    }
    for (const side of [-1, 1]) {
      const lapel = addBox(fig, 0.13, 0.5, 0.05, sb, side * 0.13, 1.92, 0.3, false, true);
      lapel.rotation.set(-0.06, side * 0.25, side * -0.3);
      addEllipsoid(fig, 0.17, 0.15, 0.17, sb, side * 0.37, 2.02, 0);
    }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.05, 7, 16), sb);
    collar.position.set(0, 2.25, 0.02);
    collar.rotation.x = Math.PI / 2 + 0.22;
    enableShadows(collar);
    fig.add(collar);
    addEllipsoid(fig, 0.09, 0.055, 0.05, sb, 0, 2.17, 0.21, 8, 6);
    // Right arm down to the cane
    addRod(fig, [-0.42, 2.02, 0], [-0.55, 1.5, -0.03], 0.125, 0.1, 9, sb);
    addEllipsoid(fig, 0.105, 0.105, 0.105, sb, -0.55, 1.5, -0.03, 8, 6);
    addRod(fig, [-0.55, 1.5, -0.03], [-0.53, 1.12, 0.24], 0.1, 0.085, 9, sb);
    addEllipsoid(fig, 0.075, 0.08, 0.09, pb, -0.53, 1.07, 0.29, 8, 6);
    addRod(fig, [-0.53, 1.06, 0.31], [-0.55, 0, 0.36], 0.028, 0.022, 6, pb);
    // Left arm bent across, gripping the rolled Charter
    addRod(fig, [0.42, 2.02, 0], [0.55, 1.52, 0.04], 0.125, 0.1, 9, sb);
    addEllipsoid(fig, 0.105, 0.105, 0.105, sb, 0.55, 1.52, 0.04, 8, 6);
    addRod(fig, [0.55, 1.52, 0.04], [0.34, 1.5, 0.4], 0.1, 0.08, 9, sb);
    addEllipsoid(fig, 0.08, 0.09, 0.08, pb, 0.31, 1.51, 0.44, 8, 6);
    addRod(fig, [0.24, 1.24, 0.47], [0.36, 1.8, 0.47], 0.062, 0.062, 10, sb);
    for (const [px, py] of [[0.245, 1.265], [0.355, 1.775]]) {
      addEllipsoid(fig, 0.082, 0.026, 0.082, sb, px, py, 0.47, 10, 5);
    }
    // Head: hair, brow, nose, moustache & full beard
    addRod(fig, [0, 2.18, 0], [0, 2.44, 0.02], 0.12, 0.1, 9, sb);
    addEllipsoid(fig, 0.2, 0.265, 0.225, sb, 0, 2.58, 0.04, 14, 12);
    addEllipsoid(fig, 0.222, 0.2, 0.225, sb, 0, 2.67, -0.02, 12, 9);
    addEllipsoid(fig, 0.15, 0.05, 0.05, sb, 0, 2.655, 0.225, 8, 6);
    addEllipsoid(fig, 0.034, 0.07, 0.055, sb, 0, 2.585, 0.27, 7, 6);
    addEllipsoid(fig, 0.105, 0.03, 0.045, sb, 0, 2.505, 0.25, 8, 6);
    addEllipsoid(fig, 0.17, 0.15, 0.13, sb, 0, 2.42, 0.15, 10, 8);
    addEllipsoid(fig, 0.115, 0.2, 0.085, sb, 0, 2.29, 0.2, 9, 8);
    ezra.add(fig);

    group.add(ezra);
    anchors.ezraCornellStatue = new THREE.Vector3(ex, ey + 6.7, quadZ);

    // 4b. A.D. White Seated Statue at x = 42, z = -145 (facing West -X)
    const ax = 42;
    const ay = ctx.getHeight(ax, quadZ);
    const adw = new THREE.Group();
    adw.name = 'ADWhiteStatue';
    adw.position.set(ax, ay, quadZ);
    adw.rotation.y = -Math.PI / 2;

    // Karl Bitter granite terrace: rounded rear, straight front, top held above the uphill (east) grade
    const adwTop = 0.34;
    addBox(adw, 8.2, 2.9, 2.6, mats.granite, 0, adwTop - 1.45, 1.0);
    const adwTerrace = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.2, 2.9, 36), mats.granite);
    adwTerrace.position.set(0, adwTop - 1.45, 0);
    adwTerrace.scale.z = 0.999;
    enableShadows(adwTerrace, true, true);
    adw.add(adwTerrace);
    // Curved flanking exedra wings with coping, seat slab & scrolled end piers
    const wingArcs = [[-Math.PI * 0.03, Math.PI * 0.35], [Math.PI * 0.65, Math.PI * 1.03]];
    const wingY = adwTop - 0.03;
    for (const [w0, w1] of wingArcs) {
      addShared(adw, makeHollowArcGeo(3.42, 3.8, 1.12, w0, w1, 16), mats.stoneTrim, 0, wingY, 0);
      addShared(adw, makeHollowArcGeo(3.34, 3.88, 0.11, w0, w1, 16), mats.limestone, 0, wingY + 1.12, 0);
      addShared(adw, makeHollowArcGeo(2.94, 3.44, 0.38, w0, w1, 16), mats.granite, 0, wingY, 0);
      addShared(adw, makeHollowArcGeo(2.8, 3.44, 0.1, w0, w1, 16), mats.limestone, 0, wingY + 0.38, 0);
      for (const a of [w0, w1]) {
        const pier = new THREE.Group();
        pier.position.set(Math.cos(a) * 3.38, 0, -Math.sin(a) * 3.38);
        pier.rotation.y = a;
        addBox(pier, 1.0, 1.3, 0.42, mats.stoneTrim, 0, adwTop + 0.62, 0);
        addBox(pier, 1.12, 0.12, 0.54, mats.limestone, 0, adwTop + 1.32, 0);
        const roll = addCyl(pier, 0.17, 0.17, 0.86, 14, mats.limestone, 0, adwTop + 1.5, 0);
        roll.rotation.z = Math.PI / 2;
        adw.add(pier);
      }
    }
    // Two concentric front steps down to the lower west grade
    const adwStepFoot = ctx.getHeight(ax - 4.9, quadZ) - ay;
    const adwRise = (adwTop - adwStepFoot) / 3;
    const stepA0 = -Math.PI * 0.79;
    const stepA1 = -Math.PI * 0.21;
    addShared(adw, makeHollowArcGeo(3.9, 4.52, 1.4, stepA0, stepA1, 24), mats.limestone, 0, adwTop - adwRise - 1.4, 0);
    addShared(adw, makeHollowArcGeo(3.9, 4.94, 1.4, stepA0, stepA1, 24), mats.stoneTrim, 0, adwTop - adwRise * 2 - 1.4, 0);

    addBox(adw, 3.5, 0.34, 3.5, mats.granite, 0, adwTop + 0.14, 0);
    addBox(adw, 3.1, 0.4, 3.1, mats.granite, 0, adwTop + 0.46, 0);
    addMonumentPedestal(adw, {
      size: 2.5,
      y0: 0.98,
      y1: 2.86,
      dieMat: mats.stoneTrim,
      trimMat: mats.limestone,
      plinthMat: mats.granite,
    });
    const adwPlaqueMat = makeSignMaterial(ctx, 'A. D. WHITE', '#3f3021', '#e8d5a8', 512, 168);
    addBox(adw, 1.6, 0.82, 0.08, mats.polishedBronze, 0, 1.92, 1.29);
    const adwPlaque = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.68, 0.12), adwPlaqueMat);
    adwPlaque.position.set(0, 1.92, 1.3);
    adw.add(adwPlaque);
    for (const lx of [-4.4, 4.4]) {
      addCampusLamp(adw, mats.darkBronze, mats.lampGlow, lx, ctx.getHeight(ax - 2.2, quadZ + lx) - ay, 2.2);
    }

    // Carved armchair: panelled seat, tall crested back & scroll-ended armrests
    const chairMat = mats.stoneTrim;
    addBox(adw, 1.85, 0.9, 1.5, chairMat, 0, 3.55, -0.14);
    addBox(adw, 1.95, 0.12, 1.6, mats.limestone, 0, 3.17, -0.12);
    addBox(adw, 1.72, 2.0, 0.3, chairMat, 0, 4.72, -0.76);
    addBox(adw, 1.3, 1.45, 0.06, mats.limestone, 0, 4.85, -0.6, false, true);
    const crest = addCyl(adw, 0.86, 0.86, 0.3, 24, chairMat, 0, 5.7, -0.76);
    crest.rotation.x = Math.PI / 2;
    crest.scale.set(1, 1, 0.34);
    const armVoluteGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.32, 16);
    armVoluteGeo.rotateZ(Math.PI / 2);
    const armEyeGeo = new THREE.TorusGeometry(0.09, 0.028, 6, 14);
    armEyeGeo.rotateY(Math.PI / 2);
    for (const side of [-1, 1]) {
      addBox(adw, 0.28, 0.62, 1.2, chairMat, side * 0.83, 4.28, -0.12);
      addBox(adw, 0.32, 0.12, 1.36, mats.limestone, side * 0.83, 4.63, -0.06);
      addShared(adw, armVoluteGeo, mats.limestone, side * 0.83, 4.55, 0.62);
      addShared(adw, armVoluteGeo, mats.limestone, side * 0.83, 5.66, -0.74);
      addShared(adw, armEyeGeo, mats.stoneDark, side * 1.0, 4.55, 0.62, false, true);
      addShared(adw, armEyeGeo, mats.stoneDark, side * 1.0, 5.66, -0.74, false, true);
      addRod(adw, [side * 0.83, 3.2, 0.58], [side * 0.83, 4.46, 0.58], 0.13, 0.1, 10, chairMat);
    }

    // Seated bronze scholar in academic robes with an open book on his lap
    const sb2 = mats.statueBronze;
    addBox(adw, 1.5, 0.1, 0.62, sb2, 0, 3.11, 0.94);
    addLathe(adw, [
      [0.05, 3.98], [0.52, 4.0], [0.46, 4.25], [0.4, 4.55], [0.43, 4.85], [0.42, 5.02], [0.31, 5.15], [0.16, 5.25], [0.1, 5.29],
    ], 20, sb2, 0, 0, -0.2, 0.74);
    for (const side of [-1, 1]) {
      // Thighs, shins & shoes
      addRod(adw, [side * 0.22, 4.18, -0.1], [side * 0.26, 4.2, 0.72], 0.21, 0.17, 10, sb2);
      addEllipsoid(adw, 0.18, 0.18, 0.18, sb2, side * 0.26, 4.19, 0.74, 10, 8);
      addRod(adw, [side * 0.26, 4.15, 0.76], [side * 0.25, 3.24, 0.84], 0.15, 0.1, 10, sb2);
      addEllipsoid(adw, 0.1, 0.08, 0.2, mats.polishedBronze, side * 0.26, 3.21, 0.97, 10, 7);
      // Broad bell sleeves: shoulder, upper arm, forearm & hand laid over the armrest volute
      addEllipsoid(adw, 0.19, 0.17, 0.19, sb2, side * 0.42, 5.0, -0.2, 10, 8);
      addRod(adw, [side * 0.46, 5.0, -0.2], [side * 0.76, 4.79, -0.08], 0.155, 0.15, 10, sb2);
      addEllipsoid(adw, 0.15, 0.13, 0.15, sb2, side * 0.76, 4.79, -0.08, 10, 8);
      addRod(adw, [side * 0.76, 4.79, -0.08], [side * 0.81, 4.79, 0.42], 0.12, 0.18, 10, sb2);
      addRod(adw, [side * 0.81, 4.77, 0.4], [side * 0.82, 4.76, 0.56], 0.07, 0.065, 8, sb2);
      addEllipsoid(adw, 0.085, 0.05, 0.11, mats.polishedBronze, side * 0.82, 4.75, 0.63, 9, 7);
      // Robe facings (stole) falling from the shoulders
      const stole = addBox(adw, 0.15, 0.95, 0.04, sb2, side * 0.17, 4.7, 0.13, false, true);
      stole.rotation.set(0.03, 0, side * -0.06);
    }
    // Robe skirt draped between & beside the knees with vertical pleats
    addLathe(adw, [[0.03, 3.3], [0.56, 3.28], [0.52, 3.6], [0.47, 4.0], [0.44, 4.28], [0.03, 4.34]], 18, sb2, 0, 0, 0.5, 0.62);
    for (let i = -3; i <= 3; i++) {
      const pa = i * 0.36;
      addRod(adw, [Math.sin(pa) * 0.56, 3.28, 0.5 + Math.cos(pa) * 0.345], [Math.sin(pa) * 0.45, 4.18, 0.5 + Math.cos(pa) * 0.275], 0.045, 0.025, 6, sb2, false);
    }
    // Open book: two leaning leaves about a sewn spine
    for (const side of [-1, 1]) {
      const leaf = addBox(adw, 0.34, 0.05, 0.44, sb2, side * 0.165, 4.47, 0.42);
      leaf.rotation.set(0.24, 0, side * 0.2);
      const page = addBox(adw, 0.3, 0.03, 0.38, mats.bellBronze, side * 0.16, 4.505, 0.425, false, true);
      page.rotation.set(0.24, 0, side * 0.16);
    }
    addRod(adw, [0, 4.36, 0.62], [0, 4.47, 0.2], 0.03, 0.03, 6, sb2, false);
    // Head: hair, brow, nose, moustache & trimmed beard
    addRod(adw, [0, 5.18, -0.2], [0, 5.4, -0.14], 0.12, 0.1, 9, sb2);
    addEllipsoid(adw, 0.2, 0.26, 0.225, sb2, 0, 5.56, -0.1, 14, 12);
    addEllipsoid(adw, 0.218, 0.19, 0.225, sb2, 0, 5.65, -0.16, 12, 9);
    addEllipsoid(adw, 0.15, 0.045, 0.05, sb2, 0, 5.635, 0.085, 8, 6);
    addEllipsoid(adw, 0.034, 0.07, 0.055, sb2, 0, 5.565, 0.13, 7, 6);
    addEllipsoid(adw, 0.12, 0.036, 0.05, sb2, 0, 5.485, 0.11, 8, 6);
    addEllipsoid(adw, 0.155, 0.15, 0.12, sb2, 0, 5.39, 0.0, 10, 8);

    group.add(adw);
    anchors.adWhiteStatue = new THREE.Vector3(ax, ay + 5.8, quadZ);

    // 4c. Legendary White Painted Footprints meeting at Arts Quad center (15, -145)
    const footprints = new THREE.Group();
    footprints.name = 'ArtsQuadFootprints';

    // Two-part shoeprint (tapered sole + separate heel), toe toward local +X, one mirrored geometry per foot
    const makeShoeprintGeo = (foot) => {
      const sole = new THREE.Shape();
      sole.moveTo(-0.08, -0.075 * foot);
      sole.bezierCurveTo(0.0, -0.09 * foot, 0.06, -0.15 * foot, 0.16, -0.145 * foot);
      sole.bezierCurveTo(0.29, -0.14 * foot, 0.35, -0.05 * foot, 0.335, 0.03 * foot);
      sole.bezierCurveTo(0.32, 0.1 * foot, 0.22, 0.125 * foot, 0.13, 0.115 * foot);
      sole.bezierCurveTo(0.04, 0.105 * foot, 0.0, 0.07 * foot, -0.08, 0.075 * foot);
      sole.closePath();
      const heel = new THREE.Shape();
      heel.moveTo(-0.13, -0.085);
      heel.lineTo(-0.13, 0.085);
      heel.lineTo(-0.22, 0.095);
      heel.bezierCurveTo(-0.345, 0.095, -0.345, -0.095, -0.22, -0.095);
      heel.closePath();
      const geo = new THREE.ExtrudeGeometry([sole, heel], { depth: 0.035, bevelEnabled: false, curveSegments: 6 });
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, -0.02, 0);
      return geo;
    };

    // OSM campus footpaths crossing the walk; their paving is drawn up to 0.32m above the DEM
    const crossingPaths = [
      [-29.32, -115.5, 6.83, -156.88],
      [6.83, -156.88, 15.43, -144.84],
      [15.43, -144.84, 35.12, -118.16],
      [-29.32, -115.5, 15.43, -144.84],
      [15.43, -144.84, 66.26, -179.07],
    ];
    const pathDistance = (px, pz) => {
      let best = Infinity;
      for (const [x0, z0, x1, z1] of crossingPaths) {
        const dx = x1 - x0;
        const dz = z1 - z0;
        const u = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / (dx * dx + dz * dz)));
        best = Math.min(best, Math.hypot(px - x0 - dx * u, pz - z0 - dz * u));
      }
      return best;
    };
    const footprintLift = (fx, fz) => {
      const fromCenter = Math.abs(fx - 15);
      if (pathDistance(fx, fz) < 1.6) return fromCenter < 2.6 ? 0.335 : 0.245;
      return fromCenter <= 5.75 ? 0.185 : 0.07;
    };

    const leftPrints = [];
    const rightPrints = [];
    const placeFootprint = (fx, fz, dirSign) => {
      const onExedra = Math.hypot(fx - ex, fz - quadZ) < 4.55;
      const slope = onExedra ? 0 : Math.atan2(ctx.getHeight(fx + 0.33, fz) - ctx.getHeight(fx - 0.33, fz), 0.66);
      const m = new THREE.Object3D();
      m.rotation.set(0, dirSign > 0 ? 0 : Math.PI, dirSign * slope, 'YXZ');
      m.position.set(fx, onExedra ? ey + ezraPlazaTop + 0.02 : ctx.getHeight(fx, fz) + footprintLift(fx, fz), fz);
      m.updateMatrix();
      ((fz - quadZ) * dirSign < 0 ? leftPrints : rightPrints).push(m.matrix);
    };

    // From Ezra (-9) and from the foot of A.D. White's steps (36.6), stopping at the central medallion
    let step = 0;
    for (let fx = -9.0; fx <= 13.4; fx += 1.35) {
      placeFootprint(fx, quadZ + (step % 2 === 0 ? -0.26 : 0.26), 1);
      step++;
    }
    step = 0;
    for (let fx = 36.6; fx >= 16.6; fx -= 1.35) {
      placeFootprint(fx, quadZ + (step % 2 === 0 ? 0.26 : -0.26), -1);
      step++;
    }
    for (const [foot, prints] of [[1, leftPrints], [-1, rightPrints]]) {
      const mesh = new THREE.InstancedMesh(makeShoeprintGeo(foot), mats.footprintWhite, prints.length);
      prints.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.receiveShadow = true;
      footprints.add(mesh);
    }

    // Center handshake medallion at (15, -145), set just proud of the crossing footpaths
    const cy = ctx.getHeight(15, quadZ);
    const medallionY = cy + 0.335;
    addCyl(footprints, 1.2, 1.24, 0.34, 40, mats.stoneTrim, 15, medallionY - 0.17, quadZ, false, true);
    const medallion = new THREE.Mesh(
      new THREE.CircleGeometry(1.02, 40),
      new THREE.MeshStandardMaterial({
        map: makeHandshakeMedallionTexture() || undefined,
        color: 0xffffff,
        roughness: 0.5,
        metalness: 0.3,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      })
    );
    medallion.rotation.x = -Math.PI / 2;
    medallion.position.set(15, medallionY + 0.012, quadZ);
    medallion.receiveShadow = true;
    footprints.add(medallion);
    const meetRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.14, 40), mats.footprintWhite);
    meetRing.rotation.x = -Math.PI / 2;
    meetRing.position.set(15, medallionY + 0.018, quadZ);
    meetRing.receiveShadow = true;
    footprints.add(meetRing);

    group.add(footprints);
    anchors.artsQuadCenter = new THREE.Vector3(15, cy + 0.5, quadZ);
  }

  // =========================================================================
  // 5. SIBLEY DOME (x = 46.4, z = -324.9) & DRAGON DAY DRAGON (x = 15, z = -260)
  // =========================================================================
  {
    // 5a. Sibley Hall & Neoclassical Sibley Dome
    const x = 46.4;
    const z = -324.9;
    const y = ctx.getHeight(x, z);
    const sibley = new THREE.Group();
    sibley.name = 'SibleyDome';
    sibley.position.set(x, y, z);

    // Sunk foundation (-3.5m) + recessed plinth-to-wall contact-shadow collars
    addBox(sibley, 49.0, 4.5, 19.5, mats.stoneDark, 0, -1.25, 0);
    addBox(sibley, 47.22, 0.42, 17.72, mats.stoneAO, 0, 1.18, 0);
    addBox(sibley, 16.72, 0.42, 19.42, mats.stoneAO, 0, 1.18, 0);

    // East & West Ithaca stone wings + limestone belt courses (matched to Street View)
    addBox(sibley, 47.0, 11.2, 17.5, mats.stoneBuff, 0, 6.6, 0);
    addBox(sibley, 47.6, 0.55, 18.0, mats.stoneTrim, 0, 7.2, 0);
    addBox(sibley, 47.6, 0.75, 18.2, mats.stoneTrim, 0, 12.1, 0);
    addBox(sibley, 16.5, 12.6, 19.2, mats.stoneBuff, 0, 7.3, 0);

    // Authentic Second Empire slate mansard roofs with rhythmic dormer windows on East & West Sibley wings
    for (const wxCenter of [-15.8, 15.8]) {
      // Lower steeply pitched mansard skirt + flat slate top cap + stone crest cornice
      addBox(sibley, 16.4, 2.6, 17.6, mats.roofSlate, wxCenter, 13.5, 0);
      addBox(sibley, 15.0, 1.1, 15.8, mats.roofSlate, wxCenter, 15.2, 0);
      addBox(sibley, 15.4, 0.24, 16.2, mats.stoneTrim, wxCenter, 15.8, 0);
      for (const dx of [-4.4, 0, 4.4]) {
        for (const side of [-1, 1]) {
          const dm = new THREE.Group();
          dm.position.set(wxCenter + dx, 12.6, side * 8.65);
          dm.rotation.y = side > 0 ? 0 : Math.PI;
          addBox(dm, 1.85, 1.95, 1.2, mats.stoneTrim, 0, 0.95, 0);
          addBox(dm, 1.15, 1.35, 0.24, mats.warmWindow, 0, 0.95, 0.56, false, false);
          const dmRoof = makeGableRoof(2.05, 1.45, 0.95, mats.roofSlate);
          dmRoof.position.set(0, 1.92, 0);
          dm.add(dmRoof);
          sibley.add(dm);
        }
      }
    }
    // Neoclassical stone roof balustrade crowning central block flanking Sibley Dome drum with articulated piers & finials
    addBox(sibley, 16.8, 0.85, 0.42, mats.limestone, 0, 14.0, 9.45);
    addBox(sibley, 16.8, 0.85, 0.42, mats.limestone, 0, 14.0, -9.45);
    addBox(sibley, 17.1, 0.16, 0.56, mats.stoneTrim, 0, 14.48, 9.45);
    addBox(sibley, 17.1, 0.16, 0.56, mats.stoneTrim, 0, 14.48, -9.45);
    addBox(sibley, 0.42, 0.85, 18.9, mats.limestone, -8.35, 14.0, 0);
    addBox(sibley, 0.42, 0.85, 18.9, mats.limestone, 8.35, 14.0, 0);
    const finialBallGeo = new THREE.SphereGeometry(0.24, 8, 8);
    for (const bz of [-9.45, 9.45]) {
      for (const bx of [-8.35, -4.15, 0, 4.15, 8.35]) {
        addBox(sibley, 0.72, 1.12, 0.72, mats.stoneTrim, bx, 14.12, bz);
        addBox(sibley, 0.84, 0.16, 0.84, mats.limestone, bx, 14.74, bz);
        if (Math.abs(bx) > 8.0) {
          addCyl(sibley, 0.16, 0.24, 0.28, 8, mats.limestone, bx, 14.96, bz);
          const ball = new THREE.Mesh(finialBallGeo, mats.limestone);
          ball.position.set(bx, 15.26, bz);
          enableShadows(ball, true, false);
          sibley.add(ball);
        }
      }
    }

    // South-facing neoclassical columned portico, steps, handrails, entablature & recessed pediment
    addBox(sibley, 12.2, 1.3, 4.4, mats.stoneTrim, 0, 1.15, 11.2);
    for (const cx of [-4.5, -1.5, 1.5, 4.5]) {
      // Column plinth base, tapered shaft & classical Ionic/Corinthian capital
      addBox(sibley, 1.16, 0.38, 1.16, mats.limestone, cx, 1.98, 12.5);
      addCyl(sibley, 0.4, 0.47, 8.75, 12, mats.limestone, cx, 6.52, 12.5);
      addCyl(sibley, 0.58, 0.42, 0.34, 12, mats.limestone, cx, 10.95, 12.5);
      addBox(sibley, 1.22, 0.26, 1.22, mats.limestone, cx, 11.18, 12.5);
    }
    // Recessed neoclassical doorway, arched fanlight transom & bronze sconces behind portico
    addBox(sibley, 4.0, 4.8, 0.5, mats.stoneTrim, 0, 4.1, 9.7);
    addBox(sibley, 2.8, 3.6, 0.35, mats.darkBronze, 0, 3.55, 9.88, false, false);
    addBox(sibley, 2.2, 2.9, 0.2, mats.glassDark, 0, 3.5, 10.0, false, false);
    const fanlight = new THREE.Mesh(new THREE.CircleGeometry(1.18, 16, 0, Math.PI), mats.warmWindow);
    fanlight.position.set(0, 5.15, 10.02);
    sibley.add(fanlight);
    for (const fa of [-0.65, 0, 0.65]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.14, 0.05), mats.darkBronze);
      spoke.position.set(Math.sin(fa) * 0.56, 5.15 + Math.cos(fa) * 0.56, 10.05);
      spoke.rotation.z = -fa;
      sibley.add(spoke);
    }
    const fanRing = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.12, 6, 16, Math.PI), mats.limestone);
    fanRing.position.set(0, 5.15, 10.01);
    sibley.add(fanRing);
    for (const sx of [-2.35, 2.35]) {
      addBox(sibley, 0.22, 0.46, 0.22, mats.darkBronze, sx, 4.2, 9.92, false, false);
      addBox(sibley, 0.14, 0.28, 0.16, mats.lampGlow, sx, 4.2, 10.02, false, false);
    }
    // Classical architrave, "SIBLEY HALL" frieze & projecting cornice
    addBox(sibley, 12.6, 0.95, 4.6, mats.stoneTrim, 0, 11.75, 11.2);
    addBox(sibley, 13.2, 0.28, 5.0, mats.limestone, 0, 12.32, 11.2);
    const sibleySignMat = makeSignMaterial(ctx, 'SIBLEY HALL', '#c8c0b0', '#2b2824', 512, 96);
    const sibleyFrieze = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.62, 0.12), sibleySignMat);
    sibleyFrieze.position.set(0, 11.78, 13.52);
    sibley.add(sibleyFrieze);
    const porticoPediment = makeGableRoof(13.0, 4.6, 2.95, mats.stoneTrim);
    porticoPediment.position.set(0, 12.42, 11.2);
    sibley.add(porticoPediment);
    // Recessed classical tympanum panel on south pediment face
    const tympanum = makeGableRoof(10.6, 0.16, 2.15, mats.limestone);
    tympanum.position.set(0, 12.62, 13.56);
    sibley.add(tympanum);

    // 3 broad granite entrance steps with dark metal handrails leading up to Sibley portico
    const sibleyStepGround = ctx.getHeight(x, z + 14.4) - y;
    addStepsWithRails(sibley, mats.stoneTrim, mats.darkBronze, {
      x: 0,
      y: sibleyStepGround - 0.05,
      z: 13.4,
      width: 10.6,
      run: 2.3,
      height: 1.8 - sibleyStepGround,
      steps: 3,
      facing: '+Z',
    });
    addStonePlanter(sibley, mats.stoneTrim, mats.foliageMain, -6.4, ctx.getHeight(x - 6.4, z + 13.8) - y, 13.8);
    addStonePlanter(sibley, mats.stoneTrim, mats.foliageMain, 6.4, ctx.getHeight(x + 6.4, z + 13.8) - y, 13.8);
    addCampusBench(sibley, mats.benchWood, mats.darkBronze, -11.5, ctx.getHeight(x - 11.5, z + 13.5) - y, 13.5, 0);
    addBikeRack(sibley, mats.darkBronze, 12.0, ctx.getHeight(x + 12.0, z + 13.2) - y, 13.2, 0, 5);

    // Authentic dark mullioned arched windows & limestone pilasters along Sibley facade (matched to Street View)
    const sibleyGlass = new THREE.MeshStandardMaterial({
      map: makeArchGlassTexture('#516c87', '#1d2631', '#c7c1b4', 2, 3),
      emissive: 0xffb255,
      emissiveIntensity: 0.05,
      roughness: 0.26,
      metalness: 0.35,
    });
    patchHeroWindowShader(sibleyGlass, { variant: 'sibley', baseGlow: 0.05, nightBoost: 0.4, reflStrength: 0.54 });
    nightEmissiveMats.push({
      mat: sibleyGlass,
      day: 0.05,
      sunset: 0.6,
      night: 0.98,
      baseEmissive: new THREE.Color(0xffb255),
      duskEmissive: new THREE.Color(0xff8420),
    });
    for (let wx = -20; wx <= 20; wx += 4.0) {
      if (Math.abs(wx) < 6.5) continue;
      addArchedWindow(sibley, {
        x: wx,
        y: 5.2,
        z: 8.8,
        rotY: 0,
        w: 1.48,
        h: 2.65,
        style: 'round',
        glassMat: sibleyGlass,
        frameMat: mats.stoneTrim,
        mullionMat: mats.darkBronze,
        framePad: 0.2,
        frameDepth: 0.14,
      });
      addArchedWindow(sibley, {
        x: wx,
        y: 9.2,
        z: 8.8,
        rotY: 0,
        w: 1.48,
        h: 2.45,
        style: 'round',
        glassMat: sibleyGlass,
        frameMat: mats.stoneTrim,
        mullionMat: mats.darkBronze,
        framePad: 0.2,
        frameDepth: 0.14,
      });
      addBox(sibley, 0.42, 11.0, 0.38, mats.stoneTrim, wx + 2.0, 6.6, 8.82);
    }

    // Classic white neoclassical drum, cornice ring & dome (Eisenberg Family / Sibley Dome)
    addCyl(sibley, 6.5, 6.7, 1.2, 24, mats.crispWhite, 0, 14.2, 0);
    addCyl(sibley, 5.9, 6.1, 5.2, 24, mats.crispWhite, 0, 17.4, 0);
    addCyl(sibley, 6.35, 6.15, 0.55, 24, mats.crispWhite, 0, 20.1, 0);
    // Drum true-arched windows flanked by paired slender classical pilasters with bases & capitals
    const drumPilShaftGeo = new THREE.BoxGeometry(0.22, 4.65, 0.24);
    const drumPilBaseGeo = new THREE.BoxGeometry(0.32, 0.28, 0.32);
    const drumPilCapGeo = new THREE.BoxGeometry(0.34, 0.24, 0.34);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      for (const pOff of [-0.048, 0.048]) {
        const pa = a + pOff;
        const px = Math.cos(pa) * 6.08;
        const pz = Math.sin(pa) * 6.08;
        const rotY = -pa;
        const shaft = new THREE.Mesh(drumPilShaftGeo, mats.crispWhite);
        shaft.position.set(px, 17.35, pz);
        shaft.rotation.y = rotY;
        enableShadows(shaft, true, true);
        sibley.add(shaft);
        const pBase = new THREE.Mesh(drumPilBaseGeo, mats.limestone);
        pBase.position.set(px, 15.02, pz);
        pBase.rotation.y = rotY;
        sibley.add(pBase);
        const pCap = new THREE.Mesh(drumPilCapGeo, mats.limestone);
        pCap.position.set(px, 19.65, pz);
        pCap.rotation.y = rotY;
        sibley.add(pCap);
      }
      const wa = a + Math.PI / 12;
      addArchedWindow(sibley, {
        x: Math.cos(wa) * 5.96,
        y: 17.4,
        z: Math.sin(wa) * 5.96,
        rotY: -wa + Math.PI / 2,
        w: 0.96,
        h: 2.45,
        style: 'round',
        glassMat: mats.warmWindow,
        frameMat: mats.limestone,
        mullionMat: mats.darkBronze,
        framePad: 0.16,
        frameDepth: 0.14,
      });
    }
    // Rhythmic dentil/bracket ring cornice (24 limestone corbels at y = 19.9)
    const dentilGeo = new THREE.BoxGeometry(0.24, 0.28, 0.32);
    for (let di = 0; di < 24; di++) {
      const da = (di / 24) * Math.PI * 2;
      const dentil = new THREE.Mesh(dentilGeo, mats.limestone);
      dentil.position.set(Math.cos(da) * 6.24, 19.9, Math.sin(da) * 6.24);
      dentil.rotation.y = -da + Math.PI / 2;
      sibley.add(dentil);
    }
    // White hemispherical dome with subtle classical ribs & 4 cardinal attic dormer medallions
    const domeGeo = new THREE.SphereGeometry(5.95, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const dome = new THREE.Mesh(domeGeo, mats.crispWhite);
    dome.position.set(0, 20.3, 0);
    enableShadows(dome, true, true);
    sibley.add(dome);
    for (let i = 0; i < 12; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(5.98, 0.08, 6, 16, Math.PI / 2), mats.limestone);
      rib.position.set(0, 20.3, 0);
      rib.rotation.y = (i / 12) * Math.PI * 2;
      sibley.add(rib);
    }
    for (let ci = 0; ci < 4; ci++) {
      const ca = (ci / 4) * Math.PI * 2;
      addArchedWindow(sibley, {
        x: Math.cos(ca) * 5.88,
        y: 21.1,
        z: Math.sin(ca) * 5.88,
        rotY: -ca + Math.PI / 2,
        w: 1.05,
        h: 1.32,
        style: 'round',
        glassMat: mats.warmWindow,
        frameMat: mats.limestone,
        mullionMat: mats.darkBronze,
        framePad: 0.18,
        frameDepth: 0.22,
      });
    }

    // Oxidized copper cupola lantern + subtle night warm halo + finial (0 PointLights)
    addCyl(sibley, 1.55, 1.75, 0.7, 12, mats.copperPatina, 0, 26.0, 0);
    addCyl(sibley, 1.25, 1.25, 2.2, 12, mats.warmWindow, 0, 27.4, 0, false, false);
    addHaloSphere(sibley, 2.2, warmHaloMat, 0, 27.4, 0, 1, 1, 1, 12, 8);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addCyl(sibley, 0.14, 0.14, 2.3, 6, mats.copperPatina, Math.cos(a) * 1.32, 27.4, Math.sin(a) * 1.32);
    }
    const cupolaCap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.4, 12), mats.copperPatina);
    cupolaCap.position.set(0, 29.7, 0);
    enableShadows(cupolaCap);
    sibley.add(cupolaCap);
    addCyl(sibley, 0.04, 0.12, 1.4, 8, mats.copperPatina, 0, 31.5, 0);

    group.add(sibley);
    anchors.sibleyDome = new THREE.Vector3(x, y + 32.0, z);
  }

  // 5b. Dragon Day Papier-Mâché Dragon at x = 15, z = -260
  const dragonSegments = [];
  let dragonHeadGroup = null;
  let dragonBanner = null;
  {
    const x = 15;
    const z = -260;
    const y = ctx.getHeight(x, z);
    const dragon = new THREE.Group();
    dragon.name = 'DragonDayDragon';
    dragon.position.set(x, y, z);

    // Articulated emerald-green & Carnelian-red dragon body (9 segments marching West-to-East)
    const segCount = 9;
    for (let i = 0; i < segCount; i++) {
      const seg = new THREE.Group();
      const sx = 5.5 - i * 1.65;
      const t = i / (segCount - 1);
      const radius = 1.25 * (1 - t * 0.58);
      const baseY = 2.4 + Math.sin(i * 0.8) * 0.35;
      seg.position.set(sx, baseY, 0);

      // Emerald torso segment
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 10, 8),
        i % 2 === 0 ? mats.dragonGreen : mats.dragonGreenDark
      );
      body.scale.set(1.25, 0.95, 0.95);
      enableShadows(body);
      seg.add(body);

      // Carnelian-red dorsal spine fin
      const fin = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.42, radius * 1.15, 4), mats.carnelian);
      fin.position.set(0, radius * 1.05, 0);
      enableShadows(fin, true, false);
      seg.add(fin);

      // Parade carrier pole reaching into the ground
      if (i % 2 === 0) {
        addCyl(seg, 0.08, 0.08, 4.2, 6, mats.jetBlack, 0, -1.9, 0, false, false);
      }

      dragon.add(seg);
      dragonSegments.push({ group: seg, baseY, index: i });
    }

    // Sculpted horned dragon head leading at +X
    dragonHeadGroup = new THREE.Group();
    dragonHeadGroup.position.set(7.6, 3.25, 0);

    // Cranium & snout
    addBox(dragonHeadGroup, 2.2, 1.65, 1.85, mats.dragonGreen, 0, 0.15, 0);
    addBox(dragonHeadGroup, 1.65, 0.95, 1.35, mats.dragonGreen, 1.45, 0.1, 0);
    // Open lower jaw + white fangs
    const jaw = addBox(dragonHeadGroup, 1.5, 0.42, 1.2, mats.dragonGreenDark, 1.35, -0.58, 0);
    jaw.rotation.z = -0.22;
    for (const fz of [-0.42, 0.42]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), mats.crispWhite);
      fang.position.set(1.95, -0.32, fz);
      fang.rotation.z = Math.PI;
      dragonHeadGroup.add(fang);
    }

    // Glowing golden-red dragon eyes
    const eyeMat = mats.dragonGold;
    for (const ez of [-0.94, 0.94]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), eyeMat);
      eye.position.set(0.55, 0.48, ez);
      dragonHeadGroup.add(eye);
    }

    // Twin horns & Carnelian-red mane crest
    for (const hz of [-0.62, 0.62]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.45, 6), mats.crispWhite);
      horn.position.set(-0.45, 1.35, hz);
      horn.rotation.z = 0.45;
      horn.rotation.x = hz > 0 ? 0.25 : -0.25;
      enableShadows(horn);
      dragonHeadGroup.add(horn);
    }
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 4), mats.carnelian);
    crest.position.set(-0.55, 1.15, 0);
    crest.rotation.z = 0.35;
    dragonHeadGroup.add(crest);

    // Front parade pole under head
    addCyl(dragonHeadGroup, 0.09, 0.09, 4.8, 6, mats.jetBlack, 0, -2.2, 0, false, false);
    dragon.add(dragonHeadGroup);

    // Red "DRAGON DAY" parade banner alongside the dragon
    const bannerGroup = new THREE.Group();
    bannerGroup.position.set(0.5, 0, 3.6);
    addCyl(bannerGroup, 0.1, 0.1, 5.8, 8, mats.jetBlack, -3.2, 1.8, 0);
    addCyl(bannerGroup, 0.1, 0.1, 5.8, 8, mats.jetBlack, 3.2, 1.8, 0);
    const bannerMat = makeSignMaterial(ctx, 'DRAGON DAY', '#B31B1B', '#FFFFFF', 512, 128);
    dragonBanner = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.55, 0.12), bannerMat);
    dragonBanner.position.set(0, 3.7, 0);
    enableShadows(dragonBanner);
    bannerGroup.add(dragonBanner);
    dragon.add(bannerGroup);

    group.add(dragon);
    anchors.dragonDay = new THREE.Vector3(x + 2, y + 3.5, z);
  }

  // =========================================================================
  // 6. HERBERT F. JOHNSON MUSEUM OF ART ("THE SEWING MACHINE") (-105, -295)
  // =========================================================================
  {
    const x = -105;
    const z = -295;
    const y = ctx.getHeight(x, z);
    const johnson = new THREE.Group();
    johnson.name = 'JohnsonMuseum';
    johnson.position.set(x, y, z);

    // Deep sunk brutalist podium (-9m for steep Cayuga Lake slope — zero floating!)
    addBox(johnson, 23.6, 10.0, 33.6, mats.stoneDark, 0, -4.0, 0);
    addBox(johnson, 22.0, 1.2, 32.0, mats.concrete, 0, 1.4, 0);

    const peiGlassTex = makeArchGlassTexture('#577694', '#1d2936', '#7b8085', 6, 2);
    peiGlassTex.repeat.set(3, 1);
    const peiGlass = new THREE.MeshStandardMaterial({
      map: peiGlassTex,
      emissive: 0xffb964,
      emissiveIntensity: 0.03,
      roughness: 0.2,
      metalness: 0.48,
    });
    patchHeroWindowShader(peiGlass, { variant: 'pei', baseGlow: 0.03, nightBoost: 0.26, reflStrength: 0.66 });
    nightEmissiveMats.push({
      mat: peiGlass,
      day: 0.03,
      sunset: 0.32,
      night: 0.54,
      baseEmissive: new THREE.Color(0xffb964),
      duskEmissive: new THREE.Color(0xff8620),
    });
    const peiWarmGlass = new THREE.MeshStandardMaterial({
      map: peiGlassTex,
      emissive: 0xffb964,
      emissiveIntensity: 0.12,
      roughness: 0.2,
      metalness: 0.42,
    });
    nightEmissiveMats.push({
      mat: peiWarmGlass,
      day: 0.12,
      sunset: 0.72,
      night: 1.15,
      baseEmissive: new THREE.Color(0xffb964),
      duskEmissive: new THREE.Color(0xff8620),
    });

    // Tall vertical south/east core tower ("sewing machine" column) + Pei vertical reveal fins
    addBox(johnson, 14.0, 26.0, 12.0, mats.concrete, 2.0, 14.5, 9.5);
    addBox(johnson, 0.42, 25.5, 0.65, mats.stoneDark, 9.05, 14.5, 4.2);
    addBox(johnson, 0.42, 25.5, 0.65, mats.stoneDark, 9.05, 14.5, 14.8);
    // Recessed vertical glass stair slit on east face (night-reactive warm gallery glass)
    addBox(johnson, 0.35, 22.0, 2.4, peiWarmGlass, 9.08, 14.2, 9.5, false, false);
    // 2nd and 3rd floor recessed horizontal strip windows on the south/east core tower
    for (const wy of [10.5, 15.5]) {
      // South face recessed strip window
      addBox(johnson, 9.4, 1.55, 0.32, mats.stoneDark, 2.0, wy, 15.48, false, false);
      addBox(johnson, 8.9, 1.25, 0.22, peiWarmGlass, 2.0, wy, 15.56, false, false);
      for (let mx = -1.6; mx <= 5.6; mx += 1.8) {
        addBox(johnson, 0.12, 1.32, 0.28, mats.darkBronze, mx, wy, 15.58, false, false);
      }
      // West face core strip window overlooking sculpture court
      addBox(johnson, 0.32, 1.55, 8.2, mats.stoneDark, -4.98, wy, 9.5, false, false);
      addBox(johnson, 0.22, 1.25, 7.7, peiWarmGlass, -5.06, wy, 9.5, false, false);
      for (let mz = 6.8; mz <= 12.2; mz += 1.8) {
        addBox(johnson, 0.28, 1.32, 0.12, mats.darkBronze, -5.08, wy, mz, false, false);
      }
    }

    // Lower sculpture court base, cantilevered entrance canopy & recessed glass lobby under open sky-frame
    addBox(johnson, 12.0, 4.2, 14.0, mats.concrete, 1.5, 4.0, -3.5);
    addBox(johnson, 3.8, 0.38, 8.6, mats.concrete, 9.2, 5.85, -3.5);
    addBox(johnson, 2.6, 0.08, 6.2, mats.lampGlow, 9.0, 5.64, -3.5, false, false);
    addBox(johnson, 0.45, 3.4, 6.4, peiGlass, 7.62, 3.7, -3.5, false, false);
    addBox(johnson, 0.16, 3.4, 0.16, mats.darkBronze, 7.86, 3.7, -5.0, false, false);
    addBox(johnson, 0.16, 3.4, 0.16, mats.darkBronze, 7.86, 3.7, -2.0, false, false);
    // Broad granite entrance steps descending cleanly from the EAST podium edge (x = +11.0) onto the footpath
    const johnsonStepY = ctx.getHeight(x + 13.4, z - 3.5) - y;
    addStepsWithRails(johnson, mats.stoneTrim, mats.darkBronze, {
      x: 10.95,
      y: Math.min(1.2, johnsonStepY) - 0.1,
      z: -3.5,
      width: 8.0,
      run: 2.4,
      height: Math.max(0.75, 2.0 - Math.min(1.2, johnsonStepY)),
      steps: 4,
      facing: '+X',
    });
    // Stepped board-formed concrete terrace border & dark granite gravel plinth in open-air sculpture court (z = -12..-2)
    addBox(johnson, 11.4, 0.46, 10.6, mats.concrete, -5.2, 2.15, -7.0);
    addBox(johnson, 10.2, 0.24, 9.4, mats.granite, -5.2, 2.44, -7.0, false, true);
    addBox(johnson, 11.4, 0.32, 0.48, mats.concrete, -5.2, 2.54, -12.05);
    addBox(johnson, 11.4, 0.32, 0.48, mats.concrete, -5.2, 2.54, -1.95);
    addBox(johnson, 0.48, 0.32, 10.6, mats.concrete, -10.65, 2.54, -7.0);
    // Minimalist bronze sculpture on concrete plinth in the open sky-frame court
    addBox(johnson, 2.4, 1.1, 2.4, mats.concrete, -4.5, 2.75, -6.5);
    const sculpt = new THREE.Mesh(new THREE.TorusKnotGeometry(0.68, 0.2, 32, 8), mats.bronze);
    sculpt.position.set(-4.5, 4.35, -6.5);
    enableShadows(sculpt, true, true);
    johnson.add(sculpt);
    addCampusBench(johnson, mats.benchWood, mats.darkBronze, 12.6, ctx.getHeight(x + 12.6, z + 3.2) - y, 3.2, -Math.PI / 2);
    addCampusLamp(johnson, mats.darkBronze, mats.lampGlow, 13.2, ctx.getHeight(x + 13.2, z - 8.4) - y, -8.4);

    // Slender north support pier framing the open sky-frame cutout
    addBox(johnson, 4.2, 19.0, 4.2, mats.concrete, 3.5, 11.5, -12.5);

    // Iconic cantilevered upper gallery bar with deeply recessed NW Cayuga viewing-terrace loggia cutout (x = -9.6..-5.2, z = -15.6..-9.8)
    // Lower floor slab & upper roof brow slab spanning full 16.5m x 31.0m bar
    addBox(johnson, 16.5, 1.4, 31.0, mats.concrete, -1.5, 21.3, -0.5);
    addBox(johnson, 16.5, 1.4, 31.0, mats.concrete, -1.5, 27.1, -0.5);
    // Gallery massing south of NW loggia (z = -9.8..+15.0) & east of NW loggia (x = -5.2..+6.75, z = -16.0..-9.8)
    addBox(johnson, 16.5, 4.4, 24.8, mats.concrete, -1.5, 24.2, 2.6);
    addBox(johnson, 11.95, 4.4, 6.2, mats.concrete, 0.775, 24.2, -12.9);

    // Chamfered board-formed concrete portal fins & recessed viewing balustrade framing the NW viewing-terrace loggia
    const nwCornerFin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.4, 0.95), mats.concrete);
    nwCornerFin.position.set(-9.25, 24.2, -15.5);
    nwCornerFin.rotation.y = Math.PI / 4;
    enableShadows(nwCornerFin, true, true);
    johnson.add(nwCornerFin);
    addBox(johnson, 0.65, 4.4, 1.1, mats.concrete, -9.42, 24.2, -10.2);
    addBox(johnson, 1.1, 4.4, 0.65, mats.concrete, -5.65, 24.2, -15.65);
    // Interior loggia warm gallery glass walls (east & south of terrace)
    addBox(johnson, 0.28, 3.6, 5.4, peiWarmGlass, -5.22, 24.2, -12.8, false, false);
    addBox(johnson, 4.1, 3.6, 0.28, peiWarmGlass, -7.45, 24.2, -9.82, false, false);
    addBox(johnson, 0.14, 3.6, 0.14, mats.darkBronze, -5.3, 24.2, -12.8, false, false);
    addBox(johnson, 0.14, 3.6, 0.14, mats.darkBronze, -7.45, 24.2, -9.9, false, false);
    // Recessed dark-bronze & glass viewing balustrade around the NW terrace perimeter
    addBox(johnson, 0.12, 1.05, 5.0, peiGlass, -9.35, 22.55, -12.85, false, false);
    addBox(johnson, 3.6, 1.05, 0.12, peiGlass, -7.45, 22.55, -15.55, false, false);
    addBox(johnson, 0.16, 0.1, 5.2, mats.darkBronze, -9.35, 23.1, -12.85, false, false);
    addBox(johnson, 3.8, 0.1, 0.16, mats.darkBronze, -7.45, 23.1, -15.55, false, false);

    // I.M. Pei coffered concrete soffit ribs underneath the cantilevered 5th-floor gallery bar
    for (let cz = -12.0; cz <= 4.0; cz += 4.0) {
      addBox(johnson, 15.6, 0.52, 0.45, mats.stoneDark, -1.5, 20.42, cz, false, false);
    }
    for (const cx of [-6.5, -1.5, 3.5]) {
      addBox(johnson, 0.45, 0.52, 18.0, mats.stoneDark, cx, 20.42, -4.0, false, false);
    }

    // 5th-floor panoramic gallery ribbon windows with warm night-reactive glow & deep concrete sun-shade brow/sill reveals
    // West ribbon (south of NW loggia cutout)
    addBox(johnson, 0.4, 2.8, 23.4, peiWarmGlass, -9.78, 24.6, 2.1, false, false);
    addBox(johnson, 0.92, 0.34, 24.2, mats.concrete, -9.98, 26.18, 2.1);
    addBox(johnson, 0.78, 0.18, 24.0, mats.stoneDark, -9.92, 25.96, 2.1, false, false);
    addBox(johnson, 0.86, 0.3, 24.2, mats.concrete, -9.95, 23.06, 2.1);
    // North ribbon (east of NW loggia cutout)
    addBox(johnson, 11.2, 2.8, 0.4, peiWarmGlass, 0.85, 24.6, -16.02, false, false);
    addBox(johnson, 11.8, 0.34, 0.92, mats.concrete, 0.85, 26.18, -16.22);
    addBox(johnson, 11.6, 0.18, 0.78, mats.stoneDark, 0.85, 25.96, -16.16, false, false);
    addBox(johnson, 11.8, 0.3, 0.86, mats.concrete, 0.85, 23.06, -16.19);
    // East ribbon
    addBox(johnson, 0.4, 2.8, 16.0, peiWarmGlass, 6.8, 24.6, -6.5, false, false);
    for (let mz = -8.5; mz <= 11.5; mz += 4.0) {
      addBox(johnson, 0.48, 2.9, 0.16, mats.darkBronze, -9.82, 24.6, mz, false, false);
    }
    for (let mx = -3.0; mx <= 5.0; mx += 4.0) {
      addBox(johnson, 0.16, 2.9, 0.48, mats.darkBronze, mx, 24.6, -16.06, false, false);
    }

    // Brutalist roof parapet & skylight monitor
    addBox(johnson, 17.0, 0.7, 31.6, mats.stoneDark, -1.5, 28.0, -0.5);
    addBox(johnson, 8.0, 1.6, 12.0, mats.concrete, 0, 28.8, 4.0);

    group.add(johnson);
    anchors.johnsonMuseum = new THREE.Vector3(x, y + 28.0, z);
  }

  // =========================================================================
  // 7a. WILLARD STRAIGHT HALL & HO PLAZA (x = -85.6, z = 145.1)
  // =========================================================================
  let hoPlazaFlag = null;
  {
    const x = -85.6;
    const z = 145.1;
    // Anchor at Ho Plaza main entrance elevation (WSH rises 4 stories down Libe Slope on west side)
    const y = ctx.getHeight(x + 10.4, z);
    const wsh = new THREE.Group();
    wsh.name = 'WillardStraightHall';
    wsh.position.set(x, y, z);

    // Deep sunk Llenroc bluestone foundation (-9.5m) for steep Libe Slope on west side + recessed base AO collar
    addBox(wsh, 24.5, 11.0, 38.0, mats.stoneDark, -2.0, -5.2, 0);
    addBox(wsh, 20.22, 0.42, 35.22, mats.stoneAO, -2.0, 0.46, 0);

    // Main Collegiate Gothic Llenroc bluestone body (Delano & Aldrich, 1925)
    addBox(wsh, 20.0, 12.2, 35.0, mats.llenrocStone, -2.0, 6.2, 0);
    // Limestone water-table & eave cornice
    addBox(wsh, 20.5, 0.4, 35.6, mats.stoneTrim, -2.0, 0.85, 0);
    addBox(wsh, 20.6, 0.5, 35.8, mats.stoneTrim, -2.0, 12.2, 0);
    const mainRoof = makeGableRoof(21.2, 36.0, 6.6, mats.roofSlate);
    mainRoof.position.set(-2.0, 12.45, 0);
    wsh.add(mainRoof);
    // Dark lead-copper ridge flashing beam along main gable crest
    addBox(wsh, 0.34, 0.22, 36.1, mats.roofFlash, -2.0, 19.11, 0);

    // Collegiate Gothic stone chimney stacks with triple clustered octagonal chimney pots & slate roof dormers along east slope
    for (const cz of [-10.5, 10.5]) {
      addBox(wsh, 1.8, 4.2, 2.2, mats.llenrocStone, -2.8, 18.6, cz);
      addBox(wsh, 2.1, 0.35, 2.5, mats.stoneTrim, -2.8, 20.7, cz);
      for (const pzOff of [-0.65, 0, 0.65]) {
        addCyl(wsh, 0.17, 0.21, 0.90, 8, mats.stoneTrim, -2.8, 21.32, cz + pzOff);
        addCyl(wsh, 0.23, 0.19, 0.14, 8, mats.stoneTrim, -2.8, 21.82, cz + pzOff);
        addCyl(wsh, 0.15, 0.15, 0.10, 8, mats.roofFlash, -2.8, 21.92, cz + pzOff);
      }
    }
    for (const dz of [-6.8, 6.8]) {
      const wDormer = new THREE.Group();
      wDormer.position.set(3.4, 14.1, dz);
      wDormer.rotation.y = Math.PI / 2;
      addBox(wDormer, 2.0, 1.75, 1.7, mats.llenrocStone, 0, 0.85, 0);
      addBox(wDormer, 1.05, 1.15, 0.2, mats.warmWindow, 0, 0.88, 0.82, false, false);
      const wdRoof = makeGableRoof(2.2, 1.95, 1.1, mats.roofSlate);
      wdRoof.position.set(0, 1.72, 0);
      wDormer.add(wdRoof);
      wsh.add(wDormer);
    }

    // Central Gothic crenellated tower bay facing Ho Plaza (+X) with recessed shadow frieze below crenellations
    addBox(wsh, 7.6, 16.5, 10.2, mats.stoneBuff, 6.5, 8.25, 0);
    addBox(wsh, 7.72, 0.24, 10.32, mats.stoneAO, 6.5, 16.05, 0);
    addBox(wsh, 8.0, 0.45, 10.6, mats.stoneTrim, 6.5, 16.3, 0);
    for (let mz = -4.2; mz <= 4.2; mz += 2.1) {
      addBox(wsh, 0.9, 1.0, 1.1, mats.stoneTrim, 9.95, 17.0, mz);
    }
    for (const sz of [-5.0, 5.0]) {
      for (const mx of [3.8, 5.9, 8.0]) {
        addBox(wsh, 1.1, 1.0, 0.9, mats.stoneTrim, mx, 17.0, sz);
      }
    }
    for (const pz of [-5.05, 5.05]) {
      addBox(wsh, 0.7, 2.0, 0.7, mats.limestone, 10.0, 17.4, pz);
      const pinCone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 4), mats.limestone);
      pinCone.position.set(10.0, 19.15, pz);
      pinCone.rotation.y = Math.PI / 4;
      enableShadows(pinCone);
      wsh.add(pinCone);
    }

    // North & South projecting Collegiate Gothic gables with stone coping
    for (const gz of [-12.5, 12.5]) {
      addBox(wsh, 10.0, 11.5, 9.2, mats.stoneBuff, 5.5, 5.75, gz);
      const gRoof = makeGableRoof(9.8, 10.6, 4.8, mats.roofSlate);
      gRoof.rotation.y = Math.PI / 2;
      gRoof.position.set(5.5, 11.5, gz);
      wsh.add(gRoof);
      addBox(wsh, 10.7, 0.20, 0.30, mats.roofFlash, 5.5, 16.36, gz);
      addBox(wsh, 10.4, 0.07, 0.2, mats.darkBronze, 5.4, 16.48, gz, false);
      addApexFinial(wsh, 10.86, 16.34, gz);
    }

    // Street View-accurate Collegiate Gothic Mullioned Tracery Windows facing Ho Plaza (+X)
    const darkGlassMat = new THREE.MeshStandardMaterial({
      map: makeArchGlassTexture('#4d6882', '#1d2733', '#b8b0a0', 3, 4),
      emissive: 0xffad48,
      emissiveIntensity: 0.08,
      roughness: 0.25,
      metalness: 0.35,
    });
    patchHeroWindowShader(darkGlassMat, { variant: 'wsh', baseGlow: 0.06, nightBoost: 0.42, reflStrength: 0.5 });
    nightEmissiveMats.push({
      mat: darkGlassMat,
      day: 0.06,
      sunset: 0.68,
      night: 1.15,
      baseEmissive: new THREE.Color(0xffad48),
      duskEmissive: new THREE.Color(0xff8018),
    });
    for (const gz of [-12.5, 12.5]) {
      addMasonryGable(wsh, {
        span: 9.2,
        peak: 4.5,
        x: 10.93,
        y: 11.5,
        z: gz,
        rotY: Math.PI / 2,
        mat: mats.stoneBuff,
        copingMat: mats.limestone,
        wallH: 11.5,
      });
      addArchedWindow(wsh, {
        x: 11.13,
        y: 13.2,
        z: gz,
        rotY: Math.PI / 2,
        w: 0.95,
        h: 2.0,
        style: 'lancet',
        glassMat: darkGlassMat,
        frameMat: mats.limestone,
        mullionMat: mats.stoneTrim,
      });
      addBox(wsh, 0.6, 0.5, 0.6, mats.limestone, 10.9, 11.6, gz - 4.65);
      addBox(wsh, 0.6, 0.5, 0.6, mats.limestone, 10.9, 11.6, gz + 4.65);
    }
    for (const wz of [-12.5, 0, 12.5]) {
      const isMain = wz === 0;
      const wH = isMain ? 7.6 : 4.8;
      const wW = isMain ? 4.2 : 2.6;
      const wY = isMain ? 9.6 : 7.8;
      const fx = isMain ? 10.35 : 10.55;
      // Limestone Gothic frame, sill & hood molding
      addBox(wsh, 0.55, wH + 0.7, wW + 0.7, mats.stoneTrim, fx - 0.1, wY, wz);
      addBox(wsh, 0.72, 0.26, wW + 1.0, mats.stoneTrim, fx + 0.02, wY + wH / 2 + 0.36, wz);
      addBox(wsh, 0.72, 0.24, wW + 0.9, mats.stoneTrim, fx + 0.02, wY - wH / 2 - 0.32, wz);
      addBox(wsh, 0.35, wH, wW, darkGlassMat, fx + 0.12, wY, wz, false, false);
      // Gothic vertical stone mullions & horizontal transoms
      for (const mo of [-wW * 0.26, 0, wW * 0.26]) {
        addBox(wsh, 0.42, wH, 0.16, mats.stoneTrim, fx + 0.16, wY, wz + mo, false, false);
      }
      addBox(wsh, 0.42, 0.18, wW, mats.stoneTrim, fx + 0.16, wY + wH * 0.15, wz, false, false);
      addBox(wsh, 0.42, 0.18, wW, mats.stoneTrim, fx + 0.16, wY - wH * 0.18, wz, false, false);
      // Stepped stone buttresses with sloped weatherings flanking each gable
      for (const bSign of [-1, 1]) {
        const bz = wz + bSign * wW * 0.75;
        addBox(wsh, 1.55, 6.2, 1.15, mats.stoneBuff, fx - 0.25, 3.1, bz);
        addBox(wsh, 1.65, 0.22, 1.25, mats.stoneTrim, fx - 0.22, 6.25, bz);
        addBox(wsh, 1.15, 6.0, 0.95, mats.stoneBuff, fx - 0.42, 9.2, bz);
        addBox(wsh, 1.25, 0.22, 1.05, mats.stoneTrim, fx - 0.4, 12.25, bz);
      }
    }

    // Carved Limestone Main Entrance Portal, Gothic Shields Frieze, Recessed Doors, 3 Granite Steps & Iron Handrails
    addBox(wsh, 1.5, 4.7, 5.4, mats.stoneTrim, 10.4, 2.4, 0);
    addBox(wsh, 1.75, 0.35, 5.8, mats.stoneTrim, 10.5, 4.82, 0);
    // Iconic carved limestone Cornell college shields frieze above main Ho Plaza entrance
    for (const sz of [-1.8, -0.9, 0, 0.9, 1.8]) {
      addBox(wsh, 0.16, 0.52, 0.42, mats.limestone, 11.2, 4.32, sz, false, false);
    }
    // Tudor/Gothic arch hood molding & copper entrance sconces flanking doors
    const wshArch = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.18, 6, 16, Math.PI), mats.limestone);
    wshArch.position.set(11.15, 2.65, 0);
    wshArch.rotation.y = Math.PI / 2;
    wsh.add(wshArch);
    const wshTymp = new THREE.Mesh(new THREE.CircleGeometry(1.52, 16, 0, Math.PI), darkGlassMat);
    wshTymp.position.set(11.18, 2.65, 0);
    wshTymp.rotation.y = Math.PI / 2;
    wsh.add(wshTymp);
    for (const lz of [-2.25, 2.25]) {
      addBox(wsh, 0.24, 0.56, 0.24, mats.darkBronze, 11.26, 2.9, lz, false, false);
      addBox(wsh, 0.16, 0.34, 0.16, mats.lampGlow, 11.34, 2.9, lz, false, false);
    }
    // Recessed Collegiate Gothic double doors strictly below the arch springline (no square corners poking out!)
    addBox(wsh, 0.45, 2.45, 3.16, mats.darkBronze, 10.95, 1.42, 0, false, false);
    addBox(wsh, 0.35, 2.15, 2.65, darkGlassMat, 11.12, 1.42, 0, false, false);
    addBox(wsh, 0.14, 2.45, 0.14, mats.stoneTrim, 11.24, 1.42, 0, false, false);
    const wshStepGround = ctx.getHeight(x + 12.8, z) - y;
    addStepsWithRails(wsh, mats.stoneTrim, mats.darkBronze, {
      x: 11.2,
      y: Math.min(0, wshStepGround) - 0.05,
      z: 0,
      width: 6.4,
      run: 2.2,
      height: Math.max(0.75, 0.85 - Math.min(0, wshStepGround)),
      steps: 3,
      facing: '+X',
    });
    // Flanking stone planters & benches on Ho Plaza forecourt
    addStonePlanter(wsh, mats.stoneTrim, mats.foliageMain, 12.6, ctx.getHeight(x + 12.6, z - 4.4) - y, -4.4);
    addStonePlanter(wsh, mats.stoneTrim, mats.foliageMain, 12.6, ctx.getHeight(x + 12.6, z + 4.4) - y, 4.4);

    // Angled US Flag mounted on Willard Straight Hall Ho Plaza gable (textured Stars & Stripes)
    const usPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.2, 6), mats.darkBronze);
    usPole.position.set(11.6, 8.6, -3.2);
    usPole.rotation.z = -0.65;
    wsh.add(usPole);
    const usFlag = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.12, 0.05), mats.usFlag);
    usFlag.position.set(12.6, 9.2, -3.2);
    usFlag.rotation.z = -0.35;
    wsh.add(usFlag);

    // East-facing Collegiate Gothic stone terrace apron, knee walls & wrought-iron picket balustrades grounded to Ho Plaza slope
    const terraceY = ctx.getHeight(x + 13.0, z) - y;
    addBox(wsh, 5.4, 2.2, 34.0, mats.stoneTrim, 13.2, terraceY - 1.05, 0);
    addBox(wsh, 0.55, 1.05, 9.5, mats.stoneTrim, 11.2, terraceY + 0.52, -9.0);
    addBox(wsh, 0.55, 1.05, 5.4, mats.stoneTrim, 11.2, terraceY + 0.52, 6.9);
    for (const [zStart, zEnd] of [[-13.55, -4.45], [4.35, 9.45]]) {
      const spanLen = zEnd - zStart;
      const zMid = (zStart + zEnd) * 0.5;
      const railBase = terraceY + 1.05;
      addBox(wsh, 0.08, 0.06, spanLen, mats.darkBronze, 11.2, railBase + 0.62, zMid, false, false);
      addBox(wsh, 0.07, 0.05, spanLen, mats.darkBronze, 11.2, railBase + 0.08, zMid, false, false);
      const pickets = Math.max(4, Math.round(spanLen / 0.46));
      for (let pi = 0; pi <= pickets; pi++) {
        const pz = zStart + (spanLen * pi) / pickets;
        const isPost = pi === 0 || pi === pickets || pi % 6 === 0;
        addBox(wsh, isPost ? 0.08 : 0.04, 0.60, isPost ? 0.08 : 0.04, mats.darkBronze, 11.2, railBase + 0.34, pz, false, false);
      }
    }

    // Okenshields dining entrance archway, recessed bronze-mullioned doors, steps & sign on south-east wing
    const okenGround = ctx.getHeight(x + 12.5, z + 12.5) - y;
    addBox(wsh, 2.6, 4.4, 5.6, mats.stoneTrim, 10.8, okenGround + 2.2, 12.5);
    addBox(wsh, 0.5, 3.25, 3.8, mats.darkBronze, 12.02, okenGround + 1.72, 12.5, false, false);
    addBox(wsh, 0.3, 2.85, 3.2, darkGlassMat, 12.16, okenGround + 1.65, 12.5, false, false);
    // Warm dining-hall interior transom glow & vertical door mullions
    addBox(wsh, 0.24, 0.58, 3.1, mats.warmWindow, 12.2, okenGround + 2.75, 12.5, false, false);
    for (const mz of [11.6, 12.5, 13.4]) {
      addBox(wsh, 0.16, 2.95, 0.12, mats.darkBronze, 12.26, okenGround + 1.65, mz, false, false);
    }
    const okenSignMat = makeSignMaterial(ctx, 'OKENSHIELDS', '#111111', '#FFFFFF', 512, 128);
    const okenSign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.95, 4.4), okenSignMat);
    okenSign.position.set(12.2, okenGround + 3.95, 12.5);
    wsh.add(okenSign);
    addStepsWithRails(wsh, mats.stoneTrim, mats.darkBronze, {
      x: 12.1,
      y: okenGround - 0.1,
      z: 12.5,
      width: 4.8,
      run: 1.8,
      height: 0.65,
      steps: 2,
      facing: '+X',
    });
    // East Ho Plaza forecourt bronze step-nosing wear strips & cast-iron boot-scrapers (clear of foot traffic)
    {
      const okenNosGeo = new THREE.BoxGeometry(0.055, 0.022, 4.72);
      for (let si = 0; si < 2; si++) {
        addShared(wsh, okenNosGeo, mats.bronze, 12.1 + (si + 1) * 0.9 - 0.03, okenGround - 0.1 + 0.65 - si * 0.325 + 0.012, 12.5, false, true);
      }
      addBox(wsh, 0.06, 0.024, 33.4, mats.bronze, 15.86, terraceY + 0.06, 0, false, true);
      const scrapBaseGeo = new THREE.BoxGeometry(0.38, 0.06, 0.44);
      const scrapPostGeo = new THREE.BoxGeometry(0.035, 0.18, 0.035);
      const scrapBladeGeo = new THREE.BoxGeometry(0.02, 0.065, 0.34);
      const addBootScraper = (sx, sy, sz) => {
        addShared(wsh, scrapBaseGeo, mats.granite, sx, sy + 0.02, sz, false, true);
        addShared(wsh, scrapPostGeo, mats.darkBronze, sx, sy + 0.13, sz - 0.16, false, false);
        addShared(wsh, scrapPostGeo, mats.darkBronze, sx, sy + 0.13, sz + 0.16, false, false);
        addShared(wsh, scrapBladeGeo, mats.darkBronze, sx, sy + 0.13, sz, false, false);
      };
      addBootScraper(13.85, okenGround - 0.04, 9.75);
      addBootScraper(13.85, okenGround - 0.04, 15.25);
      addBootScraper(14.55, terraceY + 0.04, -3.55);
      addBootScraper(14.55, terraceY + 0.04, 3.55);
    }

    // West elevation over Libe Slope: Memorial Room window wall
    const addWestWindow = (opts) => {
      const win = addArchedWindow(wsh, {
        rotY: -Math.PI / 2, glassMat: darkGlassMat, frameMat: mats.limestone, mullionMat: mats.stoneTrim, ...opts,
      });
      // One leaded-glass tile per window instead of one per metre
      const uv = win.children.find((ch) => ch.material === darkGlassMat).geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) / opts.w + 0.5, uv.getY(i) / opts.h + 0.5);
      }
    };
    for (const wz of [-10.4, -5.2, 0, 5.2, 10.4]) {
      addWestWindow({ x: -12.04, y: 7.4, z: wz, w: 2.4, h: 6.0, style: 'lancet' });
    }
    for (const wz of [-15.4, 15.4]) {
      addWestWindow({ x: -12.04, y: 6.4, z: wz, w: 1.3, h: 3.0, style: 'lancet' });
    }
    addBox(wsh, 0.3, 0.28, 34.8, mats.stoneTrim, -12.1, 3.75, 0);
    const terraceDoorGeo = new THREE.BoxGeometry(0.3, 2.9, 2.3);
    const terraceDoorGlassGeo = new THREE.BoxGeometry(0.12, 2.6, 1.9);
    const terraceDoorMullionGeo = new THREE.BoxGeometry(0.08, 2.6, 0.1);
    for (const dz of [-5.2, 5.2]) {
      addShared(wsh, terraceDoorGeo, mats.darkBronze, -12.1, 1.85, dz, false, false);
      addShared(wsh, terraceDoorGlassGeo, darkGlassMat, -12.27, 1.75, dz, false, false);
      addShared(wsh, terraceDoorMullionGeo, mats.stoneTrim, -12.36, 1.75, dz, false, false);
    }
    const westButtressGeo = new THREE.BoxGeometry(0.9, 9.4, 1.0);
    const westButtressCapGeo = new THREE.BoxGeometry(1.1, 0.22, 1.2);
    for (const bz of [-13.0, -7.8, -2.6, 2.6, 7.8, 13.0]) {
      addShared(wsh, westButtressGeo, mats.stoneBuff, -12.45, 5.0, bz);
      addShared(wsh, westButtressCapGeo, mats.stoneTrim, -12.45, 9.8, bz);
    }
    for (const dz of [-6.8, 6.8]) {
      const wDormer = new THREE.Group();
      wDormer.position.set(-7.4, 14.1, dz);
      wDormer.rotation.y = -Math.PI / 2;
      addBox(wDormer, 2.0, 1.75, 1.7, mats.llenrocStone, 0, 0.85, 0);
      addBox(wDormer, 1.05, 1.15, 0.2, mats.warmWindow, 0, 0.88, 0.82, false, false);
      const wdRoof = makeGableRoof(2.2, 1.95, 1.1, mats.roofSlate);
      wdRoof.position.set(0, 1.72, 0);
      wDormer.add(wdRoof);
      wsh.add(wDormer);
    }

    // Ivy Terrace: retaining mass, granite deck, coped parapets & lower-storey windows
    addBox(wsh, 6.4, 9.8, 27.0, mats.llenrocStone, -17.25, -4.6, 0);
    addBox(wsh, 8.0, 0.12, 26.6, mats.granite, -16.3, 0.34, 0, false, true);
    addBox(wsh, 0.5, 1.0, 27.0, mats.llenrocStone, -20.2, 0.8, 0);
    addBox(wsh, 0.66, 0.14, 27.2, mats.stoneTrim, -20.2, 1.37, 0);
    for (const ez of [-13.25, 13.25]) {
      addBox(wsh, 7.03, 1.0, 0.5, mats.llenrocStone, -16.435, 0.8, ez);
      addBox(wsh, 6.92, 0.14, 0.66, mats.stoneTrim, -16.41, 1.37, ez);
    }
    for (const wz of [-10, -5, 0, 5, 10]) {
      addWestWindow({ x: -20.47, y: -2.9, z: wz, w: 1.5, h: 2.8, style: 'round' });
    }

    // Ivy spilling over the parapet between the lower windows
    const ivyDummy = new THREE.Object3D();
    const ivyCount = 72;
    const ivy = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.42, 0), mats.foliageMain, ivyCount);
    const ivyStrips = [-7.5, -2.5, 2.5, 7.5];
    for (let i = 0; i < ivyCount; i++) {
      const stripZ = ivyStrips[i % 4];
      const step = Math.floor(i / 4);
      const drop = step / (ivyCount / 4 - 1);
      const across = ((step * 0.618 + (i % 4) * 0.29) % 1) - 0.5;
      const size = 0.82 + ((i * 7) % 5) * 0.09;
      ivyDummy.position.set(-20.5, 1.3 - drop * 3.1, stripZ + across * 1.8 * (1 - drop * 0.45));
      ivyDummy.rotation.set((i % 7) * 0.4, 0, 0);
      ivyDummy.scale.set(0.35, 0.8 * size, 1.1 * size);
      ivyDummy.updateMatrix();
      ivy.setMatrixAt(i, ivyDummy.matrix);
    }
    ivy.instanceMatrix.needsUpdate = true;
    ivy.computeBoundingSphere();
    enableShadows(ivy, false, true);
    wsh.add(ivy);

    // Terrace dining: banquette tables, umbrellas & slope-facing high-top bar (door bays z = +-(4.1..6.3) stay clear)
    const terraceTopGeo = new THREE.BoxGeometry(0.9, 0.06, 0.9);
    const terracePostGeo = new THREE.CylinderGeometry(0.05, 0.07, 0.7, 6);
    const banquetteGeo = new THREE.BoxGeometry(0.5, 0.42, 1.4);
    const terraceUmbrellaGeo = new THREE.ConeGeometry(1.25, 0.5, 8);
    const terraceUmbrellaPoleGeo = new THREE.CylinderGeometry(0.035, 0.035, 2.75, 6);
    for (const tz of [-10, -7.4, 7.4, 10]) {
      addShared(wsh, terraceTopGeo, mats.benchWood, -16.6, 1.11, tz);
      addShared(wsh, terracePostGeo, mats.darkBronze, -16.6, 0.74, tz, false, false);
      for (const sx of [-17.5, -15.7]) {
        addShared(wsh, banquetteGeo, mats.benchWood, sx, 0.61, tz);
      }
      if (Math.abs(tz) === 10) {
        addShared(wsh, terraceUmbrellaPoleGeo, mats.darkBronze, -16.6, 1.77, tz, false, false);
        addShared(wsh, terraceUmbrellaGeo, mats.carnelian, -16.6, 2.95, tz);
      }
    }
    addBox(wsh, 0.62, 0.08, 7.6, mats.benchWood, -19.5, 1.5, 0);
    const barLegGeo = new THREE.BoxGeometry(0.1, 1.08, 0.1);
    for (const lz of [-3.4, 0, 3.4]) {
      addShared(wsh, barLegGeo, mats.darkBronze, -19.5, 0.93, lz, false, false);
    }
    const stoolSeatGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10);
    const stoolPostGeo = new THREE.CylinderGeometry(0.035, 0.16, 0.7, 8);
    for (let i = 0; i < 6; i++) {
      const sz = -3.25 + i * 1.3;
      addShared(wsh, stoolSeatGeo, mats.benchWood, -18.8, 1.12, sz);
      addShared(wsh, stoolPostGeo, mats.darkBronze, -18.8, 0.75, sz, false, false);
    }

    // String lights sagging between four parapet poles
    const lightPoleGeo = new THREE.CylinderGeometry(0.04, 0.05, 3.0, 7);
    const lightPoleZ = [-12.3, -4.1, 4.1, 12.3];
    for (const pz of lightPoleZ) {
      addShared(wsh, lightPoleGeo, mats.darkBronze, -20.2, 2.94, pz);
    }
    const cordSegs = 6;
    const bulbsPerSpan = 8;
    const cordSag = 0.35;
    const cordY = (t) => 4.38 - 4 * cordSag * t * (1 - t);
    const cordGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 4);
    const terraceBulbs = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.07, 8, 6),
      mats.lampGlow,
      (lightPoleZ.length - 1) * bulbsPerSpan
    );
    const bulbMatrix = new THREE.Matrix4();
    for (let s = 0; s < lightPoleZ.length - 1; s++) {
      const z0 = lightPoleZ[s];
      const spanLen = lightPoleZ[s + 1] - z0;
      for (let i = 0; i < cordSegs; i++) {
        const dy = cordY((i + 1) / cordSegs) - cordY(i / cordSegs);
        const dz = spanLen / cordSegs;
        const cord = addShared(
          wsh, cordGeo, mats.darkBronze,
          -20.2, (cordY((i + 1) / cordSegs) + cordY(i / cordSegs)) / 2, z0 + (i + 0.5) * dz,
          false, false
        );
        cord.scale.y = Math.hypot(dy, dz) + 0.02;
        cord.rotation.x = Math.atan2(dz, dy);
      }
      for (let i = 0; i < bulbsPerSpan; i++) {
        const t = (i + 0.5) / bulbsPerSpan;
        bulbMatrix.makeTranslation(-20.2, cordY(t) - 0.08, z0 + spanLen * t);
        terraceBulbs.setMatrixAt(s * bulbsPerSpan + i, bulbMatrix);
      }
    }
    terraceBulbs.instanceMatrix.needsUpdate = true;
    terraceBulbs.computeBoundingSphere();
    enableShadows(terraceBulbs, false, false);
    wsh.add(terraceBulbs);

    // Ivy Terrace micro-detail: (1) carved limestone corbel brackets under western parapet coping
    {
      const corbelCount = 15;
      const corbelInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.24, 0.16), mats.stoneTrim, corbelCount);
      const cDummy = new THREE.Object3D();
      for (let i = 0; i < corbelCount; i++) {
        cDummy.position.set(-20.42, 1.18, -12.6 + i * 1.8);
        cDummy.rotation.set(0, 0, 0);
        cDummy.scale.set(1, 1, 1);
        cDummy.updateMatrix();
        corbelInst.setMatrixAt(i, cDummy.matrix);
      }
      corbelInst.instanceMatrix.needsUpdate = true;
      corbelInst.computeBoundingSphere();
      enableShadows(corbelInst, false, true);
      wsh.add(corbelInst);
    }
    // (2) Bronze-collar dusk parapet lanterns capping the 4 string-light posts (0 PointLights)
    const pLanternCollarGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.08, 8);
    const pLanternCapGeo = new THREE.ConeGeometry(0.14, 0.12, 8);
    for (const pz of lightPoleZ) {
      addShared(wsh, pLanternCollarGeo, mats.bronze, -20.2, 1.48, pz, false, false);
      addShared(wsh, pLanternCollarGeo, mats.bronze, -20.2, 4.46, pz, false, false);
      addHaloSphere(wsh, 0.11, mats.lampGlow, -20.2, 4.58, pz, 1, 1.15, 1, 10, 8);
      addHaloSphere(wsh, 0.42, warmHaloMat, -20.2, 4.58, pz, 1, 1, 1, 10, 8);
      addShared(wsh, pLanternCapGeo, mats.darkBronze, -20.2, 4.74, pz, false, false);
    }
    // (3) Weathered terracotta/limestone boxwood urns flanking terrace door bays (door bays z = +-(4.1..6.3) strictly clear)
    const urnBaseGeo = new THREE.BoxGeometry(0.46, 0.14, 0.46);
    const urnBowlGeo = new THREE.CylinderGeometry(0.24, 0.14, 0.46, 10);
    const urnRimGeo = new THREE.CylinderGeometry(0.27, 0.24, 0.07, 10);
    const urnBushGeo = new THREE.DodecahedronGeometry(0.28, 1);
    for (const uz of [-6.55, -3.85, 3.85, 6.55]) {
      addShared(wsh, urnBaseGeo, mats.stoneTrim, -12.75, 0.47, uz);
      addShared(wsh, urnBowlGeo, mats.roofTerracotta, -12.75, 0.77, uz);
      addShared(wsh, urnRimGeo, mats.stoneTrim, -12.75, 1.03, uz, false, true);
      addShared(wsh, urnBushGeo, mats.foliageMain, -12.75, 1.24, uz);
    }
    // (4) Tabletop café micro-detail (mugs, plates, menus, brass dusk votive lanterns) flush at y=1.14 (tables) and y=1.54 (bar)
    const mugGeo = new THREE.CylinderGeometry(0.042, 0.036, 0.095, 8);
    const plateGeo = new THREE.CylinderGeometry(0.11, 0.085, 0.016, 12);
    const menuGeo = new THREE.BoxGeometry(0.18, 0.018, 0.24);
    const candleBaseGeo = new THREE.CylinderGeometry(0.048, 0.056, 0.03, 8);
    const candleGlassGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.11, 8);
    const candleCapGeo = new THREE.ConeGeometry(0.052, 0.045, 8);
    const addCafeCandle = (cx, surfaceY, cz) => {
      addShared(wsh, candleBaseGeo, mats.polishedBronze, cx, surfaceY + 0.015, cz, false, false);
      addShared(wsh, candleGlassGeo, mats.lampGlow, cx, surfaceY + 0.085, cz, false, false);
      addShared(wsh, candleCapGeo, mats.darkBronze, cx, surfaceY + 0.162, cz, false, false);
      addHaloSphere(wsh, 0.19, warmHaloMat, cx, surfaceY + 0.095, cz, 1, 1, 1, 8, 6);
    };
    for (const tz of [-10, -7.4, 7.4, 10]) {
      addCafeCandle(-16.6, 1.14, tz);
      addShared(wsh, plateGeo, mats.crispWhite, -16.84, 1.14 + 0.008, tz + 0.16, false, false);
      addShared(wsh, plateGeo, mats.crispWhite, -16.36, 1.14 + 0.008, tz - 0.16, false, false);
      addShared(wsh, mugGeo, mats.crispWhite, -16.82, 1.14 + 0.0475, tz - 0.18, false, false);
      addShared(wsh, mugGeo, mats.crispWhite, -16.38, 1.14 + 0.0475, tz + 0.20, false, false);
      const m = addShared(wsh, menuGeo, tz > 0 ? mats.carnelian : mats.crispWhite, -16.42, 1.14 + 0.009, tz - 0.22, false, false);
      m.rotation.y = tz > 0 ? 0.22 : -0.18;
    }
    // Slope-facing high-top bar brushed-bronze tubular footrail at y=0.62, bar-edge menu holders & warm votives
    {
      const footRailGeo = new THREE.CylinderGeometry(0.022, 0.022, 7.2, 8);
      footRailGeo.rotateX(Math.PI / 2);
      addShared(wsh, footRailGeo, mats.polishedBronze, -19.16, 0.62, 0, false, false);
      const brkGeo = new THREE.BoxGeometry(0.36, 0.03, 0.03);
      const postGeo = new THREE.CylinderGeometry(0.018, 0.022, 0.22, 6);
      for (const fz of [-3.4, -1.7, 0, 1.7, 3.4]) {
        addShared(wsh, brkGeo, mats.darkBronze, -19.34, 0.62, fz, false, false);
        addShared(wsh, postGeo, mats.darkBronze, -19.16, 0.51, fz, false, false);
      }
      const holderBaseGeo = new THREE.BoxGeometry(0.06, 0.024, 0.14);
      const holderCardGeo = new THREE.BoxGeometry(0.016, 0.18, 0.13);
      for (const hz of [-1.95, 0.65, 3.1]) {
        addShared(wsh, holderBaseGeo, mats.darkBronze, -19.68, 1.552, hz, false, false);
        const card = addShared(wsh, holderCardGeo, mats.crispWhite, -19.68, 1.64, hz, false, false);
        card.rotation.z = -0.18;
      }
    }
    for (const bz of [-2.6, 0, 2.6]) {
      addCafeCandle(-19.52, 1.54, bz);
      addShared(wsh, mugGeo, mats.crispWhite, -19.44, 1.54 + 0.0475, bz + 0.55, false, false);
      const bm = addShared(wsh, menuGeo, mats.carnelian, -19.46, 1.54 + 0.009, bz - 0.48, false, false);
      bm.rotation.y = 0.14;
    }
    // (5) Carved limestone pier caps & wrought-iron Gothic bracket lanterns crowning north & south Ivy Terrace parapet end-piers
    {
      const pierPlinthGeo = new THREE.BoxGeometry(0.76, 0.34, 0.76);
      const pierCapGeo = new THREE.BoxGeometry(0.86, 0.11, 0.86);
      const pierSpireGeo = new THREE.ConeGeometry(0.24, 0.18, 4);
      const cagePostGeo = new THREE.BoxGeometry(0.028, 0.38, 0.028);
      const cageTopGeo = new THREE.ConeGeometry(0.22, 0.18, 4);
      const lanternCoreGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.32, 8);
      for (const ez of [-13.25, 13.25]) {
        addShared(wsh, pierPlinthGeo, mats.llenrocStone, -20.2, 1.61, ez);
        addShared(wsh, pierCapGeo, mats.stoneTrim, -20.2, 1.835, ez);
        const sp = addShared(wsh, pierSpireGeo, mats.limestone, -20.2, 1.98, ez, false, true);
        sp.rotation.y = Math.PI / 4;
        addBox(wsh, 0.28, 0.08, 0.28, mats.darkBronze, -20.2, 2.09, ez, false, false);
        for (const ox of [-0.12, 0.12]) {
          for (const oz of [-0.12, 0.12]) {
            addShared(wsh, cagePostGeo, mats.darkBronze, -20.2 + ox, 2.32, ez + oz, false, false);
          }
        }
        addShared(wsh, lanternCoreGeo, mats.lampGlow, -20.2, 2.32, ez, false, false);
        addHaloSphere(wsh, 0.44, warmHaloMat, -20.2, 2.34, ez, 1, 1, 1, 10, 8);
        const ct = addShared(wsh, cageTopGeo, mats.darkBronze, -20.2, 2.6, ez, false, false);
        ct.rotation.y = Math.PI / 4;
      }
    }

    // "HO PLAZA" monument sign on the plaza forecourt (grounded to exact terrain!)
    const hoSignY = ctx.getHeight(x + 18.5, z - 5.5) - y;
    const hoSignGroup = new THREE.Group();
    hoSignGroup.position.set(18.5, hoSignY, -5.5);
    addBox(hoSignGroup, 0.7, 1.6, 5.2, mats.llenrocStone, 0, 0.55, 0);
    addBox(hoSignGroup, 0.84, 0.16, 5.35, mats.stoneTrim, 0, 1.38, 0);
    const hoSignMat = makeSignMaterial(ctx, 'HO PLAZA', '#B31B1B', '#FFFFFF', 512, 128);
    const hoBoard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 4.8), hoSignMat);
    hoBoard.position.set(0, 2.1, 0);
    enableShadows(hoBoard);
    hoSignGroup.add(hoBoard);
    wsh.add(hoSignGroup);

    // Tall flagpole with animated Carnelian-red banner (grounded to exact terrain!)
    const flagY = ctx.getHeight(x + 18.5, z + 4.5) - y;
    addCyl(wsh, 0.28, 0.35, 0.55, 8, mats.stoneTrim, 18.5, flagY + 0.2, 4.5);
    addCyl(wsh, 0.09, 0.14, 10.5, 8, mats.darkBronze, 18.5, flagY + 5.5, 4.5);
    const flagPivot = new THREE.Group();
    flagPivot.position.set(18.5, flagY + 9.7, 4.5);
    const flagBanner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 2.6), mats.carnelian);
    flagBanner.position.set(0, 0, 1.35);
    flagPivot.add(flagBanner);
    wsh.add(flagPivot);
    hoPlazaFlag = flagPivot;

    // Ho Plaza forecourt benches & campus bike rack
    addCampusBench(wsh, mats.benchWood, mats.darkBronze, 16.5, ctx.getHeight(x + 16.5, z - 10.5) - y, -10.5, -Math.PI / 2);
    addCampusBench(wsh, mats.benchWood, mats.darkBronze, 16.5, ctx.getHeight(x + 16.5, z + 8.0) - y, 8.0, -Math.PI / 2);
    addBikeRack(wsh, mats.darkBronze, 15.2, ctx.getHeight(x + 15.2, z - 14.5) - y, -14.5, Math.PI / 2, 5);

    // Flanking entry lantern globes & soft additive Ho Plaza / WSH entrance aura (0 PointLights)
    for (const lz of [-2.25, 2.25]) {
      addHaloSphere(wsh, 0.22, mats.lampGlow, 11.42, 2.9, lz, 1, 1, 1, 10, 8);
      addHaloSphere(wsh, 0.65, warmHaloMat, 11.42, 2.9, lz, 1, 1, 1, 10, 8);
    }
    addHaloSphere(wsh, 3.4, warmHaloMat, 13.5, 4.8, 2.0, 1, 1, 1, 12, 8);

    group.add(wsh);
    anchors.willardStraightHall = new THREE.Vector3(x, y + 14.0, z);
    anchors.hoPlaza = new THREE.Vector3(x + 17.5, y + 1.5, z);
  }

  // =========================================================================
  // 7b. SAGE CHAPEL (x = 85, z = 115)
  // =========================================================================
  {
    const x = 85;
    const z = 115;
    const y = ctx.getHeight(x, z);
    const sage = new THREE.Group();
    sage.name = 'SageChapel';
    sage.position.set(x, y, z);

    // Sunk stone foundation (-3.5m)
    addBox(sage, 30.0, 4.5, 17.5, mats.stoneDark, 0, -1.25, 0);
    addBox(sage, 14.5, 4.5, 26.5, mats.stoneDark, 1.5, -1.25, 0);

    // Red-brick High Victorian Gothic nave (east-west) & transept (north-south) with size-consistent brick UVs & polychrome belt courses
    addScaledBox(sage, 28.0, 10.5, 15.0, mats.brickRed, 0, 6.25, 0, 1.6);
    addScaledBox(sage, 28.4, 0.36, 15.4, mats.stoneTrim, 0, 1.4, 0, 2.4);
    addScaledBox(sage, 28.4, 0.32, 15.4, mats.stoneTrim, 0, 5.4, 0, 2.4);
    addScaledBox(sage, 28.5, 0.42, 15.5, mats.stoneTrim, 0, 11.35, 0, 2.4);
    addScaledBox(sage, 12.5, 10.5, 24.5, mats.brickRed, 1.5, 6.25, 0, 1.6);
    addScaledBox(sage, 12.9, 0.36, 24.9, mats.stoneTrim, 1.5, 1.4, 0, 2.4);
    addScaledBox(sage, 12.9, 0.32, 24.9, mats.stoneTrim, 1.5, 5.4, 0, 2.4);
    addScaledBox(sage, 13.0, 0.42, 25.0, mats.stoneTrim, 1.5, 11.35, 0, 2.4);

    // Polychrome Victorian Gothic dark brick & limestone banding on nave and transept
    for (const bandY of [3.3, 7.5, 9.6]) {
      addBox(sage, 28.06, 0.16, 15.06, mats.brickDark, 0, bandY, 0, false, true);
      addBox(sage, 28.06, 0.10, 15.06, mats.limestone, 0, bandY + 0.17, 0, false, true);
      addBox(sage, 12.56, 0.16, 24.56, mats.brickDark, 1.5, bandY, 0, false, true);
      addBox(sage, 12.56, 0.10, 24.56, mats.limestone, 1.5, bandY + 0.17, 0, false, true);
    }

    // Steep dark-slate pitched roofs shortened inside the masonry gables
    const naveRoof = makeGableRoof(16.0, 27.8, 7.2, mats.roofSlate);
    naveRoof.rotation.y = Math.PI / 2;
    naveRoof.position.set(0, 11.5, 0);
    sage.add(naveRoof);

    const transeptRoof = makeGableRoof(13.5, 24.2, 6.8, mats.roofSlate);
    transeptRoof.position.set(1.5, 11.5, 0);
    sage.add(transeptRoof);

    // Wrought-iron ridge cresting; the transept runs stop short of the taller nave ridge
    addRoofCrest(sage, -13.2, 0, 13.2, 0, 18.7);
    for (const side of [-1, 1]) {
      addRoofCrest(sage, 1.5, side * 0.85, 1.5, side * 11.5, 18.3, 0.54);
      addApexFinial(sage, side * 13.9, 18.6, 0, Math.PI / 2);
      addApexFinial(sage, 1.5, 18.2, side * 12.15, 0);
    }

    // Brick masonry gables with stone coping on west/east nave and north/south transept ends
    addMasonryGable(sage, {
      span: 15.0,
      peak: 6.75,
      thickness: 0.3,
      x: -13.9,
      y: 11.5,
      z: 0,
      rotY: -Math.PI / 2,
      mat: mats.brickRed,
      copingMat: mats.stoneTrim,
      wallH: 10.5,
    });
    addMasonryGable(sage, {
      span: 15.0,
      peak: 6.75,
      thickness: 0.3,
      x: 13.9,
      y: 11.5,
      z: 0,
      rotY: Math.PI / 2,
      mat: mats.brickRed,
      copingMat: mats.stoneTrim,
      wallH: 10.5,
    });
    addMasonryGable(sage, {
      span: 12.5,
      peak: 6.3,
      thickness: 0.3,
      x: 1.5,
      y: 11.5,
      z: 12.15,
      rotY: 0,
      mat: mats.brickRed,
      copingMat: mats.stoneTrim,
      wallH: 10.5,
    });
    addMasonryGable(sage, {
      span: 12.5,
      peak: 6.3,
      thickness: 0.3,
      x: 1.5,
      y: 11.5,
      z: -12.15,
      rotY: Math.PI,
      mat: mats.brickRed,
      copingMat: mats.stoneTrim,
      wallH: 10.5,
    });

    // Transept end triple stained-glass lancets & gable oculus windows (oculi share the Rose Window glass)
    const roseTex = makeRoseWindowTexture(ctx);
    const roseMat = new THREE.MeshStandardMaterial({
      map: roseTex || undefined,
      color: 0xb4b4b4,
      emissive: 0xffc278,
      emissiveMap: roseTex || undefined,
      emissiveIntensity: 0.2,
      roughness: 0.3,
    });
    nightEmissiveMats.push({ mat: roseMat, day: 0.2, sunset: 0.76, night: 1.16 });
    const transeptOculusGeo = new THREE.CircleGeometry(0.8, 20);
    const transeptOculusRingGeo = new THREE.TorusGeometry(0.88, 0.12, 6, 20);
    for (const side of [1, -1]) {
      const rotY = side > 0 ? 0 : Math.PI;
      const tz = side * 12.33;
      addArchedWindow(sage, {
        x: 1.5,
        y: 6.9,
        z: tz,
        rotY,
        w: 1.6,
        h: 5.4,
        style: 'lancet',
        glassMat: mats.stainedGlass,
        frameMat: mats.stoneTrim,
        mullionMat: mats.darkBronze,
        framePad: 0.2,
        frameDepth: 0.16,
      });
      for (const lx of [-0.7, 3.7]) {
        addArchedWindow(sage, {
          x: lx,
          y: 6.3,
          z: tz,
          rotY,
          w: 1.1,
          h: 4.0,
          style: 'lancet',
          glassMat: mats.stainedGlass,
          frameMat: mats.stoneTrim,
          mullionMat: mats.darkBronze,
          framePad: 0.18,
          frameDepth: 0.16,
        });
      }
      const oculus = new THREE.Mesh(transeptOculusGeo, roseMat);
      oculus.position.set(1.5, 13.6, side * 12.36);
      oculus.rotation.y = rotY;
      sage.add(oculus);
      const oculusRing = new THREE.Mesh(transeptOculusRingGeo, mats.stoneTrim);
      oculusRing.position.set(1.5, 13.6, side * 12.36);
      oculusRing.rotation.y = rotY;
      sage.add(oculusRing);
    }

    // Stepped nave buttresses with sloped stone caps, mid-height weatherings & lead cames on lancets
    const buttressCapGeo = new THREE.BoxGeometry(0.95, 0.22, 1.35);
    const buttressWeathGeo = new THREE.BoxGeometry(1.12, 0.18, 0.68);
    for (const bx of [-10.5, -5.5, 8.5, 12.0]) {
      for (const side of [1, -1]) {
        addScaledBox(sage, 0.9, 10.0, 1.2, mats.stoneTrim, bx, 5.8, side * 7.7, 2.4);
        const cap = new THREE.Mesh(buttressCapGeo, mats.stoneTrim);
        cap.position.set(bx, 10.95, side * 7.75);
        cap.rotation.x = side * 0.5;
        enableShadows(cap, true, true);
        sage.add(cap);
        addBox(sage, 1.05, 4.6, 0.5, mats.stoneTrim, bx, 1.3, side * 8.45);
        const wLower = addShared(sage, buttressWeathGeo, mats.limestone, bx, 3.68, side * 8.48, true, true);
        wLower.rotation.x = side * 0.48;
        const wMid = addShared(sage, buttressWeathGeo, mats.limestone, bx, 7.35, side * 8.12, true, true);
        wMid.rotation.x = side * 0.48;
      }
    }
    const cameBarH = new THREE.BoxGeometry(1.48, 0.035, 0.04);
    const cameBarV = new THREE.BoxGeometry(0.035, 4.4, 0.04);
    for (const wx of [-8.0, 10.2]) {
      for (const cy of [5.2, 6.2, 7.2, 8.2]) {
        addShared(sage, cameBarH, mats.darkBronze, wx, cy, 7.64, false, false);
      }
      addShared(sage, cameBarV, mats.darkBronze, wx, 6.6, 7.64, false, false);
    }
    for (const wx of [-8.0, 10.2]) {
      addArchedWindow(sage, {
        x: wx,
        y: 6.7,
        z: 7.52,
        rotY: 0,
        w: 1.5,
        h: 4.9,
        style: 'lancet',
        glassMat: mats.stainedGlass,
        frameMat: mats.stoneTrim,
        mullionMat: mats.darkBronze,
        framePad: 0.2,
        frameDepth: 0.16,
      });
      addArchedWindow(sage, {
        x: wx,
        y: 6.7,
        z: -7.52,
        rotY: Math.PI,
        w: 1.5,
        h: 4.9,
        style: 'lancet',
        glassMat: mats.stainedGlass,
        frameMat: mats.stoneTrim,
        mullionMat: mats.darkBronze,
        framePad: 0.2,
        frameDepth: 0.16,
      });
    }

    // Prominent west-facing stained-glass Rose Window with stone ring molding & flanking lancets
    const roseRing = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.22, 8, 24), mats.stoneTrim);
    roseRing.position.set(-14.30, 9.2, 0);
    roseRing.rotation.y = -Math.PI / 2;
    sage.add(roseRing);
    const roseMesh = new THREE.Mesh(new THREE.CircleGeometry(3.08, 24), roseMat);
    roseMesh.position.set(-14.36, 9.2, 0);
    roseMesh.rotation.y = -Math.PI / 2;
    sage.add(roseMesh);
    // Carved limestone wheel tracery standing proud of the glass: hub ring, 12 radial spokes & cusped rim arches
    const wheel = new THREE.Group();
    wheel.position.set(-14.44, 9.2, 0);
    wheel.rotation.y = -Math.PI / 2;
    const wheelHub = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.085, 8, 32), mats.limestone);
    enableShadows(wheelHub, false, true);
    wheel.add(wheelHub);
    const wheelSpokeGeo = new THREE.BoxGeometry(0.085, 2.06, 0.13);
    const wheelCuspGeo = new THREE.TorusGeometry(0.42, 0.045, 6, 12, Math.PI);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const wheelSpoke = addShared(wheel, wheelSpokeGeo, mats.limestone, Math.cos(a) * 1.98, Math.sin(a) * 1.98, 0, false, true);
      wheelSpoke.rotation.z = a - Math.PI / 2;
      const am = a + Math.PI / 12;
      const cusp = addShared(wheel, wheelCuspGeo, mats.limestone, Math.cos(am) * 2.6, Math.sin(am) * 2.6, 0, false, true);
      cusp.rotation.z = am - Math.PI / 2;
    }
    sage.add(wheel);
    // Alternating limestone and dark-brick voussoir ring framing the Rose Window
    const voussoirGeo = new THREE.BoxGeometry(0.12, 0.5, 0.42);
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const v = new THREE.Mesh(voussoirGeo, i % 2 === 0 ? mats.limestone : mats.brickDark);
      v.position.set(-14.12, 9.2 + Math.sin(ang) * 3.65, Math.cos(ang) * 3.65);
      v.rotation.x = -ang;
      enableShadows(v, false, true);
      sage.add(v);
    }
    // West gable peak stone finial cross
    for (const lz of [-4.8, 4.8]) {
      addArchedWindow(sage, {
        x: -14.04,
        y: 4.9,
        z: lz,
        rotY: -Math.PI / 2,
        w: 1.0,
        h: 3.6,
        style: 'lancet',
        glassMat: mats.stainedGlass,
        frameMat: mats.stoneTrim,
        mullionMat: mats.darkBronze,
        framePad: 0.18,
        frameDepth: 0.15,
      });
    }

    // Victorian Gothic stone entrance porch with pitched slate gable cleanly below Rose Window, recessed Gothic oak double doors & iron lanterns
    const gothicOakMat = new THREE.MeshStandardMaterial({
      color: 0x3e2818,
      bumpMap: woodGrainTex ? woodGrainTex.bumpMap : undefined,
      roughnessMap: woodGrainTex ? woodGrainTex.roughnessMap : undefined,
      bumpScale: 0.045,
      roughness: 0.82,
      metalness: 0.05,
    });
    addBox(sage, 2.8, 3.8, 5.2, mats.stoneTrim, -15.2, 2.35, 0);
    const sagePorchRoof = makeGableRoof(5.5, 3.1, 1.45, mats.roofSlate);
    sagePorchRoof.rotation.y = Math.PI / 2;
    sagePorchRoof.position.set(-15.2, 4.25, 0);
    sage.add(sagePorchRoof);
    // Dark-oak gable bargeboards and angled knee-brackets under west porch eaves
    const bargeSlope = Math.atan2(1.45, 2.75);
    const bargeLen = Math.hypot(2.75, 1.45) + 0.08;
    for (const side of [-1, 1]) {
      const barge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, bargeLen), gothicOakMat);
      barge.position.set(-16.74, 4.25 + 0.725, side * 1.375);
      barge.rotation.x = side * bargeSlope;
      sage.add(barge);
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.14), gothicOakMat);
      bracket.position.set(-16.58, 3.92, side * 2.48);
      bracket.rotation.x = side * 0.62;
      sage.add(bracket);
    }
    addBox(sage, 0.36, 2.25, 2.68, gothicOakMat, -16.52, 1.82, 0, false, false);
    addBox(sage, 0.14, 2.25, 0.14, mats.darkBronze, -16.66, 1.82, 0, false, false);
    // Wrought-iron horizontal strap hinges and ring pulls on Gothic oak doors
    const ringPullGeo = new THREE.TorusGeometry(0.065, 0.016, 6, 12);
    for (const side of [-1, 1]) {
      for (const hy of [1.18, 1.82, 2.46]) {
        addBox(sage, 0.04, 0.075, 0.88, mats.darkBronze, -16.71, hy, side * 0.84, false, false);
      }
      const pull = new THREE.Mesh(ringPullGeo, mats.darkBronze);
      pull.position.set(-16.72, 1.72, side * 0.24);
      pull.rotation.y = Math.PI / 2;
      sage.add(pull);
    }
    const sageDoorTymp = new THREE.Mesh(new THREE.CircleGeometry(1.34, 14, 0, Math.PI), gothicOakMat);
    sageDoorTymp.position.set(-16.64, 2.94, 0);
    sageDoorTymp.rotation.y = -Math.PI / 2;
    sage.add(sageDoorTymp);
    const sageDoorArch = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.16, 6, 14, Math.PI), mats.stoneTrim);
    sageDoorArch.position.set(-16.62, 2.94, 0);
    sageDoorArch.rotation.y = -Math.PI / 2;
    sage.add(sageDoorArch);
    for (const lz of [-2.1, 2.1]) {
      addBox(sage, 0.24, 0.48, 0.24, mats.darkBronze, -16.66, 2.9, lz, false, false);
      addBox(sage, 0.16, 0.28, 0.16, mats.lampGlow, -16.74, 2.9, lz, false, false);
    }
    const sageStepY = ctx.getHeight(x - 17.5, z) - y;
    addStepsWithRails(sage, mats.stoneTrim, mats.darkBronze, {
      x: -16.6,
      y: sageStepY - 0.05,
      z: 0,
      width: 4.8,
      run: 2.0,
      height: Math.max(0.75, 0.9 - sageStepY),
      steps: 3,
      facing: '-X',
    });
    addCampusBench(sage, mats.benchWood, mats.darkBronze, -17.5, ctx.getHeight(x - 17.5, z + 5.2) - y, 5.2, Math.PI / 2);

    // West Gothic approach: terrain-draped bluestone forecourt apron, paired Llenroc gate piers w/ dusk lanterns & heritage lectern
    {
      const sageApronMat = mats.granite.clone();
      sageApronMat.polygonOffset = true;
      sageApronMat.polygonOffsetFactor = -2;
      sageApronMat.polygonOffsetUnits = -2;
      const apronGeo = makeDrapedPlaneGeo(ctx.getHeight, 4.8, 6.4, 6, 8, x - 20.6, z, 0.12);
      const apronMesh = new THREE.Mesh(apronGeo, sageApronMat);
      apronMesh.position.set(-x, -y, -z);
      apronMesh.receiveShadow = true;
      sage.add(apronMesh);

      const pierCapGeo = new THREE.ConeGeometry(0.58, 0.46, 4);
      const cageBarGeo = new THREE.BoxGeometry(0.025, 0.34, 0.025);
      for (const pz of [-2.8, 2.8]) {
        const px = -19.2;
        const py = ctx.getHeight(x + px, z + pz) - y;
        addBox(sage, 0.84, 0.72, 0.84, mats.stoneDark, px, py - 0.24, pz);
        addBox(sage, 0.74, 2.05, 0.74, mats.llenrocStone, px, py + 1.14, pz);
        addBox(sage, 0.86, 0.16, 0.86, mats.stoneTrim, px, py + 2.24, pz);
        const cap = addShared(sage, pierCapGeo, mats.limestone, px, py + 2.55, pz);
        cap.rotation.y = Math.PI / 4;
        // Iron-caged amber dusk lantern (0 PointLights)
        addBox(sage, 0.32, 0.06, 0.32, mats.darkBronze, px, py + 2.81, pz, false, false);
        addHaloSphere(sage, 0.12, mats.lampGlow, px, py + 3.02, pz, 1, 1.25, 1, 10, 8);
        addHaloSphere(sage, 0.52, warmHaloMat, px, py + 3.02, pz, 1, 1, 1, 10, 8);
        for (const [ox, oz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) {
          addShared(sage, cageBarGeo, mats.darkBronze, px + ox, py + 3.01, pz + oz, false, false);
        }
        const lRoof = addShared(sage, pierCapGeo, mats.darkBronze, px, py + 3.28, pz, false, false);
        lRoof.scale.set(0.45, 0.5, 0.45);
        lRoof.rotation.y = Math.PI / 4;
      }

      // Weathered bronze heritage lectern plaque facing Ho Plaza / Arts Quad walkway
      const lx = -20.2;
      const lz = -3.4;
      const ly = ctx.getHeight(x + lx, z + lz) - y;
      const lectern = new THREE.Group();
      lectern.position.set(lx, ly, lz);
      lectern.rotation.y = -Math.PI / 2;
      addBox(lectern, 0.56, 0.52, 0.46, mats.granite, 0, -0.14, 0);
      addCyl(lectern, 0.06, 0.08, 0.96, 8, mats.darkBronze, 0, 0.58, 0);
      const board = new THREE.Group();
      board.position.set(0, 1.08, 0);
      board.rotation.x = 0.52;
      addBox(board, 0.72, 0.05, 0.48, mats.bronze, 0, 0, 0);
      const sagePlaqueMat = makeSignMaterial(ctx, 'SAGE CHAPEL · 1875', '#3b2e1e', '#e7c98f', 512, 256);
      const plaqueFace = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.02, 0.40), sagePlaqueMat);
      plaqueFace.position.set(0, 0.032, 0);
      board.add(plaqueFace);
      lectern.add(board);
      sage.add(lectern);
    }

    // Slender Gothic steeple rising from the crossing with belfry louvres, polychrome bands & corner pinnacles
    addBox(sage, 4.6, 17.5, 4.6, mats.brickRed, -4.5, 9.5, -8.5);
    for (const sBandY of [7.5, 11.0, 17.2]) {
      addBox(sage, 4.66, 0.16, 4.66, mats.brickDark, -4.5, sBandY, -8.5, false, true);
      addBox(sage, 4.66, 0.10, 4.66, mats.limestone, -4.5, sBandY + 0.17, -8.5, false, true);
    }
    addBox(sage, 4.9, 0.35, 4.9, mats.stoneTrim, -4.5, 13.5, -8.5);
    // Belfry louvre slits on all 4 steeple faces
    addBox(sage, 1.3, 2.8, 4.74, mats.darkBronze, -4.5, 15.8, -8.5, false, false);
    addBox(sage, 4.74, 2.8, 1.3, mats.darkBronze, -4.5, 15.8, -8.5, false, false);
    addBox(sage, 5.1, 0.6, 5.1, mats.stoneTrim, -4.5, 18.2, -8.5);
    for (const [px, pz] of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) {
      const pin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.6, 4), mats.stoneTrim);
      pin.position.set(-4.5 + px, 19.3, -8.5 + pz);
      sage.add(pin);
    }
    const steeple = new THREE.Mesh(new THREE.ConeGeometry(2.65, 11.5, 8), mats.roofSlate);
    steeple.position.set(-4.5, 24.2, -8.5);
    enableShadows(steeple);
    sage.add(steeple);
    addCyl(sage, 0.04, 0.08, 1.6, 6, mats.bronze, -4.5, 30.6, -8.5);

    // Sage Memorial Apse (1898): five-sided brick & limestone apse projecting from the east nave gable
    {
      const APSE_X = 14.0;
      const APSE_R = 5.0;
      const APSE_TOP = 8.7;
      const apothem = APSE_R * Math.cos(Math.PI / 10);
      // The terrain tree scatter planted a hemlock inside the apse footprint; shift it onto the open east lawn
      const treeMat4 = new THREE.Matrix4();
      ctx.scene.traverse((o) => {
        if (!o.isInstancedMesh || !/^trees-.*-(trunks|crowns)$/.test(o.name)) return;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, treeMat4);
          const e = treeMat4.elements;
          if (e[12] < x + APSE_X - 0.5 || Math.hypot(e[12] - x - APSE_X, e[14] - z) > APSE_R + 2.8) continue;
          const nx = e[12] + 6.5;
          e[13] += ctx.getHeight(nx, e[14]) - ctx.getHeight(e[12], e[14]);
          e[12] = nx;
          o.setMatrixAt(i, treeMat4);
          o.instanceMatrix.needsUpdate = true;
          o.boundingSphere = null;
          o.boundingBox = null;
        }
      });

      const addApseTier = (r, yBot, yTop, mat, cast = true) => {
        const geo = makeFaceted(new THREE.CylinderGeometry(r, r, yTop - yBot, 5, 1, false, 0, Math.PI));
        return addShared(sage, geo, mat, APSE_X, (yBot + yTop) / 2, 0, cast, true);
      };
      addApseTier(APSE_R + 0.42, -3.5, 1.0, mats.stoneDark);
      addApseTier(APSE_R + 0.24, 1.0, 1.36, mats.stoneTrim);
      addApseTier(APSE_R, 1.0, APSE_TOP, mats.brickRed);
      addApseTier(APSE_R + 0.16, 2.42, 2.64, mats.limestone);
      for (const bandY of [3.3, 6.2]) {
        addApseTier(APSE_R + 0.03, bandY - 0.08, bandY + 0.08, mats.brickDark, false);
        addApseTier(APSE_R + 0.035, bandY + 0.12, bandY + 0.22, mats.limestone, false);
      }
      addApseTier(APSE_R + 0.16, APSE_TOP - 0.62, APSE_TOP - 0.4, mats.limestone);
      addApseTier(APSE_R + 0.34, APSE_TOP - 0.2, APSE_TOP + 0.14, mats.stoneTrim);

      const deg = Math.PI / 180;
      for (const phi of [-72, -36, 0, 36, 72]) {
        const nx = Math.cos(phi * deg);
        const nz = Math.sin(phi * deg);
        addArchedWindow(sage, {
          x: APSE_X + nx * (apothem + 0.06),
          y: 5.1,
          z: nz * (apothem + 0.06),
          rotY: Math.atan2(nx, nz),
          w: 1.3,
          h: 4.5,
          style: 'lancet',
          glassMat: mats.stainedGlass,
          frameMat: mats.stoneTrim,
          mullionMat: mats.darkBronze,
          framePad: 0.2,
          frameDepth: 0.2,
        });
        // Dentil corbels under the eave
        for (let k = -3; k <= 3; k++) {
          const cor = addBox(
            sage, 0.2, 0.24, 0.2, mats.limestone,
            APSE_X + nx * (apothem + 0.12) - nz * k * 0.38,
            APSE_TOP - 0.3,
            nz * (apothem + 0.12) + nx * k * 0.38,
            false, true
          );
          cor.rotation.y = Math.atan2(nx, nz);
        }
      }
      // Stepped limestone buttresses on the four free corners
      for (const phi of [-54, -18, 18, 54]) {
        const nx = Math.cos(phi * deg);
        const nz = Math.sin(phi * deg);
        for (const [reach, topY, w] of [[0.62, 4.2, 0.62], [0.36, 7.7, 0.5]]) {
          const but = addBox(sage, w, topY + 1.4, reach, mats.stoneTrim, APSE_X + nx * (APSE_R + reach / 2 - 0.1), (topY - 1.4) / 2, nz * (APSE_R + reach / 2 - 0.1));
          but.rotation.y = Math.atan2(nx, nz);
          const cap = addBox(sage, w + 0.08, 0.12, reach + 0.12, mats.limestone, APSE_X + nx * (APSE_R + reach / 2 - 0.1), topY + 0.05, nz * (APSE_R + reach / 2 - 0.1));
          cap.rotation.y = Math.atan2(nx, nz);
        }
      }
      // Faceted conical slate roof with lead hips & bronze finial, dying into the brick gable
      const roofR = APSE_R + 0.55;
      const roofH = 4.6;
      const apseRoof = new THREE.Mesh(
        makeFaceted(new THREE.ConeGeometry(roofR, roofH, 5, 1, false, 0, Math.PI)),
        mats.roofSlate
      );
      apseRoof.position.set(APSE_X, APSE_TOP + 0.14 + roofH / 2, 0);
      enableShadows(apseRoof, true, true);
      sage.add(apseRoof);
      for (const phi of [-90, -54, -18, 18, 54, 90]) {
        addRod(
          sage,
          [APSE_X + Math.cos(phi * deg) * roofR, APSE_TOP + 0.16, Math.sin(phi * deg) * roofR],
          [APSE_X, APSE_TOP + 0.16 + roofH, 0],
          0.07, 0.05, 5, mats.roofFlash, false
        );
      }
      const finY = APSE_TOP + 0.1 + roofH;
      addCyl(sage, 0.09, 0.2, 0.3, 8, mats.bronze, APSE_X + 0.16, finY + 0.05, 0, false, false);
      addCyl(sage, 0.03, 0.06, 1.1, 6, mats.bronze, APSE_X + 0.16, finY + 0.7, 0, false, false);
      addEllipsoid(sage, 0.11, 0.11, 0.11, mats.bronze, APSE_X + 0.16, finY + 0.5, 0, 8, 6);
      addBox(sage, 0.05, 0.05, 0.4, mats.bronze, APSE_X + 0.16, finY + 1.02, 0, false, false);
    }

    // Dusk & night stained-glass aura on the Rose Window, transept lancets & apse (0 PointLights)
    addHaloSphere(sage, 4.2, stainedGlassHaloMat, -14.1, 9.2, 0, 1, 1, 1, 20, 14);
    for (const side of [-1, 1]) {
      addHaloSphere(sage, 4.0, stainedGlassHaloMat, 1.5, 6.9, side * 12.2, 1, 1, 1, 20, 14);
    }
    addHaloSphere(sage, 5.6, stainedGlassHaloMat, 14.6, 5.1, 0, 1.08, 0.6, 1.08, 16, 10);

    // Coloured light spilling onto the west terrace and the north & south lawns, draped just above the paving
    for (const [px, pz, pw, pd] of [[62.5, 115, 9.5, 11], [86.5, 98.2, 12, 7.5], [86.5, 131.8, 12, 7.5]]) {
      const spill = addShared(sage, makeDrapedPlaneGeo(ctx.getHeight, pw, pd, 8, 8, px, pz, 0.36), stainedSpillMat, -x, -y, -z, false, false);
      spill.renderOrder = 2;
    }

    group.add(sage);
    anchors.sageChapel = new THREE.Vector3(x - 4.5, y + 31.0, z - 8.5);
  }

  // =========================================================================
  // 8. ARTS QUAD HAMMOCKS (4 colorful red/white/black hammocks, x=0..30, z=-110..-70)
  // =========================================================================
  const hammockSwings = [];
  {
    const hammocksGroup = new THREE.Group();
    hammocksGroup.name = 'ArtsQuadHammocks';

    const hammockConfigs = [
      { ax: 2.0, az: -106.0, bx: 8.5, bz: -102.5, mat: mats.carnelian, trim: mats.crispWhite, phase: 0.0 },
      { ax: 20.5, az: -102.0, bx: 27.5, bz: -98.5, mat: mats.crispWhite, trim: mats.carnelian, phase: 1.4 },
      { ax: 4.5, az: -84.0, bx: 11.5, bz: -80.5, mat: mats.jetBlack, trim: mats.crispWhite, phase: 2.7 },
      { ax: 21.0, az: -78.0, bx: 28.0, bz: -73.5, mat: mats.carnelian, trim: mats.jetBlack, phase: 4.1 },
    ];

    const addQuadTree = (tx, tz) => {
      const ty = ctx.getHeight(tx, tz);
      const tree = new THREE.Group();
      tree.position.set(tx, ty, tz);
      // Trunk sunk 1.5m below terrain
      addCyl(tree, 0.24, 0.36, 6.2, 7, mats.woodBark, 0, 1.6, 0);
      // Stylized low-poly canopy clusters
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.35, 0), mats.foliageMain);
      c1.position.set(0, 5.4, 0);
      enableShadows(c1);
      tree.add(c1);
      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), mats.foliageAccent);
      c2.position.set(1.1, 4.6, 0.7);
      enableShadows(c2);
      tree.add(c2);
      const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 0), mats.foliageMain);
      c3.position.set(-1.0, 4.8, -0.6);
      enableShadows(c3);
      tree.add(c3);
      hammocksGroup.add(tree);
      return ty;
    };

    for (const h of hammockConfigs) {
      const ya = addQuadTree(h.ax, h.az);
      const yb = addQuadTree(h.bx, h.bz);

      const dx = h.bx - h.ax;
      const dz = h.bz - h.az;
      const dist = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);

      const midX = (h.ax + h.bx) / 2;
      const midZ = (h.az + h.bz) / 2;
      const midGround = Math.max(ctx.getHeight(midX, midZ), (ya + yb) / 2);

      const pivot = new THREE.Group();
      pivot.position.set(midX, midGround + 2.05, midZ);
      pivot.rotation.y = angle;

      // Curved catenary hammock sling built from 5 angled low-poly panels + wooden spreader bars
      const slingSegs = 5;
      const slingSpan = dist * 0.56;
      const segLen = slingSpan / slingSegs;
      const endZ = slingSpan * 0.5;
      const endY = -0.72 + 0.25 * 1.9;
      for (let s = 0; s < slingSegs; s++) {
        const u = (s + 0.5) / slingSegs - 0.5; // -0.5 .. 0.5
        const sagY = -0.72 + u * u * 1.9;
        const slope = u * 1.9 * (1 / slingSpan);
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.08, segLen * 1.06),
          s === 0 || s === slingSegs - 1 ? h.trim : h.mat
        );
        panel.position.set(0, sagY, u * slingSpan);
        panel.rotation.x = -Math.atan(slope);
        enableShadows(panel, true, true);
        pivot.add(panel);
      }
      // Wooden spreader bars at each end of sling
      addBox(pivot, 1.22, 0.08, 0.08, mats.benchWood, 0, endY, -endZ, false, false);
      addBox(pivot, 1.22, 0.08, 0.08, mats.benchWood, 0, endY, endZ, false, false);

      // Exact 3D suspension ropes connecting each tree trunk cleanly to the hammock spreader bars
      const trunkZ = dist * 0.5 - 0.26;
      const trunkY = 0.28;
      const ropeDz = trunkZ - endZ;
      const ropeDy = trunkY - endY;
      const ropeLen = Math.hypot(ropeDz, ropeDy);
      const ropeTilt = Math.atan2(ropeDz, ropeDy);
      const ropeA = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, ropeLen, 5), mats.crispWhite);
      ropeA.position.set(0, (trunkY + endY) * 0.5, -(trunkZ + endZ) * 0.5);
      ropeA.rotation.x = -ropeTilt;
      pivot.add(ropeA);

      const ropeB = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, ropeLen, 5), mats.crispWhite);
      ropeB.position.set(0, (trunkY + endY) * 0.5, (trunkZ + endZ) * 0.5);
      ropeB.rotation.x = ropeTilt;
      pivot.add(ropeB);

      hammocksGroup.add(pivot);
      hammockSwings.push({ pivot, phase: h.phase });
    }

    group.add(hammocksGroup);
    anchors.artsQuadHammocks = new THREE.Vector3(15, ctx.getHeight(15, -90) + 2.0, -90);
  }

  // =========================================================================
  // 9. GOLDWIN SMITH HALL IONIC PORTICO & KLARMAN HALL TRELLIS / VAULTED ATRIUM
  // =========================================================================
  {
    // 9a. Goldwin Smith Hall West Beaux-Arts Ionic Portico & Terrace (x = 70.3, z = -119.7)
    const gx = 68.2;
    const gz = -119.7;
    const gy = ctx.getHeight(gx, gz);
    const gsh = new THREE.Group();
    gsh.name = 'GoldwinSmithPortico';
    gsh.position.set(gx, gy, gz);

    // Broad Berea-sandstone / granite stepped terrace platform sunk -2.2m into terrain
    addBox(gsh, 6.2, 3.6, 17.6, mats.granite, -0.4, -0.5, 0);
    addBox(gsh, 6.5, 0.24, 18.0, mats.limestone, -0.4, 1.38, 0);

    // 4 monumental fluted Ionic columns with Attic molded bases, fluting shadow lines & twin volute scroll capitals
    const colH = 8.9;
    const colX = -2.45;
    const gshBaseTorusGeo = new THREE.TorusGeometry(0.54, 0.09, 6, 16);
    gshBaseTorusGeo.rotateX(Math.PI / 2);
    const gshColsZ = [-5.1, -1.7, 1.7, 5.1];
    const flutePerCol = 8;
    const gshFlutes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.055, colH - 0.5, 0.055), mats.stoneAO, gshColsZ.length * flutePerCol);
    const flDummy = new THREE.Object3D();
    let flIdx = 0;
    for (const cz of gshColsZ) {
      addBox(gsh, 1.24, 0.42, 1.24, mats.limestone, colX, 1.65, cz);
      addShared(gsh, gshBaseTorusGeo, mats.limestone, colX, 1.92, cz, false, true);
      addCyl(gsh, 0.42, 0.5, colH, 14, mats.limestone, colX, 1.86 + colH * 0.5, cz);
      for (let fi = 0; fi < flutePerCol; fi++) {
        const ang = (fi / flutePerCol) * Math.PI * 2;
        flDummy.position.set(colX + Math.cos(ang) * 0.455, 1.86 + colH * 0.5, cz + Math.sin(ang) * 0.455);
        flDummy.rotation.set(0, -ang, 0);
        flDummy.updateMatrix();
        gshFlutes.setMatrixAt(flIdx++, flDummy.matrix);
      }
      // Ionic echinus + twin volute scroll drums flanking each capital
      addCyl(gsh, 0.58, 0.44, 0.28, 12, mats.limestone, colX, 1.86 + colH + 0.12, cz);
      for (const vz of [-0.46, 0.46]) {
        const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.62, 10), mats.limestone);
        volute.rotation.z = Math.PI / 2;
        volute.position.set(colX, 1.86 + colH + 0.16, cz + vz);
        gsh.add(volute);
      }
      addBox(gsh, 1.18, 0.22, 1.32, mats.limestone, colX, 1.86 + colH + 0.34, cz);
    }
    gshFlutes.instanceMatrix.needsUpdate = true;
    gsh.add(gshFlutes);
    // Flanking classical pilasters against Goldwin Smith west wall
    for (const pz of [-6.4, 6.4]) {
      addScaledBox(gsh, 0.85, colH + 0.5, 1.1, mats.limestone, 2.0, 1.86 + colH * 0.5, pz, 2.4);
    }

    // Classical architrave, "GOLDWIN SMITH HALL" frieze plaque, dentil row, raking pediment dentils & pediment
    const entabY = 1.86 + colH + 0.92;
    addScaledBox(gsh, 5.6, 1.15, 14.2, mats.limestone, -0.35, entabY, 0, 2.4);
    addBox(gsh, 6.2, 0.34, 14.8, mats.crispWhite, -0.35, entabY + 0.72, 0);
    for (let dz = -6.8; dz <= 6.81; dz += 0.55) {
      addBox(gsh, 0.24, 0.18, 0.26, mats.limestone, -3.22, entabY + 0.56, dz, false, false);
    }
    const rakeDentilGeo = new THREE.BoxGeometry(0.22, 0.16, 0.22);
    for (const side of [-1, 1]) {
      for (let ri = 1; ri <= 10; ri++) {
        const frac = ri / 11;
        addShared(gsh, rakeDentilGeo, mats.limestone, -3.26, entabY + 0.98 + frac * 2.82, side * (6.9 * (1 - frac)), false, false);
      }
    }
    const gshSignMat = makeSignMaterial(ctx, 'GOLDWIN SMITH HALL', '#ded7c8', '#2a2622', 512, 96);
    const gshFrieze = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 8.8), gshSignMat);
    gshFrieze.position.set(-3.2, entabY + 0.02, 0);
    gsh.add(gshFrieze);

    const gshPed = makeGableRoof(14.6, 5.8, 3.05, mats.limestone);
    gshPed.rotation.y = -Math.PI / 2;
    gshPed.position.set(-0.35, entabY + 0.88, 0);
    gsh.add(gshPed);
    const gshTymp = makeGableRoof(11.8, 0.18, 2.2, mats.stoneBuff);
    gshTymp.rotation.y = -Math.PI / 2;
    gshTymp.position.set(-3.26, entabY + 1.06, 0);
    gsh.add(gshTymp);

    // Recessed Beaux-Arts double entrance doors + semicircular fanlight transom (strictly above springline)
    addBox(gsh, 0.55, 5.0, 4.6, mats.limestone, 2.02, 3.9, 0);
    addBox(gsh, 0.38, 3.0, 3.1, mats.darkBronze, 1.76, 3.0, 0, false, false);
    addBox(gsh, 0.22, 2.65, 2.55, mats.glassDark, 1.62, 2.98, 0, false, false);
    addBox(gsh, 0.14, 2.75, 0.14, mats.darkBronze, 1.54, 2.98, 0, false, false);
    const gshFan = new THREE.Mesh(new THREE.CircleGeometry(1.45, 16, 0, Math.PI), mats.warmWindow);
    gshFan.position.set(1.62, 4.5, 0);
    gshFan.rotation.y = -Math.PI / 2;
    gsh.add(gshFan);
    for (const fa of [-0.62, 0, 0.62]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.4, 0.07), mats.darkBronze);
      spoke.position.set(1.56, 4.5 + Math.cos(fa) * 0.7, Math.sin(fa) * 0.7);
      spoke.rotation.x = -fa;
      gsh.add(spoke);
    }
    const gshFanRing = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.14, 6, 16, Math.PI), mats.limestone);
    gshFanRing.position.set(1.6, 4.5, 0);
    gshFanRing.rotation.y = -Math.PI / 2;
    gsh.add(gshFanRing);
    // Carved limestone fanlight keystone, springline impost blocks & projecting hood-mould drip-edge
    const gshHood = new THREE.Mesh(new THREE.TorusGeometry(1.73, 0.08, 6, 18, Math.PI), mats.limestone);
    gshHood.position.set(1.48, 4.5, 0);
    gshHood.rotation.y = -Math.PI / 2;
    gsh.add(gshHood);
    addBox(gsh, 0.34, 0.50, 0.42, mats.limestone, 1.44, 6.08, 0);
    addBox(gsh, 0.40, 0.12, 0.50, mats.stoneTrim, 1.41, 6.36, 0);
    for (const side of [-1, 1]) {
      addBox(gsh, 0.36, 0.24, 0.44, mats.limestone, 1.48, 4.46, side * 1.60);
      addBox(gsh, 0.42, 0.10, 0.50, mats.stoneTrim, 1.45, 4.60, side * 1.60);
      addBox(gsh, 0.24, 0.22, 0.24, mats.limestone, 1.46, 4.34, side * 1.78);
    }
    // Wrought-iron railings with instanced spear-tip pickets along north & south portico terrace cheeks (z = ±8.8)
    for (const side of [-1, 1]) {
      addWroughtIronRail(gsh, -3.35, side * 8.8, 1.85, side * 8.8, 1.50, 0.92, wroughtIronPickets, {
        spacing: 0.25,
      });
    }

    // Broad granite entrance steps with dark-bronze handrails descending west onto Arts Quad
    const gshStepY = ctx.getHeight(gx - 5.4, gz) - gy;
    addStepsWithRails(gsh, mats.stoneTrim, mats.darkBronze, {
      x: -3.55,
      y: Math.min(0.4, gshStepY) - 0.05,
      z: 0,
      width: 11.4,
      run: 2.6,
      height: Math.max(0.95, 1.5 - Math.min(0.4, gshStepY)),
      steps: 4,
      facing: '-X',
    });
    // Flanking open classical Indiana-limestone terrace balustrades & recessed-panel cheek pedestals
    for (const bz of [-7.5, 7.5]) {
      // Stepped plinth base rail
      addBox(gsh, 0.56, 0.14, 3.08, mats.limestone, -3.35, 1.54, bz);
      addBox(gsh, 0.44, 0.10, 3.00, mats.stoneTrim, -3.35, 1.66, bz);
      // Recessed-panel end cheek pedestals
      for (const ez of [-1.28, 1.28]) {
        const pzEnd = bz + ez;
        addBox(gsh, 0.48, 0.74, 0.48, mats.limestone, -3.35, 2.02, pzEnd);
        addBox(gsh, 0.54, 0.64, 0.14, mats.stoneTrim, -3.35, 2.02, pzEnd - 0.18);
        addBox(gsh, 0.54, 0.64, 0.14, mats.stoneTrim, -3.35, 2.02, pzEnd + 0.18);
        addBox(gsh, 0.58, 0.08, 0.58, mats.stoneTrim, -3.35, 2.38, pzEnd);
      }
      // Shared-geometry classical balusters at 0.38m spacing
      for (let oz = -0.95; oz <= 0.96; oz += 0.38) {
        const bal = new THREE.Mesh(CLASSICAL_BALUSTER_GEO, mats.limestone);
        bal.scale.set(1, 0.64, 1);
        bal.position.set(-3.35, 1.70, bz + oz);
        enableShadows(bal, true, true);
        gsh.add(bal);
      }
      // Moulded overhanging cornice coping cap
      addBox(gsh, 0.50, 0.07, 3.08, mats.stoneTrim, -3.35, 2.36, bz);
      addBox(gsh, 0.64, 0.13, 3.22, mats.crispWhite, -3.35, 2.45, bz);
    }
    for (const pz of [-6.05, 6.05]) {
      const pedGround = ctx.getHeight(gx - 5.95, gz + pz) - gy;
      // Corner newel pedestal with stepped plinth, recessed panels & moulded cornice cap
      addBox(gsh, 1.06, 0.36, 1.06, mats.stoneTrim, -5.95, pedGround + 0.02, pz);
      addBox(gsh, 0.86, 1.18, 0.86, mats.limestone, -5.95, pedGround + 0.75, pz);
      addBox(gsh, 0.94, 1.06, 0.22, mats.stoneTrim, -5.95, pedGround + 0.75, pz - 0.35);
      addBox(gsh, 0.94, 1.06, 0.22, mats.stoneTrim, -5.95, pedGround + 0.75, pz + 0.35);
      addBox(gsh, 0.22, 1.06, 0.94, mats.stoneTrim, -6.30, pedGround + 0.75, pz);
      addBox(gsh, 0.22, 1.06, 0.94, mats.stoneTrim, -5.60, pedGround + 0.75, pz);
      addBox(gsh, 0.98, 0.08, 0.98, mats.stoneTrim, -5.95, pedGround + 1.36, pz);
      addBox(gsh, 1.12, 0.15, 1.12, mats.crispWhite, -5.95, pedGround + 1.47, pz);
      // Open classical cheek balustrade spanning from pedestal to portico terrace
      addBox(gsh, 2.28, 0.44, 0.56, mats.limestone, -4.55, pedGround + 0.06, pz);
      addBox(gsh, 2.20, 0.10, 0.44, mats.stoneTrim, -4.55, pedGround + 0.32, pz);
      for (let bx = -5.32; bx <= -3.79; bx += 0.38) {
        const bal = new THREE.Mesh(CLASSICAL_BALUSTER_GEO, mats.limestone);
        bal.scale.set(1, 0.52, 1);
        bal.position.set(bx, pedGround + 0.36, pz);
        enableShadows(bal, true, true);
        gsh.add(bal);
      }
      addBox(gsh, 2.24, 0.07, 0.52, mats.stoneTrim, -4.55, pedGround + 0.90, pz);
      addBox(gsh, 2.38, 0.13, 0.66, mats.crispWhite, -4.55, pedGround + 0.99, pz);
    }
    addCampusLamp(gsh, mats.darkBronze, mats.lampGlow, -6.8, ctx.getHeight(gx - 6.8, gz - 6.8) - gy, -6.8);
    addCampusLamp(gsh, mats.darkBronze, mats.lampGlow, -6.8, ctx.getHeight(gx - 6.8, gz + 6.8) - gy, 6.8);
    addStonePlanter(gsh, mats.limestone, mats.foliageMain, -5.8, ctx.getHeight(gx - 5.8, gz - 8.4) - gy, -8.4);
    addStonePlanter(gsh, mats.limestone, mats.foliageMain, -5.8, ctx.getHeight(gx - 5.8, gz + 8.4) - gy, 8.4);
    addCampusBench(gsh, mats.benchWood, mats.darkBronze, -7.2, ctx.getHeight(gx - 7.2, gz - 11.2) - gy, -11.2, Math.PI / 2);

    group.add(gsh);
    anchors.goldwinSmithHall = new THREE.Vector3(gx, gy + 12.0, gz);

    // 9b. Klarman Hall White-Steel Vaulted Atrium Ribs & Feeney Way Cantilevered Trellis
    const kx = 117.6;
    const kz = -118.2;
    const ky = ctx.getHeight(kx, kz);
    const klarman = new THREE.Group();
    klarman.name = 'KlarmanHallDetails';
    klarman.position.set(kx, ky, kz);

    // Compute Klarman Hall real eaveY = maxH + 3 * 3.65 (19.83m) from its OSM footprint vertices
    const klarmanFootprint = [
      [126.9, -61.62], [127.36, -55.56], [137.21, -56.89], [132.64, -180.87],
      [124.63, -180.69], [126.17, -164.13], [98.03, -162.5], [99.01, -131.34],
      [106.02, -130.94], [111.81, -125.91], [113.9, -119.68], [111.96, -111.84],
      [107.36, -107.62], [99.8, -106.6], [100.66, -79.64], [126.28, -81.12],
    ];
    let klarmanMaxH = -Infinity;
    for (const [px, pz] of klarmanFootprint) klarmanMaxH = Math.max(klarmanMaxH, ctx.getHeight(px, pz));
    const klarmanEaveY = klarmanMaxH + 3 * 3.65;

    // Crisp white-steel structural arch ribs & ridge purlin seated directly atop Klarman eaveY (19.83m)
    const vaultBaseY = klarmanEaveY - ky;
    const vaultRibGeo = new THREE.TorusGeometry(7.72, 0.17, 6, 22, Math.PI);
    for (let rz = -16; rz <= 16; rz += 4.0) {
      const rib = new THREE.Mesh(vaultRibGeo, mats.crispWhite);
      rib.position.set(0, vaultBaseY, rz);
      klarman.add(rib);
    }
    addBox(klarman, 0.28, 0.28, 33.4, mats.crispWhite, 0, vaultBaseY + 7.72, 0);
    addBox(klarman, 0.24, 0.24, 33.4, mats.crispWhite, -5.45, vaultBaseY + 5.45, 0);
    addBox(klarman, 0.24, 0.24, 33.4, mats.crispWhite, 5.45, vaultBaseY + 5.45, 0);
    // Warm illuminated semicircular clerestory glass end-walls at North & South ends of vaulted atrium
    for (const [ez, erot] of [[-16.8, Math.PI], [16.8, 0]]) {
      const endGlass = new THREE.Mesh(new THREE.CircleGeometry(7.45, 20, 0, Math.PI), mats.warmWindow);
      endGlass.position.set(0, vaultBaseY, ez);
      endGlass.rotation.y = erot;
      klarman.add(endGlass);
      for (const mx of [-3.6, 0, 3.6]) {
        const mh = Math.sqrt(Math.max(0.5, 7.45 * 7.45 - mx * mx));
        addBox(klarman, 0.16, mh, 0.16, mats.crispWhite, mx, vaultBaseY + mh * 0.5, ez, false, false);
      }
    }

    // East Feeney Way Cantilevered White-Steel Louvered Trellis Overhang
    // Flush-attached to Klarman's real angled east OSM edge (137.21, -56.89) -> (132.64, -180.87)
    const kEdgeT = (kz - (-56.89)) / (-180.87 - (-56.89));
    const eastWallWorldX = 137.21 + kEdgeT * (132.64 - 137.21);
    const eastWallYaw = Math.atan2(137.21 - 132.64, -56.89 - (-180.87));
    const cosKW = Math.cos(eastWallYaw);
    const sinKW = Math.sin(eastWallYaw);
    const feeneyToWorld = (lx, lz) => [
      eastWallWorldX + lx * cosKW + lz * sinKW,
      kz - lx * sinKW + lz * cosKW,
    ];
    const feeneyEast = new THREE.Group();
    feeneyEast.position.set(eastWallWorldX - kx, 0, 0);
    feeneyEast.rotation.y = eastWallYaw;

    const [egWX, egWZ] = feeneyToWorld(3.5, 0);
    const eastGroundY = ctx.getHeight(egWX, egWZ) - ky;
    const trellisY = eastGroundY + 11.4;
    const trellisW = 7.4;
    const trellisLen = 44.0;
    const wallEmbed = 0.25; // embeds 0.25m cleanly into the angled east OSM wall for zero air gap
    // White steel perimeter frame beams
    addBox(feeneyEast, 0.36, 0.48, trellisLen, mats.crispWhite, trellisW, trellisY, 0);
    addBox(feeneyEast, trellisW + wallEmbed, 0.44, 0.36, mats.crispWhite, (trellisW - wallEmbed) * 0.5, trellisY, -trellisLen * 0.5);
    addBox(feeneyEast, trellisW + wallEmbed, 0.44, 0.36, mats.crispWhite, (trellisW - wallEmbed) * 0.5, trellisY, trellisLen * 0.5);
    // 17 rhythmic open white-steel brise-soleil louver rafters
    for (let lz = -20; lz <= 20; lz += 2.5) {
      addBox(feeneyEast, trellisW + wallEmbed, 0.24, 0.16, mats.crispWhite, (trellisW - wallEmbed) * 0.5, trellisY, lz);
    }
    // 4 slender white steel cylindrical columns grounded on the Feeney Way terrace
    for (const cz of [-18.0, -6.0, 6.0, 18.0]) {
      const [colWX, colWZ] = feeneyToWorld(trellisW - 0.6, cz);
      const cyLocal = ctx.getHeight(colWX, colWZ) - ky;
      const colSpan = trellisY - cyLocal + 0.6;
      addCyl(feeneyEast, 0.22, 0.22, colSpan, 10, mats.crispWhite, trellisW - 0.6, cyLocal + colSpan * 0.5 - 0.3, cz);
    }
    // Glazed Feeney Way entrance vestibule + "KLARMAN HALL" architectural sign + limestone terrace wall
    addBox(feeneyEast, 4.6 + wallEmbed, 4.4, 11.0, mats.glassDark, (4.6 - wallEmbed) * 0.5, eastGroundY + 2.2, 0, false, true);
    addBox(feeneyEast, 4.9 + wallEmbed, 0.34, 11.4, mats.crispWhite, (4.9 - wallEmbed) * 0.5, eastGroundY + 4.45, 0);
    for (const mz of [-4.2, -1.4, 1.4, 4.2]) {
      addBox(feeneyEast, 0.12, 4.3, 0.12, mats.crispWhite, 4.62, eastGroundY + 2.15, mz, false, false);
    }
    const klarmanSignMat = makeSignMaterial(ctx, 'KLARMAN HALL', '#f0ede6', '#22252a', 512, 96);
    const klarmanSign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 6.2), klarmanSignMat);
    klarmanSign.position.set(4.82, eastGroundY + 4.5, 0);
    feeneyEast.add(klarmanSign);
    // Indiana limestone seating wall along Feeney Way terrace
    addBox(feeneyEast, 0.9, 1.1, 14.0, mats.limestone, 6.8, eastGroundY + 0.4, -14.0);
    addBox(feeneyEast, 1.05, 0.16, 14.2, mats.crispWhite, 6.8, eastGroundY + 1.0, -14.0);
    addBox(feeneyEast, 0.9, 1.1, 14.0, mats.limestone, 6.8, eastGroundY + 0.4, 14.0);
    addBox(feeneyEast, 1.05, 0.16, 14.2, mats.crispWhite, 6.8, eastGroundY + 1.0, 14.0);
    const [brWX, brWZ] = feeneyToWorld(5.8, 10.0);
    addBikeRack(feeneyEast, mats.darkBronze, 5.8, ctx.getHeight(brWX, brWZ) - ky, 10.0, Math.PI / 2, 5);
    klarman.add(feeneyEast);

    group.add(klarman);
    anchors.klarmanHall = new THREE.Vector3(kx, ky + 18.0, kz);
  }

  // =========================================================================
  // 10. STONE ROW: MORRILL HALL, McGRAW HALL SECOND-EMPIRE TOWER & WHITE HALL
  // =========================================================================
  {
    // 10a. McGraw Hall Centered French Second-Empire Pavilion Tower
    // Seated cleanly inside McGraw's main OSM footprint (x = -77.6..-52.6, z = -190..-130) with zero overhang
    const mx = -72.2;
    const mz = -162.0;
    const my = ctx.getHeight(mx, mz);
    const mcgrawPav = new THREE.Group();
    mcgrawPav.name = 'McGrawHallPavilionTower';
    mcgrawPav.position.set(mx, my, mz);
    mcgrawPav.rotation.y = -0.032;

    // Gray Llenroc stone square central pavilion shaft rising cleanly above McGraw Hall's roof (h ~ 20.5m)
    addScaledBox(mcgrawPav, 9.4, 17.8, 9.8, mats.llenrocStone, 0, 22.8, 0, 2.4);
    // Buff sandstone corner quoins along upper shaft corners
    for (const sx of [-4.65, 4.65]) {
      for (const sz of [-4.85, 4.85]) {
        for (let qy = 20.6; qy <= 30.8; qy += 1.2) {
          addBox(mcgrawPav, 0.68, 0.54, 0.68, mats.stoneTrim, sx, qy, sz);
        }
      }
    }
    // Sandstone stringcourse & heavy bracketed Second-Empire cornice
    addBox(mcgrawPav, 9.9, 0.54, 10.3, mats.stoneTrim, 0, 26.2, 0);
    addBox(mcgrawPav, 10.4, 0.82, 10.8, mats.stoneTrim, 0, 31.6, 0);
    // Corbelled sandstone cornice brackets under upper Second-Empire cornice (y = 31.6)
    for (let bx = -4.2; bx <= 4.21; bx += 1.4) {
      for (const fz of [-5.02, 5.02]) {
        addBox(mcgrawPav, 0.34, 0.68, 0.56, mats.stoneTrim, bx, 30.88, fz, false, true);
        addBox(mcgrawPav, 0.26, 0.32, 0.34, mats.stoneBuff, bx, 30.42, fz * 0.96, false, false);
      }
    }
    for (let bz = -4.2; bz <= 4.21; bz += 1.4) {
      for (const fx of [-4.82, 4.82]) {
        addBox(mcgrawPav, 0.56, 0.68, 0.34, mats.stoneTrim, fx, 30.88, bz, false, true);
        addBox(mcgrawPav, 0.34, 0.32, 0.26, mats.stoneBuff, fx * 0.96, 30.42, bz, false, false);
      }
    }

    // Paired true Romanesque arched belfry windows on all 4 tower faces (zero square light cutouts!)
    const pavFaces = [
      { rotY: 0, dist: 4.95 },
      { rotY: Math.PI, dist: 4.95 },
      { rotY: Math.PI / 2, dist: 4.75 },
      { rotY: -Math.PI / 2, dist: 4.75 },
    ];
    for (const pf of pavFaces) {
      const fg = new THREE.Group();
      fg.rotation.y = pf.rotY;
      for (const ox of [-1.75, 1.75]) {
        addArchedWindow(fg, {
          x: ox,
          y: 28.9,
          z: pf.dist,
          rotY: 0,
          w: 1.32,
          h: 3.15,
          style: 'round',
          glassMat: mats.warmWindow,
          frameMat: mats.stoneTrim,
          mullionMat: mats.darkBronze,
          framePad: 0.18,
          frameDepth: 0.15,
        });
      }
      mcgrawPav.add(fg);
    }

    // Steep Second-Empire pyramidal dark-slate roof + 4 lucarne dormer gablets + wrought-iron cresting
    const pavSpire = new THREE.Mesh(new THREE.ConeGeometry(7.35, 9.8, 4), mats.roofSlate);
    pavSpire.position.set(0, 32.0 + 4.9, 0);
    pavSpire.rotation.y = Math.PI / 4;
    enableShadows(pavSpire, true, true);
    mcgrawPav.add(pavSpire);
    for (const gf of [
      { x: 0, z: 3.75, rotY: 0 },
      { x: 0, z: -3.75, rotY: Math.PI },
      { x: 3.75, z: 0, rotY: Math.PI / 2 },
      { x: -3.75, z: 0, rotY: -Math.PI / 2 },
    ]) {
      const dm = new THREE.Group();
      dm.position.set(gf.x, 32.1, gf.z);
      dm.rotation.y = gf.rotY;
      addBox(dm, 1.7, 1.45, 1.0, mats.stoneTrim, 0, 0.72, 0);
      const dmWin = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12), mats.warmWindow);
      dmWin.position.set(0, 0.78, 0.52);
      dm.add(dmWin);
      const dmRoof = makeGableRoof(1.9, 1.25, 1.05, mats.roofSlate);
      dmRoof.position.set(0, 1.45, 0);
      dm.add(dmRoof);
      mcgrawPav.add(dm);
    }
    // Wrought-iron Second-Empire crown cresting & finial
    addBox(mcgrawPav, 2.2, 0.78, 2.2, mats.darkBronze, 0, 41.8, 0);
    addCyl(mcgrawPav, 0.05, 0.12, 1.85, 6, mats.darkBronze, 0, 43.0, 0);

    group.add(mcgrawPav);
    anchors.mcgrawHall = new THREE.Vector3(mx, my + 41.5, mz);

    // 10b. Stone Row East Arts Quad Buff-Sandstone Arched Entry Portals & Granite Steps
    // Flush-seated against each building's real east OSM wall face
    const stoneRowEntries = [
      { name: 'MORRILL HALL', x: -51.1, z: -70.5 },
      { name: 'McGRAW HALL', x: -48.5, z: -160.2 },
      { name: 'WHITE HALL', x: -56.9, z: -250.3 },
    ];
    for (const se of stoneRowEntries) {
      const ey = ctx.getHeight(se.x + 1.5, se.z);
      const eg = new THREE.Group();
      eg.name = `StoneRowEntry_${se.name.replace(/\s+/g, '')}`;
      eg.position.set(se.x, ey, se.z);

      // Rusticated buff sandstone portal surround sunk -1.8m into terrain + flanking window sills & lintels
      addScaledBox(eg, 1.9, 6.8, 5.4, mats.stoneTrim, 0.7, 2.1, 0, 2.4);
      addBox(eg, 2.2, 0.34, 5.8, mats.limestone, 0.75, 5.55, 0);
      for (const wz of [-4.4, 4.4]) {
        for (const wy of [2.5, 6.1]) {
          addBox(eg, 0.36, 0.18, 1.85, mats.stoneTrim, 0.85, wy - 0.95, wz, false, true);
          addBox(eg, 0.42, 0.26, 2.02, mats.limestone, 0.86, wy + 1.05, wz, false, true);
        }
      }
      // Recessed double doors strictly below springline + true semicircular fanlight inside voussoir arch
      addBox(eg, 0.38, 2.55, 2.9, mats.darkBronze, 1.58, 1.95, 0, false, false);
      addBox(eg, 0.24, 2.25, 2.35, mats.glassDark, 1.7, 1.95, 0, false, false);
      addBox(eg, 0.12, 2.3, 0.12, mats.stoneTrim, 1.78, 1.95, 0, false, false);
      const srFan = new THREE.Mesh(new THREE.CircleGeometry(1.38, 14, 0, Math.PI), mats.warmWindow);
      srFan.position.set(1.7, 3.22, 0);
      srFan.rotation.y = Math.PI / 2;
      eg.add(srFan);
      for (const fa of [-0.6, 0, 0.6]) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.32, 0.06), mats.darkBronze);
        spoke.position.set(1.74, 3.22 + Math.cos(fa) * 0.66, Math.sin(fa) * 0.66);
        spoke.rotation.x = -fa;
        eg.add(spoke);
      }
      const srArch = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.2, 6, 16, Math.PI), mats.stoneBuff);
      srArch.position.set(1.68, 3.22, 0);
      srArch.rotation.y = Math.PI / 2;
      eg.add(srArch);

      // Engraved bronze hall name plaque above portal
      const pMat = makeSignMaterial(ctx, se.name, '#352a1e', '#e9d7ad', 512, 96);
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 3.6), pMat);
      plaque.position.set(1.72, 5.05, 0);
      eg.add(plaque);

      // Flanking entrance sconces & broad granite steps with iron handrails facing East (+X) onto Arts Quad
      for (const lz of [-2.15, 2.15]) {
        addBox(eg, 0.22, 0.46, 0.22, mats.darkBronze, 1.72, 3.1, lz, false, false);
        addBox(eg, 0.14, 0.26, 0.14, mats.lampGlow, 1.8, 3.1, lz, false, false);
      }
      addStepsWithRails(eg, mats.stoneTrim, mats.darkBronze, {
        x: 1.65,
        y: -0.05,
        z: 0,
        width: 4.8,
        run: 1.9,
        height: 0.72,
        steps: 3,
        facing: '+X',
      });
      // Flanking sandstone step cheek walls & overhanging stone caps
      for (const cz of [-2.65, 2.65]) {
        addBox(eg, 2.05, 1.25, 0.48, mats.stoneBuff, 2.6, 0.18, cz);
        addBox(eg, 2.22, 0.14, 0.62, mats.stoneTrim, 2.6, 0.85, cz);
      }
      // Low grounded Llenroc stone bench-alcove retaining walls framing Arts Quad threshold walks
      for (const az of [-4.85, 4.85]) {
        const alcY = ctx.getHeight(se.x + 5.2, se.z + az) - ey;
        const wallH = 2.25; // sunk >= 1.6m below terrain, rises ~0.62m above
        addBox(eg, 3.8, wallH, 0.72, mats.llenrocStone, 5.2, alcY + 0.62 - wallH * 0.5, az);
        addBox(eg, 4.02, 0.14, 0.88, mats.stoneTrim, 5.2, alcY + 0.68, az);
        addBox(eg, 3.2, 0.08, 0.54, mats.benchWood, 5.2, alcY + 0.78, az, false, true);
      }

      group.add(eg);
    }

    // 10c. Stone Row Second-Empire Mansard Lucarne Dormers, Wrought-Iron Ridge Cresting & Llenroc Chimneys
    const srRoofGroup = new THREE.Group();
    srRoofGroup.name = 'StoneRowMansardDetails';

    const addStoneRowDormer = (wx, wy, wz, rotY = Math.PI / 2) => {
      const dm = new THREE.Group();
      dm.position.set(wx, wy, wz);
      dm.rotation.y = rotY;
      addBox(dm, 1.56, 1.52, 1.15, mats.stoneTrim, 0, 0.76, 0);
      addArchedWindow(dm, {
        x: 0,
        y: 0.78,
        z: 0.58,
        rotY: 0,
        w: 0.9,
        h: 1.18,
        style: 'round',
        glassMat: mats.warmWindow,
        frameMat: mats.limestone,
        mullionMat: mats.darkBronze,
        framePad: 0.1,
        frameDepth: 0.1,
        hasTransom: false,
      });
      const dRoof = makeGableRoof(1.8, 1.38, 1.02, mats.roofSlate);
      dRoof.position.set(0, 1.52, 0);
      dm.add(dRoof);
      addCyl(dm, 0.025, 0.05, 0.52, 5, mats.darkBronze, 0, 2.74, 0.55, false, false);
      srRoofGroup.add(dm);
    };

    const addRidgeCresting = (wx, wy, wz, lenZ) => {
      addBox(srRoofGroup, 0.36, 0.16, lenZ + 0.2, mats.darkBronze, wx, wy + 0.03, wz, false);
      const infill = Math.round(lenZ / 0.42);
      for (let i = 0; i < infill; i++) {
        const lz = wz - lenZ * 0.5 + ((i + 0.5) / infill) * lenZ;
        wroughtIronPickets.push({ parent: srRoofGroup, lx: wx, ly: wy + 0.41, lz, h: 0.56, finial: true });
      }
      addBox(srRoofGroup, 0.07, 0.07, lenZ, mats.darkBronze, wx, wy + 0.14, wz, false, false);
      addBox(srRoofGroup, 0.07, 0.07, lenZ, mats.darkBronze, wx, wy + 0.68, wz, false, false);
      const count = Math.max(4, Math.floor(lenZ / 2.1));
      for (let i = 0; i <= count; i++) {
        const pz = wz - lenZ * 0.5 + (i / count) * lenZ;
        const isFinial = i === 0 || i === count || i % 4 === 0;
        addBox(srRoofGroup, 0.05, isFinial ? 0.98 : 0.68, 0.05, mats.darkBronze, wx, wy + (isFinial ? 0.52 : 0.4), pz, false, false);
        if (isFinial) roofSpears.push({ parent: srRoofGroup, x: wx, y: wy + 0.99, z: pz });
      }
    };

    const addLlenrocChimney = (wx, wy, wz, chH = 3.2) => {
      addScaledBox(srRoofGroup, 1.38, chH, 1.38, mats.llenrocStone, wx, wy + chH * 0.5 - 0.8, wz, 2.4);
      addBox(srRoofGroup, 1.66, 0.28, 1.66, mats.stoneTrim, wx, wy + chH - 0.72, wz);
      addBox(srRoofGroup, 1.82, 0.16, 1.82, mats.limestone, wx, wy + chH - 0.52, wz);
      addBox(srRoofGroup, 1.48, 0.2, 1.48, mats.stoneBuff, wx, wy + chH - 0.36, wz);
      for (const oz of [-0.32, 0.32]) {
        addCyl(srRoofGroup, 0.15, 0.19, 0.55, 8, mats.roofTerracotta, wx, wy + chH - 0.02, wz + oz, false, false);
      }
    };

    // Derive exact campusBuilder.js mansard roof datum (eaveY = maxH + 4 * 3.65, roofBase = eaveY + 0.68, mansardTop = roofBase + ridgeH)
    const srMaxH = (pts) => {
      let mh = -Infinity;
      for (const [px, pz] of pts) mh = Math.max(mh, ctx.getHeight(px, pz));
      return mh;
    };

    // Morrill Hall (OSM: [-66.3,-45.29],[-50.28,-45.8],[-51.86,-95.62],[-67.89,-95.11], span = 17.61m)
    const morrillPts = [[-66.3, -45.29], [-50.28, -45.8], [-51.86, -95.62], [-67.89, -95.11]];
    const morrillEaveY = srMaxH(morrillPts) + 4 * 3.65;
    const morrillRoofBase = morrillEaveY + 0.68;
    const morrillMansardTop = morrillRoofBase + Math.min(5.2, Math.max(2.6, 17.61 * 0.18));
    const morrillEastX = (z) => -50.28 + ((z - (-45.8)) / (-95.62 - (-45.8))) * (-51.86 - (-50.28));
    for (const dz of [-88.0, -81.0, -74.0, -66.0, -59.0, -52.0]) {
      addStoneRowDormer(morrillEastX(dz) - 0.28, morrillRoofBase, dz, Math.PI / 2);
    }
    // Split around the central pavilion crown
    addRidgeCresting(-59.1, morrillMansardTop, -83.95, 11.1);
    addRidgeCresting(-59.1, morrillMansardTop, -57.05, 11.1);
    addLlenrocChimney(-61.5, morrillMansardTop, -86.5, 3.2);
    addLlenrocChimney(-61.5, morrillMansardTop, -54.5, 3.2);

    // White Hall (OSM: [-55.68,-224.71],[-58.07,-276.59],[-74.36,-275.84],[-71.97,-223.97], span = 18.68m)
    const whitePts = [[-55.68, -224.71], [-58.07, -276.59], [-74.36, -275.84], [-71.97, -223.97]];
    const whiteEaveY = srMaxH(whitePts) + 4 * 3.65;
    const whiteRoofBase = whiteEaveY + 0.68;
    const whiteMansardTop = whiteRoofBase + Math.min(5.2, Math.max(2.6, 18.68 * 0.18));
    const whiteEastX = (z) => -55.68 + ((z - (-224.71)) / (-276.59 - (-224.71))) * (-58.07 - (-55.68));
    for (const dz of [-269.0, -262.0, -255.0, -246.0, -239.0, -232.0]) {
      addStoneRowDormer(whiteEastX(dz) - 0.28, whiteRoofBase, dz, Math.PI / 2);
    }
    addRidgeCresting(-65.0, whiteMansardTop, -264.2, 11.4);
    addRidgeCresting(-65.0, whiteMansardTop, -236.8, 11.4);
    addLlenrocChimney(-67.2, whiteMansardTop, -267.0, 3.2);
    addLlenrocChimney(-67.2, whiteMansardTop, -233.5, 3.2);

    // McGraw Hall north & south flanking wings (OSM span = 35.23m -> ridgeH = 5.2m)
    const mcgrawPts = [
      [-51.79, -130.79], [-52.59, -155.75], [-48.24, -155.89], [-48.64, -168.54],
      [-52.6, -168.42], [-53.31, -190.38], [-78.62, -189.57], [-77.89, -167.06],
      [-83.47, -166.88], [-83.16, -157.09], [-77.62, -157.26], [-76.74, -129.99],
    ];
    const mcgrawEaveY = srMaxH(mcgrawPts) + 4 * 3.65;
    const mcgrawRoofBase = mcgrawEaveY + 0.68;
    const mcgrawMansardTop = mcgrawRoofBase + 5.2;
    const mcgrawNorthEastX = (z) => -52.6 + ((z - (-168.42)) / (-190.38 - (-168.42))) * (-53.31 - (-52.6));
    const mcgrawSouthEastX = (z) => -51.79 + ((z - (-130.79)) / (-155.75 - (-130.79))) * (-52.59 - (-51.79));
    for (const dz of [-183.0, -176.0]) {
      addStoneRowDormer(mcgrawNorthEastX(dz) - 0.35, mcgrawRoofBase, dz, Math.PI / 2);
    }
    for (const dz of [-144.0, -137.0]) {
      addStoneRowDormer(mcgrawSouthEastX(dz) - 0.35, mcgrawRoofBase, dz, Math.PI / 2);
    }
    addRidgeCresting(-63.0, mcgrawMansardTop, -179.5, 16.0);
    addRidgeCresting(-63.0, mcgrawMansardTop, -140.5, 16.0);
    addLlenrocChimney(-67.5, mcgrawMansardTop, -184.5, 3.4);
    addLlenrocChimney(-67.5, mcgrawMansardTop, -135.5, 3.4);

    group.add(srRoofGroup);
  }

  // =========================================================================
  // 11. MILSTEIN HALL CANTILEVERED OMA SLAB, SKYLIGHT GRID & CONCRETE DOME
  // =========================================================================
  {
    // 11a. Sculptural Exposed Board-Formed Concrete Milstein Dome (x = 76.0, z = -343.0)
    const dx = 76.0;
    const dz = -343.0;
    const dy = ctx.getHeight(dx, dz);
    const milstein = new THREE.Group();
    milstein.name = 'MilsteinHallRefinements';
    milstein.position.set(dx, dy, dz);

    // Sunk circular concrete foundation plinth
    addCyl(milstein, 12.2, 12.8, 3.4, 24, mats.stoneDark, 0, -1.4, 0);
    // Flattened sculptural OMA concrete auditorium dome
    const mDomeGeo = new THREE.SphereGeometry(10.6, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.46);
    const mDome = new THREE.Mesh(mDomeGeo, mats.concrete);
    mDome.scale.set(1.16, 0.66, 1.04);
    mDome.position.set(0, 0.1, 0);
    enableShadows(mDome, true, true);
    milstein.add(mDome);
    // Crown circular glass oculus skylight
    const oculusRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.18, 8, 20), mats.darkBronze);
    oculusRing.rotation.x = Math.PI / 2;
    oculusRing.position.set(0, 7.02, 0);
    milstein.add(oculusRing);
    const oculusGlass = new THREE.Mesh(new THREE.CircleGeometry(2.05, 20), mats.warmWindow);
    oculusGlass.rotation.x = -Math.PI / 2;
    oculusGlass.position.set(0, 7.06, 0);
    milstein.add(oculusGlass);
    // Dedicated reflective architectural glass for Milstein dome entry, studio fascia reveal & skylights
    const milsteinGlassMat = new THREE.MeshStandardMaterial({
      color: 0x4e6c84,
      emissive: 0xffc878,
      emissiveIntensity: 0.04,
      roughness: 0.12,
      metalness: 0.45,
      envMapIntensity: 1.38,
    });
    patchHeroWindowShader(milsteinGlassMat, {
      variant: 'milstein',
      roomTint: 'vec3(0.96, 0.80, 0.56)',
      baseGlow: 0.06,
      nightBoost: 0.54,
      reflStrength: 0.68,
    });
    nightEmissiveMats.push({ mat: milsteinGlassMat, day: 0.04, sunset: 0.34, night: 0.62 });

    // Recessed dark-bronze & glass auditorium entry facing Sibley Hall (+Z)
    addBox(milstein, 5.4, 3.2, 1.4, mats.darkBronze, 0, 1.65, 10.2);
    addBox(milstein, 4.4, 2.7, 0.4, milsteinGlassMat, 0, 1.6, 10.82, false, false);
    for (const mx of [-1.1, 0, 1.1]) {
      addBox(milstein, 0.08, 2.7, 0.09, mats.darkBronze, mx, 1.6, 11.03, false, false);
    }
    addBox(milstein, 4.4, 0.09, 0.09, mats.darkBronze, 0, 2.48, 11.03, false, false);
    addBox(milstein, 6.2, 0.28, 2.2, mats.concrete, 0, 3.35, 10.7);

    // Grounded circular concrete plaza seating apron around Milstein dome (sunk cleanly into terrain)
    let minPlazaY = 0;
    for (let pi = 0; pi < 8; pi++) {
      const pa = (pi / 8) * Math.PI * 2;
      const py = ctx.getHeight(dx + Math.cos(pa) * 14.8, dz + Math.sin(pa) * 14.8) - dy;
      if (py < minPlazaY) minPlazaY = py;
    }
    const apronBottom = minPlazaY - 1.8;
    const apronTop = 0.18;
    const apronH = Math.max(2.2, apronTop - apronBottom);
    addCyl(milstein, 14.8, 15.2, apronH, 28, mats.stoneTrim, 0, apronBottom + apronH * 0.5, 0);
    const seatingCurb = new THREE.Mesh(new THREE.TorusGeometry(14.1, 0.34, 8, 28), mats.concrete);
    seatingCurb.rotation.x = Math.PI / 2;
    seatingCurb.position.set(0, apronTop + 0.28, 0);
    enableShadows(seatingCurb, true, true);
    milstein.add(seatingCurb);

    // 11b. OMA Cantilevered Steel Roof Fascia & Sedum Green-Roof Skylight Array (seated directly on Milstein eaveY = 11.52m)
    const milsteinFootprint = [
      [104.97, -320.37], [109.06, -320.54], [114.86, -320.77], [113.72, -347.31],
      [113.6, -349.82], [113.01, -364.29], [112.44, -378.7], [112.42, -380.03],
      [59.22, -377.84], [59.29, -374.64], [59.86, -362.44], [49.98, -362.04],
      [50.6, -346.97], [60.43, -347.37], [60.98, -333.97], [104.34, -335.74],
    ];
    let milsteinMaxH = -Infinity;
    for (const [px, pz] of milsteinFootprint) milsteinMaxH = Math.max(milsteinMaxH, ctx.getHeight(px, pz));
    const milsteinEaveY = milsteinMaxH + 2 * 3.65;
    const roofLocalY = milsteinEaveY - dy;
    const sedumMat = new THREE.MeshStandardMaterial({ color: 0x5c734b, roughness: 0.9, metalness: 0.02 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xc8ced6, roughness: 0.34, metalness: 0.62, envMapIntensity: 1.30 });
    const omaRoof = new THREE.Group();
    omaRoof.position.set(86.5 - dx, roofLocalY, -356.5 - dz);
    omaRoof.rotation.y = 0.0413;
    // Silver-gray steel fascia perimeter cap & sedum green roof deck over studio plate
    addBox(omaRoof, 49.0, 0.42, 38.5, steelMat, 0, 0.21, 0);
    addBox(omaRoof, 46.8, 0.16, 36.2, sedumMat, 0, 0.48, 0, false, true);
    // Recessed 1.8m cantilevered studio curtain-wall fascia reveal + instanced dark-bronze mullions
    addBox(omaRoof, 48.64, 1.8, 38.14, milsteinGlassMat, 0, -0.92, 0, false, false);
    const omaMullionCoords = [];
    for (let rx = -24.5; rx <= 24.51; rx += 3.5) {
      omaMullionCoords.push([rx, -0.92, 19.11, 0], [rx, -0.92, -19.11, 0]);
    }
    for (let rz = -19.25; rz <= 19.26; rz += 3.5) {
      omaMullionCoords.push([24.36, -0.92, rz, Math.PI / 2], [-24.36, -0.92, rz, Math.PI / 2]);
    }
    const omaMullionInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.09, 1.82, 0.12),
      mats.darkBronze,
      omaMullionCoords.length
    );
    const omaMtx = new THREE.Object3D();
    for (let mi = 0; mi < omaMullionCoords.length; mi++) {
      const [mx, my, mz, mr] = omaMullionCoords[mi];
      omaMtx.position.set(mx, my, mz);
      omaMtx.rotation.set(0, mr, 0);
      omaMtx.updateMatrix();
      omaMullionInst.setMatrixAt(mi, omaMtx.matrix);
    }
    omaMullionInst.instanceMatrix.needsUpdate = true;
    omaRoof.add(omaMullionInst);
    // Rhythmic vertical steel perimeter truss ribs around the 49m x 38.5m fascia
    for (let rx = -24.5; rx <= 24.51; rx += 3.5) {
      addBox(omaRoof, 0.18, 0.62, 0.22, steelMat, rx, 0.18, 19.3, false, false);
      addBox(omaRoof, 0.18, 0.62, 0.22, steelMat, rx, 0.18, -19.3, false, false);
    }
    for (let rz = -19.25; rz <= 19.26; rz += 3.5) {
      addBox(omaRoof, 0.22, 0.62, 0.18, steelMat, 24.55, 0.18, rz, false, false);
      addBox(omaRoof, 0.22, 0.62, 0.18, steelMat, -24.55, 0.18, rz, false, false);
    }
    // Slim stainless-steel roof-edge guardrail framing the sedum green roof
    for (const railY of [0.92, 1.32]) {
      addBox(omaRoof, 47.6, 0.06, 0.06, steelMat, 0, railY, 18.6, false, false);
      addBox(omaRoof, 47.6, 0.06, 0.06, steelMat, 0, railY, -18.6, false, false);
      addBox(omaRoof, 0.06, 0.06, 37.2, steelMat, 23.8, railY, 0, false, false);
      addBox(omaRoof, 0.06, 0.06, 37.2, steelMat, -23.8, railY, 0, false, false);
    }
    for (let gx = -23.8; gx <= 23.81; gx += 6.8) {
      addBox(omaRoof, 0.06, 0.92, 0.06, steelMat, gx, 0.88, 18.6, false, false);
      addBox(omaRoof, 0.06, 0.92, 0.06, steelMat, gx, 0.88, -18.6, false, false);
    }
    for (let gz = -18.6; gz <= 18.61; gz += 6.2) {
      addBox(omaRoof, 0.06, 0.92, 0.06, steelMat, 23.8, 0.88, gz, false, false);
      addBox(omaRoof, 0.06, 0.92, 0.06, steelMat, -23.8, 0.88, gz, false, false);
    }
    // Signature OMA rhythmic array of 4x6 studio skylights with beveled dark-bronze curb frames & angled glazed monitors
    for (let sx = -18.0; sx <= 18.0; sx += 7.2) {
      for (let sz = -13.5; sz <= 13.5; sz += 9.0) {
        addBox(omaRoof, 2.65, 0.24, 2.65, mats.darkBronze, sx, 0.62, sz);
        addBox(omaRoof, 2.35, 0.36, 2.35, mats.crispWhite, sx, 0.84, sz);
        const skyPane = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.12, 2.02), milsteinGlassMat);
        skyPane.position.set(sx, 1.08, sz);
        skyPane.rotation.x = 0.14;
        omaRoof.add(skyPane);
        addBox(omaRoof, 2.12, 0.08, 0.1, mats.darkBronze, sx, 1.12, sz, false, false);
        const zMullion = addBox(omaRoof, 0.1, 0.08, 2.12, mats.darkBronze, sx, 1.12, sz, false, false);
        zMullion.rotation.x = 0.14;
      }
    }
    milstein.add(omaRoof);

    // 3 pairs of angled dark-bronze steel V-strut edge columns tying the southern OMA slab edge to the dome plaza
    const vStrutUp = new THREE.Vector3(0, 1, 0);
    for (const vx of [-11.8, 13.2, 21.8]) {
      const vz = 5.4;
      const footGround = ctx.getHeight(dx + vx, dz + vz) - dy;
      const footY = Math.min(apronTop, footGround) - 0.15;
      addCyl(milstein, 0.42, 0.5, 1.4, 10, mats.concrete, vx, footY - 0.35, vz);
      const basePos = new THREE.Vector3(vx, footY + 0.25, vz);
      for (const side of [-1, 1]) {
        const topPos = new THREE.Vector3(vx + side * 1.55, roofLocalY - 0.05, vz);
        const sDir = new THREE.Vector3().subVectors(topPos, basePos);
        const sLen = sDir.length();
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, sLen, 8), mats.darkBronze);
        strut.position.copy(basePos).add(topPos).multiplyScalar(0.5);
        strut.quaternion.setFromUnitVectors(vStrutUp, sDir.normalize());
        enableShadows(strut, true, true);
        milstein.add(strut);
      }
    }

    group.add(milstein);
    anchors.milsteinHall = new THREE.Vector3(dx, dy + 13.5, dz);
  }

  // =========================================================================
  // 12. BARNES HALL VICTORIAN RED-BRICK BELL TOWER & HO PLAZA ENTRANCE PORCH
  // =========================================================================
  {
    // 12a. Barnes Hall NW Corner Victorian Bell Tower (seated inside OSM NW corner (12.49,165.17)->(12.84,171.31)->(4.90,171.49))
    const bx = 16.2;
    const bz = 170.0;
    const by = ctx.getHeight(bx, bz);
    const barnesFootprint = [
      [38.02, 167.48], [31.76, 167.84], [31.58, 164.1], [12.49, 165.17],
      [12.84, 171.31], [4.9, 171.49], [2.49, 172.47], [0.53, 174.08],
      [-0.54, 177.1], [4.01, 187.98], [16.77, 187.08], [26.41, 188.96], [38.81, 182.81],
    ];
    let barnesMaxH = -Infinity;
    for (const [px, pz] of barnesFootprint) barnesMaxH = Math.max(barnesMaxH, ctx.getHeight(px, pz));
    const barnesEaveY = barnesMaxH + 3 * 3.65;
    const barnes = new THREE.Group();
    barnes.name = 'BarnesHallBellTower';
    barnes.position.set(bx, by, bz);

    // Red-brick square tower shaft grounded -1.5m into terrain and rising cleanly above Barnes Hall's eaves
    addBox(barnes, 6.2, 21.6, 6.2, mats.brickRed, 0, 9.3, 0);
    // Buff sandstone stringcourses, corner quoins & corbelled eave cornice
    addBox(barnes, 6.55, 0.38, 6.55, mats.stoneTrim, 0, 12.4, 0);
    addBox(barnes, 6.55, 0.36, 6.55, mats.stoneTrim, 0, 16.0, 0);
    addBox(barnes, 6.85, 0.62, 6.85, mats.stoneTrim, 0, 20.1, 0);
    for (const sx of [-3.05, 3.05]) {
      for (const sz of [-3.05, 3.05]) {
        for (let qy = 10.6; qy <= 19.4; qy += 1.25) {
          addBox(barnes, 0.48, 0.48, 0.48, mats.stoneTrim, sx, qy, sz);
        }
      }
    }

    // True Romanesque arched belfry openings on all 4 faces (zero square cutouts!)
    for (const bf of [
      { rotY: 0, dist: 3.14 },
      { rotY: Math.PI, dist: 3.14 },
      { rotY: Math.PI / 2, dist: 3.14 },
      { rotY: -Math.PI / 2, dist: 3.14 },
    ]) {
      const bfg = new THREE.Group();
      bfg.rotation.y = bf.rotY;
      for (const ox of [-1.15, 1.15]) {
        addArchedWindow(bfg, {
          x: ox,
          y: 18.0,
          z: bf.dist,
          rotY: 0,
          w: 1.05,
          h: 2.55,
          style: 'round',
          glassMat: mats.warmWindow,
          frameMat: mats.stoneTrim,
          mullionMat: mats.darkBronze,
          framePad: 0.15,
          frameDepth: 0.14,
        });
      }
      barnes.add(bfg);
    }

    // Cast-bronze bell suspended inside open belfry (y = 18.0)
    addBox(barnes, 4.4, 0.28, 0.34, mats.woodBark, 0, 19.05, 0, false, false);
    addBox(barnes, 0.56, 0.32, 0.38, mats.darkBronze, 0, 18.82, 0, false, false);
    addCyl(barnes, 0.34, 0.62, 0.82, 14, mats.bronze, 0, 18.24, 0, false, false);
    addCyl(barnes, 0.62, 0.84, 0.32, 14, mats.bronze, 0, 17.68, 0, false, false);
    addCyl(barnes, 0.1, 0.14, 0.44, 8, mats.darkBronze, 0, 17.44, 0, false, false);
    addHaloSphere(barnes, 1.5, warmHaloMat, 0, 18.0, 0, 1, 1, 1, 10, 8);

    // Steep Victorian dark-slate pyramidal spire + 4 lucarne dormer gablets + bronze finial
    const bSpire = new THREE.Mesh(new THREE.ConeGeometry(4.65, 9.2, 4), mats.roofSlate);
    bSpire.position.set(0, 20.4 + 4.6, 0);
    bSpire.rotation.y = Math.PI / 4;
    enableShadows(bSpire, true, true);
    barnes.add(bSpire);
    for (const gp of [
      { x: 0, z: 2.35, rotY: 0 },
      { x: 0, z: -2.35, rotY: Math.PI },
      { x: 2.35, z: 0, rotY: Math.PI / 2 },
      { x: -2.35, z: 0, rotY: -Math.PI / 2 },
    ]) {
      const lg = new THREE.Group();
      lg.position.set(gp.x, 20.45, gp.z);
      lg.rotation.y = gp.rotY;
      addBox(lg, 1.35, 1.15, 0.85, mats.brickRed, 0, 0.58, 0);
      addBox(lg, 0.55, 0.72, 0.16, mats.darkBronze, 0, 0.58, 0.4, false, false);
      const lgRoof = makeGableRoof(1.55, 1.05, 0.88, mats.roofSlate);
      lgRoof.position.set(0, 1.15, 0);
      lg.add(lgRoof);
      barnes.add(lg);
    }
    addCyl(barnes, 0.04, 0.11, 1.65, 6, mats.bronze, 0, 30.3, 0);

    // 12b. Barnes Hall West Ho Plaza Romanesque Sandstone Entrance Porch (x = -0.5, z = 176.5)
    const porchLocalX = -0.5 - bx;
    const porchLocalZ = 176.5 - bz;
    const porchY = ctx.getHeight(-1.8, 176.5) - by;
    const bPorch = new THREE.Group();
    bPorch.position.set(porchLocalX, porchY, porchLocalZ);
    addBox(bPorch, 2.4, 5.2, 5.8, mats.stoneTrim, -1.0, 2.1, 0);
    const bpRoof = makeGableRoof(6.2, 2.8, 1.9, mats.roofSlate);
    bpRoof.rotation.y = -Math.PI / 2;
    bpRoof.position.set(-1.0, 4.7, 0);
    bPorch.add(bpRoof);
    // Recessed double doors below springline + arched fanlight transom
    addBox(bPorch, 0.36, 2.45, 2.85, mats.darkBronze, -2.14, 1.65, 0, false, false);
    addBox(bPorch, 0.22, 2.15, 2.3, mats.glassDark, -2.24, 1.65, 0, false, false);
    const bpFan = new THREE.Mesh(new THREE.CircleGeometry(1.36, 14, 0, Math.PI), mats.warmWindow);
    bpFan.position.set(-2.24, 2.88, 0);
    bpFan.rotation.y = -Math.PI / 2;
    bPorch.add(bpFan);
    const bpArch = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.2, 6, 16, Math.PI), mats.stoneBuff);
    bpArch.position.set(-2.22, 2.88, 0);
    bpArch.rotation.y = -Math.PI / 2;
    bPorch.add(bpArch);
    // Carved limestone keystone, springline impost blocks & projecting hood-mould drip-edge
    const bpHood = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.075, 6, 18, Math.PI), mats.limestone);
    bpHood.position.set(-2.32, 2.88, 0);
    bpHood.rotation.y = -Math.PI / 2;
    bPorch.add(bpHood);
    addBox(bPorch, 0.30, 0.44, 0.38, mats.limestone, -2.34, 4.38, 0);
    for (const side of [-1, 1]) {
      addBox(bPorch, 0.34, 0.22, 0.42, mats.limestone, -2.30, 2.84, side * 1.56);
      addBox(bPorch, 0.24, 0.22, 0.24, mats.limestone, -2.32, 2.72, side * 1.76);
    }
    const barnesSignMat = makeSignMaterial(ctx, 'BARNES HALL', '#3b2c20', '#eddcb5', 512, 96);
    const barnesSign = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 3.4), barnesSignMat);
    barnesSign.position.set(-2.26, 4.78, 0);
    bPorch.add(barnesSign);
    addStepsWithRails(bPorch, mats.stoneTrim, mats.darkBronze, {
      x: -2.2,
      y: -0.05,
      z: 0,
      width: 5.0,
      run: 1.9,
      height: 0.72,
      steps: 3,
      facing: '-X',
    });
    barnes.add(bPorch);

    // 12c. Barnes Hall Richardsonian Romanesque North Stepped Red-Brick Gable with Oculus & Auditorium Chimneys
    // Flush on north OSM edge (31.58, 164.1) -> (12.49, 165.17) and seated at eaveY = 11.68m
    const nGableX = 20.0 - bx;
    const nGableZ = 164.75 - bz;
    const nGableY = barnesEaveY - by;
    const nGable = new THREE.Group();
    nGable.position.set(nGableX, nGableY, nGableZ);
    nGable.rotation.y = Math.PI; // face North (-Z)
    addMasonryGable(nGable, {
      span: 11.6,
      peak: 5.0,
      thickness: 0.62,
      x: 0,
      y: 0,
      z: 0,
      rotY: 0,
      mat: mats.brickRed,
      copingMat: mats.stoneTrim,
      wallH: 5.0,
    });
    // Stepped sandstone corbel coping blocks along the Romanesque gable rake
    for (let si = 0; si < 5; si++) {
      const t = si / 4;
      const sxOff = (1 - t) * 5.3;
      const syOff = t * 4.5 + 0.35;
      addBox(nGable, 1.15, 0.34, 0.78, mats.stoneTrim, -sxOff, syOff, 0);
      addBox(nGable, 1.15, 0.34, 0.78, mats.stoneTrim, sxOff, syOff, 0);
    }
    addBox(nGable, 1.1, 0.56, 0.84, mats.stoneTrim, 0, 5.15, 0);
    addBox(nGable, 12.2, 0.34, 0.88, mats.stoneTrim, 0, -0.05, 0);
    // Circular Romanesque oculus window with sandstone voussoir surround & bronze cross mullions
    const oculusGlass = new THREE.Mesh(new THREE.CircleGeometry(1.14, 18), mats.warmWindow);
    oculusGlass.position.set(0, 2.25, 0.34);
    nGable.add(oculusGlass);
    const oculusRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.22, 8, 20), mats.stoneTrim);
    oculusRing.position.set(0, 2.25, 0.34);
    nGable.add(oculusRing);
    addBox(nGable, 2.24, 0.1, 0.08, mats.darkBronze, 0, 2.25, 0.38, false, false);
    addBox(nGable, 0.1, 2.24, 0.08, mats.darkBronze, 0, 2.25, 0.38, false, false);
    barnes.add(nGable);

    // Two tall corbelled red-brick auditorium chimneys rising cleanly above Barnes Hall steep roof (x=18..30, z=172..182)
    for (const [chWX, chWZ] of [[19.5, 174.0], [29.0, 180.5]]) {
      const chLX = chWX - bx;
      const chLZ = chWZ - bz;
      const chBaseY = barnesEaveY - by + 2.0;
      const chH = 8.4;
      addBox(barnes, 1.65, chH, 1.65, mats.brickRed, chLX, chBaseY + chH * 0.5, chLZ);
      addBox(barnes, 1.88, 0.34, 1.88, mats.brickRed, chLX, chBaseY + chH - 0.55, chLZ);
      addBox(barnes, 2.12, 0.3, 2.12, mats.stoneTrim, chLX, chBaseY + chH - 0.22, chLZ);
      addBox(barnes, 1.85, 0.22, 1.85, mats.stoneBuff, chLX, chBaseY + chH + 0.04, chLZ);
      for (const ox of [-0.36, 0.36]) {
        addCyl(barnes, 0.18, 0.22, 0.65, 8, mats.roofTerracotta, chLX + ox, chBaseY + chH + 0.44, chLZ, false, false);
      }
    }

    group.add(barnes);
    anchors.barnesHall = new THREE.Vector3(bx, by + 30.0, bz);
  }

  // =========================================================================
  // 13. HO PLAZA COBBLESTONE TERRACE & CORNELL STORE ENTRANCE CANOPY
  // =========================================================================
  {
    const hoRef = new THREE.Group();
    hoRef.name = 'HoPlazaAndCornellStore';

    // 13a. Crisp terrain-conforming Ho Plaza cobblestone apron (prevents grass poke-through)
    const paverTex = makeGranitePaverTexture();
    const cobbleMat = new THREE.MeshStandardMaterial({
      map: paverTex ? paverTex.map : undefined,
      bumpMap: paverTex ? paverTex.bumpMap : undefined,
      roughnessMap: paverTex ? paverTex.roughnessMap : undefined,
      bumpScale: 0.09,
      color: 0xd6d1ca,
      roughness: 0.88,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    hoCobbleMat = cobbleMat;
    const cobbleGeo = new THREE.PlaneGeometry(34, 78, 18, 36);
    cobbleGeo.rotateX(-Math.PI / 2);
    const cPos = cobbleGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const wx = cPos.getX(i) - 28;
      const wz = cPos.getZ(i) + 142;
      cPos.setXYZ(i, wx, ctx.getHeight(wx, wz) + 0.24, wz);
    }
    cobbleGeo.computeVertexNormals();
    const cobbleMesh = new THREE.Mesh(cobbleGeo, cobbleMat);
    cobbleMesh.receiveShadow = true;
    hoRef.add(cobbleMesh);

    // 5 terrain-conforming transverse pale-granite paving bands subdividing the Ho Plaza cobble bays
    const paleGraniteBandMat = new THREE.MeshStandardMaterial({
      color: 0xbcb6ab,
      roughness: 0.82,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    for (const bz of [109, 125.5, 142, 158.5, 175]) {
      const bandGeo = new THREE.PlaneGeometry(33.2, 0.75, 18, 1);
      bandGeo.rotateX(-Math.PI / 2);
      const bPos = bandGeo.attributes.position;
      for (let i = 0; i < bPos.count; i++) {
        const wx = bPos.getX(i) - 28.0;
        const wz = bPos.getZ(i) + bz;
        bPos.setXYZ(i, wx, ctx.getHeight(wx, wz) + 0.255, wz);
      }
      bandGeo.computeVertexNormals();
      const bandMesh = new THREE.Mesh(bandGeo, paleGraniteBandMat);
      bandMesh.receiveShadow = true;
      hoRef.add(bandMesh);
    }

    // Perimeter curbing sampled from the cobble mesh's own grid so neither surface cuts the other
    const hoGridH = (wx, wz) => {
      const gx = Math.min(17, Math.max(0, Math.floor(((wx + 45) / 34) * 18)));
      const gz = Math.min(35, Math.max(0, Math.floor(((wz - 103) / 78) * 36)));
      const u = ((wx + 45) / 34) * 18 - gx;
      const v = ((wz - 103) / 78) * 36 - gz;
      const at = (i, j) => cPos.getY((gz + j) * 19 + gx + i);
      return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v - 0.24;
    };
    for (const bz of [103.25, 180.75]) {
      addShared(hoRef, makeDrapedPlaneGeo(hoGridH, 34, 0.5, 18, 1, -28, bz, 0.258), paleGraniteBandMat, 0, 0, 0, false, true);
    }
    for (const bx of [-44.75, -11.25]) {
      addShared(hoRef, makeDrapedPlaneGeo(hoGridH, 0.5, 77, 1, 72, bx, 142, 0.258), paleGraniteBandMat, 0, 0, 0, false, true);
    }
    for (const [x0, z0, x1, z1] of [
      [-45, 181, -11, 181], [-11, 181, -11, 103], [-11, 103, -45, 103], [-45, 103, -45, 181],
    ]) {
      addShared(hoRef, makeDrapedSkirtGeo(hoGridH, x0, z0, x1, z1, 72, 0.258), paleGraniteBandMat, 0, 0, 0, false, true);
    }
    addSoldierJoints(hoRef, [
      [-44.5, 103.25, -11.5, 103.25], [-44.5, 180.75, -11.5, 180.75],
      [-44.75, 103.5, -44.75, 180.5], [-11.25, 103.5, -11.25, 180.5],
    ], hoGridH, 0.5, 0.26, 0.9);

    // Central north-south pale-granite promenade spine crossing the transverse bands
    const spineTex = makePaleGraniteSlabTexture();
    const spineMat = new THREE.MeshStandardMaterial({
      map: spineTex ? spineTex.map : undefined,
      bumpMap: spineTex ? spineTex.bumpMap : undefined,
      bumpScale: 0.06,
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    addShared(hoRef, makeDrapedPlaneGeo(ctx.getHeight, 3.6, 76, 3, 38, -28, 142, 0.258), spineMat, 0, 0, 0, false, true);

    // Slotted bronze drain grates let into the paving along both edges of the spine (1 draw call)
    const slotParts = [
      new THREE.BoxGeometry(0.03, 0.03, 1.2).translate(-0.135, 0, 0),
      new THREE.BoxGeometry(0.03, 0.03, 1.2).translate(0.135, 0, 0),
    ];
    for (let i = 0; i <= 12; i++) {
      slotParts.push(new THREE.BoxGeometry(0.26, 0.026, 0.045).translate(0, 0, -0.58 + i * 0.0967));
    }
    const spineGrateCoords = [];
    for (const gz of [117.2, 133.8, 150.2, 166.8]) {
      spineGrateCoords.push([-30.0, gz], [-26.0, gz]);
    }
    const spineGrates = new THREE.InstancedMesh(mergeGeometries(slotParts), mats.bronze, spineGrateCoords.length);
    const spineSumps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.014, 1.18), mats.stoneAO, spineGrateCoords.length);
    const gDummy = new THREE.Object3D();
    spineGrateCoords.forEach(([gx, gz], i) => {
      const pitch = Math.atan2(ctx.getHeight(gx, gz - 0.6) - ctx.getHeight(gx, gz + 0.6), 1.2);
      const gy = ctx.getHeight(gx, gz);
      gDummy.position.set(gx, gy + 0.264, gz);
      gDummy.rotation.set(pitch, 0, 0);
      gDummy.updateMatrix();
      spineGrates.setMatrixAt(i, gDummy.matrix);
      gDummy.position.set(gx, gy + 0.252, gz);
      gDummy.updateMatrix();
      spineSumps.setMatrixAt(i, gDummy.matrix);
    });
    spineGrates.instanceMatrix.needsUpdate = true;
    spineSumps.instanceMatrix.needsUpdate = true;
    spineGrates.receiveShadow = true;
    hoRef.add(spineSumps);
    hoRef.add(spineGrates);

    // Instanced dark cast-iron curb storm drain grates along Ho Plaza east/west granite curbs (1 draw call)
    const drainCoords = [];
    for (const dz of [113.0, 129.5, 146.0, 162.5, 172.0]) {
      drainCoords.push([-44.35, dz], [-11.65, dz]);
    }
    const drainGrates = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.46, 0.05, 0.78),
      mats.roofFlash,
      drainCoords.length
    );
    drainGrates.receiveShadow = true;
    const dDummy = new THREE.Object3D();
    for (let di = 0; di < drainCoords.length; di++) {
      const [dx, dz] = drainCoords[di];
      dDummy.position.set(dx, ctx.getHeight(dx, dz) + 0.245, dz);
      dDummy.rotation.set(0, 0, 0);
      dDummy.updateMatrix();
      drainGrates.setMatrixAt(di, dDummy.matrix);
    }
    drainGrates.instanceMatrix.needsUpdate = true;
    hoRef.add(drainGrates);

    // Cast-iron acorn lamps with Cornell banners lining Ho Plaza east & west edges
    let hoLampIdx = 0;
    for (let cz = 108; cz <= 176; cz += 8.5) {
      if (cz === 116.5 || cz === 142 || cz === 167.5) {
        const lampW = addCampusLamp(hoRef, mats.darkBronze, mats.lampGlow, -44.2, ctx.getHeight(-44.2, cz), cz);
        addLampBanners(lampW, mats.darkBronze, hoLampIdx % 2 === 1, hoLampIdx * 0.9);
        const lampE = addCampusLamp(hoRef, mats.darkBronze, mats.lampGlow, -11.8, ctx.getHeight(-11.8, cz), cz);
        addLampBanners(lampE, mats.darkBronze, hoLampIdx % 2 === 0, hoLampIdx * 0.9 + 0.4);
        hoLampIdx++;
      }
    }

    // Carved Ithaca granite pedestrian bollards framing Ho Plaza thresholds & forecourt (InstancedMesh: 3 draw calls total)
    const bollardCoords = [
      // North Ho Plaza pedestrian entrance (z ~ 108.5)
      [-41.5, 108.5], [-36.0, 108.5], [-30.5, 108.5], [-25.0, 108.5], [-19.5, 108.5], [-14.0, 108.5],
      // South Ho Plaza pedestrian entrance (z ~ 175.5)
      [-41.5, 175.5], [-36.0, 175.5], [-30.5, 175.5], [-25.0, 175.5], [-19.5, 175.5], [-14.0, 175.5],
      // Willard Straight Hall west forecourt edge
      [-43.2, 128.0], [-43.2, 134.5], [-43.2, 149.5], [-43.2, 156.0],
      // Cornell Store east forecourt flanks (clear of entrance steps)
      [-12.6, 128.0], [-12.6, 133.2], [-12.6, 148.8], [-12.6, 154.0],
    ];
    const bCount = bollardCoords.length;
    const bollardPosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.18, 0.96, 8), mats.granite, bCount);
    const bollardCollars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.165, 0.165, 0.09, 8), mats.darkBronze, bCount);
    const bollardCaps = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.155, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mats.stoneTrim,
      bCount
    );
    bollardPosts.castShadow = true;
    bollardPosts.receiveShadow = true;
    bollardCaps.castShadow = true;
    const bDummy = new THREE.Object3D();
    for (let bi = 0; bi < bCount; bi++) {
      const [bx, bz] = bollardCoords[bi];
      const by = ctx.getHeight(bx, bz) - 0.15;
      bDummy.position.set(bx, by + 0.48, bz);
      bDummy.rotation.set(0, Math.PI / 8, 0);
      bDummy.updateMatrix();
      bollardPosts.setMatrixAt(bi, bDummy.matrix);

      bDummy.position.set(bx, by + 0.80, bz);
      bDummy.updateMatrix();
      bollardCollars.setMatrixAt(bi, bDummy.matrix);

      bDummy.position.set(bx, by + 0.95, bz);
      bDummy.updateMatrix();
      bollardCaps.setMatrixAt(bi, bDummy.matrix);
    }
    bollardPosts.instanceMatrix.needsUpdate = true;
    bollardCollars.instanceMatrix.needsUpdate = true;
    bollardCaps.instanceMatrix.needsUpdate = true;
    hoRef.add(bollardPosts, bollardCollars, bollardCaps);

    // 13a-ii. Ho Plaza Commons close-range polish: 4 seat-wall nooks, 4-way bronze fingerpost & threshold planter curbs/chains
    {
      const sampleHoDEM = (cx, cz, hw, hd) => {
        let minH = ctx.getHeight(cx, cz);
        let maxH = minH;
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const h = ctx.getHeight(cx + sx * hw, cz + sz * hd);
            if (h < minH) minH = h;
            if (h > maxH) maxH = h;
          }
        }
        return { minH, maxH };
      };

      // (1) 4 grounded granite-and-slatted-wood gathering seat-wall nooks aligned with transverse pale-granite bands
      const nookSlatGeo = new THREE.BoxGeometry(3.04, 0.042, 0.13);
      const nookCleatGeo = new THREE.BoxGeometry(0.05, 0.04, 0.62);
      const nookArmGeo = new THREE.BoxGeometry(0.055, 0.18, 0.64);
      const nookGlowGeo = new THREE.BoxGeometry(2.86, 0.026, 0.036);
      for (const [nx, nz] of [[-36.2, 125.5], [-19.8, 125.5], [-36.2, 158.5], [-19.8, 158.5]]) {
        const dem = sampleHoDEM(nx, nz, 1.65, 0.45);
        const footY = dem.minH - 0.52;
        const topY = dem.maxH + 0.24;
        const baseH = topY + 0.40 - footY;
        const ng = new THREE.Group();
        ng.position.set(nx, 0, nz);
        addBox(ng, 3.24, baseH, 0.72, mats.granite, 0, footY + baseH * 0.5, 0);
        addBox(ng, 3.36, 0.075, 0.84, mats.stoneTrim, 0, topY + 0.438, 0);
        for (const czOff of [-0.24, -0.08, 0.08, 0.24]) {
          addShared(ng, nookSlatGeo, mats.benchWood, 0, topY + 0.505, czOff);
        }
        for (const cxOff of [-1.2, 0, 1.2]) {
          addShared(ng, nookCleatGeo, mats.darkBronze, cxOff, topY + 0.48, 0, false, false);
        }
        for (const ax of [-1.52, 1.52]) {
          addShared(ng, nookArmGeo, mats.bronze, ax, topY + 0.58, 0, false, false);
        }
        for (const gzOff of [-0.39, 0.39]) {
          addShared(ng, nookGlowGeo, mats.lampGlow, 0, topY + 0.38, gzOff, false, false);
        }
        hoRef.add(ng);
      }

      // (2) Dark-bronze & gilded Cornell Commons 4-way pedestrian fingerpost sign at (-22.6, 142.0, lift +0.24)
      {
        const fx = -22.6;
        const fz = 142.0;
        const fdem = sampleHoDEM(fx, fz, 0.42, 0.42);
        const fFootY = fdem.minH - 0.52;
        const fTopY = fdem.maxH + 0.24;
        const fPlinthH = fTopY + 0.56 - fFootY;
        const fp = new THREE.Group();
        fp.position.set(fx, 0, fz);
        addBox(fp, 0.72, fPlinthH, 0.72, mats.granite, 0, fFootY + fPlinthH * 0.5, 0);
        addBox(fp, 0.80, 0.09, 0.80, mats.stoneTrim, 0, fTopY + 0.60, 0);
        addCyl(fp, 0.12, 0.16, 0.26, 10, mats.polishedBronze, 0, fTopY + 0.76, 0);
        addCyl(fp, 0.068, 0.082, 2.55, 10, mats.darkBronze, 0, fTopY + 2.02, 0);
        addCyl(fp, 0.095, 0.095, 0.08, 10, mats.polishedBronze, 0, fTopY + 3.30, 0, false, false);
        addShared(fp, new THREE.SphereGeometry(0.105, 10, 8), mats.polishedBronze, 0, fTopY + 3.42, 0, false, false);
        const fingerSpecs = [
          { label: 'ARTS QUAD', rotY: Math.PI / 2, yOff: 2.98 },
          { label: 'WILLARD STRAIGHT', rotY: Math.PI, yOff: 2.74 },
          { label: 'CORNELL STORE', rotY: 0, yOff: 2.50 },
          { label: 'COLLEGETOWN', rotY: -Math.PI / 2, yOff: 2.26 },
        ];
        const bladeFrameGeo = new THREE.BoxGeometry(1.16, 0.22, 0.055);
        const bladeFaceGeo = new THREE.BoxGeometry(1.06, 0.17, 0.066);
        const bladeTipGeo = new THREE.ConeGeometry(0.11, 0.18, 4);
        bladeTipGeo.rotateZ(-Math.PI / 2);
        for (const fs of fingerSpecs) {
          const arm = new THREE.Group();
          arm.position.set(0, fTopY + fs.yOff, 0);
          arm.rotation.y = fs.rotY;
          addShared(arm, bladeFrameGeo, mats.darkBronze, 0.62, 0, 0);
          const signMat = makeSignMaterial(ctx, fs.label, '#2b241c', '#ecd39b', 512, 96);
          const face = new THREE.Mesh(bladeFaceGeo, signMat);
          face.position.set(0.61, 0, 0);
          arm.add(face);
          addShared(arm, bladeTipGeo, mats.polishedBronze, 1.28, 0, 0, false, false);
          fp.add(arm);
        }
        hoRef.add(fp);
      }

      // (3) 4 cast-bronze slotted tree/planter rim curbs & paired granite bollards with draped bronze chains at N/S thresholds
      const curbFrameGeo = new THREE.BoxGeometry(1.52, 0.16, 0.14);
      const curbSideGeo = new THREE.BoxGeometry(0.14, 0.16, 1.24);
      const curbSlatGeo = new THREE.BoxGeometry(1.22, 0.03, 0.08);
      const thBolPostGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.96, 8);
      const thBolCollarGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.08, 8);
      const thBolCapGeo = new THREE.SphereGeometry(0.145, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
      for (const [tx, tz] of [[-32.5, 107.5], [-23.5, 107.5], [-32.5, 176.5], [-23.5, 176.5]]) {
        const cdem = sampleHoDEM(tx, tz, 0.85, 0.85);
        const cFootY = cdem.minH - 0.50;
        const cTopY = cdem.maxH + 0.24;
        const cBaseH = cTopY + 0.06 - cFootY;
        const cg = new THREE.Group();
        cg.position.set(tx, 0, tz);
        addBox(cg, 1.56, cBaseH, 1.56, mats.granite, 0, cFootY + cBaseH * 0.5, 0);
        addShared(cg, curbFrameGeo, mats.bronze, 0, cTopY + 0.11, -0.69, false, true);
        addShared(cg, curbFrameGeo, mats.bronze, 0, cTopY + 0.11, 0.69, false, true);
        addShared(cg, curbSideGeo, mats.bronze, -0.69, cTopY + 0.11, 0, false, true);
        addShared(cg, curbSideGeo, mats.bronze, 0.69, cTopY + 0.11, 0, false, true);
        for (const szOff of [-0.46, -0.23, 0.23, 0.46]) {
          addShared(cg, curbSlatGeo, mats.darkBronze, 0, cTopY + 0.075, szOff, false, true);
        }
        hoRef.add(cg);

        // Paired granite bollards outward from spine (keeping x=-30.2..-25.8 unobstructed) with draped bronze chain
        const outDir = tx < -28 ? -1 : 1;
        const bx0 = tx + outDir * 1.15;
        const bx1 = tx + outDir * 3.15;
        const by0 = ctx.getHeight(bx0, tz) + 0.24;
        const by1 = ctx.getHeight(bx1, tz) + 0.24;
        for (const [bx, by] of [[bx0, by0], [bx1, by1]]) {
          addBox(hoRef, 0.42, 0.65, 0.42, mats.granite, bx, by - 0.30, tz, false, true);
          addShared(hoRef, thBolPostGeo, mats.granite, bx, by + 0.46, tz);
          addShared(hoRef, thBolCollarGeo, mats.darkBronze, bx, by + 0.78, tz, false, false);
          addShared(hoRef, thBolCapGeo, mats.bronze, bx, by + 0.93, tz, false, false);
        }
        const chainPts = [];
        for (let ci = 0; ci <= 6; ci++) {
          const u = ci / 6;
          chainPts.push(new THREE.Vector3(
            bx0 + (bx1 - bx0) * u,
            by0 + (by1 - by0) * u + 0.78 - 0.24 * Math.sin(u * Math.PI),
            tz
          ));
        }
        const chainCurve = new THREE.CatmullRomCurve3(chainPts);
        const chainMesh = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 12, 0.022, 6, false), mats.bronze);
        enableShadows(chainMesh, false, true);
        hoRef.add(chainMesh);
      }
    }

    // 13b. The Cornell Store Structural Glass Entrance Canopy & Concrete Portal (x = -6.4, z = 141.0)
    const sx = -6.4;
    const sz = 141.0;
    const sy = ctx.getHeight(sx, sz);
    const store = new THREE.Group();
    store.name = 'CornellStoreEntranceCanopy';
    store.position.set(sx, sy, sz);

    // Exposed board-formed concrete portal & flanking subterranean courtyard retaining walls (sunk -2.0m) + dark-bronze safety guardrails
    addBox(store, 2.2, 6.2, 12.2, mats.concrete, 0.8, 1.9, 0);
    for (const wz of [-8.8, 8.8]) {
      addBox(store, 1.4, 2.8, 6.5, mats.concrete, -1.0, 0.4, wz);
      addBox(store, 1.55, 0.18, 6.7, mats.stoneTrim, -1.0, 1.85, wz);
      // Dark-bronze tubular safety guardrail atop subterranean courtyard retaining wall
      addBox(store, 0.07, 0.06, 6.2, mats.darkBronze, -1.0, 2.88, wz, false, false);
      addBox(store, 0.05, 0.05, 6.2, mats.darkBronze, -1.0, 2.42, wz, false, false);
      for (const pzOff of [-2.9, -1.45, 0, 1.45, 2.9]) {
        addCyl(store, 0.032, 0.035, 0.96, 6, mats.darkBronze, -1.0, 2.41, wz + pzOff, false, false);
      }
    }

    // Dark-bronze steel canopy cantilevered west onto Ho Plaza, framed around an open skylight well.
    // canopyY keeps the frame clear above the streetscape.js glass slab.
    const canopyY = 4.25;
    const wellW = 4.0;
    const wellL = 6.6;
    const canopyX = -2.6;
    const endL = (11.4 - wellL) / 2;
    const sideW = (6.2 - wellW) / 2;
    for (const s of [-1, 1]) {
      addBox(store, 6.2, 0.26, endL, mats.darkBronze, canopyX, canopyY, s * (wellL + endL) / 2);
      addBox(store, 5.8, 0.08, endL - 0.3, mats.roofFlash, canopyX, canopyY + 0.16, s * (wellL + endL) / 2, false, true);
      addBox(store, sideW, 0.26, wellL, mats.darkBronze, canopyX + s * (wellW + sideW) / 2, canopyY, 0);
      addBox(store, wellW + 0.24, 0.2, 0.14, mats.darkBronze, canopyX, canopyY + 0.2, s * (wellL / 2 + 0.05), false, false);
      addBox(store, 0.14, 0.2, wellL + 0.24, mats.darkBronze, canopyX + s * (wellW / 2 + 0.05), canopyY + 0.2, 0, false, false);
    }
    // Underside steel cross-ribs & purlins
    for (const px of [-4.6, -2.6, -0.6]) {
      addBox(store, 0.12, 0.16, 10.8, mats.darkBronze, px, canopyY - 0.16, 0, false, false);
    }
    for (const rz of [-4.8, -2.4, 0, 2.4, 4.8]) {
      addBox(store, 5.6, 0.14, 0.10, mats.darkBronze, -2.6, canopyY - 0.18, rz, false, false);
    }

    // Hipped translucent skylight crown over the well with steel hip, ridge & rafter mullions
    {
      const y0 = canopyY + 0.3;
      const y1 = y0 + 1.15;
      const hx = wellW / 2 + 0.08;
      const hz = wellL / 2 + 0.08;
      const rz = hz - 1.75;
      const crownMat = new THREE.MeshStandardMaterial({
        color: 0xcfe4ee,
        emissive: 0xffc47a,
        emissiveIntensity: 0.03,
        transparent: true,
        opacity: 0.46,
        roughness: 0.12,
        metalness: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      nightEmissiveMats.push({ mat: crownMat, day: 0.03, sunset: 0.32, night: 0.55 });
      const crownGeo = new THREE.BufferGeometry();
      const A = [-hx, y0, -hz];
      const B = [hx, y0, -hz];
      const C = [hx, y0, hz];
      const D = [-hx, y0, hz];
      const R0 = [0, y1, -rz];
      const R1 = [0, y1, rz];
      const tris = [D, R1, R0, D, R0, A, B, R0, R1, B, R1, C, A, R0, B, C, R1, D];
      crownGeo.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
      crownGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tris.flatMap(([px, , pz]) => [px / hx, pz / hz]), 2));
      crownGeo.computeVertexNormals();
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.x = canopyX;
      store.add(crown);
      const steel = new THREE.Group();
      steel.position.x = canopyX;
      addRod(steel, [0, y1, -rz - 0.05], [0, y1, rz + 0.05], 0.06, 0.06, 6, mats.darkBronze, false);
      for (const [corner, ridge] of [[A, R0], [B, R0], [C, R1], [D, R1]]) {
        addRod(steel, corner, ridge, 0.05, 0.05, 6, mats.darkBronze, false);
      }
      for (const s of [-1, 1]) {
        for (let i = 0; i <= 4; i++) {
          const mz = -rz + (i / 4) * rz * 2;
          addRod(steel, [s * hx, y0, mz], [0, y1, mz], 0.032, 0.032, 5, mats.darkBronze, false);
        }
        addRod(steel, [0, y0, s * hz], [0, y1, s * rz], 0.032, 0.032, 5, mats.darkBronze, false);
        addRod(steel, [s * hx * 0.5, (y0 + y1) / 2, -(hz + rz) / 2], [s * hx * 0.5, (y0 + y1) / 2, (hz + rz) / 2], 0.026, 0.026, 5, mats.darkBronze, false);
      }
      store.add(steel);
    }

    // Portal parapet & 4 diagonal steel tension tie-rods holding the outer canopy beam back to the concrete
    addBox(store, 1.5, 2.0, 12.2, mats.concrete, 0.45, 5.9, 0);
    addBox(store, 1.7, 0.18, 12.4, mats.stoneTrim, 0.45, 6.98, 0);
    for (const tz of [-5.35, -4.3, 4.3, 5.35]) {
      addRod(store, [-5.35, canopyY + 0.16, tz], [-0.3, 6.45, tz], 0.04, 0.04, 6, mats.darkBronze, false);
      addBox(store, 0.3, 0.2, 0.14, mats.darkBronze, -5.35, canopyY + 0.2, tz, false, false);
      addBox(store, 0.08, 0.36, 0.3, mats.darkBronze, -0.33, 6.45, tz, false, false);
      addRod(store, [-3.02, 5.29, tz], [-2.63, 5.44, tz], 0.07, 0.07, 6, mats.darkBronze, false);
    }

    // 6 recessed soffit downlights with bronze trim rings + flattened additive canopy aura (0 PointLights)
    const lensGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16);
    const trimRingGeo = new THREE.TorusGeometry(0.23, 0.035, 6, 18);
    trimRingGeo.rotateX(Math.PI / 2);
    for (const [lx, lz] of [[-5.15, -1.3], [-5.15, 1.3], [-3.6, -3.6], [-1.6, -3.6], [-3.6, 3.6], [-1.6, 3.6]]) {
      addShared(store, lensGeo, mats.lampGlow, lx, canopyY - 0.14, lz, false, false);
      addShared(store, trimRingGeo, mats.bronze, lx, canopyY - 0.15, lz, false, false);
    }
    addHaloSphere(store, 3.4, warmHaloMat, -2.6, canopyY - 0.7, 0, 1, 0.42, 1.6, 14, 8);
    // 4 grounded slender steel support columns under the canopy
    for (const cx of [-5.2, -0.5]) {
      for (const cz of [-5.1, 5.1]) {
        const colBaseY = ctx.getHeight(sx + cx, sz + cz) - sy;
        const colH = canopyY - colBaseY + 0.3;
        addCyl(store, 0.14, 0.16, colH, 8, mats.darkBronze, cx, colBaseY + colH * 0.5 - 0.15, cz);
      }
    }
    // Illuminated "THE CORNELL STORE" fascia sign facing Ho Plaza (-X)
    const csSignMat = makeSignMaterial(ctx, 'THE CORNELL STORE', '#B31B1B', '#FFFFFF', 512, 96);
    const csSign = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.92, 8.4), csSignMat);
    csSign.position.set(-5.78, canopyY + 0.22, 0);
    store.add(csSign);

    // Recessed double entrance doors & flanking display windows glazed with the lit bookstore interior
    const storefrontTex = makeBookstoreWindowTexture();
    const storefrontMat = new THREE.MeshStandardMaterial({
      map: storefrontTex || undefined,
      color: storefrontTex ? 0xffffff : 0x3a3024,
      emissive: 0xffe2b8,
      emissiveMap: storefrontTex || undefined,
      emissiveIntensity: 0.15,
      roughness: 0.24,
      metalness: 0.08,
    });
    nightEmissiveMats.push({
      mat: storefrontMat,
      day: 0.15,
      sunset: 0.75,
      night: 1.15,
      baseEmissive: new THREE.Color(0xffe2b8),
      duskEmissive: new THREE.Color(0xff9832),
    });
    const addStorefront = (w, h, cy, cz, u0, u1) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + (u1 - u0) * uv.getX(i));
      const pane = new THREE.Mesh(geo, storefrontMat);
      pane.position.set(-0.5, cy, cz);
      pane.rotation.y = -Math.PI / 2;
      store.add(pane);
    };
    addBox(store, 0.45, 3.3, 6.2, mats.darkBronze, -0.25, 2.3, 0, false, false);
    addStorefront(5.6, 2.9, 2.25, 0, 0, 1);
    for (const dz of [-2.8, -1.4, 0, 1.4, 2.8]) {
      addBox(store, 0.12, 2.95, 0.11, mats.darkBronze, -0.52, 2.25, dz, false, false);
    }
    addBox(store, 0.12, 0.1, 5.6, mats.darkBronze, -0.52, 3.05, 0, false, false);
    for (const dz of [-0.14, 0.14]) {
      addRod(store, [-0.62, 1.5, dz], [-0.62, 2.4, dz], 0.022, 0.022, 6, mats.bronze, false);
    }
    for (const s of [-1, 1]) {
      addBox(store, 0.3, 2.5, 2.1, mats.darkBronze, -0.32, 2.3, s * 4.45, false, false);
      addStorefront(1.86, 2.26, 2.3, s * 4.45, s > 0 ? 0 : 0.75, s > 0 ? 0.25 : 1);
      addBox(store, 0.09, 2.3, 0.07, mats.darkBronze, -0.52, 2.3, s * 4.45, false, false);
    }

    // Granite stair down the steep forecourt grade to the plaza pavers, retained by low stepped cheek-walls
    const stairTopY = 0.72;
    const stairRun = 3.8;
    const stairFootX = -0.5 - stairRun;
    const stairFootY = Math.min(
      ctx.getHeight(sx + stairFootX, sz - 3.2),
      ctx.getHeight(sx + stairFootX, sz),
      ctx.getHeight(sx + stairFootX, sz + 3.2)
    ) - sy + 0.26;
    addStepsWithRails(store, mats.stoneTrim, mats.darkBronze, {
      x: -0.5,
      y: stairFootY,
      z: 0,
      width: 6.4,
      run: stairRun,
      height: stairTopY - stairFootY,
      steps: 16,
      facing: '-X',
    });
    const cheekSegs = 5;
    for (const s of [-1, 1]) {
      for (let i = 0; i < cheekSegs; i++) {
        const segL = (stairRun + 0.3) / cheekSegs;
        const cx = -0.5 - segL * (i + 0.5);
        const treadY = stairTopY + (stairFootY - stairTopY) * (i / cheekSegs);
        const gradeY = Math.max(
          ctx.getHeight(sx + cx - segL / 2, sz + s * 3.9),
          ctx.getHeight(sx + cx + segL / 2, sz + s * 3.9)
        ) - sy;
        const topY = Math.max(treadY + 0.1, gradeY + 0.24);
        addBox(store, segL + 0.01, topY - stairFootY + 0.7, 0.5, mats.granite, cx, (topY + stairFootY - 0.7) / 2, s * 3.48);
        addBox(store, segL + 0.08, 0.09, 0.62, mats.limestone, cx, topY + 0.045, s * 3.48);
      }
      addStonePlanter(store, mats.granite, mats.foliageMain, -6.9, ctx.getHeight(sx - 6.9, sz + s * 4.5) - sy + 0.16, s * 4.5);
    }

    hoRef.add(store);
    group.add(hoRef);
    anchors.cornellStore = new THREE.Vector3(sx, sy + 5.0, sz);
  }

  // =========================================================================
  // 14. STIMSON HALL (1902-03, W.H. Miller) LLENROC STONE & NORTH ARCHED PORTAL
  //     North facade along z = 11.0..12.3 (x = 74.9..129.6), clear of sector_sv_095 SW/W details
  // =========================================================================
  {
    const sx = 102.3;
    const sz = 11.55;
    const sy = ctx.getHeight(sx, sz);
    const stimson = new THREE.Group();
    stimson.name = 'StimsonHallNorthPortal';
    stimson.position.set(sx, sy, sz);
    stimson.rotation.y = 0.0238;

    const minCornerY = Math.min(
      ctx.getHeight(75.4, 12.2),
      ctx.getHeight(102.3, 11.5),
      ctx.getHeight(129.2, 11.0)
    ) - sy;
    const plinthBottom = minCornerY - 2.2;
    const plinthTop = 1.65;
    const plinthH = plinthTop - plinthBottom;

    // Continuous Llenroc rusticated north water-table, Boardman-aligned 2nd-floor stringcourse & dentiled cornice
    addBox(stimson, 54.4, plinthH, 0.55, mats.llenrocStone, 0, plinthBottom + plinthH * 0.5, -0.18);
    addBox(stimson, 54.8, 0.42, 0.72, mats.stoneTrim, 0, 5.15, -0.24);
    addBox(stimson, 55.2, 0.78, 1.05, mats.stoneTrim, 0, 15.85, -0.32);
    // Carved dentil blocks along the y = 15.85 main cornice
    for (let dx = -26.4; dx <= 26.41; dx += 1.1) {
      addBox(stimson, 0.34, 0.34, 0.38, mats.stoneTrim, dx, 15.32, -0.68, false, false);
    }

    // 4 flanking pairs of tall keystoned piano-nobile north windows (local x = -20..-9 and +9..+20)
    const stimsonWinPairs = [
      [-19.5, -16.8],
      [-12.2, -9.5],
      [9.5, 12.2],
      [16.8, 19.5],
    ];
    for (const pair of stimsonWinPairs) {
      for (const wx of pair) {
        addArchedWindow(stimson, {
          x: wx,
          y: 8.35,
          z: -0.3,
          rotY: Math.PI,
          w: 1.42,
          h: 3.55,
          style: 'round',
          glassMat: mats.warmWindow,
          frameMat: mats.stoneTrim,
          mullionMat: mats.darkBronze,
          framePad: 0.18,
          frameDepth: 0.14,
        });
        // Carved limestone keystone atop each piano-nobile arch
        addBox(stimson, 0.36, 0.48, 0.28, mats.limestone, wx, 10.34, -0.42, false, false);
        // Aligned 3rd-floor rectangular framed window above
        addBox(stimson, 1.66, 2.55, 0.18, mats.stoneTrim, wx, 12.9, -0.28, false, false);
        addBox(stimson, 1.32, 2.2, 0.14, mats.glassDark, wx, 12.9, -0.36, false, false);
        addBox(stimson, 1.82, 0.18, 0.26, mats.limestone, wx, 11.58, -0.36, false, false);
      }
    }

    // Projecting Romanesque Llenroc-stone main entrance pavilion facing North (-Z) toward Arts Quad
    const pavBottom = plinthBottom;
    const pavTop = 7.4;
    const pavH = pavTop - pavBottom;
    addBox(stimson, 9.4, pavH, 2.5, mats.llenrocStone, 0, pavBottom + pavH * 0.5, -1.15);
    addBox(stimson, 9.8, 0.36, 2.85, mats.stoneTrim, 0, 5.15, -1.2);
    addBox(stimson, 10.0, 0.48, 2.95, mats.stoneTrim, 0, pavTop + 0.12, -1.2);

    // Carved limestone roof balustrade atop the projecting north entrance pavilion (y = 7.4)
    for (const px of [-4.6, -2.15, 2.15, 4.6]) {
      addBox(stimson, 0.56, 1.06, 0.56, mats.limestone, px, pavTop + 0.88, -2.42);
    }
    for (const px of [-4.6, 4.6]) {
      addBox(stimson, 0.56, 1.06, 0.56, mats.limestone, px, pavTop + 0.88, -0.22);
      addBox(stimson, 0.34, 0.16, 2.45, mats.limestone, px, pavTop + 1.44, -1.32);
      for (const bz of [-1.85, -1.32, -0.78]) {
        addCyl(stimson, 0.08, 0.1, 0.88, 6, mats.stoneTrim, px, pavTop + 0.88, bz, false, false);
      }
    }
    addBox(stimson, 9.75, 0.16, 0.34, mats.limestone, 0, pavTop + 1.44, -2.42);
    for (let bx = -4.05; bx <= 4.06; bx += 0.52) {
      if (Math.abs(Math.abs(bx) - 2.15) < 0.34) continue;
      addCyl(stimson, 0.08, 0.1, 0.88, 6, mats.stoneTrim, bx, pavTop + 0.88, -2.42, false, false);
    }

    // Central copper-patina & dark-slate rooftop cupola ventilator emerging cleanly above Stimson hipped roof peak (30.55m)
    const stimsonFootprint = [
      [129.55, 10.97], [130.23, 38.79], [115.14, 39.14], [114.87, 28.05],
      [108.62, 28.19], [108.79, 35.22], [96.81, 35.51], [96.65, 28.58],
      [90.89, 28.72], [91.19, 40.93], [75.63, 41.3], [74.93, 12.28],
    ];
    let stimsonMaxH = -Infinity;
    for (const [px, pz] of stimsonFootprint) stimsonMaxH = Math.max(stimsonMaxH, ctx.getHeight(px, pz));
    const stimsonEaveY = stimsonMaxH + 4 * 3.65;
    const stimsonRoofPeak = stimsonEaveY + 0.68 + Math.min(7.2, Math.max(2.6, 30.33 * 0.22));
    const cupBaseY = stimsonRoofPeak - sy;
    const cupZ = 10.5;
    addBox(stimson, 3.6, 2.4, 3.6, mats.llenrocStone, 0, cupBaseY + 0.6, cupZ);
    addBox(stimson, 4.0, 0.28, 4.0, mats.limestone, 0, cupBaseY + 1.85, cupZ);
    addCyl(stimson, 1.46, 1.52, 2.35, 8, mats.stoneTrim, 0, cupBaseY + 3.15, cupZ);
    addCyl(stimson, 1.38, 1.38, 1.45, 8, mats.darkBronze, 0, cupBaseY + 3.15, cupZ, false, false);
    addCyl(stimson, 1.42, 1.42, 0.28, 8, mats.warmWindow, 0, cupBaseY + 4.08, cupZ, false, false);
    addCyl(stimson, 1.72, 1.72, 0.24, 8, mats.roofSlate, 0, cupBaseY + 4.42, cupZ);
    const cupDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.48, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mats.copperPatina
    );
    cupDome.position.set(0, cupBaseY + 4.52, cupZ);
    enableShadows(cupDome, true, true);
    stimson.add(cupDome);
    addCyl(stimson, 0.03, 0.1, 1.75, 6, mats.copperPatina, 0, cupBaseY + 6.65, cupZ);

    // Flanking rusticated stone entry piers with quoined blocks
    for (const px of [-3.5, 3.5]) {
      addBox(stimson, 1.65, 5.8, 0.72, mats.llenrocStone, px, 2.4, -2.28);
      addBox(stimson, 1.85, 0.32, 0.9, mats.stoneTrim, px, 5.38, -2.32);
    }

    // Recessed double bronze doors strictly below springline + true semicircular fanlight & heavy stone voussoir arch
    addBox(stimson, 3.6, 2.85, 0.42, mats.darkBronze, 0, 2.15, -2.35, false, false);
    addBox(stimson, 3.0, 2.52, 0.24, mats.glassDark, 0, 2.12, -2.48, false, false);
    addBox(stimson, 0.14, 2.6, 0.14, mats.darkBronze, 0, 2.12, -2.56, false, false);
    const stFan = new THREE.Mesh(new THREE.CircleGeometry(1.62, 16, 0, Math.PI), mats.warmWindow);
    stFan.position.set(0, 3.58, -2.48);
    stFan.rotation.y = Math.PI;
    stimson.add(stFan);
    for (const fa of [-0.65, 0, 0.65]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.56, 0.06), mats.darkBronze);
      spoke.position.set(Math.sin(fa) * 0.78, 3.58 + Math.cos(fa) * 0.78, -2.54);
      spoke.rotation.z = -fa;
      stimson.add(spoke);
    }
    const stArch = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.28, 8, 18, Math.PI), mats.stoneTrim);
    stArch.position.set(0, 3.58, -2.44);
    stimson.add(stArch);
    // Carved stone keystone at arch crown + springline impost blocks & projecting hood-mould drip-edge
    addBox(stimson, 0.56, 0.72, 0.52, mats.limestone, 0, 5.42, -2.48);
    addBox(stimson, 0.64, 0.14, 0.58, mats.stoneTrim, 0, 5.82, -2.54);
    const stHood = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.085, 6, 20, Math.PI), mats.limestone);
    stHood.position.set(0, 3.58, -2.58);
    stimson.add(stHood);
    for (const side of [-1, 1]) {
      addBox(stimson, 0.46, 0.26, 0.44, mats.limestone, side * 1.84, 3.54, -2.54);
      addBox(stimson, 0.52, 0.10, 0.50, mats.stoneTrim, side * 1.84, 3.70, -2.56);
      addBox(stimson, 0.24, 0.26, 0.26, mats.limestone, side * 2.12, 3.42, -2.58);
    }

    // Engraved "STIMSON HALL" stone frieze plaque & flanking dark-bronze lanterns
    const stimSignMat = makeSignMaterial(ctx, 'STIMSON HALL', '#5c5851', '#ebe4d5', 512, 96);
    const stimSign = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.72, 0.16), stimSignMat);
    stimSign.position.set(0, 6.45, -2.46);
    stimSign.rotation.y = Math.PI;
    stimson.add(stimSign);
    for (const lx of [-2.55, 2.55]) {
      addBox(stimson, 0.24, 0.5, 0.24, mats.darkBronze, lx, 3.35, -2.58, false, false);
      addBox(stimson, 0.15, 0.28, 0.15, mats.lampGlow, lx, 3.35, -2.66, false, false);
    }

    // Broad granite entrance steps with dark-bronze handrails descending North (-Z)
    const stStepY = ctx.getHeight(sx, sz - 4.4) - sy;
    addStepsWithRails(stimson, mats.stoneTrim, mats.darkBronze, {
      x: 0,
      y: Math.min(0.15, stStepY) - 0.05,
      z: -2.45,
      width: 6.2,
      run: 2.3,
      height: Math.max(0.75, 0.9 - Math.min(0.15, stStepY)),
      steps: 3,
      facing: '-Z',
    });

    // Flanking stone planters & campus bench along Stimson north lawn
    addStonePlanter(stimson, mats.stoneTrim, mats.foliageMain, -4.4, ctx.getHeight(sx - 4.4, sz - 3.6) - sy, -3.6);
    addStonePlanter(stimson, mats.stoneTrim, mats.foliageMain, 4.4, ctx.getHeight(sx + 4.4, sz - 3.6) - sy, -3.6);
    addCampusBench(stimson, mats.benchWood, mats.darkBronze, -9.2, ctx.getHeight(sx - 9.2, sz - 3.4) - sy, -3.4, Math.PI);

    group.add(stimson);
    anchors.stimsonHall = new THREE.Vector3(sx, sy + 16.5, sz + 10.0);
  }

  // =========================================================================
  // 15. LINCOLN HALL (1888, Charles Babcock — Music Dept) RED BRICK & ARTS QUAD PORTICO
  //     West facade facing Arts Quad along x = 67.8..70.0, z = -270.1..-210.2 (h = 9.1)
  // =========================================================================
  {
    const lx = 68.89;
    const lz = -240.2;
    const ly = ctx.getHeight(lx, lz);
    const lincoln = new THREE.Group();
    lincoln.name = 'LincolnHallPortico';
    lincoln.position.set(lx, ly, lz);
    // Align flush with Lincoln's real west OSM edge (69.96, -210.21) -> (67.82, -270.10)
    lincoln.rotation.y = Math.atan2(69.96 - 67.82, -210.21 - (-270.10));

    // Grounded Medina-sandstone & granite porch terrace sunk -2.2m into terrain
    addBox(lincoln, 4.4, 3.4, 11.4, mats.granite, -1.9, -0.65, 0);
    addBox(lincoln, 4.7, 0.26, 11.8, mats.stoneTrim, -1.9, 1.15, 0);

    // 4 paired Romanesque sandstone portico columns with molded plinths & foliate capitals
    const lColH = 5.6;
    const lColX = -3.45;
    for (const cz of [-4.2, -1.65, 1.65, 4.2]) {
      addBox(lincoln, 0.92, 0.42, 0.92, mats.stoneTrim, lColX, 1.42, cz);
      addCyl(lincoln, 0.32, 0.38, lColH, 12, mats.stoneBuff, lColX, 1.63 + lColH * 0.5, cz);
      addBox(lincoln, 0.88, 0.34, 0.88, mats.stoneTrim, lColX, 1.63 + lColH + 0.16, cz);
    }

    // Sandstone entablature, "LINCOLN HALL" frieze plaque & steep Victorian red-brick/slate cross-gable roof
    const lEntabY = 1.63 + lColH + 0.72;
    addBox(lincoln, 4.4, 0.92, 10.8, mats.stoneTrim, -1.9, lEntabY, 0);
    const lincSignMat = makeSignMaterial(ctx, 'LINCOLN HALL', '#6e372b', '#f2e6d0', 512, 96);
    const lincSign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 6.4), lincSignMat);
    lincSign.position.set(-4.14, lEntabY + 0.02, 0);
    lincoln.add(lincSign);

    const lGable = makeGableRoof(11.4, 4.9, 3.1, mats.roofSlate);
    lGable.rotation.y = -Math.PI / 2;
    lGable.position.set(-1.9, lEntabY + 0.46, 0);
    lincoln.add(lGable);
    const lTymp = makeGableRoof(9.4, 0.2, 2.35, mats.brickRed);
    lTymp.rotation.y = -Math.PI / 2;
    lTymp.position.set(-4.26, lEntabY + 0.62, 0);
    lincoln.add(lTymp);
    // Circular sandstone Music oculus medallion in gable tympanum
    const lOculus = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.11, 6, 16), mats.stoneTrim);
    lOculus.rotation.y = Math.PI / 2;
    lOculus.position.set(-4.38, lEntabY + 1.55, 0);
    lincoln.add(lOculus);
    const lOculusGlass = new THREE.Mesh(new THREE.CircleGeometry(0.5, 14), mats.warmWindow);
    lOculusGlass.rotation.y = -Math.PI / 2;
    lOculusGlass.position.set(-4.4, lEntabY + 1.55, 0);
    lincoln.add(lOculusGlass);

    // Recessed Romanesque arched doorway behind portico (zero square light cutouts!)
    addBox(lincoln, 0.55, 4.6, 4.2, mats.stoneTrim, 0.1, 3.4, 0);
    addBox(lincoln, 0.36, 2.65, 2.75, mats.darkBronze, -0.14, 2.55, 0, false, false);
    addBox(lincoln, 0.22, 2.35, 2.25, mats.glassDark, -0.26, 2.52, 0, false, false);
    const lFan = new THREE.Mesh(new THREE.CircleGeometry(1.32, 14, 0, Math.PI), mats.warmWindow);
    lFan.position.set(-0.26, 3.88, 0);
    lFan.rotation.y = -Math.PI / 2;
    lincoln.add(lFan);
    for (const fa of [-0.6, 0, 0.6]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.26, 0.06), mats.darkBronze);
      spoke.position.set(-0.3, 3.88 + Math.cos(fa) * 0.63, Math.sin(fa) * 0.63);
      spoke.rotation.x = -fa;
      lincoln.add(spoke);
    }
    const lArch = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.18, 6, 16, Math.PI), mats.stoneBuff);
    lArch.position.set(-0.24, 3.88, 0);
    lArch.rotation.y = -Math.PI / 2;
    lincoln.add(lArch);

    // Flanking Romanesque arched windows on the main west facade beside the portico
    for (const wz of [-14.0, -9.2, 9.2, 14.0]) {
      addArchedWindow(lincoln, {
        x: -0.05,
        y: 5.55,
        z: wz,
        rotY: -Math.PI / 2,
        w: 1.45,
        h: 2.9,
        style: 'round',
        glassMat: mats.warmWindow,
        frameMat: mats.stoneTrim,
        mullionMat: mats.darkBronze,
        framePad: 0.18,
        frameDepth: 0.16,
      });
    }

    // 4 Victorian gabled roof dormers + central slate ridge cupola aligned to Lincoln eaveY = 17.24m / roofPeak = 25.12m
    const lincolnFootprint = [
      [115.34, -261], [116.72, -222.29], [104.43, -221.84], [104.3, -225.74],
      [93.54, -225.36], [94.05, -211.06], [69.96, -210.21], [67.82, -270.1],
      [90.63, -270.91], [91.16, -256.06], [102.13, -256.45], [101.98, -260.53],
    ];
    let lincolnMaxH = -Infinity;
    for (const [px, pz] of lincolnFootprint) lincolnMaxH = Math.max(lincolnMaxH, ctx.getHeight(px, pz));
    const lincolnEaveY = lincolnMaxH + 3 * 3.65;
    const lincolnRoofBase = lincolnEaveY + 0.68;
    const lincolnRoofPeak = lincolnRoofBase + 7.2;
    const lDormerY = lincolnRoofBase - ly;
    for (const dz of [-18.5, -10.5, 10.5, 18.5]) {
      const dm = new THREE.Group();
      dm.position.set(2.2, lDormerY, dz);
      dm.rotation.y = -Math.PI / 2;
      addBox(dm, 2.2, 1.7, 1.9, mats.brickRed, 0, 0.85, 0);
      addArchedWindow(dm, {
        x: 0,
        y: 0.88,
        z: 0.96,
        rotY: 0,
        w: 0.92,
        h: 1.25,
        style: 'round',
        glassMat: mats.warmWindow,
        frameMat: mats.stoneTrim,
        mullionMat: mats.darkBronze,
        framePad: 0.1,
        frameDepth: 0.1,
        hasTransom: false,
      });
      const dRoof = makeGableRoof(2.55, 2.2, 1.3, mats.roofSlate);
      dRoof.position.set(0, 1.7, 0);
      dm.add(dRoof);
      lincoln.add(dm);
    }
    // Central roof lantern / ventilator cupola seated directly on Lincoln's hipped ridge peak (25.12m)
    const lCupBaseY = lincolnRoofPeak - ly;
    addBox(lincoln, 3.2, 2.4, 3.2, mats.brickRed, 20.0, lCupBaseY + 0.6, 0);
    addBox(lincoln, 3.5, 0.28, 3.5, mats.stoneTrim, 20.0, lCupBaseY + 1.85, 0);
    const lCupolaRoof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.6, 4), mats.roofSlate);
    lCupolaRoof.position.set(20.0, lCupBaseY + 3.3, 0);
    lCupolaRoof.rotation.y = Math.PI / 4;
    enableShadows(lCupolaRoof, true, true);
    lincoln.add(lCupolaRoof);
    addCyl(lincoln, 0.04, 0.08, 1.1, 6, mats.bronze, 20.0, lCupBaseY + 5.0, 0);

    // Broad granite entrance steps descending West (-X) onto the Arts Quad walkway + lamps & bench
    const lStepY = ctx.getHeight(lx - 5.6, lz) - ly;
    addStepsWithRails(lincoln, mats.stoneTrim, mats.darkBronze, {
      x: -4.15,
      y: Math.min(0.25, lStepY) - 0.05,
      z: 0,
      width: 7.4,
      run: 2.2,
      height: Math.max(0.85, 1.2 - Math.min(0.25, lStepY)),
      steps: 4,
      facing: '-X',
    });
    addCampusLamp(lincoln, mats.darkBronze, mats.lampGlow, -5.8, ctx.getHeight(lx - 5.8, lz - 5.6) - ly, -5.6);
    addCampusLamp(lincoln, mats.darkBronze, mats.lampGlow, -5.8, ctx.getHeight(lx - 5.8, lz + 5.6) - ly, 5.6);
    addCampusBench(lincoln, mats.benchWood, mats.darkBronze, -5.4, ctx.getHeight(lx - 5.4, lz - 9.5) - ly, -9.5, Math.PI / 2);

    group.add(lincoln);
    anchors.lincolnHall = new THREE.Vector3(lx + 10.0, ly + 13.0, lz);
  }

  // =========================================================================
  // 16. OLIVE TJADEN HALL (1883, Charles Babcock) VICTORIAN BRICK, PORTAL & RESTORED SPIRE
  //     OSM footprint: x = -85.4..-45.3, z = -337.2..-309.0 (h = 16.7)
  // =========================================================================
  {
    // 16a. Restored Victorian Corner Spire / Steeple crowning the SW projecting bay (x = -81.4, z = -311.2)
    const tx = -81.4;
    const tz = -311.2;
    const ty = ctx.getHeight(tx, tz);
    const tjaden = new THREE.Group();
    tjaden.name = 'OliveTjadenHallRefinements';
    tjaden.position.set(tx, ty, tz);

    // Red-brick & buff-sandstone quoined belfry stage rising cleanly above the 16.7m mansard roof
    addBox(tjaden, 5.2, 6.4, 5.2, mats.brickRed, 0, 17.8, 0);
    addBox(tjaden, 5.55, 0.36, 5.55, mats.stoneTrim, 0, 15.6, 0);
    addBox(tjaden, 5.75, 0.56, 5.75, mats.stoneTrim, 0, 21.1, 0);
    for (const qx of [-2.58, 2.58]) {
      for (const qz of [-2.58, 2.58]) {
        for (let qy = 16.2; qy <= 20.4; qy += 1.05) {
          addBox(tjaden, 0.44, 0.42, 0.44, mats.stoneTrim, qx, qy, qz);
        }
      }
    }
    // Paired true Romanesque arched belfry windows on all 4 spire-tower faces
    for (const tf of [
      { rotY: 0, dist: 2.64 },
      { rotY: Math.PI, dist: 2.64 },
      { rotY: Math.PI / 2, dist: 2.64 },
      { rotY: -Math.PI / 2, dist: 2.64 },
    ]) {
      const fg = new THREE.Group();
      fg.rotation.y = tf.rotY;
      for (const ox of [-0.95, 0.95]) {
        addArchedWindow(fg, {
          x: ox,
          y: 18.7,
          z: tf.dist,
          rotY: 0,
          w: 0.88,
          h: 2.25,
          style: 'round',
          glassMat: mats.warmWindow,
          frameMat: mats.stoneTrim,
          mullionMat: mats.darkBronze,
          framePad: 0.12,
          frameDepth: 0.12,
        });
      }
      tjaden.add(fg);
    }
    // Steep Victorian dark-slate pyramidal steeple + 4 lucarne dormer gablets + copper-patina finial
    const tSpire = new THREE.Mesh(new THREE.ConeGeometry(3.95, 8.6, 4), mats.roofSlate);
    tSpire.position.set(0, 21.4 + 4.3, 0);
    tSpire.rotation.y = Math.PI / 4;
    enableShadows(tSpire, true, true);
    tjaden.add(tSpire);
    for (const gp of [
      { x: 0, z: 1.95, rotY: 0 },
      { x: 0, z: -1.95, rotY: Math.PI },
      { x: 1.95, z: 0, rotY: Math.PI / 2 },
      { x: -1.95, z: 0, rotY: -Math.PI / 2 },
    ]) {
      const lg = new THREE.Group();
      lg.position.set(gp.x, 21.45, gp.z);
      lg.rotation.y = gp.rotY;
      addBox(lg, 1.15, 1.0, 0.78, mats.brickRed, 0, 0.5, 0);
      addBox(lg, 0.46, 0.62, 0.14, mats.darkBronze, 0, 0.52, 0.36, false, false);
      const lgRoof = makeGableRoof(1.32, 0.95, 0.78, mats.roofSlate);
      lgRoof.position.set(0, 1.0, 0);
      lg.add(lgRoof);
      tjaden.add(lg);
    }
    addCyl(tjaden, 0.04, 0.1, 1.75, 6, mats.copperPatina, 0, 30.8, 0);

    // 16b. South Victorian Red-Brick & Buff-Sandstone Arched Entrance Portal (x = -61.0, z = -311.2, facing +Z)
    const pLocX = -61.0 - tx;
    const pLocZ = -311.2 - tz;
    const pLocY = ctx.getHeight(-61.0, -309.5) - ty;
    const tPorch = new THREE.Group();
    tPorch.position.set(pLocX, pLocY, pLocZ);
    // Rusticated sandstone & brick entrance surround sunk -2.0m into ground
    addBox(tPorch, 6.4, 7.2, 2.4, mats.stoneBuff, 0, 2.2, 0.9);
    addBox(tPorch, 6.7, 0.36, 2.7, mats.stoneTrim, 0, 5.85, 0.95);
    const tpRoof = makeGableRoof(6.8, 2.9, 2.1, mats.roofSlate);
    tpRoof.position.set(0, 6.0, 0.95);
    tPorch.add(tpRoof);
    // Recessed double doors strictly below springline + true semicircular fanlight & stone voussoir arch
    addBox(tPorch, 3.0, 2.65, 0.38, mats.darkBronze, 0, 2.1, 2.02, false, false);
    addBox(tPorch, 2.45, 2.35, 0.22, mats.glassDark, 0, 2.08, 2.14, false, false);
    const tpFan = new THREE.Mesh(new THREE.CircleGeometry(1.42, 14, 0, Math.PI), mats.warmWindow);
    tpFan.position.set(0, 3.42, 2.15);
    tPorch.add(tpFan);
    for (const fa of [-0.6, 0, 0.6]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.36, 0.06), mats.darkBronze);
      spoke.position.set(Math.sin(fa) * 0.68, 3.42 + Math.cos(fa) * 0.68, 2.19);
      spoke.rotation.z = -fa;
      tPorch.add(spoke);
    }
    const tpArch = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.22, 6, 16, Math.PI), mats.stoneTrim);
    tpArch.position.set(0, 3.42, 2.12);
    tPorch.add(tpArch);
    const tjSignMat = makeSignMaterial(ctx, 'OLIVE TJADEN HALL', '#6e3229', '#f2e5ce', 512, 96);
    const tjSign = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.62, 0.14), tjSignMat);
    tjSign.position.set(0, 5.25, 2.18);
    tPorch.add(tjSign);
    addStepsWithRails(tPorch, mats.stoneTrim, mats.darkBronze, {
      x: 0,
      y: -0.05,
      z: 2.15,
      width: 5.2,
      run: 2.0,
      height: 0.78,
      steps: 3,
      facing: '+Z',
    });
    addStonePlanter(tPorch, mats.stoneTrim, mats.foliageMain, -3.5, 0, 2.6);
    addStonePlanter(tPorch, mats.stoneTrim, mats.foliageMain, 3.5, 0, 2.6);
    tjaden.add(tPorch);

    // South mansard roof sandstone dormers seated flush on each south OSM wall segment of Olive Tjaden Hall
    // West-center (-78.31,-312.05)->(-64.46,-312.61), center (-64.40,-311.19)->(-57.56,-311.47), east (-57.63,-313.08)->(-45.27,-313.58)
    const tjadenMaxH = Math.max(
      ctx.getHeight(-46.23, -337.17),
      ctx.getHeight(-45.27, -313.58),
      ctx.getHeight(-84.57, -309.03),
      ctx.getHeight(-85.38, -328.73)
    );
    const tjadenDormerY = tjadenMaxH + 4 * 3.65 + 0.68 - ty;
    for (const [dx, wallZ] of [[-72.0, -312.31], [-61.0, -311.33], [-51.0, -313.35]]) {
      const dm = new THREE.Group();
      dm.position.set(dx - tx, tjadenDormerY, wallZ - tz);
      addBox(dm, 2.0, 1.6, 1.4, mats.brickRed, 0, 0.8, 0);
      addArchedWindow(dm, {
        x: 0,
        y: 0.82,
        z: 0.72,
        rotY: 0,
        w: 0.86,
        h: 1.18,
        style: 'round',
        glassMat: mats.warmWindow,
        frameMat: mats.stoneTrim,
        mullionMat: mats.darkBronze,
        framePad: 0.1,
        frameDepth: 0.1,
        hasTransom: false,
      });
      const dRoof = makeGableRoof(2.25, 1.65, 1.15, mats.roofSlate);
      dRoof.position.set(0, 1.6, 0);
      dm.add(dRoof);
      tjaden.add(dm);
    }

    group.add(tjaden);
    anchors.tjadenHall = new THREE.Vector3(tx + 12.0, ty + 28.0, tz);
  }

  // =========================================================================
  // 17. DAY HALL (1947 Art Deco Indiana Limestone) EAST MAIN ENTRANCE WING & PORTAL
  //     Abuts sector_sv_095 Day Hall main block cleanly at x = 114.5 (x = 114.5..127.0, z = 63.8..81.8)
  // =========================================================================
  {
    const dayEast = new THREE.Group();
    dayEast.name = 'DayHallArtDecoEastEntrance';
    const refY = ctx.getHeight(96.0, 72.0);
    const minY = Math.min(
      ctx.getHeight(114.5, 63.8),
      ctx.getHeight(127.0, 63.8),
      ctx.getHeight(114.5, 81.8),
      ctx.getHeight(127.0, 81.8)
    );
    const sinkY = minY - 2.6;
    const topY = refY + 15.8;
    const wingH = topY - sinkY;
    const wingCY = sinkY + wingH * 0.5;
    const cx = 120.75;
    const cz = 72.8;

    // 4-story Indiana limestone east wing matching sector_sv_095 Day Hall cornice height exactly
    addBox(dayEast, 12.5, wingH, 18.0, mats.limestone, cx, wingCY, cz);
    // Rusticated dark-limestone ground plinth & Art Deco stepped roof parapet + setback penthouse
    const plH = refY + 1.4 - sinkY;
    addBox(dayEast, 12.8, plH, 18.4, mats.stoneTrim, cx, sinkY + plH * 0.5, cz);
    addBox(dayEast, 12.9, 0.72, 18.5, mats.crispWhite, cx, topY + 0.35, cz);
    addBox(dayEast, 9.6, 0.92, 14.2, mats.limestone, cx, topY + 1.12, cz);
    // Stepped limestone Art Deco crown finial + brushed-bronze flagpole on east setback penthouse
    addBox(dayEast, 2.8, 0.72, 5.2, mats.limestone, cx + 3.1, topY + 1.92, cz);
    addBox(dayEast, 2.0, 0.64, 3.4, mats.crispWhite, cx + 3.1, topY + 2.58, cz);
    addBox(dayEast, 1.2, 0.54, 1.8, mats.limestone, cx + 3.1, topY + 3.16, cz);
    addCyl(dayEast, 0.04, 0.08, 7.2, 8, mats.bronze, cx + 3.1, topY + 6.95, cz);
    const dayFinialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), mats.bronze);
    dayFinialOrb.position.set(cx + 3.1, topY + 10.62, cz);
    dayEast.add(dayFinialOrb);
    addBox(dayEast, 0.05, 1.02, 1.85, mats.carnelian, cx + 3.1, topY + 9.85, cz + 0.96, false, false);

    // Fluted Art Deco vertical limestone piers & recessed dark-bronze spandrel window bays on N, S & E facades
    for (let px = 115.6; px <= 126.0; px += 3.4) {
      addBox(dayEast, 0.72, wingH - 0.8, 0.42, mats.crispWhite, px, wingCY, 63.72);
      addBox(dayEast, 0.72, wingH - 0.8, 0.42, mats.crispWhite, px, wingCY, 81.88);
    }
    for (let wy = refY + 3.2; wy <= topY - 1.6; wy += 3.55) {
      for (const px of [117.3, 120.7, 124.1]) {
        addBox(dayEast, 2.2, 2.1, 0.16, mats.glassDark, px, wy, 63.72, false, false);
        addBox(dayEast, 2.2, 2.1, 0.16, mats.glassDark, px, wy, 81.88, false, false);
      }
      for (const pz of [66.6, 79.0]) {
        addBox(dayEast, 0.16, 2.1, 2.4, mats.glassDark, 127.06, wy, pz, false, false);
      }
      // Vertical reeded Art Deco dark-bronze spandrel panels between 4-story window bands
      if (wy + 3.55 <= topY - 1.5) {
        const spY = wy + 1.775;
        for (const px of [117.3, 120.7, 124.1]) {
          for (const fz of [63.7, 81.9]) {
            addBox(dayEast, 2.16, 1.24, 0.14, mats.darkBronze, px, spY, fz, false, false);
            for (const rx of [-0.8, -0.4, 0, 0.4, 0.8]) {
              addBox(dayEast, 0.06, 1.18, 0.18, mats.bronze, px + rx, spY, fz, false, false);
            }
          }
        }
        for (const pz of [66.6, 79.0]) {
          addBox(dayEast, 0.14, 1.24, 2.36, mats.darkBronze, 127.08, spY, pz, false, false);
          for (const rz of [-0.85, -0.42, 0, 0.42, 0.85]) {
            addBox(dayEast, 0.18, 1.18, 0.06, mats.bronze, 127.1, spY, pz + rz, false, false);
          }
        }
      }
    }
    for (const pz of [64.4, 68.8, 76.8, 81.2]) {
      addBox(dayEast, 0.48, wingH - 0.6, 0.82, mats.crispWhite, 127.08, wingCY, pz);
    }

    // Monumental 1947 Art Deco Indiana Limestone East Main Entrance Portal (x = 127.0, z = 71.8, facing +X toward Feeney Way)
    const entX = 127.0;
    const entZ = 71.8;
    const entY = ctx.getHeight(entX + 1.8, entZ);
    const portal = new THREE.Group();
    portal.position.set(entX, entY, entZ);

    // Stepped Art Deco limestone entrance surround & flanking fluted pylons (sunk -2.0m)
    addBox(portal, 1.9, 9.2, 8.4, mats.limestone, 0.65, 3.3, 0);
    addBox(portal, 2.25, 0.52, 8.9, mats.crispWhite, 0.72, 7.95, 0);
    for (const pz of [-3.4, 3.4]) {
      addBox(portal, 1.2, 8.0, 1.15, mats.crispWhite, 1.15, 3.7, pz);
      // Carved Art Deco bronze/stone circular relief medallions flanking portal
      const med = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.18, 16), mats.bronze);
      med.rotation.z = Math.PI / 2;
      med.position.set(1.78, 5.4, pz);
      portal.add(med);
    }

    // Deeply recessed bronze triple entrance doors & Art Deco transom grille + warm dusk vestibule glow
    addBox(portal, 0.55, 4.9, 5.2, mats.darkBronze, 1.48, 2.95, 0, false, false);
    addBox(portal, 0.12, 3.85, 4.1, mats.warmWindow, 1.56, 2.9, 0, false, false);
    addBox(portal, 0.28, 4.35, 4.5, mats.glassDark, 1.64, 2.9, 0, false, false);
    addHaloSphere(portal, 1.75, warmHaloMat, 2.0, 3.05, 0, 0.72, 1.0, 1.35, 10, 8);
    for (const dz of [-1.45, 0, 1.45]) {
      addBox(portal, 0.14, 4.4, 0.12, mats.bronze, 1.78, 2.9, dz, false, false);
    }
    addBox(portal, 0.18, 0.2, 4.7, mats.bronze, 1.78, 3.65, 0, false, false);
    // Warm recessed Art Deco soffit & flanking bronze torchère wall sconces with soft additive dusk halos
    addBox(portal, 1.1, 0.16, 5.4, mats.crispWhite, 1.75, 5.48, 0);
    for (const lz of [-2.9, 2.9]) {
      addCyl(portal, 0.12, 0.08, 0.75, 8, mats.bronze, 1.82, 3.6, lz, false, false);
      addCyl(portal, 0.14, 0.1, 0.34, 8, mats.lampGlow, 1.82, 4.12, lz, false, false);
      addHaloSphere(portal, 0.62, warmHaloMat, 1.85, 4.12, lz, 1, 1, 1, 10, 8);
    }

    // Carved "DAY HALL" Art Deco limestone frieze sign above entrance
    const daySignMat = makeSignMaterial(ctx, 'DAY HALL', '#dcd5c6', '#2b2723', 512, 96);
    const daySign = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 5.8), daySignMat);
    daySign.position.set(1.72, 6.72, 0);
    portal.add(daySign);

    // Broad granite Art Deco entrance steps with bronze handrails descending East (+X) onto Feeney Way walkway
    const dStepY = ctx.getHeight(entX + 4.2, entZ) - entY;
    addStepsWithRails(portal, mats.stoneTrim, mats.bronze, {
      x: 1.65,
      y: Math.min(0.1, dStepY) - 0.05,
      z: 0,
      width: 7.2,
      run: 2.4,
      height: Math.max(0.75, 0.85 - Math.min(0.1, dStepY)),
      steps: 3,
      facing: '+X',
    });
    addStonePlanter(portal, mats.limestone, mats.foliageMain, 3.4, ctx.getHeight(entX + 3.4, entZ - 4.6) - entY, -4.6);
    addStonePlanter(portal, mats.limestone, mats.foliageMain, 3.4, ctx.getHeight(entX + 3.4, entZ + 4.6) - entY, 4.6);
    addCampusLamp(portal, mats.darkBronze, mats.lampGlow, 5.4, ctx.getHeight(entX + 5.4, entZ - 4.5) - entY, -4.5);
    addCampusLamp(portal, mats.darkBronze, mats.lampGlow, 5.4, ctx.getHeight(entX + 5.4, entZ + 4.5) - entY, 4.5);
    // Grounded Feeney Way bluestone entry apron with flanking Art Deco limestone bollards
    const dayApronY = ctx.getHeight(entX + 6.4, entZ) - entY;
    addBox(portal, 5.2, 2.0, 9.6, mats.granite, 6.4, dayApronY - 0.94, 0);
    addBox(portal, 5.45, 0.1, 9.85, mats.stoneTrim, 6.4, dayApronY + 0.06, 0, false, true);
    for (const bz of [-4.2, -2.5, 2.5, 4.2]) {
      const bolY = ctx.getHeight(entX + 8.4, entZ + bz) - entY;
      addCyl(portal, 0.19, 0.22, 1.8, 8, mats.limestone, 8.4, bolY + 0.05, bz);
      addCyl(portal, 0.22, 0.22, 0.08, 8, mats.bronze, 8.4, bolY + 0.86, bz, false, false);
      addCyl(portal, 0.17, 0.21, 0.14, 8, mats.crispWhite, 8.4, bolY + 0.96, bz, false, false);
    }

    dayEast.add(portal);
    group.add(dayEast);
    anchors.dayHall = new THREE.Vector3(cx, topY + 2.0, cz);
  }

  // =========================================================================
  // 18. BAKER LABORATORY (1921, Gibb & Waltz) NEOCLASSICAL LIMESTONE PEDIMENT & STEPS
  //     Sits atop the East Ave slope north of Physical Sciences (x = 203..246, z = -302.4..-246.4)
  // =========================================================================
  {
    const bx = 224.5;
    const bz = -274.4;
    const refY = ctx.getHeight(203.0, -272.4);
    const minY = Math.min(
      ctx.getHeight(203.0, -302.4),
      ctx.getHeight(246.0, -302.4),
      ctx.getHeight(203.0, -246.4),
      ctx.getHeight(246.0, -246.4),
      ctx.getHeight(198.0, -272.4)
    );
    const baker = new THREE.Group();
    baker.name = 'BakerLaboratory';
    baker.position.set(bx, refY, bz);

    const sinkY = minY - refY - 3.2;
    const mainTop = 16.8;
    const mainH = mainTop - sinkY;
    const mainCY = sinkY + mainH * 0.5;

    // 4-story neoclassical Indiana limestone & buff ashlar main chemistry hall
    addBox(baker, 43.0, mainH, 56.0, mats.stoneBuff, 0, mainCY, 0);
    // Rusticated Llenroc-gray basement plinth sunk deep into East Ave slope
    const baseTop = 2.1;
    const baseH = baseTop - sinkY;
    addBox(baker, 43.7, baseH, 56.7, mats.llenrocStone, 0, sinkY + baseH * 0.5, 0);
    // Molded limestone water-table, intermediate belt course & classical dentiled cornice + parapet
    addBox(baker, 44.0, 0.42, 57.0, mats.limestone, 0, baseTop + 0.15, 0);
    addBox(baker, 44.1, 0.44, 57.1, mats.limestone, 0, 12.6, 0);
    addBox(baker, 44.8, 0.88, 57.8, mats.limestone, 0, mainTop + 0.3, 0);
    addBox(baker, 43.6, 1.05, 56.6, mats.stoneTrim, 0, mainTop + 1.2, 0);
    // Classical cornice dentil blocks along mainTop on W, N & S facades
    for (let dz = -27.5; dz <= 27.51; dz += 1.25) {
      if (Math.abs(dz - 2.0) < 10.2) continue;
      addBox(baker, 0.34, 0.32, 0.34, mats.limestone, -22.05, mainTop - 0.16, dz, false, false);
    }
    for (let dx = -20.5; dx <= 20.51; dx += 1.35) {
      for (const fz of [-28.45, 28.45]) {
        addBox(baker, 0.34, 0.32, 0.34, mats.limestone, dx, mainTop - 0.16, fz, false, false);
      }
    }
    // Low-pitched hipped dark-slate roof & central chemistry clerestory monitor
    addBox(baker, 41.2, 0.6, 54.0, mats.roofSlate, 0, mainTop + 1.85, 0);
    addBox(baker, 20.0, 2.2, 34.0, mats.stoneTrim, 2.0, mainTop + 3.0, 0);
    addBox(baker, 20.8, 0.36, 34.8, mats.roofSlate, 2.0, mainTop + 4.2, 0);
    // Louvered penthouse mechanical screens & rooftop chemistry fume-hood exhaust stacks
    for (const sideX of [-8.06, 12.06]) {
      for (const lz of [-10.0, 0, 10.0]) {
        addBox(baker, 0.16, 1.48, 7.6, mats.darkBronze, sideX, mainTop + 3.05, lz, false, false);
      }
    }
    const stackSpecs = [
      [6.2, -13.5], [-2.2, -8.0], [6.2, -2.5],
      [-2.2, 2.5], [6.2, 8.0], [-2.2, 13.5],
    ];
    for (const [sx, sz] of stackSpecs) {
      addBox(baker, 1.15, 0.48, 1.15, mats.concrete, sx, mainTop + 4.55, sz);
      addCyl(baker, 0.34, 0.38, 3.6, 10, mats.roofFlash, sx, mainTop + 6.5, sz);
      addCyl(baker, 0.48, 0.34, 0.46, 10, mats.darkBronze, sx, mainTop + 8.48, sz);
    }

    // Vertically aligned neoclassical colonnade pilasters & recessed window bays on West & North/South facades
    for (let wz = -24.0; wz <= 24.0; wz += 4.8) {
      if (Math.abs(wz - 2.0) < 9.5) continue;
      addBox(baker, 0.55, mainTop - baseTop - 0.6, 1.05, mats.limestone, -21.65, (baseTop + mainTop) * 0.5, wz);
      for (const wy of [4.6, 8.4, 12.0, 14.8]) {
        const isWarmLab = (Math.abs(Math.round(wz * 10)) + Math.round(wy * 10)) % 3 === 0;
        addBox(baker, 0.18, 2.35, 2.55, isWarmLab ? mats.warmWindow : mats.glassDark, -21.56, wy, wz + 2.4, false, false);
        addBox(baker, 0.08, 2.35, 0.09, mats.darkBronze, -21.67, wy, wz + 2.4, false, false);
        addBox(baker, 0.08, 0.08, 2.55, mats.darkBronze, -21.67, wy + 0.25, wz + 2.4, false, false);
        addBox(baker, 0.28, 0.2, 2.8, mats.limestone, -21.62, wy - 1.25, wz + 2.4, false, false);
      }
    }
    for (let wx = -17.0; wx <= 17.0; wx += 6.8) {
      for (const fz of [-28.08, 28.08]) {
        addBox(baker, 1.0, mainTop - baseTop - 0.6, 0.48, mats.limestone, wx, (baseTop + mainTop) * 0.5, fz);
        for (const wy of [4.6, 8.4, 12.0, 14.8]) {
          addBox(baker, 3.2, 2.3, 0.16, mats.glassDark, wx + 3.4, wy, fz, false, false);
        }
      }
    }

    // Monumental West Hexastyle Classical Limestone Pediment & Portico (centered at world z = -272.4 -> local z = +2.0)
    const portZ = 2.0;
    const portX = -21.5;
    // Raised granite/limestone portico podium sunk -3.0m into slope
    const podBottom = sinkY;
    const podTop = 2.25;
    const podH = podTop - podBottom;
    addBox(baker, 6.2, podH, 21.8, mats.granite, portX - 2.6, podBottom + podH * 0.5, portZ);
    addBox(baker, 6.6, 0.28, 22.2, mats.limestone, portX - 2.6, podTop + 0.1, portZ);

    // 6 monumental fluted neoclassical limestone columns supporting the pediment
    const bColH = 10.2;
    const bColX = portX - 4.55;
    for (const cz of [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]) {
      addBox(baker, 1.22, 0.44, 1.22, mats.limestone, bColX, podTop + 0.42, portZ + cz);
      addCyl(baker, 0.42, 0.5, bColH, 14, mats.limestone, bColX, podTop + 0.64 + bColH * 0.5, portZ + cz);
      addCyl(baker, 0.62, 0.44, 0.36, 12, mats.limestone, bColX, podTop + 0.64 + bColH + 0.16, portZ + cz);
      addBox(baker, 1.24, 0.24, 1.24, mats.crispWhite, bColX, podTop + 0.64 + bColH + 0.42, portZ + cz);
    }

    // Classical architrave, "BAKER LABORATORY" frieze, dentiled cornice & broad triangular limestone pediment
    const bEntabY = podTop + 0.64 + bColH + 1.08;
    addBox(baker, 6.0, 1.25, 19.6, mats.limestone, portX - 2.55, bEntabY, portZ);
    addBox(baker, 6.6, 0.38, 20.4, mats.crispWhite, portX - 2.55, bEntabY + 0.78, portZ);
    const bakerSignMat = makeSignMaterial(ctx, 'BAKER LABORATORY', '#ddd6c7', '#262320', 512, 96);
    const bakerSign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 11.4), bakerSignMat);
    bakerSign.position.set(portX - 5.6, bEntabY + 0.02, portZ);
    baker.add(bakerSign);

    const bPed = makeGableRoof(20.4, 6.2, 3.85, mats.limestone);
    bPed.rotation.y = -Math.PI / 2;
    bPed.position.set(portX - 2.55, bEntabY + 0.96, portZ);
    baker.add(bPed);
    const bTymp = makeGableRoof(16.8, 0.2, 2.9, mats.stoneBuff);
    bTymp.rotation.y = -Math.PI / 2;
    bTymp.position.set(portX - 5.66, bEntabY + 1.18, portZ);
    baker.add(bTymp);
    // Carved circular limestone relief cartouche inside the west pediment tympanum
    const bCartRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.14, 8, 18), mats.crispWhite);
    bCartRing.rotation.y = -Math.PI / 2;
    bCartRing.position.set(portX - 5.76, bEntabY + 2.24, portZ);
    baker.add(bCartRing);
    const bCartDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.14, 16), mats.limestone);
    bCartDisc.rotation.z = Math.PI / 2;
    bCartDisc.position.set(portX - 5.74, bEntabY + 2.24, portZ);
    baker.add(bCartDisc);
    const bCartBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.2, 12), mats.bronze);
    bCartBoss.rotation.z = Math.PI / 2;
    bCartBoss.position.set(portX - 5.8, bEntabY + 2.24, portZ);
    baker.add(bCartBoss);
    // Classical apex & corner acroteria finials on Baker pediment
    addBox(baker, 0.56, 0.45, 0.76, mats.limestone, portX - 5.55, bEntabY + 4.98, portZ);
    addCyl(baker, 0.12, 0.34, 0.82, 8, mats.crispWhite, portX - 5.55, bEntabY + 5.58, portZ);
    for (const az of [-9.95, 9.95]) {
      addBox(baker, 0.52, 0.42, 0.62, mats.limestone, portX - 5.55, bEntabY + 1.18, portZ + az);
      addCyl(baker, 0.1, 0.28, 0.68, 8, mats.crispWhite, portX - 5.55, bEntabY + 1.72, portZ + az);
    }

    // Recessed classical triple bronze entrance doors & arched transom behind the hexastyle portico
    addBox(baker, 0.55, 5.4, 7.6, mats.limestone, portX - 0.1, podTop + 2.8, portZ);
    addBox(baker, 0.36, 3.4, 5.8, mats.darkBronze, portX - 0.35, podTop + 1.9, portZ, false, false);
    addBox(baker, 0.22, 3.0, 5.1, mats.glassDark, portX - 0.48, podTop + 1.88, portZ, false, false);
    for (const dz of [-1.7, 0, 1.7]) {
      addBox(baker, 0.14, 3.1, 0.12, mats.bronze, portX - 0.58, podTop + 1.88, portZ + dz, false, false);
    }
    const bTransom = new THREE.Mesh(new THREE.CircleGeometry(1.65, 16, 0, Math.PI), mats.warmWindow);
    bTransom.position.set(portX - 0.48, podTop + 3.6, portZ);
    bTransom.rotation.y = -Math.PI / 2;
    baker.add(bTransom);
    const bTransomRing = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.16, 6, 16, Math.PI), mats.limestone);
    bTransomRing.position.set(portX - 0.46, podTop + 3.6, portZ);
    bTransomRing.rotation.y = -Math.PI / 2;
    baker.add(bTransomRing);

    // Grand tiered granite entrance steps descending West (-X) down the East Ave slope toward Lincoln Hall
    const stepFootY = ctx.getHeight(191.5, -272.4) - refY;
    const totalStepH = Math.max(1.8, podTop - stepFootY);
    addStepsWithRails(baker, mats.stoneTrim, mats.darkBronze, {
      x: portX - 5.7,
      y: stepFootY - 0.08,
      z: portZ,
      width: 14.6,
      run: 6.4,
      height: totalStepH,
      steps: 7,
      facing: '-X',
    });
    // Flanking monumental granite cheek walls & acorn campus lamps
    for (const cz of [-7.75, 7.75]) {
      const cwH = totalStepH + 1.8;
      addBox(baker, 6.8, cwH, 0.85, mats.granite, portX - 8.9, stepFootY + cwH * 0.5 - 1.2, portZ + cz);
      addBox(baker, 7.0, 0.22, 1.0, mats.limestone, portX - 8.9, stepFootY + totalStepH * 0.55 + 0.65, portZ + cz);
      addCampusLamp(baker, mats.darkBronze, mats.lampGlow, portX - 12.0, ctx.getHeight(bx + portX - 12.0, bz + portZ + cz) - refY, portZ + cz);
    }
    addStonePlanter(baker, mats.limestone, mats.foliageMain, portX - 6.4, podTop + 0.15, portZ - 9.2);
    addStonePlanter(baker, mats.limestone, mats.foliageMain, portX - 6.4, podTop + 0.15, portZ + 9.2);

    group.add(baker);
    anchors.bakerLab = new THREE.Vector3(bx, refY + 19.0, bz);
  }

  // =========================================================================
  // 19. ROCKEFELLER HALL (1904, Carrère & Hastings) CLASSICAL PORTICO & SKYLIGHT
  //     West courtyard recess at x = 211.6..213.2, z = -146..-106 (h = 12.9)
  // =========================================================================
  {
    const rx = 212.2;
    const rz = -126.4;
    const ry = ctx.getHeight(rx, rz);
    const rock = new THREE.Group();
    rock.name = 'RockefellerHallPortico';
    rock.position.set(rx, ry, rz);
    rock.rotation.y = 0.04;

    // Grounded limestone & granite classical entrance terrace sunk -2.2m into terrain
    addBox(rock, 4.6, 3.4, 12.4, mats.granite, -2.0, -0.65, 0);
    addBox(rock, 5.0, 0.26, 12.8, mats.limestone, -2.0, 1.15, 0);

    // 4 Carrère & Hastings Classical Revival limestone columns with capitals
    const rColH = 6.8;
    const rColX = -3.75;
    for (const cz of [-4.4, -1.55, 1.55, 4.4]) {
      addBox(rock, 1.0, 0.4, 1.0, mats.limestone, rColX, 1.42, cz);
      addCyl(rock, 0.34, 0.41, rColH, 12, mats.limestone, rColX, 1.62 + rColH * 0.5, cz);
      addBox(rock, 0.98, 0.3, 0.98, mats.crispWhite, rColX, 1.62 + rColH + 0.16, cz);
    }

    // Classical limestone entablature, "ROCKEFELLER HALL" frieze & triangular pediment
    const rEntabY = 1.62 + rColH + 0.78;
    addBox(rock, 4.6, 1.02, 11.4, mats.limestone, -2.0, rEntabY, 0);
    addBox(rock, 5.1, 0.3, 12.0, mats.crispWhite, -2.0, rEntabY + 0.64, 0);
    const rockSignMat = makeSignMaterial(ctx, 'ROCKEFELLER HALL', '#e2dacb', '#2a2622', 512, 96);
    const rockSign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.64, 7.6), rockSignMat);
    rockSign.position.set(-4.34, rEntabY + 0.02, 0);
    rock.add(rockSign);

    const rPed = makeGableRoof(12.0, 4.9, 2.55, mats.limestone);
    rPed.rotation.y = -Math.PI / 2;
    rPed.position.set(-2.0, rEntabY + 0.78, 0);
    rock.add(rPed);
    const rTymp = makeGableRoof(9.6, 0.18, 1.85, mats.brickRed);
    rTymp.rotation.y = -Math.PI / 2;
    rTymp.position.set(-4.46, rEntabY + 0.95, 0);
    rock.add(rTymp);

    // Recessed classical arched doorway with semicircular fanlight & bronze doors (zero square cutouts)
    addBox(rock, 0.52, 4.7, 4.2, mats.limestone, 0.12, 3.45, 0);
    addBox(rock, 0.36, 2.75, 2.8, mats.darkBronze, -0.14, 2.58, 0, false, false);
    addBox(rock, 0.22, 2.45, 2.3, mats.glassDark, -0.26, 2.55, 0, false, false);
    const rFan = new THREE.Mesh(new THREE.CircleGeometry(1.36, 14, 0, Math.PI), mats.warmWindow);
    rFan.position.set(-0.26, 3.95, 0);
    rFan.rotation.y = -Math.PI / 2;
    rock.add(rFan);
    const rArch = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.16, 6, 16, Math.PI), mats.limestone);
    rArch.position.set(-0.24, 3.95, 0);
    rArch.rotation.y = -Math.PI / 2;
    rock.add(rArch);

    // Buff limestone belt course, projecting cornice at real eaveY (32.16m) & skylight lantern above hipped roof peak (40.04m)
    const rockFootprint = [
      [205.81, -84.56], [202.48, -166.54], [250.12, -168.53], [256.08, -87.9],
      [234.52, -87.01], [215.07, -82.13], [255.13, -110.67], [250.83, -149.71],
    ];
    let rockMaxH = -Infinity;
    for (const [px, pz] of rockFootprint) rockMaxH = Math.max(rockMaxH, ctx.getHeight(px, pz));
    const rockEaveY = rockMaxH + 4 * 3.65;
    const rockCorniceY = rockEaveY - ry;
    const rockLanternY = rockEaveY + 0.68 + 7.2 - ry;
    addBox(rock, 0.55, 0.42, 38.6, mats.limestone, -0.15, 5.1, 0);
    addBox(rock, 0.85, 0.65, 39.0, mats.limestone, -0.25, rockCorniceY, 0);
    addBox(rock, 9.5, 2.1, 24.0, mats.stoneTrim, 11.0, rockLanternY + 0.15, 0);
    addBox(rock, 9.0, 0.34, 23.2, mats.limestone, 11.0, rockLanternY + 1.37, 0);
    const rockLantern = makeGableRoof(8.6, 22.6, 2.35, mats.warmWindow);
    rockLantern.position.set(11.0, rockLanternY + 1.53, 0);
    rock.add(rockLantern);
    addBox(rock, 0.22, 0.24, 22.9, mats.darkBronze, 11.0, rockLanternY + 3.9, 0);
    const rSlopeLen = Math.hypot(4.3, 2.35) + 0.15;
    const rSlopeAng = Math.atan2(2.35, 4.3);
    for (let lz = -10.4; lz <= 10.41; lz += 2.6) {
      for (const side of [-1, 1]) {
        const rib = addBox(rock, rSlopeLen, 0.1, 0.1, mats.darkBronze, 11.0 + side * 2.15, rockLanternY + 2.73, lz, false, false);
        rib.rotation.z = -side * rSlopeAng;
      }
    }

    // Limestone roof balustrade atop the 4-column portico flanks & main west parapet cornice
    const rPortTopY = rEntabY + 0.79;
    for (const pz of [-5.75, 5.75]) {
      addBox(rock, 4.0, 0.16, 0.3, mats.limestone, -2.25, rPortTopY + 1.02, pz);
      for (const px of [-4.15, -0.35]) {
        addBox(rock, 0.48, 0.96, 0.48, mats.limestone, px, rPortTopY + 0.48, pz);
      }
      for (let bx = -3.55; bx <= -0.95; bx += 0.52) {
        addCyl(rock, 0.075, 0.095, 0.82, 6, mats.stoneTrim, bx, rPortTopY + 0.48, pz, false, false);
      }
    }
    addBox(rock, 0.32, 0.16, 38.6, mats.limestone, -0.35, rockCorniceY + 1.34, 0);
    for (const pz of [-19.0, -12.8, -6.4, 0, 6.4, 12.8, 19.0]) {
      addBox(rock, 0.52, 0.98, 0.52, mats.limestone, -0.35, rockCorniceY + 0.82, pz);
    }
    for (let bz = -18.2; bz <= 18.21; bz += 0.85) {
      if (Math.abs(bz % 6.4) < 0.45) continue;
      addCyl(rock, 0.075, 0.095, 0.82, 6, mats.stoneTrim, -0.35, rockCorniceY + 0.82, bz, false, false);
    }

    // Flanking arched classical stairwell windows with limestone quoins on recessed west courtyard walls
    for (const wz of [-14.2, -9.8, 9.8, 14.2]) {
      addArchedWindow(rock, {
        x: -0.18,
        y: 8.45,
        z: wz,
        rotY: -Math.PI / 2,
        w: 1.62,
        h: 3.85,
        style: 'round',
        glassMat: mats.warmWindow,
        frameMat: mats.limestone,
        mullionMat: mats.darkBronze,
        framePad: 0.2,
        frameDepth: 0.16,
      });
      for (const side of [-1, 1]) {
        for (let qy = 6.65; qy <= 9.85; qy += 0.64) {
          addBox(rock, 0.22, 0.34, 0.44, mats.limestone, -0.22, qy, wz + side * 1.18, false, false);
        }
      }
    }

    // Broad granite entrance steps descending West (-X) into Rockefeller forecourt + lamps & benches
    const rStepY = ctx.getHeight(rx - 6.2, rz) - ry;
    addStepsWithRails(rock, mats.stoneTrim, mats.darkBronze, {
      x: -4.45,
      y: Math.min(0.2, rStepY) - 0.05,
      z: 0,
      width: 8.4,
      run: 2.3,
      height: Math.max(0.85, 1.2 - Math.min(0.2, rStepY)),
      steps: 4,
      facing: '-X',
    });
    addCampusLamp(rock, mats.darkBronze, mats.lampGlow, -7.2, ctx.getHeight(rx - 7.2, rz - 6.2) - ry, -6.2);
    addCampusLamp(rock, mats.darkBronze, mats.lampGlow, -7.2, ctx.getHeight(rx - 7.2, rz + 6.2) - ry, 6.2);
    addStonePlanter(rock, mats.limestone, mats.foliageMain, -5.8, ctx.getHeight(rx - 5.8, rz - 7.8) - ry, -7.8);
    addStonePlanter(rock, mats.limestone, mats.foliageMain, -5.8, ctx.getHeight(rx - 5.8, rz + 7.8) - ry, 7.8);
    addCampusBench(rock, mats.benchWood, mats.darkBronze, -7.8, ctx.getHeight(rx - 7.8, rz - 11.0) - ry, -11.0, Math.PI / 2);

    group.add(rock);
    anchors.rockefellerHall = new THREE.Vector3(rx + 12.0, ry + 15.0, rz);
  }

  // =========================================================================
  // 20. CLARK HALL (1965) MODERNIST 7-STORY PHYSICS TOWER & GLAZED ENTRANCE CANOPY
  //     Rises cleanly above OSM podium (<unnamed_643>: x = 249.8..311.4, z = -264.3..-122.6, h = 12.5)
  // =========================================================================
  {
    const cx = 285.0;
    const cz = -181.0;
    const cy = ctx.getHeight(cx, cz);
    const clark = new THREE.Group();
    clark.name = 'ClarkHallTower';
    clark.position.set(cx, cy, cz);

    // 4-story upper precast-concrete & limestone laboratory tower rising cleanly from y = 11.8 to 26.8
    const tBase = 11.8;
    const tH = 15.0;
    const tW = 34.0;
    const tD = 50.0;
    addBox(clark, tW, tH, tD, mats.concrete, 0, tBase + tH * 0.5, 0);

    // Horizontal recessed dark-bronze ribbon window bands & projecting precast concrete spandrels
    for (let fy = tBase + 2.2; fy <= tBase + tH - 1.2; fy += 3.55) {
      addBox(clark, tW + 0.22, 1.85, tD - 1.2, mats.glassDark, 0, fy, 0, false, false);
      addBox(clark, tW - 1.2, 1.85, tD + 0.22, mats.glassDark, 0, fy, 0, false, false);
      addBox(clark, tW + 0.65, 0.45, tD + 0.65, mats.limestone, 0, fy - 1.15, 0);
    }
    // Rhythmic vertical precast concrete sun-shading fins wrapping all 4 faces
    for (let fz = -22.5; fz <= 22.5; fz += 4.5) {
      addBox(clark, 0.55, tH + 0.3, 0.42, mats.limestone, -tW * 0.5 - 0.22, tBase + tH * 0.5, fz);
      addBox(clark, 0.55, tH + 0.3, 0.42, mats.limestone, tW * 0.5 + 0.22, tBase + tH * 0.5, fz);
    }
    for (let fx = -14.0; fx <= 14.0; fx += 4.65) {
      addBox(clark, 0.42, tH + 0.3, 0.55, mats.limestone, fx, tBase + tH * 0.5, -tD * 0.5 - 0.22);
      addBox(clark, 0.42, tH + 0.3, 0.55, mats.limestone, fx, tBase + tH * 0.5, tD * 0.5 + 0.22);
    }
    // Cantilevered concrete roof slab with exposed coffered soffit ribs & recessed rooftop mechanical penthouse
    addBox(clark, tW + 1.4, 0.68, tD + 1.4, mats.limestone, 0, tBase + tH + 0.34, 0);
    for (let fz = -22.5; fz <= 22.5; fz += 4.5) {
      addBox(clark, 0.72, 0.36, 0.36, mats.concrete, -tW * 0.5 - 0.35, tBase + tH - 0.16, fz, false, false);
      addBox(clark, 0.72, 0.36, 0.36, mats.concrete, tW * 0.5 + 0.35, tBase + tH - 0.16, fz, false, false);
    }
    for (let fx = -14.0; fx <= 14.0; fx += 4.65) {
      addBox(clark, 0.36, 0.36, 0.72, mats.concrete, fx, tBase + tH - 0.16, -tD * 0.5 - 0.35, false, false);
      addBox(clark, 0.36, 0.36, 0.72, mats.concrete, fx, tBase + tH - 0.16, tD * 0.5 + 0.35, false, false);
    }
    addBox(clark, 20.0, 3.2, 28.0, mats.stoneDark, 0, tBase + tH + 2.2, 0);
    addBox(clark, 20.6, 0.35, 28.6, mats.concrete, 0, tBase + tH + 3.9, 0);
    // Rooftop physics/materials lab exhaust louver housing & sensor mast
    for (const sideX of [-10.06, 10.06]) {
      addBox(clark, 0.14, 1.85, 22.0, mats.darkBronze, sideX, tBase + tH + 2.25, 0, false, false);
    }
    for (const sideZ of [-14.06, 14.06]) {
      addBox(clark, 15.0, 1.85, 0.14, mats.darkBronze, 0, tBase + tH + 2.25, sideZ, false, false);
    }
    addBox(clark, 8.4, 2.2, 6.4, mats.concrete, -4.0, tBase + tH + 5.15, -6.5);
    addBox(clark, 8.55, 1.3, 0.14, mats.darkBronze, -4.0, tBase + tH + 5.2, -3.26, false, false);
    for (const ex of [-5.8, -2.2]) {
      addCyl(clark, 0.4, 0.44, 2.6, 10, mats.roofFlash, ex, tBase + tH + 7.45, -6.5);
    }
    addCyl(clark, 0.05, 0.1, 6.2, 8, mats.darkBronze, 6.5, tBase + tH + 7.1, 8.5);
    addBox(clark, 1.8, 0.08, 0.08, mats.darkBronze, 6.5, tBase + tH + 9.2, 8.5, false, false);
    addBox(clark, 0.08, 0.08, 1.8, mats.darkBronze, 6.5, tBase + tH + 9.8, 8.5, false, false);

    // Modernist South Entrance Canopy & Glazed Lobby Vestibule (world x = 278.5, z = -136.5 -> facing +Z)
    const eLocX = 278.5 - cx;
    const eLocZ = -136.5 - cz;
    const eLocY = ctx.getHeight(278.5, -133.5) - cy;
    const cEnt = new THREE.Group();
    cEnt.position.set(eLocX, eLocY, eLocZ);
    addBox(cEnt, 10.6, 4.2, 3.6, mats.glassDark, 0, 2.1, 1.5, false, true);
    for (const mx of [-4.2, -1.4, 1.4, 4.2]) {
      addBox(cEnt, 0.14, 4.15, 0.14, mats.darkBronze, mx, 2.1, 3.32, false, false);
    }
    // Cantilevered board-formed concrete canopy with exposed coffered soffit beams, warm soffit strip & dusk halo
    addBox(cEnt, 12.2, 0.48, 5.4, mats.concrete, 0, 4.42, 2.4);
    for (let bx = -4.8; bx <= 4.81; bx += 2.4) {
      addBox(cEnt, 0.26, 0.22, 5.1, mats.concrete, bx, 4.08, 2.4, false, false);
    }
    for (const bz of [0.65, 4.15]) {
      addBox(cEnt, 11.8, 0.22, 0.26, mats.concrete, 0, 4.08, bz, false, false);
    }
    addBox(cEnt, 9.2, 0.08, 3.4, mats.lampGlow, 0, 4.14, 2.5, false, false);
    addHaloSphere(cEnt, 2.35, warmHaloMat, 0, 3.55, 2.5, 1.85, 0.55, 1.0, 12, 8);
    for (const sx of [-5.2, 5.2]) {
      addCyl(cEnt, 0.16, 0.18, 4.8, 8, mats.darkBronze, sx, 2.1, 4.6);
    }
    const clarkSignMat = makeSignMaterial(ctx, 'CLARK HALL', '#2a2e33', '#f2efe8', 512, 96);
    const clarkSign = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.72, 0.16), clarkSignMat);
    clarkSign.position.set(0, 4.5, 5.16);
    cEnt.add(clarkSign);
    addStepsWithRails(cEnt, mats.stoneTrim, mats.darkBronze, {
      x: 0,
      y: -0.05,
      z: 3.45,
      width: 8.6,
      run: 1.9,
      height: 0.68,
      steps: 3,
      facing: '+Z',
    });
    // Grounded bluestone/concrete south entry apron with low granite seat walls
    const clarkApronY = ctx.getHeight(278.5, -136.5 + 8.3) - (cy + eLocY);
    addBox(cEnt, 14.4, 2.0, 6.2, mats.granite, 0, clarkApronY - 0.94, 8.3);
    addBox(cEnt, 14.8, 0.12, 6.6, mats.concrete, 0, clarkApronY + 0.06, 8.3, false, true);
    for (const sx of [-5.8, 5.8]) {
      const swY = ctx.getHeight(278.5 + sx, -136.5 + 8.3) - (cy + eLocY);
      const swH = 2.2;
      addBox(cEnt, 0.78, swH, 4.4, mats.granite, sx, swY + 0.56 - swH * 0.5, 8.3);
      addBox(cEnt, 0.94, 0.12, 4.58, mats.limestone, sx, swY + 0.62, 8.3);
      addBox(cEnt, 0.58, 0.08, 3.8, mats.benchWood, sx, swY + 0.72, 8.3, false, true);
    }
    addBikeRack(cEnt, mats.darkBronze, 7.6, 0, 3.8, 0, 5);
    addCampusBench(cEnt, mats.benchWood, mats.darkBronze, -7.4, 0, 4.2, 0);
    clark.add(cEnt);

    group.add(clark);
    anchors.clarkHall = new THREE.Vector3(cx, cy + 29.0, cz);
  }

  // =========================================================================
  // 21. ARTS QUAD DIAGONAL BLUESTONE FOOTPATHS, BENCHES, LAMPS & MATURE TREES
  // =========================================================================
  {
    const quadPolish = new THREE.Group();
    quadPolish.name = 'ArtsQuadFootpathsAndTrees';

    const bluestoneTex = makeBluestoneFlagstoneTexture(2, 26);
    const bluestoneMat = new THREE.MeshStandardMaterial({
      map: bluestoneTex ? bluestoneTex.map : undefined,
      bumpMap: bluestoneTex ? bluestoneTex.bumpMap : undefined,
      bumpScale: 0.07,
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    patchStoneWeather(bluestoneMat, 'quadBluestone');
    quadBluestoneMat = bluestoneMat;

    // Helper: terrain-conforming Ithaca bluestone path ribbon between (x0,z0) and (x1,z1)
    const addBluestonePath = (x0, z0, x1, z1, width = 3.2, lenSegs = 28) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 1) return;
      const nx = -dz / len;
      const nz = dx / len;
      const geo = new THREE.PlaneGeometry(width, len, 3, lenSegs);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const across = pos.getX(i);
        const along = pos.getZ(i) + len * 0.5;
        const u = along / len;
        const wx = x0 + dx * u + nx * across;
        const wz = z0 + dz * u + nz * across;
        pos.setXYZ(i, wx, ctx.getHeight(wx, wz) + 0.16, wz);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, bluestoneMat);
      mesh.receiveShadow = true;
      quadPolish.add(mesh);
    };

    // Iconic Arts Quad diagonal bluestone footpaths (parting cleanly around Ezra/A.D. White central handshake at (15,-145))
    // 1. NW–SE diagonal: White/Tjaden (-46, -268) -> Quad Center (15, -145) -> Stimson/Olin (65, -24)
    addBluestonePath(-46.0, -268.0, 12.2, -150.5, 3.1, 24);
    addBluestonePath(17.8, -139.5, 65.0, -24.0, 3.1, 24);
    // 2. SW–NE diagonal: Morrill/Uris (-42, -48) -> Quad Center (15, -145) -> Lincoln/Sibley (62, -258)
    addBluestonePath(-42.0, -48.0, 12.0, -139.8, 3.1, 22);
    addBluestonePath(18.0, -150.4, 62.0, -258.0, 3.1, 24);
    // 3. Central East–West axis: McGraw Hall (-45, -158) -> Ezra (-18, -145) & A.D. White (48, -145) -> Goldwin Smith (63, -121)
    addBluestonePath(-45.5, -158.0, -17.5, -145.5, 2.8, 10);
    addBluestonePath(47.5, -144.5, 63.0, -121.0, 2.8, 10);
    // 4. North–South Spine along East & West Arts Quad borders
    addBluestonePath(-44.0, -298.0, -41.5, -36.0, 3.2, 36);
    addBluestonePath(62.5, -298.0, 64.5, -30.0, 3.2, 36);
    // 5. Stone Row (Morrill, McGraw Hall, White Hall) bluestone threshold aprons linking east steps to West Arts Quad spine
    addBluestonePath(-47.2, -70.5, -41.5, -70.5, 4.6, 6);
    addBluestonePath(-45.2, -160.2, -41.8, -160.2, 4.6, 6);
    addBluestonePath(-52.5, -250.3, -43.0, -250.3, 4.6, 8);

    // Subtle bluestone circular plaza ring at the Arts Quad diagonal intersection (15, -145)
    const makeTerrainRing = (innerR, outerR, segs, yOff, mat) => {
      const rGeo = new THREE.RingGeometry(innerR, outerR, segs, 1);
      rGeo.rotateX(-Math.PI / 2);
      const rPos = rGeo.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        const wx = rPos.getX(i) + 15.0;
        const wz = rPos.getZ(i) - 145.0;
        rPos.setXYZ(i, wx, ctx.getHeight(wx, wz) + yOff, wz);
      }
      rGeo.computeVertexNormals();
      const rMesh = new THREE.Mesh(rGeo, mat);
      rMesh.receiveShadow = true;
      quadPolish.add(rMesh);
      return rMesh;
    };
    makeTerrainRing(1.4, 5.2, 32, 0.14, bluestoneMat);
    // Contrasting limestone outer curbing ring & inner stone accent border
    makeTerrainRing(5.18, 5.62, 36, 0.17, mats.limestone);
    makeTerrainRing(1.22, 1.44, 24, 0.16, mats.stoneTrim);

    // 4 cast-bronze cardinal compass medallions (N/E/S/W at 0, 90, 180, 270 deg, flush on limestone ring r=5.4m, top at getHeight+0.185)
    const compassDiscGeo = new THREE.CylinderGeometry(0.17, 0.18, 0.03, 16);
    const compassPtrGeo = new THREE.BoxGeometry(0.045, 0.014, 0.18);
    for (const cAng of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
      const cx = 15.0 + Math.cos(cAng) * 5.4;
      const cz = -145.0 + Math.sin(cAng) * 5.4;
      const cy = ctx.getHeight(cx, cz);
      addShared(quadPolish, compassDiscGeo, mats.bronze, cx, cy + 0.17, cz, false, true);
      const ptr = addShared(quadPolish, compassPtrGeo, mats.polishedBronze, cx, cy + 0.186, cz, false, false);
      ptr.rotation.y = -cAng + Math.PI / 2;
    }

    // Weathered granite threshold curb headers at the 3 Stone Row aprons (Morrill, McGraw Hall, White Hall)
    for (const [ax0, ax1, az] of [
      [-47.2, -41.5, -70.5],
      [-45.2, -41.8, -160.2],
      [-52.5, -43.0, -250.3],
    ]) {
      const len = ax1 - ax0;
      const mx = (ax0 + ax1) * 0.5;
      for (const side of [-1, 1]) {
        const cz = az + side * 2.42;
        const h0 = ctx.getHeight(ax0, cz);
        const h1 = ctx.getHeight(ax1, cz);
        const hm = ctx.getHeight(mx, cz);
        const topY = hm + 0.22;
        const botY = Math.min(h0, h1, hm) - 0.32;
        const curb = new THREE.Mesh(new THREE.BoxGeometry(len + 0.1, Math.max(0.46, topY - botY), 0.28), mats.granite);
        curb.position.set(mx, (topY + botY) * 0.5, cz);
        curb.rotation.z = Math.atan2(h1 - h0, len);
        enableShadows(curb, false, true);
        quadPolish.add(curb);
      }
      const eh = ctx.getHeight(ax1, az);
      addBox(quadPolish, 0.34, 0.48, 4.9, mats.granite, ax1 + 0.12, eh - 0.04, az, false, true);
    }

    // 4 low carved granite seating plinths placed diagonally at +/-45 deg around (15, -145)
    // completely clear of the east-west white Ezra/A.D. White footprints and diagonal bluestone paths
    const plinthAngles = [Math.PI / 4, (3 * Math.PI) / 4, -(3 * Math.PI) / 4, -Math.PI / 4];
    for (const ang of plinthAngles) {
      const px = 15.0 + Math.cos(ang) * 5.75;
      const pz = -145.0 + Math.sin(ang) * 5.75;
      const py = ctx.getHeight(px, pz);
      const seat = new THREE.Group();
      seat.position.set(px, py - 0.12, pz);
      seat.rotation.y = -ang + Math.PI / 2;
      addBox(seat, 1.85, 0.44, 0.56, mats.granite, 0, 0.22, 0);
      addBox(seat, 2.04, 0.12, 0.70, mats.limestone, 0, 0.49, 0);
      quadPolish.add(seat);
    }

    // Arts Quad wooden slatted benches & acorn lamps along the diagonal footpaths & perimeter walks
    const quadBenches = [
      [-16.0, -214.0, 0.48],
      [38.0, -206.0, -0.46],
      [-18.0, -92.0, -0.52],
      [42.0, -82.0, 0.45],
      [-40.5, -212.0, Math.PI / 2],
      [-40.5, -108.0, Math.PI / 2],
      [59.0, -196.0, -Math.PI / 2],
      [59.5, -62.0, -Math.PI / 2],
    ];
    for (const [bx, bz, rot] of quadBenches) {
      const by = ctx.getHeight(bx, bz);
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      let minCornerY = by;
      for (const ox of [-1.15, 1.15]) {
        for (const oz of [-0.48, 0.48]) {
          const ch = ctx.getHeight(bx + ox * cosR + oz * sinR, bz - ox * sinR + oz * cosR);
          if (ch < minCornerY) minCornerY = ch;
        }
      }
      const plinthBot = minCornerY - by - 0.35;
      const plinthH = 0.04 - plinthBot;
      const plinthGrp = new THREE.Group();
      plinthGrp.position.set(bx, by, bz);
      plinthGrp.rotation.y = rot;
      addBox(plinthGrp, 2.28, plinthH, 0.94, mats.granite, 0, plinthBot + plinthH * 0.5, 0, true, true);
      addBox(plinthGrp, 2.40, 0.07, 1.06, mats.limestone, 0, 0.045, 0, true, true);
      addBox(plinthGrp, 2.30, 0.025, 0.96, mats.stoneTrim, 0, 0.08, 0, false, true);
      quadPolish.add(plinthGrp);
      addCampusBench(quadPolish, mats.benchWood, mats.darkBronze, bx, by + 0.08, bz, rot);
    }

    const quadLamps = [
      [-22.0, -220.0],
      [34.0, -212.0],
      [-22.0, -86.0],
      [44.0, -76.0],
      [-40.0, -264.0],
      [58.5, -264.0],
      [15.0, -225.0],
      [15.0, -56.0],
    ];
    for (let li = 0; li < quadLamps.length; li++) {
      const [lx, lz] = quadLamps[li];
      const qLamp = addCampusLamp(quadPolish, mats.darkBronze, mats.lampGlow, lx, ctx.getHeight(lx, lz), lz);
      addLampBanners(qLamp, mats.darkBronze, li % 2 === 1, li * 0.75 + 1.2);
    }

    // Mature Arts Quad American Elm & Red Oak shade trees (clear of statues, footprints, paths & hammock grove)
    const addMatureQuadTree = (tx, tz, scale = 1.0, useAccent = false) => {
      const ty = ctx.getHeight(tx, tz);
      const tree = new THREE.Group();
      tree.position.set(tx, ty, tz);
      // Tapered trunk sunk -1.6m into terrain + subtle flared root collar
      addCyl(tree, 0.28 * scale, 0.46 * scale, 7.6 * scale, 8, mats.woodBark, 0, 2.2 * scale, 0);
      const mainMat = useAccent ? mats.foliageAccent : mats.foliageMain;
      const altMat = useAccent ? mats.foliageMain : mats.foliageAccent;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(3.3 * scale, 1), mainMat);
      crown.scale.set(1.12, 0.86, 1.08);
      crown.position.set(0, 7.2 * scale, 0);
      enableShadows(crown, true, true);
      tree.add(crown);
      const lobeA = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3 * scale, 1), altMat);
      lobeA.position.set(1.8 * scale, 6.1 * scale, 1.1 * scale);
      enableShadows(lobeA, true, true);
      tree.add(lobeA);
      const lobeB = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1 * scale, 1), mainMat);
      lobeB.position.set(-1.7 * scale, 6.4 * scale, -1.2 * scale);
      enableShadows(lobeB, true, true);
      tree.add(lobeB);
      quadPolish.add(tree);
    };

    const quadTrees = [
      [-28.0, -280.0, 1.15, false],
      [8.0, -286.0, 1.22, true],
      [44.0, -278.0, 1.1, false],
      [-28.0, -206.0, 1.18, true],
      [14.0, -204.0, 1.25, false],
      [48.0, -196.0, 1.12, true],
      [-28.0, -122.0, 1.08, false],
      [-26.0, -64.0, 1.16, true],
      [46.0, -64.0, 1.14, false],
      [48.0, -104.0, 1.06, true],
      [-18.0, -34.0, 1.12, false],
      [42.0, -32.0, 1.18, true],
    ];
    for (const [tx, tz, sc, acc] of quadTrees) {
      addMatureQuadTree(tx, tz, sc, acc);
    }

    group.add(quadPolish);
  }

  // =========================================================================
  // 22. HO PLAZA POSTING KIOSKS & SIDEWALK CHALK
  // =========================================================================
  const chalkMats = [];
  {
    const hoLife = new THREE.Group();
    hoLife.name = 'HoPlazaLife';

    const makeFlyerKioskTexture = () => {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 512;
      const g = c.getContext('2d');

      // Warm corkboard base with subtle deterministic grain
      g.fillStyle = '#b08a5a';
      g.fillRect(0, 0, 1024, 512);
      let seed = 186504;
      const rnd = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < 1600; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(90,62,32,0.22)' : 'rgba(225,196,154,0.18)';
        g.fillRect(rnd() * 1024, rnd() * 512, 3, 3);
      }

      const flyerItems = [
        ['SLOPE DAY', 'MAY · LIBE SLOPE'],
        ['DRAGON DAY', 'MARCH · ARTS QUAD'],
        ['CORNELL CHIMES', '7:45AM · McGRAW'],
        ["CAYUGA'S WAITERS", 'FRI 8PM · BAILEY'],
        ['HANGOVERS', 'A CAPPELLA'],
        ['BIG RED HOCKEY', 'vs HARVARD · LYNAH'],
        ['CORNELL DAILY SUN', 'APPLY NOW'],
        ['CU NOOCHIES', 'OPEN MIC NIGHT'],
        ['STUDY ABROAD', 'FAIR · WSH'],
        ['CORNELL CINEMA', 'WILLARD STRAIGHT'],
        ['SA ELECTIONS', 'VOTE TUES'],
        ['FREE BAGELS', 'HO PLAZA 10AM'],
        ['SLOPE DAY', 'LINEUP DROP'],
        ['BIG RED BAND', 'REHEARSAL'],
        ['APPLE FEST', 'ITHACA COMMONS'],
        ['CLUBFEST', 'BARTON HALL'],
        ['OUTING CLUB', 'GORGE HIKE'],
        ['CORNELL TECH', 'INFO SESSION'],
        ['POETRY SLAM', 'GOLDWIN SMITH'],
        ['SYMPHONY', 'BAILEY HALL'],
        ['ICE CREAM', 'DAIRY BAR'],
        ['DRAGON DAY', 'PARADE 1PM'],
      ];
      const paperColors = ['#ffffff', '#ffe066', '#ff8fab', '#8ecae6', '#b31b1b', '#95d5b2'];
      const tackColors = ['#d90429', '#ffb703', '#219ebc', '#f8f9fa'];

      for (let i = 0; i < flyerItems.length; i++) {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const fx = 42 + col * 140 + (rnd() - 0.5) * 34;
        const fy = 40 + row * 150 + (rnd() - 0.5) * 32;
        const fw = 122 + rnd() * 34;
        const fh = 126 + rnd() * 30;
        const angle = (rnd() - 0.5) * 0.24; // ±0.12 rad
        const bg = paperColors[i % paperColors.length];
        const isDark = bg === '#b31b1b';

        g.save();
        g.translate(fx + fw * 0.5, fy + fh * 0.5);
        g.rotate(angle);

        // Drop shadow & paper sheet
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(-fw * 0.5 + 3, -fh * 0.5 + 4, fw, fh);
        g.fillStyle = bg;
        g.fillRect(-fw * 0.5, -fh * 0.5, fw, fh);

        // Top header bar
        g.fillStyle = isDark ? '#ffffff' : '#1b1e24';
        g.fillRect(-fw * 0.5 + 6, -fh * 0.5 + 16, fw - 12, 4);

        // Bold sans flyer text
        const lines = flyerItems[i];
        g.fillStyle = isDark ? '#ffffff' : '#14171c';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = 'bold 16px sans-serif';
        g.fillText(lines[0], 0, -10, fw - 14);
        if (lines[1]) {
          g.font = 'bold 12px sans-serif';
          g.fillStyle = isDark ? '#ffe066' : '#3a3f4a';
          g.fillText(lines[1], 0, 16, fw - 14);
        }

        // Small thumbtack dot
        g.fillStyle = tackColors[i % tackColors.length];
        g.beginPath();
        g.arc(0, -fh * 0.5 + 9, 4.5, 0, Math.PI * 2);
        g.fill();

        g.restore();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    };

    const flyerTex = makeFlyerKioskTexture();
    const posterDrumMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: flyerTex || undefined,
      roughness: 0.85,
      metalness: 0.02,
    });

    const plinthGeo = new THREE.CylinderGeometry(0.66, 0.72, 0.5, 8);
    const drumGeo = new THREE.CylinderGeometry(0.52, 0.52, 2.3, 8, 1, true);
    const ringGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.08, 8);
    const capGeo = new THREE.ConeGeometry(0.74, 0.55, 8);
    const finialGeo = new THREE.SphereGeometry(0.09, 8, 6);

    const kioskSpots = [
      [-14, 80, 0.3],
      [-46, 104, 1.9],
      [-16, 190, -0.8],
    ];
    for (const [kx, kz, rot] of kioskSpots) {
      const ky = ctx.getHeight(kx, kz);
      const kiosk = new THREE.Group();
      kiosk.position.set(kx, ky, kz);
      kiosk.rotation.y = rot;

      const plinth = new THREE.Mesh(plinthGeo, mats.granite);
      plinth.position.y = -0.1;
      enableShadows(plinth, true, true);
      kiosk.add(plinth);

      const drum = new THREE.Mesh(drumGeo, posterDrumMat);
      drum.position.y = 1.35;
      enableShadows(drum, true, true);
      kiosk.add(drum);

      const botRing = new THREE.Mesh(ringGeo, mats.darkBronze);
      botRing.position.y = 0.24;
      enableShadows(botRing, true, true);
      kiosk.add(botRing);

      const topRing = new THREE.Mesh(ringGeo, mats.darkBronze);
      topRing.position.y = 2.5;
      enableShadows(topRing, true, true);
      kiosk.add(topRing);

      const cap = new THREE.Mesh(capGeo, mats.copperPatina);
      cap.position.y = 2.82;
      enableShadows(cap, true, true);
      kiosk.add(cap);

      const finial = new THREE.Mesh(finialGeo, mats.copperPatina);
      finial.position.y = 3.13;
      enableShadows(finial, false, true);
      kiosk.add(finial);

      hoLife.add(kiosk);
    }

    // Sidewalk chalk messages conformed to Ho Plaza pavers
    const makeChalkTexture = (lines, color, accent, doodle) => {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 512, 256);

      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const jitters = [[-1, -1], [1, 0], [0, 1]];

      lines.forEach((line, idx) => {
        const yPos = lines.length === 1 ? 128 : (idx === 0 ? 94 : 164);
        g.font = idx === 0 ? 'bold 50px sans-serif' : 'bold 38px sans-serif';
        g.fillStyle = idx === 0 ? color : accent;
        for (const [jx, jy] of jitters) {
          g.globalAlpha = 0.55;
          g.fillText(line, 256 + jx, yPos + jy, 450);
        }
      });

      // Chalky underline & simple hand-drawn heart or star doodle
      g.strokeStyle = accent;
      g.lineWidth = 5;
      g.lineCap = 'round';
      for (const [jx, jy] of jitters) {
        g.globalAlpha = 0.5;
        g.beginPath();
        g.moveTo(88 + jx, 212 + jy);
        g.quadraticCurveTo(256 + jx, 224 + jy, 424 + jx, 210 + jy);
        g.stroke();

        if (doodle === 'heart') {
          const hx = 446 + jx;
          const hy = 62 + jy;
          g.beginPath();
          g.moveTo(hx, hy + 14);
          g.bezierCurveTo(hx - 22, hy - 4, hx - 16, hy - 22, hx, hy - 8);
          g.bezierCurveTo(hx + 16, hy - 22, hx + 22, hy - 4, hx, hy + 14);
          g.stroke();
        } else {
          const sx = 64 + jx;
          const sy = 56 + jy;
          g.beginPath();
          for (let p = 0; p < 5; p++) {
            const a1 = -Math.PI / 2 + (p * 2 * Math.PI) / 5;
            const a2 = a1 + Math.PI / 5;
            const rx1 = sx + Math.cos(a1) * 18;
            const ry1 = sy + Math.sin(a1) * 18;
            const rx2 = sx + Math.cos(a2) * 8;
            const ry2 = sy + Math.sin(a2) * 8;
            if (p === 0) g.moveTo(rx1, ry1);
            else g.lineTo(rx1, ry1);
            g.lineTo(rx2, ry2);
          }
          g.closePath();
          g.stroke();
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const chalkSpecs = [
      { lines: ['GO BIG RED!'], color: '#ffd1dc', accent: '#ffe9a8', doodle: 'heart', x: -28, z: 92, rot: 0.1, w: 3.2, h: 1.6 },
      { lines: ['SA ELECTIONS', 'VOTE TUES'], color: '#bde0fe', accent: '#f7f3e8', doodle: 'star', x: -30, z: 176, rot: -0.2, w: 3.0, h: 1.5 },
      { lines: ['A CAPPELLA', 'FRI 8PM ★ BAILEY'], color: '#ffe9a8', accent: '#ffd1dc', doodle: 'star', x: -24, z: 72, rot: 0.05, w: 3.0, h: 1.5 },
    ];

    for (const sp of chalkSpecs) {
      const geo = new THREE.PlaneGeometry(sp.w, sp.h, 6, 3);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const cosR = Math.cos(sp.rot);
      const sinR = Math.sin(sp.rot);
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const wx = sp.x + vx * cosR + vz * sinR;
        const wz = sp.z - vx * sinR + vz * cosR;
        pos.setY(i, ctx.getHeight(wx, wz) + 0.24);
      }
      geo.computeVertexNormals();

      const chalkTex = makeChalkTexture(sp.lines, sp.color, sp.accent, sp.doodle);
      const chalkMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: chalkTex || undefined,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        roughness: 0.95,
      });
      chalkMats.push(chalkMat);

      const mesh = new THREE.Mesh(geo, chalkMat);
      mesh.position.set(sp.x, 0, sp.z);
      mesh.rotation.y = sp.rot;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.userData.noBatch = true;
      hoLife.add(mesh);
    }

    group.add(hoLife);
  }

  // =========================================================================
  // GROUNDED COURTYARD & PLAZA MICRO-PROPS (Ho Plaza, McGraw/Uris, WSH, Arts Quad)
  // =========================================================================
  {
    const microProps = new THREE.Group();
    microProps.name = 'CentralCampusMicroProps';

    // 1. Weathered bronze historical plaques on stone plinths (strictly DEM/paving grounded)
    const gPlaqueFrame = new THREE.BoxGeometry(0.54, 0.04, 0.38);
    const gPlaquePlate = new THREE.BoxGeometry(0.48, 0.016, 0.32);
    const gPlaqueStud = new THREE.CylinderGeometry(0.014, 0.016, 0.018, 8);
    const addBronzePlaque = (px, pz, rotY, lift = 0, title = 'CORNELL HERITAGE', subtitle = 'HISTORIC CAMPUS MARKER', year = 'EST. 1865') => {
      const py = ctx.getHeight(px, pz) + lift;
      const g = new THREE.Group();
      g.position.set(px, py, pz);
      g.rotation.y = rotY;
      // Sunk granite plinth footing (-0.35m) so sloping ground never exposes underside
      addBox(g, 0.72, 0.65, 0.56, mats.granite, 0, -0.18, 0);
      addBox(g, 0.56, 0.88, 0.42, mats.limestone, 0, 0.54, 0);
      addBox(g, 0.62, 0.08, 0.48, mats.stoneTrim, 0, 1.0, 0);
      // Angled cast-bronze plaque lectern assembly with engraved plate & 4 corner studs
      const lectern = new THREE.Group();
      lectern.position.set(0, 1.09, 0.02);
      lectern.rotation.x = 0.42;
      addShared(lectern, gPlaqueFrame, mats.statueBronze, 0, 0, 0, true, true);
      const tex = makeBronzePlaqueTexture(title, subtitle, year);
      const faceMat = tex
        ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.58 })
        : mats.bellBronze;
      addShared(lectern, gPlaquePlate, faceMat, 0, 0.025, 0, false, true);
      for (const sx of [-0.235, 0.235]) {
        for (const sz of [-0.155, 0.155]) {
          addShared(lectern, gPlaqueStud, mats.bellBronze, sx, 0.024, sz, false, false);
        }
      }
      g.add(lectern);
      microProps.add(g);
    };
    addBronzePlaque(-41.2, 37.8, 0.65, 0, 'MCGRAW TOWER & URIS', 'LIBRARY SLOPE TERRACE', 'EST. 1891');
    addBronzePlaque(-66.4, 145.1, Math.PI / 2, 0, 'WILLARD STRAIGHT HALL', 'CORNELL STUDENT UNION', 'EST. 1925');
    // Open ornamental wrought-iron courtyard gate leaves pinned open beside Willard Straight / Ho Plaza west porch (clear >= 3.6m)
    for (const side of [-1, 1]) {
      const gxP = -67.8;
      const gzP = 145.1 + side * 2.15;
      const gyP = ctx.getHeight(gxP, gzP);
      const pierH = 2.60;
      addBox(microProps, 0.62, pierH, 0.62, mats.granite, gxP, gyP + pierH * 0.5 - 0.45, gzP, true, true);
      addBox(microProps, 0.76, 0.16, 0.76, mats.limestone, gxP, gyP + 2.18, gzP, true, true);
      addCyl(microProps, 0.11, 0.15, 0.14, 8, mats.darkBronze, gxP, gyP + 2.32, gzP, false, false);
      const finBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), mats.bellBronze);
      finBall.position.set(gxP, gyP + 2.46, gzP);
      microProps.add(finBall);
      // Gate leaf pinned wide open (+X/+outward Z) keeping full central threshold unobstructed
      const leafX0 = gxP + 0.34;
      const leafZ0 = gzP + side * 0.06;
      const leafX1 = gxP + 1.72;
      const leafZ1 = gzP + side * 0.42;
      addWroughtIronRail(microProps, leafX0, leafZ0, leafX1, leafZ1, gyP + 0.08, 1.66, wroughtIronPickets, {
        midBar: true,
        spacing: 0.22,
      });
      // Ornamental bronze scroll rings inside upper gate leaf bay
      const ringMx = (leafX0 + leafX1) * 0.5;
      const ringMz = (leafZ0 + leafZ1) * 0.5;
      const leafYaw = Math.atan2(leafX1 - leafX0, leafZ1 - leafZ0);
      for (const frac of [0.3, 0.7]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 12), mats.bellBronze);
        ring.position.set(leafX0 + (leafX1 - leafX0) * frac, gyP + 1.38, leafZ0 + (leafZ1 - leafZ0) * frac);
        ring.rotation.y = leafYaw + Math.PI / 2;
        microProps.add(ring);
      }
      void ringMx;
      void ringMz;
    }
    addBronzePlaque(-31.6, 128.0, Math.PI / 2, 0.24, 'HO PLAZA COMMONS', 'CENTRAL CAMPUS SPINE', 'DEDICATED 1991'); // matches +0.24m cobble lift
    addBronzePlaque(-12.4, -46.0, -0.35, 0, 'ARTS QUADRANGLE', 'HISTORIC CORNELL CORE', 'EST. 1868');

    // 2. Stone bollards with catenary-draped bronze TubeGeometry chains & McGraw Tower NE bluestone threshold
    const rimBollards = [
      [-45.2, 39.2],
      [-42.8, 37.6],
      [-40.4, 36.0],
      [-38.0, 34.4],
    ];
    const shackleGeo = new THREE.TorusGeometry(0.045, 0.014, 6, 10);
    for (let i = 0; i < rimBollards.length; i++) {
      const [bx, bz] = rimBollards[i];
      const by = ctx.getHeight(bx, bz);
      addCyl(microProps, 0.16, 0.2, 1.05, 8, mats.granite, bx, by + 0.32, bz);
      addCyl(microProps, 0.18, 0.17, 0.12, 8, mats.limestone, bx, by + 0.88, bz);
      addCyl(microProps, 0.05, 0.05, 0.08, 6, mats.darkBronze, bx, by + 0.96, bz);
      if (i < rimBollards.length - 1) {
        const [nx, nz] = rimBollards[i + 1];
        const ny = ctx.getHeight(nx, nz);
        const pts = [];
        for (let s = 0; s <= 8; s++) {
          const t = s / 8;
          const cx = bx + (nx - bx) * t;
          const cz = bz + (nz - bz) * t;
          const cy = (by + (ny - by) * t) + 0.80 - 4 * 0.14 * t * (1 - t);
          pts.push(new THREE.Vector3(cx, cy, cz));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const chainMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.022, 6, false), mats.darkBronze);
        enableShadows(chainMesh, false, true);
        microProps.add(chainMesh);
        const yaw = Math.atan2(nx - bx, nz - bz);
        for (const [sx, sy, sz] of [[bx, by + 0.80, bz], [nx, ny + 0.80, nz]]) {
          const sh = addShared(microProps, shackleGeo, mats.polishedBronze, sx, sy, sz, false, false);
          sh.rotation.y = yaw;
        }
      }
    }
    // Terrain-draped bluestone semicircular viewing threshold at McGraw Tower NE approach (-31.5, 42.5)
    {
      const semiGeo = new THREE.CircleGeometry(3.4, 24, -Math.PI * 0.75, Math.PI);
      semiGeo.rotateX(-Math.PI / 2);
      const sPos = semiGeo.attributes.position;
      for (let i = 0; i < sPos.count; i++) {
        const wx = sPos.getX(i) - 31.5;
        const wz = sPos.getZ(i) + 42.5;
        sPos.setXYZ(i, wx, ctx.getHeight(wx, wz) + 0.12, wz);
      }
      semiGeo.computeVertexNormals();
      const semiMesh = new THREE.Mesh(semiGeo, quadBluestoneMat || mats.granite);
      semiMesh.receiveShadow = true;
      microProps.add(semiMesh);

      // 2 grounded Llenroc-and-bronze low bollard lanterns flanking the McGraw NE viewing threshold
      const mcgBolCapGeo = new THREE.BoxGeometry(0.46, 0.08, 0.46);
      const mcgBolLensGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.24, 8);
      const mcgBolRoofGeo = new THREE.ConeGeometry(0.24, 0.16, 4);
      const mcgBolPostGeo = new THREE.BoxGeometry(0.032, 0.28, 0.032);
      for (const [blx, blz] of [[-34.2, 41.0], [-28.8, 41.0]]) {
        let minH = ctx.getHeight(blx, blz);
        let maxH = minH;
        for (const sx of [-0.26, 0.26]) {
          for (const sz of [-0.26, 0.26]) {
            const h = ctx.getHeight(blx + sx, blz + sz);
            if (h < minH) minH = h;
            if (h > maxH) maxH = h;
          }
        }
        const footY = minH - 0.52;
        const topY = maxH + 0.12;
        const shaftH = topY + 0.78 - footY;
        const blg = new THREE.Group();
        blg.position.set(blx, 0, blz);
        addBox(blg, 0.40, shaftH, 0.40, mats.llenrocStone, 0, footY + shaftH * 0.5, 0);
        addShared(blg, mcgBolCapGeo, mats.limestone, 0, topY + 0.82, 0);
        for (const ox of [-0.14, 0.14]) {
          for (const oz of [-0.14, 0.14]) {
            addShared(blg, mcgBolPostGeo, mats.darkBronze, ox, topY + 1.00, oz, false, false);
          }
        }
        addShared(blg, mcgBolLensGeo, mats.lampGlow, 0, topY + 1.00, 0, false, false);
        addHaloSphere(blg, 0.36, warmHaloMat, 0, topY + 1.00, 0, 1, 1, 1, 10, 8);
        const roof = addShared(blg, mcgBolRoofGeo, mats.darkBronze, 0, topY + 1.20, 0, false, false);
        roof.rotation.y = Math.PI / 4;
        microProps.add(blg);
      }
    }

    // 3. Grounded Olin Library book-drop & Ho Plaza campus bulletin kiosk
    {
      const bx = -13.6;
      const bz = 109.2;
      const by = ctx.getHeight(bx, bz) + 0.24;
      const drop = new THREE.Group();
      drop.position.set(bx, by, bz);
      drop.rotation.y = -Math.PI / 2;
      addBox(drop, 0.86, 0.36, 0.76, mats.stoneDark, 0, -0.06, 0);
      addBox(drop, 0.76, 1.06, 0.68, mats.carnelian, 0, 0.64, 0);
      addBox(drop, 0.82, 0.14, 0.76, mats.darkBronze, 0, 1.22, 0.02);
      addBox(drop, 0.54, 0.12, 0.08, mats.bellBronze, 0, 0.96, 0.35);
      microProps.add(drop);
    }
    {
      const kx = -13.6;
      const kz = 114.6;
      const ky = ctx.getHeight(kx, kz) + 0.24;
      const kiosk = new THREE.Group();
      kiosk.position.set(kx, ky, kz);
      kiosk.rotation.y = -Math.PI / 2;
      addBox(kiosk, 1.56, 0.32, 0.44, mats.granite, 0, -0.04, 0);
      addCyl(kiosk, 0.055, 0.06, 2.08, 8, mats.darkBronze, -0.66, 1.12, 0);
      addCyl(kiosk, 0.055, 0.06, 2.08, 8, mats.darkBronze, 0.66, 1.12, 0);
      addBox(kiosk, 1.28, 1.02, 0.14, mats.benchWood, 0, 1.48, 0);
      addBox(kiosk, 1.14, 0.86, 0.16, mats.crispWhite, 0, 1.48, 0, false, true);
      addBox(kiosk, 1.66, 0.12, 0.56, mats.copperPatina, 0, 2.18, 0);
      microProps.add(kiosk);
    }

    // 4. Bluestone step-nosing wear strips along Ho Plaza / Willard Straight / Arts Quad thresholds
    const nosingSpecs = [
      { x: -28.0, z: 103.5, w: 6.4, rotY: 0, lift: 0.265 },
      { x: -28.0, z: 180.5, w: 6.4, rotY: 0, lift: 0.265 },
      { x: -67.8, z: 145.1, w: 5.2, rotY: Math.PI / 2, lift: 0.14 },
      { x: -18.5, z: 42.0, w: 4.8, rotY: 0.2, lift: 0.12 },
    ];
    for (const ns of nosingSpecs) {
      const ny = ctx.getHeight(ns.x, ns.z) + ns.lift;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(ns.w, 0.045, 0.28), mats.stoneTrim);
      strip.position.set(ns.x, ny, ns.z);
      strip.rotation.y = ns.rotY;
      enableShadows(strip, false, true);
      microProps.add(strip);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(ns.w, 0.02, 0.05), mats.bronze);
      lip.position.set(ns.x, ny + 0.025, ns.z);
      lip.rotation.y = ns.rotY;
      enableShadows(lip, false, true);
      microProps.add(lip);
    }

    group.add(microProps);
  }

  // =========================================================================
  // ANIMATABLES (Clock hands, Chimes bells, Dragon Day, Hammocks, Flag, Night glow)
  // =========================================================================
  const clockColorDay = new THREE.Color(0xfaf2de);
  const clockColorSunset = new THREE.Color(0xffcf82);
  const clockColorNight = new THREE.Color(0xffb857);
  const tmpClockCol = new THREE.Color();
  const warmWinBase = new THREE.Color(0xffa63b);
  const warmWinDusk = new THREE.Color(0xff841c);
  const amberBayBase = new THREE.Color(0xff911e);
  const amberBayDusk = new THREE.Color(0xff6b0a);
  const lampBase = new THREE.Color(0xffb84d);
  const lampDusk = new THREE.Color(0xff9224);
  const warmHaloBase = new THREE.Color(0xffcf7a);
  const warmHaloDusk = new THREE.Color(0xffa838);
  const belfryGlowBase = new THREE.Color(0xffb45a);
  const belfryGlowDusk = new THREE.Color(0xff922e);
  const belfrySpriteBase = new THREE.Color(0xffd28a);
  const belfrySpriteDusk = new THREE.Color(0xff9e38);

  // =========================================================================
  // ROUND 9 CRAFT: Arts Quad & Ho Plaza Stone Landings, Bronze Plaques,
  // Wrought-Iron Dusk Lanterns & Seasonal Planter/Bench Pairs
  // =========================================================================
  const seasonalPlanterLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e38,
    roughness: 0.84,
    metalness: 0.02,
    userData: { noBake: true, noFastMatte: true },
  });
  const seasonalPlanterBloomMat = new THREE.MeshStandardMaterial({
    color: 0xf4ece0,
    roughness: 0.72,
    metalness: 0.02,
    userData: { noBake: true, noFastMatte: true },
  });
  const planterSoilMat = new THREE.MeshStandardMaterial({ color: 0x34281f, roughness: 0.96, metalness: 0.0 });
  const r9LeafSpring = new THREE.Color(0x467a3c);
  const r9LeafSummer = new THREE.Color(0x346432);
  const r9LeafAutumn = new THREE.Color(0x8c4724);
  const r9LeafWinter = new THREE.Color(0x3d544c);
  const r9BloomSpring = new THREE.Color(0xf6ead6);
  const r9BloomSummer = new THREE.Color(0xe8d9b8);
  const r9BloomAutumn = new THREE.Color(0xa82020);
  const r9BloomWinter = new THREE.Color(0xd8e2ec);

  {
    const r9Craft = new THREE.Group();
    r9Craft.name = 'CentralCampusRound9Craft';

    const sampleFootprint = (cx, cz, hw, hd, rotY = 0) => {
      const c = Math.cos(rotY);
      const s = Math.sin(rotY);
      let minH = ctx.getHeight(cx, cz);
      let maxH = minH;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const lx = sx * hw;
          const lz = sz * hd;
          const h = ctx.getHeight(cx + lx * c + lz * s, cz - lx * s + lz * c);
          if (h < minH) minH = h;
          if (h > maxH) maxH = h;
        }
      }
      return { minH, maxH };
    };

    const gPlinth = new THREE.CylinderGeometry(0.24, 0.30, 1.0, 8);
    const gPost = new THREE.CylinderGeometry(0.068, 0.095, 2.75, 10);
    const gCollar = new THREE.CylinderGeometry(0.115, 0.115, 0.09, 10);
    const gCrossArm = new THREE.BoxGeometry(0.56, 0.055, 0.055);
    const gArmKnob = new THREE.SphereGeometry(0.048, 8, 6);
    const gCageRib = new THREE.BoxGeometry(0.026, 0.50, 0.026);
    const gBulb = new THREE.CylinderGeometry(0.115, 0.088, 0.34, 8);
    const gHalo = new THREE.SphereGeometry(0.68, 10, 8);
    const gPagodaLow = new THREE.ConeGeometry(0.27, 0.16, 4);
    const gPagodaTop = new THREE.ConeGeometry(0.14, 0.18, 4);
    const gFinial = new THREE.SphereGeometry(0.042, 8, 6);
    const gLeafMain = new THREE.SphereGeometry(0.36, 9, 7);
    const gLeafSide = new THREE.SphereGeometry(0.24, 8, 6);
    const gBloom = new THREE.SphereGeometry(0.105, 7, 6);
    const gBenchLeg = new THREE.BoxGeometry(0.07, 0.48, 0.52);
    const gBenchBackPost = new THREE.BoxGeometry(0.055, 0.54, 0.055);
    const gBenchSlat = new THREE.BoxGeometry(1.76, 0.042, 0.115);
    const gBenchArmTop = new THREE.BoxGeometry(0.062, 0.038, 0.42);
    const gBenchArmFront = new THREE.BoxGeometry(0.05, 0.18, 0.05);
    const gBenchStretcher = new THREE.BoxGeometry(1.48, 0.042, 0.042);
    const gBenchCenterRib = new THREE.BoxGeometry(0.055, 0.06, 0.44);
    const gPlanterToe = new THREE.BoxGeometry(0.94, 0.09, 0.94);
    const gPlanterBody = new THREE.BoxGeometry(0.84, 0.56, 0.84);
    const gPlanterPanelFB = new THREE.BoxGeometry(0.56, 0.34, 0.032);
    const gPlanterPanelLR = new THREE.BoxGeometry(0.032, 0.34, 0.56);
    const gPlanterRim = new THREE.BoxGeometry(0.96, 0.09, 0.96);
    const gPlanterSoil = new THREE.BoxGeometry(0.74, 0.05, 0.74);
    const gHeritageFrame = new THREE.BoxGeometry(0.60, 0.05, 0.40);
    const gHeritagePlate = new THREE.BoxGeometry(0.54, 0.018, 0.34);
    const gHeritageStud = new THREE.CylinderGeometry(0.015, 0.017, 0.018, 8);

    const gCheekToe = new THREE.BoxGeometry(0.10, 0.10, 1.0);
    const gCopingReveal = new THREE.BoxGeometry(0.36, 0.025, 1.0);

    const addStoneStairLanding = (cx, cz, w, d, rotY, steps = 2, lift = 0) => {
      const { minH, maxH } = sampleFootprint(cx, cz, w * 0.5 + 0.35, d * 0.5 + 0.35, rotY);
      const topY = maxH + lift + 0.14;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const frontMaxGrade = (k) => {
        const lz = d * 0.5 + k * 0.34 + 0.05;
        let maxG = -Infinity;
        for (const lx of [-w * 0.5, 0, w * 0.5]) {
          const wx = cx + lx * cosR + lz * sinR;
          const wz = cz - lx * sinR + lz * cosR;
          const g = ctx.getHeight(wx, wz) + lift;
          if (g > maxG) maxG = g;
        }
        return maxG;
      };
      let n = steps;
      let riser = 0.14;
      while (n < 10) {
        riser = n > 6 ? 0.17 : 0.14;
        if (topY - n * riser <= frontMaxGrade(n) + 0.17) break;
        const nextN = n + 1;
        const nextLz = d * 0.5 + nextN * 0.34 + 0.05;
        let blocked = false;
        if (lift > 0) {
          for (const lx of [-w * 0.5 - 0.36, 0, w * 0.5 + 0.36]) {
            const wx = cx + lx * cosR + nextLz * sinR;
            if (wx > -30.2 && wx < -25.8) { blocked = true; break; }
          }
        }
        if (blocked) break;
        n = nextN;
      }
      riser = n > 6 ? 0.17 : 0.14;
      let extMinH = minH;
      const zMinL = -d * 0.5 - 0.35;
      const zMaxL = d * 0.5 + n * 0.34 + 0.35;
      for (const lx of [-w * 0.5 - 0.35, 0, w * 0.5 + 0.35]) {
        for (const lz of [zMinL, (zMinL + zMaxL) * 0.5, zMaxL]) {
          const h = ctx.getHeight(cx + lx * cosR + lz * sinR, cz - lx * sinR + lz * cosR);
          if (h < extMinH) extMinH = h;
        }
      }
      const botY = extMinH - 0.52;
      const slabH = Math.max(0.66, topY - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBox(g, w, slabH, d, quadBluestoneMat || mats.granite, 0, (topY + botY) * 0.5, 0, false, true);
      addBox(g, w - 0.04, 0.022, 0.06, mats.polishedBronze, 0, topY + 0.008, d * 0.5 - 0.04, false, false);
      for (let i = 1; i <= n; i++) {
        const sTop = topY - i * riser;
        const sH = Math.max(0.52, sTop - botY);
        const sz = d * 0.5 + i * 0.34 - 0.17;
        addBox(g, w, sH, 0.36, mats.granite, 0, (sTop + botY) * 0.5, sz, false, true);
        addBox(g, w - 0.04, 0.022, 0.055, mats.polishedBronze, 0, sTop + 0.008, sz + 0.15, false, false);
      }
      const cheekLen = d + n * 0.34 + 0.12;
      const cheekZ = n * 0.17;
      const cheekTop = topY + 0.34;
      const cheekH = Math.max(0.88, cheekTop - botY);
      for (const side of [-1, 1]) {
        const wx = side * (w * 0.5 + 0.19);
        addBox(g, 0.34, cheekH, cheekLen, mats.llenrocStone, wx, (cheekTop + botY) * 0.5, cheekZ, true, true);
        const reveal = addShared(g, gCopingReveal, mats.stoneDark, wx, cheekTop - 0.014, cheekZ, false, true);
        reveal.scale.z = cheekLen + 0.02;
        addBox(g, 0.40, 0.075, cheekLen + 0.06, mats.limestone, wx, cheekTop + 0.036, cheekZ, false, true);
        // Shared weathered granite toe course along the outer foot of each cheek wall (bottom buried >= 0.08 m)
        const toeX = wx + side * 0.22;
        let minFootG = Infinity;
        for (const fz of [cheekZ - cheekLen * 0.5, cheekZ, cheekZ + cheekLen * 0.5]) {
          const fg = ctx.getHeight(cx + toeX * cosR + fz * sinR, cz - toeX * sinR + fz * cosR) + lift;
          if (fg < minFootG) minFootG = fg;
        }
        const toe = addShared(g, gCheekToe, mats.granite, toeX, minFootG - 0.03, cheekZ, false, true);
        toe.scale.z = cheekLen + 0.04;
      }
      r9Craft.add(g);
    };

    const addHeritagePlaque = (cx, cz, rotY, legend, lift = 0) => {
      const { minH, maxH } = sampleFootprint(cx, cz, 0.46, 0.38, rotY);
      const baseY = maxH + lift;
      const botY = minH - 0.52;
      const footH = Math.max(0.60, baseY + 0.14 - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBox(g, 0.84, footH, 0.64, mats.llenrocStone, 0, (baseY + 0.14 + botY) * 0.5, 0, true, true);
      addBox(g, 0.62, 0.86, 0.46, mats.llenrocStone, 0, baseY + 0.56, 0, true, true);
      addBox(g, 0.70, 0.09, 0.54, mats.limestone, 0, baseY + 1.02, 0, false, true);
      const lectern = new THREE.Group();
      lectern.position.set(0, baseY + 1.12, 0.02);
      lectern.rotation.x = 0.46;
      addShared(lectern, gHeritageFrame, mats.darkBronze, 0, 0, 0, true, true);
      const parts = String(legend).split('·').map((s) => s.trim()).filter(Boolean);
      const pTitle = parts[0] || legend;
      const pSub = parts.length > 2 ? parts[1] : (parts[1] && !/\d{4}/.test(parts[1]) ? parts[1] : 'HISTORIC CORNELL LANDMARK');
      const pYear = parts.length > 2 ? parts[2] : (parts[1] && /\d{4}/.test(parts[1]) ? parts[1] : 'EST. 1865');
      const faceTex = makeBronzePlaqueTexture(pTitle, pSub, pYear);
      const faceMat = faceTex
        ? new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42, metalness: 0.58 })
        : mats.polishedBronze;
      addShared(lectern, gHeritagePlate, faceMat, 0, 0.030, 0, false, true);
      for (const sx of [-0.265, 0.265]) {
        for (const sz of [-0.165, 0.165]) {
          addShared(lectern, gHeritageStud, mats.polishedBronze, sx, 0.029, sz, false, false);
        }
      }
      g.add(lectern);
      r9Craft.add(g);
    };

    const addCourtyardLantern = (cx, cz, rotY = 0, lift = 0) => {
      const { minH, maxH } = sampleFootprint(cx, cz, 0.34, 0.34, rotY);
      const baseY = maxH + lift;
      const botY = minH - 0.52;
      const plinthTop = baseY + 0.38;
      const plinthH = Math.max(0.90, plinthTop - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      const plinth = addShared(g, gPlinth, mats.llenrocStone, 0, (plinthTop + botY) * 0.5, 0, true, true);
      plinth.scale.y = plinthH;
      addShared(g, gCollar, mats.bronze, 0, plinthTop + 0.04, 0, false, true);
      addShared(g, gPost, mats.darkBronze, 0, plinthTop + 1.40, 0, true, true);
      addShared(g, gCollar, mats.bronze, 0, plinthTop + 2.42, 0, false, false);
      addShared(g, gCrossArm, mats.darkBronze, 0, plinthTop + 2.38, 0, false, false);
      addShared(g, gArmKnob, mats.bronze, -0.30, plinthTop + 2.38, 0, false, false);
      addShared(g, gArmKnob, mats.bronze, 0.30, plinthTop + 2.38, 0, false, false);
      const cageY = plinthTop + 2.98;
      addShared(g, gBulb, mats.lampGlow, 0, cageY, 0, false, false);
      addShared(g, gHalo, warmHaloMat, 0, cageY, 0, false, false);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addShared(g, gCageRib, mats.darkBronze, sx * 0.145, cageY, sz * 0.145, false, false);
        }
      }
      const hood1 = addShared(g, gPagodaLow, mats.darkBronze, 0, cageY + 0.31, 0, false, false);
      hood1.rotation.y = Math.PI / 4;
      const hood2 = addShared(g, gPagodaTop, mats.bronze, 0, cageY + 0.44, 0, false, false);
      hood2.rotation.y = Math.PI / 4;
      addShared(g, gFinial, mats.polishedBronze, 0, cageY + 0.56, 0, false, false);
      r9Craft.add(g);
    };

    const addPlanterBenchPair = (cx, cz, rotY, lift = 0) => {
      const { minH, maxH } = sampleFootprint(cx, cz, 2.25, 0.72, rotY);
      const padTop = maxH + lift + 0.04;
      const botY = minH - 0.52;
      const padH = Math.max(0.58, padTop - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBox(g, 4.4, padH, 1.38, quadBluestoneMat || mats.granite, 0, (padTop + botY) * 0.5, 0, false, true);
      // Slatted timber & wrought-iron bench centered on bluestone pad
      for (const lx of [-0.74, 0.74]) {
        addShared(g, gBenchLeg, mats.darkBronze, lx, padTop + 0.24, 0.02, true, true);
        const bp = addShared(g, gBenchBackPost, mats.darkBronze, lx, padTop + 0.68, -0.22, false, true);
        bp.rotation.x = -0.18;
        addShared(g, gBenchArmFront, mats.bronze, lx, padTop + 0.57, 0.20, false, true);
        addShared(g, gBenchArmTop, mats.bronze, lx, padTop + 0.67, 0.0, false, true);
      }
      addShared(g, gBenchStretcher, mats.darkBronze, 0, padTop + 0.16, -0.02, false, true);
      addShared(g, gBenchCenterRib, mats.darkBronze, 0, padTop + 0.44, 0.02, false, true);
      for (let s = 0; s < 3; s++) {
        addShared(g, gBenchSlat, mats.benchWood, 0, padTop + 0.48, -0.12 + s * 0.145, true, true);
      }
      for (let b = 0; b < 2; b++) {
        const bSlat = addShared(g, gBenchSlat, mats.benchWood, 0, padTop + 0.69 + b * 0.16, -0.23 - b * 0.03, true, true);
        bSlat.rotation.x = Math.PI / 2 - 0.18;
      }
      // Flanking carved limestone courtyard planters with stepped plinth toe, recessed panel reveals & seasonal foliage
      for (const px of [-1.58, 1.58]) {
        addShared(g, gPlanterToe, mats.granite, px, padTop + 0.045, 0, false, true);
        addShared(g, gPlanterBody, mats.limestone, px, padTop + 0.34, 0, true, true);
        for (const s of [-1, 1]) {
          addShared(g, gPlanterPanelFB, mats.stoneDark, px, padTop + 0.35, s * 0.415, false, true);
          addShared(g, gPlanterPanelLR, mats.stoneDark, px + s * 0.415, padTop + 0.35, 0, false, true);
        }
        addShared(g, gPlanterRim, mats.stoneTrim, px, padTop + 0.65, 0, false, true);
        addShared(g, gPlanterSoil, planterSoilMat, px, padTop + 0.67, 0, false, true);
        const leafC = addShared(g, gLeafMain, seasonalPlanterLeafMat, px, padTop + 0.86, 0, true, true);
        leafC.scale.set(1.05, 0.78, 1.05);
        addShared(g, gLeafSide, seasonalPlanterLeafMat, px - 0.22, padTop + 0.79, 0.18, false, true);
        addShared(g, gLeafSide, seasonalPlanterLeafMat, px + 0.22, padTop + 0.79, -0.16, false, true);
        addShared(g, gBloom, seasonalPlanterBloomMat, px - 0.16, padTop + 1.02, 0.14, false, false);
        addShared(g, gBloom, seasonalPlanterBloomMat, px + 0.18, padTop + 1.00, -0.12, false, false);
        addShared(g, gBloom, seasonalPlanterBloomMat, px, padTop + 1.08, -0.02, false, false);
      }
      r9Craft.add(g);
    };

    // --- Arts Quad placements ---
    const aqLandings = [
      [-40.8, -70.5, 4.4, 2.2, Math.PI / 2, 2, 0],
      [-40.6, -160.2, 4.4, 2.2, Math.PI / 2, 2, 0],
      [-41.8, -250.3, 4.4, 2.2, Math.PI / 2, 2, 0],
      [60.2, -121.0, 4.8, 2.4, -Math.PI / 2, 2, 0],
    ];
    for (const [x, z, w, d, r, st, lift] of aqLandings) addStoneStairLanding(x, z, w, d, r, st, lift);

    addHeritagePlaque(-38.6, -153.5, Math.PI / 2, 'STONE ROW · 1868-1872', 0);
    addHeritagePlaque(15.0, -137.2, 0, 'ARTS QUADRANGLE · EZRA CORNELL & A.D. WHITE', 0);
    addHeritagePlaque(58.2, -114.2, -Math.PI / 2, 'GOLDWIN SMITH HALL · 1906', 0);

    const aqLanterns = [
      [-5.5, -139.2, 0], [-5.5, -150.8, 0],
      [35.5, -139.2, 0], [35.5, -150.8, 0],
      [59.2, -116.4, Math.PI / 2], [59.2, -125.6, Math.PI / 2],
      [-39.6, -65.5, Math.PI / 2], [-39.6, -245.2, Math.PI / 2],
    ];
    for (const [x, z, r] of aqLanterns) addCourtyardLantern(x, z, r, 0);

    const aqBenches = [
      [4.0, -136.8, 0], [26.0, -136.8, 0],
      [4.0, -153.2, Math.PI], [26.0, -153.2, Math.PI],
      [58.6, -111.0, -Math.PI / 2], [58.6, -130.5, -Math.PI / 2],
    ];
    for (const [x, z, r] of aqBenches) addPlanterBenchPair(x, z, r, 0);

    // --- Ho Plaza placements (accounting for +0.24m cobble apron, clear of x=-28 spine) ---
    const hoLandings = [
      [-35.2, 105.0, 3.8, 2.0, 0, 2, 0.22],
      [-20.8, 105.0, 3.8, 2.0, 0, 2, 0.22],
      [-35.2, 178.0, 3.8, 2.0, Math.PI, 2, 0.22],
      [-20.8, 178.0, 3.8, 2.0, Math.PI, 2, 0.22],
      [-41.8, 134.0, 3.6, 1.8, Math.PI / 2, 2, 0.22],
      [-14.2, 171.0, 3.6, 1.8, -Math.PI / 2, 2, 0.22],
    ];
    for (const [x, z, w, d, r, st, lift] of hoLandings) addStoneStairLanding(x, z, w, d, r, st, lift);

    addHeritagePlaque(-23.2, 113.5, -Math.PI / 2, 'HO PLAZA · CORNELL COMMONS', 0.24);
    addHeritagePlaque(-39.6, 151.0, Math.PI / 2, 'WILLARD STRAIGHT HALL · 1925', 0.24);

    const hoLanterns = [
      [-39.8, 117.0, 0], [-39.8, 133.5, 0], [-39.8, 150.0, 0], [-39.8, 166.5, 0],
      [-16.2, 117.0, 0], [-16.2, 133.5, 0], [-16.2, 150.0, 0], [-16.2, 166.5, 0],
    ];
    for (const [x, z, r] of hoLanterns) addCourtyardLantern(x, z, r, 0.24);

    const hoBenches = [
      [-38.8, 121.0, Math.PI / 2], [-38.8, 162.5, Math.PI / 2],
      [-17.2, 121.0, -Math.PI / 2], [-17.2, 162.5, -Math.PI / 2],
    ];
    for (const [x, z, r] of hoBenches) addPlanterBenchPair(x, z, r, 0.24);

    group.add(r9Craft);
  }

  if (ctx.animatables) {
    ctx.animatables.push({
      update(t, dt, state) {
        const weather = state && state.weather ? String(state.weather).toLowerCase() : 'clear';
        const season = state && state.season ? String(state.season).toLowerCase() : 'summer';
        const isRain = weather.includes('rain') || weather.includes('storm');
        const windBoost = weather.includes('wind') || weather.includes('storm') || weather.includes('winter') ? 2.1 : 1.0;
        const lerpAlpha = Math.min(1, (dt || 0.016) * 4.0);
        const glow = computeContinuousGlow(state);
        const duskWarmth = computeDuskWarmth(state);
        const duskSeg = Math.min(1, glow / 0.62);
        const nightSeg = glow > 0.62 ? Math.min(1, (glow - 0.62) / 0.38) : 0;

        // 1. McGraw Tower clock hands synced directly to continuous WeatherSystem state.timeHours (zero drift)
        let totalMinutes = 12 * 60;
        if (state && typeof state.timeHours === 'number' && Number.isFinite(state.timeHours)) {
          totalMinutes = state.timeHours * 60;
        } else if (state && typeof state.timeOfDay === 'number' && Number.isFinite(state.timeOfDay)) {
          totalMinutes = state.timeOfDay * 60;
        } else if (state && typeof state.clock === 'string' && state.clock.includes(':')) {
          const parts = state.clock.split(':');
          const hh = parseInt(parts[0], 10);
          const mm = parseInt(parts[1], 10);
          if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
            totalMinutes = hh * 60 + mm;
          }
        }
        const hours = ((totalMinutes / 60) % 12 + 12) % 12;
        const minutes = ((totalMinutes % 60) + 60) % 60;
        const hourAngle = -(hours / 12) * Math.PI * 2;
        const minAngle = -(minutes / 60) * Math.PI * 2;
        for (const ch of mcgrawClockHands) {
          ch.hourPivot.rotation.z = hourAngle;
          ch.minPivot.rotation.z = minAngle;
        }
        if (mcgrawClockMat) {
          if (glow <= 0.62) {
            tmpClockCol.copy(clockColorDay).lerp(clockColorSunset, duskSeg);
          } else {
            tmpClockCol.copy(clockColorSunset).lerp(clockColorNight, nightSeg);
          }
          mcgrawClockMat.emissive.lerp(tmpClockCol, lerpAlpha);
        }

        // 2. Subtle swinging of hanging Cornell Chimes bells
        for (const b of chimesBells) {
          b.pivot.rotation.z = Math.sin(t * 2.2 + b.phase) * 0.14;
          b.clapper.rotation.z = Math.sin(t * 2.2 + b.phase - 1.1) * 0.2;
        }

        // 3. Dragon Day Dragon undulating parade bob & sway
        for (const seg of dragonSegments) {
          const wave = Math.sin(t * 2.6 - seg.index * 0.55);
          seg.group.position.y = seg.baseY + wave * 0.24;
          seg.group.position.z = Math.cos(t * 1.9 - seg.index * 0.45) * 0.35;
          seg.group.rotation.z = wave * 0.08;
        }
        if (dragonHeadGroup) {
          dragonHeadGroup.position.y = 3.25 + Math.sin(t * 2.6 + 0.4) * 0.28;
          dragonHeadGroup.rotation.y = Math.sin(t * 1.4) * 0.16;
          dragonHeadGroup.rotation.z = Math.sin(t * 2.6) * 0.09;
        }
        if (dragonBanner) {
          dragonBanner.rotation.y = Math.sin(t * 2.8) * 0.08 * windBoost;
        }

        // 4. Arts Quad Hammocks gentle breeze sway
        for (const hs of hammockSwings) {
          hs.pivot.rotation.z = Math.sin(t * 1.45 + hs.phase) * 0.09 * windBoost;
        }

        // 5. Ho Plaza Carnelian flag wave & Cornell street-lamp banners gentle breeze sway
        if (hoPlazaFlag) {
          hoPlazaFlag.rotation.y = Math.sin(t * 3.8) * 0.22 * windBoost;
        }
        for (const bp of lampBannerPivots) {
          bp.pivot.rotation.x = Math.sin(t * 2.1 + bp.phase) * 0.075 * windBoost;
          bp.pivot.rotation.z = Math.cos(t * 1.55 + bp.phase) * 0.025 * windBoost;
        }

        // 6. Rain wet-stone sheen & winter snow accumulation across Central stone materials + Ho Plaza / Arts Quad
        const stoneWetTarget = isRain ? 1.0 : 0.0;
        const stoneSnowTarget = weather === 'winter' ? 0.92 : (season === 'winter' ? 0.62 : 0.0);
        stoneWeatherUniforms.uStoneWet.value += (stoneWetTarget - stoneWeatherUniforms.uStoneWet.value) * lerpAlpha;
        stoneWeatherUniforms.uStoneSnow.value += (stoneSnowTarget - stoneWeatherUniforms.uStoneSnow.value) * lerpAlpha;
        if (hoCobbleMat) {
          const targetR = isRain ? 0.34 : 0.88;
          hoCobbleMat.roughness += (targetR - hoCobbleMat.roughness) * lerpAlpha;
        }

        // 7. Continuous dusk-to-night emissive ramp, warm 18.75h accent, hero window parallax uniforms & soft halos
        windowUniforms.uNightGlow.value += (glow - windowUniforms.uNightGlow.value) * lerpAlpha;
        windowUniforms.uRainWet.value += (stoneWetTarget - windowUniforms.uRainWet.value) * lerpAlpha;
        windowUniforms.uDuskWarmth.value += (duskWarmth - windowUniforms.uDuskWarmth.value) * lerpAlpha;
        mats.warmWindow.emissive.copy(warmWinBase).lerp(warmWinDusk, duskWarmth * 0.65);
        mats.amberBay.emissive.copy(amberBayBase).lerp(amberBayDusk, duskWarmth * 0.7);
        mats.lampGlow.emissive.copy(lampBase).lerp(lampDusk, duskWarmth * 0.6);
        warmHaloMat.color.copy(warmHaloBase).lerp(warmHaloDusk, duskWarmth * 0.65);
        if (mcgrawBelfryGlowMat) {
          mcgrawBelfryGlowMat.emissive.copy(belfryGlowBase).lerp(belfryGlowDusk, duskWarmth * 0.75);
        }
        belfryGlowSpriteMat.color.copy(belfrySpriteBase).lerp(belfrySpriteDusk, duskWarmth * 0.65);
        for (const item of nightEmissiveMats) {
          const sunsetVal = item.sunset ?? (item.day + (item.night - item.day) * 0.62);
          const target = glow <= 0.62
            ? item.day + (sunsetVal - item.day) * duskSeg
            : sunsetVal + (item.night - sunsetVal) * nightSeg;
          item.mat.emissiveIntensity += (target - item.mat.emissiveIntensity) * lerpAlpha;
          if (item.baseEmissive && item.duskEmissive) {
            item.mat.emissive.copy(item.baseEmissive).lerp(item.duskEmissive, duskWarmth * (item.duskWeight ?? 0.65));
          }
        }
        const belfrySpriteTarget = glow <= 0.62 ? 0.22 * duskSeg : 0.22 + (0.36 - 0.22) * nightSeg;
        belfryGlowSpriteMat.opacity += (belfrySpriteTarget - belfryGlowSpriteMat.opacity) * lerpAlpha;
        const warmHaloTarget = glow <= 0.62 ? 0.18 * duskSeg : 0.18 + (0.30 - 0.18) * nightSeg;
        const amberHaloTarget = glow <= 0.62 ? 0.18 * duskSeg : 0.18 + (0.30 - 0.18) * nightSeg;
        warmHaloMat.opacity += (warmHaloTarget - warmHaloMat.opacity) * lerpAlpha;
        amberHaloMat.opacity += (amberHaloTarget - amberHaloMat.opacity) * lerpAlpha;
        const stainedHaloTarget = glow <= 0.62 ? 0.20 * duskSeg : 0.20 + (0.34 - 0.20) * nightSeg;
        stainedGlassHaloMat.opacity += (stainedHaloTarget - stainedGlassHaloMat.opacity) * lerpAlpha;
        const stainedSpillTarget = glow <= 0.62 ? 0.22 * duskSeg : 0.22 + (0.42 - 0.22) * nightSeg;
        stainedSpillMat.opacity += (stainedSpillTarget - stainedSpillMat.opacity) * lerpAlpha;

        // 8. Ho Plaza sidewalk chalk fades in rain and restores in clear weather
        for (const m of chalkMats) {
          m.opacity += ((isRain ? 0.28 : 0.92) - m.opacity) * lerpAlpha * 0.25;
        }

        // 9. Round 9 seasonal courtyard planter foliage & bloom transitions (spring / summer / autumn / winter)
        const targetLeaf = season === 'winter'
          ? r9LeafWinter
          : (season === 'autumn' ? r9LeafAutumn : (season === 'spring' ? r9LeafSpring : r9LeafSummer));
        const targetBloom = season === 'winter'
          ? r9BloomWinter
          : (season === 'autumn' ? r9BloomAutumn : (season === 'spring' ? r9BloomSpring : r9BloomSummer));
        seasonalPlanterLeafMat.color.lerp(targetLeaf, lerpAlpha);
        seasonalPlanterBloomMat.color.lerp(targetBloom, lerpAlpha);
      },
    });
  }

  // Flush all Central Campus wrought-iron pickets & spear-tip finials into single batched InstancedMeshes
  if (wroughtIronPickets.length > 0) {
    group.updateMatrixWorld(true);
    const picketInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.028, 1.0, 0.028),
      mats.darkBronze,
      wroughtIronPickets.length
    );
    const finialItems = wroughtIronPickets.filter((p) => p.finial);
    const finialInst = finialItems.length > 0
      ? new THREE.InstancedMesh(new THREE.ConeGeometry(0.032, 0.14, 5), mats.bellBronze, finialItems.length)
      : null;
    const pDummy = new THREE.Object3D();
    const tmpW = new THREE.Vector3();
    let fIdx = 0;
    for (let i = 0; i < wroughtIronPickets.length; i++) {
      const p = wroughtIronPickets[i];
      tmpW.set(p.lx, p.ly, p.lz);
      p.parent.localToWorld(tmpW);
      pDummy.position.copy(tmpW);
      pDummy.rotation.set(0, 0, 0);
      pDummy.scale.set(1, p.h, 1);
      pDummy.updateMatrix();
      picketInst.setMatrixAt(i, pDummy.matrix);
      if (p.finial && finialInst) {
        pDummy.position.set(tmpW.x, tmpW.y + p.h * 0.5 + 0.09, tmpW.z);
        pDummy.scale.set(1, 1, 1);
        pDummy.updateMatrix();
        finialInst.setMatrixAt(fIdx++, pDummy.matrix);
      }
    }
    picketInst.instanceMatrix.needsUpdate = true;
    group.add(picketInst);
    if (finialInst) {
      finialInst.instanceMatrix.needsUpdate = true;
      group.add(finialInst);
    }
  }

  if (roofSpears.length > 0) {
    const spearInst = new THREE.InstancedMesh(
      new THREE.LatheGeometry(
        [[0.03, 0], [0.075, 0.1], [0.05, 0.17], [0.001, 0.42]].map(([r, h]) => new THREE.Vector2(r, h)),
        6
      ),
      mats.bellBronze,
      roofSpears.length
    );
    const spearMat = new THREE.Matrix4();
    const spearPos = new THREE.Vector3();
    roofSpears.forEach((p, i) => {
      p.parent.localToWorld(spearPos.set(p.x, p.y, p.z));
      spearInst.setMatrixAt(i, spearMat.setPosition(spearPos));
    });
    group.add(spearInst);
  }

  activeWarmHaloMat = null;
  activeNightEmissiveMats = null;
  ctx.scene.add(group);
  return { group, anchors };
}
