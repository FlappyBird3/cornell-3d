import * as THREE from 'three';

function createFacadeTextures(wallHex, trimHex, windowStyle) {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const ce = document.createElement('canvas');
  ce.width = W;
  ce.height = H;
  const ectx = ce.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  // Base facade wall color
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, W, H);

  // Fine architectural masonry / panel texture
  const isModern = windowStyle === 'modern_curtain';
  if (isModern) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < H; y += 64) ctx.fillRect(0, y, W, 3);
    for (let x = 0; x < W; x += 32) ctx.fillRect(x, 0, 2, H);
  } else if (windowStyle === 'gothic_lancet' || windowStyle === 'roman_arched') {
    // Authentic warm multi-tone coursed Ithaca Llenroc fieldstone ashlar blocks (matched to Stone Row, Balch & Law School Street View!)
    const tones = ['rgba(162,152,135,0.52)', 'rgba(138,130,116,0.48)', 'rgba(178,166,144,0.46)', 'rgba(122,118,108,0.45)'];
    for (let y = 0; y < H; y += 12) {
      let x = ((y / 12) % 2) * -18;
      let idx = y;
      while (x < W) {
        const bw = 26 + ((idx * 17) % 28);
        ctx.fillStyle = tones[idx % tones.length];
        ctx.fillRect(x + 1, y + 1, bw - 2, 10);
        x += bw;
        idx++;
      }
      ctx.fillStyle = 'rgba(225,218,205,0.28)';
      ctx.fillRect(0, y, W, 1);
    }
  } else {
    // Subtle horizontal stone/brick courses
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let y = 0; y < H; y += 16) ctx.fillRect(0, y, W, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 8; y < H; y += 16) ctx.fillRect(0, y, W, 1);
  }

  if (windowStyle === 'windowless') {
    // Architectural vertical concrete/brick ribs only
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let x = 0; x < W; x += 32) ctx.fillRect(x, 0, 6, H);
  } else if (windowStyle === 'modern_curtain') {
    // Architectural sky-reflective glass curtain wall with crisp aluminum mullions (matched to Weill Hall & Gates Street View!)
    const floors = 4;
    const fH = H / floors;
    for (let r = 0; r < floors; r++) {
      const wy = r * fH + 22;
      const wh = fH - 34;
      // Crisp spandrel wall band in actual building wallColor + metallic trim line
      ctx.fillStyle = wallHex;
      ctx.fillRect(0, r * fH, W, 22);
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, r * fH + 19, W, 3);
      // Sky-reflective blue-slate curtain glass ribbon
      const grad = ctx.createLinearGradient(0, wy, 0, wy + wh);
      grad.addColorStop(0, '#5a7e9e');
      grad.addColorStop(0.55, '#3b5875');
      grad.addColorStop(1, '#2a3f56');
      ctx.fillStyle = grad;
      ctx.fillRect(0, wy, W, wh);
      // Vertical mullions & subtle warm lit interior offices
      const panes = 8;
      const pW = W / panes;
      for (let col = 0; col < panes; col++) {
        const px = col * pW;
        const lit = ((r * 11 + col * 7) % 6) === 0;
        if (lit) {
          ectx.fillStyle = '#ffe5b8';
          ectx.fillRect(px + 4, wy + 4, pW - 8, wh - 8);
        }
        ctx.fillStyle = trimHex;
        ctx.fillRect(px, wy, 4, wh);
      }
    }
  } else {
    // Collegiate architectural windows: proportioned, recessed, framed with sills & lintels
    const floors = 4;
    const cols = 6;
    const fH = H / floors;
    const cW = W / cols;

    for (let r = 0; r < floors; r++) {
      // Subtle floor belt course
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, r * fH, W, 3);
      ctx.fillStyle = trimHex;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(0, r * fH + 3, W, 3);
      ctx.globalAlpha = 1.0;

      for (let col = 0; col < cols; col++) {
        const cx = col * cW + cW * 0.5;
        const winW = windowStyle === 'gothic_lancet' ? cW * 0.34
          : windowStyle === 'brutalist_slit' ? cW * 0.28
          : cW * 0.44;
        const winH = windowStyle === 'classical_tall' ? fH * 0.62 : fH * 0.56;
        const wx = cx - winW * 0.5;
        const wy = r * fH + (fH - winH) * 0.52;

        // Window lintel & sill in trimColor
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx - 4, wy - 6, winW + 8, 6);
        ctx.fillRect(wx - 5, wy + winH, winW + 10, 6);

        // Deep dark window frame recess
        ctx.fillStyle = '#181c24';
        if (windowStyle === 'roman_arched' || windowStyle === 'gothic_lancet') {
          ctx.beginPath();
          ctx.arc(cx, wy + winW * 0.5, winW * 0.5, Math.PI, 0);
          ctx.lineTo(wx + winW, wy + winH);
          ctx.lineTo(wx, wy + winH);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(wx, wy, winW, winH);
        }

        // Subtle warm interior glow on ~30% of windows only
        const lit = ((r * 13 + col * 17) % 10) < 3;
        if (lit) {
          ectx.fillStyle = '#ffdfa0';
          ectx.fillRect(wx + 4, wy + 6, winW - 8, winH - 10);
        }

        // Fine window muntins/mullions
        ctx.fillStyle = trimHex;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(cx - 1, wy + 2, 2, winH - 2);
        ctx.fillRect(wx + 2, wy + winH * 0.5, winW - 4, 2);
        ctx.globalAlpha = 1.0;
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(ce);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

function createRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  // Light-medium weathered Ithaca asphalt (matched to Campus Rd & Feeney Way Street View)
  ctx.fillStyle = '#4a4d54';
  ctx.fillRect(0, 0, 128, 128);
  // Crisp white bike-lane edge lines
  ctx.fillStyle = 'rgba(240,242,245,0.85)';
  ctx.fillRect(6, 0, 3, 128);
  ctx.fillRect(119, 0, 3, 128);
  // Double yellow center lines
  ctx.fillStyle = '#e8ba32';
  ctx.fillRect(60, 0, 3, 128);
  ctx.fillRect(65, 0, 3, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Build a world-space UV-mapped wall mesh around a polygon footprint so windows never stretch
function createWallRingGeometry(pts, baseY, height) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const tileW = 18.0; // 18m horizontal repeat (6 windows = 3m per bay)
  const tileH = 14.5; // 14.5m vertical repeat (4 stories = 3.6m per story)

  const n = pts.length;
  // Determine polygon centroid & winding so normals ALWAYS point outward
  let area = 0;
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % n];
    area += (x0 * z1 - x1 * z0);
    cx += x0;
    cz += z0;
  }
  cx /= n;
  cz /= n;
  const flip = area < 0;

  let uAcc = 0;
  for (let i = 0; i < n; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % n];
    const [x0, z0] = flip ? p1 : p0;
    const [x1, z1] = flip ? p0 : p1;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.2) continue;

    // Guaranteed outward normal (verified against centroid)
    let nx = dz / segLen;
    let nz = -dx / segLen;
    const mx = (x0 + x1) * 0.5 - cx;
    const mz = (z0 + z1) * 0.5 - cz;
    if (nx * mx + nz * mz < 0) {
      nx = -nx;
      nz = -nz;
    }

    const u0 = uAcc / tileW;
    const u1 = (uAcc + segLen) / tileW;
    const v0 = 0;
    const v1 = height / tileH;
    uAcc += segLen;

    const y0 = baseY;
    const y1 = baseY + height;

    positions.push(
      x0, y0, z0,
      x1, y0, z1,
      x1, y1, z1,
      x0, y0, z0,
      x1, y1, z1,
      x0, y1, z0
    );
    for (let k = 0; k < 6; k++) normals.push(nx, 0, nz);
    uvs.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

// Build a pitched hip / mansard / gable roof directly over an arbitrary polygon footprint
function createPitchedRoofGeometry(pts, eaveY, ridgeH, roofStyle) {
  const n = pts.length;
  let cx = 0, cz = 0;
  for (const [x, z] of pts) { cx += x; cz += z; }
  cx /= n;
  cz /= n;

  // Compute principal axis for nice ridge line on rectangular buildings
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;

  // Slightly overhang eaves by 0.45m outward from centroid
  const eavePts = pts.map(([x, z]) => {
    const dx = x - cx;
    const dz = z - cz;
    const d = Math.hypot(dx, dz) || 1;
    return [x + (dx / d) * 0.45, z + (dz / d) * 0.45];
  });

  const positions = [];
  const topY = eaveY + ridgeH;

  if (roofStyle === 'mansard') {
    // Steep sloped skirt tapering inward 22% to a flat cap
    const capPts = eavePts.map(([x, z]) => [cx + (x - cx) * 0.78, cz + (z - cz) * 0.78]);
    for (let i = 0; i < n; i++) {
      const a0 = eavePts[i];
      const a1 = eavePts[(i + 1) % n];
      const b0 = capPts[i];
      const b1 = capPts[(i + 1) % n];
      positions.push(
        a0[0], eaveY, a0[1],
        a1[0], eaveY, a1[1],
        b1[0], topY, b1[1],
        a0[0], eaveY, a0[1],
        b1[0], topY, b1[1],
        b0[0], topY, b0[1]
      );
      // Cap triangle fan
      positions.push(cx, topY, cz, b0[0], topY, b0[1], b1[0], topY, b1[1]);
    }
  } else {
    // Hip / gable / gothic_steep: ridge line along longer axis
    const ridgeHalf = Math.max(0, Math.abs(spanX - spanZ) * 0.28);
    const alongX = spanX >= spanZ;
    for (let i = 0; i < n; i++) {
      const a0 = eavePts[i];
      const a1 = eavePts[(i + 1) % n];
      const mx = (a0[0] + a1[0]) * 0.5;
      const mz = (a0[1] + a1[1]) * 0.5;
      let rx = cx, rz = cz;
      if (alongX) rx = Math.max(cx - ridgeHalf, Math.min(cx + ridgeHalf, mx));
      else rz = Math.max(cz - ridgeHalf, Math.min(cz + ridgeHalf, mz));
      positions.push(
        a0[0], eaveY, a0[1],
        a1[0], eaveY, a1[1],
        rx, topY, rz
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

// Buildings that have full bespoke custom 3D models in src/world/regions/*.js
const CUSTOM_HERO_BUILDINGS = [
  'mcgraw tower',
  'uris library',
  'olin library',
  'bill and melinda gates hall',
  'duffield hall',
  'bradfield hall',
  'schoellkopf crescent',
  'schoellkopf pressbox',
  'barton hall',
  'lynah rink',
  'risley hall',
  'balch hall',
  'baker tower',
  'herbert f. johnson',
  'johnson museum',
  'sage chapel',
  'willard straight hall',
  'sibley hall',
  'mary donlon hall',
  'toni morrison hall',
  'morrison dining',
  'robert purcell community center',
  'appel commons',
  'bailey hall',
  'mann library',
  'the statler hotel',
  'stocking hall',
];

export class CampusBuilder {
  constructor(campusData, terrain, buildingCatalog = {}) {
    this.data = campusData;
    this.terrain = terrain;
    this.catalog = buildingCatalog || {};
    this.group = new THREE.Group();
    this.windowMaterials = [];
    this.facadeCache = new Map();
    this.roadMaterial = null;
    this.foliageMesh = null;
    this.foliageMat = null;
    this.buildingColliders = [];

    this._buildRoads();
    this._buildSteps();
    this._buildBuildings();
    this._buildTrees();
  }

  _getFacadeMaterial(wallHex, trimHex, windowStyle) {
    const key = `${wallHex}|${trimHex}|${windowStyle}`;
    if (this.facadeCache.has(key)) return this.facadeCache.get(key);
    const { map, emissiveMap } = createFacadeTextures(wallHex, trimHex, windowStyle);
    const mat = new THREE.MeshStandardMaterial({
      map,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap,
      emissiveIntensity: 0.55,
      roughness: windowStyle === 'modern_curtain' ? 0.35 : 0.84,
      metalness: windowStyle === 'modern_curtain' ? 0.42 : 0.06,
      side: THREE.DoubleSide,
    });
    this.facadeCache.set(key, mat);
    this.windowMaterials.push(mat);
    return mat;
  }

  _buildGreens() {
    const quadMat = new THREE.MeshStandardMaterial({
      color: '#436e38',
      roughness: 0.94,
    });
    for (const g of this.data.greens) {
      if (!g.p || g.p.length < 3) continue;
      if ((g.n || '').toLowerCase().includes('schoellkopf')) continue;
      const shape = new THREE.Shape();
      shape.moveTo(g.p[0][0], -g.p[0][1]);
      for (let i = 1; i < g.p.length; i++) shape.lineTo(g.p[i][0], -g.p[i][1]);
      shape.closePath();
      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, this.terrain.getHeight(pos.getX(i), pos.getZ(i)) + 0.14);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, quadMat);
      m.receiveShadow = true;
      this.group.add(m);
    }
  }

  _buildRoads() {
    const roadTex = createRoadTexture();
    this.roadMaterial = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.85,
      metalness: 0.08,
    });
    const pathMat = new THREE.MeshLambertMaterial({
      color: '#9b9890',
    });
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: '#32353d',
      roughness: 0.8,
    });

    const roadPositions = [];
    const roadNormals = [];
    const roadUvs = [];
    const pathPositions = [];
    const pathNormals = [];

    const addRibbon = (pts, width, yOff, isRoad) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i];
        const [bx, bz] = pts[i + 1];
        const totalLen = Math.hypot(bx - ax, bz - az);
        if (totalLen < 0.4) continue;
        // Subdivide every ~6m so roads & paths hug the 256x256 USGS 3DEP LiDAR hills smoothly
        const segs = Math.max(1, Math.ceil(totalLen / 6.0));
        const nx = (-(bz - az) / totalLen) * (width * 0.5);
        const nz = ((bx - ax) / totalLen) * (width * 0.5);

        let vAcc = 0;
        for (let s = 0; s < segs; s++) {
          const t0 = s / segs;
          const t1 = (s + 1) / segs;
          const x0 = ax + (bx - ax) * t0;
          const z0 = az + (bz - az) * t0;
          const x1 = ax + (bx - ax) * t1;
          const z1 = az + (bz - az) * t1;
          const segLen = totalLen / segs;

          const y0L = this.terrain.getHeight(x0 - nx, z0 - nz) + yOff;
          const y0R = this.terrain.getHeight(x0 + nx, z0 + nz) + yOff;
          const y1L = this.terrain.getHeight(x1 - nx, z1 - nz) + yOff;
          const y1R = this.terrain.getHeight(x1 + nx, z1 + nz) + yOff;

          const v0 = [x0 - nx, y0L, z0 - nz];
          const v1 = [x0 + nx, y0R, z0 + nz];
          const v2 = [x1 + nx, y1R, z1 + nz];
          const v3 = [x1 - nx, y1L, z1 - nz];

          if (isRoad) {
            const v0u = vAcc;
            const v1u = vAcc + segLen / 10;
            vAcc = v1u;
            roadPositions.push(...v0, ...v1, ...v2, ...v0, ...v2, ...v3);
            for (let k = 0; k < 6; k++) roadNormals.push(0, 1, 0);
            roadUvs.push(0, v0u, 1, v0u, 1, v1u, 0, v0u, 1, v1u, 0, v1u);
          } else {
            pathPositions.push(...v0, ...v1, ...v2, ...v0, ...v2, ...v3);
            for (let k = 0; k < 6; k++) pathNormals.push(0, 1, 0);
          }
        }
      }
    };

    for (const r of this.data.roads) {
      if (!r.p || r.p.length < 2) continue;
      if (r.b) {
        const [x0, z0] = r.p[0];
        const [x1, z1] = r.p[r.p.length - 1];
        const yBridge = Math.max(this.terrain.getHeight(x0, z0), this.terrain.getHeight(x1, z1)) + 0.5;
        for (let i = 0; i < r.p.length - 1; i++) {
          const [ax, az] = r.p[i];
          const [bx, bz] = r.p[i + 1];
          const len = Math.hypot(bx - ax, bz - az);
          if (len < 0.5) continue;
          const bGeo = new THREE.BoxGeometry(r.w, 0.8, len + 0.6);
          const bMesh = new THREE.Mesh(bGeo, bridgeMat);
          bMesh.position.set((ax + bx) * 0.5, yBridge, (az + bz) * 0.5);
          bMesh.rotation.y = Math.atan2(bx - ax, bz - az);
          bMesh.castShadow = true;
          bMesh.receiveShadow = true;
          this.group.add(bMesh);
        }
      } else if (r.k === 'road') {
        // Crisp 3D asphalt streets with double-yellow centerlines & white bike-lane stripes
        addRibbon(r.p, r.w, 0.22, true);
      } else if (r.k === 'path') {
        // Crisp 3D campus concrete walkways hugging the 256x256 USGS 3DEP LiDAR terrain
        addRibbon(r.p, Math.max(1.8, Math.min(r.w || 2.4, 3.2)), 0.16, false);
      }
    }

    if (roadPositions.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(roadNormals, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
      const mesh = new THREE.Mesh(geo, this.roadMaterial);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }

    if (pathPositions.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pathPositions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(pathNormals, 3));
      const mesh = new THREE.Mesh(geo, pathMat);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
  }

  _buildSteps() {
    const stepsList = this.data.steps;
    if (!stepsList || !stepsList.length) return;

    const treadPos = [];
    const cheekPos = [];
    const railPos = [];

    const pushBox = (arr, cx, cy, cz, w, h, d, ux, uz, rx, rz) => {
      // Oriented box with local axes: right=(rx,0,rz)*w/2, up=(0,1,0)*h/2, fwd=(ux,0,uz)*d/2
      const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
      const p = (sx, sy, sz) => [
        cx + sx * hw * rx + sz * hd * ux,
        cy + sy * hh,
        cz + sx * hw * rz + sz * hd * uz,
      ];
      const v000 = p(-1, -1, -1), v100 = p(1, -1, -1), v110 = p(1, 1, -1), v010 = p(-1, 1, -1);
      const v001 = p(-1, -1, 1),  v101 = p(1, -1, 1),  v111 = p(1, 1, 1),  v011 = p(-1, 1, 1);
      const quad = (a, b, c, e) => {
        arr.push(...a, ...b, ...c, ...a, ...c, ...e);
      };
      quad(v010, v110, v111, v011); // top
      quad(v001, v101, v111, v011); // front
      quad(v100, v000, v010, v110); // back
      quad(v000, v001, v011, v010); // left
      quad(v101, v100, v110, v111); // right
    };

    const pushSlopedBeam = (arr, ax, ay, az, bx, by, bz, halfW, halfH, rx, rz) => {
      const aL0 = [ax - rx * halfW, ay - halfH, az - rz * halfW];
      const aR0 = [ax + rx * halfW, ay - halfH, az + rz * halfW];
      const aR1 = [ax + rx * halfW, ay + halfH, az + rz * halfW];
      const aL1 = [ax - rx * halfW, ay + halfH, az - rz * halfW];
      const bL0 = [bx - rx * halfW, by - halfH, bz - rz * halfW];
      const bR0 = [bx + rx * halfW, by - halfH, bz + rz * halfW];
      const bR1 = [bx + rx * halfW, by + halfH, bz + rz * halfW];
      const bL1 = [bx - rx * halfW, by + halfH, bz - rz * halfW];
      const quad = (p0, p1, p2, p3) => arr.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
      quad(aL1, aR1, bR1, bL1); // top
      quad(aR0, aL0, bL0, bR0); // bottom
      quad(aL0, aL1, bL1, bL0); // left
      quad(aR1, aR0, bR0, bR1); // right
    };

    for (const st of stepsList) {
      if (!st.p || st.p.length < 2) continue;
      const w = st.w || 2.6;
      const hasRail = st.hr !== 0;

      for (let i = 0; i < st.p.length - 1; i++) {
        const [x0, z0] = st.p[i];
        const [x1, z1] = st.p[i + 1];
        const dx = x1 - x0;
        const dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        if (len < 0.8) continue;

        const ux = dx / len;
        const uz = dz / len;
        const rx = -uz;
        const rz = ux;

        const y0 = this.terrain.getHeight(x0, z0);
        const y1 = this.terrain.getHeight(x1, z1);
        const dy = y1 - y0;

        // Number of individual stone steps along this flight (~0.38m tread or tagged step_count)
        const nSteps = Math.max(3, Math.min(70, Math.round(len / 0.42)));
        const treadD = (len / nSteps) + 0.08;
        const riserH = Math.max(0.28, Math.abs(dy) / nSteps + 0.35);

        for (let s = 0; s < nSteps; s++) {
          const frac = (s + 0.5) / nSteps;
          const sx = x0 + dx * frac;
          const sz = z0 + dz * frac;
          const sy = this.terrain.getHeight(sx, sz) + 0.22;
          pushBox(treadPos, sx, sy - riserH * 0.5, sz, w, riserH, treadD, ux, uz, rx, rz);
        }

        // Flanking Ithaca bluestone/limestone cheek walls hugging the slope
        for (const side of [-1, 1]) {
          const ox = rx * side * (w * 0.5 + 0.16);
          const oz = rz * side * (w * 0.5 + 0.16);
          pushSlopedBeam(
            cheekPos,
            x0 + ox, y0 + 0.15, z0 + oz,
            x1 + ox, y1 + 0.15, z1 + oz,
            0.16, 0.52, rx, rz
          );
        }

        // Dark wrought-iron handrails & stanchion posts
        if (hasRail) {
          const railOffsets = w >= 3.8 ? [-w * 0.5 - 0.04, 0, w * 0.5 + 0.04] : [-w * 0.5 - 0.04, w * 0.5 + 0.04];
          for (const roff of railOffsets) {
            const ox = rx * roff;
            const oz = rz * roff;
            // Top bar
            pushSlopedBeam(
              railPos,
              x0 + ox, y0 + 1.12, z0 + oz,
              x1 + ox, y1 + 1.12, z1 + oz,
              0.035, 0.035, rx, rz
            );
            // Mid bar
            pushSlopedBeam(
              railPos,
              x0 + ox, y0 + 0.68, z0 + oz,
              x1 + ox, y1 + 0.68, z1 + oz,
              0.022, 0.022, rx, rz
            );
            // Vertical posts every ~2.6m
            const nPosts = Math.max(2, Math.ceil(len / 2.6) + 1);
            for (let p = 0; p < nPosts; p++) {
              const frac = p / (nPosts - 1);
              const px = x0 + dx * frac + ox;
              const pz = z0 + dz * frac + oz;
              const py = this.terrain.getHeight(px, pz) + 0.62;
              pushBox(railPos, px, py, pz, 0.055, 1.05, 0.055, ux, uz, rx, rz);
            }
          }
        }
      }
    }

    const addBatched = (posArr, colorHex) => {
      if (!posArr.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      geo.computeVertexNormals();
      const mat = new THREE.MeshLambertMaterial({ color: colorHex });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };

    addBatched(treadPos, '#a8a49a'); // Ithaca bluestone / weathered concrete treads
    addBatched(cheekPos, '#7a756b'); // Llenroc stone stair cheek walls
    addBatched(railPos,  '#22252a'); // Dark wrought-iron Cornell handrails
  }

  _defaultSpecFor(b) {
    const defaults = {
      stone:    { wallColor: '#8d897f', trimColor: '#cfc9bc', roofColor: '#454a52', roofStyle: 'mansard',      windowStyle: 'roman_arched',   stories: 3.5 },
      brick:    { wallColor: '#984438', trimColor: '#dfd8c8', roofColor: '#3f444c', roofStyle: 'hip',          windowStyle: 'brick_punched',  stories: 3.5 },
      modern:   { wallColor: '#b7c2cd', trimColor: '#2d333b', roofColor: '#2c3138', roofStyle: 'flat_parapet', windowStyle: 'modern_curtain', stories: 4 },
      dorm:     { wallColor: '#9f5746', trimColor: '#e4dfd2', roofColor: '#43474f', roofStyle: 'gable',        windowStyle: 'brick_punched',  stories: 3 },
      academic: { wallColor: '#b8ae9e', trimColor: '#e0d9ca', roofColor: '#41464f', roofStyle: 'hip',          windowStyle: 'classical_tall', stories: 3.5 },
      athletic: { wallColor: '#84888f', trimColor: '#d8d5ce', roofColor: '#30343b', roofStyle: 'flat_parapet', windowStyle: 'brutalist_slit', stories: 3 },
      landmark: { wallColor: '#a89f91', trimColor: '#dcd6c8', roofColor: '#484d57', roofStyle: 'hip',          windowStyle: 'classical_tall', stories: 3.5 },
    };
    return defaults[b.s] || defaults.academic;
  }

  _buildBuildings() {
    const plinthMat = new THREE.MeshStandardMaterial({ color: '#7d786d', roughness: 0.9, side: THREE.DoubleSide });
    const roofMatCache = new Map();
    const trimMatCache = new Map();

    const getRoofMat = (hex) => {
      if (!roofMatCache.has(hex)) {
        roofMatCache.set(hex, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.82, metalness: 0.08, side: THREE.DoubleSide }));
      }
      return roofMatCache.get(hex);
    };
    const getTrimMat = (hex) => {
      if (!trimMatCache.has(hex)) {
        trimMatCache.set(hex, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72, metalness: 0.06 }));
      }
      return trimMatCache.get(hex);
    };

    for (const b of this.data.buildings) {
      if (!b.p || b.p.length < 3) continue;
      const nameLower = (b.n || '').toLowerCase();
      if (CUSTOM_HERO_BUILDINGS.some((s) => nameLower.includes(s))) continue;

      const spec = (b.n && this.catalog[b.n]) ? this.catalog[b.n] : this._defaultSpecFor(b);
      const wallColor = spec.wallColor || '#b8ae9e';
      const trimColor = spec.trimColor || '#dfd9cb';
      const roofColor = spec.roofColor || '#444952';
      const roofStyle = spec.roofStyle || 'hip';
      const windowStyle = spec.windowStyle || 'classical_tall';
      const stories = Number(spec.stories) || Math.max(2, b.h / 3.6);
      const wallH = Math.max(5.5, Math.min(48, stories * 3.65));

      let minH = Infinity, maxH = -Infinity;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [px, pz] of b.p) {
        const h = this.terrain.getHeight(px, pz);
        if (h < minH) minH = h;
        if (h > maxH) maxH = h;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }

      const slopeDrop = maxH - minH;
      const sink = Math.max(3.5, slopeDrop + 3.0);
      const baseY = maxH - sink;
      const eaveY = maxH + wallH;

      // 1. Stone foundation plinth capped cleanly below wallBottom (zero z-fighting!)
      const shape = new THREE.Shape();
      shape.moveTo(b.p[0][0], -b.p[0][1]);
      for (let i = 1; i < b.p.length; i++) shape.lineTo(b.p[i][0], -b.p[i][1]);
      shape.closePath();

      const wallBottom = minH - 0.6;
      const plinthH = Math.max(2.5, (wallBottom - baseY) + 0.05);
      const plinthGeo = new THREE.ExtrudeGeometry(shape, { depth: plinthH, bevelEnabled: false });
      plinthGeo.rotateX(-Math.PI / 2);
      const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
      plinthMesh.position.y = wallBottom - plinthH;
      plinthMesh.receiveShadow = true;
      this.group.add(plinthMesh);

      // 2. World-space UV architectural walls extending cleanly down hillside slopes (zero floating gaps or z-fighting!)
      const wallTotalH = eaveY - wallBottom;
      const wallGeo = createWallRingGeometry(b.p, wallBottom, wallTotalH);
      const wallMat = this._getFacadeMaterial(wallColor, trimColor, windowStyle);
      const wallMesh = new THREE.Mesh(wallGeo, wallMat);
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      this.group.add(wallMesh);

      // 3. Cornice / roofline trim slab
      const corniceGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.65, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.35, bevelSegments: 1 });
      corniceGeo.rotateX(-Math.PI / 2);
      const corniceMesh = new THREE.Mesh(corniceGeo, getTrimMat(trimColor));
      corniceMesh.position.y = eaveY - 0.1;
      corniceMesh.castShadow = true;
      this.group.add(corniceMesh);

      // 4. Authentic 3D roofline geometry
      const span = Math.min(maxX - minX, maxZ - minZ);
      if (roofStyle === 'flat_parapet' || roofStyle === 'modern_cantilever') {
        const capGeo = new THREE.ShapeGeometry(shape);
        capGeo.rotateX(-Math.PI / 2);
        const capMesh = new THREE.Mesh(capGeo, getRoofMat(roofColor));
        capMesh.position.y = eaveY + 0.56;
        capMesh.receiveShadow = true;
        this.group.add(capMesh);

        // Rooftop architectural penthouse on larger flat buildings
        if (span > 16) {
          const pent = new THREE.Mesh(
            new THREE.BoxGeometry(Math.min(14, (maxX - minX) * 0.35), 2.8, Math.min(12, (maxZ - minZ) * 0.35)),
            getTrimMat(trimColor)
          );
          pent.position.set((minX + maxX) * 0.5, eaveY + 1.9, (minZ + maxZ) * 0.5);
          pent.castShadow = true;
          this.group.add(pent);
        }
      } else {
        const ridgeH = roofStyle === 'gothic_steep'
          ? Math.min(9.5, Math.max(3.8, span * 0.32))
          : roofStyle === 'mansard'
            ? Math.min(5.2, Math.max(2.6, span * 0.18))
            : Math.min(7.2, Math.max(2.6, span * 0.22));
        const roofGeo = createPitchedRoofGeometry(b.p, eaveY + 0.5, ridgeH, roofStyle);
        const roofMesh = new THREE.Mesh(roofGeo, getRoofMat(roofColor));
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        this.group.add(roofMesh);
      }

      // 5. Classical columned portico on buildings that have one (Goldwin Smith faces WEST onto Arts Quad!)
      if (spec.hasPortico && span > 14) {
        const cx = (minX + maxX) * 0.5;
        const cz = (minZ + maxZ) * 0.5;
        const portico = new THREE.Group();
        const isGoldwin = nameLower.includes('goldwin smith');
        const isWideX = !isGoldwin && ((maxX - minX) >= (maxZ - minZ));
        const px = isWideX ? cx : minX - 2.4;
        const pz = isWideX ? maxZ + 2.2 : cz;
        const py = this.terrain.getHeight(px, pz);
        portico.position.set(px, py, pz);
        if (!isWideX) portico.rotation.y = -Math.PI / 2;

        const colH = Math.min(wallH * 0.78, 9.5);
        const trimM = getTrimMat(trimColor);
        const step = new THREE.Mesh(new THREE.BoxGeometry(11, 1.2, 4.4), trimM);
        step.position.y = 0.4;
        portico.add(step);
        for (const ox of [-4.2, -1.4, 1.4, 4.2]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, colH, 10), trimM);
          col.position.set(ox, colH * 0.5 + 0.8, 0.8);
          col.castShadow = true;
          portico.add(col);
        }
        const entab = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.1, 4.6), trimM);
        entab.position.set(0, colH + 1.2, 0);
        portico.add(entab);
        const pedShape = new THREE.Shape();
        pedShape.moveTo(-5.8, 0);
        pedShape.lineTo(5.8, 0);
        pedShape.lineTo(0, 2.4);
        pedShape.closePath();
        const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 4.4, bevelEnabled: false });
        pedGeo.translate(0, 0, -2.2);
        const ped = new THREE.Mesh(pedGeo, trimM);
        ped.position.set(0, colH + 1.7, 0);
        portico.add(ped);

        this.group.add(portico);
      }

      // 6. Real 3D Era-Specific Architectural Relief (buttresses, modern fins/floor slabs, pilasters, dormers)
      //    + Engraved 3D Building Name Plaque on every named Cornell building!
      this._addEraReliefAndSign(b, spec, baseY + sink, wallH, eaveY, getTrimMat(trimColor), getRoofMat(roofColor));

      this.buildingColliders.push({
        minX, maxX, minZ, maxZ,
        topY: eaveY + 3,
        name: b.n || '',
      });
    }
  }

  _addEraReliefAndSign(b, spec, wallBaseY, wallH, eaveY, trimMat, roofMat) {
    const pts = b.p;
    const n = pts.length;
    if (n < 3) return;

    const winStyle = spec.windowStyle || 'classical_tall';
    const roofStyle = spec.roofStyle || 'hip';
    const isGothic = winStyle === 'gothic_lancet' || roofStyle === 'gothic_steep';
    const isModern = winStyle === 'modern_curtain' || roofStyle === 'modern_cantilever';
    const isClassical = winStyle === 'classical_tall' || winStyle === 'roman_arched';

    // Determine polygon winding for outward normals
    let area = 0;
    for (let i = 0; i < n; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[(i + 1) % n];
      area += (x0 * z1 - x1 * z0);
    }
    const flip = area < 0;

    let longestLen = 0;
    let bestEdge = null;
    const finMat = isModern
      ? new THREE.MeshStandardMaterial({ color: spec.trimColor || '#c5ccd4', roughness: 0.35, metalness: 0.65 })
      : trimMat;

    for (let i = 0; i < n; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % n];
      const [x0, z0] = flip ? p1 : p0;
      const [x1, z1] = flip ? p0 : p1;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 6.0) continue;

      const nx = dz / len;
      const nz = -dx / len;
      const angle = Math.atan2(dx, dz);

      if (len > longestLen) {
        longestLen = len;
        bestEdge = { x0, z0, x1, z1, nx, nz, len, angle };
      }

      // Era-specific 3D wall relief along major facades
      if (isGothic && len >= 10) {
        // 3D projecting stone buttresses every ~8m
        const count = Math.min(8, Math.floor(len / 8.5));
        for (let k = 1; k <= count; k++) {
          const t = k / (count + 1);
          const bx = x0 + dx * t + nx * 0.38;
          const bz = z0 + dz * t + nz * 0.38;
          const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.75, wallH * 0.94, 0.72), trimMat);
          buttress.position.set(bx, wallBaseY + wallH * 0.47, bz);
          buttress.rotation.y = angle;
          buttress.castShadow = true;
          this.group.add(buttress);
        }
      } else if (isModern && len >= 12) {
        // 3D protruding horizontal floor-slab ledges + vertical architectural sun-shade fins
        const floors = Math.min(6, Math.max(2, Math.round(wallH / 3.8)));
        for (let f = 1; f < floors; f++) {
          const fy = wallBaseY + (wallH / floors) * f;
          const slab = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, len * 0.98), finMat);
          slab.position.set((x0 + x1) * 0.5 + nx * 0.2, fy, (z0 + z1) * 0.5 + nz * 0.2);
          slab.rotation.y = angle;
          this.group.add(slab);
        }
        const fins = Math.min(9, Math.floor(len / 6.5));
        for (let k = 1; k <= fins; k++) {
          const t = k / (fins + 1);
          const fx = x0 + dx * t + nx * 0.28;
          const fz = z0 + dz * t + nz * 0.28;
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, wallH * 0.96, 0.16), finMat);
          fin.position.set(fx, wallBaseY + wallH * 0.48, fz);
          fin.rotation.y = angle;
          this.group.add(fin);
        }
      } else if (isClassical && len >= 14) {
        // 3D vertical limestone pilasters at bay intervals
        const pilCount = Math.min(6, Math.floor(len / 11));
        for (let k = 1; k <= pilCount; k++) {
          const t = k / (pilCount + 1);
          const px = x0 + dx * t + nx * 0.22;
          const pz = z0 + dz * t + nz * 0.22;
          const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH * 0.92, 0.65), trimMat);
          pil.position.set(px, wallBaseY + wallH * 0.46, pz);
          pil.rotation.y = angle;
          this.group.add(pil);
        }
      }

      // 3D Roof Dormers on historic dorms & gothic/mansard halls
      if (spec.hasDormers && len >= 14 && roofStyle !== 'flat_parapet' && roofStyle !== 'modern_cantilever') {
        const dormers = Math.min(5, Math.floor(len / 10));
        for (let k = 1; k <= dormers; k++) {
          const t = k / (dormers + 1);
          const dmx = x0 + dx * t - nx * 0.7;
          const dmz = z0 + dz * t - nz * 0.7;
          const dBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.7, 1.4), trimMat);
          dBox.position.set(dmx, eaveY + 1.35, dmz);
          dBox.rotation.y = angle;
          this.group.add(dBox);
          const dCap = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.1, 4), roofMat);
          dCap.position.set(dmx, eaveY + 2.65, dmz);
          dCap.rotation.y = angle + Math.PI / 4;
          this.group.add(dCap);
        }
      }
    }

    // Crisp 3D Building Name Plaque mounted on the main facade of every named Cornell hall!
    if (b.n && bestEdge && bestEdge.len >= 12) {
      const label = b.n.toUpperCase();
      const sc = document.createElement('canvas');
      sc.width = 512;
      sc.height = 96;
      const sctx = sc.getContext('2d');
      sctx.fillStyle = '#15161a';
      sctx.fillRect(0, 0, 512, 96);
      sctx.fillStyle = '#B31B1B';
      sctx.fillRect(0, 0, 512, 10);
      sctx.fillRect(0, 86, 512, 10);
      sctx.fillStyle = '#f5f2ea';
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      const fontSize = label.length > 26 ? 22 : label.length > 18 ? 28 : 34;
      sctx.font = `bold ${fontSize}px "JetBrains Mono", monospace`;
      sctx.fillText(label.slice(0, 34), 256, 50);

      const tex = new THREE.CanvasTexture(sc);
      tex.colorSpace = THREE.SRGBColorSpace;
      const signW = Math.min(11.0, Math.max(5.5, bestEdge.len * 0.28));
      const signH = signW * (96 / 512);
      const signMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, signH, signW),
        [
          new THREE.MeshBasicMaterial({ map: tex }),
          new THREE.MeshBasicMaterial({ map: tex }),
          trimMat, trimMat, trimMat, trimMat,
        ]
      );
      const mx = (bestEdge.x0 + bestEdge.x1) * 0.5 + bestEdge.nx * 0.45;
      const mz = (bestEdge.z0 + bestEdge.z1) * 0.5 + bestEdge.nz * 0.45;
      signMesh.position.set(mx, Math.min(eaveY - 0.8, wallBaseY + Math.max(4.5, wallH * 0.72)), mz);
      signMesh.rotation.y = bestEdge.angle;
      this.group.add(signMesh);
    }
  }

  _buildTrees() {
    const positions = [];
    let seed = 1865;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const isBlocked = (x, z) => {
      for (let i = 0; i < this.buildingColliders.length; i++) {
        const c = this.buildingColliders[i];
        if (x > c.minX - 4 && x < c.maxX + 4 && z > c.minZ - 4 && z < c.maxZ + 4) return true;
      }
      if (x > -24 && x < 55 && z > -240 && z < -30) return true;
      if (x > 445 && x < 560 && z > 350 && z < 515) return true;
      if (Math.hypot(x - 248, z + 515) < 22) return true;
      if (Math.hypot(x + 36, z - 48) < 28) return true;
      return false;
    };

    for (let attempt = 0; attempt < 2200 && positions.length < 680; attempt++) {
      const x = -580 + rand() * 1450;
      const z = -920 + rand() * 1620;
      if (isBlocked(x, z)) continue;
      const y = this.terrain.getHeight(x, z);
      const scale = 0.75 + rand() * 0.75;
      positions.push({ x, y, z, scale, rot: rand() * Math.PI * 2 });
    }

    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 3.6, 7);
    trunkGeo.translate(0, 1.8, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3b2b', roughness: 0.94 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, positions.length);
    trunks.castShadow = true;

    // Organic leafy deciduous oak/maple canopy (clustered icosahedron crown instead of pine cones!)
    const canopyMainGeo = new THREE.IcosahedronGeometry(3.1, 1);
    canopyMainGeo.scale(1.15, 0.88, 1.15);
    canopyMainGeo.translate(0, 5.4, 0);
    const canopySideGeo = new THREE.IcosahedronGeometry(2.1, 1);
    canopySideGeo.translate(1.4, 4.9, 0.9);

    this.foliageMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.86,
      flatShading: true,
    });
    const foliage = new THREE.InstancedMesh(canopyMainGeo, this.foliageMat, positions.length);
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    const foliageSide = new THREE.InstancedMesh(canopySideGeo, this.foliageMat, positions.length);
    foliageSide.castShadow = true;
    this.foliageMesh = foliage;

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    positions.forEach((p, i) => {
      dummy.position.set(p.x, p.y - 0.25, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      foliage.setMatrixAt(i, dummy.matrix);
      foliageSide.setMatrixAt(i, dummy.matrix);
      // Natural Ithaca deciduous palette (rich oak green, sunlit maple green, subtle gold-amber)
      if (i % 9 === 0) col.setHSL(0.11 + (i % 3) * 0.015, 0.55, 0.38); // early Ithaca autumn gold
      else col.setHSL(0.27 + (i % 6) * 0.014, 0.36, 0.23 + (i % 5) * 0.025);
      foliage.setColorAt(i, col);
      foliageSide.setColorAt(i, col.clone().multiplyScalar(0.92));
    });
    trunks.instanceMatrix.needsUpdate = true;
    foliage.instanceMatrix.needsUpdate = true;
    foliageSide.instanceMatrix.needsUpdate = true;
    if (foliage.instanceColor) foliage.instanceColor.needsUpdate = true;
    if (foliageSide.instanceColor) foliageSide.instanceColor.needsUpdate = true;

    this.group.add(trunks);
    this.group.add(foliage);
    this.group.add(foliageSide);
  }

  setNightGlow(intensity) {
    for (const m of this.windowMaterials) {
      m.emissiveIntensity = intensity;
    }
  }

  setWeatherVisuals(weather) {
    if (this.roadMaterial) {
      this.roadMaterial.roughness = weather === 'rain' ? 0.22 : (weather === 'winter' ? 0.72 : 0.85);
      this.roadMaterial.metalness = weather === 'rain' ? 0.42 : 0.08;
    }
    if (this.foliageMat) {
      this.foliageMat.color.set(weather === 'winter' ? '#d4e2ef' : '#ffffff');
    }
  }
}
