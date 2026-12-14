import * as THREE from 'three';

/**
 * Central Campus & Arts Quad region for CORNELL SIMULATOR.
 * Coordinates are in meters relative to Arts Quad origin (+X East, -Z North, +Y Up).
 */

function enableShadows(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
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

function makeClockFaceTexture(ctx) {
  if (typeof document !== 'undefined') {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const c = canvas.getContext('2d');
    if (c) {
      const cx = size / 2;
      const cy = size / 2;
      const r = size * 0.46;

      c.fillStyle = '#111111';
      c.fillRect(0, 0, size, size);

      // Warm illuminated dial
      const grad = c.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      grad.addColorStop(0, '#fff9e6');
      grad.addColorStop(0.82, '#f7e5b7');
      grad.addColorStop(1, '#d9bc7a');
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fillStyle = grad;
      c.fill();

      // Carnelian red & black border rings
      c.lineWidth = 10;
      c.strokeStyle = '#B31B1B';
      c.stroke();
      c.lineWidth = 4;
      c.strokeStyle = '#111111';
      c.beginPath();
      c.arc(cx, cy, r - 8, 0, Math.PI * 2);
      c.stroke();

      // Minute ticks
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const inner = i % 5 === 0 ? r - 20 : r - 14;
        c.lineWidth = i % 5 === 0 ? 3 : 1.5;
        c.strokeStyle = '#111111';
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        c.lineTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10));
        c.stroke();
      }

      // Roman numerals
      const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      c.fillStyle = '#111111';
      c.font = 'bold 22px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const nr = r - 36;
        c.fillText(numerals[i], cx + Math.cos(a) * nr, cy + Math.sin(a) * nr);
      }

      // Center rosette
      c.beginPath();
      c.arc(cx, cy, 8, 0, Math.PI * 2);
      c.fillStyle = '#B31B1B';
      c.fill();

      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      return tex;
    }
  }
  return ctx.makeSignTexture ? ctx.makeSignTexture('XII', '#fff6dc', '#111111', 256, 256) : null;
}

function makeRoseWindowTexture(ctx) {
  if (typeof document !== 'undefined') {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const c = canvas.getContext('2d');
    if (c) {
      const cx = size / 2;
      const cy = size / 2;
      const r = size * 0.46;

      c.fillStyle = '#141418';
      c.fillRect(0, 0, size, size);

      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fillStyle = '#24182a';
      c.fill();

      const petals = 12;
      const colors = ['#B31B1B', '#e09a2b', '#2b5ca8', '#c93b2b'];
      for (let i = 0; i < petals; i++) {
        const a0 = (i / petals) * Math.PI * 2;
        const a1 = ((i + 0.8) / petals) * Math.PI * 2;
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, r * 0.88, a0, a1);
        c.closePath();
        c.fillStyle = colors[i % colors.length];
        c.fill();
        c.lineWidth = 4;
        c.strokeStyle = '#111111';
        c.stroke();
      }

      c.beginPath();
      c.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
      c.fillStyle = '#f5c24c';
      c.fill();
      c.lineWidth = 5;
      c.strokeStyle = '#111111';
      c.stroke();

      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.lineWidth = 8;
      c.strokeStyle = '#8b8378';
      c.stroke();

      const tex = new THREE.CanvasTexture(canvas);
      tex.needsUpdate = true;
      return tex;
    }
  }
  return ctx.makeSignTexture ? ctx.makeSignTexture('*', '#B31B1B', '#ffd26b', 256, 256) : null;
}

function makeSignMaterial(ctx, text, bg, fg, w = 512, h = 128) {
  const tex = ctx.makeSignTexture ? ctx.makeSignTexture(text, bg, fg, w, h) : null;
  return new THREE.MeshStandardMaterial({
    map: tex || undefined,
    color: tex ? 0xffffff : bg,
    emissive: new THREE.Color(bg),
    emissiveMap: tex || undefined,
    emissiveIntensity: 0.28,
    roughness: 0.55,
    metalness: 0.05,
  });
}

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
  }

  // Metal handrails flanking both sides of the steps
  const railZ = width / 2 - 0.18;
  const slopeAngle = Math.atan2(height, run);
  const railLen = Math.hypot(run, height) + 0.15;
  for (const rz of [-railZ, railZ]) {
    // Top, mid, and bottom posts
    addCyl(g, 0.035, 0.035, 0.95, 6, railMat, 0.08, height + 0.42, rz, false, false);
    addCyl(g, 0.035, 0.035, 0.95, 6, railMat, run * 0.5, height * 0.5 + 0.42, rz, false, false);
    addCyl(g, 0.035, 0.035, 0.95, 6, railMat, run - 0.08, 0.42, rz, false, false);
    // Angled top bar
    const bar = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.06, 0.06), railMat);
    bar.position.set(run * 0.5, height * 0.5 + 0.88, rz);
    bar.rotation.z = -slopeAngle;
    g.add(bar);
  }

  parent.add(g);
  return g;
}

function addCampusBench(parent, woodMat, metalMat, x, y, z, rotY = 0) {
  const b = new THREE.Group();
  b.position.set(x, y, z);
  b.rotation.y = rotY;
  // Legs sunk 0.2m into ground
  for (const lx of [-0.72, 0.72]) {
    addBox(b, 0.1, 0.65, 0.52, metalMat, lx, 0.22, 0, true, false);
  }
  // Wooden seat & backrest slats
  addBox(b, 1.85, 0.09, 0.48, woodMat, 0, 0.5, 0.04, true, true);
  const back = addBox(b, 1.85, 0.38, 0.08, woodMat, 0, 0.76, -0.22, true, true);
  back.rotation.x = -0.18;
  parent.add(b);
  return b;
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

function addStonePlanter(parent, stoneMat, foliageMat, x, y, z) {
  const p = new THREE.Group();
  p.position.set(x, y, z);
  addBox(p, 1.4, 0.75, 1.4, stoneMat, 0, 0.28, 0);
  addBox(p, 1.52, 0.12, 1.52, stoneMat, 0, 0.68, 0);
  const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), foliageMat);
  shrub.scale.set(1.05, 0.78, 1.05);
  shrub.position.set(0, 1.0, 0);
  enableShadows(shrub, true, true);
  p.add(shrub);
  parent.add(p);
  return p;
}

function addCampusLamp(parent, metalMat, globeMat, x, y, z) {
  const lamp = new THREE.Group();
  lamp.position.set(x, y, z);
  // Cast-iron fluted pedestal & tapered shaft (sunk 0.25m into ground)
  addCyl(lamp, 0.16, 0.22, 0.75, 8, metalMat, 0, 0.12, 0, true, false);
  addCyl(lamp, 0.06, 0.1, 3.1, 8, metalMat, 0, 1.95, 0, true, false);
  addBox(lamp, 0.42, 0.05, 0.05, metalMat, 0, 3.15, 0, false, false);
  // Acorn/hexagonal lantern cage & warm emissive glass globe
  addCyl(lamp, 0.22, 0.14, 0.12, 6, metalMat, 0, 3.48, 0, false, false);
  addCyl(lamp, 0.22, 0.17, 0.48, 6, globeMat, 0, 3.76, 0, false, false);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.28, 6), metalMat);
  cap.position.set(0, 4.12, 0);
  lamp.add(cap);
  parent.add(lamp);
  return lamp;
}

function makeAshlarStoneTexture(baseR, baseG, baseB, mortarHex = 'rgba(42,38,34,0.34)', repeatX = 3, repeatY = 3) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  g.fillRect(0, 0, 256, 256);
  const rows = 12;
  const rowH = 256 / rows;
  let seed = (baseR * 7 + baseG * 13 + baseB * 19) & 0xffff;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * rowH);
    const h = Math.round((r + 1) * rowH) - y0;
    let x = -(r % 2) * 26;
    while (x < 256) {
      const w = 36 + Math.round(rand() * 34);
      const delta = Math.round((rand() - 0.5) * 24);
      const cr = Math.max(0, Math.min(255, baseR + delta));
      const cg = Math.max(0, Math.min(255, baseG + delta));
      const cb = Math.max(0, Math.min(255, baseB + delta - 2));
      g.fillStyle = `rgb(${cr},${cg},${cb})`;
      g.fillRect(x + 1, y0 + 1, w - 2, h - 2);
      g.fillStyle = mortarHex;
      g.fillRect(x, y0, w, 1.5);
      g.fillRect(x, y0, 1.5, h);
      x += w;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeVictorianBrickTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#8b3e33';
  g.fillRect(0, 0, 256, 256);
  const rows = 24;
  const rowH = 256 / rows;
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    const offset = (r % 2) * 16;
    for (let x = -16; x < 256; x += 32) {
      const d = Math.round((rand() - 0.5) * 28);
      const cr = Math.max(70, Math.min(185, 138 + d));
      const cg = Math.max(30, Math.min(95, 58 + Math.round(d * 0.45)));
      const cb = Math.max(25, Math.min(82, 48 + Math.round(d * 0.4)));
      g.fillStyle = `rgb(${cr},${cg},${cb})`;
      g.fillRect(x + offset + 1, y0 + 1, 30, rowH - 2);
    }
    g.fillStyle = 'rgba(218, 208, 190, 0.32)';
    g.fillRect(0, y0, 256, 1.2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#beb9ae';
  g.fillRect(0, 0, 256, 256);
  // Subtle horizontal board-formed concrete pours & vertical tie-rod reveal seams
  for (let y = 0; y < 256; y += 16) {
    g.fillStyle = y % 32 === 0 ? 'rgba(92,86,78,0.12)' : 'rgba(255,252,245,0.08)';
    g.fillRect(0, y, 256, 15);
    g.fillStyle = 'rgba(72,68,62,0.22)';
    g.fillRect(0, y + 15, 256, 1);
  }
  g.fillStyle = 'rgba(72,68,62,0.18)';
  for (let x = 0; x < 256; x += 64) {
    g.fillRect(x, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeArchGlassTexture(topHex = '#6288ac', botHex = '#2a4158', mullionHex = '#cfd6de', cols = 4, rows = 2) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, botHex);
  grad.addColorStop(1, '#1d2d3d');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  // Diagonal sky reflection sheen
  g.fillStyle = 'rgba(218, 238, 255, 0.18)';
  g.beginPath();
  g.moveTo(28, 0);
  g.lineTo(106, 0);
  g.lineTo(44, 256);
  g.lineTo(0, 256);
  g.closePath();
  g.fill();
  // Crisp architectural mullions & transom
  g.fillStyle = mullionHex;
  for (let i = 0; i <= cols; i++) g.fillRect(Math.round((256 / cols) * i) - 2, 0, 4, 256);
  for (let j = 0; j <= rows; j++) g.fillRect(0, Math.round((256 / rows) * j) - 2, 256, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'centralCampus';

  const anchors = {};
  const nightEmissiveMats = [];

  // Shared palette & architectural materials
  const mats = {
    carnelian: new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.58, metalness: 0.08 }),
    jetBlack: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.52, metalness: 0.25 }),
    crispWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.05 }),
    stoneBuff: new THREE.MeshStandardMaterial({
      map: makeAshlarStoneTexture(158, 149, 132, 'rgba(54,48,40,0.34)', 3, 3) || undefined,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.04,
    }),
    stoneTrim: new THREE.MeshStandardMaterial({ color: 0xb8b0a0, roughness: 0.82, metalness: 0.04 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x6c665d, roughness: 0.92, metalness: 0.05 }),
    limestone: new THREE.MeshStandardMaterial({ color: 0xd7d0c3, roughness: 0.8, metalness: 0.04 }),
    llenrocStone: new THREE.MeshStandardMaterial({
      map: makeAshlarStoneTexture(118, 112, 102, 'rgba(32,30,28,0.44)', 4, 3) || undefined,
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.04,
    }),
    concrete: new THREE.MeshStandardMaterial({
      map: makeBoardConcreteTexture() || undefined,
      color: 0xc2bdb3,
      roughness: 0.88,
      metalness: 0.04,
    }),
    brickRed: new THREE.MeshStandardMaterial({
      map: makeVictorianBrickTexture() || undefined,
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.04,
    }),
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
    roofTerracotta: new THREE.MeshStandardMaterial({ color: 0x9c2820, roughness: 0.72, metalness: 0.08 }),
    roofSlate: new THREE.MeshStandardMaterial({ color: 0x2f353f, roughness: 0.76, metalness: 0.14 }),
    darkBronze: new THREE.MeshStandardMaterial({ color: 0x2d2a26, roughness: 0.42, metalness: 0.58 }),
    benchWood: new THREE.MeshStandardMaterial({ color: 0x7a5233, roughness: 0.82, metalness: 0.04 }),
    copperPatina: new THREE.MeshStandardMaterial({ color: 0x4c8d79, roughness: 0.52, metalness: 0.35 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x4f3e2d, roughness: 0.4, metalness: 0.72 }),
    granite: new THREE.MeshStandardMaterial({ color: 0x7e7a73, roughness: 0.84, metalness: 0.05 }),
    glassDark: new THREE.MeshStandardMaterial({
      map: makeArchGlassTexture('#6085a8', '#2a4056', '#c8c3b6', 3, 2),
      roughness: 0.24,
      metalness: 0.35,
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
      color: 0xd96b43,
      emissive: 0xb8352a,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.1,
    }),
    footprintWhite: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.12,
      roughness: 0.65,
    }),
  };

  nightEmissiveMats.push(
    { mat: mats.warmWindow, day: 0.35, night: 1.35 },
    { mat: mats.amberBay, day: 0.75, night: 1.85 },
    { mat: mats.stainedGlass, day: 0.35, night: 1.25 },
    { mat: mats.footprintWhite, day: 0.08, night: 0.42 },
    { mat: mats.lampGlow, day: 0.35, night: 1.75 }
  );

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

    // Sunk foundation plinth (-4m below terrain for Libe Slope)
    addBox(tower, 9.6, 6.2, 9.6, mats.stoneDark, 0, -0.9, 0);
    addBox(tower, 8.8, 1.0, 8.8, mats.stoneTrim, 0, 2.5, 0);

    // Main Romanesque stone shaft (y + 2.5m to y + 34m)
    addBox(tower, 7.6, 31.5, 7.6, mats.stoneBuff, 0, 18.25, 0);

    // Stepped corner buttresses
    const buttressOffsets = [
      [-3.9, -3.9],
      [3.9, -3.9],
      [-3.9, 3.9],
      [3.9, 3.9],
    ];
    for (const [bx, bz] of buttressOffsets) {
      addBox(tower, 1.35, 14.0, 1.35, mats.stoneBuff, bx, 9.0, bz);
      addBox(tower, 1.05, 22.0, 1.05, mats.stoneBuff, bx * 0.96, 22.0, bz * 0.96);
    }

    // Horizontal stone stringcourses & cornice
    for (const sy of [11.0, 22.0, 33.6, 39.8]) {
      addBox(tower, 8.3, 0.55, 8.3, mats.stoneTrim, 0, sy, 0);
    }

    // Narrow Romanesque slit windows along the shaft
    for (const wy of [9.0, 16.5, 24.5, 29.5]) {
      addBox(tower, 0.7, 2.6, 0.25, mats.warmWindow, 0, wy, 3.82, false, false);
      addBox(tower, 0.7, 2.6, 0.25, mats.warmWindow, 0, wy, -3.82, false, false);
      addBox(tower, 0.25, 2.6, 0.7, mats.warmWindow, 3.82, wy, 0, false, false);
      addBox(tower, 0.25, 2.6, 0.7, mats.warmWindow, -3.82, wy, 0, false, false);
    }

    // Upper clock level (34m - 40m)
    addBox(tower, 7.8, 6.0, 7.8, mats.stoneBuff, 0, 37.0, 0);

    const clockTex = makeClockFaceTexture(ctx);
    const clockMat = new THREE.MeshStandardMaterial({
      map: clockTex || undefined,
      color: 0xffffff,
      emissive: 0xffe4a8,
      emissiveMap: clockTex || undefined,
      emissiveIntensity: 0.75,
      roughness: 0.35,
    });
    nightEmissiveMats.push({ mat: clockMat, day: 0.5, night: 1.5 });

    const clockFaces = [
      { pos: [0, 37.0, 3.98], rotY: 0 },
      { pos: [0, 37.0, -3.98], rotY: Math.PI },
      { pos: [3.98, 37.0, 0], rotY: Math.PI / 2 },
      { pos: [-3.98, 37.0, 0], rotY: -Math.PI / 2 },
    ];
    const clockGeo = new THREE.CircleGeometry(2.35, 24);
    const clockRingGeo = new THREE.TorusGeometry(2.42, 0.16, 8, 24);
    for (const cf of clockFaces) {
      const faceGroup = new THREE.Group();
      faceGroup.position.set(cf.pos[0], cf.pos[1], cf.pos[2]);
      faceGroup.rotation.y = cf.rotY;

      const dial = new THREE.Mesh(clockGeo, clockMat);
      faceGroup.add(dial);
      const surround = new THREE.Mesh(clockRingGeo, mats.stoneTrim);
      surround.position.z = -0.02;
      faceGroup.add(surround);

      // Animated 3D hour & minute hands
      const hourPivot = new THREE.Group();
      hourPivot.position.z = 0.08;
      const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.06), mats.jetBlack);
      hourHand.position.y = 0.5;
      hourPivot.add(hourHand);
      faceGroup.add(hourPivot);

      const minPivot = new THREE.Group();
      minPivot.position.z = 0.12;
      const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.75, 0.06), mats.jetBlack);
      minHand.position.y = 0.75;
      minPivot.add(minHand);
      faceGroup.add(minPivot);

      mcgrawClockHands.push({ hourPivot, minPivot });
      tower.add(faceGroup);
    }

    // Open arched belfry (40m - 45m)
    const belfryBaseY = 40.0;
    // Stone balustrade
    addBox(tower, 7.6, 0.9, 0.45, mats.stoneTrim, 0, belfryBaseY + 0.45, 3.55);
    addBox(tower, 7.6, 0.9, 0.45, mats.stoneTrim, 0, belfryBaseY + 0.45, -3.55);
    addBox(tower, 0.45, 0.9, 7.6, mats.stoneTrim, 3.55, belfryBaseY + 0.45, 0);
    addBox(tower, 0.45, 0.9, 7.6, mats.stoneTrim, -3.55, belfryBaseY + 0.45, 0);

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
    for (const [mx, mz] of [
      [0, 3.25],
      [0, -3.25],
      [3.25, 0],
      [-3.25, 0],
    ]) {
      addCyl(tower, 0.22, 0.25, 4.4, 8, mats.stoneTrim, mx, belfryBaseY + 2.4, mz);
      // Capitals & upper Romanesque arch lintel beam
      addBox(tower, 0.62, 0.28, 0.62, mats.stoneTrim, mx, belfryBaseY + 4.45, mz);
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
    // Belfry upper cornice ring & corbel band
    addBox(tower, 8.0, 0.35, 8.0, mats.stoneBuff, 0, 44.85, 0);
    addBox(tower, 8.4, 0.75, 8.4, mats.stoneTrim, 0, 45.35, 0);

    // Hanging bronze Cornell Chimes bells inside open belfry
    addBox(tower, 5.4, 0.28, 0.28, mats.jetBlack, 0, 44.3, 0);
    addBox(tower, 0.28, 0.28, 5.4, mats.jetBlack, 0, 44.3, 0);
    const bellSpecs = [
      { x: 0, z: 0, r: 0.72, h: 1.15, phase: 0 },
      { x: -1.45, z: -0.9, r: 0.52, h: 0.85, phase: 1.2 },
      { x: 1.45, z: -0.9, r: 0.48, h: 0.8, phase: 2.4 },
      { x: -1.35, z: 1.05, r: 0.44, h: 0.72, phase: 3.5 },
      { x: 1.35, z: 1.05, r: 0.56, h: 0.9, phase: 4.7 },
    ];
    for (const b of bellSpecs) {
      const pivot = new THREE.Group();
      pivot.position.set(b.x, 44.2, b.z);
      const bellBody = new THREE.Mesh(
        new THREE.CylinderGeometry(b.r * 0.45, b.r, b.h, 12),
        mats.bronze
      );
      bellBody.position.y = -b.h * 0.55;
      enableShadows(bellBody, true, false);
      pivot.add(bellBody);

      const clapper = new THREE.Mesh(new THREE.SphereGeometry(b.r * 0.24, 8, 8), mats.jetBlack);
      clapper.position.y = -b.h * 1.05;
      pivot.add(clapper);

      tower.add(pivot);
      chimesBells.push({ pivot, phase: b.phase });
    }

    // Steep authentic Ithaca dark-slate pyramid spire rising cleanly to y + 54.4m
    const spire = new THREE.Mesh(new THREE.ConeGeometry(5.75, 8.8, 4), mats.roofSlate);
    spire.position.set(0, 45.7 + 8.8 / 2, 0);
    spire.rotation.y = Math.PI / 4;
    enableShadows(spire, true, true);
    tower.add(spire);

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
      const gbRoof = makeGableRoof(2.05, 1.35, 1.15, mats.roofSlate);
      gbRoof.position.set(0, 1.5, 0);
      gb.add(gbRoof);
      tower.add(gb);
    }

    // Finial tip & bronze weathervane rising cleanly above spire apex (45.7 + 8.8 = 54.5m -> tip 56.4m)
    addCyl(tower, 0.24, 0.36, 0.5, 8, mats.stoneTrim, 0, 54.45, 0);
    addCyl(tower, 0.04, 0.14, 1.75, 8, mats.darkBronze, 0, 55.5, 0);
    addBox(tower, 1.35, 0.06, 0.06, mats.darkBronze, 0, 55.65, 0, false, false);
    addBox(tower, 0.06, 0.06, 1.35, mats.darkBronze, 0, 55.65, 0, false, false);

    // PointLight #1: Belfry & clock warm night glow
    const towerLight = new THREE.PointLight(0xffcf7a, 2.2, 48, 1.5);
    towerLight.position.set(x, y + 42.6, z);
    group.add(towerLight);
    if (ctx.nightLights) ctx.nightLights.push(towerLight);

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

    // Deep sunk foundation (-4m) for Libe Slope edge
    addBox(uris, 20.0, 5.5, 30.0, mats.stoneDark, 0, -1.25, 0);

    // Main Romanesque stone hall (authentic slate-gray gabled roofs matched to Street View)
    addBox(uris, 18.0, 10.5, 28.0, mats.stoneBuff, 0, 6.75, 0);
    // Romanesque stone cornice & belt course
    addBox(uris, 18.6, 0.45, 28.6, mats.stoneTrim, 0, 2.2, 0);
    addBox(uris, 18.7, 0.55, 28.7, mats.stoneTrim, 0, 11.95, 0);
    const mainRoof = makeGableRoof(19.2, 29.0, 6.4, mats.roofSlate);
    mainRoof.position.set(0, 12.15, 0);
    uris.add(mainRoof);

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
    addBox(uris, 2.6, 5.2, 6.8, mats.stoneTrim, 9.8, urisEastGround + 2.6, 0);
    addBox(uris, 0.5, 3.5, 3.6, mats.darkBronze, 10.95, urisEastGround + 2.05, 0, false, false);
    addBox(uris, 0.35, 3.1, 2.8, mats.glassDark, 11.12, urisEastGround + 2.0, 0, false, false);
    // Radiating Romanesque stone arch over east doorway
    const urisArch = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.32, 8, 18, Math.PI), mats.stoneBuff);
    urisArch.position.set(11.08, urisEastGround + 3.2, 0);
    urisArch.rotation.y = Math.PI / 2;
    uris.add(urisArch);
    const porchRoof = makeGableRoof(7.2, 3.0, 2.1, mats.roofSlate);
    porchRoof.rotation.y = Math.PI / 2;
    porchRoof.position.set(9.8, urisEastGround + 5.2, 0);
    uris.add(porchRoof);
    addStepsWithRails(uris, mats.stoneTrim, mats.darkBronze, {
      x: 11.1,
      y: urisEastGround - 0.1,
      z: 0,
      width: 5.4,
      run: 2.1,
      height: 0.75,
      steps: 3,
      facing: '+X',
    });
    addCampusLamp(uris, mats.darkBronze, mats.lampGlow, 13.6, ctx.getHeight(x + 13.6, z - 3.6) - y, -3.6);
    addCampusLamp(uris, mats.darkBronze, mats.lampGlow, 13.6, ctx.getHeight(x + 13.6, z + 3.6) - y, 3.6);
    addCampusBench(uris, mats.benchWood, mats.darkBronze, 12.6, ctx.getHeight(x + 12.6, z - 6.0) - y, -6.0, -Math.PI / 2);
    addBikeRack(uris, mats.darkBronze, 12.4, ctx.getHeight(x + 12.4, z + 6.5) - y, 6.5, Math.PI / 2, 5);

    // Connecting wing linking Uris south-east toward McGraw Tower (-36.35, 47.79)
    addBox(uris, 16.0, 8.8, 12.0, mats.stoneBuff, 9.5, 5.4, 14.5);
    addBox(uris, 17.0, 5.0, 13.0, mats.stoneDark, 9.5, -1.5, 14.5);
    const wingRoof = makeGableRoof(13.2, 17.0, 4.6, mats.roofSlate);
    wingRoof.rotation.y = Math.PI / 2;
    wingRoof.position.set(9.5, 9.8, 14.5);
    uris.add(wingRoof);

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
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.38,
    });
    nightEmissiveMats.push({ mat: cockGlassMat, day: 0.2, night: 1.25 });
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
    // Crisp curved stone roof slab & rooftop plaza terrace with dark metal safety railing
    const cockRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(8.85, 8.95, 0.7, 24, 1, false, Math.PI * 0.72, Math.PI * 1.18),
      mats.stoneTrim
    );
    cockRoof.position.y = 4.05;
    enableShadows(cockRoof, true, true);
    cocktail.add(cockRoof);
    const railPts = [];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 0.74 + (i / 8) * Math.PI * 1.14;
      const rx = Math.sin(a) * 8.55;
      const rz = Math.cos(a) * 8.55;
      railPts.push([rx, rz]);
      addCyl(cocktail, 0.04, 0.04, 0.85, 6, mats.darkBronze, rx, 4.78, rz, false, false);
    }
    for (let i = 0; i < railPts.length - 1; i++) {
      const [x0, z0] = railPts[i];
      const [x1, z1] = railPts[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0) + 0.06;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, segLen), mats.darkBronze);
      bar.position.set((x0 + x1) / 2, 5.2, (z0 + z1) / 2);
      bar.rotation.y = Math.atan2(x1 - x0, z1 - z0);
      cocktail.add(bar);
    }
    uris.add(cocktail);

    // Arched clerestory windows & Romanesque stone pilasters on east & west facades
    const urisWinArchGeo = new THREE.TorusGeometry(1.12, 0.16, 6, 12, Math.PI);
    for (let i = -2; i <= 2; i++) {
      const wz = i * 4.8;
      // East side
      addBox(uris, 0.35, 4.2, 2.2, mats.warmWindow, 9.05, 7.6, wz, false, false);
      const eArch = new THREE.Mesh(urisWinArchGeo, mats.stoneTrim);
      eArch.position.set(9.18, 9.65, wz);
      eArch.rotation.y = Math.PI / 2;
      uris.add(eArch);
      addBox(uris, 0.7, 10.6, 0.85, mats.stoneTrim, 9.15, 6.75, wz + 2.4);
      // West side (skipping center where A.D. White bay projects)
      if (Math.abs(i) >= 1) {
        addBox(uris, 0.35, 4.2, 2.2, mats.warmWindow, -9.05, 7.6, wz, false, false);
        const wArch = new THREE.Mesh(urisWinArchGeo, mats.stoneTrim);
        wArch.position.set(-9.18, 9.65, wz);
        wArch.rotation.y = -Math.PI / 2;
        uris.add(wArch);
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
    uris.add(bay);

    // PointLight #2: Warm golden-amber glow from A.D. White Library bay window
    const adWhiteLight = new THREE.PointLight(0xff9c33, 2.4, 34, 1.6);
    adWhiteLight.position.set(x - 12.5, y + 6.5, z - 1.5);
    group.add(adWhiteLight);
    if (ctx.nightLights) ctx.nightLights.push(adWhiteLight);

    group.add(uris);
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
    const olinGlass = new THREE.MeshStandardMaterial({ map: olinGlassTex, roughness: 0.24, metalness: 0.38 });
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
    addBox(olin, 51.4, 1.1, 35.6, mats.stoneBuff, 0, 7.1, 0);
    addBox(olin, 52.0, 0.35, 36.2, mats.stoneTrim, 0, 7.75, 0);

    // Main set-back upper modernist Indiana limestone book-stack volume (floors 2-6, y=7.9..22.5)
    addBox(olin, 38.0, 14.6, 26.2, mats.limestone, 0, 15.2, 0);

    // Authentic dark reflective bronze-gray ribbon windows wrapped around upper floors (matched to Street View!)
    for (const wy of [10.1, 13.5, 16.9, 20.3]) {
      addBox(olin, 38.22, 1.65, 24.4, olinGlass, 0, wy, 0, false, false);
      addBox(olin, 36.2, 1.65, 26.42, olinGlass, 0, wy, 0, false, false);
    }

    // Iconic vertical limestone sun-shade fins (brise-soleil) flush between podium & upper cornice
    for (let fx = -17.5; fx <= 17.5; fx += 2.2) {
      addBox(olin, 0.34, 14.2, 0.85, mats.stoneTrim, fx, 15.1, 13.35, true, false);
      addBox(olin, 0.34, 14.2, 0.85, mats.stoneTrim, fx, 15.1, -13.35, true, false);
    }
    for (let fz = -11.5; fz <= 11.5; fz += 2.2) {
      addBox(olin, 0.85, 14.2, 0.34, mats.stoneTrim, -19.25, 15.1, fz, true, false);
      addBox(olin, 0.85, 14.2, 0.34, mats.stoneTrim, 19.25, 15.1, fz, true, false);
    }

    // Upper cornice, signature Olin modified mansard dark-slate roof fascia & mechanical penthouse
    addBox(olin, 39.2, 0.75, 27.4, mats.stoneTrim, 0, 22.65, 0);
    // Tapered modified mansard cap echoing Arts Quad roofs (Warner, Burns, Toan & Lunde 1961)
    addBox(olin, 38.6, 1.15, 26.8, mats.roofSlate, 0, 23.55, 0);
    addBox(olin, 37.2, 0.75, 25.4, mats.roofSlate, 0, 24.45, 0);
    addBox(olin, 22.0, 2.8, 13.0, mats.limestone, 0, 25.8, 0);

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

    // PointLight #3: Late-night Libe Cafe & entrance colonnade glow
    const olinLight = new THREE.PointLight(0xffcf82, 2.0, 34, 1.6);
    olinLight.position.set(x - 16.5, y + 4.2, z - 6.0);
    group.add(olinLight);
    if (ctx.nightLights) ctx.nightLights.push(olinLight);

    group.add(olin);
    anchors.olinLibrary = new THREE.Vector3(x, y + 21.5, z);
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

    // Tiered granite pedestal + Hermon Atkins MacNeil semi-circular granite exedra bench plaza (sunk 2.5m)
    const ezraPlaza = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 2.8, 20), mats.granite);
    ezraPlaza.position.set(0, -1.25, 0);
    enableShadows(ezraPlaza, true, true);
    ezra.add(ezraPlaza);
    // Semi-circular curved granite exedra wall & bench wrapping behind Ezra (local -Z is West behind statue)
    const exedraBack = new THREE.Mesh(
      new THREE.CylinderGeometry(4.15, 4.25, 1.35, 18, 1, false, Math.PI * 0.58, Math.PI * 0.84),
      mats.stoneTrim
    );
    exedraBack.position.set(0, 0.78, 0);
    enableShadows(exedraBack, true, true);
    ezra.add(exedraBack);
    const exedraBench = new THREE.Mesh(
      new THREE.CylinderGeometry(3.7, 3.7, 0.48, 18, 1, false, Math.PI * 0.62, Math.PI * 0.76),
      mats.granite
    );
    exedraBench.position.set(0, 0.36, 0);
    enableShadows(exedraBench, true, true);
    ezra.add(exedraBench);
    // Flanking exedra end piers & Arts Quad lanterns
    addBox(ezra, 0.75, 1.55, 0.75, mats.stoneTrim, -3.85, 0.85, 1.0);
    addBox(ezra, 0.75, 1.55, 0.75, mats.stoneTrim, 3.85, 0.85, 1.0);
    addBox(ezra, 3.3, 0.7, 3.3, mats.granite, 0, 0.55, 0.25);
    addBox(ezra, 2.2, 2.2, 2.2, mats.stoneTrim, 0, 2.0, 0.25);
    addBox(ezra, 2.5, 0.3, 2.5, mats.granite, 0, 3.25, 0.25);
    // Inscribed bronze plaque
    const ezraPlaqueMat = makeSignMaterial(ctx, 'EZRA CORNELL', '#3f3021', '#e8d5a8', 512, 128);
    const ezraPlaque = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 0.12), ezraPlaqueMat);
    ezraPlaque.position.set(0, 2.05, 1.38);
    ezra.add(ezraPlaque);
    addCampusLamp(ezra, mats.darkBronze, mats.lampGlow, -4.6, 0, 2.6);
    addCampusLamp(ezra, mats.darkBronze, mats.lampGlow, 4.6, 0, 2.6);

    // Standing bronze figure in frock coat
    addBox(ezra, 0.85, 0.22, 0.85, mats.bronze, 0, 3.5, 0.25);
    addCyl(ezra, 0.16, 0.18, 1.25, 8, mats.bronze, -0.2, 4.2, 0.25);
    addCyl(ezra, 0.16, 0.18, 1.25, 8, mats.bronze, 0.2, 4.2, 0.33);
    // Long coat torso & sculpted shoulders/lapels
    addCyl(ezra, 0.4, 0.54, 1.45, 10, mats.bronze, 0, 5.15, 0.25);
    addBox(ezra, 0.96, 0.28, 0.44, mats.bronze, 0, 5.78, 0.25);
    // Head & beard
    const eHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), mats.bronze);
    eHead.position.set(0, 6.18, 0.29);
    enableShadows(eHead);
    ezra.add(eHead);
    const eBeard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 6), mats.bronze);
    eBeard.position.set(0, 5.95, 0.42);
    eBeard.rotation.x = Math.PI;
    ezra.add(eBeard);
    // Arms holding a scroll/book
    addCyl(ezra, 0.11, 0.12, 0.95, 8, mats.bronze, -0.46, 5.3, 0.37).rotation.z = 0.25;
    addCyl(ezra, 0.11, 0.12, 0.95, 8, mats.bronze, 0.46, 5.3, 0.43).rotation.x = -0.45;
    addBox(ezra, 0.36, 0.46, 0.14, mats.bronze, 0.38, 5.15, 0.71);

    group.add(ezra);
    anchors.ezraCornellStatue = new THREE.Vector3(ex, ey + 6.7, quadZ);

    // 4b. A.D. White Seated Statue at x = 42, z = -145 (facing West -X)
    const ax = 42;
    const ay = ctx.getHeight(ax, quadZ);
    const adw = new THREE.Group();
    adw.name = 'ADWhiteStatue';
    adw.position.set(ax, ay, quadZ);
    adw.rotation.y = -Math.PI / 2;

    // Karl Bitter broad stepped granite terrace & flanking stone exedra wings (sunk 2.5m)
    addBox(adw, 7.6, 2.8, 5.6, mats.granite, 0, -1.2, 0);
    addBox(adw, 6.4, 0.42, 4.6, mats.stoneTrim, 0, 0.4, 0.1);
    // Flanking curved-feel stone exedra bench walls on left & right of pedestal
    addBox(adw, 2.1, 1.05, 0.65, mats.stoneTrim, -2.55, 1.05, -1.25);
    addBox(adw, 2.1, 1.05, 0.65, mats.stoneTrim, 2.55, 1.05, -1.25);
    addBox(adw, 1.9, 0.42, 0.85, mats.granite, -2.55, 0.78, -0.65);
    addBox(adw, 1.9, 0.42, 0.85, mats.granite, 2.55, 0.78, -0.65);
    addBox(adw, 3.6, 0.55, 3.6, mats.granite, 0, 0.85, 0);
    addBox(adw, 2.6, 1.9, 2.6, mats.stoneTrim, 0, 2.05, 0);
    const adwPlaqueMat = makeSignMaterial(ctx, 'A. D. WHITE', '#3f3021', '#e8d5a8', 512, 128);
    const adwPlaque = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.7, 0.12), adwPlaqueMat);
    adwPlaque.position.set(0, 2.05, 1.32);
    adw.add(adwPlaque);
    addCampusLamp(adw, mats.darkBronze, mats.lampGlow, -4.4, 0, 2.2);
    addCampusLamp(adw, mats.darkBronze, mats.lampGlow, 4.4, 0, 2.2);
    // Stone throne chair (high back + armrests)
    addBox(adw, 1.85, 0.9, 1.55, mats.stoneTrim, 0, 3.55, -0.1);
    addBox(adw, 1.85, 2.1, 0.35, mats.stoneTrim, 0, 4.75, -0.72);
    addBox(adw, 0.3, 0.8, 1.35, mats.stoneTrim, -0.82, 4.35, -0.05);
    addBox(adw, 0.3, 0.8, 1.35, mats.stoneTrim, 0.82, 4.35, -0.05);

    // Seated bronze scholar figure
    addBox(adw, 0.95, 1.25, 0.72, mats.bronze, 0, 4.6, -0.12);
    // Seated lap & lower legs
    addBox(adw, 0.9, 0.38, 0.85, mats.bronze, 0, 4.12, 0.45);
    addCyl(adw, 0.16, 0.16, 0.95, 8, mats.bronze, -0.24, 3.62, 0.72);
    addCyl(adw, 0.16, 0.16, 0.95, 8, mats.bronze, 0.24, 3.62, 0.72);
    // Head
    const aHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), mats.bronze);
    aHead.position.set(0, 5.55, -0.05);
    enableShadows(aHead);
    adw.add(aHead);

    group.add(adw);
    anchors.adWhiteStatue = new THREE.Vector3(ax, ay + 5.8, quadZ);

    // 4c. Legendary White Painted Footprints meeting at Arts Quad center (15, -145)
    const footprints = new THREE.Group();
    footprints.name = 'ArtsQuadFootprints';
    const footGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.05, 8);
    footGeo.scale(1.85, 1.0, 0.95);

    const placeFootprint = (fx, fz, dirSign) => {
      const fy = ctx.getHeight(fx, fz);
      const fp = new THREE.Mesh(footGeo, mats.footprintWhite);
      fp.position.set(fx, fy + 0.06, fz);
      fp.rotation.y = dirSign > 0 ? 0 : Math.PI;
      fp.receiveShadow = true;
      footprints.add(fp);
    };

    // From Ezra (-9 -> 14.3)
    let step = 0;
    for (let fx = -9.0; fx <= 14.3; fx += 1.35) {
      const fz = quadZ + (step % 2 === 0 ? -0.26 : 0.26);
      placeFootprint(fx, fz, 1);
      step++;
    }
    // From A.D. White (39 -> 15.7)
    step = 0;
    for (let fx = 39.0; fx >= 15.7; fx -= 1.35) {
      const fz = quadZ + (step % 2 === 0 ? 0.26 : -0.26);
      placeFootprint(fx, fz, -1);
      step++;
    }

    // Center handshake meeting ring at (15, -145)
    const cy = ctx.getHeight(15, quadZ);
    const meetRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 24), mats.footprintWhite);
    meetRing.rotation.x = -Math.PI / 2;
    meetRing.position.set(15, cy + 0.08, quadZ);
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

    // Sunk foundation (-3.5m)
    addBox(sibley, 49.0, 4.5, 19.5, mats.stoneDark, 0, -1.25, 0);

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
    // Neoclassical stone roof balustrade crowning central block flanking Sibley Dome drum
    addBox(sibley, 16.8, 0.85, 0.42, mats.limestone, 0, 14.0, 9.45);
    addBox(sibley, 16.8, 0.85, 0.42, mats.limestone, 0, 14.0, -9.45);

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
    const fanlight = new THREE.Mesh(new THREE.CircleGeometry(1.18, 14, 0, Math.PI), mats.warmWindow);
    fanlight.position.set(0, 5.15, 10.02);
    sibley.add(fanlight);
    const fanRing = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.12, 6, 14, Math.PI), mats.limestone);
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
      roughness: 0.26,
      metalness: 0.35,
    });
    for (let wx = -20; wx <= 20; wx += 4.0) {
      if (Math.abs(wx) < 6.5) continue;
      addBox(sibley, 1.9, 2.9, 0.3, mats.stoneTrim, wx, 5.2, 8.8, false, false);
      addBox(sibley, 1.45, 2.45, 0.34, sibleyGlass, wx, 5.2, 8.84, false, false);
      addBox(sibley, 1.9, 2.7, 0.3, mats.stoneTrim, wx, 9.2, 8.8, false, false);
      addBox(sibley, 1.45, 2.25, 0.34, sibleyGlass, wx, 9.2, 8.84, false, false);
      addBox(sibley, 0.42, 11.0, 0.38, mats.stoneTrim, wx + 2.0, 6.6, 8.82);
    }

    // Classic white neoclassical drum, cornice ring & dome (Eisenberg Family / Sibley Dome)
    addCyl(sibley, 6.5, 6.7, 1.2, 24, mats.crispWhite, 0, 14.2, 0);
    addCyl(sibley, 5.9, 6.1, 5.2, 24, mats.crispWhite, 0, 17.4, 0);
    addCyl(sibley, 6.35, 6.15, 0.55, 24, mats.crispWhite, 0, 20.1, 0);
    // Drum windows with crisp stone frames & pilasters
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addBox(sibley, 0.45, 5.1, 0.45, mats.crispWhite, Math.cos(a) * 6.08, 17.4, Math.sin(a) * 6.08);
      const wa = a + Math.PI / 12;
      const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.7, 0.24), mats.limestone);
      wFrame.position.set(Math.cos(wa) * 5.92, 17.4, Math.sin(wa) * 5.92);
      wFrame.rotation.y = -wa + Math.PI / 2;
      sibley.add(wFrame);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.35, 0.3), mats.warmWindow);
      win.position.set(Math.cos(wa) * 5.97, 17.4, Math.sin(wa) * 5.97);
      win.rotation.y = -wa + Math.PI / 2;
      sibley.add(win);
    }
    // White hemispherical dome with subtle classical ribs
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

    // Oxidized copper cupola lantern + finial
    addCyl(sibley, 1.55, 1.75, 0.7, 12, mats.copperPatina, 0, 26.0, 0);
    addCyl(sibley, 1.25, 1.25, 2.2, 12, mats.warmWindow, 0, 27.4, 0, false, false);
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
    const peiGlass = new THREE.MeshStandardMaterial({ map: peiGlassTex, roughness: 0.2, metalness: 0.48 });

    // Tall vertical south/east core tower ("sewing machine" column) + Pei vertical reveal fins
    addBox(johnson, 14.0, 26.0, 12.0, mats.concrete, 2.0, 14.5, 9.5);
    addBox(johnson, 0.42, 25.5, 0.65, mats.stoneDark, 9.05, 14.5, 4.2);
    addBox(johnson, 0.42, 25.5, 0.65, mats.stoneDark, 9.05, 14.5, 14.8);
    // Recessed vertical glass stair slit on east face (dark bronze-gray architectural glass)
    addBox(johnson, 0.35, 22.0, 2.4, peiGlass, 9.08, 14.2, 9.5, false, false);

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
    // Minimalist bronze sculpture on concrete plinth in the open sky-frame court
    addBox(johnson, 2.4, 1.1, 2.4, mats.concrete, -4.5, 2.55, -6.5);
    const sculpt = new THREE.Mesh(new THREE.TorusKnotGeometry(0.68, 0.2, 32, 8), mats.bronze);
    sculpt.position.set(-4.5, 4.15, -6.5);
    enableShadows(sculpt, true, true);
    johnson.add(sculpt);
    addCampusBench(johnson, mats.benchWood, mats.darkBronze, 12.6, ctx.getHeight(x + 12.6, z + 3.2) - y, 3.2, -Math.PI / 2);
    addCampusLamp(johnson, mats.darkBronze, mats.lampGlow, 13.2, ctx.getHeight(x + 13.2, z - 8.4) - y, -8.4);

    // Slender north support pier framing the open sky-frame cutout
    addBox(johnson, 4.2, 19.0, 4.2, mats.concrete, 3.5, 11.5, -12.5);

    // Iconic cantilevered upper gallery bar extending north & west over the open cutout
    // (Leaves an unmistakable open sky-frame void ~14m x 13m beneath it!)
    addBox(johnson, 16.5, 7.2, 31.0, mats.concrete, -1.5, 24.2, -0.5);
    // I.M. Pei coffered concrete soffit ribs underneath the cantilevered 5th-floor gallery bar
    for (let cz = -12.0; cz <= 4.0; cz += 4.0) {
      addBox(johnson, 15.6, 0.52, 0.45, mats.stoneDark, -1.5, 20.42, cz, false, false);
    }
    for (const cx of [-6.5, -1.5, 3.5]) {
      addBox(johnson, 0.45, 0.52, 18.0, mats.stoneDark, cx, 20.42, -4.0, false, false);
    }

    // 5th-floor panoramic gallery ribbon windows overlooking Cayuga Lake (mullioned dark architectural glass)
    addBox(johnson, 0.4, 2.8, 28.0, peiGlass, -9.8, 24.6, -0.5, false, false);
    addBox(johnson, 14.2, 2.8, 0.4, peiGlass, -1.5, 24.6, -16.05, false, false);
    addBox(johnson, 0.4, 2.8, 16.0, peiGlass, 6.8, 24.6, -6.5, false, false);
    for (let mz = -12.5; mz <= 11.5; mz += 4.0) {
      addBox(johnson, 0.48, 2.9, 0.16, mats.darkBronze, -9.82, 24.6, mz, false, false);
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

    // Deep sunk Llenroc bluestone foundation (-9.5m) for steep Libe Slope on west side
    addBox(wsh, 24.5, 11.0, 38.0, mats.stoneDark, -2.0, -5.2, 0);

    // Main Collegiate Gothic Llenroc bluestone body (Delano & Aldrich, 1925)
    addBox(wsh, 20.0, 12.2, 35.0, mats.llenrocStone, -2.0, 6.2, 0);
    // Limestone water-table & eave cornice
    addBox(wsh, 20.5, 0.4, 35.6, mats.stoneTrim, -2.0, 0.85, 0);
    addBox(wsh, 20.6, 0.5, 35.8, mats.stoneTrim, -2.0, 12.2, 0);
    const mainRoof = makeGableRoof(21.2, 36.0, 6.6, mats.roofSlate);
    mainRoof.position.set(-2.0, 12.45, 0);
    wsh.add(mainRoof);

    // Collegiate Gothic stone chimney stacks & slate roof dormers along east slope
    for (const cz of [-10.5, 10.5]) {
      addBox(wsh, 1.8, 4.2, 2.2, mats.llenrocStone, -2.8, 18.6, cz);
      addBox(wsh, 2.1, 0.35, 2.5, mats.stoneTrim, -2.8, 20.7, cz);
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

    // Central Gothic crenellated tower bay facing Ho Plaza (+X)
    addBox(wsh, 7.6, 16.5, 10.2, mats.stoneBuff, 6.5, 8.25, 0);
    addBox(wsh, 8.0, 0.45, 10.6, mats.stoneTrim, 6.5, 16.3, 0);
    for (let mz = -4.2; mz <= 4.2; mz += 2.1) {
      addBox(wsh, 0.9, 1.0, 1.1, mats.stoneTrim, 9.95, 17.0, mz);
    }

    // North & South projecting Collegiate Gothic gables with stone coping
    for (const gz of [-12.5, 12.5]) {
      addBox(wsh, 10.0, 11.5, 9.2, mats.stoneBuff, 5.5, 5.75, gz);
      const gRoof = makeGableRoof(9.8, 10.6, 4.8, mats.roofSlate);
      gRoof.rotation.y = Math.PI / 2;
      gRoof.position.set(5.5, 11.5, gz);
      wsh.add(gRoof);
      // Stone gable peak finial
      addCyl(wsh, 0.14, 0.24, 0.9, 6, mats.stoneTrim, 10.5, 16.6, gz);
    }

    // Street View-accurate Collegiate Gothic Mullioned Tracery Windows facing Ho Plaza (+X)
    const darkGlassMat = new THREE.MeshStandardMaterial({
      map: makeArchGlassTexture('#4d6882', '#1d2733', '#b8b0a0', 3, 4),
      roughness: 0.25,
      metalness: 0.35,
    });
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
    const wshArch = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.18, 6, 14, Math.PI), mats.limestone);
    wshArch.position.set(11.15, 2.85, 0);
    wshArch.rotation.y = Math.PI / 2;
    wsh.add(wshArch);
    for (const lz of [-2.25, 2.25]) {
      addBox(wsh, 0.24, 0.56, 0.24, mats.darkBronze, 11.26, 2.9, lz, false, false);
      addBox(wsh, 0.16, 0.34, 0.16, mats.lampGlow, 11.34, 2.9, lz, false, false);
    }
    // Recessed Collegiate Gothic double doors
    addBox(wsh, 0.45, 3.4, 3.5, mats.darkBronze, 10.95, 1.85, 0, false, false);
    addBox(wsh, 0.35, 2.9, 2.8, darkGlassMat, 11.12, 1.78, 0, false, false);
    addBox(wsh, 0.12, 3.0, 0.14, mats.stoneTrim, 11.24, 1.78, 0, false, false);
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

    // East-facing Collegiate Gothic stone terrace apron & balustrade grounded to Ho Plaza slope
    const terraceY = ctx.getHeight(x + 13.0, z) - y;
    addBox(wsh, 5.4, 2.2, 34.0, mats.stoneTrim, 13.2, terraceY - 1.05, 0);
    addBox(wsh, 0.55, 1.05, 9.5, mats.stoneTrim, 11.2, terraceY + 0.52, -9.0);
    addBox(wsh, 0.55, 1.05, 9.5, mats.stoneTrim, 11.2, terraceY + 0.52, 9.0);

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
    hoPlazaFlag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 2.6), mats.carnelian);
    hoPlazaFlag.position.set(18.5, flagY + 9.7, 5.85);
    wsh.add(hoPlazaFlag);

    // Ho Plaza forecourt benches & campus bike rack
    addCampusBench(wsh, mats.benchWood, mats.darkBronze, 16.5, ctx.getHeight(x + 16.5, z - 10.5) - y, -10.5, -Math.PI / 2);
    addCampusBench(wsh, mats.benchWood, mats.darkBronze, 16.5, ctx.getHeight(x + 16.5, z + 8.0) - y, 8.0, -Math.PI / 2);
    addBikeRack(wsh, mats.darkBronze, 15.2, ctx.getHeight(x + 15.2, z - 14.5) - y, -14.5, Math.PI / 2, 5);

    // PointLight #4: Ho Plaza & Willard Straight Hall warm entrance glow
    const hoLight = new THREE.PointLight(0xffd088, 2.0, 34, 1.6);
    hoLight.position.set(x + 15.0, y + 5.5, z + 2.0);
    group.add(hoLight);
    if (ctx.nightLights) ctx.nightLights.push(hoLight);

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

    // Red-brick High Victorian Gothic nave (east-west) & transept (north-south) with polychrome stone belt courses
    addBox(sage, 28.0, 10.5, 15.0, mats.brickRed, 0, 6.25, 0);
    addBox(sage, 28.4, 0.36, 15.4, mats.stoneTrim, 0, 1.4, 0);
    addBox(sage, 28.4, 0.32, 15.4, mats.stoneTrim, 0, 5.4, 0);
    addBox(sage, 28.5, 0.42, 15.5, mats.stoneTrim, 0, 11.35, 0);
    addBox(sage, 12.5, 10.5, 24.5, mats.brickRed, 1.5, 6.25, 0);
    addBox(sage, 12.9, 0.36, 24.9, mats.stoneTrim, 1.5, 1.4, 0);
    addBox(sage, 12.9, 0.32, 24.9, mats.stoneTrim, 1.5, 5.4, 0);
    addBox(sage, 13.0, 0.42, 25.0, mats.stoneTrim, 1.5, 11.35, 0);

    // Steep dark-slate pitched roofs
    const naveRoof = makeGableRoof(16.0, 29.0, 7.2, mats.roofSlate);
    naveRoof.rotation.y = Math.PI / 2;
    naveRoof.position.set(0, 11.5, 0);
    sage.add(naveRoof);

    const transeptRoof = makeGableRoof(13.5, 25.5, 6.8, mats.roofSlate);
    transeptRoof.position.set(1.5, 11.5, 0);
    sage.add(transeptRoof);

    // Buttresses & lancet stained-glass windows along the nave
    for (const bx of [-10.5, -5.5, 8.5, 12.0]) {
      addBox(sage, 0.9, 10.0, 1.2, mats.stoneTrim, bx, 5.8, 7.7);
      addBox(sage, 0.9, 10.0, 1.2, mats.stoneTrim, bx, 5.8, -7.7);
    }
    for (const wx of [-8.0, 10.2]) {
      addBox(sage, 1.85, 5.0, 0.2, mats.stoneTrim, wx, 6.5, 7.52, false, false);
      addBox(sage, 1.45, 4.5, 0.28, mats.stainedGlass, wx, 6.5, 7.58, false, false);
      addBox(sage, 1.85, 5.0, 0.2, mats.stoneTrim, wx, 6.5, -7.52, false, false);
      addBox(sage, 1.45, 4.5, 0.28, mats.stainedGlass, wx, 6.5, -7.58, false, false);
    }

    // Prominent west-facing stained-glass Rose Window with stone ring molding & flanking lancets
    const roseTex = makeRoseWindowTexture(ctx);
    const roseMat = new THREE.MeshStandardMaterial({
      map: roseTex || undefined,
      color: 0xffffff,
      emissive: 0xffaa66,
      emissiveMap: roseTex || undefined,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    nightEmissiveMats.push({ mat: roseMat, day: 0.45, night: 1.4 });
    const roseRing = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.22, 8, 24), mats.stoneTrim);
    roseRing.position.set(-14.08, 9.2, 0);
    roseRing.rotation.y = -Math.PI / 2;
    sage.add(roseRing);
    const roseMesh = new THREE.Mesh(new THREE.CircleGeometry(3.08, 24), roseMat);
    roseMesh.position.set(-14.15, 9.2, 0);
    roseMesh.rotation.y = -Math.PI / 2;
    sage.add(roseMesh);
    // West gable peak stone finial cross
    addCyl(sage, 0.08, 0.14, 1.5, 6, mats.stoneTrim, -14.2, 19.3, 0);
    addBox(sage, 0.14, 0.14, 0.85, mats.stoneTrim, -14.2, 19.65, 0, false, false);
    for (const lz of [-4.8, 4.8]) {
      addBox(sage, 0.24, 3.5, 1.25, mats.stoneTrim, -14.06, 4.6, lz, false, false);
      addBox(sage, 0.3, 3.1, 0.85, mats.stainedGlass, -14.1, 4.6, lz, false, false);
      const lArch = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.14, 6, 10, Math.PI), mats.stoneTrim);
      lArch.position.set(-14.12, 6.22, lz);
      lArch.rotation.y = -Math.PI / 2;
      sage.add(lArch);
    }

    // Victorian Gothic stone entrance porch with pitched slate gable cleanly below Rose Window, recessed double doors & iron lanterns
    addBox(sage, 2.8, 3.8, 5.2, mats.stoneTrim, -15.2, 2.35, 0);
    const sagePorchRoof = makeGableRoof(5.5, 3.1, 1.45, mats.roofSlate);
    sagePorchRoof.rotation.y = Math.PI / 2;
    sagePorchRoof.position.set(-15.2, 4.25, 0);
    sage.add(sagePorchRoof);
    addBox(sage, 0.38, 3.1, 2.8, mats.darkBronze, -16.52, 2.2, 0, false, false);
    addBox(sage, 0.14, 3.0, 0.14, mats.stoneTrim, -16.68, 2.2, 0, false, false);
    const sageDoorArch = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.16, 6, 12, Math.PI), mats.stoneTrim);
    sageDoorArch.position.set(-16.62, 3.1, 0);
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

    // Slender Gothic steeple rising from the crossing with belfry louvres & corner pinnacles
    addBox(sage, 4.6, 17.5, 4.6, mats.brickRed, -4.5, 9.5, -8.5);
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
  // ANIMATABLES (Clock hands, Chimes bells, Dragon Day, Hammocks, Flag, Night glow)
  // =========================================================================
  if (ctx.animatables) {
    ctx.animatables.push({
      update(t, dt, state) {
        const isNight = Boolean(state && state.isNight);
        const timeOfDay = state && typeof state.timeOfDay === 'number' ? state.timeOfDay : 12 + t * 0.02;
        const weather = state && state.weather ? String(state.weather).toLowerCase() : 'clear';
        const windBoost = weather.includes('wind') || weather.includes('storm') || weather.includes('snow') ? 2.1 : 1.0;

        // 1. McGraw Tower clock hands synced to timeOfDay
        const hours = timeOfDay % 12;
        const minutes = (timeOfDay * 60) % 60;
        const hourAngle = -(hours / 12) * Math.PI * 2;
        const minAngle = -(minutes / 60) * Math.PI * 2;
        for (const ch of mcgrawClockHands) {
          ch.hourPivot.rotation.z = hourAngle;
          ch.minPivot.rotation.z = minAngle;
        }

        // 2. Subtle swinging of hanging Cornell Chimes bells
        for (const b of chimesBells) {
          b.pivot.rotation.z = Math.sin(t * 2.2 + b.phase) * 0.14;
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

        // 5. Ho Plaza Carnelian flag wave
        if (hoPlazaFlag) {
          hoPlazaFlag.rotation.y = Math.sin(t * 3.8) * 0.22 * windBoost;
        }

        // 6. Night emissive glow boost
        for (const item of nightEmissiveMats) {
          const target = isNight ? item.night : item.day;
          item.mat.emissiveIntensity += (target - item.mat.emissiveIntensity) * Math.min(1, (dt || 0.016) * 4.0);
        }
      },
    });
  }

  ctx.scene.add(group);
  return { group, anchors };
}
