import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Noyes Community Recreation Center': {
    wallColor: '#6b6760',
    trimColor: '#3a3834',
    roofColor: '#33373d',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 2,
    hasDormers: false,
    hasPortico: false,
  },
  'Telluride House': {
    wallColor: '#844235',
    trimColor: '#524034',
    roofColor: '#583830',
    roofStyle: 'hip',
    windowStyle: 'brick_punched',
    stories: 4,
    hasDormers: true,
    hasPortico: false,
  },
  'Delta Upsilon Fraternity': {
    wallColor: '#88493a',
    trimColor: '#d9d0c0',
    roofColor: '#3f444b',
    roofStyle: 'gothic_steep',
    windowStyle: 'brick_punched',
    stories: 3,
    hasDormers: true,
    hasPortico: false,
  },
  'Willard Straight Hall': {
    wallColor: '#828076',
    trimColor: '#d4ccbc',
    roofColor: '#454b52',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    stories: 5,
    hasDormers: true,
    hasPortico: false,
  },
  'Cornell Health': {
    wallColor: '#767a7e',
    trimColor: '#31363d',
    roofColor: '#4f545a',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 4,
    hasDormers: false,
    hasPortico: false,
  },
};

// Campus Road centerline points (from cornell_campus.json Road #158, within ~40m of SV 054)
const CAMPUS_ROAD_PTS = [
  [-157.3, 192.2],
  [-159.8, 189.5],
  [-165.6, 184.4],
  [-170.5, 181.3],
  [-175.8, 178.3],
  [-180.8, 176.5],
  [-186.1, 174.9],
  [-192.8, 173.6],
  [-198.4, 173.3],
  [-202.7, 173.4],
  [-207.0, 174.0],
  [-212.8, 175.4],
  [-217.4, 177.1],
  [-221.8, 179.1],
  [-226.7, 181.9],
];

// Deterministic PRNG for repeatable natural organic foliage placement
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTurnOnlyTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 512);

  g.fillStyle = 'rgba(242, 242, 238, 0.92)';
  // Curved right-turn arrow (pointing forward-right in local UV)
  g.save();
  g.translate(128, 160);
  g.beginPath();
  g.moveTo(-18, 95);
  g.lineTo(18, 95);
  g.lineTo(18, 10);
  g.quadraticCurveTo(18, -28, 52, -28);
  g.lineTo(52, -55);
  g.lineTo(106, -10);
  g.lineTo(52, 35);
  g.lineTo(52, 8);
  g.quadraticCurveTo(-18, 8, -18, 55);
  g.closePath();
  g.fill();
  g.restore();

  // Elongated road stencil "ONLY"
  g.save();
  g.translate(128, 365);
  g.scale(0.85, 1.55);
  g.font = '900 72px "Arial Black", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('ONLY', 0, 0);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCornellWayfindingTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');

  // Weathered Cornell dark brown wooden signboard
  g.fillStyle = '#4e3322';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#7c573c';
  g.lineWidth = 10;
  g.strokeRect(8, 8, 496, 240);

  // Header band
  g.fillStyle = '#3a2417';
  g.fillRect(14, 14, 484, 52);
  g.fillStyle = '#f2eadc';
  g.font = 'bold 26px Georgia, serif';
  g.textAlign = 'left';
  g.fillText('CORNELL UNIVERSITY', 30, 48);

  // Campus directory / wayfinding lines
  g.fillStyle = '#e7dcc8';
  g.font = '600 18px sans-serif';
  g.fillText('←  WEST CAMPUS  ·  NOYES CENTER', 30, 104);
  g.fillText('↑  LIBE SLOPE  ·  MCGRAW TOWER', 30, 142);
  g.fillText('→  WILLARD STRAIGHT  ·  CAMPUS RD', 30, 180);

  // Subtle mini-map accent box on right
  g.fillStyle = '#6c4d36';
  g.fillRect(390, 82, 92, 134);
  g.strokeStyle = '#d9ccb6';
  g.lineWidth = 2;
  g.strokeRect(394, 86, 84, 126);
  g.fillStyle = '#b31b1b';
  g.beginPath();
  g.arc(436, 150, 7, 0, Math.PI * 2);
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePedSignTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');

  g.fillStyle = '#e8c41c';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#181818';
  g.lineWidth = 12;
  g.strokeRect(12, 12, 232, 232);

  // Simple pedestrian silhouette
  g.fillStyle = '#141414';
  g.beginPath();
  g.arc(128, 66, 18, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 16;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(128, 88);
  g.lineTo(122, 150);
  g.moveTo(122, 150);
  g.lineTo(94, 210);
  g.moveTo(122, 150);
  g.lineTo(156, 210);
  g.moveTo(126, 104);
  g.lineTo(94, 138);
  g.moveTo(126, 104);
  g.lineTo(158, 134);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeYieldTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);

  g.fillStyle = '#c82520';
  g.beginPath();
  g.moveTo(12, 16);
  g.lineTo(244, 16);
  g.lineTo(128, 240);
  g.closePath();
  g.fill();

  g.fillStyle = '#f5f5f2';
  g.beginPath();
  g.moveTo(52, 42);
  g.lineTo(204, 42);
  g.lineTo(128, 188);
  g.closePath();
  g.fill();

  g.fillStyle = '#c82520';
  g.font = '900 32px sans-serif';
  g.textAlign = 'center';
  g.fillText('YIELD', 128, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDelineatorTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f0eee8';
  g.fillRect(0, 0, 64, 256);
  g.fillStyle = '#e59f1a';
  g.fillRect(0, 128, 64, 128);
  g.fillStyle = '#ffffff';
  g.fillRect(8, 16, 48, 36);
  g.fillStyle = '#f5c418';
  g.fillRect(8, 142, 48, 38);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Compute smooth offset polyline from a centerline, with +offset = North (-z) and -offset = South (+z)
function offsetPolyline(pts, offsetDist) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    // CAMPUS_ROAD_PTS runs SE -> NW (dx < 0), so (-dz/len, dx/len) points North (-z)
    const nx = -dz / len;
    const nz = dx / len;
    out.push([pts[i][0] + nx * offsetDist, pts[i][1] + nz * offsetDist]);
  }
  return out;
}

// Build a terrain-conforming flat ribbon mesh along a polyline with a subtle vertical skirt so nothing floats
function buildTerrainRibbon(pts, width, yOffset, skirtDepth, getHeight, material) {
  const half = width * 0.5;
  const positions = [];
  const indices = [];

  const leftPts = [];
  const rightPts = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const lx = pts[i][0] - nx * half;
    const lz = pts[i][1] - nz * half;
    const rx = pts[i][0] + nx * half;
    const rz = pts[i][1] + nz * half;
    const ly = getHeight(lx, lz) + yOffset;
    const ry = getHeight(rx, rz) + yOffset;
    leftPts.push([lx, ly, lz]);
    rightPts.push([rx, ry, rz]);
  }

  // 4 vertices per station: 0=left-top, 1=right-top, 2=left-bot, 3=right-bot
  for (let i = 0; i < pts.length; i++) {
    const L = leftPts[i];
    const R = rightPts[i];
    positions.push(L[0], L[1], L[2]);
    positions.push(R[0], R[1], R[2]);
    positions.push(L[0], L[1] - skirtDepth, L[2]);
    positions.push(R[0], R[1] - skirtDepth, R[2]);
  }

  for (let i = 0; i < pts.length - 1; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    // Top face (CCW when viewed from +Y so normal points up)
    indices.push(a, b + 1, a + 1, a, b, b + 1);
    // Left skirt
    indices.push(a + 2, b, a, a + 2, b + 2, b);
    // Right skirt
    indices.push(a + 1, b + 3, a + 3, a + 1, b + 1, b + 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_054_campus_road';

  const rand = mulberry32(54054);

  // Shared materials
  const graniteCurbMat = new THREE.MeshStandardMaterial({ color: '#b4b1a8', roughness: 0.88, metalness: 0.04 });
  const graniteJointMat = new THREE.MeshStandardMaterial({ color: '#9e9b92', roughness: 0.92 });
  const asphaltSidewalkMat = new THREE.MeshStandardMaterial({ color: '#4c5056', roughness: 0.92, metalness: 0.02, side: THREE.DoubleSide });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.98, side: THREE.DoubleSide });
  const oakBarkMat = new THREE.MeshStandardMaterial({ color: '#463b32', roughness: 0.96 });
  const barkDarkMat = new THREE.MeshStandardMaterial({ color: '#3e332a', roughness: 0.95 });
  const barkWarmMat = new THREE.MeshStandardMaterial({ color: '#544335', roughness: 0.94 });
  const metalPoleMat = new THREE.MeshStandardMaterial({ color: '#7d838a', roughness: 0.42, metalness: 0.72 });
  const darkPostMat = new THREE.MeshStandardMaterial({ color: '#2b3036', roughness: 0.55, metalness: 0.6 });
  const woodPostMat = new THREE.MeshStandardMaterial({ color: '#5b3c27', roughness: 0.88 });
  const stoneStepMat = new THREE.MeshStandardMaterial({ color: '#9d988e', roughness: 0.9 });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: '#eaeae4', roughness: 0.75 });
  const lampLensMat = new THREE.MeshStandardMaterial({
    color: '#fff4d4',
    emissive: '#ffd285',
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd690,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#2b6621', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#397b28', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#488d31', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#24581d', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#519738', roughness: 0.84 }),
  ];
  const ornamentalMats = [
    new THREE.MeshStandardMaterial({ color: '#4c6131', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#5d6b38', roughness: 0.86 }),
  ];
  const shrubMats = [
    new THREE.MeshStandardMaterial({ color: '#2c6b22', roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: '#3b7e2a', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#1f5319', roughness: 0.93 }),
  ];

  // =========================================================================
  // 1. GRANITE BLOCK CURBS & ASPHALT SIDEWALKS (North & South of Campus Road)
  // =========================================================================
  function buildGraniteCurb(linePts) {
    const curbGeo = new THREE.BoxGeometry(0.24, 0.88, 1.72);
    for (let i = 0; i < linePts.length - 1; i++) {
      const p0 = linePts[i];
      const p1 = linePts[i + 1];
      const dx = p1[0] - p0[0];
      const dz = p1[1] - p0[1];
      const segLen = Math.hypot(dx, dz);
      const count = Math.max(1, Math.round(segLen / 1.78));
      const yaw = Math.atan2(dx, dz);
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count;
        const cx = p0[0] + dx * t;
        const cz = p0[1] + dz * t;
        const cy = getHeight(cx, cz);
        // Estimate pitch along segment so curb hugs the Campus Road hill
        const y0 = getHeight(p0[0] + dx * (k / count), p0[1] + dz * (k / count));
        const y1 = getHeight(p0[0] + dx * ((k + 1) / count), p0[1] + dz * ((k + 1) / count));
        const pitch = -Math.atan2(y1 - y0, segLen / count);
        const block = new THREE.Mesh(curbGeo, (i + k) % 3 === 0 ? graniteJointMat : graniteCurbMat);
        // Top of curb rises ~0.18m above terrain; bottom sunk ~0.70m into slope
        block.position.set(cx, cy - 0.26, cz);
        block.rotation.order = 'YXZ';
        block.rotation.y = yaw;
        block.rotation.x = pitch;
        block.castShadow = true;
        block.receiveShadow = true;
        group.add(block);
      }
    }
  }

  const campusCurbRoadPts = CAMPUS_ROAD_PTS.slice(0, -1);
  const northCurbPts = offsetPolyline(campusCurbRoadPts, 4.18);
  const southCurbPts = offsetPolyline(campusCurbRoadPts, -4.18);
  buildGraniteCurb(northCurbPts);
  buildGraniteCurb(southCurbPts);

  const northWalkPts = offsetPolyline(campusCurbRoadPts, 5.25);
  const southWalkPts = offsetPolyline(campusCurbRoadPts, -5.25);
  group.add(buildTerrainRibbon(northWalkPts, 1.95, 0.08, 0.75, getHeight, asphaltSidewalkMat));
  group.add(buildTerrainRibbon(southWalkPts, 1.95, 0.08, 0.75, getHeight, asphaltSidewalkMat));

  // North side footpath Y-fork (sv_0, sv_300): connects north sidewalk to West Campus & Libe Slope paths
  const forkNNWPts = [
    [-197.8, 167.8],
    [-199.2, 163.7],
    [-204.5, 157.8],
    [-210.2, 151.6],
    [-216.0, 145.2],
  ];
  const forkNEPts = [
    [-199.2, 163.7],
    [-193.0, 160.1],
    [-186.7, 156.5],
    [-178.0, 151.5],
    [-168.5, 146.0],
  ];
  group.add(buildTerrainRibbon(forkNNWPts, 2.2, 0.07, 0.7, getHeight, asphaltSidewalkMat));
  group.add(buildTerrainRibbon(forkNEPts, 2.0, 0.07, 0.7, getHeight, asphaltSidewalkMat));

  // =========================================================================
  // 2. ROAD PAVEMENT MARKINGS (Right-turn ONLY lane + ESE Zebra Crosswalk)
  // =========================================================================
  const turnOnlyTex = makeTurnOnlyTexture();
  const turnOnlyMat = new THREE.MeshBasicMaterial({
    map: turnOnlyTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  function addTurnOnlyStencil(x, z, yawRad) {
    const y = getHeight(x, z);
    const yAhead = getHeight(x + Math.sin(yawRad) * 2.0, z + Math.cos(yawRad) * 2.0);
    const pitch = Math.atan2(yAhead - y, 2.0);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.6), turnOnlyMat);
    plane.position.set(x, y + 0.16, z);
    plane.rotation.order = 'YXZ';
    plane.rotation.y = yawRad;
    plane.rotation.x = -Math.PI / 2 - pitch;
    group.add(plane);
  }

  // Westbound right-turn-only markings (visible in sv_240 & sv_300)
  addTurnOnlyStencil(-204.8, 171.6, -Math.PI / 2 + 0.12);
  addTurnOnlyStencil(-214.2, 173.9, -Math.PI / 2 + 0.30);

  // Dashed white lane divider between through lane and right-turn lane
  const dashGeo = new THREE.BoxGeometry(0.14, 0.04, 1.5);
  const dashPts = [
    [-200.5, 172.6, -Math.PI / 2 + 0.06],
    [-204.6, 173.0, -Math.PI / 2 + 0.14],
    [-208.8, 173.9, -Math.PI / 2 + 0.22],
    [-213.0, 175.0, -Math.PI / 2 + 0.28],
    [-217.0, 176.4, -Math.PI / 2 + 0.36],
  ];
  for (const [dx, dz, yaw] of dashPts) {
    const m = new THREE.Mesh(dashGeo, whitePaintMat);
    m.position.set(dx, getHeight(dx, dz) + 0.14, dz);
    m.rotation.y = yaw;
    group.add(m);
  }

  // ESE Pedestrian Crosswalk at (-165.6, 184.4) (visible in sv_120)
  {
    const cx = -165.6;
    const cz = 184.4;
    const roadDx = -170.5 - (-159.8);
    const roadDz = 181.3 - 189.5;
    const rLen = Math.hypot(roadDx, roadDz);
    const ux = roadDx / rLen;
    const uz = roadDz / rLen;
    const nx = uz;
    const nz = -ux;
    const barYaw = Math.atan2(ux, uz);
    const barGeo = new THREE.BoxGeometry(0.55, 0.05, 2.4);
    for (let s = -3.1; s <= 3.15; s += 1.05) {
      const bx = cx + nx * s;
      const bz = cz + nz * s;
      const bar = new THREE.Mesh(barGeo, whitePaintMat);
      bar.position.set(bx, getHeight(bx, bz) + 0.15, bz);
      bar.rotation.y = barYaw;
      group.add(bar);
    }
  }

  // =========================================================================
  // 3. ICONIC HERITAGE SPREADING OAK TREE + MULCH RING + DELINEATOR POST
  //    (Prominent foreground landmark in sv_0, sv_60, sv_120)
  // =========================================================================
  {
    const ox = -183.5;
    const oz = 161.8;
    const oy = getHeight(ox, oz);

    // Terrain-conforming irregular dark wood-chip mulch bed (~4.8m radius)
    const rings = 3;
    const segs = 24;
    const mPositions = [ox, oy + 0.12, oz];
    const mIndices = [];
    for (let r = 1; r <= rings; r++) {
      const radBase = (r / rings) * 4.8;
      for (let s = 0; s < segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        const wobble = 1.0 + 0.1 * Math.sin(ang * 3 + 0.6) + 0.06 * Math.cos(ang * 5);
        const rad = radBase * wobble;
        const px = ox + Math.cos(ang) * rad;
        const pz = oz + Math.sin(ang) * rad;
        const py = getHeight(px, pz) + (r === rings ? -0.15 : 0.10);
        mPositions.push(px, py, pz);
      }
    }
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      mIndices.push(0, 1 + next, 1 + s);
    }
    for (let r = 1; r < rings; r++) {
      const rowA = 1 + (r - 1) * segs;
      const rowB = 1 + r * segs;
      for (let s = 0; s < segs; s++) {
        const next = (s + 1) % segs;
        mIndices.push(rowA + s, rowA + next, rowB + next);
        mIndices.push(rowA + s, rowB + next, rowB + s);
      }
    }
    const mulchGeo = new THREE.BufferGeometry();
    mulchGeo.setAttribute('position', new THREE.Float32BufferAttribute(mPositions, 3));
    mulchGeo.setIndex(mIndices);
    mulchGeo.computeVertexNormals();
    const mulchMesh = new THREE.Mesh(mulchGeo, mulchMat);
    mulchMesh.receiveShadow = true;
    group.add(mulchMesh);

    const oakGroup = new THREE.Group();
    oakGroup.position.set(ox, oy, oz);

    // Massive trunk & flared root buttress (sunk 2.2m into slope)
    const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.25, 3.2, 10), oakBarkMat);
    rootFlare.position.y = -0.7;
    rootFlare.castShadow = true;
    oakGroup.add(rootFlare);

    const mainTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.78, 4.4, 10), oakBarkMat);
    mainTrunk.position.y = 2.4;
    mainTrunk.castShadow = true;
    oakGroup.add(mainTrunk);

    // 7 wide-spreading primary boughs radiating outward
    const boughs = [
      { az: 0.25, tilt: 1.05, len: 8.8, r0: 0.34, r1: 0.14, y: 4.1 },
      { az: 1.15, tilt: 0.95, len: 9.4, r0: 0.36, r1: 0.15, y: 4.2 },
      { az: 2.05, tilt: 1.08, len: 8.6, r0: 0.32, r1: 0.13, y: 3.9 },
      { az: 2.95, tilt: 1.12, len: 9.8, r0: 0.35, r1: 0.14, y: 4.0 }, // arches toward Campus Rd
      { az: 3.85, tilt: 0.98, len: 8.5, r0: 0.32, r1: 0.13, y: 4.3 },
      { az: 4.85, tilt: 0.92, len: 8.2, r0: 0.30, r1: 0.13, y: 4.4 },
      { az: 5.65, tilt: 0.62, len: 7.4, r0: 0.30, r1: 0.14, y: 4.5 }, // upper crown leader
    ];

    const leafGeo = new THREE.DodecahedronGeometry(1, 1);
    for (let i = 0; i < boughs.length; i++) {
      const b = boughs[i];
      const pivot = new THREE.Group();
      pivot.position.y = b.y;
      pivot.rotation.y = b.az;

      const limb = new THREE.Mesh(new THREE.CylinderGeometry(b.r1, b.r0, b.len, 7), oakBarkMat);
      limb.position.set(0, Math.cos(b.tilt) * b.len * 0.5, Math.sin(b.tilt) * b.len * 0.5);
      limb.rotation.x = b.tilt;
      limb.castShadow = true;
      pivot.add(limb);

      // Foliage clusters along outer half & tip of each bough
      for (const frac of [0.65, 0.98]) {
        const fy = Math.cos(b.tilt) * b.len * frac + 1.1;
        const fz = Math.sin(b.tilt) * b.len * frac;
        const cluster = new THREE.Mesh(leafGeo, foliageMats[(i + (frac > 0.8 ? 1 : 0)) % foliageMats.length]);
        const rx = 2.8 + rand() * 1.4;
        const ry = 1.65 + rand() * 0.65;
        const rz = 2.8 + rand() * 1.4;
        cluster.scale.set(rx, ry, rz);
        cluster.position.set((rand() - 0.5) * 1.1, fy, fz);
        cluster.rotation.y = rand() * Math.PI;
        cluster.castShadow = true;
        cluster.receiveShadow = true;
        pivot.add(cluster);
      }
      oakGroup.add(pivot);
    }

    // Upper dome crown clusters
    const crownSpecs = [
      [0, 10.2, 0, 4.4, 2.3, 4.4, 1],
      [-3.2, 9.6, 2.4, 3.6, 2.0, 3.4, 2],
      [3.4, 9.4, -2.0, 3.8, 2.1, 3.6, 0],
      [2.2, 9.8, 3.2, 3.4, 1.9, 3.5, 4],
      [-2.8, 9.5, -2.8, 3.5, 1.9, 3.4, 1],
    ];
    for (const [cx, cy, cz, sx, sy, sz, mi] of crownSpecs) {
      const m = new THREE.Mesh(leafGeo, foliageMats[mi]);
      m.position.set(cx, cy, cz);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      m.receiveShadow = true;
      oakGroup.add(m);
    }
    group.add(oakGroup);

    // Yellow/white flexible reflective delineator bollard at south edge of mulch ring (sv_0, sv_60)
    const delX = -186.0;
    const delZ = 165.8;
    const delY = getHeight(delX, delZ);
    const delMat = new THREE.MeshStandardMaterial({ map: makeDelineatorTexture(), roughness: 0.4 });
    const delineator = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.55, 0.04), delMat);
    delineator.position.set(delX, delY + 0.35, delZ); // bottom sunk ~0.42m
    delineator.rotation.y = -0.35;
    delineator.castShadow = true;
    group.add(delineator);
  }

  // =========================================================================
  // 4. DENSE SOUTH HILLSIDE WOODLAND WALL + UNDERSTORY SHRUBS
  //    (Matches lush green tree wall across sv_120, sv_180, sv_240)
  // =========================================================================
  const sharedCrownGeo = new THREE.DodecahedronGeometry(1, 1);

  function addDeciduousTree(x, z, height = 14, spread = 4.5, matPool = foliageMats, trunkMat = barkDarkMat) {
    const y = getHeight(x, z);
    const tg = new THREE.Group();
    tg.position.set(x, y, z);

    const trunkH = height * 0.44;
    const rBot = Math.max(0.18, height * 0.026);
    const rTop = rBot * 0.62;
    // Sink trunk 2.2m below terrain so nothing floats on steep south embankment
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot * 1.25, trunkH + 2.2, 7), trunkMat);
    trunk.position.y = (trunkH - 2.2) * 0.5;
    trunk.castShadow = true;
    tg.add(trunk);

    // 3-4 overlapping organic canopy lobes
    const lobes = 4;
    for (let i = 0; i < lobes; i++) {
      const ang = (i / lobes) * Math.PI * 2 + rand() * 0.7;
      const dist = i === 0 ? 0 : spread * (0.35 + rand() * 0.32);
      const lobe = new THREE.Mesh(sharedCrownGeo, matPool[Math.floor(rand() * matPool.length)]);
      const rx = spread * (0.58 + rand() * 0.32);
      const ry = height * (0.24 + rand() * 0.12);
      const rz = spread * (0.58 + rand() * 0.32);
      lobe.scale.set(rx, ry, rz);
      lobe.position.set(
        Math.cos(ang) * dist,
        trunkH + height * (i === 0 ? 0.34 : 0.18 + rand() * 0.18),
        Math.sin(ang) * dist
      );
      lobe.rotation.y = rand() * Math.PI;
      lobe.castShadow = true;
      lobe.receiveShadow = true;
      tg.add(lobe);
    }
    group.add(tg);
  }

  function addShrubCluster(x, z, radius = 2.0, height = 2.2) {
    const y = getHeight(x, z);
    const m = new THREE.Mesh(sharedCrownGeo, shrubMats[Math.floor(rand() * shrubMats.length)]);
    m.scale.set(radius, height * 0.65, radius * (0.85 + rand() * 0.3));
    // Sunk 0.8m into the bank
    m.position.set(x, y + height * 0.25 - 0.35, z);
    m.rotation.y = rand() * Math.PI;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // Row 1 (front edge of south woodland, ~9.5m-11.5m south of Campus Rd centerline)
  const southWoodRow1 = offsetPolyline(CAMPUS_ROAD_PTS, -10.8);
  // Row 2 (deeper woodland behind row 1, ~18m south of Campus Rd centerline, still within ~40m)
  const southWoodRow2 = offsetPolyline(CAMPUS_ROAD_PTS, -18.5);

  for (let i = 0; i < southWoodRow1.length; i++) {
    const [x1, z1] = southWoodRow1[i];
    if (Math.hypot(x1 - (-192.8), z1 - 173.6) <= 41) {
      addDeciduousTree(
        x1 + (rand() - 0.5) * 2.2,
        z1 + (rand() - 0.5) * 2.0,
        13.5 + rand() * 6.5,
        4.2 + rand() * 1.6,
        foliageMats,
        i % 2 === 0 ? barkDarkMat : barkWarmMat
      );
      // Lush understory shrubs along front of tree line
      addShrubCluster(
        x1 + (rand() - 0.5) * 3.0,
        z1 - 1.8 + (rand() - 0.5) * 1.2,
        2.1 + rand() * 1.2,
        2.2 + rand() * 1.5
      );
      if (i < southWoodRow1.length - 1) {
        const mx = (x1 + southWoodRow1[i + 1][0]) * 0.5;
        const mz = (z1 + southWoodRow1[i + 1][1]) * 0.5;
        addShrubCluster(mx, mz - 1.2, 2.0 + rand() * 1.1, 2.0 + rand() * 1.4);
      }
    }
  }

  for (let i = 1; i < southWoodRow2.length - 1; i++) {
    const [x2, z2] = southWoodRow2[i];
    if (Math.hypot(x2 - (-192.8), z2 - 173.6) <= 41) {
      addDeciduousTree(
        x2 + (rand() - 0.5) * 3.0,
        z2 + (rand() - 0.5) * 2.5,
        16.0 + rand() * 7.0,
        5.0 + rand() * 1.8,
        foliageMats,
        barkDarkMat
      );
    }
  }

  // =========================================================================
  // 5. NORTH LAWN ORNAMENTAL & LIBE SLOPE TREES (sv_0, sv_60, sv_120, sv_300)
  // =========================================================================
  // Two low ornamental crabapple/cherry trees by the NW footpath fork
  addDeciduousTree(-207.8, 156.8, 6.2, 3.2, ornamentalMats, barkWarmMat);
  addDeciduousTree(-213.6, 152.2, 5.6, 3.0, ornamentalMats, barkWarmMat);

  // Mature slope trees NE & E within ~38m
  addDeciduousTree(-166.2, 160.2, 14.5, 5.4, foliageMats, oakBarkMat);
  addDeciduousTree(-158.8, 168.5, 13.5, 4.8, foliageMats, barkDarkMat);
  addDeciduousTree(-173.0, 148.0, 12.5, 4.5, foliageMats, barkWarmMat);
  addDeciduousTree(-198.0, 143.5, 11.5, 4.2, foliageMats, foliageMats ? barkWarmMat : barkDarkMat);

  // =========================================================================
  // 6. STREET FURNITURE, SIGNAGE, STEPS & COBRA-HEAD STREETLAMPS
  // =========================================================================

  // 6a. Brown Wooden Cornell Campus Wayfinding Sign (sv_240, sv_300)
  {
    const sx = -214.2;
    const sz = 166.2;
    const sy = getHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = 0.42; // Faces SE toward Campus Road

    const postGeo = new THREE.BoxGeometry(0.14, 3.4, 0.14);
    for (const px of [-1.05, 1.05]) {
      const post = new THREE.Mesh(postGeo, woodPostMat);
      post.position.set(px, 0.25, 0); // sunk 1.45m
      post.castShadow = true;
      sg.add(post);
    }

    const signTex = makeCornellWayfindingTexture();
    const boardMat = [
      woodPostMat, woodPostMat, woodPostMat, woodPostMat,
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.75 }),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.75 }),
    ];
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 0.12), boardMat);
    board.position.set(0, 1.38, 0);
    board.castShadow = true;
    sg.add(board);
    group.add(sg);
  }

  // 6b. Two Tall Silver-Gray Cobra-Head Streetlamps on South Sidewalk (sv_120, sv_180, sv_240, sv_300)
  function addCobraStreetlight(x, z, armYaw) {
    const y = getHeight(x, z);
    const lg = new THREE.Group();
    lg.position.set(x, y, z);
    lg.rotation.y = armYaw;

    // Base flange & tapered pole (sunk 1.8m)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.1, 8), metalPoleMat);
    base.position.y = -0.8;
    lg.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 9.2, 10), metalPoleMat);
    pole.position.y = 4.6;
    pole.castShadow = true;
    lg.add(pole);

    // Curved-look mast arm extending out over Campus Road (+z in local space)
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.4, 8), metalPoleMat);
    arm.position.set(0, 9.15, 1.12);
    arm.rotation.x = Math.PI / 2 - 0.12;
    arm.castShadow = true;
    lg.add(arm);

    // Cobra-head luminaire
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.72), metalPoleMat);
    head.position.set(0, 9.26, 2.38);
    lg.add(head);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.52), lampLensMat);
    lens.position.set(0, 9.16, 2.38);
    lg.add(lens);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), warmHaloMat);
    halo.position.set(0, 9.08, 2.38);
    halo.scale.set(1.2, 0.72, 1.2);
    halo.castShadow = false;
    halo.receiveShadow = false;
    lg.add(halo);
    group.add(lg);
  }

  addCobraStreetlight(-217.8, 182.2, Math.PI + 0.32); // WSW south sidewalk, arm points NNE over road
  addCobraStreetlight(-164.8, 191.6, Math.PI - 0.62); // ESE south sidewalk, arm points NNW over road

  // 6c. Yellow Pedestrian Crossing Diamond Sign + Arrow Plaque at ESE Crosswalk (sv_120, sv_180)
  {
    const px = -166.3;
    const pz = 190.5;
    const py = getHeight(px, pz);
    const pg = new THREE.Group();
    pg.position.set(px, py, pz);
    pg.rotation.y = -0.75; // Faces WNW toward approaching traffic

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 4.0, 0.07), darkPostMat);
    post.position.y = 0.8; // sunk 1.2m
    post.castShadow = true;
    pg.add(post);

    const pedMat = new THREE.MeshStandardMaterial({ map: makePedSignTexture(), roughness: 0.45 });
    const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.03), [
      darkPostMat, darkPostMat, darkPostMat, darkPostMat, pedMat, metalPoleMat,
    ]);
    diamond.position.set(0, 2.55, 0.04);
    diamond.rotation.z = Math.PI / 4;
    diamond.castShadow = true;
    pg.add(diamond);

    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.03), new THREE.MeshStandardMaterial({ color: '#e8c41c', roughness: 0.45 }));
    plaque.position.set(0, 1.85, 0.04);
    pg.add(plaque);
    group.add(pg);
  }

  // 6d. South Verge Diamond Warning Sign (sv_180, sv_240)
  {
    const wx = -196.8;
    const wz = 180.8;
    const wy = getHeight(wx, wz);
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = -Math.PI / 2; // Faces westbound / shows metallic back to sv_180

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.6, 0.06), darkPostMat);
    post.position.y = 0.65;
    wg.add(post);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.03), [
      darkPostMat, darkPostMat, darkPostMat, darkPostMat,
      new THREE.MeshStandardMaterial({ color: '#e8c41c', roughness: 0.45 }),
      metalPoleMat,
    ]);
    plate.position.set(0, 2.25, 0.03);
    plate.rotation.z = Math.PI / 4;
    plate.castShadow = true;
    wg.add(plate);
    group.add(wg);
  }

  // 6e. Yield Sign near WSW Campus Rd / West Ave junction (sv_240, sv_300)
  {
    const yx = -225.2;
    const yz = 175.8;
    const yy = getHeight(yx, yz);
    const yg = new THREE.Group();
    yg.position.set(yx, yy, yz);
    yg.rotation.y = 0.85;

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.5, 0.06), darkPostMat);
    post.position.y = 0.6;
    yg.add(post);

    const yieldMat = new THREE.MeshStandardMaterial({ map: makeYieldTexture(), transparent: true, alphaTest: 0.2, roughness: 0.45, side: THREE.DoubleSide });
    const tri = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), yieldMat);
    tri.position.set(0, 2.25, 0.05);
    yg.add(tri);
    group.add(yg);
  }

  // 6f. Short Stone/Concrete Slope Steps + Small Post Sign on North Side ESE (sv_60, sv_120)
  {
    const stepGeo = new THREE.BoxGeometry(1.6, 1.5, 0.42);
    const baseX = -163.5;
    const baseZ = 179.2;
    const dirX = 0.55;
    const dirZ = -0.83;
    const yaw = Math.atan2(dirX, dirZ);
    for (let i = 0; i < 4; i++) {
      const sx = baseX + dirX * i * 0.44;
      const sz = baseZ + dirZ * i * 0.44;
      const sy = getHeight(sx, sz);
      const step = new THREE.Mesh(stepGeo, stoneStepMat);
      step.position.set(sx, sy - 0.62, sz); // top ~0.13m above ground, sunk 1.37m
      step.rotation.y = yaw;
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
    }

    // Small round metal sign post near north sidewalk ESE
    const spx = -167.2;
    const spz = 176.2;
    const spy = getHeight(spx, spz);
    const spg = new THREE.Group();
    spg.position.set(spx, spy, spz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 6), darkPostMat);
    post.position.y = 0.6;
    spg.add(post);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.03), whitePaintMat);
    sign.position.set(0, 2.05, 0);
    sign.rotation.y = 0.6;
    spg.add(sign);
    group.add(spg);
  }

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
        lampLensMat.emissiveIntensity += (glowTarget - lampLensMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
