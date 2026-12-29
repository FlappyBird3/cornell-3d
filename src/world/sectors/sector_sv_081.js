import * as THREE from 'three';

// Street View point 081 — Wait Avenue at Thurston Avenue (lat 42.453679, lon -76.484933).
// Leafy Cornell Heights junction: lawns, mature street trees, wooden utility poles with
// overhead wires, zebra crosswalks, concrete curbs/sidewalks, parked cars & meters.

export const BUILDING_OVERRIDES = {};

const CX = -27.3;
const CZ = -632.2;
const RADIUS = 42;

const THURSTON = [
  [53.68, -623.81], [20.38, -619.88], [12.93, -619.03], [0.26, -617.87], [-9.03, -617.68],
  [-14.01, -618.11], [-18.56, -618.57], [-30.11, -620.1], [-39.08, -621.14], [-47.92, -621.96],
  [-56.76, -622.06], [-70.8, -621.56], [-76.7, -621.44],
];
const WAIT = [
  [3.37, -673.47], [0.4, -669.79], [-11.77, -653.14], [-16.73, -646.73], [-27.32, -632.22],
  [-28.4, -629.88], [-29.26, -625.8], [-30.11, -620.1],
];
const ROBERTS = [
  [-9.0, -617.7], [-8.6, -609.9], [-8.5, -601.7], [-7.2, -586.7],
];
const WAIT_BRANCH = [
  [-11.8, -653.1], [-16.7, -658.0], [-18.2, -659.7],
];
const SIDEWALKS = [
  [[-24, -629], [-13, -628], [-1, -628], [5, -628], [16, -629], [20, -629]],
  [[-33, -631], [-37, -631], [-45, -632], [-56, -631], [-72, -630]],
  [[-33, -631], [-28, -630], [-24, -629]],
  [[-71, -613], [-64, -614], [-59, -613], [-44, -614], [-32, -612], [-15, -610], [-12, -610], [-4, -610], [11, -610], [20, -611]],
  [[-15, -610], [-14, -618], [-13, -628]],
  [[-37, -631], [-23, -650], [-17, -658]],
  [[16, -629], [-17, -647], [-23, -650]],
];

function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    best = Math.min(best, Math.hypot(ax + t * dx - x, az + t * dz - z));
  }
  return best;
}

function thurstonZ(x) {
  for (let i = 0; i < THURSTON.length - 1; i++) {
    const [ax, az] = THURSTON[i];
    const [bx, bz] = THURSTON[i + 1];
    if ((x <= ax && x >= bx) || (x >= ax && x <= bx)) {
      const t = (x - ax) / ((bx - ax) || 1);
      return az + t * (bz - az);
    }
  }
  return -620;
}

function onRoad(x, z, pad = 0) {
  return distToPolyline(x, z, THURSTON) < 4 + pad
    || distToPolyline(x, z, WAIT) < 3.5 + pad
    || distToPolyline(x, z, ROBERTS) < 3.5 + pad;
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_081_wait_thurston';

  const mats = {
    bark: new THREE.MeshStandardMaterial({ color: '#4f4337', roughness: 0.95 }),
    leafA: new THREE.MeshStandardMaterial({ color: '#4f7f2c', roughness: 0.9, flatShading: true }),
    leafB: new THREE.MeshStandardMaterial({ color: '#3f6d25', roughness: 0.9, flatShading: true }),
    leafC: new THREE.MeshStandardMaterial({ color: '#6c9a3a', roughness: 0.9, flatShading: true }),
    shrub: new THREE.MeshStandardMaterial({ color: '#45722b', roughness: 0.92, flatShading: true }),
    pole: new THREE.MeshStandardMaterial({ color: '#6b5a48', roughness: 0.95 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#bdb9b0', roughness: 0.92 }),
    curb: new THREE.MeshStandardMaterial({ color: '#a9a69f', roughness: 0.9 }),
    stripe: new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    metalGrey: new THREE.MeshStandardMaterial({ color: '#7d8186', roughness: 0.45, metalness: 0.6 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: '#2a2c30', roughness: 0.5, metalness: 0.6 }),
    wire: new THREE.LineBasicMaterial({ color: '#1d1d1f' }),
    hydrant: new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.55 }),
    signRed: new THREE.MeshStandardMaterial({ color: '#c62828', roughness: 0.5 }),
    signGreen: new THREE.MeshStandardMaterial({ color: '#1f6b3a', roughness: 0.5 }),
    brick: new THREE.MeshStandardMaterial({ color: '#9a4f3f', roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    glass: new THREE.MeshStandardMaterial({ color: '#20262d', roughness: 0.15, metalness: 0.5 }),
    tire: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.9 }),
    lampGlow: new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: new THREE.Color('#ffd58a'), emissiveIntensity: 1.2, roughness: 0.2 }),
  };
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd58a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const add = (mesh, cast = true) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // ---------- Lawn: lush green grass fading out at ~42m (sits under 0.2m road ribbons) ----------
  {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#5d8a35';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const v = Math.random();
      g.fillStyle = v < 0.33 ? '#4f7c2c' : v < 0.66 ? '#6a9a3e' : '#577f31';
      g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 14);
    tex.colorSpace = THREE.SRGBColorSpace;

    const a = document.createElement('canvas');
    a.width = a.height = 128;
    const ag = a.getContext('2d');
    const grad = ag.createRadialGradient(64, 64, 34, 64, 64, 64);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#000000');
    ag.fillStyle = grad;
    ag.fillRect(0, 0, 128, 128);
    const alphaTex = new THREE.CanvasTexture(a);

    const lawnMat = new THREE.MeshStandardMaterial({
      map: tex, alphaMap: alphaTex, transparent: true, depthWrite: false, roughness: 0.95,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const size = RADIUS * 2;
    const geo = new THREE.PlaneGeometry(size, size, 42, 42);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + CX;
      const z = pos.getZ(i) + CZ;
      pos.setXYZ(i, x, getHeight(x, z) + 0.06, z);
    }
    geo.computeVertexNormals();
    const lawn = new THREE.Mesh(geo, lawnMat);
    lawn.receiveShadow = true;
    lawn.renderOrder = -1;
    group.add(lawn);
  }

  // ---------- Terrain-conforming strip helper (sidewalks, brick walk) ----------
  function strip(pts, width, yOff, mat) {
    const positions = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.max(1, Math.ceil(len / 2));
      const nx = (-(z1 - z0) / len) * width * 0.5;
      const nz = ((x1 - x0) / len) * width * 0.5;
      for (let k = 0; k < n; k++) {
        const ta = k / n;
        const tb = (k + 1) / n;
        const ax = x0 + (x1 - x0) * ta; const az = z0 + (z1 - z0) * ta;
        const bx = x0 + (x1 - x0) * tb; const bz = z0 + (z1 - z0) * tb;
        const mx = (ax + bx) / 2; const mz = (az + bz) / 2;
        if (Math.hypot(mx - CX, mz - CZ) > RADIUS || onRoad(mx, mz, -0.5)) continue;
        const p = (x, z) => [x, getHeight(x, z) + yOff, z];
        const v0 = p(ax - nx, az - nz); const v1 = p(ax + nx, az + nz);
        const v2 = p(bx + nx, bz + nz); const v3 = p(bx - nx, bz - nz);
        positions.push(...v0, ...v2, ...v1, ...v0, ...v3, ...v2);
      }
    }
    if (!positions.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.material.side = THREE.DoubleSide;
    m.receiveShadow = true;
    group.add(m);
  }

  const walkMat = mats.concrete.clone();
  walkMat.polygonOffset = true;
  walkMat.polygonOffsetFactor = -2;
  walkMat.polygonOffsetUnits = -2;
  for (const sw of SIDEWALKS) strip(sw, 1.6, 0.13, walkMat);
  // Red brick front walk to the Tudor house on the south side of Thurston
  strip([[-22.5, -611], [-21.8, -606], [-20.5, -601.2]], 1.3, 0.15, mats.brick);

  // ---------- Concrete curbs along Thurston & Wait ----------
  const curbGeo = new THREE.BoxGeometry(1, 0.42, 0.2);
  function curbAlong(pts, halfW, side, skip) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const dx = (x1 - x0) / len; const dz = (z1 - z0) / len;
      const nx = -dz * side; const nz = dx * side;
      const n = Math.ceil(len / 1.5);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const x = x0 + (x1 - x0) * t + nx * (halfW + 0.1);
        const z = z0 + (z1 - z0) * t + nz * (halfW + 0.1);
        if (Math.hypot(x - CX, z - CZ) > RADIUS - 2 || skip(x, z)) continue;
        const piece = new THREE.Mesh(curbGeo, mats.curb);
        piece.scale.x = len / n + 0.02;
        piece.position.set(x, getHeight(x, z) + 0.06, z);
        piece.rotation.y = -Math.atan2(dz, dx);
        add(piece, false);
      }
    }
  }
  const nearCrossing = (x, z) => (Math.abs(x + 14.3) < 2.2 && Math.abs(z + 618) < 7)
    || (Math.abs(x + 29.0) < 4.5 && Math.abs(z + 629.0) < 4.0);
  curbAlong(THURSTON, 4, 1, (x, z) => nearCrossing(x, z) || distToPolyline(x, z, WAIT) < 5.5 || distToPolyline(x, z, ROBERTS) < 5.2);
  curbAlong(THURSTON, 4, -1, (x, z) => nearCrossing(x, z) || distToPolyline(x, z, WAIT) < 5.5 || distToPolyline(x, z, ROBERTS) < 5.2);
  curbAlong(WAIT, 3.5, 1, (x, z) => nearCrossing(x, z) || distToPolyline(x, z, THURSTON) < 5.5 || distToPolyline(x, z, WAIT_BRANCH) < 4.8 || z < -646.5);
  curbAlong(WAIT, 3.5, -1, (x, z) => nearCrossing(x, z) || distToPolyline(x, z, THURSTON) < 5.5 || distToPolyline(x, z, WAIT_BRANCH) < 4.8 || z < -646.5);

  // ---------- Zebra crosswalks ----------
  function crosswalk(cx, cz, roadDirAngle, roadWidth, depth = 3) {
    const dirX = Math.cos(roadDirAngle); const dirZ = Math.sin(roadDirAngle);
    const acrossX = -dirZ; const acrossZ = dirX;
    const nStripes = Math.floor(roadWidth / 0.9);
    for (let s = 0; s < nStripes; s++) {
      const off = -roadWidth / 2 + 0.45 + s * 0.9;
      const sx = cx + acrossX * off; const sz = cz + acrossZ * off;
      const geo = new THREE.PlaneGeometry(depth, 0.45, 4, 1);
      geo.rotateX(-Math.PI / 2);
      geo.rotateY(-roadDirAngle);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) + sx; const z = pos.getZ(i) + sz;
        pos.setXYZ(i, x, getHeight(x, z) + 0.30, z);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mats.stripe);
      m.receiveShadow = true;
      group.add(m);
    }
  }
  // Across the mouth of Wait Ave (in line with the north Thurston sidewalk)
  crosswalk(-28.9, -628.6, Math.atan2(-629.88 + 625.8, -28.4 + 29.26), 6.8, 2.6);
  // Across Thurston Ave on the east side of the junction
  crosswalk(-14.3, -618.1, Math.atan2(-618.11 + 617.68, -14.01 + 9.03), 7.8, 3);

  // ---------- Mature deciduous street trees ----------
  const leafMats = [mats.leafA, mats.leafB, mats.leafC];
  function tree(x, z, h = 15, spread = 1, seed = 1) {
    const y = getHeight(x, z);
    const t = new THREE.Group();
    const trunkH = h * 0.5;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * spread + 0.1, 0.38 * spread + 0.12, trunkH + 2, 8), mats.bark);
    trunk.position.y = trunkH / 2 - 1;
    trunk.castShadow = true;
    t.add(trunk);
    let r = seed * 9301 + 49297;
    const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    const blobs = 6 + Math.floor(rnd() * 3);
    for (let i = 0; i < blobs; i++) {
      const ang = (i / blobs) * Math.PI * 2 + rnd();
      const rad = (1.5 + rnd() * 2.2) * spread;
      const size = (2.4 + rnd() * 1.6) * spread;
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 1), leafMats[Math.floor(rnd() * 3)]);
      blob.position.set(Math.cos(ang) * rad, trunkH + 1.2 + rnd() * h * 0.35, Math.sin(ang) * rad);
      blob.scale.y = 0.85;
      blob.castShadow = true;
      t.add(blob);
    }
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(3.3 * spread, 1), mats.leafA);
    crown.position.y = h * 0.86;
    crown.castShadow = true;
    t.add(crown);
    t.position.set(x, y, z);
    t.rotation.y = seed;
    group.add(t);
  }
  const TREES = [
    // NE lawn (beyond the Wait Ave crosswalk)
    [-14, -637, 15, 1.1], [-2, -646, 17, 1.25], [8, -651, 14, 1.0], [-30, -662, 18, 1.2],
    // NW lawn by the red-brick dorm (shifted clear of unnamed OSM building ending at z = -644.9)
    [-41.0, -641.5, 16, 1.2], [-52, -641, 13, 0.95],
    // South side of Thurston (in front of the green Tudor house)
    [-36.5, -607, 18, 1.3], [-47, -606.5, 16, 1.15], [-58, -608, 15, 1.1], [-6, -605.5, 17, 1.2], [5, -604, 14, 1.0],
  ];
  TREES.forEach(([x, z, h, s], i) => tree(x, z, h, s, i + 3));

  // Round clipped shrub on the NW lawn + low shrubs by the house
  function shrub(x, z, r) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mats.shrub);
    m.scale.y = 0.75;
    m.position.set(x, getHeight(x, z) + r * 0.55, z);
    add(m);
  }
  shrub(-45, -639, 2.0);
  shrub(-25.5, -603.5, 1.0);
  shrub(-18.8, -603.8, 0.9);
  shrub(-12, -641, 0.9);

  // ---------- Wooden utility poles with crossarms, transformer, cobra-head streetlight & wires ----------
  const poleTops = [];
  function utilityPole(x, z, h, { transformer = false, light = false, lightDir = 1 } = {}) {
    const y = getHeight(x, z);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, h + 2, 8), mats.pole);
    p.position.set(x, y + h / 2 - 1, z);
    add(p);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), mats.pole);
    arm.position.set(x, y + h - 0.5, z);
    add(arm);
    const arm2 = arm.clone();
    arm2.position.y = y + h - 1.4;
    arm2.scale.x = 0.7;
    add(arm2);
    if (transformer) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 10), mats.metalGrey);
      tr.position.set(x + 0.45, y + h - 3, z);
      add(tr);
    }
    if (light) {
      const ly = y + h - 3.6;
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), mats.metalGrey);
      boom.rotation.x = Math.PI / 2;
      boom.position.set(x, ly, z + lightDir * 1.6);
      add(boom);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.75), mats.metalGrey);
      head.position.set(x, ly - 0.05, z + lightDir * 3.25);
      add(head);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.55), mats.lampGlow);
      lens.position.set(x, ly - 0.16, z + lightDir * 3.25);
      add(lens, false);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), warmHaloMat);
      halo.position.set(x, ly - 0.24, z + lightDir * 3.25);
      halo.scale.set(1.2, 0.72, 1.2);
      halo.castShadow = false;
      halo.receiveShadow = false;
      group.add(halo);
    }
    poleTops.push([x, y + h - 0.45, z]);
  }
  const northEdge = (x) => thurstonZ(x) - 5.6;
  utilityPole(-64, northEdge(-64), 11);
  utilityPole(-21.2, northEdge(-21.2), 11.5, { transformer: true, light: true, lightDir: 1 });
  utilityPole(11, northEdge(11), 11);

  for (let i = 0; i < poleTops.length - 1; i++) {
    const [ax, ay, az] = poleTops[i];
    const [bx, by, bz] = poleTops[i + 1];
    for (const [ox, oy, sag] of [[-1.0, 0, 0.9], [1.0, 0, 0.9], [0, -0.9, 1.1], [0.4, -2.3, 1.3]]) {
      const pts = [];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        pts.push(new THREE.Vector3(
          ax + (bx - ax) * t + ox, ay + (by - ay) * t + oy - sag * 4 * t * (1 - t), az + (bz - az) * t,
        ));
      }
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mats.wire));
    }
  }

  // ---------- Stop sign + green street-name blades at the NW corner of Wait/Thurston ----------
  {
    const sx = -34.2; const sz = -626.8;
    const y = getHeight(sx, sz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.0, 6), mats.metalGrey);
    post.position.set(sx, y + 1.5, sz);
    add(post);
    const stop = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 8), mats.signRed);
    stop.rotation.x = Math.PI / 2;
    stop.rotation.z = Math.PI / 8;
    stop.position.set(sx, y + 2.2, sz - 0.04);
    add(stop);
    const mk = ctx.makeSignTexture;
    const blade = (text, rotY, yy) => {
      const mat = mk ? new THREE.MeshStandardMaterial({ map: mk(text, '#1f6b3a', '#ffffff', 512, 96), roughness: 0.5 }) : mats.signGreen;
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.02), mat);
      b.position.set(sx, y + yy, sz);
      b.rotation.y = rotY;
      add(b, false);
    };
    blade('WAIT AV', Math.PI / 2, 3.25);
    blade('THURSTON AV', 0, 3.5);
  }

  // ---------- Fire hydrant (SE corner) ----------
  {
    const hx = -17.2; const hz = thurstonZ(-17.2) + 5.3;
    const y = getHeight(hx, hz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.75, 10), mats.hydrant);
    body.position.set(hx, y + 0.3, hz);
    add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mats.hydrant);
    cap.position.set(hx, y + 0.67, hz);
    add(cap);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), mats.hydrant);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(hx, y + 0.45, hz);
    add(nozzle);
  }

  // ---------- Twin-head parking meters along the south curb ----------
  function meter(x) {
    const z = thurstonZ(x) + 4.75;
    const y = getHeight(x, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), mats.metalGrey);
    post.position.set(x, y + 0.6, z);
    add(post);
    for (const o of [-0.17, 0.17]) {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.18), mats.darkMetal);
      head.position.set(x + o, y + 1.45, z);
      add(head);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), mats.metalGrey);
      dome.position.set(x + o, y + 1.64, z);
      add(dome);
    }
  }
  meter(-27.5);
  meter(-37.5);
  meter(-47.5);

  // ---------- Parked cars ----------
  function car(x, z, heading, color) {
    const c = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.55 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.72, 1.8), paint);
    body.position.y = 0.66;
    body.castShadow = true;
    c.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 1.62), mats.glass);
    cabin.position.set(-0.25, 1.3, 0);
    cabin.castShadow = true;
    c.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 1.58), paint);
    roof.position.set(-0.3, 1.63, 0);
    c.add(roof);
    for (const [wx, wz] of [[1.4, 0.82], [1.4, -0.82], [-1.4, 0.82], [-1.4, -0.82]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12), mats.tire);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.34, wz);
      c.add(w);
    }
    c.position.set(x, getHeight(x, z) + 0.2, z);
    c.rotation.y = heading;
    group.add(c);
  }
  car(-22.5, thurstonZ(-22.5) + 2.9, Math.PI, '#1f2124');
  car(-7, thurstonZ(-7) + 2.9, Math.PI, '#3d4248');
  car(-54, thurstonZ(-54) - 2.9, 0, '#55585e');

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
        mats.lampGlow.emissiveIntensity += (glowTarget - mats.lampGlow.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
