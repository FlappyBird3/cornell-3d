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

    this._prepareWaters(watersData || []);
    this._buildTerrainMesh();
    this._buildWaters();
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

    // Crisp tiled procedural grass/turf detail texture (zero blurry baked-in satellite cars or flat roofs!)
    const turfCanvas = document.createElement('canvas');
    turfCanvas.width = 256;
    turfCanvas.height = 256;
    const tctx = turfCanvas.getContext('2d');
    tctx.fillStyle = '#dce8d6';
    tctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const gx = (i * 73) % 256;
      const gy = (i * 151 + ((i >> 4) * 37)) % 256;
      const shade = 205 + ((i * 29) % 38);
      tctx.fillStyle = `rgb(${shade - 8},${shade + 6},${shade - 12})`;
      tctx.fillRect(gx, gy, 2, 2);
    }
    const turfTex = new THREE.CanvasTexture(turfCanvas);
    turfTex.wrapS = THREE.RepeatWrapping;
    turfTex.wrapT = THREE.RepeatWrapping;
    turfTex.repeat.set(95, 95);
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
    const lakeMat = new THREE.MeshStandardMaterial({
      color: '#1a4a6e',
      roughness: 0.18,
      metalness: 0.45,
    });
    const lake = new THREE.Mesh(lakeGeo, lakeMat);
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

    const waterMat = new THREE.MeshStandardMaterial({
      color: '#2c82b5',
      map: waterTex,
      roughness: 0.14,
      metalness: 0.42,
      emissive: new THREE.Color('#0c2f48'),
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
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

    const addWater = (geo, mat, renderOrder = 0) => {
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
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

  setSnowBlend(amount) {
    if (Math.abs(amount - this.currentSnow) < 0.005) return;
    this.currentSnow = amount;
    const mat = this.terrainMesh.material;
    // Gently brighten and frost over the turf in Winter Snow mode
    mat.emissive = new THREE.Color('#c8d8eb');
    mat.emissiveIntensity = amount * 0.42;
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
    this.terrainMesh.material.roughness = 0.92 - wet * 0.35;
  }
}
