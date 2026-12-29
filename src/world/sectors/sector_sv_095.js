import * as THREE from 'three';

// Street View Point #095: Tower Road & Olin/Stimson/Day Hall Walkway Junction
// GPS: 42.447548, -76.483669 | Local: (x = 76.5, z = 50.4)

export const BUILDING_OVERRIDES = {
  'Stimson Hall': {
    wallColor: '#b5a488',
    trimColor: '#d6cab2',
    roofColor: '#484d55',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    stories: 4,
  },
};

function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function makeBrickTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9e533e';
    ctx.fillRect(0, 0, w, h);
    const rows = 16;
    const cols = 8;
    const rh = h / rows;
    const cw = w / cols;
    const shades = ['#a44f3a', '#8f4634', '#b05b44', '#984c38', '#7f3e2f'];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = shades[(r * 7 + c * 3 + 16) % shades.length];
        ctx.fillRect(c * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
      }
    }
    ctx.strokeStyle = 'rgba(70,58,50,0.45)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * rh);
      ctx.lineTo(w, r * rh);
      ctx.stroke();
    }
  }, 4, 4);
}

function makeDayHallFacadeTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    // Pale Art Deco Indiana limestone courses
    ctx.fillStyle = '#c5c1b5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(95,92,84,0.22)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Subtle vertical weathering near parapet
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.28);
    grad.addColorStop(0, 'rgba(92,88,78,0.28)');
    grad.addColorStop(1, 'rgba(92,88,78,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h * 0.28);

    // 4 stories x 5 recessed vertical window bays
    const cols = 5;
    const rows = 4;
    const cw = w / cols;
    const rh = (h * 0.86) / rows;
    const topPad = h * 0.10;
    for (let c = 0; c < cols; c++) {
      // Recessed vertical pilaster channel
      const bx = c * cw + cw * 0.24;
      const bw = cw * 0.52;
      ctx.fillStyle = '#b4b0a3';
      ctx.fillRect(bx, topPad, bw, h * 0.84);
      for (let r = 0; r < rows; r++) {
        const wy = topPad + r * rh + rh * 0.16;
        const wh = rh * 0.58;
        // Limestone sill & lintel
        ctx.fillStyle = '#d7d3c8';
        ctx.fillRect(bx - 2, wy - 4, bw + 4, 4);
        ctx.fillRect(bx - 2, wy + wh, bw + 4, 5);
        // Dark double-hung window glass
        ctx.fillStyle = '#2d353e';
        ctx.fillRect(bx + 3, wy, bw - 6, wh);
        // Upper pane slight sky reflection
        ctx.fillStyle = '#4f5d6b';
        ctx.fillRect(bx + 5, wy + 2, bw - 10, wh * 0.44);
        // Sash meeting rail
        ctx.fillStyle = '#8b887e';
        ctx.fillRect(bx + 3, wy + wh * 0.48, bw - 6, 3);
      }
    }
  }, 1, 1);
}

function makeBikeLaneMarkTexture() {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#e4be3f';
    ctx.lineWidth = 6;
    // Two wheels
    ctx.beginPath();
    ctx.arc(38, 86, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(92, 86, 18, 0, Math.PI * 2);
    ctx.stroke();
    // Frame
    ctx.beginPath();
    ctx.moveTo(38, 86);
    ctx.lineTo(62, 54);
    ctx.lineTo(86, 54);
    ctx.lineTo(66, 86);
    ctx.closePath();
    ctx.moveTo(86, 54);
    ctx.lineTo(92, 86);
    ctx.moveTo(80, 42);
    ctx.lineTo(94, 42);
    ctx.stroke();
  }, 1, 1);
}

function makeYellowSignTexture() {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e5b822';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 7;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#1b1b1b';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BIKE', w / 2, h * 0.38);
    ctx.fillText('PATH', w / 2, h * 0.68);
  }, 1, 1);
}

function addBox(parent, w, h, d, mat, x, y, z, ry = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

// Terrain-conforming ribbon strip between a polyline of [x, z] points
function addPathRibbon(parent, getHeight, pts, width, mat, yOff = 0.055) {
  const positions = [];
  const uvs = [];
  const indices = [];
  let accDist = 0;

  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    if (i > 0) accDist += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    let dx = 0;
    let dz = 0;
    if (i < pts.length - 1) {
      dx += pts[i + 1][0] - x;
      dz += pts[i + 1][1] - z;
    }
    if (i > 0) {
      dx += x - pts[i - 1][0];
      dz += z - pts[i - 1][1];
    }
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const hw = width * 0.5;
    const lx = x + nx * hw;
    const lz = z + nz * hw;
    const rx = x - nx * hw;
    const rz = z - nz * hw;
    const ly = getHeight(lx, lz) + yOff;
    const ry = getHeight(rx, rz) + yOff;

    positions.push(lx, ly, lz, rx, ry, rz);
    uvs.push(0, accDist / width, 1, accDist / width);

    if (i > 0) {
      const b = (i - 1) * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

function addTerrainPatch(parent, getHeight, corners, mat, yOff = 0.05, segU = 6, segV = 4) {
  // corners: 4 [x, z] points in quad order (p0, p1, p2, p3); subdivided to conform cleanly to terrain
  const [p0, p1, p2, p3] = corners;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const x = (1 - v) * ((1 - u) * p0[0] + u * p1[0]) + v * ((1 - u) * p3[0] + u * p2[0]);
      const z = (1 - v) * ((1 - u) * p0[1] + u * p1[1]) + v * ((1 - u) * p3[1] + u * p2[1]);
      positions.push(x, getHeight(x, z) + yOff, z);
      uvs.push(u, v);
    }
  }
  const row = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = a + row + 1;
      const d = a + row;
      indices.push(a, b, c, a, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addDeciduousTree(parent, getHeight, x, z, scale, mats, seed = 1) {
  const g = new THREE.Group();
  const y = getHeight(x, z);
  g.position.set(x, y, z);

  const trunkH = 3.2 * scale;
  const trunkR = 0.24 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(trunkR * 0.65, trunkR * 1.15, trunkH + 1.2, 7),
    mats.bark
  );
  trunk.position.y = (trunkH - 1.2) * 0.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Mulch ring at base
  const mulch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95 * scale, 1.05 * scale, 0.14, 10),
    mats.mulch
  );
  mulch.position.y = 0.03;
  mulch.receiveShadow = true;
  g.add(mulch);

  const leafMat = seed % 2 === 0 ? mats.leafMid : mats.leafDeep;
  const puffs = [
    [0, trunkH + 1.5 * scale, 0, 2.2 * scale],
    [1.2 * scale, trunkH + 1.0 * scale, 0.7 * scale, 1.65 * scale],
    [-1.1 * scale, trunkH + 1.1 * scale, -0.8 * scale, 1.7 * scale],
    [0.5 * scale, trunkH + 2.3 * scale, -0.7 * scale, 1.55 * scale],
    [-0.9 * scale, trunkH + 1.8 * scale, 0.9 * scale, 1.5 * scale],
  ];
  for (const [px, py, pz, r] of puffs) {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
    crown.position.set(px, py, pz);
    crown.scale.set(1.08, 0.86, 1.04);
    crown.castShadow = true;
    crown.receiveShadow = true;
    g.add(crown);
  }
  parent.add(g);
}

function addWhitePine(parent, getHeight, x, z, scale, mats) {
  // Distinctive tall ragged Eastern White Pine at Olin SE corner (sv_000, sv_300)
  const g = new THREE.Group();
  const y = getHeight(x, z);
  g.position.set(x, y, z);

  const trunkH = 15.4 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.42 * scale, trunkH + 1.5, 8),
    mats.pineBark
  );
  trunk.position.y = (trunkH - 1.5) * 0.5;
  trunk.castShadow = true;
  g.add(trunk);

  const tiers = [
    [4.6, 2.3, 0.4, 0.2],
    [6.6, 2.6, -0.5, 0.3],
    [8.6, 2.4, 0.5, -0.3],
    [10.5, 2.1, -0.3, -0.2],
    [12.3, 1.7, 0.2, 0.2],
    [13.9, 1.25, 0.0, 0.0],
    [14.7, 0.9, 0.0, 0.0],
  ];
  for (const [ty, r, ox, oz] of tiers) {
    const bough = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mats.pineNeedle);
    bough.position.set(ox * scale, ty * scale, oz * scale);
    bough.scale.set(1.25, 0.46, 1.15);
    bough.castShadow = true;
    bough.receiveShadow = true;
    g.add(bough);
  }
  parent.add(g);
}

function addOrnamentalTree(parent, getHeight, x, z, scale, mats) {
  // Multi-stem spreading crabapple/serviceberry along Olin south lawn & SW island
  const g = new THREE.Group();
  const y = getHeight(x, z);
  g.position.set(x, y, z);

  for (const [ax, az, rotX, rotZ] of [
    [-0.12, 0.05, 0.14, 0.18],
    [0.14, -0.06, -0.12, -0.16],
    [0.02, 0.12, 0.16, -0.08],
  ]) {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06 * scale, 0.11 * scale, 2.6 * scale, 6),
      mats.bark
    );
    stem.position.set(ax * scale, 0.8 * scale, az * scale);
    stem.rotation.set(rotX, 0, rotZ);
    stem.castShadow = true;
    g.add(stem);
  }
  const blobs = [
    [0, 2.6 * scale, 0, 1.85 * scale],
    [1.1 * scale, 2.3 * scale, 0.4 * scale, 1.35 * scale],
    [-1.0 * scale, 2.35 * scale, -0.5 * scale, 1.4 * scale],
  ];
  for (const [bx, by, bz, r] of blobs) {
    const c = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mats.leafLight);
    c.position.set(bx, by, bz);
    c.scale.set(1.22, 0.65, 1.15);
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  }
  parent.add(g);
}

function addHedgeRun(parent, getHeight, pts, width, height, mat) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(segLen / 1.4));
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const y = getHeight(x, z);
      const ang = Math.atan2(x1 - x0, z1 - z0);
      addBox(parent, width, height + 0.8, segLen / steps + 0.25, mat, x, y + height * 0.5 - 0.4, z, ang);
    }
  }
}

const SV095_RIBBONS = [
  { w: 5, yOff: 0.28, pts: [[74.12, 53], [76.51, 50.35], [143.11, 46.32]] },
  { w: 2.4, yOff: 0.2, pts: [[72.68, 2.17], [74.12, 53]] },
  { w: 2.4, yOff: 0.2, pts: [[34.03, 54.34], [74.12, 53]] },
  { w: 2.4, yOff: 0.2, pts: [[74.84, 74.37], [74.17, 59.83], [74.12, 53]] },
  { w: 2.4, yOff: 0.2, pts: [[55.15, 86.86], [65.02, 68.02], [74.12, 53]] },
  { w: 2.4, yOff: 0.2, pts: [[74.17, 59.83], [143.67, 57.04]] },
];

function makeSurfaceSampler(getHeight, ribbons) {
  return function sampleSurface(x, z) {
    let best = getHeight(x, z);
    // Tower Road south parking bay patch (+0.048)
    if (x >= 82.0 && x <= 112.0 && z >= 49.5 && z <= 58.2) {
      best = Math.max(best, getHeight(x, z) + 0.048);
    }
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

function seatFourWheelGroup(car, x, z, yaw, halfTrack, halfWB, sampleSurface, tyreBottomY = 0) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const wPt = (lx, lz) => {
    const wx = x + lx * c + lz * s;
    const wz = z - lx * s + lz * c;
    return [wx, sampleSurface(wx, wz), wz];
  };
  const fl = wPt(-halfTrack, halfWB);
  const fr = wPt(halfTrack, halfWB);
  const rl = wPt(-halfTrack, -halfWB);
  const rr = wPt(halfTrack, -halfWB);

  const zAxis = new THREE.Vector3(
    (fl[0] + fr[0] - rl[0] - rr[0]) * 0.5,
    (fl[1] + fr[1] - rl[1] - rr[1]) * 0.5,
    (fl[2] + fr[2] - rl[2] - rr[2]) * 0.5
  ).normalize();
  const xRaw = new THREE.Vector3(
    (fr[0] + rr[0] - fl[0] - rl[0]) * 0.5,
    (fr[1] + rr[1] - fl[1] - rl[1]) * 0.5,
    (fr[2] + rr[2] - fl[2] - rl[2]) * 0.5
  ).normalize();
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xRaw).normalize();
  if (yAxis.y < 0) yAxis.negate();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();

  const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  car.quaternion.setFromRotationMatrix(basis);

  const locals = [
    new THREE.Vector3(-halfTrack, tyreBottomY, halfWB),
    new THREE.Vector3(halfTrack, tyreBottomY, halfWB),
    new THREE.Vector3(-halfTrack, tyreBottomY, -halfWB),
    new THREE.Vector3(halfTrack, tyreBottomY, -halfWB),
  ];
  const surfs = [fl[1], fr[1], rl[1], rr[1]];
  let ySum = 0;
  for (let i = 0; i < 4; i++) {
    locals[i].applyQuaternion(car.quaternion);
    ySum += surfs[i] - locals[i].y;
  }
  car.position.set(x, ySum * 0.25, z);
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const sampleSurface = makeSurfaceSampler(getHeight, SV095_RIBBONS);
  const group = new THREE.Group();
  group.name = 'sector_sv_095';

  const brickTex = makeBrickTexture();
  const dayFacadeTex = makeDayHallFacadeTexture();
  const bikeMarkTex = makeBikeLaneMarkTexture();
  const yellowSignTex = makeYellowSignTexture();

  const mats = {
    asphalt: new THREE.MeshStandardMaterial({ color: 0x52565c, roughness: 0.92, metalness: 0.04, side: THREE.DoubleSide }),
    asphaltDark: new THREE.MeshStandardMaterial({ color: 0x43474d, roughness: 0.94, metalness: 0.04, side: THREE.DoubleSide }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xbebcb4, roughness: 0.88, metalness: 0.05, side: THREE.DoubleSide }),
    yellowLine: new THREE.MeshStandardMaterial({
      color: 0xe1b832,
      roughness: 0.78,
      metalness: 0.05,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    brick: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.86, metalness: 0.04, side: THREE.DoubleSide }),
    limestone: new THREE.MeshStandardMaterial({ color: 0xc8c3b7, roughness: 0.86, metalness: 0.05 }),
    limestoneDark: new THREE.MeshStandardMaterial({ color: 0x9b968a, roughness: 0.90, metalness: 0.04 }),
    limestoneTrim: new THREE.MeshStandardMaterial({ color: 0xdad5ca, roughness: 0.82, metalness: 0.05 }),
    dayFacade: new THREE.MeshStandardMaterial({ map: dayFacadeTex, roughness: 0.84, metalness: 0.06 }),
    stimsonBase: new THREE.MeshStandardMaterial({ color: 0xa29379, roughness: 0.90, metalness: 0.04 }),
    stimsonTrim: new THREE.MeshStandardMaterial({ color: 0xd2c4aa, roughness: 0.82, metalness: 0.05 }),
    darkGlass: new THREE.MeshStandardMaterial({ color: 0x1a2c38, roughness: 0.16, metalness: 0.28 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x3b332d, roughness: 0.45, metalness: 0.65 }),
    ironBlack: new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.42, metalness: 0.72 }),
    hydrantBody: new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.48, metalness: 0.60 }),
    hydrantCap: new THREE.MeshStandardMaterial({ color: 0xebeef2, roughness: 0.35, metalness: 0.20 }),
    woodBench: new THREE.MeshStandardMaterial({ color: 0x6f4a2d, roughness: 0.80, metalness: 0.05 }),
    binBrown: new THREE.MeshStandardMaterial({ color: 0x7c5f43, roughness: 0.82, metalness: 0.08 }),
    binLid: new THREE.MeshStandardMaterial({ color: 0x3d3935, roughness: 0.65, metalness: 0.35 }),
    yellowBox: new THREE.MeshStandardMaterial({ color: 0xe9be28, roughness: 0.40, metalness: 0.20 }),
    blueBeacon: new THREE.MeshStandardMaterial({
      color: 0x3d4dff,
      emissive: 0x2f44ff,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffd28a,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
    blueHalo: new THREE.MeshBasicMaterial({
      color: 0x4a6bff,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    warmHalo: new THREE.MeshBasicMaterial({
      color: 0xffd28a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    bark: new THREE.MeshStandardMaterial({ color: 0x4f3d2f, roughness: 0.94 }),
    pineBark: new THREE.MeshStandardMaterial({ color: 0x5c3e2e, roughness: 0.95 }),
    mulch: new THREE.MeshStandardMaterial({ color: 0x3f2d21, roughness: 0.96 }),
    leafDeep: new THREE.MeshStandardMaterial({ color: 0x2f5a29, roughness: 0.86 }),
    leafMid: new THREE.MeshStandardMaterial({ color: 0x3c6f30, roughness: 0.85 }),
    leafLight: new THREE.MeshStandardMaterial({ color: 0x4d7e36, roughness: 0.84 }),
    pineNeedle: new THREE.MeshStandardMaterial({ color: 0x2a4b29, roughness: 0.88 }),
    hedge: new THREE.MeshStandardMaterial({ color: 0x295224, roughness: 0.90 }),
    ivy: new THREE.MeshStandardMaterial({ color: 0x24491f, roughness: 0.92 }),
    carSilver: new THREE.MeshStandardMaterial({ color: 0xb9c0c7, roughness: 0.32, metalness: 0.42 }),
    carDark: new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.34, metalness: 0.38 }),
    cartWhite: new THREE.MeshStandardMaterial({ color: 0xeceee8, roughness: 0.34, metalness: 0.25 }),
    cartRed: new THREE.MeshStandardMaterial({ color: 0x8f1d22, roughness: 0.36, metalness: 0.28 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.9, metalness: 0.05 }),
    signWhite: new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.55 }),
    signYellow: new THREE.MeshStandardMaterial({ map: yellowSignTex, roughness: 0.50 }),
    bikeMark: new THREE.MeshStandardMaterial({
      map: bikeMarkTex,
      transparent: true,
      roughness: 0.8,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  };

  // =========================================================================
  // 1. TOWER ROAD JUNCTION, WALKWAYS, PARKING BAY & RED-BRICK PAVER APRON
  // =========================================================================
  // Smooth central asphalt junction at (74.1, 53.0) bridging the blunt Tower Rd end
  addTerrainPatch(group, getHeight, [
    [68.5, 48.0], [83.5, 47.0], [83.5, 59.0], [68.5, 59.5],
  ], mats.asphalt, 0.045);

  // Tower Road south angled parking bay (x = 82..112, z = 51.5..57.5) — OSM paths draw the 5 walkways
  addTerrainPatch(group, getHeight, [
    [82.0, 51.0], [112.0, 49.5], [112.0, 57.4], [82.0, 58.2],
  ], mats.asphaltDark, 0.048, 8, 4);

  // Double yellow curb/turnaround edge lines on west side of parking bay (sv_000, sv_060, sv_120)
  addPathRibbon(group, sampleSurface, [[79.2, 46.8], [82.2, 52.8], [89.0, 53.4]], 0.14, mats.yellowLine, 0.02);
  addPathRibbon(group, sampleSurface, [[79.5, 46.6], [82.5, 52.5], [89.0, 53.1]], 0.14, mats.yellowLine, 0.02);

  // Concrete curb separating parking bay from brick apron & south sidewalk
  addPathRibbon(group, sampleSurface, [[81.8, 58.1], [96.0, 57.6], [112.5, 57.1]], 0.32, mats.concrete, 0.11);
  // Concrete curb around Stimson SW hedge bed
  addPathRibbon(group, sampleSurface, [[78.5, 46.4], [85.0, 46.2], [92.0, 45.2]], 0.28, mats.concrete, 0.10);

  // Iconic red-brick paver border along south side of Tower Rd & NW Day Hall bench patio (sv_060, sv_120, sv_180)
  addPathRibbon(group, sampleSurface, [[76.5, 59.3], [94.0, 58.7], [113.0, 58.2]], 2.1, mats.brick, 0.025);
  // Brick bench plaza at Day Hall NW corner
  addTerrainPatch(group, getHeight, [
    [76.2, 58.6], [83.6, 58.4], [83.6, 68.2], [76.2, 68.2],
  ], mats.brick, 0.058, 3, 4);

  // Cast-iron manhole cover in junction lifted onto real road/path surface (sv_000)
  const mhY = sampleSurface(74.8, 51.3);
  const manhole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.03, 14), mats.ironBlack);
  manhole.position.set(74.8, mhY + 0.01, 51.3);
  group.add(manhole);

  // Painted yellow bike path markings lifted onto real OSM path surface (sv_000, sv_240, sv_300)
  for (const [bx, bz, rot] of [
    [73.7, 45.8, 0.02],
    [66.2, 53.3, Math.PI / 2],
  ]) {
    const by = sampleSurface(bx, bz) + 0.025;
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), mats.bikeMark);
    mark.rotation.x = -Math.PI / 2;
    mark.rotation.z = rot;
    mark.position.set(bx, by, bz);
    group.add(mark);
  }

  // =========================================================================
  // 2. DAY HALL (1947 Art Deco Indiana Limestone, missing in base sim!)
  //    Main 4-story block: x = 84.5..114.5, z = 63.8..81.8 (within ~40m)
  //    Lower 3-story SW wing: x = 85.5..110.5, z = 81.8..93.5 (clear of Sage Chapel at z>=102)
  // =========================================================================
  {
    const dayGroup = new THREE.Group();
    dayGroup.name = 'DayHall_SV095';
    const baseMinY = Math.min(
      getHeight(84.5, 63.8),
      getHeight(114.5, 63.8),
      getHeight(84.5, 93.5),
      getHeight(110.5, 93.5)
    );
    const groundRefY = getHeight(96.0, 72.0);
    const sinkY = baseMinY - 2.6;

    // Main 4-story block (w=30, d=18, top at groundRefY + 15.8m)
    const mainTopY = groundRefY + 15.8;
    const mainH = mainTopY - sinkY;
    const mainCY = sinkY + mainH * 0.5;
    addBox(dayGroup, 30.0, mainH, 18.0, mats.dayFacade, 99.5, mainCY, 72.8);

    // Rusticated limestone ground-floor plinth band wrapping N & W facades
    const plinthH = (groundRefY + 1.4) - sinkY;
    addBox(dayGroup, 30.5, plinthH, 18.5, mats.limestoneDark, 99.5, sinkY + plinthH * 0.5, 72.8);

    // Art Deco stepped parapet crown & limestone roof coping
    addBox(dayGroup, 30.6, 0.75, 18.6, mats.limestoneTrim, 99.5, mainTopY + 0.35, 72.8);
    addBox(dayGroup, 26.0, 0.95, 14.5, mats.limestone, 99.5, mainTopY + 1.15, 72.8);
    // Flat dark roof slab
    addBox(dayGroup, 29.4, 0.25, 17.4, mats.asphaltDark, 99.5, mainTopY + 0.55, 72.8);

    // Projecting vertical Art Deco limestone pilasters along North (z=63.8) and West (x=84.5) facades
    for (let px = 85.2; px <= 113.8; px += 4.75) {
      addBox(dayGroup, 0.85, mainH - 0.6, 0.55, mats.limestone, px, mainCY, 63.65);
    }
    for (let pz = 64.4; pz <= 81.2; pz += 4.2) {
      addBox(dayGroup, 0.55, mainH - 0.6, 0.85, mats.limestone, 84.35, mainCY, pz);
    }

    // West recessed entrance portal with stone frame, dark doors & carved circular medallions (sv_120, sv_180)
    const entY = getHeight(84.2, 72.6);
    addBox(dayGroup, 1.1, 4.4, 3.8, mats.limestoneTrim, 84.25, entY + 2.1, 72.6);
    addBox(dayGroup, 0.4, 3.4, 2.5, mats.darkGlass, 84.08, entY + 1.7, 72.6);
    addBox(dayGroup, 0.9, 0.35, 4.1, mats.limestoneTrim, 84.0, entY + 4.25, 72.6);
    // Entry steps & bronze handrail
    addBox(dayGroup, 1.5, 0.45, 3.6, mats.concrete, 83.4, entY + 0.15, 72.6);
    for (const rz of [71.1, 74.1]) {
      addBox(dayGroup, 1.3, 0.08, 0.08, mats.bronze, 83.4, entY + 1.05, rz);
      addBox(dayGroup, 0.07, 0.95, 0.07, mats.bronze, 82.8, entY + 0.58, rz);
    }
    // Two carved circular limestone medallions flanking the west portal
    for (const mz of [70.2, 75.0]) {
      const med = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 14), mats.limestoneTrim);
      med.rotation.z = Math.PI / 2;
      med.position.set(84.22, entY + 3.6, mz);
      dayGroup.add(med);
    }

    // Lower 3-story South-West Wing (x = 85.5..110.5, z = 81.8..93.5)
    const wingTopY = groundRefY + 12.2;
    const wingH = wingTopY - sinkY;
    const wingCY = sinkY + wingH * 0.5;
    addBox(dayGroup, 25.0, wingH, 11.8, mats.dayFacade, 98.0, wingCY, 87.6);
    addBox(dayGroup, 25.5, 0.65, 12.3, mats.limestoneTrim, 98.0, wingTopY + 0.3, 87.6);
    for (let pz = 83.2; pz <= 92.5; pz += 3.1) {
      addBox(dayGroup, 0.48, wingH - 0.5, 0.72, mats.limestone, 85.35, wingCY, pz);
    }

    // Low Indiana limestone retaining wall along Day Hall north sidewalk (x = 95..114, z = 61.9)
    for (let rx = 95.5; rx <= 113.5; rx += 3.0) {
      const ry = getHeight(rx, 61.9);
      addBox(dayGroup, 3.05, 1.6, 0.52, mats.limestone, rx, ry + 0.15, 61.9);
      addBox(dayGroup, 3.12, 0.16, 0.64, mats.limestoneTrim, rx, ry + 0.98, 61.9);
    }

    group.add(dayGroup);
  }

  // =========================================================================
  // 3. STIMSON HALL ARCHITECTURAL MASSING DETAILS (x=[74.9, 130.2], z=[11.0, 41.3])
  //    Beaux-Arts rusticated ground-floor base, belt course, dentiled cornice & west portico
  // =========================================================================
  {
    const stimGroup = new THREE.Group();
    stimGroup.name = 'StimsonHall_Details_SV095';
    const swY = getHeight(75.6, 41.3);
    const seY = getHeight(91.2, 40.9);
    const baseY = Math.min(swY, seY) - 2.0;

    // Low rusticated stone foundation water-table (preserves 1st-floor windows) & 2nd-floor belt course on SW corner
    const plinthTop = swY + 1.35;
    const plinthH = plinthTop - baseY;
    addBox(stimGroup, 16.8, plinthH, 0.45, mats.stimsonBase, 83.2, baseY + plinthH * 0.5, 41.35);
    addBox(stimGroup, 17.1, 0.38, 0.68, mats.stimsonTrim, 83.2, swY + 4.95, 41.42);
    // West facade low rusticated foundation & 2nd-floor belt course (z=16..41.3, x=74.8)
    addBox(stimGroup, 0.45, plinthH, 25.4, mats.stimsonBase, 74.85, baseY + plinthH * 0.5, 28.6);
    addBox(stimGroup, 0.68, 0.38, 25.8, mats.stimsonTrim, 74.78, swY + 4.95, 28.6);

    // Prominent projecting Beaux-Arts cornice & attic parapet along SW corner
    const corniceY = swY + 13.6;
    addBox(stimGroup, 17.4, 0.75, 1.05, mats.stimsonTrim, 83.2, corniceY, 41.55);
    addBox(stimGroup, 1.05, 0.75, 26.0, mats.stimsonTrim, 74.65, corniceY, 28.6);

    // West entrance stone portico balcony & steps facing Olin-Stimson walkway (x=74.2, z=30.5) (sv_000, sv_060)
    const entY = getHeight(74.2, 30.5);
    addBox(stimGroup, 1.8, 0.55, 5.2, mats.stimsonTrim, 74.0, entY + 3.85, 30.5);
    addBox(stimGroup, 1.85, 0.85, 5.3, mats.stimsonBase, 74.0, entY + 4.55, 30.5);
    // Stone entry piers & steps
    for (const pz of [28.3, 32.7]) {
      addBox(stimGroup, 1.4, 4.4, 0.65, mats.stimsonBase, 74.1, entY + 1.6, pz);
    }
    addBox(stimGroup, 1.6, 0.6, 4.0, mats.concrete, 73.9, entY + 0.1, 30.5);
    // Small wooden bench by Stimson west steps (sv_000, sv_060)
    const sbY = getHeight(75.0, 35.8);
    addBox(stimGroup, 0.65, 0.12, 1.9, mats.woodBench, 75.0, sbY + 0.46, 35.8);
    addBox(stimGroup, 0.55, 0.46, 0.14, mats.ironBlack, 75.0, sbY + 0.23, 35.1);
    addBox(stimGroup, 0.55, 0.46, 0.14, mats.ironBlack, 75.0, sbY + 0.23, 36.5);

    group.add(stimGroup);
  }

  // =========================================================================
  // 4. STREET FURNITURE, LAMPS, BLUE LIGHT PHONE, HYDRANT, BENCHES & SIGNAGE
  // =========================================================================
  // 4a. Cornell Blue Light Emergency Phone + arched dark-bronze gooseneck lamp at Stimson SW corner (78.6, 45.2)
  {
    const x = 78.6;
    const z = 45.2;
    const y = getHeight(x, z);
    const pole = new THREE.Group();
    pole.position.set(x, y, z);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.8, 8), mats.bronze);
    post.position.y = 2.4;
    post.castShadow = true;
    pole.add(post);
    // Curved gooseneck top arm
    addBox(pole, 1.15, 0.11, 0.11, mats.bronze, 0.52, 5.25, 0);
    addBox(pole, 0.11, 0.45, 0.11, mats.bronze, 1.05, 5.05, 0);
    // Glowing blue/violet emergency beacon dome
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), mats.blueBeacon);
    beacon.position.set(1.05, 4.72, 0);
    pole.add(beacon);
    // Yellow emergency call box on lower pole
    addBox(pole, 0.28, 0.48, 0.22, mats.yellowBox, -0.14, 1.45, 0.08);

    const beaconHalo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), mats.blueHalo);
    beaconHalo.position.set(1.05, 4.72, 0);
    beaconHalo.castShadow = false;
    beaconHalo.receiveShadow = false;
    pole.add(beaconHalo);
    group.add(pole);
  }

  // 4b. Classic black fluted Cornell streetlamp on SW triangular lawn island (65.5, 57.5) (sv_240, sv_300)
  {
    const x = 65.5;
    const z = 57.5;
    const y = getHeight(x, z);
    const lamp = new THREE.Group();
    lamp.position.set(x, y, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.9, 10), mats.ironBlack);
    base.position.y = 0.25;
    lamp.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 3.8, 10), mats.ironBlack);
    shaft.position.y = 2.4;
    shaft.castShadow = true;
    lamp.add(shaft);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.55, 6), mats.lampGlow);
    lantern.position.y = 4.55;
    lamp.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 6), mats.ironBlack);
    cap.position.y = 4.95;
    lamp.add(cap);

    const lampHalo = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), mats.warmHalo);
    lampHalo.position.set(0, 4.55, 0);
    lampHalo.castShadow = false;
    lampHalo.receiveShadow = false;
    lamp.add(lampHalo);
    group.add(lamp);
  }

  // 4c. Dark-gray fire hydrant with white dome cap at Tower Rd south parking curb (84.8, 55.2) (sv_060, sv_120)
  {
    const x = 84.8;
    const z = 55.2;
    const y = getHeight(x, z);
    const hyd = new THREE.Group();
    hyd.position.set(x, y, z);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.85, 10), mats.hydrantBody);
    body.position.y = 0.35;
    body.castShadow = true;
    hyd.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mats.hydrantCap);
    dome.position.y = 0.78;
    hyd.add(dome);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.10, 6), mats.hydrantCap);
    nut.position.y = 0.93;
    hyd.add(nut);
    // Side nozzles
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.38, 8), mats.hydrantBody);
    noz.rotation.z = Math.PI / 2;
    noz.position.y = 0.58;
    hyd.add(noz);
    group.add(hyd);
  }

  // 4d. Long wooden slatted campus bench & double brown-wood Cornell trash/recycling bins at Day Hall NW brick patio
  {
    const bx = 79.8;
    const bz = 64.2;
    const by = getHeight(bx, bz);
    const bench = new THREE.Group();
    bench.position.set(bx, by, bz);
    bench.rotation.y = 0.06;
    // Long 3.4m wooden slat seat (backless campus bench seen in sv_120 & sv_180)
    addBox(bench, 0.62, 0.10, 3.4, mats.woodBench, 0, 0.48, 0);
    for (const lz of [-1.35, 0, 1.35]) {
      addBox(bench, 0.54, 0.56, 0.14, mats.ironBlack, 0, 0.22, lz);
    }
    group.add(bench);

    // Pair of brown-wood Cornell trash & recycling stations right beside bench (sv_120, sv_180)
    for (const [tx, tz] of [[80.6, 67.5], [80.6, 68.45]]) {
      const ty = getHeight(tx, tz);
      addBox(group, 0.72, 1.05, 0.72, mats.binBrown, tx, ty + 0.48, tz);
      addBox(group, 0.78, 0.12, 0.78, mats.binLid, tx, ty + 1.04, tz);
    }
  }

  // 4e. Signage: Yellow bike/path caution sign on Olin SE lawn (65.8, 49.0) & parking signs along Day Hall
  {
    const sx = 65.8;
    const sz = 49.0;
    const sy = getHeight(sx, sz);
    addBox(group, 0.09, 2.2, 0.09, mats.bark, sx, sy + 0.85, sz);
    addBox(group, 0.42, 0.42, 0.05, mats.signYellow, sx, sy + 1.65, sz + 0.05, 0.35);

    for (const [px, pz] of [[87.2, 61.1], [98.5, 60.8]]) {
      const py = getHeight(px, pz);
      addBox(group, 0.06, 2.4, 0.06, mats.ironBlack, px, py + 1.0, pz);
      addBox(group, 0.38, 0.52, 0.04, mats.signWhite, px, py + 1.95, pz, 0.08);
    }
  }

  // =========================================================================
  // 5. PARKED VEHICLES IN TOWER ROAD SOUTH PARKING BAY & MOTORCYCLES (sv_060, sv_120)
  // =========================================================================
  // 5a. Compact white & Cornell-red electric campus utility cart (GEM style) at (88.5, 53.6)
  {
    const cx = 88.5;
    const cz = 53.6;
    const cart = new THREE.Group();

    addBox(cart, 1.35, 0.55, 2.35, mats.cartWhite, 0, 0.48, 0);
    addBox(cart, 1.38, 0.24, 1.15, mats.cartRed, 0, 0.52, -0.55);
    addBox(cart, 1.25, 0.78, 1.15, mats.darkGlass, 0, 1.08, -0.15);
    addBox(cart, 1.32, 0.10, 1.45, mats.cartWhite, 0, 1.50, -0.10);
    // White rear utility cargo box
    addBox(cart, 1.15, 0.58, 0.78, mats.cartWhite, 0, 0.86, 0.78);
    for (const [wx, wz] of [[-0.65, -0.78], [0.65, -0.78], [-0.65, 0.78], [0.65, 0.78]]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10), mats.rubber);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(wx, 0.24, wz);
      cart.add(wh);
    }
    seatFourWheelGroup(cart, cx, cz, -0.55, 0.65, 0.78, sampleSurface, 0);
    group.add(cart);
  }

  // 5b. Silver minivan (95.5, 55.0) & dark parked sedan (101.2, 54.5) in angled south parking bay
  function addParkedVehicle(x, z, rotY, bodyMat, isVan) {
    const v = new THREE.Group();
    const len = isVan ? 4.75 : 4.35;
    const cabH = isVan ? 0.82 : 0.62;
    const cabLen = isVan ? 3.05 : 2.15;
    addBox(v, 1.88, 0.72, len, bodyMat, 0, 0.68, 0);
    addBox(v, 1.66, cabH, cabLen, mats.darkGlass, 0, 1.04 + cabH * 0.4, isVan ? 0.25 : 0.15);
    addBox(v, 1.62, 0.10, cabLen - 0.15, bodyMat, 0, 1.04 + cabH * 0.82, isVan ? 0.25 : 0.15);
    for (const [wx, wz] of [[-0.92, -1.45], [0.92, -1.45], [-0.92, 1.45], [0.92, 1.45]]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12), mats.rubber);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(wx, 0.34, wz);
      v.add(wh);
    }
    seatFourWheelGroup(v, x, z, rotY, 0.92, 1.45, sampleSurface, 0);
    group.add(v);
  }
  addParkedVehicle(95.5, 55.0, 1.52, mats.carSilver, true);
  addParkedVehicle(101.2, 54.5, 1.48, mats.carDark, false);

  // 5c. Two parked motorcycles tucked under oak trees by Stimson south lawn (pitch-fitted + 8 deg side-stand lean)
  for (const [mx, mz, mrot] of [[86.5, 43.2, 0.4], [88.8, 43.0, -0.3]]) {
    const bike = new THREE.Group();
    const s = Math.sin(mrot);
    const c = Math.cos(mrot);
    const yFront = sampleSurface(mx + s * 0.62, mz + c * 0.62);
    const yRear = sampleSurface(mx - s * 0.62, mz - c * 0.62);
    bike.position.set(mx, (yFront + yRear) * 0.5, mz);
    bike.rotation.order = 'YXZ';
    bike.rotation.y = mrot;
    bike.rotation.x = -Math.atan2(yFront - yRear, 1.24);
    bike.rotation.z = (8 * Math.PI) / 180;
    addBox(bike, 0.42, 0.55, 1.65, mats.ironBlack, 0, 0.62, 0);
    addBox(bike, 0.38, 0.28, 0.55, mats.carSilver, 0, 0.88, -0.15);
    for (const wz of [-0.62, 0.62]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 10), mats.rubber);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(0, 0.28, wz);
      bike.add(wh);
    }
    // Side stand supporting the 8-degree lean
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6), mats.ironBlack);
    stand.position.set(-0.14, 0.17, -0.05);
    stand.rotation.z = -0.58;
    bike.add(stand);
    group.add(bike);
  }

  // =========================================================================
  // 6. SIGNATURE TREES, HEDGES & CLIMBING IVY (all terrain-anchored)
  // =========================================================================
  // 6a. Tall ragged Eastern White Pine at Olin SE corner (68.8, 44.5) (sv_000, sv_300)
  addWhitePine(group, getHeight, 68.8, 44.5, 1.0, mats);

  // 6b. Row of spreading multi-stem ornamental trees & shrubs along Olin south edge (sv_000, sv_300)
  for (const [tx, tz, sc] of [
    [43.0, 49.0, 0.95],
    [49.5, 48.8, 1.0],
    [56.0, 48.5, 1.05],
    [62.2, 48.2, 0.92],
  ]) {
    addOrnamentalTree(group, getHeight, tx, tz, sc, mats);
  }
  addHedgeRun(group, getHeight, [[45.0, 46.2], [58.0, 45.8], [67.2, 45.4]], 1.8, 1.25, mats.hedge);

  // 6c. Stimson SW curved boxwood hedge bed + lush corner bush + two huge mature oak/elm trees (sv_000, sv_060)
  addHedgeRun(group, getHeight, [[75.4, 42.2], [79.5, 45.2], [87.5, 44.6]], 1.7, 0.85, mats.hedge);
  // Lush tall corner shrub behind Stimson SW hedge
  for (const [bx, bz, r] of [[80.0, 43.2, 1.9], [82.6, 42.8, 2.05], [77.8, 42.6, 1.45]]) {
    const by = getHeight(bx, bz);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mats.leafDeep);
    bush.position.set(bx, by + r * 0.62, bz);
    bush.scale.set(1.15, 0.92, 1.05);
    bush.castShadow = true;
    group.add(bush);
  }
  // Two mature spreading oak/elm canopy trees overhanging Tower Road
  addDeciduousTree(group, getHeight, 89.8, 44.2, 1.85, mats, 1);
  addDeciduousTree(group, getHeight, 100.5, 43.2, 1.65, mats, 2);

  // 6d. Day Hall NW foundation hedges, climbing ivy & north row of upright street trees (sv_060, sv_120, sv_180)
  addHedgeRun(group, getHeight, [[82.8, 62.6], [96.0, 62.3], [113.5, 62.0]], 1.5, 0.85, mats.hedge);
  addHedgeRun(group, getHeight, [[82.8, 62.6], [83.2, 68.5]], 1.4, 0.95, mats.hedge);
  // Lush foundation shrub & climbing ivy hugging Day Hall NW corner (sv_120, sv_180)
  for (const [ix, iyOff, iz, r] of [
    [83.6, 1.8, 65.2, 1.85],
    [83.9, 3.8, 66.2, 1.55],
    [84.1, 5.8, 66.8, 1.35],
    [83.8, 1.6, 68.0, 1.45],
    [84.5, 2.2, 77.5, 1.65],
    [84.6, 2.0, 81.2, 1.55],
  ]) {
    const iy = getHeight(ix, iz);
    const ivyClump = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mats.ivy);
    ivyClump.position.set(ix, iy + iyOff, iz);
    ivyClump.scale.set(0.75, 1.15, 1.1);
    ivyClump.castShadow = true;
    group.add(ivyClump);
  }
  // Row of 3 young upright deciduous trees along Day Hall north retaining wall
  for (const [tx, tz, sc] of [[97.8, 62.5, 1.05], [104.5, 62.3, 1.12], [111.2, 62.1, 1.0]]) {
    addDeciduousTree(group, getHeight, tx, tz, sc, mats, Math.round(tx));
  }

  // 6e. South triangular lawn island deciduous trees between the two southbound walkways (sv_180, sv_240)
  addDeciduousTree(group, getHeight, 69.5, 69.5, 1.45, mats, 2);
  addDeciduousTree(group, getHeight, 66.5, 81.2, 1.30, mats, 1);

  // 6f. SW triangular lawn island ornamental trees behind the black Cornell streetlamp (sv_240, sv_300)
  for (const [tx, tz, sc] of [
    [59.5, 61.5, 0.95],
    [54.5, 62.8, 1.10],
    [62.0, 64.8, 0.90],
  ]) {
    addOrnamentalTree(group, getHeight, tx, tz, sc, mats);
  }

  if (Array.isArray(ctx?.animatables)) {
    ctx.animatables.push({
      update(_t, dt, state) {
        const isNight = Boolean(state?.isNight);
        const isSunset = !isNight && state?.timePreset === 'sunset';
        const blend = Math.min(1, (dt || 0.016) * 3.5);
        const haloTarget = isNight ? 0.22 : (isSunset ? 0.12 : 0);
        const glowTarget = isNight ? 1.85 : (isSunset ? 1.15 : 0.3);
        mats.warmHalo.opacity += (haloTarget - mats.warmHalo.opacity) * blend;
        mats.warmHalo.visible = mats.warmHalo.opacity > 0.003;
        mats.lampGlow.emissiveIntensity += (glowTarget - mats.lampGlow.emissiveIntensity) * blend;
        const blueHaloTarget = isNight ? 0.34 : (isSunset ? 0.2 : 0.08);
        const blueGlowTarget = isNight ? 2.7 : (isSunset ? 2.0 : 1.2);
        mats.blueHalo.opacity += (blueHaloTarget - mats.blueHalo.opacity) * blend;
        mats.blueHalo.visible = mats.blueHalo.opacity > 0.003;
        mats.blueBeacon.emissiveIntensity += (blueGlowTarget - mats.blueBeacon.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
