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

    const cGrass = new THREE.Color('#3b5e34');
    const cHighGrass = new THREE.Color('#476b3d');
    const cGorgeRock = new THREE.Color('#3e3d3a');
    const cDeepGorge = new THREE.Color('#27292c');
    const cSnow = new THREE.Color('#e8eef5');
    const cSnowRock = new THREE.Color('#7d8794');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cx;
      const wz = pos.getZ(i) + cz;
      const h = this.getHeight(wx, wz);
      pos.setXYZ(i, wx, h, wz);

      // Estimate local slope for gorge cliff coloring
      const hx = this.getHeight(wx + 12, wz) - this.getHeight(wx - 12, wz);
      const hz = this.getHeight(wx, wz + 12) - this.getHeight(wx, wz - 12);
      const slope = Math.sqrt(hx * hx + hz * hz) / 24;

      if (h < -14 || slope > 0.34) {
        tmp.copy(cGorgeRock).lerp(cDeepGorge, Math.min(1, Math.max(0, (-14 - h) / 20)));
      } else {
        const t = Math.max(0, Math.min(1, (h + 10) / 24));
        tmp.copy(cGrass).lerp(cHighGrass, t);
        if (slope > 0.16) {
          tmp.lerp(cGorgeRock, (slope - 0.16) * 2.5);
        }
      }

      baseColors[i * 3] = tmp.r;
      baseColors[i * 3 + 1] = tmp.g;
      baseColors[i * 3 + 2] = tmp.b;
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;

      const sCol = slope > 0.32 ? cSnowRock : cSnow;
      snowColors[i * 3] = sCol.r;
      snowColors[i * 3 + 1] = sCol.g;
      snowColors[i * 3 + 2] = sCol.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    this.baseColors = baseColors;
    this.snowColors = snowColors;

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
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
    skirt.position.set(cx, -52, cz);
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
    lake.position.set(-2100, -48, -900);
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
