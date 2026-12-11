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
    waterTex.repeat.set(3, 12);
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
    const foamMat = new THREE.MeshBasicMaterial({
      color: '#e6f5ff',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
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
        let avgH = 0;
        let maxH = -Infinity;
        for (const pt of w.p) {
          const ph = this.getHeight(pt[0], pt[1]);
          avgH += ph;
          if (ph > maxH) maxH = ph;
        }
        avgH /= w.p.length;
        const mesh = new THREE.Mesh(geo, waterMat);
        mesh.position.y = avgH + 1.1;
        this.group.add(mesh);
        this.waterMeshes.push(mesh);
      } else {
        // Wide glistening gorge river ribbon (Fall Creek / Cascadilla Creek) that follows slope + whitewater cascades!
        const pts = w.p.map(([x, z]) => new THREE.Vector3(x, this.getHeight(x, z) + 1.8, z));
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dz = b.z - a.z;
          const horiz = Math.hypot(dx, dz);
          const len = Math.hypot(horiz, dy);
          if (len < 0.5) continue;
          const isSteep = Math.abs(dy) / Math.max(1, horiz) > 0.16;
          const width = isSteep ? 11.5 : 14.0;
          const segGeo = new THREE.PlaneGeometry(width, len + 1.2);
          segGeo.rotateX(-Math.PI / 2);
          const seg = new THREE.Mesh(segGeo, isSteep ? foamMat : waterMat);
          seg.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5);
          seg.rotation.order = 'YXZ';
          seg.rotation.y = Math.atan2(dx, dz);
          seg.rotation.x = -Math.atan2(dy, horiz);
          this.group.add(seg);
        }
      }
    }

    // Iconic Cornell Gorge Waterfalls & Plunge Pools (Triphammer Falls, Fall Creek Gorge, Cascadilla Gorge)
    const falls = [
      { x: 205, z: -452, w: 18, h: 14, rot: 0.3 },   // Triphammer Falls (Beebe Dam)
      { x: 40, z: -454, w: 15, h: 11, rot: 0.15 },   // Fall Creek Gorge below Thurston Bridge
      { x: -135, z: -485, w: 16, h: 13, rot: -0.2 }, // Ithaca Falls upper cascade
      { x: -125, z: 468, w: 11, h: 8, rot: -0.35 },  // Cascadilla Gorge Falls
    ];
    for (const f of falls) {
      const fy = this.getHeight(f.x, f.z) + 1.5;
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), foamMat);
      sheet.position.set(f.x, fy + f.h * 0.35, f.z);
      sheet.rotation.y = f.rot;
      sheet.rotation.x = -0.22;
      this.group.add(sheet);

      const pool = new THREE.Mesh(new THREE.CircleGeometry(f.w * 0.8, 16), waterMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(f.x, fy + 0.4, f.z);
      this.group.add(pool);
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
