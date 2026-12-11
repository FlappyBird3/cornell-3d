import * as THREE from 'three';

function createWindowTextures(wallHex, winGlowHex, rows = 8, cols = 6) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 256);

  const ce = document.createElement('canvas');
  ce.width = 256;
  ce.height = 256;
  const ectx = ce.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 256, 256);

  // Subtle architectural horizontal ledges
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  const rowH = 256 / rows;
  const colW = 256 / cols;
  for (let r = 0; r < rows; r++) {
    ctx.fillRect(0, r * rowH, 256, 2);
  }

  for (let r = 0; r < rows; r++) {
    for (let cIdx = 0; cIdx < cols; cIdx++) {
      const lit = ((r * 7 + cIdx * 13) % 5) !== 0 && ((r + cIdx) % 3 !== 0);
      ctx.fillStyle = lit ? '#363b47' : '#1b2028';
      ctx.fillRect(cIdx * colW + 7, r * rowH + 6, colW - 14, rowH - 12);
      if (lit) {
        ectx.fillStyle = winGlowHex;
        ectx.fillRect(cIdx * colW + 7, r * rowH + 6, colW - 14, rowH - 12);
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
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
  ctx.fillStyle = '#1e2025';
  ctx.fillRect(0, 0, 128, 128);
  // Crisp white edge lines
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillRect(4, 0, 3, 128);
  ctx.fillRect(121, 0, 3, 128);
  // Double yellow centerline (classic campus road feel like GT sim)
  ctx.fillStyle = '#e6b830';
  ctx.fillRect(60, 0, 3, 128);
  ctx.fillRect(65, 0, 3, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CampusBuilder {
  constructor(campusData, terrain) {
    this.data = campusData;
    this.terrain = terrain;
    this.group = new THREE.Group();
    this.windowMaterials = [];
    this.roadMaterial = null;
    this.foliageMesh = null;
    this.foliageMat = null;
    this.buildingColliders = [];

    this._buildGreens();
    this._buildRoads();
    this._buildBuildings();
    this._buildTrees();
  }

  _buildGreens() {
    const quadMat = new THREE.MeshStandardMaterial({
      color: '#436e38',
      roughness: 0.94,
    });
    for (const g of this.data.greens) {
      if (!g.p || g.p.length < 3) continue;
      // Skip Schoellkopf pitch since custom landmark builds full turf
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
    const pathMat = new THREE.MeshStandardMaterial({
      color: '#73767d',
      roughness: 0.92,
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
        const [x0, z0] = pts[i];
        const [x1, z1] = pts[i + 1];
        const dx = x1 - x0;
        const dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        if (len < 0.4) continue;
        const nx = (-dz / len) * (width * 0.5);
        const nz = (dx / len) * (width * 0.5);

        const y0 = this.terrain.getHeight(x0, z0) + yOff;
        const y1 = this.terrain.getHeight(x1, z1) + yOff;

        const v0 = [x0 - nx, y0, z0 - nz];
        const v1 = [x0 + nx, y0, z0 + nz];
        const v2 = [x1 + nx, y1, z1 + nz];
        const v3 = [x1 - nx, y1, z1 - nz];

        if (isRoad) {
          const vRep = len / 10;
          roadPositions.push(...v0, ...v1, ...v2, ...v0, ...v2, ...v3);
          for (let k = 0; k < 6; k++) roadNormals.push(0, 1, 0);
          roadUvs.push(0, 0, 1, 0, 1, vRep, 0, 0, 1, vRep, 0, vRep);
        } else {
          pathPositions.push(...v0, ...v1, ...v2, ...v0, ...v2, ...v3);
          for (let k = 0; k < 6; k++) pathNormals.push(0, 1, 0);
        }
      }
    };

    for (const r of this.data.roads) {
      if (!r.p || r.p.length < 2) continue;
      if (r.b) {
        // Slightly elevated flat bridge ribbon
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
        addRibbon(r.p, r.w, 0.24, true);
      } else {
        addRibbon(r.p, r.w, 0.19, false);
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

  _buildBuildings() {
    // Cornell architectural palette: stone row, Carnelian brick, limestone gothic, modern glass, academic
    const styleDefs = {
      stone:    { wall: '#8f8b82', glow: '#ffd996', roof: '#34363c' },
      brick:    { wall: '#8c3730', glow: '#ffdca0', roof: '#26272b' },
      modern:   { wall: '#b8bec7', glow: '#e8f4ff', roof: '#23262d' },
      dorm:     { wall: '#9e5344', glow: '#ffe1a8', roof: '#2c2b2f' },
      academic: { wall: '#a89f93', glow: '#ffdf9e', roof: '#2d3036' },
      athletic: { wall: '#787b82', glow: '#ffffff', roof: '#222429' },
      landmark: { wall: '#9d9589', glow: '#ffde99', roof: '#362728' },
    };

    const wallMats = {};
    const roofMats = {};
    for (const [k, def] of Object.entries(styleDefs)) {
      const { map, emissiveMap } = createWindowTextures(def.wall, def.glow, 8, 6);
      const wm = new THREE.MeshStandardMaterial({
        map,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap,
        emissiveIntensity: 0.55,
        roughness: 0.82,
        metalness: k === 'modern' ? 0.25 : 0.05,
      });
      wallMats[k] = wm;
      this.windowMaterials.push(wm);
      roofMats[k] = new THREE.MeshStandardMaterial({
        color: def.roof,
        roughness: 0.88,
      });
    }

    // Skip base extrusion for hero buildings that have full custom models so they don't z-fight
    const skipFull = ['mcgraw tower', 'bill and melinda gates hall', 'bradfield hall'];

    for (const b of this.data.buildings) {
      if (!b.p || b.p.length < 3) continue;
      const nameLower = (b.n || '').toLowerCase();
      if (skipFull.some((s) => nameLower.includes(s))) continue;

      // Ground to lowest footprint corner so nothing floats on Libe Slope
      let minH = Infinity;
      let maxH = -Infinity;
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

      const sink = Math.max(2.5, (maxH - minH) + 1.5);
      const totalH = b.h + sink;

      const shape = new THREE.Shape();
      shape.moveTo(b.p[0][0], -b.p[0][1]);
      for (let i = 1; i < b.p.length; i++) shape.lineTo(b.p[i][0], -b.p[i][1]);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: totalH,
        bevelEnabled: false,
      });
      geo.rotateX(-Math.PI / 2);

      // Normalize UVs for crisp window tiling
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * 0.045, uv.getY(i) * 0.045);
      }

      const style = wallMats[b.s] ? b.s : 'academic';
      const mesh = new THREE.Mesh(geo, [roofMats[style], wallMats[style]]);
      mesh.position.y = maxH - sink;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);

      this.buildingColliders.push({
        minX, maxX, minZ, maxZ,
        topY: maxH + b.h,
        name: b.n || '',
      });
    }
  }

  _buildTrees() {
    // Place ~680 stylized low-poly trees across campus quads, slopes, and gorge rims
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
      // Keep Arts Quad center, Schoellkopf Field, Louie's Lunch, and McGraw Plaza open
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

    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 6);
    trunkGeo.translate(0, 1.6, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#473628', roughness: 0.95 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, positions.length);
    trunks.castShadow = true;

    const foliageGeo = new THREE.ConeGeometry(2.5, 6.2, 7);
    foliageGeo.translate(0, 5.2, 0);
    this.foliageMat = new THREE.MeshStandardMaterial({
      color: '#2d572c',
      roughness: 0.88,
    });
    const foliage = new THREE.InstancedMesh(foliageGeo, this.foliageMat, positions.length);
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    this.foliageMesh = foliage;

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    positions.forEach((p, i) => {
      dummy.position.set(p.x, p.y - 0.3, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      foliage.setMatrixAt(i, dummy.matrix);
      // Slight natural green variation
      col.setHSL(0.30 + (i % 7) * 0.012, 0.38, 0.24 + (i % 5) * 0.025);
      foliage.setColorAt(i, col);
    });
    trunks.instanceMatrix.needsUpdate = true;
    foliage.instanceMatrix.needsUpdate = true;
    if (foliage.instanceColor) foliage.instanceColor.needsUpdate = true;

    this.group.add(trunks);
    this.group.add(foliage);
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
      this.foliageMat.color.set(weather === 'winter' ? '#cddce8' : '#2d572c');
    }
  }
}
