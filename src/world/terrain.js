import * as THREE from 'three';

// Beebe Lake shoreline + island (OSM relation 1530035, local metres from campus origin, ~1.5 m simplified).
// The source waters feed only carries Fall Creek's centerline across the lake, so the real shoreline lives here.
const BEEBE_LAKE = {
  outer: [
    [390.8, -456.6], [393.9, -455.5], [393.2, -453.1], [408.9, -445.2], [418.8, -435.8], [426.9, -421.8],
    [428, -409.4], [431.4, -409.2], [431.3, -403.7], [476.1, -403.9], [475.9, -392.2], [488.6, -394.2],
    [498.4, -390.7], [510.6, -380], [531.7, -369.5], [543.8, -358.5], [583.8, -340.4], [636.8, -308.4],
    [675.5, -266], [678.9, -247.1], [777.1, -219.9], [809.4, -219.4], [819.8, -221.4], [824.6, -226.8],
    [830.5, -225.1], [828.8, -239.7], [868.8, -278.2], [882.5, -295.6], [887.3, -306.3], [890.5, -315.3],
    [890.7, -333.5], [883.9, -345.9], [884.4, -350.7], [906, -358.2], [933, -374], [939.4, -380],
    [946.9, -408.8], [935.5, -414.4], [915.4, -412.3], [911.8, -409.7], [902.6, -412.6], [899.1, -409.7],
    [885.9, -408.8], [865.1, -401], [842.7, -396.7], [785.9, -394], [755.1, -406.2], [720.6, -432.6],
    [705.9, -439.7], [673.6, -442], [655.6, -439.3], [633.8, -439.8], [614.3, -450.7], [610.5, -461.7],
    [606.7, -464.1], [562.8, -470.3], [539.2, -469.3], [486.6, -472.1], [482.1, -474], [466.4, -494.2],
    [452.3, -500.3], [436, -498.4], [426.2, -493], [420.1, -486.8], [414.4, -472.7], [400.5, -471.6],
    [393.8, -464.8],
  ],
  holes: [[
    [757.7, -348.8], [761.1, -357.7], [766.2, -359.3], [800.6, -358.9], [832.3, -351.9], [842.7, -330.3],
    [866, -320], [868, -302.2], [865.3, -296.9], [851.2, -284.9], [823.6, -273.3], [819.9, -277.7],
    [820.6, -284.9], [815, -300.8], [809, -310.9], [800.9, -318.7], [772.3, -329.3], [764.9, -334.2],
    [758.8, -342],
  ]],
};

const STREAM_HALF_WIDTH = { 'Fall Creek': 7.5, 'Cascadilla Creek': 4.5 };
const DEFAULT_STREAM_HALF_WIDTH = 1.6;
const STREAM_STEP = 3;
const WATER_SURFACE_LIFT = 0.45;
const CASCADE_GRADE = 0.2;
const FALLS_MIN_DROP = 3;
const WATER_UV_SCALE = 1 / 24;

const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function pointInPolygon(x, z, poly) {
  if (!pointInRing(x, z, poly.outer)) return false;
  for (const h of poly.holes) if (pointInRing(x, z, h)) return false;
  return true;
}

function ringArea(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    a += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
  }
  return Math.abs(a) * 0.5;
}

function distToRing(x, z, ring) {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[j][0], az = ring[j][1];
    const dx = ring[i][0] - ax, dz = ring[i][1] - az;
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

// Join OSM waterway pieces that share endpoints so each creek is one continuous downstream profile
function chainStreams(lines) {
  const pool = lines.map((l) => ({ n: l.n || '', p: l.p.slice() }));
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.0;
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < pool.length && !merged; i++) {
      for (let j = 0; j < pool.length && !merged; j++) {
        if (i === j || pool[i].n !== pool[j].n) continue;
        const a = pool[i].p, b = pool[j].p;
        let joined = null;
        if (near(a[a.length - 1], b[0])) joined = a.concat(b.slice(1));
        else if (near(b[b.length - 1], a[0])) joined = b.concat(a.slice(1));
        else if (near(a[a.length - 1], b[b.length - 1])) joined = a.concat(b.slice(0, -1).reverse());
        else if (near(a[0], b[0])) joined = a.slice().reverse().concat(b.slice(1));
        if (joined) {
          pool[i].p = joined;
          pool.splice(j, 1);
          merged = true;
        }
      }
    }
  }
  return pool;
}

export class CampusTerrain {
  constructor(terrainData, watersData) {
    this.data = terrainData;
    this.xMin = terrainData.x_min;
    this.xMax = terrainData.x_max;
    this.zMin = terrainData.z_min;
    this.zMax = terrainData.z_max;
    this.rows = terrainData.rows;
    this.cols = terrainData.cols;
    this.heights = terrainData.heights;
    this.cellX = (this.xMax - this.xMin) / (this.cols - 1);
    this.cellZ = (this.zMax - this.zMin) / (this.rows - 1);

    this.group = new THREE.Group();
    this.terrainMesh = null;
    this.waterMeshes = [];
    this.baseColors = null;
    this.snowColors = null;
    this.currentSnow = 0;
    this.currentRainWet = 0;
    this._dryColor = new THREE.Color('#ffffff');
    this._wetColor = new THREE.Color('#bfc9d2');
    this._waterNormalMap = this._createWaterNormalMap(256);
    this._waterUniforms = {
      uTime: { value: 0 },
      uFlowSpeed: { value: 1.0 },
      uSkySheen: { value: new THREE.Color('#8ec5e8') },
    };
    this._lakeUniforms = {
      uTime: this._waterUniforms.uTime,
      uFlowSpeed: { value: 0.42 },
      uSkySheen: this._waterUniforms.uSkySheen,
    };
    this._grassUniforms = {
      uTime: { value: 0 },
      uWindStrength: { value: 1.0 },
    };
    this.waterMat = null;
    this.lakeMat = null;
    this.foamMat = null;
    this.plungeMat = null;
    this.waterTex = null;
    this.grassMesh = null;

    this._prepareWaters(watersData || []);
    this._buildTerrainMesh();
    this._buildWaters();
    this._buildQuadGrass();
  }

  _createWaterNormalMap(size = 256) {
    const data = new Uint8Array(size * size * 4);
    const tau = Math.PI * 2;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // Seamless multi-octave periodic wave derivatives (integer frequencies => exact RepeatWrapping)
        const dhdu =
          Math.cos(tau * (2 * u + 1 * v)) * 0.42 +
          Math.cos(tau * (4 * u - 3 * v + 0.17)) * 0.28 +
          Math.cos(tau * (7 * u + 5 * v + 0.41)) * 0.16 +
          Math.cos(tau * (11 * u - 8 * v + 0.73)) * 0.08;
        const dhdv =
          Math.cos(tau * (1 * u + 3 * v + 0.11)) * 0.40 +
          Math.cos(tau * (-3 * u + 5 * v + 0.37)) * 0.26 +
          Math.cos(tau * (6 * u + 8 * v + 0.59)) * 0.16 +
          Math.cos(tau * (-9 * u + 12 * v + 0.83)) * 0.08;

        const nx = -dhdu * 0.75;
        const ny = -dhdv * 0.75;
        const nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        const idx = (y * size + x) * 4;
        data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  _patchWaterMaterial(mat, uniforms, cacheKey) {
    mat.customProgramCacheKey = () => cacheKey;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uFlowSpeed = uniforms.uFlowSpeed;
      shader.uniforms.uSkySheen = uniforms.uSkySheen;

      shader.fragmentShader =
        'uniform float uTime;\nuniform float uFlowSpeed;\nuniform vec3 uSkySheen;\n' +
        shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#ifdef USE_NORMALMAP_TANGENTSPACE
           vec2 wUv1 = vNormalMapUv * 1.15 + vec2(uTime * 0.045 * uFlowSpeed, -uTime * 0.085 * uFlowSpeed);
           vec2 wUv2 = vNormalMapUv * 1.85 + vec2(-uTime * 0.052 * uFlowSpeed, -uTime * 0.042 * uFlowSpeed);
           vec3 mapN1 = texture2D( normalMap, wUv1 ).xyz * 2.0 - 1.0;
           vec3 mapN2 = texture2D( normalMap, wUv2 ).xyz * 2.0 - 1.0;
           vec3 mapN = normalize( vec3( ( mapN1.xy + mapN2.xy ) * 0.65, max( 0.25, ( mapN1.z + mapN2.z ) * 0.5 ) ) );
           mapN.xy *= normalScale;
           normal = normalize( tbn * mapN );
         #endif`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float wNdotV = max( dot( normalize( normal ), normalize( vViewPosition ) ), 0.0 );
         float wFresnel = pow( 1.0 - wNdotV, 3.2 );
         float wGlint = pow( max( 0.0, sin( vNormalMapUv.x * 14.0 + uTime * 1.7 * uFlowSpeed ) * cos( vNormalMapUv.y * 12.0 - uTime * 1.9 * uFlowSpeed ) ), 3.0 );
         outgoingLight += uSkySheen * ( wFresnel * 0.24 + wGlint * 0.09 );
         #include <opaque_fragment>`
      );
    };
  }

  getHeight(x, z) {
    const u = (x - this.xMin) / (this.xMax - this.xMin);
    // Note: rows go from lat_min (zMax) to lat_max (zMin)
    const v = (this.zMax - z) / (this.zMax - this.zMin);
    const cu = Math.max(0, Math.min(1, u)) * (this.cols - 1);
    const cv = Math.max(0, Math.min(1, v)) * (this.rows - 1);

    const c0 = Math.floor(cu);
    const r0 = Math.floor(cv);
    const c1 = Math.min(this.cols - 1, c0 + 1);
    const r1 = Math.min(this.rows - 1, r0 + 1);
    const fc = cu - c0;
    const fr = cv - r0;

    const h00 = this.heights[r0 * this.cols + c0];
    const h10 = this.heights[r0 * this.cols + c1];
    const h01 = this.heights[r1 * this.cols + c0];
    const h11 = this.heights[r1 * this.cols + c1];

    const h0 = h00 + (h10 - h00) * fc;
    const h1 = h01 + (h11 - h01) * fc;
    return h0 + (h1 - h0) * fr;
  }

  _inBounds(x, z, pad = 0) {
    return x >= this.xMin + pad && x <= this.xMax - pad && z >= this.zMin + pad && z <= this.zMax - pad;
  }

  // Rendered terrain height at a grid node (lakebeds & creek channels carved at most 3 m under the DEM)
  _meshY(idx) {
    const c = idx % this.cols;
    const j = (idx - c) / this.cols;
    const h = this.heights[(this.rows - 1 - j) * this.cols + c];
    return Math.max(h - 3, Math.min(h, this.carveY[idx]));
  }

  // Grid nodes use the terrain mesh vertex layout: row j runs north (zMin) -> south, col c west -> east
  _forNodesInBox(x0, x1, z0, z1, fn) {
    const c0 = Math.max(0, Math.floor((x0 - this.xMin) / this.cellX));
    const c1 = Math.min(this.cols - 1, Math.ceil((x1 - this.xMin) / this.cellX));
    const j0 = Math.max(0, Math.floor((z0 - this.zMin) / this.cellZ));
    const j1 = Math.min(this.rows - 1, Math.ceil((z1 - this.zMin) / this.cellZ));
    for (let j = j0; j <= j1; j++) {
      const z = this.zMin + j * this.cellZ;
      for (let c = c0; c <= c1; c++) fn(j * this.cols + c, this.xMin + c * this.cellX, z);
    }
  }

  _prepareWaters(watersData) {
    const nodeCount = this.rows * this.cols;
    // Water level each terrain vertex must sit beneath (channel/lakebed carve) and a water-proximity field for bank shading
    this.carveY = new Float32Array(nodeCount).fill(Infinity);
    this.waterDist = new Float32Array(nodeCount).fill(1e6);

    const lines = watersData.filter((w) => w.p && w.p.length >= 2 && !(w.poly && w.p.length >= 3));
    const polys = watersData
      .filter((w) => w.poly && w.p && w.p.length >= 3)
      .map((w) => ({ outer: w.p, holes: [] }));
    polys.push({ outer: BEEBE_LAKE.outer, holes: BEEBE_LAKE.holes, name: 'Beebe Lake' });

    // 1) Creek profiles from the CUGIR 2 m LiDAR DEM: channel-floor level, forced to never flow uphill
    this.streams = [];
    for (const line of chainStreams(lines)) {
      const halfW = STREAM_HALF_WIDTH[line.n] ?? DEFAULT_STREAM_HALF_WIDTH;
      let run = [];
      const flush = () => {
        if (run.length >= 2) this.streams.push(this._streamProfile(run, halfW, line.n));
        run = [];
      };
      for (const p of line.p) {
        if (this._inBounds(p[0], p[1], 2)) run.push(p);
        else flush();
      }
      flush();
    }

    // 2) Classify OSM water areas: flat lakes/ponds vs sloped riverbank channels (Fall Creek riverbank polygon)
    this.lakes = [];
    this.riverbanks = [];
    for (const poly of polys) {
      const xs = poly.outer.map((p) => p[0]);
      const zs = poly.outer.map((p) => p[1]);
      const box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      const nodes = [];
      this._forNodesInBox(box[0], box[1], box[2], box[3], (idx, x, z) => {
        if (this._inBounds(x, z, 0.5) && pointInPolygon(x, z, poly)) nodes.push({ idx, x, z, h: this.getHeight(x, z) });
      });
      const rimH = poly.outer.filter((p) => this._inBounds(p[0], p[1])).map((p) => this.getHeight(p[0], p[1]));
      const samples = nodes.length ? nodes.map((n) => n.h) : rimH;
      if (!samples.length) continue;
      const sorted = samples.slice().sort((a, b) => a - b);
      const q = (f) => sorted[Math.min(sorted.length - 1, Math.floor(f * (sorted.length - 1)))];
      const entry = { ...poly, box, nodes, area: ringArea(poly.outer) };
      if (q(0.9) - q(0.1) > 2.5) {
        this.riverbanks.push(entry);
      } else {
        entry.level = q(0.5) + WATER_SURFACE_LIFT * 0.8;
        this.lakes.push(entry);
      }
    }

    // Small ponds touching a larger lake (Beebe's dam pools) share its surface so their shorelines meet flush
    this.lakes.sort((a, b) => b.area - a.area);
    for (let i = 1; i < this.lakes.length; i++) {
      const small = this.lakes[i];
      for (let k = 0; k < i; k++) {
        const big = this.lakes[k];
        const touching = small.outer.some(
          (p) => pointInPolygon(p[0], p[1], big) || distToRing(p[0], p[1], big.outer) < 6
        );
        if (touching) {
          small.level = big.level;
          break;
        }
      }
    }

    // Riverbank water follows the creek that runs through it (sloped surface stepping down every cascade)
    for (const rb of this.riverbanks) {
      const feeders = this.streams.filter((s) => {
        let inside = 0;
        for (const p of s.pts) if (pointInPolygon(p[0], p[1], rb)) inside++;
        return inside > s.pts.length * 0.3;
      });
      const cand = (feeders.length ? feeders : this.streams).flatMap((s) => s.pts.map((p, i) => [p[0], p[1], s.lvl[i]]));
      for (const n of rb.nodes) {
        let best = Infinity;
        let lvl = n.h + WATER_SURFACE_LIFT;
        for (const c of cand) {
          const d = (c[0] - n.x) ** 2 + (c[1] - n.z) ** 2;
          if (d < best) {
            best = d;
            lvl = c[2];
          }
        }
        n.level = best < 45 * 45 ? lvl : n.h + WATER_SURFACE_LIFT;
      }
    }

    // 3) Carve masks + proximity seeds
    this.wetLevel = new Map();
    const markWater = (idx, level) => {
      if (this.wetLevel.has(idx)) return;
      this.wetLevel.set(idx, level);
      this.waterDist[idx] = 0;
      this.carveY[idx] = Math.min(this.carveY[idx], level - 0.55);
    };
    // Nodes standing well above the water inside a mapped polygon are dry bank/ledges: never carve or flood them
    const BANK_CLEARANCE = 1.2;
    for (const lake of this.lakes) for (const n of lake.nodes) if (n.h <= lake.level + BANK_CLEARANCE) markWater(n.idx, lake.level);
    for (const rb of this.riverbanks) for (const n of rb.nodes) if (n.h <= n.level + BANK_CLEARANCE) markWater(n.idx, n.level);
    for (const s of this.streams) {
      const r = s.halfW;
      s.pts.forEach((p, i) => {
        this._forNodesInBox(p[0] - r, p[0] + r, p[1] - r, p[1] + r, (idx, x, z) => {
          const d = Math.hypot(x - p[0], z - p[1]);
          if (d <= r) this.waterDist[idx] = 0;
          if (d <= r * 0.6 + 1) this.carveY[idx] = Math.min(this.carveY[idx], s.lvl[i] - 0.55);
        });
      });
    }

    // Two-pass chamfer distance transform (metres) from every water node
    const cols = this.cols, rows = this.rows, dist = this.waterDist;
    const dx = this.cellX, dz = this.cellZ, dd = Math.hypot(dx, dz);
    for (let j = 0; j < rows; j++) {
      for (let c = 0; c < cols; c++) {
        const i = j * cols + c;
        let v = dist[i];
        if (c > 0) v = Math.min(v, dist[i - 1] + dx);
        if (j > 0) {
          v = Math.min(v, dist[i - cols] + dz);
          if (c > 0) v = Math.min(v, dist[i - cols - 1] + dd);
          if (c < cols - 1) v = Math.min(v, dist[i - cols + 1] + dd);
        }
        dist[i] = v;
      }
    }
    for (let j = rows - 1; j >= 0; j--) {
      for (let c = cols - 1; c >= 0; c--) {
        const i = j * cols + c;
        let v = dist[i];
        if (c < cols - 1) v = Math.min(v, dist[i + 1] + dx);
        if (j < rows - 1) {
          v = Math.min(v, dist[i + cols] + dz);
          if (c < cols - 1) v = Math.min(v, dist[i + cols + 1] + dd);
          if (c > 0) v = Math.min(v, dist[i + cols - 1] + dd);
        }
        dist[i] = v;
      }
    }
  }

  _streamProfile(points, halfW, name) {
    // Densify to ~3 m so the surface hugs every ledge of the shale gorge floor
    let pts = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, az] = points[i];
      const [bx, bz] = points[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / STREAM_STEP));
      for (let k = 0; k < n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
    pts.push(points[points.length - 1].slice());

    const normalsAt = (arr) => arr.map((p, i) => {
      const a = arr[Math.max(0, i - 1)];
      const b = arr[Math.min(arr.length - 1, i + 1)];
      const tx = b[0] - a[0], tz = b[1] - a[1];
      const l = Math.hypot(tx, tz) || 1;
      return [-tz / l, tx / l];
    });

    // Channel floor = lowest DEM sample across the stream's cross-section
    const floorAt = (arr, nrm) => arr.map((p, i) => {
      let m = this.getHeight(p[0], p[1]);
      for (const o of [-halfW, -halfW * 0.5, halfW * 0.5, halfW]) {
        m = Math.min(m, this.getHeight(p[0] + nrm[i][0] * o, p[1] + nrm[i][1] * o));
      }
      return m;
    });

    let normals = normalsAt(pts);
    let floor = floorAt(pts, normals);
    if (floor[0] < floor[floor.length - 1]) {
      pts = pts.reverse();
      normals = normalsAt(pts);
      floor = floor.reverse();
    }

    const mono = floor.slice();
    for (let i = 1; i < mono.length; i++) mono[i] = Math.min(mono[i], mono[i - 1]);
    let smooth = mono.slice();
    for (let pass = 0; pass < 3; pass++) {
      const prev = smooth;
      smooth = prev.map((v, i) => (prev[Math.max(0, i - 1)] + 2 * v + prev[Math.min(prev.length - 1, i + 1)]) * 0.25);
    }
    const lvl = smooth.map((v, i) => Math.min(v, mono[i] + 0.25) + WATER_SURFACE_LIFT);

    const dist = [0];
    for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));

    const grade = lvl.map((_, i) => {
      const a = Math.max(0, i - 1), b = Math.min(lvl.length - 1, i + 1);
      return (lvl[a] - lvl[b]) / Math.max(0.5, dist[b] - dist[a]);
    });

    return { name, pts, normals, lvl, dist, grade, halfW };
  }

  _buildTerrainMesh() {
    const width = this.xMax - this.xMin;
    const depth = this.zMax - this.zMin;
    const segX = this.cols - 1;
    const segZ = this.rows - 1;

    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const cx = (this.xMin + this.xMax) * 0.5;
    const cz = (this.zMin + this.zMax) * 0.5;

    const colors = new Float32Array(pos.count * 3);
    const baseColors = new Float32Array(pos.count * 3);
    const snowColors = new Float32Array(pos.count * 3);

    // Palette: manicured quad turf, wooded hemlock gorge rims, layered Ithaca shale cliffs, wet shale/silt banks
    const cGrass = new THREE.Color('#40693a');
    const cHighGrass = new THREE.Color('#4f7a41');
    const cRiparian = new THREE.Color('#2d4a2b');
    const cGorgeRock = new THREE.Color('#4b4842');
    const cDeepGorge = new THREE.Color('#2f3034');
    const cBank = new THREE.Color('#4f4a3c');
    const cSnow = new THREE.Color('#e8eef5');
    const cSnowRock = new THREE.Color('#7d8794');
    const cSnowBank = new THREE.Color('#a9b4bf');
    const rock = new THREE.Color();
    const tmp = new THREE.Color();
    const snow = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cx;
      const wz = pos.getZ(i) + cz;
      const h = this.getHeight(wx, wz);
      // Lakebeds & creek channels sit just under the water surface so shorelines meet the OSM outline cleanly
      pos.setXYZ(i, wx, this._meshY(i), wz);

      // Local slope from the 384x384 CUGIR 2 m LiDAR DEM: Fall Creek & Cascadilla gorge walls render as
      // bedded Ithaca shale while quads, Libe Slope & the hills stay manicured turf
      const hx = this.getHeight(wx + 4, wz) - this.getHeight(wx - 4, wz);
      const hz = this.getHeight(wx, wz + 4) - this.getHeight(wx, wz - 4);
      const slope = Math.hypot(hx, hz) / 8;
      const wd = this.waterDist[i];

      const elevT = Math.max(0, Math.min(1, (h + 30) / 70));
      tmp.copy(cGrass).lerp(cHighGrass, elevT);

      // Hemlock & hardwood canopy lines the gorge rims and creek corridors
      const forestT = (1 - smoothstep(8, 34, wd)) * smoothstep(0.12, 0.3, slope + (wd < 18 ? 0.12 : 0));
      tmp.lerp(cRiparian, 0.65 * forestT);

      // Horizontal shale bedding bands give the cliffs their stacked-ledge look
      const rockT = smoothstep(0.32, 0.78, slope);
      if (rockT > 0) {
        const bedding = 0.88 + 0.16 * (0.5 + 0.5 * Math.sin(h * 2.3 + wx * 0.011 + Math.sin(wz * 0.05) * 0.8));
        rock.copy(cGorgeRock).lerp(cDeepGorge, smoothstep(-10, -40, h) * 0.75).multiplyScalar(bedding);
        tmp.lerp(rock, rockT);
      }

      // Wet shale / silt banks right at the waterline
      const bankT = 1 - smoothstep(0, 7, wd);
      tmp.lerp(cBank, 0.8 * bankT);

      baseColors[i * 3] = tmp.r;
      baseColors[i * 3 + 1] = tmp.g;
      baseColors[i * 3 + 2] = tmp.b;
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;

      // Snow blend color for Ithaca Winter mode: cliffs and wet banks stay darker than the snowy lawns
      snow.copy(cSnow).lerp(cSnowRock, smoothstep(0.38, 0.6, slope)).lerp(cSnowBank, 0.7 * bankT);
      snowColors[i * 3] = snow.r;
      snowColors[i * 3 + 1] = snow.g;
      snowColors[i * 3 + 2] = snow.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    this.baseColors = baseColors;
    this.snowColors = snowColors;

    // Seamless 512x512 multi-scale procedural turf texture (tonal patches + angled grass blades + earth flecks)
    const turfSize = 512;
    const turfCanvas = document.createElement('canvas');
    turfCanvas.width = turfSize;
    turfCanvas.height = turfSize;
    const tctx = turfCanvas.getContext('2d');
    tctx.fillStyle = '#dce7d4';
    tctx.fillRect(0, 0, turfSize, turfSize);

    let tSeed = 133791;
    const tRand = () => {
      tSeed = (tSeed * 1664525 + 1013904223) >>> 0;
      return tSeed / 4294967296;
    };

    // Soft low-frequency tonal turf patches (wrapped across tile edges for seamless tiling)
    for (let i = 0; i < 110; i++) {
      const px = tRand() * turfSize;
      const py = tRand() * turfSize;
      const pr = 26 + tRand() * 54;
      const warm = tRand() > 0.5;
      const alpha = 0.045 + tRand() * 0.055;
      const col = warm
        ? `rgba(232, 240, 210, ${alpha.toFixed(3)})`
        : `rgba(176, 198, 168, ${alpha.toFixed(3)})`;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const cxp = px + ox * turfSize;
          const cyp = py + oy * turfSize;
          if (cxp + pr < 0 || cxp - pr > turfSize || cyp + pr < 0 || cyp - pr > turfSize) continue;
          const grad = tctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, pr);
          grad.addColorStop(0, col);
          grad.addColorStop(1, 'rgba(220, 231, 212, 0)');
          tctx.fillStyle = grad;
          tctx.beginPath();
          tctx.arc(cxp, cyp, pr, 0, Math.PI * 2);
          tctx.fill();
        }
      }
    }

    // Fine angled grass-blade strokes
    tctx.lineWidth = 1.1;
    for (let i = 0; i < 9500; i++) {
      const gx = tRand() * turfSize;
      const gy = tRand() * turfSize;
      const len = 3.5 + tRand() * 6.5;
      const ang = -Math.PI * 0.5 + (tRand() - 0.5) * 0.9;
      const dx = Math.cos(ang) * len;
      const dy = Math.sin(ang) * len;
      const shade = 190 + Math.floor(tRand() * 52);
      tctx.strokeStyle = `rgba(${shade - 10}, ${Math.min(255, shade + 10)}, ${shade - 16}, 0.52)`;
      tctx.beginPath();
      tctx.moveTo(gx, gy);
      tctx.lineTo(gx + dx, gy + dy);
      tctx.stroke();
      // Wrap near edges
      if (gx + dx < 0 || gx + dx > turfSize || gy + dy < 0 || gy + dy > turfSize) {
        const wx = gx + (gx + dx < 0 ? turfSize : (gx + dx > turfSize ? -turfSize : 0));
        const wy = gy + (gy + dy < 0 ? turfSize : (gy + dy > turfSize ? -turfSize : 0));
        tctx.beginPath();
        tctx.moveTo(wx, wy);
        tctx.lineTo(wx + dx, wy + dy);
        tctx.stroke();
      }
    }

    // Subtle organic earth flecks
    for (let i = 0; i < 1600; i++) {
      const ex = tRand() * turfSize;
      const ey = tRand() * turfSize;
      const s = 1 + tRand() * 1.6;
      tctx.fillStyle = tRand() > 0.5 ? 'rgba(150, 142, 120, 0.24)' : 'rgba(170, 165, 138, 0.20)';
      tctx.fillRect(ex, ey, s, s);
    }

    const turfTex = new THREE.CanvasTexture(turfCanvas);
    turfTex.wrapS = THREE.RepeatWrapping;
    turfTex.wrapT = THREE.RepeatWrapping;
    turfTex.repeat.set(82, 82);
    turfTex.anisotropy = 4;
    turfTex.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.MeshLambertMaterial({
      map: turfTex,
      vertexColors: true,
    });
    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.group.add(this.terrainMesh);

    // Distant Ithaca Valley & Cayuga Lake backdrop skirt
    const skirtGeo = new THREE.PlaneGeometry(7500, 7500);
    skirtGeo.rotateX(-Math.PI / 2);
    const skirtMat = new THREE.MeshStandardMaterial({
      color: '#1b2620',
      roughness: 0.96,
    });
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.set(cx, -132, cz);
    this.group.add(skirt);

    // Cayuga Lake glowing water sheet far to the west-northwest!
    const lakeGeo = new THREE.PlaneGeometry(1800, 4200);
    lakeGeo.rotateX(-Math.PI / 2);
    const lakeUv = lakeGeo.attributes.uv;
    for (let i = 0; i < lakeUv.count; i++) {
      lakeUv.setXY(i, lakeUv.getX(i) * 75, lakeUv.getY(i) * 175);
    }
    const lakeMat = new THREE.MeshStandardMaterial({
      color: '#1a4a6e',
      normalMap: this._waterNormalMap,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.18,
      metalness: 0.45,
    });
    this._patchWaterMaterial(lakeMat, this._lakeUniforms, 'cornell-cayuga-water-v1');
    this.lakeMat = lakeMat;
    const lake = new THREE.Mesh(lakeGeo, lakeMat);
    lake.userData.noBatch = true;
    lake.position.set(-2100, -126, -900);
    lake.rotation.y = 0.22;
    this.group.add(lake);
    this.waterMeshes.push(lake);
  }

  _buildWaters() {
    // Rich sky-reflective Cornell gorge & lake water material with subtle flow texture
    const wCanvas = document.createElement('canvas');
    wCanvas.width = 256;
    wCanvas.height = 256;
    const wctx = wCanvas.getContext('2d');
    wctx.fillStyle = '#1d6f9e';
    wctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const rx = (i * 59) % 256;
      const ry = (i * 113) % 256;
      wctx.fillStyle = i % 3 === 0 ? 'rgba(180,230,255,0.28)' : 'rgba(20,65,102,0.24)';
      wctx.fillRect(rx, ry, 14 + (i % 18), 2);
    }
    const waterTex = new THREE.CanvasTexture(wCanvas);
    waterTex.wrapS = THREE.RepeatWrapping;
    waterTex.wrapT = THREE.RepeatWrapping;
    waterTex.colorSpace = THREE.SRGBColorSpace;
    this.waterTex = waterTex;

    const waterMat = new THREE.MeshStandardMaterial({
      color: '#2c82b5',
      map: waterTex,
      normalMap: this._waterNormalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.14,
      metalness: 0.42,
      emissive: new THREE.Color('#0c2f48'),
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    this._patchWaterMaterial(waterMat, this._waterUniforms, 'cornell-campus-water-v1');
    this.waterMat = waterMat;

    // Whitewater overlays draw on top of the water surface via polygon offset (never z-fight with it)
    const foamMat = new THREE.MeshBasicMaterial({
      color: '#e6f5ff',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    this.foamMat = foamMat;

    const plungeMat = new THREE.MeshBasicMaterial({
      color: '#cfe9f6',
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
    });
    this.plungeMat = plungeMat;

    const addWater = (geo, mat, renderOrder = 0) => {
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.noBatch = true;
      mesh.renderOrder = renderOrder;
      this.group.add(mesh);
      this.waterMeshes.push(mesh);
      return mesh;
    };

    // Lakes, ponds & the Fall Creek riverbank share one DEM-grid water surface: every wet node holds its water level,
    // rim vertices dive just under the bank so the shoreline is the clean terrain/water intersection (no floating lips)
    const levelAt = this.wetLevel;
    const positions = [];
    const uvs = [];
    const indices = [];
    const vIndex = new Map();
    const doneCells = new Set();
    const vert = (idx) => {
      if (vIndex.has(idx)) return vIndex.get(idx);
      const c = idx % this.cols;
      const j = (idx - c) / this.cols;
      const x = this.xMin + c * this.cellX;
      const z = this.zMin + j * this.cellZ;
      let y = levelAt.get(idx);
      if (y === undefined) {
        let sum = 0, cnt = 0;
        for (const [oj, oc] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const jj = j + oj, cc = c + oc;
          if (jj < 0 || cc < 0 || jj >= this.rows || cc >= this.cols) continue;
          const l = levelAt.get(jj * this.cols + cc);
          if (l !== undefined) { sum += l; cnt++; }
        }
        y = Math.min(sum / Math.max(1, cnt), this._meshY(idx) - 0.25);
      }
      const k = positions.length / 3;
      positions.push(x, y, z);
      uvs.push(x * WATER_UV_SCALE, z * WATER_UV_SCALE);
      vIndex.set(idx, k);
      return k;
    };
    for (const idx of levelAt.keys()) {
      const c = idx % this.cols;
      const j = (idx - c) / this.cols;
      // The four cells around each wet node, so the surface always reaches one cell into the bank
      for (const [oj, oc] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
        const jj = j + oj, cc = c + oc;
        if (jj < 0 || cc < 0 || jj >= this.rows - 1 || cc >= this.cols - 1) continue;
        const a = jj * this.cols + cc;
        if (doneCells.has(a)) continue;
        doneCells.add(a);
        // Same diagonal as the terrain PlaneGeometry so water/terrain intersect along straight lines
        const v00 = vert(a), v10 = vert(a + 1), v01 = vert(a + this.cols), v11 = vert(a + this.cols + 1);
        indices.push(v00, v01, v10, v10, v01, v11);
      }
    }
    if (indices.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      addWater(geo, waterMat);
    }

    const covered = (x, z) => {
      const c = Math.round((x - this.xMin) / this.cellX);
      const j = Math.round((z - this.zMin) / this.cellZ);
      return levelAt.has(j * this.cols + c);
    };
    // Creek ribbons: one continuous mitred strip per creek (no overlapping planks, no gaps on bends)
    const foamPos = [];
    const foamUv = [];
    const foamIdx = [];
    for (const s of this.streams) {
      const positions = [];
      const uvs = [];
      const indices = [];
      const wet = s.pts.map((p) => !covered(p[0], p[1]));
      s.pts.forEach((p, i) => {
        const [nx, nz] = s.normals[i];
        const lx = p[0] - nx * s.halfW, lz = p[1] - nz * s.halfW;
        const rx = p[0] + nx * s.halfW, rz = p[1] + nz * s.halfW;
        // Edges tuck just under the bank wherever the DEM dips below the surface (no floating lips)
        const ly = Math.min(s.lvl[i], this.getHeight(lx, lz) - 0.2);
        const ry = Math.min(s.lvl[i], this.getHeight(rx, rz) - 0.2);
        positions.push(lx, ly, lz, rx, ry, rz);
        const v = s.dist[i] * WATER_UV_SCALE;
        uvs.push(0, v, s.halfW * 2 * WATER_UV_SCALE, v);
        if (i > 0 && wet[i] && wet[i - 1]) {
          const a = (i - 1) * 2;
          indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
        }
      });
      if (indices.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        addWater(geo, waterMat);
      }

      // Whitewater on every cascade reach (drawn over ribbon and riverbank surfaces alike)
      const fw = s.halfW * 0.82;
      let prevFoam = -1;
      for (let i = 0; i < s.pts.length; i++) {
        if (s.grade[i] <= CASCADE_GRADE) { prevFoam = -1; continue; }
        const [nx, nz] = s.normals[i];
        const p = s.pts[i];
        const k = foamPos.length / 3;
        foamPos.push(p[0] - nx * fw, s.lvl[i] + 0.05, p[1] - nz * fw, p[0] + nx * fw, s.lvl[i] + 0.05, p[1] + nz * fw);
        foamUv.push(0, 0, 1, 0);
        if (prevFoam >= 0) foamIdx.push(prevFoam, prevFoam + 1, k, k, prevFoam + 1, k + 1);
        prevFoam = k;
      }

      // Waterfalls (Triphammer, Fall Creek Gorge ledges, Ithaca Falls, Cascadilla's staircase): plunge-pool foam at each drop
      let start = -1;
      for (let i = 0; i <= s.pts.length; i++) {
        const steep = i < s.pts.length && s.grade[i] > CASCADE_GRADE;
        if (steep && start < 0) start = i;
        if (!steep && start >= 0) {
          const end = i - 1;
          const drop = s.lvl[start] - s.lvl[end];
          if (drop >= FALLS_MIN_DROP) {
            const bi = Math.min(s.pts.length - 1, end + 1);
            const r = s.halfW * (drop > 12 ? 1.35 : 1.05);
            const pool = new THREE.Mesh(new THREE.CircleGeometry(r, 20), plungeMat);
            pool.rotation.x = -Math.PI / 2;
            pool.position.set(s.pts[bi][0], s.lvl[bi] + 0.04, s.pts[bi][1]);
            pool.renderOrder = 2;
            this.group.add(pool);
          }
          start = -1;
        }
      }
    }
    if (foamIdx.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(foamPos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(foamUv, 2));
      geo.setIndex(foamIdx);
      addWater(geo, foamMat, 1);
    }
  }

  _buildQuadGrass() {
    // Compact 3-blade crossed-tuft BufferGeometry (3 intersecting 2-segment tapered quads with AO vertex gradient)
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];

    const bladeCount = 3;
    const baseHalfW = 0.085;
    const midHalfW = 0.052;
    const tipHalfW = baseHalfW * 0.15;
    const bladeH = 0.38;

    for (let b = 0; b < bladeCount; b++) {
      const ang = (b / bladeCount) * Math.PI + (b === 1 ? 0.14 : -0.09);
      const tx = Math.cos(ang);
      const tz = Math.sin(ang);
      // Forward arch direction perpendicular to blade plane
      const nx = -tz;
      const nz = tx;
      const archMid = 0.028;
      const archTip = 0.082;
      const hScale = b === 0 ? 1.06 : (b === 1 ? 0.94 : 0.86);
      const hMid = bladeH * hScale * 0.52;
      const hTip = bladeH * hScale;
      const baseIdx = positions.length / 3;

      const rows = [
        { y: 0, hw: baseHalfW, arch: 0, ao: 0.48 },
        { y: hMid, hw: midHalfW, arch: archMid, ao: 0.84 },
        { y: hTip, hw: tipHalfW, arch: archTip, ao: 1.12 },
      ];
      for (const r of rows) {
        positions.push(
          -tx * r.hw + nx * r.arch, r.y, -tz * r.hw + nz * r.arch,
          tx * r.hw + nx * r.arch, r.y, tz * r.hw + nz * r.arch
        );
        // Upward-tilted normals for soft sunlit turf shading
        normals.push(
          nx * 0.35, 0.936, nz * 0.35,
          nx * 0.35, 0.936, nz * 0.35
        );
        colors.push(r.ao, r.ao, r.ao, r.ao, r.ao, r.ao);
      }
      indices.push(
        baseIdx + 0, baseIdx + 1, baseIdx + 2,
        baseIdx + 2, baseIdx + 1, baseIdx + 3,
        baseIdx + 2, baseIdx + 3, baseIdx + 4,
        baseIdx + 4, baseIdx + 3, baseIdx + 5
      );
    }

    const tuftGeo = new THREE.BufferGeometry();
    tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    tuftGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    tuftGeo.setIndex(indices);

    const grassMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    });
    grassMat.customProgramCacheKey = () => 'cornell-quad-grass-v1';
    grassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this._grassUniforms.uTime;
      shader.uniforms.uWindStrength = this._grassUniforms.uWindStrength;
      shader.vertexShader =
        'uniform float uTime;\nuniform float uWindStrength;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         #ifdef USE_INSTANCING
           float gH = max(position.y, 0.0);
           float gPhase = instanceMatrix[3].x * 0.22 + instanceMatrix[3].z * 0.17;
           float gGust = sin(uTime * 2.1 + gPhase) * 0.72 + sin(uTime * 3.7 + gPhase * 1.9) * 0.28;
           float gBend = gH * gH * 0.55 * uWindStrength;
           transformed.x += gGust * gBend;
           transformed.z += cos(uTime * 1.65 + gPhase * 1.3) * gBend * 0.45;
         #endif`
      );
    };

    // Deterministic seeded PRNG for reproducible quad grass & wildflower placement
    let seed = 482711;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const lawns = [
      { xMin: -40, xMax: 62, zMin: -292, zMax: -32, target: 5200, wildflowers: false }, // Arts Quad
      { xMin: 458, xMax: 634, zMin: -102, zMax: -62, target: 1900, wildflowers: true }, // Ag Quad
      { xMin: -210, xMax: -96, zMin: -110, zMax: 110, target: 5000, wildflowers: true }, // Libe Slope
      { xMin: 22, xMax: 128, zMin: 332, zMax: 405, target: 1900, wildflowers: false }, // Pew Engineering Quad
    ];

    const grassPalette = [
      new THREE.Color('#4c7c3e'),
      new THREE.Color('#5a8c47'),
      new THREE.Color('#416d36'),
      new THREE.Color('#64944c'),
      new THREE.Color('#538242'),
    ];
    const flowerPalette = [
      new THREE.Color('#e8cc4f'), // Dandelion gold
      new THREE.Color('#e7e4d3'), // White clover
    ];

    const placements = [];
    for (const lawn of lawns) {
      let placed = 0;
      const maxAttempts = lawn.target * 3;
      for (let a = 0; a < maxAttempts && placed < lawn.target; a++) {
        const x = lawn.xMin + rand() * (lawn.xMax - lawn.xMin);
        const z = lawn.zMin + rand() * (lawn.zMax - lawn.zMin);
        if (!this._inBounds(x, z, 2)) continue;

        const c = Math.max(0, Math.min(this.cols - 1, Math.round((x - this.xMin) / this.cellX)));
        const j = Math.max(0, Math.min(this.rows - 1, Math.round((z - this.zMin) / this.cellZ)));
        if (this.waterDist[j * this.cols + c] < 6) continue;

        const hx = this.getHeight(x + 2, z) - this.getHeight(x - 2, z);
        const hz = this.getHeight(x, z + 2) - this.getHeight(x, z - 2);
        const slope = Math.hypot(hx, hz) / 4;
        if (slope > 0.42) continue;

        const y = this.getHeight(x, z) - 0.04;
        const yaw = rand() * Math.PI * 2;
        const s = 0.7 + rand() * 0.65;
        const sy = s * (0.85 + rand() * 0.35);
        const isFlower = lawn.wildflowers && rand() < 0.04;
        placements.push({ x, y, z, yaw, s, sy, isFlower, cPick: rand() });
        placed++;
      }
    }

    const grassMesh = new THREE.InstancedMesh(tuftGeo, grassMat, placements.length);
    grassMesh.castShadow = false;
    grassMesh.receiveShadow = true;
    grassMesh.frustumCulled = false;

    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(p.s, p.sy, p.s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(i, dummy.matrix);

      if (p.isFlower) {
        tmpCol.copy(flowerPalette[Math.floor(p.cPick * flowerPalette.length)]);
      } else {
        tmpCol.copy(grassPalette[Math.floor(p.cPick * grassPalette.length)]);
        const shade = 0.9 + ((i * 37) % 21) * 0.01;
        tmpCol.multiplyScalar(shade);
      }
      grassMesh.setColorAt(i, tmpCol);
    }
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;

    this.grassMesh = grassMesh;
    this.group.add(grassMesh);
  }

  _applyTerrainSurfaceShading() {
    if (!this.terrainMesh?.material) return;
    const mat = this.terrainMesh.material;
    const wetFactor = this.currentRainWet * (1 - this.currentSnow * 0.85);
    mat.color.copy(this._dryColor).lerp(this._wetColor, wetFactor);

    if (this.currentSnow > 0.05) {
      mat.emissive.set('#c8d8eb');
      mat.emissiveIntensity = this.currentSnow * 0.42;
    } else if (this.currentRainWet > 0.005) {
      mat.emissive.set('#1d2d3d');
      mat.emissiveIntensity = this.currentRainWet * 0.12;
    } else {
      mat.emissive.set('#000000');
      mat.emissiveIntensity = 0;
    }
  }

  _updateWaterAppearance() {
    const icy = this.currentSnow > 0.5 ? Math.min(1, (this.currentSnow - 0.5) * 2) : 0;
    if (this.waterMat) {
      this.waterMat.normalScale.setScalar(0.28 + this.currentRainWet * 0.16 - icy * 0.10);
      this.waterMat.color.set('#2c82b5').lerp(new THREE.Color('#6e8fa6'), icy);
      this.waterMat.emissive.set('#0c2f48').lerp(new THREE.Color('#294459'), icy);
      this.waterMat.roughness = 0.14 + icy * 0.26;
    }
    if (this.lakeMat) {
      this.lakeMat.normalScale.setScalar(0.24 + this.currentRainWet * 0.14 - icy * 0.08);
      this.lakeMat.color.set('#1a4a6e').lerp(new THREE.Color('#4d6e87'), icy);
      this.lakeMat.roughness = 0.18 + icy * 0.26;
    }
  }

  update(dt, t, playerPos, weather, timePreset) {
    this._waterUniforms.uTime.value = t;
    const flow = weather === 'rain' ? 1.35 : (weather === 'winter' ? 0.45 : 1.0);
    this._waterUniforms.uFlowSpeed.value = flow;
    this._lakeUniforms.uFlowSpeed.value = flow * 0.42;

    if (timePreset === 'sunset') {
      this._waterUniforms.uSkySheen.value.set(weather === 'rain' ? '#8c8184' : '#f5a673');
    } else if (timePreset === 'night') {
      this._waterUniforms.uSkySheen.value.set('#3b5d94');
    } else if (weather === 'rain') {
      this._waterUniforms.uSkySheen.value.set('#7c93ab');
    } else if (weather === 'winter') {
      this._waterUniforms.uSkySheen.value.set('#c5dcf0');
    } else {
      this._waterUniforms.uSkySheen.value.set('#8ec5e8');
    }

    if (this.waterTex) {
      this.waterTex.offset.y = -((t * 0.035 * flow) % 1);
      this.waterTex.offset.x = Math.sin(t * 0.25) * 0.04;
    }
    if (this.foamMat) {
      this.foamMat.opacity = 0.76 + Math.sin(t * 2.4) * 0.08;
    }
    if (this.plungeMat) {
      this.plungeMat.opacity = 0.50 + Math.sin(t * 2.1 + 1.1) * 0.08;
    }

    this._grassUniforms.uTime.value = t;
    this._grassUniforms.uWindStrength.value = weather === 'rain' ? 1.65 : (weather === 'winter' ? 0.6 : 1.0);
  }

  setSnowBlend(amount) {
    if (Math.abs(amount - this.currentSnow) < 0.005) return;
    this.currentSnow = amount;
    this._applyTerrainSurfaceShading();
    this._updateWaterAppearance();
    if (this.grassMesh) {
      this.grassMesh.visible = amount < 0.45;
    }
    const colAttr = this.terrainMesh.geometry.attributes.color;
    const arr = colAttr.array;
    const base = this.baseColors;
    const snow = this.snowColors;
    for (let i = 0; i < arr.length; i++) {
      arr[i] = base[i] + (snow[i] - base[i]) * amount;
    }
    colAttr.needsUpdate = true;
  }

  setRainWetness(wet) {
    this.currentRainWet = Math.max(0, Math.min(1, wet));
    this._applyTerrainSurfaceShading();
    this._updateWaterAppearance();
  }
}
