import * as THREE from 'three';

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

    this.group = new THREE.Group();
    this.terrainMesh = null;
    this.waterMeshes = [];
    this.baseColors = null;
    this.snowColors = null;
    this.currentSnow = 0;

    this._buildTerrainMesh();
    this._buildWaters(watersData);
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

    const cGrass = new THREE.Color('#3f6636');
    const cHighGrass = new THREE.Color('#4c7540');
    const cGorgeRock = new THREE.Color('#45433e');
    const cDeepGorge = new THREE.Color('#2c2e32');
    const cSnow = new THREE.Color('#e8eef5');
    const cSnowRock = new THREE.Color('#7d8794');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cx;
      const wz = pos.getZ(i) + cz;
      const h = this.getHeight(wx, wz);
      pos.setXYZ(i, wx, h, wz);

      // Compute local slope from 256x256 USGS 3DEP 1m LiDAR DEM so Fall Creek & Cascadilla gorges
      // render as crisp Ithaca shale cliff rock while quads, Libe Slope & hills render as manicured turf
      const hx = this.getHeight(wx + 4, wz) - this.getHeight(wx - 4, wz);
      const hz = this.getHeight(wx, wz + 4) - this.getHeight(wx, wz - 4);
      const slope = Math.hypot(hx, hz) / 8;

      const elevT = Math.max(0, Math.min(1, (h + 30) / 70));
      tmp.copy(cGrass).lerp(cHighGrass, elevT);
      if (slope > 0.38) {
        const rockT = Math.min(1, (slope - 0.38) / 0.32);
        tmp.lerp(h < -12 ? cDeepGorge : cGorgeRock, rockT);
      }

      baseColors[i * 3] = tmp.r;
      baseColors[i * 3 + 1] = tmp.g;
      baseColors[i * 3 + 2] = tmp.b;
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;

      // Snow blend color for Ithaca Winter mode
      const snowCol = slope > 0.45 ? cSnowRock : cSnow;
      snowColors[i * 3] = snowCol.r;
      snowColors[i * 3 + 1] = snowCol.g;
      snowColors[i * 3 + 2] = snowCol.b;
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

  _buildWaters(watersData) {
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#1d5d85',
      roughness: 0.16,
      metalness: 0.38,
      transparent: true,
      opacity: 0.9,
    });

    for (const w of watersData) {
      if (!w.p || w.p.length < 2) continue;
      if (w.poly && w.p.length >= 3) {
        const shape = new THREE.Shape();
        shape.moveTo(w.p[0][0], -w.p[0][1]);
        for (let i = 1; i < w.p.length; i++) {
          shape.lineTo(w.p[i][0], -w.p[i][1]);
        }
        shape.closePath();
        const geo = new THREE.ShapeGeometry(shape);
        geo.rotateX(-Math.PI / 2);
        // Sample average perimeter height
        let avgH = 0;
        for (const pt of w.p) avgH += this.getHeight(pt[0], pt[1]);
        avgH /= w.p.length;
        const mesh = new THREE.Mesh(geo, waterMat);
        mesh.position.y = avgH + 0.35;
        this.group.add(mesh);
        this.waterMeshes.push(mesh);
      } else {
        // Gorge stream ribbon (Fall Creek / Cascadilla Creek)
        const pts = w.p.map(([x, z]) => new THREE.Vector3(x, this.getHeight(x, z) + 0.25, z));
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const len = a.distanceTo(b);
          if (len < 0.5) continue;
          const segGeo = new THREE.PlaneGeometry(5.5, len + 0.5);
          segGeo.rotateX(-Math.PI / 2);
          const seg = new THREE.Mesh(segGeo, waterMat);
          seg.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5);
          seg.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
          this.group.add(seg);
        }
      }
    }
  }

  setSnowBlend(amount) {
    if (Math.abs(amount - this.currentSnow) < 0.005) return;
    this.currentSnow = amount;
    const mat = this.terrainMesh.material;
    // Gently brighten and frost over satellite imagery in Winter Snow mode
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
